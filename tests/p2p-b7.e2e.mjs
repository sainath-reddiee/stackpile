/* B7 e2e: headless Chromium, two pages, real WebRTC loopback.
   Serves the tree locally with /api/signal/* backed by the real signalling
   service over an in-memory SQLite D1 fake — the same code Cloudflare runs.
   Covers: manual offer/answer transfer, room create/join/approve/transfer,
   whiteboard op + chat over the channel, tool UI render, mobile 390 layout,
   dark theme. Cross-network NAT behaviour cannot be tested here and stays
   on the VERIFY-LIVE list.
   Run: node tests/p2p-b7.e2e.mjs (CHROME_PATH overrides the browser) */
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import http from "node:http";
import { createServer as netServer } from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";
import * as signal from "../functions/_lib/signal/service.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let n = 0;
const ok = (cond, msg) => { if (!cond) throw new Error("FAIL: " + msg); n++; console.log("  ok -", msg); };

const chromePath = process.env.CHROME_PATH ||
  path.join(process.env.HOME || "", ".cache/ms-playwright/manual/chrome-linux64/chrome");
if (!existsSync(chromePath)) { console.log("SKIP e2e: Chrome not found at " + chromePath); process.exit(0); }

/* D1 fake (same adapter as the unit test) */
function fakeD1() {
  const db = new DatabaseSync(":memory:");
  const wrap = (sql, params = []) => ({
    bind: (...p) => wrap(sql, p),
    async first() { return db.prepare(sql).get(...params) || null; },
    async all() { return { results: db.prepare(sql).all(...params) }; },
    async run() {
      const r = db.prepare(sql).run(...params);
      return { meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } };
    },
  });
  return { prepare: (sql) => wrap(sql),
    async batch(stmts) { const out = []; for (const s of stmts) out.push(await s.run()); return out; } };
}
const env = { SIGNAL_DB: fakeD1() };
const ACTIONS = {
  ice: (req, b) => signal.iceServers(env, req, b),
  rooms: (req, b) => signal.createRoom(env, req, b),
  join: (req, b) => signal.joinRoom(env, req, b),
  decide: (req, b) => signal.decide(env, b),
  poll: (req, b) => signal.poll(env, b),
  send: (req, b) => signal.send(env, b),
  invites: (req, b) => signal.createInvite(env, b),
  "invites/list": (req, b) => signal.listInvites(env, b),
  "invites/revoke": (req, b) => signal.revokeInvite(env, b),
  unlock: (req, b) => signal.unlockRoom(env, b),
  close: (req, b) => signal.closeRoom(env, b),
  leave: (req, b) => signal.leaveRoom(env, b),
};
const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css",
  ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png",
  ".xml": "application/xml", ".txt": "text/plain", ".wasm": "application/wasm" };
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://127.0.0.1");
  if (url.pathname.startsWith("/api/signal/")) {
    const action = url.pathname.slice("/api/signal/".length);
    if (action === "health") {
      const r = await signal.health(env);
      res.writeHead(r.status, { "content-type": "application/json" });
      return res.end(await r.text());
    }
    let raw = "";
    req.on("data", (c) => { raw += c; });
    req.on("end", async () => {
      const fakeReq = new Request("http://127.0.0.1" + url.pathname, {
        method: "POST", headers: { "cf-connecting-ip": "127.0.0.1" } });
      const r = await ACTIONS[action](fakeReq, JSON.parse(raw || "{}"));
      res.writeHead(r.status, { "content-type": "application/json" });
      res.end(await r.text());
    });
    return;
  }
  let file = path.join(root, decodeURIComponent(url.pathname));
  if (!existsSync(file) || statSync(file).isDirectory()) file = path.join(root, "index.html");
  res.writeHead(200, { "content-type": MIME[path.extname(file)] || "application/octet-stream" });
  res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const port = server.address().port;
const base = `http://127.0.0.1:${port}`;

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
    if (r.exceptionDetails) {
      throw new Error("evaluate failed: " + JSON.stringify(r.exceptionDetails.exception || r.exceptionDetails.text));
    }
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
}

