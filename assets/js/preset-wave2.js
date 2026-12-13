/* Stackpile Batch 1 Wave 2 preset pipelines — SNIPPET, not yet integrated.
   Six chains in the same shape as assets/js/preset-pipelines.js:
   step fns receive the previous output {blob,name,kind,rows?,note?},
   engines are injectable for Node tests, pure helpers are exported (UMD).
   Integration: merge PRESETS into preset-pipelines.js PRESETS, merge
   stepChains() output into its stepChains(), reuse its runSteps/panel.
   Engines already in the tree (verified 13 Dec 2026):
     - JSZip: lazy global via vendor-lazy.js (root.JSZip getter).
     - SheetJS: vendored assets/vendor/xlsx.full.min.js; loaded on demand
       by OFFICE.load("xlsx") (office-core.js) -> root.XLSX. NOT a boot
       global, so loadXlsx() below goes through OFFICE.load when present.
     - PDFLib / pdfjsLib: lazy globals; StackpilePipelines.engines has
       pdfText + csvReportPdf; StackpilePipelines has parseCSV/cleanRows/
       chartData/invoiceLocalExtract — reused when present.
     - AI background removal (U2-Net-lite, 4.6 MB model) exists ONLY as
       the /tool/ai-bgremove tool UI with its own download consent; there
       is no callable global. This snippet therefore does an honest
       canvas corner-colour key (like /tool/img-bgremove), labelled as
       such on the card, and points complex photos at ai-bgremove.
       Do NOT silently download the model inside a 1-click pipeline.
   No perf tricks: no async CSS, no minification, no font swaps. */
