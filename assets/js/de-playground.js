/*
 * Stackpile DE tools: sample-data playground (lightweight, no WASM).
 *
 * Two pure pieces:
 *   generateRows(schema, n, seed) — deterministic sample rows from a
 *     CREATE TABLE DDL string, a CSV header (types inferred from
 *     column names), CSV header+rows (types inferred from values),
 *     a columns array [{name, type, nullable, primaryKey}], or a
 *     {name, columns} / {column: type} object. Same seed = same rows,
 *     on every machine: mulberry32 PRNG, no Date/Math.random.
 *   runSelect(sql, tables) — a mini SQL engine over in-memory rows:
 *     SELECT cols/*, FROM, inner JOIN ... ON equality, WHERE
 *     (=, !=, <>, >, <, >=, <=, AND/OR/NOT, IN, IS [NOT] NULL,
 *     [NOT] LIKE/ILIKE, BETWEEN), GROUP BY with
 *     count/sum/avg/min/max (incl. COUNT(DISTINCT x)), HAVING,
 *     ORDER BY, LIMIT/OFFSET, DISTINCT.
 *
 * Anything outside that subset fails LOUDLY naming the feature
 * (subquery, window function, UNION, LEFT JOIN, CASE, CAST, CTE,
 * non-aggregate function, ...) instead of silently returning a
 * plausible wrong answer. Unknown/ambiguous tables and columns
 * throw listing what exists.
 *
 * Semantics notes: NULL comparisons are never true (use IS NULL);
 * aggregates ignore NULLs except COUNT(*); SUM/AVG of no non-null
 * values is NULL; ORDER BY puts NULLs last on ASC, first on DESC;
 * LIKE is case-sensitive, ILIKE is not; numeric strings compare
 * numerically against numbers; ISO date/timestamp strings compare
 * lexicographically (correct for ISO format).
 *
 * This is a playground for checking generated SQL shape and logic
 * on sample data, NOT a DuckDB replacement: no subqueries/CTEs/
 * windows/set-ops, no arithmetic expressions, no type system
 * beyond JS values, single inner-join equality keys only, and it
 * scans arrays in memory (fine for thousands of sample rows).
 *
 * Pure functions, no DOM, no network, no external deps.
 * UMD: window.DePlayground in browser, module.exports in Node.
 */
