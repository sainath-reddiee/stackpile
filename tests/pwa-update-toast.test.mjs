/* PWA update-toast tests: real assets/js/pwa.js in a vm against a
 * fake DOM + service worker. Covers suppressed auto-apply -> toast,
 * Refresh click bypassing the 5-min guard once, no duplicate toast,
 * retry exhaustion -> toast, update-check throttle, loop guard.
 * Run: node tests/pwa-update-toast.test.mjs */
import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert";

const root = new URL("../", import.meta.url);
const src = fs.readFileSync(new URL("assets/js/pwa.js", root), "utf8");
let n = 0;
const ok = (c, m) => { assert.ok(c, m); n++; };
const eq = (a, b, m) => { assert.strictEqual(a, b, m); n++; };

function makeEl(tag) {
  const el = {
    tagName: tag.toUpperCase(), children: [], style: {}, listeners: {},
    id: "", className: "", textContent: "", hidden: false,
    setAttribute(k, v) { el[k] = v; },
    getAttribute() { return null; },
    appendChild(c) { c.parent = el; el.children.push(c); return c; },
    remove() {
      if (el.parent) el.parent.children = el.parent.children.filter((x) => x !== el);
      el.parent = null;
    },
    addEventListener(t, fn) { (el.listeners[t] ||= []).push(fn); },
    click() { (el.listeners.click || []).forEach((f) => f()); },
    querySelector() { return null; },
  };
  return el;
}
function findById(el, id) {
  if (!el) return null;
  if (el.id === id) return el;
  for (const c of el.children) { const hit = findById(c, id); if (hit) return hit; }
  return null;
}
function buttons(el) { return el ? el.children.filter((c) => c.tagName === "BUTTON") : []; }

