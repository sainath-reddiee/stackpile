/* Translation scope (owner phone 15 Dec 2026: pill frozen 0/10570 on
   one blog article — whole-body collect swept every hidden tool UI).
   Full-page runs translate visible main + in-viewport chrome only;
   hidden catalogue/sidebar/footer defer to lazy-on-scroll/open, the
   visible scope only, no status pill, timeouts are 15s/8s.
   Run: node tests/translate-scope.test.mjs */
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
    querySelector: () => null,
    contains: (o) => kids.some((k) => k === o || (k.contains && k.contains(o))),
    getBoundingClientRect: () => rect || { top: 100, bottom: 140, left: 0, right: 360, width: 360, height: 40 },
  };
  kids.forEach((k) => { k.parentNode = n; });
  return n;
}
function texts(root, out = []) {
  for (const n of root.childNodes) {
    if (n.nodeType === 3) out.push(n.nodeValue); else texts(n, out);
  }
  return out;
}
globalThis.document = undefined;
const PT = require("../assets/js/page-translate.js");
const below = { top: 3000, bottom: 3040, left: 0, right: 360, width: 360, height: 40 };
const hiddenRect = { top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 };

await t("scope: hidden catalogue/sidebar/footer excluded from urgent", () => {
  globalThis.window = { innerHeight: 800, innerWidth: 400 };
  const catalogue = [];
  for (let i = 0; i < 500; i++)
    catalogue.push(el("SECTION", [el("P", [text("Hidden tool panel label " + i)], {}, hiddenRect)], { hidden: true }, hiddenRect));
  const root = el("BODY", [
    el("HEADER", [el("BUTTON", [text("Support")])]),
    el("DIV", [el("ARTICLE", [
      el("H1", [text("Bank Statement to Spend Report")]),
      el("P", [text("How it works in detail")]),
      el("P", [text("Below fold article paragraph here")], {}, below),
    ])], { id: "pageBody" }),
    el("ASIDE", [el("P", [text("Sidebar category label")], {}, hiddenRect)], {}, hiddenRect),
    el("FOOTER", [el("P", [text("Footer legal line here")], {}, below)], {}, below),
    ...catalogue,
  ]);
  const items = PT.collectItems(root, "te", []);
  assert.ok(items.length > 500, "fixture sweeps catalogue: " + items.length);
  const { urgent, deferred } = PT.scopeItems(items);
  const urgentText = urgent.map((it) => it.node.nodeValue);
  assert.ok(urgent.length < 10, "denominator small: " + urgent.length);
  assert.ok(urgentText.some((x) => x.includes("Bank Statement")));
  assert.ok(!urgentText.some((x) => x.includes("Hidden tool")), "catalogue deferred");
  assert.ok(!urgentText.some((x) => x.includes("Sidebar")), "sidebar deferred");
  assert.ok(!urgentText.some((x) => x.includes("Footer legal")), "footer deferred");
  assert.ok(!urgentText.some((x) => x.includes("Below fold")), "below-fold deferred");
  assert.ok(deferred.length > 500);
  delete globalThis.window;
});

await t("lazy: deferred translate only when container intersects", async () => {
  PT._resetEngines(); PT.clearLazy();
  globalThis.window = { innerHeight: 800, innerWidth: 400 };
  let observerCb = null; const observed = [];
  globalThis.IntersectionObserver = class {
    constructor(cb) { observerCb = cb; }
    observe(el2) { observed.push(el2); }
    unobserve() {} disconnect() {}
  };
  globalThis.StackpileBergamot = {
    MODELS: { te: { name: "Telugu", files: {} } },
    ensure: async () => true,
    translateBatch: async (arr) => arr.map((x) => "TE[" + x + "]"),
  };
  const footer = el("FOOTER", [el("P", [text("Footer legal line here")], {}, below)], {}, below);
  const root = el("BODY", [footer]);
  const items = PT.collectItems(root, "te", []);
  const { urgent, deferred } = PT.scopeItems(items);
  assert.strictEqual(urgent.length, 0);
  assert.strictEqual(PT.registerLazy(deferred, "te"), deferred.length);
  assert.strictEqual(PT._lazyCount(), deferred.length);
  assert.ok(observed.includes(footer), "footer container observed");
  assert.ok(!texts(root)[0].startsWith("TE["), "not translated before scroll");
  observerCb([{ isIntersecting: true, target: footer }]);
  await new Promise((r) => setTimeout(r, 30));
  assert.ok(texts(root)[0].startsWith("TE["), "translated on intersect: " + texts(root)[0]);
  assert.strictEqual(PT._lazyCount(), 0);
  PT.clearLazy();
  delete globalThis.IntersectionObserver;
  delete globalThis.StackpileBergamot;
  delete globalThis.window;
});

await t("dedupe: repeated visible strings one engine job", async () => {
  PT._resetEngines();
  const sent = [];
  globalThis.StackpileBergamot = {
    MODELS: { es: { name: "Spanish", files: {} } },
    ensure: async () => true,
    translateBatch: async (arr) => { sent.push(...arr); return arr.map((x) => "ES[" + x + "]"); },
  };
  const paras = [];
  for (let i = 0; i < 20; i++) paras.push(el("P", [text("Same repeated sentence for dedupe check")]));
  paras.push(el("P", [text("One different sentence entirely here")]));
  const root = el("BODY", [el("ARTICLE", paras)]);
  await PT.translatePage("es", root);
  assert.strictEqual(sent.filter((x) => x.includes("Same repeated")).length, 1, sent.join("|"));
  assert.ok(texts(root).every((x) => x.startsWith("ES[")), "all copies applied");
  delete globalThis.StackpileBergamot;
});

await t("timeouts 15s first / 8s warm + scope wiring", () => {
  const berg = fs.readFileSync(new URL("../assets/js/bergamot.js", import.meta.url), "utf8");
  assert.match(berg, /warm\[tgt\] \? 8000 : 15000/);
  assert.ok(!/45000|90000/.test(berg), "old long timeouts gone");
  const src = fs.readFileSync(new URL("../assets/js/page-translate.js", import.meta.url), "utf8");
  assert.match(src, /registerLazy\(scoped\.deferred, lang\)/);
  assert.match(src, /rootMargin: "600px 0px"/);
  assert.ok(!src.includes("translateStatus"), "no status pill");
});

console.log(`translate-scope: ${passed} passed`);
