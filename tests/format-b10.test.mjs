/* Batch B10 format honesty tail: MOBI/AZW parser + honest refusals,
   structured FB2, CBZ options, PDF bookmarks, HTML-by-URL validation,
   Excel .xls inputs, redrawn charts, conditional-format breadth.
   Pure helpers are sliced from the shipped convert-extras.js; PDF output
   checks load pdf-lib from B10_PDFLIB (default /tmp/pdf-lib.min.js).
   Run: node tests/format-b10.test.mjs */
import fs from "node:fs";
import assert from "node:assert";
import vm from "node:vm";

const root = new URL("../", import.meta.url);
const read = (p) => fs.readFileSync(new URL(p, root), "utf8");
let n = 0;
const eq = (got, want, msg) => { assert.deepStrictEqual(got, want, msg); n++; };
const ok = (cond, msg) => { assert.ok(cond, msg); n++; };
const throws = (fn, re, msg) => { assert.throws(fn, re, msg); n++; };

const conv = read("assets/js/convert-extras.js");
function slicePure(src) {
  const a = src.indexOf("/*SPB10-PURE-START*/"), b = src.indexOf("/*SPB10-PURE-END*/");
  assert(a >= 0 && b > a, "SPB10 pure markers present");
  const esc = (s) => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  return new Function("esc", "var CVX={PAPERS:{a4:[595.28,841.89],letter:[612,792],a5:[419.53,595.28],legal:[612,1008]}};" +
    src.slice(a, b) + "; return CVX;")(esc);
}
const CVX = slicePure(conv);

/* ---- PalmDOC decompression ---- */
eq([...CVX.palmDocDecompress(new Uint8Array([3, 65, 66, 67]))], [65, 66, 67], "literal run");
eq([...CVX.palmDocDecompress(new Uint8Array([0xc1]))], [0x20, 0x41], "space+xor byte");
/* "abc" then back-reference dist=3 len=3: bytes for (dist<<3)|(len-3) with top bits 10 */
{
  const v = 0x8000 | (3 << 3) | 0;
  const out = CVX.palmDocDecompress(new Uint8Array([3, 97, 98, 99, v >> 8, v & 255]));
  eq(new TextDecoder().decode(out), "abcabc", "back-reference copy");
}
throws(() => CVX.palmDocDecompress(new Uint8Array([0x80, 0x00])), /corrupt/, "bad backref refused");

