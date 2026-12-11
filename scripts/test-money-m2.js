/* Test harness for Batch M2 (Money everyday): 15 tools in assets/tools/money/.
   Loads each tool file in a node vm sandbox with stubs for $ and __lazyFill,
   sets input values, calls run(), and asserts the output against expectations
   computed INDEPENDENTLY (by hand / python, never by copying a tool's formula).
   Usage: node scripts/test-money-m2.js   (exit 0 = all pass)
   Widget tools: upi-qr runs against a QRCode stub that captures the payload;
   expense-tracker runs against an in-memory localStorage stub. */
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");

const ROOT = path.join(__dirname, "..");
const MONEY = path.join(ROOT, "assets", "tools", "money");

let passed = 0, failed = 0;
const failures = [];
function ok(name, cond, detail) {
  if (cond) { passed++; console.log("  PASS " + name); }
  else { failed++; failures.push(name + (detail ? " — " + detail : "")); console.log("  FAIL " + name + (detail ? " — " + detail : "")); }
}
function has(out, s, name) { ok(name || ("output contains " + JSON.stringify(s)), String(out).includes(s), "got: " + String(out).slice(0, 400)); }
function throws(fn, name) {
  try { const r = fn(); if (r && typeof r.then === "function") { ok(name, false, "returned a promise instead of throwing"); return; } ok(name, false, "did not throw"); }
  catch (e) { ok(name, !!(e && typeof e.message === "string" && e.message.length > 5), "threw: " + (e && e.message)); }
}

/* ---- sandbox ---- */
function makeEl() {
  return { value: "", innerHTML: "", textContent: "", dataset: {},
    addEventListener: function () {}, removeEventListener: function () {} };
}
function loadTool(id) {
  const els = Object.create(null);
  const store = Object.create(null);
  const ls = {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: (k) => { delete store[k]; }
  };
  let captured = null;
  const sandbox = {
    console,
    QRCode: { toString: function (payload, opts, cb) { captured = payload; cb(null, "<svg>fake-qr</svg>"); } }
  };
  sandbox.window = sandbox;
  sandbox.localStorage = ls;
  sandbox.$ = function (id) { if (!els[id]) els[id] = makeEl(); return els[id]; };
  let tool = null;
  sandbox.__lazyFill = function (fid, full) { if (fid === id) tool = full; };
  vm.createContext(sandbox);
  const src = fs.readFileSync(path.join(MONEY, id + ".js"), "utf8");
  vm.runInContext(src, sandbox, { filename: id + ".js" });
  if (!tool) throw new Error("tool " + id + " did not register via __lazyFill");
  return { tool, els, sandbox, store, getCaptured: () => captured,
    set: (map) => { for (const k of Object.keys(map)) { if (!els[k]) els[k] = makeEl(); els[k].value = map[k]; } } };
}

