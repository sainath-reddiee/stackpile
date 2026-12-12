/* VERIFY-LIVE gap build (12 Dec 2026): regression tests for the 12
   ihatepdf-comparison gaps. Pure helpers sliced from shipped files;
   wiring checked structurally.
   Run: node tests/gap-batch.test.mjs */
import fs from "node:fs";
import assert from "node:assert";
const root = new URL("../", import.meta.url);
const read = (p) => fs.readFileSync(new URL(p, root), "utf8");
let n = 0;
const eq = (got, want, msg) => { assert.deepStrictEqual(got, want, msg); n++; };
const ok = (cond, msg) => { assert.ok(cond, msg); n++; };

const src10 = read("assets/js/app-part-10.js");
const src12 = read("assets/js/app-part-12.js");
const a = src10.indexOf("/*SPB2-PURE-START*/"), b = src10.indexOf("/*SPB2-PURE-END*/");
const SPB2 = new Function(src10.slice(a, b) + "; return SPB2;")();

/* 1 merge unify sizes/fit */
eq(SPB2.pageSizePt("a4"), [595.28, 841.89], "A4 pt");
eq(SPB2.pageSizePt("tabloid"), [792, 1224], "Tabloid pt");
eq(SPB2.pageSizePt("executive"), [522, 756], "Executive pt");
ok(Math.abs(SPB2.pageSizePt("custom", 210, 297, "mm")[0] - 595.28) < 0.1, "custom mm->pt");
eq(SPB2.pageSizePt("custom", 1, 1, "mm"), null, "tiny custom rejected");
eq(SPB2.pageSizePt("nope"), null, "unknown size rejected");
{
  const fit = SPB2.fitRect(100, 100, 200, 400, "fit", 0);
  eq([fit.w, fit.h, fit.x, fit.y], [200, 200, 0, 100], "fit centres whole page");
  const fill = SPB2.fitRect(100, 100, 200, 400, "fill", 0);
  eq([fill.w, fill.h], [400, 400], "fill covers");
  const stretch = SPB2.fitRect(100, 100, 200, 400, "stretch", 10);
  eq([stretch.w, stretch.h, stretch.x], [180, 380, 10], "stretch exact with margin");
}
ok(src12.includes("p.scaleContent(sx,sy)") && src10.includes("SPB2.fitRect(dispW"), "merge unify scales vector pages (fitRect in SPB2 placement helper)");
ok(src10.includes("fq-rotate") && src10.includes("fq-crop"), "per-file rotate/crop on merge cards");
ok(read("assets/tools/pdf/pdf-merge.js").includes("fpMergeSize"), "unify panel in merge options");

/* 2 split names/helpers/half */
eq(SPB2.splitPartName("Chapter 1", "x.pdf"), "Chapter 1.pdf", "editable name gains .pdf");
eq(SPB2.splitPartName("a/b:c", "x.pdf"), "a-b-c.pdf", "unsafe chars replaced");
eq(SPB2.splitPartName("  ", "fallback.pdf"), "fallback.pdf", "blank keeps fallback");
eq(SPB2.halfCut(10, 50), 5, "half cut 50%");
eq(SPB2.halfCut(10, 30), 3, "half cut 30%");
eq(SPB2.halfCut(3, 99), 2, "half cut clamps leaving a page");
eq(SPB2.halfCut(10, 0), 5, "half cut defaults 50");
ok(src10.includes("sp-part-name") && src10.includes("_partNames"), "editable part names wired");
ok(src10.includes('data-spb1-act="invert"') && src10.includes('data-spb1-act="all"'),
   "Pick All/Odd/Even/Invert helpers already present");
ok(read("assets/tools/pdf/pdf-split.js").includes("fpHalfCut"), "half cut% option present");

/* 3 visual redact multi-phrase */
eq(SPB2.parsePhrases("John Smith\nsecret, project\n\njohn smith\n"),
   ["John Smith", "secret, project"], "one phrase per line, commas kept, deduped");
ok(src12.includes("SPB2.parsePhrases") && src12.includes("missingR"), "multi-phrase run + not-found named");
ok(read("assets/tools/pdf/pdf-redact.js").includes("one phrase per line"), "redact textarea labelled");
ok(read("assets/tools/pdf/pdf-redact.js").includes("auto-redact-pii"), "detector tool cross-linked");