/* ---- synthetic MOBI builder ---- */
function buildMobi({ html, compression = 2, encryption = 0, version = 6, extraFlags = 0, cover = false }) {
  const enc = new TextEncoder();
  const textBytes = enc.encode(html);
  const recSize = 4096;
  const textRecords = [];
  for (let i = 0; i < textBytes.length; i += recSize) {
    const chunk = textBytes.subarray(i, i + recSize);
    let rec;
    if (compression === 2) {
      const out = [];
      for (let k = 0; k < chunk.length; k += 8) {
        const part = chunk.subarray(k, k + 8);
        out.push(part.length, ...part);
      }
      rec = new Uint8Array(out);
    } else rec = chunk;
    if (extraFlags & 1) rec = new Uint8Array([...rec, 0x00, 0x01]); /* 2 trailing bytes */
    textRecords.push(rec);
  }
  const hLen = 232;
  const exthRecords = [];
  const author = enc.encode("Ada Example");
  const exthBody = [];
  const push32 = (arr, v) => arr.push(v >>> 24 & 255, v >>> 16 & 255, v >>> 8 & 255, v & 255);
  push32(exthBody, 100); push32(exthBody, 8 + author.length); exthBody.push(...author);
  if (cover) { push32(exthBody, 201); push32(exthBody, 12); push32(exthBody, 0); }
  const exth = new Uint8Array(12 + exthBody.length);
  exth.set(enc.encode("EXTH"), 0);
  new DataView(exth.buffer).setUint32(4, exth.length, false);
  new DataView(exth.buffer).setUint32(8, cover ? 2 : 1, false);
  exth.set(exthBody, 12);
  const title = enc.encode("The Synthetic Book");
  const rec0 = new Uint8Array(16 + hLen + exth.length + title.length);
  const dv = new DataView(rec0.buffer);
  dv.setUint16(0, compression, false);
  dv.setUint32(4, textBytes.length, false);
  dv.setUint16(8, textRecords.length, false);
  dv.setUint16(10, recSize, false);
  dv.setUint16(12, encryption, false);
  rec0.set(enc.encode("MOBI"), 16);
  dv.setUint32(20, hLen, false);
  dv.setUint32(28, 65001, false);
  dv.setUint32(36, version, false);
  const nameOff = 16 + hLen + exth.length;
  dv.setUint32(84, nameOff, false);
  dv.setUint32(88, title.length, false);
  const firstImage = 1 + textRecords.length;
  dv.setUint32(108, cover ? firstImage : 0xffffffff, false);
  dv.setUint32(128, 0x40, false);
  dv.setUint16(242, extraFlags, false);
  rec0.set(exth, 16 + hLen);
  rec0.set(title, nameOff);
  const records = [rec0, ...textRecords];
  if (cover) records.push(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]));
  const headerLen = 78 + records.length * 8;
  const total = headerLen + records.reduce((a, r) => a + r.length, 0);
  const buf = new Uint8Array(total);
  buf.set(enc.encode("Synthetic"), 0);
  buf.set(enc.encode("BOOK"), 60); buf.set(enc.encode("MOBI"), 64);
  const hdv = new DataView(buf.buffer);
  hdv.setUint16(76, records.length, false);
  let off = headerLen;
  records.forEach((r, i) => { hdv.setUint32(78 + i * 8, off, false); buf.set(r, off); off += r.length; });
  return buf;
}
const mobiHtml = "<html><body><h1>Chapter One</h1><p>Hello <b>world</b>.</p>" +
  "<mbp:pagebreak/><h1>Chapter Two</h1><p>Second part.</p></body></html>";
{
  const book = CVX.parseMobi(buildMobi({ html: mobiHtml, cover: true }), "book.mobi");
  eq(book.title, "The Synthetic Book", "mobi title from header");
  eq(book.author, "Ada Example", "mobi author from EXTH");
  eq(book.chapters.map(c => c.title), ["Chapter One", "Chapter Two"], "mobi pagebreak chapters");
  ok(book.coverUri.startsWith("data:image/jpeg;base64,"), "mobi cover image record");
  const plain = CVX.parseMobi(buildMobi({ html: mobiHtml, compression: 1 }), "book.azw");
  eq(plain.chapters.length, 2, "uncompressed azw parses");
  const trailed = CVX.parseMobi(buildMobi({ html: mobiHtml, extraFlags: 1 }), "book.mobi");
  eq(trailed.chapters.map(c => c.title), ["Chapter One", "Chapter Two"], "trailing entries stripped");
}
throws(() => CVX.parseMobi(buildMobi({ html: mobiHtml, encryption: 2 }), "locked.mobi"),
  /DRM-protected.*will not try to strip DRM/, "mobi DRM refused honestly");
throws(() => CVX.parseMobi(buildMobi({ html: mobiHtml, compression: 17480 }), "huff.mobi"),
  /HUFF\/CDIC/, "huff refused by name");
throws(() => CVX.parseMobi(buildMobi({ html: mobiHtml, version: 8 }), "book.azw3"),
  /KF8 \(AZW3\).*skeleton and fragment/, "kf8-only refused honestly");
throws(() => CVX.parseMobi(new Uint8Array(100), "x.kfx"), /not a MOBI\/AZW/, "non-mobi refused");

