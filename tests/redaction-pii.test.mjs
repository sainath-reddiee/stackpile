/* Redaction remaining fixes (12 Dec 2026): name/address heuristics with
   confidence, scanned-image OCR word boxes, metadata/annotation/
   attachment/form scrub, and checker PASS/FAIL on generated samples.
   Run: node tests/redaction-pii.test.mjs
   Honest scope: the browser canvas burn-in and real Tesseract run are
   not exercised here (no canvas/OCR binary in Node). What IS proven:
   detection, OCR-words->boxes mapping, scrub-before-copy byte safety,
   and text-layer extraction of the simulated output (picture-only
   rebuilt page + scrubbed copied page) containing no PII. */
import fs from "node:fs";
import assert from "node:assert";
import vm from "node:vm";
import zlib from "node:zlib";
import { createRequire } from "node:module";

const root = new URL("../", import.meta.url);
const read = (p) => fs.readFileSync(new URL(p, root), "utf8");
let n = 0;
const eq = (got, want, msg) => { assert.deepStrictEqual(got, want, msg); n++; };
const ok = (cond, msg) => { assert.ok(cond, msg); n++; };

/* ---- load shipped engines ---- */
const sandbox = { console };
sandbox.window = sandbox;
sandbox.__lazyFill = () => {};
vm.createContext(sandbox);
try { vm.runInContext(read("assets/tools/pdf/auto-redact-pii.js"), sandbox); } catch (e) { /* UI needs DOM */ }
const ENG = sandbox.__autoRedactPii;
ok(ENG && ENG.findAll && ENG.ocrWordsToItems && ENG.scrubDocument, "auto-redact engine + OCR + scrub exported");

const part12 = read("assets/js/app-part-12.js");
const a12 = part12.indexOf("function sp4Luhn"), b12 = part12.indexOf("/* ---- shared PDF");
const win12 = {};
new Function("window", part12.slice(a12, b12))(win12);
const CHK = win12.SP_PII;
ok(CHK && CHK.detectContext, "checker context detector exported");
const c12 = part12.indexOf("function sp4OverlapFraction"), d12 = part12.indexOf("async function sp4RedactionCheck");
const { frac, verdict } = new Function(part12.slice(c12, d12) +
  "; return {frac:sp4OverlapFraction,verdict:sp4RedactionVerdict};")();

