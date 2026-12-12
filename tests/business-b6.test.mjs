/* B6 Business completion tests: GST annexure/purchase/batch-OCR, POS barcode/ESC-POS.
   Run: node tests/business-b6.test.mjs */
import fs from "node:fs";
import assert from "node:assert";
import vm from "node:vm";
const root = new URL("../", import.meta.url);
const read = (p) => fs.readFileSync(new URL(p, root), "utf8");
let n = 0;
const eq = (got, want, msg) => { assert.deepStrictEqual(got, want, msg); n++; };
const ok = (cond, msg) => { assert.ok(cond, msg); n++; };

function loadTool(path) {
  const sandbox = { console, window: {}, __lazyFill: () => {}, dlBlob: () => {} };
  sandbox.window = sandbox; // window.__BIZ5 etc.
  vm.createContext(sandbox);
  vm.runInContext(read(path), sandbox, { filename: path });
  return sandbox.__BIZ5;
}
const gst = loadTool("assets/tools/business-and-finance/gst-filing.js").gstFiling;
const pos = loadTool("assets/tools/business-and-finance/pos-bill.js").pos;

/* ---- GST maths exact (fictional demo-shaped rows) ---- */
const rows = [
  { number: "DEMO-001", date: "2026-11-05", buyer: "Sample Client LLP (demo)", gstin: "29ABCDE1234F1ZW", pos: "29", taxable: 50000, rate: 18, cgst: 0, sgst: 0, igst: 9000, value: 59000 },
  { number: "DEMO-002", date: "2026-11-09", buyer: "Walk-in customer (demo)", gstin: "", pos: "36", taxable: 1200, rate: 5, cgst: 30, sgst: 30, igst: 0, value: 1260 },
  { number: "DEMO-003", date: "2026-11-14", buyer: "Example Retail (demo)", gstin: "36ABCDE1234F1Z1", pos: "36", taxable: 20000, rate: 18, cgst: 1800, sgst: 1800, igst: 0, value: 23600 },
];
{
  const s = gst.summarise(rows);
  eq([s.taxable, s.cgst, s.sgst, s.igst, s.tax, s.value], [71200, 1830, 1830, 9000, 12660, 83860], "outward totals exact");
  eq(gst.validateRows(rows, "36").every(c => c.issues.length === 0), true, "demo rows clean");
  const odd = gst.expectedTax({ taxable: 999.99, rate: 18, pos: "36", gstin: "" }, "36");
  eq(odd.cgst + odd.sgst, odd.tax, "odd-paise CGST+SGST = tax");
  eq(odd.value, 1179.99, "odd value exact");
}

/* ---- Annexure schedules cross-foot ---- */
{
  const sched = gst.annexureSchedules(rows);
  eq(sched.length, 3, "3 schedules (B2B29/18, B2B36/18, B2C36/5)");
  eq(sched.reduce((a, g) => a + g.taxable, 0), 71200, "annexure taxable cross-foots");
  eq(sched.reduce((a, g) => a + g.tax, 0), 12660, "annexure tax cross-foots");
  const grid = gst.annexureRows(rows, "Demo period");
  ok(grid.flat().join("|").includes("MATCH"), "annexure sheet says MATCH");
  ok(grid[0][0].includes("verify before filing"), "annexure prep stamp");
  eq(gst.annexureSchedules([]).length, 0, "empty annexure");
}

/* ---- Purchase register + ITC marks ---- */
const purchases = [
  { number: "DEMO-P01", date: "2026-11-04", supplier: "Sample Supplier (demo)", gstin: "29ABCDE1234F1ZW", taxable: 10000, rate: 18, cgst: 0, sgst: 0, igst: 1800, value: 11800, itc: "eligible" },
  { number: "DEMO-P02", date: "2026-11-08", supplier: "Example Local Vendor (demo)", gstin: "36ABCDE1234F1Z1", taxable: 5000, rate: 12, cgst: 300, sgst: 300, igst: 0, value: 5600, itc: "review" },
  { number: "DEMO-P03", date: "2026-11-10", supplier: "Sample Supplier (demo)", gstin: "29ABCDE1234F1ZW", taxable: 2000, rate: 18, cgst: 0, sgst: 0, igst: 360, value: 2360, itc: "ineligible" },
];
{
  const ps = gst.summarisePurchases(purchases);
  eq([ps.taxable, ps.tax, ps.eligible.tax, ps.review.tax, ps.ineligible.tax],
     [17000, 2760, 1800, 600, 360], "purchase/ITC totals exact");
  eq(gst.validatePurchases(purchases, "36").every(c => c.issues.length === 0), true, "purchases clean");
  const net = gst.netDifference(rows, purchases);
  eq(net.difference, 10860, "12660 outward - 1800 eligible = 10860");
  ok(net.note.includes("not a filing computation"), "net difference honesty");
  const bad = gst.validatePurchases([
    purchases[0], { ...purchases[0] },
    { number: "X1", supplier: "S", gstin: "29ABCDE1234F1Z9", taxable: 1000, rate: 18, cgst: 90, sgst: 90, igst: 0, value: 9999, itc: "maybe" },
  ], "36");
  ok(bad[1].issues.some(i => i.includes("duplicate")), "duplicate purchase flagged");
  ok(bad[2].issues.some(i => i.includes("check character")), "bad supplier GSTIN flagged");
  ok(bad[2].issues.some(i => i.includes("IGST instead")), "wrong head flagged");
  ok(bad[2].issues.some(i => i.includes("ITC mark")), "invalid ITC mark flagged");
  const grid = gst.purchaseRows(purchases, "Demo period");
  ok(grid.flat().join("|").includes("ITC marked eligible by you"), "purchase sheet labels ITC as user's mark");
}