/* 4 invert modes */
eq(SPB2.invertPixel(255, 255, 255, "full"), [0, 0, 0], "full invert white");
eq(SPB2.invertPixel(0, 0, 0, "full"), [255, 255, 255], "full invert black");
ok(SPB2.invertPixel(255, 255, 255, "dark")[0] < 40, "dark: white -> near black");
ok(SPB2.invertPixel(0, 0, 0, "dark")[0] > 200, "dark: black -> soft white");
eq(SPB2.invertPixel(255, 0, 0, "grayscale"), [76, 76, 76], "grayscale luminance");
{
  const sep = SPB2.invertPixel(255, 255, 255, "sepia");
  ok(sep[0] >= sep[1] && sep[1] > sep[2], "sepia warm ordering");
}
ok(src12.includes("fpInvertMode") && src12.includes("SPB2.invertPixel"), "invert modes wired");

/* 5 thumbmark */
{
  const tm = read("assets/tools/business-and-finance/thumbmark.js");
  ok(tm.includes("violet") && tm.includes("tmSensitivity") && tm.includes("transparent"),
     "ink colours + sensitivity + transparent PNG");
  const win = {};
  const fn = new Function("window", "$", "__lazyFill", tm + "; return window.__thumbmarkTest;");
  const api = fn(win, () => null, () => {});
  const svg = api.svg("A & B", true);
  ok(svg.includes("A &amp; B") && !svg.includes('fill="#ffffff"'), "transparent svg, name escaped");
  ok(api.svg("X", false).includes('fill="#ffffff"'), "print svg has white page");
}

/* 6 handwriting glyph JSON + txt */
for (const f of ["assets/tools/pdf/text-handwriting.js", "assets/tools/pdf/pdf-handwriting.js"]) {
  const s = read(f);
  ok(s.includes("glyphExportJson") && s.includes("glyphImportValidate") && s.includes("hw2TxtFile"),
     f + " glyph JSON + txt upload");
  ok(s.includes("your current letters are unchanged"), f + " import validates before replace");
}
{
  const s = read("assets/tools/pdf/text-handwriting.js");
  const i = s.indexOf("function glyphImportValidate"), j = s.indexOf("function persistGlyphs");
  const validate = new Function("GLYPH_CHARS", s.slice(i, j) + "; return glyphImportValidate;")
    ("abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,!?'-".split(""));
  eq(Object.keys(validate(JSON.stringify({ glyphs: { a: [[[0.1, 0.2], [0.3, 0.4]]] } }))), ["a"],
     "valid glyph JSON accepted");
  assert.throws(() => validate("not json"), /not valid JSON/); n++;
  assert.throws(() => validate(JSON.stringify({ glyphs: { a: "x" } })), /invalid stroke/); n++;
  assert.throws(() => validate(JSON.stringify({ glyphs: { "€": [[[0, 0]]] } })), /no usable glyphs/); n++;
}

/* 7 images->PDF + pdf-jpg */
ok(src12.includes("pdfRotateAll") && src12.includes("pdfSort") && src12.includes("pdfQuality")
   && src12.includes('fitMode==="actual"'), "img2pdf rotate-all/sort/quality/actual");
ok(src10.includes("Rotate image ("), "per-image rotate on queue card");
ok(src12.includes("fpPrefix") && src12.includes("fpPageNum"), "pdf-jpg prefix + page-number toggle");

/* 8 word modes */
{
  const cv = read("assets/js/convert-extras.js");
  ok(cv.includes("b4ConvertWordExact") && cv.includes("b4ConvertWordPicture")
     && cv.includes("CVX.wordModeLabel"), "exact + picture converters");
  ok(cv.includes('b.t==="mono"'), "mono layout block in DOCX xml");
  const ca = cv.indexOf("/*SPB4-PURE-START*/"), cb = cv.indexOf("/*SPB4-PURE-END*/");
  const CVX = new Function("var CVX={};\n" + cv.slice(ca, cb) + "\nreturn CVX;")();
  const xml = CVX.docxDocumentXml([{ t: "mono", text: "a  b\nc" }]);
  ok(xml.includes("Consolas") && xml.includes("a  b"), "exact mode keeps spacing in DOCX");
  ok(read("assets/tools/pdf/pdf-word.js").includes("b4WordMode"), "mode selector on pdf-word");
}

