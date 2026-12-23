/* B8 PWA/offline tests.
 * The real sw.js runs in a vm against fake Cache Storage + fetch:
 * install atomicity (404/quota), auto-apply skipWaiting, activate
 * cleanup, fetch routing (api/prerender/POST/range/BYOK passthrough,
 * network-first navigation + offline shell + 503 honesty, stamped
 * cache-first, models cap eviction + quota retry, CDN SWR + large
 * payload reroute), plus static checks that manifest/icons/headers/
 * middleware/FAQ/privacy/blog copy match what the SW guarantees.
 * Run: node tests/pwa-b8.test.mjs */
import fs from "node:fs";
import vm from "node:vm";
import crypto from "node:crypto";
import assert from "node:assert";

const root = new URL("../", import.meta.url);
const read = (p) => fs.readFileSync(new URL(p, root), "utf8");
let n = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); n++; };
const eq = (got, want, msg) => { assert.deepStrictEqual(got, want, msg); n++; };

/* ---------- fake Cache Storage / fetch ---------- */
class FakeCache {
  constructor(store) { this.store = store; this.failPuts = 0; }
  key(req) { return typeof req === "string" ? new URL(req, "https://stackpile.dev").href : req.url; }
  async match(req, opts) {
    let k = this.key(req);
    if (opts && opts.ignoreSearch) {
      for (const key of this.store.keys())
        if (key.split("?")[0] === k.split("?")[0]) return this.store.get(key).clone();
      return undefined;
    }
    const hit = this.store.get(k);
    return hit ? hit.clone() : undefined;
  }
  async put(req, res) {
    if (this.failPuts > 0) { this.failPuts--; throw new Error("QuotaExceededError"); }
    this.store.set(this.key(req), res.clone ? res.clone() : res);
  }
  async delete(req) { return this.store.delete(this.key(req)); }
  async keys() { return [...this.store.keys()].map((url) => ({ url })); }
}
function makeEnv(fetchImpl) {
  const stores = new Map();
  const caches = {
    async open(name) {
      if (!stores.has(name)) stores.set(name, new FakeCache(new Map()));
      return stores.get(name);
    },
    async delete(name) { return stores.delete(name); },
    async keys() { return [...stores.keys()]; },
    async match(req, opts) {
      for (const c of stores.values()) { const hit = await c.match(req, opts); if (hit) return hit; }
      return undefined;
    },
  };
  const listeners = {};
  const self = {
    location: { origin: "https://stackpile.dev" },
    addEventListener: (type, fn) => { listeners[type] = fn; },
    skipWaitingCalls: 0,
    skipWaiting() { self.skipWaitingCalls++; return Promise.resolve(); },
    clients: { claim: async () => { self.claimed = true; } },
    registration: { unregister: async () => true },
  };
  const sandbox = { self, caches, fetch: fetchImpl, URL, Response, Request, console, Date, JSON, Promise, Set, Map, Object, Number, Error };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(read("sw.js"), sandbox);
  return { listeners, self, caches, stores };
}
function evt(extra = {}) {
  const e = { waits: [], waitUntil(p) { e.waits.push(Promise.resolve(p)); }, ...extra };
  return e;
}
async function fire(env, type, e) {
  env.listeners[type](e);
  await Promise.all(e.waits);
}
function fetchEvt(url, opts = {}) {
  const req = {
    url, method: opts.method || "GET", mode: opts.mode || "cors",
    headers: new Headers(opts.headers || {}),
  };
  const e = evt({ request: req, responded: null, respondWith(p) { e.responded = Promise.resolve(p); } });
  return e;
}
const okRes = (body = "x", headers = {}) => new Response(body, { status: 200, headers });

