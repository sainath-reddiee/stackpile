/* VLSI Design module tests — known-value checks + E2E run() at sample defaults.
   Run: node tests/vlsi.test.mjs   (from ~/workspace/stackpile-vlsi) */
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const V = require("../assets/js/app-part-19.js");
const src = readFileSync(new URL("../assets/js/app-part-19.js", import.meta.url), "utf8");

let pass = 0, fail = 0;
function ok(cond, name, extra = "") {
  if (cond) { pass++; console.log("PASS " + name); }
  else { fail++; console.log("FAIL " + name + (extra ? " — " + extra : "")); }
}
function near(actual, expected, tol, name) {
  ok(Math.abs(actual - expected) <= tol, name, `got ${actual}, want ${expected} ±${tol}`);
}
function throws(fn, name) {
  try { fn(); ok(false, name, "did not throw"); }
  catch (e) { ok(e instanceof Error && e.message.length > 5, name, e.message); }
}

/* ---- registry shape ---- */
ok(V.tools.length === 15, "15 tools registered in DEFS");
ok(new Set(V.tools.map(t => t.id)).size === 15, "tool ids unique");
ok(V.tools.every(t => t.cat === "VLSI Design" && t.extras.includes("<label") && t.noInput === true && typeof t.run === "function"),
  "every tool: category, extras UI, noInput, run()");

/* ---- 1 STA: arrival 80+120+180+150+90=620, required 1000-60-50+20=910 ---- */
const sta = V.staPath({ periodNs: 1, tcqPs: 80, wirePs: 90, setupPs: 60, uncertaintyPs: 50, skewPs: 20,
  stages: V.parseStages("NAND2,120\nXOR2,180\nMUX2,150") });
near(sta.arrivalPs, 620, 1e-9, "STA arrival");
near(sta.requiredPs, 910, 1e-9, "STA required");
near(sta.slackPs, 290, 1e-9, "STA slack");
near(sta.maxFreqMHz, 1e6 / 710, 0.01, "STA Fmax");
ok(sta.critStage.name === "XOR2", "STA critical stage");
throws(() => V.staPath({ periodNs: 0, tcqPs: 1, wirePs: 1, setupPs: 1, uncertaintyPs: 1, skewPs: 0, stages: [{ name: "X", delayPs: 1 }] }),
  "STA rejects zero period");

/* ---- 2 setup/hold: setup (1000+30)-740-50-40=200; hold 220-30-40-40=110 ---- */
const sh = V.setupHold({ periodNs: 1, tcqMaxPs: 90, tcqMinPs: 40, combMaxPs: 650, combMinPs: 180,
  setupPs: 50, holdPs: 40, skewPs: 30, uncertaintyPs: 40 });
near(sh.setupSlackPs, 200, 1e-9, "setup slack");
near(sh.holdSlackPs, 110, 1e-9, "hold slack");
near(sh.skewMinPs, -170, 1e-9, "skew window min");
near(sh.skewMaxPs, 140, 1e-9, "skew window max");
throws(() => V.setupHold({ periodNs: 1, tcqMaxPs: 10, tcqMinPs: 99, combMaxPs: 1, combMinPs: 1, setupPs: 1, holdPs: 1, skewPs: 0, uncertaintyPs: 0 }),
  "setup/hold rejects min>max corner mix-up");

/* ---- 3 skew/jitter: unc 60+40+30=130, RSS sqrt(6100), slack 730 ---- */
const cj = V.skewJitterBudget({ periodNs: 2.5, tcqPs: 80, combPs: 1400, setupPs: 60,
  skewPs: 60, jitterPpPs: 80, dutyPs: 30, marginPs: 100 });
near(cj.uncLinearPs, 130, 1e-9, "uncertainty linear");
near(cj.uncRssPs, Math.sqrt(6100), 1e-9, "uncertainty RSS");
near(cj.slackPs, 730, 1e-9, "budget slack");
near(cj.logicBudgetPs, 2130, 1e-9, "logic budget");

/* ---- 4 CMOS: Pdyn .2*50fF*.81*500MHz=4.05uW, Pleak 1.8uW, delay .69*5k*50fF=172.5ps ---- */
const cm = V.cmosPower({ vdd: 0.9, cloadFf: 50, alpha: 0.2, freqMHz: 500, ileakUa: 2, reqKohm: 5, vt: 0.35, nodes: 100000 });
near(cm.pdynUw, 4.05, 1e-9, "CMOS dynamic power");
near(cm.pleakUw, 1.8, 1e-9, "CMOS leakage power");
near(cm.delayPs, 172.5, 1e-9, "CMOS delay");
near(cm.energyFj, 40.5, 1e-9, "CMOS energy/transition");
near(cm.crossoverMHz, 222.22, 0.01, "leakage crossover freq");
near(cm.totalMw, 585, 1e-6, "CMOS total for 100k nodes");
ok(cm.scaling[0].pdynUw < cm.scaling[2].pdynUw && cm.scaling[0].delayPs > cm.scaling[2].delayPs,
  "voltage scaling: lower V = less power, more delay");

