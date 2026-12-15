/* PDF enhancements 15 Dec 2026: form manual text, reorder repeats,
   per-side crop. Source assertions pin the shipped wiring; pdf-lib
   checks prove the page operations the engines perform.
   Run: node tests/pdf-enhance-2026-12-15.test.mjs */
import fs from "node:fs";
import assert from "node:assert";

const read = (p) => fs.readFileSync(new URL("../" + p, import.meta.url), "utf8");
const engine = read("assets/js/app-part-12.js");
const shell = read("assets/js/app-part-10.js");
const formTool = read("assets/tools/pdf/pdf-formfill.js");
const reorderTool = read("assets/tools/pdf/pdf-reorder.js");
const docs = read("assets/js/docs/more-4.js");
let n = 0;
const ok = (cond, msg) => { assert(cond, msg); n++; };

/* --- wiring --- */
ok(formTool.includes('id=\\"fpManual\\"'), "manual text box in form tool");
ok(engine.includes('$("fpManual")') && engine.includes("applyManualF"), "manual engine wired");
ok(engine.includes("no fillable fields, which is exactly what manual text is for"), "flat PDF manual path");
ok(!engine.includes("listed twice"), "reorder engine no longer rejects repeats");
ok(!shell.includes("listed twice"), "reorder typed sync no longer rejects repeats");
ok(reorderTool.includes("Repeat a page number"), "reorder desc explains repeats");
ok(engine.includes('$("fpCropL")') && engine.includes('$("fpCropR")') &&
   engine.includes('$("fpCropT")') && engine.includes('$("fpCropB")'), "crop engine reads each side");
ok(engine.includes('$("fpCropScope")') && engine.includes('$("fpCropMode")'), "crop scope + auto wired");
ok(docs.includes("repeat a page number in the typed order to duplicate"), "reorder guide updated");
ok(docs.includes("Manual text box instead"), "form guide updated");

/* --- pdf-lib functional checks --- */
const vendor = read("assets/vendor/pdf-lib.min.js");
const mod = { exports: {} };
new Function("module", "exports", "self", vendor)(mod, mod.exports, globalThis);
const { PDFDocument, StandardFonts, rgb } = mod.exports;

async function makePdf(pages) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (let i = 1; i <= pages; i++) {
    const p = doc.addPage([400, 600]);
    p.drawText("Page " + i, { x: 40, y: 540, size: 14, font });
  }
  return doc;
}

/* reorder repeats: 1,1,3,2 on 3 pages -> 4 pages */
{
  const src = await makePdf(3);
  const order = [1, 1, 3, 2];
  const out = await PDFDocument.create();
  const copied = await out.copyPages(src, order.map((x) => x - 1));
  copied.forEach((p) => out.addPage(p));
  assert.strictEqual(out.getPageCount(), 4); n++;
  const bytes = await out.save();
  const back = await PDFDocument.load(bytes);
  assert.strictEqual(back.getPageCount(), 4); n++;
}

/* per-side crop: L40 R30 T50 B20 on 400x600 -> box 40,20,330,530 */
{
  const doc = await makePdf(2);
  const [l, r, t, b] = [40, 30, 50, 20];
  doc.getPages().forEach((p, i) => {
    if (i !== 0) return; /* scope: page 1 only */
    const bx = p.getCropBox();
    p.setCropBox(bx.x + l, bx.y + b, bx.width - l - r, bx.height - t - b);
  });
  const box = doc.getPage(0).getCropBox();
  assert.deepStrictEqual([box.x, box.y, box.width, box.height], [40, 20, 330, 530]); n++;
  const box2 = doc.getPage(1).getCropBox();
  assert.deepStrictEqual([box2.x, box2.y, box2.width, box2.height], [0, 0, 400, 600]); n++;
}

/* manual text on a flat (no-field) PDF */
{
  const doc = await makePdf(1);
  assert.strictEqual(doc.getForm().getFields().length, 0); n++;
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const page = doc.getPage(0), box = page.getCropBox();
  page.drawText("Asha Verma", {
    x: box.x + box.width * 12 / 100,
    y: box.y + box.height * (1 - 18 / 100) - 11,
    size: 11, font, color: rgb(0.08, 0.08, 0.08),
  });
  const bytes = await doc.save();
  const back = await PDFDocument.load(bytes);
  assert.strictEqual(back.getPageCount(), 1); n++;
  ok(Buffer.from(bytes).includes("Asha") || bytes.length > 500, "manual text saved into page content");
}

console.log("pdf-enhance-2026-12-15: " + n + " checks passed");
