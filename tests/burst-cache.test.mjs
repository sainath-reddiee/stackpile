/* Burst-cache regression tests (16 Dec 2026, Error 1015).
 * Rapid language switching tripped Cloudflare's 100 req/10s/IP rate
 * limit. Guards: SW delta precache (unchanged stamped shell files are
 * copied from existing caches, not refetched), SWR freshness window
 * for unstamped assets (no revalidation network hit while fresh),
 * sponsors API session cache, pwa update-check throttle, and _headers
 * caching for language packs.
 * Run: node tests/burst-cache.test.mjs */
import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert";

const root = new URL("../", import.meta.url);
const read = (p) => fs.readFileSync(new URL(p, root), "utf8");
let n = 0;
const ok = (c, m) => { assert.ok(c, m); n++; };

class FakeCache {
  constructor(store) { this.store = store; }
  key(req) { return typeof req === "string" ? new URL(req, "https://stackpile.dev").href : req.url; }
  async match(req) { const h = this.store.get(this.key(req)); return h ? h.clone() : undefined; }
  async put(req, res) { this.store.set(this.key(req), res.clone ? res.clone() : res); }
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
    async match(req) {
      for (const c of stores.values()) { const hit = await c.match(req); if (hit) return hit; }
      return undefined;
    },
  };
  const listeners = {};
  const self = {
    location: { origin: "https://stackpile.dev" },
    addEventListener: (t, fn) => { listeners[t] = fn; },
    skipWaiting: async () => {},
    clients: { claim: async () => {} },
  };
  const sandbox = { self, caches, fetch: fetchImpl, URL, Response, Request, Headers, console, Date, JSON, Promise, Set, Map, Object, Number, Error };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(read("sw.js"), sandbox);
  return { listeners, caches };
}
const evt = (extra = {}) => {
  const e = { waits: [], waitUntil(p) { e.waits.push(Promise.resolve(p)); }, ...extra };
  return e;
};

/* Delta precache: pre-seed runtime cache with every stamped precache
   URL; install must then fetch only the unstamped entries. */
{
  const precache = JSON.parse(read("assets/precache-manifest.json")).entries.map((e) => e.url);
  const stamped = precache.filter((u) => u.includes("?v="));
  const fetched = [];
  const env = makeEnv(async (url) => { fetched.push(String(url)); return new Response("x", { status: 200 }); });
  const runtime = await env.caches.open("sp-runtime-v1");
  for (const u of stamped) await runtime.put(u, new Response("cached", { status: 200 }));
  const e = evt();
  env.listeners.install(e);
  await Promise.all(e.waits);
  ok(fetched.every((u) => !u.includes("?v=")),
    "delta precache refetches no stamped file already cached: " + fetched.join(","));
  ok(fetched.length === precache.length - stamped.length,
    "only unstamped entries fetched (" + fetched.length + ")");
  const shellName = (await env.caches.keys()).find((k) => k.startsWith("sp-shell-"));
  const shell = await env.caches.open(shellName);
  ok((await shell.keys()).length === precache.length, "shell complete after delta precache");
}

/* SWR freshness: a fresh stamped entry is served with zero network;
   a stale one revalidates in the background. */
{
  let fetches = 0;
  const env = makeEnv(async () => { fetches++; return new Response("new", { status: 200 }); });
  const runtime = await env.caches.open("sp-runtime-v1");
  const url = "https://stackpile.dev/assets/i18n-blog/de.json";
  const fresh = new Response("old", { status: 200, headers: { "x-sp-cached-at": String(Date.now()) } });
  await runtime.put(url, fresh);
  const req = { url, method: "GET", mode: "cors", headers: new Headers() };
  const e = evt({ request: req, responded: null, respondWith(p) { e.responded = Promise.resolve(p); } });
  env.listeners.fetch(e);
  const res = await e.responded;
  ok((await res.text()) === "old", "fresh SWR entry served from cache");
  ok(fetches === 0, "fresh SWR entry triggers no network revalidation");

  const stale = new Response("old", { status: 200, headers: { "x-sp-cached-at": String(Date.now() - 2 * 3600 * 1000) } });
  await runtime.put(url, stale);
  const e2 = evt({ request: req, responded: null, respondWith(p) { e2.responded = Promise.resolve(p); } });
  env.listeners.fetch(e2);
  await e2.responded;
  await new Promise((r) => setTimeout(r, 20));
  ok(fetches === 1, "stale SWR entry revalidates once");
}

/* Static guards: sponsors session cache, update throttle, headers. */
const sponsors = read("assets/js/sponsors.js");
ok(sponsors.includes("sp_sponsors_api_v1") && sponsors.includes("5*60*1000"),
  "sponsors API session-cached for 5 minutes across language navigations");
const pwa = read("assets/js/pwa.js");
/* Deliberate contract (pwa.js watchRegistration): checkUpdate runs on
   register, on a 15-minute interval and on refocus, but a 5-minute
   floor (lastCheck) throttles the actual reg.update() network check,
   so refocus bursts cannot hammer /sw.js. Assert the whole contract,
   not just a variable name. */
ok(pwa.includes("function checkUpdate()") &&
   pwa.includes("Date.now() - lastCheck < 5 * 60 * 1000") &&
   pwa.includes("lastCheck = Date.now()") &&
   pwa.includes("setInterval(checkUpdate, 15 * 60 * 1000)"),
  "pwa update checks throttled to a 5-minute floor (15-minute interval)");
const headers = read("_headers");
for (const p of ["/assets/i18n-blog/*", "/assets/i18n-static/*", "/assets/i18n-*"])
  ok(headers.includes(p), "_headers caches " + p);
ok(headers.includes("max-age=3600, stale-while-revalidate=86400"),
  "language packs cached 1h + SWR");

console.log("burst-cache: " + n + " assertions passed");