function makeEnv({ reloadedAgoMs = null, waitingState = "installed" } = {}) {
  let now = 1_700_000_000_000;
  const timers = [];
  const session = new Map();
  if (reloadedAgoMs != null)
    session.set("stackpile_update_reloaded_at_v1", String(now - reloadedAgoMs));
  const storage = (map) => ({
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  });
  const worker = {
    state: waitingState, messages: [], listeners: {},
    postMessage(m) { worker.messages.push(m); },
    addEventListener(t, fn) { (worker.listeners[t] ||= []).push(fn); },
  };
  const reg = {
    waiting: worker, installing: null, updateCalls: 0, listeners: {},
    update() { reg.updateCalls++; return Promise.resolve(reg); },
    addEventListener(t, fn) { (reg.listeners[t] ||= []).push(fn); },
  };
  const swListeners = {};
  const serviceWorker = {
    controller: { state: "activated" },
    register: () => Promise.resolve(reg),
    getRegistration: () => Promise.resolve(reg),
    getRegistrations: () => Promise.resolve([reg]),
    addEventListener(t, fn) { (swListeners[t] ||= []).push(fn); },
  };
  const body = makeEl("body");
  const docListeners = {};
  const document = {
    readyState: "complete", visibilityState: "visible", body,
    documentElement: makeEl("html"),
    createElement: makeEl,
    getElementById: (id) => findById(body, id),
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener(t, fn) { (docListeners[t] ||= []).push(fn); },
  };
  document.documentElement.getAttribute = () => null;
  const windowListeners = {};
  const sandbox = {
    console, JSON, Promise, Object, Number, String, Array, Event: class {},
    setTimeout: (fn, ms) => { timers.push({ fn, ms }); return timers.length; },
    setInterval: () => 0,
    Date: class extends Date { static now() { return now; } },
    MutationObserver: class { observe() {} },
    document,
    location: {
      protocol: "https:", hostname: "stackpile.dev",
      pathname: "/", search: "", hash: "", reloads: 0,
      reload() { sandbox.location.reloads++; },
    },
    navigator: {
      serviceWorker, userAgent: "Mozilla/5.0 (iPhone)", platform: "iPhone",
      maxTouchPoints: 5, standalone: false,
    },
    localStorage: storage(new Map()),
    sessionStorage: storage(session),
    matchMedia: () => ({ matches: false }),
    requestIdleCallback: (fn) => fn(),
    addEventListener(t, fn) { (windowListeners[t] ||= []).push(fn); },
    scrollY: 0, scrollTo() {},
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(src, sandbox);
  const flush = async () => { for (let i = 0; i < 10; i++) await Promise.resolve(); };
  async function pumpTimers() {
    for (let guard = 0; guard < 50 && timers.length; guard++) {
      timers.splice(0).forEach((t) => t.fn());
      await flush();
    }
  }
  return {
    body, reg, worker, session, sandbox, flush, pumpTimers,
    advance(ms) { now += ms; },
    fireSW(t) { (swListeners[t] || []).forEach((f) => f()); },
    fireDoc(t) { (docListeners[t] || []).forEach((f) => f()); },
    toast: () => findById(body, "spUpdateToast"),
  };
}

/* 1. Suppressed auto-apply (reloaded 1 min ago) -> toast, no SKIP_WAITING */
{
  const env = makeEnv({ reloadedAgoMs: 60 * 1000 });
  await env.flush();
  ok(env.toast(), "suppressed update shows New version toast");
  ok(env.toast().children.some((c) => /New version available/.test(c.textContent)),
    "toast text says new version available");
  eq(env.worker.messages.length, 0, "suppressed: no SKIP_WAITING posted");
  eq(env.sandbox.location.reloads, 0, "suppressed: no reload");
  eq(env.reg.updateCalls, 1, "update check runs on register");

  /* duplicate: same worker re-announced -> still one toast */
  env.reg.installing = env.worker;
  (env.reg.listeners.updatefound || []).forEach((f) => f());
  (env.worker.listeners.statechange || []).forEach((f) => f());
  await env.flush();
  eq(env.body.children.filter((c) => c.id === "spUpdateToast").length, 1,
    "no duplicate toast for same waiting worker");

  /* check throttle: visible now = throttled; +5min = checks again */
  env.fireDoc("visibilitychange");
  eq(env.reg.updateCalls, 1, "visibility check throttled under 5 min");
  env.advance(5 * 60 * 1000 + 1);
  env.fireDoc("visibilitychange");
  eq(env.reg.updateCalls, 2, "visibility check after 5 min runs");

  /* Refresh click: snapshot, SKIP_WAITING, controllerchange reloads
     despite the guard, and the reload key is refreshed */
  const before = env.session.get("stackpile_update_reloaded_at_v1");
  const refresh = buttons(env.toast()).find((b) => b.textContent === "Refresh");
  ok(refresh, "toast has Refresh button");
  refresh.click();
  await env.flush();
  ok(env.session.has("stackpile_update_snapshot_v1"), "refresh snapshots inputs");
  ok(env.worker.messages.some((m) => m.type === "SKIP_WAITING"),
    "refresh posts SKIP_WAITING");
  env.fireSW("controllerchange");
  eq(env.sandbox.location.reloads, 1, "user refresh reloads bypassing 5-min guard once");
  ok(env.session.get("stackpile_update_reloaded_at_v1") !== before,
    "user refresh sets reload key (loop guard re-armed)");
  env.fireSW("controllerchange");
  eq(env.sandbox.location.reloads, 1, "second controllerchange does not reload again");
}

/* 2. Not suppressed: auto-apply as before, no toast */
{
  const env = makeEnv();
  await env.flush();
  eq(env.toast(), null, "unsuppressed update: no toast");
  ok(env.worker.messages.some((m) => m.type === "SKIP_WAITING"),
    "unsuppressed update auto-applies");
  env.fireSW("controllerchange");
  eq(env.sandbox.location.reloads, 1, "auto-apply reloads on controllerchange");
}

/* 3. Loop guard: stray controllerchange never reloads */
{
  const env = makeEnv({ reloadedAgoMs: 60 * 1000 });
  await env.flush();
  /* dismiss toast via Later, then stray controllerchange */
  buttons(env.toast()).find((b) => b.textContent === "Later").click();
  eq(env.toast(), null, "Later dismisses toast");
  env.fireSW("controllerchange");
  eq(env.sandbox.location.reloads, 0, "stray controllerchange: guard intact, no reload");
}

/* 4. Apply retries exhausted (waiting worker gone) -> toast, no reload */
{
  const env = makeEnv({ waitingState: "redundant" });
  await env.flush();
  await env.pumpTimers();
  ok(env.toast(), "failed apply after retries shows toast");
  eq(env.sandbox.location.reloads, 0, "failed apply never force-reloads");
}

console.log(`pwa-update-toast: ${n} assertions passed`);
