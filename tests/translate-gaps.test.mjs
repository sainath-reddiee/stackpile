/* Language gaps fix (owner approved 15 Dec 2026): pipeline
   descriptions/buttons, hero/chips/FAQ instant dictionary hits
   hi/te/es; related cards use tDesc; cached dictionary engine is
   invalidated when the Bergamot model is on-device so blog prose
   translates on SPA navigation. No status pill.
   Run: node tests/translate-gaps.test.mjs */
import assert from "node:assert";
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
let passed = 0;
async function t(name, fn) { await fn(); passed++; console.log("ok -", name); }

globalThis.document = undefined;
const PT = require("../assets/js/page-translate.js");

await t("gaps: pipeline descriptions + buttons are dictionary hits hi/te/es", () => {
  const descs = [];
  for (const f of fs.readdirSync("assets/js")) {
    if (!/^preset.*\.js$/.test(f) || f.includes(".min.")) continue;
    const src = fs.readFileSync("assets/js/" + f, "utf8");
    for (const m of src.matchAll(/desc:\s*"([^"]+)"/g)) descs.push(m[1]);
  }
  assert.equal(descs.length, 52, "pipeline desc count " + descs.length);
  for (const code of ["hi", "te", "es"]) {
    for (const d of descs)
      assert(PT.dictTranslate(d, code) && PT.dictTranslate(d, code) !== d,
        code + " pipeline desc missing: " + d.slice(0, 60));
    for (const b of ["▶ Run pipeline", "Guide →", "Copy link", "No uploads",
                     "No sign-up", "Works offline", "Sponsored", "Merge PDFs",
                     "Is Stackpile really free?"])
      assert(PT.dictTranslate(b, code) && PT.dictTranslate(b, code) !== b,
        code + " button/chip missing: " + b);
  }
});

await t("gaps: related cards render tDesc, not raw English desc", () => {
  const src = fs.readFileSync("assets/js/tool-docs.js", "utf8");
  assert(src.includes('typeof tDesc==="function"?tDesc(x):x.desc'),
    "tool-docs related card must use tDesc");
});

await t("gaps: cached dictionary engine invalidated when model downloaded", async () => {
  const src = fs.readFileSync("assets/js/page-translate.js", "utf8");
  assert(src.includes('engine.engine === "dictionary"') &&
         src.includes("bergNow.isDownloaded(lang)"),
    "article trigger re-pick wiring present");
  assert(!src.includes("translateStatus"), "no status pill reintroduced");
});

console.log(passed + " passed");