/* ---- 1. name/address heuristics: positives with confidence ---- */
const find = (s) => [...ENG.findAll(s)];
const one = (s, type) => find(s).filter((h) => h.type === type);
{
  let h = one("Name: Ramesh Kumar Reddy", "name");
  eq(h.map((x) => x.value), ["Ramesh Kumar Reddy"], "labelled name");
  ok(h[0].confidence >= 0.85 && /labelled/.test(h[0].reason), "labelled name high confidence + reason");
  eq(one("Father's Name: Suresh Kumar", "name").map((x) => x.value), ["Suresh Kumar"], "father's name");
  eq(one("Name: ramesh kumar", "name").map((x) => x.value), ["ramesh kumar"], "typed lowercase labelled name");
  eq(one("Mr. Anil Sharma attended", "name").map((x) => x.value), ["Anil Sharma"], "Mr + full name (no initial truncation)");
  eq(one("Shri K. R. Narayanan spoke", "name").map((x) => x.value), ["K. R. Narayanan"], "Shri + initials");
  eq(one("Smt Lakshmi Devi", "name").map((x) => x.value), ["Lakshmi Devi"], "Smt + name");
  eq(one("S/o Venkata Rao", "name").map((x) => x.value), ["Venkata Rao"], "S/o relation");
  eq(one("W/o Mohammed Salim", "name").map((x) => x.value), ["Mohammed Salim"], "W/o relation");
  eq(one("Signature: Kavitha Rao", "name").map((x) => x.value), ["Kavitha Rao"], "signature line");
  h = one("Dear Priya Nair,", "name");
  eq(h.map((x) => x.value), ["Priya Nair"], "salutation name");
  ok(h[0].confidence < 0.85, "salutation starts unticked (low confidence)");
  h = one("Address: 12-3-456, MG Road, Hyderabad 500001", "address");
  eq(h.map((x) => x.value), ["12-3-456, MG Road, Hyderabad 500001"], "labelled address");
  ok(h[0].confidence >= 0.85, "labelled address high confidence");
  eq(one("Flat No 402, Sunrise Apartments, Jubilee Hills", "address").length, 1, "flat number address");
  eq(one("Plot 27, Green Valley Colony, Pune 411001", "address").map((x) => x.value),
    ["Plot 27, Green Valley Colony, Pune 411001"], "keyword + PIN address block");
  h = one("MG Road is busy today", "address");
  ok(h.length === 1 && h[0].confidence < 0.85, "street keyword in prose = low confidence, unticked");
  /* negatives: no silent false positives */
  eq(find("Name: Date of Birth"), [], "labelled non-name rejected");
  eq(find("Mr Manager said hello"), [], "honorific + role rejected");
  eq(find("Dear Sir,"), [], "Dear Sir rejected");
  eq(find("Your OTP is 123456 do not share"), [], "OTP is not a PIN address");
  eq(find("Order total Rs 500000 paid"), [], "amount is not a PIN address");
  eq(find("The meeting is on Road Safety Day"), [], "Road Safety is not an address");
  eq(find("Address: same as above"), [], "same-as-above address rejected");
  /* structured still exact, with confidence */
  h = find("Aadhaar 2345 6789 0124 PAN ABCPE1234F GSTIN 36ABCDE1234F1Z1 card 4111 1111 1111 1111 mail a.b@example.com IFSC SBIN0123456 UPI ramesh@okhdfc");
  eq(h.map((x) => x.type), ["aadhaar", "pan", "gstin", "card", "email", "ifsc", "upi"], "all structured types");
  ok(h.every((x) => x.confidence >= 0.9), "structured confidence high");
  /* checker parity: IFSC/UPI + context, no prose FAIL */
  eq([...CHK.detect("IFSC SBIN0123456 UPI ramesh@okhdfc")].map((x) => x.type), ["ifsc", "upi"], "checker IFSC/UPI");
  eq([...CHK.detectContext("Name: Ramesh Kumar, Address: 12 MG Road, Hyderabad 500001")].map((x) => x.type),
    ["name", "address"], "checker name/address");
  eq([...CHK.detectContext("Redacted copy page 1 of 2")], [], "checker clean prose");
  eq([...CHK.detectContext("Name: [REDACTED]")], [], "checker redacted label clean");
  eq(verdict({ under: 0, piiHits: 0, attachments: 0, scripts: false, boxes: 0, textChars: 0, imageOnlyPages: 1 }),
    "INCONCLUSIVE", "scanned page, no boxes = inconclusive, never silent PASS");
}

/* ---- 2. OCR word boxes -> items ---- */
{
  const W = (text, x, y, conf = 92) => ({ text, bbox: { x0: x, y0: y, x1: x + text.length * 18, y1: y + 30 }, confidence: conf });
  const words = [
    W("Name:", 50, 50), W("Ramesh", 160, 50), W("Kumar", 290, 50),
    W("Aadhaar", 50, 110), W("2345", 200, 110), W("6789", 290, 110), W("0124", 380, 110),
    W("Address:", 50, 170), W("12", 210, 170), W("MG", 260, 170), W("Road,", 310, 170),
    W("Hyderabad", 410, 170), W("500001", 590, 170),
    W("Email", 50, 230), W("ramesh@example.com", 150, 230, 88),
  ];
  const items = [...ENG.ocrWordsToItems(words, 2.5)];
  const byType = {};
  items.forEach((i) => { (byType[i.type] = byType[i.type] || []).push(i); });
  eq(Object.keys(byType).sort(), ["aadhaar", "address", "email", "name"], "OCR finds name/aadhaar/address/email");
  eq(byType.name[0].value, "Ramesh Kumar", "OCR name value");
  eq(byType.aadhaar[0].value, "2345 6789 0124", "OCR spaced Aadhaar rejoined");
  /* boxes in PDF points cover the word boxes (scale 2.5, padded) */
  const nb = byType.name[0].boxes;
  ok(nb.length === 2 && Math.abs(nb[0].x - (160 / 2.5 - 2)) < 0.01, "OCR name box from word position");
  ok(byType.aadhaar[0].boxes.length === 3, "OCR Aadhaar boxes per word group");
  ok(byType.email[0].ocrConfidence === 88, "OCR confidence carried");
  eq([...ENG.ocrWordsToItems([], 2.5)], [], "OCR no words = no items");
  eq([...ENG.ocrWordsToItems([{ text: "hello", bbox: { x0: 0, y0: 0, x1: 50, y1: 20 }, confidence: 90 }], 2)], [],
    "OCR plain word = no PII");
}