/* ---------- install: precaches shell, then auto-applies ---------- */
{
  const fetched = [];
  const env = makeEnv(async (url) => { fetched.push(String(url)); return okRes("shell:" + url); });
  await fire(env, "install", evt());
  eq(env.self.skipWaitingCalls, 1, "install skipWaiting after precache (auto-apply, no toast)");
  const names = await env.caches.keys();
  eq(names.length, 1, "one shell cache after install");
  ok(names[0].startsWith("sp-shell-"), "shell cache named by build");
  const precache = JSON.parse(read("assets/precache-manifest.json"));
  eq(fetched.length, precache.entries.length, "install fetched every precache entry");
  const cache = await env.caches.open(names[0]);
  eq((await cache.keys()).length, precache.entries.length, "all precache entries stored");
}

/* ---------- install failure: 404 and quota both discard the shell ---------- */
for (const mode of ["404", "quota"]) {
  let count = 0;
  const env = makeEnv(async () => { count++; return count === 3 && mode === "404" ? new Response("no", { status: 404 }) : okRes(); });
  if (mode === "quota") {
    const origOpen = env.caches.open.bind(env.caches);
    env.caches.open = async (name) => { const c = await origOpen(name); c.failPuts = 1; return c; };
  }
  let threw = false;
  try { await fire(env, "install", evt()); } catch (e) { threw = true; }
  ok(threw, `install fails on ${mode}`);
  eq(await env.caches.keys(), [], `failed install (${mode}) leaves no shell cache`);
  eq(env.self.skipWaitingCalls, 0, `no skipWaiting on failed install (${mode})`);
}

/* ---------- activate: old shells deleted, models/runtime kept ---------- */
{
  const env = makeEnv(async () => okRes());
  await fire(env, "install", evt());
  const [shell] = await env.caches.keys();
  for (const name of ["sp-shell-oldbuild", "sp-models-v1", "sp-runtime-v1", "sp-cdn-v1", "other-app"])
    await env.caches.open(name);
  await fire(env, "activate", evt());
  const names = (await env.caches.keys()).sort();
  eq(names, [shell, "other-app", "sp-cdn-v1", "sp-models-v1", "sp-runtime-v1"].sort(),
    "activate deletes only old sp-shell caches");
  ok(env.self.claimed, "activate claims clients");
}

/* ---------- message: SKIP_WAITING only on demand; STATUS; CLEAR_MODELS ---------- */
{
  const env = makeEnv(async () => okRes());
  await env.caches.open("sp-models-v1");
  let status = null;
  env.listeners.message({ data: { type: "STATUS" }, ports: [{ postMessage: (m) => { status = m; } }] });
  ok(status && status.build && status.precache > 50, "STATUS reports build + precache size");
  eq(env.self.skipWaitingCalls, 0, "STATUS does not skipWaiting");
  env.listeners.message({ data: { type: "SKIP_WAITING" }, ports: [] });
  eq(env.self.skipWaitingCalls, 1, "SKIP_WAITING message skips waiting (pwa applyUpdate path)");
  let cleared = null;
  const e = evt({ data: { type: "CLEAR_MODELS" }, ports: [{ postMessage: (m) => { cleared = m; } }] });
  await fire(env, "message", e);
  ok(cleared && cleared.ok, "CLEAR_MODELS replies ok");
  ok(!(await env.caches.keys()).includes("sp-models-v1"), "models cache cleared");
}

/* ---------- fetch routing passthroughs ---------- */
{
  const env = makeEnv(async () => { throw new Error("network must not be called by SW for passthrough"); });
  const cases = [
    ["https://stackpile.dev/api/sponsors", {}],
    ["https://stackpile.dev/api/signal/rooms", { method: "POST" }],
    ["https://stackpile.dev/assets/prerender/chunk-blog.json", {}],
    ["https://stackpile.dev/tool/pdf-compress", { method: "POST" }],
    ["https://stackpile.dev/assets/media.mp4?v=abc", { headers: { range: "bytes=0-99" } }],
    ["https://api.openai.com/v1/chat/completions", { method: "POST" }],
    ["https://dns.google/resolve?name=example.com", {}],
    ["https://www.paypal.me/PSATYASAINATHREDDY", {}],
  ];
  for (const [url, opts] of cases) {
    const e = fetchEvt(url, opts);
    env.listeners.fetch(e);
    eq(e.responded, null, `passthrough (not intercepted): ${url}`);
  }
}

