/* Visible translation status, footer dictionary completeness,
   demo-placeholder and footer-stats localisation (owner screenshots
   15 Dec 2026: Telugu footer/blog/search hint mixed English).
   Run: node tests/translate-status-footer.test.mjs */
import assert from "node:assert";
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
let passed = 0;
async function t(name, fn) { await fn(); passed++; console.log("ok -", name); }

/* Footer dictionary: every English foot* key exists hi/te/es, non-English */
await t("footer dictionary complete hi/te/es", () => {
  globalThis.I18N = { en: {}, hi: {}, te: {}, es: {} };
  globalThis.LANGS = [{ code: "en" }, { code: "hi" }, { code: "te" }, { code: "es" }];
  const src = fs.readFileSync(new URL("../assets/js/lang-extra.js", import.meta.url), "utf8");
  eval(src);
  const en = Object.keys(globalThis.I18N.en).filter((k) => k.startsWith("foot"));
  assert.ok(en.length >= 40, "foot keys " + en.length);
  for (const lang of ["hi", "te", "es"])
    for (const k of en) {
      assert.ok(globalThis.I18N[lang][k], lang + " missing " + k);
      if (!["footSuites","footCookies"].includes(k)) assert.notStrictEqual(globalThis.I18N[lang][k], globalThis.I18N.en[k], lang + " " + k + " still English"); /* Suites = same word in Spanish */
    }
  /* footer strings in index.html are dictionary-addressable */
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  for (const k of ["footTagline", "footExplore", "footBrowse", "footPipelines", "footSuites",
    "footAboutStackpile", "footSupportStackpile", "footAdvertise", "footAiSettings",
    "footHelp", "footReportBug", "footRequestTool", "footCompare", "footTerms"])
    assert.ok(html.includes('data-i18n="' + k + '"'), "index missing data-i18n " + k);
  delete globalThis.I18N; delete globalThis.LANGS;
});

/* Minimal DOM for the status pill */
function fakeEl(tag) {
  return { tagName: tag, children: [], attrs: {}, style: {}, hidden: false, textContent: "",
    setAttribute(k, v) { this.attrs[k] = v; }, getAttribute(k) { return this.attrs[k] ?? null; },
    appendChild(c) { this.children.push(c); return c; },
    addEventListener(ev, fn) { this["on" + ev] = fn; },
    set innerHTML(v) { if (!v) this.children = []; }, get innerHTML() { return ""; } };
}
globalThis.document = undefined;
const PT = require("../assets/js/page-translate.js");

await t("visible pill: progress, model-needed download action, failure retry, done hides", async () => {
  const body = fakeEl("BODY");
  let pill = null;
  globalThis.document = { body, createElement: fakeEl,
    getElementById: (id) => (id === "translateStatus" ? pill : null) };
  body.appendChild = (c) => { pill = c; body.children.push(c); return c; };
  globalThis.StackpileBergamot = { MODELS: { te: { name: "Telugu" } },
    download: async () => true, isDownloaded: async () => true, renderSettings() {} };
  PT.setStatus("translating", "te", { done: 48, total: 120 });
  assert.ok(pill && !pill.hidden, "pill visible during translation");
  assert.strictEqual(pill.attrs["data-no-translate"], "");
  assert.ok(pill.children[0].textContent.includes("40% (48/120)"), pill.children[0].textContent);
  PT.setStatus("translating", "te", { done: 0, total: 120 });
  assert.ok(pill.children[0].textContent.includes("0% (0/120)"), pill.children[0].textContent);
  assert.ok(/[\u0C00-\u0C7F]/.test(pill.children[0].textContent), "Telugu status text");
  PT.setStatus("unavailable", "te"); /* model language: guided download, not silent English */
  assert.ok(/[\u0C00-\u0C7F]/.test(pill.children[0].textContent));
  const btn = pill.children.find((c) => c.tagName === "button");
  assert.ok(btn && /[\u0C00-\u0C7F]/.test(btn.textContent), "Telugu Download model button");
  PT.setStatus("failed", "te");
  assert.ok(pill.children.find((c) => c.tagName === "button"), "Retry button on failure");
  PT.setStatus("done", "te");
  assert.strictEqual(pill.hidden, true, "pill hides on success");
  delete globalThis.document; delete globalThis.StackpileBergamot;
});

await t("demo placeholder never collected/fought by translator", () => {
  const input = { nodeType: 1, tagName: "INPUT", childNodes: [],
    attrs: { placeholder: "ప్రయత్నించండి: PDFలను ఒకటిగా కలపండి", "data-demo": "1", "aria-label": "Search the pile" },
    getAttribute(k) { return this.attrs[k] ?? null; }, setAttribute(k, v) { this.attrs[k] = v; } };
  const root = { nodeType: 1, tagName: "BODY", childNodes: [input],
    getAttribute: () => null };
  input.parentNode = root;
  const items = PT.collectItems(root, "te", []);
  assert.ok(!items.some((i) => i.attr === "placeholder"), "demo placeholder skipped");
  assert.ok(items.some((i) => i.attr === "aria-label"), "aria-label still translates");
});

await t("shell-extras: localised demo phrases + footer stats hi/te/es", () => {
  const src = fs.readFileSync(new URL("../assets/js/shell-extras.js", import.meta.url), "utf8");
  for (const s of ["ప్రయత్నించండి: ", "PDFలను ఒకటిగా కలపండి", "आज़माएँ: ", "Prueba: ",
    "టూల్స్", "उचित".slice(0, 0) + "मुफ़्त, साइन-अप नहीं", "gratis, sin registro",
    'el.setAttribute("data-no-translate","")', "topName(DEMO[idx])"])
    assert.ok(src.includes(s), "shell-extras missing: " + s);
  /* each localised demo list parallels the 12 English queries */
  for (const lang of ["hi", "te", "es"]) {
    const m = src.match(new RegExp(lang + ':\\{try:"[^"]*",phrases:\\[([^\\]]+)\\]'));
    assert.ok(m, lang + " demo phrases");
    assert.strictEqual((m[1].match(/","/g) || []).length + 1, 12, lang + " phrase count");
  }
});

await t("status phrases exist hi/te/es (model-needed, failed, download, retry)", () => {
  for (const lang of ["hi", "te", "es"])
    for (const k of ["Download the language model to translate the full page on this device.",
      "Translation could not finish on this device.", "Download model", "Retry"])
      assert.ok(PT.PHRASES[lang][k], lang + " missing status: " + k);
});

console.log(`\n${passed} passed`);