/* ---- Batch OCR drafts: multi-invoice, duplicate/error flags, isolation ---- */
{
  const items = [
    { name: "inv-a.jpg", text: "Tax Invoice No: DEMO-101 GSTIN 29ABCDE1234F1ZW GST 18% Total Rs. 59,000.00" },
    { name: "inv-b.jpg", text: "Tax Invoice No: DEMO-101 GSTIN 29ABCDE1234F1ZW GST 18% Total Rs. 59,000.00" },
    { name: "inv-c.jpg", error: "could not read that image" },
    { name: "inv-d.jpg", text: "blurry photo with no numbers" },
  ];
  const drafts = gst.batchOcrDrafts(items, "36", []);
  eq(drafts.length, 4, "one draft per image");
  eq(drafts[0].row.number, "DEMO-101"); eq(drafts[0].row.taxable, 50000, "taxable backed out 59000/1.18");
  eq(drafts[0].row.igst, 9000, "inter-state IGST filled"); eq(drafts[0].issues.length, 0, "first clean");
  ok(drafts[1].issues.some(i => i.includes("duplicate")), "second flagged duplicate of batch mate");
  eq(drafts[2].row, null, "failed image isolated, no row");
  ok(drafts[2].issues[0].includes("OCR failed"), "failure named");
  ok(drafts[3].issues.length > 0, "unrecognised image flagged, not silent");
  const vsExisting = gst.batchOcrDrafts([items[0]], "36", [{ ...drafts[0].row }]);
  ok(vsExisting[0].issues.some(i => i.includes("duplicate")), "duplicate vs existing rows flagged");
}

/* ---- POS barcode lookup + fallback modes ---- */
{
  const cat = [
    { name: "Masala Dosa (demo)", sku: "FD001", barcode: "DEMO-BC-001", price: 120, rate: 5 },
    { name: "Notebook A5 (demo)", sku: "ST001", barcode: "8901234567890", price: 99, rate: 12 },
  ];
  eq(pos.findByCode(cat, " demo-bc-001 "), 0, "barcode case/space tolerant");
  eq(pos.findByCode(cat, "st001"), 1, "SKU still works");
  eq(pos.findByCode(cat, "NOPE"), -1, "unknown code");
  eq(pos.findByCode(cat, ""), -1, "empty code");
  eq(pos.barcodeSupport({ BarcodeDetector: function () {}, mediaDevices: { getUserMedia() {} } }).mode, "camera");
  eq(pos.barcodeSupport({ BarcodeDetector: function () {}, createImageBitmap() {} }).mode, "image", "image fallback");
  eq(pos.barcodeSupport({}).mode, "manual", "manual/hardware fallback");
  const psup = pos.printerSupport({}); ok(!psup.usb && !psup.serial && psup.file && psup.browser, "printer fallbacks always file/browser");
}

/* ---- ESC/POS bytes exact ---- */
{
  const bytes = pos.escposBytes("Shop\nTOTAL Rs.232.00\n", {});
  eq(JSON.stringify(Array.from(bytes.slice(0, 2))), "[27,64]", "ESC @ init");
  eq(JSON.stringify(Array.from(bytes.slice(2, 5))), "[27,97,0]", "ESC a left");
  ok(Buffer.from(bytes).toString("latin1").includes("TOTAL Rs.232.00\n"), "receipt text in bytes");
  eq(JSON.stringify(Array.from(bytes.slice(-4))), "[29,86,66,0]", "GS V partial cut last");
  const noCut = pos.escposBytes("x", { cut: false, drawerKick: true });
  eq(JSON.stringify(Array.from(noCut.slice(2, 7))), "[27,112,0,25,250]", "drawer kick after init");
  ok(!Buffer.from(noCut).includes(Buffer.from([0x1D, 0x56])), "no cut when off");
  const rupee = pos.escposBytes("₹232 — café", {});
  ok(Buffer.from(rupee).toString("latin1").includes("Rs.232 ? caf?"), "non-ASCII sanitised, rupee -> Rs.");
  ok(rupee.every(b => b < 128), "all bytes ASCII/control");
}

/* ---- POS maths regression ---- */
{
  const t = pos.cartTotals([
    { name: "Dosa", sku: "FD001", qty: 2, price: 120, discount: 0, rate: 5 },
    { name: "Water", sku: "DR002", qty: 1, price: 20, discount: 10, rate: 12 },
  ], 10, true);
  eq(t.subtotal, 232.2, "subtotal after bill discount (discount reduces taxable/tax)"); eq(t.billDiscount, 25.8); eq(t.total, 232, "worked example total");
  eq(pos.paymentCheck(232, { cash: 500, upi: 0, card: 0 }).change, 268, "change exact");
}

/* ---- Structural wiring / honesty / constraints ---- */
{
  const gf = read("assets/tools/business-and-finance/gst-filing.js");
  const pb = read("assets/tools/business-and-finance/pos-bill.js");
  for (const needle of ["data-mode", "gfAnnexure", "gfPurchaseRows", "multiple", "gfOcrCancel", "batchOcrDrafts", "verify before filing"])
    ok(gf.includes(needle), "gst wiring " + needle);
  for (const needle of ["BarcodeDetector", "getUserMedia", "posScanFile", "posCode", "escposBytes", "requestDevice", "requestPort", "posPrinterMethod", "DEMO-BC-001"])
    ok(pb.includes(needle), "pos wiring " + needle);
  ok(!/psainath|stackpile-current|audit/i.test(gf + pb), "no personal/audit leakage in touched tools");
  ok(gf.includes("never decides eligibility"), "ITC eligibility honesty");
  ok(pb.includes("printer dialects vary"), "ESC/POS honesty");
}

console.log(`business-b6: ${n} assertions passed`);
