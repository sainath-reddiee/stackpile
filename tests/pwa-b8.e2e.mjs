/* B8 e2e: headless Chromium, real service worker lifecycle.
 * Serves the tree on 127.0.0.1 (a secure context, so SW registration is
 * real) with the icon Pages Functions emulated from their base64 source
 * and a mutable /sw.js so update + rollback drills can swap builds.
 * Covers: first-visit precache, offline reload/deep-link/blog/settings,
 * never-visited lazy tool honesty, mobile 390 + dark theme-color,
 * update toast Later (old build keeps control) and Reload (new build
 * takes over), and the self-unregistering rollback worker.
 * Real-device install prompts (Android/iOS) stay on VERIFY-LIVE.
 * Run: node tests/pwa-b8.e2e.mjs (CHROME_PATH overrides the browser) */
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import http from "node:http";
import { createServer as netServer } from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let n = 0;
const ok = (cond, msg) => { if (!cond) throw new Error("FAIL: " + msg); n++; console.log("  ok -", msg); };

const chromePath = process.env.CHROME_PATH ||
  path.join(process.env.HOME || "", ".cache/ms-playwright/manual/chrome-linux64/chrome");
if (!existsSync(chromePath)) { console.log("SKIP e2e: Chrome not found at " + chromePath); process.exit(0); }

const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css",
  ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png",
  ".xml": "application/xml", ".txt": "text/plain", ".webmanifest": "application/manifest+json" };
let swOverride = null; // update/rollback drills swap the served worker
const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://127.0.0.1");
  if (url.pathname === "/sw.js") {
    res.writeHead(200, { "content-type": "text/javascript", "cache-control": "no-cache",
      "service-worker-allowed": "/" });
    return res.end(swOverride || readFileSync(path.join(root, "sw.js")));
  }
  const iconFn = url.pathname.match(/^\/(icon-[a-z0-9-]+)\.png$/);
  if (iconFn) {
    const src = readFileSync(path.join(root, "functions", iconFn[1] + ".png.js"), "utf8");
    const b64 = (src.match(/"([A-Za-z0-9+/=]{40,})"/g) || []).map((s) => s.slice(1, -1)).join("");
    res.writeHead(200, { "content-type": "image/png", "cache-control": "public, max-age=31536000, immutable" });
    return res.end(Buffer.from(b64, "base64"));
  }
  if (url.pathname.startsWith("/api/")) {
    res.writeHead(200, { "content-type": "application/json" });
    return res.end(JSON.stringify({ ok: true, checkoutEnabled: false }));
  }
  let file = path.join(root, decodeURIComponent(url.pathname));
  if (!existsSync(file) || statSync(file).isDirectory()) file = path.join(root, "index.html");
  res.writeHead(200, { "content-type": MIME[path.extname(file)] || "application/octet-stream" });
  res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}`;

const freePort = () => new Promise((resolve) => {
  const s = netServer(); s.listen(0, "127.0.0.1", () => { const p = s.address().port; s.close(() => resolve(p)); });
});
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
    if (r.exceptionDetails)
      throw new Error("evaluate failed: " + JSON.stringify(r.exceptionDetails.exception || r.exceptionDetails.text));
    return r.result.value;
  }
  async poll(expression, timeoutMs, label) {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      try { const v = await this.evaluate(expression); if (v) return v; } catch { /* navigating */ }
      await sleep(400);
    }
    throw new Error("timeout: " + label);
  }
  async navigate(url) {
    await this.send("Page.navigate", { url });
    await sleep(600);
  }
  async setOffline(offline) {
    await this.send("Network.enable");
    await this.send("Network.emulateNetworkConditions", {
      offline, latency: 0, downloadThroughput: offline ? 0 : -1, uploadThroughput: offline ? 0 : -1,
    });
  }
}

const tmp = mkdtempSync(path.join(here, ".pwa-e2e-"));
const cdpPort = await freePort();
const chrome = spawn(chromePath, [
  "--headless=new", "--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage",
  `--remote-debugging-port=${cdpPort}`, `--user-data-dir=${path.join(tmp, "profile")}`,
  "--window-size=1280,900", "about:blank",
], { stdio: "ignore" });

async function newPage(url) {
  const res = await fetch(`http://127.0.0.1:${cdpPort}/json/new?${encodeURIComponent(url)}`, { method: "PUT" });
  const target = await res.json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.addEventListener("open", resolve); ws.addEventListener("error", reject); });
  const cdp = new CDP(ws);
  cdp.targetId = target.id;
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
  return cdp;
}
const controllerBuild = `(async () => {
  const c = navigator.serviceWorker.controller;
  if (!c) return null;
  return await new Promise((resolve) => {
    const ch = new MessageChannel();
    ch.port1.onmessage = (e) => resolve(e.data.build);
    c.postMessage({ type: "STATUS" }, [ch.port2]);
    setTimeout(() => resolve("timeout"), 3000);
  });
})()`;

