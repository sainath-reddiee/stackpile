/* Translation performance (owner phone 15 Dec 2026: "not able to
   convert anything, stuck, super slow"): windowed 32-string batches,
   urgent visible-first with background completion, dictionary growth,
   Bergamot timeout/reset wiring. Run: node tests/translate-perf.test.mjs */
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

await t("2000 strings: <=70 batches, windowed submission, all convert", async () => {
  PT._resetEngines();
  let batches = 0, maxInflight = 0, inflight = 0, sizes = [];
  globalThis.StackpileBergamot = {
    MODELS: { te: { name: "Telugu", files: {} } },
    ensure: async () => true,
    translateBatch: async (arr) => {
      batches++; sizes.push(arr.length);
      inflight++; maxInflight = Math.max(maxInflight, inflight);
      await new Promise((r) => setTimeout(r, 2));
      inflight--;
      return arr.map((x) => "TE[" + x + "]");
    },
  };
  const paras = [];
  for (let i = 0; i < 2000; i++)
    paras.push(el("P", [text("Unique sentence number " + i + " with several words to translate here")]));
  const root = el("BODY", [el("ARTICLE", paras)]);
  const t0 = Date.now();
  await PT.translatePage("te", root);
  const ms = Date.now() - t0;
  assert.ok(texts(root).every((x) => x.startsWith("TE[")), "all converted");
  assert.ok(batches <= 70, "batches " + batches + " (old 10-string plan: 200+)");
  assert.ok(sizes[0] <= 8, "first batch tiny " + sizes[0]);
  assert.ok(maxInflight >= 2, "windowed, maxInflight " + maxInflight);
  console.log("   2000 strings in", ms + "ms,", batches, "batches");
  delete globalThis.StackpileBergamot;
});

await t("urgent visible finishes before background footer, both convert", async () => {
  PT._resetEngines();
  const order = [];
  globalThis.window = { innerHeight: 800, innerWidth: 400 };
  globalThis.StackpileBergamot = {
    MODELS: { hi: { name: "Hindi", files: {} } },
    ensure: async () => true,
    translateBatch: async (arr) => {
      order.push(arr[0].slice(0, 12));
      await new Promise((r) => setTimeout(r, 1));
      return arr.map((x) => "HI[" + x + "]");
    },
  };
  const below = { top: 3000, bottom: 3040, left: 0, right: 360, width: 360, height: 40 };
  const root = el("BODY", [
    el("DIV", [el("ARTICLE", [el("P", [text("Visible article sentence one")])])], { id: "pageBody" }),
    el("FOOTER", [el("P", [text("Footer legal sentence here")], {}, below)], {}, below),
  ]);
  await PT.translatePage("hi", root);
  assert.ok(texts(root).every((x) => x.startsWith("HI[")), texts(root).join("|"));
  assert.ok(order[0].startsWith("Visible"), "visible first: " + order.join(","));
  delete globalThis.StackpileBergamot;
  delete globalThis.window;
});

await t("dictionary: common labels instant hi/te/es, no engine needed", () => {
  for (const lang of ["hi", "te", "es"]) {
    for (const w of ["Edit", "Preview", "Options", "Choose file", "Loading", "Try again", "Learn more"])
      assert.ok(PT.dictTranslate(w, lang), lang + " " + w);
  }
});

await t("bergamot: timeout + reset + single-translator wiring present", () => {
  const src = fs.readFileSync(new URL("../assets/js/bergamot.js", import.meta.url), "utf8");
  assert.match(src, /translation timed out/);
  assert.match(src, /resetTranslator\(tgt\)/);
  assert.match(src, /translatorPromises\[lang\]/);
  assert.match(src, /warm\[tgt\] \? 45000 : 90000/);
});

await t("persist throttled + cache raised (source wiring)", () => {
  const src = fs.readFileSync(new URL("../assets/js/page-translate.js", import.meta.url), "utf8");
  assert.match(src, /CACHE_MAX = 20000/);
  assert.match(src, /10000 - \(Date\.now\(\) - lastPersist\)/);
  assert.match(src, /schedulePersist\(true\)/);
});

console.log(`translate-perf: ${passed} passed`);