(function (root, factory) {
  "use strict";
  var api = factory(root);
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.StackpilePipelinesWave2 = api;
})(typeof self !== "undefined" ? self : typeof globalThis !== "undefined" ? globalThis : this, function (root) {
  "use strict";
  var SP = function () { return root.StackpilePipelines || null; };

  /* ---------------- pure helpers (tested in Node) ---------------- */
  function base(name) { return String(name || "file").replace(/\.[^.]*$/, "") || "file"; }
  function round2(n) { return Math.round((+n || 0) * 100) / 100; }
  function parseAmount(v) {
    if (typeof v === "number") return isFinite(v) ? v : NaN;
    var s = String(v == null ? "" : v).replace(/[,\s₹$€£%]/g, "")
      .replace(/^(?:Rs\.?|INR)/i, "").replace(/^\((.*)\)$/, "-$1");
    if (!/^-?\d+(\.\d+)?$/.test(s)) return NaN;
    return parseFloat(s);
  }
  /* Minimal CSV parse fallback; production path prefers
     StackpilePipelines.parseCSV (delimiter sniffing, quoting). */
  function parseCSV(text) {
    if (SP() && SP().parseCSV) return SP().parseCSV(text);
    text = String(text == null ? "" : text).replace(/^\uFEFF/, "");
    var rows = [], row = [], cur = "", q = false, fs = true;
    function endRow() { row.push(cur); rows.push(row); row = []; cur = ""; fs = true; }
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; }
        else cur += c;
      } else if (c === '"' && fs) { q = true; fs = false; }
      else if (c === ",") { row.push(cur); cur = ""; fs = true; }
      else if (c === "\n") endRow();
      else if (c !== "\r") { cur += c; fs = false; }
    }
    if (cur !== "" || row.length) endRow();
    return rows.filter(function (r) { return !(r.length === 1 && r[0] === ""); });
  }
  function csvCell(v) {
    var s = String(v == null ? "" : v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; /* spreadsheet formula injection */
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function rowsToCsv(rows) {
    if (SP() && SP().rowsToCsv) return SP().rowsToCsv(rows);
    return rows.map(function (r) { return r.map(csvCell).join(","); }).join("\r\n") + "\r\n";
  }
  function cleanRows(rows) {
    if (SP() && SP().cleanRows) return SP().cleanRows(rows);
    var seen = {}, out = [];
    rows.forEach(function (r, i) {
      var cells = r.map(function (c) { return String(c == null ? "" : c).trim(); });
      if (i && cells.every(function (c) { return c === ""; })) return;
      var k = cells.join("\u0001");
      if (i && seen[k]) return;
      seen[k] = 1; out.push(cells);
    });
    return { rows: out, stats: { inRows: rows.length, outRows: out.length } };
  }

  /* --- 1. product photo: corner-colour key (NOT AI) + sizes --- */
  /* Key out the median corner colour. tolerance = colour distance that
     becomes fully transparent; feather = soft band above it. Works for
     plain/white product backgrounds; busy backgrounds need ai-bgremove.
     rgba is a Uint8ClampedArray (canvas ImageData.data), mutated copy. */
  function keyOutBackground(rgba, width, height, opts) {
    opts = opts || {};
    var tol = opts.tolerance == null ? 42 : opts.tolerance;
    var feather = opts.feather == null ? 36 : opts.feather;
    var data = new Uint8ClampedArray(rgba);
    var corners = [[0, 0], [width - 1, 0], [0, height - 1], [width - 1, height - 1]];
    var samples = corners.map(function (p) {
      var i = (p[1] * width + p[0]) * 4;
      return [data[i], data[i + 1], data[i + 2]];
    });
    var key = [0, 1, 2].map(function (ch) {
      var v = samples.map(function (s) { return s[ch]; }).sort(function (a, b) { return a - b; });
      return (v[1] + v[2]) / 2;
    });
    var cleared = 0, total = width * height;
    for (var px = 0; px < total; px++) {
      var i = px * 4;
      var d = Math.sqrt(
        Math.pow(data[i] - key[0], 2) + Math.pow(data[i + 1] - key[1], 2) +
        Math.pow(data[i + 2] - key[2], 2));
      if (d <= tol) { data[i + 3] = 0; cleared++; }
      else if (d < tol + feather)
        data[i + 3] = Math.round(data[i + 3] * (d - tol) / feather);
    }
    return { data: data, key: key, clearedPct: total ? round2(cleared / total * 100) : 0 };
  }
  var MARKETPLACE_SIZES = [
    { id: "amazon-2000", label: "Amazon / main listing", w: 2000, h: 2000, bg: "#ffffff" },
    { id: "shopify-2048", label: "Shopify", w: 2048, h: 2048, bg: "#ffffff" },
    { id: "ebay-1600", label: "eBay", w: 1600, h: 1600, bg: "#ffffff" },
    { id: "etsy-2700x2025", label: "Etsy", w: 2700, h: 2025, bg: "#ffffff" },
    { id: "transparent-2000", label: "Transparent PNG", w: 2000, h: 2000, bg: null },
    { id: "thumb-600", label: "Thumbnail", w: 600, h: 600, bg: "#ffffff" }
  ];
  function fitContain(sw, sh, tw, th) {
    var s = Math.min(tw / sw, th / sh);
    var w = Math.max(1, Math.round(sw * s)), h = Math.max(1, Math.round(sh * s));
    return { w: w, h: h, x: Math.round((tw - w) / 2), y: Math.round((th - h) / 2) };
  }

  /* --- 2. logo brand kit --- */
  var BRAND_KIT = [
    { file: "favicon-16.png", w: 16, h: 16 }, { file: "favicon-32.png", w: 32, h: 32 },
    { file: "favicon-48.png", w: 48, h: 48 }, { file: "apple-touch-icon.png", w: 180, h: 180, bg: "#ffffff" },
    { file: "icon-192.png", w: 192, h: 192 }, { file: "icon-512.png", w: 512, h: 512 },
    { file: "og-image-1200x630.png", w: 1200, h: 630, bg: "#ffffff" },
    { file: "logo-1024.png", w: 1024, h: 1024 }
  ];
  function brandManifest(name) {
    return JSON.stringify({
      name: name || "My Site", short_name: name || "My Site",
      icons: [
        { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
        { src: "/icon-512.png", sizes: "512x512", type: "image/png" }
      ],
      display: "standalone", background_color: "#ffffff", theme_color: "#0e7a5f"
    }, null, 2) + "\n";
  }
  function brandSnippet(name) {
    return [
      "<!-- " + String(name || "Brand").replace(/[<>&"']/g, "") + " icons — generated by Stackpile -->",
      '<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">',
      '<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16.png">',
      '<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">',
      '<link rel="manifest" href="/site.webmanifest">',
      '<meta property="og:image" content="/og-image-1200x630.png">', ""
    ].join("\n");
  }

  /* --- 3/4. tabular: pivot, merge, dedupe --- */
  function pivotSummary(rows) {
    if (!rows || rows.length < 2) return { labels: [], values: [], valueCol: "", total: 0 };
    if (SP() && SP().chartData) {
      var c = SP().chartData(rows);
      return { labels: c.labels, values: c.values, valueCol: c.valueCol,
               total: round2(c.values.reduce(function (a, b) { return a + b; }, 0)) };
    }
    var sums = {}, order = [];
    rows.slice(1).forEach(function (r) {
      var v = parseAmount(r[1]);
      if (isNaN(v)) return;
      if (!(r[0] in sums)) { sums[r[0]] = 0; order.push(r[0]); }
      sums[r[0]] += v;
    });
    order.sort(function (a, b) { return sums[b] - sums[a]; });
    var top = order.slice(0, 12);
    return { labels: top, values: top.map(function (k) { return round2(sums[k]); }),
             valueCol: rows[0][1] || "value",
             total: round2(top.reduce(function (a, k) { return a + sums[k]; }, 0)) };
  }
  /* Merge row-sets with different column order/subsets: union of headers
     (first-seen order, case-insensitive match), missing cells blank,
     optional _source column naming the file each row came from. */
  function mergeRowSets(sets, opts) {
    opts = opts || {};
    var headers = [], index = {};
    sets.forEach(function (s) {
      var seenInSet = {};
      (s.rows[0] || []).forEach(function (h) {
        var name = String(h == null ? "" : h).trim() || "column";
        var k = name.toLowerCase();
        if (seenInSet[k]) { var n = 2; while (seenInSet[k + "_" + n]) n++; name = name + "_" + n; k = name.toLowerCase(); }
        seenInSet[k] = 1;
        if (!(k in index)) { index[k] = headers.length; headers.push(name); }
      });
    });
    if (opts.sourceColumn) headers.push("_source");
    var out = [headers], perFile = [];
    sets.forEach(function (s) {
      var seenInSet = {};
      var map = (s.rows[0] || []).map(function (h) {
        var name = String(h == null ? "" : h).trim() || "column";
        var k = name.toLowerCase();
        if (seenInSet[k]) { var n = 2; while (seenInSet[k + "_" + n]) n++; name = name + "_" + n; k = name.toLowerCase(); }
        seenInSet[k] = 1;
        return index[k];
      });
      var n = 0;
      s.rows.slice(1).forEach(function (r) {
        if (r.every(function (c) { return String(c == null ? "" : c).trim() === ""; })) return;
        var cells = headers.map(function () { return ""; });
        map.forEach(function (dest, src) {
          if (dest != null) cells[dest] = String(r[src] == null ? "" : r[src]).trim();
        });
        if (opts.sourceColumn) cells[headers.length - 1] = s.name || "";
        out.push(cells); n++;
      });
      perFile.push({ name: s.name || "", rows: n });
    });
    return { rows: out, perFile: perFile };
  }
  /* Dedupe data rows. keyCols: header names to key on (default: all
     columns except _source). Case/space-insensitive; first row wins. */
  function dedupeRows(rows, opts) {
    opts = opts || {};
    if (!rows.length) return { rows: [], removed: 0, kept: 0 };
    var head = rows[0];
    var cols = head.map(function (_, i) { return i; })
      .filter(function (i) { return String(head[i]).toLowerCase() !== "_source"; });
    if (opts.keyCols && opts.keyCols.length) {
      var wanted = opts.keyCols.map(function (k) { return String(k).toLowerCase(); });
      var picked = cols.filter(function (i) {
        return wanted.indexOf(String(head[i]).trim().toLowerCase()) >= 0;
      });
      if (picked.length) cols = picked;
    }
    var seen = {}, out = [head], removed = 0;
    rows.slice(1).forEach(function (r) {
      var key = cols.map(function (i) {
        return String(r[i] == null ? "" : r[i]).trim().toLowerCase().replace(/\s+/g, " ");
      }).join("\u0001");
      if (seen[key]) { removed++; return; }
      seen[key] = 1; out.push(r);
    });
    return { rows: out, removed: removed, kept: out.length - 1 };
  }

  /* --- 5. receipts -> expense report --- */
  function receiptRow(fields, sourceName) {
    fields = fields || {};
    return {
      date: fields.invoice_date || fields.date || "",
      vendor: fields.vendor || "",
      invoice_no: fields.invoice_no || "",
      total: parseAmount(fields.total),
      tax: parseAmount(fields.tax),
      source: sourceName || ""
    };
  }
  function expenseTotals(receipts) {
    var byVendor = {}, byMonth = {}, grand = 0, tax = 0, missing = 0;
    receipts.forEach(function (r) {
      if (isNaN(r.total)) { missing++; return; }
      grand += r.total;
      if (!isNaN(r.tax)) tax += r.tax;
      var v = r.vendor || "(unknown vendor)";
      byVendor[v] = round2((byVendor[v] || 0) + r.total);
      var m = monthKey(r.date);
      byMonth[m] = round2((byMonth[m] || 0) + r.total);
    });
    return { count: receipts.length, grandTotal: round2(grand), taxTotal: round2(tax),
             missingTotal: missing, byVendor: byVendor, byMonth: byMonth };
  }
  function monthKey(dateStr) {
    var s = String(dateStr || "").trim();
    var m = /^(\d{4})-(\d{1,2})/.exec(s) || /^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/.exec(s);
    if (!m) return "(no date)";
    if (m[1].length === 4) return m[1] + "-" + ("0" + m[2]).slice(-2);
    return m[3] + "-" + ("0" + m[2]).slice(-2); /* DD/MM/YYYY assumed, labelled in report */
  }
  function expenseRows(receipts, totals) {
    var rows = [["date", "vendor", "invoice_no", "total", "tax", "source_file"]];
    receipts.forEach(function (r) {
      rows.push([r.date, r.vendor, r.invoice_no,
        isNaN(r.total) ? "" : r.total.toFixed(2),
        isNaN(r.tax) ? "" : r.tax.toFixed(2), r.source]);
    });
    rows.push(["", "", "GRAND TOTAL", totals.grandTotal.toFixed(2),
               totals.taxTotal.toFixed(2), totals.count + " receipt(s)"]);
    return rows;
  }

  /* --- 6. GST invoices -> GSTR-1 style summary --- */
  var GSTIN_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
  function gstinChecksumOk(g) {
    var chars = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ", factor = 1, sum = 0;
    for (var i = 0; i < 14; i++) {
      var v = chars.indexOf(g[i]) * factor;
      factor = factor === 1 ? 2 : 1;
      sum += Math.floor(v / 36) + (v % 36);
    }
    return chars[(36 - (sum % 36)) % 36] === g[14];
  }
  function validGstin(g) {
    g = String(g || "").trim().toUpperCase();
    return GSTIN_RE.test(g) && gstinChecksumOk(g);
  }
  var GST_COLS = {
    gstin: /gstin|gst\s*no|buyer.*gst/i,
    invoice_no: /invoice\s*(no|number|#)|bill\s*no/i,
    invoice_date: /invoice\s*date|^date$/i,
    taxable: /taxable|sub\s*total|basic\s*value/i,
    cgst: /cgst(?!\s*rate)/i, sgst: /(sgst|utgst)(?!\s*rate)/i, igst: /igst(?!\s*rate)/i,
    rate: /rate|gst\s*%|tax\s*%/i,
    total: /grand\s*total|invoice\s*value|^total\b|total\s*(amount|value)/i,
    place: /place\s*of\s*supply|state/i
  };
  function gstColumnMap(header) {
    var map = {};
    Object.keys(GST_COLS).forEach(function (k) {
      for (var i = 0; i < header.length; i++) {
        if (GST_COLS[k].test(String(header[i] || "")) &&
            Object.keys(map).every(function (m) { return map[m] !== i; })) { map[k] = i; break; }
      }
    });
    return map;
  }
  /* Summary only — NOT a GSTR-1 JSON for the portal. B2B = buyer GSTIN
     present+valid; everything else B2C. Flags dupes, bad GSTINs, missing
     numbers and cross-foot mismatches (taxable+tax vs total, >1 rupee). */
  function gstSummary(rows) {
    if (!rows || rows.length < 2) throw new Error("no invoice rows found");
    var map = gstColumnMap(rows[0]);
    if (map.total == null && map.taxable == null)
      throw new Error("could not find a total or taxable-value column — check the header row");
    var seen = {}, flags = [];
    var agg = { b2b: blank(), b2c: blank(), byRate: {} };
    function blank() { return { count: 0, taxable: 0, cgst: 0, sgst: 0, igst: 0, total: 0 }; }
    function add(bucket, r) {
      bucket.count++; bucket.taxable += r.taxable; bucket.cgst += r.cgst;
      bucket.sgst += r.sgst; bucket.igst += r.igst; bucket.total += r.total;
    }
    rows.slice(1).forEach(function (r, idx) {
      var line = idx + 2;
      function cell(k) { return map[k] == null ? "" : String(r[map[k]] == null ? "" : r[map[k]]).trim(); }
      function amt(k) { var v = parseAmount(cell(k)); return isNaN(v) ? 0 : v; }
      var rec = { gstin: cell("gstin").toUpperCase(), no: cell("invoice_no"),
        date: cell("invoice_date"), taxable: amt("taxable"), cgst: amt("cgst"),
        sgst: amt("sgst"), igst: amt("igst"), total: amt("total"),
        rate: cell("rate").replace(/%$/, "") || "(unspecified)" };
      if (!rec.no && !rec.total && !rec.taxable) return;
      if (!rec.no) flags.push("Row " + line + ": missing invoice number");
      if (rec.no) {
        var dk = rec.no.toLowerCase() + "|" + rec.gstin;
        if (seen[dk]) flags.push("Row " + line + ": duplicate invoice " + rec.no);
        seen[dk] = 1;
      }
      var isB2b = !!rec.gstin;
      if (isB2b && !validGstin(rec.gstin)) {
        flags.push("Row " + line + ": GSTIN " + rec.gstin + " fails format/checksum — counted as B2C");
        isB2b = false;
      }
      var tax = rec.cgst + rec.sgst + rec.igst;
      if (rec.taxable && rec.total && Math.abs(rec.taxable + tax - rec.total) > 1)
        flags.push("Row " + line + ": taxable + tax (" + round2(rec.taxable + tax) +
          ") does not match total (" + round2(rec.total) + ")");
      add(isB2b ? agg.b2b : agg.b2c, rec);
      if (!agg.byRate[rec.rate]) agg.byRate[rec.rate] = blank();
      add(agg.byRate[rec.rate], rec);
    });
    [agg.b2b, agg.b2c].concat(Object.values(agg.byRate)).forEach(function (b) {
      ["taxable", "cgst", "sgst", "igst", "total"].forEach(function (k) { b[k] = round2(b[k]); });
    });
    var grand = blank();
    [agg.b2b, agg.b2c].forEach(function (b) {
      grand.count += b.count; grand.taxable += b.taxable; grand.cgst += b.cgst;
      grand.sgst += b.sgst; grand.igst += b.igst; grand.total += b.total;
    });
    ["taxable", "cgst", "sgst", "igst", "total"].forEach(function (k) { grand[k] = round2(grand[k]); });
    return { b2b: agg.b2b, b2c: agg.b2c, byRate: agg.byRate, grand: grand,
             flags: flags, columns: map };
  }
  function gstSummaryRows(s) {
    var rows = [["section", "invoices", "taxable_value", "cgst", "sgst_utgst", "igst", "total_value"]];
    function push(label, b) {
      rows.push([label, b.count, b.taxable.toFixed(2), b.cgst.toFixed(2),
                 b.sgst.toFixed(2), b.igst.toFixed(2), b.total.toFixed(2)]);
    }
    push("B2B (buyer GSTIN present)", s.b2b);
    push("B2C (no valid buyer GSTIN)", s.b2c);
    Object.keys(s.byRate).sort().forEach(function (r) { push("Rate " + r + "%", s.byRate[r]); });
    push("GRAND TOTAL", s.grand);
    return rows;
  }
  function gstChecklist(s) {
    var lines = [
      "GSTR-1 summary checklist (prepared on this device by Stackpile)",
      "This is a summary to check against the portal — it is NOT the",
      "GSTR-1 JSON upload file. Verify every figure before filing.", "",
      "Invoices: " + s.grand.count + " (B2B " + s.b2b.count + ", B2C " + s.b2c.count + ")",
      "Taxable value: " + s.grand.taxable.toFixed(2),
      "CGST " + s.grand.cgst.toFixed(2) + " · SGST/UTGST " + s.grand.sgst.toFixed(2) +
        " · IGST " + s.grand.igst.toFixed(2),
      "Total invoice value: " + s.grand.total.toFixed(2), "",
      "[ ] Period and GSTIN on the portal match this file",
      "[ ] B2B invoices uploaded with buyer GSTIN, place of supply, rate",
      "[ ] B2C totals split by place of supply / rate on the portal",
      "[ ] Credit/debit notes (CDNR/CDNUR) entered separately",
      "[ ] Nil-rated / exempt / non-GST supplies (Table 8) checked",
      "[ ] HSN summary (Table 12) prepared from item data",
      "[ ] Document series (Table 13) ranges match invoice numbers", ""
    ];
    if (s.flags.length) {
      lines.push("Flags to fix first (" + s.flags.length + "):");
      s.flags.forEach(function (f) { lines.push("  - " + f); });
    } else lines.push("No duplicate, GSTIN or cross-foot flags found.");
    return lines.join("\n") + "\n";
  }

  /* ---------------- preset definitions ---------------- */
  var PRESETS = [
    { id: "product-bg-sizes-zip", name: "Product photo → marketplace sizes ZIP",
      short: "Product photo → Remove plain BG → Sizes → ZIP",
      accept: "image/*", multiple: false, blog: "pipeline-product-photo-bg-marketplace-sizes-zip",
      gotoAlt: "/tool/ai-bgremove",
      desc: "Key out a plain/white background on this device (colour key, not AI — busy backgrounds: use AI Background Removal), fit Amazon/Shopify/eBay/Etsy sizes, download one ZIP.",
      steps: ["Load photo", "Remove plain background (colour key)", "Marketplace sizes", "Build ZIP"] },
    { id: "logo-brand-kit-zip", name: "Logo → brand kit ZIP",
      short: "Logo → Favicon + OG kit → ZIP",
      accept: "image/*", multiple: false, blog: "pipeline-logo-favicon-og-brand-kit-zip",
      desc: "Favicons, apple-touch and Android icons, a 1200×630 OG image, web manifest and the HTML snippet — one ZIP, on this device.",
      steps: ["Load logo", "Icon sizes", "OG image + manifest", "Build ZIP"] },
    { id: "excel-report", name: "Excel → PDF report",
      short: "Excel → Clean → Chart/Pivot → PDF report",
      accept: ".xlsx,.xls,.csv,.tsv", multiple: false, blog: "pipeline-excel-clean-chart-pdf-report",
      desc: "Read the first sheet, clean it, chart and pivot the numbers, download a PDF report plus the cleaned CSV.",
      steps: ["Read spreadsheet", "Clean rows", "Chart + pivot", "Build PDF report"] },
    { id: "merge-dedupe-report", name: "Merge files → dedupe → report",
      short: "Merge Excel/CSV → Dedupe → Summary",
      accept: ".xlsx,.xls,.csv,.tsv", multiple: true, blog: "pipeline-merge-excel-csv-dedupe-summary",
      desc: "Merge several Excel/CSV files (columns matched by header name), drop duplicate rows, download the merged CSV and a summary.",
      steps: ["Read files", "Merge by header", "Dedupe rows", "Summary + download"] },
    { id: "receipts-expense", name: "Receipts → expense report",
      short: "Receipts → Extract → Expense XLSX",
      accept: "application/pdf,image/*,.txt", multiple: true, blog: "pipeline-receipts-expense-report-xlsx",
      desc: "Extract date, vendor and total from each receipt PDF/image on this device, total by vendor and month, download an expense XLSX + CSV. Check every total before claiming.",
      steps: ["Read receipts", "Extract fields", "Totals by vendor/month", "Build expense file"] },
    { id: "gst-gstr1-summary", name: "GST invoices → GSTR-1 summary",
      short: "GST invoices → GSTR-1 summary + checklist",
      accept: ".xlsx,.xls,.csv,.tsv", multiple: false, blog: "pipeline-gst-invoices-gstr1-summary-checklist",
      desc: "Summarise outward invoices into B2B/B2C and rate-wise totals with duplicate, GSTIN and cross-foot flags, plus a filing checklist. Summary only — not the portal JSON.",
      steps: ["Read invoices", "Validate GSTINs + dupes", "B2B/B2C + rate summary", "Checklist + download"] }
  ];
  function presetById(id) {
    for (var i = 0; i < PRESETS.length; i++) if (PRESETS[i].id === id) return PRESETS[i];
    return null;
  }

  /* ---------------- browser engines (injectable) ---------------- */
  function blobOf(bytes, type) { return new Blob([bytes], { type: type }); }
  async function fileBytes(file) {
    if (file && file.bytes) return file.bytes;
    var buf = file && file.blob ? await file.blob.arrayBuffer() : await file.arrayBuffer();
    return new Uint8Array(buf);
  }
  function canvasBlob(cv, type, quality) {
    return new Promise(function (res, rej) {
      cv.toBlob(function (b) { b ? res(b) : rej(new Error("the browser could not encode this image")); },
        type, quality);
    });
  }
  async function loadImageCanvas(file) {
    var url = URL.createObjectURL(file.blob || file);
    try {
      var img = await new Promise(function (res, rej) {
        var im = new Image();
        im.onload = function () { res(im); };
        im.onerror = function () { rej(new Error("that file could not be read as an image")); };
        im.src = url;
      });
      var cv = document.createElement("canvas");
      cv.width = img.naturalWidth; cv.height = img.naturalHeight;
      cv.getContext("2d").drawImage(img, 0, 0);
      return cv;
    } finally { URL.revokeObjectURL(url); }
  }
  function containCanvas(src, w, h, bg) {
    var cv = document.createElement("canvas");
    cv.width = w; cv.height = h;
    var g = cv.getContext("2d");
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
    var f = fitContain(src.width, src.height, w, h);
    g.imageSmoothingQuality = "high";
    g.drawImage(src, f.x, f.y, f.w, f.h);
    return cv;
  }
  var xlsxPromise = null;
  function loadXlsx() {
    if (root.XLSX) return Promise.resolve(root.XLSX);
    if (root.OFFICE && root.OFFICE.load)
      return root.OFFICE.load("xlsx").then(function () { return root.XLSX; });
    if (typeof document === "undefined") return Promise.reject(new Error("SheetJS is not available"));
    if (!xlsxPromise) xlsxPromise = new Promise(function (resolve, reject) {
      var sc = document.createElement("script");
      sc.src = "/assets/vendor/xlsx.full.min.js" + (root.__SPV ? "?v=" + root.__SPV : "");
      sc.onload = function () { root.XLSX ? resolve(root.XLSX) : reject(new Error("SheetJS did not initialise")); };
      sc.onerror = function () { xlsxPromise = null; reject(new Error("the spreadsheet engine could not load — reload and try again")); };
      document.head.appendChild(sc);
    });
    return xlsxPromise;
  }
  var engines = {
    keyOutImage: async function (file) {
      var cv = await loadImageCanvas(file);
      var g = cv.getContext("2d");
      var img = g.getImageData(0, 0, cv.width, cv.height);
      var r = keyOutBackground(img.data, cv.width, cv.height);
      img.data.set(r.data);
      g.putImageData(img, 0, 0);
      return { canvas: cv, clearedPct: r.clearedPct };
    },
    loadCanvas: loadImageCanvas,
    renderSizes: async function (canvas, sizes, namePrefix) {
      var files = [];
      for (var i = 0; i < sizes.length; i++) {
        var s = sizes[i];
        var cv = containCanvas(canvas, s.w, s.h, s.bg === undefined ? null : s.bg);
        files.push({ name: (namePrefix ? namePrefix + "-" : "") + (s.file || s.id + ".png"),
                     blob: await canvasBlob(cv, "image/png") });
      }
      return files;
    },
    zipFiles: async function (files) {
      if (!root.JSZip) throw new Error("the ZIP engine did not load — reload the page and try again");
      var zip = new root.JSZip();
      files.forEach(function (f) { zip.file(f.name, f.blob || f.text || ""); });
      return zip.generateAsync({ type: "blob" });
    },
    readTable: async function (file) {
      var name = String(file.name || "").toLowerCase();
      if (/\.(csv|tsv|txt)$/.test(name)) {
        var text = file.text ? await file.text()
          : new TextDecoder().decode(await fileBytes(file));
        return parseCSV(text);
      }
      var XLSX = await loadXlsx();
      var wb = XLSX.read(await fileBytes(file), { type: "array" });
      var sheet = wb.Sheets[wb.SheetNames[0]];
      if (!sheet) throw new Error(file.name + " has no readable sheet");
      return XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "", raw: false })
        .filter(function (r) { return r.some(function (c) { return String(c).trim() !== ""; }); });
    },
    writeXlsx: async function (sheets) { /* [{name, rows}] -> Blob, or null if SheetJS unavailable */
      var XLSX;
      try { XLSX = await loadXlsx(); } catch (e) { return null; }
      var wb = XLSX.utils.book_new();
      sheets.forEach(function (s) {
        XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(s.rows), s.name.slice(0, 31));
      });
      var out = XLSX.write(wb, { bookType: "xlsx", type: "array" });
      return blobOf(out, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    },
    reportPdf: async function (rows, chart, title) {
      var sp = SP();
      if (sp && sp.engines && sp.engines.csvReportPdf)
        return sp.engines.csvReportPdf(rows, chart, title);
      throw new Error("the report engine is not on this page — reload and try again");
    },
    receiptText: async function (file, opts) {
      var name = String(file.name || "").toLowerCase();
      if (/\.txt$/.test(name)) return file.text ? file.text()
        : new TextDecoder().decode(await fileBytes(file));
      if (/\.pdf$/.test(name)) {
        var sp = SP();
        if (!sp || !sp.engines || !sp.engines.pdfText)
          throw new Error("the PDF reader is not on this page — reload and try again");
        return sp.engines.pdfText(file, opts);
      }
      /* Image receipt: OCR on-device via Tesseract (CDN lazy loader). */
      if (root.__cdnLoad) await root.__cdnLoad("tesseract");
      if (!root.Tesseract) throw new Error("the OCR engine could not download — check your connection");
      var cv = await loadImageCanvas(file);
      var res = await root.Tesseract.recognize(cv, "eng");
      return String((res && res.data && res.data.text) || "");
    },
    extractFields: function (text) {
      var sp = SP();
      if (sp && sp.invoiceLocalExtract) return sp.invoiceLocalExtract(text).fields;
      throw new Error("the invoice extractor is not on this page — reload and try again");
    }
  };

  /* ---------------- step chains (same contract as Wave 1) ---------------- */
  function stepChains(eng) {
    eng = eng || engines;
    return {
      "product-bg-sizes-zip": [
        async function (inp) {
          if (!inp.files.length) throw new Error("choose a product photo first");
          return { kind: "image", file: inp.files[0], name: inp.files[0].name };
        },
        async function (cur) {
          var r = await eng.keyOutImage(cur.file);
          return { kind: "image", canvas: r.canvas, name: cur.name,
            note: "plain background keyed out (" + r.clearedPct + "% of pixels) — colour key, not AI; " +
              "busy backgrounds: use AI Background Removal (/tool/ai-bgremove)" };
        },
        async function (cur) {
          var files = await eng.renderSizes(cur.canvas, MARKETPLACE_SIZES, base(cur.name));
          return { kind: "files", files: files, name: cur.name,
                   note: files.length + " marketplace sizes" };
        },
        async function (cur) {
          var name = base(cur.name) + "-marketplace-sizes.zip";
          var blob = await eng.zipFiles(cur.files);
          return { kind: "zip", name: name, blob: blob, downloads: [{ name: name, blob: blob }] };
        }
      ],
      "logo-brand-kit-zip": [
        async function (inp) {
          if (!inp.files.length) throw new Error("choose a logo image first");
          var canvas = await eng.loadCanvas(inp.files[0]);
          return { kind: "image", canvas: canvas, name: inp.files[0].name,
                   note: canvas.width + "×" + canvas.height +
                     (Math.min(canvas.width, canvas.height) < 512
                       ? " — small source, large icons will soften" : "") };
        },
        async function (cur) {
          var icons = BRAND_KIT.filter(function (s) { return s.file !== "og-image-1200x630.png"; });
          var files = await eng.renderSizes(cur.canvas, icons, "");
          return { kind: "files", files: files, canvas: cur.canvas, name: cur.name,
                   note: files.length + " icon/logo sizes" };
        },
        async function (cur) {
          var og = BRAND_KIT.filter(function (s) { return s.file === "og-image-1200x630.png"; });
          var files = cur.files.concat(await eng.renderSizes(cur.canvas, og, ""));
          var brand = base(cur.name).replace(/[-_]+/g, " ");
          files.push({ name: "site.webmanifest", text: brandManifest(brand) });
          files.push({ name: "snippet.html", text: brandSnippet(brand) });
          return { kind: "files", files: files, name: cur.name,
                   note: "OG image, manifest and HTML snippet added" };
        },
        async function (cur) {
          var name = base(cur.name) + "-brand-kit.zip";
          var blob = await eng.zipFiles(cur.files);
          return { kind: "zip", name: name, blob: blob, downloads: [{ name: name, blob: blob }] };
        }
      ],
      "excel-report": [
        async function (inp) {
          if (!inp.files.length) throw new Error("choose an Excel or CSV file");
          var rows = await eng.readTable(inp.files[0]);
          if (rows.length < 2) throw new Error("this file needs a header row and at least one data row");
          return { kind: "rows", name: inp.files[0].name, rows: rows,
                   note: (rows.length - 1) + " data rows, first sheet" };
        },
        async function (cur) {
          var r = cleanRows(cur.rows);
          if (r.rows.length < 2) throw new Error("nothing was left after cleaning — check the sheet");
          return { kind: "rows", name: cur.name, rows: r.rows,
                   note: (r.stats.emptyDropped || 0) + " empty and " +
                     (r.stats.dupesDropped || 0) + " duplicate row(s) dropped" };
        },
        async function (cur) {
          var chart = pivotSummary(cur.rows);
          if (!chart.labels.length) throw new Error("no numbers or categories to chart in this sheet");
          return { kind: "chart", name: cur.name, rows: cur.rows, chart: chart,
                   note: chart.valueCol + " by " + cur.rows[0][0] + ", charted total " + chart.total };
        },
        async function (cur) {
          var bytes = await eng.reportPdf(cur.rows, cur.chart, base(cur.name) + " — report");
          var pdfName = base(cur.name) + "-report.pdf";
          var csvName = base(cur.name) + "-cleaned.csv";
          var pdf = blobOf(bytes, "application/pdf");
          return { kind: "pdf", name: pdfName, blob: pdf, rows: cur.rows,
            downloads: [{ name: pdfName, blob: pdf },
                        { name: csvName, blob: blobOf(rowsToCsv(cur.rows), "text/csv;charset=utf-8") }] };
        }
      ],
      "merge-dedupe-report": [
        async function (inp, opts) {
          if (!inp.files.length) throw new Error("choose at least one Excel or CSV file");
          var sets = [];
          for (var i = 0; i < inp.files.length; i++) {
            if (opts.cancelled && opts.cancelled()) throw new Error("Cancelled — nothing was downloaded.");
            var rows = await eng.readTable(inp.files[i]);
            if (rows.length < 2) throw new Error(inp.files[i].name + " needs a header row and data");
            sets.push({ name: inp.files[i].name, rows: rows });
          }
          return { kind: "sets", sets: sets, name: inp.files[0].name,
                   note: sets.length + " file(s) read" };
        },
        async function (cur) {
          var m = mergeRowSets(cur.sets, { sourceColumn: true });
          return { kind: "rows", name: cur.name, rows: m.rows, perFile: m.perFile,
                   note: (m.rows.length - 1) + " rows, " + m.rows[0].length + " columns (headers matched by name)" };
        },
        async function (cur) {
          var d = dedupeRows(cur.rows);
          return { kind: "rows", name: cur.name, rows: d.rows, perFile: cur.perFile,
                   removed: d.removed, note: d.removed + " duplicate row(s) dropped, " + d.kept + " kept" };
        },
        async function (cur) {
          var summary = [["file", "rows_in"]]
            .concat(cur.perFile.map(function (p) { return [p.name, p.rows]; }))
            .concat([["duplicates_removed", cur.removed], ["rows_out", cur.rows.length - 1]]);
          var merged = "merged-deduped.csv", sum = "merge-summary.csv";
          return { kind: "csv", name: merged, rows: cur.rows,
            downloads: [{ name: merged, blob: blobOf(rowsToCsv(cur.rows), "text/csv;charset=utf-8") },
                        { name: sum, blob: blobOf(rowsToCsv(summary), "text/csv;charset=utf-8") }] };
        }
      ],
      "receipts-expense": [
        async function (inp) {
          if (!inp.files.length) throw new Error("choose at least one receipt");
          return { kind: "files", files: inp.files, name: inp.files[0].name,
                   note: inp.files.length + " receipt(s)" };
        },
        async function (cur, opts) {
          var receipts = [], failed = [];
          for (var i = 0; i < cur.files.length; i++) {
            if (opts.cancelled && opts.cancelled()) throw new Error("Cancelled — nothing was downloaded.");
            if (opts.onNote) opts.onNote("Reading receipt " + (i + 1) + " of " + cur.files.length + "…");
            try {
              var text = await eng.receiptText(cur.files[i], opts);
              receipts.push(receiptRow(eng.extractFields(text), cur.files[i].name));
            } catch (e) { failed.push(cur.files[i].name + ": " + (e.message || e)); }
          }
          if (!receipts.length) throw new Error("no receipt could be read — " + failed.join("; "));
          return { kind: "receipts", receipts: receipts, name: cur.name,
                   note: receipts.length + " read" + (failed.length ? ", " + failed.length + " failed (" + failed.join("; ") + ")" : "") };
        },
        async function (cur) {
          var totals = expenseTotals(cur.receipts);
          return { kind: "receipts", receipts: cur.receipts, totals: totals, name: cur.name,
                   note: "grand total " + totals.grandTotal.toFixed(2) +
                     (totals.missingTotal ? " — " + totals.missingTotal + " receipt(s) had no readable total, fill them in" : "") };
        },
        async function (cur) {
          var rows = expenseRows(cur.receipts, cur.totals);
          var byVendor = [["vendor", "total"]].concat(Object.keys(cur.totals.byVendor)
            .sort().map(function (v) { return [v, cur.totals.byVendor[v].toFixed(2)]; }));
          var byMonth = [["month (DD/MM/YYYY assumed)", "total"]].concat(Object.keys(cur.totals.byMonth)
            .sort().map(function (m) { return [m, cur.totals.byMonth[m].toFixed(2)]; }));
          var downloads = [{ name: "expense-report.csv",
            blob: blobOf(rowsToCsv(rows), "text/csv;charset=utf-8") }];
          var xlsx = await eng.writeXlsx([
            { name: "Expenses", rows: rows }, { name: "By vendor", rows: byVendor },
            { name: "By month", rows: byMonth }]);
          if (xlsx) downloads.unshift({ name: "expense-report.xlsx", blob: xlsx });
          return { kind: "xlsx", name: downloads[0].name, blob: downloads[0].blob, rows: rows,
                   downloads: downloads,
                   note: xlsx ? "XLSX + CSV ready — check every total before claiming"
                              : "spreadsheet engine unavailable — CSV only, check every total" };
        }
      ],
      "gst-gstr1-summary": [
        async function (inp) {
          if (!inp.files.length) throw new Error("choose a GST invoice Excel or CSV file");
          var rows = await eng.readTable(inp.files[0]);
          if (rows.length < 2) throw new Error("this file needs a header row and invoice rows");
          return { kind: "rows", name: inp.files[0].name, rows: rows,
                   note: (rows.length - 1) + " invoice row(s)" };
        },
        async function (cur) {
          var s = gstSummary(cur.rows);
          return { kind: "gst", name: cur.name, rows: cur.rows, summary: s,
                   note: s.flags.length ? s.flags.length + " flag(s) — see checklist"
                                         : "no duplicate/GSTIN/cross-foot flags" };
        },
        async function (cur) {
          var s = cur.summary;
          return { kind: "gst", name: cur.name, rows: cur.rows, summary: s,
                   note: "B2B " + s.b2b.count + " · B2C " + s.b2c.count +
                     " · taxable " + s.grand.taxable.toFixed(2) +
                     " · total " + s.grand.total.toFixed(2) };
        },
        async function (cur) {
          var sumRows = gstSummaryRows(cur.summary);
          var downloads = [
            { name: "gstr1-summary.csv", blob: blobOf(rowsToCsv(sumRows), "text/csv;charset=utf-8") },
            { name: "gstr1-checklist.txt", blob: blobOf(gstChecklist(cur.summary), "text/plain;charset=utf-8") }];
          var xlsx = await eng.writeXlsx([{ name: "GSTR-1 summary", rows: sumRows }]);
          if (xlsx) downloads.unshift({ name: "gstr1-summary.xlsx", blob: xlsx });
          return { kind: "csv", name: downloads[0].name, blob: downloads[0].blob,
                   rows: sumRows, downloads: downloads,
                   note: "summary + checklist — verify on the portal before filing" };
        }
      ]
    };
  }
  async function runPreset(id, files, opts, eng) {
    var preset = presetById(id);
    if (!preset) throw new Error("unknown pipeline: " + id);
    var sp = SP();
    if (sp && sp.runSteps) return sp.runSteps(preset, stepChains(eng)[id], { files: files || [] }, opts || {});
    /* Standalone fallback (tests / pre-integration): same contract. */
    var fns = stepChains(eng)[id], current = { files: files || [] }, carry = [];
    for (var i = 0; i < fns.length; i++) {
      if (opts && opts.cancelled && opts.cancelled()) throw new Error("Cancelled — nothing was downloaded.");
      if (opts && opts.onStep) opts.onStep(i, "running", "");
      try { current = await fns[i](current, opts || {}); }
      catch (e) {
        if (opts && opts.onStep) opts.onStep(i, "error", e.message || String(e));
        if (e && !e.stepName) e.stepName = preset.steps[i];
        throw e;
      }
      carry.push({ step: preset.steps[i], name: current.name, kind: current.kind });
      if (opts && opts.onStep) opts.onStep(i, "done", current.note || "");
      current.note = "";
    }
    return { output: current, carry: carry };
  }

  return {
    PRESETS: PRESETS, presetById: presetById, stepChains: stepChains,
    runPreset: runPreset, engines: engines,
    parseAmount: parseAmount, parseCSV: parseCSV, rowsToCsv: rowsToCsv,
    keyOutBackground: keyOutBackground, fitContain: fitContain,
    MARKETPLACE_SIZES: MARKETPLACE_SIZES, BRAND_KIT: BRAND_KIT,
    brandManifest: brandManifest, brandSnippet: brandSnippet,
    pivotSummary: pivotSummary, mergeRowSets: mergeRowSets, dedupeRows: dedupeRows,
    receiptRow: receiptRow, expenseTotals: expenseTotals, expenseRows: expenseRows,
    monthKey: monthKey, validGstin: validGstin, gstColumnMap: gstColumnMap,
    gstSummary: gstSummary, gstSummaryRows: gstSummaryRows, gstChecklist: gstChecklist
  };
});