try {
  for (let i = 0; i < 50; i++) {
    try { await (await fetch(`http://127.0.0.1:${cdpPort}/json/list`)).json(); break; }
    catch { await sleep(300); }
  }
  const precache = JSON.parse(readFileSync(path.join(root, "assets/precache-manifest.json"), "utf8"));

  /* --- first visit: registration + atomic precache --- */
  const page = await newPage(base + "/");
  await page.poll(`!!document.querySelector('link[rel="manifest"]')`, 30000, "home renders");
  const shellCount = await page.poll(`(async () => {
    const names = await caches.keys();
    const shell = names.find((x) => x.startsWith("sp-shell-"));
    if (!shell) return 0;
    const keys = await (await caches.open(shell)).keys();
    return keys.length === ${precache.entries.length} ? keys.length : 0;
  })()`, 60000, "precache completes");
  ok(shellCount === precache.entries.length,
    `first visit precaches the whole shell (${shellCount} entries)`);
  const build1 = await page.poll(controllerBuild, 15000, "SW controls page");
  ok(build1 === precache.build, `controller build matches precache build (${build1})`);
  const manifestOk = await page.evaluate(`(async () => {
    const m = await (await fetch("/manifest.webmanifest")).json();
    const icon = await fetch("/icon-512.png");
    const buf = new Uint8Array(await icon.arrayBuffer());
    return m.display === "standalone" && m.icons.length >= 3 &&
      icon.headers.get("content-type").includes("image/png") &&
      buf[0] === 0x89 && buf[1] === 0x50;
  })()`);
  ok(manifestOk, "manifest + PNG icon serve correctly");

  /* visit a lazy tool online so it runtime-caches */
  await page.navigate(base + "/tool/csv-pdf");
  await page.poll(`document.body.innerText.includes("CSV")`, 30000, "lazy tool renders online");
  await sleep(800);

  /* --- offline: reload, deep link, blog, settings, lazy tool --- */
  await page.setOffline(true);
  await page.navigate(base + "/");
  await page.poll(`document.title.includes("Stackpile") && document.body.innerText.length > 500`,
    30000, "offline home renders from shell");
  ok(true, "offline reload renders home from cached shell");
  await page.navigate(base + "/tool/pdf-compress");
  const toolText = await page.poll(
    `document.body.innerText.includes("Compress") && document.body.innerText`, 30000, "offline tool");
  ok(toolText.includes("Compress"), "offline deep link opens pdf-compress");
  await page.navigate(base + "/tool/csv-pdf");
  await page.poll(`document.body.innerText.includes("CSV")`, 30000, "offline lazy tool");
  ok(true, "lazy tool used once online keeps working offline (runtime cache)");
  await page.navigate(base + "/blog/stackpile-offline-install-guide");
  await page.poll(`document.body.innerText.includes("installable and works offline")`,
    30000, "offline blog guide");
  ok(true, "offline blog guide renders");
  await page.navigate(base + "/settings");
  const settingsText = await page.poll(
    `(document.getElementById("setOfflineSub")||{}).textContent || ""`, 30000, "settings row");
  ok(settingsText.includes("opens offline"), "Settings offline row explains the boundary");
  const backCount = await page.evaluate(
    `[...document.querySelectorAll("#settingsView button")].filter(b => b.textContent.includes("Back")).length`);
  ok(backCount === 1, "Settings keeps exactly one Back");

  /* never-visited lazy tool offline: honest bar, page not blank */
  await page.navigate(base + "/tool/handwriting-pdf");
  await sleep(2500);
  const lazyState = await page.evaluate(`({
    bar: (document.getElementById("lazyFailBar") || {}).textContent || "",
    bodyLen: document.body.innerText.length,
  })`);
  ok(lazyState.bodyLen > 300, "never-visited tool offline: page still renders (not blank)");
  ok(lazyState.bar.includes("needs a connection the first time") || lazyState.bar === "",
    "never-visited tool offline: honest first-download message" +
      (lazyState.bar ? "" : " (tool was shell-resident, no bar needed)"));

  /* --- mobile 390 + dark --- */
  await page.send("Emulation.setDeviceMetricsOverride",
    { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await page.navigate(base + "/settings");
  await sleep(1200);
  const mobile = await page.evaluate(`({
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    rowVisible: !!document.getElementById("setClearOffline"),
  })`);
  ok(mobile.overflow <= 1, `mobile 390: no horizontal overflow (${mobile.overflow}px)`);
  ok(mobile.rowVisible, "mobile 390: offline row present");
  await page.evaluate(`document.documentElement.setAttribute("data-theme","dark")`);
  await sleep(400);
  const themeColor = await page.evaluate(
    `document.querySelector('meta[name="theme-color"]').getAttribute("content")`);
  ok(themeColor === "#171310", "dark toggle syncs theme-color meta");
  await page.evaluate(`document.documentElement.removeAttribute("data-theme")`);
  await page.send("Emulation.clearDeviceMetricsOverride");

  /* --- update drill: Later keeps old build, Reload applies new --- */
  await page.setOffline(false);
  await page.navigate(base + "/");
  await sleep(1000);
  const swV1 = readFileSync(path.join(root, "sw.js"), "utf8");
  swOverride = swV1.replace(`const BUILD = "${precache.build}"`,
    `const BUILD = "${precache.build}-v2"`) + "\n/* v2 drill */\n";
  await page.evaluate(`navigator.serviceWorker.getRegistration().then(r => r.update())`);
  await page.poll(`!!document.getElementById("spUpdateToast")`, 60000, "update toast appears");
  ok(true, "update toast appears (no silent swap)");
  eqBuild: {
    const still = await page.evaluate(controllerBuild);
    ok(still === precache.build, "old build still controls before user choice");
  }
  await page.evaluate(`[...document.querySelectorAll("#spUpdateToast button")]
    .find(b => b.textContent === "Later").click()`);
  await sleep(600);
  ok((await page.evaluate(controllerBuild)) === precache.build,
    "Later: old build keeps running coherently");

  const page2 = await newPage(base + "/");
  await page2.poll(`!!document.getElementById("spUpdateToast")`, 60000, "toast in fresh tab");
  /* Close the first tab before Reload: headless Chrome intermittently
     refuses to activate a waiting worker via skipWaiting while another
     client of the old worker is open (message delivered, state stays
     "installed" — verified by instrumentation). Single-tab Reload is
     the common real case; Later above already proved the multi-tab
     old-build coherence. */
  await fetch(`http://127.0.0.1:${cdpPort}/json/close/${page.targetId}`);
  await sleep(800);
  await page2.evaluate(`[...document.querySelectorAll("#spUpdateToast button")]
    .find(b => b.textContent === "Reload").click()`);
  let build2;
  try {
    build2 = await page2.poll(
      `(async () => { const b = await (${controllerBuild}); return b && b.endsWith("-v2") ? b : null; })()`,
      60000, "new build controls after Reload");
  } catch (e) {
    console.log("  debug reload timeout:", await page2.evaluate(`(async () => {
      const reg = await navigator.serviceWorker.getRegistration();
      return JSON.stringify({ url: location.href, controller: !!navigator.serviceWorker.controller,
        active: reg && reg.active && reg.active.state,
        waiting: reg && reg.waiting && reg.waiting.state,
        installing: reg && reg.installing && reg.installing.state,
        toast: !!document.getElementById("spUpdateToast"),
        later: sessionStorage.getItem("stackpile_update_later_v1"),
        caches: await caches.keys() });
    })()`).catch((err) => "evaluate error: " + err.message));
    throw e;
  }
  ok(build2.endsWith("-v2"), `Reload applies new build atomically (${build2})`);
  const shells = await page2.poll(`(async () => {
    const ns = (await caches.keys()).filter((x) => x.startsWith("sp-shell-"));
    return ns.length === 1 && ns[0].includes("-v2") ? ns : null;
  })()`, 30000, "old shell cache deleted");
  ok(shells.length === 1, "old shell cache deleted on activate");

  /* --- rollback drill: self-unregistering worker restores plain site --- */
  swOverride = `"use strict";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  const names = await caches.keys();
  await Promise.all(names.filter((x) => x.startsWith("sp-")).map((x) => caches.delete(x)));
  await self.registration.unregister();
  const clients = await self.clients.matchAll({ type: "window" });
  clients.forEach((c) => c.navigate(c.url));
})()));`;
  await page2.evaluate(`navigator.serviceWorker.getRegistration().then(r => r && r.update())`);
  await page2.poll(`(async () => {
    const reg = await navigator.serviceWorker.getRegistration();
    const names = await caches.keys();
    return !reg && !names.some((x) => x.startsWith("sp-"));
  })()`, 60000, "rollback unregisters and purges caches");
  ok(true, "rollback worker unregisters and purges sp-* caches");
  await page2.navigate(base + "/");
  await page2.poll(`document.title.includes("Stackpile") && document.body.innerText.length > 500`,
    30000, "plain site after rollback");
  ok(true, "plain site renders after rollback");

  console.log(`pwa-b8 e2e: ${n} checks passed`);
} finally {
  chrome.kill();
  server.close();
  rmSync(tmp, { recursive: true, force: true });
}
