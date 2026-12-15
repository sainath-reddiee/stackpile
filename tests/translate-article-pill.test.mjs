/* Article-in-scope + pill lifecycle + drawer labels (browser test
   15 Dec 2026: denominator 25 chrome-only, article English at 100%,
   completed pill never dismissed, drawer labels English; owner:
   status shown indefinitely after switching language).
   Run: node tests/translate-article-pill.test.mjs */
import assert from "node:assert";
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
let passed = 0;
async function t(name, fn) { await fn(); passed++; console.log("ok -", name); }
function text(v) { return { nodeType: 3, nodeValue: v, childNodes: [] }; }
function el(tag, kids, attrs = {}, rect = null) {
  const n = {
    nodeType: 1, tagName: tag, childNodes: kids, attrs,
    id: attrs.id || "", className: attrs.class || "", hidden: !!attrs.hidden,
    getAttribute: (k) => (k in attrs ? attrs[k] : null),
    setAttribute: (k, v) => { attrs[k] = v; },
    appendChild: (c) => { c.parentNode = n; kids.push(c); return c; },
    contains: (o) => kids.some((k) => k === o || (k.contains && k.contains(o))),
    getBoundingClientRect: () =>
      rect || { top: 100, bottom: 140, left: 0, right: 360, width: 360, height: 40 },
  };
  kids.forEach((k) => { k.parentNode = n; });
  return n;
}
globalThis.document = undefined;
const PT = require("../assets/js/page-translate.js");
const hiddenRect = { top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 };

await t("article urgent despite hidden ancestor; denominator includes body", () => {
  globalThis.window = { innerHeight: 800, innerWidth: 400 };
  globalThis.document = { body: { classList: { contains: (c) => c === "pagev" } } };
  const catalogue = [];
  for (let i = 0; i < 200; i++)
    catalogue.push(el("SECTION", [el("P", [text("Hidden tool panel " + i)], {}, hiddenRect)],
      { hidden: true }, hiddenRect));
  const root = el("BODY", [
    el("HEADER", [el("BUTTON", [text("Support")])]),
    el("SECTION", [el("DIV", [el("DIV", [
      el("H1", [text("Bank Statement to Spend Report")]),
      el("DIV", [el("H2", [text("How it works")]),
        el("P", [text("Export a statement and categorise every narration")])],
        { class: "art-body" }),
    ], { id: "pageBody" })], { class: "panel" })],
      { id: "pageView", "aria-hidden": "true" }),
    ...catalogue,
  ]);
  const items = PT.collectItems(root, "te", []);
  const { urgent } = PT.scopeItems(items);
  const urgentText = urgent.map((it) => it.node.nodeValue);
  assert.ok(urgentText.some((x) => x.includes("Bank Statement")), "title urgent");
  assert.ok(urgentText.some((x) => x.includes("How it works")), "heading urgent");
  assert.ok(urgentText.some((x) => x.includes("categorise")), "body urgent");
  assert.ok(!urgentText.some((x) => x.includes("Hidden tool")), "catalogue still deferred");
  assert.ok(urgent.length < 10, "denominator small: " + urgent.length);
  delete globalThis.window; delete globalThis.document;
});

function fakeEl(tag) {
  return { tagName: tag, children: [], attrs: {}, style: {}, hidden: false, textContent: "",
    setAttribute(k, v) { this.attrs[k] = v; }, getAttribute(k) { return this.attrs[k] ?? null; },
    appendChild(c) { this.children.push(c); return c; },
    addEventListener(ev, fn) { this["on" + ev] = fn; },
    set innerHTML(v) { if (!v) this.children = []; }, get innerHTML() { return ""; } };
}

await t("pill dismissible, dismissal remembered, explicit pick re-offers", () => {
  const body = fakeEl("BODY"); let pill = null;
  globalThis.document = { body, createElement: fakeEl,
    getElementById: (id) => (id === "translateStatus" ? pill : null) };
  body.appendChild = (c) => { pill = c; return c; };
  globalThis.StackpileBergamot = { MODELS: { hi: { name: "Hindi" } } };
  PT.setStatus("modelNeeded", "hi");
  assert.ok(pill && !pill.hidden, "pill visible");
  const x = pill.children.find((c) => c.attrs["data-sp-dismiss"]);
  assert.ok(x, "dismiss button present");
  x.onclick();
  assert.strictEqual(pill.hidden, true, "dismiss hides");
  PT.setStatus("modelNeeded", "hi"); /* SPA re-render: stays dismissed */
  assert.strictEqual(pill.hidden, true, "dismissal remembered");
  PT.setStatus("modelNeeded", "hi", { explicit: true }); /* explicit pick re-offers */
  assert.strictEqual(pill.hidden, false, "explicit pick re-offers");
  PT.setStatus("done", "hi");
  assert.strictEqual(pill.hidden, true, "done hides");
  delete globalThis.document; delete globalThis.StackpileBergamot;
});

await t("English switch hides pill + clears lazy synchronously", async () => {
  const body = fakeEl("BODY"); let pill = null;
  body.childNodes = []; body.getAttribute = () => null;
  globalThis.document = { body, createElement: fakeEl, title: "Stackpile",
    documentElement: {},
    getElementById: (id) => (id === "translateStatus" ? pill : null) };
  body.appendChild = (c) => { pill = c; return c; };
  globalThis.StackpileBergamot = { MODELS: { te: { name: "Telugu" } } };
  PT.setStatus("translating", "te", { done: 25, total: 25 });
  assert.strictEqual(pill.hidden, false);
  await PT.translatePage("en", body);
  assert.strictEqual(pill.hidden, true, "en switch hides pill");
  assert.strictEqual(PT._lazyCount(), 0, "lazy cleared");
  delete globalThis.document; delete globalThis.StackpileBergamot;
});

await t("drawer labels dictionary hi/te/es + open translates subtree", () => {
  for (const lang of ["hi", "te", "es"])
    for (const k of ["Categories", "About", "Privacy", "Install Stackpile",
      "Sponsor a slot", "Support Stackpile", "Blog", "Filter categories",
      "Browse categories", "No category matches.", "Close"])
      assert.ok(PT.PHRASES[lang][k], lang + " missing drawer: " + k);
  const shell = fs.readFileSync(new URL("../assets/js/shell-extras.js", import.meta.url), "utf8");
  assert.match(shell, /translateDrawer\(\);/);
  assert.match(shell, /translatePage\(lang,drawer,\{quiet:true\}\)/);
  const src = fs.readFileSync(new URL("../assets/js/page-translate.js", import.meta.url), "utf8");
  assert.match(src, /armStatusTimer/);
  assert.match(src, /withTimeout\(chromeTranslator\(lang\), 8000\)/);
  assert.match(src, /clearLazy\(\); queue = \[\]; hideStatus\(\);/);
});

console.log(`translate-article-pill: ${passed} passed`);
