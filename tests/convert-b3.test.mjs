/* Batch B3 Convert panels + Markdown: pure-helper, structural and
   output-content tests. Slices the SPB3 blocks out of the shipped files
   so the shipped code is tested, not a copy. The PDF output checks load
   pdf-lib from B3_PDFLIB (a local copy) when present and are skipped
   with a note otherwise; CI for this batch ran them.
   Run: B3_PDFLIB=/path/to/pdf-lib.min.js node tests/convert-b3.test.mjs */
import fs from "node:fs";
import assert from "node:assert";
import vm from "node:vm";

const root = new URL("../", import.meta.url);
const read = (p) => fs.readFileSync(new URL(p, root), "utf8");
let n = 0;
const eq = (got, want, msg) => { assert.deepStrictEqual(got, want, msg); n++; };
const ok = (cond, msg) => { assert.ok(cond, msg); n++; };

function slicePure(src, prelude, ret) {
  const a = src.indexOf("/*SPB3-PURE-START*/"), b = src.indexOf("/*SPB3-PURE-END*/");
  assert(a >= 0 && b > a, "SPB3 pure markers present");
  return new Function(prelude + src.slice(a, b) + "; return " + ret + ";")();
}

/* ---- Markdown segments (convert-extras) ---- */
const conv = read("assets/js/convert-extras.js");
const CVX = slicePure(conv, "var CVX={};", "CVX");
let seg = CVX.mdSegments("# T\n\nInline $x^2+y^2$ and $$\\int_0^1 f$$\n\n```mermaid\ngraph TD; A-->B\n```\n");
eq(seg.items.map(i => i.kind).sort(), ["math", "math", "mermaid"], "math+mermaid extracted");
const byKind = seg.items.filter(i => i.kind === "math");
eq(byKind.map(i => i.display).sort(), [false, true], "inline+display math flagged");
ok(seg.text.indexOf("@@SPB3ITEM") < seg.text.lastIndexOf("@@SPB3ITEM"), "placeholders placed in document");
ok(!seg.text.includes("$x^2"), "placeholder replaces source");
seg = CVX.mdSegments("It costs $5 and $10 total, or $5,$10 in bulk.");
eq(seg.items.length, 0, "currency is not maths");
seg = CVX.mdSegments("Use `$x$` in code and \\(a+b\\) inline.\n\n```js\nvar s = \"$not math$\";\n```");
eq(seg.items.map(i => i.src), ["a+b"], "code spans/fences protected, \\(\\) extracted");
ok(seg.text.includes("`$x$`"), "code span restored");
ok(seg.text.includes("$not math$"), "code fence restored");
seg = CVX.mdSegments("\\[E=mc^2\\]");
eq(seg.items[0].display, true, "\\[\\] display math");
eq(CVX.mdSegments("plain text, no maths").items.length, 0, "plain doc untouched");
eq(CVX.mdSegments("$$  $$").items.length, 0, "empty display math left alone");

/* ---- per-sheet CSV files ---- */
const csvFiles = CVX.sheetsToCsvFiles([
  { name: "P1 Table 1", rows: [["a", "b,c"], ["1", 'say "hi"']] },
  { name: "P1 Table 1", rows: [["x"]] },
  { name: "Bad/Name:?", rows: [] },
], "report");
eq(csvFiles.map(f => f.name),
  ["report - P1 Table 1.csv", "report - P1 Table 1 (2).csv", "report - Bad-Name-.csv"],
  "csv names unique + sanitised");
eq(csvFiles[0].text, 'a,"b,c"\n1,"say ""hi"""\n', "csv quoting");
eq(csvFiles[2].text, "", "empty sheet is empty csv, not a crash");
eq(CVX.sheetsToCsvFiles([{ name: "S", rows: [[{ v: 42 }, null]] }], "")[0].text, "42,\n",
  "typed cells + nulls");