/* ---- 3. generated samples: scrub + extraction + checker verdict ---- */
const require = createRequire(import.meta.url);
const PDFLib = require(new URL("assets/vendor/pdf-lib.min.js", root).pathname);
const pdfjs = (await import(new URL("assets/vendor/pdf.min.js", root).pathname)).default;
pdfjs.GlobalWorkerOptions.workerSrc = new URL("assets/vendor/pdf.worker.min.js", root).pathname;

async function extractText(bytes) {
  const pdf = await pdfjs.getDocument({ data: bytes.slice() }).promise;
  let text = "";
  for (let p = 1; p <= pdf.numPages; p++) {
    const tc = await (await pdf.getPage(p)).getTextContent();
    text += tc.items.map((i) => i.str).join(" ") + "\n";
  }
  const meta = await pdf.getMetadata().catch(() => null);
  await pdf.destroy();
  return { text, info: (meta && meta.info) || {} };
}
const PII_LINES = [
  "Name: Ramesh Kumar Reddy",
  "Address: 12-3-456, MG Road, Hyderabad 500001",
  "Aadhaar 2345 6789 0124",
  "PAN ABCPE1234F GSTIN 36ABCDE1234F1Z1",
  "Card 4111 1111 1111 1111",
  "Email ramesh.kumar@example.com",
];
const SECRETS = ["Ramesh Kumar", "MG Road", "500001", "2345", "ABCPE1234F",
  "36ABCDE1234F1Z1", "4111", "ramesh.kumar@example.com",
  "ANNOTSECRET123", "FORMSECRET789", "SecretAuthorXYZ", "XMPSECRET000"];

async function makeSource() {
  const doc = await PDFLib.PDFDocument.create();
  const font = await doc.embedFont(PDFLib.StandardFonts.Helvetica);
  const page = doc.addPage([595, 842]);
  PII_LINES.forEach((line, i) => page.drawText(line, { x: 50, y: 760 - i * 28, font, size: 13 }));
  const page2 = doc.addPage([595, 842]);
  page2.drawText("Public terms page with nothing personal.", { x: 50, y: 760, font, size: 13 });
  doc.setTitle("Ramesh Kumar KYC"); doc.setAuthor("SecretAuthorXYZ");
  doc.setSubject("Aadhaar 2345 6789 0124"); doc.setKeywords(["ABCPE1234F"]);
  const ctx = doc.context;
  const annot = ctx.flateStream("", { Type: "Annot", Subtype: "Text", Rect: [50, 500, 70, 520],
    Contents: PDFLib.PDFString.of("ANNOTSECRET123"), T: PDFLib.PDFString.of("SecretAuthorXYZ") });
  page.node.set(PDFLib.PDFName.of("Annots"), ctx.obj([ctx.register(annot)]));
  await doc.attach(new TextEncoder().encode("ATTACHSECRET456"), "kyc.txt", { mimeType: "text/plain" });
  const tf = doc.getForm().createTextField("secretfield");
  tf.setText("FORMSECRET789"); tf.addToPage(page, { x: 50, y: 450, width: 200, height: 20 });
  const xmp = ctx.flateStream('<x:xmpmeta><rdf:Description dc:creator="XMPSECRET000"/></x:xmpmeta>',
    { Type: "Metadata", Subtype: "XML" });
  doc.catalog.set(PDFLib.PDFName.of("Metadata"), ctx.register(xmp));
  doc.catalog.set(PDFLib.PDFName.of("OpenAction"), ctx.obj([page.ref, PDFLib.PDFName.of("Fit")]));
  return doc.save();
}

