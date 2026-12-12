/* ihatepdf-specialized P0 bundle: pure-logic tests.
   qpdf compress args, redaction overlap/verdict, PII formats
   (Aadhaar dots, lowercase PAN, card dots, GSTIN checksum),
   GST-2.0 slabs + POS bill-discount tax + local day, P2P
   ack-after-process / size cap / accept-before-buffer, and
   OCR idle-prefetch / Unicode chat keywords / Kokoro voices.
   Run: node tests/p0-specialized.test.mjs */
import fs from "node:fs";
import assert from "node:assert";
import vm from "node:vm";
const root = new URL("../", import.meta.url);
const read = (p) => fs.readFileSync(new URL(p, root), "utf8");
let n = 0;
const eq = (got, want, msg) => { assert.deepStrictEqual(got, want, msg); n++; };
const ok = (cond, msg) => { assert.ok(cond, msg); n++; };

/* ---- 1. qpdfCompressArgs (sliced from shipped app-part-10) ---- */
{
  const src = read("assets/js/app-part-10.js");
  const a = src.indexOf("function qpdfCompressArgs"), b = src.indexOf("var QPDF_BASE");
  ok(a >= 0 && b > a, "qpdfCompressArgs present");
  const args = new Function(src.slice(a, b) + "; return qpdfCompressArgs;")();
  const lossless = args("lossless");
  ok(!lossless.includes("--optimize-images"), "lossless never optimises images");
  ok(lossless.includes("--object-streams=generate") && lossless.includes("--recompress-flate"),
    "lossless recompresses structure/streams");
  eq(lossless.slice(-2), ["/in.pdf", "/out.pdf"], "in/out last");
  for (const lvl of ["screen", "ebook", "print"]) {
    ok(args(lvl).includes("--optimize-images"), lvl + " optimises images (lossy only)");
  }
  ok(args("screen").includes("--oi-min-width=200"), "screen smallest threshold");
  ok(args("print").includes("--oi-min-width=800"), "print gentlest threshold");
  ok(!args("target").includes("--optimize-images"), "target structure run is lossless");
  ok(!/ghostscript|mupdf/i.test(src.slice(a, b).replace(/no Ghostscript\/MuPDF \(AGPL\)/, "")),
    "no AGPL engine in compress path");
  const part12 = read("assets/js/app-part-12.js");
  ok(part12.includes("Text-preserved: qpdf recompressed"), "text-preserved label shipped");
  ok(part12.includes("chkQ.getPageCount()!==pagesC"), "qpdf candidate validated (page count)");
  ok(read("assets/vendor/README.md").includes("@jspawn/qpdf-wasm"), "vendor README qpdf row");
}