/* ---- FB2 structure ---- */
const fb2 = `<?xml version="1.0" encoding="utf-8"?>
<FictionBook xmlns="http://www.gribuser.ru/xml/fictionbook/2.0" xmlns:l="http://www.w3.org/1999/xlink">
<description><title-info>
<author><first-name>Grace</first-name><last-name>Hopper</last-name></author>
<book-title>Compilers &amp; Co</book-title>
<annotation><p>About <emphasis>this</emphasis> book.</p></annotation>
<coverpage><image l:href="#cover.jpg"/></coverpage>
</title-info></description>
<body><title><p>Compilers</p></title>
<section><title><p>Chapter 1</p></title><p>First <strong>para</strong>.</p>
<section><title><p>Nested bit</p></title><p>Nested text.</p></section>
<p><image l:href="#fig.png"/></p></section>
<section><title><p>Chapter 2</p></title><poem><stanza><v>line one</v><v>line two</v></stanza></poem></section>
</body>
<body name="notes"><section id="n1"><title><p>1</p></title><p>Note text.</p></section></body>
<binary id="cover.jpg" content-type="image/jpeg">/9j/abc=</binary>
<binary id="fig.png" content-type="image/png">iVBORw==</binary>
</FictionBook>`;
{
  const book = CVX.fb2ToBook(fb2);
  eq(book.title, "Compilers & Co", "fb2 title");
  eq(book.author, "Grace Hopper", "fb2 author");
  ok(book.coverUri.startsWith("data:image/jpeg"), "fb2 cover binary");
  eq(book.chapters.map(c => c.title), ["Chapter 1", "Chapter 2", "Notes"], "fb2 top-level chapters + notes");
  ok(book.chapters[0].html.includes("<strong>para</strong>"), "fb2 inline strong kept");
  ok(book.chapters[0].html.includes("Nested bit"), "fb2 nested section kept once");
  eq(book.chapters[0].html.split("Nested text.").length - 1, 1, "nested text not duplicated");
  ok(book.chapters[0].html.includes("data:image/png"), "fb2 inline image embedded");
  ok(book.chapters[1].html.includes("line one"), "fb2 poem lines kept");
  ok(book.annotation.includes("<em>this</em>"), "fb2 annotation kept");
}
throws(() => CVX.fb2ToBook("<html></html>"), /FictionBook/, "non-fb2 refused");

/* ---- CBZ helpers ---- */
eq(CVX.cbzSortNames(["page10.jpg", "page2.jpg", "__MACOSX/._page1.jpg", "notes.txt", "page1.png"]),
  ["page1.png", "page2.jpg", "page10.jpg"], "cbz numeric sort, macosx dropped");
eq(CVX.comicInfo("<ComicInfo><Series>Space Tales</Series><Number>7</Number><Writer>Jo</Writer></ComicInfo>"),
  { title: "", series: "Space Tales", number: "7", writer: "Jo", summary: "" }, "comicinfo parsed");
{
  const fit = CVX.cbzPageBox(2400, 1800, "fit", 0);
  eq([fit.pw, fit.ph, fit.w, fit.h], [1600, 1200, 1600, 1200], "cbz fit box caps width");
  const a4 = CVX.cbzPageBox(800, 1200, "a4", 17);
  ok(Math.abs(a4.pw - 595.28) < 0.1 && a4.w <= a4.pw - 34 + 0.1 && a4.h <= a4.ph - 34 + 0.1,
    "cbz a4 box respects margin");
  const land = CVX.cbzPageBox(1600, 900, "a4", 0);
  ok(land.pw > land.ph, "wide page goes landscape");
}

/* ---- HTML by URL ---- */
eq(CVX.validateFetchUrl("example.com/a"), "https://example.com/a", "bare host gets https");
throws(() => CVX.validateFetchUrl("ftp://example.com"), /Only http/, "ftp refused");
throws(() => CVX.validateFetchUrl("https://user:pass@example.com/"), /credentials/, "credential url refused");
throws(() => CVX.validateFetchUrl(""), /Paste a web address/, "empty url refused");
eq(CVX.absolutizeHtml('<img src="/a.png"><a href="b.html">x</a><a href="#top">y</a>', "https://ex.com/dir/page"),
  '<img src="https://ex.com/a.png"><a href="https://ex.com/dir/b.html">x</a><a href="#top">y</a>',
  "relative urls absolutised, anchors left");
