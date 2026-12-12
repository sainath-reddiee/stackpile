/* Batch B4 Text fidelity + OCR fallback: pure-helper, structural and
   output-content tests. Slices the shipped SPB4 blocks out of
   convert-extras.js so the shipped code is tested, not a copy.
   XLSX checks use the vendored SheetJS; the Unicode-layer PDF check
   loads pdf-lib from B4_PDFLIB (default /tmp/pdf-lib.min.js) when
   present and is skipped with a note otherwise.
   Run: node tests/text-fidelity-b4.test.mjs */
import fs from "node:fs";
import assert from "node:assert";
import vm from "node:vm";

const root = new URL("../", import.meta.url);
const read = (p) => fs.readFileSync(new URL(p, root), "utf8");
let n = 0;
const eq = (got, want, msg) => { assert.deepStrictEqual(got, want, msg); n++; };
const ok = (cond, msg) => { assert.ok(cond, msg); n++; };

const conv = read("assets/js/convert-extras.js");
function sliceBetween(a, b) {
  const i = conv.indexOf(a), j = conv.indexOf(b, i);
  assert(i >= 0 && j > i, "slice markers " + a);
  return conv.slice(i, j);
}
const pureSrc =
  sliceBetween("CVX.pageRows=function", "async function pdfPages") +
  sliceBetween("CVX.columnBoundaries=function", "/* Ruled lines") +
  sliceBetween("/*SPB4-PURE-START*/", "/*SPB4-PURE-END*/");
const CVX = new Function("var CVX={};" + pureSrc + "; return CVX;")();

/* ---- synthetic page: heading, prose, table with merged header ---- */
function item(str, x, y, size, w) {
  return { str, transform: [size, 0, 0, size, x, y], width: w || str.length * size * 0.5, height: size };
}
const items = [
  item("Quarterly Report", 56, 760, 22),
  item("Revenue grew in every region this quarter and the", 56, 720, 11),
  item("warehouse bill stayed inside budget for the team.", 56, 704, 11),
  item("• First action item", 56, 680, 11),
  item("Sales by region (all figures in lakh)", 56, 640, 11, 330), // spans 3 cols
  item("Region", 56, 622, 11), item("Q1", 220, 622, 11), item("Q2", 360, 622, 11),
  item("North", 56, 604, 11), item("120", 220, 604, 11), item("135", 360, 604, 11),
  item("South", 56, 586, 11), item("98", 220, 586, 11), item("104", 360, 586, 11),
];
const rows = CVX.pageRows(items, 842);
const median = CVX.medianSize(rows);
eq(median, 11, "median body size");
eq(CVX.headingLevel(22, median, "Quarterly Report"), 1, "h1 by size");
eq(CVX.headingLevel(16, median, "Section"), 2, "h2 by size");
eq(CVX.headingLevel(13, median, "Subsection"), 3, "h3 by size");
eq(CVX.headingLevel(22, median, "x".repeat(200)), 0, "long banner is not a heading");
eq(CVX.listMarker("• Do it"), { kind: "bullet", text: "Do it" }, "bullet marker");
eq(CVX.listMarker("3. Do it").kind, "number", "number marker");
eq(CVX.listMarker("2026 was a year"), null, "year is not a list");

const tables = CVX.detectTables(rows);
const blocks = CVX.rowsToBlocks(rows, tables, median);
eq(blocks[0], { t: "h1", text: "Quarterly Report" }, "heading block first");
ok(blocks.some(b => b.t === "p" && b.text.includes("Revenue grew") && b.text.includes("warehouse bill")),
   "wrapped prose rejoined into one paragraph");
ok(blocks.some(b => b.t === "li" && b.text === "First action item"), "list block");
const tbl = blocks.find(b => b.t === "table");
ok(tbl, "table block detected");
eq(tbl.merges, [{ s: { r: 0, c: 0 }, e: { r: 0, c: 2 } }], "merged header spans 3 columns");
eq(tbl.grid[0][0], "Sales by region (all figures in lakh)", "merged cell keeps text");
eq(tbl.grid[0][1], "", "spanned cell cleared");
eq(tbl.grid[2], ["North", "120", "135"], "table data row intact");

