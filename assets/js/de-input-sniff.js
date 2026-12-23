/*
 * Stackpile DE tools: shared input format sniffing.
 *
 * Naive-user friction test (22 Dec 2026): 0/10 realistic pastes worked
 * because tools refuse artifacts users already have (DDL, dbt
 * schema.yml, raw SQL, CSV, plain English) and demand a bespoke DSL.
 * This module is the shared detector + parsers so each tool can accept
 * the artifact and extract what it needs, transparently ("Detected:
 * CREATE TABLE orders (6 columns)").
 *
 * Pure functions only: no DOM, no network, no storage. Parsers throw
 * loudly on ambiguity instead of guessing — a wrong extraction that
 * looks right is worse than an error that teaches.
 *
 * UMD: window.DeInputSniff in browser, module.exports in Node tests.
 */
(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.DeInputSniff = api;
})(typeof self !== "undefined" ? self : typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var FORMATS = ["ddl", "dbt-schema-yml", "sql-select", "csv", "json",
    "english-numbers", "native-dsl", "unknown"];

  function lines(text) {
    return String(text == null ? "" : text).replace(/\r\n?/g, "\n").split("\n");
  }
  function nonEmpty(text) {
    return lines(text).filter(function (l) { return l.trim() !== ""; });
  }
  function stripSqlComments(s) {
    return String(s)
      .replace(/\/\*[\s\S]*?\*\//g, " ")
      .replace(/--[^\n]*/g, " ");
  }

  // ---------------------------------------------------------------- detect
  function detectFormat(text) {
    var raw = String(text == null ? "" : text);
    var t = raw.trim();
    if (!t) return { format: "unknown", confidence: 0, evidence: ["empty input"] };
    var ls = nonEmpty(t);
    var evidence = [];

    // JSON: object/array that actually parses.
    if (/^[\[{]/.test(t)) {
      try {
        JSON.parse(t);
        return { format: "json", confidence: 0.98, evidence: ["parses as JSON"] };
      } catch (e) {
        // NDJSON: every line parses.
        if (ls.length > 1 && ls.every(function (l) {
          try { JSON.parse(l.trim()); return true; } catch (e2) { return false; }
        })) return { format: "json", confidence: 0.9, evidence: ["every line parses as JSON (NDJSON)"] };
        evidence.push("starts like JSON but does not parse");
      }
    }

    var noComments = stripSqlComments(t);

    // DDL.
    if (/\bcreate\s+(or\s+replace\s+)?(temp(orary)?\s+|transient\s+|external\s+)?table\b/i.test(noComments)) {
      var ddlEv = ["CREATE TABLE statement"];
      if (/\bprimary\s+key\b/i.test(noComments)) ddlEv.push("PRIMARY KEY clause");
      if (/\bnot\s+null\b/i.test(noComments)) ddlEv.push("NOT NULL constraints");
      return { format: "ddl", confidence: 0.97, evidence: ddlEv };
    }

    // dbt schema.yml: YAML mapping with models:/sources: (version: 2 typical).
    var hasModels = /^models\s*:/m.test(t);
    var hasSources = /^sources\s*:/m.test(t);
    var hasVersion = /^version\s*:\s*2\s*$/m.test(t);
    if ((hasModels || hasSources) && (hasVersion || /^\s*-\s+name\s*:/m.test(t))) {
      var yEv = [];
      if (hasVersion) yEv.push("version: 2");
      if (hasModels) yEv.push("models: key");
      if (hasSources) yEv.push("sources: key");
      if (/^\s+columns\s*:/m.test(t)) yEv.push("columns: blocks");
      if (/data_tests\s*:|^\s+tests\s*:/m.test(t)) yEv.push("tests/data_tests blocks");
      return { format: "dbt-schema-yml", confidence: hasVersion ? 0.96 : 0.88, evidence: yEv };
    }

    // SQL select (incl. dbt models with config/ref/source/is_incremental).
    var sqlHead = noComments.replace(/^\s*\{\{[\s\S]*?\}\}/, "").trim();
    if (/^(with|select)\b/i.test(sqlHead) && /\bfrom\b/i.test(sqlHead)) {
      var sEv = ["SELECT ... FROM"];
      if (/\{\{\s*(ref|source|config)\s*\(/.test(t)) sEv.push("dbt jinja (ref/source/config)");
      if (/\bjoin\b/i.test(sqlHead)) sEv.push("JOIN present");
      return { format: "sql-select", confidence: 0.93, evidence: sEv };
    }
    if (/\{\{\s*config\s*\(/.test(t) && /\bselect\b/i.test(noComments)) {
      return { format: "sql-select", confidence: 0.85, evidence: ["dbt config() + SELECT"] };
    }

    // CSV/TSV: >=2 lines, consistent delimiter count, header-ish first line.
    var csv = sniffCsv(ls);
    if (csv) return csv;

    // Native tool DSL: pipe segments or "table: col, col" lines.
    var pipeLines = ls.filter(function (l) { return l.indexOf("|") !== -1; }).length;
    if (pipeLines && pipeLines >= Math.ceil(ls.length / 2)) {
      return { format: "native-dsl", confidence: 0.85,
        evidence: [pipeLines + " of " + ls.length + " lines are pipe-separated"] };
    }
    var colonLines = ls.filter(function (l) {
      return /^[A-Za-z_][\w.]*\s*:\s*[A-Za-z_][\w\s,()[\]=|<>.-]*$/.test(l.trim());
    }).length;
    if (colonLines && colonLines === ls.length && !hasModels && !hasSources) {
      return { format: "native-dsl", confidence: 0.7,
        evidence: ["every line is 'name: items' shaped"] };
    }

    // Plain English with quantities.
    var eng = parseEnglishNumbers(t, { quiet: true });
    var metricCount = Object.keys(eng.metrics).length;
    if (metricCount >= 1 && /[A-Za-z]{3,}\s+[A-Za-z]{3,}/.test(t)) {
      return { format: "english-numbers", confidence: metricCount >= 2 ? 0.85 : 0.65,
        evidence: ["plain-English quantities: " + Object.keys(eng.metrics).join(", ")] };
    }

    return { format: "unknown", confidence: 0.2,
      evidence: evidence.concat(["no DDL/YAML/SQL/CSV/JSON/DSL/English-quantity signals"]) };
  }

  function sniffCsv(ls) {
    if (ls.length < 2) return null;
    var delims = [",", "\t", ";", "|"];
    for (var d = 0; d < delims.length; d++) {
      var delim = delims[d];
      var counts = ls.map(function (l) { return splitCsvLine(l, delim).length; });
      var first = counts[0];
      if (first < 2) continue;
      var consistent = counts.filter(function (c) { return c === first; }).length;
      if (consistent < ls.length) continue;
      var header = splitCsvLine(ls[0], delim).map(function (s) { return s.trim(); });
      var headerish = header.every(function (h) { return /^[A-Za-z_][\w ]*$/.test(h); });
      if (!headerish) continue;
      // Pipe-delimited consistent lines are more likely native DSL unless
      // there are data rows under a header; require >=3 lines for pipe CSV.
      if (delim === "|" && ls.length < 3) continue;
      return { format: "csv", confidence: delim === "," ? 0.9 : 0.8,
        evidence: [ls.length + " lines, " + first + " fields each, delimiter " +
          (delim === "\t" ? "TAB" : JSON.stringify(delim)), "header row: " + header.join(", ")] };
    }
    return null;
  }

  function splitCsvLine(line, delim) {
    var out = [], cur = "", inQ = false;
    for (var i = 0; i < line.length; i++) {
      var ch = line[i];
      if (inQ) {
        if (ch === '"') {
          if (line[i + 1] === '"') { cur += '"'; i++; }
          else inQ = false;
        } else cur += ch;
      } else if (ch === '"') inQ = true;
      else if (ch === delim) { out.push(cur); cur = ""; }
      else cur += ch;
    }
    out.push(cur);
    return out;
  }

  // ------------------------------------------------------------------- DDL
  function splitTopLevel(s, sep) {
    var out = [], cur = "", depth = 0, inQ = null;
    for (var i = 0; i < s.length; i++) {
      var ch = s[i];
      if (inQ) {
        cur += ch;
        if (ch === inQ) inQ = null;
        continue;
      }
      if (ch === "'" || ch === '"' || ch === "`") { inQ = ch; cur += ch; continue; }
      if (ch === "(" || ch === "<" || ch === "[") depth++;
      if (ch === ")" || ch === ">" || ch === "]") depth--;
      if (ch === sep && depth === 0) { out.push(cur); cur = ""; continue; }
      cur += ch;
    }
    if (cur.trim()) out.push(cur);
    return out;
  }

  function unquoteIdent(s) {
    return String(s).trim()
      .replace(/^[`"[]/, "").replace(/[`"\]]$/, "");
  }

  /*
   * parseDDL(text) -> { tables: [{ name, columns: [{name, type, nullable,
   * primaryKey, unique}], primaryKey: [names] }] }
   * Handles quoted/schema-qualified names, nested types decimal(18,2),
   * struct<a:int,b:string>, inline + table-level PK/unique, NOT NULL.
   * Throws loudly when no CREATE TABLE or a column line is unparseable.
   */
  function parseDDL(text) {
    var src = stripSqlComments(String(text == null ? "" : text));
    var tables = [];
    var re = /create\s+(?:or\s+replace\s+)?(?:temp(?:orary)?\s+|transient\s+|external\s+)?table\s+(?:if\s+not\s+exists\s+)?((?:[`"\[]?[\w$]+[`"\]]?\s*\.\s*){0,2}[`"\[]?[\w$]+[`"\]]?)\s*\(/gi;
    var m, found = false;
    while ((m = re.exec(src)) !== null) {
      found = true;
      var name = m[1].replace(/\s+/g, "");
      // Find matching close paren for the column list.
      var start = re.lastIndex - 1, depth = 0, end = -1;
      for (var i = start; i < src.length; i++) {
        if (src[i] === "(") depth++;
        else if (src[i] === ")") { depth--; if (depth === 0) { end = i; break; } }
      }
      if (end === -1) throw new Error("DDL for table '" + name + "' has unbalanced parentheses — paste the full CREATE TABLE statement.");
      var body = src.slice(start + 1, end);
      var table = { name: name, columns: [], primaryKey: [] };
      var parts = splitTopLevel(body, ",");
      parts.forEach(function (part) {
        var p = part.trim();
        if (!p) return;
        var pkMatch = p.match(/^(?:constraint\s+[\w$]+\s+)?primary\s+key\s*\(([^)]*)\)/i);
        if (pkMatch) {
          table.primaryKey = pkMatch[1].split(",").map(function (s) { return unquoteIdent(s); });
          return;
        }
        if (/^(constraint|foreign\s+key|unique\s*\(|check\s*\(|key\s|index\s)/i.test(p)) {
          var uq = p.match(/^unique\s*\(([^)]*)\)/i);
          if (uq) uq[1].split(",").forEach(function (s) {
            var cn = unquoteIdent(s);
            table.columns.forEach(function (c) { if (c.name === cn) c.unique = true; });
          });
          return;
        }
        var colMatch = p.match(/^([`"\[]?[\w$]+[`"\]]?)\s+([\s\S]+)$/);
        if (!colMatch) {
          throw new Error("Could not parse DDL line '" + p.slice(0, 80) + "' in table '" + name +
            "' — expected 'column_name type [constraints]'.");
        }
        var colName = unquoteIdent(colMatch[1]);
        var rest = colMatch[2].trim();
        // Type = leading type expression incl. (p,s) / <...> / [] suffixes.
        var typeMatch = rest.match(/^([A-Za-z][\w ]*?(?:\s*\([^)]*\))?(?:\s*<[\s\S]*?>)?(?:\s*\[\s*\])?)(?=\s+(?:not\s+null|null|primary\s+key|unique|default|references|check|comment|collate)\b|$)/i);
        var type = (typeMatch ? typeMatch[1] : rest.split(/\s+/)[0]).trim().replace(/\s+/g, " ");
        var col = {
          name: colName,
          type: type,
          nullable: !/\bnot\s+null\b/i.test(rest) && !/\bprimary\s+key\b/i.test(rest),
          primaryKey: /\bprimary\s+key\b/i.test(rest),
          unique: /\bunique\b/i.test(rest)
        };
        if (col.primaryKey && table.primaryKey.indexOf(colName) === -1) table.primaryKey.push(colName);
        table.columns.push(col);
      });
      table.columns.forEach(function (c) {
        if (table.primaryKey.indexOf(c.name) !== -1) { c.primaryKey = true; c.nullable = false; }
      });
      if (!table.columns.length) {
        throw new Error("CREATE TABLE '" + name + "' parsed with zero columns — paste the column list too.");
      }
      tables.push(table);
    }
    if (!found) {
      throw new Error("No CREATE TABLE statement found. Paste DDL like: CREATE TABLE orders (order_id bigint primary key, total decimal(18,2) not null).");
    }
    return { tables: tables };
  }

  // ------------------------------------------------------- YAML subset -----
  // Minimal indentation YAML: maps, lists, scalars, flow lists/maps,
  // quoted strings, comments. Enough for dbt schema.yml; loud on tabs
  // and inconsistent indentation rather than silently misreading.
  function parseYamlSubset(text) {
    var rawLines = lines(text);
    var items = [];
    rawLines.forEach(function (l, idx) {
      if (/^\s*$/.test(l) || /^\s*#/.test(l)) return;
      if (l.indexOf("\t") !== -1) {
        throw new Error("YAML line " + (idx + 1) + " contains a tab — dbt schema.yml must use spaces for indentation.");
      }
      var indent = l.match(/^ */)[0].length;
      items.push({ indent: indent, text: l.slice(indent).replace(/\s+#.*$/, ""), line: idx + 1 });
    });
    if (!items.length) throw new Error("Empty YAML input.");
    var pos = 0;
    function parseBlock(indent) {
      if (pos >= items.length) return null;
      if (items[pos].text.indexOf("- ") === 0 || items[pos].text === "-") {
        var arr = [];
        while (pos < items.length && items[pos].indent === indent &&
               (items[pos].text.indexOf("- ") === 0 || items[pos].text === "-")) {
          var first = items[pos].text === "-" ? "" : items[pos].text.slice(2);
          var itemLine = items[pos].line;
          pos++;
          if (first === "") {
            arr.push(pos < items.length && items[pos].indent > indent
              ? parseBlock(items[pos].indent) : null);
          } else if (/^[^:\[\]{},]+:(\s|$)/.test(first)) {
            // Inline first key of a mapping item; following deeper lines
            // belong to the same mapping.
            var obj = {};
            assignKey(obj, first, indent + 2, itemLine);
            while (pos < items.length && items[pos].indent > indent) {
              var subIndent = items[pos].indent;
              var sub = parseBlock(subIndent);
              if (sub && typeof sub === "object" && !Array.isArray(sub)) {
                Object.keys(sub).forEach(function (k) { obj[k] = sub[k]; });
              } else {
                throw new Error("YAML line " + itemLine + ": unexpected nested list under mapping item.");
              }
            }
            arr.push(obj);
          } else {
            arr.push(parseScalar(first));
          }
        }
        return arr;
      }
      var map = {};
      while (pos < items.length && items[pos].indent === indent &&
             items[pos].text.indexOf("- ") !== 0) {
        var kv = items[pos].text, ln = items[pos].line;
        pos++;
        assignKey(map, kv, indent, ln);
      }
      return map;
    }
    function assignKey(obj, kv, indent, ln) {
      var m = kv.match(/^([^:]+):(?:\s+([\s\S]*))?$/);
      if (!m) throw new Error("YAML line " + ln + " is not 'key: value': '" + kv.slice(0, 80) + "'");
      var key = unquoteYaml(m[1].trim());
      var val = m[2] == null ? "" : m[2].trim();
      if (val !== "") { obj[key] = parseScalar(val); return; }
      if (pos < items.length && items[pos].indent > indent) {
        obj[key] = parseBlock(items[pos].indent);
      } else if (pos < items.length && items[pos].indent === indent &&
                 items[pos].text.indexOf("- ") === 0) {
        obj[key] = parseBlock(indent);
      } else obj[key] = null;
    }
    var result = parseBlock(items[0].indent);
    if (pos < items.length) {
      throw new Error("YAML line " + items[pos].line + " has inconsistent indentation: '" +
        items[pos].text.slice(0, 80) + "'");
    }
    return result;
  }

  function unquoteYaml(s) {
    if ((s[0] === '"' && s[s.length - 1] === '"') || (s[0] === "'" && s[s.length - 1] === "'")) {
      return s.slice(1, -1).replace(/''/g, "'");
    }
    return s;
  }

  function parseScalar(s) {
    s = String(s).trim();
    if (s === "" || s === "~" || /^null$/i.test(s)) return null;
    if (/^true$/i.test(s)) return true;
    if (/^false$/i.test(s)) return false;
    if (s[0] === "[" && s[s.length - 1] === "]") {
      var inner = s.slice(1, -1).trim();
      if (!inner) return [];
      return splitTopLevel(inner, ",").map(function (x) { return parseScalar(x); });
    }
    if (s[0] === "{" && s[s.length - 1] === "}") {
      var obj = {};
      splitTopLevel(s.slice(1, -1), ",").forEach(function (pair) {
        var m = pair.match(/^\s*([^:]+):\s*([\s\S]*)$/);
        if (m) obj[unquoteYaml(m[1].trim())] = parseScalar(m[2]);
      });
      return obj;
    }
    if (/^-?\d+$/.test(s)) return parseInt(s, 10);
    if (/^-?\d+\.\d+$/.test(s)) return parseFloat(s);
    return unquoteYaml(s);
  }

  /*
   * parseDbtSchemaYml(text) -> { version, models: [{name, description,
   * columns: [{name, description, dataType, tests: [{name, args}]}]}],
   * sources: [{name, database, schema, tables: [same shape]}] }
   * Accepts tests: and data_tests:; test entries as strings or
   * {test_name: {args}} mappings. Throws loudly on non-schema YAML.
   */
  function parseDbtSchemaYml(text) {
    var doc = parseYamlSubset(text);
    if (!doc || typeof doc !== "object" || Array.isArray(doc)) {
      throw new Error("This YAML is not a dbt schema.yml — expected top-level 'version: 2' with 'models:' and/or 'sources:'.");
    }
    if (!Array.isArray(doc.models) && !Array.isArray(doc.sources)) {
      throw new Error("No 'models:' or 'sources:' list found — this does not look like a dbt schema.yml. " +
        "Expected e.g.:\nversion: 2\nmodels:\n  - name: orders\n    columns:\n      - name: order_id\n        data_tests: [unique, not_null]");
    }
    function normTests(raw) {
      if (!raw) return [];
      if (!Array.isArray(raw)) throw new Error("tests/data_tests must be a list, got: " + JSON.stringify(raw).slice(0, 80));
      return raw.map(function (t) {
        if (typeof t === "string") return { name: t, args: {} };
        if (t && typeof t === "object") {
          var keys = Object.keys(t);
          if (keys.length !== 1) {
            throw new Error("Test entry must have exactly one test name, got: " + JSON.stringify(t).slice(0, 80));
          }
          var args = t[keys[0]];
          return { name: keys[0], args: (args && typeof args === "object") ? args : {} };
        }
        throw new Error("Unparseable test entry: " + JSON.stringify(t).slice(0, 80));
      });
    }
    function normColumns(raw, owner) {
      if (raw == null) return [];
      if (!Array.isArray(raw)) throw new Error("columns: under '" + owner + "' must be a list.");
      return raw.map(function (c) {
        if (!c || typeof c !== "object" || !c.name) {
          throw new Error("Column entry under '" + owner + "' is missing 'name:': " + JSON.stringify(c).slice(0, 80));
        }
        return {
          name: String(c.name),
          description: c.description ? String(c.description) : "",
          dataType: c.data_type ? String(c.data_type) : "",
          tests: normTests(c.data_tests || c.tests)
        };
      });
    }
    function normModel(m, kind) {
      if (!m || typeof m !== "object" || !m.name) {
        throw new Error(kind + " entry is missing 'name:': " + JSON.stringify(m).slice(0, 80));
      }
      return {
        name: String(m.name),
        description: m.description ? String(m.description) : "",
        columns: normColumns(m.columns, m.name),
        tests: normTests(m.data_tests || m.tests)
      };
    }
    return {
      version: doc.version == null ? null : doc.version,
      models: (doc.models || []).map(function (m) { return normModel(m, "model"); }),
      sources: (doc.sources || []).map(function (s) {
        if (!s || typeof s !== "object" || !s.name) {
          throw new Error("source entry is missing 'name:': " + JSON.stringify(s).slice(0, 80));
        }
        return {
          name: String(s.name),
          database: s.database ? String(s.database) : "",
          schema: s.schema ? String(s.schema) : "",
          tables: (s.tables || []).map(function (t) { return normModel(t, "source table"); })
        };
      })
    };
  }

  // ------------------------------------------------------------------- CSV
  function inferCellType(v) {
    if (v === "" || /^null$/i.test(v)) return "null";
    if (/^-?\d+$/.test(v)) return "integer";
    if (/^-?\d+\.\d+$/.test(v) || /^-?\d+(\.\d+)?[eE][+-]?\d+$/.test(v)) return "decimal";
    if (/^(true|false)$/i.test(v)) return "boolean";
    if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return "date";
    if (/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(v)) return "timestamp";
    return "string";
  }
  function widenType(a, b) {
    if (a === "null") return b;
    if (b === "null" || a === b) return a;
    if ((a === "integer" && b === "decimal") || (a === "decimal" && b === "integer")) return "decimal";
    if ((a === "date" && b === "timestamp") || (a === "timestamp" && b === "date")) return "timestamp";
    return "string";
  }

  /*
   * parseCSVHeaderRows(text) -> { delimiter, rowCount, columns:
   * [{name, type, nullable, unique, distinctCount, enumValues|null,
   *   example}] }
   * Type/nullability/enum inferred from data rows. Loud on ragged rows,
   * duplicate headers, or header-only input (nothing to infer from).
   */
  function parseCSVHeaderRows(text) {
    var ls = nonEmpty(text);
    if (ls.length < 2) {
      throw new Error("CSV needs a header row plus at least one data row to infer types — got " + ls.length + " line(s).");
    }
    var delim = null, best = 0;
    [",", "\t", ";", "|"].forEach(function (d) {
      var n = splitCsvLine(ls[0], d).length;
      if (n > best) { best = n; delim = d; }
    });
    if (best < 2) throw new Error("No delimiter found in the header line — paste CSV like: order_id,customer_id,total\\n1,42,99.50");
    var header = splitCsvLine(ls[0], delim).map(function (s) { return s.trim(); });
    var seen = {};
    header.forEach(function (h) {
      if (!h) throw new Error("CSV header has an empty column name.");
      var k = h.toLowerCase();
      if (seen[k]) throw new Error("CSV header lists column '" + h + "' twice — rename one before inferring a schema.");
      seen[k] = true;
    });
    var rows = ls.slice(1).map(function (l, i) {
      var cells = splitCsvLine(l, delim).map(function (s) { return s.trim(); });
      if (cells.length !== header.length) {
        throw new Error("CSV data row " + (i + 2) + " has " + cells.length + " fields, header has " +
          header.length + " — fix the ragged row instead of guessing alignment.");
      }
      return cells;
    });
    var columns = header.map(function (name, ci) {
      var type = "null", nullable = false, distinct = {}, example = "";
      rows.forEach(function (r) {
        var v = r[ci];
        if (v === "" || /^null$/i.test(v)) { nullable = true; return; }
        if (!example) example = v;
        distinct[v] = true;
        type = widenType(type, inferCellType(v));
      });
      var distinctVals = Object.keys(distinct);
      return {
        name: name,
        type: type === "null" ? "string" : type,
        nullable: nullable,
        unique: distinctVals.length === rows.length && !nullable,
        distinctCount: distinctVals.length,
        enumValues: (type === "string" && distinctVals.length >= 1 && distinctVals.length <= 10 &&
                     rows.length > distinctVals.length) ? distinctVals.sort() : null,
        example: example
      };
    });
    return { delimiter: delim, rowCount: rows.length, columns: columns };
  }

  // ------------------------------------------------------- English numbers
  var NUM = "(\\d[\\d,]*(?:\\.\\d+)?)\\s*([kKmMbB])?";
  function scaled(numStr, suffix) {
    var v = parseFloat(String(numStr).replace(/,/g, ""));
    if (!isFinite(v)) return null;
    var mult = { k: 1e3, m: 1e6, b: 1e9 }[String(suffix || "").toLowerCase()] || 1;
    return v * mult;
  }

  /*
   * parseEnglishNumbers(text) -> { metrics: {messagesPerSecond,
   * retentionDays, brokers, rows, sizeGB, partitions, replicationFactor,
   * consumers, queriesPerSecond, gbPerDay, ...}, quantities: [...] }
   * Only explicitly-unit'd quantities are extracted; bare numbers are
   * ignored rather than guessed. Throws (unless opts.quiet) when no
   * quantity is found.
   */
  function parseEnglishNumbers(text, opts) {
    opts = opts || {};
    var t = " " + String(text == null ? "" : text).replace(/\s+/g, " ") + " ";
    var metrics = {}, quantities = [];
    function grab(key, re, convert, unit) {
      if (metrics[key] != null) return;
      var m = t.match(re);
      if (!m) return;
      var v = convert(m);
      if (v == null || !isFinite(v)) return;
      metrics[key] = v;
      quantities.push({ key: key, value: v, unit: unit, matched: m[0].trim() });
    }
    grab("messagesPerSecond",
      new RegExp(NUM + "\\s*(?:msgs?|messages?|events?|records?)\\s*(?:/|per\\s+)(?:sec(?:ond)?|s)\\b", "i"),
      function (m) { return scaled(m[1], m[2]); }, "msg/s");
    grab("queriesPerSecond",
      new RegExp(NUM + "\\s*(?:queries|qps)\\s*(?:/|per\\s+)?(?:sec(?:ond)?|s)?\\b", "i"),
      function (m) { return scaled(m[1], m[2]); }, "queries/s");
    grab("retentionDays",
      new RegExp("(?:keep|retain|retention(?:\\s+of)?)\\D{0,20}?" + NUM + "\\s*(days?|weeks?|hours?|months?)\\b", "i"),
      function (m) {
        var v = scaled(m[1], m[2]);
        var u = m[3].toLowerCase();
        return u.indexOf("week") === 0 ? v * 7 : u.indexOf("hour") === 0 ? v / 24 :
               u.indexOf("month") === 0 ? v * 30 : v;
      }, "days");
    grab("brokers", new RegExp(NUM + "\\s*brokers?\\b", "i"),
      function (m) { return scaled(m[1], m[2]); }, "brokers");
    grab("partitions", new RegExp(NUM + "\\s*partitions?\\b", "i"),
      function (m) { return scaled(m[1], m[2]); }, "partitions");
    grab("replicationFactor",
      /(?:replication\s*factor|rf)\s*(?:of|=|:)?\s*(\d+)/i,
      function (m) { return parseInt(m[1], 10); }, "replicas");
    grab("consumers", new RegExp(NUM + "\\s*consumers?\\b", "i"),
      function (m) { return scaled(m[1], m[2]); }, "consumers");
    grab("rows", new RegExp(NUM + "\\s*(?:rows?|records?)\\b(?!\\s*(?:/|per))", "i"),
      function (m) { return scaled(m[1], m[2]); }, "rows");
    grab("gbPerDay", new RegExp(NUM + "\\s*(GB|TB|MB)\\s*(?:/|per\\s+)(?:day|daily)\\b", "i"),
      function (m) {
        var v = scaled(m[1], m[2]);
        var u = m[3].toUpperCase();
        return u === "TB" ? v * 1024 : u === "MB" ? v / 1024 : v;
      }, "GB/day");
    grab("sizeGB", new RegExp(NUM + "\\s*(GB|TB|MB|PB)\\b(?!\\s*(?:/|per))", "i"),
      function (m) {
        var v = scaled(m[1], m[2]);
        var u = m[3].toUpperCase();
        return u === "TB" ? v * 1024 : u === "PB" ? v * 1024 * 1024 : u === "MB" ? v / 1024 : v;
      }, "GB");
    if (!quantities.length && !opts.quiet) {
      throw new Error("No quantities with units found in that text. Give numbers with units, e.g. " +
        "'50k msgs/sec, keep 7 days, 3 brokers' or '2.4B rows, 40 GB/day'. Bare numbers are not guessed.");
    }
    return { metrics: metrics, quantities: quantities };
  }

  return {
    FORMATS: FORMATS,
    detectFormat: detectFormat,
    parseDDL: parseDDL,
    parseDbtSchemaYml: parseDbtSchemaYml,
    parseCSVHeaderRows: parseCSVHeaderRows,
    parseEnglishNumbers: parseEnglishNumbers,
    // exposed for reuse/testing
    parseYamlSubset: parseYamlSubset,
    splitCsvLine: splitCsvLine
  };
});
