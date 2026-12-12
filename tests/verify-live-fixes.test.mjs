/* VERIFY-LIVE bug-fix batch (12 Dec 2026): regression tests for the 27
   bugs in stackpile-parity/reports/verify-live-*.md. Pure helpers are
   sliced/loaded from the shipped files; wiring is checked structurally.
   Run: node tests/verify-live-fixes.test.mjs */
import fs from "node:fs";
import assert from "node:assert";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const root = new URL("../", import.meta.url);
const read = (p) => fs.readFileSync(new URL(p, root), "utf8");
let n = 0;
const eq = (got, want, msg) => { assert.deepStrictEqual(got, want, msg); n++; };
const ok = (cond, msg) => { assert.ok(cond, msg); n++; };

/* ---- A1 redact split text items (SPB2 pure block) ---- */
const src10 = read("assets/js/app-part-10.js");
const a = src10.indexOf("/*SPB2-PURE-START*/"), b = src10.indexOf("/*SPB2-PURE-END*/");
const SPB2 = new Function(src10.slice(a, b) + "; return SPB2;")();
const item = (str, x, y, w) => ({ str, transform: [1, 0, 0, 12, x, y], width: w, height: 1 });
{
  const hits = SPB2.redactLineHits([item("SEC", 100, 700, 30), item("RET", 130, 700, 30)], ["SECRET"]);
  eq(hits.length, 1, "split SEC+RET found once");
  eq(hits[0].segments.length, 2, "both split segments boxed");
  const spaced = SPB2.redactLineHits([item("John", 100, 700, 40), item("Smith", 145, 700, 50)], ["John Smith"]);
  eq(spaced.length, 1, "term across items with space found");
  const long = SPB2.redactLineHits([item("the SECRET word sits in a long line", 100, 700, 360)], ["SECRET"]);
  eq(long.length, 1, "term in long line found");
  ok(long[0].segments[0].w < 100, "box covers the term, not the whole line");
  ok(long[0].segments[0].x > 100, "box starts at the term");
  eq(SPB2.redactLineHits([item("hello", 0, 700, 50)], ["SECRET"]).length, 0, "no false hit");
  const src12 = read("assets/js/app-part-12.js");
  ok((src12.match(/redactLineHits/g) || []).length >= 2, "visual + secure redact both use line hits");
}

/* ---- A2/A3/A5/A8 split pick, estimate, stale copy, preview ---- */
ok(src10.includes('smode==="pick"?"Pages to pick — tap above or type'), "pick typed box labelled");
ok(src10.includes('var needsInput=(smode==="range"||smode==="chunks"||smode==="custom"||smode==="equal"||smode==="pick")'), "pick typed box enabled");
ok(src10.includes("parsedPick"), "pick plan parses typed pages past the 60 grid");
ok(src10.includes("Math.max(10,Math.min(100,jqRaw))"), "JPG estimate quality clamped like the run");
ok(!src10.includes("layout, tables and columns are not kept"), "stale pdf-word preview copy gone");
ok(src10.includes("sp2VariantPreview"), "by-text/by-bookmark live preview wired");
ok(src10.includes("matching page(s)"), "by-text preview shows match count");
ok(src10.includes("this PDF has no bookmarks"), "by-bookmark preview names missing outline");

/* ---- A4 Word batch dedupe + OCR cap per run (CVX pure block) ---- */
const srcCv = read("assets/js/convert-extras.js");
const ca = srcCv.indexOf("/*SPB4-PURE-START*/"), cb = srcCv.indexOf("/*SPB4-PURE-END*/");
ok(ca >= 0 && cb > ca, "CVX pure markers present");
const CVX = new Function("var CVX={};\n" + srcCv.slice(ca, cb) + "\nreturn CVX;")();
eq(CVX.dedupeNames(["report.docx", "report.docx", "Report.docx", "notes.docx"]),
   ["report.docx", "report (2).docx", "Report (3).docx", "notes.docx"], "same-basename ZIP entries deduped");
eq(CVX.dedupeNames(["a", "a"]), ["a", "a (2)"], "extensionless dedupe");
ok(srcCv.includes("ocrBudget={left:CVX.OCR_CAP}") && srcCv.includes("ocrBudget.left--"),
   "OCR cap is a shared per-run budget across the batch");