/* 9 compare toggles + marked-up */
{
  const b5 = read("assets/js/b5-audio-ai.js");
  const i = b5.indexOf("function normalizeCompare");
  const norm = new Function(b5.slice(i, b5.indexOf("\n}", i) + 2) + "; return normalizeCompare;")();
  eq(norm("Hello, World!", { ignoreCase: true, ignorePunct: true }), "hello world", "ignore both");
  eq(norm("Hello, World!", { ignoreCase: true }), "hello, world!", "ignore case only");
  eq(norm("Hello, World!", {}), "Hello, World!", "no toggles = unchanged");
  const cmp = read("assets/tools/pdf/pdf-compare.js");
  ok(cmp.includes("cmpIgnoreCase") && cmp.includes("cmpIgnorePunct") && cmp.includes("cmpMarkedPdf"),
     "compare toggles + marked-up PDF wired");
}

/* 10 auto-redact score/sections */
{
  const ar = read("assets/tools/pdf/auto-redact-pii.js");
  const win = {};
  const i = ar.indexOf("/* Privacy score"), j = ar.indexOf("window.__autoRedactPii=", i);
  const api = new Function(ar.slice(i, j) + "; return {privacyScore,hiddenMarkers};")();
  eq(api.privacyScore([], 0, 0), 100, "clean = 100");
  ok(api.privacyScore([{ type: "aadhaar" }], 0, 0) < api.privacyScore([{ type: "ip" }], 0, 0),
     "aadhaar hurts more than ip");
  ok(api.privacyScore([], 2, 1) < 100, "metadata/hidden lower score");
  eq(api.hiddenMarkers("/EmbeddedFile /JavaScript /Annots"), 
     ["embedded file attachment(s)", "JavaScript action(s)", "annotation(s)"], "hidden markers named");
  ok(ar.includes("wPiiSections") && ar.includes("Privacy score:"), "score + sections rendered");
}

/* 11 batch encrypt */
ok(src10.includes("Batch encrypted") && src10.includes("protected-pdfs.zip"), "batch encrypt ZIP");
ok(read("assets/tools/pdf/pdf-protect.js").includes('"fileMultiple": true'), "protect accepts multiple");
ok(src10.includes("already password-protected, left out"), "batch skips protected, named");

/* 12 resume accents (already present) + TXT/DOCX import */
{
  const rb = read("assets/tools/business-and-finance/resume-builder.js");
  ok(rb.includes("rb-swatch") && rb.includes("Accent colour"), "accent swatches already present");
  ok(rb.includes("rbImportText") && rb.includes("parseResumeText") && rb.includes("docxXmlToText"),
     "TXT/DOCX import wired");
  const win = {};
  const api = new Function("window", "__lazyFill", "document", rb + "; return window.__BIZ5.resume;")
    (win, () => {}, undefined);
  const r = api.parseResumeText(
    "Asha Verma\nData Analyst\nasha@example.com\n\nSummary\nAnalyst with 4 years.\n\nSkills\nSQL, Excel\n\nExperience\nData Analyst 2023\n- Built dashboards\n- Cut load time 35%\n\nEducation\nB.Sc Statistics 2021");
  eq(r.basics.name, "Asha Verma", "txt import name");
  eq(r.basics.email, "asha@example.com", "txt import email");
  ok(r.sections.some((s) => s.type === "experience"
     && s.entries.some((e) => e.bullets.includes("Built dashboards"))), "txt import bullets");
  ok(r.sections.some((s) => s.type === "skills"), "txt import skills section");
  eq(api.docxXmlToText("<w:p><w:r><w:t>A &amp; B</w:t></w:r></w:p><w:p><w:r><w:t>C</w:t></w:r></w:p>"),
     "A & B\nC\n", "docx xml to text");
  assert.throws(() => api.parseResumeText("   \n  "), /No résumé text/); n++;
}

console.log("gap-batch: " + n + " assertions passed");