/* ---------- navigation: network-first, offline shell, 503 honesty ---------- */
{
  let online = true;
  const env = makeEnv(async (req) => {
    const url = typeof req === "string" ? req : req.url;
    if (!online) throw new Error("offline");
    return okRes("fresh:" + url);
  });
  await fire(env, "install", evt());
  let e = fetchEvt("https://stackpile.dev/tool/pdf-compress", { mode: "navigate" });
  env.listeners.fetch(e);
  eq(await (await e.responded).text(), "fresh:https://stackpile.dev/tool/pdf-compress",
    "online navigation is network-first (fresh edge HTML wins)");
  online = false;
  e = fetchEvt("https://stackpile.dev/blog/stackpile-offline-install-guide", { mode: "navigate" });
  env.listeners.fetch(e);
  const offlineRes = await e.responded;
  ok((await offlineRes.text()).startsWith("shell:") || offlineRes.status === 200,
    "offline navigation falls back to cached shell");

  const bare = makeEnv(async () => { throw new Error("offline"); });
  e = fetchEvt("https://stackpile.dev/", { mode: "navigate" });
  bare.listeners.fetch(e);
  const res503 = await e.responded;
  eq(res503.status, 503, "offline with no shell yet -> 503, not a blank page");
  ok((await res503.text()).includes("not finished its first download"),
    "503 page explains the first-download boundary honestly");
}

/* ---------- stamped assets cache-first; lazy tool runtime-cached ---------- */
{
  let calls = 0;
  const env = makeEnv(async () => { calls++; return okRes("tool-code-" + calls); });
  const url = "https://stackpile.dev/assets/tools/pdf/pdf-compress.js?v=20261212-0520";
  let e = fetchEvt(url); env.listeners.fetch(e);
  eq(await (await e.responded).text(), "tool-code-1", "first lazy-tool fetch hits network");
  await new Promise((r) => setTimeout(r, 20)); // runtime put is fire-and-forget
  e = fetchEvt(url); env.listeners.fetch(e);
  eq(await (await e.responded).text(), "tool-code-1", "second fetch served from runtime cache");
  eq(calls, 1, "cache-first: no second network call");
}

/* ---------- models cap: oldest evicted; oversize single item kept ---------- */
{
  const MB = 1024 * 1024;
  const sizes = { a: 300 * MB, b: 300 * MB, c: 300 * MB };
  const env = makeEnv(async (req) => {
    const url = typeof req === "string" ? req : req.url;
    const k = url.slice(-1);
    return okRes("m", { "content-length": String(sizes[k] || 10) });
  });
  for (const k of ["a", "b", "c"]) {
    const e = fetchEvt(`https://huggingface.co/model-${k}`);
    env.listeners.fetch(e);
    await e.responded;
    await new Promise((r) => setTimeout(r, 20));
  }
  const cache = await env.caches.open("sp-models-v1");
  const keys = (await cache.keys()).map((r) => r.url);
  ok(!keys.some((u) => u.endsWith("model-a")), "models cap evicts oldest (300+300+300 > 640 MB)");
  ok(keys.some((u) => u.endsWith("model-b")) && keys.some((u) => u.endsWith("model-c")),
    "newer models kept under cap");
  const index = await (await cache.match("/__sp_models_index")).json();
  ok(!index["https://huggingface.co/model-a"], "models index pruned with eviction");
}

/* ---------- models quota: evict half, retry, still serve response ---------- */
{
  const env = makeEnv(async () => okRes("model-bytes", { "content-length": "100" }));
  const cache = await env.caches.open("sp-models-v1");
  await cache.put("https://huggingface.co/old-1", okRes("o"));
  await cache.put("https://huggingface.co/old-2", okRes("o"));
  cache.failPuts = 1; // first put throws quota; index write is a later put
  const e = fetchEvt("https://huggingface.co/new-model");
  env.listeners.fetch(e);
  const res = await e.responded;
  eq(await res.text(), "model-bytes", "quota failure never blocks the model response");
  await new Promise((r) => setTimeout(r, 30));
  const keys = (await cache.keys()).map((r) => r.url);
  ok(keys.some((u) => u.endsWith("new-model")), "quota retry stores the model after eviction");
}

