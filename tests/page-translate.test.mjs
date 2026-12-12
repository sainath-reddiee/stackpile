/* Stackpile full-page translation tests. Run: node tests/page-translate.test.mjs
   No dependencies: a minimal fake DOM exercises the real module. */
import assert from "node:assert";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);

/* --- fake DOM --- */
function text(v) { return { nodeType: 3, nodeValue: v, childNodes: [] }; }
function el(tag, kids, attrs = {}) {
  return {
    nodeType: 1, tagName: tag, childNodes: kids,
    getAttribute: (k) => (k in attrs ? attrs[k] : null),
  };
}
function page() {
  return el("BODY", [
    el("H1", [text("Merge PDF")]),
    el("P", [text("How to use")]),
    el("ARTICLE", [
      el("H2", [text("Compress PDF")]),
      el("P", [text("Nothing leaves this device")]),
      el("P", [text("Stackpile merges 12 PDF files for ₹499 in 30 seconds")]),
    ]),
    el("CODE", [text("SELECT * FROM users")]),
    el("TEXTAREA", [text("user typed Merge PDF")]),
    el("DIV", [text("secret output")], { "data-no-translate": "" }),
    el("SPAN", [text("Home")], { "data-i18n": "navHome" }),
  ]);
}
function texts(root, out = []) {
  for (const n of root.childNodes) {
    if (n.nodeType === 3) out.push(n.nodeValue);
    else texts(n, out);
  }
  return out;
}

globalThis.document = undefined; // module must load headless
const PT = require("../assets/js/page-translate.js");

let passed = 0;
async function t(name, fn) { await fn(); passed++; console.log("ok -", name); }

/* Dictionary stage: Hindi / Telugu / Spanish sample evidence */
await t("Hindi dictionary translates tool + headings in DOM", async () => {
  const root = page();
  const r = await PT.translatePage("hi", root);
  const all = texts(root).join(" | ");
  assert.ok(all.includes("PDF मर्ज करें"), all);
  assert.ok(all.includes("कैसे उपयोग करें"), all);
  assert.ok(all.includes("कुछ भी इस डिवाइस से बाहर नहीं जाता"), all);
  assert.strictEqual(r.engine, "dictionary"); // no Translator API in Node
});
await t("Telugu dictionary translates tool + headings in DOM", async () => {
  const root = page();
  await PT.translatePage("te", root);
  const all = texts(root).join(" | ");
  assert.ok(all.includes("PDF కలపండి"), all);
  assert.ok(all.includes("ఎలా ఉపయోగించాలి"), all);
});
await t("Spanish dictionary translates tool + headings in DOM", async () => {
  const root = page();
  await PT.translatePage("es", root);
  const all = texts(root).join(" | ");
  assert.ok(all.includes("Combinar PDF"), all);
  assert.ok(all.includes("Cómo se usa"), all);
});
await t("code, textarea, data-no-translate, data-i18n are never touched", async () => {
  const root = page();
  await PT.translatePage("hi", root);
  const all = texts(root);
  assert.ok(all.includes("SELECT * FROM users"));
  assert.ok(all.includes("user typed Merge PDF"));
  assert.ok(all.includes("secret output"));
  assert.ok(all.includes("Home")); // chrome owns data-i18n nodes
});
await t("English restores originals byte-for-byte", async () => {
  const root = page();
  const before = texts(root);
  await PT.translatePage("hi", root);
  await PT.translatePage("en", root);
  assert.deepStrictEqual(texts(root), before);
});

/* Glossary protection */
await t("protect/restore keeps brand, tech tokens, numbers, money", () => {
  const s = "Stackpile runs dbt and SQL on Snowflake: 1,056 tools, ₹499, 30 MB, see https://stackpile.dev/x";
  const { masked, kept } = PT.protect(s);
  assert.ok(!masked.includes("Stackpile") && !masked.includes("₹499"));
  assert.strictEqual(PT.restore(masked, kept), s);
});

/* Chrome Translator API engine (faked) */
await t("Translator API engine translates full sentences, glossary intact", async () => {
  let calls = 0;
  globalThis.Translator = {
    availability: async () => "available",
    create: async () => ({
      translate: async (s) => { calls++; return "HI[" + s + "]"; },
    }),
  };
  const root = page();
  const r = await PT.translatePage("hi", root);
  assert.strictEqual(r.engine, "chrome-translator-api");
  const sentence = texts(root).find((x) => x.startsWith("HI["));
  assert.ok(sentence.includes("Stackpile") && sentence.includes("12") && sentence.includes("₹499"), sentence);
  assert.ok(!sentence.includes("⟦"), sentence);
  /* cache: second page, same sentence, no new engine call for it */
  const before = calls;
  const root2 = page();
  await PT.translatePage("hi", root2);
  assert.strictEqual(calls, before, "cache should serve repeat strings");
  delete globalThis.Translator;
});
await t("unavailable pair falls back to dictionary, text never blanked", async () => {
  globalThis.Translator = {
    availability: async () => "unavailable",
    create: async () => { throw new Error("must not be called"); },
  };
  const root = page();
  const r = await PT.translatePage("ur", root); // Urdu: not in Chrome list
  assert.strictEqual(r.engine, "dictionary");
  assert.ok(texts(root).every((x) => x.length > 0));
  delete globalThis.Translator;
});

/* Bergamot adapter hook */
await t("Bergamot adapter used when present and no Translator API", async () => {
  globalThis.StackpileBergamot = {
    MODELS: { te: { name: "Telugu", files: {} } },
    ensure: async () => true, // model already downloaded / consent given
    translateBatch: async (arr) => arr.map((s) => "TE[" + s + "]"),
  };
  const root = el("BODY", [el("P", [text("A long guide paragraph about merging files safely")])]);
  const r = await PT.translatePage("te", root);
  assert.strictEqual(r.engine, "bergamot-wasm");
  assert.ok(texts(root)[0].startsWith("TE["));
  delete globalThis.StackpileBergamot;
});

/* Chunking + translatability */
await t("chunk splits long text under the cap, lossless", () => {
  const s = ("Sentence one is here. ").repeat(80);
  const parts = PT.chunk(s, 800);
  assert.ok(parts.every((p) => p.length <= 800));
  assert.strictEqual(parts.join(""), s);
});
await t("numbers-only and short strings are not translated", () => {
  assert.strictEqual(PT.isTranslatable("1,056"), false);
  assert.strictEqual(PT.isTranslatable("OK"), true);
  assert.strictEqual(PT.isTranslatable("→"), false);
});

await t("Bergamot download declined falls back to dictionary", async () => {
  delete globalThis.Translator;
  globalThis.StackpileBergamot = {
    MODELS: { de: { name: "German", files: {} } },
    ensure: async () => false,
    translateBatch: async () => { throw new Error("must not translate without consent"); },
  };
  const root = page();
  const r = await PT.translatePage("de", root);
  assert.strictEqual(r.engine, "dictionary");
  assert.ok(texts(root).every((x) => x.length > 0));
  delete globalThis.StackpileBergamot;
});

console.log(`\n${passed} passed`);
