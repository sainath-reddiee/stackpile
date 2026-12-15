/* Stackpile VLSI Design category (13 Dec 2026).
   Integration: load before app-part-17 (init), like app-part-18.js.
   Self-contained single file: each full tool is handed to __lazyFill first
   (it parks in PENDING), then registered with __lt("vlsi-design/<id>", ...)
   which applies the pending definition immediately — so no lazy fetch of
   assets/tools/vlsi-design/*.js is needed. If __lt is absent but TOOLS
   exists, the full definitions are pushed directly. In Node, nothing is
   registered and the pure calculators are exported for tests.
   Cream brand: existing shell classes only (.row, label.f, .mono), no
   inline styles, no async/minified/font perf tricks.
   Every tool: worked sample defaults, step-by-step output, validation,
   and a limits/disclaimer footer. Estimates for learning and first-pass
   design only — sign-off needs your PDK/library data and EDA tools. */
"use strict";
(function (root) {

/* ---------- shared helpers ---------- */
function needNum(v, name, min, max) {
  v = Number(v);
  if (!isFinite(v)) throw new Error(name + " must be a number.");
  if (min !== undefined && !(v > min)) throw new Error(name + " must be above " + min + ".");
  if (max !== undefined && v > max) throw new Error(name + " must be at most " + max + ".");
  return v;
}
function needInt(v, name, min, max) {
  v = needNum(v, name);
  if (Math.floor(v) !== v) throw new Error(name + " must be a whole number.");
  if (min !== undefined && v < min) throw new Error(name + " must be at least " + min + ".");
  if (max !== undefined && v > max) throw new Error(name + " must be at most " + max + ".");
  return v;
}
function f(x, d) { return Number(x).toFixed(d === undefined ? 2 : d); }
function trimNum(x, d) { var s = f(x, d === undefined ? 3 : d); return s.replace(/\.?0+$/, ""); }
function ceilPow2(x) { var p = 1; while (p < x) p *= 2; return p; }
function log2ceil(x) { var n = 0, p = 1; while (p < x) { p *= 2; n++; } return n; }
function gv(id) {
  var e = null;
  if (typeof $ !== "undefined") { try { e = $(id); } catch (err) { e = null; } }
  if (!e && typeof document !== "undefined") e = document.getElementById(id);
  if (!e) throw new Error("Input " + id + " is missing from the page.");
  return e.value;
}
function gn(id) { return parseFloat(gv(id)); }
function gi(id) { return parseInt(gv(id), 10); }
var DISCLAIMER = "Limits: first-pass estimate from the model and numbers shown — not sign-off. " +
  "Real results depend on your PDK, standard-cell library, corners (PVT), extracted parasitics and EDA tool settings. " +
  "Verify in your STA/synthesis/place-and-route flow before committing silicon or an FPGA bitstream.";
function footer(lines) { lines.push("", DISCLAIMER); return lines.join("\n"); }

/* ---------- 1. STA timing slack path analyser ---------- */
function staPath(o) {
  var periodPs = needNum(o.periodNs, "Clock period (ns)", 0) * 1000;
  var tcq = needNum(o.tcqPs, "Clock-to-Q (ps)", -1);
  var wire = needNum(o.wirePs, "Wire delay (ps)", -1);
  var setup = needNum(o.setupPs, "Setup time (ps)", -1);
  var unc = needNum(o.uncertaintyPs, "Clock uncertainty (ps)", -1);
  var skew = needNum(o.skewPs, "Skew (ps, capture minus launch)");
  var stages = o.stages;
  if (!stages || !stages.length) throw new Error("Add at least one path stage, e.g. NAND2,120 (name, delay ps).");
  var comb = 0, crit = null;
  stages.forEach(function (s) {
    var d = needNum(s.delayPs, "Delay of stage '" + s.name + "' (ps)", -1);
    comb += d; if (!crit || d > crit.delayPs) crit = { name: s.name, delayPs: d };
  });
  var arrival = tcq + comb + wire;
  var required = periodPs - setup - unc + skew;
  var slack = required - arrival;
  var minPeriodPs = arrival + setup + unc - skew;
  return { periodPs: periodPs, combPs: comb, arrivalPs: arrival, requiredPs: required,
    slackPs: slack, pass: slack >= 0, minPeriodPs: minPeriodPs,
    maxFreqMHz: 1e6 / minPeriodPs, critStage: crit,
    critSharePct: comb > 0 ? crit.delayPs / comb * 100 : 0,
    slackPctPeriod: slack / periodPs * 100,
    fixPs: slack < 0 ? -slack : 0 };
}
function parseStages(text) {
  var out = [];
  String(text).split(/\r?\n/).forEach(function (raw) {
    var l = raw.trim(); if (!l || l[0] === "#") return;
    var p = l.split(/[,\t;]/).map(function (x) { return x.trim(); });
    if (p.length < 2 || !(Number(p[p.length - 1]) >= 0))
      throw new Error("Stage row '" + l + "' must be name,delay_ps e.g. XOR2,180.");
    out.push({ name: p.slice(0, -1).join(" "), delayPs: Number(p[p.length - 1]) });
  });
  return out;
}

/* ---------- 2. Setup / hold checker ---------- */
function setupHold(o) {
  var T = needNum(o.periodNs, "Clock period (ns)", 0) * 1000;
  var tcqMax = needNum(o.tcqMaxPs, "Max clock-to-Q (ps)", -1);
  var tcqMin = needNum(o.tcqMinPs, "Min clock-to-Q (ps)", -1);
  var combMax = needNum(o.combMaxPs, "Max combinational delay (ps)", -1);
  var combMin = needNum(o.combMinPs, "Min combinational delay (ps)", -1);
  var setup = needNum(o.setupPs, "Setup time (ps)", -1);
  var hold = needNum(o.holdPs, "Hold time (ps)", -1);
  var skew = needNum(o.skewPs, "Skew (ps, capture minus launch)");
  var unc = needNum(o.uncertaintyPs, "Uncertainty (ps)", -1);
  if (tcqMin > tcqMax) throw new Error("Min clock-to-Q cannot exceed max clock-to-Q — check corners (min = fast corner, max = slow corner).");
  if (combMin > combMax) throw new Error("Min combinational delay cannot exceed max — min is the contamination (fast-corner) delay.");
  var setupSlack = (T + skew) - (tcqMax + combMax) - setup - unc;
  var holdSlack = (tcqMin + combMin) - skew - hold - unc;
  return { setupSlackPs: setupSlack, holdSlackPs: holdSlack,
    setupPass: setupSlack >= 0, holdPass: holdSlack >= 0,
    minPeriodPs: tcqMax + combMax + setup + unc - skew,
    maxFreqMHz: 1e6 / (tcqMax + combMax + setup + unc - skew),
    /* skew window that satisfies both: hold needs skew <= arrivalMin-hold-unc,
       setup needs skew >= arrivalMax+setup+unc-T */
    skewMinPs: tcqMax + combMax + setup + unc - T,
    skewMaxPs: tcqMin + combMin - hold - unc,
    holdFixPs: holdSlack < 0 ? -holdSlack : 0,
    setupFixPs: setupSlack < 0 ? -setupSlack : 0 };
}

/* ---------- 3. Clock skew / jitter budget ---------- */
function skewJitterBudget(o) {
  var T = needNum(o.periodNs, "Clock period (ns)", 0) * 1000;
  var tcq = needNum(o.tcqPs, "Clock-to-Q (ps)", -1);
  var comb = needNum(o.combPs, "Combinational delay (ps)", -1);
  var setup = needNum(o.setupPs, "Setup time (ps)", -1);
  var skew = Math.abs(needNum(o.skewPs, "Skew magnitude (ps)"));
  var jitterPp = needNum(o.jitterPpPs, "Peak-to-peak jitter (ps)", -1);
  var duty = needNum(o.dutyPs, "Duty-cycle distortion (ps)", -1);
  var margin = needNum(o.marginPs, "Design margin (ps)", -1);
  var jitterOneSided = jitterPp / 2;
  var uncLinear = skew + jitterOneSided + duty;
  var uncRss = Math.sqrt(skew * skew + jitterOneSided * jitterOneSided + duty * duty);
  var used = tcq + comb + setup + uncLinear + margin;
  var slack = T - used;
  var rows = [["Clock-to-Q", tcq], ["Combinational logic", comb], ["Setup time", setup],
    ["Skew (systematic)", skew], ["Jitter, one-sided (pk-pk/2)", jitterOneSided],
    ["Duty-cycle distortion", duty], ["Design margin", margin]]
    .map(function (r) { return { name: r[0], ps: r[1], pct: r[1] / T * 100 }; });
  return { periodPs: T, rows: rows, uncLinearPs: uncLinear, uncRssPs: uncRss,
    uncPctPeriod: uncLinear / T * 100, usedPs: used, slackPs: slack, pass: slack >= 0,
    logicBudgetPs: T - tcq - setup - uncLinear - margin,
    maxFreqMHz: 1e6 / used, freqMHz: 1e6 / T };
}

/* ---------- 4. CMOS delay / power / leakage ---------- */
function cmosPower(o) {
  var V = needNum(o.vdd, "Vdd (V)", 0);
  var C = needNum(o.cloadFf, "Load capacitance (fF)", 0) * 1e-15;
  var alpha = needNum(o.alpha, "Activity factor");
  if (!(alpha > 0 && alpha <= 1)) throw new Error("Activity factor must be above 0 and at most 1 (0.1-0.3 is typical for logic).");
  var freq = needNum(o.freqMHz, "Frequency (MHz)", 0) * 1e6;
  var ileak = needNum(o.ileakUa, "Leakage current (uA)", -1) * 1e-6;
  var req = needNum(o.reqKohm, "Equivalent resistance (kohm)", 0) * 1e3;
  var vt = needNum(o.vt, "Threshold voltage Vt (V)", -1);
  if (vt >= V) throw new Error("Vt must be below Vdd for this alpha-power delay model.");
  var nodes = needInt(o.nodes, "Number of such nodes", 1);
  var pdyn = alpha * C * V * V * freq;
  var pleak = V * ileak;
  var delayPs = 0.69 * req * C * 1e12;
  var eTransJ = C * V * V;
  function scaled(vScale) {
    var v2 = V * vScale, a = 1.3; /* alpha-power law exponent, stated assumption */
    var dScale = (v2 / Math.pow(v2 - vt, a)) / (V / Math.pow(V - vt, a));
    return { vdd: v2, pdynUw: pdyn * vScale * vScale * 1e6, delayPs: delayPs * dScale,
      freqMHz: o.freqMHz / dScale };
  }
  return { pdynUw: pdyn * 1e6, pleakUw: pleak * 1e6, ptotalUw: (pdyn + pleak) * 1e6,
    leakSharePct: (pdyn + pleak) > 0 ? pleak / (pdyn + pleak) * 100 : 0,
    delayPs: delayPs, energyFj: eTransJ * 1e15,
    pdpFj: (pdyn + pleak) * delayPs * 1e-12 * 1e15,
    totalMw: (pdyn + pleak) * nodes * 1e3,
    crossoverMHz: alpha * C * V * V > 0 ? pleak / (alpha * C * V * V) / 1e6 : 0,
    scaling: [0.8, 0.9, 1.0, 1.1].map(scaled) };
}

/* ---------- 5. Transistor sizing + logical effort ---------- */
var GATE_LE = { /* g = logical effort, p = parasitic delay (in tau), series/parallel stack counts */
  inv:  { label: "Inverter", g: 1,     p: 1, nSeries: 1, pSeries: 1 },
  nand2:{ label: "NAND2",    g: 4 / 3, p: 2, nSeries: 2, pSeries: 1 },
  nand3:{ label: "NAND3",    g: 5 / 3, p: 3, nSeries: 3, pSeries: 1 },
  nor2: { label: "NOR2",     g: 5 / 3, p: 2, nSeries: 1, pSeries: 2 },
  nor3: { label: "NOR3",     g: 7 / 3, p: 3, nSeries: 1, pSeries: 3 },
  xor2: { label: "XOR2 (approx, compound)", g: 4, p: 4, nSeries: 2, pSeries: 2 }
};
function transistorSizing(o) {
  var gate = GATE_LE[o.gate];
  if (!gate) throw new Error("Gate must be one of: " + Object.keys(GATE_LE).join(", ") + ".");
  var N = needInt(o.stages, "Path stages", 1, 32);
  var H = needNum(o.electricalEffort, "Electrical effort H = Cout/Cin", 0);
  var B = needNum(o.branching, "Branching effort B", 0);
  var wnUnit = needNum(o.wnUnitUm, "Unit NMOS width (um)", 0);
  var mu = needNum(o.muRatio, "Mobility ratio mu_n/mu_p", 0);
  var tauPs = needNum(o.tauPs, "tau, unit-inverter delay constant (ps)", 0);
  var G = Math.pow(gate.g, N), F = G * B * H;
  var fStage = Math.pow(F, 1 / N);
  var delayTau = N * fStage + N * gate.p;
  var nOpt = Math.max(1, Math.round(Math.log(F) / Math.log(3.6)));
  /* sizing: series stack of k needs k x width for same resistance;
     PMOS needs mu x width for same resistance as unit NMOS */
  var wnEach = wnUnit * gate.nSeries;
  var wpEach = wnUnit * mu * gate.pSeries;
  var cinRel = (wnEach + wpEach) / (wnUnit + wnUnit * mu); /* vs unit inverter input cap, width-proportional */
  return { gate: gate, G: G, F: F, fStage: fStage, delayTau: delayTau,
    delayPs: delayTau * tauPs, fo4Equiv: delayTau / 5, /* FO4 inv delay = 4 + p(1) = 5 tau */
    nOpt: nOpt, wnEachUm: wnEach, wpEachUm: wpEach, cinRel: cinRel,
    stageVerdict: fStage < 2 ? "under-loaded: fewer stages or smaller gates would be faster/cheaper"
      : fStage > 6 ? "over-loaded: add stages (buffering) — stage effort far above the ~3.6 optimum"
      : "near the practical optimum (stage effort roughly 3-4)" };
}

/* ---------- 6. Logic synthesis: truth table -> minimised SOP + gates ---------- */
function minimiseSop(nVars, minterms, dontCares) {
  nVars = needInt(nVars, "Variables", 2, 5);
  var names = ["A", "B", "C", "D", "E"].slice(0, nVars), max = Math.pow(2, nVars);
  function clean(list, what) {
    var seen = {}, out = [];
    (list || []).forEach(function (v) {
      v = Number(v);
      if (!isFinite(v) || Math.floor(v) !== v || v < 0 || v >= max)
        throw new Error(what + ": '" + v + "' is not a valid cell for " + nVars + " variables (0-" + (max - 1) + ").");
      if (!seen[v]) { seen[v] = 1; out.push(v); }
    });
    return out.sort(function (a, b) { return a - b; });
  }
  minterms = clean(minterms, "Minterms"); dontCares = clean(dontCares, "Don't cares");
  var overlap = minterms.filter(function (v) { return dontCares.indexOf(v) >= 0; });
  if (overlap.length) throw new Error("Cell(s) " + overlap.join(", ") + " listed as both minterm and don't care — pick one.");
  function bits(v) { var s = v.toString(2); while (s.length < nVars) s = "0" + s; return s; }
  function primesOf(required, dc) {
    var terms = required.concat(dc).map(function (v) { return { bits: bits(v), cells: [v], used: false }; });
    var primes = [];
    while (terms.length) {
      var next = [], seen = {};
      terms.forEach(function (t) { t.used = false; });
      for (var i = 0; i < terms.length; i++) for (var j = i + 1; j < terms.length; j++) {
        var x = terms[i].bits, y = terms[j].bits, diff = -1, ok = true;
        for (var b = 0; b < nVars; b++) if (x[b] !== y[b]) {
          if (diff >= 0 || x[b] === "-" || y[b] === "-") { ok = false; break; } diff = b;
        }
        if (ok && diff >= 0) {
          terms[i].used = terms[j].used = true;
          var nb = x.slice(0, diff) + "-" + x.slice(diff + 1);
          if (!seen[nb]) { seen[nb] = 1; next.push({ bits: nb, used: false,
            cells: terms[i].cells.concat(terms[j].cells).filter(function (v, k, a) { return a.indexOf(v) === k; }) }); }
        }
      }
      terms.forEach(function (t) { if (!t.used) primes.push(t); });
      terms = next;
    }
    return primes.filter(function (p) { return p.cells.some(function (c) { return required.indexOf(c) >= 0; }); });
  }
  function lits(p) { return p.bits.split("").filter(function (c) { return c !== "-"; }).length; }
  function termText(p) {
    var parts = [];
    for (var b = 0; b < nVars; b++) if (p.bits[b] !== "-") parts.push(names[b] + (p.bits[b] === "1" ? "" : "'"));
    return parts.length ? parts.join("") : "1";
  }
  function solve(required, dc) {
    if (!required.length) return { expr: "0", chosen: [], primes: [] };
    var primes = primesOf(required, dc), best = null;
    (function search(idx, chosen, covered) {
      if (required.every(function (c) { return covered[c]; })) {
        var lit = chosen.reduce(function (s, p) { return s + lits(p); }, 0);
        if (!best || chosen.length < best.length || (chosen.length === best.length && lit < best.lit))
          best = { list: chosen.slice(), length: chosen.length, lit: lit };
        return;
      }
      if (idx >= primes.length || (best && chosen.length >= best.length)) return;
      var p = primes[idx], nc = {}; Object.keys(covered).forEach(function (k) { nc[k] = 1; });
      p.cells.forEach(function (c) { nc[c] = 1; });
      chosen.push(p); search(idx + 1, chosen, nc); chosen.pop();
      search(idx + 1, chosen, covered);
    })(0, [], {});
    var expr = best.list.some(function (p) { return lits(p) === 0; }) ? "1"
      : best.list.map(termText).join(" + ");
    return { expr: expr, chosen: best.list, primes: primes };
  }
  var zeros = [];
  for (var i = 0; i < max; i++) if (minterms.indexOf(i) < 0 && dontCares.indexOf(i) < 0) zeros.push(i);
  var sop = solve(minterms, dontCares);
  var posExpr;
  if (!zeros.length) posExpr = "1";
  else if (!minterms.length && !dontCares.length) posExpr = "0";
  else {
    var comp = solve(zeros, dontCares);
    posExpr = comp.expr === "1" ? "0" : comp.chosen.map(function (p) {
      var ls = [];
      for (var b = 0; b < nVars; b++) if (p.bits[b] !== "-") ls.push(names[b] + (p.bits[b] === "1" ? "'" : ""));
      return ls.length === 1 ? ls[0] : "(" + ls.join(" + ") + ")";
    }).join(" · ");
  }
  /* NAND-NAND gate/transistor estimate for the SOP form */
  var terms = sop.chosen, complemented = {}, transistors = 0, gates = 0;
  terms.forEach(function (p) {
    for (var b = 0; b < nVars; b++) if (p.bits[b] === "0") complemented[names[b]] = 1;
    if (lits(p) > 1) { gates++; transistors += 2 * lits(p); }       /* NANDk = 2k transistors */
  });
  if (terms.length > 1) { gates++; transistors += 2 * terms.length; } /* final NAND */
  else if (terms.length === 1 && lits(terms[0]) > 1) { gates++; transistors += 2; } /* invert NAND output */
  var inverters = Object.keys(complemented).length;
  gates += inverters; transistors += 2 * inverters;
  if (sop.expr === "0" || sop.expr === "1") { gates = 0; transistors = 0; inverters = 0; }
  var literalCount = terms.reduce(function (s, p) { return s + lits(p); }, 0);
  return { names: names, minterms: minterms, dontCares: dontCares, zeros: zeros,
    sop: sop.expr, pos: posExpr,
    primeImplicants: sop.primes.map(termText),
    groups: terms.map(function (p) { return { term: termText(p),
      cells: p.cells.filter(function (c) { return minterms.indexOf(c) >= 0; }).sort(function (a, b) { return a - b; }) }; }),
    literalCount: literalCount, termCount: sop.expr === "0" ? 0 : terms.length,
    gateCount: gates, transistorCount: transistors, inverters: inverters,
    canonicalLiterals: minterms.length * nVars };
}
function parseCellList(text) {
  return String(text || "").split(/[\s,]+/).filter(Boolean).map(Number);
}

/* ---------- 7. FSM encoding comparison ---------- */
function fsmEncoding(o) {
  var N = needInt(o.states, "States", 2, 4096);
  var transitions = needInt(o.transitions, "Transitions", 1);
  var outputs = needInt(o.outputs, "Output bits", 0, 256);
  var k = Math.max(1, log2ceil(N));
  var johnsonK = Math.ceil(N / 2);
  function enc(name, flops, decodeGates, avgFlips, note) {
    var illegal = Math.pow(2, flops) - N;
    return { name: name, flops: flops, illegalStates: name === "One-hot" ? Math.pow(2, flops) - N : illegal,
      decodeGates: decodeGates, avgFlipsPerTransition: avgFlips,
      /* stated proxy: flop cost 6 units, decode gate 2, toggle 1 — relative only */
      costProxy: flops * 6 + decodeGates * 2 + avgFlips * transitions / Math.max(1, N), note: note };
  }
  var rows = [
    enc("Binary", k, N, k / 2, "Fewest flops; every state needs a k-input decode; multi-bit changes risk glitches on decoded outputs."),
    enc("Gray", k, N, 1, "One bit flips per step IF transitions follow the Gray sequence; arbitrary jumps break the benefit. Ideal for counters/FIFO pointers."),
    enc("One-hot", N, 0, 2, "No state decode (state bit IS the decode); next-state logic is wide ORs; usually fastest in FPGAs, flop-hungry in ASICs."),
    enc("Johnson", johnsonK, N, 1, "2k states from k flops, one flip per step, simple decode (2-input ANDs); suits sequencers, not arbitrary FSMs.")
  ];
  var rec = N <= 4 ? "Binary or one-hot — the difference is noise at this size; pick for readability."
    : N <= 32 ? "One-hot is the usual FPGA default and often fastest; binary if flops/area dominate (ASIC)."
    : "Binary (or Gray for counter-like flow) — one-hot flop count (" + N + ") stops paying off at this size.";
  return { states: N, transitions: transitions, outputs: outputs, binaryBits: k, rows: rows,
    recommendation: rec,
    outputLogicNote: outputs > 0 ? "Registered (Moore-style) outputs add " + outputs + " flops in every encoding and remove decode glitches from the output path." : "No output bits counted; combinational Mealy outputs would add glitch risk on multi-bit state changes." };
}

/* ---------- 8. Verilog / SystemVerilog lint ---------- */
function lintVerilog(code) {
  code = String(code || "");
  if (!code.trim()) throw new Error("Paste some Verilog/SystemVerilog first — the sample shows the kind of code it checks.");
  var lines = code.split(/\r?\n/), findings = [];
  function add(line, rule, sev, msg) { findings.push({ line: line, rule: rule, severity: sev, message: msg }); }
  var KEY = { if: 1, else: 1, case: 1, endcase: 1, begin: 1, end: 1, always: 1, always_ff: 1, always_comb: 1,
    always_latch: 1, assign: 1, module: 1, endmodule: 1, input: 1, output: 1, inout: 1, reg: 1, wire: 1, logic: 1,
    posedge: 1, negedge: 1, or: 1, default: 1, for: 1, while: 1, parameter: 1, localparam: 1, genvar: 1, integer: 1, signed: 1, unsigned: 1 };
  /* segment into blocks starting at always / assign / initial */
  var blocks = [], cur = null;
  lines.forEach(function (raw, idx) {
    var l = raw.replace(/\/\/.*$/, "");
    var m = l.match(/\b(always_ff|always_comb|always_latch|always|assign|initial)\b/);
    if (m && (m[1] !== "assign" || /^\s*assign\b/.test(l))) {
      cur = { kind: m[1], start: idx, lines: [], header: l };
      blocks.push(cur);
    }
    if (cur) cur.lines.push({ n: idx + 1, text: l });
    if (/^\s*endmodule\b/.test(l)) cur = null;
  });
  var drivers = {}; /* signal -> [block starts] */
  blocks.forEach(function (b) {
    var isSeq = b.kind === "always_ff" || /posedge|negedge/.test(b.header);
    var isComb = b.kind === "always_comb" || b.kind === "always_latch" ||
      (b.kind === "always" && !isSeq);
    var text = b.lines.map(function (x) { return x.text; }).join("\n");
    var assigned = {};
    b.lines.forEach(function (x) {
      var l = x.text, am;
      /* assignments: LHS = ... or LHS <= ... (not ==, >=, !=, for-init) */
      var re = /(?:^|;|\)|\bbegin\b|\belse\b|\bassign\b|\bwire\b|\breg\b|\blogic\b)\s*([A-Za-z_]\w*)\s*(\[[^\]]*\])?\s*(<=|=(?![=]))/g;
      while ((am = re.exec(l)) !== null) {
        if (KEY[am[1]] || /^\s*for\s*\(/.test(l)) continue;
        assigned[am[1]] = 1;
        if (isSeq && am[3] === "=")
          add(x.n, "blocking-in-sequential", "error", "'" + am[1] + "' uses blocking '=' in a clocked block — use nonblocking '<=' so all flops sample pre-edge values (simulation race otherwise).");
        if (isComb && am[3] === "<=")
          add(x.n, "nonblocking-in-combinational", "warning", "'" + am[1] + "' uses nonblocking '<=' in combinational logic — use blocking '='; '<=' here hides ordering and can infer wrong hardware in some tools.");
      }
      if (/#\s*\d/.test(l) && !/`timescale/.test(l))
        add(x.n, "delay-in-rtl", "warning", "Delay '#...' in RTL is ignored by synthesis — keep delays in the testbench, not the design.");
      var lit = l.match(/(\d+)'b([01xzXZ_]+)/);
      if (lit && lit[2].replace(/_/g, "").length > Number(lit[1]))
        add(x.n, "literal-overflow", "error", "Literal " + lit[0] + " has more digits than its " + lit[1] + "-bit size — the extra bits are silently truncated.");
      if (b.kind === "assign") {
        var sm = l.match(/assign\s+([A-Za-z_]\w*)\s*=([^;]*)/);
        if (sm && new RegExp("\\b" + sm[1] + "\\b").test(sm[2]))
          add(x.n, "combinational-loop", "error", "'assign " + sm[1] + " = ..." + sm[1] + "...' feeds itself — a combinational loop; synthesis will fail or oscillate.");
      }
    });
    Object.keys(assigned).forEach(function (s) {
      drivers[s] = drivers[s] || []; drivers[s].push(b.start + 1);
    });
    if (isComb) {
      if (/\bif\s*\(/.test(text) && !/\belse\b/.test(text) && b.kind !== "always_latch")
        add(b.start + 1, "possible-latch", "warning", "Combinational block has 'if' without 'else' — outputs not assigned on every path infer latches. Assign defaults first, then override.");
      if (/\bcase\b/.test(text) && !/\bdefault\s*:/.test(text))
        add(b.start + 1, "case-no-default", "warning", "Combinational 'case' without 'default' — uncovered encodings infer latches (and X-propagation surprises). Add a default arm.");
      /* explicit sensitivity list completeness */
      var sens = b.header.match(/always\s*@\s*\(([^)]*)\)/);
      if (sens && sens[1].trim() !== "*" && !/posedge|negedge/.test(sens[1])) {
        var listed = {};
        sens[1].split(/\bor\b|,/).forEach(function (s) { listed[s.trim()] = 1; });
        var rhs = {};
        b.lines.forEach(function (x) {
          var parts = x.text.split(/<=|=(?![=])/);
          if (parts.length > 1) (parts.slice(1).join(" ").match(/[A-Za-z_]\w*/g) || [])
            .forEach(function (w) { if (!KEY[w]) rhs[w] = 1; });
        });
        var missing = Object.keys(rhs).filter(function (w) { return !listed[w] && !assigned[w]; });
        if (missing.length)
          add(b.start + 1, "incomplete-sensitivity", "error", "Sensitivity list misses " + missing.join(", ") + " — simulation will not re-evaluate when they change, but synthesis ignores the list: sim/synth mismatch. Use always_comb or @*.");
      }
    }
    if (b.kind === "initial")
      add(b.start + 1, "initial-block", "warning", "'initial' block: fine in testbenches/FPGA BRAM init, generally not synthesizable for ASIC logic — move stimulus to the testbench.");
    if (b.kind === "always" && !isSeq && !/@/.test(b.header))
      add(b.start + 1, "always-no-sensitivity", "error", "'always' without a sensitivity list / clock is an infinite zero-time loop in simulation.");
  });
  Object.keys(drivers).forEach(function (s) {
    if (drivers[s].length > 1)
      add(drivers[s][1], "multiple-drivers", "error", "'" + s + "' is assigned in " + drivers[s].length + " blocks (lines " + drivers[s].join(", ") + ") — multiple drivers; keep one always/assign per signal.");
  });
  /* unused inputs */
  var portRe = /\binput\b\s*(?:wire|reg|logic)?\s*(?:\[[^\]]*\])?\s*([A-Za-z_]\w*)/g, pm;
  var stripped = code.replace(/\/\/.*$/gm, "");
  while ((pm = portRe.exec(stripped)) !== null) {
    var uses = (stripped.match(new RegExp("\\b" + pm[1] + "\\b", "g")) || []).length;
    if (uses <= 1) add(1, "unused-input", "info", "Input '" + pm[1] + "' is declared but never used — remove it or check for a typo in the body.");
  }
  findings.sort(function (a, b) { return a.line - b.line; });
  return { findings: findings, lineCount: lines.length,
    errors: findings.filter(function (x) { return x.severity === "error"; }).length,
    warnings: findings.filter(function (x) { return x.severity === "warning"; }).length,
    infos: findings.filter(function (x) { return x.severity === "info"; }).length,
    blockCount: blocks.length };
}

/* ---------- 9. Testbench generator ---------- */
function parsePorts(text) {
  var ports = [];
  String(text).split(",").forEach(function (raw) {
    var p = raw.trim(); if (!p) return;
    var m = p.match(/^(input|output|inout)\b\s*(?:wire|reg|logic)?\s*(?:\[\s*(\d+)\s*:\s*(\d+)\s*\])?\s*([A-Za-z_]\w*)$/);
    if (!m) throw new Error("Port '" + p + "' must look like: input clk, input [7:0] data_in, output reg [7:0] q");
    var width = m[2] !== undefined ? Math.abs(Number(m[2]) - Number(m[3])) + 1 : 1;
    ports.push({ dir: m[1], msb: m[2] !== undefined ? Number(m[2]) : null,
      lsb: m[3] !== undefined ? Number(m[3]) : null, width: width, name: m[4] });
  });
  if (!ports.length) throw new Error("List at least one port, e.g. input clk, output q.");
  var seen = {};
  ports.forEach(function (p) { if (seen[p.name]) throw new Error("Duplicate port name '" + p.name + "'."); seen[p.name] = 1; });
  return ports;
}
function generateTestbench(o) {
  var mod = String(o.moduleName || "").trim();
  if (!/^[A-Za-z_]\w*$/.test(mod)) throw new Error("Module name must be a valid Verilog identifier, e.g. fifo_sync.");
  var period = needNum(o.clockPeriodNs, "Clock period (ns)", 0);
  var ports = parsePorts(o.portsText);
  var clockName = String(o.clockName || "clk").trim();
  var resetName = String(o.resetName || "").trim();
  var resetActiveLow = !!o.resetActiveLow;
  var clk = ports.filter(function (p) { return p.name === clockName; })[0];
  if (!clk) throw new Error("Clock '" + clockName + "' is not in the port list — add 'input " + clockName + "' or fix the clock name.");
  if (resetName && !ports.some(function (p) { return p.name === resetName; }))
    throw new Error("Reset '" + resetName + "' is not in the port list — add it or clear the reset name.");
  var stimulus = ports.filter(function (p) { return p.dir === "input" && p.name !== clockName && p.name !== resetName; });
  var vectors = [];
  String(o.vectorsText || "").split(/\r?\n/).forEach(function (raw) {
    var l = raw.trim(); if (!l || l[0] === "#") return;
    var vals = l.split(/[,\s]+/).filter(Boolean);
    if (vals.length !== stimulus.length)
      throw new Error("Vector row '" + l + "' has " + vals.length + " value(s) but there are " + stimulus.length +
        " stimulus input(s): " + stimulus.map(function (p) { return p.name; }).join(", ") + ".");
    vals.forEach(function (v) {
      if (!/^(0x[0-9a-fA-F]+|0b[01]+|\d+)$/.test(v))
        throw new Error("Vector value '" + v + "' must be decimal, 0x hex or 0b binary.");
    });
    vectors.push(vals);
  });
  if (!vectors.length) throw new Error("Add at least one stimulus vector row (one value per non-clock/reset input).");
  function decl(p) {
    var range = p.width > 1 ? "[" + p.msb + ":" + p.lsb + "] " : "";
    return "  " + (p.dir === "input" ? "reg  " : "wire ") + range + p.name + ";";
  }
  function lit(v, width) {
    var n = /^0x/i.test(v) ? parseInt(v, 16) : /^0b/i.test(v) ? parseInt(v.slice(2), 2) : parseInt(v, 10);
    return width + "'d" + n;
  }
  var half = period / 2, L = [];
  L.push("`timescale 1ns/1ps", "// Testbench for " + mod + " — generated by Stackpile VLSI Design.",
    "// Stimulus is applied on the clock edge; check outputs after the edge (or move stimulus to negedge).",
    "module tb_" + mod + ";");
  ports.forEach(function (p) { L.push(decl(p)); });
  L.push("", "  " + mod + " dut (");
  ports.forEach(function (p, i) { L.push("    ." + p.name + "(" + p.name + ")" + (i < ports.length - 1 ? "," : "")); });
  L.push("  );", "",
    "  // Clock: " + trimNum(period) + " ns period (" + trimNum(1000 / period) + " MHz)",
    "  initial " + clockName + " = 1'b0;",
    "  always #" + trimNum(half) + " " + clockName + " = ~" + clockName + ";", "",
    "  initial begin",
    "    $dumpfile(\"tb_" + mod + ".vcd\");",
    "    $dumpvars(0, tb_" + mod + ");");
  stimulus.forEach(function (p) { L.push("    " + p.name + " = " + p.width + "'d0;"); });
  if (resetName) {
    L.push("    " + resetName + " = 1'b" + (resetActiveLow ? "0" : "1") + ";  // assert reset (" + (resetActiveLow ? "active-low" : "active-high") + ")",
      "    repeat (2) @(posedge " + clockName + ");",
      "    " + resetName + " = 1'b" + (resetActiveLow ? "1" : "0") + ";  // release reset");
  }
  vectors.forEach(function (vals, i) {
    L.push("    @(posedge " + clockName + ");  // vector " + (i + 1));
    stimulus.forEach(function (p, j) { L.push("    " + p.name + " = " + lit(vals[j], p.width) + ";"); });
  });
  L.push("    repeat (4) @(posedge " + clockName + ");  // flush pipeline",
    "    $display(\"TEST DONE: " + vectors.length + " vectors applied\");",
    "    $finish;", "  end", "",
    "  // Watchdog: never let a hung DUT hang the regression",
    "  initial begin",
    "    #" + Math.ceil(period * (vectors.length + 100)) + ";",
    "    $display(\"TIMEOUT\"); $finish;", "  end", "",
    "  initial $monitor($time, \" " +
      ports.map(function (p) { return p.name + "=%h"; }).join(" ") + "\", " +
      ports.map(function (p) { return p.name; }).join(", ") + ");",
    "endmodule");
  return { code: L.join("\n"), ports: ports, stimulus: stimulus.map(function (p) { return p.name; }),
    vectorCount: vectors.length, freqMHz: 1000 / period };
}

/* ---------- 10. Async FIFO depth ---------- */
function asyncFifoDepth(o) {
  var fw = needNum(o.writeMHz, "Write frequency (MHz)", 0);
  var fr = needNum(o.readMHz, "Read frequency (MHz)", 0);
  var burst = needInt(o.burst, "Burst length (words)", 1);
  var width = needInt(o.widthBits, "Data width (bits)", 1, 4096);
  var marginPct = needNum(o.marginPct, "Safety margin (%)", -1);
  var syncCycles = needInt(o.syncCycles, "Pointer synchroniser latency (read cycles)", 0, 8);
  /* During the burst (burst/fw), the reader drains burst*fr/fw words. */
  var drained = burst * fr / fw;
  var raw = fw > fr ? burst - drained : 1;
  var withMargin = Math.ceil(raw * (1 + marginPct / 100));
  /* Conservative allowance: writes that can land while the read pointer
     is still crossing back through the synchroniser (full-flag latency). */
  var syncAllowance = Math.ceil(syncCycles * fw / fr);
  var required = withMargin + syncAllowance;
  var depth = Math.max(4, ceilPow2(required));
  return { drainedDuringBurst: drained, rawDepth: raw, withMargin: withMargin,
    syncAllowance: syncAllowance, required: required, depth: depth,
    pointerBits: log2ceil(depth) + 1, memoryBits: depth * width,
    burstTimeUs: burst / fw, note: fw <= fr
      ? "Reader is as fast as the writer: burst occupancy stays near 1 word, so the minimum practical depth (plus synchroniser allowance) dominates. Still keep Gray pointers + 2-flop synchronisers."
      : "Writer outruns the reader during the burst; depth is set by what accumulates before the burst ends." };
}

/* ---------- 11. CDC synchroniser MTBF ---------- */
function cdcMtbf(o) {
  var fclk = needNum(o.destMHz, "Destination clock (MHz)", 0) * 1e6;
  var fdata = needNum(o.dataMHz, "Data transition rate (MHz)", 0) * 1e6;
  var tau = needNum(o.tauPs, "tau, resolution time constant (ps)", 0) * 1e-12;
  var t0 = needNum(o.t0Ps, "T0, metastability window constant (ps)", 0) * 1e-12;
  var stages = needInt(o.stages, "Synchroniser stages", 1, 4);
  var overheadPs = needNum(o.overheadPs, "Per-stage overhead: tCQ + setup + routing (ps)", -1);
  var targetYears = needNum(o.targetYears, "Target MTBF (years)", 0);
  var periodPs = 1e12 / fclk;
  var tresPerStagePs = periodPs - overheadPs;
  if (tresPerStagePs <= 0)
    throw new Error("Overhead (" + overheadPs + " ps) eats the whole destination period (" + f(periodPs, 0) +
      " ps) — no resolution time left. Lower the clock or the overhead.");
  var tresTotalPs = tresPerStagePs * stages;
  /* MTBF = exp(Tres/tau) / (T0 * fclk * fdata) — computed in log10 to avoid overflow */
  var log10MtbfSec = (tresTotalPs * 1e-12 / tau) / Math.LN10 - Math.log10(t0 * fclk * fdata);
  var log10Years = log10MtbfSec - Math.log10(365.25 * 24 * 3600);
  var targetSec = targetYears * 365.25 * 24 * 3600;
  var tresNeededPs = tau * Math.log(targetSec * t0 * fclk * fdata) * 1e12;
  return { periodPs: periodPs, tresPerStagePs: tresPerStagePs, tresTotalPs: tresTotalPs,
    log10MtbfYears: log10Years,
    mtbfYearsText: log10Years > 15 ? "10^" + f(log10Years, 1) + " years (astronomical — model limit, not a promise)"
      : trimNum(Math.pow(10, log10Years), 3) + " years",
    tresNeededPs: Math.max(0, tresNeededPs),
    stagesNeeded: Math.max(1, Math.ceil(Math.max(0, tresNeededPs) / tresPerStagePs)),
    pass: log10Years >= Math.log10(targetYears) };
}

/* ---------- 12. Cache geometry + AMBA/AXI bandwidth + AMAT ---------- */
function cacheAmba(o) {
  var sizeKB = needNum(o.cacheKB, "Cache size (KB)", 0);
  var lineB = needInt(o.lineBytes, "Line size (bytes)", 4, 4096);
  if ((lineB & (lineB - 1)) !== 0) throw new Error("Line size must be a power of two (16/32/64/128...).");
  var assoc = needInt(o.associativity, "Associativity (ways)", 1, 64);
  var addrBits = needInt(o.addrBits, "Address bits", 8, 64);
  var hitCycles = needNum(o.hitCycles, "Hit time (cycles)", 0);
  var missRatePct = needNum(o.missRatePct, "Miss rate (%)", -1);
  if (missRatePct > 100) throw new Error("Miss rate cannot exceed 100%.");
  var missPenalty = needNum(o.missPenaltyCycles, "Miss penalty (cycles)", 0);
  var busBits = needInt(o.busBits, "Bus data width (bits)", 8, 1024);
  var busMHz = needNum(o.busMHz, "Bus clock (MHz)", 0);
  var beats = needInt(o.burstBeats, "Burst length (beats)", 1, 256);
  var overhead = needInt(o.overheadCycles, "Overhead cycles per burst (address/handshake)", 0, 1024);
  var sizeB = sizeKB * 1024;
  var lines = sizeB / lineB;
  if (lines < assoc) throw new Error("Cache holds only " + lines + " lines — associativity cannot exceed that.");
  var sets = lines / assoc;
  if (Math.floor(sets) !== sets || (sets & (sets - 1)) !== 0)
    throw new Error("Sets = size/(line x ways) = " + sets + " is not a power of two — adjust size, line or associativity.");
  var offsetBits = log2ceil(lineB), indexBits = log2ceil(sets);
  var tagBits = addrBits - indexBits - offsetBits;
  if (tagBits <= 0) throw new Error("Tag bits would be " + tagBits + " — address width too small for this geometry.");
  var storageBits = lines * (lineB * 8 + tagBits + 2); /* + valid + dirty */
  var amat = hitCycles + missRatePct / 100 * missPenalty;
  var peakGBs = busBits / 8 * busMHz / 1000;
  var efficiency = beats / (beats + overhead);
  var burstBytes = busBits / 8 * beats;
  var burstTimeNs = (beats + overhead) / busMHz * 1000;
  return { lines: lines, sets: sets, offsetBits: offsetBits, indexBits: indexBits, tagBits: tagBits,
    storageKB: storageBits / 8 / 1024, overheadPct: (storageBits / 8 - sizeB) / sizeB * 100,
    amatCycles: amat, peakGBs: peakGBs, efficiencyPct: efficiency * 100,
    effectiveGBs: peakGBs * efficiency, burstBytes: burstBytes, burstTimeNs: burstTimeNs,
    burstsFor1MB: Math.ceil(1048576 / burstBytes),
    time1MBus: 1048576 / (peakGBs * efficiency * 1e9) * 1e6 };
}

/* ---------- 13. DFT scan chain ---------- */
function dftScan(o) {
  var flops = needInt(o.flops, "Scan flops", 1);
  var chains = needInt(o.chains, "Scan chains", 1);
  if (chains > flops) throw new Error("More chains than flops — each chain needs at least one flop.");
  var freqMHz = needNum(o.shiftMHz, "Shift frequency (MHz)", 0);
  var patterns = needInt(o.patterns, "ATPG patterns", 1);
  var capture = needInt(o.captureCycles, "Capture cycles per pattern", 1, 16);
  var totalFaults = needInt(o.totalFaults, "Total modelled faults", 1);
  var detected = needInt(o.detectedFaults, "Detected faults", 0);
  if (detected > totalFaults) throw new Error("Detected faults cannot exceed total modelled faults.");
  var areaOverheadPct = needNum(o.areaOverheadPct, "Scan-cell area overhead (%)", -1);
  var longest = Math.ceil(flops / chains), shortest = Math.floor(flops / chains);
  var cyclesPerPattern = longest + capture;
  var totalCycles = patterns * cyclesPerPattern;
  return { longestChain: longest, shortestChain: shortest,
    cyclesPerPattern: cyclesPerPattern, totalCycles: totalCycles,
    testTimeSec: totalCycles / (freqMHz * 1e6),
    dataVolumeMbit: patterns * longest * chains / 1e6,
    coveragePct: detected / totalFaults * 100,
    undetected: totalFaults - detected, areaOverheadPct: areaOverheadPct,
    singleChainTimeSec: patterns * (flops + capture) / (freqMHz * 1e6) };
}

/* ---------- 14. Floorplan area + wirelength (HPWL) ---------- */
function floorplan(o) {
  var dieW = needNum(o.dieWmm, "Die width (mm)", 0);
  var dieH = needNum(o.dieHmm, "Die height (mm)", 0);
  var targetUtil = needNum(o.targetUtilPct, "Target utilisation (%)", 0);
  if (targetUtil > 100) throw new Error("Target utilisation cannot exceed 100%.");
  var layers = needInt(o.layers, "Routing layers", 1, 32);
  var pitchUm = needNum(o.pitchUm, "Wire pitch (um)", 0);
  var blocks = o.blocks, nets = o.nets;
  if (!blocks || !blocks.length) throw new Error("Add at least one block: name,x_mm,y_mm,w_mm,h_mm.");
  var byName = {}, blockArea = 0;
  blocks.forEach(function (b) {
    if (byName[b.name]) throw new Error("Duplicate block name '" + b.name + "'.");
    needNum(b.x, "x of " + b.name); needNum(b.y, "y of " + b.name);
    needNum(b.w, "Width of " + b.name, 0); needNum(b.h, "Height of " + b.name, 0);
    if (b.x < 0 || b.y < 0 || b.x + b.w > dieW || b.y + b.h > dieH)
      throw new Error("Block '" + b.name + "' sticks out of the " + dieW + " x " + dieH + " mm die — fix its position/size.");
    byName[b.name] = b; blockArea += b.w * b.h;
  });
  /* pairwise overlap check (block counts here are small) */
  for (var i = 0; i < blocks.length; i++) for (var j = i + 1; j < blocks.length; j++) {
    var a = blocks[i], b2 = blocks[j];
    if (a.x < b2.x + b2.w && b2.x < a.x + a.w && a.y < b2.y + b2.h && b2.y < a.y + a.h)
      throw new Error("Blocks '" + a.name + "' and '" + b2.name + "' overlap — a floorplan cannot place two macros in the same silicon.");
  }
  var netRows = [], totalHpwl = 0, longest = null;
  (nets || []).forEach(function (net) {
    if (!net.pins || net.pins.length < 2) throw new Error("Net '" + net.name + "' needs at least two blocks.");
    var xs = [], ys = [];
    net.pins.forEach(function (pin) {
      var blk = byName[pin];
      if (!blk) throw new Error("Net '" + net.name + "' references unknown block '" + pin + "'.");
      xs.push(blk.x + blk.w / 2); ys.push(blk.y + blk.h / 2);
    });
    var hpwl = (Math.max.apply(null, xs) - Math.min.apply(null, xs)) +
               (Math.max.apply(null, ys) - Math.min.apply(null, ys));
    totalHpwl += hpwl;
    var row = { name: net.name, pins: net.pins, hpwlMm: hpwl };
    netRows.push(row); if (!longest || hpwl > longest.hpwlMm) longest = row;
  });
  var dieArea = dieW * dieH;
  var routingCapacityMm = layers * dieArea / (pitchUm / 1000); /* tracks x length, all layers */
  return { dieAreaMm2: dieArea, blockAreaMm2: blockArea,
    utilisationPct: blockArea / dieArea * 100,
    whitespaceMm2: dieArea - blockArea,
    coreNeededMm2: blockArea / (targetUtil / 100),
    aspectRatio: dieW / dieH, nets: netRows, totalHpwlMm: totalHpwl,
    longestNet: longest, routingCapacityMm: routingCapacityMm,
    routingDemandPct: routingCapacityMm > 0 ? totalHpwl / routingCapacityMm * 100 : 0 };
}
function parseBlocks(text) {
  var out = [];
  String(text).split(/\r?\n/).forEach(function (raw) {
    var l = raw.trim(); if (!l || l[0] === "#") return;
    var p = l.split(/[,\t;]/).map(function (x) { return x.trim(); });
    if (p.length !== 5) throw new Error("Block row '" + l + "' must be name,x_mm,y_mm,w_mm,h_mm.");
    out.push({ name: p[0], x: Number(p[1]), y: Number(p[2]), w: Number(p[3]), h: Number(p[4]) });
  });
  return out;
}
function parseNets(text) {
  var out = [];
  String(text).split(/\r?\n/).forEach(function (raw) {
    var l = raw.trim(); if (!l || l[0] === "#") return;
    var m = l.match(/^([^:]+):\s*(.+)$/);
    if (!m) throw new Error("Net row '" + l + "' must be netname: BlockA, BlockB, ...");
    out.push({ name: m[1].trim(), pins: m[2].split(/[,\s]+/).filter(Boolean) });
  });
  return out;
}

/* ---------- 15. Standard-cell drive strength / FO4 ---------- */
function driveFo4(o) {
  var drive = needNum(o.drive, "Drive strength (X)", 0);
  var cin1x = needNum(o.cin1xFf, "Input capacitance of 1X cell (fF)", 0);
  var fanout = needInt(o.fanout, "Fanout (number of 1X loads)", 0);
  var wireFf = needNum(o.wireFf, "Wire capacitance (fF)", -1);
  var rUnit = needNum(o.rUnitKohm, "Equivalent resistance of 1X cell (kohm)", 0) * 1e3;
  var intrinsic = needNum(o.intrinsicPs, "Intrinsic (parasitic) delay (ps)", -1);
  var targetPs = needNum(o.targetPs, "Target delay (ps)", 0);
  var cloadFf = fanout * cin1x + wireFf;
  var req = rUnit / drive;
  var delayPs = intrinsic + 0.69 * req * cloadFf * 1e-15 * 1e12;
  var fo4LoadFf = 4 * drive * cin1x;
  var fo4DelayPs = intrinsic + 0.69 * req * fo4LoadFf * 1e-15 * 1e12;
  var slewPs = 2.2 * req * cloadFf * 1e-15 * 1e12; /* 10-90% RC transition approx */
  /* max fanout at this drive for target: solve intrinsic + 0.69*req*(n*cin+wire) <= target */
  var budgetFf = (targetPs - intrinsic) / (0.69 * req * 1e-3); /* ps / (ohm*1e-15*1e12) = fF */
  var maxFanout = Math.floor((budgetFf - wireFf) / cin1x);
  /* drive needed for current load at target */
  var driveNeeded = (targetPs - intrinsic) > 0
    ? 0.69 * rUnit * cloadFf * 1e-3 / (targetPs - intrinsic) : Infinity;
  return { cloadFf: cloadFf, reqOhm: req, delayPs: delayPs, fo4LoadFf: fo4LoadFf,
    fo4DelayPs: fo4DelayPs, slewPs: slewPs, maxFanout: maxFanout,
    driveNeeded: driveNeeded, pass: delayPs <= targetPs,
    delayInFo4: delayPs / fo4DelayPs };
}

/* ---------- extras UI builders (shell classes only) ---------- */
function fld(id, label, value) {
  return '<div><label class="f" for="' + id + '">' + label + '</label>' +
    '<input type="number" id="' + id + '" value="' + value + '" step="any"></div>';
}
function txt(id, label, value, rows) {
  return '<div><label class="f" for="' + id + '">' + label + '</label>' +
    '<textarea id="' + id + '" rows="' + (rows || 4) + '">' + value + '</textarea></div>';
}
function sel(id, label, options) { /* options: [[value,label,selected?],...] */
  return '<div><label class="f" for="' + id + '">' + label + '</label><select id="' + id + '">' +
    options.map(function (o) {
      return '<option value="' + o[0] + '"' + (o[2] ? ' selected' : '') + '>' + o[1] + '</option>';
    }).join("") + '</select></div>';
}
function row() { return '<div class="row">' + Array.prototype.join.call(arguments, "") + '</div>'; }
function note(t) { return '<p class="mono">' + t + '</p>'; }
var CAT = "VLSI Design";

/* ---------- tool definitions ---------- */
var DEFS = [
{ id: "sta-timing-slack", cat: "VLSI Design", name: "STA Timing Slack Path Analyser",
  desc: "Static timing analysis for one register-to-register path: arrival vs required time, slack, critical stage, minimum period and maximum frequency — with skew and uncertainty handled explicitly.",
  sample: "", noInput: true,
  extras:
    row(fld("vlStaPeriod", "Clock period (ns)", 1), fld("vlStaTcq", "Launch clock-to-Q (ps)", 80),
        fld("vlStaWire", "Total wire delay (ps)", 90), fld("vlStaSetup", "Capture setup time (ps)", 60)) +
    row(fld("vlStaUnc", "Clock uncertainty (ps)", 50), fld("vlStaSkew", "Skew capture-launch (ps, + helps setup)", 20)) +
    row(txt("vlStaStages", "Path stages, one per line: name,delay_ps (from your STA report / library)", "NAND2,120\nXOR2,180\nMUX2,150", 4)) +
    note("Sample: 1 ns period (1 GHz), arrival 620 ps, required 910 ps, slack +290 ps. Skew is capture-clock minus launch-clock arrival: a late capture clock helps setup but hurts hold."),
  run: function () {
    var stages = parseStages(gv("vlStaStages"));
    var r = staPath({ periodNs: gn("vlStaPeriod"), tcqPs: gn("vlStaTcq"), wirePs: gn("vlStaWire"),
      setupPs: gn("vlStaSetup"), uncertaintyPs: gn("vlStaUnc"), skewPs: gn("vlStaSkew"), stages: stages });
    var L = ["STA path analysis — period " + f(r.periodPs, 0) + " ps (" + f(1e6 / r.periodPs, 0) + " MHz)", "", "Step 1 — arrival time (launch edge = 0):",
      "  clock-to-Q            " + f(gn("vlStaTcq"), 0) + " ps"];
    var acc = gn("vlStaTcq");
    stages.forEach(function (s) { acc += s.delayPs; L.push("  + " + s.name + " " + f(s.delayPs, 0) + " ps  -> cumulative " + f(acc, 0) + " ps"); });
    L.push("  + wire " + f(gn("vlStaWire"), 0) + " ps", "  Arrival = " + f(r.arrivalPs, 0) + " ps (combinational logic alone: " + f(r.combPs, 0) + " ps)",
      "", "Step 2 — required time at capture flop:",
      "  period " + f(r.periodPs, 0) + " - setup " + f(gn("vlStaSetup"), 0) + " - uncertainty " + f(gn("vlStaUnc"), 0) +
        " + skew " + f(gn("vlStaSkew"), 0) + " = " + f(r.requiredPs, 0) + " ps",
      "", "Step 3 — slack = required - arrival = " + f(r.requiredPs, 0) + " - " + f(r.arrivalPs, 0) + " = " +
        (r.slackPs >= 0 ? "+" : "") + f(r.slackPs, 0) + " ps (" + f(r.slackPctPeriod, 1) + "% of period)  ->  " + (r.pass ? "PASS" : "FAIL"),
      "  Critical stage: " + r.critStage.name + " (" + f(r.critStage.delayPs, 0) + " ps, " + f(r.critSharePct, 0) + "% of logic delay) — optimise this first.",
      "  Minimum period for this path: " + f(r.minPeriodPs, 0) + " ps  ->  Fmax " + f(r.maxFreqMHz, 0) + " MHz.");
    if (!r.pass) L.push("", "To close timing you must recover " + f(r.fixPs, 0) + " ps: upsize/buffer the critical stage, restructure logic (fewer levels), move flops (retiming), reduce wire by floorplan, or relax the period to at least " + f(r.minPeriodPs / 1000, 3) + " ns. Useful skew (delaying capture clock) trades directly against hold slack — check with the Setup/Hold tool.");
    else if (r.slackPctPeriod < 5) L.push("", "Passing, but under 5% of period in hand — routing, OCV derating or a slower corner can eat this. Keep margin until post-route STA.");
    return footer(L);
  } },

{ id: "setup-hold-checker", cat: "VLSI Design", name: "Setup & Hold Checker (with Skew Window)",
  desc: "Setup and hold slack from max/min (slow/fast corner) delays, minimum period, and the exact skew window that satisfies both — including how much delay to add to fix a hold violation.",
  sample: "", noInput: true,
  extras:
    row(fld("vlShPeriod", "Clock period (ns)", 1), fld("vlShTcqMax", "Clock-to-Q max, slow corner (ps)", 90),
        fld("vlShCombMax", "Combinational max (ps)", 650), fld("vlShSetup", "Setup time (ps)", 50)) +
    row(fld("vlShTcqMin", "Clock-to-Q min, fast corner (ps)", 40), fld("vlShCombMin", "Combinational min / contamination (ps)", 180),
        fld("vlShHold", "Hold time (ps)", 40), fld("vlShSkew", "Skew capture-launch (ps)", 30)) +
    row(fld("vlShUnc", "Uncertainty (ps)", 40)) +
    note("Sample: setup slack +200 ps, hold slack +110 ps at 1 GHz. Setup uses MAX delays, hold uses MIN delays — mixing them up is the classic exam and sign-off error."),
  run: function () {
    var r = setupHold({ periodNs: gn("vlShPeriod"), tcqMaxPs: gn("vlShTcqMax"), tcqMinPs: gn("vlShTcqMin"),
      combMaxPs: gn("vlShCombMax"), combMinPs: gn("vlShCombMin"), setupPs: gn("vlShSetup"),
      holdPs: gn("vlShHold"), skewPs: gn("vlShSkew"), uncertaintyPs: gn("vlShUnc") });
    var L = ["Setup / hold check", "",
      "Setup (data must arrive before capture edge):",
      "  slack = (period + skew) - (tCQmax + combMax) - setup - uncertainty = " +
        (r.setupSlackPs >= 0 ? "+" : "") + f(r.setupSlackPs, 0) + " ps -> " + (r.setupPass ? "PASS" : "FAIL"),
      "  Minimum period " + f(r.minPeriodPs, 0) + " ps -> Fmax " + f(r.maxFreqMHz, 0) + " MHz. Slowing the clock fixes setup.",
      "", "Hold (data must not change too soon after capture edge):",
      "  slack = (tCQmin + combMin) - skew - hold - uncertainty = " +
        (r.holdSlackPs >= 0 ? "+" : "") + f(r.holdSlackPs, 0) + " ps -> " + (r.holdPass ? "PASS" : "FAIL"),
      "  Hold is period-independent: slowing the clock does NOT fix hold.",
      "", "Skew window satisfying both: " + f(r.skewMinPs, 0) + " ps <= skew <= " + f(r.skewMaxPs, 0) + " ps" +
        (r.skewMinPs > r.skewMaxPs ? "  — EMPTY: no skew fixes this path; logic delay itself must change." : ".")];
    if (!r.holdPass) L.push("", "Hold fix: add at least " + f(r.holdFixPs, 0) + " ps of min-delay in the data path (delay buffers / hold-fix cells), or reduce capture-clock skew. Adding delay hurts setup slack by the same amount — recheck both.");
    if (!r.setupPass) L.push("", "Setup fix: recover " + f(r.setupFixPs, 0) + " ps of max-delay, add useful skew up to the window limit, or lengthen the period.");
    return footer(L);
  } },

{ id: "clock-skew-jitter-budget", cat: "VLSI Design", name: "Clock Skew & Jitter Budget",
  desc: "Where does your clock period actually go? Budget clock-to-Q, logic, setup, skew, jitter and duty distortion as ps and % of period, with linear vs RSS uncertainty and the logic budget left over.",
  sample: "", noInput: true,
  extras:
    row(fld("vlCjPeriod", "Clock period (ns)", 2.5), fld("vlCjTcq", "Clock-to-Q (ps)", 80),
        fld("vlCjComb", "Combinational delay (ps)", 1400), fld("vlCjSetup", "Setup time (ps)", 60)) +
    row(fld("vlCjSkew", "Skew magnitude (ps)", 60), fld("vlCjJitter", "Jitter peak-to-peak (ps)", 80),
        fld("vlCjDuty", "Duty-cycle distortion (ps)", 30), fld("vlCjMargin", "Design margin (ps)", 100)) +
    note("Sample: 400 MHz, uncertainty 130 ps = 5.2% of period. Jitter counts one-sided (pk-pk/2) against a single edge; skew is systematic, jitter is random — that is why both linear and RSS totals are shown."),
  run: function () {
    var r = skewJitterBudget({ periodNs: gn("vlCjPeriod"), tcqPs: gn("vlCjTcq"), combPs: gn("vlCjComb"),
      setupPs: gn("vlCjSetup"), skewPs: gn("vlCjSkew"), jitterPpPs: gn("vlCjJitter"),
      dutyPs: gn("vlCjDuty"), marginPs: gn("vlCjMargin") });
    var L = ["Clock budget — period " + f(r.periodPs, 0) + " ps (" + f(r.freqMHz, 0) + " MHz)", "",
      "Item | ps | % of period"];
    r.rows.forEach(function (x) { L.push(x.name + " | " + f(x.ps, 0) + " | " + f(x.pct, 1) + "%"); });
    L.push("", "Total uncertainty: linear (worst-case, sign-off style) " + f(r.uncLinearPs, 0) + " ps (" + f(r.uncPctPeriod, 1) +
        "% of period); RSS (statistical) " + f(r.uncRssPs, 0) + " ps. STA set_clock_uncertainty normally uses the linear sum.",
      "Used: " + f(r.usedPs, 0) + " ps of " + f(r.periodPs, 0) + " ps -> slack " + (r.slackPs >= 0 ? "+" : "") + f(r.slackPs, 0) +
        " ps -> " + (r.pass ? "PASS" : "FAIL"),
      "Logic budget at this period: at most " + f(r.logicBudgetPs, 0) + " ps of combinational delay.",
      "Fmax with this budget structure: " + f(r.maxFreqMHz, 0) + " MHz.");
    if (r.uncPctPeriod > 10) L.push("", "Warning: uncertainty alone eats over 10% of the period — clock tree quality / PLL jitter is now a first-order limiter, not logic.");
    return footer(L);
  } },

{ id: "cmos-delay-power", cat: "VLSI Design", name: "CMOS Delay, Dynamic Power & Leakage",
  desc: "Alpha x C x V^2 x f dynamic power, leakage, RC delay, energy per transition, the frequency where leakage overtakes dynamic power, and a voltage-scaling table (alpha-power law).",
  sample: "", noInput: true,
  extras:
    row(fld("vlCmVdd", "Vdd (V)", 0.9), fld("vlCmC", "Load capacitance (fF)", 50),
        fld("vlCmAlpha", "Activity factor alpha (0-1)", 0.2), fld("vlCmFreq", "Frequency (MHz)", 500)) +
    row(fld("vlCmLeak", "Leakage current per node (uA)", 2), fld("vlCmReq", "Equivalent resistance (kohm)", 5),
        fld("vlCmVt", "Vt (V)", 0.35), fld("vlCmNodes", "Number of such nodes", 100000)) +
    note("Sample: 4.05 uW dynamic + 1.80 uW leakage per node, 172.5 ps delay. Replace C, Ileak and Req with library/PDK numbers for your node — defaults are illustrative, not a process."),
  run: function () {
    var r = cmosPower({ vdd: gn("vlCmVdd"), cloadFf: gn("vlCmC"), alpha: gn("vlCmAlpha"), freqMHz: gn("vlCmFreq"),
      ileakUa: gn("vlCmLeak"), reqKohm: gn("vlCmReq"), vt: gn("vlCmVt"), nodes: gi("vlCmNodes") });
    var L = ["CMOS node power & delay", "",
      "Dynamic power  P = alpha*C*Vdd^2*f = " + f(r.pdynUw, 3) + " uW",
      "Leakage power  P = Vdd*Ileak       = " + f(r.pleakUw, 3) + " uW (" + f(r.leakSharePct, 1) + "% of total)",
      "Total per node                     = " + f(r.ptotalUw, 3) + " uW;  x nodes = " + f(r.totalMw, 1) + " mW",
      "Delay  t = 0.69*Req*C              = " + f(r.delayPs, 1) + " ps",
      "Energy per full transition C*Vdd^2 = " + f(r.energyFj, 2) + " fJ;  power-delay product = " + f(r.pdpFj, 3) + " fJ",
      "Leakage overtakes dynamic below f  = " + f(r.crossoverMHz, 1) + " MHz (clock-gating below this saves little — power-gate instead).",
      "", "Voltage scaling (delay via alpha-power law, exponent 1.3; leakage held constant — in reality it falls with Vdd too):",
      "Vdd (V) | dynamic uW | delay ps | max freq MHz (same logic depth)"];
    r.scaling.forEach(function (s) { L.push(f(s.vdd, 3) + " | " + f(s.pdynUw, 3) + " | " + f(s.delayPs, 1) + " | " + f(s.freqMHz, 0)); });
    L.push("", "Reading it: power falls with V^2 (and f), delay rises sharply as Vdd approaches Vt. The energy-optimal point is usually the lowest Vdd that still meets throughput.");
    return footer(L);
  } },

{ id: "transistor-sizing-logical-effort", cat: "VLSI Design", name: "Transistor Sizing & Logical Effort",
  desc: "Logical-effort path delay (G, B, H, F, stage effort, delay in tau and FO4), optimal stage count, and NMOS/PMOS widths for series/parallel stacks at your mobility ratio.",
  sample: "", noInput: true,
  extras:
    row(sel("vlTsGate", "Gate (every stage)", [["inv", "Inverter"], ["nand2", "NAND2", 1], ["nand3", "NAND3"],
        ["nor2", "NOR2"], ["nor3", "NOR3"], ["xor2", "XOR2 (approx)"]]),
        fld("vlTsStages", "Stages in path N", 4), fld("vlTsH", "Electrical effort H = Cout/Cin", 64),
        fld("vlTsB", "Branching effort B", 1)) +
    row(fld("vlTsWn", "Unit NMOS width (um)", 0.2), fld("vlTsMu", "Mobility ratio mu_n/mu_p", 2.5),
        fld("vlTsTau", "tau (ps, from your library)", 15)) +
    note("Sample: 4 NAND2 stages driving H=64. Stage effort 3.77 — near optimal. g/p values are the standard Sutherland-Sproull table; XOR2 is topology-dependent and marked approximate."),
  run: function () {
    var r = transistorSizing({ gate: gv("vlTsGate"), stages: gi("vlTsStages"), electricalEffort: gn("vlTsH"),
      branching: gn("vlTsB"), wnUnitUm: gn("vlTsWn"), muRatio: gn("vlTsMu"), tauPs: gn("vlTsTau") });
    var L = ["Logical effort — " + r.gate.label + " x " + gi("vlTsStages") + " stages", "",
      "Gate: g = " + f(r.gate.g, 3) + ", parasitic p = " + r.gate.p + " tau",
      "Path logical effort  G = g^N        = " + f(r.G, 2),
      "Path effort          F = G*B*H      = " + f(r.F, 1),
      "Stage effort         f = F^(1/N)    = " + f(r.fStage, 2) + "  (" + r.stageVerdict + ")",
      "Path delay           D = N*f + N*p  = " + f(r.delayTau, 1) + " tau = " + f(r.delayPs, 0) + " ps at your tau = " + f(r.fo4Equiv, 2) + " FO4 delays",
      "Optimal stage count for this F: about " + r.nOpt + " (stage effort ~3.6 rule).",
      "", "Transistor sizing for equal rise/fall drive (unit inverter = Wn, Wp = mu*Wn):",
      "  Each NMOS width: " + f(r.wnEachUm, 3) + " um" + (r.gate.nSeries > 1 ? " (" + r.gate.nSeries + " in series, each widened x" + r.gate.nSeries + ")" : ""),
      "  Each PMOS width: " + f(r.wpEachUm, 3) + " um" + (r.gate.pSeries > 1 ? " (" + r.gate.pSeries + " in series, each widened x" + r.gate.pSeries + ")" : ""),
      "  Input capacitance vs unit inverter: x" + f(r.cinRel, 2) + " (width-proportional estimate — this is why NOR gates are expensive: PMOS series stacks).",
      "", "To size the whole path: work backwards from the load, each stage's input cap = Cout_stage / f, then scale widths so Cin matches."];
    return footer(L);
  } },

{ id: "logic-synthesis-minimiser", cat: "VLSI Design", name: "Logic Synthesis: Truth Table to Minimised SOP & Gates",
  desc: "Quine-McCluskey minimisation (2-5 variables, don't cares included): prime implicants, exact minimum SOP and POS, literal count saved, and a NAND-NAND gate/transistor estimate.",
  sample: "", noInput: true,
  extras:
    row(sel("vlLsVars", "Variables", [["2", "2 (A,B)"], ["3", "3 (A,B,C)", 1], ["4", "4 (A,B,C,D)"], ["5", "5 (A,B,C,D,E)"]])) +
    row(txt("vlLsMin", "Minterms where F = 1 (space separated)", "1 3 5 7", 2),
        txt("vlLsDont", "Don't cares (optional)", "", 2)) +
    note("A is the most significant bit. Sample F = sum m(1,3,5,7) minimises to F = C. Don't cares may be used in groups but never need covering — only mark inputs that truly cannot occur."),
  run: function () {
    var r = minimiseSop(gi("vlLsVars"), parseCellList(gv("vlLsMin")), parseCellList(gv("vlLsDont")));
    var L = ["Logic minimisation — " + r.names.length + " variables (" + r.names.join(", ") + "), A = MSB",
      "F = sum m(" + r.minterms.join(", ") + ")" + (r.dontCares.length ? " + sum d(" + r.dontCares.join(", ") + ")" : ""),
      "Zero cells: " + (r.zeros.length ? r.zeros.join(", ") : "none"), "",
      "Prime implicants: " + (r.primeImplicants.join(", ") || "none"), "",
      "Chosen minimum cover (fewest terms, then fewest literals — exact search):"];
    r.groups.forEach(function (g, i) { L.push("  Term " + (i + 1) + ": " + g.term + "  covers cells {" + g.cells.join(", ") + "}"); });
    L.push("", "Minimised SOP:  F = " + r.sop, "Minimised POS:  F = " + r.pos, "",
      "Cost: " + r.termCount + " product term(s), " + r.literalCount + " literals (canonical form would be " + r.canonicalLiterals + ").",
      "NAND-NAND implementation estimate: " + r.gateCount + " gates (" + r.inverters + " inverter(s) for complemented inputs), about " + r.transistorCount + " transistors.",
      "", "Verify by substitution: every minterm must make the SOP 1, every zero cell must make it 0. A synthesis tool may pick a different equal-cost cover, and multi-output / multi-level optimisation (factoring, sharing) can beat two-level SOP — this is the two-level minimum.");
    return footer(L);
  } },

{ id: "fsm-encoding-compare", cat: "VLSI Design", name: "FSM Encoding Comparison (Binary / Gray / One-Hot / Johnson)",
  desc: "Flops, illegal states, decode gates and toggle activity for binary, Gray, one-hot and Johnson encodings of your state count — with a recommendation and the assumptions stated.",
  sample: "", noInput: true,
  extras:
    row(fld("vlFsmStates", "States", 12), fld("vlFsmTrans", "Transitions", 28), fld("vlFsmOut", "Output bits", 4)) +
    note("Sample: 12-state controller. Cost proxy is relative only (flop 6, decode gate 2, toggle 1) — the table's job is comparing shapes, not predicting area."),
  run: function () {
    var r = fsmEncoding({ states: gi("vlFsmStates"), transitions: gi("vlFsmTrans"), outputs: gi("vlFsmOut") });
    var L = ["FSM encoding — " + r.states + " states, " + r.transitions + " transitions, " + r.outputs + " output bits", "",
      "Encoding | flops | illegal encodings | state-decode gates | avg bit flips/transition | relative cost proxy"];
    r.rows.forEach(function (x) {
      L.push(x.name + " | " + x.flops + " | " + x.illegalStates + " | " + x.decodeGates + " | " +
        f(x.avgFlipsPerTransition, 1) + " | " + f(x.costProxy, 0));
    });
    L.push("");
    r.rows.forEach(function (x) { L.push(x.name + ": " + x.note); });
    L.push("", "Recommendation: " + r.recommendation, r.outputLogicNote,
      "Safe-FSM note: illegal encodings (" + r.rows[0].illegalStates + " in binary) need a recovery path (default transition to a known state) if SEUs or X-propagation matter; one-hot needs exactly-one checking for the same reason.");
    return footer(L);
  } },

{ id: "verilog-lint", cat: "VLSI Design", name: "Verilog / SystemVerilog Lint",
  desc: "Catch the classic RTL bugs before synthesis: blocking in clocked blocks, nonblocking in combinational logic, latch inference, incomplete sensitivity lists, multiple drivers, literal overflow, delays and combinational loops — with line numbers.",
  sample: "", noInput: true,
  extras:
    row(txt("vlLintCode", "Paste RTL (the sample is deliberately flawed — 5 findings)",
      "module counter(input clk, input rst, input en, input [3:0] load_val,\n" +
      "               output reg [3:0] count, output reg done);\n" +
      "  always @(posedge clk) begin\n" +
      "    if (rst) count = 4'b0000;\n" +
      "    else if (en) count = count + 1;\n" +
      "  end\n" +
      "  always @(count) begin\n" +
      "    if (count == load_val) done = 1'b1;\n" +
      "  end\n" +
      "  assign count = 4'b10101;\n" +
      "endmodule", 12)) +
    note("Heuristic line-based lint, not a compiler: it flags patterns, you judge intent. It cannot see across modules, generate blocks or macros."),
  run: function () {
    var r = lintVerilog(gv("vlLintCode"));
    var L = ["Verilog lint — " + r.lineCount + " lines, " + r.blockCount + " always/assign/initial block(s): " +
      r.errors + " error(s), " + r.warnings + " warning(s), " + r.infos + " info", ""];
    if (!r.findings.length) L.push("No findings. That means none of the checked patterns appear — not that the design is correct. Still simulate, and run your synthesis tool's lint/CDC checks.");
    r.findings.forEach(function (x) {
      L.push("Line " + x.line + " [" + x.severity.toUpperCase() + "] " + x.rule + ": " + x.message);
    });
    L.push("", "Rules checked: blocking-in-sequential, nonblocking-in-combinational, possible-latch, case-no-default, incomplete-sensitivity, multiple-drivers, literal-overflow, delay-in-rtl, combinational-loop, initial-block, unused-input.");
    return footer(L);
  } }
];

DEFS.push(
{ id: "testbench-generator", cat: "VLSI Design", name: "Verilog Testbench Generator",
  desc: "Generate a complete SystemVerilog testbench from a port list: clock, reset sequence, stimulus vectors, VCD dump, $monitor and a watchdog timeout — ready to paste into your simulator.",
  sample: "", noInput: true,
  extras:
    row(txt("vlTbModule", "Module name", "counter", 1), fld("vlTbPeriod", "Clock period (ns)", 10),
        txt("vlTbClock", "Clock port name", "clk", 1), txt("vlTbReset", "Reset port name (blank = none)", "rst_n", 1)) +
    row(sel("vlTbResetPol", "Reset polarity", [["low", "Active-low (rst_n)", 1], ["high", "Active-high"]])) +
    row(txt("vlTbPorts", "Ports, comma separated", "input clk, input rst_n, input en, input [3:0] load_val, output reg [3:0] count, output done", 3)) +
    row(txt("vlTbVectors", "Stimulus vectors, one row per cycle: one value per non-clock/reset input (en, load_val) — decimal, 0x or 0b", "1, 5\n1, 5\n0, 0\n1, 15", 5)) +
    note("Sample: 100 MHz clock, active-low reset held 2 cycles, 4 vectors. Generated code is a starting skeleton — add self-checking (expected outputs + assertions) before trusting a PASS."),
  run: function () {
    var r = generateTestbench({ moduleName: gv("vlTbModule"), clockPeriodNs: gn("vlTbPeriod"),
      clockName: gv("vlTbClock"), resetName: gv("vlTbReset"),
      resetActiveLow: gv("vlTbResetPol") === "low", portsText: gv("vlTbPorts"), vectorsText: gv("vlTbVectors") });
    var L = ["Generated testbench — " + r.ports.length + " ports, stimulus inputs: " + r.stimulus.join(", ") +
      ", " + r.vectorCount + " vectors, clock " + f(r.freqMHz, 1) + " MHz", "", r.code, "",
      "Next steps: add expected-value checks (if (count !== expected) $error(...)), directed corner cases (reset mid-count, enable toggling), then constrained-random stimulus with coverage for anything beyond a smoke test."];
    return footer(L);
  } },

{ id: "async-fifo-depth", cat: "VLSI Design", name: "Async FIFO Depth Calculator",
  desc: "Minimum async FIFO depth from write/read frequencies and burst length, with safety margin, synchroniser-latency allowance, power-of-two rounding, Gray pointer width and memory size.",
  sample: "", noInput: true,
  extras:
    row(fld("vlFifoFw", "Write frequency (MHz)", 100), fld("vlFifoFr", "Read frequency (MHz)", 80),
        fld("vlFifoBurst", "Burst length (words written back-to-back)", 64), fld("vlFifoWidth", "Data width (bits)", 32)) +
    row(fld("vlFifoMargin", "Safety margin (%)", 25), fld("vlFifoSync", "Pointer synchroniser latency (read cycles)", 2)) +
    note("Sample: 64-word burst at 100 MHz into an 80 MHz reader. Classic result before margin/sync allowance: 12.8 words. Assumes the reader reads continuously during the burst and the writer then pauses — if it does not pause, no finite FIFO fixes a sustained rate mismatch."),
  run: function () {
    var r = asyncFifoDepth({ writeMHz: gn("vlFifoFw"), readMHz: gn("vlFifoFr"), burst: gi("vlFifoBurst"),
      widthBits: gi("vlFifoWidth"), marginPct: gn("vlFifoMargin"), syncCycles: gi("vlFifoSync") });
    var L = ["Async FIFO depth", "",
      "Step 1 — burst duration = " + gi("vlFifoBurst") + " words / " + gn("vlFifoFw") + " MHz = " + f(r.burstTimeUs, 3) + " us",
      "Step 2 — words drained during burst = burst x fread/fwrite = " + f(r.drainedDuringBurst, 1),
      "Step 3 — peak occupancy = burst - drained = " + f(r.rawDepth, 1) + " words",
      "Step 4 — with " + gn("vlFifoMargin") + "% margin: " + r.withMargin + " words; synchroniser/full-flag latency allowance: +" + r.syncAllowance + " words",
      "Step 5 — required " + r.required + " -> round up to power of two: DEPTH = " + r.depth + " words",
      "", "Gray-code pointers: " + r.pointerBits + " bits (log2(depth) + 1 wrap bit). Memory: " + r.depth + " x " +
        gi("vlFifoWidth") + " = " + r.memoryBits + " bits (" + f(r.memoryBits / 8, 0) + " bytes).",
      r.note,
      "Implementation reminders: binary pointers stay local, only Gray pointers cross; 2-flop synchronisers per bit; full/empty from the synchronised pointer of the other domain (pessimistic by design — that pessimism is the safety)."];
    return footer(L);
  } },

{ id: "cdc-synchroniser-mtbf", cat: "VLSI Design", name: "CDC Synchroniser MTBF Calculator",
  desc: "Mean time between metastability failures for a 1-4 flop synchroniser from tau, T0, clock/data rates and resolution time — plus the resolution time and stage count your target MTBF actually needs.",
  sample: "", noInput: true,
  extras:
    row(fld("vlCdcFclk", "Destination clock (MHz)", 500), fld("vlCdcFdata", "Data transition rate (MHz)", 100),
        fld("vlCdcTau", "tau (ps, from library)", 50), fld("vlCdcT0", "T0 (ps, from library)", 1)) +
    row(fld("vlCdcStages", "Synchroniser stages", 2), fld("vlCdcOverhead", "Overhead/stage tCQ+setup+routing (ps)", 300),
        fld("vlCdcTarget", "Target MTBF (years)", 100)) +
    note("tau and T0 are library/process constants — the defaults are illustrative only. MTBF = exp(Tres/tau) / (T0 x fclk x fdata); every extra stage multiplies MTBF by exp(Tres/tau), which is why 2 flops is the floor and 3 is cheap insurance at high clock rates."),
  run: function () {
    var r = cdcMtbf({ destMHz: gn("vlCdcFclk"), dataMHz: gn("vlCdcFdata"), tauPs: gn("vlCdcTau"), t0Ps: gn("vlCdcT0"),
      stages: gi("vlCdcStages"), overheadPs: gn("vlCdcOverhead"), targetYears: gn("vlCdcTarget") });
    var L = ["CDC synchroniser MTBF", "",
      "Destination period: " + f(r.periodPs, 0) + " ps; resolution time per stage = period - overhead = " + f(r.tresPerStagePs, 0) + " ps",
      "Total resolution time (" + gi("vlCdcStages") + " stage(s)): " + f(r.tresTotalPs, 0) + " ps = " + f(r.tresTotalPs / gn("vlCdcTau"), 1) + " tau",
      "MTBF = exp(Tres/tau) / (T0 x fclk x fdata) = " + r.mtbfYearsText + "  ->  " +
        (r.pass ? "meets" : "DOES NOT meet") + " the " + gn("vlCdcTarget") + "-year target",
      "Resolution time needed for target: " + f(r.tresNeededPs, 0) + " ps -> " + r.stagesNeeded + " stage(s) at this clock/overhead.",
      "", "Caveats that matter more than the number: synchronisers only work for single-bit (or Gray-coded) signals — multi-bit buses need async FIFOs or handshake/MCP schemes; keep synchroniser flops physically close, no logic between stages, and mark them ASYNC_REG / set_false_path per your flow."];
    return footer(L);
  } },

{ id: "cache-amba-bandwidth", cat: "VLSI Design", name: "Cache Geometry, AMAT & AMBA/AXI Bandwidth",
  desc: "Cache sets/index/tag bits and true storage overhead, average memory access time from hit rate and miss penalty, and AXI peak vs effective bandwidth with burst overhead.",
  sample: "", noInput: true,
  extras:
    row(fld("vlCaSize", "Cache size (KB)", 32), fld("vlCaLine", "Line size (bytes)", 64),
        fld("vlCaAssoc", "Associativity (ways)", 8), fld("vlCaAddr", "Address bits", 32)) +
    row(fld("vlCaHit", "Hit time (cycles)", 1), fld("vlCaMissRate", "Miss rate (%)", 5),
        fld("vlCaMissPen", "Miss penalty (cycles)", 40)) +
    row(fld("vlCaBusBits", "AXI data width (bits)", 128), fld("vlCaBusMHz", "AXI clock (MHz)", 200),
        fld("vlCaBeats", "Burst beats", 16), fld("vlCaOverhead", "Overhead cycles/burst", 4)) +
    note("Sample: 32 KB, 8-way, 64 B lines -> 64 sets, 20-bit tags. AXI 128-bit at 200 MHz peaks at 3.2 GB/s; burst overhead cuts it to 2.56 GB/s effective."),
  run: function () {
    var r = cacheAmba({ cacheKB: gn("vlCaSize"), lineBytes: gi("vlCaLine"), associativity: gi("vlCaAssoc"),
      addrBits: gi("vlCaAddr"), hitCycles: gn("vlCaHit"), missRatePct: gn("vlCaMissRate"),
      missPenaltyCycles: gn("vlCaMissPen"), busBits: gi("vlCaBusBits"), busMHz: gn("vlCaBusMHz"),
      burstBeats: gi("vlCaBeats"), overheadCycles: gi("vlCaOverhead") });
    var L = ["Cache geometry", "",
      "Lines = size/line = " + r.lines + "; sets = lines/ways = " + r.sets,
      "Address split: tag " + r.tagBits + " bits | index " + r.indexBits + " bits | offset " + r.offsetBits + " bits",
      "True storage incl. tag+valid+dirty: " + f(r.storageKB, 2) + " KB (+" + f(r.overheadPct, 1) + "% over data array)",
      "", "AMAT = hit + missRate x missPenalty = " + gn("vlCaHit") + " + " + f(gn("vlCaMissRate") / 100, 3) + " x " +
        gn("vlCaMissPen") + " = " + f(r.amatCycles, 2) + " cycles",
      "  (Miss penalty dominates: halving miss rate beats shaving hit time once penalty is large.)",
      "", "AMBA/AXI bandwidth",
      "Peak = width/8 x clock = " + f(r.peakGBs, 2) + " GB/s",
      "Burst: " + r.burstBytes + " bytes in " + f(r.burstTimeNs, 0) + " ns incl. overhead -> efficiency " + f(r.efficiencyPct, 0) + "%",
      "Effective bandwidth = " + f(r.effectiveGBs, 2) + " GB/s; moving 1 MB takes about " + f(r.time1MBus, 0) + " us (" + r.burstsFor1MB + " bursts).",
      "Longer bursts amortise overhead but raise latency and can starve other masters — AXI QoS/arbitration decides who actually gets the bandwidth."];
    return footer(L);
  } },

{ id: "dft-scan-chain", cat: "VLSI Design", name: "DFT Scan Chain & Test Time Calculator",
  desc: "Scan chain lengths, shift+capture cycles, total test time, test data volume and fault coverage — and what splitting into more chains buys you.",
  sample: "", noInput: true,
  extras:
    row(fld("vlDftFlops", "Scan flops", 50000), fld("vlDftChains", "Scan chains", 8),
        fld("vlDftFreq", "Shift frequency (MHz)", 50), fld("vlDftPatterns", "ATPG patterns", 2000)) +
    row(fld("vlDftCapture", "Capture cycles/pattern", 2), fld("vlDftFaults", "Total modelled faults", 1000000),
        fld("vlDftDetected", "Detected faults", 985000), fld("vlDftArea", "Scan-cell area overhead (%)", 12)) +
    note("Sample: 50k flops in 8 chains, 2000 patterns at 50 MHz -> about 0.25 s test time, 98.5% coverage. Shift power, not time, is often the real limit — scan shifting toggles far more than functional mode."),
  run: function () {
    var r = dftScan({ flops: gi("vlDftFlops"), chains: gi("vlDftChains"), shiftMHz: gn("vlDftFreq"),
      patterns: gi("vlDftPatterns"), captureCycles: gi("vlDftCapture"), totalFaults: gi("vlDftFaults"),
      detectedFaults: gi("vlDftDetected"), areaOverheadPct: gn("vlDftArea") });
    var L = ["DFT scan test time", "",
      "Chain lengths: longest " + r.longestChain + ", shortest " + r.shortestChain + " flops (balanced as evenly as possible)",
      "Cycles per pattern = longest chain + capture = " + r.longestChain + " + " + gi("vlDftCapture") + " = " + r.cyclesPerPattern,
      "Total cycles = patterns x cycles/pattern = " + r.totalCycles.toLocaleString("en-IN"),
      "Test time at " + gn("vlDftFreq") + " MHz shift = " + f(r.testTimeSec, 4) + " s per die",
      "  (A single chain would take " + f(r.singleChainTimeSec, 3) + " s — chains trade tester channels/pins for time.)",
      "Test data volume (shift-in, overlapped with shift-out): about " + f(r.dataVolumeMbit, 1) + " Mbit",
      "Fault coverage = " + gi("vlDftDetected") + " / " + gi("vlDftFaults") + " = " + f(r.coveragePct, 2) + "% (" + r.undetected + " faults undetected)",
      "Scan area overhead assumed: " + f(r.areaOverheadPct, 1) + "% on flop area (mux-D scan cells) — plus routing congestion for scan enable.",
      "", "Coverage is only as good as the fault model (stuck-at vs transition/path-delay) and the untestable-fault count your ATPG reports; 98.5% stuck-at can still ship delay defects."];
    return footer(L);
  } },

{ id: "floorplan-area-wirelength", cat: "VLSI Design", name: "Floorplan Area, Utilisation & Wirelength (HPWL)",
  desc: "Die/block area, utilisation, whitespace, core size needed at your target utilisation, half-perimeter wirelength per net, and routing demand vs track capacity — with overlap and out-of-die checks.",
  sample: "", noInput: true,
  extras:
    row(fld("vlFpW", "Die width (mm)", 5), fld("vlFpH", "Die height (mm)", 5),
        fld("vlFpUtil", "Target utilisation (%)", 70), fld("vlFpLayers", "Routing layers", 8)) +
    row(fld("vlFpPitch", "Wire pitch (um)", 0.2)) +
    row(txt("vlFpBlocks", "Blocks: name,x_mm,y_mm,w_mm,h_mm (origin bottom-left)",
      "CPU,0.2,2.8,2.0,2.0\nSRAM,2.6,3.0,2.2,1.8\nDSP,0.2,0.2,1.8,2.2\nIO,2.6,0.2,2.2,2.4", 5)) +
    row(txt("vlFpNets", "Nets: netname: BlockA, BlockB, ... (HPWL from block centres)",
      "cpu_sram: CPU, SRAM\ncpu_dsp: CPU, DSP\ndsp_io: DSP, IO\nsys_bus: CPU, SRAM, DSP, IO", 5)) +
    note("HPWL underestimates real routed length (detours, congestion, pin positions) — treat it as a relative floorplan score: lower total and shorter longest-net usually means an easier route and better timing."),
  run: function () {
    var r = floorplan({ dieWmm: gn("vlFpW"), dieHmm: gn("vlFpH"), targetUtilPct: gn("vlFpUtil"),
      layers: gi("vlFpLayers"), pitchUm: gn("vlFpPitch"),
      blocks: parseBlocks(gv("vlFpBlocks")), nets: parseNets(gv("vlFpNets")) });
    var L = ["Floorplan analysis", "",
      "Die area: " + f(r.dieAreaMm2, 2) + " mm2 (aspect ratio " + f(r.aspectRatio, 2) + ")",
      "Block area: " + f(r.blockAreaMm2, 2) + " mm2 -> utilisation " + f(r.utilisationPct, 1) + "%, whitespace " + f(r.whitespaceMm2, 2) + " mm2",
      "Core area needed at " + gn("vlFpUtil") + "% target utilisation: " + f(r.coreNeededMm2, 2) + " mm2" +
        (r.coreNeededMm2 > r.dieAreaMm2 ? " — LARGER than the die: grow the die or cut block area." : " — fits the die."),
      "", "Net wirelength (HPWL from block centres):"];
    r.nets.forEach(function (n) { L.push("  " + n.name + " (" + n.pins.join(", ") + "): " + f(n.hpwlMm, 2) + " mm"); });
    L.push("Total HPWL: " + f(r.totalHpwlMm, 2) + " mm" +
        (r.longestNet ? "; longest net " + r.longestNet.name + " at " + f(r.longestNet.hpwlMm, 2) + " mm (timing-risk net — consider buffering/repeaters or moving its blocks together)." : "."),
      "Routing capacity estimate: " + gi("vlFpLayers") + " layers at " + gn("vlFpPitch") + " um pitch over this die = about " +
        f(r.routingCapacityMm, 0) + " mm of track; listed nets demand " + f(r.routingDemandPct, 3) + "% of it (block-level nets only — cell-level wiring is the bulk).");
    return footer(L);
  } },

{ id: "standard-cell-drive-fo4", cat: "VLSI Design", name: "Standard-Cell Drive Strength & FO4 Delay",
  desc: "Delay and slew vs drive strength and load, the cell's FO4 delay, maximum fanout for a target delay, and the drive strength your load actually needs.",
  sample: "", noInput: true,
  extras:
    row(fld("vlFoDrive", "Drive strength (X)", 4), fld("vlFoCin", "1X input capacitance (fF)", 2),
        fld("vlFoFanout", "Fanout (1X loads)", 6), fld("vlFoWire", "Wire capacitance (fF)", 20)) +
    row(fld("vlFoR", "1X equivalent resistance (kohm)", 8), fld("vlFoIntr", "Intrinsic delay (ps)", 20),
        fld("vlFoTarget", "Target delay (ps)", 80)) +
    note("Sample: X4 cell, 32 fF load, 64.2 ps delay. FO4 = delay driving 4 copies of itself; it is the technology speed yardstick — logic depth in FO4s travels across nodes, picoseconds do not."),
  run: function () {
    var r = driveFo4({ drive: gn("vlFoDrive"), cin1xFf: gn("vlFoCin"), fanout: gi("vlFoFanout"),
      wireFf: gn("vlFoWire"), rUnitKohm: gn("vlFoR"), intrinsicPs: gn("vlFoIntr"), targetPs: gn("vlFoTarget") });
    var L = ["Drive strength / FO4 analysis", "",
      "Load: " + gi("vlFoFanout") + " x " + gn("vlFoCin") + " fF + wire " + gn("vlFoWire") + " fF = " + f(r.cloadFf, 1) + " fF",
      "Equivalent resistance at X" + gn("vlFoDrive") + ": " + f(r.reqOhm, 0) + " ohm",
      "Delay = intrinsic + 0.69*Req*Cload = " + gn("vlFoIntr") + " + " + f(r.delayPs - gn("vlFoIntr"), 1) + " = " + f(r.delayPs, 1) +
        " ps -> " + (r.pass ? "within" : "OVER") + " the " + gn("vlFoTarget") + " ps target",
      "Output slew (10-90%, approx 2.2*Req*C): " + f(r.slewPs, 0) + " ps" +
        (r.slewPs > 3 * r.delayPs ? " — slew is large vs delay; the next stage will pay for it in delay and short-circuit power." : "."),
      "FO4 load for this cell: " + f(r.fo4LoadFf, 1) + " fF -> FO4 delay " + f(r.fo4DelayPs, 1) + " ps. This stage is " + f(r.delayInFo4, 2) + " FO4 delays.",
      "Max fanout at X" + gn("vlFoDrive") + " for " + gn("vlFoTarget") + " ps: " +
        (r.maxFanout < 0 ? "none — wire capacitance alone busts the target; upsize or buffer the wire." : r.maxFanout + " 1X loads."),
      "Drive strength needed for the current load at target: X" + f(r.driveNeeded, 1) + " (round up to the next library size; remember upsizing loads the previous stage)."];
    return footer(L);
  } }
);

if (typeof ARTICLES !== "undefined") { ARTICLES.unshift.apply(ARTICLES, [{"slug": "sta-timing-slack-guide", "tool": "sta-timing-slack", "cat": "VLSI Design", "title": "STA Timing Slack Explained: Setup, Hold and the Path Budget", "excerpt": "Slack is the margin between when data arrives and when it must arrive. This guide works a complete path budget and shows which term to attack first.", "mins": 5, "date": "13 Dec 2026", "body": "<p>Slack is the margin between when data arrives and when it must arrive. This guide works a complete path budget and shows which term to attack first.</p><h2>Worked approach</h2><p>Open the <a href=\"/tool/sta-timing-slack\">tool</a>, start from the worked sample (the expected answer is stated in the note), then replace the numbers with your corner, library and constraint values. Every intermediate term is shown, so you can see which assumption moves the result.</p><h2>Limits, honestly</h2><ul><li>First-pass estimate with stated model assumptions, not sign-off.</li><li>Real sign-off needs the foundry library, extracted parasitics and the STA/synthesis tool at all corners.</li><li>Related: <a href=\"/vlsi-design\">VLSI Design tools</a> and <a href=\"/page/pipelines\">1-Click Pipelines</a>.</li></ul><p>Related: <a href=\"/vlsi-design\">VLSI Design tools</a> · <a href=\"/blog/pipeline-vlsi-timing-fix-pack\">Timing fix pipeline guide</a> · <a href=\"/page/pipelines\">1-Click Pipelines</a></p>"},
{"slug": "async-fifo-depth-guide", "tool": "async-fifo-depth", "cat": "VLSI Design", "title": "Async FIFO Depth: Burst, Clock Ratio and the Synchroniser Allowance", "excerpt": "FIFO depth is not a guess: burst size, write/read rates and synchroniser latency set a minimum. Worked example inside.", "mins": 5, "date": "13 Dec 2026", "body": "<p>FIFO depth is not a guess: burst size, write/read rates and synchroniser latency set a minimum. Worked example inside.</p><h2>Worked approach</h2><p>Open the <a href=\"/tool/async-fifo-depth\">tool</a>, start from the worked sample (the expected answer is stated in the note), then replace the numbers with your corner, library and constraint values. Every intermediate term is shown, so you can see which assumption moves the result.</p><h2>Limits, honestly</h2><ul><li>First-pass estimate with stated model assumptions, not sign-off.</li><li>Real sign-off needs the foundry library, extracted parasitics and the STA/synthesis tool at all corners.</li><li>Related: <a href=\"/vlsi-design\">VLSI Design tools</a> and <a href=\"/page/pipelines\">1-Click Pipelines</a>.</li></ul>"},
{"slug": "cdc-synchroniser-mtbf-guide", "tool": "cdc-synchroniser-mtbf", "cat": "VLSI Design", "title": "CDC Synchronisers and MTBF: Why Two Flops, When Three", "excerpt": "Metastability cannot be eliminated, only budgeted. The MTBF equation, what tau and T0 mean, and when a third flop earns its latency.", "mins": 5, "date": "13 Dec 2026", "body": "<p>Metastability cannot be eliminated, only budgeted. The MTBF equation, what tau and T0 mean, and when a third flop earns its latency.</p><h2>Worked approach</h2><p>Open the <a href=\"/tool/cdc-synchroniser-mtbf\">tool</a>, start from the worked sample (the expected answer is stated in the note), then replace the numbers with your corner, library and constraint values. Every intermediate term is shown, so you can see which assumption moves the result.</p><h2>Limits, honestly</h2><ul><li>First-pass estimate with stated model assumptions, not sign-off.</li><li>Real sign-off needs the foundry library, extracted parasitics and the STA/synthesis tool at all corners.</li><li>Related: <a href=\"/vlsi-design\">VLSI Design tools</a> and <a href=\"/page/pipelines\">1-Click Pipelines</a>.</li></ul>"},
{"slug": "pipeline-vlsi-spec-rtl-pack", "tool": "testbench-generator", "cat": "VLSI Design", "title": "1-Click Pipeline: module spec to RTL and testbench pack", "excerpt": "Drop a port/clock/reset spec and download a SystemVerilog skeleton, self-checking testbench and checklist. Skeleton only, honestly labelled.", "mins": 5, "date": "13 Dec 2026", "body": "<p>Drop a port/clock/reset spec and download a SystemVerilog skeleton, self-checking testbench and checklist. Skeleton only, honestly labelled.</p><h2>Worked approach</h2><p>Open the <a href=\"/tool/testbench-generator\">tool</a>, start from the worked sample (the expected answer is stated in the note), then replace the numbers with your corner, library and constraint values. Every intermediate term is shown, so you can see which assumption moves the result.</p><h2>Limits, honestly</h2><ul><li>First-pass estimate with stated model assumptions, not sign-off.</li><li>Real sign-off needs the foundry library, extracted parasitics and the STA/synthesis tool at all corners.</li><li>Related: <a href=\"/vlsi-design\">VLSI Design tools</a> and <a href=\"/page/pipelines\">1-Click Pipelines</a>.</li></ul><p>Related: <a href=\"/vlsi-design\">VLSI Design tools</a> · <a href=\"/blog/verilog-lint\">Verilog lint guide</a> · <a href=\"/page/pipelines\">All 1-click pipelines</a></p>"},
{"slug": "pipeline-vlsi-timing-fix-pack", "tool": "sta-timing-slack", "cat": "VLSI Design", "title": "1-Click Pipeline: timing report to ranked fix pack", "excerpt": "Paste STA slack lines and get violations ranked with per-path fixes. Exception candidates are flagged for designer confirmation, never asserted.", "mins": 5, "date": "13 Dec 2026", "body": "<p>Paste STA slack lines and get violations ranked with per-path fixes. Exception candidates are flagged for designer confirmation, never asserted.</p><h2>Worked approach</h2><p>Open the <a href=\"/tool/sta-timing-slack\">tool</a>, start from the worked sample (the expected answer is stated in the note), then replace the numbers with your corner, library and constraint values. Every intermediate term is shown, so you can see which assumption moves the result.</p><h2>Limits, honestly</h2><ul><li>First-pass estimate with stated model assumptions, not sign-off.</li><li>Real sign-off needs the foundry library, extracted parasitics and the STA/synthesis tool at all corners.</li><li>Related: <a href=\"/vlsi-design\">VLSI Design tools</a> and <a href=\"/page/pipelines\">1-Click Pipelines</a>.</li></ul><p>Related: <a href=\"/vlsi-design\">VLSI Design tools</a> · <a href=\"/blog/sta-timing-slack-guide\">STA timing guide</a> · <a href=\"/page/pipelines\">All 1-click pipelines</a></p>"}]); }
/* ---------- registration (app-part-18 pattern) ---------- */
if (typeof CATCOLORS !== "undefined") CATCOLORS[CAT] = "#f5d0a9";
if (typeof CATGLYPHS !== "undefined") CATGLYPHS[CAT] = "VL";
if (typeof CATORDER !== "undefined" && CATORDER.indexOf(CAT) < 0) CATORDER.push(CAT);
if (typeof TOOLS !== "undefined" && TOOLS && typeof TOOLS.push === "function") {
  DEFS.forEach(function (d) {
    if (typeof __lazyFill === "function" && typeof __lt === "function") {
      __lazyFill(d.id, d); /* parks in PENDING; __lt applies it at once, no fetch */
      TOOLS.push(__lt("vlsi-design/" + d.id,
        { id: d.id, cat: d.cat, name: d.name, desc: d.desc },
        ["sample", "extras", "noInput", "run"]));
    } else {
      TOOLS.push(d);
    }
  });
}

/* ---------- pure API for Node tests / reuse ---------- */
var VLSI = { category: CAT, tools: DEFS, parseStages: parseStages, staPath: staPath,
  setupHold: setupHold, skewJitterBudget: skewJitterBudget, cmosPower: cmosPower,
  transistorSizing: transistorSizing, minimiseSop: minimiseSop, parseCellList: parseCellList,
  fsmEncoding: fsmEncoding, lintVerilog: lintVerilog, parsePorts: parsePorts,
  generateTestbench: generateTestbench, asyncFifoDepth: asyncFifoDepth, cdcMtbf: cdcMtbf,
  cacheAmba: cacheAmba, dftScan: dftScan, floorplan: floorplan, parseBlocks: parseBlocks,
  parseNets: parseNets, driveFo4: driveFo4 };
if (root) root.__VLSI = VLSI;
if (typeof module !== "undefined" && module.exports) module.exports = VLSI;

})(typeof self !== "undefined" ? self : typeof globalThis !== "undefined" ? globalThis : this);