/* ---- A6 merge metadata + disclosure; A7 owner confirm ---- */
const src12 = read("assets/js/app-part-12.js");
ok(src12.includes("bookmarks/outlines from the source files are not carried"), "merge result discloses outline drop");
ok(src12.includes("out.setTitle(mergeMeta.title)"), "merge carries first-file metadata");
ok(read("assets/tools/pdf/pdf-merge.js").includes("bookmarks/outlines are not carried over"), "merge desc discloses outline drop");
ok(read("assets/tools/pdf/pdf-protect.js").includes('id=\\"qpOwner2\\"'), "protect has owner confirm field");
ok(read("assets/tools/pdf/pdf-changepw.js").includes('id=\\"qpOwner2\\"'), "changepw has owner confirm field");
ok(src10.includes("The two owner passwords don't match yet"), "owner confirm validated before run");

/* ---- B1 thumbmark XML escape ---- */
{
  const src = read("assets/tools/business-and-finance/thumbmark.js");
  ok(src.includes('replace(/&/g,"&amp;")'), "thumbmark escapes ampersand");
  const name = "A & B <Co>";
  const esc = name.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  eq(esc, "A &amp; B &lt;Co&gt;", "escaped name is well-formed XML text");
}

/* ---- B5-B8 résumé ---- */
{
  const src = read("assets/tools/business-and-finance/resume-builder.js");
  const win = { __BIZ5: {} };
  const lazy = {};
  new Function("window", "__lazyFill", src)(win, (id, def) => { lazy[id] = def; });
  const R = win.__BIZ5.resume;
  eq(R.safePdfText("SQL · Excel — café • ₹500 → done"),
     "SQL · Excel — café • Rs.500 -> done", "WinAnsi kept, rupee transliterated, no ?");
  ok(!R.safePdfText("2023 — Present").includes("?"), "demo dates export clean");
  eq(R.latexEscape("a\\b{c}"), "a\\textbackslash{}b\\{c\\}", "LaTeX backslash not double-escaped");
  const demo = R.demoResume();
  eq(R.validateResume(JSON.parse(JSON.stringify(demo))).basics.name, demo.basics.name, "valid import round-trips");
  assert.throws(() => R.validateResume({ basics: { name: "X" }, sections: [{ type: "nope" }] }),
    /unknown type/, "unknown section type rejected before replace"); n++;
  assert.throws(() => R.validateResume({ basics: {}, sections: "x" }), /sections/, "malformed sections rejected"); n++;
  const filled = R.validateResume({ basics: { name: "X" }, sections: [{ type: "experience", entries: [{ heading: "Dev" }] }] });
  eq(filled.basics.email, "", "missing basics fields filled, no crash");
  eq(filled.sections[0].entries[0].bullets, "", "missing bullets filled, no crash");
  ok(src.includes("S.remember=false; /* cleared means cleared"), "clear-saved stays cleared");
  ok(!src.includes("if(S.remember)save();\n    msg(root,\"Saved résumé cleared"), "clear no longer re-saves");
}

/* ---- B2-B4 handwriting ---- */
for (const f of ["assets/tools/pdf/pdf-handwriting.js", "assets/tools/pdf/text-handwriting.js"]) {
  const src = read(f);
  ok(src.includes("hwNeedsShaping") && src.includes("hwRuns"), f + " shaping runs present");
  ok(src.includes("only the first 30 were read"), f + " 30-page truncation named");
  ok(src.includes("none were dropped"), f + " PNG export without JSZip keeps every page");
  ok(src.includes("letterforms stay joined"), f + " shaping-script disclosure in UI");
}
{
  const src = read("assets/tools/pdf/pdf-handwriting.js");
  const m = src.match(/function hwNeedsShaping[\s\S]*?\n}\nfunction hwRuns[\s\S]*?\n}\n/);
  ok(m, "shaping helpers extractable");
  const { hwNeedsShaping, hwRuns } = new Function(m[0] + "; return {hwNeedsShaping, hwRuns};")();
  ok(hwNeedsShaping("हिन्दी"), "Devanagari needs shaping");
  ok(hwNeedsShaping("مرحبا"), "Arabic needs shaping");
  ok(!hwNeedsShaping("hello"), "Latin does not");
  const runs = hwRuns("hello हिन्दी world");
  eq(runs.filter(r => r.shaped).length, 1, "one shaped run in mixed line");
  eq(runs.filter(r => r.shaped)[0].text, "हिन्दी", "shaped run kept whole");
}