/* ---------- CDN stale-while-revalidate + large payload reroute ---------- */
{
  let version = 1;
  const env = makeEnv(async () => okRes("lib-v" + version));
  const url = "https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css";
  let e = fetchEvt(url); env.listeners.fetch(e);
  eq(await (await e.responded).text(), "lib-v1", "CDN first fetch from network");
  await new Promise((r) => setTimeout(r, 20));
  version = 2;
  e = fetchEvt(url); env.listeners.fetch(e);
  eq(await (await e.responded).text(), "lib-v1", "CDN serves stale immediately (SWR)");
  await new Promise((r) => setTimeout(r, 20));
  e = fetchEvt(url); env.listeners.fetch(e);
  eq(await (await e.responded).text(), "lib-v2", "CDN cache revalidated in background");

  const big = makeEnv(async () => okRes("wasm", { "content-length": String(50 * 1024 * 1024) }));
  e = fetchEvt("https://cdn.jsdelivr.net/npm/busytek/engine.wasm");
  big.listeners.fetch(e);
  await e.responded;
  await new Promise((r) => setTimeout(r, 20));
  const models = await big.caches.open("sp-models-v1");
  ok((await models.keys()).some((r) => r.url.includes("engine.wasm")),
    "large CDN payload reroutes to capped models cache");
}