const tmp = mkdtempSync(path.join(here, ".p2p-e2e-"));
const cdpPort = await freePort();
const chrome = spawn(chromePath, [
  "--headless=new", "--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage",
  // Sandbox has no mDNS resolution; expose local IPs so loopback ICE can pair.
  "--disable-features=WebRtcHideLocalIpsWithMdns",
  `--remote-debugging-port=${cdpPort}`, `--user-data-dir=${path.join(tmp, "profile")}`,
  "--window-size=1280,900", "about:blank",
], { stdio: "ignore" });

async function newPage(url) {
  const res = await fetch(`http://127.0.0.1:${cdpPort}/json/new?${encodeURIComponent(url)}`, { method: "PUT" });
  const target = await res.json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.addEventListener("open", resolve); ws.addEventListener("error", reject); });
  const cdp = new CDP(ws);
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
  return cdp;
}

try {
  for (let i = 0; i < 50; i++) {
    try { await (await fetch(`http://127.0.0.1:${cdpPort}/json/list`)).json(); break; }
    catch { await sleep(300); }
  }
  const a = await newPage(base + "/tool/p2p-share");
  await a.poll(`!!document.getElementById("p2pCreate")`, 30000, "p2p-share UI renders");
  ok(true, "P2P Share UI renders");
  const healthText = await a.poll(
    `(document.getElementById("p2pHealth")||{}).textContent.includes("signalling is on")`, 10000, "health on");
  ok(!!healthText, "signalling health reported on (local D1 fake)");

  /* Probe: can this machine do WebRTC at all? Sandboxes that block UDP
     (even loopback) fail a vanilla pair; channel checks then SKIP loudly
     instead of faking a pass. On a normal machine they run for real. */
  const loopback = await a.evaluate(`(async () => {
    const pc1 = new RTCPeerConnection(), pc2 = new RTCPeerConnection();
    pc1.onicecandidate = e => { if (e.candidate) pc2.addIceCandidate(e.candidate).catch(() => {}); };
    pc2.onicecandidate = e => { if (e.candidate) pc1.addIceCandidate(e.candidate).catch(() => {}); };
    const ch = pc1.createDataChannel("probe");
    let opened = false; ch.onopen = () => { opened = true; };
    const offer = await pc1.createOffer(); await pc1.setLocalDescription(offer);
    await pc2.setRemoteDescription(offer);
    const ans = await pc2.createAnswer(); await pc2.setLocalDescription(ans);
    await pc1.setRemoteDescription(ans);
    for (let i = 0; i < 24 && !opened; i++) await new Promise(r => setTimeout(r, 500));
    pc1.close(); pc2.close();
    return opened;
  })()`);
  if (!loopback) console.log("  SKIP-LOOPBACK: vanilla WebRTC cannot connect on this machine " +
    "(UDP blocked); channel transfer/chat/stroke checks skipped, signalling + UI checks still run.");

  /* --- manual loopback transfer inside one page (real RTCPeerConnection) --- */
  if (loopback) {
  const manualResult = await a.evaluate(`(async () => {
    const P = window.StackpileP2P;
    const received = [];
    let ackFn = null;
    const receiver = P.makeReceiver({
      onOffer: async () => true,
      onFile: (meta, bytes) => received.push({ name: meta.name, len: bytes.length,
        sum: bytes.reduce((s, b) => s + b, 0) }),
    });
    let guestLink = null;
    const host = await P.manualOffer({
      onMessage: (obj) => { if (obj.t === "file-ack" && ackFn) ackFn(obj.ok, obj.why); },
      onConnected: () => { window.__manualHostConnected = true; },
    });
    const guest = await P.manualAnswer(host.codeText, {
      onMessage: (obj) => receiver.handleJson(obj, (reply) => guestLink.sendJson(reply)),
      onBinary: (buf) => receiver.handleBinary(buf),
      onConnected: () => { window.__manualGuestConnected = true; },
    });
    guestLink = guest.link;
    await host.acceptAnswer(guest.codeText);
    const payload = new Uint8Array(150000).map((_, i) => i % 253);
    // wait for channel open
    for (let i = 0; i < 100 && !(window.__manualHostConnected && window.__manualGuestConnected); i++)
      await new Promise(r => setTimeout(r, 200));
    await P.sendPayload(host.link, payload,
      { name: "loopback.bin", type: "application/octet-stream", originalSize: payload.length },
      { registerAck: (id, fn) => { ackFn = fn; }, unregisterAck: () => { ackFn = null; } });
    return { connected: !!(window.__manualHostConnected && window.__manualGuestConnected),
      received, expectedSum: payload.reduce((s, b) => s + b, 0) };
  })()`);
  ok(manualResult.connected, "manual offer/answer connects (WebRTC loopback)");
  ok(manualResult.received.length === 1 && manualResult.received[0].len === 150000 &&
     manualResult.received[0].sum === manualResult.expectedSum,
     "manual transfer byte-exact with checksum ack");
  }

  /* --- room mode across two pages --- */
  await a.evaluate(`document.getElementById("p2pCreate").click()`);
  const code = await a.poll(`(document.getElementById("p2pCode")||{}).textContent.trim().length === 6 &&
    document.getElementById("p2pCode").textContent.trim()`, 15000, "room code shown");
  ok(/^[A-Z2-9]{6}$/.test(code), "room created via UI: " + code);
  const link = await a.evaluate(`document.getElementById("p2pLink").value`);
  ok(link.includes("?room=" + code) && link.includes("#k="), "share link carries fragment key");

  const b = await newPage(link.replace(/^https?:\/\/[^/]+/, base));
  await b.poll(`!!document.getElementById("p2pJoin")`, 30000, "guest UI renders");
  await b.evaluate(`document.getElementById("p2pName").value = "Guest Ada";
    document.getElementById("p2pJoin").click()`);
  await a.poll(`document.getElementById("p2pPeers").textContent.includes("Guest Ada")`, 15000, "host sees joiner");
  ok(true, "host sees pending joiner by name");
  await a.evaluate(`document.querySelector("[data-approve]").click()`);
  await b.poll(`document.getElementById("p2pStatus").textContent.length > 0`, 10000, "guest status");
  if (loopback) {
    await a.poll(`document.getElementById("p2pPeers").textContent.includes("connected")`, 30000, "host connected");
    await b.poll(`document.getElementById("p2pPeers").textContent.includes("connected")`, 30000, "guest connected");
    ok(true, "room peers connect after approval");
  } else {
    await a.poll(`document.getElementById("p2pPeers").textContent.includes("approved")`, 15000, "approved state");
    ok(true, "host approval recorded (channel connect skipped: UDP blocked)");
  }

  if (loopback) {
  // host sends a file through the UI
  await a.evaluate(`(() => {
    const dt = new DataTransfer();
    dt.items.add(new File(["fictional room transfer ".repeat(4000)], "room-demo.txt", { type: "text/plain" }));
    const input = document.getElementById("p2pFileIn");
    input.files = dt.files;
    input.dispatchEvent(new Event("change", { bubbles: true }));
  })()`);
  await a.poll(`!!document.querySelector("[data-sendto]")`, 10000, "send button");
  await a.evaluate(`document.querySelector("[data-sendto]").click()`);
  await b.poll(`!!document.querySelector(".p2p-accept")`, 20000, "guest offer prompt");
  ok(true, "guest gets accept/decline offer with file name");
  await b.evaluate(`document.querySelector(".p2p-accept").click()`);
  await b.poll(`document.getElementById("p2pReceived").textContent.includes("room-demo.txt") &&
    document.getElementById("p2pReceived").textContent.includes("checksum verified")`,
    30000, "guest received file");
  ok(true, "room file transfer completes, checksum verified");
  await a.poll(`document.getElementById("p2pStatus").textContent.includes("confirmed")`, 15000, "host ack");
  ok(true, "host sees receiver confirmation");
  }

  /* --- whiteboard room: op + chat sync --- */
  const wa = await newPage(base + "/tool/whiteboard");
  await wa.poll(`!!document.getElementById("wbCreateRoom")`, 30000, "whiteboard UI");
  ok(true, "whiteboard collaboration UI renders");
  await wa.evaluate(`document.getElementById("wbCreateRoom").click()`);
  const wbCode = await wa.poll(`(document.getElementById("wbRoomCode")||{}).textContent.trim().length === 6 &&
    document.getElementById("wbRoomCode").textContent.trim()`, 15000, "wb room code");
  const wbLink = await wa.evaluate(`document.getElementById("wbRoomLink").value`);
  const wb = await newPage(wbLink.replace(/^https?:\/\/[^/]+/, base));
  await wb.poll(`!!document.getElementById("wbJoinRoom")`, 30000, "wb guest UI");
  await wb.evaluate(`document.getElementById("wbName").value = "Board Guest";
    document.getElementById("wbJoinRoom").click()`);
  await wa.poll(`!!document.querySelector("[data-wb-approve]")`, 15000, "wb approve button");
  await wa.evaluate(`document.querySelector("[data-wb-approve]").click()`);
  await wa.poll(`document.getElementById("wbPresence").textContent.includes("Board Guest")`, 20000, "presence");
  ok(true, "whiteboard presence shows guest");
  if (loopback) {
  await sleep(2500); // let the data channel open
  await wa.evaluate(`(() => {
    const c = document.getElementById("wbCanvas");
    const r = c.getBoundingClientRect();
    const opts = (x, y) => ({ bubbles: true, clientX: r.left + x, clientY: r.top + y });
    c.dispatchEvent(new MouseEvent("mousedown", opts(60, 60)));
    c.dispatchEvent(new MouseEvent("mousemove", opts(160, 120)));
    window.dispatchEvent(new MouseEvent("mouseup", opts(160, 120)));
    document.getElementById("wbChatIn").value = "hello board";
    document.getElementById("wbChatSend").click();
  })()`);
  await wb.poll(`document.getElementById("wbChatLog").textContent.includes("hello board")`, 20000, "chat sync");
  ok(true, "whiteboard chat syncs peer-to-peer");
  const guestPixels = await wb.evaluate(`(() => {
    const c = document.getElementById("wbCanvas");
    const x = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
    let dark = 0;
    for (let i = 0; i < x.length; i += 16) if (x[i] < 120 && x[i + 3] > 0) dark++;
    return dark;
  })()`);
  ok(guestPixels > 20, "whiteboard stroke syncs to guest canvas (" + guestPixels + " dark samples)");
  }

  /* --- mobile 390 + dark --- */
  await a.send("Emulation.setDeviceMetricsOverride",
    { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await a.send("Page.navigate", { url: base + "/tool/p2p-share" });
  await a.poll(`!!document.getElementById("p2pCreate")`, 30000, "mobile UI");
  const overflow = await a.evaluate(
    `document.documentElement.scrollWidth - document.documentElement.clientWidth`);
  ok(overflow <= 1, "mobile 390: no horizontal overflow (" + overflow + "px)");
  await a.evaluate(`localStorage.setItem("stackpile_theme_v1", "dark"); location.reload()`);
  await a.poll(`!!document.getElementById("p2pCreate")`, 30000, "dark UI");
  const dark = await a.evaluate(`(() => {
    const bg = getComputedStyle(document.body).backgroundColor;
    const m = bg.match(/\\d+/g).map(Number);
    return { bg, lum: m[0] + m[1] + m[2], cls: document.documentElement.className + " " + document.body.className };
  })()`);
  ok(dark.lum < 300 || /dark/.test(dark.cls), "dark theme applies: " + JSON.stringify(dark));

  console.log(`p2p-b7 e2e: ${n} checks passed`);
} finally {
  try { chrome.kill("SIGKILL"); } catch { /* noop */ }
  server.close();
  rmSync(tmp, { recursive: true, force: true });
}
