/*
 * Stackpile DE tools: migration accelerators.
 *
 * Three deterministic converters for the work engineers actually get
 * handed during a warehouse migration:
 *  1. convertDialect(sql, from) — Oracle/Teradata/SQLServer/MySQL/
 *     Postgres SQL -> Snowflake SQL, rule by rule.
 *  2. storedProcToDbt(procSql) — stored procedure -> dbt model
 *     skeletons + reconciliation tests.
 *  3. etlMappingToDbt(text) — Informatica/Talend/SSIS mapping
 *     description -> dbt model CTEs + schema.yml tests.
 *
 * Honesty rules (accelerator_tool_depth skill):
 *  - every rewrite is recorded in `conversions` with a count;
 *  - anything not safely convertible is left in place, flagged in
 *    `flags`, and a `-- TODO(migrate):` comment is prepended to the
 *    output — never silently dropped or guessed;
 *  - string literals and comments are never rewritten;
 *  - garbage input throws loudly with a working example.
 *
 * UMD: window.DeMigrate in browser, module.exports in Node tests.
 */
(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.DeMigrate = api;
})(typeof self !== "undefined" ? self : typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var DIALECTS = ["oracle", "teradata", "sqlserver", "mysql", "postgres"];

  // ---------------------------------------------------------- utilities
  // Mask string literals and comments so rewrites never touch them.
  function mask(sql) {
    var store = [];
    var out = sql.replace(/--[^\n]*|\/\*[\s\S]*?\*\/|'(?:[^']|'')*'|"(?:[^"]|"")*"/g, function (m) {
      store.push(m);
      return "\u0001" + (store.length - 1) + "\u0001";
    });
    return { sql: out, store: store };
  }
  function unmask(sql, store) {
    return sql.replace(/\u0001(\d+)\u0001/g, function (_, i) { return store[+i]; });
  }
  // Split a function argument list on top-level commas.
  function splitArgs(s) {
    var args = [], depth = 0, cur = "";
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      if (c === "(") depth++;
      else if (c === ")") depth--;
      if (c === "," && depth === 0) { args.push(cur.trim()); cur = ""; }
      else cur += c;
    }
    if (cur.trim() !== "" || args.length) args.push(cur.trim());
    return args;
  }
  function matchParen(sql, openIdx) {
    var depth = 0;
    for (var i = openIdx; i < sql.length; i++) {
      if (sql[i] === "(") depth++;
      else if (sql[i] === ")") { depth--; if (depth === 0) return i; }
    }
    return -1;
  }
  // Replace calls NAME(...) using fn(argsArray) -> replacement|null (keep).
  function replaceFn(sql, name, fn, counter) {
    var re = new RegExp("\\b" + name + "\\s*\\(", "gi");
    var out = "", last = 0, m;
    while ((m = re.exec(sql)) !== null) {
      var open = sql.indexOf("(", m.index);
      var close = matchParen(sql, open);
      if (close < 0) break;
      var args = splitArgs(sql.slice(open + 1, close));
      var rep = fn(args);
      if (rep === null || rep === undefined) continue;
      out += sql.slice(last, m.index) + rep;
      last = close + 1;
      re.lastIndex = close + 1;
      if (counter) counter.n++;
    }
    return out + sql.slice(last);
  }
  function countReplace(sql, re, rep, counter) {
    return sql.replace(re, function () {
      counter.n++;
      var args = Array.prototype.slice.call(arguments);
      return typeof rep === "function" ? rep.apply(null, args) : rep;
    });
  }
  function unquoteUnit(u) {
    return u.trim().replace(/^'(.*)'$/, "$1").replace(/^"(.*)"$/, "$1");
  }

  // ------------------------------------------------------- convertDialect
  function convertDialect(sql, from) {
    if (typeof sql !== "string" || !sql.trim()) {
      throw new Error("convertDialect needs SQL text. Example: convertDialect(\"SELECT NVL(a,0) FROM t\", \"oracle\")");
    }
    from = String(from || "").toLowerCase();
    if (DIALECTS.indexOf(from) < 0) {
      throw new Error("Unknown source dialect '" + from + "'. Supported: " + DIALECTS.join(", ") + " (target is always snowflake).");
    }
    var masked = mask(sql);
    var s = masked.sql;
    var conversions = [], flags = [];
    function conv(rule, detail, fn) {
      var counter = { n: 0 };
      s = fn(counter);
      if (counter.n) conversions.push({ rule: rule, detail: detail, count: counter.n });
    }
    function flag(code, message) { flags.push({ code: code, message: message }); }

    // ---- common to several dialects
    conv("nvl", "NVL(a,b) -> COALESCE(a,b)", function (c) {
      return replaceFn(s, "NVL", function (a) { return a.length === 2 ? "COALESCE(" + a[0] + ", " + a[1] + ")" : null; }, c);
    });
    conv("nvl2", "NVL2(a,b,c) -> IFF(a IS NOT NULL, b, c)", function (c) {
      return replaceFn(s, "NVL2", function (a) { return a.length === 3 ? "IFF(" + a[0] + " IS NOT NULL, " + a[1] + ", " + a[2] + ")" : null; }, c);
    });
    conv("ifnull-isnull", "IFNULL/ISNULL(a,b) -> COALESCE(a,b)", function (c) {
      var t = replaceFn(s, "IFNULL", function (a) { return a.length === 2 ? "COALESCE(" + a[0] + ", " + a[1] + ")" : null; }, c);
      return replaceFn(t, "ISNULL", function (a) { return a.length === 2 ? "COALESCE(" + a[0] + ", " + a[1] + ")" : null; }, c);
    });
    conv("decode", "DECODE(x, v1, r1, ..., default) -> CASE x WHEN v1 THEN r1 ... ELSE default END", function (c) {
      return replaceFn(s, "DECODE", function (a) {
        if (a.length < 3) return null;
        var parts = ["CASE " + a[0]];
        var i = 1;
        for (; i + 1 < a.length; i += 2) parts.push("WHEN " + a[i] + " THEN " + a[i + 1]);
        if (i < a.length) parts.push("ELSE " + a[i]);
        parts.push("END");
        return parts.join(" ");
      }, c);
    });
    conv("sysdate", "SYSDATE/SYSTIMESTAMP -> CURRENT_TIMESTAMP()", function (c) {
      var t = countReplace(s, /\bSYSTIMESTAMP\b/gi, "CURRENT_TIMESTAMP()", c);
      return countReplace(t, /\bSYSDATE\b/gi, "CURRENT_TIMESTAMP()", c);
    });
    conv("getdate", "GETDATE()/GETUTCDATE()/NOW() -> CURRENT_TIMESTAMP()", function (c) {
      var t = countReplace(s, /\bGETUTCDATE\s*\(\s*\)/gi, "CURRENT_TIMESTAMP()", c);
      t = countReplace(t, /\bGETDATE\s*\(\s*\)/gi, "CURRENT_TIMESTAMP()", c);
      return countReplace(t, /\bNOW\s*\(\s*\)/gi, "CURRENT_TIMESTAMP()", c);
    });
    conv("dual", "FROM DUAL removed (Snowflake needs no dummy table)", function (c) {
      return countReplace(s, /\bFROM\s+DUAL\b/gi, "", c);
    });
    conv("minus", "MINUS -> EXCEPT", function (c) {
      return countReplace(s, /\bMINUS\b/gi, "EXCEPT", c);
    });
    conv("len", "LEN(x) -> LENGTH(x)", function (c) {
      return replaceFn(s, "LEN", function (a) { return a.length === 1 ? "LENGTH(" + a[0] + ")" : null; }, c);
    });
    conv("charindex", "CHARINDEX(needle, haystack) -> POSITION(needle IN haystack)", function (c) {
      return replaceFn(s, "CHARINDEX", function (a) {
        return a.length >= 2 ? "POSITION(" + a[0] + " IN " + a[1] + ")" : null;
      }, c);
    });
    conv("instr", "INSTR(haystack, needle) -> POSITION(needle IN haystack)", function (c) {
      return replaceFn(s, "INSTR", function (a) {
        if (a.length === 2) return "POSITION(" + a[1] + " IN " + a[0] + ")";
        if (a.length > 2) { flag("instr-args", "INSTR with start/occurrence args has no direct Snowflake POSITION equivalent — converted first two args only, verify."); return "POSITION(" + a[1] + " IN " + a[0] + ")"; }
        return null;
      }, c);
    });
    conv("trunc-date", "TRUNC(date) -> DATE_TRUNC(day, date)", function (c) {
      return replaceFn(s, "TRUNC", function (a) { return a.length === 1 ? "DATE_TRUNC(day, " + a[0] + ")" : null; }, c);
    });
    conv("zeroifnull", "ZEROIFNULL(x) -> COALESCE(x, 0); NULLIFZERO(x) -> NULLIF(x, 0)", function (c) {
      var t = replaceFn(s, "ZEROIFNULL", function (a) { return "COALESCE(" + a[0] + ", 0)"; }, c);
      return replaceFn(t, "NULLIFZERO", function (a) { return "NULLIF(" + a[0] + ", 0)"; }, c);
    });
    conv("string-agg", "STRING_AGG(x, sep) -> LISTAGG(x, sep)", function (c) {
      return replaceFn(s, "STRING_AGG", function (a) { return a.length >= 2 ? "LISTAGG(" + a[0] + ", " + a[1] + ")" : null; }, c);
    });
    conv("substring-from", "SUBSTRING(x FROM a FOR b) -> SUBSTRING(x, a, b)", function (c) {
      return countReplace(s, /\bSUBSTRING\s*\(\s*([^()]+?)\s+FROM\s+([^()]+?)\s+FOR\s+([^()]+?)\s*\)/gi,
        function (_, x, a, b) { return "SUBSTRING(" + x.trim() + ", " + a.trim() + ", " + b.trim() + ")"; }, c);
    });

    // DATEADD/DATEDIFF: Snowflake order is (part, n, date) / (part, start, end).
    if (from === "mysql") {
      conv("date-add-interval", "DATE_ADD(d, INTERVAL n UNIT) -> DATEADD(unit, n, d)", function (c) {
        var t = replaceFn(s, "DATE_ADD", function (a) {
          var m = a.length === 2 && a[1].match(/^INTERVAL\s+(-?\d+)\s+(\w+)$/i);
          return m ? "DATEADD(" + m[2].toLowerCase() + ", " + m[1] + ", " + a[0] + ")" : null;
        }, c);
        return replaceFn(t, "DATE_SUB", function (a) {
          var m = a.length === 2 && a[1].match(/^INTERVAL\s+(-?\d+)\s+(\w+)$/i);
          return m ? "DATEADD(" + m[2].toLowerCase() + ", " + (-(+m[1])) + ", " + a[0] + ")" : null;
        }, c);
      });
      conv("datediff-2arg", "MySQL DATEDIFF(a, b) = a-b days -> DATEDIFF(day, b, a)", function (c) {
        return replaceFn(s, "DATEDIFF", function (a) {
          return a.length === 2 ? "DATEDIFF(day, " + a[1] + ", " + a[0] + ")" : null;
        }, c);
      });
      conv("if-fn", "IF(cond, a, b) -> IFF(cond, a, b)", function (c) {
        return replaceFn(s, "IF", function (a) { return a.length === 3 ? "IFF(" + a.join(", ") + ")" : null; }, c);
      });
      conv("limit-offset", "LIMIT offset, count -> LIMIT count OFFSET offset", function (c) {
        return countReplace(s, /\bLIMIT\s+(\d+)\s*,\s*(\d+)/gi,
          function (_, off, cnt) { return "LIMIT " + cnt + " OFFSET " + off; }, c);
      });
      conv("backticks", "backtick identifiers -> double-quoted identifiers", function (c) {
        return countReplace(s, /`([^`]+)`/g, function (_, id) { return '"' + id + '"'; }, c);
      });
      if (/\|\|/.test(s)) flag("concat-or", "MySQL || is logical OR by default (concat only with PIPES_AS_CONCAT); Snowflake || is concatenation — verify each ||.");
    } else {
      conv("dateadd-unit", "DATEADD/DATEDIFF quoted unit unquoted (Snowflake arg order matches)", function (c) {
        var t = replaceFn(s, "DATEADD", function (a) {
          return a.length === 3 ? "DATEADD(" + unquoteUnit(a[0]) + ", " + a[1] + ", " + a[2] + ")" : null;
        }, c);
        return replaceFn(t, "DATEDIFF", function (a) {
          return a.length === 3 ? "DATEDIFF(" + unquoteUnit(a[0]) + ", " + a[1] + ", " + a[2] + ")" : null;
        }, c);
      });
    }

    // TOP n -> LIMIT n (sqlserver/teradata)
    if (from === "sqlserver" || from === "teradata") {
      var topLimit = null;
      conv("top", "SELECT TOP n -> SELECT ... LIMIT n", function (c) {
        return countReplace(s, /\b(?:SELECT|SEL)\s+(DISTINCT\s+)?TOP\s+(\d+)(\s+PERCENT)?/gi, function (_, d, n, pct) {
          if (pct) flag("top-percent", "TOP " + n + " PERCENT has no LIMIT equivalent — converted to LIMIT " + n + ", fix manually.");
          topLimit = n;
          return "SELECT " + (d || "");
        }, c);
      });
      if (topLimit !== null && !/\bLIMIT\b/i.test(s)) {
        s = s.replace(/;?\s*$/, "") + "\nLIMIT " + topLimit;
      }
    }
    if (from === "sqlserver") {
      conv("brackets", "[identifier] -> \"identifier\"", function (c) {
        return countReplace(s, /\[([^\]]+)\]/g, function (_, id) { return '"' + id + '"'; }, c);
      });
      conv("nolock", "WITH (NOLOCK) removed (Snowflake reads are snapshot-consistent)", function (c) {
        return countReplace(s, /\bWITH\s*\(\s*NOLOCK\s*\)/gi, "", c);
      });
      conv("convert-fn", "CONVERT(type, expr) -> expr::type", function (c) {
        return replaceFn(s, "CONVERT", function (a) {
          if (a.length === 2) return a[1] + "::" + a[0];
          if (a.length === 3) { flag("convert-style", "CONVERT style " + a[2] + " dropped — verify date/number formatting."); return a[1] + "::" + a[0]; }
          return null;
        }, c);
      });
      conv("n-string", "N'...' national string prefix removed", function (c) {
        // strings are masked; N prefix sits before the placeholder
        return countReplace(s, /\bN(\u0001\d+\u0001)/g, function (_, ph) { return ph; }, c);
      });
    }
    if (from === "teradata") {
      conv("sel", "SEL -> SELECT", function (c) {
        return countReplace(s, /^\s*SEL\b/gim, "SELECT", c);
      });
      conv("index-fn", "INDEX(haystack, needle) -> POSITION(needle IN haystack)", function (c) {
        return replaceFn(s, "INDEX", function (a) {
          return a.length === 2 ? "POSITION(" + a[1] + " IN " + a[0] + ")" : null;
        }, c);
      });
    }
    if (from === "oracle") {
      // ROWNUM <= n / < n as sole or AND-ed predicate -> LIMIT
      var rnLimit = null;
      conv("rownum", "WHERE ROWNUM <= n -> LIMIT n", function (c) {
        var t = countReplace(s, /\bWHERE\s+ROWNUM\s*<=\s*(\d+)\s*(?=;|$)/gi, function (_, n) { rnLimit = +n; return ""; }, c);
        t = countReplace(t, /\bWHERE\s+ROWNUM\s*<\s*(\d+)\s*(?=;|$)/gi, function (_, n) { rnLimit = +n - 1; return ""; }, c);
        t = countReplace(t, /\bAND\s+ROWNUM\s*<=\s*(\d+)/gi, function (_, n) { rnLimit = +n; return ""; }, c);
        return t;
      });
      if (rnLimit !== null && !/\bLIMIT\b/i.test(s)) s = s.replace(/;?\s*$/, "") + "\nLIMIT " + rnLimit;
      if (/\bROWNUM\b/i.test(s)) flag("rownum-complex", "Remaining ROWNUM use (ordering/pagination semantics differ) — rewrite with ROW_NUMBER() or LIMIT manually.");
    }

    // ---- flagged, never silently converted
    var FLAG_PATTERNS = [
      [/\bCONNECT\s+BY\b/i, "connect-by", "Oracle CONNECT BY hierarchy — rewrite as recursive CTE."],
      [/\(\s*\+\s*\)/, "outer-join-plus", "Oracle (+) outer-join syntax — rewrite as LEFT JOIN."],
      [/\bDBMS_\w+/i, "dbms-package", "DBMS_* package call has no Snowflake equivalent."],
      [/\bUTL_\w+/i, "utl-package", "UTL_* package call has no Snowflake equivalent."],
      [/\/\*\+/, "optimizer-hint", "Optimizer hint comment — Snowflake ignores most hints; remove deliberately."],
      [/\bNEXTVAL\b/i, "sequence-nextval", "Sequence NEXTVAL syntax differs in Snowflake (<seq>.NEXTVAL) — verify."],
      [/\bAUTO_INCREMENT\b/i, "auto-increment", "AUTO_INCREMENT -> Snowflake AUTOINCREMENT/IDENTITY column property."],
      [/\bON\s+DUPLICATE\s+KEY\b/i, "on-duplicate-key", "ON DUPLICATE KEY UPDATE -> rewrite as MERGE."],
      [/\bRETURNING\b/i, "returning", "RETURNING clause not supported the same way in Snowflake."],
      [/\bSERIAL\b/i, "serial", "SERIAL -> Snowflake AUTOINCREMENT."],
      [/\bIDENTITY\s*\(/i, "identity", "IDENTITY(seed, step) -> Snowflake AUTOINCREMENT START/INCREMENT."],
      [/@@\w+/, "at-at-var", "@@system variable has no direct Snowflake equivalent."],
      [/\bEXEC(?:UTE)?\s+\w/i, "exec", "EXEC stored-procedure call — migrate the procedure separately."],
      [/\bCURSOR\b/i, "cursor", "CURSOR logic — rewrite set-based or as Snowflake scripting."],
      [/\bVOLATILE\s+TABLE\b/i, "volatile-table", "Teradata VOLATILE TABLE -> Snowflake TEMPORARY TABLE."],
      [/\bSAMPLE\s+\d/i, "sample", "Teradata SAMPLE -> Snowflake SAMPLE/TABLESAMPLE syntax differs; verify."],
      [/\bGENERATE_SERIES\b/i, "generate-series", "generate_series -> Snowflake GENERATOR/TABLE(FLATTEN(...)) rewrite."],
      [/->>?/, "json-operator", "JSON -> / ->> operator -> Snowflake colon path syntax (col:field)."],
      [/\bPIVOT\b/i, "pivot-check", "PIVOT exists in Snowflake but syntax/aggregation semantics differ — verify."],
      [/\bTO_CHAR\s*\([^)]*,\s*\u0001/i, "to-char-format", "TO_CHAR format model may differ in Snowflake — verify format string."],
      [/\bTO_DATE\s*\([^)]*,\s*\u0001/i, "to-date-format", "TO_DATE format model may differ in Snowflake — verify format string."]
    ];
    FLAG_PATTERNS.forEach(function (fp) {
      if (fp[0].test(s)) flag(fp[1], fp[2]);
    });
    if (from !== "mysql" && /\|\|/.test(s)) {
      conversions.push({ rule: "concat", detail: "|| concatenation is valid Snowflake — kept as-is", count: (s.match(/\|\|/g) || []).length });
    }

    var out = unmask(s, masked.store).replace(/[ \t]+\n/g, "\n").trim();
    var todos = flags.map(function (f) { return f.message; });
    if (flags.length) {
      out = flags.map(function (f) { return "-- TODO(migrate): " + f.message; }).join("\n") + "\n" + out;
    }
    return { sql: out, from: from, to: "snowflake", conversions: conversions, flags: flags, todos: todos };
  }

  // ------------------------------------------------------ storedProcToDbt
  function sanitizeName(raw) {
    var last = String(raw).replace(/["`[\]]/g, "").split(".").pop();
    return last.toLowerCase().replace(/[^a-z0-9_]/g, "_").replace(/^_+|_+$/g, "") || "model";
  }
  function splitStatements(sql) {
    var masked = mask(sql);
    var parts = masked.sql.split(";");
    return parts.map(function (p) { return unmask(p, masked.store).trim(); }).filter(Boolean);
  }

  function storedProcToDbt(procSql) {
    if (typeof procSql !== "string" || !procSql.trim()) {
      throw new Error("storedProcToDbt needs procedure SQL. Example: \"CREATE PROCEDURE load_orders AS BEGIN INSERT INTO fct_orders SELECT ...; END\"");
    }
    var assumptions = [], todos = [], flags = [];
    var nameM = procSql.match(/CREATE\s+(?:OR\s+REPLACE\s+)?(?:PROCEDURE|PROC)\s+([\w."]+)/i);
    var procedure = nameM ? sanitizeName(nameM[1]) : null;
    if (!procedure) assumptions.push("No CREATE PROCEDURE header found — treated input as procedure body.");
    if (/\bCURSOR\b|\bLOOP\b|\bWHILE\b/i.test(procSql)) {
      flags.push({ code: "procedural-loop", message: "Cursor/loop logic present — rewrite set-based; skeleton below covers only the DML statements found." });
    }
    if (/\bIF\b[\s\S]*?\bTHEN\b/i.test(procSql)) {
      flags.push({ code: "conditional", message: "IF/THEN branching present — model the branches explicitly (separate models or CASE), skeleton does not branch." });
    }
    if (/@\w+|:\w+|\$\w+/.test(procSql.replace(/'(?:[^']|'')*'/g, ""))) {
      todos.push("Procedure variables/parameters found — replace with dbt vars: {{ var('name') }} and pass via --vars.");
    }
    if (/\b(COMMIT|ROLLBACK|BEGIN\s+TRAN)/i.test(procSql)) {
      assumptions.push("Transaction control (COMMIT/ROLLBACK) dropped — dbt runs each model in its own transaction.");
    }

    var models = [], tests = [], seen = {};
    function addModel(target, kind, bodySql, cols) {
      var name = sanitizeName(target);
      if (seen[name]) { todos.push("Multiple writes to " + target + " — merged into one model skeleton '" + name + "'; review write order."); return seen[name]; }
      var materialized = (kind === "merge" || kind === "update") ? "incremental" : "table";
      var header = "-- Migrated from stored procedure" + (procedure ? " " + procedure : "") + " (" + kind + " into " + target + ")\n" +
        "-- TODO(migrate): replace raw table names with {{ ref() }} / {{ source() }}\n" +
        "{{ config(materialized='" + materialized + "'" +
        (materialized === "incremental" ? ", unique_key='TODO_unique_key'" : "") + ") }}\n\n";
      var model = { name: name, target: target, kind: kind, columns: cols || [], sql: header + bodySql };
      seen[name] = model;
      models.push(model);
      return model;
    }

    splitStatements(procSql).forEach(function (stmt) {
      var m;
      if ((m = stmt.match(/CREATE\s+(?:GLOBAL\s+)?(?:TEMP(?:ORARY)?|VOLATILE)\s+TABLE\s+([\w."]+)(?:\s+AS)?\s*([\s\S]*)/i))) {
        addModel(m[1], "temp-table", m[2].trim() || "-- TODO: temp table definition was not a SELECT");
        assumptions.push("Temp table " + m[1] + " became staging model '" + sanitizeName(m[1]) + "' — consider inlining as a CTE.");
      } else if ((m = stmt.match(/INSERT\s+INTO\s+([\w."]+)\s*(\(([^)]*)\))?\s*([\s\S]*)/i))) {
        var cols = m[3] ? m[3].split(",").map(function (x) { return x.trim(); }) : [];
        var body = m[4].trim();
        if (!/^SELECT|^WITH/i.test(body)) {
          todos.push("INSERT into " + m[1] + " uses VALUES/non-SELECT — skeleton keeps it verbatim; convert to a seed or SELECT.");
          body = "-- original statement:\n-- " + stmt.replace(/\n/g, "\n-- ");
        }
        addModel(m[1], "insert", body, cols);
      } else if ((m = stmt.match(/MERGE\s+INTO\s+([\w."]+)[\s\S]*?USING\s+([\s\S]*?)\s+ON\s+([\s\S]*)/i))) {
        addModel(m[1], "merge",
          "-- MERGE source and join condition preserved; dbt incremental merge needs the SELECT below\n" +
          "-- merge condition: " + m[3].split(/\bWHEN\b/i)[0].trim() + "\n" +
          "select * from " + m[2].trim().replace(/^\(|\)$/g, "") + "\n-- TODO(migrate): list explicit columns and set unique_key from the merge condition");
        todos.push("MERGE into " + m[1] + ": set unique_key from merge condition and verify WHEN MATCHED/NOT MATCHED semantics map to dbt incremental.");
      } else if ((m = stmt.match(/UPDATE\s+([\w."]+)\s+SET\s+([\s\S]*)/i))) {
        addModel(m[1], "update",
          "-- UPDATE preserved as comment; express as incremental model or snapshot\n-- " + stmt.replace(/\n/g, "\n-- ") +
          "\nselect * from " + m[1] + "\n-- TODO(migrate): rewrite UPDATE as merge/incremental logic");
        todos.push("UPDATE on " + m[1] + " needs manual rewrite (incremental merge or snapshot) — skeleton is a placeholder.");
      } else if ((m = stmt.match(/DELETE\s+FROM\s+([\w."]+)([\s\S]*)/i))) {
        todos.push("DELETE FROM " + m[1] + (m[2].trim() ? " " + m[2].trim() : "") + " — express as incremental filter/merge condition, not a dbt model.");
      } else if (/TRUNCATE\s+TABLE/i.test(stmt)) {
        assumptions.push("TRUNCATE dropped — dbt table materialization rebuilds the table.");
      }
    });

    if (!models.length) {
      throw new Error("No INSERT/MERGE/UPDATE/temp-table statements found to migrate. Paste the procedure body with its DML, e.g. INSERT INTO fct_orders SELECT ...;");
    }
    // Reconciliation tests: legacy target vs new model.
    models.forEach(function (model) {
      var numeric = model.columns.filter(function (c) { return /amount|total|qty|quantity|revenue|price|cost|count/i.test(c); });
      var sums = numeric.map(function (c) {
        return ",\n       sum(" + c + ") as sum_" + c;
      }).join("");
      var cmp = numeric.map(function (c) {
        return "\n    or abs(coalesce(l.sum_" + c + ",0) - coalesce(n.sum_" + c + ",0)) > 0.01";
      }).join("");
      tests.push({
        name: "reconcile_" + model.name,
        sql: "-- Reconciliation: legacy " + model.target + " vs new dbt model (fails if rows returned)\n" +
          "with legacy as (\n  select count(*) as row_count" + sums + "\n  from " + model.target + "  -- TODO: point at legacy snapshot\n),\n" +
          "new_model as (\n  select count(*) as row_count" + sums + "\n  from {{ ref('" + model.name + "') }}\n)\n" +
          "select * from legacy l cross join new_model n\nwhere l.row_count <> n.row_count" + cmp + "\n"
      });
      if (!numeric.length) todos.push("Reconciliation for " + model.name + " checks row count only — add sum checks on measure columns.");
    });
    flags.forEach(function (f) { todos.push(f.message); });
    return { procedure: procedure, models: models, tests: tests, assumptions: assumptions, todos: todos, flags: flags };
  }

  // ------------------------------------------------------- etlMappingToDbt
  var TRANSFORM_KEYWORDS = [
    ["source", /\b(source|sq_|source qualifier|input)\b/i],
    ["filter", /\b(filter|fil_|where)\b/i],
    ["joiner", /\b(joiner|jnr_|join)\b/i],
    ["lookup", /\b(lookup|lkp_)\b/i],
    ["aggregator", /\b(aggregator|agg_|group by|aggregate)\b/i],
    ["expression", /\b(expression|exp_|derived|compute)\b/i],
    ["router", /\b(router|rtr_|route)\b/i],
    ["sorter", /\b(sorter|srt_|sort)\b/i],
    ["target", /\b(target|output|load)\b/i]
  ];
  function etlMappingToDbt(text) {
    if (typeof text !== "string" || !text.trim()) {
      throw new Error("etlMappingToDbt needs a mapping description. Example:\nSource: raw.orders (order_id, status, amount)\nFilter: status != 'cancelled'\nAggregator: group by status, sum(amount) as revenue\nTarget: fct_orders (key: order_id)");
    }
    var assumptions = [], todos = [], transformations = [];
    var source = null, sourceCols = [], target = null, key = null;
    var filters = [], joins = [], lookups = [], aggregates = [], expressions = [], routes = [], sorts = [];

    text.split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean).forEach(function (line) {
      var m;
      if ((m = line.match(/^(?:source|sq_\w*|input)\s*[:\-]\s*([\w."]+)\s*(?:\(([^)]*)\))?/i))) {
        source = m[1];
        if (m[2]) sourceCols = m[2].split(",").map(function (x) { return x.trim(); }).filter(Boolean);
        transformations.push({ type: "source", detail: line });
      } else if ((m = line.match(/^(?:target|output|load)\s*[:\-]\s*([\w."]+)\s*(?:\(([^)]*)\))?/i))) {
        target = m[1];
        if (m[2]) {
          var km = m[2].match(/key\s*[:=]\s*(\w+)/i);
          if (km) key = km[1];
        }
        transformations.push({ type: "target", detail: line });
      } else if ((m = line.match(/^(?:filter|fil_\w*|where)\s*[:\-]\s*(.+)/i))) {
        filters.push(m[1]); transformations.push({ type: "filter", detail: line });
      } else if ((m = line.match(/^(?:joiner|jnr_\w*|join)\s*[:\-]\s*(.+)/i))) {
        joins.push(m[1]); transformations.push({ type: "joiner", detail: line });
      } else if ((m = line.match(/^(?:lookup|lkp_\w*)\s*[:\-]\s*(.+)/i))) {
        lookups.push(m[1]); transformations.push({ type: "lookup", detail: line });
      } else if ((m = line.match(/^(?:aggregator|agg_\w*|aggregate|group by)\s*[:\-]\s*(.+)/i))) {
        aggregates.push(m[1]); transformations.push({ type: "aggregator", detail: line });
      } else if ((m = line.match(/^(?:expression|exp_\w*|derived|compute)\s*[:\-]\s*(.+)/i))) {
        expressions.push(m[1]); transformations.push({ type: "expression", detail: line });
      } else if ((m = line.match(/^(?:router|rtr_\w*|route)\s*[:\-]\s*(.+)/i))) {
        routes.push(m[1]); transformations.push({ type: "router", detail: line });
      } else if ((m = line.match(/^(?:sorter|srt_\w*|sort)\s*[:\-]\s*(.+)/i))) {
        sorts.push(m[1]); transformations.push({ type: "sorter", detail: line });
      } else if ((m = line.match(/^key\s*[:\-]\s*(\w+)/i))) {
        key = m[1];
      } else {
        // Unlabelled line: classify by keyword, else flag as unplaced.
        var placed = false;
        for (var i = 0; i < TRANSFORM_KEYWORDS.length; i++) {
          if (TRANSFORM_KEYWORDS[i][1].test(line)) {
            transformations.push({ type: TRANSFORM_KEYWORDS[i][0], detail: line });
            todos.push("Unlabelled line classified as " + TRANSFORM_KEYWORDS[i][0] + " — verify: \"" + line + "\"");
            placed = true;
            break;
          }
        }
        if (!placed) todos.push("Could not place mapping line — convert manually: \"" + line + "\"");
      }
    });

    if (!source && !target) {
      throw new Error("No Source:/Target: found. Describe the mapping like:\nSource: raw.orders (order_id, status, amount)\nFilter: status != 'cancelled'\nTarget: fct_orders (key: order_id)");
    }
    if (!source) { source = "TODO_source_table"; todos.push("No source named — placeholder TODO_source_table used."); }
    if (!target) { target = "TODO_target_model"; todos.push("No target named — placeholder TODO_target_model used."); }
    var modelName = sanitizeName(target);

    var ctes = [];
    ctes.push("source as (\n    select " + (sourceCols.length ? sourceCols.join(", ") : "* -- TODO: list explicit columns") +
      "\n    from {{ source('raw', '" + sanitizeName(source) + "') }}  -- TODO: confirm source name\n)");
    assumptions.push("Source " + source + " mapped to dbt source('raw', '" + sanitizeName(source) + "') — confirm database/schema declaration.");
    var prev = "source";
    if (filters.length) {
      ctes.push("filtered as (\n    select * from " + prev + "\n    where " + filters.join("\n      and ") + "\n)");
      prev = "filtered";
    }
    joins.forEach(function (j, i) {
      var jm = j.match(/([\w."]+)\s+on\s+(.+)/i);
      var cte = "joined" + (joins.length > 1 ? "_" + (i + 1) : "");
      if (jm) {
        ctes.push(cte + " as (\n    select " + prev + ".*  -- TODO: list joined columns explicitly\n    from " + prev +
          "\n    join {{ ref('" + sanitizeName(jm[1]) + "') }} on " + jm[2].trim() + "\n)");
      } else {
        ctes.push(cte + " as (\n    select * from " + prev + "\n    -- TODO(migrate): joiner condition not parseable: " + j + "\n)");
        todos.push("Joiner not parseable as '<table> on <condition>': \"" + j + "\"");
      }
      prev = cte;
    });
    lookups.forEach(function (l, i) {
      var lm = l.match(/([\w."]+)\s+on\s+(.+)/i);
      var cte = "looked_up" + (lookups.length > 1 ? "_" + (i + 1) : "");
      if (lm) {
        ctes.push(cte + " as (\n    select " + prev + ".*  -- TODO: add lookup columns, guard against duplicate lookup keys\n    from " + prev +
          "\n    left join {{ ref('" + sanitizeName(lm[1]) + "') }} on " + lm[2].trim() + "\n)");
        assumptions.push("Lookup on " + lm[1] + " became LEFT JOIN — Informatica lookup returns first match; verify lookup keys are unique or dedupe.");
      } else {
        ctes.push(cte + " as (\n    select * from " + prev + "\n    -- TODO(migrate): lookup not parseable: " + l + "\n)");
        todos.push("Lookup not parseable as '<table> on <condition>': \"" + l + "\"");
      }
      prev = cte;
    });
    if (expressions.length) {
      var exprCols = expressions.map(function (e) {
        var em = e.match(/^(\w+)\s*:?=\s*(.+)$/);
        if (em) return "        " + em[2].trim() + " as " + em[1];
        todos.push("Expression not in 'name = expr' form — kept as TODO: \"" + e + "\"");
        return "        -- TODO(migrate): " + e;
      });
      ctes.push("derived as (\n    select\n        *,\n" + exprCols.join(",\n") + "\n    from " + prev + "\n)");
      prev = "derived";
    }
    if (aggregates.length) {
      var aggText = aggregates.join("; ");
      var gm = aggText.match(/group by\s+([\w,\s]+?)(?:,|;|$)/i);
      var measures = aggText.replace(/group by\s+[\w,\s]+?(?:,|;|$)/i, "").trim().replace(/^[,;]\s*/, "");
      if (gm) {
        var dims = gm[1].split(",").map(function (x) { return x.trim(); }).filter(Boolean);
        ctes.push("aggregated as (\n    select\n        " + dims.join(",\n        ") +
          (measures ? ",\n        " + measures : "") +
          "\n    from " + prev + "\n    group by " + dims.join(", ") + "\n)");
      } else {
        ctes.push("aggregated as (\n    select " + (measures || "*") + "\n    from " + prev + "\n    -- TODO(migrate): aggregator group-by columns not stated: " + aggText + "\n)");
        todos.push("Aggregator without 'group by <cols>' — grain unknown, not guessed.");
      }
      prev = "aggregated";
    }
    if (routes.length) {
      todos.push("Router present (" + routes.join("; ") + ") — dbt has no router; split into one model per route with its filter, or keep one model + route column.");
    }
    if (sorts.length) assumptions.push("Sorter (" + sorts.join("; ") + ") dropped — warehouse result order is not guaranteed; add ORDER BY in consuming query if needed.");

    var sql = "-- Migrated ETL mapping -> dbt model " + modelName + "\n" +
      "{{ config(materialized='table') }}\n\nwith " + ctes.join(",\n\n") +
      "\n\nselect * from " + prev + "\n";

    var schemaYml = "version: 2\n\nmodels:\n  - name: " + modelName + "\n" +
      "    description: \"Migrated from ETL mapping (source: " + source + ") — TODO: describe grain\"\n";
    if (key) {
      schemaYml += "    columns:\n      - name: " + key + "\n        tests:\n          - unique\n          - not_null\n";
    } else {
      todos.push("No target key stated — add unique/not_null tests on the grain key in schema.yml.");
      schemaYml += "    # TODO: add columns with unique/not_null tests on the grain key\n";
    }
    return {
      model: { name: modelName, target: target, source: source, sql: sql },
      schemaYml: schemaYml,
      transformations: transformations,
      assumptions: assumptions,
      todos: todos
    };
  }

  return {
    DIALECTS: DIALECTS,
    convertDialect: convertDialect,
    storedProcToDbt: storedProcToDbt,
    etlMappingToDbt: etlMappingToDbt
  };
});