/* ---- 5 logical effort: G=(4/3)^4, F=202.27, f=3.771, D=23.08 tau ---- */
const le = V.transistorSizing({ gate: "nand2", stages: 4, electricalEffort: 64, branching: 1, wnUnitUm: 0.2, muRatio: 2.5, tauPs: 15 });
near(le.G, Math.pow(4 / 3, 4), 1e-9, "LE path G");
near(le.fStage, 3.771, 0.001, "LE stage effort");
near(le.delayTau, 23.08, 0.01, "LE delay tau");
near(le.wnEachUm, 0.4, 1e-9, "NAND2 NMOS series width");
near(le.wpEachUm, 0.5, 1e-9, "NAND2 PMOS width");
near(le.cinRel, 0.9 / 0.7, 1e-9, "NAND2 Cin relative");

/* ---- 6 synthesis ---- */
ok(V.minimiseSop(3, [1, 3, 5, 7], []).sop === "C", "SOP sum m(1,3,5,7) = C");
ok(V.minimiseSop(3, [0, 2, 4, 6], []).sop === "C'", "SOP sum m(0,2,4,6) = C'");
ok(V.minimiseSop(4, [0, 1, 2, 4], [3, 5, 6, 7]).sop === "A'", "SOP with don't cares = A'");
const bc = V.minimiseSop(3, [3, 7], []);
ok(bc.sop === "BC" && bc.gateCount === 2 && bc.transistorCount === 6, "SOP BC gate/transistor estimate", JSON.stringify(bc));
throws(() => V.minimiseSop(3, [1], [1]), "synthesis rejects minterm/don't-care overlap");

/* ---- 7 FSM ---- */
const fsm = V.fsmEncoding({ states: 12, transitions: 28, outputs: 4 });
const byName = Object.fromEntries(fsm.rows.map(r => [r.name, r]));
ok(byName.Binary.flops === 4 && byName.Binary.illegalStates === 4, "FSM binary flops/illegal");
ok(byName["One-hot"].flops === 12 && byName["One-hot"].decodeGates === 0, "FSM one-hot");
ok(byName.Johnson.flops === 6 && byName.Gray.avgFlipsPerTransition === 1, "FSM Johnson/Gray");

/* ---- 8 lint: sample in extras is deliberately flawed ---- */
const lintTool = V.tools.find(t => t.id === "verilog-lint");
const sampleCode = lintTool.extras.match(/<textarea[^>]*>([\s\S]*?)<\/textarea>/)[1];
const lint = V.lintVerilog(sampleCode);
const rules = lint.findings.map(x => x.rule);
ok(lint.errors === 5 && lint.warnings === 1, "lint sample: 5 errors + 1 warning", JSON.stringify(rules));
for (const r of ["blocking-in-sequential", "possible-latch", "incomplete-sensitivity", "literal-overflow", "multiple-drivers"])
  ok(rules.includes(r), "lint catches " + r);
const clean = V.lintVerilog(
  "module m(input clk, input d, output reg q, output reg y);\n" +
  "always_ff @(posedge clk) q <= d;\n" +
  "always_comb begin if (d) y = 1'b1; else y = 1'b0; end\nendmodule");
ok(clean.errors === 0 && clean.warnings === 0, "lint clean code: no findings", JSON.stringify(clean.findings));
throws(() => V.lintVerilog("  "), "lint rejects empty input");

/* ---- 9 testbench ---- */
const tb = V.generateTestbench({ moduleName: "counter", clockPeriodNs: 10, clockName: "clk", resetName: "rst_n",
  resetActiveLow: true, portsText: "input clk, input rst_n, input en, input [3:0] load_val, output reg [3:0] count, output done",
  vectorsText: "1, 5\n0, 0xF" });
ok(tb.code.includes("module tb_counter;") && tb.code.includes("rst_n = 1'b0") && tb.code.includes("load_val = 4'd15")
  && tb.code.includes("TIMEOUT") && tb.vectorCount === 2, "testbench generated with reset/vectors/watchdog");
