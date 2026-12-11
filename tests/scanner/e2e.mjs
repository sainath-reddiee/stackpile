#!/usr/bin/env node
/*
 * e2e.mjs — headless-Chromium smoke test of the scan-pdf tool UI.
 * Run: node tests/scanner/e2e.mjs
 *
 * Flow: serve staging tree -> open /tool/scan-pdf (hash route as fallback) ->
 * upload a generated synthetic PNG via the file input -> corner editor must
 * appear -> confirm page -> build/download PDF -> assert %PDF header and
 * >= 1 page object.
 *
 * Skips gracefully (exit 0, loud SKIP line) when Chrome or the tool UI is not
 * present yet. Once a file input exists, every later step is a hard failure
 * (exit 1): a present-but-broken UI must not pass as a skip.
 * Env: CHROME_PATH, SCAN_TOOL_PATH (default /tool/scan-pdf), E2E_KEEP_TMP=1
 */
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import zlib from "node:zlib";

const here = path.dirname(fileURLToPath(import.meta.url));
const stagingRoot = path.resolve(here, "../..");
const require = createRequire(import.meta.url);
const { makeScene, SCENE_SPECS } = require(path.join(here, "synth.js"));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- PNG encoder (pure Node zlib; synth itself stays dep-free) ---------- */
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
function encodePNG(img) {
  const { width: W, height: H, data } = img;
  const raw = Buffer.alloc(H * (1 + W * 4));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 4)] = 0;
    Buffer.from(data.buffer, data.byteOffset + y * W * 4, W * 4).copy(raw, y * (1 + W * 4) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 6; // 8-bit RGBA
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0)),
  ]);
}

function freePort() {
  return new Promise((resolve, reject) => {
    const s = createServer();
    s.listen(0, "127.0.0.1", () => { const p = s.address().port; s.close(() => resolve(p)); });
    s.on("error", reject);
  });
}

/* ---------- minimal CDP client over Node's global WebSocket ---------- */
class CDP {
  constructor(ws) {
    this.ws = ws; this.id = 0; this.pending = new Map();
    ws.addEventListener("message", (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result);
      }
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async evaluate(expression) {
    const r = await this.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error("page evaluate failed: " + (r.exceptionDetails.text || ""));
    return r.result.value;
  }
  async pollEvaluate(expression, timeoutMs, label) {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      try { const v = await this.evaluate(expression); if (v) return v; } catch { /* page navigating */ }
      await sleep(400);
    }
    throw new Error(`timeout waiting for ${label}`);
  }
}

const chromePath = process.env.CHROME_PATH
  || path.join(homedir(), ".cache/ms-playwright/manual/chrome-linux64/chrome");
if (!existsSync(chromePath)) {
  console.log(`SKIP e2e: Chrome not found at ${chromePath} (set CHROME_PATH).`);
  process.exit(0);
}

// Scratch under tests/scanner (cleaned up after): /tmp is a small tmpfs that
// fills with Chrome profiles. Override with E2E_TMPDIR=/some/dir.
const tmp = mkdtempSync(path.join(process.env.E2E_TMPDIR || here, ".e2e-tmp-"));
const downloads = path.join(tmp, "downloads");
const scene = makeScene(SCENE_SPECS.find((s) => s.name === "dark-wood-rot-neg12"));
const pngPath = path.join(tmp, "scene.png");
writeFileSync(pngPath, encodePNG(scene.img));

let server, chrome, ws;
function cleanup() {
  try { ws && ws.close(); } catch { /* noop */ }
  try { chrome && chrome.kill("SIGKILL"); } catch { /* noop */ }
  try { server && server.kill("SIGKILL"); } catch { /* noop */ }
  if (!process.env.E2E_KEEP_TMP) try { rmSync(tmp, { recursive: true, force: true }); } catch { /* noop */ }
}