(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.DePlayground = api;
})(typeof self !== "undefined" ? self : typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var MAX_ROWS = 100000;
  var AGGREGATES = ["count", "sum", "avg", "min", "max"];

  // ------------------------------------------------------------ PRNG

  function hashSeed(seed) {
    if (seed == null) return 42;
    if (typeof seed === "number") {
      if (!isFinite(seed)) throw new Error("generateRows: seed must be a finite number or string.");
      return Math.floor(Math.abs(seed)) >>> 0 || 42;
    }
    var s = String(seed), h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0) || 42;
  }

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ------------------------------------------------------------ schema parsing

  function splitTopLevel(s, sep) {
    var out = [], depth = 0, cur = "", quote = null;
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      if (quote) { cur += c; if (c === quote) quote = null; continue; }
      if (c === "'" || c === '"' || c === "`") { quote = c; cur += c; continue; }
      if (c === "(") depth++;
      if (c === ")") depth--;
      if (c === sep && depth === 0) { out.push(cur); cur = ""; continue; }
      cur += c;
    }
    if (cur.trim() !== "") out.push(cur);
    return out;
  }

  function unquoteIdent(s) {
    s = String(s).trim();
    if (/^".*"$/.test(s) || /^`.*`$/.test(s)) return s.slice(1, -1);
    if (/^\[.*\]$/.test(s)) return s.slice(1, -1);
    return s;
  }

  var CONSTRAINT_START = /^(primary\s+key|foreign\s+key|unique|check|constraint|key|index)\b/i;

  function parseDDL(text) {
    var m = /create\s+(?:or\s+replace\s+)?(?:temp(?:orary)?\s+)?table\s+(?:if\s+not\s+exists\s+)?([^\s(]+)\s*\(([\s\S]*)\)\s*;?\s*$/i.exec(text.trim());
    if (!m) {
      throw new Error("generateRows: could not parse DDL. Expected: CREATE TABLE orders (order_id NUMBER, status VARCHAR, total NUMERIC(10,2));");
    }
    var name = unquoteIdent(m[1].split(".").pop());
    var parts = splitTopLevel(m[2], ",");
    var columns = [], pkCols = {};
    parts.forEach(function (part) {
      var p = part.trim();
      if (!p) return;
      var pk = /^primary\s+key\s*\(([^)]*)\)/i.exec(p);
      if (pk) {
        pk[1].split(",").forEach(function (c) { pkCols[unquoteIdent(c).toLowerCase()] = true; });
        return;
      }
      if (CONSTRAINT_START.test(p)) return;
      var cm = /^("[^"]+"|`[^`]+`|\[[^\]]+\]|[A-Za-z_][\w$]*)\s+([\s\S]+)$/.exec(p);
      if (!cm) throw new Error("generateRows: could not parse column definition '" + p + "'.");
      var rest = cm[2].trim();
      // Type = leading word(s) + optional (n) / (p,s); stop before constraints.
      var tm = /^([A-Za-z]+(?:\s+[A-Za-z]+)?)\s*(\(\s*\d+\s*(?:,\s*\d+\s*)?\))?/.exec(rest);
      var type = (tm[1] + (tm[2] || "")).replace(/\s+/g, " ").trim();
      // "double precision" / "timestamp with time zone" style two-word types:
      // if second word is actually a constraint keyword, drop it.
      if (/^(not|primary|unique|default|references|check|null)$/i.test(type.split(" ")[1] || "")) {
        type = type.split(" ")[0] + (tm[2] || "");
      }
      columns.push({
        name: unquoteIdent(cm[1]),
        type: type.toLowerCase(),
        nullable: !/\bnot\s+null\b/i.test(rest) && /\bnull\b/i.test(rest), // explicit NULL only; unspecified = no sample NULLs
        primaryKey: /\bprimary\s+key\b/i.test(rest)
      });
    });
    columns.forEach(function (c) { if (pkCols[c.name.toLowerCase()]) c.primaryKey = true; });
    if (!columns.length) throw new Error("generateRows: DDL has no columns.");
    return { name: name, columns: columns };
  }

  function inferTypeFromName(name) {
    var n = name.toLowerCase();
    if (/(^|_)id$/.test(n) || n === "id") return "bigint";
    if (/(_at|_ts|timestamp|datetime)$/.test(n) || n === "created_at" || n === "updated_at") return "timestamp";
    if (/(_date|^date$|_on$|dob)/.test(n)) return "date";
    if (/^(is_|has_|can_)/.test(n) || /(_flag|_bool)$/.test(n)) return "boolean";
    if (/(amount|total|price|revenue|cost|balance|salary|rate|pct|percent|ratio|score|weight|height|temp)/.test(n)) return "decimal(12,2)";
    if (/(qty|quantity|count|age|year|month|day|rank|position|seats|units)/.test(n)) return "integer";
    return "varchar";
  }

  function inferTypeFromValue(v) {
    if (v == null || v === "") return null;
    if (/^(true|false)$/i.test(v)) return "boolean";
    if (/^-?\d+$/.test(v)) return "bigint";
    if (/^-?\d*\.\d+$/.test(v)) return "decimal(12,2)";
    if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return "date";
    if (/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(v)) return "timestamp";
    return "varchar";
  }

  function parseCSVSchema(text) {
    var lines = text.trim().split(/\r?\n/).filter(function (l) { return l.trim() !== ""; });
    if (!lines.length) throw new Error("generateRows: empty CSV header.");
    var header = splitTopLevel(lines[0], ",").map(function (h) { return unquoteIdent(h.replace(/^"|"$/g, "")); });
    if (header.some(function (h) { return !h; })) {
      throw new Error("generateRows: CSV header has an empty column name: '" + lines[0] + "'.");
    }
    var sampleRows = lines.slice(1, 21).map(function (l) { return splitTopLevel(l, ","); });
    var columns = header.map(function (h, i) {
      var type = null, nullable = false;
      sampleRows.forEach(function (r) {
        var v = (r[i] == null ? "" : String(r[i]).trim().replace(/^"|"$/g, ""));
        if (v === "") { nullable = true; return; }
        var t = inferTypeFromValue(v);
        if (!type) type = t;
        else if (type !== t) {
          if ((type === "bigint" && t === "decimal(12,2)") || (type === "decimal(12,2)" && t === "bigint")) type = "decimal(12,2)";
          else type = "varchar";
        }
      });
      return { name: h, type: type || inferTypeFromName(h), nullable: nullable, primaryKey: false };
    });
    return { name: "sample", columns: columns };
  }

  function normalizeSchema(schema) {
    if (typeof schema === "string") {
      var s = schema.trim();
      if (!s) throw new Error("generateRows: schema is empty. Pass DDL, a CSV header, or {columns:[{name,type}]}.");
      if (/^create\s+/i.test(s)) return parseDDL(s);
      if (s.indexOf(",") !== -1 || /^[A-Za-z_][\w$]*$/.test(s)) return parseCSVSchema(s);
      throw new Error("generateRows: unrecognised schema string. Pass CREATE TABLE DDL or a CSV header like 'order_id,status,total'.");
    }
    if (Array.isArray(schema)) {
      if (!schema.length) throw new Error("generateRows: columns array is empty.");
      return { name: "sample", columns: schema.map(normalizeColumn) };
    }
    if (schema && typeof schema === "object") {
      if (Array.isArray(schema.columns)) {
        if (!schema.columns.length) throw new Error("generateRows: schema.columns is empty.");
        return { name: schema.name || schema.table || "sample", columns: schema.columns.map(normalizeColumn) };
      }
      var keys = Object.keys(schema);
      if (keys.length && keys.every(function (k) { return typeof schema[k] === "string"; })) {
        return { name: "sample", columns: keys.map(function (k) { return normalizeColumn({ name: k, type: schema[k] }); }) };
      }
    }
    throw new Error("generateRows: schema must be DDL text, a CSV header, [{name,type}], {name,columns}, or {column:type}.");
  }

  function normalizeColumn(c) {
    if (typeof c === "string") return { name: c, type: inferTypeFromName(c), nullable: false, primaryKey: false };
    if (!c || typeof c.name !== "string" || !c.name) {
      throw new Error("generateRows: each column needs a name, e.g. {name:'order_id', type:'bigint'}.");
    }
    return {
      name: c.name,
      type: String(c.type || c.data_type || inferTypeFromName(c.name)).toLowerCase(),
      nullable: c.nullable === true,
      primaryKey: !!(c.primaryKey || c.primary_key)
    };
  }

  // ------------------------------------------------------------ value generation

  var FIRST = ["Aarav", "Priya", "Meera", "Rohan", "Sana", "Vikram", "Ananya", "Kiran", "Divya", "Arjun", "Lena", "Marcus", "Sofia", "Tom", "Nina", "Omar"];
  var LAST = ["Sharma", "Reddy", "Patel", "Khan", "Iyer", "Brown", "Garcia", "Kim", "Novak", "Singh", "Das", "Rao"];
  var CITIES = ["Hyderabad", "Bengaluru", "Chennai", "Pune", "Mumbai", "Delhi", "Austin", "Berlin", "Toronto", "Sydney"];
  var COUNTRIES = ["India", "USA", "Germany", "Canada", "Australia", "UK"];
  var REGIONS = ["north", "south", "east", "west", "central"];
  var CATEGORIES = ["electronics", "apparel", "grocery", "books", "sports", "home"];
  var CHANNELS = ["web", "mobile", "store", "partner"];
  var STATUSES = ["pending", "paid", "shipped", "delivered", "cancelled"];
  var PAY_STATUSES = ["initiated", "success", "failed", "refunded"];
  var PLANS = ["free", "basic", "pro", "enterprise"];
  var PRODUCTS = ["widget", "gadget", "notebook", "headphones", "keyboard", "backpack", "bottle", "chair"];
  var WORDS = ["alpha", "bravo", "delta", "echo", "foxtrot", "golf", "hotel", "india", "juliet", "kilo"];

  function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }

  function typeFamily(type) {
    var t = String(type).toLowerCase();
    if (/(bool)/.test(t)) return "boolean";
    if (/(timestamp|datetime)/.test(t)) return "timestamp";
    if (/(^|\s)date(\s|$|\()/.test(t) || t === "date") return "date";
    if (/(uuid|guid)/.test(t)) return "uuid";
    if (/(decimal|numeric|float|double|real|money)/.test(t)) return "decimal";
    if (/(int|bigint|smallint|tinyint|serial|number)/.test(t)) {
      // NUMBER(10,2) is decimal; NUMBER / NUMBER(10) is integer.
      var m = /\(\s*\d+\s*,\s*(\d+)\s*\)/.exec(t);
      if (m && Number(m[1]) > 0) return "decimal";
      return "integer";
    }
    if (/(json|variant|object|array)/.test(t)) return "json";
    return "string";
  }

  function typeParams(type) {
    var m = /\(\s*(\d+)\s*(?:,\s*(\d+)\s*)?\)/.exec(String(type));
    return m ? { a: Number(m[1]), b: m[2] == null ? null : Number(m[2]) } : {};
  }

  function pad(n, w) { var s = String(n); while (s.length < w) s = "0" + s; return s; }

  function genValue(col, i, rng, isFirst) {
    var name = col.name.toLowerCase();
    var fam = typeFamily(col.type);
    var params = typeParams(col.type);

    if (col.primaryKey || name === "id" || /_id$/.test(name)) {
      if (fam === "uuid") return uuid(rng, i);
      if (fam === "string") return name.replace(/_id$/, "") + "_" + (i + 1);
      // FK-looking ids cycle over a smaller parent range so joins match.
      if (!col.primaryKey && name !== "id" && !isFirst) return 1 + Math.floor(rng() * 20);
      return i + 1;
    }

    switch (fam) {
      case "boolean": return rng() < 0.7;
      case "uuid": return uuid(rng, i);
      case "date": {
        var d = new Date(Date.UTC(2026, 0, 1) + Math.floor(rng() * 365) * 86400000);
        return d.toISOString().slice(0, 10);
      }
      case "timestamp": {
        var ts = new Date(Date.UTC(2026, 0, 1) + Math.floor(rng() * 365 * 24 * 3600) * 1000);
        return ts.toISOString().replace("T", " ").slice(0, 19);
      }
      case "integer": {
        var max = 1000;
        if (/(qty|quantity|units|seats)/.test(name)) max = 20;
        else if (/age/.test(name)) return 18 + Math.floor(rng() * 60);
        else if (/year/.test(name)) return 2020 + Math.floor(rng() * 7);
        else if (/month/.test(name)) return 1 + Math.floor(rng() * 12);
        else if (/(count|rank|position)/.test(name)) max = 100;
        var v = Math.floor(rng() * max);
        if (params.a && params.a < 10) v = v % Math.pow(10, params.a);
        return v;
      }
      case "decimal": {
        var scale = params.b == null ? 2 : params.b;
        var hi = /(rate|pct|percent|ratio)/.test(name) ? 1 : 1000;
        var dv = Math.round(rng() * hi * Math.pow(10, scale)) / Math.pow(10, scale);
        if (params.a && scale >= 0) {
          var cap = Math.pow(10, Math.max(0, params.a - scale)) - Math.pow(10, -scale);
          if (dv > cap) dv = Math.round((dv % cap) * Math.pow(10, scale)) / Math.pow(10, scale);
        }
        return dv;
      }
      case "json": return JSON.stringify({ key: pick(rng, WORDS), value: Math.floor(rng() * 100) });
      default: {
        var s;
        if (/email/.test(name)) s = pick(rng, FIRST).toLowerCase() + "." + pick(rng, LAST).toLowerCase() + (i + 1) + "@example.com";
        else if (/(first_name|fname)/.test(name)) s = pick(rng, FIRST);
        else if (/(last_name|lname|surname)/.test(name)) s = pick(rng, LAST);
        else if (/(customer_name|user_name|full_name|^name$|_name$)/.test(name)) s = pick(rng, FIRST) + " " + pick(rng, LAST);
        else if (/city/.test(name)) s = pick(rng, CITIES);
        else if (/country/.test(name)) s = pick(rng, COUNTRIES);
        else if (/region|zone/.test(name)) s = pick(rng, REGIONS);
        else if (/categor/.test(name)) s = pick(rng, CATEGORIES);
        else if (/channel|source|medium/.test(name)) s = pick(rng, CHANNELS);
        else if (/plan|tier|segment/.test(name)) s = pick(rng, PLANS);
        else if (/product|item|sku/.test(name)) s = pick(rng, PRODUCTS) + "-" + (100 + Math.floor(rng() * 900));
        else if (/status|state/.test(name)) s = /pay/.test(name) ? pick(rng, PAY_STATUSES) : pick(rng, STATUSES);
        else if (/currency/.test(name)) s = pick(rng, ["INR", "USD", "EUR"]);
        else if (/phone|mobile/.test(name)) s = "+91" + (7000000000 + Math.floor(rng() * 999999999));
        else if (/url|link/.test(name)) s = "https://example.com/" + pick(rng, WORDS) + "/" + (i + 1);
        else if (/code/.test(name)) s = pick(rng, WORDS).toUpperCase().slice(0, 3) + "-" + (100 + Math.floor(rng() * 900));
        else s = pick(rng, WORDS) + "-" + (i + 1);
        if (params.a && s.length > params.a) s = s.slice(0, params.a);
        return s;
      }
    }
  }

  function uuid(rng, i) {
    function hex(n) { var s = ""; for (var k = 0; k < n; k++) s += "0123456789abcdef"[Math.floor(rng() * 16)]; return s; }
    return hex(8) + "-" + hex(4) + "-4" + hex(3) + "-" + "89ab"[Math.floor(rng() * 4)] + hex(3) + "-" + hex(12);
  }

  /*
   * generateRows(schema, n, seed) -> {name, columns:[{name,type}], rows:[{...}]}
   * n defaults 20, seed defaults 42. Nullable columns (explicit in
   * schema/DDL without NOT NULL) get ~10% deterministic NULLs,
   * except id/primary-key columns.
   */
  function generateRows(schema, n, seed) {
    if (n == null) n = 20;
    if (typeof n !== "number" || !isFinite(n) || Math.floor(n) !== n || n < 0) {
      throw new Error("generateRows: n must be a whole number >= 0, got " + JSON.stringify(n) + ".");
    }
    if (n > MAX_ROWS) {
      throw new Error("generateRows: n=" + n + " exceeds the playground cap of " + MAX_ROWS +
        " rows (in-memory sample data; use a real engine for more).");
    }
    var parsed = normalizeSchema(schema);
    var seen = {};
    parsed.columns.forEach(function (c) {
      var k = c.name.toLowerCase();
      if (seen[k]) throw new Error("generateRows: duplicate column name '" + c.name + "'.");
      seen[k] = true;
    });
    var rng = mulberry32(hashSeed(seed));
    var rows = [];
    for (var i = 0; i < n; i++) {
      var row = {};
      parsed.columns.forEach(function (col, ci) {
        var isId = col.primaryKey || /(^|_)id$/i.test(col.name);
        if (col.nullable && !isId && rng() < 0.1) { row[col.name] = null; return; }
        row[col.name] = genValue(col, i, rng, ci === 0);
      });
      rows.push(row);
    }
    return {
      name: parsed.name,
      columns: parsed.columns.map(function (c) { return { name: c.name, type: c.type }; }),
      rows: rows
    };
  }

  // ------------------------------------------------------------ SQL tokenizer

  var KEYWORDS = {
    select: 1, from: 1, where: 1, group: 1, by: 1, having: 1, order: 1,
    limit: 1, offset: 1, join: 1, inner: 1, on: 1, as: 1, and: 1, or: 1,
    not: 1, in: 1, is: 1, null: 1, like: 1, ilike: 1, between: 1,
    distinct: 1, asc: 1, desc: 1, true: 1, false: 1
  };
  var UNSUPPORTED_KEYWORDS = {
    union: "UNION (set operations)", intersect: "INTERSECT (set operations)",
    except: "EXCEPT (set operations)", minus: "MINUS (set operations)",
    left: "LEFT JOIN (only inner JOIN ... ON equality is supported)",
    right: "RIGHT JOIN (only inner JOIN ... ON equality is supported)",
    full: "FULL JOIN (only inner JOIN ... ON equality is supported)",
    cross: "CROSS JOIN (only inner JOIN ... ON equality is supported)",
    case: "CASE expressions", cast: "CAST", with: "CTEs (WITH ...)",
    over: "window functions (OVER)", partition: "window functions (PARTITION BY)",
    insert: "INSERT (playground is SELECT-only)", update: "UPDATE (playground is SELECT-only)",
    delete: "DELETE (playground is SELECT-only)", create: "DDL (playground is SELECT-only)",
    drop: "DDL (playground is SELECT-only)", alter: "DDL (playground is SELECT-only)",
    truncate: "DDL (playground is SELECT-only)", merge: "MERGE (playground is SELECT-only)",
    qualify: "QUALIFY", pivot: "PIVOT", lateral: "LATERAL joins",
    exists: "EXISTS subqueries", any: "ANY subqueries", all: "ALL subqueries"
  };

  function tokenize(sql) {
    var tokens = [], i = 0;
    while (i < sql.length) {
      var c = sql[i];
      if (/\s/.test(c)) { i++; continue; }
      if (c === "-" && sql[i + 1] === "-") { while (i < sql.length && sql[i] !== "\n") i++; continue; }
      if (c === "/" && sql[i + 1] === "*") {
        var end = sql.indexOf("*/", i + 2);
        if (end === -1) throw new Error("runSelect: unterminated /* comment.");
        i = end + 2; continue;
      }
      if (c === "'") {
        var s = "", j = i + 1;
        while (j < sql.length) {
          if (sql[j] === "'") {
            if (sql[j + 1] === "'") { s += "'"; j += 2; continue; }
            break;
          }
          s += sql[j]; j++;
        }
        if (j >= sql.length) throw new Error("runSelect: unterminated string literal starting at position " + i + ".");
        tokens.push({ t: "string", v: s }); i = j + 1; continue;
      }
      if (c === '"' || c === "`") {
        var e = sql.indexOf(c, i + 1);
        if (e === -1) throw new Error("runSelect: unterminated quoted identifier at position " + i + ".");
        tokens.push({ t: "ident", v: sql.slice(i + 1, e), quoted: true }); i = e + 1; continue;
      }
      if (c === "[") {
        var e2 = sql.indexOf("]", i + 1);
        if (e2 === -1) throw new Error("runSelect: unterminated [identifier] at position " + i + ".");
        tokens.push({ t: "ident", v: sql.slice(i + 1, e2), quoted: true }); i = e2 + 1; continue;
      }
      if (/[0-9]/.test(c) || (c === "." && /[0-9]/.test(sql[i + 1] || ""))) {
        var num = /^[0-9]*\.?[0-9]+(?:[eE][+-]?[0-9]+)?/.exec(sql.slice(i))[0];
        tokens.push({ t: "number", v: Number(num) }); i += num.length; continue;
      }
      if (/[A-Za-z_]/.test(c)) {
        var word = /^[A-Za-z_][\w$]*/.exec(sql.slice(i))[0];
        var lower = word.toLowerCase();
        if (UNSUPPORTED_KEYWORDS[lower]) {
          throw new Error("runSelect: unsupported SQL feature: " + UNSUPPORTED_KEYWORDS[lower] +
            ". Supported: SELECT/FROM/inner JOIN ON/WHERE/GROUP BY/HAVING/ORDER BY/LIMIT with count/sum/avg/min/max.");
        }
        if (KEYWORDS[lower]) tokens.push({ t: "kw", v: lower });
        else tokens.push({ t: "ident", v: word });
        i += word.length; continue;
      }
      var two = sql.slice(i, i + 2);
      if (["<=", ">=", "!=", "<>"].indexOf(two) !== -1) { tokens.push({ t: "op", v: two }); i += 2; continue; }
      if ("=<>(),.*+-/%;".indexOf(c) !== -1) { tokens.push({ t: "op", v: c }); i++; continue; }
      throw new Error("runSelect: unexpected character '" + c + "' at position " + i + ".");
    }
    tokens.push({ t: "eof", v: null });
    return tokens;
  }

  // ------------------------------------------------------------ SQL parser

  function Parser(tokens) { this.tokens = tokens; this.pos = 0; }
  Parser.prototype.peek = function () { return this.tokens[this.pos]; };
  Parser.prototype.next = function () { return this.tokens[this.pos++]; };
  Parser.prototype.isKw = function (kw) { var t = this.peek(); return t.t === "kw" && t.v === kw; };
  Parser.prototype.eatKw = function (kw) { if (this.isKw(kw)) { this.pos++; return true; } return false; };
  Parser.prototype.expectKw = function (kw) {
    if (!this.eatKw(kw)) throw new Error("runSelect: expected " + kw.toUpperCase() + " but found " + describe(this.peek()) + ".");
  };
  Parser.prototype.isOp = function (op) { var t = this.peek(); return t.t === "op" && t.v === op; };
  Parser.prototype.eatOp = function (op) { if (this.isOp(op)) { this.pos++; return true; } return false; };
  Parser.prototype.expectOp = function (op) {
    if (!this.eatOp(op)) throw new Error("runSelect: expected '" + op + "' but found " + describe(this.peek()) + ".");
  };
  function describe(t) {
    if (!t || t.t === "eof") return "end of query";
    return "'" + t.v + "'";
  }

  // Column reference: [table.]column  (table may itself be schema.table in FROM)
  Parser.prototype.parseColRef = function () {
    var t = this.next();
    if (t.t !== "ident") throw new Error("runSelect: expected a column name but found " + describe(t) + ".");
    if (this.eatOp(".")) {
      var t2 = this.next();
      if (t2.t === "op" && t2.v === "*") return { table: t.v, column: "*" };
      if (t2.t !== "ident") throw new Error("runSelect: expected a column name after '" + t.v + ".' but found " + describe(t2) + ".");
      return { table: t.v, column: t2.v };
    }
    return { table: null, column: t.v };
  };

  Parser.prototype.parseSelectItem = function () {
    if (this.eatOp("*")) return { kind: "star", table: null };
    var save = this.pos;
    var t = this.peek();
    // Aggregate call?
    if (t.t === "ident" && this.tokens[this.pos + 1] && this.tokens[this.pos + 1].t === "op" && this.tokens[this.pos + 1].v === "(") {
      var fname = t.v.toLowerCase();
      if (AGGREGATES.indexOf(fname) === -1) {
        throw new Error("runSelect: unsupported function " + t.v.toUpperCase() +
          "(). Supported aggregates: count, sum, avg, min, max. Scalar functions (coalesce, date_trunc, ...) are not supported in the playground.");
      }
      this.next(); this.expectOp("(");
      var distinct = this.eatKw("distinct");
      var arg;
      if (this.eatOp("*")) {
        if (fname !== "count") throw new Error("runSelect: " + fname.toUpperCase() + "(*) is not valid; only COUNT(*).");
        arg = null;
      } else {
        arg = this.parseColRef();
      }
      this.expectOp(")");
      var agg = { kind: "agg", fn: fname, arg: arg, distinct: distinct };
      agg.alias = this.parseOptionalAlias();
      return agg;
    }
    var ref = this.parseColRef();
    if (ref.column === "*") return { kind: "star", table: ref.table };
    // Arithmetic after a column is unsupported, name it.
    if (this.isOp("+") || this.isOp("-") || this.isOp("/") || this.isOp("%") ||
        (this.isOp("*") && this.tokens[this.pos + 1].t !== "eof")) {
      throw new Error("runSelect: unsupported SQL feature: arithmetic expressions. Select plain columns or count/sum/avg/min/max aggregates.");
    }
    var item = { kind: "col", ref: ref };
    item.alias = this.parseOptionalAlias();
    return item;
  };

  Parser.prototype.parseOptionalAlias = function () {
    if (this.eatKw("as")) {
      var t = this.next();
      if (t.t === "ident" || t.t === "string") return t.v;
      throw new Error("runSelect: expected an alias after AS but found " + describe(t) + ".");
    }
    var p = this.peek();
    if (p.t === "ident") { this.next(); return p.v; }
    return null;
  };

  Parser.prototype.parseTableRef = function () {
    if (this.isOp("(")) {
      throw new Error("runSelect: unsupported SQL feature: subquery in FROM. Query a sample table directly.");
    }
    var t = this.next();
    if (t.t !== "ident") throw new Error("runSelect: expected a table name but found " + describe(t) + ".");
    var name = t.v;
    while (this.eatOp(".")) {
      var t2 = this.next();
      if (t2.t !== "ident") throw new Error("runSelect: expected a table name after '.' but found " + describe(t2) + ".");
      name = name + "." + t2.v;
    }
    var alias = this.parseOptionalAlias();
    return { name: name, alias: alias || name.split(".").pop() };
  };

  Parser.prototype.parseOperand = function () {
    var t = this.peek();
    if (t.t === "number") { this.next(); return { kind: "literal", value: t.v }; }
    if (t.t === "string") { this.next(); return { kind: "literal", value: t.v }; }
    if (this.eatKw("true")) return { kind: "literal", value: true };
    if (this.eatKw("false")) return { kind: "literal", value: false };
    if (this.eatKw("null")) return { kind: "literal", value: null };
    if (this.isOp("-")) {
      this.next();
      var n = this.next();
      if (n.t !== "number") throw new Error("runSelect: expected a number after '-' but found " + describe(n) + ".");
      return { kind: "literal", value: -n.v };
    }
    if (this.isOp("(")) {
      throw new Error("runSelect: unsupported SQL feature: subquery / parenthesised expression as a value. Compare a column to a literal or another column.");
    }
    if (t.t === "ident") {
      // Aggregate in WHERE/HAVING handled by caller for HAVING; here plain col.
      return { kind: "col", ref: this.parseColRef() };
    }
    throw new Error("runSelect: expected a value or column but found " + describe(t) + ".");
  };

  Parser.prototype.parsePredicate = function (allowAgg) {
    if (this.eatOp("(")) {
      var inner = this.parseExpr(allowAgg);
      this.expectOp(")");
      return inner;
    }
    if (this.eatKw("not")) return { kind: "not", expr: this.parsePredicate(allowAgg) };

    // Aggregate operand (HAVING): count(*) > 2
    var t = this.peek();
    var left;
    if (allowAgg && t.t === "ident" && AGGREGATES.indexOf(t.v.toLowerCase()) !== -1 &&
        this.tokens[this.pos + 1] && this.tokens[this.pos + 1].v === "(") {
      left = { kind: "aggOperand", item: this.parseSelectItemNoAlias() };
    } else {
      left = this.parseOperand();
    }

    if (this.eatKw("is")) {
      var neg = this.eatKw("not");
      this.expectKw("null");
      return { kind: "isnull", left: left, negated: neg };
    }
    var negated = false;
    if (this.isKw("not")) {
      var after = this.tokens[this.pos + 1];
      if (after && after.t === "kw" && (after.v === "in" || after.v === "like" || after.v === "ilike" || after.v === "between")) {
        this.next(); negated = true;
      }
    }
    if (this.eatKw("in")) {
      this.expectOp("(");
      if (this.isKw("select")) {
        throw new Error("runSelect: unsupported SQL feature: subquery in IN (...). List literal values instead.");
      }
      var values = [];
      do {
        var v = this.parseOperand();
        if (v.kind !== "literal") throw new Error("runSelect: IN (...) lists must contain literal values in the playground.");
        values.push(v.value);
      } while (this.eatOp(","));
      this.expectOp(")");
      return { kind: "in", left: left, values: values, negated: negated };
    }
    if (this.isKw("like") || this.isKw("ilike")) {
      var kw = this.next().v;
      var pat = this.parseOperand();
      if (pat.kind !== "literal" || typeof pat.value !== "string") {
        throw new Error("runSelect: " + kw.toUpperCase() + " needs a string pattern like 'a%'.");
      }
      return { kind: "like", left: left, pattern: pat.value, insensitive: kw === "ilike", negated: negated };
    }
    if (this.eatKw("between")) {
      var lo = this.parseOperand();
      this.expectKw("and");
      var hi = this.parseOperand();
      return { kind: "between", left: left, lo: lo, hi: hi, negated: negated };
    }
    var op = this.peek();
    if (op.t === "op" && ["=", "!=", "<>", ">", "<", ">=", "<="].indexOf(op.v) !== -1) {
      this.next();
      var right = this.parseOperand();
      return { kind: "cmp", op: op.v, left: left, right: right };
    }
    throw new Error("runSelect: expected a comparison (=, !=, >, <, IN, IS NULL, LIKE, BETWEEN) after " +
      (left.kind === "col" ? "'" + left.ref.column + "'" : "value") + " but found " + describe(this.peek()) + ".");
  };

  Parser.prototype.parseSelectItemNoAlias = function () {
    var item = this.parseSelectItem();
    item.alias = null;
    return item;
  };

  Parser.prototype.parseExpr = function (allowAgg) {
    var left = this.parseAnd(allowAgg);
    while (this.eatKw("or")) left = { kind: "or", left: left, right: this.parseAnd(allowAgg) };
    return left;
  };
  Parser.prototype.parseAnd = function (allowAgg) {
    var left = this.parsePredicate(allowAgg);
    while (this.eatKw("and")) left = { kind: "and", left: left, right: this.parsePredicate(allowAgg) };
    return left;
  };

  function parseQuery(sql) {
    if (typeof sql !== "string" || !sql.trim()) {
      throw new Error("runSelect: sql must be a non-empty SELECT string, e.g. \"SELECT status, count(*) FROM orders GROUP BY status\".");
    }
    var p = new Parser(tokenize(sql));
    if (!p.isKw("select")) {
      throw new Error("runSelect: only SELECT queries are supported in the playground, got: " + describe(p.peek()) + ".");
    }
    p.expectKw("select");
    var distinct = p.eatKw("distinct");
    var items = [];
    do { items.push(p.parseSelectItem()); } while (p.eatOp(","));
    p.expectKw("from");
    var from = p.parseTableRef();
    var joins = [];
    for (;;) {
      var isJoin = false;
      if (p.eatKw("inner")) { p.expectKw("join"); isJoin = true; }
      else if (p.eatKw("join")) isJoin = true;
      if (!isJoin) break;
      var jt = p.parseTableRef();
      p.expectKw("on");
      var conds = [];
      do {
        var l = p.parseColRef();
        if (!p.eatOp("=")) {
          throw new Error("runSelect: unsupported JOIN condition: only equality (a.id = b.id) joined by AND is supported.");
        }
        var r = p.parseColRef();
        conds.push({ left: l, right: r });
      } while (p.eatKw("and"));
      if (p.isKw("or")) throw new Error("runSelect: unsupported JOIN condition: OR in ON. Only equality conditions joined by AND.");
      joins.push({ table: jt, conds: conds });
    }
    var where = null;
    if (p.eatKw("where")) where = p.parseExpr(false);
    var groupBy = [];
    if (p.eatKw("group")) {
      p.expectKw("by");
      do { groupBy.push(p.parseColRef()); } while (p.eatOp(","));
    }
    var having = null;
    if (p.eatKw("having")) having = p.parseExpr(true);
    var orderBy = [];
    if (p.eatKw("order")) {
      p.expectKw("by");
      do {
        var ref = p.parseColRef();
        var dir = "asc";
        if (p.eatKw("desc")) dir = "desc"; else p.eatKw("asc");
        orderBy.push({ ref: ref, dir: dir });
      } while (p.eatOp(","));
    }
    var limit = null, offset = 0;
    if (p.eatKw("limit")) {
      var lt = p.next();
      if (lt.t !== "number" || Math.floor(lt.v) !== lt.v || lt.v < 0) {
        throw new Error("runSelect: LIMIT needs a whole number >= 0.");
      }
      limit = lt.v;
      if (p.eatKw("offset")) {
        var ot = p.next();
        if (ot.t !== "number" || Math.floor(ot.v) !== ot.v || ot.v < 0) {
          throw new Error("runSelect: OFFSET needs a whole number >= 0.");
        }
        offset = ot.v;
      }
    }
    p.eatOp(";");
    if (p.peek().t !== "eof") {
      throw new Error("runSelect: unexpected " + describe(p.peek()) + " after end of query. One SELECT statement only.");
    }
    return { distinct: distinct, items: items, from: from, joins: joins, where: where,
             groupBy: groupBy, having: having, orderBy: orderBy, limit: limit, offset: offset };
  }

  // ------------------------------------------------------------ execution

  function normalizeTables(tables) {
    if (!tables || typeof tables !== "object" || Array.isArray(tables)) {
      throw new Error("runSelect: tables must be an object like {orders: rows} or {orders: generateRows(...)}.");
    }
    var out = {};
    Object.keys(tables).forEach(function (name) {
      var v = tables[name];
      var rows, columns = null;
      if (Array.isArray(v)) rows = v;
      else if (v && Array.isArray(v.rows)) { rows = v.rows; columns = v.columns; }
      else throw new Error("runSelect: table '" + name + "' must be an array of row objects or a generateRows() result.");
      rows.forEach(function (r, i) {
        if (!r || typeof r !== "object" || Array.isArray(r)) {
          throw new Error("runSelect: table '" + name + "' row " + i + " is not an object.");
        }
      });
      var cols = [];
      if (columns) cols = columns.map(function (c) { return typeof c === "string" ? c : c.name; });
      else {
        var seen = {};
        rows.forEach(function (r) {
          Object.keys(r).forEach(function (k) { if (!seen[k]) { seen[k] = true; cols.push(k); } });
        });
      }
      out[name] = { name: name, rows: rows, columns: cols };
      // Also reachable by last segment: raw.orders -> orders
      var last = name.split(".").pop();
      if (last !== name && !out[last]) out[last] = out[name];
    });
    if (!Object.keys(out).length) throw new Error("runSelect: no tables provided.");
    return out;
  }

  function lookupTable(tables, ref) {
    var t = tables[ref.name] || tables[ref.name.split(".").pop()];
    if (!t) {
      var names = [];
      Object.keys(tables).forEach(function (k) { if (names.indexOf(tables[k].name) === -1) names.push(tables[k].name); });
      throw new Error("runSelect: unknown table '" + ref.name + "'. Available tables: " + names.join(", ") + ".");
    }
    return { table: t, alias: ref.alias, columns: t.columns };
  }

  // Resolve a col ref against scope [{alias, columns}] -> {alias, column}
  function resolveCol(scope, ref) {
    var matches = [];
    scope.forEach(function (s) {
      if (ref.table && s.alias.toLowerCase() !== ref.table.toLowerCase()) return;
      s.columns.forEach(function (c) {
        if (c.toLowerCase() === ref.column.toLowerCase()) matches.push({ alias: s.alias, column: c });
      });
    });
    if (!matches.length) {
      var avail = scope.map(function (s) { return s.alias + "(" + s.columns.join(", ") + ")"; }).join("; ");
      throw new Error("runSelect: unknown column '" + (ref.table ? ref.table + "." : "") + ref.column + "'. Available: " + avail + ".");
    }
    if (matches.length > 1) {
      throw new Error("runSelect: ambiguous column '" + ref.column + "' (exists in " +
        matches.map(function (m) { return m.alias; }).join(", ") + "). Qualify it, e.g. " + matches[0].alias + "." + matches[0].column + ".");
    }
    return matches[0];
  }

  function coercePair(a, b) {
    if (typeof a === "number" && typeof b === "string" && b.trim() !== "" && isFinite(Number(b))) return [a, Number(b)];
    if (typeof b === "number" && typeof a === "string" && a.trim() !== "" && isFinite(Number(a))) return [Number(a), b];
    if (typeof a === "boolean" && typeof b === "string" && /^(true|false)$/i.test(b)) return [a, b.toLowerCase() === "true"];
    if (typeof b === "boolean" && typeof a === "string" && /^(true|false)$/i.test(a)) return [a.toLowerCase() === "true", b];
    return [a, b];
  }

  function compare(op, a, b) {
    if (a == null || b == null) return false;
    var pair = coercePair(a, b); a = pair[0]; b = pair[1];
    switch (op) {
      case "=": return a === b;
      case "!=": case "<>": return a !== b;
      case ">": return a > b;
      case "<": return a < b;
      case ">=": return a >= b;
      case "<=": return a <= b;
    }
    return false;
  }

  function likeMatch(value, pattern, insensitive) {
    if (value == null) return false;
    var re = "^" + String(pattern).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
      .replace(/%/g, ".*").replace(/_/g, ".") + "$";
    return new RegExp(re, insensitive ? "i" : "").test(String(value));
  }

  function evalOperand(operand, row, scope, groupRows) {
    if (operand.kind === "literal") return operand.value;
    if (operand.kind === "aggOperand") return computeAgg(operand.item, groupRows || [], scope);
    var r = operand.resolved || (operand.resolved = resolveCol(scope, operand.ref));
    return row ? row[r.alias][r.column] : null;
  }

  function evalExpr(expr, row, scope, groupRows) {
    switch (expr.kind) {
      case "and": return evalExpr(expr.left, row, scope, groupRows) && evalExpr(expr.right, row, scope, groupRows);
      case "or": return evalExpr(expr.left, row, scope, groupRows) || evalExpr(expr.right, row, scope, groupRows);
      case "not": return !evalExpr(expr.expr, row, scope, groupRows);
      case "cmp": return compare(expr.op,
        evalOperand(expr.left, row, scope, groupRows),
        evalOperand(expr.right, row, scope, groupRows));
      case "isnull": {
        var v = evalOperand(expr.left, row, scope, groupRows);
        return expr.negated ? v != null : v == null;
      }
      case "in": {
        var iv = evalOperand(expr.left, row, scope, groupRows);
        var found = iv != null && expr.values.some(function (x) { return compare("=", iv, x); });
        return expr.negated ? (iv != null && !found) : found;
      }
      case "like": {
        var lv = evalOperand(expr.left, row, scope, groupRows);
        var m = likeMatch(lv, expr.pattern, expr.insensitive);
        return expr.negated ? (lv != null && !m) : m;
      }
      case "between": {
        var bv = evalOperand(expr.left, row, scope, groupRows);
        var inside = compare(">=", bv, evalOperand(expr.lo, row, scope, groupRows)) &&
                     compare("<=", bv, evalOperand(expr.hi, row, scope, groupRows));
        return expr.negated ? (bv != null && !inside) : inside;
      }
    }
    throw new Error("runSelect: internal: unknown expression " + expr.kind);
  }

  function computeAgg(item, groupRows, scope) {
    if (item.fn === "count" && !item.arg) return groupRows.length;
    var r = item.resolved || (item.resolved = resolveCol(scope, item.arg));
    var vals = [];
    groupRows.forEach(function (row) {
      var v = row[r.alias][r.column];
      if (v != null) vals.push(v);
    });
    if (item.distinct) {
      var seen = {}, uniq = [];
      vals.forEach(function (v) { var k = typeof v + ":" + v; if (!seen[k]) { seen[k] = true; uniq.push(v); } });
      vals = uniq;
    }
    switch (item.fn) {
      case "count": return vals.length;
      case "sum": case "avg": {
        if (!vals.length) return null;
        var sum = 0;
        vals.forEach(function (v) {
          var num = typeof v === "number" ? v : Number(v);
          if (!isFinite(num)) {
            throw new Error("runSelect: " + item.fn.toUpperCase() + "(" + r.column + ") hit non-numeric value " + JSON.stringify(v) + ".");
          }
          sum += num;
        });
        return item.fn === "sum" ? sum : sum / vals.length;
      }
      case "min": return vals.length ? vals.reduce(function (a, b) { return compare("<", b, a) ? b : a; }) : null;
      case "max": return vals.length ? vals.reduce(function (a, b) { return compare(">", b, a) ? b : a; }) : null;
    }
    return null;
  }

  function aggLabel(item) {
    return item.fn + "(" + (item.distinct ? "distinct " : "") + (item.arg ? item.arg.column : "*") + ")";
  }

  /*
   * runSelect(sql, tables) -> {columns, rows, rowCount, ms}
   * tables: {name: rowsArray | generateRowsResult}
   */
  function runSelect(sql, tables) {
    var started = Date.now();
    var q = parseQuery(sql);
    var tableMap = normalizeTables(tables);

    var scope = [lookupTable(tableMap, q.from)];
    q.joins.forEach(function (j) { scope.push(lookupTable(tableMap, j.table)); });
    var aliases = {};
    scope.forEach(function (s) {
      if (aliases[s.alias.toLowerCase()]) {
        throw new Error("runSelect: duplicate table alias '" + s.alias + "'. Alias one of them, e.g. FROM orders o JOIN orders p ON ...");
      }
      aliases[s.alias.toLowerCase()] = true;
    });

    // Expand stars, resolve select items.
    var items = [];
    q.items.forEach(function (item) {
      if (item.kind === "star") {
        var targets = item.table
          ? scope.filter(function (s) { return s.alias.toLowerCase() === item.table.toLowerCase(); })
          : scope;
        if (!targets.length) throw new Error("runSelect: unknown table alias '" + item.table + "' in SELECT " + item.table + ".*.");
        targets.forEach(function (s) {
          s.columns.forEach(function (c) {
            items.push({ kind: "col", ref: { table: s.alias, column: c }, alias: null,
                         resolved: { alias: s.alias, column: c }, outName: c });
          });
        });
      } else if (item.kind === "col") {
        item.resolved = resolveCol(scope, item.ref);
        item.outName = item.alias || item.resolved.column;
        items.push(item);
      } else {
        if (item.arg) item.resolved = resolveCol(scope, item.arg);
        item.outName = item.alias || aggLabel(item);
        items.push(item);
      }
    });
    var outNames = {};
    items.forEach(function (item) {
      if (outNames[item.outName.toLowerCase()]) {
        // Disambiguate join duplicates like real engines' duplicate names,
        // but keep object rows usable: suffix with table alias.
        var base = item.outName;
        if (item.resolved) item.outName = item.resolved.alias + "." + base;
        if (outNames[item.outName.toLowerCase()]) item.outName = base + "_" + Object.keys(outNames).length;
      }
      outNames[item.outName.toLowerCase()] = true;
    });

    var groupResolved = q.groupBy.map(function (ref) { return resolveCol(scope, ref); });
    var hasAgg = items.some(function (i) { return i.kind === "agg"; }) || !!q.having;
    var grouped = q.groupBy.length > 0 || hasAgg;

    if (grouped) {
      items.forEach(function (item) {
        if (item.kind !== "col") return;
        var inGroup = groupResolved.some(function (g) {
          return g.alias === item.resolved.alias && g.column === item.resolved.column;
        });
        if (!inGroup) {
          throw new Error("runSelect: column '" + item.resolved.column + "' must appear in GROUP BY or be wrapped in an aggregate (count/sum/avg/min/max).");
        }
      });
    }
    if (q.having && !grouped) throw new Error("runSelect: HAVING needs GROUP BY or an aggregate.");

    // Build joined rows: {alias: rowObj}
    var joined = scope[0].table.rows.map(function (r) {
      var o = {}; o[scope[0].alias] = r; return o;
    });
    q.joins.forEach(function (j, ji) {
      var right = scope[ji + 1];
      var conds = j.conds.map(function (c) {
        return { left: resolveCol(scope, c.left), right: resolveCol(scope, c.right) };
      });
      var next = [];
      joined.forEach(function (lrow) {
        right.table.rows.forEach(function (rrow) {
          var candidate = {};
          Object.keys(lrow).forEach(function (k) { candidate[k] = lrow[k]; });
          candidate[right.alias] = rrow;
          var ok = conds.every(function (c) {
            return compare("=", candidate[c.left.alias][c.left.column],
                                candidate[c.right.alias][c.right.column]);
          });
          if (ok) next.push(candidate);
        });
      });
      joined = next;
    });

    if (q.where) {
      joined = joined.filter(function (row) { return evalExpr(q.where, row, scope, null); });
    }

    var outRows;
    if (!grouped) {
      outRows = joined.map(function (row) {
        var o = {};
        items.forEach(function (item) { o[item.outName] = row[item.resolved.alias][item.resolved.column]; });
        return { out: o, src: row };
      });
    } else {
      var groups = [], byKey = {};
      if (!q.groupBy.length) {
        groups.push({ keyVals: [], rows: joined });
      } else {
        joined.forEach(function (row) {
          var keyVals = groupResolved.map(function (g) { return row[g.alias][g.column]; });
          var key = JSON.stringify(keyVals);
          if (!byKey[key]) { byKey[key] = { keyVals: keyVals, rows: [] }; groups.push(byKey[key]); }
          byKey[key].rows.push(row);
        });
      }
      outRows = [];
      groups.forEach(function (g) {
        var rep = g.rows[0] || null;
        if (q.having && !evalExpr(q.having, rep, scope, g.rows)) return;
        var o = {};
        items.forEach(function (item) {
          if (item.kind === "agg") o[item.outName] = computeAgg(item, g.rows, scope);
          else o[item.outName] = rep ? rep[item.resolved.alias][item.resolved.column] : null;
        });
        outRows.push({ out: o, src: rep });
      });
    }

    if (q.distinct) {
      var seenD = {}, deduped = [];
      outRows.forEach(function (r) {
        var k = JSON.stringify(items.map(function (i) { return r.out[i.outName]; }));
        if (!seenD[k]) { seenD[k] = true; deduped.push(r); }
      });
      outRows = deduped;
    }

    if (q.orderBy.length) {
      var orderSpec = q.orderBy.map(function (o) {
        // Alias/output name wins, else source column.
        var match = items.filter(function (i) { return i.outName.toLowerCase() === o.ref.column.toLowerCase() && !o.ref.table; })[0];
        if (match) return { outName: match.outName, dir: o.dir };
        return { resolved: resolveCol(scope, o.ref), dir: o.dir };
      });
      outRows = outRows.map(function (r, idx) { return { r: r, idx: idx }; })
        .sort(function (a, b) {
          for (var i = 0; i < orderSpec.length; i++) {
            var spec = orderSpec[i];
            var av = spec.outName ? a.r.out[spec.outName]
              : (a.r.src ? a.r.src[spec.resolved.alias][spec.resolved.column] : null);
            var bv = spec.outName ? b.r.out[spec.outName]
              : (b.r.src ? b.r.src[spec.resolved.alias][spec.resolved.column] : null);
            var cmp = 0;
            if (av == null && bv == null) cmp = 0;
            else if (av == null) cmp = spec.dir === "asc" ? 1 : -1;
            else if (bv == null) cmp = spec.dir === "asc" ? -1 : 1;
            else {
              var pair = coercePair(av, bv);
              cmp = pair[0] < pair[1] ? -1 : pair[0] > pair[1] ? 1 : 0;
              if (spec.dir === "desc") cmp = -cmp;
            }
            if (cmp !== 0) return cmp;
          }
          return a.idx - b.idx;
        })
        .map(function (x) { return x.r; });
    }

    if (q.offset) outRows = outRows.slice(q.offset);
    if (q.limit != null) outRows = outRows.slice(0, q.limit);

    var rows = outRows.map(function (r) { return r.out; });
    return {
      columns: items.map(function (i) { return i.outName; }),
      rows: rows,
      rowCount: rows.length,
      ms: Date.now() - started
    };
  }

  return {
    generateRows: generateRows,
    runSelect: runSelect,
    parseSchema: normalizeSchema,
    MAX_ROWS: MAX_ROWS,
    AGGREGATES: AGGREGATES.slice(),
    SUPPORTED: "SELECT cols/*, FROM, inner JOIN ON equality, WHERE (=,!=,<>,>,<,>=,<=,AND/OR/NOT,IN,IS NULL,LIKE/ILIKE,BETWEEN), GROUP BY + count/sum/avg/min/max, HAVING, ORDER BY, LIMIT/OFFSET, DISTINCT"
  };
});