throws(() => V.generateTestbench({ moduleName: "m", clockPeriodNs: 10, clockName: "clk", resetName: "",
  portsText: "input clk, input en, output q", vectorsText: "1, 2" }), "testbench rejects wrong vector width");

/* ---- 10 FIFO: raw 12.8, margin 16, sync +3, depth 32 ---- */
const fifo = V.asyncFifoDepth({ writeMHz: 100, readMHz: 80, burst: 64, widthBits: 32, marginPct: 25, syncCycles: 2 });
near(fifo.rawDepth, 12.8, 1e-9, "FIFO raw depth");
ok(fifo.withMargin === 16 && fifo.syncAllowance === 3 && fifo.depth === 32 && fifo.pointerBits === 6,
  "FIFO margin/sync/depth/pointer", JSON.stringify(fifo));
ok(V.asyncFifoDepth({ writeMHz: 50, readMHz: 100, burst: 64, widthBits: 8, marginPct: 0, syncCycles: 2 }).depth === 4,
  "FIFO reader-faster minimum depth");

/* ---- 11 CDC MTBF (log domain) ---- */
const cdc = V.cdcMtbf({ destMHz: 500, dataMHz: 100, tauPs: 50, t0Ps: 1, stages: 2, overheadPs: 300, targetYears: 100 });
near(cdc.tresPerStagePs, 1700, 1e-9, "CDC resolution time/stage");
near(cdc.log10MtbfYears, 17.33, 0.01, "CDC log10 MTBF years");
near(cdc.tresNeededPs, 1635, 2, "CDC resolution needed for 100 yr");
ok(cdc.pass && cdc.stagesNeeded === 1, "CDC passes target");

/* ---- 12 cache/AMBA ---- */
const ca = V.cacheAmba({ cacheKB: 32, lineBytes: 64, associativity: 8, addrBits: 32, hitCycles: 1,
  missRatePct: 5, missPenaltyCycles: 40, busBits: 128, busMHz: 200, burstBeats: 16, overheadCycles: 4 });
ok(ca.sets === 64 && ca.tagBits === 20 && ca.indexBits === 6 && ca.offsetBits === 6, "cache geometry");
near(ca.amatCycles, 3, 1e-9, "AMAT");
near(ca.peakGBs, 3.2, 1e-9, "AXI peak GB/s");
near(ca.effectiveGBs, 2.56, 1e-9, "AXI effective GB/s");
throws(() => V.cacheAmba({ cacheKB: 30, lineBytes: 64, associativity: 8, addrBits: 32, hitCycles: 1,
  missRatePct: 5, missPenaltyCycles: 40, busBits: 128, busMHz: 200, burstBeats: 16, overheadCycles: 4 }),
  "cache rejects non-power-of-two sets");

/* ---- 13 DFT: 6250+2 cycles x2000 @50MHz = 0.25008 s ---- */
const dft = V.dftScan({ flops: 50000, chains: 8, shiftMHz: 50, patterns: 2000, captureCycles: 2,
  totalFaults: 1000000, detectedFaults: 985000, areaOverheadPct: 12 });
ok(dft.longestChain === 6250 && dft.totalCycles === 12504000, "DFT chain/cycles");
near(dft.testTimeSec, 0.25008, 1e-9, "DFT test time");
near(dft.coveragePct, 98.5, 1e-9, "DFT coverage");

/* ---- 14 floorplan ---- */
const fp = V.floorplan({ dieWmm: 5, dieHmm: 5, targetUtilPct: 70, layers: 8, pitchUm: 0.2,
  blocks: V.parseBlocks("CPU,0.2,2.8,2.0,2.0\nSRAM,2.6,3.0,2.2,1.8\nDSP,0.2,0.2,1.8,2.2\nIO,2.6,0.2,2.2,2.4"),
  nets: V.parseNets("cpu_sram: CPU, SRAM\nsys_bus: CPU, SRAM, DSP, IO") });
near(fp.blockAreaMm2, 17.2, 1e-9, "floorplan block area");
near(fp.utilisationPct, 68.8, 1e-9, "floorplan utilisation");
near(fp.nets[0].hpwlMm, 2.6, 1e-9, "HPWL cpu_sram");
near(fp.nets[1].hpwlMm, 5.2, 1e-9, "HPWL sys_bus");
throws(() => V.floorplan({ dieWmm: 5, dieHmm: 5, targetUtilPct: 70, layers: 8, pitchUm: 0.2,
  blocks: V.parseBlocks("A,0,0,2,2\nB,1,1,2,2"), nets: [] }), "floorplan rejects overlapping blocks");

