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

  /* ---------------- preset definitions ---------------- */
  var PRESETS = [
    { id: "scan-ocr-csv", name: "Scanned PDF → CSV", short: "Scan → OCR → Tables → CSV",
      accept: "application/pdf", multiple: false,
      blog: "pipeline-scanned-pdf-ocr-tables-csv", desc: "OCR every page on this device, read the tables, download a CSV.",
      steps: ["Read PDF pages", "OCR (on-device)", "Extract tables", "Build CSV"] },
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
     /page/pipelines and Workflow Builder show all 24. */
  ["StackpilePipelinesWave1","StackpilePipelinesWave2","StackpilePipelinesWave3"].forEach(function (g) {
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
    if (/\.pdf$/.test(nm) || tp === "application/pdf")
      return ["scan-ocr-csv", "merge-protect", "invoice-sql", "pdf-images-zip", "sign-flatten-protect", "split-bookmarks-zip", "resume-jd", "receipts-expense"];
    if (/^image\//.test(tp) || /\.(png|jpe?g|webp|gif|bmp|avif)$/.test(nm)) return ["image-pdf", "photos-pdf-album", "batch-images-zip", "passport-print-sheet", "product-bg-sizes-zip", "logo-brand-kit-zip"];
    if (/\.(csv|tsv)$/.test(nm) || tp === "text/csv") return ["csv-report", "csv-dq-parquet-sql", "merge-dedupe-report", "gst-gstr1-summary"];
    if (/\.json$/.test(nm)) return ["json-schema-mock-ddl"];
    if (/\.sql$/.test(nm)) return ["sql-dbt-tests"];
    if (/\.(xlsx|xls)$/.test(nm)) return ["excel-report", "merge-dedupe-report", "gst-gstr1-summary"];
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
  async function runPreset(id, files, opts, eng) {
    var preset = presetById(id);
    if (!preset) throw new Error("unknown pipeline: " + id);
    if (preset.goto) {
      if (root.location) root.location.href = preset.goto;
      throw new Error("this pipeline opens in " + preset.goto + " — import your file there");
    }
    var chains = stepChains(eng || engines);
    if (!chains[id]) {
      var waves = [root.StackpilePipelinesWave1, root.StackpilePipelinesWave2, root.StackpilePipelinesWave3];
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
    + ".spp-panel{position:fixed;left:12px;right:12px;bottom:12px;z-index:9998;max-width:560px;margin:0 auto;"
    + "background:var(--panel,#fffaf0);color:var(--ink,#26190e);border:2px solid var(--ink,#26190e);border-radius:16px;"
    + "box-shadow:4px 4px 0 rgba(38,25,14,.35);padding:14px 16px;max-height:82dvh;overflow:auto}"
    + ".spp-panel h3{margin:0 28px 4px 0;font-size:1rem}.spp-panel p{margin:4px 0;font-size:.86rem;color:var(--ink-2,#5b4a38)}"
    + ".spp-steps{list-style:none;margin:10px 0;padding:0}.spp-steps li{display:flex;gap:9px;align-items:flex-start;"
    + "padding:6px 0;font-size:.9rem}.spp-ico{flex:0 0 20px;width:20px;height:20px;border-radius:50%;text-align:center;"
    + "line-height:20px;font-size:.75rem;font-weight:900;border:1.5px solid var(--line,#d8c9ae)}"
    + ".spp-steps li[data-state=running] .spp-ico{border-color:var(--accent,#0e7a5f);color:var(--accent,#0e7a5f);"
    + "animation:spp-pulse 1s infinite alternate}"
    + ".spp-steps li[data-state=done] .spp-ico{background:var(--accent,#0e7a5f);color:#fff;border-color:var(--accent,#0e7a5f)}"
    + ".spp-steps li[data-state=error] .spp-ico{background:#b3261e;color:#fff;border-color:#b3261e}"
    + "@keyframes spp-pulse{from{opacity:.45}to{opacity:1}}"
    + ".spp-note{display:block;font-size:.8rem;color:var(--ink-2,#5b4a38)}"
    + ".spp-row{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;align-items:center}"
    + ".spp-panel input[type=password]{flex:1 1 200px;padding:9px 11px;border-radius:10px;"
    + "border:1.5px solid var(--line,#d8c9ae);font:inherit;background:var(--bg,#fff);color:var(--ink,#26190e)}"
    + ".spp-x{position:absolute;top:8px;right:10px;border:0;background:none;font-size:1.05rem;cursor:pointer;color:inherit}"
    + ".spp-pills{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:8px;flex:1 1 100%}"
    + ".spp-pills span{font-size:.8rem;font-weight:800}"
    + ".spp-hero{padding:22px 18px;border:2px solid var(--ink,#26190e);border-radius:22px;background:linear-gradient(135deg,rgba(14,122,95,.14),rgba(217,164,65,.16) 55%,rgba(240,98,146,.12));box-shadow:6px 6px 0 rgba(38,25,14,.16);margin:0 0 16px}"
    + ".spp-hero h2{font-size:clamp(1.5rem,4vw,2.3rem);line-height:1.05;margin:8px 0;letter-spacing:-.02em}.spp-hero p{max-width:640px;color:var(--ink-2,#5b4a38);margin:0 0 14px;line-height:1.5}"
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
    + "@media(max-width:640px){.spp-hero{padding:18px 14px}.spp-stats span{font-size:.78rem}.spp-card-foot{flex-wrap:wrap}}"
;
  function injectCss() {
    if (document.getElementById("sppCss")) return;
    var st = document.createElement("style");
    st.id = "sppCss"; st.textContent = CSS;
    document.head.appendChild(st);
  }
  var panel = null, runState = null;
  function closePanel() {
    if (runState) runState.cancelledFlag = true;
    if (panel && panel.parentNode) panel.parentNode.removeChild(panel);
    panel = null; runState = null;
  }
  function openPanel(preset, files) {
    if (preset.goto) { location.href = preset.goto; return; }
    injectCss(); closePanel();
    panel = document.createElement("div");
    panel.className = "spp-panel"; panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", preset.name + " pipeline");
    panel.innerHTML = '<button type="button" class="spp-x" aria-label="Close">✕</button>'
      + "<h3>" + esc(preset.name) + "</h3><p>" + esc(preset.desc) + "</p>"
      + (preset.byok ? "<p><strong>AI disclosure:</strong> if you saved an AI key in Settings, "
          + "only the extracted invoice text is sent from this browser directly to that provider. "
          + "No key saved = local extract, nothing leaves this device.</p>" : "")
      + '<ol class="spp-steps">' + preset.steps.map(function (s, i) {
          return '<li data-step="' + i + '" data-state="waiting"><span class="spp-ico">' +
            (i + 1) + '</span><span>' + esc(s) + '<span class="spp-note"></span></span></li>';
        }).join("") + "</ol>"
      + '<div class="spp-row" data-spp-actions></div>'
      + '<p data-spp-status role="status" aria-live="polite"></p>';
    document.body.appendChild(panel);
    panel.querySelector(".spp-x").addEventListener("click", closePanel);
    var actions = panel.querySelector("[data-spp-actions]");
    var status = panel.querySelector("[data-spp-status]");
    var state = { cancelledFlag: false, files: files || null };
    runState = state;

    function setStep(i, st, note) {
      var li = panel && panel.querySelector('[data-step="' + i + '"]');
      if (!li) return;
      li.setAttribute("data-state", st);
      li.querySelector(".spp-ico").textContent =
        st === "done" ? "✓" : st === "error" ? "!" : st === "cancelled" ? "–" : String(i + 1);
      if (note) li.querySelector(".spp-note").textContent = note;
    }
    async function start(password, signature) {
      actions.innerHTML = "";
      var cancelBtn = document.createElement("button");
      cancelBtn.type = "button"; cancelBtn.className = "act2"; cancelBtn.textContent = "Cancel";
      cancelBtn.addEventListener("click", function () {
        state.cancelledFlag = true; status.textContent = "Cancelling after the current step…";
      });
      actions.appendChild(cancelBtn);
      status.textContent = "Running on this device…";
      try {
        var result = await runPreset(preset.id, state.files, {
          password: password, signature: signature,
          cancelled: function () { return state.cancelledFlag; },
          onStep: setStep,
          onNote: function (n) { status.textContent = n; }
        });
        actions.innerHTML = "";
        (result.output.downloads || []).forEach(function (d) {
          var a = document.createElement("a");
          a.className = "act"; a.href = URL.createObjectURL(d.blob); a.download = d.name;
          a.textContent = "⬇ Download " + d.name;
          actions.appendChild(a);
          if (typeof root.dlBlob === "function") {
            try { root.dlBlob(d.blob, d.name); } catch (e) { /* panel download still works */ }
          }
        });
        var again = document.createElement("button");
        again.type = "button"; again.className = "act2"; again.textContent = "Run again";
        again.addEventListener("click", function () { openPanel(preset, null); pickFiles(preset); });
        actions.appendChild(again);
        status.textContent = "Done — " + preset.steps.length + " steps, file carried through each one.";
      } catch (e) {
        actions.innerHTML = "";
        var retry = document.createElement("button");
        retry.type = "button"; retry.className = "act2"; retry.textContent = "Try again";
        retry.addEventListener("click", function () { openPanel(preset, state.files); });
        actions.appendChild(retry);
        status.textContent = e && e.cancelled ? e.message
          : "Stopped at “" + (e.stepName || "a step") + "”: " + (e.message || e);
      }
    }
    function readyToRun() {
      actions.innerHTML = "";
      var names = state.files.map(function (f) { return f.name; }).join(", ");
      status.textContent = "Ready: " + names;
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
      actions.appendChild(run);
      if (sig) sig.focus(); else if (pw) pw.focus();
      else start(""); /* one tap: file chosen = run */
    }
    if (state.files && state.files.length) readyToRun();
    else {
      var choose = document.createElement("button");
      choose.type = "button"; choose.className = "act";
      choose.textContent = preset.multiple ? "Choose files" : "Choose file";
      choose.addEventListener("click", function () { pickFiles(preset, state, readyToRun); });
      actions.appendChild(choose);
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
  var SPP_META = {
    "scan-ocr-csv":["PDF","OCR","Scanned PDF","CSV","~1 min"],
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
    "audio-transcribe-srt":["Media","SRT","Audio","Transcript + SRT/VTT","~audio length"]
  };
  var SPP_CATS = ["All","PDF","Image","Data","Business","Career","Dev","Media"];
  function sppMeta(p){ var m = SPP_META[p.id] || ["PDF","1-CLICK","File","Download","~1 min"];
    return {cat:m[0], icon:m[1], input:m[2], output:m[3], time:m[4]}; }
  function cardHtml(p) {
    var m = sppMeta(p);
    return '<article class="spp-cardwrap spp-saas-card" data-spp-cat="' + esc(m.cat) + '" data-spp-search="' +
      esc((p.short + " " + p.desc + " " + m.cat + " " + m.input + " " + m.output + " " + p.steps.join(" ")).toLowerCase()) + '">' +
      '<div class="spp-card-top"><span class="spp-icon" aria-hidden="true">' + esc(m.icon) + '</span>' +
      '<span class="spp-cat">' + esc(m.cat) + '</span><span class="spp-time">' + esc(m.time) + "</span></div>" +
      "<b>" + esc(p.short) + "</b><small>" + esc(p.desc) + "</small>" +
      '<div class="spp-io"><span>' + esc(m.input) + '</span><span aria-hidden="true">→</span><span>' + esc(m.output) + "</span></div>" +
      '<span class="spp-steps">' + p.steps.map(function (x) { return "<i>" + esc(x) + "</i>"; }).join('<span aria-hidden="true">→</span>') + "</span>" +
      '<div class="spp-card-foot"><button type="button" class="spp-run" data-spp-run="' + p.id + '">▶ Run pipeline</button>' +
      (p.blog ? '<a class="spp-guide" href="/blog/' + p.blog + '">Guide →</a>' : "") + "</div></article>";
  }
  function bindCards(scope) {
    scope.querySelectorAll("[data-spp-run]").forEach(function (b) {
      if (b.__sppBound) return; b.__sppBound = true;
      b.addEventListener("click", function () {
        var p = presetById(b.getAttribute("data-spp-run"));
        if (p && p.goto) { location.href = p.goto; return; } if (p) { openPanel(p, null); pickFiles(p); }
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
      bindCards(strip0); return;
    }
    injectCss();
    var strip = document.createElement("section");
    strip.className = "spp-strip"; strip.id = "sppHome";
    strip.setAttribute("aria-label", "1-click pipelines");
    strip.innerHTML = sppHomeHtml();
    anchor.parentNode.insertBefore(strip, anchor);
    bindCards(strip);
  }
  function sppHomeHtml() {
    return '<div class="spp-head"><span class="spp-badge">1-CLICK</span><h2>1-Click Pipelines</h2></div>' +
      '<p class="spp-sub">Whole workflows in one tap — OCR to CSV, merge to protected PDF, résumé to cover letter. ' +
      'Files carry through every step and stay on this device (AI steps only with your own key, disclosed).</p>' +
      '<div class="spp-stats" style="margin-bottom:12px"><span>' + PRESETS.length + ' pipelines</span><span>Free</span><span>On-device</span><span>No sign-up</span></div>' +
      '<div class="spp-cards">' + PRESETS.slice(0, 6).map(cardHtml).join("") + "</div>" +
      '<p class="spp-sub" style="margin-top:12px"><a class="spp-btn" href="/page/pipelines">See all ' + PRESETS.length + ' pipelines →</a> ' +
      '<a href="/tool/workflow-builder" data-goto-tool="workflow-builder">Build your own chain</a></p>';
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
  function mountWorkflow() {
    var rootEl = document.getElementById("workflowRoot");
    if (!rootEl) return;
    seedWorkflow();
    if (rootEl.querySelector(".spp-wf")) return;
    var presetsHost = rootEl.querySelector(".wf-presets");
    if (!presetsHost) return;
    injectCss();
    var row = document.createElement("div");
    row.className = "spp-wf";
    row.innerHTML = '<h3 style="margin:12px 0 6px">1-click pipelines</h3>' +
      '<p class="wf-note">Whole chains that run themselves with carry-over and progress — ' +
      "or keep building your own chain above.</p>" +
      '<div class="spp-cards spp-cards-all">' + PRESETS.map(cardHtml).join("") + "</div>";
    presetsHost.parentNode.insertBefore(row, presetsHost.nextSibling);
    bindCards(row);
  }
  /* /page/pipelines: all presets + guides in one place. */
  function mountPage() {
    var host = document.getElementById("sppPageCards");
    if (!host || host.getAttribute("data-spp-mounted")) return;
    injectCss();
    host.innerHTML =
      '<section class="spp-hero"><span class="spp-badge">1-CLICK PIPELINES</span>' +
      "<h2>Whole workflows. One tap.</h2>" +
      "<p>Pick a pipeline, choose your file, and every step runs itself with carry-over and progress — " +
      "OCR to CSV, merge to protected PDF, invoice to SQL, résumé to cover letter. No tool-hopping, no uploads.</p>" +
      '<div class="spp-stats"><span>' + PRESETS.length + ' pipelines</span><span>Free forever</span>' +
      "<span>100% on-device</span><span>No sign-up</span><span>AI only with your key</span></div></section>" +
      '<div class="spp-toolbar"><input class="spp-search" type="search" data-spp-search ' +
      'placeholder="Search pipelines — try OCR, GST, résumé, ZIP…" aria-label="Search pipelines">' +
      '<div class="spp-chips" role="group" aria-label="Filter by category">' +
      SPP_CATS.map(function (c, i) {
        return '<button type="button" class="spp-chip" data-spp-chip="' + c + '" aria-pressed="' + (i === 0) + '">' + c + "</button>";
      }).join("") + "</div></div>" +
      '<p class="spp-count" data-spp-count>' + PRESETS.length + " pipelines — tap one to run it</p>" +
      '<h3 class="spp-sec" data-spp-featured-head>Featured</h3>' +
      '<div class="spp-cards spp-cards-all" data-spp-featured>' + PRESETS.slice(0, 6).map(cardHtml).join("") + "</div>" +
      '<h3 class="spp-sec">All pipelines</h3>' +
      '<div class="spp-cards spp-cards-all" data-spp-all>' + PRESETS.map(cardHtml).join("") + "</div>" +
      '<p class="spp-empty" data-spp-empty hidden>No pipeline matches — try another word or category.</p>' +
      '<section class="spp-cta"><h3>Want your own chain?</h3>' +
      "<p>Stack any Stackpile tools into your own reusable workflow — files carry from step to step, " +
      'with progress and downloads at the end.</p><a class="spp-btn" href="/tool/workflow-builder" ' +
      'data-goto-tool="workflow-builder">Open Workflow Builder →</a></section>' +
      '<section class="spp-faq"><h3 class="spp-sec">Questions</h3>' +
      "<details><summary>Are my files uploaded?</summary><p>No. Pipelines run in your browser on this device. " +
      "AI steps run only with your own API key and are disclosed before anything is sent to your provider.</p></details>" +
      "<details><summary>What does 1-click actually do?</summary><p>It chains the tools for you: your file carries " +
      "through every step, you see progress per step, and downloads are staged at the end. Some pipelines pause " +
      "once — for a password or signature — then continue.</p></details>" +
      "<details><summary>Is it really free?</summary><p>Yes — every pipeline is free, with no sign-up and no watermark. " +
      "Optional AI steps use your own provider key, so any provider cost is yours and visible.</p></details>" +
      "<details><summary>Can I build my own pipeline?</summary><p>Yes — the Workflow Builder lets you stack tools " +
      "into a custom chain and run it the same way.</p></details></section>";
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
    chips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        activeCat = chip.getAttribute("data-spp-chip");
        chips.forEach(function (c) { c.setAttribute("aria-pressed", String(c === chip)); });
        applyFilter();
      });
    });
  }
  function init() {
    if (typeof document === "undefined") return;
    mountHome(); mountPage(); decorateDownloads(); mountWorkflow();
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
        mountHome(); mountPage(); decorateDownloads(); mountWorkflow();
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
    chartData: chartData, findPii: findPii, luhnOk: luhnOk,
    runSteps: runSteps, runPreset: runPreset, stepChains: stepChains,
    engines: engines, sppMeta: sppMeta, SPP_CATS: SPP_CATS, cardHtml: cardHtml, openPanel: typeof document !== "undefined" ? openPanel : null
  };
});
