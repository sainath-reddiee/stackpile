/* Stackpile preset 1-click pipelines (owner approved 12 Dec 2026).
   Five whole chains, one tap each, with carry-over between steps, step
   progress, cancel, and a final download:
     1. Scanned PDF -> OCR -> Tables -> CSV
     2. Merge -> Compress -> Redact PII -> Protect (password)
     3. Invoice PDF -> AI Extract (BYOK, disclosed; no key = local table
        extract on this device) -> CSV -> SQL
     4. Image -> Compress -> Convert -> PDF
     5. CSV -> Clean -> Chart -> PDF report
   Entry points: a compact strip on Home, pills on tool outputs
   (Continue-with area), and a preset row inside Workflow Builder, which
   also now consumes a carried file (ST_HANDOFF_FILE) into its file list.
   Everything runs on this device with engines already on the page
   (PDFLib, PDF.js, Tesseract, qpdf, canvas) except the invoice AI step,
   which sends only the extracted text from this browser directly to the
   provider whose key the user saved in Settings (AiByok) — disclosed on
   the card before any file is chosen. No key: nothing leaves the device.
   Pure helpers + the runner are exported for Node tests (UMD tail). */
(function (root, factory) {
  "use strict";
  var api = factory(root);
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.StackpilePipelines = api;
})(typeof self !== "undefined" ? self : typeof globalThis !== "undefined" ? globalThis : this, function (root) {
  "use strict";

  /* ---------------- pure helpers (tested in Node) ---------------- */
  function base(name) { return String(name || "file").replace(/\.[^.]*$/, "") || "file"; }
  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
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
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; /* spreadsheet formula injection */
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function rowsToCsv(rows) {
    return rows.map(function (r) { return r.map(csvCell).join(","); }).join("\r\n") + "\r\n";
  }
  /* Clean: trim cells, drop fully-empty rows and exact duplicate rows,
     normalise blank/duplicate headers, pad ragged rows. Reports counts. */
  function cleanRows(rows) {
    var stats = { inRows: rows.length, emptyDropped: 0, dupesDropped: 0, headersFixed: 0 };
    if (!rows.length) return { rows: [], stats: stats };
    var width = Math.max.apply(null, rows.map(function (r) { return r.length; }));
    var head = [], seenH = {};
    for (var i = 0; i < width; i++) {
      var h = String(rows[0][i] == null ? "" : rows[0][i]).trim();
      if (!h) { h = "column_" + (i + 1); stats.headersFixed++; }
      if (seenH[h]) { var n = 2; while (seenH[h + "_" + n]) n++; h = h + "_" + n; stats.headersFixed++; }
      seenH[h] = 1; head.push(h);
    }
    var out = [head], seen = {};
    rows.slice(1).forEach(function (r) {
      var cells = [];
      for (var j = 0; j < width; j++) cells.push(String(r[j] == null ? "" : r[j]).trim());
      if (cells.every(function (c) { return c === ""; })) { stats.emptyDropped++; return; }
      var key = cells.join("\u0001");
      if (seen[key]) { stats.dupesDropped++; return; }
      seen[key] = 1; out.push(cells);
    });
    stats.outRows = out.length;
    return { rows: out, stats: stats };
  }
  function sqlIdent(s) {
    var t = String(s || "col").trim().toLowerCase().replace(/[^a-z0-9_]+/g, "_").replace(/^_+|_+$/g, "");
    if (!t) t = "col";
    if (/^[0-9]/.test(t)) t = "c_" + t;
    return '"' + t + '"';
  }
  function sqlValue(v) {
    var s = String(v == null ? "" : v).trim();
    if (s === "") return "NULL";
    if (/^-?\d+(\.\d+)?$/.test(s)) return s;
    return "'" + s.replace(/'/g, "''") + "'";
  }
  function rowsToSql(rows, table) {
    if (!rows.length) return "";
    var tbl = sqlIdent(table || "extracted");
    var cols = rows[0].map(sqlIdent);
    var lines = ["CREATE TABLE IF NOT EXISTS " + tbl + " (" +
      cols.map(function (c) { return c + " TEXT"; }).join(", ") + ");"];
    rows.slice(1).forEach(function (r) {
      lines.push("INSERT INTO " + tbl + " (" + cols.join(", ") + ") VALUES (" +
        cols.map(function (_, i) { return sqlValue(r[i]); }).join(", ") + ");");
    });
    return lines.join("\n") + "\n";
  }
  /* OCR / text lines -> table rows: split on tabs or 2+ spaces; keep lines
     with at least one cell. Width = widest row; pad the rest. */
  function linesToTable(lines) {
    var rows = [];
    (lines || []).forEach(function (ln) {
      var t = String(ln || "").replace(/\s+$/, "");
      if (!t.trim()) return;
      var cells = t.split(/\t+|\s{2,}/).map(function (c) { return c.trim(); })
        .filter(function (c) { return c !== ""; });
      if (cells.length) rows.push(cells);
    });
    if (!rows.length) return rows;
    var width = Math.max.apply(null, rows.map(function (r) { return r.length; }));
    rows.forEach(function (r) { while (r.length < width) r.push(""); });
    return rows;
  }
  /* Local invoice extract: key:value fields + amount-bearing line items.
     Honest fallback, not AI: it reads what is literally on the page. */
  function invoiceLocalExtract(text) {
    var fields = {}, items = [];
    var want = [
      ["invoice_no", /invoice\s*(?:no\.?|number|#)\s*[:\-]?\s*([A-Za-z0-9\-\/]+)/i],
      ["invoice_date", /(?:invoice\s*date|date)\s*[:\-]?\s*([0-9]{1,4}[\/\-.][0-9]{1,2}[\/\-.][0-9]{1,4})/i],
      ["due_date", /due\s*date\s*[:\-]?\s*([0-9]{1,4}[\/\-.][0-9]{1,2}[\/\-.][0-9]{1,4})/i],
      ["vendor", /(?:from|vendor|seller|billed\s*by)\s*[:\-]\s*(.+)/i],
      ["buyer", /(?:bill\s*to|buyer|customer)\s*[:\-]\s*(.+)/i],
      ["gstin", /GSTIN\s*[:\-]?\s*([0-9A-Z]{15})/i],
      ["subtotal", /sub\s*total\s*[:\-]?\s*(?:Rs\.?|INR|₹|\$)?\s*([0-9,]+\.[0-9]{2}|[0-9,]+)/i],
      ["tax", /(?:GST|VAT|tax)\s*(?:\([^)]*\))?\s*[:\-]?\s*(?:Rs\.?|INR|₹|\$)?\s*([0-9,]+\.[0-9]{2}|[0-9,]+)/i],
      ["total", /(?:grand\s*total|total\s*due|amount\s*due|total)\s*[:\-]?\s*(?:Rs\.?|INR|₹|\$)?\s*([0-9,]+\.[0-9]{2}|[0-9,]+)/i]
    ];
    String(text || "").split(/\r?\n/).forEach(function (ln) {
      want.forEach(function (w) {
        if (fields[w[0]]) return;
        if (w[0] === "total" && /sub\s*total/i.test(ln)) return;
        var m = w[1].exec(ln);
        if (m) fields[w[0]] = m[1].trim();
      });
      var cells = ln.split(/\t+|\s{2,}/).map(function (c) { return c.trim(); }).filter(Boolean);
      if (cells.length < 2) {
        var single = /^(.+?[A-Za-z].*?)\s+(-?[0-9,]+(?:\.[0-9]{1,2})?)$/.exec(ln.trim());
        if (single && !/[:#]/.test(single[1])) cells = [single[1].trim(), single[2]];
      }
      if (cells.length >= 2 && /^-?[0-9,]+(\.[0-9]{1,2})?$/.test(cells[cells.length - 1]) &&
          !/total|tax|gst|subtotal|balance/i.test(cells[0]) && /[A-Za-z]/.test(cells[0])) {
        items.push(cells);
      }
    });
    if (!fields.vendor) {
      var firstLine = String(text || "").split(/\r?\n/).map(function (l) { return l.trim(); })
        .filter(Boolean)[0];
      if (firstLine && /[A-Za-z]{3,}/.test(firstLine) &&
          !/invoice|receipt|tax|gst|bill|cash|memo/i.test(firstLine) && firstLine.length <= 60)
        fields.vendor = firstLine;
    }
    var rows = [["field", "value"]];
    Object.keys(fields).forEach(function (k) { rows.push([k, fields[k]]); });
    if (items.length) {
      rows.push(["", ""]);
      rows.push(["line_item", "amount"]);
      items.forEach(function (it) {
        rows.push([it.slice(0, -1).join(" "), it[it.length - 1]]);
      });
    }
    return { fields: fields, items: items, rows: rows };
  }
  /* Parse an AI reply into rows: JSON array of objects/arrays, or CSV. */
  function aiReplyToRows(text) {
    var t = String(text || "").trim().replace(/^```(?:json|csv)?\s*/i, "").replace(/```\s*$/, "");
    var start = t.search(/[\[{]/);
    if (start >= 0) {
      try {
        var data = JSON.parse(t.slice(start));
        if (data && !Array.isArray(data)) {
          var arr = null;
          Object.keys(data).forEach(function (k) { if (!arr && Array.isArray(data[k])) arr = data[k]; });
          if (arr) data = arr;
          else return [["field", "value"]].concat(Object.keys(data).map(function (k) {
            return [k, typeof data[k] === "object" ? JSON.stringify(data[k]) : String(data[k])];
          }));
        }
        if (Array.isArray(data) && data.length) {
          if (Array.isArray(data[0])) return data.map(function (r) { return r.map(String); });
          var keys = [];
          data.forEach(function (o) {
            Object.keys(o || {}).forEach(function (k) { if (keys.indexOf(k) < 0) keys.push(k); });
          });
          return [keys].concat(data.map(function (o) {
            return keys.map(function (k) {
              var v = o ? o[k] : "";
              return v == null ? "" : (typeof v === "object" ? JSON.stringify(v) : String(v));
            });
          }));
        }
      } catch (e) { /* fall through to CSV */ }
    }
    var rows = parseCSV(t);
    if (rows.length > 1) return rows;
    throw new Error("the AI reply could not be read as a table");
  }
  /* Aggregate for the chart: first column = label, first mostly-numeric
     column = value, summed per label, top 12. */
  function chartData(rows) {
    if (rows.length < 2) return { labels: [], values: [], valueCol: "" };
    var width = rows[0].length, valueIdx = -1;
    for (var c = 1; c < width && valueIdx < 0; c++) {
      var num = 0, tot = 0;
      rows.slice(1).forEach(function (r) {
        var s = String(r[c] || "").replace(/[,\s₹$%]/g, "");
        if (s !== "") { tot++; if (/^-?\d+(\.\d+)?$/.test(s)) num++; }
      });
      if (tot && num / tot >= 0.7) valueIdx = c;
    }
    if (valueIdx < 0) { /* count rows per label instead */
      var counts = {};
      rows.slice(1).forEach(function (r) { counts[r[0]] = (counts[r[0]] || 0) + 1; });
      var ks = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; }).slice(0, 12);
      return { labels: ks, values: ks.map(function (k) { return counts[k]; }), valueCol: "row count" };
    }
    var sums = {}, order = [];
    rows.slice(1).forEach(function (r) {
      var label = String(r[0] || "(blank)");
      var v = parseFloat(String(r[valueIdx] || "").replace(/[,\s₹$%]/g, ""));
      if (isNaN(v)) return;
      if (!(label in sums)) { sums[label] = 0; order.push(label); }
      sums[label] += v;
    });
    order.sort(function (a, b) { return sums[b] - sums[a]; });
    var top = order.slice(0, 12);
    return { labels: top, values: top.map(function (k) { return Math.round(sums[k] * 100) / 100; }),
             valueCol: rows[0][valueIdx] };
  }
  /* PII patterns for the redact step (pattern matching only — names and
     addresses are not found; the UI says so). */
  var PII_PATTERNS = [
    ["email", /[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}/g],
    ["card", /\b(?:\d[ \-]?){13,19}\b/g],
    ["pan", /\b[A-Z]{5}[0-9]{4}[A-Z]\b/g],
    ["aadhaar", /\b\d{4}\s\d{4}\s\d{4}\b/g],
    ["ifsc", /\b[A-Z]{4}0[A-Z0-9]{6}\b/g],
    ["upi", /\b[\w.\-]{2,}@(okhdfcbank|okicici|okaxis|oksbi|paytm|ybl|upi|apl|ibl|axl)\b/gi],
    ["ssn", /\b\d{3}-\d{2}-\d{4}\b/g],
    ["phone", /(?:\+91[\s\-]?)?\b[6-9]\d{4}[\s\-]?\d{5}\b/g]
  ];
  function luhnOk(s) {
    var d = String(s).replace(/\D/g, "");
    if (d.length < 13 || d.length > 19) return false;
    var sum = 0, alt = false;
    for (var i = d.length - 1; i >= 0; i--) {
      var n = +d[i];
      if (alt) { n *= 2; if (n > 9) n -= 9; }
      sum += n; alt = !alt;
    }
    return sum % 10 === 0;
  }
  function findPii(text) {
    var out = [];
    PII_PATTERNS.forEach(function (p) {
      var re = new RegExp(p[1].source, p[1].flags), m;
      while ((m = re.exec(String(text || "")))) {
        if (p[0] === "card" && !luhnOk(m[0])) continue;
        if (p[0] === "aadhaar") {
          var before = String(text || "").slice(Math.max(0, m.index - 6), m.index);
          var after = String(text || "").slice(m.index + m[0].length, m.index + m[0].length + 6);
          if (/\d[ \-]?$/.test(before) || /^[ \-]?\d/.test(after)) continue;
        }
        out.push({ kind: p[0], value: m[0], index: m.index });
      }
    });
    /* Drop overlaps (a card number also matches the Aadhaar shape):
       keep the longest match at each position. */
    out.sort(function (a, b) { return b.value.length - a.value.length; });
    var kept = [];
    out.forEach(function (h) {
      var end = h.index + h.value.length;
      if (!kept.some(function (k) { return h.index < k.index + k.value.length && k.index < end; }))
        kept.push(h);
    });
    return kept.sort(function (a, b) { return a.index - b.index; });
  }

  /* OCR words -> reading lines (group by vertical overlap), and a table
     verdict: only call it a table when most lines split into 2+ cells. */
  function wordsToLines(words) {
    var ws = (words || []).filter(function (w) { return w && String(w.text || "").trim() && w.bbox; })
      .slice().sort(function (a, b) { return (a.bbox.y0 - b.bbox.y0) || (a.bbox.x0 - b.bbox.x0); });
    var lines = [];
    ws.forEach(function (w) {
      var h = Math.max(1, w.bbox.y1 - w.bbox.y0), placed = null;
      for (var i = lines.length - 1; i >= 0 && i >= lines.length - 3; i--) {
        var L = lines[i];
        if (Math.abs(L.y0 - w.bbox.y0) < Math.max(h, L.h) * 0.6) { placed = L; break; }
      }
      if (!placed) { placed = { y0: w.bbox.y0, h: h, words: [] }; lines.push(placed); }
      placed.words.push(w);
    });
    return lines.map(function (L) {
      return L.words.slice().sort(function (a, b) { return a.bbox.x0 - b.bbox.x0; })
        .map(function (w) { return w.text; }).join("  ");
    });
  }
  function scanTableRows(lines) {
    var rows = linesToTable(lines);
    if (rows.length < 2 || !rows[0] || rows[0].length < 2) return null;
    var multi = rows.filter(function (r) {
      return r.filter(function (c) { return String(c).trim() !== ""; }).length >= 2;
    }).length;
    return multi >= Math.ceil(rows.length * 0.6) ? rows : null;
  }

  /* ---------------- preset definitions ---------------- */
  var PRESETS = [
    { id: "scan-ocr-csv", name: "Scanned PDF → CSV", short: "Scan → OCR → Tables → CSV",
      accept: "application/pdf", multiple: false,
      blog: "pipeline-scanned-pdf-ocr-tables-csv", desc: "OCR every page on this device, read the tables, download a CSV.",
      steps: ["Read PDF pages", "OCR (on-device)", "Extract tables", "Build CSV"] },
    { id: "camera-scan-pdf", name: "Camera Scan → Searchable PDF", short: "Camera → Edges → Enhance → OCR → Searchable PDF",
      accept: "image/*", multiple: true, capture: true,
      blog: "pipeline-camera-scan-ocr-searchable-pdf", desc: "Take photos of pages (or upload them): edges are detected and straightened, the page is enhanced, OCR runs on this device, and you download a searchable PDF plus the text — and a CSV when a table is found.",
      steps: ["Capture pages", "Detect edges & straighten", "Enhance page", "OCR (on-device)", "Build searchable PDF"] },
    { id: "merge-protect", name: "Merge → Protect PDF", short: "Merge → Compress → Redact → Protect",
      accept: "application/pdf", multiple: true, needsPassword: true,
      blog: "pipeline-merge-compress-redact-protect-pdf", desc: "Merge PDFs, compress, black out emails/phones/cards/PAN/Aadhaar, lock with a password.",
      steps: ["Merge PDFs", "Compress", "Redact personal data", "Password protect"] },
    { id: "invoice-sql", name: "Invoice → CSV + SQL", short: "Invoice → AI Extract → CSV → SQL",
      accept: "application/pdf", multiple: false, byok: true,
      blog: "pipeline-invoice-extract-csv-sql", desc: "Extract invoice fields and line items to CSV and SQL. With your saved AI key the text goes directly to your provider; without a key it extracts locally on this device.",
      steps: ["Read invoice text", "Extract fields", "Build CSV", "Build SQL"] },
    { id: "image-pdf", name: "Image → PDF", short: "Image → Compress → Convert → PDF",
      accept: "image/*", multiple: false,
      blog: "pipeline-image-compress-convert-pdf", desc: "Shrink and convert the image, then wrap it in a tidy PDF page.",
      steps: ["Load image", "Compress", "Convert format", "Build PDF"] },
    { id: "resume-jd", name: "Résumé → JD match → Cover letter", short: "Résumé → ATS → JD match → Tailor → Cover letter",
      accept: ".pdf,.docx,.txt,.json", multiple: false, goto: "/tool/resume-builder",
      blog: "pipeline-resume-ats-jd-match-cover-letter", desc: "Open Résumé Builder Match & Pipelines: ATS check, weighted JD match, reorder-only tailoring, cover letter, export. Local by default; optional AI with your key.",
      steps: ["Import résumé", "ATS check", "JD match", "Tailor", "Cover letter", "Export"] },
    { id: "csv-report", name: "CSV → PDF report", short: "CSV → Clean → Chart → PDF report",
      accept: ".csv,.tsv,text/csv,text/plain", multiple: false,
      blog: "pipeline-csv-clean-chart-pdf-report", desc: "Clean the CSV, chart the numbers, download a one-page PDF report.",
      steps: ["Read CSV", "Clean rows", "Chart numbers", "Build PDF report"] }
  ];
  /* Batch 1 (13 Dec 2026): 18 more pipelines from wave modules loaded
     before this file (preset-wave1/2/3.js). Home shows the top 6;
     /page/pipelines and Workflow Builder show all 60 (incl. 8 Medical
     Coding pipelines from preset-med.js, 23 Dec 2026). */
  ["StackpilePipelinesWave1","StackpilePipelinesWave2","StackpilePipelinesWave3","StackpilePipelinesDEWaveA","StackpilePipelinesCSEEE","StackpilePipelinesCivilWave1","StackpilePipelinesVLSI","StackpilePipelinesIT","StackpilePipelinesMed","StackpilePipelinesSoon"].forEach(function (g) {
    var w = root[g];
    var list = w && (w.PRESETS || w.PRESETS_WAVE1); if (list) list.forEach(function (pr) {
      if (!PRESETS.some(function (x) { return x.id === pr.id; })) PRESETS.push(pr);
    });
  });
  function presetById(id) {
    for (var i = 0; i < PRESETS.length; i++) if (PRESETS[i].id === id) return PRESETS[i];
    return null;
  }
  function presetsForFile(name, type) {
    var nm = String(name || "").toLowerCase(), tp = String(type || "").toLowerCase();
    if (/\.(835|edi)$/.test(nm)) return ["med-835-denial-pareto", "med-denial-worklist-appeal"];
    if (/(denial|remit|835)/.test(nm) && /\.(csv|tsv|txt)$/.test(nm))
      return ["med-denial-worklist-appeal", "med-835-denial-pareto", "med-rev-worklist-aging"];
    if (/\.pdf$/.test(nm) || tp === "application/pdf")
      return ["scan-ocr-csv", "merge-protect", "invoice-sql", "pdf-images-zip", "sign-flatten-protect", "split-bookmarks-zip", "resume-jd", "receipts-expense"];
    if (/^image\//.test(tp) || /\.(png|jpe?g|webp|gif|bmp|avif)$/.test(nm)) return ["camera-scan-pdf", "image-pdf", "photos-pdf-album", "batch-images-zip", "passport-print-sheet", "product-bg-sizes-zip", "logo-brand-kit-zip"];
    if (/\.(csv|tsv)$/.test(nm) || tp === "text/csv") return ["csv-snowflake-loadpack", "csv-report", "csv-dq-parquet-sql", "snowflake-cost-savings", "medallion-pack", "merge-dedupe-report", "gst-gstr1-summary"];
    if (/manifest.*\.json$/.test(nm)) return ["dbt-manifest-impact", "json-schema-mock-ddl"];
    if (/\.json$/.test(nm)) return ["json-schema-mock-ddl", "dbt-manifest-impact", "snowflake-cost-savings"];
    if (/\.sql$/.test(nm)) return ["sql-lineage-dbt-pack", "sql-dbt-tests", "medallion-pack"];
    if (/\.py$/.test(nm)) return ["airflow-dag-hardening"];
    if (/\.(xlsx|xls)$/.test(nm)) return ["csv-snowflake-loadpack", "excel-report", "merge-dedupe-report", "gst-gstr1-summary"];
    if (/\.(md|markdown|txt)$/.test(nm)) return ["notes-pdf-docx-slides", "lecture-flashcards-quiz"];
    if (/^audio\//.test(tp) || /\.(mp3|wav|m4a|ogg|webm|flac)$/.test(nm)) return ["audio-transcribe-srt"];
    return [];
  }

  /* ---------------- runner (carry-over, progress, cancel) ----------------
     Each step receives the previous step's output object and returns the
     next one: {blob, name, kind, rows?, text?, note?}. onStep(i, state,
     note) reports progress; opts.cancelled() is checked before every
     step (and engines check it between pages). A step error stops the
     chain with the step named; nothing partial is offered as a result. */
  function cancelledError() {
    var e = new Error("Cancelled — nothing was downloaded.");
    e.cancelled = true; return e;
  }
  async function runSteps(preset, stepFns, input, opts) {
    opts = opts || {};
    var current = input, carry = [];
    for (var i = 0; i < stepFns.length; i++) {
      if (opts.cancelled && opts.cancelled()) {
        if (opts.onStep) opts.onStep(i, "cancelled", "");
        throw cancelledError();
      }
      if (opts.onStep) opts.onStep(i, "running", "");
      try {
        current = await stepFns[i](current, opts);
      } catch (e) {
        if (opts.onStep) opts.onStep(i, e && e.cancelled ? "cancelled" : "error",
          e && e.message ? e.message : String(e));
        if (e && !e.stepName) e.stepName = preset.steps[i];
        throw e;
      }
      carry.push({ step: preset.steps[i], name: current && current.name,
                   kind: current && current.kind,
                   rows: current && current.rows ? current.rows.length : undefined });
      if (opts.onStep) opts.onStep(i, "done", (current && current.note) || "");
      current.note = "";
    }
    return { output: current, carry: carry };
  }

  /* ---------------- browser engines (injectable for tests) ---------------- */
  function blobOf(bytes, type) { return new Blob([bytes], { type: type }); }
  async function fileBytes(file) {
    if (file && file.bytes) return file.bytes;
    var buf = file && file.blob ? await file.blob.arrayBuffer() : await file.arrayBuffer();
    return new Uint8Array(buf);
  }
  function needPdfLib() {
    if (!root.PDFLib) throw new Error("the PDF library did not load — reload the page and try again");
    return root.PDFLib;
  }
  async function openPdfJs(bytes) {
    if (!root.pdfjsLib) throw new Error("the PDF reader did not load — reload the page and try again");
    if (root.pdfjsLib.GlobalWorkerOptions && !root.pdfjsLib.GlobalWorkerOptions.workerSrc)
      root.pdfjsLib.GlobalWorkerOptions.workerSrc =
        "/assets/vendor/pdf.worker.min.js" + (root.__SPV ? "?v=" + root.__SPV : "");
    return root.pdfjsLib.getDocument({ data: bytes.slice(0) }).promise;
  }
  async function pdfTextPages(bytes, opts) {
    var pdf = await openPdfJs(bytes), pages = [];
    var cap = Math.min(pdf.numPages, 50);
    for (var p = 1; p <= cap; p++) {
      if (opts && opts.cancelled && opts.cancelled()) throw cancelledError();
      var page = await pdf.getPage(p);
      var tc = await page.getTextContent();
      var line = "", lines = [];
      tc.items.forEach(function (it) {
        line += it.str;
        if (it.hasEOL) { lines.push(line); line = ""; } else line += "  ";
      });
      if (line.trim()) lines.push(line);
      pages.push(lines.join("\n"));
    }
    return { pages: pages, total: pdf.numPages };
  }
  async function renderPageCanvas(pdf, p, scale) {
    var page = await pdf.getPage(p);
    var vp = page.getViewport({ scale: scale });
    var cv = document.createElement("canvas");
    cv.width = Math.floor(vp.width); cv.height = Math.floor(vp.height);
    var g = cv.getContext("2d");
    g.fillStyle = "#ffffff"; g.fillRect(0, 0, cv.width, cv.height);
    await page.render({ canvasContext: g, viewport: vp }).promise;
    return { canvas: cv, page: page, viewport: vp };
  }
  function canvasBlob(cv, type, quality) {
    return new Promise(function (res, rej) {
      cv.toBlob(function (b) { b ? res(b) : rej(new Error("the browser could not encode this image")); },
        type, quality);
    });
  }

  var engines = {
    /* 1: OCR */
    ocrPdfToLines: async function (file, opts) {
      var bytes = await fileBytes(file);
      var pdf = await openPdfJs(bytes);
      if (root.__cdnLoad) await root.__cdnLoad("tesseract");
      if (!root.Tesseract) throw new Error("the OCR engine could not download — check your connection and try again");
      var cap = Math.min(pdf.numPages, 20), lines = [];
      for (var p = 1; p <= cap; p++) {
        if (opts.cancelled && opts.cancelled()) throw cancelledError();
        if (opts.onNote) opts.onNote("OCR page " + p + " of " + cap + "…");
        var r = await renderPageCanvas(pdf, p, 2);
        var res = await root.Tesseract.recognize(r.canvas, "eng");
        String((res && res.data && res.data.text) || "").split(/\r?\n/)
          .forEach(function (ln) { lines.push(ln); });
        r.canvas.width = r.canvas.height = 1;
      }
      return { lines: lines, pages: cap, total: pdf.numPages };
    },
    /* 2: merge / compress / redact / protect */
    mergePdfs: async function (files) {
      var PDFLib = needPdfLib();
      var out = await PDFLib.PDFDocument.create();
      for (var i = 0; i < files.length; i++) {
        var src;
        try { src = await PDFLib.PDFDocument.load(await fileBytes(files[i]), { ignoreEncryption: true }); }
        catch (e) { throw new Error(files[i].name + " could not be opened as a PDF"); }
        var copied = await out.copyPages(src, src.getPageIndices());
        copied.forEach(function (pg) { out.addPage(pg); });
      }
      if (!out.getPageCount()) throw new Error("no pages found in the chosen PDFs");
      return out.save({ useObjectStreams: true });
    },
    compressPdf: async function (bytes) {
      var PDFLib = needPdfLib();
      var doc = await PDFLib.PDFDocument.load(bytes.slice(0), { ignoreEncryption: true });
      doc.setTitle(""); doc.setAuthor(""); doc.setSubject("");
      doc.setKeywords([]); doc.setProducer("Stackpile"); doc.setCreator("Stackpile");
      var out = await doc.save({ useObjectStreams: true });
      return out.length < bytes.length ? out : bytes;
    },
    /* True redaction for pages with finds: rebuild the page as a picture
       with black boxes burned in, so the text is gone, not covered.
       Untouched pages are copied as-is. Pattern matching only. */
    redactPdf: async function (bytes, opts) {
      var PDFLib = needPdfLib();
      var pdf = await openPdfJs(bytes);
      var src = await PDFLib.PDFDocument.load(bytes.slice(0), { ignoreEncryption: true });
      var out = await PDFLib.PDFDocument.create();
      var finds = 0, rebuilt = 0;
      for (var p = 1; p <= pdf.numPages; p++) {
        if (opts.cancelled && opts.cancelled()) throw cancelledError();
        var page = await pdf.getPage(p);
        var vp = page.getViewport({ scale: 1 });
        var tc = await page.getTextContent();
        var boxes = [];
        tc.items.forEach(function (it) {
          var hits = findPii(it.str || "");
          if (!hits.length) return;
          finds += hits.length;
          var tr = it.transform || [1, 0, 0, 1, 0, 0];
          var w = it.width || (it.str.length * Math.abs(tr[0]) * 0.5);
          var h = it.height || Math.abs(tr[3]) || 10;
          boxes.push({ x: tr[4], yTop: vp.height - (tr[5] + h), w: w, h: h * 1.25 });
        });
        if (!boxes.length) {
          var copied = await out.copyPages(src, [p - 1]);
          out.addPage(copied[0]);
          continue;
        }
        rebuilt++;
        var scale = 200 / 72;
        var r = await renderPageCanvas(pdf, p, scale);
        var g = r.canvas.getContext("2d");
        g.fillStyle = "#000000";
        boxes.forEach(function (b) {
          g.fillRect(Math.max(0, b.x * scale - 2), Math.max(0, b.yTop * scale - 2),
            b.w * scale + 4, b.h * scale + 4);
        });
        var jpg = await canvasBlob(r.canvas, "image/jpeg", 0.88);
        var img = await out.embedJpg(new Uint8Array(await jpg.arrayBuffer()));
        var pg = out.addPage([vp.width, vp.height]);
        pg.drawImage(img, { x: 0, y: 0, width: vp.width, height: vp.height });
        r.canvas.width = r.canvas.height = 1;
      }
      return { bytes: await out.save({ useObjectStreams: true }), finds: finds, rebuilt: rebuilt };
    },
    protectPdf: async function (bytes, password) {
      if (typeof root.qpdfRun !== "function")
        throw new Error("the password engine is not available on this page — reload and try again");
      return root.qpdfRun(["/in.pdf", "--encrypt", password, password, "256", "--", "/out.pdf"],
        bytes.slice(0), [password]);
    },
    /* 3: invoice */
    pdfText: async function (file, opts) {
      var r = await pdfTextPages(await fileBytes(file), opts);
      return r.pages.join("\n\n");
    },
    byokExtract: async function (text, opts) {
      var AiByok = await loadByok();
      if (!AiByok) return null;
      var settings = AiByok.getSettings ? AiByok.getSettings() : {};
      var saved = AiByok.savedProviders ? AiByok.savedProviders() : [];
      var provider = (settings.defaultProvider && AiByok.hasKey(settings.defaultProvider))
        ? settings.defaultProvider : saved[0];
      if (!provider || !AiByok.hasKey(provider)) return null;
      if (opts.onNote) opts.onNote("Sending the invoice text to " + provider +
        " with your saved key (directly from this browser)…");
      var model = (settings.perProviderModel && settings.perProviderModel[provider]) ||
        settings.defaultModel || undefined;
      var res = await AiByok.chat({
        provider: provider, model: model,
        messages: [{ role: "user", parts: [{ type: "text", text:
          "Extract this invoice into a JSON array of objects with keys " +
          "field and value, including invoice number, dates, vendor, buyer, " +
          "tax ids, subtotal, tax, total, and one object per line item " +
          "(field = item name, value = amount). Reply with JSON only.\n\n" +
          String(text).slice(0, 30000) }] }]
      });
      return { rows: aiReplyToRows(res && res.text), provider: provider };
    },
    /* 4: image */
    imageToPdf: async function (file, opts) {
      var url = URL.createObjectURL(file.blob || file);
      try {
        var img = await new Promise(function (res, rej) {
          var im = new Image();
          im.onload = function () { res(im); };
          im.onerror = function () { rej(new Error("that file could not be read as an image")); };
          im.src = url;
        });
        var maxSide = 1600, scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
        var cv = document.createElement("canvas");
        cv.width = Math.max(1, Math.round(img.naturalWidth * scale));
        cv.height = Math.max(1, Math.round(img.naturalHeight * scale));
        var g = cv.getContext("2d");
        g.fillStyle = "#ffffff"; g.fillRect(0, 0, cv.width, cv.height);
        g.drawImage(img, 0, 0, cv.width, cv.height);
        if (opts.onNote) opts.onNote("Compressed to " + cv.width + "×" + cv.height + "…");
        var blob = await canvasBlob(cv, "image/webp", 0.82);
        var format = "webp";
        if (!blob || blob.type !== "image/webp") { blob = await canvasBlob(cv, "image/jpeg", 0.82); format = "jpeg"; }
        var PDFLib = needPdfLib();
        var doc = await PDFLib.PDFDocument.create();
        var bytes = new Uint8Array(await blob.arrayBuffer());
        var embedded = format === "jpeg" ? await doc.embedJpg(bytes)
          : await doc.embedPng(new Uint8Array(await (await canvasBlob(cv, "image/png")).arrayBuffer()));
        var pageW = 595.28, pageH = 841.89, margin = 36;
        var fit = Math.min((pageW - margin * 2) / cv.width, (pageH - margin * 2) / cv.height);
        var w = cv.width * fit, h = cv.height * fit;
        var page = doc.addPage([pageW, pageH]);
        page.drawImage(embedded, { x: (pageW - w) / 2, y: (pageH - h) / 2, width: w, height: h });
        return { bytes: await doc.save({ useObjectStreams: true }), format: format,
                 width: cv.width, height: cv.height, imageBytes: blob.size };
      } finally { URL.revokeObjectURL(url); }
    },
    /* 5: CSV report */
    csvReportPdf: async function (rows, chart, title) {
      var PDFLib = needPdfLib();
      var cv = document.createElement("canvas");
      cv.width = 1000; cv.height = 520;
      var g = cv.getContext("2d");
      g.fillStyle = "#ffffff"; g.fillRect(0, 0, cv.width, cv.height);
      var max = Math.max.apply(null, chart.values.concat([0])) || 1;
      var bw = Math.min(72, (cv.width - 120) / Math.max(1, chart.labels.length) - 14);
      g.font = "20px system-ui, sans-serif"; g.fillStyle = "#26190e";
      g.fillText(String(chart.valueCol || "value").slice(0, 60), 40, 36);
      chart.labels.forEach(function (label, i) {
        var h = Math.max(2, (chart.values[i] / max) * 360);
        var x = 60 + i * ((cv.width - 120) / Math.max(1, chart.labels.length));
        g.fillStyle = "#0e7a5f";
        g.fillRect(x, 440 - h, bw, h);
        g.fillStyle = "#26190e"; g.font = "17px system-ui, sans-serif";
        g.fillText(String(chart.values[i]), x, 428 - h);
        g.save(); g.translate(x + 4, 452); g.rotate(-0.5);
        g.fillText(String(label).slice(0, 22), 0, 14); g.restore();
      });
      var png = await canvasBlob(cv, "image/png");
      var doc = await PDFLib.PDFDocument.create();
      var font = await doc.embedFont(PDFLib.StandardFonts.Helvetica);
      var bold = await doc.embedFont(PDFLib.StandardFonts.HelveticaBold);
      var page = doc.addPage([595.28, 841.89]);
      var y = 800;
      function text(s, size, f) {
        page.drawText(String(s).replace(/[^\x20-\x7E]/g, "?").slice(0, 110),
          { x: 40, y: y, size: size, font: f || font });
        y -= size + 8;
      }
      text(title, 18, bold);
      text((rows.length - 1) + " data rows · " + rows[0].length + " columns · chart: " +
        chart.valueCol + " by " + rows[0][0], 11);
      y -= 6;
      var img = await doc.embedPng(new Uint8Array(await png.arrayBuffer()));
      page.drawImage(img, { x: 40, y: y - 268, width: 515, height: 268 });
      y -= 292;
      text("First rows", 13, bold);
      rows.slice(0, 13).forEach(function (r, i) {
        text(r.join("  |  "), i === 0 ? 10.5 : 10, i === 0 ? bold : font);
      });
      text("Cleaned and charted on this device by Stackpile. Check the numbers before sharing.", 9);
      return doc.save({ useObjectStreams: true });
    },
    /* Camera scan: ScanEngine detect -> warp -> enhance on a pixel
       buffer (pure, Node-testable), then OCR words, then a searchable
       PDF with an invisible text layer over each page image. */
    scanProcessImage: function (img, filterMode, scanEngine) {
      var E = scanEngine || root.ScanEngine;
      if (!E) throw new Error("the edge-detection engine did not load — reload and try again");
      var det = E.detectQuad(img);
      var corners = det.corners;
      var wTop = Math.hypot(corners[1].x - corners[0].x, corners[1].y - corners[0].y);
      var wBot = Math.hypot(corners[2].x - corners[3].x, corners[2].y - corners[3].y);
      var hL = Math.hypot(corners[3].x - corners[0].x, corners[3].y - corners[0].y);
      var hR = Math.hypot(corners[2].x - corners[1].x, corners[2].y - corners[1].y);
      var outW = Math.max(50, Math.round(Math.max(wTop, wBot)));
      var outH = Math.max(50, Math.round(Math.max(hL, hR)));
      var cap = 2000, sc = Math.min(1, cap / Math.max(outW, outH));
      var warped = E.warpPerspective(img, corners, Math.round(outW * sc), Math.round(outH * sc));
      var enhanced = E.applyFilter(warped, filterMode || "clean");
      return { img: enhanced, corners: corners, confidence: det.confidence,
               flagged: !!det.flagged, reason: det.reason || "" };
    },
    loadScanEngine: function () {
      if (root.ScanEngine) return Promise.resolve(root.ScanEngine);
      if (typeof document === "undefined") return Promise.reject(new Error("edge detection unavailable"));
      return new Promise(function (resolve, reject) {
        var sc = document.createElement("script");
        sc.src = "/assets/js/scan-engine.js" + (root.__SPV ? "?v=" + root.__SPV : "");
        sc.onload = function () { root.ScanEngine ? resolve(root.ScanEngine) : reject(new Error("edge detection failed to load")); };
        sc.onerror = function () { reject(new Error("edge detection failed to load — check your connection")); };
        document.head.appendChild(sc);
      });
    },
    scanPageImageObj: async function (page) {
      var cv = page.canvas;
      if (!cv && page.file) {
        var url = URL.createObjectURL(page.file.blob || page.file);
        try {
          var img = await new Promise(function (res, rej) {
            var im = new Image();
            im.onload = function () { res(im); };
            im.onerror = function () { rej(new Error("that photo could not be read")); };
            im.src = url;
          });
          var cap = 2200, sc = Math.min(1, cap / Math.max(img.naturalWidth, img.naturalHeight));
          cv = document.createElement("canvas");
          cv.width = Math.round(img.naturalWidth * sc); cv.height = Math.round(img.naturalHeight * sc);
          cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
        } finally { URL.revokeObjectURL(url); }
      }
      if (!cv) throw new Error("a captured page was lost — retake it");
      var id = cv.getContext("2d").getImageData(0, 0, cv.width, cv.height);
      return { data: id.data, width: cv.width, height: cv.height };
    },
    ocrScanPage: async function (page, opts) {
      var cv = document.createElement("canvas");
      cv.width = page.img.width; cv.height = page.img.height;
      var g = cv.getContext("2d");
      var id = g.createImageData(cv.width, cv.height);
      id.data.set(page.img.data.subarray ? page.img.data.subarray(0, cv.width * cv.height * 4) : page.img.data);
      g.putImageData(id, 0, 0);
      if (root.__cdnLoad) await root.__cdnLoad("tesseract");
      if (!root.Tesseract) throw new Error("the OCR engine could not download — check your connection and try again");
      var res = await root.Tesseract.recognize(cv, "eng");
      var data = (res && res.data) || {};
      var words = (data.words || []).map(function (w) {
        return { text: w.text, bbox: w.bbox };
      }).filter(function (w) { return w.text && w.bbox; });
      var jpg = await canvasBlob(cv, "image/jpeg", 0.85);
      return { words: words, text: data.text || "",
               jpegBytes: new Uint8Array(await jpg.arrayBuffer()) };
    },
    /* pages: [{jpegBytes,width,height,words:[{text,bbox}],text}] */
    buildSearchableScanPdf: async function (pages) {
      var PDFLib = needPdfLib();
      var doc = await PDFLib.PDFDocument.create();
      var font = await doc.embedFont(PDFLib.StandardFonts.Helvetica);
      for (var i = 0; i < pages.length; i++) {
        var pg = pages[i];
        var img = await doc.embedJpg(pg.jpegBytes);
        var pageW = 595.28, pageH = 841.89, margin = 24;
        var fit = Math.min((pageW - margin * 2) / pg.width, (pageH - margin * 2) / pg.height);
        var w = pg.width * fit, h = pg.height * fit;
        var x0 = (pageW - w) / 2, y0 = (pageH - h) / 2;
        var page = doc.addPage([pageW, pageH]);
        page.drawImage(img, { x: x0, y: y0, width: w, height: h });
        (pg.words || []).forEach(function (wd) {
          var t = String(wd.text || "").replace(/[^\x20-\x7E]/g, "").trim();
          if (!t || !wd.bbox) return;
          var size = Math.max(4, (wd.bbox.y1 - wd.bbox.y0) * fit);
          try {
            page.drawText(t, { x: x0 + wd.bbox.x0 * fit,
              y: y0 + h - wd.bbox.y1 * fit, size: size, font: font, opacity: 0 });
          } catch (e) { /* unencodable word stays in the .txt */ }
        });
      }
      return doc.save({ useObjectStreams: true });
    }
  };
  var byokPromise = null;
  function loadByok() {
    if (root.AiByok) return Promise.resolve(root.AiByok);
    if (typeof document === "undefined") return Promise.resolve(null);
    if (byokPromise) return byokPromise;
    byokPromise = new Promise(function (resolve) {
      var sc = document.createElement("script");
      sc.src = "/assets/js/ai-byok.js" + (root.__SPV ? "?v=" + root.__SPV : "");
      sc.onload = function () { resolve(root.AiByok || null); };
      sc.onerror = function () { byokPromise = null; resolve(null); };
      document.head.appendChild(sc);
    });
    return byokPromise;
  }

  /* ---------------- pipeline step chains ---------------- */
  function stepChains(eng) {
    return {
      "scan-ocr-csv": [
        async function (inp) {
          if (!inp.files.length) throw new Error("choose a scanned PDF first");
          return { kind: "pdf", file: inp.files[0], name: inp.files[0].name };
        },
        async function (cur, opts) {
          var r = await eng.ocrPdfToLines(cur.file, opts);
          if (!r.lines.join("").trim())
            throw new Error("OCR found no readable text — try a clearer scan or the OCR tool for language options");
          return { kind: "text", name: cur.name, lines: r.lines,
                   note: r.pages + " page(s) read" + (r.total > r.pages ? " (first " + r.pages + " of " + r.total + ")" : "") };
        },
        async function (cur) {
          var rows = linesToTable(cur.lines);
          if (!rows.length) throw new Error("no table-like rows were found in the OCR text");
          return { kind: "rows", name: cur.name, rows: rows, note: rows.length + " rows" };
        },
        async function (cur) {
          var name = base(cur.name) + "-tables.csv";
          return { kind: "csv", name: name, rows: cur.rows,
                   blob: blobOf(rowsToCsv(cur.rows), "text/csv;charset=utf-8"),
                   downloads: [{ name: name, blob: blobOf(rowsToCsv(cur.rows), "text/csv;charset=utf-8") }] };
        }
      ],
      "camera-scan-pdf": [
        async function (inp, opts) {
          var pages = (opts && opts.scanPages) || [];
          if (!pages.length && inp.files.length)
            pages = inp.files.map(function (f) { return { file: f, name: f.name }; });
          if (!pages.length) throw new Error("take a photo or upload page photos first");
          if (pages.length > 20) throw new Error("20 pages max per run — split the document");
          return { kind: "scan-pages", name: "scan", pages: pages,
                   note: pages.length + " page(s) captured" };
        },
        async function (cur, opts) {
          var E = await eng.loadScanEngine();
          var out = [], flagged = 0;
          for (var i = 0; i < cur.pages.length; i++) {
            if (opts.cancelled && opts.cancelled()) throw cancelledError();
            if (opts.onNote) opts.onNote("Straightening page " + (i + 1) + " of " + cur.pages.length + "…");
            var imgObj = cur.pages[i].imgObj || await eng.scanPageImageObj(cur.pages[i]);
            var r = eng.scanProcessImage(imgObj, (opts && opts.scanFilter) || "clean", E);
            if (r.flagged) flagged++;
            out.push({ img: r.img, confidence: r.confidence, flagged: r.flagged });
          }
          return { kind: "scan-pages", name: cur.name, pages: out,
                   note: flagged ? flagged + " page(s) had uncertain edges — check the PDF and retake if skewed"
                     : "edges found on every page" };
        },
        async function (cur) {
          return { kind: "scan-pages", name: cur.name, pages: cur.pages,
                   note: "enhanced look applied" };
        },
        async function (cur, opts) {
          var out = [], allLines = [];
          for (var i = 0; i < cur.pages.length; i++) {
            if (opts.cancelled && opts.cancelled()) throw cancelledError();
            if (opts.onNote) opts.onNote("OCR page " + (i + 1) + " of " + cur.pages.length + "…");
            var r = await eng.ocrScanPage(cur.pages[i], opts);
            var lines = wordsToLines(r.words);
            if (!lines.length && r.text) lines = String(r.text).split(/\r?\n/).filter(Boolean);
            allLines = allLines.concat(lines);
            out.push({ jpegBytes: r.jpegBytes, width: cur.pages[i].img.width,
                       height: cur.pages[i].img.height, words: r.words,
                       text: lines.join("\n") });
          }
          return { kind: "scan-ocr", name: cur.name, pages: out, lines: allLines,
                   note: allLines.length + " line(s) recognised" };
        },
        async function (cur) {
          var bytes = await eng.buildSearchableScanPdf(cur.pages);
          var stamp = new Date().toISOString().slice(0, 10);
          var pdfName = "scan-" + stamp + "-searchable.pdf";
          var pdfBlob = blobOf(bytes, "application/pdf");
          var txt = cur.pages.map(function (p, i) {
            return "--- Page " + (i + 1) + " ---\n" + (p.text || "");
          }).join("\n\n") + "\n";
          var downloads = [{ name: pdfName, blob: pdfBlob },
            { name: "scan-" + stamp + ".txt", blob: blobOf(txt, "text/plain;charset=utf-8") }];
          var rows = scanTableRows(cur.lines);
          if (rows) downloads.push({ name: "scan-" + stamp + "-table.csv",
            blob: blobOf(rowsToCsv(rows), "text/csv;charset=utf-8") });
          return { kind: "pdf", bytes: bytes, name: pdfName, blob: pdfBlob,
                   downloads: downloads,
                   note: rows ? "table found — CSV included" : "no table structure found — PDF + text only" };
        }
      ],
      "merge-protect": [
        async function (inp) {
          if (!inp.files.length) throw new Error("choose at least one PDF");
          var bytes = await eng.mergePdfs(inp.files);
          return { kind: "pdf", bytes: bytes, name: base(inp.files[0].name) + "-merged.pdf",
                   note: inp.files.length + " file(s) merged" };
        },
        async function (cur) {
          var bytes = await eng.compressPdf(cur.bytes);
          return { kind: "pdf", bytes: bytes, name: cur.name,
                   note: Math.max(1, Math.round(bytes.length / 1024)) + " KB" };
        },
        async function (cur, opts) {
          var r = await eng.redactPdf(cur.bytes, opts);
          return { kind: "pdf", bytes: r.bytes, name: cur.name,
                   note: r.finds ? r.finds + " personal-data item(s) blacked out on " +
                     r.rebuilt + " rebuilt page(s) — patterns only, review the result"
                     : "no email/phone/card/PAN/Aadhaar patterns found — names and addresses are not detected, review the result" };
        },
        async function (cur, opts) {
          if (!opts.password || opts.password.length < 4)
            throw new Error("set a password of at least 4 characters before running");
          var bytes = await eng.protectPdf(cur.bytes, opts.password);
          var name = base(cur.name) + "-protected.pdf";
          var blob = blobOf(bytes, "application/pdf");
          return { kind: "pdf", bytes: bytes, name: name, blob: blob,
                   downloads: [{ name: name, blob: blob }] };
        }
      ],
      "invoice-sql": [
        async function (inp, opts) {
          if (!inp.files.length) throw new Error("choose an invoice PDF");
          var text = await eng.pdfText(inp.files[0], opts);
          if (!String(text).trim())
            throw new Error("this PDF has no text layer — run the Scanned PDF → CSV pipeline first, or OCR it");
          return { kind: "text", name: inp.files[0].name, text: text };
        },
        async function (cur, opts) {
          var ai = null, aiError = "";
          try { ai = await eng.byokExtract(cur.text, opts); }
          catch (e) { aiError = e && e.message ? e.message : String(e); }
          if (ai && ai.rows && ai.rows.length > 1)
            return { kind: "rows", name: cur.name, rows: ai.rows,
                     note: "extracted with your " + ai.provider + " key" };
          var local = invoiceLocalExtract(cur.text);
          if (local.rows.length < 2)
            throw new Error("no invoice fields or line items could be read locally" +
              (aiError ? " (AI step failed: " + aiError + ")" : " — add an AI key in Settings for AI extraction"));
          return { kind: "rows", name: cur.name, rows: local.rows,
                   note: aiError ? "AI step failed (" + aiError + ") — used local extract on this device"
                     : "no AI key saved — extracted locally on this device" };
        },
        async function (cur) {
          var name = base(cur.name) + "-invoice.csv";
          var blob = blobOf(rowsToCsv(cur.rows), "text/csv;charset=utf-8");
          return { kind: "rows", name: cur.name, rows: cur.rows,
                   downloads: [{ name: name, blob: blob }], note: (cur.rows.length - 1) + " rows" };
        },
        async function (cur) {
          var name = base(cur.name) + "-invoice.sql";
          var blob = blobOf(rowsToSql(cur.rows, base(cur.name) + "_invoice"), "text/plain;charset=utf-8");
          return { kind: "sql", name: name, rows: cur.rows, blob: blob,
                   downloads: (cur.downloads || []).concat([{ name: name, blob: blob }]) };
        }
      ],
      "image-pdf": [
        async function (inp) {
          if (!inp.files.length) throw new Error("choose an image");
          return { kind: "image", file: inp.files[0], name: inp.files[0].name };
        },
        async function (cur, opts) {
          var r = await eng.imageToPdf(cur.file, opts);
          return { kind: "pdf", bytes: r.bytes, name: cur.name, format: r.format,
                   note: r.width + "×" + r.height + ", " +
                     Math.max(1, Math.round(r.imageBytes / 1024)) + " KB image" };
        },
        async function (cur) {
          return { kind: "pdf", bytes: cur.bytes, name: cur.name,
                   note: "converted to " + String(cur.format || "jpeg").toUpperCase() };
        },
        async function (cur) {
          var name = base(cur.name) + ".pdf";
          var blob = blobOf(cur.bytes, "application/pdf");
          return { kind: "pdf", bytes: cur.bytes, name: name, blob: blob,
                   downloads: [{ name: name, blob: blob }] };
        }
      ],
      "csv-report": [
        async function (inp) {
          if (!inp.files.length) throw new Error("choose a CSV file");
          var f = inp.files[0];
          var text = f.text ? await f.text()
            : new TextDecoder().decode(await fileBytes(f));
          var rows = parseCSV(text);
          if (rows.length < 2) throw new Error("this CSV needs a header row and at least one data row");
          return { kind: "rows", name: f.name, rows: rows, note: (rows.length - 1) + " data rows" };
        },
        async function (cur) {
          var r = cleanRows(cur.rows);
          if (r.rows.length < 2) throw new Error("nothing was left after cleaning — check the CSV");
          return { kind: "rows", name: cur.name, rows: r.rows,
                   note: r.stats.emptyDropped + " empty and " + r.stats.dupesDropped +
                     " duplicate row(s) dropped" };
        },
        async function (cur) {
          var chart = chartData(cur.rows);
          if (!chart.labels.length) throw new Error("no numbers or categories to chart in this CSV");
          return { kind: "chart", name: cur.name, rows: cur.rows, chart: chart,
                   note: chart.valueCol + " by " + cur.rows[0][0] };
        },
        async function (cur) {
          var bytes = await eng.csvReportPdf(cur.rows, cur.chart,
            base(cur.name) + " — report");
          var name = base(cur.name) + "-report.pdf";
          var blob = blobOf(bytes, "application/pdf");
          return { kind: "pdf", bytes: bytes, name: name, blob: blob,
                   downloads: [{ name: name, blob: blob }] };
        }
      ]
    };
  }
  /* Same-tab navigation that keeps the visitor's language: a bare
     location.href = "/tool/x" dropped the /<lang>/ prefix, so a Japanese
     visitor landed on the English page (then bounced back via the boot
     self-heal, a second full load). spLocaleUrl is the router's own
     prefixer; absent (tests, file://) it is a no-op. */
  var PORTAL = "<svg class=\"portal-ico\" viewBox=\"0 0 24 24\" width=\"14\" height=\"14\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><circle class=\"pi-ring\" cx=\"12\" cy=\"12\" r=\"5.5\"/><rect x=\"1.5\" y=\"8\" width=\"5\" height=\"8\" rx=\"1.2\"/><rect x=\"17.5\" y=\"8\" width=\"5\" height=\"8\" rx=\"1.2\"/><path class=\"pi-ok\" d=\"m19 12 1.2 1.2 2-2.4\"/><rect class=\"pi-file\" x=\"10\" y=\"10\" width=\"4\" height=\"4\" rx=\"1\" stroke=\"none\"/></svg>";
  function haptic(k) { try { if (root.spHaptic) root.spHaptic(k); } catch (e) { /* decoration only */ } }
  function localHref(path) {
    try {
      if (root && typeof root.spLocaleUrl === "function") return root.spLocaleUrl(path);
    } catch (e) { /* fall back to the plain path */ }
    return path;
  }
  async function runPreset(id, files, opts, eng) {
    var preset = presetById(id);
    if (!preset) throw new Error("unknown pipeline: " + id);
    if (preset.goto) {
      if (root.location) root.location.href = localHref(preset.goto);
      throw new Error("this pipeline opens in " + preset.goto + " — import your file there");
    }
    var chains = stepChains(eng || engines);
    if (!chains[id]) {
      var waves = [root.StackpilePipelinesWave1, root.StackpilePipelinesWave2, root.StackpilePipelinesWave3, root.StackpilePipelinesDEWaveA, root.StackpilePipelinesCSEEE, root.StackpilePipelinesCivilWave1, root.StackpilePipelinesVLSI, root.StackpilePipelinesIT, root.StackpilePipelinesMed, root.StackpilePipelinesSoon];
      for (var wi = 0; wi < waves.length; wi++) {
        var w = waves[wi];
        var sc = w && (w.stepChains || w.stepChainsWave1);
        if (sc) {
          var wc = sc(w.engines || w.enginesWave1);
          if (wc[id]) { chains[id] = wc[id]; break; }
        }
      }
    }
    if (!chains[id]) throw new Error("this pipeline is not available on this page — reload and try again");
    return runSteps(preset, chains[id], { files: files || [] }, opts || {});
  }

  /* ---------------- UI (browser only) ---------------- */
  var CSS = ""
    + ".spp-strip{margin:18px 0 6px;padding:14px;border:2px solid var(--accent,#0e7a5f);border-radius:18px;background:linear-gradient(135deg,rgba(14,122,95,.10),rgba(217,164,65,.12))}.spp-head{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 4px}.spp-badge{background:var(--accent,#0e7a5f);color:#fff;font-size:.68rem;font-weight:900;letter-spacing:.08em;padding:3px 8px;border-radius:999px}.spp-sub{margin:0 0 10px;font-size:.85rem;color:var(--ink-2,#5b4a38)}.spp-card .spp-steps,.spp-saas-card .spp-steps{display:flex;flex-wrap:wrap;gap:4px;margin-top:7px}.spp-card .spp-steps i,.spp-saas-card .spp-steps i{font-style:normal;font-size:.68rem;font-weight:700;border:1px solid var(--line,#d8c9ae);border-radius:999px;padding:2px 7px;white-space:nowrap}.spp-guide{display:inline-block;margin-top:9px;font-size:.78rem;font-weight:800}"
    + ".spp-head h2{font-size:1.05rem;margin:0}.spp-head span{font-size:.82rem;color:var(--ink-2,#5b4a38)}"
    + ".spp-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px;padding:2px}@media(max-width:640px){.spp-cards{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;padding:2px 2px 10px}.spp-cardwrap{flex:0 0 85%;scroll-snap-align:start}}.spp-count{font-weight:800;margin:0 0 10px}.spp-cards-all{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px;overflow:visible}@media(max-width:640px){.spp-cards-all{display:grid;grid-template-columns:1fr;overflow:visible}.spp-cards-all .spp-cardwrap{flex:none;width:auto}}"
    + ".spp-cardwrap{display:flex;flex-direction:column;background:var(--panel,#fffaf0);border:var(--border,1.5px solid var(--line,#d8c9ae));border-radius:18px;padding:16px;box-shadow:var(--shadow,5px 5px 0 rgba(38,25,14,.13));min-width:0}"
    + ".spp-card{display:block;width:100%;text-align:left;cursor:pointer;border:0;background:none;color:var(--ink,#26190e);padding:0;font:inherit}"
    + ".spp-cardwrap:hover{transform:translate(-1px,-1px)}.spp-card b{display:block;font-size:1rem;line-height:1.15;font-weight:800;letter-spacing:-.01em;margin-bottom:5px}"
    + ".spp-card small{display:block;font-size:.85rem;line-height:1.4;color:var(--ink-2,#5b4a38)}"
    + ".spp-card .spp-go{display:inline-block;margin-top:9px;font-size:.82rem;font-weight:800;color:var(--accent,#0e7a5f)}"
    + ".spp-panel{position:fixed;inset:0;z-index:10050;display:flex;flex-direction:column;"
    + "background:var(--panel,#fffaf0);color:var(--ink,#26190e);overscroll-behavior:contain}"
    + "html.spp-lock,html.spp-lock body{overflow:hidden!important;overscroll-behavior:none}"
    + ".spp-sheet-head{flex:0 0 auto;display:flex;align-items:center;gap:10px;padding:calc(10px + env(safe-area-inset-top)) 14px 10px;border-bottom:2px solid var(--line,#d8c9ae);background:var(--panel,#fffaf0)}"
    + ".spp-sheet-head h3{flex:1;min-width:0;margin:0;font-size:1.05rem;line-height:1.2;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}"
    + ".spp-back,.spp-x{flex:0 0 auto;width:44px;height:44px;border:2px solid var(--ink,#26190e);border-radius:12px;background:var(--bg,#fff);color:inherit;font-size:1.05rem;font-weight:900;cursor:pointer}"
    + ".spp-progress{flex:0 0 auto;display:flex;gap:6px;padding:10px 16px 2px;max-width:760px;width:100%;margin:0 auto;box-sizing:border-box}"
    + ".spp-progress i{height:6px;flex:1;background:var(--line,#d8c9ae);border-radius:99px}"
    + ".spp-progress i.on{background:#f06292}"
    + ".spp-sheet-body{flex:1 1 auto;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;width:100%;max-width:760px;margin:0 auto;box-sizing:border-box;padding:12px 16px 20px}"
    + ".spp-sheet-foot{flex:0 0 auto;border-top:2px solid var(--line,#d8c9ae);background:var(--panel,#fffaf0);padding:10px 16px calc(12px + env(safe-area-inset-bottom))}"
    + ".spp-sheet-foot-inner{max-width:760px;margin:0 auto}"
    + ".spp-sheet-foot [data-spp-status]{margin:0 0 8px;font-size:.86rem;font-weight:700;color:var(--ink-2,#5b4a38);text-align:center}"
    + ".spp-foot-actions{display:flex;flex-wrap:wrap;gap:8px}.spp-foot-actions>*{flex:1 1 auto;min-height:52px;display:flex;align-items:center;justify-content:center;text-align:center}"
    + ".spp-panel p{margin:4px 0;font-size:.86rem;color:var(--ink-2,#5b4a38)}"
    + ".spp-tag{display:inline-block;background:#ffe1ec;color:#26190e;padding:5px 10px;border-radius:99px;font-size:.72rem;font-weight:900;letter-spacing:.05em;margin:4px 0 8px}"
    + ".spp-steps{list-style:none;margin:10px 0;padding:0}.spp-steps li{display:flex;gap:9px;align-items:flex-start;"
    + "padding:6px 0;font-size:.9rem}.spp-ico{flex:0 0 20px;width:20px;height:20px;border-radius:50%;text-align:center;"
    + "line-height:20px;font-size:.75rem;font-weight:900;border:1.5px solid var(--line,#d8c9ae)}"
    + ".spp-steps li[data-state=running] .spp-ico{border-color:var(--accent,#0e7a5f);color:var(--accent,#0e7a5f);"
    + "animation:spp-pulse 1s infinite alternate}"
    + ".spp-steps li[data-state=done] .spp-ico{background:var(--accent,#0e7a5f);color:#fff;border-color:var(--accent,#0e7a5f)}"
    + ".spp-steps li[data-state=error] .spp-ico{background:#b3261e;color:#fff;border-color:#b3261e}"
    + "@keyframes spp-pulse{from{opacity:.45}to{opacity:1}}"
    + ".spp-badge{display:inline-flex;align-items:center;gap:5px}.spp-badge .portal-ico .pi-ring,.spp-badge .portal-ico .pi-ok{stroke:#fff}"
    + ".spp-badge .portal-ico{stroke:#fff}.spp-portal{display:inline-flex;vertical-align:middle;margin-right:6px}"
    + ".spp-sheet .portal-ico{width:18px;height:18px}.spp-card:hover .portal-ico .pi-file,.spp-run:hover .portal-ico .pi-file{animation:pi-thru 1.6s ease-in-out infinite}"
    + ".spp-run,.spp-card,.spp-cardwrap{transition:transform .12s ease,box-shadow .12s ease}.spp-run:active{transform:scale(.96)}.spp-cardwrap:active{transform:scale(.985)}"
    + ".spp-steps li[data-state=done] .spp-ico{animation:spp-pop .32s cubic-bezier(.3,1.6,.5,1)}.spp-steps li[data-state=error] .spp-ico{animation:spp-shake .36s}"
    + "@keyframes spp-pop{0%{transform:scale(.4)}100%{transform:scale(1)}}@keyframes spp-shake{25%{transform:translateX(-3px)}75%{transform:translateX(3px)}}"
    + ".spp-hsub{margin:0 0 12px;font-size:.92rem;color:var(--ink-2,#5b4a38);max-width:60ch}.spp-hrow{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:0 0 12px}"
    + ".spp-head .spp-stats{margin-left:auto}@media(max-width:640px){.spp-head .spp-stats{margin:4px 0 0;flex-basis:100%}}.spp-hfilter{display:flex;flex-wrap:wrap;gap:8px;padding:2px;flex:1 1 100%;min-width:0}"
    + ".spp-hchip{flex:0 0 auto;min-height:40px;padding:0 14px;border:2px solid var(--ink,#26190e);border-radius:999px;background:var(--panel,#fffaf0);color:var(--ink,#26190e);font:inherit;font-weight:800;font-size:.84rem;cursor:pointer;transition:transform .12s ease,background .15s ease}"
    + ".spp-hchip:active{transform:scale(.95)}.spp-hchip[aria-pressed=true]{background:var(--ink,#26190e);color:#fffaf0}"
    + ".spp-hgrid,.spp-cards-all{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));gap:14px}@media(max-width:640px){.spp-hgrid{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;padding:2px 2px 10px;gap:10px}.spp-hgrid .spp-fcard{flex:0 0 84%;scroll-snap-align:start}.spp-cards .spp-fcard{flex:0 0 84%;scroll-snap-align:start}}"
    + ".spp-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}.spp-hmore{display:flex;flex-wrap:wrap;gap:14px;align-items:center;margin:14px 0 0}.spp-hmore a:not(.spp-btn){font-weight:800}"
    + "@keyframes spp-rise{from{opacity:0;transform:translateY(10px) scale(.98)}to{opacity:1;transform:none}}@keyframes spp-lit{0%,55%,100%{transform:none}22%{transform:translateY(-3px);box-shadow:0 5px 10px -4px var(--c)}}"
    + ".spp-fcard{--c:#0e7a5f;position:relative;display:flex;flex-direction:column;gap:11px;background:var(--panel,#fff);color:var(--ink,#26190e);border:1px solid var(--line,#e2d6bd);border-radius:14px;padding:14px;box-shadow:0 1px 0 rgba(38,25,14,.05);transition:transform .16s ease,box-shadow .16s ease,border-color .16s ease;animation:spp-rise .38s cubic-bezier(.2,.8,.3,1) both;animation-delay:calc(var(--i,0)*40ms)}"
    + ".spp-fcard[data-spp-cat=PDF]{--c:#d94b4b}.spp-fcard[data-spp-cat=Image]{--c:#d6477f}.spp-fcard[data-spp-cat=Data]{--c:#2f6fd6}.spp-fcard[data-spp-cat=Business]{--c:#b87a0c}.spp-fcard[data-spp-cat=Career]{--c:#7a56d6}.spp-fcard[data-spp-cat=Dev]{--c:#475569}.spp-fcard[data-spp-cat=Media]{--c:#0e8f9a}.spp-fcard[data-spp-cat=Civil]{--c:#8a6d3b}.spp-fcard[data-spp-cat=VLSI]{--c:#5b6ee1}.spp-fcard[data-spp-cat=IT]{--c:#2f8f6b}"
    + ".spp-fcard:hover,.spp-fcard:focus-within{transform:translateY(-2px);border-color:var(--c);box-shadow:0 12px 24px -14px rgba(38,25,14,.45)}"
    + ".spp-ftop{display:flex;align-items:center;gap:8px}.spp-fcard .spp-fcat{font-size:.72rem;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:var(--c);background:color-mix(in srgb,var(--c) 13%,transparent);border-radius:999px;padding:3px 9px}.spp-ftime{margin-left:auto;display:inline-flex;align-items:center;gap:4px;font-size:.78rem;font-weight:700;color:var(--ink-2,#5b4a38)}"
    + ".spp-flow{display:flex;align-items:center;list-style:none;margin:2px 0;padding:0}.spp-node{flex:0 0 30px;width:30px;height:30px;border-radius:9px;border:1.5px solid var(--c);color:var(--c);background:var(--panel,#fff);display:flex;align-items:center;justify-content:center;position:relative;font-size:.7rem;font-weight:900}"
    + ".spp-node svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.spp-node+.spp-node{margin-left:16px}.spp-node+.spp-node::before{content:'';position:absolute;right:100%;top:50%;width:16px;height:2px;margin-top:-1px;background:var(--c);opacity:.4}"
    + ".spp-node:last-child{background:var(--c);color:#fff}.spp-node.spp-more{border-style:dashed}"
    + ".spp-fcard:hover .spp-node{animation:spp-lit 1.5s ease-in-out infinite;animation-delay:calc(var(--n,0)*.13s)}"
    + ".spp-fcard h3{margin:0;font-size:1rem;line-height:1.25;font-weight:800;letter-spacing:-.01em}.spp-fdesc{margin:0;font-size:.84rem;line-height:1.45;color:var(--ink-2,#5b4a38);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:2.9em}"
    + ".spp-ffoot{display:flex;align-items:center;gap:8px;margin-top:auto}.spp-frun{flex:1 1 auto;display:inline-flex;align-items:center;justify-content:center;gap:8px;background:var(--ink,#26190e)!important;color:#fffaf0!important;border:0;border-radius:10px;min-height:44px;padding:0 14px;font:inherit;font-weight:800;cursor:pointer;transition:transform .12s ease,background .15s ease}"
    + ".spp-frun .portal-ico{width:20px;height:20px;stroke:#fffaf0}.spp-frun .portal-ico .pi-ring,.spp-frun .portal-ico .pi-ok{stroke:#fffaf0}.spp-frun:hover .pi-file{animation:pi-thru 1.2s ease-in-out infinite}.spp-frun:active{transform:scale(.97)}"
    + ".spp-ibtn{flex:0 0 44px;width:44px;height:44px;display:inline-flex;align-items:center;justify-content:center;border:1px solid var(--line,#e2d6bd);border-radius:10px;background:transparent;color:var(--ink-2,#5b4a38);cursor:pointer;text-decoration:none;transition:background .15s ease,color .15s ease,transform .12s ease}"
    + ".spp-ibtn svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.spp-ibtn:hover{background:var(--yellow-soft,#fff1c9);color:var(--ink,#26190e)}.spp-ibtn:active{transform:scale(.93)}.spp-ibtn.is-done{color:#0e7a5f;border-color:#0e7a5f}"
    + ".spp-hmore .spp-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:0 20px;line-height:1.2}.spp-hmore .spp-btn-ghost{background:var(--panel,#fffaf0)!important;color:var(--ink,#26190e)!important;border:1.5px solid var(--ink,#26190e);transition:background .15s ease,transform .12s ease}.spp-hmore .spp-btn-ghost:hover{background:var(--yellow-soft,#fff1c9)!important}.spp-hmore .spp-btn-ghost:active{transform:scale(.97)}.spp-hbuild svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round}.spp-hmore-note{font-size:.84rem;color:var(--ink-2,#5b4a38);flex:1 1 200px;min-width:0}@media(max-width:640px){.spp-hmore{gap:10px}.spp-hmore .spp-btn{flex:1 1 100%;padding:0 14px}.spp-hmore-note{flex-basis:100%}}"
    + ".spp-wfhero{--c:#f6c453;display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:22px;align-items:center;margin:4px 0 6px;padding:24px;border-radius:18px;background:var(--ink,#26190e);color:#fffaf0;box-shadow:5px 5px 0 rgba(38,25,14,.25)}.spp-wfhero .spp-badge{background:#f6c453;color:#26190e}.spp-wfhero h2{margin:10px 0 8px;font-size:1.6rem;line-height:1.15;letter-spacing:-.01em;color:#fffaf0}.spp-wfhero p{margin:0 0 12px;color:#f3e7d3;font-size:.95rem;line-height:1.5;max-width:52ch}"
    + ".spp-wfhero-points{display:flex;flex-wrap:wrap;gap:8px;list-style:none;margin:0 0 16px;padding:0}.spp-wfhero-points li{border:1.5px solid rgba(255,250,240,.35);border-radius:999px;padding:4px 12px;font-size:.8rem;font-weight:800;color:#fffaf0}.spp-wfhero-actions{display:flex;flex-wrap:wrap;gap:10px}"
    + ".spp-wfhero .spp-btn{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:0 20px;border:0;cursor:pointer;font:inherit;font-weight:900;background:#f6c453;color:#26190e!important}.spp-wfhero .spp-btn:hover{background:#ffd978}.spp-wfhero .spp-btn.spp-btn-ghost{background:transparent!important;color:#fffaf0!important;border:1.5px solid rgba(255,250,240,.6)}.spp-wfhero .spp-btn.spp-btn-ghost:hover{background:rgba(255,250,240,.12)!important}"
    + ".spp-wfhero-viz{display:flex;flex-direction:column;align-items:center;gap:16px;padding:18px 12px;border:1.5px dashed rgba(255,250,240,.3);border-radius:16px}.spp-wfhero-viz .spp-flow{margin:0}.spp-wfhero-viz .spp-node{background:var(--ink,#26190e);animation:spp-lit 2.4s ease-in-out infinite;animation-delay:calc(var(--n,0)*.3s)}.spp-wfhero-viz .spp-node:last-child{background:#f6c453;color:#26190e}.spp-wfhero-viz .spp-wb-chain{justify-content:center}"
    + ".spp-wf{margin-top:18px}.spp-wf .spp-sec{margin:0 0 6px}@media(max-width:760px){.spp-wfhero{grid-template-columns:1fr;padding:18px}.spp-wfhero h2{font-size:1.35rem}.spp-wfhero .spp-btn{flex:1 1 100%}}@media (prefers-reduced-motion:reduce){.spp-wfhero-viz .spp-node{animation:none}}"
    + "@media (prefers-reduced-motion:reduce){.spp-fcard{animation:none;transition:none}.spp-fcard:hover,.spp-fcard:focus-within{transform:none}.spp-fcard:hover .spp-node,.spp-frun:hover .pi-file{animation:none}.spp-frun,.spp-ibtn,.spp-hchip{transition:none}.spp-frun:active,.spp-ibtn:active,.spp-hchip:active{transform:none}}"
    + "@media (prefers-reduced-motion:reduce){.spp-steps li[data-state=running] .spp-ico,.spp-steps li[data-state=done] .spp-ico,.spp-steps li[data-state=error] .spp-ico,.spp-card:hover .pi-file,.spp-run:hover .pi-file{animation:none}.spp-run,.spp-card,.spp-cardwrap{transition:none}.spp-run:active,.spp-cardwrap:active{transform:none}}"
    + ".spp-note{display:block;font-size:.8rem;color:var(--ink-2,#5b4a38)}"
    + ".spp-row{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;align-items:center}"
    + ".spp-panel input[type=password]{flex:1 1 200px;padding:9px 11px;border-radius:10px;"
    + "border:1.5px solid var(--line,#d8c9ae);font:inherit;background:var(--bg,#fff);color:var(--ink,#26190e)}"
    + ".spp-pills{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:8px;flex:1 1 100%}"
    + ".spp-pills span{font-size:.8rem;font-weight:800}"
    + ".spp-hero{padding:22px 18px;border:2px solid var(--ink,#26190e);border-radius:22px;background:linear-gradient(135deg,rgba(14,122,95,.14),rgba(217,164,65,.16) 55%,rgba(240,98,146,.12));box-shadow:6px 6px 0 rgba(38,25,14,.16);margin:0 0 16px}"
    + ".spp-hero h2{font-size:clamp(1.5rem,4vw,2.3rem);line-height:1.05;margin:8px 0;letter-spacing:-.02em}.spp-hero p{max-width:640px;color:var(--ink-2,#5b4a38);margin:0 0 14px;line-height:1.5}"
    + ".spp-hero-grid{display:grid;grid-template-columns:1.15fr .85fr;gap:18px;align-items:stretch}.spp-wb{background:var(--ink,#26190e);color:#fffaf0;border-radius:18px;padding:18px;display:flex;flex-direction:column;gap:10px;box-shadow:5px 5px 0 rgba(38,25,14,.25)}.spp-wb .spp-badge{background:#f06292;color:#26190e}.spp-wb h3{margin:0;font-size:1.35rem;line-height:1.15}.spp-wb p{color:#f3e7d3!important;margin:0!important;font-size:.92rem}.spp-wb-chain{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:.78rem;font-weight:900}.spp-wb-chain span{background:rgba(255,250,240,.14);border:1px solid rgba(255,250,240,.35);border-radius:8px;padding:5px 8px}.spp-wb .spp-btn{margin-top:auto;text-align:center;background:#f5c542;color:#26190e!important;font-size:1rem;padding:14px 18px}"
    + ".spp-stats{display:flex;flex-wrap:wrap;gap:8px}.spp-stats span{background:var(--panel,#fffaf0);border:1.5px solid var(--line,#d8c9ae);border-radius:999px;padding:6px 12px;font-size:.82rem;font-weight:800}"
    + ".spp-toolbar{display:flex;flex-direction:column;gap:10px;margin:0 0 14px}.spp-search{width:100%;box-sizing:border-box;padding:13px 16px;border:2px solid var(--ink,#26190e);border-radius:14px;font:inherit;background:var(--panel,#fffaf0);color:var(--ink,#26190e)}"
    + ".spp-chips{display:flex;gap:7px;overflow-x:auto;padding:2px 2px 8px}.spp-chip{flex:0 0 auto;border:1.5px solid var(--line,#d8c9ae);background:var(--panel,#fffaf0);color:var(--ink,#26190e);border-radius:999px;padding:8px 14px;font:inherit;font-size:.85rem;font-weight:800;cursor:pointer;min-height:40px}"
    + ".spp-chip[aria-pressed=true]{background:var(--accent,#0e7a5f);border-color:var(--accent,#0e7a5f);color:#fff}.spp-sec{font-size:1.15rem;margin:20px 0 10px}"
    + ".spp-card-top{display:flex;align-items:center;gap:8px;margin-bottom:10px}.spp-icon{background:var(--accent,#0e7a5f);color:#fff;font-weight:900;font-size:.68rem;letter-spacing:.05em;border-radius:10px;padding:7px 8px;min-width:34px;text-align:center}"
    + ".spp-cat{font-size:.72rem;font-weight:900;text-transform:uppercase;letter-spacing:.07em;color:var(--accent,#0e7a5f)}.spp-time{margin-left:auto;font-size:.75rem;font-weight:800;color:var(--ink-2,#5b4a38)}"
    + ".spp-io{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:10px;font-size:.78rem;font-weight:800}.spp-io span{background:rgba(14,122,95,.10);border-radius:8px;padding:4px 8px}"
    + ".spp-card-foot{display:flex;align-items:center;gap:12px;margin-top:auto;padding-top:14px}.spp-run{background:var(--accent,#0e7a5f);color:#fff;border:0;border-radius:12px;padding:11px 16px;font:inherit;font-weight:900;cursor:pointer;min-height:44px}.spp-run:hover{filter:brightness(1.08)}"
    + ".spp-saas-card .spp-guide{margin-top:0}.spp-saas-card b{font-size:1.02rem;line-height:1.2}.spp-saas-card small{font-size:.86rem;line-height:1.45;color:var(--ink-2,#5b4a38)}"
    + ".spp-cta{margin:22px 0;padding:20px;border:2px solid var(--ink,#26190e);border-radius:20px;background:var(--panel,#fffaf0);box-shadow:5px 5px 0 rgba(38,25,14,.14)}.spp-cta h3{margin:0 0 6px;font-size:1.2rem}.spp-cta p{color:var(--ink-2,#5b4a38);margin:0 0 12px;line-height:1.5}"
    + ".spp-btn{display:inline-block;background:var(--accent,#0e7a5f);color:#fff!important;text-decoration:none;font-weight:900;border-radius:12px;padding:12px 18px;min-height:24px}"
    + ".spp-faq details{border:1.5px solid var(--line,#d8c9ae);border-radius:14px;padding:12px 14px;margin:0 0 8px;background:var(--panel,#fffaf0)}.spp-faq summary{font-weight:900;cursor:pointer;min-height:24px}.spp-faq p{color:var(--ink-2,#5b4a38);line-height:1.5;margin:8px 0 0}"
    + ".spp-empty{padding:22px;text-align:center;color:var(--ink-2,#5b4a38);font-weight:700}"
    + ".spp-hint{border:1.5px dashed var(--line,#d8c9ae);border-radius:12px;padding:10px 12px;margin:10px 0;background:rgba(14,122,95,.06)}.spp-hint b{display:block;font-size:.78rem;text-transform:uppercase;letter-spacing:.06em;margin-bottom:4px}.spp-hint code,.spp-hint .spp-hint-txt{display:block;font-family:ui-monospace,Menlo,monospace;font-size:.8rem;white-space:pre-wrap;word-break:break-word}"
    + ".spp-files{list-style:none;margin:10px 0;padding:0}.spp-files li{display:flex;gap:8px;align-items:center;padding:8px 10px;border:1.5px solid var(--line,#d8c9ae);border-radius:12px;margin-bottom:6px;font-size:.88rem;font-weight:700}.spp-files .spp-slot{flex:0 0 auto;background:var(--accent,#0e7a5f);color:#fff;border-radius:8px;padding:3px 8px;font-size:.72rem}.spp-files button{flex:0 0 auto;width:40px;height:40px;border:1.5px solid var(--line,#d8c9ae);border-radius:10px;background:var(--panel,#fffaf0);cursor:pointer;font-weight:900}"
    + ".spp-cam{width:100%;border-radius:14px;border:2px solid var(--ink,#26190e);background:#000;aspect-ratio:4/3;object-fit:cover}"
    + ".spp-pages{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}.spp-page{width:104px;border:1.5px solid var(--line,#d8c9ae);border-radius:12px;padding:6px;background:var(--bg,#fff)}"
    + ".spp-page img{width:100%;height:84px;object-fit:cover;border-radius:8px;display:block}.spp-page small{display:block;font-weight:800;margin:4px 0}"
    + ".spp-page .spp-row{margin-top:4px;gap:4px}.spp-page button{flex:1;padding:7px 2px;font-size:.72rem;font-weight:800;border-radius:8px;border:1.5px solid var(--line,#d8c9ae);background:var(--panel,#fffaf0);cursor:pointer;min-height:36px}"
    + ".spp-panel select{padding:9px 11px;border-radius:10px;border:1.5px solid var(--line,#d8c9ae);font:inherit;background:var(--bg,#fff);color:var(--ink,#26190e)}"
    + "@media(max-width:760px){.spp-hero-grid{grid-template-columns:1fr}}@media(max-width:640px){.spp-hero{padding:18px 14px}.spp-stats span{font-size:.78rem}.spp-card-foot{flex-wrap:wrap}}"
;
  function injectCss() {
    if (document.getElementById("sppCss")) return;
    var st = document.createElement("style");
    st.id = "sppCss"; st.textContent = CSS;
    document.head.appendChild(st);
  }
  var panel = null, runState = null, lockY = 0, lastFocus = null;
  function lockScroll() {
    lockY = window.scrollY || 0;
    document.documentElement.classList.add("spp-lock");
    document.body.style.position = "fixed";
    document.body.style.top = (-lockY) + "px";
    document.body.style.left = "0"; document.body.style.right = "0"; document.body.style.width = "100%";
  }
  function unlockScroll() {
    document.documentElement.classList.remove("spp-lock");
    document.body.style.position = ""; document.body.style.top = "";
    document.body.style.left = ""; document.body.style.right = ""; document.body.style.width = "";
    window.scrollTo(0, lockY);
  }
  function closePanel() {
    if (runState && runState.stopCam) { try { runState.stopCam(); } catch (e) {} }
    if (runState) runState.cancelledFlag = true;
    if (panel && panel.parentNode) panel.parentNode.removeChild(panel);
    if (panel) unlockScroll();
    panel = null; runState = null;
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) {} }
    lastFocus = null;
  }

  /* ---- P0 launch UX: featured re-pick, input hints, samples,
     deep links/share, multi-file confirm ---- */
  var SPP_FEATURED = ["screenshot-share-pack", "image-pdf", "csv-report",
    "logo-brand-kit-zip", "social-sizes-pack", "email-list-clean"];
  function featuredPresets() {
    return SPP_FEATURED.map(presetById).filter(Boolean);
  }
  var SPP_ORDER_LABELS = {
    "it-openapi-breaking-migration": ["v1 spec (old)", "v2 spec (new)"],
    "it-env-diff-deploy": ["Stage config", "Prod config"],
    "job-pack-jd": ["Job description", "Your profile / résumé text"],
    "med-codeset-diff-clean": ["Old code list (before)", "New code list (after)"]
  };
  var SPP_HINTS = {
    "scan-ocr-csv": "Scanned/image PDF. English OCR; the first 20 pages are read. Takes about a minute — keep this tab open.",
    "camera-scan-pdf": "Up to 20 pages. One page per photo, flat and well lit. Upload photos works if the camera is denied.",
    "merge-protect": "One or more PDFs, merged in the order you review below. You set the lock password in this sheet.",
    "invoice-sql": "A text-based invoice PDF. Scanned invoices: run Scanned PDF → CSV first. AI extraction only with your saved key.",
    "resume-jd": "Opens Résumé Builder (Match & Pipelines) — import your résumé there and paste the job description.",
    "csv-report": "CSV with a header row. A numeric column gets charted in the PDF report.",
    "sign-flatten-protect": "PDF + a typed signature (Latin letters) + a lock password you set here.",
    "split-bookmarks-zip": "The PDF needs bookmarks/outline entries — each top-level bookmark becomes a section PDF.",
    "excel-report": "Excel/CSV — only the first sheet is read.",
    "merge-dedupe-report": "Excel/CSV files with matching headers; rows are merged and exact duplicates dropped.",
    "gst-gstr1-summary": "Invoice register CSV/Excel with columns like:\ninvoice_no,date,customer,gstin,place_of_supply,taxable_value,rate,cgst,sgst,igst,total\nSummary + checklist only — not portal JSON. Verify against your books before filing.",
    "json-schema-mock-ddl": "Any JSON file — an object or array of objects works best for schema + DDL.",
    "csv-dq-parquet-sql": "CSV with a header row. Output is typed NDJSON + SQL (labelled honestly, not a fake .parquet).",
    "sql-dbt-tests": "A .sql file with one SELECT query.",
    "sql-lineage-dbt-pack": "A .sql file with one SELECT query.",
    "lecture-flashcards-quiz": "Notes as Markdown/text. Definition lines drive flashcards:\nTerm: definition",
    "audio-transcribe-srt": "Audio file. A speech model downloads once on first run; the audio itself stays on this device. Takes about the audio length.",
    "dbt-manifest-impact": "The manifest.json from your dbt project's target/ folder (run dbt compile first).",
    "snowflake-cost-savings": "ACCOUNT_USAGE export (CSV/JSON) — e.g. WAREHOUSE_METERING_HISTORY or QUERY_HISTORY columns.",
    "medallion-pack": "A CREATE TABLE DDL file, or a CSV whose header row defines the columns. Excel files are not read here.",
    "airflow-dag-hardening": "Your DAG .py file.",
    "vlsm-network-plan": "Text/CSV file:\n10.0.0.0/24\nsales,50\nengineering,25",
    "load-cable-sizing-report": "Load list text/CSV, one load per line:\nname,qty,watts\nlights,10,60\nac,2,1500",
    "civil-boq-estimate": "Dimensions CSV/Excel with header:\nitem,type,length_m,width_m,depth_m,qty,rate\nRates are yours to enter — nothing is priced for you.",
    "vlsi-spec-rtl-pack": "Spec text/Markdown:\nmodule: counter\nport: clk input 1\nport: count output 8",
    "vlsi-timing-fix-pack": "Timing report text with slack lines, e.g.:\nslack -0.42 ns  (path: reg_a -> reg_b)",
    "it-har-redact-ticket": "A .har export from browser devtools (Network tab → Export HAR). Secrets are redacted before the ticket is drafted.",
    "it-openapi-breaking-migration": "Pick the OLD (v1) OpenAPI JSON first, then the NEW (v2). Order matters — you review it before running.",
    "it-cloud-bill-savings": "Bill CSV with a cost/amount column (and ideally a service column).",
    "it-env-diff-deploy": "Pick the STAGE config first, then PROD (.env/.txt/.json/.yaml). Secret values are masked in the report.",
    "it-deps-sbom-risk": "package.json, requirements.txt or pom.xml. No vulnerability database is queried — this is an inventory + risk flags.",
    "bank-statement-spend": "Statement CSV export with date, description/narration and debit/credit (or amount) columns. Stays on this device.",
    "email-list-clean": "CSV or text containing email addresses. Syntax/pattern checks only — no SMTP verification is claimed.",
    "job-pack-jd": "Two text files: pick the job description FIRST, then your profile/résumé text. Order matters — you review it before running.",
    "nda-pack": "Details text/JSON naming the parties, purpose and term. Output is a draft to review, not legal advice.",
    "qr-menu-poster": "Menu CSV/text, one item per line with the price last:\nMasala Dosa,120\nFilter Coffee,40",
    "citations-assignment": "One source per line:\nTitle | Author | Year | URL",
    "product-bg-sizes-zip": "Product photo on a plain background (corner-colour keying). Busy backgrounds: use the AI background remover tool instead.",
    "med-835-denial-pareto": "An X12 835 remittance file (.835/.edi/.txt) from your clearinghouse or payer. Parsed on this device; nothing is uploaded.",
    "med-codelist-clean-validate": "A code list as CSV/TXT — one code per line or comma-separated. Shape-check only; confirm validity in the ICD-10 Validator.",
    "med-denial-worklist-appeal": "Denial export CSV with a CARC/reason column and ideally denied amount, claim and payer columns.",
    "med-charge-underpayment": "Charges CSV with billed, allowed/expected and paid columns (code column optional).",
    "med-encounter-query-pack": "Encounter note as .txt/.md with labelled sections if you have them. Draft queries only — review before sending.",
    "med-audit-sample-score": "Audit export CSV, one encounter per row; a correct/result column enables the accuracy score.",
    "med-codeset-diff-clean": "Pick the OLD code list first, then the NEW one. Order matters — you review it before running.",
    "med-rev-worklist-aging": "Revenue worklist CSV with balance/amount and ideally age (days), status and owner columns."
  };
  function sampleTextFile(name, text, type) {
    return new File([text], name, { type: type || "text/plain" });
  }
  function sampleImageFile(name, draw) {
    return new Promise(function (resolve, reject) {
      var cv = document.createElement("canvas"); cv.width = 1200; cv.height = 800;
      draw(cv.getContext("2d"), cv.width, cv.height);
      cv.toBlob(function (b) {
        if (b) resolve(new File([b], name, { type: "image/png" }));
        else reject(new Error("sample image could not be made"));
      }, "image/png");
    });
  }
  function sampleFiles(id) {
    switch (id) {
      case "csv-report": return Promise.resolve([sampleTextFile("sample-sales.csv",
        "month,region,sales\nJan,North,120\nFeb,North,150\nMar,North,90\nJan,South,200\nFeb,South,180\nMar,South,220\n", "text/csv")]);
      case "email-list-clean": return Promise.resolve([sampleTextFile("sample-emails.csv",
        "email\npriya@example.com\nrahul@example.com\npriya@example.com\nnot-an-email\ninfo@example.com\ntest@mailinator.com\n", "text/csv")]);
      case "bank-statement-spend": return Promise.resolve([sampleTextFile("sample-statement.csv",
        "date,description,debit,credit\n2026-12-01,SALARY ACME,,85000\n2026-12-02,UPI SWIGGY ORDER,450,\n2026-12-03,UPI ZOMATO,380,\n2026-12-04,UBER TRIP,260,\n2026-12-05,ELECTRICITY BILL,1450,\n2026-12-06,MOBILE RECHARGE,299,\n2026-12-07,EMI HOME LOAN,21000,\n2026-12-08,IRCTC TICKET,1250,\n", "text/csv")]);
      case "gst-gstr1-summary": return Promise.resolve([sampleTextFile("sample-gst-register.csv",
        "invoice_no,date,customer,gstin,place_of_supply,taxable_value,rate,cgst,sgst,igst,total\n" +
        "INV-001,2026-12-01,Example Customer,29ABCDE1234F1Z5,Karnataka,10000,18,900,900,0,11800\n" +
        "INV-002,2026-12-03,Walk-in Customer,,Karnataka,2000,5,50,50,0,2100\n" +
        "INV-003,2026-12-05,Other State Co,27ABCDE1234F1Z6,Maharashtra,5000,18,0,0,900,5900\n", "text/csv")]);
      case "it-logs-incident-postmortem": return Promise.resolve([sampleTextFile("sample-app.log",
        "2026-12-15T10:01:02 INFO server started port=8080\n2026-12-15T10:04:11 WARN db pool 80% used\n2026-12-15T10:05:40 ERROR db connection timeout after 5000ms\n2026-12-15T10:05:41 ERROR request failed id=req-91 status=500\n2026-12-15T10:07:03 INFO db reconnected\n2026-12-15T10:07:20 INFO health check ok\n")]);
      case "it-har-redact-ticket": return Promise.resolve([sampleTextFile("sample.har", JSON.stringify({
        log: { version: "1.2", entries: [
          { startedDateTime: "2026-12-15T10:00:00Z", time: 2400,
            request: { method: "GET", url: "https://api.example.com/orders?token=sample-secret-token",
              headers: [{ name: "Authorization", value: "Bearer sample-secret-token" }] },
            response: { status: 500, content: { size: 120 } } },
          { startedDateTime: "2026-12-15T10:00:03Z", time: 180,
            request: { method: "GET", url: "https://api.example.com/health", headers: [] },
            response: { status: 200, content: { size: 15 } } }
        ] } }, null, 2), "application/json")]);
      case "json-schema-mock-ddl": return Promise.resolve([sampleTextFile("sample-orders.json",
        JSON.stringify([{ id: 1, customer: "Priya", total: 499.5, paid: true },
          { id: 2, customer: "Rahul", total: 1299, paid: false }], null, 2), "application/json")]);
      case "sql-dbt-tests": return Promise.resolve([sampleTextFile("sample-model.sql",
        "select order_id, customer_id, amount, ordered_at\nfrom raw.orders\nwhere amount > 0\n")]);
      case "med-835-denial-pareto": return Promise.resolve([sampleTextFile("sample-remit.835",
        "ISA*00*          *00*          *ZZ*PAYER          *ZZ*CLINIC         *261223*1200*^*00501*000000001*0*P*:~" +
        "CLP*CLM1001*1*150*100**12*PAYERREF~CAS*CO*45*40~CAS*PR*1*10~" +
        "CLP*CLM1002*4*220*0**12*PAYERREF~CAS*CO*97*220~" +
        "CLP*CLM1003*4*90*0**12*PAYERREF~CAS*CO*97*90~")]);
      case "med-denial-worklist-appeal": return Promise.resolve([sampleTextFile("sample-denials.csv",
        "claim,carc,denied,payer\nCLM1002,CO-97,220,Example Payer\nCLM1003,CO-97,90,Example Payer\nCLM1004,CO-45,40,Example Payer\n", "text/csv")]);
      case "qr-menu-poster": return Promise.resolve([sampleTextFile("sample-menu.csv",
        "item,price\nMasala Dosa,120\nIdli Sambar,60\nFilter Coffee,40\nPaneer Butter Masala,240\n", "text/csv")]);
      case "screenshot-share-pack": case "social-sizes-pack": case "image-pdf":
        return sampleImageFile("sample-photo.png", function (g, w, h) {
          var grad = g.createLinearGradient(0, 0, w, h);
          grad.addColorStop(0, "#0e7a5f"); grad.addColorStop(1, "#f06292");
          g.fillStyle = grad; g.fillRect(0, 0, w, h);
          g.fillStyle = "#fffaf0"; g.font = "900 92px sans-serif";
          g.fillText("Stackpile sample", 80, 420);
          g.font = "700 44px sans-serif"; g.fillText("Made on your device", 84, 500);
        }).then(function (f) { return [f]; });
      case "logo-brand-kit-zip":
        return sampleImageFile("sample-logo.png", function (g, w, h) {
          g.fillStyle = "#fffaf0"; g.fillRect(0, 0, w, h);
          g.fillStyle = "#0e7a5f"; g.beginPath(); g.arc(600, 360, 190, 0, 7); g.fill();
          g.fillStyle = "#f5c542"; g.beginPath(); g.arc(600, 360, 110, 0, 7); g.fill();
          g.fillStyle = "#26190e"; g.font = "900 84px sans-serif";
          g.textAlign = "center"; g.fillText("ACME", 600, 660);
        }).then(function (f) { return [f]; });
      default: return null;
    }
  }
  function pipelineLink(id) {
    return "https://stackpile.dev/page/pipelines#" + id;
  }
  function sharePipeline(preset, status) {
    var text = preset.short + " — free 1-click pipeline, runs on your device, no sign-up.";
    var url = pipelineLink(preset.id);
    if (navigator.share) {
      navigator.share({ title: preset.short, text: text, url: url }).catch(function () {});
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text + " " + url).then(function () {
        if (status) status.textContent = "Link copied — paste it anywhere to share this pipeline.";
      }, function () { if (status) status.textContent = url; });
    } else if (status) status.textContent = url;
  }
  function openPanel(preset, files) {
    if (preset.goto) { location.href = localHref(preset.goto); return; }
    injectCss(); closePanel();
    panel = document.createElement("div");
    panel.className = "spp-panel"; panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "true");
    panel.setAttribute("aria-label", preset.name + " pipeline");
    panel.innerHTML = '<div class="spp-sheet-head"><button type="button" class="spp-back" aria-label="Back">←</button>'
      + "<h3>" + esc(preset.name) + '</h3><button type="button" class="spp-x" aria-label="Close">✕</button></div>'
      + '<div class="spp-progress" aria-hidden="true">' + preset.steps.map(function () { return "<i></i>"; }).join("") + "</div>"
      + '<div class="spp-sheet-body"><span class="spp-portal" data-spp-portal>' + PORTAL + '</span><span class="spp-tag" data-spp-tag>1-CLICK PIPELINE · ' + preset.steps.length + ' STEPS · ON-DEVICE</span>'
      + "<p>" + esc(preset.desc) + "</p>"
      + (SPP_HINTS[preset.id] ? '<div class="spp-hint"><b>What to give it</b><span class="spp-hint-txt">' + esc(SPP_HINTS[preset.id]) + "</span></div>" : "")
      + (preset.byok ? "<p><strong>AI disclosure:</strong> if you saved an AI key in Settings, "
          + "only the extracted invoice text is sent from this browser directly to that provider. "
          + "No key saved = local extract, nothing leaves this device.</p>" : "")
      + '<ol class="spp-steps">' + preset.steps.map(function (s, i) {
          return '<li data-step="' + i + '" data-state="waiting"><span class="spp-ico">' +
            (i + 1) + '</span><span>' + esc(s) + '<span class="spp-note"></span></span></li>';
        }).join("") + "</ol>"
      + '<div data-spp-actions></div></div>'
      + '<div class="spp-sheet-foot"><div class="spp-sheet-foot-inner">'
      + '<p data-spp-status role="status" aria-live="polite"></p>'
      + '<div class="spp-foot-actions" data-spp-foot-actions></div></div></div>';
    lastFocus = document.activeElement;
    document.body.appendChild(panel);
    lockScroll();
    panel.querySelector(".spp-x").addEventListener("click", closePanel);
    panel.querySelector(".spp-back").addEventListener("click", closePanel);
    panel.addEventListener("keydown", function (e) { if (e.key === "Escape") closePanel(); });
    var actions = panel.querySelector("[data-spp-actions]");
    var footActions = panel.querySelector("[data-spp-foot-actions]");
    var status = panel.querySelector("[data-spp-status]");
    function clearActions() { actions.innerHTML = ""; footActions.innerHTML = ""; }
    panel.querySelector(".spp-back").focus();
    var state = { cancelledFlag: false, files: files || null };
    runState = state;

    function setStep(i, st, note) {
      var li = panel && panel.querySelector('[data-step="' + i + '"]');
      if (!li) return;
      li.setAttribute("data-state", st);
      if (st === "done") haptic("step"); else if (st === "error") haptic("error");
      li.querySelector(".spp-ico").textContent =
        st === "done" ? "✓" : st === "error" ? "!" : st === "cancelled" ? "–" : String(i + 1);
      if (note) li.querySelector(".spp-note").textContent = note;
      var segs = panel.querySelectorAll(".spp-progress i");
      segs.forEach(function (seg, j) { seg.className = j < i || (j === i && st !== "waiting") ? "on" : ""; });
      var tag = panel.querySelector("[data-spp-tag]");
      if (tag) tag.textContent = "STEP " + (i + 1) + " OF " + preset.steps.length + " · " + preset.steps[i].toUpperCase();
    }
    async function start(password, signature) {
      clearActions();
      var cancelBtn = document.createElement("button");
      cancelBtn.type = "button"; cancelBtn.className = "act2"; cancelBtn.textContent = "Cancel";
      cancelBtn.addEventListener("click", function () {
        state.cancelledFlag = true; status.textContent = "Cancelling after the current step…";
      });
      footActions.appendChild(cancelBtn);
      status.textContent = "Running on this device…";
      var portalEl = panel && panel.querySelector("[data-spp-portal] .portal-ico");
      if (portalEl) portalEl.classList.add("is-run");
      haptic("tick");
      try {
        var result = await runPreset(preset.id, state.files, {
          password: password, signature: signature,
          scanPages: state.scanPages, scanFilter: state.scanFilter,
          cancelled: function () { return state.cancelledFlag; },
          onStep: setStep,
          onNote: function (n) { status.textContent = n; }
        });
        clearActions();
        (result.output.downloads || []).forEach(function (d) {
          var a = document.createElement("a");
          a.className = "act"; a.href = URL.createObjectURL(d.blob); a.download = d.name;
          a.textContent = "⬇ Download " + d.name;
          footActions.appendChild(a);
          if (typeof root.dlBlob === "function") {
            try { root.dlBlob(d.blob, d.name); } catch (e) { /* panel download still works */ }
          }
        });
        var share = document.createElement("button");
        share.type = "button"; share.className = "act2"; share.textContent = "Share this pipeline";
        share.addEventListener("click", function () { sharePipeline(preset, status); });
        footActions.appendChild(share);
        var again = document.createElement("button");
        again.type = "button"; again.className = "act2"; again.textContent = "Run again";
        again.addEventListener("click", function () { openPanel(preset, null); pickFiles(preset); });
        footActions.appendChild(again);
        if (portalEl) portalEl.classList.remove("is-run");
        haptic("success");
        status.textContent = "Done — " + preset.steps.length + " steps, file carried through each one.";
      } catch (e) {
        if (portalEl) portalEl.classList.remove("is-run");
        clearActions();
        if (!preset.capture) {
          var diff = document.createElement("button");
          diff.type = "button"; diff.className = "act"; diff.textContent = "Choose a different file";
          diff.addEventListener("click", function () {
            var st2 = openPanel(preset, null);
            pickFiles(preset, st2, st2 && st2.readyToRun);
          });
          footActions.appendChild(diff);
        }
        var retry = document.createElement("button");
        retry.type = "button"; retry.className = "act2"; retry.textContent = "Try again";
        retry.addEventListener("click", function () {
          var keepPages = state.scanPages, keepFilter = state.scanFilter;
          var st3 = openPanel(preset, preset.capture ? null : state.files);
          if (preset.capture && st3 && keepPages && keepPages.length && st3.restoreScan)
            st3.restoreScan(keepPages, keepFilter);
        });
        footActions.appendChild(retry);
        status.textContent = e && e.cancelled ? e.message
          : "Stopped at “" + (e.stepName || "a step") + "”: " + (e.message || e);
      }
    }
    function readyToRun() {
      clearActions();
      var names = state.files.map(function (f) { return f.name; }).join(", ");
      status.textContent = "Ready: " + names;
      if (preset.multiple && state.files.length > 1 && !state.confirmedFiles) {
        var labels = SPP_ORDER_LABELS[preset.id] || [];
        var list = document.createElement("ol");
        list.className = "spp-files";
        list.setAttribute("aria-label", "Files in run order");
        state.files.forEach(function (f, i) {
          var li = document.createElement("li");
          li.innerHTML = '<span class="spp-slot">' + esc(labels[i] || ("File " + (i + 1))) +
            '</span><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' +
            esc(f.name) + "</span>";
          [["↑", "Move up", -1], ["↓", "Move down", 1], ["✕", "Remove", 0]].forEach(function (cfg) {
            var b = document.createElement("button");
            b.type = "button"; b.textContent = cfg[0];
            b.setAttribute("aria-label", cfg[1] + " " + f.name);
            b.addEventListener("click", function () {
              if (cfg[2] === 0) state.files.splice(i, 1);
              else {
                var j = i + cfg[2];
                if (j < 0 || j >= state.files.length) return;
                var t = state.files[i]; state.files[i] = state.files[j]; state.files[j] = t;
              }
              readyToRun();
            });
            li.appendChild(b);
          });
          list.appendChild(li);
        });
        actions.appendChild(list);
        status.textContent = labels.length
          ? "Check the order — " + labels.join(" first, then ") + " — then run."
          : "Check these files and their order, then run.";
        var confirmBtn = document.createElement("button");
        confirmBtn.type = "button"; confirmBtn.className = "act";
        confirmBtn.textContent = "▶ Run with these " + state.files.length + " files";
        confirmBtn.addEventListener("click", function () {
          state.confirmedFiles = true; readyToRun();
        });
        footActions.appendChild(confirmBtn);
        var repick = document.createElement("button");
        repick.type = "button"; repick.className = "act2"; repick.textContent = "Choose different files";
        repick.addEventListener("click", function () { pickFiles(preset, state, readyToRun); });
        footActions.appendChild(repick);
        return;
      }
      var pw = null, sig = null;
      if (preset.pause === "signature") {
        sig = document.createElement("input");
        sig.type = "text"; sig.placeholder = "Type your signature (name)";
        sig.setAttribute("aria-label", "Typed signature");
        sig.style.cssText = "flex:1 1 200px;padding:9px 11px;border-radius:10px;border:1.5px solid var(--line,#d8c9ae);font:inherit";
        actions.appendChild(sig);
      }
      if (preset.needsPassword) {
        pw = document.createElement("input");
        pw.type = "password"; pw.autocomplete = "new-password";
        pw.placeholder = "Password for the protected PDF (4+ characters)";
        pw.setAttribute("aria-label", "Password for the protected PDF");
        actions.appendChild(pw);
      }
      var run = document.createElement("button");
      run.type = "button"; run.className = "act";
      run.textContent = "▶ Run whole pipeline";
      run.addEventListener("click", function () {
        if (pw && pw.value.length < 4) {
          status.textContent = "Set a password of at least 4 characters first — the last step locks the PDF with it.";
          pw.focus(); return;
        }
        if (sig && !sig.value.trim()) { status.textContent = "Type your signature first — it is stamped on the last page, then flattened and locked."; sig.focus(); return; }
        start(pw ? pw.value : "", sig ? { text: sig.value.trim(), position: "bottom-right", pages: "last" } : undefined);
      });
      footActions.appendChild(run);
      if (sig) sig.focus(); else if (pw) pw.focus();
      else start(""); /* one tap: file chosen = run */
    }
    state.readyToRun = readyToRun;
    if (preset.capture && !(state.files && state.files.length)) {
      state.scanPages = state.scanPages || [];
      state.scanFilter = state.scanFilter || "clean";
      var camWrap = document.createElement("div");
      camWrap.innerHTML =
        '<video class="spp-cam" playsinline muted hidden aria-label="Camera preview"></video>' +
        '<div class="spp-row"><button type="button" class="act" data-cam-open>📷 Open camera</button>' +
        '<button type="button" class="act" data-cam-snap hidden>Take photo</button>' +
        '<label class="act2" style="cursor:pointer;padding:10px 14px;border-radius:12px;font-weight:800">Upload photos' +
        '<!-- Upload must NOT carry capture= : on iOS that forces the camera instead of the photo/file picker. Camera is the separate Open camera (getUserMedia) button. --><input type="file" accept="image/*" multiple hidden data-cam-upload></label>' +
        '<select data-cam-filter aria-label="Page look">' +
        '<option value="clean">Clean grey</option><option value="colour">Colour</option>' +
        '<option value="bw">Black &amp; white</option><option value="original">Original</option></select></div>' +
        '<div class="spp-pages" data-cam-pages></div>' +
        '<button type="button" class="act" data-cam-run disabled>▶ Run whole pipeline</button>' +
        '<p>Frame one page per photo, flat and well lit. Edges are detected and straightened on this device; ' +
        'retake or reorder pages before running. Camera denied? Upload photos instead — same chain.</p>';
      actions.appendChild(camWrap);
      var camRunBtn = camWrap.querySelector("[data-cam-run]"); footActions.appendChild(camRunBtn);
      var video = camWrap.querySelector("video");
      var stream = null, retakeIdx = -1;
      function stopCam() {
        if (stream) { stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; }
        video.hidden = true;
        camWrap.querySelector("[data-cam-snap]").hidden = true;
        camWrap.querySelector("[data-cam-open]").hidden = false;
      }
      state.stopCam = stopCam;
      function renderPages() {
        var host = camWrap.querySelector("[data-cam-pages]");
        host.innerHTML = state.scanPages.map(function (pg, i) {
          return '<div class="spp-page"><img alt="Page ' + (i + 1) + ' preview" src="' + pg.thumb + '">' +
            "<small>Page " + (i + 1) + "</small>" +
            '<div class="spp-row"><button type="button" data-pg="retake" data-i="' + i + '">Retake</button>' +
            '<button type="button" data-pg="del" data-i="' + i + '" aria-label="Delete page ' + (i + 1) + '">✕</button></div>' +
            '<div class="spp-row"><button type="button" data-pg="up" data-i="' + i + '" aria-label="Move page up">↑</button>' +
            '<button type="button" data-pg="down" data-i="' + i + '" aria-label="Move page down">↓</button></div></div>';
        }).join("");
        camRunBtn.disabled = !state.scanPages.length;
        status.textContent = state.scanPages.length
          ? state.scanPages.length + " page(s) ready — add more, retake, reorder, then run."
          : "Take a photo of each page, or upload photos.";
        host.querySelectorAll("[data-pg]").forEach(function (b) {
          b.addEventListener("click", function () {
            var i = +b.getAttribute("data-i"), act = b.getAttribute("data-pg");
            if (act === "del") state.scanPages.splice(i, 1);
            else if (act === "up" && i > 0) { var t = state.scanPages[i - 1]; state.scanPages[i - 1] = state.scanPages[i]; state.scanPages[i] = t; }
            else if (act === "down" && i < state.scanPages.length - 1) { var t2 = state.scanPages[i + 1]; state.scanPages[i + 1] = state.scanPages[i]; state.scanPages[i] = t2; }
            else if (act === "retake") {
              retakeIdx = i;
              status.textContent = "Retaking page " + (i + 1) + " — take a photo or upload one; it replaces this page.";
              if (!stream) camWrap.querySelector("[data-cam-open]").click();
              return;
            }
            renderPages();
          });
        });
      }
      function addCanvas(cv) {
        var thumb = "";
        try { thumb = cv.toDataURL("image/jpeg", 0.6); } catch (e) { /* preview only */ }
        var page = { canvas: cv, thumb: thumb, name: "page-" + (state.scanPages.length + 1) + ".jpg" };
        if (retakeIdx >= 0 && retakeIdx < state.scanPages.length) state.scanPages[retakeIdx] = page;
        else state.scanPages.push(page);
        retakeIdx = -1;
        renderPages();
      }
      camWrap.querySelector("[data-cam-open]").addEventListener("click", function () {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          status.textContent = "This browser cannot open a camera here — upload photos instead, same chain.";
          return;
        }
        navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } })
          .catch(function () { return navigator.mediaDevices.getUserMedia({ video: true }); })
          .then(function (st) {
            stream = st; video.srcObject = st; video.hidden = false; video.play();
            camWrap.querySelector("[data-cam-open]").hidden = true;
            camWrap.querySelector("[data-cam-snap]").hidden = false;
            status.textContent = "Camera on — frame the page, then Take photo. One photo per page.";
          })
          .catch(function () {
            status.textContent = "Camera permission was denied — allow it in the browser prompt, or upload photos instead.";
          });
      });
      camWrap.querySelector("[data-cam-snap]").addEventListener("click", function () {
        if (!stream || !video.videoWidth) { status.textContent = "The camera is not ready yet."; return; }
        var cap = 2200, sc = Math.min(1, cap / Math.max(video.videoWidth, video.videoHeight));
        var cv = document.createElement("canvas");
        cv.width = Math.round(video.videoWidth * sc); cv.height = Math.round(video.videoHeight * sc);
        cv.getContext("2d").drawImage(video, 0, 0, cv.width, cv.height);
        addCanvas(cv);
      });
      camWrap.querySelector("[data-cam-upload]").addEventListener("change", function () {
        var files = Array.prototype.slice.call(this.files || []);
        this.value = "";
        files.forEach(function (f) {
          var url = URL.createObjectURL(f), img = new Image();
          img.onload = function () {
            var cap = 2200, sc = Math.min(1, cap / Math.max(img.naturalWidth, img.naturalHeight));
            var cv = document.createElement("canvas");
            cv.width = Math.round(img.naturalWidth * sc); cv.height = Math.round(img.naturalHeight * sc);
            cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
            URL.revokeObjectURL(url); addCanvas(cv);
          };
          img.onerror = function () { URL.revokeObjectURL(url); status.textContent = "One photo could not be read as an image."; };
          img.src = url;
        });
      });
      camWrap.querySelector("[data-cam-filter]").addEventListener("change", function () {
        state.scanFilter = this.value;
      });
      camRunBtn.addEventListener("click", function () {
        stopCam(); start("");
      });
      state.restoreScan = function (pages, filter) {
        state.scanPages = pages || [];
        if (filter) { state.scanFilter = filter; camWrap.querySelector("[data-cam-filter]").value = filter; }
        renderPages();
      };
      renderPages();
    }
    else if (state.files && state.files.length) readyToRun();
    else {
      var choose = document.createElement("button");
      choose.type = "button"; choose.className = "act";
      choose.textContent = preset.multiple ? "Choose files" : "Choose file";
      choose.addEventListener("click", function () { pickFiles(preset, state, readyToRun); });
      footActions.appendChild(choose);
      if (sampleFiles(preset.id)) {
        var sampleBtn = document.createElement("button");
        sampleBtn.type = "button"; sampleBtn.className = "act2";
        sampleBtn.textContent = "Try a sample";
        sampleBtn.addEventListener("click", function () {
          status.textContent = "Making a sample file on this device…";
          sampleFiles(preset.id).then(function (fs) {
            state.files = fs; readyToRun();
          }).catch(function () { status.textContent = "The sample could not be made — choose your own file instead."; });
        });
        footActions.appendChild(sampleBtn);
      }
      var copyBtn = document.createElement("button");
      copyBtn.type = "button"; copyBtn.className = "act2"; copyBtn.textContent = "Copy link";
      copyBtn.addEventListener("click", function () { sharePipeline(preset, status); });
      footActions.appendChild(copyBtn);
      status.textContent = "Pick a file and the whole chain runs — no step-by-step tool hopping.";
    }
    return state;
  }
  function pickFiles(preset, state, onReady) {
    var input = document.createElement("input");
    input.type = "file"; input.accept = preset.accept; input.multiple = !!preset.multiple;
    input.style.display = "none";
    document.body.appendChild(input);
    input.addEventListener("change", function () {
      var files = Array.prototype.slice.call(input.files || []);
      document.body.removeChild(input);
      if (!files.length) return;
      if (state && onReady) { state.files = files; onReady(); }
      else openPanel(preset, files);
    });
    input.click();
  }

  /* SaaS revamp metadata: category, monogram, input -> output, typical time. */
  var SPP_META = {"it-har-redact-ticket":["IT","HAR","HAR .har","Report + ticket","~10 sec"],"it-logs-incident-postmortem":["IT","LOGS","Log .txt","Postmortem pack","~10 sec"],"it-diff-pr-release":["IT","DIFF","Diff .patch","PR + release notes","~5 sec"],"it-meeting-actions-standup":["IT","MEET","Notes .txt","Actions pack","~5 sec"],"it-openapi-breaking-migration":["IT","API","2 OpenAPI JSON","Migration checklist","~5 sec"],"it-cloud-bill-savings":["IT","COST","Bill .csv","Savings report","~5 sec"],"it-env-diff-deploy":["IT","ENV","2 config files","Deploy checklist","~5 sec"],"it-deps-sbom-risk":["IT","SBOM","Deps file","SBOM + risk report","~5 sec"],
    "civil-boq-estimate":["Civil","BOQ","Dims CSV / Excel","BOQ pack ZIP (CSV+XLSX+MD)","~20 sec"],
    "vlsi-spec-rtl-pack":["VLSI","RTL","Spec .txt/.md","RTL + testbench pack","~10 sec"],
    "vlsi-timing-fix-pack":["VLSI","STA","Timing report .rpt","Fix pack (CSV+MD)","~10 sec"],
    "vlsm-network-plan":["Dev","VLSM","CIDR + host needs file","Subnet plan CSV + report","~10 sec"],
    "load-cable-sizing-report":["Business","EE","Load list file","Cable + MCB sizing report","~10 sec"],
    "scan-ocr-csv":["PDF","OCR","Scanned PDF","CSV","~1 min"],
    "camera-scan-pdf":["PDF","SCAN","Camera / photos","Searchable PDF + TXT (+CSV)","~1 min/page"],
    "merge-protect":["PDF","PDF","PDFs","Protected PDF","~30 sec"],
    "invoice-sql":["Business","INV","Invoice PDF","CSV + SQL","~30 sec"],
    "image-pdf":["Image","IMG","Image","PDF","~10 sec"],
    "resume-jd":["Career","CV","Résumé + JD","Tailored résumé + cover letter","~2 min"],
    "csv-report":["Data","CSV","CSV","PDF report","~20 sec"],
    "photos-pdf-album":["Image","ALB","Photos","PDF album","~1 min"],
    "pdf-images-zip":["PDF","ZIP","PDF","Images ZIP","~1 min"],
    "batch-images-zip":["Image","IMG","Images","Resized ZIP","~1 min"],
    "sign-flatten-protect":["PDF","SIG","PDF","Signed protected PDF","~1 min"],
    "split-bookmarks-zip":["PDF","SPL","Bookmarked PDF","Section PDFs ZIP","~30 sec"],
    "passport-print-sheet":["Image","ID","Portrait photo","A4 print sheet","~20 sec"],
    "product-bg-sizes-zip":["Business","SHOP","Product photo","Marketplace sizes ZIP","~30 sec"],
    "logo-brand-kit-zip":["Business","LOGO","Logo","Brand kit ZIP","~30 sec"],
    "excel-report":["Data","XLS","Excel / CSV","PDF report + CSV","~30 sec"],
    "merge-dedupe-report":["Data","DED","Excel / CSV files","Merged deduped CSV","~30 sec"],
    "receipts-expense":["Business","EXP","Receipts","Expense XLSX + CSV","~1 min"],
    "gst-gstr1-summary":["Business","GST","GST invoices XLSX/CSV","GSTR-1 summary + checklist","~30 sec"],
    "json-schema-mock-ddl":["Dev","JSON","JSON","Schema + mock + DDL ZIP","~20 sec"],
    "csv-dq-parquet-sql":["Data","DQ","CSV","DQ report + typed data + SQL","~30 sec"],
    "sql-dbt-tests":["Dev","dbt","SQL file","dbt model + tests ZIP","~20 sec"],
    "notes-pdf-docx-slides":["Business","DOC","Notes (MD/TXT)","PDF + DOCX + slides","~30 sec"],
    "lecture-flashcards-quiz":["Career","ANKI","Lecture notes","Flashcards + quiz","~30 sec"],
    "audio-transcribe-srt":["Media","SRT","Audio","Transcript + SRT/VTT","~audio length"],
    "csv-snowflake-loadpack":["Data","SF","CSV / Excel","Snowflake load pack ZIP","~30 sec"],
    "sql-lineage-dbt-pack":["Data","dbt","SQL file","dbt pack ZIP","~20 sec"],
    "dbt-manifest-impact":["Data","dbt","manifest.json","Impact docs ZIP","~20 sec"],
    "snowflake-cost-savings":["Data","$","ACCOUNT_USAGE CSV/JSON","Cost report PDF + MD","~30 sec"],
    "medallion-pack":["Data","MED","DDL / CSV header","Medallion pack ZIP","~20 sec"],
    "airflow-dag-hardening":["Data","DAG","Airflow DAG .py","Hardening pack ZIP","~20 sec"],
    "bank-statement-spend":["Business","BANK","Statement CSV","Categorised CSV + spend summary","~10 sec"],
    "email-list-clean":["Business","MAIL","Email list CSV/TXT","Clean + rejected CSV","~10 sec"],
    "job-pack-jd":["Career","JOB","JD + profile TXT","Cover + outreach + tracker","~10 sec"],
    "nda-pack":["Business","NDA","Details TXT/JSON","NDA draft + checklist","~10 sec"],
    "qr-menu-poster":["Business","QR","Menu CSV/TXT","QR poster + price sheet","~10 sec"],
    "citations-assignment":["Career","CITE","Sources TXT","Citations + outline pack","~10 sec"],
    "social-sizes-pack":["Image","SOC","Photo","7 social sizes","~20 sec"],
    "screenshot-share-pack":["Image","SHOT","Screenshot","Compressed share widths","~10 sec"],
    "med-835-denial-pareto":["Medical","835","835 remit .835","Denial Pareto + appeal checklist","~10 sec"],
    "med-codelist-clean-validate":["Medical","CODE","Code list CSV/TXT","Cleaned codes + shape report","~5 sec"],
    "med-denial-worklist-appeal":["Medical","CARC","Denial worklist CSV","Appeal tracker CSV","~10 sec"],
    "med-charge-underpayment":["Medical","VAR","Charges CSV","Underpayment report","~10 sec"],
    "med-encounter-query-pack":["Medical","NOTE","Encounter note .txt","Query pack MD","~5 sec"],
    "med-audit-sample-score":["Medical","AUDIT","Audit CSV","Sample + score sheet","~5 sec"],
    "med-codeset-diff-clean":["Medical","DIFF","2 code lists","Diff report + cleaned list","~5 sec"],
    "med-rev-worklist-aging":["Medical","AGE","Worklist CSV","Aging summary + priorities","~10 sec"]
  };
  var SPP_CATS = ["All","PDF","Image","Data","Business","Career","Dev","Media","Civil","VLSI","IT","Medical"];
  function sppMeta(p){ var m = SPP_META[p.id] || ["PDF","1-CLICK","File","Download","~1 min"];
    return {cat:m[0], icon:m[1], input:m[2], output:m[3], time:m[4]}; }
  /* Step glyphs: tiny stroke icons chosen from the step's own wording, so each
     card draws its pipeline as a row of nodes instead of a wall of pills. */
  var SPP_ICO = {
    file: "M7 3h7l4 4v14H7zM14 3v4h4", clean: "M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z",
    compress: "M4 9h5V4M20 9h-5V4M4 15h5v5M20 15h-5v5", convert: "M4 8h13l-3-3M20 16H7l3 3", chart: "M5 20V10M12 20V4M19 20v-7",
    out: "M12 4v10M8 10l4 4 4-4M5 20h14", scan: "M4 8V5h3M20 8V5h-3M4 16v3h3M20 16v3h-3M4 12h16", merge: "M5 5v4a4 4 0 0 0 4 4h6M19 5v4a4 4 0 0 1-4 4M12 13v7",
    lock: "M7 11V8a5 5 0 0 1 10 0v3M5 11h14v9H5z", ai: "M12 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2z", share: "M12 16V4M8 8l4-4 4 4M5 14v6h14v-6",
    table: "M4 5h16v14H4zM4 10h16M10 5v14", dot: "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"
  };
  var SPP_ICO_RULES = [
    ["lock", /protect|encrypt|password|lock|sign/], ["scan", /ocr|scan|detect|recogni|camera/], ["merge", /merge|combine|join|stitch|bundle/],
    ["compress", /compress|shrink|optimi|reduce/], ["chart", /chart|graph|plot|summar|stat|analy|count|estimate|cost/],
    ["table", /csv|table|row|sql|column|excel|sheet/], ["ai", /\bai\b|draft|generat|write|rewrite|cover|match|score|flashcard|quiz/],
    ["clean", /clean|strip|redact|scrub|sanit|dedup|valid|check|fix|normali[sz]e|metadata|lint/], ["share", /share|social|publish|send|post/],
    ["convert", /convert|resize|crop|rotate|format|transform|render|encode|width|size/], ["out", /pdf|build|report|pack|zip|download|save|export|output|doc|slide|kit/],
    ["file", /load|read|open|import|pick|input|upload|file|parse|text|paste|list|email|logo|photo|image|screenshot|manifest|icon|og /]
  ];
  function svgIco(d) { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>'; }
  function stepIcon(name) {
    var n = String(name || "").toLowerCase();
    for (var i = 0; i < SPP_ICO_RULES.length; i++) if (SPP_ICO_RULES[i][1].test(n)) return SPP_ICO_RULES[i][0];
    return "dot";
  }
  function flowNodes(steps) {
    var n = steps.length, idx = [], i;
    if (n <= 6) for (i = 0; i < n; i++) idx.push(i);
    else idx = [0, 1, 2, -1, n - 2, n - 1];
    return idx.map(function (k, pos) {
      if (k < 0) return '<li class="spp-node spp-more" style="--n:' + pos + '" title="+' + (n - 5) + ' more steps">+' + (n - 5) + "</li>";
      return '<li class="spp-node" style="--n:' + pos + '" title="' + esc(steps[k]) + '">' + svgIco(SPP_ICO[stepIcon(steps[k])]) + "</li>";
    }).join("");
  }
  var ICON_LINK = "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1";
  var ICON_BOOK = "M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19a2 2 0 0 1 2-2h13M9 7h6";
  var ICON_CHECK = "M5 12.5l4.5 4.5L19 7.5";
  var ICON_CLOCK = "M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z";
  /* Flow card: one shared card for the home strip, /page/pipelines and the
     Workflow Builder list. Run is the only filled button; Copy link and
     Guide are 44px icon buttons with tooltips and accessible names. */
  function flowCardHtml(p, i) {
    var m = sppMeta(p);
    return '<article class="spp-fcard spp-saas-card" style="--i:' + (i || 0) + '" data-spp-cat="' + esc(m.cat) + '" data-spp-search="' +
      esc((p.short + " " + p.desc + " " + m.cat + " " + m.input + " " + m.output + " " + p.steps.join(" ")).toLowerCase()) + '">' +
      '<div class="spp-ftop">' + (typeof spCatIcon === "function" ? spCatIcon({PDF:"PDF",Image:"Images",Data:"Data Engineering",Business:"Business & Finance",Career:"Productivity",Dev:"Developer",Media:"Media",Civil:"Civil & Construction",VLSI:"VLSI Design",IT:"IT & Workplace",Medical:"Medical Coding"}[m.cat] || "Utilities", "cat-ico") : "") + '<span class="spp-icon spp-fcat">' + esc(m.cat) + '</span><span class="spp-ftime"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="' + ICON_CLOCK + '"/></svg>' + esc(m.time) + "</span></div>" +
      '<ol class="spp-flow" aria-hidden="true">' + flowNodes(p.steps) + "</ol>" +
      "<h3>" + esc(p.short) + "</h3>" +
      '<p class="spp-fdesc">' + esc(p.desc) + "</p>" +
      '<span class="spp-io spp-sr">' + esc(m.input) + " to " + esc(m.output) + ". Steps: " + esc(p.steps.join(", ")) + ".</span>" +
      '<div class="spp-ffoot"><button type="button" class="spp-run spp-frun" data-spp-run="' + p.id + '">' + PORTAL +
      "<span>" + (p.goto ? "Open Résumé Builder →" : "Run pipeline") + "</span></button>" +
      '<button type="button" class="spp-ibtn" data-spp-copy="' + p.id + '" aria-label="Copy link to ' + esc(p.short) + '" title="Copy link">' + svgIco(ICON_LINK) + "</button>" +
      (p.blog ? '<a class="spp-ibtn" href="/blog/' + p.blog + '" aria-label="Guide: ' + esc(p.short) + '" title="Guide">' + svgIco(ICON_BOOK) + "</a>" : "") +
      "</div></article>";
  }
  /* "Build your own" is a secondary button that sits beside "See all pipelines"
     (home) so it reads as an action, not as one more card in the grid. */
  function buildBtnHtml() {
    return '<a class="spp-btn spp-btn-ghost spp-hbuild" href="/tool/workflow-builder" data-goto-tool="workflow-builder" ' +
      'title="Chain any tools into a pipeline of your own.">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>Build your own</a>';
  }
  function cardHtml(p, i) { return flowCardHtml(p, i); }
  function bindCards(scope) {
    scope.querySelectorAll("[data-spp-copy]").forEach(function (b) {
      if (b.__sppBound) return; b.__sppBound = true;
      b.addEventListener("click", function () {
        var p = presetById(b.getAttribute("data-spp-copy"));
        if (!p) return;
        sharePipeline(p, null);
        haptic("success");
        if (b.classList.contains("spp-ibtn")) {
          var before = b.innerHTML;
          b.classList.add("is-done"); b.title = "Link copied"; b.innerHTML = svgIco(ICON_CHECK);
          setTimeout(function () { b.classList.remove("is-done"); b.title = "Copy link"; b.innerHTML = before; }, 1800);
          return;
        }
        var old = b.textContent;
        b.textContent = "Link copied ✓";
        setTimeout(function () { b.textContent = old; }, 1800);
      });
    });
    scope.querySelectorAll("[data-spp-run]").forEach(function (b) {
      if (b.__sppBound) return; b.__sppBound = true;
      b.addEventListener("click", function () {
        var p = presetById(b.getAttribute("data-spp-run"));
        if (p && p.goto) { location.href = localHref(p.goto); return; }
        if (p && p.capture) { openPanel(p, null); return; }
        if (p) { openPanel(p, null); pickFiles(p); }
      });
    });
  }
  /* Home: prominent 1-Click Pipelines section, above Quick actions.
     Pipelines are Stackpile's unfair advantage (whole chains, one tap),
     so they lead; Quick actions rotate daily below them. */
  function mountHome() {
    if (document.getElementById("sppHome")) return;
    var quick = document.getElementById("quickGrid");
    var anchor = quick && quick.previousElementSibling;
    if (!anchor || !anchor.parentNode) {
      anchor = document.getElementById("spHomeSection");
      if (!anchor || !anchor.parentNode) return;
      injectCss();
      var strip0 = document.createElement("section");
      strip0.className = "spp-strip"; strip0.id = "sppHome";
      strip0.innerHTML = sppHomeHtml();
      anchor.parentNode.insertBefore(strip0, anchor.nextSibling);
      bindCards(strip0);
      bindHomeFilter(strip0);
      translateHomeStrip(strip0);
      return;
    }
    injectCss();
    var strip = document.createElement("section");
    strip.className = "spp-strip"; strip.id = "sppHome";
    strip.setAttribute("aria-label", "1-click pipelines");
    strip.innerHTML = sppHomeHtml();
    anchor.parentNode.insertBefore(strip, anchor);
    bindCards(strip);
    bindHomeFilter(strip);
    translateHomeStrip(strip);
  }
  /* Edge locales skip the full translatePage on boot; dictionary-pass
     this strip so /ko/ (etc.) does not leave English pipelines under
     a translated nav. */
  function translateHomeStrip(el) {
    try {
      var lang = (typeof CUR_LANG !== "undefined" && CUR_LANG) || window.__SP_LOCALE || "en";
      var PT = window.StackpilePageTranslate;
      if (lang && lang !== "en" && PT && PT.translatePage) PT.translatePage(lang, el, { quiet: true });
    } catch (e) {}
  }
  function homeCardHtml(p, i) { return flowCardHtml(p, i); }
  function homePool(cat) {
    if (!cat || cat === "All") return featuredPresets();
    return PRESETS.filter(function (p) { return sppMeta(p).cat === cat; }).slice(0, 6);
  }
  function renderHomeCards(strip, cat) {
    var grid = strip.querySelector("[data-spp-hgrid]");
    if (!grid) return;
    var pool = homePool(cat);
    grid.innerHTML = pool.map(homeCardHtml).join("");
    bindCards(strip);
    translateHomeStrip(grid);
    var live = strip.querySelector("[data-spp-hlive]");
    if (live) live.textContent = pool.length + " pipelines shown" + (cat && cat !== "All" ? " in " + cat : "");
  }
  function bindHomeFilter(strip) {
    strip.querySelectorAll("[data-spp-hchip]").forEach(function (b) {
      if (b.__sppBound) return; b.__sppBound = true;
      b.addEventListener("click", function () {
        strip.querySelectorAll("[data-spp-hchip]").forEach(function (o) {
          o.setAttribute("aria-pressed", o === b ? "true" : "false");
        });
        haptic("tick");
        renderHomeCards(strip, b.getAttribute("data-spp-hchip"));
      });
    });
  }
  function sppHomeHtml() {
    var cats = SPP_CATS.filter(function (c) {
      return c === "All" || PRESETS.some(function (p) { return sppMeta(p).cat === c; });
    });
    return '<div class="spp-head"><span class="spp-badge">' + PORTAL + ' 1-CLICK</span><h2>1-Click Pipelines</h2>' +
      '<div class="spp-stats"><span>' + PRESETS.length + ' pipelines</span><span>Free</span><span>No sign-up</span></div></div>' +
      '<p class="spp-hsub">Drop a file, get the finished result. Every step runs on your device, and AI steps only with your own key.</p>' +
      '<div class="spp-hrow"><div class="spp-hfilter" role="group" aria-label="Filter pipelines">' +
      cats.map(function (c, i) {
        return '<button type="button" class="spp-hchip" data-spp-hchip="' + esc(c) + '" aria-pressed="' + (i === 0 ? "true" : "false") + '">' +
          (c === "All" ? "Popular" : esc(c)) + "</button>";
      }).join("") + "</div>" +
      '</div>' +
      '<div class="spp-hgrid" data-spp-hgrid>' + homePool("All").map(homeCardHtml).join("") + "</div>" +
      '<span class="spp-sr" role="status" aria-live="polite" data-spp-hlive></span>' +
      '<p class="spp-hmore"><a class="spp-btn" href="/page/pipelines">See all ' + PRESETS.length + ' pipelines →</a>' +
      buildBtnHtml() + '<span class="spp-hmore-note">Chain any tools into a pipeline of your own.</span></p>';
  }
  /* Tool outputs: pills under each staged download that fits a pipeline. */
  function decorateDownloads() {
    var links = document.getElementById("dlLinks");
    if (!links) return;
    links.querySelectorAll(".dl-item").forEach(function (item) {
      if (item.querySelector(".spp-pills")) return;
      var name = item.getAttribute("data-dl-name") || "";
      var ids = presetsForFile(name, "");
      if (!ids.length) return;
      injectCss();
      var wrap = document.createElement("div");
      wrap.className = "spp-pills";
      wrap.innerHTML = "<span>Run a pipeline:</span>" + ids.map(function (id) {
        var p = presetById(id);
        return '<button type="button" class="dl-handoff-pill" data-spp-out="' + id + '">' +
          esc(p.short) + "</button>";
      }).join("");
      item.appendChild(wrap);
      wrap.querySelectorAll("[data-spp-out]").forEach(function (b) {
        b.addEventListener("click", async function () {
          var a = item.querySelector("a.dl-link");
          if (!a) return;
          try {
            var blob = await (await fetch(a.href)).blob();
            var file = new File([blob], name, { type: blob.type });
            openPanel(presetById(b.getAttribute("data-spp-out")), [file]);
          } catch (e) {
            if (typeof root.toast === "function")
              root.toast("That result is no longer staged — run the tool again.");
          }
        });
      });
    });
  }
  /* Workflow Builder: preset row + consume a carried file. */
  var pendingWorkflowFile = null;
  function seedWorkflow() {
    var input = document.getElementById("wfFiles");
    if (!input || !pendingWorkflowFile) return false;
    try {
      var dt = new DataTransfer();
      dt.items.add(pendingWorkflowFile);
      try { input.files = dt.files; } catch (e1) { /* fall through */ }
      if (!input.files || !input.files.length) {
        Object.defineProperty(input, "files", { value: dt.files, configurable: true });
      }
      input.dispatchEvent(new (document.defaultView || root).Event("change", { bubbles: true }));
      var status = document.getElementById("wfStatus");
      if (status) status.textContent = "Carried file added: " + pendingWorkflowFile.name +
        " — pick a preset or add steps, then run.";
      pendingWorkflowFile = null;
      return true;
    } catch (e) { return false; }
  }
  /* Workflow Builder page: the builder leads. A hero introduces it, the builder
     follows straight away, and a short strip of ready-made pipelines sits below
     as starting points (the full list lives on /page/pipelines). */
  function wfHeroHtml() {
    var demo = ["Load file", "Compress", "Convert", "Download"];
    return '<div class="spp-wfhero-copy"><span class="spp-badge">BUILD YOUR OWN</span>' +
      "<h2>Chain any tools into your own pipeline</h2>" +
      "<p>Pick a tool, add the next one, and your file flows through every step. " +
      "Runs on your device, saved in this browser, exportable as JSON.</p>" +
      '<ul class="spp-wfhero-points"><li>29 step types</li><li>Batch many files</li><li>Nothing uploaded</li></ul>' +
      '<div class="spp-wfhero-actions"><button type="button" class="spp-btn" data-wf-start>Start building ↓</button>' +
      '<a class="spp-btn spp-btn-ghost" href="/page/pipelines">Browse ' + PRESETS.length + " pipelines</a></div></div>" +
      '<div class="spp-wfhero-viz" aria-hidden="true"><ol class="spp-flow">' + flowNodes(demo) + "</ol>" +
      '<div class="spp-wb-chain"><span>Your file</span>→<span>Tool</span>→<span>Tool</span>→<span>Download</span></div></div>';
  }
  function mountWorkflow() {
    var rootEl = document.getElementById("workflowRoot");
    if (!rootEl) return;
    seedWorkflow();
    var wrap = rootEl.querySelector(".wf-wrap");
    if (!wrap) return;
    injectCss();
    if (!rootEl.querySelector(".spp-wfhero")) {
      var hero = document.createElement("section");
      hero.className = "spp-wfhero"; hero.setAttribute("aria-label", "Workflow Builder");
      hero.innerHTML = wfHeroHtml();
      rootEl.insertBefore(hero, wrap);
      var go = hero.querySelector("[data-wf-start]");
      if (go) go.addEventListener("click", function () {
        var cards = rootEl.querySelectorAll(".wf-card h3"), t = null;
        for (var i = 0; i < cards.length; i++) if (/^\s*1\./.test(cards[i].textContent)) { t = cards[i]; break; }
        var target = t ? t.closest(".wf-card") : wrap;
        target.style.scrollMarginTop = "84px";
        target.scrollIntoView({ behavior: "smooth", block: "start" });
        haptic("tick");
      });
    }
    if (rootEl.querySelector(".spp-wf")) return;
    var wfStarters = featuredPresets();
    var row = document.createElement("section");
    row.className = "spp-wf";
    row.innerHTML = '<h3 class="spp-sec">Or start from a ready-made pipeline</h3>' +
      '<p class="wf-note">Whole chains that run themselves with carry-over and progress. Run one as it is, ' +
      "or use the presets above as a starting point for your own chain.</p>" +
      '<div class="spp-cards spp-cards-all">' + wfStarters.map(cardHtml).join("") + "</div>" +
      '<p class="spp-hmore"><a class="spp-btn" href="/page/pipelines">See all ' + PRESETS.length + " pipelines →</a></p>";
    wrap.appendChild(row);
    bindCards(row);
  }
  /* /page/pipelines: all presets + guides in one place. */
  function mountPage() {
    var host = document.getElementById("sppPageCards");
    if (!host || host.getAttribute("data-spp-mounted")) return;
    injectCss();
    host.innerHTML =
      '<section class="spp-hero"><div class="spp-hero-grid"><div>' +
      '<span class="spp-badge">' + PORTAL + ' 1-CLICK PIPELINES</span>' +
      "<h2>Whole workflows. One tap.</h2>" +
      "<p>Pick a pipeline, choose your file, and every step runs itself with carry-over and progress — " +
      "OCR to CSV, merge to protected PDF, invoice to SQL, résumé to cover letter. No tool-hopping, no uploads.</p>" +
      '<div class="spp-stats"><span>' + PRESETS.length + ' pipelines</span><span>Free forever</span>' +
      "<span>100% on-device</span><span>No sign-up</span><span>AI only with your key</span></div></div>" +
      '<aside class="spp-wb" aria-label="Workflow Builder"><span class="spp-badge">BUILD YOUR OWN</span>' +
      "<h3>Workflow Builder</h3>" +
      "<p>Stack any Stackpile tools into your own reusable chain — files carry from step to step, " +
      "with progress and downloads at the end. Your workflow, saved on this device.</p>" +
      '<div class="spp-wb-chain" aria-hidden="true"><span>Your file</span>→<span>Tool</span>→<span>Tool</span>→<span>Download</span></div>' +
      '<a class="spp-btn" href="/tool/workflow-builder" data-goto-tool="workflow-builder">Open Workflow Builder →</a></aside>' +
      "</div></section>" +
      '<div class="spp-toolbar"><input class="spp-search" type="search" data-spp-search ' +
      'placeholder="Search pipelines — try OCR, GST, résumé, ZIP…" aria-label="Search pipelines">' +
      '<div class="spp-chips" role="group" aria-label="Filter by category">' +
      SPP_CATS.map(function (c, i) {
        return '<button type="button" class="spp-chip" data-spp-chip="' + c + '" aria-pressed="' + (i === 0) + '">' + c + "</button>";
      }).join("") + "</div></div>" +
      '<p class="spp-count" data-spp-count>' + PRESETS.length + " pipelines — tap one to run it</p>" +
      '<h3 class="spp-sec" data-spp-featured-head>Featured</h3>' +
      '<div class="spp-cards spp-cards-all" data-spp-featured>' + featuredPresets().map(cardHtml).join("") + "</div>" +
      '<h3 class="spp-sec">All pipelines</h3>' +
      '<div class="spp-cards spp-cards-all" data-spp-all>' + PRESETS.map(cardHtml).join("") + "</div>" +
      '<p class="spp-empty" data-spp-empty hidden>No pipeline matches — try another word or category.</p>' +
      '<section class="spp-faq"><h3 class="spp-sec">Questions</h3>' +
      "<details><summary>Are my files uploaded?</summary><p>No. Pipelines run in your browser on this device. " +
      "AI steps run only with your own API key and are disclosed before anything is sent to your provider.</p></details>" +
      "<details><summary>What does 1-click actually do?</summary><p>It chains the tools for you: your file carries " +
      "through every step, you see progress per step, and downloads are staged at the end. Some pipelines pause " +
      "once — for a password or signature — then continue.</p></details>" +
      "<details><summary>Is it really free?</summary><p>Yes — every pipeline is free, with no sign-up and no watermark. " +
      "Optional AI steps use your own provider key, so any provider cost is yours and visible.</p></details>" +
"</section>";
    host.setAttribute("data-spp-mounted", "1");
    bindCards(host);
    var search = host.querySelector("[data-spp-search]");
    var chips = host.querySelectorAll("[data-spp-chip]");
    var allGrid = host.querySelector("[data-spp-all]");
    var featured = host.querySelector("[data-spp-featured]");
    var featuredHead = host.querySelector("[data-spp-featured-head]");
    var count = host.querySelector("[data-spp-count]");
    var empty = host.querySelector("[data-spp-empty]");
    var activeCat = "All";
    function applyFilter() {
      var q = (search.value || "").trim().toLowerCase(), shown = 0;
      allGrid.querySelectorAll(".spp-saas-card").forEach(function (card) {
        var ok = (activeCat === "All" || card.getAttribute("data-spp-cat") === activeCat) &&
          (!q || card.getAttribute("data-spp-search").indexOf(q) !== -1);
        card.style.display = ok ? "" : "none"; if (ok) shown++;
      });
      var browsing = activeCat === "All" && !q;
      featured.style.display = browsing ? "" : "none";
      featuredHead.style.display = browsing ? "" : "none";
      empty.hidden = shown !== 0;
      count.textContent = shown + (shown === 1 ? " pipeline" : " pipelines") +
        (browsing ? " — tap one to run it" : " match — tap one to run it");
    }
    search.addEventListener("input", applyFilter);
    var hashId = (location.hash || "").replace(/^#/, "");
    var hashPreset = hashId && presetById(hashId);
    if (hashPreset && !host.getAttribute("data-spp-deeplink")) {
      host.setAttribute("data-spp-deeplink", hashId);
      setTimeout(function () {
        if (hashPreset.goto) { location.href = localHref(hashPreset.goto); return; }
        openPanel(hashPreset, null);
      }, 60);
    }
    chips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        activeCat = chip.getAttribute("data-spp-chip");
        chips.forEach(function (c) { c.setAttribute("aria-pressed", String(c === chip)); });
        applyFilter();
      });
    });
  }

  /* Vertical suites: curated pipeline cards + starter templates.
     Cards reuse cardHtml/bindCards so Run behaves exactly like
     /page/pipelines. Templates are generated locally as downloads. */
  var SUITE_PIPELINES = {
    de: ["csv-snowflake-loadpack","sql-lineage-dbt-pack","dbt-manifest-impact","snowflake-cost-savings","medallion-pack","airflow-dag-hardening","csv-dq-parquet-sql","sql-dbt-tests","json-schema-mock-ddl"],
    gst: ["gst-gstr1-summary","invoice-sql","receipts-expense","bank-statement-spend","merge-dedupe-report","excel-report","csv-report"],
    it: ["it-har-redact-ticket","it-logs-incident-postmortem","it-env-diff-deploy","it-openapi-breaking-migration","it-deps-sbom-risk","it-diff-pr-release","it-cloud-bill-savings","it-meeting-actions-standup"],
    med: ["med-835-denial-pareto","med-denial-worklist-appeal","med-charge-underpayment","med-codelist-clean-validate","med-encounter-query-pack","med-audit-sample-score","med-codeset-diff-clean","med-rev-worklist-aging"]
  };
  var SUITE_TEMPLATES = {
    "de-source-onboarding": ["source-onboarding-checklist.md","# Source onboarding checklist\n\n- [ ] Owner, SLA and refresh cadence named\n- [ ] Sample file profiled (rows, nulls, duplicates, types)\n- [ ] Primary key and freshness column agreed\n- [ ] SodaCL / dbt tests drafted and reviewed\n- [ ] Snowflake DDL, COPY and grants reviewed\n- [ ] dbt source + staging model committed\n- [ ] Lineage impact checked before merge\n- [ ] Cost: warehouse size and auto-suspend set\n"],
    "de-dq-starter": ["dq-checks-starter.yml","# SodaCL starter - adapt thresholds to your table\nchecks for TABLE_NAME:\n  - row_count > 0\n  - missing_count(PRIMARY_KEY) = 0\n  - duplicate_count(PRIMARY_KEY) = 0\n  - freshness(UPDATED_AT) < 1d\n"],
    "gst-invoice-register": ["gst-invoice-register.csv","invoice_no,date,customer,gstin,place_of_supply,taxable_value,rate,cgst,sgst,igst,total\nINV-001,2026-12-01,Example Customer,29ABCDE1234F1Z5,Karnataka,10000,18,900,900,0,11800\n"],
    "gst-month-close": ["gst-month-close-checklist.md","# GST month-close checklist\n\n- [ ] Invoice register complete, no duplicate numbers\n- [ ] GSTINs validated, place of supply checked\n- [ ] B2B / B2C and rate-wise totals cross-footed\n- [ ] Credit/debit notes entered\n- [ ] Receipts and expenses captured\n- [ ] Bank statement categorised, large rows reviewed\n- [ ] Summary verified against books before portal filing\n"],
    "it-incident-timeline": ["incident-timeline.md","# Incident timeline\n\n- Detected (IST):\n- Impact:\n- First evidence (HAR/log link, redacted):\n- Mitigation:\n- Resolved:\n- Owner:\n- Follow-up actions with dates:\n"],
    "it-postmortem": ["blameless-postmortem.md","# Blameless postmortem\n\n## Summary\n## Impact\n## Timeline\n## Root cause (evidence-linked)\n## What went well / poorly\n## Actions: owner + due date\n## Prevention checks added (env/OpenAPI/SBOM)\n"],
    "med-denial-tracker": ["denial-appeal-tracker.csv","claim,payer,carc,rarc,denied_amount,date_of_service,denial_date,timely_filing_deadline,owner,next_step,appeal_sent_date,outcome\nCLM1002,Example Payer,CO-97,,220,2026-12-01,2026-12-20,,Coder name,Decode CARC and appeal with documentation,,\n"],
    "med-coding-audit-checklist": ["coding-audit-checklist.md","# Coding audit checklist\n\n- [ ] Principal diagnosis supported by clinical indicators\n- [ ] CC/MCC documented, not just listed\n- [ ] Code specificity: laterality, acuity, episode, 7th character\n- [ ] CPT/HCPCS + modifiers match procedure note and payer policy\n- [ ] Units and drug wastage (JW/JZ) checked where relevant\n- [ ] Denials decoded (CARC/RARC) and timely filing verified\n- [ ] Query issued where documentation is ambiguous (non-leading)\n"]
  };
  function suitePipelines(key){ return (SUITE_PIPELINES[key]||[]).map(presetById).filter(Boolean); }
  function mountSuites(){
    if (typeof document === "undefined") return;
    document.querySelectorAll("[data-suite-pipelines]").forEach(function(host){
      if (host.getAttribute("data-suite-mounted")) return;
      injectCss();
      var list = suitePipelines(host.getAttribute("data-suite-pipelines"));
      host.innerHTML = '<div class="spp-cards spp-cards-all">' + list.map(cardHtml).join("") + "</div>";
      host.setAttribute("data-suite-mounted","1");
      bindCards(host);
    });
    document.querySelectorAll("[data-suite-template]").forEach(function(b){
      if (b.__suiteBound) return; b.__suiteBound = true;
      b.addEventListener("click", function(){
        var t = SUITE_TEMPLATES[b.getAttribute("data-suite-template")]; if (!t) return;
        var blob = new Blob([t[1]], {type:"text/plain;charset=utf-8"});
        var a = document.createElement("a");
        a.href = URL.createObjectURL(blob); a.download = t[0];
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function(){ URL.revokeObjectURL(a.href); }, 4000);
      });
    });
  }
  function init() {
    if (typeof document === "undefined") return;
    mountHome(); mountPage(); mountSuites(); decorateDownloads(); mountWorkflow();
    if (typeof root.registerHandoffHandler === "function") {
      root.registerHandoffHandler("workflow-builder", function (file) {
        pendingWorkflowFile = file;
        mountWorkflow();
        /* The builder renders after the handoff timeout; keep trying
           briefly until its file input exists. */
        var tries = 0;
        var timer = setInterval(function () {
          tries++;
          if (seedWorkflow() || tries > 40) clearInterval(timer);
        }, 150);
      });
    }
    var scheduled = false;
    var observer = new MutationObserver(function () {
      if (scheduled) return; scheduled = true;
      setTimeout(function () {
        scheduled = false;
        mountHome(); mountPage(); mountSuites(); decorateDownloads(); mountWorkflow();
      }, 120);
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }
  if (typeof document !== "undefined") {
    if (document.readyState === "loading")
      document.addEventListener("DOMContentLoaded", init);
    else init();
  }

  return {
    PRESETS: PRESETS, presetById: presetById, presetsForFile: presetsForFile,
    parseCSV: parseCSV, rowsToCsv: rowsToCsv, cleanRows: cleanRows,
    rowsToSql: rowsToSql, linesToTable: linesToTable,
    invoiceLocalExtract: invoiceLocalExtract, aiReplyToRows: aiReplyToRows,
    chartData: chartData, findPii: findPii, luhnOk: luhnOk, wordsToLines: wordsToLines, scanTableRows: scanTableRows,
    runSteps: runSteps, runPreset: runPreset, stepChains: stepChains,
    engines: engines, sppMeta: sppMeta, SPP_FEATURED: SPP_FEATURED, featuredPresets: featuredPresets,
    SPP_HINTS: SPP_HINTS, SPP_ORDER_LABELS: SPP_ORDER_LABELS, sampleFiles: sampleFiles, pipelineLink: pipelineLink, SPP_CATS: SPP_CATS, cardHtml: cardHtml, SUITE_PIPELINES: SUITE_PIPELINES, SUITE_TEMPLATES: SUITE_TEMPLATES, suitePipelines: suitePipelines, openPanel: typeof document !== "undefined" ? openPanel : null
  };
});

//# sourceMappingURL=preset-pipelines.js.map
