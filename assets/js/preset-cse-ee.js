/* Stackpile CSE + Electrical preset pipelines (13 Dec 2026).
   Two chains, same contract as preset-pipelines.js: step fns receive the
   previous output {kind,name,blob?,downloads?,note?}. On-device only.
   Electrical output is preliminary sizing — a licensed electrician/engineer
   must verify against local code before installation. */
(function (root, factory) {
  "use strict";
  var api = factory(root);
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.StackpilePipelinesCSEEE = api;
})(typeof self !== "undefined" ? self : typeof globalThis !== "undefined" ? globalThis : this, function (root) {
  "use strict";
  function blobOf(text, type) {
    try { return new Blob([text], { type: type || "text/plain;charset=utf-8" }); }
    catch (e) { return null; }
  }
  function textFile(name, text, type) {
    return { name: name, text: text, blob: blobOf(text, type || "text/plain;charset=utf-8") };
  }
  async function fileText(file) {
    if (file && typeof file.text === "function") return file.text();
    if (file && file.bytes) return new TextDecoder().decode(file.bytes);
    return new TextDecoder().decode(await file.arrayBuffer());
  }
  function ipToInt(ip) {
    var p = String(ip).trim().split(".");
    if (p.length !== 4) throw new Error("bad IPv4 address: " + ip);
    var n = 0;
    for (var i = 0; i < 4; i++) {
      var o = Number(p[i]);
      if (!/^\d+$/.test(p[i].trim()) || o < 0 || o > 255) throw new Error("bad IPv4 octet in " + ip);
      n = n * 256 + o;
    }
    return n >>> 0;
  }
  function intToIp(n) {
    return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join(".");
  }
  function maskOf(prefix) { return prefix === 0 ? 0 : (0xFFFFFFFF << (32 - prefix)) >>> 0; }

  /* VLSM: base CIDR + [{name,hosts}] -> largest-first allocation. */
  function vlsmAllocate(baseCidr, needs) {
    var m = String(baseCidr).trim().match(/^(\d+\.\d+\.\d+\.\d+)\/(\d{1,2})$/);
    if (!m) throw new Error("base network must look like 192.168.1.0/24");
    var base = ipToInt(m[1]), prefix = Number(m[2]);
    if (prefix > 30) throw new Error("base prefix must be /30 or larger block (smaller number)");
    var network = (base & maskOf(prefix)) >>> 0;
    var total = Math.pow(2, 32 - prefix);
    var sorted = needs.slice().sort(function (a, b) { return b.hosts - a.hosts; });
    var cursor = network, out = [];
    sorted.forEach(function (need) {
      var hosts = Math.max(1, Math.floor(need.hosts));
      var bits = Math.ceil(Math.log2(hosts + 2));
      var size = Math.pow(2, bits), pfx = 32 - bits;
      if (cursor + size > network + total)
        throw new Error("not enough space in " + baseCidr + " for '" + need.name + "' (" + hosts + " hosts)");
      out.push({
        name: need.name, hostsNeeded: hosts, network: intToIp(cursor), prefix: pfx,
        mask: intToIp(maskOf(pfx)), firstHost: intToIp(cursor + 1),
        lastHost: intToIp(cursor + size - 2), broadcast: intToIp(cursor + size - 1),
        usable: size - 2, wasted: size - 2 - hosts
      });
      cursor += size;
    });
    return { base: intToIp(network) + "/" + prefix, totalAddresses: total,
      usedAddresses: cursor - network, freeAddresses: network + total - cursor,
      nextFree: cursor < network + total ? intToIp(cursor) : null, subnets: out };
  }
  function parseVlsmInput(text) {
    var lines = String(text).split(/\r?\n/).map(function (l) { return l.trim(); })
      .filter(function (l) { return l && l[0] !== "#"; });
    if (!lines.length) throw new Error("file is empty — first line: base CIDR, then name,hosts rows");
    var base = lines[0].replace(/^base\s*[:=]?\s*/i, "");
    var needs = [];
    lines.slice(1).forEach(function (l, i) {
      if (/^name\s*,\s*hosts$/i.test(l)) return;
      var parts = l.split(/[,\t;]/).map(function (x) { return x.trim(); });
      var hosts = Number(parts[parts.length - 1]);
      var name = parts.slice(0, -1).join(" ") || ("Subnet " + (i + 1));
      if (!(hosts > 0)) throw new Error("row '" + l + "' needs a positive host count, e.g. Sales,50");
      needs.push({ name: name, hosts: hosts });
    });
    if (!needs.length) throw new Error("add at least one name,hosts row under the base CIDR");
    return { base: base, needs: needs };
  }

  /* Electrical: load list -> demand -> cable + breaker + voltage drop.
     Ampacity table: indicative Cu PVC single-core in conduit, 30C ambient —
     labelled as assumption in output; user must verify local code/table. */
  var CU_AMPACITY = [[1.5, 15], [2.5, 21], [4, 28], [6, 36], [10, 50], [16, 66], [25, 83], [35, 103], [50, 125]];
  var AL_AMPACITY = [[2.5, 16], [4, 22], [6, 29], [10, 40], [16, 53], [25, 67], [35, 83], [50, 100]];
  var MCB_SIZES = [6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125];
  function parseLoadInput(text) {
    var opts = { voltage: 230, phases: 1, pf: 0.9, diversity: 0.8, lengthM: 30, material: "Cu", dropLimitPct: 3 };
    var loads = [];
    String(text).split(/\r?\n/).forEach(function (raw) {
      var l = raw.trim();
      if (!l || l[0] === "#") return;
      var kv = l.match(/^(voltage|phases|pf|diversity|length|material|dropLimit)\s*[:=]\s*(\S+)$/i);
      if (kv) {
        var k = kv[1].toLowerCase(), v = kv[2];
        if (k === "material") opts.material = /^al/i.test(v) ? "Al" : "Cu";
        else if (k === "length") opts.lengthM = Number(v);
        else if (k === "droplimit") opts.dropLimitPct = Number(v);
        else opts[k] = Number(v);
        return;
      }
      if (/^name\s*,\s*qty/i.test(l)) return;
      var p = l.split(/[,\t;]/).map(function (x) { return x.trim(); });
      var qty = Number(p[1]), watts = Number(p[2]);
      if (!p[0] || !(qty > 0) || !(watts > 0))
        throw new Error("load row '" + l + "' must be name,qty,watts e.g. AC 1.5T,2,1500");
      loads.push({ name: p[0], qty: qty, watts: watts, totalW: qty * watts });
    });
    if (!loads.length) throw new Error("add load rows: name,qty,watts (options like voltage=230, length=30 optional)");
    if (!(opts.voltage > 0) || !(opts.pf > 0 && opts.pf <= 1) || !(opts.lengthM > 0))
      throw new Error("check options: voltage>0, 0<pf<=1, length>0");
    if (opts.phases !== 1 && opts.phases !== 3) throw new Error("phases must be 1 or 3");
    if (!(opts.diversity > 0 && opts.diversity <= 1)) throw new Error("diversity must be between 0 and 1");
    return { opts: opts, loads: loads };
  }
  function sizeElectrical(input) {
    var o = input.opts;
    var connectedW = input.loads.reduce(function (a, l) { return a + l.totalW; }, 0);
    var demandW = connectedW * o.diversity;
    var current = o.phases === 3
      ? demandW / (Math.sqrt(3) * o.voltage * o.pf)
      : demandW / (o.voltage * o.pf);
    var designCurrent = current * 1.25;
    var table = o.material === "Al" ? AL_AMPACITY : CU_AMPACITY;
    var rho = o.material === "Al" ? 0.0282 : 0.0175; /* ohm·mm2/m at 20C */
    var chosen = null;
    for (var i = 0; i < table.length; i++) {
      var size = table[i][0], amp = table[i][1];
      if (amp < designCurrent) continue;
      var rPerM = rho / size;
      var dropV = o.phases === 3
        ? Math.sqrt(3) * current * o.lengthM * rPerM * o.pf
        : 2 * current * o.lengthM * rPerM * o.pf;
      var dropPct = dropV / o.voltage * 100;
      chosen = { sizeMm2: size, ampacityA: amp, dropV: dropV, dropPct: dropPct };
      if (dropPct <= o.dropLimitPct) break;
    }
    if (!chosen) throw new Error("load too large for the built-in cable table — split the load or use a busbar design");
    var breaker = MCB_SIZES.filter(function (b) { return b >= designCurrent && b <= chosen.ampacityA; })[0] || null;
    return { connectedW: connectedW, demandW: demandW, currentA: current,
      designCurrentA: designCurrent, cable: chosen, breakerA: breaker,
      dropOk: chosen.dropPct <= o.dropLimitPct, opts: o, loads: input.loads };
  }

  var PRESETS = [
    { id: "vlsm-network-plan", name: "IP block → VLSM subnet plan pack",
      short: "Base CIDR + host needs → VLSM allocation → CSV + report",
      accept: ".txt,.csv,text/plain,text/csv", multiple: false,
      blog: "pipeline-vlsm-subnet-plan",
      desc: "Drop a text/CSV file: first line the base CIDR (192.168.1.0/24), then name,hosts rows. Get a largest-first VLSM allocation with masks, ranges, waste and free space as CSV + report.",
      steps: ["Read needs file", "Sort largest first", "Allocate VLSM blocks", "CSV + plan report"] },
    { id: "load-cable-sizing-report", name: "Load list → cable + breaker sizing report",
      short: "Appliance loads → demand current → cable size + MCB + voltage drop",
      accept: ".txt,.csv,text/plain,text/csv", multiple: false,
      blog: "pipeline-load-cable-breaker-sizing",
      desc: "Drop a load list (name,qty,watts, optional voltage/pf/length lines). Get demand load, design current, cable size, MCB rating and voltage-drop check as a report + CSV. Preliminary sizing only.",
      steps: ["Read load list", "Demand + design current", "Cable + breaker sizing", "Voltage-drop report"] }
  ];

  function stepChains() {
    return {
      "vlsm-network-plan": [
        async function (inp) {
          if (!inp.files.length) throw new Error("choose the needs .txt/.csv file first");
          var parsed = parseVlsmInput(await fileText(inp.files[0]));
          return { kind: "needs", name: inp.files[0].name, parsed: parsed,
            note: parsed.needs.length + " subnet(s) from " + parsed.base };
        },
        async function (cur) {
          var plan = vlsmAllocate(cur.parsed.base, cur.parsed.needs);
          return { kind: "plan", name: cur.name, plan: plan,
            note: plan.subnets.length + " allocated, " + plan.freeAddresses + " addresses free" };
        },
        async function (cur) {
          var p = cur.plan;
          var csv = "name,hosts_needed,network,prefix,mask,first_host,last_host,broadcast,usable,wasted\n" +
            p.subnets.map(function (s) {
              return [s.name, s.hostsNeeded, s.network, "/" + s.prefix, s.mask, s.firstHost,
                s.lastHost, s.broadcast, s.usable, s.wasted].join(",");
            }).join("\n") + "\n";
          var md = "# VLSM plan for " + p.base + "\n\n" +
            p.subnets.map(function (s) {
              return "- **" + s.name + "** (" + s.hostsNeeded + " hosts): " + s.network + "/" + s.prefix +
                " mask " + s.mask + ", usable " + s.firstHost + "–" + s.lastHost +
                ", broadcast " + s.broadcast + ", wasted " + s.wasted;
            }).join("\n") +
            "\n\nUsed " + p.usedAddresses + " of " + p.totalAddresses + " addresses; " +
            p.freeAddresses + " free" + (p.nextFree ? " from " + p.nextFree : "") +
            ".\nLargest-first allocation keeps blocks aligned. Reserve growth space before deploying.\n";
          var files = [textFile("vlsm-plan.csv", csv, "text/csv;charset=utf-8"),
                       textFile("vlsm-plan.md", md)];
          return { kind: "pack", name: "vlsm-plan", downloads: files.map(function (f) {
              return { name: f.name, blob: f.blob }; }),
            note: p.subnets.length + " subnets, " + p.freeAddresses + " addresses left free" };
        }
      ],
      "load-cable-sizing-report": [
        async function (inp) {
          if (!inp.files.length) throw new Error("choose the load-list .txt/.csv file first");
          var parsed = parseLoadInput(await fileText(inp.files[0]));
          return { kind: "loads", name: inp.files[0].name, parsed: parsed,
            note: parsed.loads.length + " load row(s)" };
        },
        async function (cur) {
          var r = sizeElectrical(cur.parsed);
          return { kind: "sizing", name: cur.name, result: r,
            note: "demand " + (r.demandW / 1000).toFixed(2) + " kW, design current " +
              r.designCurrentA.toFixed(1) + " A" };
        },
        async function (cur) {
          var r = cur.result, o = r.opts;
          var md = "# Cable + breaker sizing (preliminary)\n\n" +
            "- Connected load: " + r.connectedW + " W; diversity " + o.diversity +
            " → demand " + Math.round(r.demandW) + " W\n" +
            "- Supply: " + o.voltage + " V, " + o.phases + "-phase, pf " + o.pf +
            " → current " + r.currentA.toFixed(2) + " A, design (x1.25) " + r.designCurrentA.toFixed(2) + " A\n" +
            "- Cable: " + r.cable.sizeMm2 + " mm² " + o.material + " (indicative ampacity " +
            r.cable.ampacityA + " A, PVC in conduit, 30°C — verify your local table/code)\n" +
            "- Breaker: " + (r.breakerA ? r.breakerA + " A MCB" : "no standard MCB fits — recheck") + "\n" +
            "- Voltage drop over " + o.lengthM + " m: " + r.cable.dropV.toFixed(2) + " V (" +
            r.cable.dropPct.toFixed(2) + "%, limit " + o.dropLimitPct + "% — " +
            (r.dropOk ? "OK" : "OVER LIMIT, upsize cable") + ")\n\n" +
            "Loads:\n" + r.loads.map(function (l) {
              return "- " + l.name + ": " + l.qty + " × " + l.watts + " W = " + l.totalW + " W";
            }).join("\n") +
            "\n\nPreliminary sizing only. A licensed electrician/engineer must verify ampacity, " +
            "installation method, grouping/temperature derating, fault level and local code (e.g. IS 732 / IEC 60364) before installation.\n";
          var csv = "item,value\nconnected_w," + r.connectedW + "\ndemand_w," + Math.round(r.demandW) +
            "\ncurrent_a," + r.currentA.toFixed(2) + "\ndesign_current_a," + r.designCurrentA.toFixed(2) +
            "\ncable_mm2," + r.cable.sizeMm2 + "\nmaterial," + o.material +
            "\nbreaker_a," + (r.breakerA || "") + "\ndrop_v," + r.cable.dropV.toFixed(2) +
            "\ndrop_pct," + r.cable.dropPct.toFixed(2) + "\n";
          var files = [textFile("cable-sizing-report.md", md),
                       textFile("cable-sizing.csv", csv, "text/csv;charset=utf-8")];
          return { kind: "pack", name: "cable-sizing", downloads: files.map(function (f) {
              return { name: f.name, blob: f.blob }; }),
            note: r.cable.sizeMm2 + " mm² " + o.material + ", " +
              (r.breakerA ? r.breakerA + " A MCB, " : "") + "drop " + r.cable.dropPct.toFixed(2) + "%" };
        }
      ]
    };
  }

  return { PRESETS: PRESETS, stepChains: stepChains,
    vlsmAllocate: vlsmAllocate, parseVlsmInput: parseVlsmInput,
    parseLoadInput: parseLoadInput, sizeElectrical: sizeElectrical };
});
