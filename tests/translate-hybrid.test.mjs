/* Hybrid instant dictionaries (owner approved 15 Dec 2026): hi/te/es
   chrome + tool names/descriptions + categories + guide headings switch
   instantly from in-bundle dictionaries, zero new pages/routes; article
   body still uses the on-device Bergamot model. Dictionary hits apply
   before engine pick and are excluded from the engine queue.
   Run: node tests/translate-hybrid.test.mjs */
import assert from "node:assert";
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
let passed = 0;
async function t(name, fn) { await fn(); passed++; console.log("ok -", name); }

/* Route table = registry truth for tool ids + categories. */
const routes = JSON.parse(
  fs.readFileSync("functions/route-meta.js", "utf8")
    .replace(/^export default /, "").replace(/;\s*$/, "")).routes;
const toolIds = Object.keys(routes).filter((p) => p.startsWith("/tool/")).map((p) => p.slice(6));
const cats = [...new Set(toolIds.map((id) => routes["/tool/" + id].c))];

globalThis.TOOL_I18N = {};
for (const code of ["hi", "te", "es"]) require("../assets/i18n-" + code + ".js");

await t("hybrid: every tool has name+description in hi/te/es", () => {
  assert(toolIds.length >= 1100, "registry sanity " + toolIds.length);
  for (const code of ["hi", "te", "es"]) {
    const d = globalThis.TOOL_I18N[code];
    assert(d, code + " dictionary loaded");
    const missing = toolIds.filter((id) => !d[id] || !d[id][0] || !d[id][1]);
    assert.equal(missing.length, 0, code + " missing " + missing.slice(0, 8).join(","));
    const bytes = fs.statSync("assets/i18n-" + code + ".js").size;
    /* Per-language lazy-pack budget, recalibrated 23 Dec 2026 from
       measured packs (1,186 tools + 8,586 tool-UI phrases; the old flat
       600,000 predated the tool-UI tranches appended to hi/te/es and is
       below the mandated phrase coverage alone). Caps are measured
       size + ~5% headroom (hi 2,062,018 / te 2,193,244 / es 1,278,824
       raw; gzip 611,109 / 624,185 / 482,678), so bloat beyond that
       still fails. */
    const BUDGET = { hi: 2170000, te: 2310000, es: 1345000 };
    assert(bytes < BUDGET[code], code + " bundle budget " + bytes + " >= " + BUDGET[code]);
    console.log("  " + code + ": " + toolIds.length + " tools, " + bytes + " bytes lazy bundle");
  }
});

await t("hybrid: all 27 categories translated in hi/te/es", () => {
  const src = fs.readFileSync("assets/js/app-part-10.js", "utf8");
  assert.equal(cats.length, 27, "category count " + cats.length);
  for (const code of ["hi", "te", "es"]) {
    /* CAT_I18N literal + hybrid Object.assign additions both live here. */
    for (const c of cats)
      assert(src.includes('"' + c + '":[') || src.includes('"' + c + '": ['),
        code + " category missing in source: " + c);
  }
});

globalThis.document = undefined;
const PT = require("../assets/js/page-translate.js");

await t("hybrid: guide/FAQ headings are instant dictionary hits", () => {
  for (const code of ["hi", "te", "es"])
    for (const h of ["How to use it, step by step", "Questions, answered",
                     "Related guides", "Common mistakes", "How it works",
                     "1-Click Pipelines", "Run whole pipeline"])
      assert(PT.dictTranslate(h, code) && PT.dictTranslate(h, code) !== h,
        code + " heading not in dictionary: " + h);
});

await t("hybrid: dict hits apply before engine pick, excluded from queue", () => {
  const src = fs.readFileSync("assets/js/page-translate.js", "utf8");
  const pre = src.indexOf("Hybrid dictionaries: dictionary/cache hits");
  /* pickEngine gained a prompt argument ("force"/"ask"/"never"); the
     needle keeps the exact assignment + first argument so it still
     proves the first engine pick, not a later re-pick. */
  const pick = src.indexOf("engineCache[lang] = pickEngine(lang,");
  assert(pre > 0 && pick > pre, "pre-apply must precede engine pick");
  assert(src.includes("if (dict !== null) { cacheSet(lang, src, dict); outs[i] = dict; return; }"),
    "batch path must exclude dictionary hits from engine queue");
  assert(!src.includes("translateStatus"), "status pill stays removed");
});

await t("hybrid: picker copy is honest, no static language routes", () => {
  const p10 = fs.readFileSync("assets/js/app-part-10.js", "utf8");
  assert(p10.includes("switch instantly in Hindi, Telugu and Spanish"),
    "picker copy updated");
  assert(!p10.includes("stay in English for now"), "stale picker copy gone");
  assert(!Object.keys(routes).some((p) => /^\/(hi|te|es)\//.test(p)),
    "no /hi/ /te/ /es/ static routes added");
});

console.log("translate-hybrid PASS " + passed + "/5");