/* no false merge when neighbours exist */
const noMerge = CVX.tableMerges(
  [{ cells: [{ x: 56, w: 200, s: "Wide but occupied" }, { x: 220, w: 30, s: "Q1" }] }],
  [56, 220, 360], [["Wide but occupied", "Q1", ""]]);
eq(noMerge.merges, [], "occupied neighbour blocks merge");

/* ---- reading vs layout text ---- */
const reading = CVX.readingText(rows, tables, median);
ok(reading.includes("North\t120\t135"), "reading mode tab-separates table rows");
ok(reading.includes("• First action item"), "reading mode keeps bullet");
const layout = CVX.layoutText(rows, 595);
const northLine = layout.split("\n").find(l => l.includes("North"));
ok(/^North\s{10,}120\s+135$/.test(northLine), "layout mode keeps columns side by side: " + JSON.stringify(northLine));
ok(layout.split("\n").some(l => l === ""), "layout mode blank line for vertical gap");

/* ---- OCR words -> rows ---- */
const ocrRows = CVX.ocrWordsToRows([
  { text: "नमस्ते", bbox: { x0: 100, y0: 100, x1: 300, y1: 150 } },
  { text: "world", bbox: { x0: 320, y0: 100, x1: 500, y1: 150 } },
  { text: "second", bbox: { x0: 100, y0: 200, x1: 300, y1: 250 } },
  { text: "  ", bbox: { x0: 0, y0: 0, x1: 10, y1: 10 } },
], 0.5, 0.5, 842);
eq(ocrRows.length, 2, "OCR words grouped into rows");
eq(ocrRows[0].text, "नमस्ते world", "OCR row text in order, non-Latin kept");

/* ---- DOCX XML content ---- */
const docXml = CVX.docxDocumentXml(blocks.concat([
  { t: "image", rel: "rIdImg1", id: 1, w: 3000000, h: 2000000 },
  { t: "pagebreak" },
  { t: "p", text: "Tom & Jerry <3 \"quotes\"" },
]));
ok(docXml.includes('<w:pStyle w:val="Heading1"/>'), "DOCX heading style applied");
ok(docXml.includes('<w:gridSpan w:val="3"/>'), "DOCX merged cell gridSpan");
ok(docXml.includes("TableGrid"), "DOCX table style");
ok(docXml.includes('r:embed="rIdImg1"'), "DOCX image relationship");
ok(docXml.includes('<w:br w:type="page"/>'), "DOCX page break");
ok(docXml.includes("Tom &amp; Jerry &lt;3 &quot;quotes&quot;"), "DOCX text XML-escaped");
ok(CVX.docxStylesXml().includes('w:styleId="Heading1"'), "styles define Heading1");
eq((docXml.match(/<w:tbl>/g) || []).length, 1, "one table element");

/* ---- Unicode CMap / CID ---- */
const cid = CVX.cidMap([{ text: "नमस्ते" }, { text: "Aन" }]);
ok(cid.chars.includes("न") && cid.chars.includes("A"), "CID map collects scripts");
const cmap = CVX.unicodeCmap(cid.chars);
ok(cmap.includes("beginbfchar") && cmap.includes("<0928>"), "CMap maps Devanagari U+0928");
eq(CVX.cidEncode("A", cid).length, 4, "CID encode is 2 bytes per char");
eq(CVX.OCR_CAP, 20, "OCR cap raised to 20");

/* ---- XLSX merged cells survive write/read (vendored SheetJS) ---- */
{
  const sandbox = { console, setTimeout, URL, Blob };
  sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(read("assets/vendor/xlsx.full.min.js"), sandbox);
  const X = sandbox.XLSX;
  ok(!!X, "SheetJS loaded");
  const ws = {};
  tbl.grid.forEach((row, r) => row.forEach((cell, c) => {
    if (cell === "") return;
    ws[X.utils.encode_cell({ r, c })] = { t: "s", v: cell };
  }));
  ws["!ref"] = "A1:C4";
  ws["!merges"] = tbl.merges;
  const wb = X.utils.book_new();
  X.utils.book_append_sheet(wb, ws, "P1 Table 1");
  const data = X.write(wb, { bookType: "xlsx", type: "array" });
  const back = X.read(new Uint8Array(data), { type: "array" });
  const sheet = back.Sheets[back.SheetNames[0]];
  eq(JSON.parse(JSON.stringify(sheet["!merges"])), [{ s: { r: 0, c: 0 }, e: { r: 0, c: 2 } }],
     "XLSX merge range survives write/read");
  eq(sheet.A1.v, "Sales by region (all figures in lakh)", "XLSX merged value");
  eq(sheet.A3.v, "North", "XLSX data cell");
}