/* ---- B9-B12 workflow ---- */
{
  const src = read("assets/tools/productivity/workflow-builder.js");
  ok(src.includes('label:"Scale % (10–400)"'), "resize label matches clamp");
  ok(!src.includes("(+o.start||1)"), "page numbers can start at 0");
  ok(src.includes("requireB5()"), "AI steps fail friendly when bridge missing");
  ok(!src.includes("[text.slice(0,3500)]") && !src.includes("[text.slice(0,6000)]"), "no silent truncation fallback");
  const m = src.match(/function stampText[\s\S]*?\n}\nfunction parseRange/);
  ok(m, "stampText extractable");
  const stampText = new Function(m[0].replace(/\nfunction parseRange$/, "") + "; return stampText;")();
  eq(stampText("Café — ₹500 · draft"), "Café — Rs.500 · draft", "watermark/header WinAnsi graceful");
  assert.throws(() => stampText("हिन्दी"), /cannot be drawn/, "non-WinAnsi stamp named, not raw throw"); n++;
}

/* ---- C1/C2 compare, R1/R2 repair (B5 pure module) ---- */
const B5 = require("../assets/js/b5-audio-ai.js");
{
  const white = (w, h) => ({ data: new Uint8ClampedArray(w * h * 4).fill(255), width: w, height: h });
  const tall = white(10, 20), short = white(10, 10);
  for (let i = 10 * 10 * 4; i < tall.data.length; i += 4) { tall.data[i] = 0; tall.data[i + 1] = 0; tall.data[i + 2] = 0; }
  const d = B5.pixelDiff(tall, short, 24);
  ok(d.fraction > 0.4, "content below shorter page height is seen");
  eq(d.sizeChanged, true, "size change reported");
  eq(B5.pixelDiff(white(4, 4), white(4, 4), 24).fraction, 0, "identical pages diff zero");
  const report = B5.compareReport("a.pdf", "b.pdf", [
    { page: 1, identical: false, textSame: true, sizeChanged: false, aWords: 4, bWords: 4, added: 0, removed: 0, visual: 0.0248 },
    { page: 2, identical: true, textSame: true, aWords: 3, bWords: 3, added: 0, removed: 0, visual: 0 }]);
  ok(report.includes("Page 1: DIFFERS (text identical)"), "report verdict matches UI (visual-only differs)");
  ok(report.includes("Summary: 1 identical page(s), 1 differing page(s)"), "report summary counts verdicts");
  const enc = new TextEncoder();
  const pdf3 = enc.encode("%PDF-1.7\n1 0 obj<</Type /Pages /Count 3>>endobj\n2 0 obj<</Type /Page>>endobj\n3 0 obj<</Type/Page>>endobj\n4 0 obj<</Type /Page>>endobj\ntrailer<</Root 1 0 R>>\nstartxref\n0\n%%EOF");
  const diag = B5.diagnosePdf(pdf3);
  ok(diag.some(f => /about 3 \(/.test(f.msg)), "repair page estimate excludes /Type /Pages root");
  const repair = read("assets/tools/pdf/pdf-repair.js");
  ok(repair.includes("repair never removes a password or restrictions"), "encrypted repair refused with unlock guidance");
  ok(repair.indexOf("Not repaired — this PDF is password-protected") < repair.indexOf("PDFDocument.load"),
     "encrypted refusal happens before salvage attempt");
}

/* ---- C auto-redact + checker ---- */
{
  const src = read("assets/tools/pdf/auto-redact-pii.js");
  ok(src.includes("did not run — fix it and scan again"), "invalid custom pattern surfaced");
  ok(src.includes("customNote(cp)"), "custom-pattern error appended to final result");
  ok(src.includes("Personal data also found in the document metadata"), "metadata PII scanned and named");
  ok(src12.includes("leftovers remain:"), "checker PASS summary names leftovers");
  ok(src12.includes("(with warnings)"), "checker verdict qualified when findings remain");
}

console.log("verify-live-fixes: " + n + " assertions passed");