/* ---- 2+3. PII detector + redaction pure helpers (app-part-12) ---- */
{
  const src = read("assets/js/app-part-12.js");
  const a = src.indexOf("function sp4Luhn"), b = src.indexOf("/* ---- shared PDF");
  const sandbox = { window: {} };
  new Function("window", src.slice(a, b) +
    ";window.__x={detect:sp4DetectPii,gstin:sp4GstinOk};")(sandbox.window);
  const { detect, gstin } = sandbox.window.__x;
  const types = (s) => detect(s).map((h) => h.type);
  eq(types("Aadhaar 2345.6789.0124"), ["aadhaar"], "Aadhaar with dots");
  eq(types("Aadhaar 2345 6789 0124"), ["aadhaar"], "Aadhaar with spaces still");
  eq(types("Aadhaar 2345.6789.0123"), [], "bad Verhoeff not flagged");
  eq(types("PAN abcpe1234f here"), ["pan"], "lowercase PAN");
  eq(types("card 4111.1111.1111.1111"), ["card"], "card with dots");
  eq(types("card 4111.1111.1111.1112"), [], "bad Luhn not flagged");
  ok(gstin("36ABCDE1234F1Z1"), "GSTIN checksum valid");
  ok(!gstin("36ABCDE1234F1Z2"), "GSTIN checksum invalid rejected");
  eq(types("GSTIN 36abcde1234f1z1"), ["gstin"], "GSTIN detected once (PAN inside not double-counted)");
  eq(types("GSTIN 36ABCDE1234F1Z2"), [], "bad-checksum GSTIN not flagged");

  const c = src.indexOf("function sp4OverlapFraction"), d = src.indexOf("async function sp4RedactionCheck");
  const { frac, verdict } = new Function(src.slice(c, d) +
    "; return {frac:sp4OverlapFraction,verdict:sp4RedactionVerdict};")();
  // text run 100x10 at origin; box covers right 40% — centre (50,5) is OUTSIDE box
  const f = frac({ x: 0, yTop: 0, w: 100, h: 10 }, { x: 60, yTop: 0, w: 100, h: 10 });
  eq(Math.round(f * 100), 40, "overlap-area catches off-centre coverage");
  eq(frac({ x: 0, yTop: 0, w: 100, h: 10 }, { x: 200, yTop: 0, w: 50, h: 10 }), 0, "no overlap = 0");
  eq(verdict({ under: 0, piiHits: 1, attachments: 0, scripts: false, boxes: 2, textChars: 500 }),
    "FAIL", "PII hit fails even with boxes");
  eq(verdict({ under: 0, piiHits: 0, attachments: 0, scripts: false, boxes: 2, textChars: 500 }),
    "PASS", "PII-clean + boxes passes");
  eq(verdict({ under: 1, piiHits: 0, attachments: 0, scripts: false, boxes: 2, textChars: 500 }),
    "FAIL", "text under box fails");
  eq(verdict({ under: 0, piiHits: 0, attachments: 0, scripts: false, boxes: 0, textChars: 500 }),
    "INCONCLUSIVE", "no boxes + text = inconclusive");
  ok(src.includes("fillAlpha>=0.95"), "any opaque filled rect counts as box");
  ok(src.includes('"remaining page text"') && src.includes('"metadata"') && src.includes('"annotations"'),
    "PII scanned in text/metadata/annotations");
}

/* ---- auto-redact detector parity ---- */
{
  const src = read("assets/tools/pdf/auto-redact-pii.js");
  const sandbox = { window: {}, console };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  // only the detection engine IIFE is needed; stub widget globals
  sandbox.__lazyFill = () => {};
  try { vm.runInContext(src, sandbox); } catch (e) { /* UI part may need DOM */ }
  const eng = sandbox.__autoRedactPii;
  ok(eng, "auto-redact engine exposed");
  const types = (s) => [...eng.findAll(s)].map((h) => h.type);
  eq(types("2345.6789.0124"), ["aadhaar"], "auto-redact Aadhaar dots");
  eq(types("abcpe1234f"), ["pan"], "auto-redact lowercase PAN");
  eq(types("4111.1111.1111.1111"), ["card"], "auto-redact card dots");
  eq(types("36ABCDE1234F1Z1"), ["gstin"], "auto-redact GSTIN checksum");
  eq(types("36ABCDE1234F1Z2"), [], "auto-redact bad GSTIN not flagged");
}

