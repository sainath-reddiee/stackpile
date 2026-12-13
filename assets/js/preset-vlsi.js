/* Stackpile VLSI preset pipelines (13 Dec 2026). On-device only.
   RTL/testbench output is a skeleton: review and simulate before use.
   Timing fix suggestions are candidates for designer confirmation, never
   asserted SDC exceptions. */
(function (root, factory) {
  "use strict";
  var api = factory(root);
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.StackpilePipelinesVLSI = api;
})(typeof self !== "undefined" ? self : typeof globalThis !== "undefined" ? globalThis : this, function (root) {
  "use strict";
  function blobOf(text, type) { try { return new Blob([text], { type: type || "text/plain;charset=utf-8" }); } catch (e) { return null; } }
  function textFile(name, text, type) { return { name: name, text: text, blob: blobOf(text, type || "text/plain;charset=utf-8") }; }
  async function fileText(file) {
    if (file && typeof file.text === "function") return file.text();
    if (file && file.bytes) return new TextDecoder().decode(file.bytes);
    return new TextDecoder().decode(await file.arrayBuffer());
  }
  /* Spec format:
     module: counter
     clock: clk 100MHz
     reset: rst_n active_low async
     port: clk,input,1
     port: count,output,8
     param: WIDTH=8
     vector: rst_n=0,count=0   (expected outputs after stimulus, optional) */
  function parseSpec(text) {
    var spec = { module: "", clock: null, reset: null, ports: [], params: [], vectors: [] };
    String(text).split(/\r?\n/).forEach(function (raw) {
      var line = raw.trim(); if (!line || line[0] === "#") return;
      var m;
      if ((m = line.match(/^module\s*[:=]\s*([A-Za-z_]\w*)/i))) spec.module = m[1];
      else if ((m = line.match(/^clock\s*[:=]\s*([A-Za-z_]\w*)(?:\s+([\d.]+)\s*(MHz|GHz|kHz))?/i)))
        spec.clock = { name: m[1], freqMHz: m[2] ? Number(m[2]) * (m[3].toLowerCase() === "ghz" ? 1000 : m[3].toLowerCase() === "khz" ? 0.001 : 1) : 100 };
      else if ((m = line.match(/^reset\s*[:=]\s*([A-Za-z_]\w*)\s*(active_low|active_high)?\s*(async|sync)?/i)))
        spec.reset = { name: m[1], activeLow: (m[2] || "active_low") === "active_low", async: (m[3] || "async") === "async" };
      else if ((m = line.match(/^port\s*[:=]\s*([A-Za-z_]\w*)\s*,\s*(input|output|inout)\s*(?:,\s*(\d+))?/i)))
        spec.ports.push({ name: m[1], dir: m[2].toLowerCase(), width: Number(m[3] || 1) });
      else if ((m = line.match(/^param\s*[:=]\s*([A-Za-z_]\w*)\s*=\s*(\S+)/i)))
        spec.params.push({ name: m[1], value: m[2] });
      else if ((m = line.match(/^vector\s*[:=]\s*(.+)$/i))) {
        var vec = {};
        m[1].split(",").forEach(function (kv) { var p = kv.split("="); if (p.length === 2) vec[p[0].trim()] = p[1].trim(); });
        spec.vectors.push(vec);
      }
    });
    if (!spec.module) throw new Error("spec needs a 'module: name' line");
    if (!spec.ports.length) throw new Error("spec needs at least one 'port: name,input|output,width' line");
    var seen = {};
    spec.ports.forEach(function (p) { if (seen[p.name]) throw new Error("duplicate port: " + p.name); seen[p.name] = 1; });
    return spec;
  }
  function widthDecl(w) { return w > 1 ? "[" + (w - 1) + ":0] " : ""; }
  function genRtl(spec) {
    var ports = spec.ports.map(function (p) {
      return "  " + p.dir + " logic " + widthDecl(p.width) + p.name;
    }).join(",\n");
    var params = spec.params.length ? " #(\n" + spec.params.map(function (p) { return "  parameter " + p.name + " = " + p.value; }).join(",\n") + "\n)" : "";
    var clk = spec.clock ? spec.clock.name : "clk";
    var rst = spec.reset;
    var sens = rst && rst.async ? "posedge " + clk + " or " + (rst.activeLow ? "negedge " : "posedge ") + rst.name : "posedge " + clk;
    var rstCond = rst ? (rst.activeLow ? "!" + rst.name : rst.name) : "1'b0";
    var outs = spec.ports.filter(function (p) { return p.dir === "output"; });
    var resetAssign = outs.map(function (p) { return "      " + p.name + " <= '0;"; }).join("\n") || "      // no outputs to reset";
    return "// " + spec.module + " - generated skeleton from spec. Review before use.\n" +
      "// TODO: implement the datapath; this file only wires ports, clock and reset.\n" +
      "module " + spec.module + params + " (\n" + ports + "\n);\n\n" +
      "  always_ff @(" + sens + ") begin\n    if (" + rstCond + ") begin\n" + resetAssign +
      "\n    end else begin\n      // TODO: sequential logic here\n    end\n  end\n\n" +
      "  // TODO: combinational logic in always_comb blocks; avoid latches.\nendmodule\n";
  }
  function genTb(spec) {
    var clk = spec.clock ? spec.clock.name : "clk";
    var period = spec.clock && spec.clock.freqMHz ? (1000 / spec.clock.freqMHz) : 10;
    var decls = spec.ports.map(function (p) {
      return "  logic " + widthDecl(p.width) + p.name + ";";
    }).join("\n");
    var conns = spec.ports.map(function (p) { return "    ." + p.name + "(" + p.name + ")"; }).join(",\n");
    var inputs = spec.ports.filter(function (p) { return p.dir === "input" && p.name !== clk && (!spec.reset || p.name !== spec.reset.name); });
    var init = inputs.map(function (p) { return "    " + p.name + " = '0;"; }).join("\n");
    var rst = spec.reset;
    var rstSeq = rst ? "    " + rst.name + " = " + (rst.activeLow ? "0" : "1") + ";\n    repeat (4) @(posedge " + clk + ");\n    " + rst.name + " = " + (rst.activeLow ? "1" : "0") + ";\n" : "";
    var checks = "";
    spec.vectors.forEach(function (vec, i) {
      var stim = [], expect = [];
      Object.keys(vec).forEach(function (k) {
        var port = spec.ports.filter(function (p) { return p.name === k; })[0];
        if (!port) return;
        if (port.dir === "input") stim.push("    " + k + " = " + vec[k] + ";");
        else expect.push("    if (" + k + " !== " + vec[k] + ") $fatal(1, \"vector " + i + ": " + k + " expected " + vec[k] + " got %0d\", " + k + ");");
      });
      checks += "    // vector " + i + "\n" + stim.join("\n") + "\n    @(posedge " + clk + "); #1;\n" + expect.join("\n") + "\n";
    });
    if (!checks) checks = "    // TODO: add directed stimulus and checks (or 'vector:' lines in the spec)\n    repeat (20) @(posedge " + clk + ");\n";
    return "`timescale 1ns/1ps\n// Self-checking testbench skeleton for " + spec.module + ". Simulate with a real simulator.\n" +
      "module " + spec.module + "_tb;\n" + decls + "\n\n  " + spec.module + " dut (\n" + conns + "\n  );\n\n" +
      "  initial " + clk + " = 0;\n  always #(" + (period / 2) + ") " + clk + " = ~" + clk + "; // " + (spec.clock ? spec.clock.freqMHz : 100) + " MHz\n\n" +
      "  initial begin\n" + init + "\n" + rstSeq + checks +
      "    $display(\"PASS: " + spec.module + "_tb\");\n    $finish;\n  end\nendmodule\n";
  }
  /* Timing report: lines like
     Path 1: u_cpu/reg_a -> u_alu/reg_b slack -0.120 ns period 2.000
     or slack= / WNS / TNS summary lines. */
  function parseTiming(text) {
    var paths = [], wns = null, tns = null;
    String(text).split(/\r?\n/).forEach(function (raw) {
      var line = raw.trim(); if (!line) return;
      var m;
      if ((m = line.match(/WNS[^-\d]*(-?[\d.]+)/i))) wns = Number(m[1]);
      if ((m = line.match(/TNS[^-\d]*(-?[\d.]+)/i))) tns = Number(m[1]);
      var slackM = line.match(/slack\s*[:=]?\s*(-?[\d.]+)\s*(ns|ps)?/i);
      if (slackM) {
        var slack = Number(slackM[1]) * ((slackM[2] || "ns").toLowerCase() === "ps" ? 0.001 : 1);
        var ep = line.match(/([A-Za-z_][\w\/.\[\]]*)\s*(?:->|to)\s*([A-Za-z_][\w\/.\[\]]*)/);
        var per = line.match(/period\s*[:=]?\s*([\d.]+)\s*(ns|ps)?/i);
        paths.push({ start: ep ? ep[1] : "(unknown)", end: ep ? ep[2] : "(unknown)", slackNs: slack,
          periodNs: per ? Number(per[1]) * ((per[2] || "ns").toLowerCase() === "ps" ? 0.001 : 1) : null, raw: line });
      }
    });
    if (!paths.length && wns === null) throw new Error("no slack lines found - paste STA path lines with 'slack <value> ns'");
    paths.sort(function (a, b) { return a.slackNs - b.slackNs; });
    var viol = paths.filter(function (p) { return p.slackNs < 0; });
    return { paths: paths, violations: viol,
      wnsNs: wns !== null ? wns : (paths.length ? paths[0].slackNs : null),
      tnsNs: tns !== null ? tns : viol.reduce(function (s, p) { return s + p.slackNs; }, 0) };
  }
  function fixFor(p) {
    var mag = Math.abs(p.slackNs);
    var frac = p.periodNs ? mag / p.periodNs : null;
    var out = [];
    if (frac !== null && frac > 0.25) out.push("Violation is " + Math.round(frac * 100) + "% of the period: likely architectural - add a pipeline stage or retime registers across the logic.");
    else if (frac !== null && frac > 0.05) out.push("Moderate violation: try retiming, logic restructuring, or upsizing cells on the critical path before adding latency.");
    else out.push("Small violation: cell upsizing, VT swap (LVT), or placement/floorplan tightening may close it - check area/leakage cost.");
    out.push("Confirm the constraint is real: check clock definitions, generated clocks, IO delays and uncertainty on this path.");
    out.push("Multicycle/false-path exception is only a CANDIDATE if the design intent allows it - designer must confirm, never assume.");
    if (/cdc|sync|async/i.test(p.raw)) out.push("Path looks like a CDC crossing: it should be constrained as async with a synchroniser, not timed as a normal path.");
    return out;
  }
  var PRESETS = [
    { id: "vlsi-spec-rtl-pack", name: "Spec → RTL + testbench pack", short: "Spec to RTL pack",
      accept: ".txt,.md,.csv", multiple: false, blog: "pipeline-vlsi-spec-rtl-pack",
      desc: "Drop a module spec (ports, clock, reset, vectors) and download a SystemVerilog RTL skeleton, self-checking testbench and checklist.",
      steps: ["Parse spec", "Generate RTL skeleton", "Generate testbench", "Build pack"] },
    { id: "vlsi-timing-fix-pack", name: "Timing report → fix pack", short: "Timing fix pack",
      accept: ".txt,.rpt,.log", multiple: false, blog: "pipeline-vlsi-timing-fix-pack",
      desc: "Drop an STA report excerpt and get violations ranked by slack with a per-path fix checklist. SDC exceptions are flagged as candidates, never asserted.",
      steps: ["Parse timing report", "Rank violations", "Build fix checklist", "Build pack"] }
  ];
  function stepChains() {
    return {
      "vlsi-spec-rtl-pack": [
        async function (inp) {
          var text = await fileText(inp.files[0]);
          var spec = parseSpec(text);
          return { kind: "spec", name: spec.module, parsed: spec,
            note: spec.module + ": " + spec.ports.length + " ports, " + spec.vectors.length + " vectors" };
        },
        async function (cur) { cur.rtl = genRtl(cur.parsed); return cur; },
        async function (cur) { cur.tb = genTb(cur.parsed); return cur; },
        async function (cur) {
          var s = cur.parsed;
          var checklist = "# " + s.module + " spec checklist\n\n- Clock: " + (s.clock ? s.clock.name + " @ " + s.clock.freqMHz + " MHz" : "assumed clk 100 MHz - confirm") +
            "\n- Reset: " + (s.reset ? s.reset.name + " " + (s.reset.activeLow ? "active-low" : "active-high") + " " + (s.reset.async ? "async" : "sync") : "none in spec - confirm") +
            "\n- Ports: " + s.ports.map(function (p) { return p.name + " " + p.dir + "[" + p.width + "]"; }).join(", ") +
            "\n\n## Limits, honestly\n- Skeleton only: datapath is TODO, no behaviour was invented.\n- Simulate with a real simulator; add assertions and coverage.\n- Check reset synchronisation and CDC crossings separately.\n";
          return { kind: "pack", name: s.module + "-rtl-pack",
            downloads: [textFile(s.module + ".sv", cur.rtl), textFile(s.module + "_tb.sv", cur.tb), textFile("spec-checklist.md", checklist)],
            note: "RTL + testbench + checklist ready. Skeleton only - review and simulate." };
        }
      ],
      "vlsi-timing-fix-pack": [
        async function (inp) {
          var text = await fileText(inp.files[0]);
          var rep = parseTiming(text);
          return { kind: "timing", name: "timing-report", parsed: rep,
            note: rep.paths.length + " paths, " + rep.violations.length + " violating, WNS " + rep.wnsNs.toFixed(3) + " ns" };
        },
        async function (cur) { return cur; },
        async function (cur) { return cur; },
        async function (cur) {
          var rep = cur.parsed;
          var csv = "start,end,slack_ns,period_ns\n" + rep.paths.map(function (p) {
            return [p.start, p.end, p.slackNs.toFixed(3), p.periodNs === null ? "" : p.periodNs.toFixed(3)].join(",");
          }).join("\n") + "\n";
          var md = "# Timing fix pack\n\nWNS " + rep.wnsNs.toFixed(3) + " ns, TNS " + rep.tnsNs.toFixed(3) + " ns, " +
            rep.violations.length + " violating of " + rep.paths.length + " paths.\n";
          rep.violations.forEach(function (p, i) {
            md += "\n## " + (i + 1) + ". " + p.start + " -> " + p.end + " (slack " + p.slackNs.toFixed(3) + " ns)\n" +
              fixFor(p).map(function (f) { return "- " + f; }).join("\n") + "\n";
          });
          if (!rep.violations.length) md += "\nNo violations in the pasted paths. Check the report covered all corners and clocks.\n";
          md += "\n## Limits, honestly\n- Parsed from the pasted excerpt only; full STA sign-off needs the real tool, all corners, SI and OCV/AOCV/POCV settings.\n- Exception candidates require designer confirmation.\n";
          return { kind: "pack", name: "timing-fix-pack",
            downloads: [textFile("timing-summary.csv", csv, "text/csv;charset=utf-8"), textFile("timing-fix-pack.md", md)],
            note: rep.violations.length + " violations ranked. Candidates flagged, not asserted." };
        }
      ]
    };
  }
  return { PRESETS: PRESETS, stepChains: stepChains, parseSpec: parseSpec, genRtl: genRtl, genTb: genTb, parseTiming: parseTiming, fixFor: fixFor };
});
