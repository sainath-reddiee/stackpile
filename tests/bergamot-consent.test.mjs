/* Bergamot consent-sheet regression tests.
 *
 * Bug: the consent card used to be injected under #langStatus inside
 * #langModal, and the language pick handler closes that modal
 * immediately — so the Download button was never tappable and the
 * pending promise never resolved. The sheet must live on <body>,
 * fixed above the modal, and resolve on decline / success / close
 * after failure, with Retry keeping it open on error.
 *
 * No jsdom in this repo: a minimal fake DOM (the adapter builds the
 * sheet with createElement/textContent) plus mocked fetch, Cache
 * Storage and crypto.subtle.digest. Digest is mocked to return the
 * pinned hash for whichever model file's name is in the payload, so
 * checksum verification runs for real against the registry.
 */
import assert from "node:assert";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);

/* ---------- minimal fake DOM ---------- */
class FakeEl {
  constructor(tag) {
    this.tagName = tag.toUpperCase();
    this.children = [];
    this.parentNode = null;
    this.style = {};
    this.attrs = {};
    this._text = "";
    this.hidden = false;
    this.disabled = false;
    this.id = "";
    this.className = "";
    this.onclick = null;
    this.value = 0;
  }
  set textContent(v) { this._text = String(v); this.children = []; }
  get textContent() {
    return this._text + this.children.map((c) => c.textContent).join("");
  }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  appendChild(c) { c.parentNode = this; this.children.push(c); return c; }
  removeChild(c) {
    this.children = this.children.filter((x) => x !== c);
    c.parentNode = null;
    return c;
  }
  focus() { this.focused = true; }
  querySelectorAll(sel) {
    const out = [];
    const walk = (n) => n.children.forEach((c) => {
      if (sel.startsWith("#") ? c.id === sel.slice(1) : c.tagName === sel.toUpperCase()) out.push(c);
      walk(c);
    });
    walk(this);
    return out;
  }
}
const body = new FakeEl("body");
const langModal = new FakeEl("div");
langModal.id = "langModal";
langModal.hidden = true; /* pick handler already closed it */
const langStatus = new FakeEl("p");
langStatus.id = "langStatus";
langModal.appendChild(langStatus);
body.appendChild(langModal);

globalThis.document = {
  body,
  readyState: "complete",
  createElement: (t) => new FakeEl(t),
  getElementById: (id) => body.querySelectorAll("#" + id)[0] || null,
  addEventListener: () => {},
};

/* ---------- mocked Cache Storage / fetch / digest / persist ---------- */
const store = new Map();
let putError = null;
globalThis.caches = {
  open: async () => ({
    match: async (url) => store.get(url) || undefined,
    put: async (url, res) => {
      if (putError) { const e = putError; putError = null; throw e; }
      store.set(url, res);
    },
    delete: async (url) => store.delete(url),
  }),
  delete: async () => { store.clear(); return true; },
};
let persistCalls = 0;
Object.defineProperty(globalThis, "navigator", {
  value: { storage: { persist: async () => { persistCalls++; return true; } } },
  configurable: true,
});

let fetchMode = "ok"; /* ok | network-fail-once | hang */
let progressSeen = "";
globalThis.fetch = async (url, opts) => {
  const sheet = globalThis.document.getElementById("bergamotConsent");
  if (sheet && /Downloading… \d+%/.test(sheet.textContent))
    progressSeen = sheet.textContent;
  if (fetchMode === "network-fail-once") {
    fetchMode = "ok";
    throw new TypeError("Failed to fetch");
  }
  if (fetchMode === "hang") {
    return new Promise((_, reject) => {
      const sig = opts && opts.signal;
      if (sig) sig.addEventListener("abort", () => {
        const e = new Error("The operation was aborted");
        e.name = "AbortError";
        reject(e);
      });
    });
  }
  const payload = new TextEncoder().encode(url.split("/").pop());
  return {
    ok: true,
    status: 200,
    body: null,
    arrayBuffer: async () =>
      payload.buffer.slice(payload.byteOffset, payload.byteOffset + payload.byteLength),
  };
};

/* digest: payload is the filename; return that file's pinned hash */
const B0 = require("../assets/js/bergamot.js");
const hashByFile = {};
for (const m of Object.values(B0.MODELS))
  for (const f of Object.values(m.files)) hashByFile[f[0]] = f[2];
const realSubtle = globalThis.crypto.subtle;
Object.defineProperty(globalThis.crypto, "subtle", {
  value: {
    digest: async (_algo, buf) => {
      const name = new TextDecoder().decode(new Uint8Array(buf));
      const hex = hashByFile[name];
      assert.ok(hex, "digest of unexpected payload: " + name);
      return new Uint8Array(hex.match(/../g).map((h) => parseInt(h, 16))).buffer;
    },
  },
  configurable: true,
});
const B = B0;

