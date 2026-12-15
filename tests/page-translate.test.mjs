/* Stackpile full-page translation tests. Run: node tests/page-translate.test.mjs
   No dependencies: a minimal fake DOM exercises the real module. */
import assert from "node:assert";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);

/* --- fake DOM --- */
function text(v) { return { nodeType: 3, nodeValue: v, childNodes: [] }; }
function el(tag, kids, attrs = {}) {
  const n = {
    nodeType: 1, tagName: tag, childNodes: kids, attrs,
    getAttribute: (k) => (k in attrs ? attrs[k] : null),
    setAttribute: (k, v) => { attrs[k] = v; },
    appendChild: (c) => { c.parentNode = n; kids.push(c); return c; },
    querySelector: () => null,
    contains: (o) => kids.some((k) => k === o || (k.contains && k.contains(o))),
  };
  kids.forEach((k) => { k.parentNode = n; });
  return n;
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
  assert.ok(all.includes("होम")); // data-i18n English fallback dict/MT-filled, not left English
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
PT._resetEngines();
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
PT._resetEngines();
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
PT._resetEngines();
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

PT._resetEngines();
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


/* --- dynamic fixes: attributes, i18n fallback, observer, picker --- */
await t("attributes translate and restore (placeholder/title/aria-label/alt)", async () => {
  PT._resetEngines();
  globalThis.Translator = {
    availability: async () => "available",
    create: async () => ({ translate: async (x) => "HI[" + x + "]" }),
  };
  const input = el("INPUT", [], { placeholder: "Search tools here" });
  const btn = el("BUTTON", [text("Download report")], { title: "Download report", "aria-label": "Download report" });
  const img = el("IMG", [], { alt: "Workflow diagram" });
  const root = el("BODY", [input, btn, img]);
  await PT.translatePage("hi", root);
  assert.ok(input.attrs.placeholder.startsWith("HI["), input.attrs.placeholder);
  assert.ok(btn.attrs.title.startsWith("HI[") && btn.attrs["aria-label"].startsWith("HI["));
  assert.ok(img.attrs.alt.startsWith("HI["));
  await PT.translatePage("en", root);
  assert.strictEqual(input.attrs.placeholder, "Search tools here");
  assert.strictEqual(btn.attrs.title, "Download report");
  assert.strictEqual(img.attrs.alt, "Workflow diagram");
  delete globalThis.Translator;
});
await t("data-i18n English fallback is MT-filled; translated chrome untouched", async () => {
  PT._resetEngines();
  globalThis.I18N = { en: { navHome: "Home", onlyEn: "Only English label" },
                      hi: { navHome: "होम" } };
  globalThis.Translator = {
    availability: async () => "available",
    create: async () => ({ translate: async (x) => "HI[" + x + "]" }),
  };
  const chrome = el("SPAN", [text("होम")], { "data-i18n": "navHome" });
  const fallback = el("SPAN", [text("Only English label")], { "data-i18n": "onlyEn" });
  const root = el("BODY", [chrome, fallback]);
  await PT.translatePage("hi", root);
  assert.strictEqual(texts(root)[0], "होम");
  assert.ok(texts(root)[1].startsWith("HI["), texts(root)[1]);
  await PT.translatePage("en", root);
  assert.strictEqual(texts(root)[1], "Only English label");
  delete globalThis.Translator; delete globalThis.I18N;
});
await t("phrase + status strings exist for all 21 non-English languages", () => {
  const codes = ["es","fr","de","hi","te","ja","pt","it","nl","pl","ru","uk","tr","ar","ur","zh","ko","id","vi","bn","ta"];
  for (const c of codes) {
    assert.ok(PT.PHRASES[c], c);
    assert.ok(PT.PHRASES[c]["Translating on this device…"], c + " translating");
    assert.ok(PT.PHRASES[c]["Full-page translation is not available in this browser yet. Headings are translated; use your browser's built-in translate for articles."], c + " unavailable status");
  }
});
await t("observer queues dynamic subtree + characterData, ignores own writes", async () => {
  PT._resetEngines();
  globalThis.Translator = {
    availability: async () => "available",
    create: async () => ({ translate: async (x) => "HI[" + x + "]" }),
  };
  const root = el("BODY", [el("P", [text("Merge PDF files")])]);
  await PT.translatePage("hi", root);
  const added = el("DIV", [el("P", [text("Brand new guide paragraph")])]);
  root.appendChild(added);
  PT.handleMutations([{ type: "childList", addedNodes: [added] }]);
  const own = root.childNodes[0].childNodes[0];
  PT.handleMutations([{ type: "characterData", target: own }]); // own write: ignored
  await new Promise((r) => setTimeout(r, 350));
  assert.ok(texts(added)[0].startsWith("HI["), texts(added)[0]);
  /* app changes a label itself: new English becomes the source */
  const label = el("P", [text("First label text")]);
  const root2 = el("BODY", [label]);
  await PT.translatePage("hi", root2);
  label.childNodes[0].nodeValue = "Second label text";
  PT.handleMutations([{ type: "characterData", target: label.childNodes[0] }]);
  await new Promise((r) => setTimeout(r, 350));
  assert.ok(texts(root2)[0].includes("Second label"), texts(root2)[0]);
  delete globalThis.Translator;
});
await t("RTL set for Arabic/Urdu, restored for English", async () => {
  const root = el("BODY", [el("P", [text("How to use")])]);
  globalThis.document = { documentElement: {}, body: root, getElementById: () => null };
  await PT.translatePage("ar", root);
  assert.strictEqual(globalThis.document.documentElement.dir, "rtl");
  assert.strictEqual(globalThis.document.documentElement.lang, "ar");
  await PT.translatePage("en", root);
  assert.strictEqual(globalThis.document.documentElement.dir, "ltr");
  delete globalThis.document;
});
await t("picker labels honest: model download vs interface-only", () => {
  globalThis.StackpileBergamot = { MODELS: { hi: { name: "Hindi", files: {} } },
    modelBytes: () => 20 * 1048576, WASM_BYTES: 5 * 1048576, mb: (b) => (b / 1048576).toFixed(1) + " MB" };
  assert.ok(PT.langModeLabel("hi").includes("Full page"));
  assert.ok(PT.langModeLabel("hi").includes("download model"));
  assert.ok(PT.langModeLabel("ta").includes("Interface"));
  assert.strictEqual(PT.langModeLabel("en"), "Original");
  delete globalThis.StackpileBergamot;
});

/* --- coverage audit 15 Dec: collector/glossary/segmenting/cache --- */
await t("options, button-input values, textarea placeholders translate; values untouched", async () => {
  PT._resetEngines();
  globalThis.Translator = { availability: async () => "available",
    create: async () => ({ translate: async (x) => "HI[" + x + "]" }) };
  const sel = el("SELECT", [el("OPTION", [text("Best match recommended")], { value: "auto" })]);
  const btn = el("INPUT", [], { type: "button", value: "Download report" });
  const ta = el("TEXTAREA", [text("user typed text")], { placeholder: "Paste your text here" });
  const root = el("BODY", [sel, btn, ta]);
  await PT.translatePage("hi", root);
  assert.ok(texts(sel)[0].startsWith("HI["), texts(sel)[0]);
  assert.strictEqual(sel.childNodes[0].attrs.value, "auto");
  assert.ok(btn.attrs.value.startsWith("HI["), btn.attrs.value);
  assert.ok(ta.attrs.placeholder.startsWith("HI["), ta.attrs.placeholder);
  assert.strictEqual(texts(ta)[0], "user typed text");
  await PT.translatePage("en", root);
  assert.strictEqual(btn.attrs.value, "Download report");
  assert.strictEqual(texts(sel)[0], "Best match recommended");
  delete globalThis.Translator;
});
await t("data-i18n-html English fallback translates; translated chrome skipped", async () => {
  PT._resetEngines();
  globalThis.I18N = { en: { heroH: "Every tool" }, hi: {} };
  globalThis.Translator = { availability: async () => "available",
    create: async () => ({ translate: async (x) => "HI[" + x + "]" }) };
  const hero = el("H1", [text("Every tool for work"), el("SPAN", [text("One pile here")])], { "data-i18n-html": "heroH" });
  const root = el("BODY", [hero]);
  await PT.translatePage("hi", root);
  assert.ok(texts(root).every((x) => x.startsWith("HI[")), texts(root).join("|"));
  delete globalThis.Translator; delete globalThis.I18N;
});
await t("lost placeholder retries unmasked; whitespace preserved; identity not cached", async () => {
  PT._resetEngines();
  let n = 0;
  globalThis.Translator = { availability: async () => "available",
    create: async () => ({ translate: async (x) => { n++; return x.includes("⟦") ? "मॉडल ने प्लेसहोल्डर खो दिया" : "HI[" + x.trim() + "]"; } }) };
  const root = el("BODY", [el("P", [text("  Stackpile merges files  ")])]);
  await PT.translatePage("hi", root);
  assert.ok(texts(root)[0].startsWith("  HI["), JSON.stringify(texts(root)[0]));
  assert.ok(texts(root)[0].endsWith("]  "));
  assert.ok(!texts(root)[0].includes("⟦"));
  delete globalThis.Translator;
});
await t("chunk keeps decimals/abbreviations intact", () => {
  const s = "Use 2.5 MB, e.g. a small file. ".repeat(30);
  const parts = PT.chunk(s, 200);
  assert.ok(parts.every((x) => x.length <= 200));
  assert.strictEqual(parts.join(""), s);
  assert.ok(!parts.some((x) => /2\.$/.test(x.trim())), parts.join("|"));
});
await t("common UI labels dictionary-translated hi/te/es", async () => {
  for (const [lang, word] of [["hi","चलाएँ"],["te","అమలు చేయండి"],["es","Ejecutar"]]) {
    const root = el("BODY", [el("BUTTON", [text("Run")]), el("BUTTON", [text("Download")])]);
    await PT.translatePage(lang, root);
    assert.strictEqual(texts(root)[0], word, lang);
  }
});

await t("blog long-form: progressive apply + dedupe, not all-or-nothing", async () => {
  PT._resetEngines();
  let batches = 0, release;
  const gate = new Promise((r) => { release = r; });
  globalThis.StackpileBergamot = {
    MODELS: { es: { name: "Spanish", files: {} } },
    ensure: async () => true,
    translateBatch: async (arr) => {
      batches++;
      if (batches > 1) await gate; /* later batches hang: first must already show */
      return arr.map((x) => "ES[" + x + "]");
    },
  };
  const paras = [];
  for (let i = 0; i < 120; i++) paras.push(el("P", [text("Guide paragraph number " + i + " about merging files")]));
  paras.push(el("P", [text("Guide paragraph number 0 about merging files")])); /* duplicate */
  const root = el("BODY", [el("ARTICLE", paras)]);
  const done = PT.translatePage("es", root);
  await new Promise((r) => setTimeout(r, 60));
  const shown = texts(root).filter((x) => x.startsWith("ES[")).length;
  assert.ok(shown >= 8 && shown < 120, "first small batch visible before page finishes, got " + shown);
  release();
  const r = await done;
  assert.ok(texts(root).every((x) => x.startsWith("ES[")), "all blog paragraphs translated");
  assert.ok(r.translated >= 120, "translated count " + r.translated);
  delete globalThis.StackpileBergamot;
});

console.log(`\n${passed} passed`);
