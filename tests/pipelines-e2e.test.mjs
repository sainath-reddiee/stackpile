/* Pipeline E2E regressions (13 Dec 2026 real-engine run): bugs found by
   running all 24 chains with generated samples in Node (real PDFLib /
   JSZip / SheetJS / pdf.js / qpdf WASM / Tesseract; canvas = pixel buffer).
   These lock the fixes that run produced. Full harness was ad-hoc in /tmp;
   this file covers the pure-logic regressions without external deps.
   Run: node --test tests/pipelines-e2e.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
globalThis.JSZip = require("../assets/vendor/jszip.min.js");
require("../assets/js/preset-wave1.js");
require("../assets/js/preset-wave2.js");
const W3 = require("../assets/js/preset-wave3.js");
const P = require("../assets/js/preset-pipelines.js");
const F = (name, text) => ({ name, text: async () => text });

test("presetsForFile matches pipeline accepts", () => {
  const pdf = P.presetsForFile("a.pdf", "");
  assert.ok(!pdf.includes("lecture-flashcards-quiz"), "lecture needs md/txt");
  assert.ok(pdf.includes("resume-jd"));
  assert.deepEqual(P.presetsForFile("a.webm", ""), ["audio-transcribe-srt"]);
});

test("resume-jd goto is explicit, not a dead chain", async () => {
  await assert.rejects(P.runPreset("resume-jd", [], {}), /opens in \/tool\/resume-builder/);
});

test("invoice local extract reads single-space line items", () => {
  const r = P.invoiceLocalExtract(
    "Invoice No: INV-1\nWidget 100.00\nGadget 50.00\nTotal: 177.00");
  assert.equal(r.fields.invoice_no, "INV-1");
  assert.deepEqual(r.items.map(i => i[0]), ["Widget", "Gadget"]);
});

test("wave3 ZIP pack writes text entries readable back", async () => {
  const r = await W3.runPreset("sql-dbt-tests",
    [F("orders.sql", "SELECT order_id, total_amt FROM raw.orders")], {});
  const zip = await globalThis.JSZip.loadAsync(Buffer.from(await r.output.blob.arrayBuffer()));
  assert.ok(zip.files["models/orders.sql"]);
  assert.match(await zip.files["models/orders.sql"].async("string"), /source\('raw', 'orders'\)/);
});

test("CTE outer SELECT columns win", () => {
  const parsed = W3.parseSelect(
    "WITH t AS (SELECT id FROM raw.a) SELECT id, total_amt FROM t");
  assert.deepEqual(parsed.columns, ["id", "total_amt"]);
});

test("duplicate CSV headers keep both columns in NDJSON + DDL", async () => {
  const r = await W3.runPreset("csv-dq-parquet-sql",
    [F("dup.csv", "id,id,amt\n1,9,10\n2,8,20\n")], {});
  const zip = await globalThis.JSZip.loadAsync(Buffer.from(await r.output.blob.arrayBuffer()));
  const nd = await zip.files["dup-typed.ndjson"].async("string");
  const first = JSON.parse(nd.trim().split("\n")[0]);
  assert.deepEqual(first, { id: 1, id_2: 9, amt: 10 });
  const ddl = await zip.files["dup-ddl.sql"].async("string");
  assert.match(ddl, /id_2 BIGINT/);
});

test("scalar JSON is rejected with a clear error", async () => {
  await assert.rejects(W3.runPreset("json-schema-mock-ddl", [F("x.json", "42")], {}),
    /single value or empty/);
  await assert.rejects(W3.runPreset("json-schema-mock-ddl", [F("x.json", "[]")], {}),
    /single value or empty/);
});

test("flashcards: heading does not duplicate its definition card", () => {
  const cards = W3.extractCards(
    "# Bio\n- Photosynthesis: plants convert light to energy\n" +
    "- Mitochondria: powerhouse of the cell\n- Ribosome: makes proteins\n");
  assert.deepEqual(cards.map(c => c.front), ["Photosynthesis", "Mitochondria", "Ribosome"]);
  const quiz = W3.makeQuiz(cards, "lec.md");
  for (const q of quiz) {
    assert.equal(new Set(q.options).size, q.options.length, "no duplicate options");
    assert.ok(q.options[q.answerIndex]);
  }
});

test("audio SRT/VTT from stubbed Whisper segments", async () => {
  const eng = { ...W3.engines, transcribe: async () => ({ totalSec: 2, segments: [
    { startSec: 0, endSec: 1, text: "hello world" },
    { startSec: 1, endSec: 2, text: "second line" }] }) };
  const r = await W3.runPreset("audio-transcribe-srt",
    [{ name: "tone.wav", text: async () => "" }], {}, eng);
  const zip = await globalThis.JSZip.loadAsync(Buffer.from(await r.output.blob.arrayBuffer()));
  assert.match(await zip.files["tone.srt"].async("string"),
    /00:00:00,000 --> 00:00:01,000\nhello world/);
  assert.match(await zip.files["tone.vtt"].async("string"), /^WEBVTT/);
});
