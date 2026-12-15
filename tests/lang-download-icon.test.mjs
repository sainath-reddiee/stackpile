/* Language picker model download icons. Run: node tests/lang-download-icon.test.mjs
   Fake DOM exercises the real page-translate decorate/download logic. */
import assert from "node:assert";
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);

class El {
  constructor(tag) {
    this.tagName = tag.toUpperCase(); this.childNodes = []; this.attrs = {};
    this.className = ""; this.textContent = ""; this.parentNode = null;
    this.listeners = {}; this.style = {};
    this.classList = { _s: new Set(),
      add: (c) => this.classList._s.add(c),
      remove: (c) => this.classList._s.delete(c),
      contains: (c) => this.classList._s.has(c) };
  }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  appendChild(c) {
    if (c.parentNode) c.parentNode.childNodes =
      c.parentNode.childNodes.filter((x) => x !== c);
    c.parentNode = this; this.childNodes.push(c); return c;
  }
  insertBefore(c, ref) {
    const i = this.childNodes.indexOf(ref);
    c.parentNode = this; this.childNodes.splice(i < 0 ? this.childNodes.length : i, 0, c);
    return c;
  }
  addEventListener(t, fn) { (this.listeners[t] ||= []).push(fn); }
  click() { (this.listeners.click || []).forEach((fn) =>
    fn({ stopPropagation() {}, preventDefault() {} })); }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  querySelectorAll(sel) {
    const out = [];
    const match = (n) => {
      if (sel.startsWith(".")) return (n.className || "").split(" ").includes(sel.slice(1));
      const m = sel.match(/^\[([^\]]+)\](?:\s+\.(\S+))?$/);
      if (m) {
        if (m[2]) return (n.className || "").split(" ").includes(m[2]) &&
          n.parentNode && n.parentNode.getAttribute(m[1]) !== null;
        return n.getAttribute(m[1]) !== null;
      }
      return false;
    };
    const walk = (n) => n.childNodes.forEach((c) => { if (match(c)) out.push(c); walk(c); });
    walk(this); return out;
  }
}

function langBtn(code) {
  const b = new El("button");
  b.className = "lang-opt"; b.setAttribute("data-lang-pick", code);
  return b;
}
const grid = new El("div");
["en", "hi", "te", "ta"].forEach((c) => grid.appendChild(langBtn(c)));
const settingsRow = new El("div");
settingsRow.scrollIntoView = () => { settingsRow.scrolled = true; };

let downloads = 0, failNext = false;
globalThis.StackpileBergamot = {
  MODELS: { hi: { name: "Hindi", files: {} }, te: { name: "Telugu", files: {} } },
  WASM_BYTES: 5 * 1048576,
  modelBytes: () => 20 * 1048576,
  mb: (b) => (b / 1048576).toFixed(1) + " MB",
  isDownloaded: async (c) => c === "te",
  download: async (c, onProgress) => {
    downloads++;
    onProgress(50, 100);
    if (failNext) { failNext = false; throw new Error("network"); }
    onProgress(100, 100); return true;
  },
  renderSettings: () => { globalThis.__settingsRendered = true; },
};
globalThis.document = {
  body: new El("body"),
  createElement: (t) => new El(t),
  getElementById: (id) => id === "langGrid" ? grid :
    id === "setTranslateRow" ? settingsRow : null,
  querySelectorAll: (sel) => grid.querySelectorAll(sel),
  addEventListener: () => {},
};
let closed = 0, openedSettings = 0;
globalThis.closeLangModal = () => { closed++; };
globalThis.openSettings = () => { openedSettings++; };

const PT = require("../assets/js/page-translate.js");
let passed = 0;
async function t(name, fn) { await fn(); passed++; console.log("ok -", name); }
const tick = () => new Promise((r) => setTimeout(r, 10));

await t("icon only beside model languages, sibling not nested", async () => {
  PT.decorateLangGrid(); await tick();
  const icons = grid.querySelectorAll("[data-lang-dl]");
  assert.deepStrictEqual(icons.map((i) => i.getAttribute("data-lang-dl")), ["hi", "te"]);
  icons.forEach((i) => {
    assert.strictEqual(i.parentNode.className, "lang-opt-wrap");
    assert.strictEqual(i.parentNode.childNodes[0].getAttribute("data-lang-pick"),
      i.getAttribute("data-lang-dl"));
  });
});

await t("downloaded state is check, idle is download with size label", async () => {
  const [hi, te] = grid.querySelectorAll("[data-lang-dl]");
  assert.strictEqual(hi.textContent, "⬇");
  assert.ok(hi.getAttribute("aria-label").includes("25.0 MB"), hi.getAttribute("aria-label"));
  assert.ok(hi.getAttribute("aria-label").includes("only on this device"));
  assert.strictEqual(te.textContent, "✓");
  assert.strictEqual(te.getAttribute("data-lang-dl-state"), "done");
});

await t("tapping check opens Settings at model row, no download", async () => {
  const te = grid.querySelectorAll("[data-lang-dl]")[1];
  te.click(); await tick();
  assert.strictEqual(downloads, 0);
  assert.strictEqual(closed, 1); assert.strictEqual(openedSettings, 1);
  assert.ok(settingsRow.scrolled);
});

await t("download shows progress then done, duplicates blocked", async () => {
  const p1 = PT.startLangDownload("hi");
  const p2 = PT.startLangDownload("hi");
  assert.strictEqual(await p2, false);
  assert.strictEqual(await p1, true);
  assert.strictEqual(downloads, 1);
  const hi = grid.querySelectorAll("[data-lang-dl]")[0];
  assert.strictEqual(hi.textContent, "✓");
  assert.strictEqual(hi.getAttribute("data-lang-dl-state"), "done");
});

await t("failure shows retry state and retry succeeds", async () => {
  PT._dlState.hi.status = "idle";
  failNext = true;
  assert.strictEqual(await PT.startLangDownload("hi"), false);
  const hi = grid.querySelectorAll("[data-lang-dl]")[0];
  assert.strictEqual(hi.textContent, "↻");
  assert.ok(hi.getAttribute("aria-label").startsWith("Retry"));
  assert.strictEqual(await PT.startLangDownload("hi"), true);
  assert.strictEqual(hi.textContent, "✓");
});

await t("bergamot notifies picker on download and delete", () => {
  const src = fs.readFileSync(new URL("../assets/js/bergamot.js", import.meta.url), "utf8");
  assert.ok(src.includes("stackpile-bergamot-changed"));
  assert.ok((src.match(/notifyChanged\(lang\)/g) || []).length >= 2);
  const css = fs.readFileSync(new URL("../assets/css/shell.css", import.meta.url), "utf8");
  assert.ok(css.includes(".lang-dl.is-done") && css.includes(".lang-opt-wrap"));
});

console.log(`\n${passed} passed`);