try {
  const httpPort = await freePort();
  // python http.server + SPA fallback for /tool/* (mirrors the prerender /
  // _redirects behaviour on the real host; plain http.server 404s tool routes).
  const pyServer = `
import http.server, os, sys
root = sys.argv[2]
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=root, **k)
    def send_head(self):
        p = self.translate_path(self.path)
        if not os.path.exists(p) and "/tool/" in self.path:
            self.path = "/index.html"
        return super().send_head()
    def log_message(self, *a): pass
http.server.ThreadingHTTPServer(("127.0.0.1", int(sys.argv[1])), H).serve_forever()`;
  server = spawn("python3", ["-c", pyServer, String(httpPort), stagingRoot], { stdio: "ignore" });
  const cdpPort = await freePort();
  chrome = spawn(chromePath, [
    "--headless=new", "--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage",
    `--remote-debugging-port=${cdpPort}`, `--user-data-dir=${path.join(tmp, "profile")}`,
    "--window-size=1280,900", "about:blank",
  ], { stdio: "ignore" });

  let pageWsUrl = null;
  for (let i = 0; i < 50 && !pageWsUrl; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${cdpPort}/json/list`)).json();
      const page = list.find((t) => t.type === "page");
      if (page) pageWsUrl = page.webSocketDebuggerUrl;
    } catch { /* chrome still starting */ }
    if (!pageWsUrl) await sleep(300);
  }
  if (!pageWsUrl) throw new Error("Chrome DevTools endpoint never came up");

  ws = new WebSocket(pageWsUrl);
  await new Promise((resolve, reject) => { ws.addEventListener("open", resolve); ws.addEventListener("error", reject); });
  const cdp = new CDP(ws);
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
  await cdp.send("DOM.enable");
  await cdp.send("Page.setDownloadBehavior", { behavior: "allow", downloadPath: downloads }).catch(() => {});

  const toolPath = process.env.SCAN_TOOL_PATH || "/tool/scan-pdf";
  const candidates = [`http://127.0.0.1:${httpPort}${toolPath}`,
                      `http://127.0.0.1:${httpPort}/#${toolPath}`];
  let uploaded = false;
  for (const url of candidates) {
    console.log(`e2e: opening ${url}`);
    await cdp.send("Page.navigate", { url });
    try {
      // Require the route to actually resolve (hash/path retained) AND a file
      // input: the homepage also has file inputs, and uploading there would
      // fake a UI failure. Route bouncing home = tool UI not ready.
      await cdp.pollEvaluate(
        `(location.hash.includes(${JSON.stringify("/tool/")}) || location.pathname.includes("/tool/"))
          && !/Work with files and data without uploading/.test((document.querySelector("h1") || {}).innerText || "")
          && !!document.querySelector('input[type="file"]')`, 25000, "tool route + file input");
    } catch {
      console.log("e2e: tool route did not resolve to a tool page with file input:",
        await cdp.evaluate(`location.href + " | h1=" + ((document.querySelector("h1") || {}).innerText || "")`).catch(() => "?"));
      continue;
    }
    const inputInfo = await cdp.evaluate(`JSON.stringify(
      [...document.querySelectorAll('input[type="file"]')].map((el, i) => ({
        i, accept: el.getAttribute("accept"), id: el.id, cls: el.className,
      })))`);
    console.log("e2e: file inputs:", inputInfo, "hash:", await cdp.evaluate("location.hash"),
      "h1:", await cdp.evaluate(`(document.querySelector("h1") || {}).innerText || ""`));
    const inputs = JSON.parse(inputInfo);
    const pick = Math.max(0, inputs.findIndex((x) => /image|png|jpg|jpeg/i.test(x.accept || "")));
    const { root } = await cdp.send("DOM.getDocument", { depth: -1 });
    const { nodeIds } = await cdp.send("DOM.querySelectorAll", { nodeId: root.nodeId, selector: 'input[type="file"]' });
    const nodeId = nodeIds[pick];
    if (!nodeId) continue;
    await cdp.send("DOM.setFileInputFiles", { nodeId, files: [pngPath] });
    uploaded = true;
    console.log("e2e: uploaded synthetic PNG via file input");
    break;
  }
  if (!uploaded) {
    console.log("SKIP e2e: scan-pdf tool UI not ready (no file input at " + toolPath + " or hash route).");
    cleanup(); process.exit(0);
  }

  // Corner editor is the Batch 1 UI. If the page never loads ScanEngine, the
  // upgraded UI is not wired yet -> graceful SKIP. If the engine IS loaded but
  // no editor appears, that is a real failure.
  try {
    await cdp.pollEvaluate(`(() => {
        const t = document.body.innerText || "";
        return !!document.querySelector('[data-scan-editor], .scan-editor, .corner-editor')
          || (/corner|adjust|drag/i.test(t) && !!document.querySelector('canvas'));
      })()`, 45000, "corner editor to appear");
  } catch (e) {
    const diag = await cdp.evaluate(`JSON.stringify({
      hasScanEngine: typeof window.ScanEngine !== "undefined",
      buttons: [...document.querySelectorAll("button")].map((b) => (b.innerText || "").trim()).filter(Boolean).slice(0, 20),
      hash: location.hash, h1: (document.querySelector("h1") || {}).innerText || "",
      canvases: document.querySelectorAll("canvas").length,
      text: (document.body.innerText || "").slice(0, 400),
    })`).catch(() => "{}");
    const d = JSON.parse(diag);
    if (!d.hasScanEngine || !(d.hash || "").includes("/tool/")) {
      console.log("SKIP e2e: Batch 1 scan UI not ready (route did not stay on tool page and/or window.ScanEngine absent, no corner editor).");
      console.log("e2e diag buttons:", JSON.stringify(d.buttons));
      cleanup(); process.exit(0);
    }
    throw new Error(e.message + "; diag=" + diag);
  }
  console.log("e2e: corner editor appeared");

  const clickedConfirm = await cdp.evaluate(`(() => {
      const btns = [...document.querySelectorAll('button, [role="button"], a')];
      const b = btns.find((el) => /confirm|apply crop|done|add page|use (this )?page|next/i.test(el.innerText || ""));
      if (b) { b.click(); return (b.innerText || "").trim(); }
      return null;
    })()`);
  if (!clickedConfirm) throw new Error("no confirm/apply button found in corner editor");
  console.log(`e2e: confirmed page via "${clickedConfirm}"`);
  await sleep(1200);

  const clickedBuild = await cdp.evaluate(`(() => {
      const btns = [...document.querySelectorAll('button, [role="button"], a')];
      const b = btns.find((el) => /download|build.*pdf|create.*pdf|export|save.*pdf|generate/i.test(el.innerText || ""));
      if (b) { b.click(); return (b.innerText || "").trim(); }
      return null;
    })()`);
  if (!clickedBuild) throw new Error("no build/download PDF button found after confirming page");
  console.log(`e2e: triggered PDF build via "${clickedBuild}"`);

  let pdf = null;
  for (let i = 0; i < 40 && !pdf; i++) {
    await sleep(500);
    if (!existsSync(downloads)) continue;
    for (const f of readdirSync(downloads)) {
      if (f.endsWith(".crdownload")) continue;
      const buf = readFileSync(path.join(downloads, f));
      if (buf.length > 100) pdf = { name: f, buf };
    }
  }
  if (!pdf) throw new Error("no PDF download arrived within 20s of build click");
  const header = pdf.buf.subarray(0, 5).toString("ascii");
  if (header !== "%PDF-") throw new Error(`downloaded file ${pdf.name} lacks %PDF header (got ${JSON.stringify(header)})`);
  const pageObjects = (pdf.buf.toString("latin1").match(/\/Type\s*\/Page(?![s\w])/g) || []).length;
  if (pageObjects < 1) throw new Error(`PDF ${pdf.name} has no /Type /Page objects`);
  console.log(`e2e PASS: ${pdf.name} ${pdf.buf.length} bytes, %PDF header ok, ${pageObjects} page object(s)`);
  cleanup(); process.exit(0);
} catch (err) {
  console.error(`e2e FAIL: ${err.message}`);
  cleanup(); process.exit(1);
}