/* ---- 4. GST-2.0 slabs, POS discount tax, local day ---- */
function loadBiz(path) {
  const sandbox = { console, __lazyFill: () => {}, dlBlob: () => {} };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(read(path), sandbox, { filename: path });
  return sandbox.__BIZ5;
}
{
  const gstInv = loadBiz("assets/tools/business-and-finance/gst-invoice.js").gstInvoice;
  eq([...gstInv.SLABS], [0, 5, 18, 40], "GST-2.0 slabs (no 12/28, has 40)");
  const custom = gstInv.compute({ sellerState: "36", placeOfSupply: "36",
    items: [{ desc: "Gold (demo)", hsn: "7108", qty: 1, unit: "g", price: 10000, discount: 0, rate: 3 }] });
  eq(custom.tax, 300, "custom 3% rate computes");
  const calc = read("assets/tools/business-and-finance/gst-calc.js");
  ok(calc.includes('value="40"') && calc.includes('value="custom"') && !calc.includes('value="12"') && !calc.includes('value="28"'),
    "gst-calc slabs + custom, no 12/28");

  const pos = loadBiz("assets/tools/business-and-finance/pos-bill.js").pos;
  // tax-exclusive: 1000 @18%, 10% bill discount -> taxable 900, tax 162
  let t = pos.cartTotals([{ name: "x", qty: 1, price: 1000, discount: 0, rate: 18 }], 10, false);
  eq([t.taxable, t.tax, t.total, t.billDiscount], [900, 162, 1062, 118], "bill discount reduces taxable+tax (exclusive)");
  eq(t.byRate[0].taxable, 900, "byRate taxable discounted");
  // tax-inclusive: 1180 incl 18%, 10% off -> 1062 incl, taxable 900, tax 162
  t = pos.cartTotals([{ name: "x", qty: 1, price: 1180, discount: 0, rate: 18 }], 10, true);
  eq([t.taxable, t.tax, t.total], [900, 162, 1062], "bill discount reduces taxable+tax (inclusive)");
  // no discount unchanged
  t = pos.cartTotals([{ name: "x", qty: 2, price: 100, discount: 0, rate: 5 }], 0, false);
  eq([t.taxable, t.tax, t.total], [200, 10, 210], "no-discount totals unchanged");
  // local day: construct a local 00:30 bill; UTC slice would differ in +tz
  const local = new Date(2026, 11, 13, 0, 30, 0);
  eq(pos.localDateStr(local), "2026-12-13", "localDateStr uses local calendar");
  eq(pos.billLocalDay({ at: local.toISOString() }), "2026-12-13", "bill day is local, not UTC");
  const day = pos.dayTotals([{ at: local.toISOString(), voided: false, total: 100, tax: 5, cgst: 2.5, sgst: 2.5,
    payments: { cash: 100 }, byRate: [] }], "2026-12-13");
  eq(day.bills, 1, "dayTotals buckets by local day");
  ok(!read("assets/tools/business-and-finance/pos-bill.js").includes("toISOString().slice(0,10)"),
    "no UTC-date slicing left in POS");
}

