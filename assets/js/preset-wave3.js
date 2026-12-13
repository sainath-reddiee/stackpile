/* Stackpile Batch1 Wave3 preset pipelines — SNIPPET, not yet integrated.
   Six chains, same contract as assets/js/preset-pipelines.js:
   step fns receive previous output {kind,name,blob?,downloads?,note?},
   runSteps(preset, stepFns, input, opts) with onStep/cancelled.
   Engines are injectable for Node tests; defaults wrap globals already
   in the tree (checked 13 Dec 2026):
     - JSZip            assets/vendor/jszip.min.js (global JSZip)
     - PDFLib           assets/vendor/pdf-lib.min.js (global PDFLib)
     - DOCX write       OFFICE.htmlToDocx(html,opts)  (office-core.js:191)
     - PPTX write       OFFICE.mdToSlides(md) + OFFICE.writePptx(model,title)
                        (office-slides.js:224/176; loads vendor pptxgen.min.js
                        global PptxGenJS via OFFICE.load("pptx"))
     - Whisper          StackpileB5Bridge.transcribeAudio(file,{modelId,lang,
                        onProgress,shouldCancel}) -> {segments:[{startSec,
                        endSec,text}],totalSec} (b5-bridges.js:133; needs
                        b5-audio-ai.js + b5-bridges.js loaded, as ai-whisper
                        tool does). Model downloads only on Run.
     - Parquet WRITE    *** NOT in tree *** parquet-viewer is an in-house
                        READER only; no writer global exists. The CSV chain
                        therefore emits typed NDJSON + DDL and labels it a
                        fallback — it never fabricates .parquet bytes. If a
                        writer appears as root.StackpileParquetWrite(rows,
                        types) -> Uint8Array|Blob, it is used automatically.
   Fallbacks are labelled in step notes and in README/fallback files inside
   the ZIP. Nothing leaves the device. No perf tricks. */
