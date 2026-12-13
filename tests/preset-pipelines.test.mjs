/* Preset 1-click pipelines: pure helpers + every preset end-to-end with
   sample files through injected engines (the browser engines wrap
   PDFLib/PDF.js/Tesseract/qpdf/canvas; the chains, carry-over, progress,
   cancel and error states under test here are the production code).
   Run: node --test tests/preset-pipelines.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
require("../assets/js/preset-wave1.js"); require("../assets/js/preset-wave2.js"); require("../assets/js/preset-wave3.js"); require("../assets/js/preset-de-wavea.js");
const P = require("../assets/js/preset-pipelines.js");

const fakeFile = (name, type = "application/pdf") => ({ name, type });
const pdfBytes = (s) => new TextEncoder().encode("%PDF-" + s);

function trackingEngines(overrides = {}) {
  const seen = [];
  const eng = {
    ocrPdfToLines: async (file) => { seen.push(["ocr", file.name]); return {
      lines: ["Item  Qty  Amount", "Widget  2  100.00", "Gadget  1  50.00"], pages: 1, total: 1 }; },
    mergePdfs: async (files) => { seen.push(["merge", files.map(f => f.name).join("+")]);
      return pdfBytes("merged"); },
    compressPdf: async (bytes) => { seen.push(["compress", bytes.length]); return pdfBytes("small"); },
    redactPdf: async (bytes) => { seen.push(["redact", new TextDecoder().decode(bytes)]);
      return { bytes: pdfBytes("redacted"), finds: 2, rebuilt: 1 }; },
    protectPdf: async (bytes, pw) => { seen.push(["protect", new TextDecoder().decode(bytes), pw]);
      return pdfBytes("locked"); },
    pdfText: async () => [
      "Invoice No: INV-42", "Invoice Date: 01/12/2026", "From:  Acme Traders",
      "GSTIN: 29ABCDE1234F1Z5", "Widget  100.00", "Gadget  50.00",
      "Subtotal: 150.00", "GST: 27.00", "Total: 177.00"].join("\n"),
    byokExtract: async () => null, /* no key: local fallback */
    imageToPdf: async (file) => { seen.push(["image", file.name]); return {
      bytes: pdfBytes("img"), format: "webp", width: 1600, height: 900, imageBytes: 42000 }; },
    csvReportPdf: async (rows, chart, title) => { seen.push(["report", rows.length, chart.valueCol, title]);
      return pdfBytes("report"); },
    ...overrides
  };
  return { eng, seen };
}
const progress = () => {
  const events = [];
  return { events, onStep: (i, s, n) => events.push([i, s, n]) };
};

test("31 presets (6 + Batch1 18), entry-point mapping", () => {
  assert.equal(P.PRESETS.length, 31);
  assert.ok(P.presetsForFile("a.pdf", "").includes("pdf-images-zip")); assert.equal(P.presetsForFile("a.pdf", "").length, 8);
  assert.ok(P.presetsForFile("a.png", "").includes("batch-images-zip"));
  assert.deepEqual(P.presetsForFile("a.csv", "").slice(0,2), ["csv-snowflake-loadpack", "csv-report"]);
  assert.deepEqual(P.presetsForFile("a.json", ""), ["json-schema-mock-ddl", "dbt-manifest-impact", "snowflake-cost-savings"]);
  assert.deepEqual(P.presetsForFile("manifest.json", ""), ["dbt-manifest-impact", "json-schema-mock-ddl"]);
  assert.deepEqual(P.presetsForFile("dag.py", ""), ["airflow-dag-hardening"]);
  assert.deepEqual(P.presetsForFile("a.mp3", ""), ["audio-transcribe-srt"]);
  assert.deepEqual(P.presetsForFile("a.zip", ""), []);
});

test("1 scanned PDF -> OCR -> tables -> CSV end-to-end", async () => {
  const { eng, seen } = trackingEngines();
  const pr = progress();
  const r = await P.runPreset("scan-ocr-csv", [fakeFile("scan.pdf")], { onStep: pr.onStep }, eng);
  assert.deepEqual(seen, [["ocr", "scan.pdf"]]);
  assert.equal(r.output.name, "scan-tables.csv");
  assert.equal(await r.output.blob.text(),
    "Item,Qty,Amount\r\nWidget,2,100.00\r\nGadget,1,50.00\r\n");
  assert.deepEqual(r.carry.map(c => c.kind), ["pdf", "text", "rows", "csv"]);
  assert.deepEqual(pr.events.filter(e => e[1] === "done").map(e => e[0]), [0, 1, 2, 3]);
});

test("2 merge -> compress -> redact -> protect, carry-over + password", async () => {
  const { eng, seen } = trackingEngines();
  const r = await P.runPreset("merge-protect",
    [fakeFile("a.pdf"), fakeFile("b.pdf")], { password: "secret123" }, eng);
  assert.deepEqual(seen.map(s => s[0]), ["merge", "compress", "redact", "protect"]);
  assert.equal(seen[0][1], "a.pdf+b.pdf");
  assert.equal(seen[2][1], "%PDF-small", "redact receives compressed output");
  assert.equal(seen[3][1], "%PDF-redacted", "protect receives redacted output");
  assert.equal(seen[3][2], "secret123");
  assert.equal(r.output.name, "a-merged-protected.pdf");
  await assert.rejects(
    P.runPreset("merge-protect", [fakeFile("a.pdf")], { password: "x" }, eng),
    /password of at least 4/);
});