ok(CVX.fetchErrorText(new Error("cors"), "https://ex.com/").includes("CORS"), "cors error explained");

/* ---- conditional formatting helpers ---- */
eq(CVX.colorScaleAt([{ pos: 0, color: "#ff0000" }, { pos: 1, color: "#0000ff" }], 0.5),
  "#800080", "colour scale midpoint");
eq(CVX.cfvoValue({ type: "percentile", val: "50" }, [0, 10, 20, 30]), 15, "percentile cfvo");
eq(CVX.cfvoValue({ type: "percent", val: "25" }, [100, 200]), 125, "percent cfvo");
eq(CVX.iconBucket(80, [33, 67]), 2, "icon bucket high");
eq(CVX.iconColor(0, 3), "#c0392b", "icon low is red");
{
  const cells = { "0,0": 5, "0,1": 50, "1,0": 7, "1,1": 3 };
  const get = (r, c) => cells[r + "," + c] ?? null;
  eq(CVX.evalCfFormula("B1>10", get, 0, 0, 0, 0), true, "formula comparison");
  eq(CVX.evalCfFormula("B1>10", get, 0, 0, 1, 0), false, "formula relative ref shifts");
  eq(CVX.evalCfFormula("$B$1>10", get, 0, 0, 1, 0), true, "formula absolute ref pinned");
  eq(CVX.evalCfFormula('AND(A1>1,B1<100)', get, 0, 0, 0, 0), true, "formula AND");
  eq(CVX.evalCfFormula("SUM(A1:B1)>20", get, 0, 0, 0, 0), true, "formula range sum");
  eq(CVX.evalCfFormula('A1="x"', get, 0, 0, 0, 0), false, "formula text compare");
  throws(() => CVX.evalCfFormula("VLOOKUP(A1,B1:C9,2)", get, 0, 0, 0, 0),
    /unsupported function/, "unsupported formula named");
}

/* ---- chart XML parsing ---- */
const chartXml = `<?xml version="1.0"?><c:chartSpace xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">
<c:chart><c:title><c:rich><a:p><a:r><a:t>Quarterly sales</a:t></a:r></a:p></c:rich></c:title>
<c:plotArea><c:barChart><c:barDir val="col"/><c:grouping val="clustered"/>
<c:ser><c:tx><c:strRef><c:strCache><c:v>North</c:v></c:strCache></c:strRef></c:tx>
<c:spPr><a:solidFill><a:srgbClr val="FF0000"/></a:solidFill></c:spPr>
<c:cat><c:strRef><c:strCache><c:v>Q1</c:v><c:v>Q2</c:v></c:strCache></c:strRef></c:cat>
<c:val><c:numRef><c:numCache><c:v>10</c:v><c:v>25</c:v></c:numCache></c:numRef></c:val></c:ser>
<c:ser><c:tx><c:v>South</c:v></c:tx>
<c:cat><c:strRef><c:strCache><c:v>Q1</c:v><c:v>Q2</c:v></c:strCache></c:strRef></c:cat>
<c:val><c:numRef><c:numCache><c:v>5</c:v><c:v>15</c:v></c:numCache></c:numRef></c:val></c:ser>
</c:barChart></c:plotArea></c:chart></c:chartSpace>`;
{
  const chart = CVX.parseChartXml(chartXml);
  eq(chart.kind, "bar", "chart kind");
  eq(chart.title, "Quarterly sales", "chart title");
  eq(chart.cats, ["Q1", "Q2"], "chart categories");
  eq(chart.series.map(s => [s.name, s.values]), [["North", [10, 25]], ["South", [5, 15]]], "chart series cached values");
  eq(chart.series[0].color, "#ff0000", "chart series colour");
  eq(CVX.chartScale([10, 25], true).min, 0, "bar scale includes zero");
}

