/* Stackpile DE Wave A preset pipelines (13 Dec 2026).
   Six data-engineering chains, same contract as preset-pipelines.js:
   step fns receive previous output {kind,name,blob?,downloads?,note?}.
   Everything runs on this device; no warehouse connection, no upload.
   Generated SQL/YAML/Python is a reviewed-before-use starting pack —
   heuristics are labelled in step notes, reports and README files.
   Engines injectable for Node tests; ZIP via JSZip global when present
   (honest multi-download fallback otherwise), Excel via SheetJS loaded
   on Run only, PDF via PDFLib when present (Markdown always included).
   No perf tricks. */
(function (root, factory) {
  "use strict";
  var api = factory(root);
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.StackpilePipelinesDEWaveA = api;
})(typeof self !== "undefined" ? self : typeof globalThis !== "undefined" ? globalThis : this, function (root) {
  "use strict";

  function base(name) { return String(name || "file").replace(/\.[^.]*$/, "") || "file"; }
  function ident(s, fallback) {
    var t = String(s == null ? "" : s).trim().toLowerCase()
      .replace(/[^a-z0-9_]+/g, "_").replace(/^_+|_+$/g, "");
    if (!t) t = fallback || "col";
    if (/^[0-9]/.test(t)) t = "c_" + t;
    return t;
  }
  function uniqIdents(names) {
    var seen = {};
    return names.map(function (n, i) {
      var t = ident(n, "column_" + (i + 1));
      if (seen[t]) { var k = 2; while (seen[t + "_" + k]) k++; t = t + "_" + k; }
      seen[t] = 1; return t;
    });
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
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function rowsToCsv(rows) {
    return rows.map(function (r) { return r.map(csvCell).join(","); }).join("\r\n") + "\r\n";
  }
  function cleanRows(rows) {
    var stats = { emptyDropped: 0, dupesDropped: 0, headersFixed: 0 };
    if (!rows.length) return { rows: [], stats: stats };
    var width = Math.max.apply(null, rows.map(function (r) { return r.length; }));
    var rawHead = [];
    for (var i = 0; i < width; i++) rawHead.push(String(rows[0][i] == null ? "" : rows[0][i]).trim());
    var head = uniqIdents(rawHead);
    head.forEach(function (h, j) { if (h !== rawHead[j]) stats.headersFixed++; });
    var out = [head], seen = {};
    rows.slice(1).forEach(function (r) {
      var cells = [];
      for (var j = 0; j < width; j++) cells.push(String(r[j] == null ? "" : r[j]).trim());
      if (cells.every(function (c) { return c === ""; })) { stats.emptyDropped++; return; }
      var key = cells.join("\u0001");
      if (seen[key]) { stats.dupesDropped++; return; }
      seen[key] = 1; out.push(cells);
    });
    return { rows: out, stats: stats };
  }
  function inferType(values) {
    var seen = values.map(function (v) { return String(v == null ? "" : v).trim(); })
      .filter(function (v) { return v !== ""; });
    if (!seen.length) return "string";
    var all = function (re) { return seen.every(function (v) { return re.test(v); }); };
    if (all(/^-?\d+$/)) return "integer";
    if (all(/^-?\d+(\.\d+)?([eE][+-]?\d+)?$/)) return "number";
    if (all(/^(true|false)$/i)) return "boolean";
    if (all(/^\d{4}-\d{2}-\d{2}$/)) return "date";
    if (all(/^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2})?)?/)) return "timestamp";
    return "string";
  }
  var SF_TYPE = { integer: "NUMBER(38,0)", number: "FLOAT", boolean: "BOOLEAN",
    date: "DATE", timestamp: "TIMESTAMP_TZ", string: "VARCHAR" };
  function profileRows(rows) {
    if (!rows.length) return { columns: [], rowCount: 0, duplicateRows: 0 };
    var head = rows[0], data = rows.slice(1), seen = {}, dupes = 0;
    data.forEach(function (r) {
      var key = r.join("\u0001");
      if (seen[key]) dupes++; else seen[key] = 1;
    });
    var columns = head.map(function (name, i) {
      var vals = data.map(function (r) { return String(r[i] == null ? "" : r[i]).trim(); });
      var nonNull = vals.filter(function (v) { return v !== ""; });
      var distinct = {};
      nonNull.forEach(function (v) { distinct[v] = 1; });
      var type = inferType(vals);
      var min = null, max = null;
      if (type === "integer" || type === "number") {
        var nums = nonNull.map(Number).filter(function (n) { return !isNaN(n); });
        if (nums.length) { min = Math.min.apply(null, nums); max = Math.max.apply(null, nums); }
      } else if (nonNull.length) {
        var sorted = nonNull.slice().sort();
        min = sorted[0].slice(0, 40); max = sorted[sorted.length - 1].slice(0, 40);
      }
      return { name: name, ident: ident(name), type: type,
        nulls: vals.length - nonNull.length,
        nullPct: vals.length ? Math.round((vals.length - nonNull.length) / vals.length * 1000) / 10 : 0,
        distinct: Object.keys(distinct).length, min: min, max: max,
        sample: nonNull.slice(0, 3) };
    });
    return { columns: columns, rowCount: data.length, duplicateRows: dupes };
  }
  function profileMd(profile, fileName) {
    var lines = ["# Profile — " + fileName, "",
      "- Data rows: " + profile.rowCount,
      "- Exact duplicate rows: " + profile.duplicateRows,
      "- Columns: " + profile.columns.length, "",
      "| Column | Type | Nulls | Null % | Distinct | Min | Max |",
      "|---|---|---:|---:|---:|---|---|"];
    profile.columns.forEach(function (c) {
      lines.push("| " + c.ident + " | " + c.type + " | " + c.nulls + " | " + c.nullPct +
        " | " + c.distinct + " | " + (c.min == null ? "—" : c.min) +
        " | " + (c.max == null ? "—" : c.max) + " |");
    });
    lines.push("", "_Profiled on this device by Stackpile. Types are inferred from the sample — review before loading._");
    return lines.join("\n") + "\n";
  }
  function sodaChecks(profile, table) {
    var lines = ["# SodaCL checks generated by Stackpile from the file profile.",
      "# Thresholds are starting points — tune them to your SLA before gating a load.",
      "checks for " + ident(table) + ":",
      "  - row_count > 0",
      "  - duplicate_count(" + profile.columns.map(function (c) { return c.ident; }).join(", ") + ") = 0"];
    profile.columns.forEach(function (c) {
      if (c.nulls === 0 && profile.rowCount > 0)
        lines.push("  - missing_count(" + c.ident + ") = 0");
      else if (c.nullPct > 0)
        lines.push("  - missing_percent(" + c.ident + ") < " +
          Math.min(100, Math.ceil(c.nullPct + 5)) + "  # observed " + c.nullPct + "% in sample");
      if ((c.ident === "id" || /_id$/.test(c.ident)) && c.distinct === profile.rowCount - c.nulls && profile.rowCount > 1)
        lines.push("  - duplicate_count(" + c.ident + ") = 0");
      if (c.type === "integer" || c.type === "number")
        lines.push("  - min(" + c.ident + ") >= " + c.min + "  # observed range " + c.min + ".." + c.max);
    });
    return lines.join("\n") + "\n";
  }
  function snowflakeLoadSql(profile, table, fileName) {
    var tbl = ident(table);
    var cols = profile.columns.map(function (c) {
      return "  " + c.ident + " " + SF_TYPE[c.type] + (c.nulls === 0 && profile.rowCount ? " NOT NULL" : "");
    });
    return "-- Snowflake load pack generated by Stackpile from " + fileName + ".\n" +
      "-- Review types and NOT NULL (inferred from this sample) before running.\n" +
      "-- Replace the stage path with your stage / internal stage upload.\n\n" +
      "CREATE TABLE IF NOT EXISTS " + tbl + " (\n" + cols.join(",\n") + "\n);\n\n" +
      "CREATE OR REPLACE FILE FORMAT " + tbl + "_csv_format\n" +
      "  TYPE = CSV\n  FIELD_DELIMITER = ','\n  SKIP_HEADER = 1\n" +
      "  FIELD_OPTIONALLY_ENCLOSED_BY = '\"'\n  NULL_IF = ('', 'NULL', 'null')\n" +
      "  EMPTY_FIELD_AS_NULL = TRUE;\n\n" +
      "-- PUT file://<path>/" + tbl + "-cleaned.csv @% " + tbl + " AUTO_COMPRESS = TRUE;  -- SnowSQL only\n" +
      "COPY INTO " + tbl + "\n" +
      "  FROM @% " + tbl + "\n" +
      "  FILE_FORMAT = (FORMAT_NAME = " + tbl + "_csv_format)\n" +
      "  ON_ERROR = 'ABORT_STATEMENT';\n\n" +
      "-- Validate after load:\n" +
      "SELECT COUNT(*) AS row_count FROM " + tbl + ";\n";
  }
  function dbtSourceYml(profile, table) {
    var tbl = ident(table);
    var lines = ["version: 2", "", "sources:",
      "  - name: raw  # TODO: rename to your source system",
      "    schema: raw  # TODO: your landing schema",
      "    tables:",
      "      - name: " + tbl,
      "        description: \"Landed by the Stackpile CSV load pack — edit before committing.\"",
      "        columns:"];
    profile.columns.forEach(function (c) {
      lines.push("          - name: " + c.ident);
      lines.push("            data_type: " + SF_TYPE[c.type].toLowerCase());
      var tests = [];
      if (c.nulls === 0 && profile.rowCount) tests.push("not_null");
      if ((c.ident === "id" || /_id$/.test(c.ident)) &&
          c.distinct === profile.rowCount - c.nulls && profile.rowCount > 1) tests.push("unique");
      if (tests.length) {
        lines.push("            tests:  # suggested from the sample — confirm");
        tests.forEach(function (t) { lines.push("              - " + t); });
      }
    });
    return lines.join("\n") + "\n";
  }

  /* ---- SQL format / lineage (heuristic, string-literal aware enough) ---- */
  function stripSqlComments(sql) {
    return String(sql || "").replace(/--.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "");
  }
  function formatSql(sql) {
    var s = stripSqlComments(sql).trim().replace(/;\s*$/, "");
    /* Protect string literals while reformatting keywords. */
    var literals = [];
    s = s.replace(/'(?:[^']|'')*'/g, function (m) {
      literals.push(m); return "\u0002" + (literals.length - 1) + "\u0003";
    });
    s = s.replace(/\s+/g, " ");
    var clauses = ["with", "select", "from", "where", "group by", "having",
      "order by", "limit", "union all", "union", "left join", "right join",
      "inner join", "full join", "cross join", "join", "on", "qualify", "window"];
    clauses.forEach(function (kw) {
      var re = new RegExp("\\b" + kw.replace(/ /g, "\\s+") + "\\b", "gi");
      s = s.replace(re, "\n" + kw.toUpperCase());
    });
    s = s.replace(/\b(and|or)\b/gi, function (m) { return "\n  " + m.toUpperCase(); });
    s = s.replace(/,\s*/g, ",\n  ");
    s = s.split("\n").map(function (ln) { return ln.trim(); }).filter(Boolean).join("\n");
    s = s.replace(/\u0002(\d+)\u0003/g, function (_, i) { return literals[+i]; });
    return s + ";\n";
  }
  function parseSqlLineage(sql) {
    var clean = stripSqlComments(sql).trim().replace(/;\s*$/, "");
    if (!/^\s*(with\b[\s\S]*?\bselect\b|select\b)/i.test(clean))
      throw new Error("this pipeline wraps a SELECT (or WITH … SELECT) query — paste that as the .sql file");
    var ctes = [], cm, cteRe = /(?:\bwith\b|,)\s+([A-Za-z0-9_]+)\s+as\s*\(/gi;
    while ((cm = cteRe.exec(clean))) ctes.push(cm[1].toLowerCase());
    var tables = [], tm, tblRe = /\b(?:from|join)\s+([A-Za-z0-9_.\"`]+)/gi;
    while ((tm = tblRe.exec(clean))) {
      var t = tm[1].replace(/["`]/g, "");
      if (ctes.indexOf(t.split(".").pop().toLowerCase()) < 0 &&
          tables.indexOf(t) < 0) tables.push(t);
    }
    var selM = null, selRe = /\bselect\s+(?:distinct\s+)?([\s\S]*?)\bfrom\b/gi, hit;
    while ((hit = selRe.exec(clean))) selM = hit;
    var cols = [];
    if (selM && !/^\s*\*\s*$/.test(selM[1])) {
      var depth = 0, cur = "", parts = [];
      selM[1].split("").forEach(function (ch) {
        if (ch === "(") depth++; if (ch === ")") depth--;
        if (ch === "," && depth === 0) { parts.push(cur); cur = ""; } else cur += ch;
      });
      if (cur.trim()) parts.push(cur);
      cols = parts.map(function (p) {
        var alias = /\bas\s+["`]?([A-Za-z0-9_]+)["`]?\s*$/i.exec(p.trim());
        if (alias) return ident(alias[1]);
        var bare = /([A-Za-z0-9_]+)\s*$/.exec(p.trim().replace(/["`]/g, ""));
        return bare ? ident(bare[1]) : null;
      }).filter(Boolean);
    }
    var functions = [], fm, fnRe = /\b([A-Za-z_][A-Za-z0-9_]*)\s*\(/g;
    var notFn = { select: 1, from: 1, where: 1, case: 1, when: 1, in: 1, exists: 1, as: 1, on: 1, and: 1, or: 1, not: 1, between: 1 };
    while ((fm = fnRe.exec(clean))) {
      var fn = fm[1].toLowerCase();
      if (!notFn[fn] && functions.indexOf(fn) < 0) functions.push(fn);
    }
    return { sql: clean, tables: tables, ctes: ctes, columns: cols,
      star: !cols.length, functions: functions,
      hasWhere: /\bwhere\b/i.test(clean), hasGroupBy: /\bgroup\s+by\b/i.test(clean),
      hasJoin: /\bjoin\b/i.test(clean) };
  }
  function lineageMd(parsed, modelName) {
    var lines = ["# Lineage & impact — " + modelName, "",
      "## Upstream (read by this query)", ""];
    if (parsed.tables.length)
      parsed.tables.forEach(function (t) { lines.push("- `" + t + "` → becomes `{{ source('raw', '" +
        ident(t.split(".").pop()) + "') }}` in the dbt model (TODO: confirm source vs ref)"); });
    else lines.push("- No FROM/JOIN tables found — check the query.");
    if (parsed.ctes.length) lines.push("", "CTEs (internal): " + parsed.ctes.join(", "));
    lines.push("", "## Output columns", "",
      parsed.star ? "SELECT * — column list unknown; list columns explicitly for tests and impact analysis."
        : parsed.columns.map(function (c) { return "- `" + c + "`"; }).join("\n"),
      "", "## Downstream impact (fill in before changing this model)", "",
      "- Models/dashboards reading `" + modelName + "`: _unknown from one SQL file — check dbt docs / manifest (run the dbt manifest pipeline)._",
      "- Column removals/renames above are breaking for any downstream reader.",
      "- Functions used: " + (parsed.functions.join(", ") || "none detected"),
      "- Filters: " + (parsed.hasWhere ? "WHERE present" : "no WHERE — full scan, check cost"),
      "- Aggregation: " + (parsed.hasGroupBy ? "GROUP BY present" : "none"),
      "", "_Heuristic parse on this device — verify against your warehouse lineage._");
    return lines.join("\n") + "\n";
  }
  function dbtModelFromSql(parsed, modelName) {
    var body = parsed.sql;
    parsed.tables.forEach(function (t) {
      var re = new RegExp("(\\b(?:from|join)\\s+)" +
        t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "i");
      body = body.replace(re, "$1{{ source('raw', '" + ident(t.split(".").pop()) + "') }}");
    });
    return "{{ config(materialized='table') }}\n\n" +
      "-- dbt model generated by Stackpile. TODO: point source('raw', …)\n" +
      "-- at your real source, or swap to ref() for model inputs.\n\n" + body + "\n";
  }
  function dbtSchemaFromSql(parsed, modelName) {
    var lines = ["version: 2", "", "models:", "  - name: " + ident(modelName),
      "    description: \"Generated by Stackpile — edit descriptions and tests before committing.\""];
    if (parsed.star) {
      lines.push("    # SELECT * detected: no column tests generated.",
        "    # List columns explicitly and re-run.");
      return lines.join("\n") + "\n";
    }
    lines.push("    columns:");
    parsed.columns.forEach(function (c) {
      lines.push("      - name: " + c);
      var tests = [];
      if (c === "id" || /_id$/.test(c)) tests.push("unique", "not_null");
      else if (/_at$|_date$|_ts$/.test(c)) tests.push("not_null");
      if (tests.length) {
        lines.push("        tests:  # suggested from the column name — confirm");
        tests.forEach(function (t) { lines.push("          - " + t); });
      }
    });
    return lines.join("\n") + "\n";
  }

  /* ---- dbt manifest ---- */
  function parseManifest(text) {
    var data;
    try { data = JSON.parse(text); }
    catch (e) { throw new Error("that file is not valid JSON — export target/manifest.json from a dbt run"); }
    if (!data || typeof data !== "object" || !data.nodes)
      throw new Error("no \"nodes\" in this JSON — this pipeline needs a dbt manifest.json (target/manifest.json)");
    var nodes = data.nodes, sources = data.sources || {};
    var models = [], tests = [], seeds = [], snapshots = [], other = 0;
    Object.keys(nodes).forEach(function (id) {
      var n = nodes[id] || {};
      var entry = { id: id, name: n.name || id.split(".").pop(),
        resourceType: n.resource_type || "unknown",
        dependsOn: (n.depends_on && n.depends_on.nodes) || [],
        columns: Object.keys(n.columns || {}),
        materialized: (n.config && n.config.materialized) || "",
        path: n.original_file_path || n.path || "" };
      if (entry.resourceType === "model") models.push(entry);
      else if (entry.resourceType === "test") tests.push(entry);
      else if (entry.resourceType === "seed") seeds.push(entry);
      else if (entry.resourceType === "snapshot") snapshots.push(entry);
      else other++;
    });
    if (!models.length) throw new Error("manifest parsed but contains no models — run dbt compile/parse first");
    /* downstream map */
    var downstream = {};
    models.concat(tests, seeds, snapshots).forEach(function (n) {
      n.dependsOn.forEach(function (d) {
        if (!downstream[d]) downstream[d] = [];
        downstream[d].push(n.id);
      });
    });
    function reach(startId, map, guard) {
      var seen = {}, stack = (map[startId] || []).slice();
      while (stack.length && Object.keys(seen).length < (guard || 5000)) {
        var cur = stack.pop();
        if (seen[cur]) continue;
        seen[cur] = 1;
        (map[cur] || []).forEach(function (x) { if (!seen[x]) stack.push(x); });
      }
      return Object.keys(seen);
    }
    var upstreamMap = {};
    models.forEach(function (m) { upstreamMap[m.id] = m.dependsOn; });
    var testsByModel = {};
    tests.forEach(function (t) {
      t.dependsOn.forEach(function (d) {
        if (!testsByModel[d]) testsByModel[d] = [];
        testsByModel[d].push(t.name);
      });
    });
    models.forEach(function (m) {
      m.downstreamAll = reach(m.id, downstream);
      m.downstreamModels = m.downstreamAll.filter(function (id) {
        return nodes[id] && nodes[id].resource_type === "model";
      });
      m.upstreamAll = reach(m.id, upstreamMap);
      m.tests = testsByModel[m.id] || [];
    });
    var sourceList = Object.keys(sources).map(function (id) {
      var s = sources[id] || {};
      return { id: id, name: (s.source_name ? s.source_name + "." : "") + (s.name || id.split(".").pop()) };
    });
    return { models: models, tests: tests, seeds: seeds, snapshots: snapshots,
      sources: sourceList, other: other,
      project: (data.metadata && data.metadata.project_name) || "",
      dbtVersion: (data.metadata && data.metadata.dbt_version) || "" };
  }
  function manifestImpactMd(mf) {
    var byImpact = mf.models.slice().sort(function (a, b) {
      return b.downstreamModels.length - a.downstreamModels.length;
    });
    var orphans = mf.models.filter(function (m) { return !m.downstreamAll.length; });
    var untested = mf.models.filter(function (m) { return !m.tests.length; });
    var lines = ["# dbt impact report" + (mf.project ? " — " + mf.project : ""), "",
      "- Models: " + mf.models.length + " · Tests: " + mf.tests.length +
        " · Sources: " + mf.sources.length + " · Seeds: " + mf.seeds.length +
        " · Snapshots: " + mf.snapshots.length,
      mf.dbtVersion ? "- dbt version in manifest: " + mf.dbtVersion : "",
      "", "## Highest blast radius (most downstream models)", "",
      "| Model | Downstream models | Direct tests | Materialized |",
      "|---|---:|---:|---|"];
    byImpact.slice(0, 20).forEach(function (m) {
      lines.push("| " + m.name + " | " + m.downstreamModels.length + " | " +
        m.tests.length + " | " + (m.materialized || "—") + " |");
    });
    lines.push("", "## Change checklist", "",
      "- Touching a top-blast-radius model? Run `dbt build --select " +
        (byImpact[0] ? byImpact[0].name + "+" : "model+") + "` and notify downstream owners.",
      "- Models with no downstream in this manifest (" + orphans.length + "): " +
        (orphans.slice(0, 15).map(function (m) { return m.name; }).join(", ") || "none") +
        (orphans.length > 15 ? " …" : "") +
        " — leaf marts or dead models; dashboards outside dbt are invisible here.",
      "- Models with no tests (" + untested.length + "): " +
        (untested.slice(0, 15).map(function (m) { return m.name; }).join(", ") || "none") +
        (untested.length > 15 ? " …" : ""),
      "", "_Computed on this device from manifest.json depends_on edges. Exposures/dashboards not in the manifest are not counted._");
    return lines.filter(function (l) { return l !== ""; }).join("\n") + "\n";
  }
  function manifestLineageMd(mf) {
    var lines = ["# dbt lineage" + (mf.project ? " — " + mf.project : ""), "",
      "## Sources (" + mf.sources.length + ")", ""];
    mf.sources.forEach(function (s) { lines.push("- `" + s.name + "`"); });
    if (!mf.sources.length) lines.push("- none declared");
    lines.push("", "## Models (" + mf.models.length + ")", "");
    mf.models.slice().sort(function (a, b) { return a.name.localeCompare(b.name); })
      .forEach(function (m) {
        var ups = m.dependsOn.map(function (d) { return d.split(".").pop(); });
        lines.push("- **" + m.name + "**" + (m.materialized ? " (" + m.materialized + ")" : "") +
          " ← " + (ups.join(", ") || "no upstream") +
          " · downstream models: " + m.downstreamModels.length +
          " · tests: " + m.tests.length +
          (m.columns.length ? " · columns documented: " + m.columns.length : ""));
      });
    return lines.join("\n") + "\n";
  }

  /* ---- Snowflake ACCOUNT_USAGE ---- */
  function rowsToObjects(rows) {
    if (!rows.length) return [];
    var head = rows[0].map(function (h) { return String(h).trim().toUpperCase(); });
    return rows.slice(1).map(function (r) {
      var o = {};
      head.forEach(function (h, i) { o[h] = r[i] == null ? "" : String(r[i]).trim(); });
      return o;
    });
  }
  function analyseAccountUsage(rows) {
    var objs = rowsToObjects(rows);
    if (!objs.length) throw new Error("no data rows in this export");
    var keys = Object.keys(objs[0]);
    var has = function (k) { return keys.indexOf(k) >= 0; };
    var kind = has("CREDITS_USED") ? "metering"
      : (has("QUERY_ID") || has("EXECUTION_TIME") || has("TOTAL_ELAPSED_TIME")) ? "query" : null;
    if (!kind)
      throw new Error("unrecognised export — expected WAREHOUSE_METERING_HISTORY (CREDITS_USED…) or QUERY_HISTORY (QUERY_ID, WAREHOUSE_NAME, EXECUTION_TIME…) columns; found: " +
        keys.slice(0, 8).join(", "));
    function num(v) { var n = parseFloat(String(v).replace(/,/g, "")); return isNaN(n) ? 0 : n; }
    function groupSum(field, valueFn) {
      var map = {};
      objs.forEach(function (o) {
        var k = o[field] || "(blank)";
        map[k] = (map[k] || 0) + valueFn(o);
      });
      return Object.keys(map).map(function (k) { return { key: k, value: Math.round(map[k] * 100) / 100 }; })
        .sort(function (a, b) { return b.value - a.value; });
    }
    var result = { kind: kind, rowCount: objs.length, flags: [] };
    if (kind === "metering") {
      result.totalCredits = Math.round(objs.reduce(function (s, o) { return s + num(o.CREDITS_USED); }, 0) * 100) / 100;
      result.computeCredits = Math.round(objs.reduce(function (s, o) { return s + num(o.CREDITS_USED_COMPUTE); }, 0) * 100) / 100;
      result.cloudCredits = Math.round(objs.reduce(function (s, o) { return s + num(o.CREDITS_USED_CLOUD_SERVICES); }, 0) * 100) / 100;
      result.byWarehouse = groupSum("WAREHOUSE_NAME", function (o) { return num(o.CREDITS_USED); });
      result.byDay = groupSum("START_TIME", function (o) { return num(o.CREDITS_USED); })
        .map(function (d) { return { key: String(d.key).slice(0, 10), value: d.value }; });
      /* merge same-day slices */
      var dayMap = {};
      result.byDay.forEach(function (d) { dayMap[d.key] = (dayMap[d.key] || 0) + d.value; });
      result.byDay = Object.keys(dayMap).sort().map(function (k) {
        return { key: k, value: Math.round(dayMap[k] * 100) / 100 };
      });
      if (result.totalCredits > 0 && result.cloudCredits / result.totalCredits > 0.1)
        result.flags.push("Cloud-services credits are " +
          Math.round(result.cloudCredits / result.totalCredits * 100) +
          "% of total — above Snowflake's daily 10% allowance pattern; check metadata-heavy / many-small-query workloads.");
      if (result.byWarehouse.length && result.totalCredits > 0 &&
          result.byWarehouse[0].value / result.totalCredits > 0.7 && result.byWarehouse.length > 1)
        result.flags.push(result.byWarehouse[0].key + " is " +
          Math.round(result.byWarehouse[0].value / result.totalCredits * 100) +
          "% of all credits — size/auto-suspend review there moves the bill most.");
      result.flags.push("Idle check needs QUERY_HISTORY too: metering alone cannot prove a warehouse sat idle. " +
        "Re-run with a QUERY_HISTORY export, or check AUTO_SUSPEND on the top warehouse above.");
    } else {
      result.byWarehouse = groupSum("WAREHOUSE_NAME", function () { return 1; });
      result.byUser = groupSum("USER_NAME", function () { return 1; });
      result.execMs = objs.reduce(function (s, o) { return s + num(o.EXECUTION_TIME); }, 0);
      result.queuedMs = objs.reduce(function (s, o) {
        return s + num(o.QUEUED_OVERLOAD_TIME) + num(o.QUEUED_PROVISIONING_TIME);
      }, 0);
      result.failed = objs.filter(function (o) {
        return /fail/i.test(o.EXECUTION_STATUS || "");
      }).length;
      result.longest = objs.slice().sort(function (a, b) {
        return num(b.TOTAL_ELAPSED_TIME || b.EXECUTION_TIME) - num(a.TOTAL_ELAPSED_TIME || a.EXECUTION_TIME);
      }).slice(0, 10).map(function (o) {
        return { queryId: o.QUERY_ID || "", warehouse: o.WAREHOUSE_NAME || "",
          user: o.USER_NAME || "", size: o.WAREHOUSE_SIZE || "",
          elapsedSec: Math.round(num(o.TOTAL_ELAPSED_TIME || o.EXECUTION_TIME) / 100) / 10,
          text: String(o.QUERY_TEXT || "").replace(/\s+/g, " ").slice(0, 120) };
      });
      if (result.execMs > 0 && result.queuedMs / result.execMs > 0.2)
        result.flags.push("Queued time is " + Math.round(result.queuedMs / result.execMs * 100) +
          "% of execution time — consider multi-cluster or a dedicated warehouse for the queued workload (cost trade-off, not free).");
      if (result.failed) result.flags.push(result.failed + " failed quer" +
        (result.failed === 1 ? "y" : "ies") + " in the export — failed queries still burn warehouse time.");
      var bigSmall = objs.filter(function (o) {
        return /large/i.test(o.WAREHOUSE_SIZE || "") && num(o.EXECUTION_TIME) > 0 &&
          num(o.EXECUTION_TIME) < 5000;
      }).length;
      if (bigSmall) result.flags.push(bigSmall + " sub-5-second queries ran on a Large+ warehouse — " +
        "oversize candidate: route small queries to a smaller warehouse and compare.");
    }
    return result;
  }
  function costReportMd(a, fileName) {
    var lines = ["# Snowflake cost report — " + fileName, "",
      "- Export type: " + (a.kind === "metering" ? "WAREHOUSE_METERING_HISTORY" : "QUERY_HISTORY"),
      "- Rows analysed: " + a.rowCount, ""];
    if (a.kind === "metering") {
      lines.push("## Credits (exact from the export)", "",
        "- Total: **" + a.totalCredits + " credits**",
        "- Compute: " + a.computeCredits + " · Cloud services: " + a.cloudCredits,
        "- Money: multiply credits by YOUR edition/region credit price " +
          "(not assumed here). At an illustrative $3.00/credit this period is $" +
          Math.round(a.totalCredits * 300) / 100 + " — replace $3.00 with your rate.",
        "", "## By warehouse", "", "| Warehouse | Credits | Share |", "|---|---:|---:|");
      a.byWarehouse.forEach(function (w) {
        lines.push("| " + w.key + " | " + w.value + " | " +
          (a.totalCredits ? Math.round(w.value / a.totalCredits * 100) : 0) + "% |");
      });
      lines.push("", "## By day", "", "| Day | Credits |", "|---|---:|");
      a.byDay.forEach(function (d) { lines.push("| " + d.key + " | " + d.value + " |"); });
    } else {
      lines.push("## Queries", "",
        "- Execution time total: " + Math.round(a.execMs / 1000) + "s · Queued: " +
          Math.round(a.queuedMs / 1000) + "s · Failed: " + a.failed,
        "- Credits are NOT in QUERY_HISTORY — use WAREHOUSE_METERING_HISTORY for exact credits; timings here are for waste-finding.",
        "", "## By warehouse (query count)", "", "| Warehouse | Queries |", "|---|---:|");
      a.byWarehouse.forEach(function (w) { lines.push("| " + w.key + " | " + w.value + " |"); });
      lines.push("", "## By user (query count)", "", "| User | Queries |", "|---|---:|");
      a.byUser.slice(0, 15).forEach(function (u) { lines.push("| " + u.key + " | " + u.value + " |"); });
      lines.push("", "## Longest queries", "",
        "| Elapsed s | Warehouse | Size | User | Query (truncated) |", "|---:|---|---|---|---|");
      a.longest.forEach(function (q) {
        lines.push("| " + q.elapsedSec + " | " + q.warehouse + " | " + q.size + " | " +
          q.user + " | " + q.text.replace(/\|/g, "\\|") + " |");
      });
    }
    lines.push("", "## Savings flags (heuristics — verify before changing anything)", "");
    a.flags.forEach(function (f) { lines.push("- " + f); });
    lines.push("", "_Analysed on this device by Stackpile. No Snowflake connection was made._");
    return lines.join("\n") + "\n";
  }

  /* ---- Medallion ---- */
  function parseSourceSchema(text, fileName) {
    var t = String(text || "").trim();
    if (!t) throw new Error("empty file — give a CSV with a header row, or a CREATE TABLE DDL");
    if (/create\s+table/i.test(t)) {
      var nameM = /create\s+table\s+(?:if\s+not\s+exists\s+)?([A-Za-z0-9_.\"`]+)/i.exec(t);
      var bodyM = /\(([\s\S]*)\)\s*;?\s*$/.exec(t);
      if (!bodyM) throw new Error("could not read the column list from that DDL");
      var cols = [];
      bodyM[1].split(/,(?![^()]*\))/).forEach(function (part) {
        var p = part.trim();
        if (!p || /^(primary|foreign|unique|constraint|check|key)\b/i.test(p)) return;
        var m = /^["`]?([A-Za-z0-9_]+)["`]?\s+([A-Za-z0-9_]+(?:\s*\([^)]*\))?)/.exec(p);
        if (m) cols.push({ name: ident(m[1]), rawType: m[2].toUpperCase(),
          type: /int|number|decimal|numeric/.test(m[2].toLowerCase()) ? "integer"
            : /float|double|real/.test(m[2].toLowerCase()) ? "number"
            : /bool/.test(m[2].toLowerCase()) ? "boolean"
            : /timestamp|datetime/.test(m[2].toLowerCase()) ? "timestamp"
            : /^date/.test(m[2].toLowerCase()) ? "date" : "string",
          nulls: /not\s+null/i.test(p) ? 0 : 1 });
      });
      if (!cols.length) throw new Error("no columns parsed from that DDL");
      return { table: ident(nameM ? nameM[1].split(".").pop().replace(/["`]/g, "") : base(fileName)),
        columns: cols, fromDdl: true };
    }
    var rows = parseCSV(t);
    if (rows.length < 1 || !rows[0].length)
      throw new Error("could not read a header row — give a CSV or a CREATE TABLE DDL");
    var cleaned = cleanRows(rows.length > 1 ? rows : [rows[0], rows[0].map(function () { return ""; })]);
    var profile = profileRows(cleaned.rows);
    return { table: ident(base(fileName)), columns: profile.columns.map(function (c) {
      return { name: c.ident, type: c.type, nulls: c.nulls, distinct: c.distinct };
    }), rowCount: profile.rowCount, fromDdl: false };
  }
  function medallionPack(schema) {
    var tbl = schema.table;
    var cols = schema.columns;
    var idCol = null;
    cols.forEach(function (c) { if (!idCol && (c.name === "id" || /_id$/.test(c.name))) idCol = c.name; });
    var bronzeCols = cols.map(function (c) { return "  " + c.name + " VARCHAR"; }).join(",\n");
    var silverCols = cols.map(function (c) {
      return "  " + c.name + " " + SF_TYPE[c.type] + (c.nulls === 0 ? " NOT NULL" : "");
    }).join(",\n");
    var casts = cols.map(function (c) {
      if (c.type === "string") return "  TRIM(" + c.name + ") AS " + c.name;
      if (c.type === "integer") return "  TRY_TO_NUMBER(" + c.name + ") AS " + c.name;
      if (c.type === "number") return "  TRY_TO_DOUBLE(" + c.name + ") AS " + c.name;
      if (c.type === "boolean") return "  TRY_TO_BOOLEAN(" + c.name + ") AS " + c.name;
      if (c.type === "date") return "  TRY_TO_DATE(" + c.name + ") AS " + c.name;
      return "  TRY_TO_TIMESTAMP_TZ(" + c.name + ") AS " + c.name;
    }).join(",\n");
    var ddl = "-- Medallion DDL generated by Stackpile for " + tbl + ".\n" +
      "-- Bronze keeps raw text; silver casts with TRY_TO_* (bad values become NULL —\n" +
      "-- count them before trusting silver); gold is a starting aggregate, edit freely.\n\n" +
      "CREATE SCHEMA IF NOT EXISTS bronze;\nCREATE SCHEMA IF NOT EXISTS silver;\nCREATE SCHEMA IF NOT EXISTS gold;\n\n" +
      "CREATE TABLE IF NOT EXISTS bronze." + tbl + " (\n" + bronzeCols +
      ",\n  _loaded_at TIMESTAMP_TZ DEFAULT CURRENT_TIMESTAMP(),\n  _source_file VARCHAR\n);\n\n" +
      "CREATE TABLE IF NOT EXISTS silver." + tbl + " (\n" + silverCols +
      ",\n  _loaded_at TIMESTAMP_TZ\n);\n\n" +
      "INSERT INTO silver." + tbl + "\nSELECT\n" + casts + ",\n  _loaded_at\n" +
      "FROM bronze." + tbl + "\n" +
      (idCol ? "QUALIFY ROW_NUMBER() OVER (PARTITION BY " + idCol +
        " ORDER BY _loaded_at DESC) = 1;  -- latest row per " + idCol + "\n"
        : "-- TODO: add a dedupe key (no *_id column detected)\n;\n") +
      "\nCREATE TABLE IF NOT EXISTS gold." + tbl + "_daily AS\n" +
      "SELECT DATE(_loaded_at) AS load_date, COUNT(*) AS row_count\n" +
      "FROM silver." + tbl + "\nGROUP BY 1;\n";
    var dbtBronze = "{{ config(materialized='view') }}\n\n-- Bronze: raw landing, no transforms.\n" +
      "SELECT * FROM {{ source('raw', '" + tbl + "') }}\n";
    var dbtSilver = "{{ config(materialized='table') }}\n\n-- Silver: typed + deduped" +
      (idCol ? " on " + idCol : "") + ".\nSELECT\n" + casts + ",\n  _loaded_at\n" +
      "FROM {{ ref('bronze_" + tbl + "') }}\n" +
      (idCol ? "QUALIFY ROW_NUMBER() OVER (PARTITION BY " + idCol +
        " ORDER BY _loaded_at DESC) = 1\n" : "-- TODO: dedupe key\n");
    var dbtGold = "{{ config(materialized='table') }}\n\n-- Gold: starting aggregate — replace with your business grain.\n" +
      "SELECT DATE(_loaded_at) AS load_date, COUNT(*) AS row_count\n" +
      "FROM {{ ref('silver_" + tbl + "') }}\nGROUP BY 1\n";
    var profileLike = { columns: cols.map(function (c) {
        return { ident: c.name, type: c.type, nulls: c.nulls,
          nullPct: 0, distinct: c.distinct || 0, min: null, max: null };
      }), rowCount: schema.rowCount || 0 };
    var soda = "# SodaCL checks for the silver layer (generated by Stackpile).\n" +
      "checks for silver_" + tbl + ":\n  - row_count > 0\n" +
      cols.filter(function (c) { return c.nulls === 0; })
        .map(function (c) { return "  - missing_count(" + c.name + ") = 0"; }).join("\n") +
      (idCol ? "\n  - duplicate_count(" + idCol + ") = 0" : "") + "\n";
    return { ddl: ddl, dbtBronze: dbtBronze, dbtSilver: dbtSilver, dbtGold: dbtGold,
      soda: soda, idCol: idCol, profileLike: profileLike };
  }

  /* ---- Airflow ---- */
  function explainCron(expr) {
    var e = String(expr || "").trim();
    var presets = { "@once": "once, manually / on creation", "@hourly": "every hour at minute 0",
      "@daily": "every day at midnight", "@midnight": "every day at midnight",
      "@weekly": "every Sunday at midnight", "@monthly": "midnight on the 1st of each month",
      "@quarterly": "midnight on the 1st of Jan/Apr/Jul/Oct", "@yearly": "midnight on 1 January",
      "@annually": "midnight on 1 January", "@continuous": "as soon as the previous run finishes",
      "none": "never on a schedule (manual / triggered only)", "null": "never on a schedule (manual / triggered only)" };
    if (presets[e.toLowerCase()]) return presets[e.toLowerCase()] + " (" + e + ")";
    var parts = e.split(/\s+/);
    if (parts.length !== 5)
      return "could not explain \"" + e + "\" — expected a 5-field cron or an @preset; verify with the cron-airflow tool";
    var names = ["minute", "hour", "day-of-month", "month", "day-of-week"];
    var bits = parts.map(function (p, i) {
      if (p === "*") return "every " + names[i];
      if (/^\*\/(\d+)$/.test(p)) return "every " + p.slice(2) + " " + names[i] + "s";
      return names[i] + " = " + p;
    });
    var when = "";
    if (/^\d+$/.test(parts[0]) && /^\d+$/.test(parts[1]))
      when = " — i.e. at " + ("0" + parts[1]).slice(-2) + ":" + ("0" + parts[0]).slice(-2) +
        " (DAG timezone, UTC unless set)";
    return bits.join(", ") + when + ". Note Airflow schedules at the END of the interval: " +
      "a @daily DAG for Monday runs after Monday ends, with logical date Monday 00:00.";
  }
  function analyseDag(code) {
    var src = String(code || "");
    if (!/airflow|DAG\s*\(|@dag\b/i.test(src))
      throw new Error("this does not look like an Airflow DAG file (no DAG(...) or @dag found)");
    var findings = [];
    function grab(re) { var m = re.exec(src); return m ? m[1] : null; }
    var dagId = grab(/dag_id\s*=\s*['"]([^'"]+)['"]/) ||
      grab(/@dag\s*\(\s*(?:dag_id\s*=\s*)?['"]([^'"]+)['"]/) ||
      grab(/def\s+([A-Za-z0-9_]+)\s*\(/);
    var schedule = grab(/schedule(?:_interval)?\s*=\s*['"]([^'"]+)['"]/) ||
      grab(/schedule(?:_interval)?\s*=\s*(None)/) ||
      grab(/timetable\s*=\s*([A-Za-z0-9_.()]+)/);
    var retries = grab(/['"]?retries['"]?\s*[:=]\s*(\d+)/);
    var retryDelay = /retry_delay/.test(src);
    var catchup = grab(/catchup\s*=\s*(True|False)/);
    var startDate = grab(/start_date\s*=\s*([^\n,)]+)/);
    var dynamicStart = /start_date\s*=\s*(?:datetime\.now|pendulum\.now|days_ago|datetime\.today)/.test(src);
    var maxActive = grab(/max_active_runs\s*=\s*(\d+)/);
    var sla = /['"]?sla['"]?\s*[:=]/.test(src) || /sla_miss_callback/.test(src);
    var onFailure = /on_failure_callback/.test(src);
    var execTimeout = /execution_timeout/.test(src);
    var dependsPast = /depends_on_past\s*=\s*True/.test(src);
    var tasks = (src.match(/Operator\s*\(|@task\b/g) || []).length;
    if (!dagId) findings.push(["warn", "No explicit dag_id found — set one; renaming a DAG orphans its history."]);
    if (!schedule) findings.push(["warn", "No schedule found — DAG may only run manually; set schedule= explicitly (None is a valid explicit choice)."]);
    if (retries === null) findings.push(["warn", "No retries configured — one transient failure fails the run. Add retries + retry_delay with exponential backoff."]);
    else if (+retries === 0) findings.push(["warn", "retries=0 — transient failures will page a human. Consider 2–3 for idempotent tasks."]);
    if (retries !== null && +retries > 0 && !retryDelay)
      findings.push(["info", "Retries set but no retry_delay — Airflow defaults to 5 minutes; set it deliberately."]);
    if (catchup === null) findings.push(["info", "catchup not set — defaults can backfill from start_date on first deploy. Set catchup=False unless you want the backfill."]);
    if (catchup === "True") findings.push(["warn", "catchup=True — first deploy can launch a backfill storm from start_date. Confirm that is intended and max_active_runs is bounded."]);
    if (dynamicStart) findings.push(["warn", "Dynamic start_date (now()/days_ago) — Airflow docs warn against it; use a fixed date."]);
    if (!startDate) findings.push(["info", "No start_date found in the file (may come from default_args elsewhere)."]);
    if (!maxActive) findings.push(["info", "max_active_runs not set — overlapping runs can pile up on slow days; consider 1 for non-parallel DAGs."]);
    if (!sla) findings.push(["info", "No SLA / sla_miss_callback — late data will be silent. Add an SLA or a freshness check downstream."]);
    if (!onFailure) findings.push(["info", "No on_failure_callback — failures rely on email config; a callback to your alert channel is more reliable."]);
    if (!execTimeout) findings.push(["info", "No execution_timeout — a hung task can hold a worker slot forever."]);
    if (dependsPast) findings.push(["info", "depends_on_past=True — one failed run blocks later runs; confirm that is intended."]);
    if (!findings.length) findings.push(["ok", "No hardening gaps found by these checks."]);
    return { dagId: dagId, schedule: schedule, retries: retries, catchup: catchup,
      tasks: tasks, findings: findings,
      scheduleExplain: schedule ? explainCron(schedule) : "no schedule found" };
  }
  function dagReportMd(a, fileName) {
    var lines = ["# Airflow DAG hardening report — " + fileName, "",
      "- DAG id: " + (a.dagId || "(not found)"),
      "- Schedule: " + (a.schedule || "(not found)") + " — " + a.scheduleExplain,
      "- Operators/@task found: " + a.tasks,
      "- Retries: " + (a.retries === null ? "not set" : a.retries) +
        " · catchup: " + (a.catchup || "not set"), "",
      "## Findings", ""];
    a.findings.forEach(function (f) {
      lines.push("- [" + f[0].toUpperCase() + "] " + f[1]);
    });
    lines.push("", "_Static checks on this device — the DAG was not executed or imported. " +
      "Validate with `airflow dags list-import-errors` / `python -m py_compile` before deploying._");
    return lines.join("\n") + "\n";
  }
  function dagHardeningSnippets(a) {
    return "# Hardening snippets for " + (a.dagId || "your DAG") +
      " — merge by hand, do not paste blindly.\n" +
      "# Generated by Stackpile; adjust values to your SLA.\n\n" +
      "from datetime import timedelta\n\n" +
      "default_args = {\n" +
      "    \"owner\": \"data-eng\",  # TODO: your team\n" +
      "    \"retries\": 3,\n" +
      "    \"retry_delay\": timedelta(minutes=5),\n" +
      "    \"retry_exponential_backoff\": True,\n" +
      "    \"max_retry_delay\": timedelta(minutes=30),\n" +
      "    \"execution_timeout\": timedelta(hours=2),  # TODO: longest legit task + headroom\n" +
      "    \"sla\": timedelta(hours=4),  # TODO: your freshness SLA\n" +
      "    # \"on_failure_callback\": alert_on_failure,  # TODO: wire to Slack/PagerDuty\n" +
      "}\n\n" +
      "# On the DAG itself:\n" +
      "#   catchup=False,            # unless a backfill is intended\n" +
      "#   max_active_runs=1,        # unless runs are safely parallel\n" +
      "#   schedule=" + JSON.stringify(a.schedule || "@daily") + ",  # " + a.scheduleExplain + "\n" +
      "#   start_date=<fixed datetime, not now()>\n";
  }

  var PRESETS = [
    { id: "csv-snowflake-loadpack", name: "CSV/Excel → Snowflake load pack",
      short: "CSV → Profile/DQ → Clean → Snowflake DDL + COPY + dbt source",
      accept: ".csv,.tsv,.xlsx,.xls,text/csv", multiple: false,
      blog: "pipeline-csv-snowflake-load-pack-sodacl-dbt",
      desc: "Profile the file, generate SodaCL checks, clean it, and download a ZIP: cleaned CSV, Snowflake DDL + COPY INTO, dbt source YAML and a profile report.",
      steps: ["Read file", "Profile + SodaCL checks", "Clean rows", "Snowflake DDL + COPY", "dbt source + ZIP pack"] },
    { id: "sql-lineage-dbt-pack", name: "SQL → lineage → dbt pack",
      short: "SQL → Format → Lineage/impact → dbt model + schema + tests",
      accept: ".sql,.txt,text/plain", multiple: false,
      blog: "pipeline-sql-format-lineage-dbt-model-tests",
      desc: "Format a SELECT, map its upstream tables and output columns, and download a dbt pack: model SQL with source(), schema.yml with suggested tests, and a lineage/impact note.",
      steps: ["Read SQL", "Format SQL", "Lineage + impact", "dbt model + schema", "Tests + ZIP pack"] },
    { id: "dbt-manifest-impact", name: "dbt manifest → impact report",
      short: "manifest.json → Lineage → Impact report → Docs ZIP",
      accept: ".json,application/json", multiple: false,
      blog: "pipeline-dbt-manifest-lineage-impact-report",
      desc: "Drop target/manifest.json: get lineage, blast-radius ranking (most downstream models), untested/orphan models, and a docs ZIP — no dbt install needed.",
      steps: ["Parse manifest", "Build lineage graph", "Impact report", "Docs pack ZIP"] },
    { id: "snowflake-cost-savings", name: "Snowflake ACCOUNT_USAGE → savings report",
      short: "ACCOUNT_USAGE export → Cost analysis → Idle/oversize flags → Report",
      accept: ".csv,.tsv,.json,text/csv", multiple: false,
      blog: "pipeline-snowflake-account-usage-cost-savings-report",
      desc: "Drop a WAREHOUSE_METERING_HISTORY or QUERY_HISTORY export: credits by warehouse/day (or longest/queued queries), savings flags, and a PDF + Markdown report. Credits exact; money uses your rate.",
      steps: ["Parse export", "Cost analysis", "Idle/oversize flags", "Report PDF + MD"] },
    { id: "medallion-pack", name: "Source schema → medallion pack",
      short: "DDL/CSV header → Bronze/Silver/Gold DDL + dbt models + Soda",
      accept: ".csv,.tsv,.sql,.txt,text/plain", multiple: false,
      blog: "pipeline-medallion-bronze-silver-gold-dbt-soda",
      desc: "From a CREATE TABLE DDL or a CSV header: bronze (raw) / silver (typed, deduped) / gold DDL, three dbt models and SodaCL checks in one ZIP.",
      steps: ["Parse source schema", "Bronze/Silver/Gold DDL", "dbt models", "Soda checks + ZIP"] },
    { id: "airflow-dag-hardening", name: "Airflow DAG → hardening pack",
      short: "DAG code → Validate → Schedule explain → Retry/SLA pack",
      accept: ".py,.txt,text/plain", multiple: false,
      blog: "pipeline-airflow-dag-validate-schedule-hardening",
      desc: "Static-check a DAG file (retries, catchup, start_date, SLA, timeouts), explain its schedule in plain words, and download a hardening report + merge-by-hand snippets. The DAG is never executed.",
      steps: ["Read DAG code", "Validate checks", "Explain schedule", "Hardening pack ZIP"] }
  ];

  /* ---------------- engines (injectable) ---------------- */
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
        note: "ZIP library not loaded — " + files.length + " files offered individually instead" };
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
      return Promise.reject(new Error("Excel support is not available here — save the sheet as CSV and re-run"));
    if (!xlsxPromise) xlsxPromise = new Promise(function (resolve, reject) {
      var sc = document.createElement("script");
      sc.src = "/assets/vendor/xlsx.full.min.js" + (root.__SPV ? "?v=" + root.__SPV : "");
      sc.onload = function () { root.XLSX ? resolve(root.XLSX) : reject(new Error("spreadsheet engine did not initialise")); };
      sc.onerror = function () { xlsxPromise = null; reject(new Error("the spreadsheet engine could not load — reload and try again, or save as CSV")); };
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
    reportPdf: async function (mdText, title) {
      if (!root.PDFLib) return null;
      var PDFLib = root.PDFLib;
      var doc = await PDFLib.PDFDocument.create();
      var font = await doc.embedFont(PDFLib.StandardFonts.Helvetica);
      var bold = await doc.embedFont(PDFLib.StandardFonts.HelveticaBold);
      var page = doc.addPage([595.28, 841.89]), y = 800;
      function draw(s, size, f) {
        if (y < 50) { page = doc.addPage([595.28, 841.89]); y = 800; }
        page.drawText(String(s).replace(/[^\x20-\x7E]/g, "?").slice(0, 105),
          { x: 40, y: y, size: size, font: f || font });
        y -= size + 5;
      }
      draw(title, 16, bold); y -= 4;
      String(mdText).split("\n").forEach(function (ln) {
        var s = ln.replace(/^#+\s*/, "").replace(/\*\*/g, "").replace(/`/g, "");
        if (/^# /.test(ln)) { y -= 4; draw(s, 13, bold); return; }
        if (/^## /.test(ln)) { y -= 3; draw(s, 11.5, bold); return; }
        while (s.length > 105) { draw(s.slice(0, 105), 9.5); s = "  " + s.slice(105); }
        draw(s, 9.5);
      });
      return doc.save({ useObjectStreams: true });
    }
  };

  function readme(lines) {
    return lines.concat(["",
      "Generated on this device by Stackpile — nothing was uploaded.",
      "Review every generated file before running it in production."]).join("\n") + "\n";
  }

  function stepChains(eng) {
    eng = eng || engines;
    return {
      "csv-snowflake-loadpack": [
        async function (inp) {
          if (!inp.files.length) throw new Error("choose a CSV or Excel file first");
          var f = inp.files[0];
          var r = await eng.readTable(f);
          if (r.rows.length < 2) throw new Error("this file needs a header row and at least one data row");
          return { kind: "rows", name: f.name, rows: r.rows,
            note: (r.rows.length - 1) + " data rows" + (r.sheet ? " (sheet: " + r.sheet + ")" : "") };
        },
        async function (cur) {
          var cleanedHead = cleanRows(cur.rows);
          var profile = profileRows(cleanedHead.rows);
          var table = ident(base(cur.name));
          return { kind: "profile", name: cur.name, rows: cur.rows, profile: profile,
            table: table, soda: sodaChecks(profile, table),
            note: profile.columns.length + " columns, " + profile.duplicateRows + " duplicate row(s)" };
        },
        async function (cur) {
          var r = cleanRows(cur.rows);
          if (r.rows.length < 2) throw new Error("nothing was left after cleaning — check the file");
          return { kind: "rows", name: cur.name, rows: r.rows, profile: profileRows(r.rows),
            table: cur.table, soda: cur.soda,
            note: r.stats.emptyDropped + " empty, " + r.stats.dupesDropped +
              " duplicate row(s) dropped; " + r.stats.headersFixed + " header(s) normalised" };
        },
        async function (cur) {
          var sql = snowflakeLoadSql(cur.profile, cur.table, cur.name);
          return { kind: "sql", name: cur.name, rows: cur.rows, profile: cur.profile,
            table: cur.table, soda: cur.soda, loadSql: sql,
            note: "DDL + COPY INTO for " + cur.table + " (stage path is a TODO)" };
        },
        async function (cur) {
          var stem = cur.table;
          var files = [
            textFile(stem + "-cleaned.csv", rowsToCsv(cur.rows), "text/csv;charset=utf-8"),
            textFile(stem + "-profile.md", profileMd(cur.profile, cur.name)),
            textFile(stem + "-soda-checks.yml", cur.soda),
            textFile(stem + "-snowflake-load.sql", cur.loadSql),
            textFile(stem + "-dbt-source.yml", dbtSourceYml(cur.profile, cur.table)),
            textFile("README.txt", readme([
              "CSV/Excel -> Snowflake load pack for " + stem + ".",
              "1. Review DDL types/NOT NULL (inferred from this sample).",
              "2. Upload " + stem + "-cleaned.csv to your stage, fix the COPY stage path, run it.",
              "3. Tune SodaCL thresholds, then gate the load with them.",
              "4. Drop the dbt source YAML into models/ and rename raw/schema."]))
          ];
          var pack = await zipPack(files, stem + "-snowflake-loadpack.zip", eng);
          return { kind: "zip", name: stem + "-snowflake-loadpack.zip", blob: pack.blob,
            downloads: pack.downloads, note: pack.note || files.length + " files in the pack" };
        }
      ],
      "sql-lineage-dbt-pack": [
        async function (inp) {
          if (!inp.files.length) throw new Error("choose a .sql file first");
          var text = await fileText(inp.files[0]);
          if (!text.trim()) throw new Error("that SQL file is empty");
          return { kind: "sql", name: inp.files[0].name, text: text };
        },
        async function (cur) {
          var formatted = formatSql(cur.text);
          return { kind: "sql", name: cur.name, text: cur.text, formatted: formatted,
            note: "keywords/clauses reformatted; string literals untouched" };
        },
        async function (cur) {
          var parsed = parseSqlLineage(cur.text);
          var model = ident(base(cur.name), "my_model");
          if (model === "query" || model === "select") model = "my_model";
          return { kind: "parsed", name: cur.name, text: cur.text, formatted: cur.formatted,
            parsed: parsed, model: model,
            note: parsed.tables.length + " upstream table(s), " +
              (parsed.star ? "SELECT *" : parsed.columns.length + " output column(s)") };
        },
        async function (cur) {
          return { kind: "dbt", name: cur.name, formatted: cur.formatted, parsed: cur.parsed,
            model: cur.model,
            modelSql: dbtModelFromSql(cur.parsed, cur.model),
            schemaYml: dbtSchemaFromSql(cur.parsed, cur.model),
            note: "source('raw', …) placeholders need your real source/ref" };
        },
        async function (cur) {
          var singular = "-- Singular test generated by Stackpile: fails if the model is empty.\n" +
            "SELECT COUNT(*) AS n FROM {{ ref('" + cur.model + "') }} HAVING COUNT(*) = 0\n";
          var files = [
            textFile(cur.model + "-formatted.sql", cur.formatted),
            textFile("models/" + cur.model + ".sql", cur.modelSql),
            textFile("models/" + cur.model + ".yml", cur.schemaYml),
            textFile("tests/assert_" + cur.model + "_not_empty.sql", singular),
            textFile(cur.model + "-lineage-impact.md", lineageMd(cur.parsed, cur.model)),
            textFile("README.txt", readme([
              "SQL -> lineage -> dbt pack for " + cur.model + ".",
              "Suggested tests come from column names — confirm unique/not_null before relying on them.",
              "Downstream impact cannot be known from one SQL file; the lineage note says what to check."]))
          ];
          var pack = await zipPack(files, cur.model + "-dbt-pack.zip", eng);
          return { kind: "zip", name: cur.model + "-dbt-pack.zip", blob: pack.blob,
            downloads: pack.downloads, note: pack.note || files.length + " files in the pack" };
        }
      ],
      "dbt-manifest-impact": [
        async function (inp) {
          if (!inp.files.length) throw new Error("choose manifest.json first");
          var mf = parseManifest(await fileText(inp.files[0]));
          return { kind: "manifest", name: inp.files[0].name, mf: mf,
            note: mf.models.length + " models, " + mf.tests.length + " tests, " +
              mf.sources.length + " sources" };
        },
        async function (cur) {
          var lineage = manifestLineageMd(cur.mf);
          return { kind: "lineage", name: cur.name, mf: cur.mf, lineage: lineage,
            note: "depends_on graph walked both ways" };
        },
        async function (cur) {
          var impact = manifestImpactMd(cur.mf);
          var top = cur.mf.models.slice().sort(function (a, b) {
            return b.downstreamModels.length - a.downstreamModels.length;
          })[0];
          return { kind: "impact", name: cur.name, mf: cur.mf, lineage: cur.lineage,
            impact: impact,
            note: top ? "highest blast radius: " + top.name + " (" +
              top.downstreamModels.length + " downstream models)" : "" };
        },
        async function (cur) {
          var stem = ident(cur.mf.project || base(cur.name), "dbt");
          var csvRows = [["model", "materialized", "downstream_models", "tests",
            "upstream", "columns_documented"]];
          cur.mf.models.forEach(function (m) {
            csvRows.push([m.name, m.materialized, m.downstreamModels.length, m.tests.length,
              m.dependsOn.map(function (d) { return d.split(".").pop(); }).join("; "),
              m.columns.length]);
          });
          var graph = { project: cur.mf.project, models: cur.mf.models.map(function (m) {
            return { name: m.name, depends_on: m.dependsOn,
              downstream_models: m.downstreamModels.map(function (id) { return id.split(".").pop(); }) };
          }) };
          var files = [
            textFile(stem + "-impact-report.md", cur.impact),
            textFile(stem + "-lineage.md", cur.lineage),
            textFile(stem + "-models.csv", rowsToCsv(csvRows), "text/csv;charset=utf-8"),
            textFile(stem + "-graph.json", JSON.stringify(graph, null, 2) + "\n", "application/json"),
            textFile("README.txt", readme([
              "dbt manifest docs pack for " + stem + ".",
              "Dashboards/exposures outside the manifest are invisible — blast radius is a floor, not a ceiling."]))
          ];
          var pack = await zipPack(files, stem + "-dbt-docs-pack.zip", eng);
          return { kind: "zip", name: stem + "-dbt-docs-pack.zip", blob: pack.blob,
            downloads: pack.downloads, note: pack.note || files.length + " files in the pack" };
        }
      ],
      "snowflake-cost-savings": [
        async function (inp) {
          if (!inp.files.length) throw new Error("choose an ACCOUNT_USAGE CSV/JSON export first");
          var f = inp.files[0], rows;
          if (/\.json$/i.test(f.name)) {
            var data;
            try { data = JSON.parse(await fileText(f)); }
            catch (e) { throw new Error("that JSON could not be parsed: " + e.message); }
            var arr = Array.isArray(data) ? data : (data.rows || data.data || []);
            if (!arr.length || typeof arr[0] !== "object")
              throw new Error("JSON export needs to be an array of row objects");
            var head = Object.keys(arr[0]);
            rows = [head].concat(arr.map(function (o) {
              return head.map(function (h) { return o[h] == null ? "" : String(o[h]); });
            }));
          } else {
            rows = parseCSV(await fileText(f));
          }
          if (rows.length < 2) throw new Error("this export needs a header row and at least one data row");
          return { kind: "rows", name: f.name, rows: rows, note: (rows.length - 1) + " export rows" };
        },
        async function (cur) {
          var a = analyseAccountUsage(cur.rows);
          return { kind: "analysis", name: cur.name, analysis: a,
            note: a.kind === "metering" ? a.totalCredits + " credits total"
              : a.rowCount + " queries, " + a.failed + " failed" };
        },
        async function (cur) {
          return { kind: "flags", name: cur.name, analysis: cur.analysis,
            report: costReportMd(cur.analysis, cur.name),
            note: cur.analysis.flags.length + " savings flag(s) — heuristics, verify first" };
        },
        async function (cur) {
          var stem = ident(base(cur.name), "snowflake-cost");
          var files = [textFile(stem + "-cost-report.md", cur.report)];
          var pdfBytes = null;
          try { pdfBytes = await eng.reportPdf(cur.report, "Snowflake cost report"); }
          catch (e) { pdfBytes = null; }
          if (pdfBytes) files.push({ name: stem + "-cost-report.pdf", bytes: pdfBytes,
            blob: blobOf(pdfBytes, "application/pdf") });
          files.push(textFile("README.txt", readme([
            "Snowflake cost/savings report from " + cur.name + ".",
            pdfBytes ? "PDF + Markdown included." :
              "PDF library was not loaded on this page, so Markdown only — the report content is identical.",
            "Credits are exact from metering history; dollar figures need YOUR credit price."])));
          var pack = await zipPack(files, stem + "-cost-pack.zip", eng);
          return { kind: "zip", name: stem + "-cost-pack.zip", blob: pack.blob,
            downloads: pack.downloads,
            note: pack.note || (pdfBytes ? "PDF + Markdown in the pack" : "Markdown report (PDF engine not loaded)") };
        }
      ],
      "medallion-pack": [
        async function (inp) {
          if (!inp.files.length) throw new Error("choose a DDL (.sql) or CSV file first");
          var f = inp.files[0];
          var schema;
          if (/\.(xlsx|xls)$/i.test(f.name)) throw new Error("save the sheet as CSV, or paste its CREATE TABLE DDL as .sql");
          schema = parseSourceSchema(await fileText(f), f.name);
          return { kind: "schema", name: f.name, schema: schema,
            note: schema.columns.length + " columns for " + schema.table +
              (schema.fromDdl ? " (from DDL)" : " (types inferred from CSV sample)") };
        },
        async function (cur) {
          var pack = medallionPack(cur.schema);
          return { kind: "ddl", name: cur.name, schema: cur.schema, pack: pack,
            note: pack.idCol ? "dedupe key: " + pack.idCol : "no *_id column — dedupe key is a TODO" };
        },
        async function (cur) {
          return { kind: "dbt", name: cur.name, schema: cur.schema, pack: cur.pack,
            note: "bronze view → silver table → gold aggregate" };
        },
        async function (cur) {
          var tbl = cur.schema.table;
          var files = [
            textFile(tbl + "-medallion-ddl.sql", cur.pack.ddl),
            textFile("models/bronze_" + tbl + ".sql", cur.pack.dbtBronze),
            textFile("models/silver_" + tbl + ".sql", cur.pack.dbtSilver),
            textFile("models/gold_" + tbl + "_daily.sql", cur.pack.dbtGold),
            textFile(tbl + "-soda-checks.yml", cur.pack.soda),
            textFile("README.txt", readme([
              "Medallion pack for " + tbl + ".",
              "Silver casts use TRY_TO_* — bad values become NULL; count NULLs after first load.",
              "Gold is a daily row-count starter; replace with your business grain."]))
          ];
          var pack = await zipPack(files, tbl + "-medallion-pack.zip", eng);
          return { kind: "zip", name: tbl + "-medallion-pack.zip", blob: pack.blob,
            downloads: pack.downloads, note: pack.note || files.length + " files in the pack" };
        }
      ],
      "airflow-dag-hardening": [
        async function (inp) {
          if (!inp.files.length) throw new Error("choose a DAG .py file first");
          var code = await fileText(inp.files[0]);
          if (!code.trim()) throw new Error("that file is empty");
          return { kind: "code", name: inp.files[0].name, code: code };
        },
        async function (cur) {
          var a = analyseDag(cur.code);
          var warns = a.findings.filter(function (f) { return f[0] === "warn"; }).length;
          return { kind: "analysis", name: cur.name, code: cur.code, analysis: a,
            note: a.tasks + " task(s), " + warns + " warning(s), " +
              a.findings.length + " finding(s) total" };
        },
        async function (cur) {
          return { kind: "schedule", name: cur.name, analysis: cur.analysis,
            note: cur.analysis.scheduleExplain };
        },
        async function (cur) {
          var stem = ident(cur.analysis.dagId || base(cur.name), "dag");
          var files = [
            textFile(stem + "-hardening-report.md", dagReportMd(cur.analysis, cur.name)),
            textFile(stem + "-hardening-snippets.py", dagHardeningSnippets(cur.analysis)),
            textFile("README.txt", readme([
              "Airflow hardening pack for " + stem + ".",
              "Static analysis only — the DAG was not imported or executed.",
              "Merge snippets by hand and validate import errors before deploying."]))
          ];
          var pack = await zipPack(files, stem + "-hardening-pack.zip", eng);
          return { kind: "zip", name: stem + "-hardening-pack.zip", blob: pack.blob,
            downloads: pack.downloads, note: pack.note || files.length + " files in the pack" };
        }
      ]
    };
  }

  return {
    PRESETS: PRESETS, stepChains: stepChains, engines: engines, zipPack: zipPack,
    parseCSV: parseCSV, cleanRows: cleanRows, profileRows: profileRows,
    sodaChecks: sodaChecks, snowflakeLoadSql: snowflakeLoadSql, dbtSourceYml: dbtSourceYml,
    formatSql: formatSql, parseSqlLineage: parseSqlLineage, lineageMd: lineageMd,
    parseManifest: parseManifest, manifestImpactMd: manifestImpactMd,
    manifestLineageMd: manifestLineageMd, analyseAccountUsage: analyseAccountUsage,
    costReportMd: costReportMd, parseSourceSchema: parseSourceSchema,
    medallionPack: medallionPack, explainCron: explainCron, analyseDag: analyseDag,
    dagReportMd: dagReportMd
  };
});