/* ---- 5. P2P ack-after-process, cap, accept-before-buffer ---- */
{
  const sandbox = { console, crypto, setTimeout, clearTimeout, TextEncoder, TextDecoder, Blob, URL,
    CompressionStream, DecompressionStream, navigator: {},
    fetch: () => Promise.reject(new Error("offline")) };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(read("assets/js/p2p-core.js"), sandbox, { filename: "p2p-core.js" });
  const P = sandbox.StackpileP2P;
  ok(P.MAX_RECEIVE_BYTES > 0, "receiver cap exported");

  function pair(receiverHooks) {
    let ackFn = null, acceptFn = null;
    const receiver = P.makeReceiver(receiverHooks);
    const sentBinary = [];
    const link = {
      waitOpen: async () => {},
      sendJson: (obj) => receiver.handleJson(obj, (reply) => {
        if (reply.t === "file-ack" && ackFn) ackFn(reply.ok, reply.why);
        if (reply.t === "file-accept" && acceptFn) acceptFn(true);
        if (reply.t === "file-ack" && !reply.ok && acceptFn) acceptFn(false, reply.why);
      }),
      sendBinary: async (buf) => { sentBinary.push(buf.byteLength); receiver.handleBinary(buf); },
    };
    const hooks = {
      registerAck: (id, fn) => { ackFn = fn; }, unregisterAck: () => { ackFn = null; },
      registerAccept: (id, fn) => { acceptFn = fn; }, unregisterAccept: () => { acceptFn = null; },
    };
    return { link, hooks, sentBinary };
  }
  const payload = new Uint8Array(5000).map((_, i) => i % 251);

  // onFile rejects (wrong password / bad gzip) -> sender must FAIL, not confirm
  {
    const { link, hooks } = pair({
      onOffer: async () => true,
      onFile: async () => { throw new Error("Could not decrypt demo.bin — wrong password"); },
      onError: () => {},
    });
    await assert.rejects(
      P.sendPayload(link, payload, { name: "demo.bin", originalSize: payload.length }, hooks),
      /wrong password/, "ack only after decrypt/decompress success");
    n++;
  }
  // accept-before-buffer: no binary until offer accepted
  {
    let release;
    const gate = new Promise((r) => { release = r; });
    const { link, hooks, sentBinary } = pair({
      onOffer: () => gate.then(() => true),
      onFile: async () => {},
      onError: () => {},
    });
    const sending = P.sendPayload(link, payload, { name: "demo.bin", originalSize: payload.length }, hooks);
    await new Promise((r) => setTimeout(r, 30));
    eq(sentBinary.length, 0, "no chunks before receiver accepts");
    release();
    await sending;
    ok(sentBinary.length > 0, "chunks flow after accept");
  }
  // oversized declared size refused before buffering
  {
    const { link, hooks, sentBinary } = pair({
      maxBytes: 1000,
      onOffer: async () => true,
      onFile: async () => { throw new Error("must not be called"); },
      onError: () => {},
    });
    await assert.rejects(
      P.sendPayload(link, payload, { name: "big.bin", originalSize: payload.length }, hooks),
      /receiver limit/, "oversized file refused by cap");
    n++;
    eq(sentBinary.length, 0, "oversized: nothing buffered");
  }
  // lying sender: more bytes than declared are cut off
  {
    let ack = null, filed = false;
    const receiver = P.makeReceiver({
      onOffer: async () => true,
      onFile: async () => { filed = true; },
      onError: () => {},
    });
    const digest = await crypto.subtle.digest("SHA-256", payload)
      .then((b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join(""));
    receiver.handleJson({ t: "file-start", id: "x1", name: "lie.bin", size: 10, sha256: digest },
      (r) => { ack = r; });
    receiver.handleBinary(payload.buffer);
    receiver.handleJson({ t: "file-end", id: "x1" }, (r) => { ack = r; });
    await new Promise((r) => setTimeout(r, 30));
    eq(filed, false, "over-declared bytes never delivered");
  }
}

/* ---- 6. OCR idle, Unicode keywords, Kokoro voices ---- */
{
  const cdn = read("assets/js/cdn-lazy.js");
  ok(cdn.includes('if (n !== "tesseract")'), "Tesseract excluded from idle prefetch");
  ok(cdn.includes("maybeTesseract(routeToolId())"), "Tesseract loads on OCR route intent");

  const chat = read("assets/tools/ai-tools/ai-chatpdf-key.js");
  const a = chat.indexOf("function keywords"), b = chat.indexOf("function scoreChunk");
  const keywords = new Function(chat.slice(a, b) + "; return keywords;")();
  ok(keywords("What is the café résumé about?").includes("café"), "accented keyword kept");
  ok(keywords("हिंदी दस्तावेज़ में क्या है").length > 0, "Devanagari keywords produced");
  ok(keywords("తెలుగు పత్రం గురించి").length > 0, "Telugu keywords produced");
  ok(keywords("revenue 2026 growth").includes("2026"), "numeric keyword kept");

  for (const f of ["assets/tools/ai-tools/kokoro-tts.js", "assets/tools/pdf/pdf-to-audio.js"]) {
    const s = read(f);
    for (const v of ["ff_siwis", "ef_dora", "em_alex", "em_santa",
                     "jf_alpha", "jf_gongitsune", "jf_nezumi", "jf_tebukuro", "jm_kumo"]) {
      ok(s.includes('value="' + v + '"'), f + " lists native voice " + v);
    }
  }
}

console.log("p0-specialized: " + n + " checks passed");