/* ---- CSV palettes / folder / native formats (pdf-extras) ---- */
const pdfx = read("assets/js/pdf-extras.js");
const X = slicePure(pdfx, "var X={};", "X");
eq(Object.keys(X.csvPalettes), ["navy", "teal", "cream", "slate", "plain"], "palettes");
const folder = X.folderCsv([
  { name: "b.csv", webkitRelativePath: "data/b.csv" },
  { name: "notes.txt", webkitRelativePath: "data/notes.txt" },
  { name: "a.tsv", webkitRelativePath: "data/sub/a.tsv" },
  { name: "C.CSV", webkitRelativePath: "data/C.CSV" },
]);
eq(folder.keep.map(f => f.name), ["b.csv", "C.CSV", "a.tsv"], "folder keeps csv/tsv sorted by path");
eq(folder.skipped, 1, "folder skipped counted");
eq(X.folderCsv([]), { keep: [], skipped: 0 }, "empty folder");
eq(X.nativeFormat("/DCTDecode").ext, "jpg", "native jpeg");
eq(X.nativeFormat("/JPXDecode").ext, "jp2", "native jpeg2000");
eq(X.nativeFormat("/JBIG2Decode").ext, "jb2", "native jbig2");
eq(X.nativeFormat("/CCITTFaxDecode").ext, "tif", "native ccitt");
eq(X.nativeFormat("/FlateDecode"), null, "flate is raw pixels -> PNG");
eq(X.nativeFormat(""), null, "no filter -> PNG");
eq(X.nativeFormat("[/FlateDecode /DCTDecode]").ext, "jpg", "filter array");
const tif = X.ccittTiff(new Uint8Array([0x00, 0xff, 0x81]), 100, 50, -1);
eq([tif[0], tif[1]], [0x49, 0x49], "tiff little-endian mark");
const dv = new DataView(tif.buffer);
eq(dv.getUint16(2, true), 42, "tiff magic");
eq(dv.getUint16(8, true), 9, "tiff IFD entries");
eq([...tif.slice(-3)], [0x00, 0xff, 0x81], "ccitt stream appended untouched");
let comp = 0, stripOff = 0, stripBytes = 0;
for (let i = 0; i < 9; i++) {
  const o = 10 + i * 12, tag = dv.getUint16(o, true);
  if (tag === 259) comp = dv.getUint16(o + 8, true);
  if (tag === 273) stripOff = dv.getUint32(o + 8, true);
  if (tag === 279) stripBytes = dv.getUint32(o + 8, true);
}
eq(comp, 4, "G4 compression tag");
eq(stripBytes, 3, "strip byte count");
eq(stripOff, tif.length - 3, "strip offset points at stream");
const tif3 = X.ccittTiff(new Uint8Array([1]), 8, 8, 0);
eq(new DataView(tif3.buffer).getUint16(10 + 3 * 12 + 8, true), 3, "G3 compression tag");

/* ---- Doc Studio page settings (office-doc) ---- */
const doc = read("assets/js/office-doc.js");
const OFFICE = slicePure(doc, "var OFFICE={};", "OFFICE");
let ps = OFFICE.docPageSettings({});
eq([ps.size, ps.orient, ps.margin, ps.bg], ["a4", "portrait", "normal", "#ffffff"], "page defaults");
eq(ps.pageCss, "@page{size:A4;margin:20mm}", "print css default");
ps = OFFICE.docPageSettings({ size: "letter", orient: "landscape", margin: "narrow", bg: "#1D1712" });
eq(ps.pageCss, "@page{size:Letter landscape;margin:12mm}", "print css landscape");
eq(ps.width, 1056, "landscape width swaps");
eq(ps.darkBg, true, "dark bg detected");
eq(ps.paper, "letter", "direct-pdf paper key");
eq(ps.marginPt, 34, "narrow margin pt");
ps = OFFICE.docPageSettings({ size: "bogus", margin: "huge", bg: "red" });
eq([ps.size, ps.margin, ps.bg], ["a4", "normal", "#ffffff"], "invalid settings fall back");

/* ---- structural wiring ---- */
const txt = read("assets/tools/pdf/text-pdf.js");
ok(txt.includes('id="cvTxtFont"') && txt.includes('id="cvTxtSpacing"'), "TXT font+spacing controls");
ok(!txt.includes("cvTxtMono"), "TXT mono checkbox replaced by font picker");
const htmlTool = read("assets/tools/developer/html-to-pdf.js");
ok(htmlTool.includes('id="cvHtmlMargin"') && htmlTool.includes("margin:parseInt"), "HTML margins control wired (claim fixed)");
const mdTool = read("assets/tools/pdf/md-pdf.js");
ok(mdTool.includes('id=\\"cvMdMath\\"') && mdTool.includes('id=\\"cvMdMermaid\\"'), "Markdown toggles");
ok(!mdTool.includes("not rendered yet"), "Markdown stale limit copy gone");
ok(conv.includes("mathjax@3") && conv.includes("mermaid@10"), "lazy licence-clean engines");
ok(conv.includes("renderMdRich"), "rich renderer present");
const csvTool = read("assets/tools/pdf/csv-pdf.js");
ok(csvTool.includes("webkitdirectory") && csvTool.includes('id=\\"pxCPalette\\"') &&
   csvTool.includes('id=\\"pxCBorder\\"') && csvTool.includes('id=\\"pxCTitleText\\"'),
   "CSV folder + styling controls");
