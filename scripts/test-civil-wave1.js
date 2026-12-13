/* Civil Wave 1 worked-example tests (13 Dec 2026).
   Run: node scripts/test-civil-wave1.js
   Each case sets the tool fields to the worked example in its guide and
   asserts the headline numbers. Numbers were hand-computed from the
   stated formulas (dry factor 1.54, mortar dry factor 1.30, D2/162.2,
   IS 456 Ld) - if a formula changes, update guide + test together. */
"use strict";
const fs = require("fs");
const path = require("path");
const assert = require("assert");

const ROOT = path.join(__dirname, "..");
const tools = {};
global.__lazyFill = (id, t) => { tools[id] = t; };
let defaults = {};
global.$ = (id) => ({ value: defaults[id] });

const dir = path.join(ROOT, "assets", "tools", "civil-construction");
for (const file of fs.readdirSync(dir).sort()) {
  eval(fs.readFileSync(path.join(dir, file), "utf8"));
}
assert.strictEqual(Object.keys(tools).length, 15, "15 civil tools");

function run(id, overrides) {
  const t = tools[id];
  assert.ok(t, id + " registered");
  assert.strictEqual(t.cat, "Civil & Construction", id + " category");
  defaults = {};
  for (const m of t.extras.matchAll(/id="([^"]+)" value="([^"]*)"/g)) defaults[m[1]] = m[2];
  for (const m of t.extras.matchAll(/<select id="([^"]+)">([\s\S]*?)<\/select>/g)) {
    const sel = m[2].match(/<option value="([^"]+)" selected/);
    defaults[m[1]] = sel ? sel[1] : m[2].match(/value="([^"]+)"/)[1];
  }
  Object.assign(defaults, overrides || {});
  const out = t.run();
  assert.ok(out.includes("Preliminary estimation only"), id + " disclaimer");
  return out;
}
function has(id, out, needle) {
  assert.ok(out.includes(needle), id + " expected: " + needle + "\n---\n" + out);
}

/* Estimation 8 */
let out = run("civil-concrete-quantity", { ccWaste: "0" });
has("concrete", out, "CEMENT: 120.96 bags"); has("concrete", out, "SAND: 6.300 m3");
has("concrete", out, "AGGREGATE: 12.600 m3");
out = run("civil-brick-masonry", { bmWaste: "0" });
has("brick", out, "BRICKS: 3,450 nos"); has("brick", out, "CEMENT: 8.51 bags"); has("brick", out, "SAND: 1.772 m3");
out = run("civil-plaster-quantity", { plL: "20", plH: "5", plWaste: "0" });
has("plaster", out, "CEMENT: 6.42 bags"); has("plaster", out, "SAND: 1.337 m3");
out = run("civil-tiles-flooring", {});
has("tiles", out, "TILES TO ORDER: 62 nos = 16 box(es)");
out = run("civil-paint-quantity", {});
has("paint", out, "PAINT: 18.00 litres");
out = run("civil-excavation", {});
has("excavation", out, "BANK VOLUME: 75.00 m3"); has("excavation", out, "LOOSE VOLUME to cart/stack: 93.75 m3");
has("excavation", out, "TRUCK LOADS: 16");
out = run("civil-pcc-quantity", { pcWaste: "0" });
has("pcc", out, "CEMENT: 44.35 bags"); has("pcc", out, "AGGREGATE: 9.240 m3");
out = run("civil-house-cost", { hcRate: "2000" });
has("house", out, "BASE ESTIMATE: Rs 20,00,000"); has("house", out, "Rs 21,00,000");
out = run("civil-house-cost", { hcRate: "0" });
has("house-norate", out, "no default rate");

/* Steel 4 */
out = run("civil-rebar-weight", { rwN: "1", rwWaste: "0" });
has("rebar", out, "0.888 kg/m"); has("rebar", out, "10.65 kg");
out = run("civil-cutting-length", {});
has("cutting", out, "CUTTING LENGTH: 5,118 mm");
out = run("civil-stirrup-length", {});
has("stirrup", out, "CUTTING LENGTH: 1,288 mm");
out = run("civil-lap-development", {});
has("lap", out, "DEVELOPMENT LENGTH Ld: 680 mm");
out = run("civil-lap-development", { ldType: "direct" });
has("lap-direct", out, "1,359 mm");

/* Plot / survey 3 */
out = run("civil-plot-area", {});
has("plot", out, "1,200.0 sq ft"); has("plot", out, "111.48 sq m"); has("plot", out, "2.755 cent");
out = run("civil-plot-area", { paShape: "quad", paL: "30", paW: "40", paC: "30", paD: "40", paDiag: "50" });
has("plot-quad", out, "1,200.0 sq ft");
out = run("civil-land-unit-converter", {});
has("land", out, "Sq ft: 43,560.0000"); has("land", out, "Cent: 100.0000"); has("land", out, "Guntha: 40.0000");
out = run("civil-slope-gradient", {});
has("slope", out, "GRADIENT: 5.00% = 1 in 20.00"); has("slope", out, "ANGLE: 2.86 degrees");

/* BOQ pipeline */
const civil = require(path.join(ROOT, "assets", "js", "preset-civil-wave1.js"));
assert.strictEqual(civil.PRESETS.length, 1);
assert.strictEqual(civil.PRESETS[0].id, "civil-boq-estimate");
const boq = civil.computeBoq(civil.parseCSV(civil.SAMPLE_CSV));
assert.strictEqual(boq.items.length, 6);
assert.strictEqual(boq.items[0].qty, 15);          /* slab m3 */
assert.strictEqual(boq.items[0].amount, 97500);    /* 15 x 6500 */
assert.strictEqual(boq.items[1].rate, null);       /* brick rate blank stays blank */
assert.strictEqual(boq.unpriced, 1);
assert.strictEqual(boq.subtotal, 237450);          /* 97500+21000+24000+33750+61200 */
assert.ok(civil.boqCsv(boq).includes("SUBTOTAL (priced items only)"));
assert.ok(civil.estimateMd(boq, "sample.csv").includes("no rate"));
assert.throws(() => civil.computeBoq([["a", "b"], ["x", "y"]]), /item and type/);

(async () => {
  const chains = civil.stepChains({ readTable: async () => ({ rows: civil.parseCSV(civil.SAMPLE_CSV), sheet: null }),
    boqXlsx: async () => null, makeZip: null });
  let cur = { files: [{ name: "dims.csv" }] };
  for (const step of chains["civil-boq-estimate"]) cur = await step(cur);
  assert.ok(cur.downloads.length >= 3, "BOQ pack downloads");
  console.log("civil-wave1: 15 tools + BOQ pipeline worked examples PASS");
})().catch((e) => { console.error(e); process.exit(1); });
