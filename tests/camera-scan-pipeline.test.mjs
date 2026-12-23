/* Camera Scan -> searchable PDF pipeline E2E (13 Dec 2026).
   Real ScanEngine edge detection/warp/filter on a synthetic skewed page,
   real PDFLib searchable-PDF build (invisible text layer verified in the
   output bytes), table CSV + txt downloads. Tesseract itself is browser
   CDN-loaded, so OCR words are injected through the engine seam — the
   same seam the browser chain uses. Run: node --test tests/camera-scan-pipeline.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import fs from "node:fs";

const require = createRequire(import.meta.url);
globalThis.PDFLib = require("../assets/vendor/pdf-lib.min.js");
const ScanEngine = require("../assets/js/scan-engine.js");
/* Load every preset pack index.html loads, in index order: the
   registry count is the published contract (60 today), derived
   from the page rather than hard-coded per wave. */
const indexHtml = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
for (const m of indexHtml.matchAll(/src="\/assets\/js\/(preset-[a-z0-9-]+)\.js/g))
  if (m[1] !== "preset-pipelines") require("../assets/js/" + m[1] + ".js");
const P = require("../assets/js/preset-pipelines.js");

/* Synthetic photo: dark desk, skewed white page with dark text bars. */
function syntheticPage() {
  const W = 800, H = 1000, data = new Uint8ClampedArray(W * H * 4);
  const quad = [{x:120,y:90},{x:700,y:150},{x:660,y:920},{x:90,y:850}];
  const inside = (x, y) => {
    let c = false;
    for (let i = 0, j = 3; i < 4; j = i++) {
      const a = quad[i], b = quad[j];
      if ((a.y > y) !== (b.y > y) && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) c = !c;
    }
    return c;
  };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    let v = 45; /* desk */
    if (inside(x, y)) {
      v = 245;
      const row = Math.floor((y - 200) / 60);
      if (row >= 0 && row < 8 && (y - 200) % 60 < 16 && x > 200 && x < 580) v = 30;
    }
    data[i] = data[i+1] = data[i+2] = v; data[i+3] = 255;
  }
  return { data, width: W, height: H };
}
function fakeJpeg() {
  /* Minimal valid 1x1 JPEG (white) for PDFLib embed. */
  return new Uint8Array(Buffer.from(
    "/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAABAAEDASIAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAUAQEAAAAAAAAAAAAAAAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AvwH/2Q==",
    "base64"));
}

test("camera-scan preset registered, reachable, meta + blog", () => {
  const app = fs.readFileSync(new URL("../assets/js/app-part-13.js", import.meta.url), "utf8");
  const published = app.match(/desc:"All (\d+) Stackpile 1-click pipelines/);
  assert.ok(published, "published pipeline count copy");
  assert.equal(P.PRESETS.length, +published[1], "registry matches published count");
  const p = P.presetById("camera-scan-pdf");
  assert.ok(p && p.capture && p.multiple);
  /* Home featured is the curated featuredPresets() list; camera-scan
     is reached via file-type routing and the pipelines page instead. */
  assert.deepEqual(P.featuredPresets().map(x => x.id), P.SPP_FEATURED, "curated featured");
  const m = P.sppMeta(p);
  assert.equal(m.cat, "PDF"); assert.match(m.output, /Searchable PDF/);
  assert.ok(P.presetsForFile("page.jpg", "image/jpeg").includes("camera-scan-pdf"));
  assert.ok(app.includes("pipeline-camera-scan-ocr-searchable-pdf"));
  assert.ok(app.includes("All " + P.PRESETS.length + " Stackpile"));
});

test("wordsToLines + scanTableRows verdicts", () => {
  const words = [
    {text:"Item",bbox:{x0:10,y0:10,x1:60,y1:30}},{text:"Amount",bbox:{x0:200,y0:12,x1:280,y1:32}},
    {text:"Widget",bbox:{x0:10,y0:50,x1:80,y1:70}},{text:"100",bbox:{x0:200,y0:52,x1:240,y1:72}},
    {text:"Gadget",bbox:{x0:10,y0:90,x1:80,y1:110}},{text:"50",bbox:{x0:200,y0:92,x1:230,y1:112}}];
  const lines = P.wordsToLines(words);
  assert.equal(lines.length, 3);
  const rows = P.scanTableRows(lines);
  assert.deepEqual(rows[0], ["Item", "Amount"]);
  assert.equal(P.scanTableRows(["just some prose here", "more prose follows"]), null);
});

test("E2E chain: skewed page -> edges/warp/enhance -> OCR seam -> searchable PDF + txt + CSV", async () => {
  const img = syntheticPage();
  const eng = Object.assign({}, P.engines, {
    loadScanEngine: async () => ScanEngine,
    ocrScanPage: async (page) => ({
      words: [
        {text:"Item",bbox:{x0:40,y0:40,x1:110,y1:70}},{text:"Amount",bbox:{x0:300,y0:42,x1:410,y1:72}},
        {text:"Widget",bbox:{x0:40,y0:100,x1:140,y1:130}},{text:"100",bbox:{x0:300,y0:102,x1:360,y1:132}},
        {text:"Gadget",bbox:{x0:40,y0:160,x1:140,y1:190}},{text:"50",bbox:{x0:300,y0:162,x1:350,y1:192}}],
      text: "Item  Amount\nWidget  100\nGadget  50",
      jpegBytes: fakeJpeg()
    })
  });
  const steps = [];
  const r = await P.runPreset("camera-scan-pdf", [], {
    scanPages: [{ imgObj: img, name: "page-1.jpg" }],
    scanFilter: "clean",
    onStep: (i, st) => steps.push(st)
  }, eng);
  assert.deepEqual(steps.filter(s => s === "done").length, 5);
  const names = r.output.downloads.map(d => d.name);
  assert.ok(names.some(n => /searchable\.pdf$/.test(n)), names.join(","));
  assert.ok(names.some(n => n.endsWith(".txt")));
  assert.ok(names.some(n => n.endsWith("-table.csv")), "table CSV included");
  /* Searchable: PDF parses, 1 page, invisible words in content stream */
  const doc = await globalThis.PDFLib.PDFDocument.load(r.output.bytes);
  assert.equal(doc.getPageCount(), 1);
  const zlib = require("node:zlib");
  const buf = Buffer.from(r.output.bytes); let content = "";
  let idx = 0;
  while (true) { const a = buf.indexOf("stream", idx); if (a < 0) break;
    const b = buf.indexOf("endstream", a);
    try { content += zlib.inflateSync(buf.subarray(a + 7, b)).toString("latin1"); } catch (e) {}
    idx = b + 9; }
  assert.ok(content.includes("<576964676574>"), "invisible 'Widget' text in content stream");
  assert.ok(content.includes("/GS-"), "opacity graphics state (invisible layer)");
  const csv = await r.output.downloads.find(d => d.name.endsWith(".csv")).blob.text();
  assert.match(csv, /Widget,100/);
  const txt = await r.output.downloads.find(d => d.name.endsWith(".txt")).blob.text();
  assert.match(txt, /Page 1/); assert.match(txt, /Widget/);
});

test("scanProcessImage straightens + enhances (real ScanEngine)", () => {
  const r = P.engines.scanProcessImage(syntheticPage(), "clean", ScanEngine);
  assert.ok(r.img.width > 300 && r.img.height > 400, r.img.width + "x" + r.img.height);
  assert.equal(r.corners.length, 4);
  assert.ok(typeof r.confidence === "number");
});

test("no pages -> clear error, not a dead end", async () => {
  await assert.rejects(P.runPreset("camera-scan-pdf", [], {}), /take a photo or upload/);
});