(function (root, factory) {
  "use strict";
  var api = factory(root);
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.StackpilePipelinesWave3 = api;
})(typeof self !== "undefined" ? self : typeof globalThis !== "undefined" ? globalThis : this, function (root) {
  "use strict";

  /* ---------------- pure helpers (tested in Node) ---------------- */
  function base(name) { return String(name || "file").replace(/\.[^.]*$/, "") || "file"; }
  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function hashSeed(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rng(seed) { /* mulberry32, deterministic mock data */
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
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
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function rowsToCsv(rows) {
    return rows.map(function (r) { return r.map(csvCell).join(","); }).join("\r\n") + "\r\n";
  }
  function sqlIdent(s) {
    var t = String(s || "col").trim().toLowerCase().replace(/[^a-z0-9_]+/g, "_").replace(/^_+|_+$/g, "");
    if (!t) t = "col";
    if (/^[0-9]/.test(t)) t = "c_" + t;
    return t;
  }

  /* ---- 1. JSON -> schema -> mock -> DDL ---- */
  function jsonType(v) {
    if (v === null) return "null";
    if (Array.isArray(v)) return "array";
    if (typeof v === "number") return Number.isInteger(v) ? "integer" : "number";
    return typeof v; /* string | boolean | object */
  }
  function inferSchema(value, samples) {
    samples = samples || [value];
    var types = [], seen = {};
    samples.forEach(function (v) { var t = jsonType(v); if (!seen[t]) { seen[t] = 1; types.push(t); } });
    if (types.indexOf("integer") >= 0 && types.indexOf("number") >= 0)
      types = types.filter(function (t) { return t !== "integer"; });
    var schema = {};
    schema.type = types.length === 1 ? types[0] : types;
    var objs = samples.filter(function (v) { return v && typeof v === "object" && !Array.isArray(v); });
    if (objs.length) {
      var keys = [], counts = {};
      objs.forEach(function (o) { Object.keys(o).forEach(function (k) {
        if (!(k in counts)) { counts[k] = 0; keys.push(k); } counts[k]++; }); });
      schema.properties = {};
      keys.forEach(function (k) {
        schema.properties[k] = inferSchema(null,
          objs.filter(function (o) { return k in o; }).map(function (o) { return o[k]; }));
      });
      var req = keys.filter(function (k) { return counts[k] === objs.length; });
      if (req.length) schema.required = req;
      schema.additionalProperties = false;
    }
    var arrs = samples.filter(Array.isArray);
    if (arrs.length) {
      var items = [];
      arrs.forEach(function (a) { a.forEach(function (x) { items.push(x); }); });
      schema.items = items.length ? inferSchema(null, items) : {};
    }
    var strs = samples.filter(function (v) { return typeof v === "string"; });
    if (strs.length && strs.every(function (s) { return /^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2})/.test(s); }))
      schema.format = "date-time";
    else if (strs.length && strs.every(function (s) { return /^\d{4}-\d{2}-\d{2}$/.test(s); }))
      schema.format = "date";
    else if (strs.length && strs.every(function (s) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s); }))
      schema.format = "email";
    return schema;
  }
  var WORDS = ["alpha", "bravo", "cedar", "delta", "ember", "falcon", "granite", "harbor",
    "indigo", "juniper", "kepler", "lumen", "maple", "nimbus", "onyx", "prairie"];
  function mockValue(schema, rand, key) {
    var t = Array.isArray(schema.type)
      ? schema.type.filter(function (x) { return x !== "null"; })[0] || "null" : schema.type;
    if (t === "object" || schema.properties) {
      var out = {};
      Object.keys(schema.properties || {}).forEach(function (k) {
        out[k] = mockValue(schema.properties[k], rand, k);
      });
      return out;
    }
    if (t === "array") {
      var n = 1 + Math.floor(rand() * 3), arr = [];
      for (var i = 0; i < n; i++) arr.push(mockValue(schema.items || { type: "string" }, rand, key));
      return arr;
    }
    if (t === "integer") return Math.floor(rand() * 10000);
    if (t === "number") return Math.round(rand() * 100000) / 100;
    if (t === "boolean") return rand() < 0.5;
    if (t === "null") return null;
    if (schema.format === "date-time")
      return "2026-" + pad2(1 + Math.floor(rand() * 12)) + "-" + pad2(1 + Math.floor(rand() * 28)) +
        "T" + pad2(Math.floor(rand() * 24)) + ":" + pad2(Math.floor(rand() * 60)) + ":00Z";
    if (schema.format === "date")
      return "2026-" + pad2(1 + Math.floor(rand() * 12)) + "-" + pad2(1 + Math.floor(rand() * 28));
    if (schema.format === "email")
      return WORDS[Math.floor(rand() * WORDS.length)] + Math.floor(rand() * 100) + "@example.com";
    if (/(^|_)id$/.test(key || "")) return "id_" + Math.floor(rand() * 100000);
    if (/name/.test(key || ""))
      return WORDS[Math.floor(rand() * WORDS.length)].replace(/^./, function (c) { return c.toUpperCase(); }) +
        " " + WORDS[Math.floor(rand() * WORDS.length)].replace(/^./, function (c) { return c.toUpperCase(); });
    return WORDS[Math.floor(rand() * WORDS.length)] + "-" + Math.floor(rand() * 1000);
  }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function mockRows(schema, count, seedText) {
    var rand = rng(hashSeed(seedText || JSON.stringify(schema)));
    var itemSchema = schema.type === "array" && schema.items ? schema.items : schema;
    var rows = [];
    for (var i = 0; i < (count || 20); i++) rows.push(mockValue(itemSchema, rand, ""));
    return rows;
  }
  function ddlType(prop, dialect) {
    var t = Array.isArray(prop.type)
      ? prop.type.filter(function (x) { return x !== "null"; })[0] : prop.type;
    var sf = dialect === "snowflake";
    if (t === "integer") return sf ? "NUMBER(38,0)" : "BIGINT";
    if (t === "number") return sf ? "FLOAT" : "DOUBLE PRECISION";
    if (t === "boolean") return "BOOLEAN";
    if (t === "object" || t === "array") return sf ? "VARIANT" : "JSONB";
    if (prop.format === "date-time") return sf ? "TIMESTAMP_TZ" : "TIMESTAMPTZ";
    if (prop.format === "date") return "DATE";
    return sf ? "VARCHAR" : "TEXT";
  }
  function schemaToDdl(schema, table, dialect) {
    var item = schema.type === "array" && schema.items ? schema.items : schema;
    var props = item.properties || {};
    var req = {};
    (item.required || []).forEach(function (k) { req[k] = 1; });
    var seenIdent = {};
    var cols = Object.keys(props).map(function (k) {
      var ident = sqlIdent(k);
      if (seenIdent[ident]) { var n = 2; while (seenIdent[ident + "_" + n]) n++; ident = ident + "_" + n; }
      seenIdent[ident] = 1;
      return "  " + ident + " " + ddlType(props[k], dialect) + (req[k] ? " NOT NULL" : "");
    });
    if (!cols.length) cols = ["  payload " + ddlType({ type: "object" }, dialect)];
    return "-- " + (dialect === "snowflake" ? "Snowflake" : "PostgreSQL") +
      " DDL inferred from JSON by Stackpile. Review types before use.\n" +
      "CREATE TABLE IF NOT EXISTS " + sqlIdent(table) + " (\n" + cols.join(",\n") + "\n);\n";
  }

  /* ---- 2. CSV DQ profile + typed rows ---- */
  function inferColumnType(values) {
    var seen = values.filter(function (v) { return String(v).trim() !== ""; });
    if (!seen.length) return "string";
    var all = function (re) { return seen.every(function (v) { return re.test(String(v).trim()); }); };
    if (all(/^-?\d+$/)) return "integer";
    if (all(/^-?\d+(\.\d+)?([eE][+-]?\d+)?$/)) return "number";
    if (all(/^(true|false)$/i)) return "boolean";
    if (all(/^\d{4}-\d{2}-\d{2}$/)) return "date";
    if (all(/^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2})?)?/)) return "timestamp";
    return "string";
  }
  function profileRows(rows) {
    if (!rows.length) return { columns: [], rowCount: 0, duplicateRows: 0 };
    var head = rows[0], data = rows.slice(1), seenRow = {}, dupes = 0;
    data.forEach(function (r) {
      var key = r.join("\u0001");
      if (seenRow[key]) dupes++; else seenRow[key] = 1;
    });
    var seenIdent = {};
    var columns = head.map(function (h, i) {
      var vals = data.map(function (r) { return r[i] == null ? "" : String(r[i]); });
      var nulls = vals.filter(function (v) { return v.trim() === ""; }).length;
      var distinct = {};
      vals.forEach(function (v) { if (v.trim() !== "") distinct[v] = 1; });
      var type = inferColumnType(vals);
      var ident = sqlIdent(h);
      if (seenIdent[ident]) { var n = 2; while (seenIdent[ident + "_" + n]) n++; ident = ident + "_" + n; }
      seenIdent[ident] = 1;
      var col = { name: h, ident: ident, type: type, nulls: nulls,
        nullPct: data.length ? Math.round(1000 * nulls / data.length) / 10 : 0,
        distinct: Object.keys(distinct).length };
      if (type === "integer" || type === "number") {
        var nums = vals.filter(function (v) { return v.trim() !== ""; }).map(Number);
        col.min = Math.min.apply(null, nums); col.max = Math.max.apply(null, nums);
      }
      return col;
    });
    return { columns: columns, rowCount: data.length, duplicateRows: dupes };
  }
  function dqReportMd(profile, fileName) {
    var lines = ["# Data-quality report — " + fileName, "",
      "- Data rows: " + profile.rowCount,
      "- Exact duplicate rows: " + profile.duplicateRows,
      "- Columns: " + profile.columns.length, "",
      "| Column | Inferred type | Nulls | Null % | Distinct | Min | Max |",
      "|---|---|---:|---:|---:|---|---|"];
    profile.columns.forEach(function (c) {
      lines.push("| " + c.name + " | " + c.type + " | " + c.nulls + " | " + c.nullPct +
        " | " + c.distinct + " | " + (c.min == null ? "—" : c.min) +
        " | " + (c.max == null ? "—" : c.max) + " |");
    });
    var issues = [];
    profile.columns.forEach(function (c) {
      if (c.nullPct >= 50) issues.push(c.name + " is " + c.nullPct + "% empty — check the source feed.");
      if (c.distinct === 1 && profile.rowCount > 1) issues.push(c.name + " has a single distinct value.");
      if (/_id$|^id$/i.test(c.name) && c.distinct < profile.rowCount - c.nulls)
        issues.push(c.name + " looks like an id but repeats — not unique.");
    });
    if (profile.duplicateRows) issues.push(profile.duplicateRows + " exact duplicate row(s) present.");
    lines.push("", "## Flags", "");
    lines.push(issues.length ? issues.map(function (s) { return "- " + s; }).join("\n")
      : "- No flags raised by these checks (nulls, duplicates, constant/id columns only).");
    lines.push("", "_Profiled on this device by Stackpile. Type inference is heuristic — review before loading._");
    return lines.join("\n") + "\n";
  }
  function typedValue(v, type) {
    var s = String(v == null ? "" : v).trim();
    if (s === "") return null;
    if (type === "integer" || type === "number") return Number(s);
    if (type === "boolean") return /^true$/i.test(s);
    return s;
  }
  function rowsToNdjson(rows, profile) {
    return rows.slice(1).map(function (r) {
      var o = {};
      profile.columns.forEach(function (c, i) { o[c.ident] = typedValue(r[i], c.type); });
      return JSON.stringify(o);
    }).join("\n") + "\n";
  }
  function profileToDdl(profile, table) {
    var map = { integer: "BIGINT", number: "DOUBLE PRECISION", boolean: "BOOLEAN",
      date: "DATE", timestamp: "TIMESTAMPTZ", string: "TEXT" };
    var cols = profile.columns.map(function (c) {
      return "  " + c.ident + " " + map[c.type] + (c.nulls === 0 ? " NOT NULL" : "");
    });
    return "-- PostgreSQL DDL from CSV profile by Stackpile. Review before use.\n" +
      "CREATE TABLE IF NOT EXISTS " + sqlIdent(table) + " (\n" + cols.join(",\n") + "\n);\n";
  }

  /* ---- 3. SQL -> dbt model + tests ---- */
  function parseSelect(sql) {
    var clean = String(sql || "").replace(/--.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "").trim()
      .replace(/;\s*$/, "");
    if (!/^\s*(with\b[\s\S]*?\bselect\b|select\b)/i.test(clean))
      throw new Error("paste a SELECT (or WITH … SELECT) query — this pipeline wraps a query as a dbt model");
    var fromM = /\bfrom\s+([A-Za-z0-9_."`]+)/i.exec(clean);
    var joins = [], jm, joinRe = /\bjoin\s+([A-Za-z0-9_."`]+)/gi;
    while ((jm = joinRe.exec(clean))) joins.push(jm[1].replace(/["`]/g, ""));
    var selM = null, selRe = /\bselect\s+(?:distinct\s+)?([\s\S]*?)\bfrom\b/gi, selHit;
    while ((selHit = selRe.exec(clean))) selM = selHit; /* outer SELECT wins over CTE bodies */
    var cols = [];
    if (selM && !/^\s*\*\s*$/.test(selM[1])) {
      /* split top-level commas only */
      var depth = 0, cur = "", parts = [];
      selM[1].split("").forEach(function (ch) {
        if (ch === "(") depth++; if (ch === ")") depth--;
        if (ch === "," && depth === 0) { parts.push(cur); cur = ""; } else cur += ch;
      });
      if (cur.trim()) parts.push(cur);
      cols = parts.map(function (p) {
        var alias = /\bas\s+["`]?([A-Za-z0-9_]+)["`]?\s*$/i.exec(p.trim());
        if (alias) return sqlIdent(alias[1]);
        var bare = /([A-Za-z0-9_]+)\s*$/.exec(p.trim().replace(/["`]/g, ""));
        return bare ? sqlIdent(bare[1]) : null;
      }).filter(Boolean);
    }
    return { sql: clean, from: fromM ? fromM[1].replace(/["`]/g, "") : null,
      joins: joins, columns: cols, star: !cols.length };
  }
  function dbtModelSql(parsed, modelName) {
    var body = parsed.sql;
    /* Replace literal table refs with source() placeholders, labelled. */
    [parsed.from].concat(parsed.joins).filter(Boolean).forEach(function (t) {
      var bare = t.split(".").pop();
      var re = new RegExp("(\\b(?:from|join)\\s+)" + t.replace(/\./g, "\\.") + "\\b", "i");
      body = body.replace(re, "$1{{ source('raw', '" + sqlIdent(bare) + "') }}");
    });
    return "{{ config(materialized='table') }}\n\n-- dbt model generated by Stackpile from a pasted query.\n" +
      "-- TODO: point source('raw', …) at your real source in sources.yml,\n" +
      "-- or swap to ref() if the input is another model.\n\n" + body + "\n";
  }
  function dbtSchemaYml(parsed, modelName) {
    var lines = ["version: 2", "", "models:", "  - name: " + sqlIdent(modelName),
      "    description: \"Generated by Stackpile — edit descriptions and tests before committing.\""];
    if (parsed.star) {
      lines.push("    # SELECT * detected: column list unknown, so no column tests were generated.",
        "    # List columns explicitly in the query and re-run for suggested tests.");
      return lines.join("\n") + "\n";
    }
    lines.push("    columns:");
    parsed.columns.forEach(function (c) {
      lines.push("      - name: " + c);
      var tests = [];
      if (c === "id" || /_id$/.test(c)) tests.push("unique", "not_null");
      else if (/_at$|_date$|_ts$/.test(c)) tests.push("not_null");
      if (tests.length) {
        lines.push("        tests:  # suggested from the column name — confirm before relying on them");
        tests.forEach(function (t) { lines.push("          - " + t); });
      }
    });
    return lines.join("\n") + "\n";
  }
  function dbtSingularTests(parsed, modelName) {
    var m = sqlIdent(modelName), out = [];
    var idCol = parsed.columns.filter(function (c) { return c === "id" || /_id$/.test(c); })[0];
    if (idCol) out.push({
      name: "assert_" + m + "_no_duplicate_" + idCol + ".sql",
      text: "-- Singular test: fails (returns rows) if " + idCol + " repeats.\n" +
        "select " + idCol + ", count(*) as n\nfrom {{ ref('" + m + "') }}\n" +
        "group by " + idCol + "\nhaving count(*) > 1\n" });
    out.push({
      name: "assert_" + m + "_not_empty.sql",
      text: "-- Singular test: fails if the model is empty.\n" +
        "select 1 as failure\nwhere (select count(*) from {{ ref('" + m + "') }}) = 0\n" });
    return out;
  }

  /* ---- 4/5. notes structure, flashcards, quiz ---- */
  function notesSections(text) {
    var sections = [], cur = { title: "Notes", lines: [] };
    String(text || "").replace(/\r\n?/g, "\n").split("\n").forEach(function (ln) {
      var h = /^(#{1,3})\s+(.+)$/.exec(ln);
      if (h) { if (cur.lines.join("").trim() || sections.length) sections.push(cur);
        cur = { title: h[2].trim(), lines: [] }; }
      else cur.lines.push(ln);
    });
    if (cur.lines.join("").trim() || !sections.length) sections.push(cur);
    return sections.map(function (s) {
      return { title: s.title,
        bullets: s.lines.map(function (l) { return l.replace(/^\s*[-*•]\s+/, "").trim(); })
          .filter(Boolean) };
    }).filter(function (s) { return s.bullets.length || s.title !== "Notes"; });
  }
  function notesToHtml(sections, title) {
    var out = ["<h1>" + esc(title) + "</h1>"];
    sections.forEach(function (s) {
      out.push("<h2>" + esc(s.title) + "</h2>");
      s.bullets.forEach(function (b) { out.push("<p>" + esc(b) + "</p>"); });
    });
    return out.join("\n");
  }
  function notesToMd(sections, title) {
    var out = ["# " + title, ""];
    sections.forEach(function (s) {
      out.push("## " + s.title, "");
      s.bullets.forEach(function (b) { out.push("- " + b); });
      out.push("");
    });
    return out.join("\n");
  }
  /* Extractive cards: "Term: definition", "Term — definition",
     "Term is/are/means …", and heading + first line. Labelled extractive:
     no AI, nothing invented beyond the source text. */
  function extractCards(text) {
    var cards = [], seen = {};
    function add(front, back) {
      front = String(front || "").trim().replace(/\*\*/g, "");
      back = String(back || "").trim();
      if (front.length < 2 || front.length > 80 || back.length < 8) return;
      var key = front.toLowerCase();
      if (seen[key]) return; seen[key] = 1;
      cards.push({ front: front, back: back });
    }
    var sections = notesSections(text);
    sections.forEach(function (s) {
      if (s.title !== "Notes" && s.bullets.length &&
          !/^([^:—–-]{2,60}?)\s*(?::|—|–)\s+.{8,}$/.test(s.bullets[0]))
        add(s.title, s.bullets[0]);
      s.bullets.forEach(function (ln) {
        var m = /^([^:—–-]{2,60}?)\s*(?::|—|–)\s+(.{8,})$/.exec(ln);
        if (m) { add(m[1], m[2]); return; }
        m = /^([A-Z][A-Za-z0-9 ()\/-]{1,50}?)\s+(?:is|are|means|refers to)\s+(.{8,})$/i.exec(ln);
        if (m) add(m[1], m[1] + " — " + m[2]);
      });
    });
    return cards;
  }
  function cardsToTsv(cards) { /* Anki-importable: front<TAB>back, tabs/newlines stripped */
    return cards.map(function (c) {
      return c.front.replace(/[\t\n\r]+/g, " ") + "\t" + c.back.replace(/[\t\n\r]+/g, " ");
    }).join("\n") + "\n";
  }
  function makeQuiz(cards, seedText) {
    var rand = rng(hashSeed(seedText || "quiz"));
    return cards.map(function (c, i) {
      var seenBack = {}; seenBack[c.back] = 1;
      var others = cards.filter(function (_, j) { return j !== i; })
        .map(function (o) { return o.back; })
        .filter(function (b) { if (seenBack[b]) return false; seenBack[b] = 1; return true; });
      /* deterministic shuffle of distractors */
      for (var k = others.length - 1; k > 0; k--) {
        var j = Math.floor(rand() * (k + 1)), tmp = others[k]; others[k] = others[j]; others[j] = tmp;
      }
      var options = others.slice(0, 3).concat([c.back]);
      for (var k2 = options.length - 1; k2 > 0; k2--) {
        var j2 = Math.floor(rand() * (k2 + 1)), t2 = options[k2]; options[k2] = options[j2]; options[j2] = t2;
      }
      return { question: "What is " + c.front + "?", options: options,
        answerIndex: options.indexOf(c.back) };
    }).filter(function (q) { return q.options.length >= 2; });
  }
  function quizToMd(quiz, title) {
    var out = ["# Quiz — " + title, "",
      "_Extractive quiz generated on this device from your notes: questions and",
      "distractors come from the text itself. Check answers before sharing._", ""];
    quiz.forEach(function (q, i) {
      out.push((i + 1) + ". " + q.question);
      q.options.forEach(function (o, j) {
        out.push("   - " + "ABCD"[j] + ". " + o);
      });
      out.push("");
    });
    out.push("## Answer key", "");
    quiz.forEach(function (q, i) { out.push((i + 1) + ". " + "ABCD"[q.answerIndex]); });
    return out.join("\n") + "\n";
  }

  /* ---- 6. SRT / VTT ---- */
  function fmtSrtTime(sec) {
    sec = Math.max(0, Number(sec) || 0);
    var ms = Math.round((sec - Math.floor(sec)) * 1000);
    var s = Math.floor(sec);
    if (ms === 1000) { ms = 0; s++; }
    var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
    return pad2(h) + ":" + pad2(m) + ":" + pad2(ss) + "," +
      (ms < 10 ? "00" : ms < 100 ? "0" : "") + ms;
  }
  function cleanSegments(segments) {
    return (segments || []).map(function (s) {
      return { startSec: Number(s.startSec) || 0,
        endSec: Math.max(Number(s.endSec) || 0, (Number(s.startSec) || 0) + 0.5),
        text: String(s.text || "").trim() };
    }).filter(function (s) { return s.text; })
      .sort(function (a, b) { return a.startSec - b.startSec; });
  }
  function segmentsToSrt(segments) {
    return cleanSegments(segments).map(function (s, i) {
      return (i + 1) + "\n" + fmtSrtTime(s.startSec) + " --> " + fmtSrtTime(s.endSec) +
        "\n" + s.text + "\n";
    }).join("\n");
  }
  function segmentsToVtt(segments) {
    return "WEBVTT\n\n" + cleanSegments(segments).map(function (s) {
      return fmtSrtTime(s.startSec).replace(",", ".") + " --> " +
        fmtSrtTime(s.endSec).replace(",", ".") + "\n" + s.text + "\n";
    }).join("\n");
  }
  function segmentsToText(segments) {
    return cleanSegments(segments).map(function (s) { return s.text; }).join(" ") + "\n";
  }

  /* ---------------- preset definitions ---------------- */
  var PRESETS = [
    { id: "json-schema-mock-ddl", name: "JSON → Schema → Mock → DDL",
      short: "JSON → Schema → Mock data → DDL",
      accept: ".json,application/json", multiple: false,
      blog: "pipeline-json-schema-mock-data-ddl",
      desc: "Infer a JSON Schema from your file, generate deterministic mock rows, and get Postgres + Snowflake DDL — packed in one ZIP, on this device.",
      steps: ["Read JSON", "Infer schema", "Generate mock data", "Build DDL + ZIP"] },
    { id: "csv-dq-parquet-sql", name: "CSV → DQ → Parquet-ready → SQL",
      short: "CSV → DQ profile → Typed data → SQL",
      accept: ".csv,.tsv,text/csv,text/plain", multiple: false,
      blog: "pipeline-csv-dq-profile-parquet-sql",
      desc: "Profile the CSV (nulls, duplicates, inferred types), export typed data and SQL DDL with a DQ report. No Parquet writer is bundled, so typed NDJSON is included and labelled — never fake .parquet bytes.",
      steps: ["Read CSV", "DQ profile", "Typed export", "SQL + ZIP"] },
    { id: "sql-dbt-tests", name: "SQL → dbt model + tests",
      short: "SQL → dbt model → schema.yml tests",
      accept: ".sql,text/plain", multiple: false,
      blog: "pipeline-sql-to-dbt-model-tests",
      desc: "Wrap a SELECT as a dbt model with source() placeholders, a schema.yml with name-suggested tests, and singular tests — ZIP ready to drop into a dbt project.",
      steps: ["Read SQL", "Parse query", "Build dbt model", "Tests + ZIP"] },
    { id: "notes-pdf-docx-slides", name: "Notes → PDF + DOCX + Slides",
      short: "Notes → PDF → DOCX → Slides",
      accept: ".md,.markdown,.txt,text/plain,text/markdown", multiple: false,
      blog: "pipeline-notes-pdf-docx-slides",
      desc: "Turn Markdown/text notes into a PDF, a Word document and a slide deck in one ZIP. Headings become sections and slides; everything runs on this device.",
      steps: ["Read notes", "Structure sections", "PDF + DOCX", "Slides + ZIP"] },
    { id: "lecture-flashcards-quiz", name: "Lecture notes → Flashcards + Quiz",
      short: "Notes → Flashcards → Quiz",
      accept: ".md,.markdown,.txt,text/plain,text/markdown", multiple: false,
      blog: "pipeline-lecture-notes-flashcards-quiz",
      desc: "Extract definitions from your notes into Anki-ready flashcards and a multiple-choice quiz with answer key. Extractive and local — cards come from your text, nothing is invented.",
      steps: ["Read notes", "Extract definitions", "Build flashcards", "Quiz + ZIP"] },
    { id: "audio-transcribe-srt", name: "Audio → Transcript + SRT",
      short: "Audio → Whisper → SRT subtitles",
      accept: "audio/*,.mp3,.wav,.m4a,.ogg,.webm,.flac", multiple: false,
      blog: "pipeline-audio-transcribe-srt-subtitles",
      desc: "Transcribe audio on this device with Whisper (model downloads only when you run it) and download SRT + VTT subtitles and a plain transcript in one ZIP. Audio is never uploaded.",
      steps: ["Load audio", "Transcribe (Whisper, on-device)", "Build subtitles", "ZIP pack"] }
  ];
  function presetById(id) {
    for (var i = 0; i < PRESETS.length; i++) if (PRESETS[i].id === id) return PRESETS[i];
    return null;
  }
  /* Additive mapping for integration into presetsForFile(). */
  function presetsForFileWave3(name, type) {
    var nm = String(name || "").toLowerCase(), tp = String(type || "").toLowerCase();
    if (/\.json$/.test(nm) || tp === "application/json") return ["json-schema-mock-ddl"];
    if (/\.(csv|tsv)$/.test(nm) || tp === "text/csv") return ["csv-dq-parquet-sql"];
    if (/\.sql$/.test(nm)) return ["sql-dbt-tests"];
    if (/\.(md|markdown|txt)$/.test(nm)) return ["notes-pdf-docx-slides", "lecture-flashcards-quiz"];
    if (/^audio\//.test(tp) || /\.(mp3|wav|m4a|ogg|webm|flac)$/.test(nm)) return ["audio-transcribe-srt"];
    return [];
  }

  /* ---------------- runner (same contract as preset-pipelines.js) ---------------- */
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
  async function fileText(file) {
    if (file && typeof file.text === "function") return file.text();
    if (file && file.bytes) return new TextDecoder().decode(file.bytes);
    return new TextDecoder().decode(await file.arrayBuffer());
  }
  /* ZIP pack: JSZip global when present; otherwise honest multi-download
     fallback (files returned individually, note says so). */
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
        note: "ZIP library not loaded — " + files.length + " files offered individually instead" };
    }
    var blob = await make(files);
    return { blob: blob, downloads: [{ name: zipName, blob: blob }], note: "" };
  }
  function textFile(name, text, type) {
    return { name: name, text: text, blob: blobOf(text, type || "text/plain;charset=utf-8") };
  }

  var engines = {
    /* Parquet: no writer in tree today — see header. Hook for future. */
    parquetWrite: async function (rows, profile) {
      if (typeof root.StackpileParquetWrite === "function")
        return root.StackpileParquetWrite(rows, profile);
      return null;
    },
    notesPdf: async function (sections, title) {
      if (!root.PDFLib) return null;
      var PDFLib = root.PDFLib;
      var doc = await PDFLib.PDFDocument.create();
      var font = await doc.embedFont(PDFLib.StandardFonts.Helvetica);
      var bold = await doc.embedFont(PDFLib.StandardFonts.HelveticaBold);
      var page = doc.addPage([595.28, 841.89]), y = 800;
      function line(s, size, f) {
        var t = String(s).replace(/[^\x20-\x7E]/g, "?");
        while (t.length > 95) { draw(t.slice(0, 95), size, f); t = t.slice(95); }
        draw(t, size, f);
      }
      function draw(s, size, f) {
        if (y < 60) { page = doc.addPage([595.28, 841.89]); y = 800; }
        page.drawText(s, { x: 40, y: y, size: size, font: f || font });
        y -= size + 7;
      }
      line(title, 18, bold); y -= 6;
      sections.forEach(function (s) {
        line(s.title, 13, bold);
        s.bullets.forEach(function (b) { line("- " + b, 11); });
        y -= 6;
      });
      return doc.save({ useObjectStreams: true });
    },
    notesDocx: async function (sections, title) {
      try {
        if (typeof root.__ensureBundle === "function") root.__ensureBundle("office");
        if (!root.OFFICE || typeof root.OFFICE.htmlToDocx !== "function") return null;
        var out = await root.OFFICE.htmlToDocx(notesToHtml(sections, title), { title: title });
        return out && out.blob ? out.blob : out; /* tolerate Blob or {blob} */
      } catch (e) { return null; }
    },
    notesPptx: async function (sections, title) {
      try {
        if (typeof root.__ensureBundle === "function") root.__ensureBundle("office");
        if (!root.OFFICE || typeof root.OFFICE.mdToSlides !== "function" ||
            typeof root.OFFICE.writePptx !== "function") return null;
        var model = root.OFFICE.mdToSlides(notesToMd(sections, title));
        var out = await root.OFFICE.writePptx(model, title);
        return out && out.blob ? out.blob : out;
      } catch (e) { return null; }
    },
    transcribe: async function (file, opts) {
      if (!root.StackpileB5Bridge || typeof root.StackpileB5Bridge.transcribeAudio !== "function") {
        /* Load the same bundles the ai-whisper tool loads, on Run only. */
        if (typeof document === "undefined")
          throw new Error("Whisper engine not loaded — open the Audio Transcribe tool once, then re-run");
        for (var i = 0; i < 2; i++) {
          var name = ["b5-audio-ai", "b5-bridges"][i];
          await new Promise(function (res, rej) {
            var sc = document.createElement("script");
            sc.src = "/assets/js/" + name + ".js" + (root.__SPV ? "?v=" + root.__SPV : "");
            sc.onload = res;
            sc.onerror = function () { rej(new Error("the Whisper engine could not download — check your connection and try again")); };
            document.head.appendChild(sc);
          });
        }
      }
      if (!root.StackpileB5Bridge)
        throw new Error("Whisper engine unavailable on this page — reload and try again");
      return root.StackpileB5Bridge.transcribeAudio(file.blob || file, {
        modelId: opts.modelId || "tiny-en", lang: opts.lang || "en",
        onProgress: opts.onNote || function () {},
        shouldCancel: opts.cancelled || function () { return false; }
      });
    }
  };

  /* ---------------- pipeline step chains ---------------- */
  function stepChains(eng) {
    return {
      "json-schema-mock-ddl": [
        async function (inp) {
          if (!inp.files.length) throw new Error("choose a JSON file first");
          var text = await fileText(inp.files[0]), data;
          try { data = JSON.parse(text); }
          catch (e) { throw new Error("that file is not valid JSON: " + e.message); }
          if (!data || typeof data !== "object" || (Array.isArray(data) && !data.length))
            throw new Error("that JSON is a single value or empty — this pipeline needs an object or an array of objects");
          return { kind: "json", name: inp.files[0].name, data: data };
        },
        async function (cur) {
          var samples = Array.isArray(cur.data) ? cur.data : [cur.data];
          var schema = inferSchema(cur.data, Array.isArray(cur.data) ? [cur.data] : samples);
          /* For arrays of objects, infer item schema from all elements. */
          if (Array.isArray(cur.data) && cur.data.length)
            schema = { type: "array", items: inferSchema(null, cur.data) };
          schema.$schema = "https://json-schema.org/draft/2020-12/schema";
          schema.title = base(cur.name);
          var item = schema.items || schema;
          return { kind: "schema", name: cur.name, data: cur.data, schema: schema,
            note: Object.keys(item.properties || {}).length + " field(s) inferred" };
        },
        async function (cur, opts) {
          var count = Math.min(500, Math.max(1, (opts && opts.mockCount) || 20));
          var rows = mockRows(cur.schema, count, cur.name);
          return { kind: "rows", name: cur.name, schema: cur.schema, rows: rows,
            note: count + " deterministic mock row(s) (seeded from the file name)" };
        },
        async function (cur) {
          var stem = base(cur.name);
          var files = [
            textFile(stem + ".schema.json", JSON.stringify(cur.schema, null, 2) + "\n", "application/json"),
            textFile(stem + "-mock.json", JSON.stringify(cur.rows, null, 2) + "\n", "application/json"),
            textFile(stem + "-ddl.sql",
              schemaToDdl(cur.schema, stem, "postgres") + "\n" +
              schemaToDdl(cur.schema, stem, "snowflake"), "text/plain;charset=utf-8"),
            textFile("README.txt",
              "JSON -> Schema -> Mock -> DDL, generated on this device by Stackpile.\n" +
              "Schema is inferred from the sample you provided; mock rows are\n" +
              "deterministic (same file name = same rows) and are NOT real data.\n" +
              "Review DDL types, especially nested objects/arrays (JSONB/VARIANT).\n")
          ];
          var pack = await zipPack(files, stem + "-schema-pack.zip", eng);
          return { kind: "zip", name: stem + "-schema-pack.zip", blob: pack.blob,
            downloads: pack.downloads, note: pack.note };
        }
      ],
      "csv-dq-parquet-sql": [
        async function (inp) {
          if (!inp.files.length) throw new Error("choose a CSV file first");
          var rows = parseCSV(await fileText(inp.files[0]));
          if (rows.length < 2) throw new Error("this CSV needs a header row and at least one data row");
          return { kind: "rows", name: inp.files[0].name, rows: rows,
            note: (rows.length - 1) + " data rows" };
        },
        async function (cur) {
          var profile = profileRows(cur.rows);
          return { kind: "profile", name: cur.name, rows: cur.rows, profile: profile,
            note: profile.columns.length + " columns, " + profile.duplicateRows +
              " duplicate row(s), types inferred" };
        },
        async function (cur) {
          var stem = base(cur.name);
          var pq = await eng.parquetWrite(cur.rows, cur.profile);
          var files, note;
          if (pq) {
            files = [{ name: stem + ".parquet",
              blob: pq instanceof Blob ? pq : blobOf(pq, "application/octet-stream") }];
            note = "Parquet written by the bundled writer";
          } else {
            files = [textFile(stem + "-typed.ndjson", rowsToNdjson(cur.rows, cur.profile),
              "application/x-ndjson")];
            note = "no Parquet writer is bundled — typed NDJSON included instead (labelled fallback, not a .parquet file)";
          }
          return { kind: "typed", name: cur.name, rows: cur.rows, profile: cur.profile,
            files: files, note: note };
        },
        async function (cur) {
          var stem = base(cur.name);
          var files = cur.files.concat([
            textFile(stem + "-dq-report.md", dqReportMd(cur.profile, cur.name), "text/markdown"),
            textFile(stem + "-ddl.sql", profileToDdl(cur.profile, stem), "text/plain;charset=utf-8"),
            textFile("README.txt",
              "CSV -> DQ -> typed export -> SQL, generated on this device by Stackpile.\n" +
              "If this pack contains -typed.ndjson instead of .parquet: Stackpile does\n" +
              "not bundle a Parquet writer yet, so typed NDJSON (one JSON object per\n" +
              "row, types from the DQ profile) is provided rather than fake Parquet\n" +
              "bytes. Load it with your warehouse's JSON loader, or convert with\n" +
              "DuckDB: COPY (SELECT * FROM read_json_auto('file.ndjson')) TO 'out.parquet';\n")
          ]);
          var pack = await zipPack(files, stem + "-dq-pack.zip", eng);
          return { kind: "zip", name: stem + "-dq-pack.zip", blob: pack.blob,
            downloads: pack.downloads, note: pack.note };
        }
      ],
      "sql-dbt-tests": [
        async function (inp) {
          if (!inp.files.length) throw new Error("choose a .sql file first");
          var text = await fileText(inp.files[0]);
          if (!text.trim()) throw new Error("that SQL file is empty");
          return { kind: "sql", name: inp.files[0].name, text: text };
        },
        async function (cur) {
          var parsed = parseSelect(cur.text);
          return { kind: "parsed", name: cur.name, parsed: parsed,
            note: parsed.star ? "SELECT * — no column tests can be suggested"
              : parsed.columns.length + " column(s) from " + (parsed.from || "query") };
        },
        async function (cur) {
          var model = sqlIdent(base(cur.name));
          return { kind: "dbt", name: cur.name, parsed: cur.parsed, model: model,
            modelSql: dbtModelSql(cur.parsed, model),
            note: "model " + model + " with source() placeholders to wire up" };
        },
        async function (cur) {
          var files = [
            textFile("models/" + cur.model + ".sql", cur.modelSql, "text/plain;charset=utf-8"),
            textFile("models/" + cur.model + ".yml",
              dbtSchemaYml(cur.parsed, cur.model), "text/yaml")
          ].concat(dbtSingularTests(cur.parsed, cur.model).map(function (t) {
            return textFile("tests/" + t.name, t.text, "text/plain;charset=utf-8");
          })).concat([textFile("README.txt",
            "SQL -> dbt model + tests, generated on this device by Stackpile.\n" +
            "1. Copy models/ and tests/ into your dbt project.\n" +
            "2. Replace source('raw', …) with your real source or ref().\n" +
            "3. Column tests are SUGGESTED from column names (id -> unique/not_null)\n" +
            "   — confirm each one; a repeating foreign key will fail unique.\n")]);
          var pack = await zipPack(files, cur.model + "-dbt-pack.zip", eng);
          return { kind: "zip", name: cur.model + "-dbt-pack.zip", blob: pack.blob,
            downloads: pack.downloads, note: pack.note };
        }
      ],
      "notes-pdf-docx-slides": [
        async function (inp) {
          if (!inp.files.length) throw new Error("choose a notes file (.md or .txt) first");
          var text = await fileText(inp.files[0]);
          if (!text.trim()) throw new Error("that notes file is empty");
          return { kind: "text", name: inp.files[0].name, text: text };
        },
        async function (cur) {
          var sections = notesSections(cur.text);
          if (!sections.length) throw new Error("no readable sections found in those notes");
          return { kind: "sections", name: cur.name, sections: sections,
            title: base(cur.name).replace(/[-_]+/g, " "),
            note: sections.length + " section(s)" };
        },
        async function (cur) {
          var stem = base(cur.name), files = [], notes = [];
          var pdf = await eng.notesPdf(cur.sections, cur.title);
          if (pdf) files.push({ name: stem + ".pdf", blob: blobOf(pdf, "application/pdf") });
          else { files.push(textFile(stem + ".html",
              "<!doctype html><meta charset=utf-8><title>" + esc(cur.title) + "</title>\n" +
              notesToHtml(cur.sections, cur.title) + "\n", "text/html"));
            notes.push("PDF engine not loaded — HTML included instead (print to PDF)"); }
          var docx = await eng.notesDocx(cur.sections, cur.title);
          if (docx) files.push({ name: stem + ".docx", blob: docx });
          else { files.push(textFile(stem + "-for-word.html",
              "<!doctype html><meta charset=utf-8><title>" + esc(cur.title) + "</title>\n" +
              notesToHtml(cur.sections, cur.title) + "\n", "text/html"));
            notes.push("DOCX engine not loaded — HTML included instead (opens in Word)"); }
          return { kind: "docs", name: cur.name, sections: cur.sections, title: cur.title,
            files: files, note: notes.join("; ") };
        },
        async function (cur) {
          var stem = base(cur.name), files = cur.files.slice(), notes = [];
          var pptx = await eng.notesPptx(cur.sections, cur.title);
          if (pptx) files.push({ name: stem + "-slides.pptx", blob: pptx });
          else { files.push(textFile(stem + "-slides-outline.md",
              notesToMd(cur.sections, cur.title), "text/markdown"));
            notes.push("PPTX engine not loaded — slide outline (.md) included instead"); }
          files.push(textFile("README.txt",
            "Notes -> PDF + DOCX + Slides, generated on this device by Stackpile.\n" +
            "Headings (#, ##) became sections/slides. Any .html or -outline.md file\n" +
            "in this pack is a labelled fallback for an engine that was not loaded\n" +
            "on the page — re-run from the pipelines page for native formats.\n"));
          var pack = await zipPack(files, stem + "-notes-pack.zip", eng);
          return { kind: "zip", name: stem + "-notes-pack.zip", blob: pack.blob,
            downloads: pack.downloads,
            note: [pack.note].concat(notes).filter(Boolean).join("; ") };
        }
      ],
      "lecture-flashcards-quiz": [
        async function (inp) {
          if (!inp.files.length) throw new Error("choose a lecture-notes file (.md or .txt) first");
          var text = await fileText(inp.files[0]);
          if (!text.trim()) throw new Error("that notes file is empty");
          return { kind: "text", name: inp.files[0].name, text: text };
        },
        async function (cur) {
          var cards = extractCards(cur.text);
          if (cards.length < 2)
            throw new Error("found fewer than 2 definitions — use 'Term: definition' lines or headings with a first line under each");
          return { kind: "cards", name: cur.name, cards: cards,
            note: cards.length + " definition(s) extracted from your text (no AI)" };
        },
        async function (cur) {
          var stem = base(cur.name);
          return { kind: "cards", name: cur.name, cards: cur.cards,
            files: [
              textFile(stem + "-flashcards.tsv", cardsToTsv(cur.cards), "text/tab-separated-values"),
              textFile(stem + "-flashcards.csv",
                rowsToCsv([["front", "back"]].concat(cur.cards.map(function (c) {
                  return [c.front, c.back]; }))), "text/csv;charset=utf-8")
            ],
            note: "Anki TSV + CSV ready" };
        },
        async function (cur) {
          var stem = base(cur.name);
          var quiz = makeQuiz(cur.cards, cur.name);
          var files = cur.files.concat([
            textFile(stem + "-quiz.md", quizToMd(quiz, stem), "text/markdown"),
            textFile(stem + "-quiz.json", JSON.stringify(quiz, null, 2) + "\n", "application/json"),
            textFile("README.txt",
              "Lecture notes -> flashcards + quiz, generated on this device by Stackpile.\n" +
              "Extractive only: every card and distractor comes from your notes.\n" +
              "Import the .tsv into Anki (File > Import, tab-separated, front/back).\n" +
              "Check the answer key in the quiz file before sharing it.\n")
          ]);
          var pack = await zipPack(files, stem + "-study-pack.zip", eng);
          return { kind: "zip", name: stem + "-study-pack.zip", blob: pack.blob,
            downloads: pack.downloads,
            note: [pack.note, quiz.length + " quiz question(s)"].filter(Boolean).join("; ") };
        }
      ],
      "audio-transcribe-srt": [
        async function (inp) {
          if (!inp.files.length) throw new Error("choose an audio file first");
          return { kind: "audio", file: inp.files[0], name: inp.files[0].name,
            note: "Whisper model downloads on Run only; audio stays on this device" };
        },
        async function (cur, opts) {
          var r = await eng.transcribe(cur.file, opts || {});
          var segments = cleanSegments(r && r.segments);
          if (!segments.length)
            throw new Error("Whisper heard no speech in that audio — try a clearer recording or a larger model");
          return { kind: "segments", name: cur.name, segments: segments,
            note: segments.length + " segment(s)" +
              (r.totalSec ? " over " + Math.round(r.totalSec) + "s" : "") };
        },
        async function (cur) {
          var stem = base(cur.name);
          return { kind: "subtitles", name: cur.name, segments: cur.segments,
            files: [
              textFile(stem + ".srt", segmentsToSrt(cur.segments), "text/plain;charset=utf-8"),
              textFile(stem + ".vtt", segmentsToVtt(cur.segments), "text/vtt"),
              textFile(stem + "-transcript.txt", segmentsToText(cur.segments), "text/plain;charset=utf-8")
            ],
            note: "SRT + VTT + plain transcript (chunk-level timestamps)" };
        },
        async function (cur) {
          var stem = base(cur.name);
          var files = cur.files.concat([textFile("README.txt",
            "Audio -> transcript + SRT, transcribed on this device by Stackpile (Whisper).\n" +
            "Timestamps are per transcription chunk (about 28s windows), not per word —\n" +
            "fine for captions and search, not frame-exact. Proofread names and numbers;\n" +
            "small models mishear them. Audio was never uploaded.\n")]);
          var pack = await zipPack(files, stem + "-transcript-pack.zip", eng);
          return { kind: "zip", name: stem + "-transcript-pack.zip", blob: pack.blob,
            downloads: pack.downloads, note: pack.note };
        }
      ]
    };
  }
  async function runPreset(id, files, opts, eng) {
    var preset = presetById(id);
    if (!preset) throw new Error("unknown pipeline: " + id);
    var chains = stepChains(eng || engines);
    return runSteps(preset, chains[id], { files: files || [] }, opts || {});
  }

  return {
    PRESETS: PRESETS, presetById: presetById, presetsForFileWave3: presetsForFileWave3,
    parseCSV: parseCSV, rowsToCsv: rowsToCsv,
    inferSchema: inferSchema, mockRows: mockRows, mockValue: mockValue,
    schemaToDdl: schemaToDdl, ddlType: ddlType,
    inferColumnType: inferColumnType, profileRows: profileRows,
    dqReportMd: dqReportMd, rowsToNdjson: rowsToNdjson, profileToDdl: profileToDdl,
    parseSelect: parseSelect, dbtModelSql: dbtModelSql,
    dbtSchemaYml: dbtSchemaYml, dbtSingularTests: dbtSingularTests,
    notesSections: notesSections, notesToHtml: notesToHtml, notesToMd: notesToMd,
    extractCards: extractCards, cardsToTsv: cardsToTsv,
    makeQuiz: makeQuiz, quizToMd: quizToMd,
    fmtSrtTime: fmtSrtTime, cleanSegments: cleanSegments,
    segmentsToSrt: segmentsToSrt, segmentsToVtt: segmentsToVtt,
    segmentsToText: segmentsToText,
    runSteps: runSteps, runPreset: runPreset, stepChains: stepChains,
    engines: engines, zipPack: zipPack
  };
});
