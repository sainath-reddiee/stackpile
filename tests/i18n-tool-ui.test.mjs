/* Tool-internal UI strings (language programme slice, 15 Dec 2026):
   extraction/dedupe/exclusions, dictionary wiring for dynamic nodes,
   byte-exact English restore, coverage validator, de/fr/es/pt/ja +
   hi/te packs, no status pill.
   Run: node tests/i18n-tool-ui.test.mjs
   Full validator (re-extracts 975 tool files):
   node scripts/extract-tool-ui-strings.js --check */
import assert from "node:assert";
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
let passed = 0;
async function t(name, fn) { await fn(); passed++; console.log("ok -", name); }

const LOCALES = ["de", "fr", "es", "pt", "ja", "hi", "te"];
const source = JSON.parse(fs.readFileSync("scripts/i18n-tool-ui-source.json", "utf8"));
const translations = (() => { const man = JSON.parse(fs.readFileSync("scripts/i18n-tool-ui-translations.json", "utf8")); if (!man.parts) return man; const out = {}; for (const part of man.parts) Object.assign(out, JSON.parse(fs.readFileSync("scripts/" + part, "utf8"))); return out; })();
const { selectForTranslation } = require("../scripts/extract-tool-ui-strings.js");

await t("extraction: deduped, exclusions counted, no sample/name leakage", () => {
  const m = source.meta;
  assert.equal(m.toolsCaptured, 975);
  assert.equal(m.extracted, source.strings.length);
  const seen = new Set();
  for (const x of source.strings) {
    assert(!seen.has(x.s), "duplicate: " + x.s);
    seen.add(x.s);
    assert(!/[<>{}]/.test(x.s), "code leaked: " + x.s);
  }
  const exTotal = Object.values(m.excluded).reduce((a, b) => a + b, 0);
  assert.equal(m.rawUnique, m.extracted + exTotal, "raw = extracted + excluded");
  assert(m.excluded.alreadyInPhrases > 0 && m.excluded.toolNameDescCat > 0 &&
         m.excluded.verbatimBrandCode > 0 && m.excluded.dynamicFragment > 0);
});

await t("coverage: selected subset fully translated in all 7 locales", () => {
  const selected = selectForTranslation(source.strings);
  assert.equal(selected.length, 460);
  assert.equal(Object.keys(translations).length, 8501);
  for (const en of selected) {
    assert(translations[en], "untranslated selected: " + en);
    for (const code of LOCALES) {
      const v = translations[en][code];
      assert(v && v.trim(), `missing ${code} for ${en}`);
      const nums = (s) => (s.match(/\d+(?:[.,]\d+)?%?/g) || []).sort().join(",");
      assert.equal(nums(v), nums(en), `numbers changed ${code} ${en}`);
    }
    for (const code of ["hi", "te", "ja"])
      if (!["Markdown", "10 pt", "JavaScript (JSDoc)", "1 Mbps",
            "500 kbps", "T-SQL (SQL Server)"].includes(en))
        assert.notEqual(translations[en][code], en, `identity ${code} ${en}`);
  }
  /* Honest gap: the long tail is reported, not hidden. */
  assert.equal(source.strings.length - Object.keys(translations).length, 0);
});

/* Load packs the way loadToolI18n does, then the translator. */
globalThis.window = globalThis;
globalThis.TOOL_I18N = {};
globalThis.I18N = {};
globalThis.CAT_I18N = {};
globalThis.__SP_PHRASES = {};
for (const code of LOCALES) {
  globalThis.I18N[code] = globalThis.I18N[code] || {};
  eval(fs.readFileSync("assets/i18n-" + code + ".js", "utf8"));
}
globalThis.document = undefined;
const PT = require("../assets/js/page-translate.js");

await t("packs: every translated key is a dictionary hit per locale", () => {
  for (const code of LOCALES) {
    assert.equal(Object.keys(globalThis.__SP_PHRASES[code]).length >= 460, true);
    for (const en of Object.keys(translations)) {
      const hit = PT.dictTranslate(en, code);
      assert(hit && (hit === translations[en][code] || translations[en][code] === en), `${code} dict miss: ${en}`);
    }
  }
});

await t("merge: lazy tool-ui block does not lose bundled hi/te/es phrases", () => {
  assert.equal(PT.dictTranslate("Run", "hi"), "चलाएँ");
  assert.equal(PT.dictTranslate("Run", "te"), "అమలు చేయండి");
  assert.equal(PT.dictTranslate("Run", "es"), "Ejecutar");
  assert.equal(PT.dictTranslate("Mode", "hi"), "मोड");
  assert.equal(PT.dictTranslate("Mode", "de"), "Modus");
  assert.equal(PT.dictTranslate("All pages", "ja"), "全ページ");
});

/* Minimal fake DOM (same shape as page-translate.test.mjs). */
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

await t("dynamic nodes: tool UI translates, English restore is byte-exact", async () => {
  const label = text("  Background colour  ");
  const input = el("INPUT", [], { placeholder: "Enter a password", type: "text" });
  const root = el("BODY", [el("LABEL", [label]), input]);
  await PT.translatePage("de", root);
  assert.equal(label.nodeValue, "  Hintergrundfarbe  ");
  assert.equal(input.attrs.placeholder, "Passwort eingeben");
  /* Node added while German is active (tool opens / re-renders). */
  const dyn = text("Select all");
  const dynEl = el("BUTTON", [dyn]);
  root.appendChild(dynEl);
  await PT.translatePage("de", dynEl, { quiet: true });
  assert.equal(dyn.nodeValue, "Alle auswählen");
  /* App itself rewrites a node in English while translated: restore
     must not clobber the new value with the stale original. */
  dyn.nodeValue = "Clear all";
  await PT.translatePage("en", root);
  assert.equal(label.nodeValue, "  Background colour  ", "byte-exact text");
  assert.equal(input.attrs.placeholder, "Enter a password", "byte-exact attr");
  assert.equal(dyn.nodeValue, "Clear all", "app-changed node not clobbered");
});

await t("dynamic templates: de/fr/pt/ja runner + sponsor strings", () => {
  assert.equal(PT.dictTranslate("STEP 2 OF 5 · Merge PDF", "de"),
    "SCHRITT 2 VON 5 · PDF zusammenführen");
  assert.equal(PT.dictTranslate("▶ Run with these 3 files", "fr"),
    "▶ Exécuter avec ces 3 fichiers");
  assert.equal(PT.dictTranslate("Done — 4 steps, file carried through each one.", "pt"),
    "Pronto — 4 etapas, arquivo passou por cada uma.");
  assert.equal(PT.dictTranslate("See all 52 pipelines →", "ja"),
    "52件のパイプラインをすべて見る →");
  assert.equal(PT.dictTranslate("Sponsor slots: 2 of 10 taken · 8 left", "de"),
    "Sponsor-Slots: 2 von 10 · 8 frei");
});

await t("no status pill reintroduced", () => {
  const src = fs.readFileSync("assets/js/page-translate.js", "utf8");
  assert(!src.includes("translateStatus"), "no translateStatus pill");
  for (const code of LOCALES) {
    const pack = fs.readFileSync("assets/i18n-" + code + ".js", "utf8");
    assert(pack.includes("i18n-tool-ui:start"), code + " pack block present");
    assert(!/translateStatus/.test(pack), code + " pack has no pill");
  }
});

console.log(passed + " passed");