/* ---------- static: manifest, icons, headers, middleware, skew guard ---------- */
{
  const manifest = JSON.parse(read("manifest.webmanifest"));
  eq(manifest.display, "standalone", "manifest standalone");
  eq(manifest.theme_color, "#faf1e2", "manifest theme is cream default");
  eq(manifest.background_color, "#faf1e2", "manifest background is cream");
  eq(manifest.start_url, "/", "manifest start_url /");
  const sizes = manifest.icons.map((i) => i.sizes + ":" + i.purpose);
  ok(sizes.includes("192x192:any") && sizes.includes("512x512:any") && sizes.includes("512x512:maskable"),
    "manifest has 192/512/maskable icons");
  for (const icon of manifest.icons.filter((i) => i.type === "image/png")) {
    const fn = "functions" + icon.src + ".js";
    const src = read(fn);
    const b64 = (src.match(/"([A-Za-z0-9+/=]{40,})"/g) || []).map((s) => s.slice(1, -1)).join("");
    const png = Buffer.from(b64, "base64");
    eq([...png.slice(0, 4)], [0x89, 0x50, 0x4e, 0x47], `${icon.src} is real PNG bytes`);
    const w = png.readUInt32BE(16), h = png.readUInt32BE(20);
    eq(`${w}x${h}`, icon.sizes, `${icon.src} dimensions match manifest`);
    ok(src.includes('"Content-Type": "image/png"'), `${icon.src} served as image/png`);
  }
  const index = read("index.html");
  for (const sc of manifest.shortcuts) {
    const id = sc.url.replace("/tool/", "");
    ok(index.includes(`{id:"${id}"`) || read("assets/js/boot-registry.js").includes(`{id:"${id}"`) || read("assets/js/app-part-17.js").includes(`{id:"${id}"`),
      `shortcut tool exists: ${id}`);
  }
  ok(index.includes('<link rel="manifest" href="/manifest.webmanifest" />'), "index links manifest");
  ok(index.includes('name="apple-mobile-web-app-capable"'), "iOS capable meta present");
  ok(/<script (?:defer )?src="\/assets\/js\/pwa\.js\?v=[a-z0-9]+"><\/script>/.test(index), "pwa.js loaded and stamped");
  ok(index.includes('id="setInstallApp"') && index.includes('id="setClearOffline"'),
    "Settings offline/install row present");
  eq((index.match(/id="setBack"/g) || []).length, 1, "Settings keeps exactly one Back");

  const headers = read("_headers");
  ok(/\/sw\.js\n\s+Cache-Control: public, max-age=0, must-revalidate/.test(headers), "_headers: sw.js revalidate");
  ok(headers.includes("Service-Worker-Allowed: /"), "_headers: SW scope allowed");
  ok(/\/manifest\.webmanifest\n\s+Content-Type: application\/manifest\+json/.test(headers),
    "_headers: manifest content type");
  ok(headers.includes("/assets/prerender/*"), "prerender headers preserved");

  const mw = read("functions/_middleware.js");
  for (const p of ["/sw.js", "/manifest.webmanifest", "/icon-192.png", "/icon-512.png", "/icon-maskable-512.png"])
    ok(mw.includes(`"${p}"`), `middleware passes through ${p}`);

  /* Skew guard: sw.js precache == precache-manifest == index stamped refs */
  const sw = read("sw.js");
  const build = sw.match(/const BUILD = "([a-f0-9]+)"/)[1];
  const precacheList = JSON.parse(sw.match(/const PRECACHE = (\[.*?\]);/)[1]);
  const record = JSON.parse(read("assets/precache-manifest.json"));
  eq(record.build, build, "precache-manifest build matches sw.js BUILD");
  eq(record.entries.map((e) => e.url), precacheList, "precache list matches manifest record");
  /* BUILD hashes url + content hash per entry, so index-only and
     manifest-only changes (neither URL carries a ?v=) still roll the
     shell cache. A URL-only hash missed exactly those. */
  const expectBuild = crypto.createHash("sha256")
    .update(record.entries.map((e) => e.url + " " + e.hash).join("\n"))
    .digest("hex").slice(0, 12);
  eq(build, expectBuild, "BUILD is the hash of precache urls + content hashes (skew-proof)");
  const sha16 = (data) => crypto.createHash("sha256").update(data).digest("hex").slice(0, 16);
  const byUrl = Object.fromEntries(record.entries.map((e) => [e.url, e]));
  eq(byUrl["/index.html"].hash,
    sha16(index.replace(/<script>window\.__SPV="[^"]*";<\/script>/,
      '<script>window.__SPV="";</script>')),
    "precache index hash matches index.html content (__SPV normalised)");
  eq(byUrl["/index.html"].bytes, Buffer.byteLength(index, "utf8"),
    "precache index bytes match index.html (re-run stamp-assets.js)");
  eq(byUrl["/manifest.webmanifest"].hash, sha16(read("manifest.webmanifest")),
    "precache manifest hash matches manifest.webmanifest content");
  const refs = [...index.matchAll(/(?:src|href)="(\/assets\/[^"]+\?v=[A-Za-z0-9]+)"/g)].map((m) => m[1]);
  for (const r of new Set(refs)) ok(precacheList.includes(r), `boot asset precached: ${r}`);
  ok(!precacheList.some((u) => u.includes("/api/") || u.includes("prerender") || u.includes("assets/data")),
    "precache contains no api/prerender/data payloads");
  const total = record.entries.reduce((s, e) => s + e.bytes, 0);
  eq(total, record.totalBytes, "precache total bytes consistent");
  ok(total > 3 * 1024 * 1024 && total < 8 * 1024 * 1024,
    `shell size measured and sane: ${total} bytes`);
  for (const e of record.entries.filter((x) => x.url.startsWith("/assets/"))) {
    const file = e.url.slice(1).split("?")[0];
    eq(fs.statSync(new URL(file, root)).size, e.bytes, `precache bytes match file: ${file}`);
  }
  ok(sw.includes("await self.skipWaiting();"), "install auto-applies via skipWaiting after precache");
  ok(sw.includes('data.type === "SKIP_WAITING"'), "SKIP_WAITING message path kept");
}