/* ---- 15 FO4: load 32fF, Req 2k, delay 20+44.16=64.16ps ---- */
const fo4 = V.driveFo4({ drive: 4, cin1xFf: 2, fanout: 6, wireFf: 20, rUnitKohm: 8, intrinsicPs: 20, targetPs: 80 });
near(fo4.cloadFf, 32, 1e-9, "FO4 load");
near(fo4.delayPs, 64.16, 1e-9, "FO4 stage delay");
near(fo4.fo4DelayPs, 64.16, 1e-9, "FO4 reference delay");
ok(fo4.maxFanout === 11, "FO4 max fanout");
near(fo4.driveNeeded, 2.944, 0.001, "FO4 drive needed");

/* ---- E2E: run every tool at its extras sample defaults via a $ stub ---- */
function defaultsFromExtras(html) {
  const map = {};
  for (const m of html.matchAll(/<input[^>]*id="([^"]+)"[^>]*value="([^"]*)"/g)) map[m[1]] = m[2];
  for (const m of html.matchAll(/<textarea[^>]*id="([^"]+)"[^>]*>([\s\S]*?)<\/textarea>/g)) map[m[1]] = m[2];
  for (const m of html.matchAll(/<select[^>]*id="([^"]+)"[^>]*>([\s\S]*?)<\/select>/g)) {
    const sel = m[2].match(/<option value="([^"]*)" selected/) || m[2].match(/<option value="([^"]*)"/);
    map[m[1]] = sel[1];
  }
  return map;
}
const expectedInOutput = {
  "sta-timing-slack": "slack = required - arrival = 910 - 620 = +290 ps",
  "setup-hold-checker": "Skew window satisfying both: -170 ps <= skew <= 140 ps",
  "clock-skew-jitter-budget": "Total uncertainty: linear",
  "cmos-delay-power": "4.050 uW",
  "transistor-sizing-logical-effort": "Stage effort",
  "logic-synthesis-minimiser": "Minimised SOP:  F = C",
  "fsm-encoding-compare": "One-hot | 12",
  "verilog-lint": "5 error(s), 1 warning(s)",
  "testbench-generator": "module tb_counter;",
  "async-fifo-depth": "DEPTH = 32 words",
  "cdc-synchroniser-mtbf": "meets the 100-year target",
  "cache-amba-bandwidth": "Effective bandwidth = 2.56 GB/s",
  "dft-scan-chain": "98.50%",
  "floorplan-area-wirelength": "utilisation 68.8%",
  "standard-cell-drive-fo4": "64.2 ps"
};
for (const tool of V.tools) {
  const values = defaultsFromExtras(tool.extras);
  const sandbox = { console, module: { exports: {} },
    $: id => (id in values ? { value: values[id] } : null) };
  sandbox.self = sandbox; sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(src, sandbox);
  const def = sandbox.__VLSI.tools.find(t => t.id === tool.id);
  let out = "", err = null;
  try { out = def.run(); } catch (e) { err = e; }
  ok(!err && out.includes(expectedInOutput[tool.id]) && out.includes("not sign-off"),
    "E2E sample run: " + tool.id, err ? err.message : out.slice(0, 200));
}

/* ---- registry integration simulation (app-part-18 pattern) ---- */
{
  const PENDING = {}, LAZY = {};
  const sandbox = { console, module: { exports: {} }, TOOLS: [], CATCOLORS: {}, CATGLYPHS: {}, CATORDER: ["Developer"] };
  sandbox.__lazyFill = (id, full) => { if (LAZY[id]) Object.assign(LAZY[id], full); else PENDING[id] = full; };
  sandbox.__lt = (path, meta, keys) => {
    LAZY[meta.id] = meta;
    if (PENDING[meta.id]) { const f = PENDING[meta.id]; delete PENDING[meta.id];
      for (const k of keys) if (!(k in meta)) meta[k] = f[k]; }
    meta._path = path; return meta;
  };
  sandbox.self = sandbox; sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(src, sandbox);
  ok(sandbox.TOOLS.length === 15, "registry: 15 stubs pushed via __lt");
  ok(sandbox.TOOLS.every(t => t.cat === "VLSI Design" && t._path === "vlsi-design/" + t.id
    && typeof t.run === "function" && t.extras.includes("<label")),
    "registry: stubs pre-filled by __lazyFill (no lazy fetch needed)");
  ok(sandbox.CATCOLORS["VLSI Design"] && sandbox.CATGLYPHS["VLSI Design"] === "VL"
    && sandbox.CATORDER.includes("VLSI Design"), "registry: category colour/glyph/order patched");
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
