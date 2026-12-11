/* Batch M1 (Money) test harness.
   Usage: node scripts/test-money-m1.js
   Loads each money tool file in a vm sandbox with stubs for $ and __lazyFill,
   sets input values, calls run(), and checks the output against expectations
   computed by hand (see the derivations in the comments). An empty/invalid
   input case per tool must throw a clear Error. Exit 1 on any failure. */
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..");

const TOOLS = [
  { id: "income-tax", file: "money/income-tax.js",
    set: { itSalary: "1500000", itDed: "150000", itAge: "u60" },
    // New: taxable 14,25,000; slab 20,000+40,000+33,750=93,750; cess 3,750; total 97,500.
    // Old: taxable 13,00,000; slab 12,500+1,00,000+90,000=2,02,500; cess 8,100; total 2,10,600.
    expect: ["Rs 97,500", "Rs 2,10,600", "New regime saves Rs 1,13,100"],
    alt: { set: { itSalary: "1275000", itDed: "0", itAge: "u60" },
           expect: ["Rs 12,00,000", "TOTAL TAX:        Rs 0"] },
    bad: { itSalary: "" }, badMsg: "salary" },
  { id: "rd-calc", file: "money/rd-calc.js",
    set: { rdM: "5000", rdY: "5", rdR: "6.7" },
    // 5000 x ((1.01675^20 - 1) / (1 - 1.01675^(-1/3))) = 356,829; invested 300,000.
    expect: ["Rs 3,56,829", "Rs 3,00,000", "Rs 56,829"],
    bad: { rdM: "0" }, badMsg: "monthly deposit" },
  { id: "scss-calc", file: "money/scss-calc.js",
    set: { scP: "1500000", scR: "8.2" },
    // Quarterly 15,00,000 x 0.082 / 4 = 30,750; 5-year total 6,15,000; back 21,15,000.
    expect: ["Rs 30,750", "Rs 6,15,000", "Rs 21,15,000"],
    bad: { scP: "3000001" }, badMsg: "30 lakh" },
  { id: "mis-calc", file: "money/mis-calc.js",
    set: { miP: "900000", miR: "7.4" },
    // Monthly 9,00,000 x 0.074 / 12 = 5,550; 5-year total 3,33,000; back 12,33,000.
    expect: ["Rs 5,550", "Rs 3,33,000", "Rs 12,33,000"],
    bad: { miP: "0" }, badMsg: "deposit amount" },
  { id: "nsc-calc", file: "money/nsc-calc.js",
    set: { nsP: "100000", nsR: "7.7" },
    // 1,00,000 x 1.077^5 = 1,44,903 (1.077^5 = 1.449033); interest 44,903.
    expect: ["Rs 1,44,903", "Rs 44,903"],
    bad: { nsP: "" }, badMsg: "investment amount" },
  { id: "kvp-calc", file: "money/kvp-calc.js",
    set: { kvP: "100000", kvM: "115", kvR: "7.5" },
    // 1,00,000 x 1.075^(115/12) = 1,99,985 (doubling: ln2/ln1.075 = 115.0 months).
    expect: ["Rs 1,99,985", "115.0 months"],
    bad: { kvM: "0" }, badMsg: "months held" },
  { id: "ssy-calc", file: "money/ssy-calc.js",
    set: { ssA: "150000", ssR: "8.2" },
    // Annuity-due 15y at 8.2%: 44,75,989; grown 6 more years: 71,82,119; invested 22,50,000.
    expect: ["Rs 71,82,119", "Rs 22,50,000", "Rs 44,75,989"],
    bad: { ssA: "150001" }, badMsg: "1,50,000" },
  { id: "epf-calc", file: "money/epf-calc.js",
    set: { epB: "50000", epY: "20", epC: "500000", epR: "8.25" },
    // Monthly deposit 15.67% of 50,000 = 7,835; 240 months at 0.0825/12, plus 5,00,000
    // grown the same way: corpus 73,82,582; contributed 23,80,400.
    expect: ["Rs 7,835", "Rs 73,82,582", "Rs 23,80,400"],
    bad: { epB: "0" }, badMsg: "basic plus DA" },
  { id: "nps-calc", file: "money/nps-calc.js",
    set: { npM: "10000", npY: "25", npR: "10", npL: "60", npA: "6" },
    // 300 months at 0.10/12: corpus 1,33,78,903; lump 60% 80,27,342; annuity 53,51,561;
    // pension 53,51,561 x 0.06 / 12 = 26,758.
    expect: ["Rs 1,33,78,903", "Rs 80,27,342", "Rs 26,758"],
    bad: { npM: "0" }, badMsg: "monthly contribution" },
  { id: "gratuity-calc", file: "money/gratuity-calc.js",
    set: { grB: "80000", grY: "20", grS: "pvt" },
    // 80,000 x 15 x 20 / 26 = 9,23,077; under the 20 lakh cap, fully tax-free.
    expect: ["Rs 9,23,077", "Tax-free:          Rs 9,23,077"],
    bad: { grY: "0" }, badMsg: "years of service" },
  { id: "hra-calc", file: "money/hra-calc.js",
    set: { hrB: "600000", hrH: "240000", hrR: "180000", hrC: "metro" },
    // Least of 2,40,000; 1,80,000-60,000=1,20,000; 50% of 6,00,000=3,00,000 -> 1,20,000.
    expect: ["Rs 1,20,000", "TAXABLE HRA:            Rs 1,20,000"],
    bad: { hrB: "0" }, badMsg: "basic plus DA" },
  { id: "leave-encashment", file: "money/leave-encashment.js",
    set: { leS: "100000", leD: "240", leY: "20", leA: "800000" },
    // Least of 8,00,000; 25,00,000; 10,00,000; 240/30 x 1,00,000 = 8,00,000 -> exempt 8,00,000.
    expect: ["Rs 8,00,000", "TAXABLE AMOUNT:       Rs 0"],
    bad: { leA: "0" }, badMsg: "leave encashment amount" },
];