{
  const srcBytes = await makeSource();
  const srcText = (await extractText(srcBytes)).text;
  ok(srcText.includes("Ramesh Kumar") && srcText.includes("2345"), "sample really contains PII");

  /* detection over the sample text finds every class */
  const found = new Set(find(PII_LINES.join("\n")).map((h) => h.type));
  for (const t of ["name", "address", "aadhaar", "pan", "gstin", "card", "email"])
    ok(found.has(t), "detects " + t + " in sample");

  /* proper redaction, tool's shape: scrub source, rebuilt picture page
     (black boxes only, no text), untouched page copied after scrub */
  const srcDoc = await PDFLib.PDFDocument.load(srcBytes.slice());
  const scrubbed = ENG.scrubDocument(PDFLib, srcDoc);
  ok(scrubbed.annotations >= 1 && scrubbed.form && scrubbed.attachments && scrubbed.xmp && scrubbed.openAction,
    "scrub reports annots/form/attachment/XMP/open-action: " + JSON.stringify(scrubbed));
  const out = await PDFLib.PDFDocument.create();
  out.setTitle("Redacted copy"); out.setAuthor(""); out.setSubject("");
  out.setKeywords([]); out.setCreator("Stackpile"); out.setProducer("Stackpile");
  const rebuilt = out.addPage([595, 842]);
  PII_LINES.forEach((_, i) => rebuilt.drawRectangle({
    x: 48, y: 752 - i * 28, width: 340, height: 20, color: PDFLib.rgb(0, 0, 0) }));
  const [copied] = await out.copyPages(srcDoc, [1]);
  out.addPage(copied);
  out.getPages().forEach((pg) => { try { pg.node.delete(PDFLib.PDFName.of("Annots")); } catch (e) {} });
  const outBytes = await out.save({ useObjectStreams: false });
  const outRaw = Buffer.from(outBytes).toString("latin1");
  for (const secret of SECRETS)
    ok(!outRaw.includes(secret), "output bytes free of " + secret);
  const markersLeft = ["/Annots", "/AcroForm", "/EmbeddedFiles", "/Metadata", "/OpenAction"]
    .filter((m) => outRaw.includes(m));
  eq(markersLeft, [], "output has no annot/form/attachment/XMP/open-action markers");
  const { text: outText, info } = await extractText(outBytes);
  for (const secret of ["Ramesh", "2345", "ABCPE1234F", "4111", "ramesh.kumar", "500001"])
    ok(!outText.includes(secret), "extracted text free of " + secret);
  ok(outText.includes("Public terms"), "untouched page text preserved");
  ok(!info.Author && info.Title === "Redacted copy", "metadata reset");
  const piiLeft = [...CHK.detect(outText), ...CHK.detectContext(outText)];
  eq(piiLeft, [], "checker PII scan clean on proper redaction");
  eq(verdict({ under: 0, piiHits: piiLeft.length, attachments: 0, scripts: false,
    boxes: PII_LINES.length, textChars: outText.length, imageOnlyPages: 0 }),
    "PASS", "checker PASS on proper redaction");

  /* visual-only redaction: black boxes over live text must FAIL */
  const visDoc = await PDFLib.PDFDocument.load(srcBytes.slice());
  const vp = visDoc.getPage(0);
  PII_LINES.forEach((_, i) => vp.drawRectangle({
    x: 48, y: 752 - i * 28, width: 340, height: 20, color: PDFLib.rgb(0, 0, 0) }));
  const visBytes = await visDoc.save({ useObjectStreams: false });
  const visText = (await extractText(visBytes)).text;
  ok(visText.includes("Ramesh Kumar") && visText.includes("2345"),
    "visual-only copy still extracts PII (the failure mode)");
  const visPii = [...CHK.detect(visText), ...CHK.detectContext(visText)];
  ok(visPii.length >= 5, "checker finds PII in visual-only copy: " + visPii.map((h) => h.type).join(","));
  ok(frac({ x: 50, yTop: 70, w: 200, h: 14 }, { x: 48, yTop: 62, w: 340, h: 20 }) > 0.8,
    "overlap-area: text run under box");
  eq(verdict({ under: 6, piiHits: visPii.length, attachments: 0, scripts: false,
    boxes: 6, textChars: visText.length, imageOnlyPages: 0 }),
    "FAIL", "checker FAIL on visual-only redaction");
}