ok(pdfx.includes("__spCsvFolder") && pdfx.includes("nativeImages"), "CSV folder + native images wired");
ok(!pdfx.includes("nativeJpegs"), "jpeg-only path replaced");
ok(conv.includes("cvXlCsvZip") && conv.includes("sheetsToCsvFiles"), "reverse multi-sheet CSV ZIP");
ok(doc.includes("dcPageSize") && doc.includes("pdf-direct") && doc.includes("stackpile_doc_page_v1"),
   "Create page settings + direct PDF");
const extractTool = read("assets/tools/pdf/pdf-extractimg.js");
ok(extractTool.includes("Native format where possible"), "extract copy updated");

/* ---- PDF output content (real engine, when pdf-lib is available) ---- */
const libPath = process.env.B3_PDFLIB;
if (libPath && fs.existsSync(libPath)) {
  const sandbox = { console, setTimeout, clearTimeout, URL, Blob, Image: class {} };
  sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox;
  sandbox.document = {
    getElementById: () => null, addEventListener: () => {}, body: null,
    createElement: () => ({ style: {}, getContext: () => ({}) }),
  };
  sandbox.MutationObserver = class { observe() {} };
  sandbox.Event = class {};
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(libPath, "utf8"), sandbox);
  ok(!!sandbox.PDFLib, "pdf-lib loaded");
  vm.runInContext(conv, sandbox);
  const CVX2 = sandbox.window.CVX;
  ok(typeof CVX2.htmlToPdf === "function" && typeof CVX2.textToPdf === "function", "engines exposed");
  const para = "The nightly pipeline finished and the warehouse spend stayed inside budget for the week. ".repeat(30);
  const blocks = Array.from({ length: 12 }, () => ({ t: "p", runs: [{ s: para }] }));
  const compact = await CVX2.htmlToPdf(blocks, { font: "sans", lineLead: 1.15, margin: 42 });
  const spaced = await CVX2.htmlToPdf(
    Array.from({ length: 12 }, () => ({ t: "p", runs: [{ s: para }] })),
    { font: "serif", lineLead: 2, margin: 80 });
  ok(new TextDecoder().decode(compact.bytes.slice(0, 5)) === "%PDF-", "compact output is a PDF");
  ok(spaced.pages > compact.pages,
    `spacing+margin+serif paginates more (${compact.pages} -> ${spaced.pages})`);
  const land = await CVX2.htmlToPdf([{ t: "p", runs: [{ s: "Landscape page" }] }],
    { paper: "a4", landscape: true, bg: "#1d1712" });
  const loaded = await sandbox.PDFLib.PDFDocument.load(land.bytes);
  const size = loaded.getPage(0).getSize();
  ok(size.width > size.height && Math.round(size.width) === 842, "landscape A4 geometry");
  const css = CVX2.cssVars("--accent:#123456; --leading:1.9; --h1-size:30pt; --para-gap:14pt; --muted:#445566; body{font-size:13pt;font-family:Georgia,serif}",
    CVX2.THEMES.clean);
  eq([css.accent, css.leading, css.h1Size, css.paraGap, css.muted, css.baseSize, css.font],
    ["#123456", 1.9, 30, 14, "#445566", 13, "serif"], "custom CSS scope parsed");
  const txtOut = await CVX2.textToPdf("Title line\n\nBody text here.", { font: "mono", lineLead: 1.7 });
  ok(txtOut.pages === 1 && txtOut.bytes.length > 500, "TXT engine builds a PDF");
} else {
  console.log("note: B3_PDFLIB not set, PDF output checks skipped");
}

console.log(`convert-b3: ${n} checks passed`);