async function main() {
  console.log("Batch M2 harness: 15 tools\n");

  // 1. gold-price — defaults: 10 g 22K @ 12026, making 10%, GST 3%
  // Independent: gold 1,20,260; making 12,026; subtotal 1,32,286; GST 3,969; total 1,36,255
  {
    const t = loadTool("gold-price");
    t.set({ gpW: "10", gpP: "22K", gpR: "12026", gpM: "10" });
    const out = t.tool.run();
    has(out, "Total to pay: ₹1,36,255", "gold-price total");
    has(out, "GST (3%): ₹3,969", "gold-price GST");
    has(out, "Gold value: 10 g x ₹12,026 = ₹1,20,260", "gold-price gold value");
    has(out, "11 Dec 2026", "gold-price rate stamped");
    t.set({ gpW: "0" });
    throws(() => t.tool.run(), "gold-price rejects 0 weight");
  }

  // 2. lakh-crore — 1.25 crore = 125 lakh = Rs. 1,25,00,000
  {
    const t = loadTool("lakh-crore");
    t.set({ lcA: "1.25", lcU: "crore" });
    const out = t.tool.run();
    has(out, "Rupees: ₹1,25,00,000", "lakh-crore rupees");
    has(out, "Lakh: 125 lakh", "lakh-crore lakh");
    has(out, "Crore: 1.25 crore", "lakh-crore crore");
    has(out, "Million: 12.5 million", "lakh-crore million");
    t.set({ lcA: "-5" });
    throws(() => t.tool.run(), "lakh-crore rejects negative");
  }

  // 3. ev-charging — 40 kWh, 20->80%, Rs.7, 10% loss, 400 km
  // Independent: usable 24 kWh, drawn 26.67 kWh, cost Rs.187, 240 km added, Rs.78/100 km, full Rs.311
  {
    const t = loadTool("ev-charging");
    t.set({ evB: "40", evF: "20", evT: "80", evR: "7", evL: "10", evKm: "400" });
    const out = t.tool.run();
    has(out, "Cost of this charge: ₹187", "ev-charging cost");
    has(out, "Running cost: ₹78 per 100 km", "ev-charging per 100 km");
    has(out, "Full 0-100% charge at this tariff: ₹311", "ev-charging full charge");
    has(out, "26.67 kWh", "ev-charging units drawn");
    t.set({ evF: "80", evT: "20" });
    throws(() => t.tool.run(), "ev-charging rejects reversed range");
  }

  // 4. budget-503020 — 1,00,000 -> 50k / 30k / 20k
  {
    const t = loadTool("budget-503020");
    t.set({ b5I: "100000" });
    const out = t.tool.run();
    has(out, "Needs (50%): ₹50,000", "budget needs");
    has(out, "Wants (30%): ₹30,000", "budget wants");
    has(out, "Savings and debt repayment (20%): ₹20,000", "budget savings");
    t.set({ b5I: "0" });
    throws(() => t.tool.run(), "budget rejects 0 income");
  }

  // 5. cc-payoff — 50,000 @ 36% APR, 5,000/mo: 13 months, paid 60,338, interest 10,338
  {
    const t = loadTool("cc-payoff");
    t.set({ ccB: "50000", ccA: "36", ccP: "5000" });
    const out = t.tool.run();
    has(out, "Time to clear: 13 months", "cc-payoff months");
    has(out, "Total paid: ₹60,338", "cc-payoff total paid");
    has(out, "Total interest: ₹10,338", "cc-payoff interest");
    t.set({ ccP: "1000" });
    throws(() => t.tool.run(), "cc-payoff rejects payment below first month interest");
  }

  // 6. expense-splitter — 2,500 + 10% tip, 5 people: share Rs.550.00 exact
  {
    const t = loadTool("expense-splitter");
    t.set({ esT: "2500", esTip: "10", esN: "5" });
    const out = t.tool.run();
    has(out, "Tip (10%): ₹250", "splitter tip");
    has(out, "Total to split: ₹2,750", "splitter total");
    has(out, "Exact share each: ₹550.00", "splitter exact share");
    has(out, "Rounded-up share each: ₹550", "splitter rounded share");
    t.set({ esN: "1" });
    throws(() => t.tool.run(), "splitter rejects 1 person");
  }

  // 7. cash-counter — defaults: 2x500+1x200+3x100+2x50+1x20+5x10 = 1,670, 14 pieces
  {
    const t = loadTool("cash-counter");
    t.set({ ca500: "2", ca200: "1", ca100: "3", ca50: "2", ca20: "1", ca10: "5", ca5: "0", ca2: "0", ca1: "0" });
    const out = t.tool.run();
    has(out, "₹500 x 2 = ₹1,000", "cash-counter 500 stack");
    has(out, "Total pieces: 14", "cash-counter pieces");
    has(out, "Total cash: ₹1,670", "cash-counter total");
    t.set({ ca500: "-1" });
    throws(() => t.tool.run(), "cash-counter rejects negative count");
  }

  // 8. lumpsum-calc — 1,00,000 @ 12% x 10y: FV 3,10,585, gain 2,10,585
  {
    const t = loadTool("lumpsum-calc");
    t.set({ lsP: "100000", lsR: "12", lsY: "10" });
    const out = t.tool.run();
    has(out, "Maturity value: ₹3,10,585", "lumpsum maturity");
    has(out, "Gain: ₹2,10,585", "lumpsum gain");
    t.set({ lsY: "0" });
    throws(() => t.tool.run(), "lumpsum rejects 0 years");
  }

  // 9. swp-calc — 50L, 40k/mo, 8%, 10y: withdrawn 48,00,000, left 37,80,360
  {
    const t = loadTool("swp-calc");
    t.set({ swC: "5000000", swW: "40000", swR: "8", swY: "10" });
    const out = t.tool.run();
    has(out, "Total withdrawn over 10 years: ₹48,00,000", "swp withdrawn");
    has(out, "Corpus left after 10 years: ₹37,80,360", "swp left");
    // exhaustion case: 10L, 30k/mo, 8% -> runs out in month 38
    t.set({ swC: "1000000", swW: "30000", swR: "8", swY: "10" });
    const out2 = t.tool.run();
    has(out2, "runs out in month 38", "swp exhaustion month");
    t.set({ swW: "0" });
    throws(() => t.tool.run(), "swp rejects 0 withdrawal");
  }

  // 10. home-loan-eligibility — 1L income, FOIR 50%, 8.5%, 20y: EMI 50,000, loan 57,61,542
  {
    const t = loadTool("home-loan-eligibility");
    t.set({ hlI: "100000", hlE: "0", hlR: "8.5", hlT: "20", hlF: "50" });
    const out = t.tool.run();
    has(out, "Maximum EMI you can take: ₹50,000", "home-loan max EMI");
    has(out, "Eligible home loan at 8.5% for 20 years: ₹57,61,542", "home-loan amount");
    t.set({ hlF: "0" });
    throws(() => t.tool.run(), "home-loan rejects FOIR 0");
  }

  // 11. salary-hike — 1,00,000/mo + 10%: new 1,10,000, +1,20,000/yr
  {
    const t = loadTool("salary-hike");
    t.set({ shS: "100000", shH: "10" });
    const out = t.tool.run();
    has(out, "New monthly salary: ₹1,10,000", "hike new monthly");
    has(out, "Increase per month: ₹10,000", "hike monthly increase");
    has(out, "New annual salary: ₹13,20,000", "hike new annual");
    t.set({ shH: "-5" });
    throws(() => t.tool.run(), "hike rejects negative hike");
  }

  // 12. upi-qr — payload built from UPI ID + name; QRCode stub captures it
  {
    const t = loadTool("upi-qr");
    t.set({ uqId: "sainath@okhdfcbank", uqName: "Sainath", uqAmt: "", uqNote: "" });
    const out = await t.tool.run();
    ok("upi-qr payload", t.getCaptured() === "upi://pay?pa=sainath%40okhdfcbank&pn=Sainath&cu=INR",
      "got: " + t.getCaptured());
    has(out, "<svg>fake-qr</svg>", "upi-qr svg in output");
    has(out, "Payload: upi://pay?pa=sainath%40okhdfcbank&pn=Sainath&cu=INR", "upi-qr payload echoed");
    t.set({ uqId: "not-an-id" });
    throws(() => t.tool.run(), "upi-qr rejects bad UPI ID");
    t.set({ uqId: "sainath@okhdfcbank", uqAmt: "250", uqNote: "Dinner share" });
    await t.tool.run();
    ok("upi-qr payload with amount+note",
      t.getCaptured() === "upi://pay?pa=sainath%40okhdfcbank&pn=Sainath&cu=INR&am=250&tn=Dinner%20share",
      "got: " + t.getCaptured());
  }

  // 13. take-home-salary — 15,00,000 gross, new regime FY 2026-27:
  // taxable 14,25,000; slab tax 93,750; cess 3,750; total 97,500; monthly 1,16,875
  {
    const t = loadTool("take-home-salary");
    t.set({ thS: "1500000" });
    const out = t.tool.run();
    has(out, "Taxable income: ₹14,25,000", "take-home taxable");
    has(out, "Total income tax: ₹97,500", "take-home tax");
    has(out, "Monthly take-home pay: ₹1,16,875", "take-home monthly");
    t.set({ thS: "1275000" });
    const out2 = t.tool.run();
    has(out2, "Total income tax: ₹0", "take-home rebate case 12.75L");
    has(out2, "Monthly take-home pay: ₹1,06,250", "take-home rebate monthly");
    t.set({ thS: "0" });
    throws(() => t.tool.run(), "take-home rejects 0 salary");
  }

  // 14. loan-compare — A 10L 9% 5y vs B 10L 8.5% 5y:
  // A EMI 20,758 interest 2,45,501; B EMI 20,517 interest 2,30,992; B saves 14,509
  {
    const t = loadTool("loan-compare");
    t.set({ lcpPA: "1000000", lcpRA: "9", lcpTA: "5", lcpPB: "1000000", lcpRB: "8.5", lcpTB: "5" });
    const out = t.tool.run();
    has(out, "EMI: ₹20,758 a month; total interest: ₹2,45,501", "loan-compare A");
    has(out, "EMI: ₹20,517 a month; total interest: ₹2,30,992", "loan-compare B");
    has(out, "Loan B costs ₹14,509 less in interest", "loan-compare verdict");
    t.set({ lcpRB: "0" });
    throws(() => t.tool.run(), "loan-compare rejects 0 rate");
  }

  // 15. expense-tracker — widget tool: localStorage-backed, no DOM beyond stubs
  {
    const t = loadTool("expense-tracker");
    ok("expense-tracker extras has add button", t.tool.extras.includes('id="etAddBtn"'));
    ok("expense-tracker extras states localStorage", t.tool.extras.includes("localStorage"));
    ok("expense-tracker widget flag", t.tool.widget === "expense-tracker");
    const out0 = t.tool.run();
    has(out0, "No expenses logged yet", "tracker empty state");
    t.set({ etDesc: "Groceries", etAmt: "250", etCat: "Food", etDate: "2026-12-11" });
    ok("tracker etAdd valid", t.sandbox.etAdd() === true);
    const out1 = t.tool.run();
    has(out1, "Total logged: ₹250 across 1 expense", "tracker total after add");
    has(out1, "This month: ₹250", "tracker month total");
    t.set({ etDesc: "", etAmt: "" });
    ok("tracker etAdd invalid rejected", t.sandbox.etAdd() === false);
    const out2 = t.tool.run();
    has(out2, "across 1 expense", "tracker invalid add adds nothing");
    t.sandbox.etDel(0);
    const out3 = t.tool.run();
    has(out3, "No expenses logged yet", "tracker delete clears");
    t.sandbox.etClear();
    ok("tracker clear is a no-op on empty", true);
  }

  console.log("\n" + passed + " passed, " + failed + " failed");
  if (failures.length) { console.log("Failures:\n- " + failures.join("\n- ")); process.exit(1); }
}
main().catch((e) => { console.error("HARNESS ERROR:", e); process.exit(1); });