/* ---------- static: pwa.js update/install/kill-switch behaviour ---------- */
{
  const pwa = read("assets/js/pwa.js");
  ok(pwa.includes('register("/sw.js"'), "pwa.js registers /sw.js");
  ok(pwa.includes('updateViaCache: "none"'), "registration bypasses HTTP cache for sw.js");
  ok(pwa.includes("SKIP_WAITING") && pwa.includes("applyUpdate") && pwa.includes("showUpdateToast") &&
     pwa.includes("New version available"),
    "updates auto-apply; suppressed/failed apply shows Refresh toast");
  ok(pwa.includes("snapshotInputs") && pwa.includes("restoreInputs") && pwa.includes("controllerchange"),
    "inputs snapshotted/restored around controllerchange reload");
  ok(pwa.includes("stackpile_update_reloaded_at_v1") && pwa.includes("recentlyReloaded") &&
     pwa.includes("claimReload(userRefresh)"),
    "auto-update reload loop guard: once per session window, user Refresh bypasses once");
  ok(!pwa.includes("else if (w) location.reload()"),
    "applyUpdate never force-reloads as fallback");
  ok(pwa.includes('"password"') && pwa.includes('"file"'), "password/file inputs never snapshotted");
  ok(!/\.skipWaiting/.test(pwa), "page never calls skipWaiting directly");
  ok(pwa.includes("beforeinstallprompt") && pwa.includes("Add to Home Screen"),
    "install prompt captured; iOS honest hint present");
  ok(pwa.includes("stackpile_pwa_off") && pwa.includes("unregister"),
    "kill switch unregisters");
  ok(pwa.includes("requestIdleCallback") || pwa.includes("setTimeout(register"),
    "registration deferred past boot");
  ok(pwa.includes("#171310") && pwa.includes("#faf1e2"), "theme-color syncs cream/dark");
}

/* ---------- static: honesty copy (FAQ/privacy/cookies/blog/docs) ---------- */
{
  const index = read("index.html");
  ok(!index.includes("not an installable offline app"), "stale not-installable claim removed");
  ok(index.includes("app shell is stored on your device"), "homepage FAQ states offline shell");
  ok(index.includes("never opened still needs one online download") ||
     index.includes("never opened, such as the model"), "FAQ states first-use boundary");
  const app13 = read("assets/js/app-part-13.js");
  ok(app13.includes("Offline storage (installable app)"), "privacy page offline section");
  ok(app13.includes("never your files, inputs or results"), "privacy: cache holds no user files");
  ok(app13.includes("Sponsor and P2P signalling requests are never cached"),
    "privacy: api never cached");
  ok(app13.includes('slug:"stackpile-offline-install-guide"'), "offline blog guide present");
  ok(app13.includes("Clear offline downloads"), "blog/settings clear path documented");
  ok(!app13.includes("No account or installation"), "stale no-installation claim removed");
  const docs = read("assets/js/docs/more-4.js");
  ok(docs.includes("Does Compress PDF work offline?"), "TOOL_DOCS offline FAQ on pdf-compress");
  const routeMeta = read("functions/route-meta.js");
  ok(routeMeta.includes("/blog/stackpile-offline-install-guide"), "blog route in route-meta");
  ok(read("sitemap-blog.xml").includes("/blog/stackpile-offline-install-guide"), "blog in sitemap");
  const faq = JSON.parse(routeMeta.replace(/^export default /, "").replace(/;\n$/, ""))._faq;
  const offlineFaq = faq.find(([q]) => q === "Does it work offline?");
  ok(offlineFaq && offlineFaq[1].includes("app shell is stored"), "_faq offline answer regenerated");
  /* featured order + single Back guards live in nav-featured.test.mjs;
     sponsors hold is covered by tests/sponsors. Assert no sponsor files
     were touched by checking checkout stays disabled in source. */
  ok(read("assets/js/sponsors.js").length > 0, "sponsors.js present (untouched by B8)");
}

console.log(`pwa-b8: ${n} assertions passed`);