test("3 invoice, no AI key -> local extract -> CSV + SQL downloads", async () => {
  const { eng } = trackingEngines();
  const pr = progress();
  const r = await P.runPreset("invoice-sql", [fakeFile("inv.pdf")], { onStep: pr.onStep }, eng);
  assert.equal(r.output.downloads.length, 2);
  const csv = await r.output.downloads[0].blob.text();
  assert.match(csv, /invoice_no,INV-42/);
  assert.match(csv, /total,177\.00/);
  assert.match(csv, /Widget,100\.00/);
  const sql = await r.output.downloads[1].blob.text();
  assert.match(sql, /CREATE TABLE IF NOT EXISTS "inv_invoice"/);
  assert.match(sql, /INSERT INTO "inv_invoice" \("field", "value"\) VALUES \('total', 177\.00\);/);
  assert.match(pr.events.find(e => e[0] === 1 && e[1] === "done")[2], /no AI key saved/);
});

test("3b invoice with BYOK key uses AI rows; AI failure falls back local", async () => {
  const ai = trackingEngines({ byokExtract: async () => ({
    provider: "gemini", rows: [["field", "value"], ["total", "999"]] }) });
  const r = await P.runPreset("invoice-sql", [fakeFile("inv.pdf")], {}, ai.eng);
  assert.match(await r.output.downloads[0].blob.text(), /total,999/);

  const bad = trackingEngines({ byokExtract: async () => { throw new Error("quota"); } });
  const pr = progress();
  const r2 = await P.runPreset("invoice-sql", [fakeFile("inv.pdf")], { onStep: pr.onStep }, bad.eng);
  assert.match(await r2.output.downloads[0].blob.text(), /invoice_no,INV-42/);
  assert.match(pr.events.find(e => e[0] === 1 && e[1] === "done")[2], /AI step failed \(quota\)/);
});

test("4 image -> compress -> convert -> PDF", async () => {
  const { eng, seen } = trackingEngines();
  const r = await P.runPreset("image-pdf", [fakeFile("photo.jpg", "image/jpeg")], {}, eng);
  assert.deepEqual(seen, [["image", "photo.jpg"]]);
  assert.equal(r.output.name, "photo.pdf");
  assert.equal(r.output.blob.type, "application/pdf");
});

test("5 CSV -> clean -> chart -> PDF report with a real sample file", async () => {
  const { eng, seen } = trackingEngines();
  const csv = "city, sales ,sales\nHyderabad, 100 ,1\nHyderabad,50,1\n,,\nHyderabad,100,1\nChennai,70,1\n";
  const file = { name: "sales.csv", type: "text/csv", text: async () => csv };
  const r = await P.runPreset("csv-report", [file], {}, eng);
  assert.equal(r.output.name, "sales-report.pdf");
  assert.deepEqual(seen[0].slice(0, 3), ["report", 4, "sales"]);
  const cleaned = P.cleanRows(P.parseCSV(csv));
  assert.equal(cleaned.stats.emptyDropped, 1);
  assert.equal(cleaned.stats.dupesDropped, 1);
  assert.deepEqual(cleaned.rows[0], ["city", "sales", "sales_2"]);
  const chart = P.chartData(cleaned.rows);
  assert.deepEqual(chart.labels, ["Hyderabad", "Chennai"]);
  assert.deepEqual(chart.values, [150, 70]);
});

test("cancel stops between steps and names no result", async () => {
  const { eng } = trackingEngines();
  const pr = progress();
  let calls = 0;
  await assert.rejects(
    P.runPreset("merge-protect", [fakeFile("a.pdf")],
      { password: "secret123", onStep: pr.onStep,
        cancelled: () => ++calls > 2 }, eng),
    (e) => e.cancelled === true);
  assert.ok(pr.events.some(e => e[1] === "cancelled"));
});

test("step error stops the chain with the step named", async () => {
  const { eng } = trackingEngines({
    ocrPdfToLines: async () => ({ lines: ["", "  "], pages: 1, total: 1 }) });
  const pr = progress();
  await assert.rejects(
    P.runPreset("scan-ocr-csv", [fakeFile("blank.pdf")], { onStep: pr.onStep }, eng),
    (e) => e.stepName === "OCR (on-device)" && /no readable text/.test(e.message));
  assert.ok(pr.events.some(e => e[1] === "error"));
});

test("pure helpers: CSV quoting, SQL escaping, PII patterns, AI reply", () => {
  assert.equal(P.rowsToCsv([["a,b", 'x"y']]), '"a,b","x""y"\r\n');
  assert.match(P.rowsToSql([["name"], ["O'Brien"]], "t"), /'O''Brien'/);
  const hits = P.findPii("mail a@b.co PAN ABCDE1234F card 4111 1111 1111 1111 bad 4111 1111 1111 1112");
  assert.deepEqual(hits.map(h => h.kind), ["email", "pan", "card"]);
  assert.deepEqual(P.aiReplyToRows('```json\n[{"field":"total","value":"10"}]\n```'),
    [["field", "value"], ["total", "10"]]);
  assert.deepEqual(P.linesToTable(["A  B", "1  2"]), [["A", "B"], ["1", "2"]]);
});