const tick = () => new Promise((r) => setTimeout(r, 10));
function sheet() { return globalThis.document.getElementById("bergamotConsent"); }
function btn(id) {
  const s = sheet();
  assert.ok(s, "consent sheet present");
  const b = s.querySelectorAll("#" + id)[0];
  assert.ok(b, id + " present");
  return b;
}
let passed = 0;
async function t(name, fn) { await fn(); passed++; console.log("ok -", name); }

await t("pick -> modal closed, sheet still visible on body, download succeeds", async () => {
  const p = B.ensure("hi");
  await tick();
  const s = sheet();
  assert.ok(s, "sheet exists after language pick");
  assert.strictEqual(s.parentNode, body, "sheet is on body, not inside #langModal");
  assert.strictEqual(langModal.hidden, true, "modal is closed (the original bug setup)");
  assert.match(s.style.cssText, /position:fixed/);
  assert.match(s.style.cssText, /bottom:0/);
  assert.match(s.style.cssText, /z-index:2147483000/);
  assert.match(s.style.cssText, /safe-area-inset-bottom/);
  assert.match(s.style.cssText, /overflow-y:auto/);
  assert.match(s.textContent, /Hindi/);
  assert.match(btn("bergamotDownload").textContent, /Download 2[0-9.]+ MB/);
  btn("bergamotDownload").onclick();
  assert.strictEqual(await p, true, "ensure resolves true after download");
  assert.strictEqual(sheet(), null, "sheet removed after success");
  assert.match(progressSeen, /Downloading… \d+%/, "progress % was shown");
  assert.ok(persistCalls >= 1, "navigator.storage.persist() requested");
  assert.strictEqual(await B.isDownloaded("hi"), true);
  assert.strictEqual(await B.ensure("hi"), true, "already downloaded: no prompt");
  assert.strictEqual(sheet(), null);
});

await t("decline resolves false and clears pending for next pick", async () => {
  const p = B.ensure("fr");
  await tick();
  btn("bergamotDecline").onclick();
  assert.strictEqual(await p, false);
  assert.strictEqual(sheet(), null);
});

await t("switching language replaces pending consent", async () => {
  const pFr = B.ensure("fr");
  await tick();
  assert.match(sheet().textContent, /French/);
  const pDe = B.ensure("de");
  await tick();
  assert.strictEqual(await pFr, false, "replaced promise resolves false");
  assert.strictEqual(body.querySelectorAll("#bergamotConsent").length, 1, "one sheet only");
  assert.match(sheet().textContent, /German/);
  btn("bergamotDecline").onclick();
  assert.strictEqual(await pDe, false);
});

await t("network failure keeps sheet open with reason + Retry, retry succeeds", async () => {
  fetchMode = "network-fail-once";
  const p = B.ensure("es");
  await tick();
  btn("bergamotDownload").onclick();
  await tick(); await tick();
  const s = sheet();
  assert.ok(s, "sheet stays open after failure");
  assert.match(s.textContent, /Network problem/);
  assert.match(btn("bergamotDownload").textContent, /Retry/);
  assert.strictEqual(btn("bergamotDownload").disabled, false);
  btn("bergamotDownload").onclick();
  assert.strictEqual(await p, true, "retry completes the download");
  assert.strictEqual(sheet(), null);
});

await t("quota failure is named clearly, Close resolves false", async () => {
  const q = new Error("Quota exceeded");
  q.name = "QuotaExceededError";
  putError = q;
  const p = B.ensure("te");
  await tick();
  btn("bergamotDownload").onclick();
  await tick(); await tick();
  assert.ok(sheet(), "sheet stays open after quota failure");
  assert.match(sheet().textContent, /Not enough storage space/);
  assert.match(btn("bergamotDownload").textContent, /Retry/);
  btn("bergamotDecline").onclick(); /* labelled Close after failure */
  assert.strictEqual(await p, false);
  assert.strictEqual(sheet(), null);
});

await t("cancel during download shows cancelled + Retry, Close resolves false", async () => {
  fetchMode = "hang";
  const p = B.ensure("ja");
  await tick();
  btn("bergamotDownload").onclick();
  await tick();
  assert.match(btn("bergamotDecline").textContent, /Cancel/);
  btn("bergamotDecline").onclick();
  await tick(); await tick();
  fetchMode = "ok";
  assert.ok(sheet(), "sheet stays open after cancel");
  assert.match(sheet().textContent, /cancelled/i);
  assert.match(btn("bergamotDownload").textContent, /Retry/);
  btn("bergamotDecline").onclick();
  assert.strictEqual(await p, false);
  assert.strictEqual(sheet(), null);
});

await t("friendlyError classifies checksum / quota / network", async () => {
  assert.match(B.friendlyError(new Error("Checksum mismatch — download discarded.")), /Checksum/);
  const q = new Error("x"); q.name = "QuotaExceededError";
  assert.match(B.friendlyError(q), /storage space/i);
  assert.match(B.friendlyError(new Error("Download failed (503) for x.bin")), /Network/);
});

console.log(`bergamot-consent: ${passed} passed`);