/* ---- SheetJS .xls / .csv inputs (real vendor engine) ---- */
{
  const sandbox = { console };
  sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(read("assets/vendor/xlsx.full.min.js"), sandbox);
  const X = sandbox.XLSX;
  ok(!!X, "sheetjs loaded");
  const ws = X.utils.aoa_to_sheet([["Item", "Qty"], ["Bolts", 40], ["Nuts", 12]]);
  ws["!merges"] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 1 } }];
  const wb = X.utils.book_new();
  X.utils.book_append_sheet(wb, ws, "Stock");
  const xlsBuf = X.write(wb, { bookType: "biff8", type: "array" });
  const sheets = CVX.sheetsFromSheetJs(X, xlsBuf, "xls", "stock.xls");
  eq(sheets[0].name, "Stock", "xls sheet name");
  eq(sheets[0].cells["1,1"].value, 40, "xls numeric value");
  eq(sheets[0].cells["1,0"].display, "Bolts", "xls text value");
  eq(JSON.parse(JSON.stringify(sheets[0].merges)), [{ r1: 0, c1: 0, r2: 0, c2: 1 }], "xls merges kept");
  const csvSheets = CVX.sheetsFromSheetJs(X, new TextEncoder().encode("a,b\n1,2\n"), "csv", "x.csv");
  eq(csvSheets[0].cells["1,1"].display, "2", "csv cell read");
}

/* ---- outline tree ---- */
{
  const tree = CVX.outlineTree([
    { title: "Book", level: 1, page: 0 }, { title: "Ch1", level: 1, page: 1 },
    { title: "Sec", level: 2, page: 2 }, { title: "Ch2", level: 1, page: 5 }]);
  eq(tree.map(t => t.title), ["Book", "Ch1", "Ch2"], "outline roots");
  eq(tree[1].children[0].title, "Sec", "outline nesting");
}

/* ---- structural: descriptors, disclosure, sponsors hold ---- */
{
  const epub = read("assets/tools/pdf/pdf-epub.js");
  ok(epub.includes("cvBookMarks") && epub.includes(".kfx"), "ebook descriptor bookmarks + kfx catch");
  const cbz = read("assets/tools/pdf/pdf-cbz.js");
  ok(cbz.includes("cvCbzReverse") && cbz.includes("fileMultiple:true"), "cbz options + batch");
  const xlsx = read("assets/tools/pdf/xlsx-pdf.js");
  ok(xlsx.includes(".xls,.ods,.csv") && xlsx.includes("cvXlsxCharts"), "excel inputs + charts toggle");
  const html = read("assets/tools/developer/html-to-pdf.js");
  ok(html.includes("Network disclosure") && html.includes("CORS") && html.includes("cvHtmlFetch"),
    "html url fetch with disclosure");
  ok(conv.includes("credentials:\"omit\""), "fetch sends no credentials");
  const sponsors = read("assets/js/sponsors.js");
  ok(!/checkoutEnabled\s*:\s*true/.test(sponsors), "sponsors checkout still held");
}