let passed = 0, failed = 0;
function check(id, label, ok, detail) {
  if (ok) { passed++; console.log("  PASS " + id + " " + label); }
  else { failed++; console.log("  FAIL " + id + " " + label + (detail ? " -- " + detail : "")); }
}

for (const t of TOOLS) {
  const values = {};
  const store = {};
  const sandbox = {
    console,
    $: (id) => ({ get value() { return values[id] === undefined ? "" : values[id]; } }),
    __lazyFill: (id, full) => { store[id] = full; },
  };
  vm.createContext(sandbox);
  const src = fs.readFileSync(path.join(ROOT, "assets", "tools", t.file), "utf8");
  try { vm.runInContext(src, sandbox, { filename: t.file }); }
  catch (e) { check(t.id, "loads", false, e.message); continue; }
  const tool = store[t.id];
  if (!tool || typeof tool.run !== "function") { check(t.id, "registers run()", false, "no run"); continue; }
  check(t.id, "loads", true);

  // default case
  Object.assign(values, t.set);
  let out;
  try { out = tool.run(); }
  catch (e) { check(t.id, "default run", false, "threw: " + e.message); continue; }
  for (const frag of t.expect) check(t.id, "default contains " + JSON.stringify(frag), out.includes(frag), "output was:\n" + out);
  // every tool must stamp a verify-before-acting line
  check(t.id, "rate-verify line", /verify/i.test(out) && /rate/i.test(out), "no rate stamp");

  // alternate case (income-tax rebate boundary only)
  if (t.alt) {
    Object.assign(values, t.alt.set);
    try { out = tool.run(); }
    catch (e) { check(t.id, "alt run", false, "threw: " + e.message); continue; }
    for (const frag of t.alt.expect) check(t.id, "alt contains " + JSON.stringify(frag), out.includes(frag), "output was:\n" + out);
  }

  // invalid input must throw a clear error, not crash
  Object.assign(values, t.set, t.bad);
  let threw = null;
  try { tool.run(); } catch (e) { threw = e; }
  // Note: errors are created inside the vm realm, so instanceof Error is false
  // across realms; check the message shape instead.
  check(t.id, "invalid input throws", !!threw && typeof threw.message === "string" && threw.message.length > 5,
    threw ? "message: " + threw.message : "did not throw");
  if (threw) check(t.id, "error names the problem", threw.message.toLowerCase().includes(t.badMsg.toLowerCase()),
    "message: " + threw.message + " (expected to mention " + t.badMsg + ")");
}

console.log("\n" + passed + " checks passed, " + failed + " failed, across " + TOOLS.length + " tools");
process.exit(failed ? 1 : 0);