/* ---- Unicode invisible layer in a real PDF (pdf-lib when present) ---- */
const libPath = process.env.B4_PDFLIB || "/tmp/pdf-lib.min.js";
if (fs.existsSync(libPath)) {
  const sandbox = { console, setTimeout, URL, Blob, Image: class {} };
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
  ok(typeof CVX2.unicodeLayer === "function", "unicodeLayer exposed");
  const doc = await sandbox.PDFLib.PDFDocument.create();
  const words = [
    { text: "नमस्ते", bbox: { x0: 100, y0: 100, x1: 300, y1: 150 } },
    { text: "வணக்கம்", bbox: { x0: 100, y0: 200, x1: 300, y1: 250 } },
    { text: "Hello", bbox: { x0: 100, y0: 300, x1: 260, y1: 350 } },
  ];
  const layer = CVX2.unicodeLayer(doc, words);
  ok(!!layer, "unicode layer built");
  const page = doc.addPage(); page.setSize(595, 842);
  eq(layer.draw(page, words, { x: 0, y: 0, w: 595, h: 842 }, 1190, 1684), 3,
     "all words placed incl. non-Latin");
  const bytes = await doc.save({ useObjectStreams: false });
  const raw = Buffer.from(bytes).toString("latin1");
  ok(raw.startsWith("%PDF-"), "output is a PDF");
  ok(raw.includes("/Type0") && raw.includes("/ToUnicode"), "Type0 font + ToUnicode in file");
  const loaded = await sandbox.PDFLib.PDFDocument.load(bytes);
  eq(loaded.getPageCount(), 1, "PDF reloads with one page");
} else {
  console.log("note: pdf-lib not found, Unicode-layer PDF check skipped");
}

/* ---- structural wiring ---- */
ok(conv.includes('word:function(files){return runPdfWordB4(files,false);}'), "word mode wired to B4");
ok(conv.includes('todocx:function(files){return runPdfWordB4(files,true);}'), "todocx mode wired to B4");
ok(conv.includes("text:runPdfTextB4"), "text mode wired to B4");
ok(conv.includes("t.merges") && conv.includes("offsetMerges"), "Excel merges wired in all layouts");
ok(!conv.includes("gridToSheet(\"P\"+pages[i]"), "dead merges plumbing replaced");
const wordTool = read("assets/tools/pdf/pdf-word.js");
ok(wordTool.includes('"fileMultiple": true') && wordTool.includes("b4Ocr"), "Word batch + OCR toggle");
const textTool = read("assets/tools/pdf/pdf-text.js");
ok(textTool.includes("b4TextMode") && textTool.includes("Layout"), "Text layout mode control");
const xlTool = read("assets/tools/pdf/pdf-tables.js");
ok(xlTool.includes("b4Ocr") && xlTool.includes("real Excel merges"), "Excel OCR toggle + merge copy");
const app11 = read("assets/js/app-part-11.js");
ok(app11.includes("unicodeLayer") && app11.includes("Math.min(CAP,pdf.numPages)"),
   "Searchable PDF unicode layer + cap 20");
ok(!app11.includes("first 5 pages"), "no stale 5-page copy in searchable core");
const app10 = read("assets/js/app-part-10.js");
ok(app10.includes("Math.min(20,pdf.numPages)"), "OCR tool cap 20");
const ocrTool = read("assets/tools/media/ocr-search-pdf.js");
ok(ocrTool.includes("first 20 pages") && !ocrTool.includes("Latin font"),
   "Searchable copy updated");
const idx = read("index.html");
ok(idx.includes("in-tool OCR fallback (up to 20 scanned pages"), "homepage FAQ/stubs updated");

console.log(`text-fidelity-b4: ${n} checks passed`);