/* ---- PDF output content: bookmarks, chart page, CF sheet ---- */
const libPath = process.env.B10_PDFLIB || "/tmp/pdf-lib.min.js";
if (fs.existsSync(libPath)) {
  const sandbox = { console, setTimeout, clearTimeout, URL, Blob, TextDecoder, TextEncoder, btoa, Image: class {} };
  sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox;
  sandbox.document = {
    getElementById: () => null, addEventListener: () => {}, body: null,
    createElement: () => ({ style: {}, getContext: () => ({}) }),
  };
  sandbox.MutationObserver = class { observe() {} };
  sandbox.Event = class {};
  sandbox.DOMParser = class { parseFromString() { throw new Error("no DOM in test"); } };
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(libPath, "utf8"), sandbox);
  vm.runInContext(conv, sandbox);
  const E = sandbox.window.CVX;
  const blocks = [
    { t: "h1", level: 1, runs: [{ s: "My Book", b: true }], bookmark: { title: "My Book", level: 1 } },
    { t: "p", runs: [{ s: "Intro text." }] },
    { t: "pb" },
    { t: "h1", level: 1, runs: [{ s: "Chapter One", b: true }], bookmark: { title: "Chapter One", level: 1 } },
    { t: "h2", level: 2, runs: [{ s: "A Section", b: true }], bookmark: { title: "A Section", level: 2 } },
    { t: "p", runs: [{ s: "Body." }] },
  ];
  const out = await E.htmlToPdf(blocks, { docTitle: "My Book", docAuthor: "Ada Example" });
  eq(out.outline, 3, "outline entries written");
  const loaded = await sandbox.PDFLib.PDFDocument.load(out.bytes);
  eq(loaded.getTitle(), "My Book", "pdf title metadata");
  eq(loaded.getAuthor(), "Ada Example", "pdf author metadata");
  const catalog = loaded.catalog;
  const outlinesRef = catalog.get(sandbox.PDFLib.PDFName.of("Outlines"));
  ok(!!outlinesRef, "catalog has Outlines");
  const outlines = loaded.context.lookup(outlinesRef);
  eq(outlines.get(sandbox.PDFLib.PDFName.of("Count")).asNumber(), 3, "outline visible count");
  const first = loaded.context.lookup(outlines.get(sandbox.PDFLib.PDFName.of("First")));
  eq(first.get(sandbox.PDFLib.PDFName.of("Title")).decodeText(), "My Book", "first bookmark title");
  const second = loaded.context.lookup(first.get(sandbox.PDFLib.PDFName.of("Next")));
  eq(second.get(sandbox.PDFLib.PDFName.of("Title")).decodeText(), "Chapter One", "chapter bookmark");
  const child = loaded.context.lookup(second.get(sandbox.PDFLib.PDFName.of("First")));
  eq(child.get(sandbox.PDFLib.PDFName.of("Title")).decodeText(), "A Section", "nested bookmark");
  ok(!!second.get(sandbox.PDFLib.PDFName.of("Dest")), "bookmark has destination");

  const doc = await sandbox.PDFLib.PDFDocument.create();
  const chart = E.parseChartXml(chartXml);
  await E.chartToPdf(doc, chart, { paper: "a4" });
  const pie = { kind: "pie", title: "Share", cats: ["A", "B"],
    series: [{ name: "", color: "", cats: ["A", "B"], values: [70, 30] }] };
  await E.chartToPdf(doc, pie, { paper: "a4" });
  const sheet = { name: "S", maxR: 1, maxC: 1, merges: [], colWidths: {}, printArea: null,
    cells: {
      "0,0": { r: 0, c: 0, value: 80, display: "80", xf: {}, bar: { frac: 0.8, color: "#638ec6" },
               icon: { bucket: 2, count: 3, color: "#2e7d32" }, cf: { fill: "#c6efce" } },
      "0,1": { r: 0, c: 1, value: "x", display: "x", xf: {} },
      "1,0": { r: 1, c: 0, value: 5, display: "5", xf: {} },
      "1,1": { r: 1, c: 1, value: "y", display: "y", xf: {} },
    } };
  await E.sheetToPdf(sheet, { doc, paper: "a4" });
  const bytes = await doc.save();
  const reloaded = await sandbox.PDFLib.PDFDocument.load(bytes);
  eq(reloaded.getPageCount(), 3, "chart + pie + sheet pages");
  const size = reloaded.getPage(0).getSize();
  ok(size.width > size.height, "chart page landscape");
} else {
  console.log("note: pdf-lib not found, PDF output checks skipped");
}

console.log(`format-b10: ${n} checks passed`);
