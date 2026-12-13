/* Stackpile Civil Wave 1 preset pipeline (13 Dec 2026).
   BOQ chain: dimensions CSV/Excel -> quantities -> your rates -> BOQ pack.
   Same contract as preset-de-wavea.js: step fns receive previous output
   {kind,name,blob?,downloads?,note?}. Everything runs on this device.
   Rates come only from the user's file: a blank rate stays blank in the
   BOQ and is flagged, never filled with an invented market rate.
   Preliminary estimation only - not structural design; verify with a
   licensed engineer and current IS codes / your contract.
   Pure helpers exported for Node tests (UMD tail). No perf tricks. */
(function (root, factory) {
  "use strict";
  var api = factory(root);
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.StackpilePipelinesCivilWave1 = api;
})(typeof self !== "undefined" ? self : typeof globalThis !== "undefined" ? globalThis : this, function (root) {
  "use strict";

  var PRESETS = [
    { id: "civil-boq-estimate", name: "Room dims → BOQ → cost estimate",
      short: "Dims CSV → Quantities → Your rates → BOQ pack",
      accept: ".csv,.tsv,.xlsx,.xls,text/csv", multiple: false,
      blog: "pipeline-civil-boq-quantity-cost-estimate",
      desc: "Drop a CSV of items (item,type,length_m,width_m,height_m,quantity,rate) and download a BOQ pack: quantities, amounts at YOUR rates, estimate summary and README. Types: concrete, brick, plaster, tiles, paint, excavation, steel, generic. Blank rates stay blank and flagged - no invented market rates.",
      steps: ["Read dimensions file", "Compute quantities", "Apply your rates", "BOQ pack ZIP"] }
  ];

  function base(name) { return String(name || "file").replace(/\.[^.]*$/, "") || "file"; }
  function parseCSV(text) {
    text = String(text == null ? "" : text).replace(/^\uFEFF/, "");
    var first = text.split(/\r?\n/)[0] || "", counts = { ",": 0, ";": 0, "\t": 0 }, q0 = false;
    for (var k = 0; k < first.length; k++) {
      var ch = first[k];
      if (ch === '"') q0 = !q0; else if (!q0 && counts[ch] !== undefined) counts[ch]++;
    }
    var delim = counts[";"] > counts[","] ? ";" : (counts["\t"] > counts[","] ? "\t" : ",");
    var rows = [], row = [], cur = "", q = false, fieldStart = true;
    function endRow() { row.push(cur); rows.push(row); row = []; cur = ""; fieldStart = true; }
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; }
        else cur += c;
      } else if (c === '"' && fieldStart) { q = true; fieldStart = false; }
      else if (c === delim) { row.push(cur); cur = ""; fieldStart = true; }
      else if (c === "\n") endRow();
      else if (c !== "\r") { cur += c; fieldStart = false; }
    }
    if (cur !== "" || row.length) endRow();
    return rows.filter(function (r) { return !(r.length === 1 && r[0] === ""); });
  }
  function csvCell(v) {
    var s = String(v == null ? "" : v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function rowsToCsv(rows) {
    return rows.map(function (r) { return r.map(csvCell).join(","); }).join("\n") + "\n";
  }
  function num(x) { var n = parseFloat(String(x == null ? "" : x).replace(/,/g, "")); return isNaN(n) ? 0 : n; }
  function r2(n) { return Math.round(n * 100) / 100; }

  /* Quantity rules (stated in the estimate, IS 1200 measurement spirit):
     concrete/brick/excavation: L x W x H x count, unit m3
     plaster/paint: L x H x count, unit m2 (width column ignored)
     tiles: L x W x count, unit m2
     steel: quantity column is kg directly
     generic: quantity column as-is, unit from unit column or "nos" */
  function computeBoq(rows) {
    if (!rows || rows.length < 2) throw new Error("this file needs a header row and at least one item row");
    var head = rows[0].map(function (h) { return String(h || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, ""); });
    function col(names) { for (var i = 0; i < names.length; i++) { var j = head.indexOf(names[i]); if (j >= 0) return j; } return -1; }
    var ci = {
      item: col(["item", "description", "name", "work"]),
      type: col(["type", "kind"]),
      l: col(["length_m", "length", "l"]),
      w: col(["width_m", "width", "w"]),
      h: col(["height_m", "height", "thickness_m", "depth_m", "h"]),
      qty: col(["quantity", "qty", "count", "nos"]),
      rate: col(["rate", "rate_rs", "unit_rate"]),
      unit: col(["unit", "uom"])
    };
    if (ci.item < 0 || ci.type < 0)
      throw new Error("header must include item and type columns (item,type,length_m,width_m,height_m,quantity,rate)");
    var items = [], warnings = [];
    for (var r = 1; r < rows.length; r++) {
      var row = rows[r];
      function get(i) { return i >= 0 ? String(row[i] == null ? "" : row[i]).trim() : ""; }
      var item = get(ci.item), type = get(ci.type).toLowerCase();
      if (!item && !type) continue;
      var L = num(get(ci.l)), W = num(get(ci.w)), H = num(get(ci.h));
      var count = ci.qty >= 0 && get(ci.qty) !== "" ? num(get(ci.qty)) : 1;
      var rateRaw = get(ci.rate), rate = rateRaw === "" ? null : num(rateRaw);
      var qty = null, unit = get(ci.unit) || "", how = "";
      if (type === "concrete" || type === "brick" || type === "excavation" || type === "pcc") {
        qty = L * W * H * count; unit = unit || "m3"; how = L + " x " + W + " x " + H + " x " + count;
      } else if (type === "plaster" || type === "paint") {
        qty = L * H * count; unit = unit || "m2"; how = L + " x " + H + " x " + count;
      } else if (type === "tiles" || type === "flooring") {
        qty = L * W * count; unit = unit || "m2"; how = L + " x " + W + " x " + count;
      } else if (type === "steel") {
        qty = count; unit = unit || "kg"; how = "quantity column (kg)";
      } else if (type === "generic") {
        qty = count; unit = unit || "nos"; how = "quantity column";
      } else {
        warnings.push("row " + (r + 1) + " (" + item + "): unknown type \"" + type + "\" - treated as generic quantity");
        qty = count; unit = unit || "nos"; how = "quantity column (unknown type)";
      }
      if (!(qty > 0)) warnings.push("row " + (r + 1) + " (" + item + "): quantity is zero - check dimensions");
      if (rate === null) warnings.push("row " + (r + 1) + " (" + item + "): no rate entered - amount left blank, not estimated");
      items.push({ item: item || ("Item " + r), type: type, qty: r2(qty), unit: unit, how: how,
        rate: rate, amount: rate === null ? null : r2(qty * rate) });
    }
    if (!items.length) throw new Error("no item rows found under the header");
    var subtotal = items.reduce(function (s, it) { return s + (it.amount || 0); }, 0);
    var unpriced = items.filter(function (it) { return it.rate === null; }).length;
    return { items: items, subtotal: r2(subtotal), unpriced: unpriced, warnings: warnings };
  }

  function boqCsv(boq) {
    var rows = [["S.No", "Item", "Type", "Quantity", "Unit", "Rate (Rs, yours)", "Amount (Rs)", "How quantity was computed"]];
    boq.items.forEach(function (it, i) {
      rows.push([i + 1, it.item, it.type, it.qty, it.unit,
        it.rate === null ? "" : it.rate, it.amount === null ? "" : it.amount, it.how]);
    });
    rows.push(["", "SUBTOTAL (priced items only)", "", "", "", "", boq.subtotal, ""]);
    if (boq.unpriced) rows.push(["", boq.unpriced + " item(s) have no rate - subtotal excludes them", "", "", "", "", "", ""]);
    return rowsToCsv(rows);
  }

  function estimateMd(boq, sourceName) {
    var lines = ["# BOQ cost estimate", "",
      "Source file: " + sourceName + " (processed on this device, nothing uploaded).",
      "Rates are exactly as entered in your file. Blank rates stay blank - Stackpile supplies no market rates.",
      "Preliminary estimation only - not structural design. Verify quantities and rates with a licensed engineer and your contract.", "",
      "| # | Item | Qty | Unit | Rate (Rs) | Amount (Rs) |", "|---|---|---|---|---|---|"];
    boq.items.forEach(function (it, i) {
      lines.push("| " + (i + 1) + " | " + it.item.replace(/\|/g, "/") + " | " + it.qty + " | " + it.unit +
        " | " + (it.rate === null ? "(no rate)" : it.rate) + " | " + (it.amount === null ? "" : it.amount) + " |");
    });
    lines.push("", "**Subtotal (priced items only): Rs " + boq.subtotal.toLocaleString("en-IN") + "**");
    if (boq.unpriced) lines.push("", boq.unpriced + " item(s) have no rate and are excluded from the subtotal.");
    lines.push("", "GST/taxes, contingency, labour/material split and escalation are not added unless your rates already include them.",
      "", "Quantity rules: concrete/brick/excavation/PCC = L x W x H x count (m3); plaster/paint = L x H x count (m2); tiles = L x W x count (m2); steel/generic = quantity column.");
    if (boq.warnings.length) lines.push("", "Warnings:", boq.warnings.map(function (w) { return "- " + w; }).join("\n"));
    return lines.join("\n") + "\n";
  }

  var SAMPLE_CSV = [
    "item,type,length_m,width_m,height_m,quantity,rate",
    "Slab concrete M20,concrete,10,10,0.15,1,6500",
    "External wall brickwork,brick,10,0.23,3,1,",
    "Internal plaster,plaster,10,,3,2,350",
    "Floor tiles,tiles,5,4,,1,1200",
    "Foundation excavation,excavation,10,5,1.5,1,450",
    "Reinforcement steel,steel,,,,850,72"
  ].join("\n") + "\n";

  /* ---------------- engines (injectable, DE Wave A pattern) ---------------- */
  function blobOf(bytes, type) { return new Blob([bytes], { type: type }); }
  async function fileText(file) {
    if (file && typeof file.text === "function") return file.text();
    if (file && file.bytes) return new TextDecoder().decode(file.bytes);
    return new TextDecoder().decode(await file.arrayBuffer());
  }
  async function fileBytes(file) {
    if (file && file.bytes) return file.bytes;
    return new Uint8Array(await file.arrayBuffer());
  }
  async function zipPack(files, zipName, eng) {
    var make = eng && eng.makeZip;
    if (!make && root.JSZip) {
      make = async function (fs) {
        var zip = new root.JSZip();
        for (var i = 0; i < fs.length; i++) {
          var f = fs[i], data = f.text != null ? f.text : f.bytes;
          if (data == null && f.blob && f.blob.arrayBuffer)
            data = new Uint8Array(await f.blob.arrayBuffer());
          zip.file(f.name, data == null ? "" : data);
        }
        return zip.generateAsync({ type: "blob", compression: "DEFLATE" });
      };
    }
    if (!make) {
      return { blob: null, downloads: files.map(function (f) {
          return { name: f.name, blob: f.blob }; }),
        note: "ZIP library not loaded - " + files.length + " files offered individually instead" };
    }
    var blob = await make(files);
    return { blob: blob, downloads: [{ name: zipName, blob: blob }], note: "" };
  }
  function textFile(name, text, type) {
    return { name: name, text: text, blob: blobOf(text, type || "text/plain;charset=utf-8") };
  }
  var xlsxPromise = null;
  function loadXlsx() {
    if (root.XLSX) return Promise.resolve(root.XLSX);
    if (root.OFFICE && typeof root.OFFICE.load === "function")
      return root.OFFICE.load("xlsx").then(function () { return root.XLSX; });
    if (typeof document === "undefined")
      return Promise.reject(new Error("Excel support is not available here - save the sheet as CSV and re-run"));
    if (!xlsxPromise) xlsxPromise = new Promise(function (resolve, reject) {
      var sc = document.createElement("script");
      sc.src = "/assets/vendor/xlsx.full.min.js" + (root.__SPV ? "?v=" + root.__SPV : "");
      sc.onload = function () { root.XLSX ? resolve(root.XLSX) : reject(new Error("spreadsheet engine did not initialise")); };
      sc.onerror = function () { xlsxPromise = null; reject(new Error("the spreadsheet engine could not load - reload and try again, or save as CSV")); };
      document.head.appendChild(sc);
    });
    return xlsxPromise;
  }
  var engines = {
    readTable: async function (file) {
      var name = String(file.name || "").toLowerCase();
      if (/\.(xlsx|xls)$/.test(name)) {
        var XLSX = await loadXlsx();
        var wb = XLSX.read(await fileBytes(file), { type: "array" });
        var sheetName = wb.SheetNames[0];
        if (!sheetName) throw new Error("that workbook has no sheets");
        var rows = XLSX.utils.sheet_to_json(wb.Sheets[sheetName],
          { header: 1, defval: "", raw: false })
          .map(function (r) { return r.map(function (c) { return String(c == null ? "" : c); }); });
        return { rows: rows, sheet: sheetName };
      }
      return { rows: parseCSV(await fileText(file)), sheet: null };
    },
    boqXlsx: async function (boq) {
      try {
        var XLSX = await loadXlsx();
        if (!XLSX) return null;
        var rows = [["S.No", "Item", "Type", "Quantity", "Unit", "Rate (Rs, yours)", "Amount (Rs)", "How quantity was computed"]];
        boq.items.forEach(function (it, i) {
          rows.push([i + 1, it.item, it.type, it.qty, it.unit, it.rate, it.amount, it.how]);
        });
        rows.push(["", "SUBTOTAL (priced items only)", "", "", "", "", boq.subtotal, ""]);
        var ws = XLSX.utils.aoa_to_sheet(rows);
        var wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "BOQ");
        return new Uint8Array(XLSX.write(wb, { type: "array", bookType: "xlsx" }));
      } catch (e) { return null; }
    }
  };

  function stepChains(eng) {
    eng = eng || engines;
    return {
      "civil-boq-estimate": [
        async function (inp) {
          if (!inp.files.length) throw new Error("choose a dimensions CSV or Excel file first");
          var f = inp.files[0];
          var r = await eng.readTable(f);
          if (r.rows.length < 2) throw new Error("this file needs a header row and at least one item row");
          return { kind: "rows", name: f.name, rows: r.rows,
            note: (r.rows.length - 1) + " item row(s)" + (r.sheet ? " (sheet: " + r.sheet + ")" : "") };
        },
        async function (cur) {
          var boq = computeBoq(cur.rows);
          return { kind: "boq", name: cur.name, boq: boq,
            note: boq.items.length + " item(s), " + boq.warnings.length + " warning(s)" };
        },
        async function (cur) {
          return { kind: "priced", name: cur.name, boq: cur.boq,
            note: cur.boq.unpriced
              ? cur.boq.unpriced + " item(s) without your rate - left blank, not estimated"
              : "all items priced at your rates; subtotal Rs " + cur.boq.subtotal.toLocaleString("en-IN") };
        },
        async function (cur) {
          var stem = base(cur.name) + "-boq";
          var files = [
            textFile(stem + ".csv", boqCsv(cur.boq), "text/csv;charset=utf-8"),
            textFile(stem + "-estimate.md", estimateMd(cur.boq, cur.name)),
            textFile("sample-input.csv", SAMPLE_CSV, "text/csv;charset=utf-8")
          ];
          var xlsx = eng.boqXlsx ? await eng.boqXlsx(cur.boq) : null;
          if (xlsx) files.push({ name: stem + ".xlsx", bytes: xlsx,
            blob: blobOf(xlsx, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet") });
          files.push(textFile("README.txt", [
            "BOQ pack from " + cur.name + ", generated on this device - nothing was uploaded.",
            xlsx ? "BOQ included as CSV + XLSX + Markdown estimate." : "BOQ included as CSV + Markdown estimate (Excel engine not loaded; the CSV opens in Excel).",
            "Rates are yours from the input file; blank rates were left blank and flagged.",
            "Preliminary estimation only - not structural design. Verify with a licensed engineer."
          ].join("\n") + "\n"));
          var pack = await zipPack(files, stem + "-pack.zip", eng);
          return { kind: "zip", name: stem + "-pack.zip", blob: pack.blob,
            downloads: pack.downloads, note: pack.note || files.length + " files in the pack" };
        }
      ]
    };
  }

  return {
    PRESETS: PRESETS, stepChains: stepChains, engines: engines, zipPack: zipPack,
    parseCSV: parseCSV, computeBoq: computeBoq, boqCsv: boqCsv,
    estimateMd: estimateMd, SAMPLE_CSV: SAMPLE_CSV
  };
});
