/* Translation queue priority, progress %, language-switch restore,
   support-dialog dictionary (mobile test 15 Dec 2026: blog body
   English >6 min, no %, stale previous-language strings, English
   support dialog). Run: node tests/translate-queue.test.mjs */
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

await t("queue: visible article before hidden sidebar/footer", () => {
  globalThis.window = { innerHeight: 800, innerWidth: 400 };
  const off = { top: 0, bottom: 600, left: -320, right: 0, width: 320, height: 600 };
  const root = el("BODY", [
    el("ASIDE", [el("P", [text("Sidebar category label")], {}, off)], {}, off),
    el("DIV", [el("ARTICLE", [
      el("H1", [text("Bank Statement to Spend Report")]),
      el("P", [text("How it works in detail")]),
    ])], { id: "pageBody" }),
    el("FOOTER", [el("P", [text("Footer legal line here")], {}, { top: 2000, bottom: 2040, left: 0, right: 360, width: 360, height: 40 })],
      {}, { top: 2000, bottom: 2200, left: 0, right: 360, width: 360, height: 200 }),
  ]);
  const items = PT.collectItems(root, "te", []);
  const order = PT.itemOrder(items);
  const ordered = order.map((i) => items[i].node.nodeValue);
  assert.ok(ordered[0].includes("Bank Statement"), ordered.join("|"));
  assert.ok(ordered[1].includes("How it works"), ordered.join("|"));
  assert.strictEqual(ordered[ordered.length - 1], "Sidebar category label", ordered.join("|"));
  delete globalThis.window;
});

await t("windowed batches: tiny first batch applies, 32-string batches pipeline behind", async () => {
  PT._resetEngines();
  let batches = 0, sizes = [], release;
  const gate = new Promise((r) => { release = r; });
  globalThis.StackpileBergamot = {
    MODELS: { te: { name: "Telugu", files: {} } },
    ensure: async () => true,
    translateBatch: async (arr) => {
      batches++; sizes.push(arr.length);
      if (batches > 1) await gate;
      return arr.map((x) => "TE[" + x + "]");
    },
  };
  const paras = [];
  for (let i = 0; i < 60; i++) paras.push(el("P", [text("Article paragraph " + i + " with enough words to translate")]));
  const root = el("BODY", [el("ARTICLE", paras)]);
  const done = PT.translatePage("te", root);
  await new Promise((r) => setTimeout(r, 60));
  const shown = texts(root).filter((x) => x.startsWith("TE[")).length;
  assert.ok(shown >= 1 && shown <= 8, "first tiny batch only, got " + shown);
  assert.ok(sizes[0] <= 8, "first batch tiny: " + sizes);
  assert.ok(sizes.every((s) => s <= 32), "batch sizes " + sizes);
  assert.ok(batches >= 2, "later batches submitted while first applies (windowed), got " + batches);
  release();
  await done;
  assert.ok(texts(root).every((x) => x.startsWith("TE[")));
  delete globalThis.StackpileBergamot;
});

await t("hi→te switch: no stale Hindi, originals never overwritten", async () => {
  PT._resetEngines();
  globalThis.I18N = { en: { navHome: "Home" }, hi: { navHome: "होम" }, te: {} };
  globalThis.Translator = {
    availability: async () => "available",
    create: async (opts) => ({ translate: async (x) => opts.targetLanguage.toUpperCase() + "[" + x + "]" }),
  };
  const root = el("BODY", [
    el("SPAN", [text("Home")], { "data-i18n": "navHome" }),
    el("BUTTON", [text("Support")]),
    el("P", [text("Guide paragraph about merging files safely")]),
  ]);
  await PT.translatePage("hi", root);
  /* applyLang rewrites chrome to Hindi, as the real shell does */
  root.childNodes[0].childNodes[0].nodeValue = "होम";
  await PT.translatePage("te", root);
  const all = texts(root).join(" | ");
  assert.ok(!all.includes("HI[") && !/[ऀ-ॿ]/.test(all), "stale Hindi: " + all);
  assert.ok(all.includes("హోమ్"), all); /* dictionary fills missing te chrome */
  assert.ok(all.includes("మద్దతు"), all);
  assert.ok(all.includes("TE["), all);
  await PT.translatePage("en", root);
  assert.deepStrictEqual(texts(root),
    ["Home", "Support", "Guide paragraph about merging files safely"]);
  delete globalThis.Translator; delete globalThis.I18N;
});

await t("support dialog dictionary hi/te/es + dialog queue priority", async () => {
  for (const [lang, enjoy, notNow] of [
    ["hi", "Stackpile अच्छा लग रहा है?", "अभी नहीं"],
    ["te", "Stackpile నచ్చుతోందా?", "ఇప్పుడు వద్దు"],
    ["es", "¿Te gusta Stackpile?", "Ahora no"],
  ]) {
    const root = el("BODY", [el("DIV", [
      el("STRONG", [text("Enjoying Stackpile?")]),
      el("P", [text("Every tool is free. If it saved you time today, chip in to keep the pile growing.")]),
      el("BUTTON", [text("Support Stackpile")]),
      el("BUTTON", [text("Not now")]),
      el("BUTTON", [text("Don't ask again")]),
    ], { class: "sp-pop", role: "dialog" })]);
    await PT.translatePage(lang, root);
    const all = texts(root);
    assert.strictEqual(all[0], enjoy, lang);
    assert.ok(!all[1].startsWith("Every tool"), lang + " body: " + all[1]);
    assert.strictEqual(all[3], notNow, lang);
    assert.ok(!all[4].includes("ask again"), lang + " never: " + all[4]);
  }
  const pop = el("DIV", [el("P", [text("Enjoying Stackpile?")])], { class: "sp-pop" });
  assert.strictEqual(PT.isDialogNode(pop), true);
  assert.strictEqual(PT.isDialogNode(el("DIV", [])), false);
});

await t("shell-extras: demo restart + footer refills on language pick", () => {
  const src = fs.readFileSync(new URL("../assets/js/shell-extras.js", import.meta.url), "utf8");
  assert.ok(src.includes("stopDemo=startDemo"), "demo restart wired");
  assert.ok(src.includes("setTimeout(fill,2500)"), "footer late refill wired");
});

console.log(`\n${passed} passed`);