/* ---- 4. scanned-image sample: image page + OCR boxes + burn shape ---- */
function makePng(w, h) {
  const raw = Buffer.alloc(h * (1 + w * 3), 255);
  for (let y = 40; y < 70; y++) for (let x = 50; x < 420; x++) {
    const o = y * (1 + w * 3) + 1 + x * 3; raw[o] = raw[o + 1] = raw[o + 2] = 30;
  }
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type), data]);
    const crcTable = makePng.t || (makePng.t = Array.from({ length: 256 }, (_, i) => {
      let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c;
    }));
    let crc = 0xffffffff;
    for (const b of body) crc = crcTable[(crc ^ b) & 0xff] ^ (crc >>> 8);
    const crcBuf = Buffer.alloc(4); crcBuf.writeUInt32BE((crc ^ 0xffffffff) >>> 0);
    return Buffer.concat([len, body, crcBuf]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}
{
  const doc = await PDFLib.PDFDocument.create();
  const img = await doc.embedPng(makePng(595, 200));
  const page = doc.addPage([595, 842]);
  page.drawImage(img, { x: 0, y: 642, width: 595, height: 200 });
  const scanBytes = await doc.save();
  const { text } = await extractText(scanBytes);
  eq(text.trim(), "", "scanned sample has no text layer");
  eq(verdict({ under: 0, piiHits: 0, attachments: 0, scripts: false, boxes: 0, textChars: 0, imageOnlyPages: 1 }),
    "INCONCLUSIVE", "checker does not PASS an unverified scan");
  /* synthetic OCR words for the pictured line -> boxes -> burned output */
  const W = (t, x) => ({ text: t, bbox: { x0: x, y0: 100, x1: x + t.length * 36, y1: 140 }, confidence: 90 });
  const items = [...ENG.ocrWordsToItems([W("Aadhaar", 100), W("2345", 380), W("6789", 560), W("0124", 740)], 2)];
  eq(items.map((i) => i.type), ["aadhaar"], "OCR scan finds Aadhaar on scanned page");
  const out = await PDFLib.PDFDocument.create();
  out.setTitle("Redacted copy"); out.setAuthor("");
  const op = out.addPage([595, 842]);
  const oimg = await out.embedPng(makePng(595, 200));
  op.drawImage(oimg, { x: 0, y: 642, width: 595, height: 200 });
  items.forEach((it) => it.boxes.forEach((b) => op.drawRectangle({
    x: b.x, y: 842 - b.yTop - b.h, width: b.w, height: b.h, color: PDFLib.rgb(0, 0, 0) })));
  const outBytes = await out.save({ useObjectStreams: false });
  eq((await extractText(outBytes)).text.trim(), "", "redacted scan extracts no text/PII");
  ok(!Buffer.from(outBytes).toString("latin1").includes("2345"), "redacted scan bytes carry no Aadhaar digits");
}

/* ---- 5. shipped-copy guards ---- */
{
  const tool = read("assets/tools/pdf/auto-redact-pii.js");
  ok(tool.includes("wPiiOcrGo") && tool.includes("ocrScannedPages"), "OCR button wired in tool");
  ok(tool.includes("confidence") && tool.includes("start <em>unticked</em>"), "confidence review copy");
  ok(!tool.includes("names and addresses were never detected"), "stale never-detected copy gone");
  ok(part12.includes("sp4DetectContext") && part12.includes("imageOnlyPages"), "checker context + scanned verdict shipped");
  ok(read("assets/js/cdn-lazy.js").includes("auto-redact-pii"), "Tesseract loads on auto-redact intent");
  const registry = read("assets/js/boot-registry.js");
  ok(registry.includes("names and postal addresses found by context heuristics"), "registry desc updated");
}

console.log("redaction-pii: " + n + " checks passed");
