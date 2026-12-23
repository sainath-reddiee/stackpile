/*
 * de-validate.js — deterministic in-browser validation for generated DE
 * artifacts (UMD: window.DeValidate / module.exports). Pure, zero deps,
 * no network, no execution: structural checks plus heuristic semantic
 * prompt-coverage (validateSemantic), never a substitute for dbt
 * compile / warehouse parse / python -m py_compile.
 *
 * Every validator returns { ok, errors: [{line, message}], warnings:
 * [{line, message}] } with 1-based lines. Errors = will not parse/run
 * as written; warnings = suspicious but possibly intentional.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.DeValidate = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  function result(errors, warnings) {
    return { ok: errors.length === 0, errors: errors, warnings: warnings };
  }
  function lineOf(text, index) {
    var n = 1;
    for (var i = 0; i < index && i < text.length; i++) if (text[i] === "\n") n++;
    return n;
  }
  function guard(code, errors) {
    if (typeof code !== "string") { errors.push({ line: 1, message: "Input is not a string." }); return false; }
    if (!code.trim()) { errors.push({ line: 1, message: "Input is empty." }); return false; }
    return true;
  }

  /* Replace string/comment contents with spaces (newlines kept) so
   * structural scans never see brackets/keywords inside literals. */
  function blankSql(code, errors) {
    var out = code.split(""), i = 0, n = code.length;
    while (i < n) {
      var c = code[i], d = code[i + 1] || "";
      if (c === "-" && d === "-") { while (i < n && code[i] !== "\n") out[i++] = " "; }
      else if (c === "/" && d === "*") {
        var start = i; out[i++] = " "; out[i++] = " ";
        while (i < n && !(code[i] === "*" && code[i + 1] === "/")) { if (code[i] !== "\n") out[i] = " "; i++; }
        if (i >= n) errors.push({ line: lineOf(code, start), message: "Unterminated /* */ comment." });
        else { out[i++] = " "; out[i++] = " "; }
      } else if (c === "'" || c === '"' || c === "`") {
        var q = c, s0 = i;
        // Keep a placeholder token where the literal was: blanking to
        // spaces turned IN ('a','b') / '(a, b)' clustering strings into
        // a phantom trailing comma before ')'. A literal is a value (0),
        // a quoted identifier is a name (x).
        out[i++] = q === "'" ? "0" : "x";
        var closed = false;
        while (i < n) {
          if (code[i] === q) {
            if (code[i + 1] === q) { out[i] = " "; out[i + 1] = " "; i += 2; continue; }
            out[i++] = " "; closed = true; break;
          }
          if (code[i] !== "\n") out[i] = " ";
          i++;
        }
        if (!closed) errors.push({ line: lineOf(code, s0), message: "Unterminated " + (q === "'" ? "string literal" : "quoted identifier") + " starting here." });
      } else i++;
    }
    return out.join("");
  }

  function checkBalance(blanked, code, errors, label) {
    var pairs = { ")": "(", "]": "[", "}": "{" }, stack = [];
    for (var i = 0; i < blanked.length; i++) {
      var c = blanked[i];
      if (c === "(" || c === "[" || c === "{") stack.push({ c: c, i: i });
      else if (pairs[c]) {
        if (!stack.length || stack[stack.length - 1].c !== pairs[c]) {
          errors.push({ line: lineOf(code, i), message: "Unmatched '" + c + "' in " + label + "." });
        } else stack.pop();
      }
    }
    stack.forEach(function (s) {
      errors.push({ line: lineOf(code, s.i), message: "Unclosed '" + s.c + "' in " + label + "." });
    });
  }

  var SQL_KNOWN_FUNCTIONS = {};
  ("count sum avg min max coalesce nullif cast try_cast date_trunc dateadd datediff date_add date_sub " +
   "current_date current_timestamp now lower upper trim length concat substring substr replace split_part " +
   "round floor ceil ceiling abs mod power sqrt exp ln log row_number rank dense_rank lag lead first_value " +
   "last_value ntile array_agg listagg string_agg json_extract parse_json to_date to_timestamp to_char " +
   "year month day hour minute second extract iff ifnull nvl decode case when exists in between like " +
   "qualify over partition window within group distinct all any some union intersect except values select from where and or not " +
   "regexp_like regexp_replace startswith endswith contains initcap lpad rpad reverse repeat uuid " +
   "md5 sha2 hash approx_count_distinct median stddev variance bool_and bool_or every generate_series " +
   "unnest flatten lateral pivot unpivot tablesample limit offset fetch clustering_information").split(" ")
    .forEach(function (f) { SQL_KNOWN_FUNCTIONS[f] = true; });

  function validateSql(code, opts) {
    opts = opts || {};
    var errors = [], warnings = [];
    if (!guard(code, errors)) return result(errors, warnings);
    var blanked = blankSql(code, errors);
    checkBalance(blanked, code, errors, "SQL");
    var lower = blanked.toLowerCase();

    // Trailing / doubled commas.
    var m, reTrail = /,\s*(from\b|where\b|group\s+by\b|order\s+by\b|having\b|limit\b|\)|;|$)/g;
    while ((m = reTrail.exec(lower))) {
      // ", )" inside a function call arg list is also an error in SQL.
      errors.push({ line: lineOf(code, m.index), message: "Trailing comma before '" + m[1].trim() + "'." });
    }
    var reDouble = /,\s*,/g;
    while ((m = reDouble.exec(lower))) {
      errors.push({ line: lineOf(code, m.index), message: "Doubled comma." });
    }

    // Statement structure.
    var first = lower.match(/[a-z_]+/);
    var starters = { select: 1, with: 1, insert: 1, update: 1, delete: 1, merge: 1, create: 1, alter: 1, drop: 1, copy: 1, truncate: 1, grant: 1 };
    if (!first) errors.push({ line: 1, message: "No SQL statement found." });
    else if (!starters[first[0]]) {
      errors.push({ line: lineOf(code, first.index), message: "Statement starts with '" + first[0] + "' — expected select/with/insert/update/delete/merge/create." });
    }
    var hasSelect = /\bselect\b/.test(lower), hasFrom = /\bfrom\b/.test(lower);
    if (hasSelect && !hasFrom && !/\bselect\s+(\d|current_|now\b)/.test(lower)) {
      warnings.push({ line: lineOf(code, lower.indexOf("select")), message: "SELECT without FROM — valid for constants, suspicious for a model." });
    }
    // Clause order on the outermost statement (first occurrences).
    var clauses = ["from", "where", "group by", "having", "order by", "limit"];
    var seen = -1, seenName = "";
    clauses.forEach(function (cl) {
      var idx = lower.search(new RegExp("\\b" + cl.replace(" ", "\\s+") + "\\b"));
      if (idx === -1) return;
      if (idx < seen) {
        errors.push({ line: lineOf(code, idx), message: "Clause '" + cl + "' appears before '" + seenName + "' — clause order is FROM → WHERE → GROUP BY → HAVING → ORDER BY → LIMIT." });
      } else { seen = idx; seenName = cl; }
    });
    if (/\bwhere\b/.test(lower) && !hasFrom) {
      errors.push({ line: lineOf(code, lower.search(/\bwhere\b/)), message: "WHERE without FROM." });
    }
    if (/\bselect\s+from\b/.test(lower)) {
      errors.push({ line: lineOf(code, lower.search(/\bselect\s+from\b/)), message: "SELECT with no columns before FROM." });
    }
    if (/\bselect\s+\*/.test(lower) && !opts.allowSelectStar) {
      warnings.push({ line: lineOf(code, lower.search(/\bselect\s+\*/)), message: "select * — column list is implicit; schema changes flow through silently." });
    }

    // Unknown functions (flag list, warning: UDFs exist).
    // SQL keywords can precede "(" (e.g. "x as (select ...)", "in (...)",
    // "join (...)") — they are never function names.
    var SQL_KEYWORDS = {};
    ("as on using join left right inner outer full cross natural union intersect except " +
     "in exists case when then else end and or not between like ilike is null true false " +
     "select from where group order having limit offset qualify window over partition rows " +
     "range unbounded preceding following current row exclude ties no others within distinct " +
     "all any some values into insert update delete merge create table view alter drop " +
     "primary key foreign references check constraint default generated identity by nulls cluster").split(" ")
      .forEach(function (k) { SQL_KEYWORDS[k] = true; });
    var fnRe = /\b([a-z_][a-z0-9_]*)\s*\(/g, flagged = {};
    while ((m = fnRe.exec(lower))) {
      var name = m[1];
      if (SQL_KNOWN_FUNCTIONS[name] || SQL_KEYWORDS[name] || flagged[name]) continue;
      if (/\b(with|,)\s*$/.test(lower.slice(Math.max(0, m.index - 12), m.index))) continue; // CTE name
      flagged[name] = true;
      warnings.push({ line: lineOf(code, m.index), message: "Unknown function '" + name + "' — verify it exists in your warehouse (or it is a UDF/CTE)." });
    }
    return result(errors, warnings);
  }

  /* ---------------- YAML subset ---------------- */
  function validateYaml(code, opts) {
    opts = opts || {};
    var errors = [], warnings = [];
    if (!guard(code, errors)) return result(errors, warnings);
    var lines = code.split("\n");
    var stack = [{ indent: -1, keys: {} }]; // mapping scopes
    var seenIndents = { 0: true };
    lines.forEach(function (raw, idx) {
      var line = idx + 1;
      if (/^\s*\t/.test(raw) || /\t/.test(raw.replace(/#.*$/, ""))) {
        errors.push({ line: line, message: "Tab character in YAML indentation — YAML forbids tabs; use spaces." });
        return;
      }
      if (/^\s*#/.test(raw)) return; // full-line comment
      var stripped = raw.replace(/\s+#.*$/, "").trim();
      if (!stripped || stripped === "---" || stripped === "...") return;
      var indent = raw.match(/^ */)[0].length;
      if (indent % 2 === 1) {
        warnings.push({ line: line, message: "Odd indentation (" + indent + " spaces) — consistent 2-space steps are the convention." });
      }
      while (stack.length > 1 && indent < stack[stack.length - 1].indent) stack.pop();
      var top = stack[stack.length - 1];
      if (indent > top.indent && !seenIndents[indent] && top.indent !== -1 && indent - top.indent > 4) {
        warnings.push({ line: line, message: "Indentation jumps from " + top.indent + " to " + indent + " spaces — check nesting." });
      }
      seenIndents[indent] = true;

      var isItem = stripped === "-" || stripped.indexOf("- ") === 0;
      var content = isItem ? stripped.slice(1).trim() : stripped;
      var kv = content.match(/^([^:\s][^:]*?):(\s+(.*))?$/);
      if (kv && !/^https?$/.test(kv[1])) {
        var key = kv[1].replace(/^["']|["']$/g, "");
        var scopeIndent = isItem ? indent + 2 : indent;
        if (isItem || indent !== top.indent) {
          stack.push({ indent: scopeIndent, keys: {} });
          top = stack[stack.length - 1];
        }
        if (top.keys[key]) {
          errors.push({ line: line, message: "Duplicate key '" + key + "' in the same mapping (first seen on line " + top.keys[key] + ")." });
        } else top.keys[key] = line;
        if (kv[3] && /:\s/.test(kv[3]) && !/^["']/.test(kv[3]) && kv[3].indexOf("://") === -1 && !/^\{/.test(kv[3])) {
          warnings.push({ line: line, message: "Value for '" + key + "' contains ': ' unquoted — quote it if it is a plain string." });
        }
      } else if (!isItem && indent === 0 && stripped.indexOf(":") === -1) {
        errors.push({ line: line, message: "Top-level line is not a 'key:' mapping or list item: '" + stripped.slice(0, 60) + "'." });
      }
    });

    var kind = opts.kind || (/(^|\n)checks for\s/.test(code) ? "soda"
      : /(^|\n)(models|sources|unit_tests|semantic_models|metrics|exposures|saved_queries|version):/.test(code) ? "schema" : "generic");
    if (kind === "soda") {
      var checksFor = code.match(/^checks for\s+([^\s:]+)\s*:/m);
      if (!checksFor) errors.push({ line: 1, message: "Soda checks must start with 'checks for <table>:'." });
      lines.forEach(function (raw, idx) {
        var s = raw.trim();
        if (s.indexOf("- ") !== 0) return;
        var body = s.slice(2);
        if (/^(row_count|missing_count|duplicate_count|invalid_count|freshness|schema|failed rows|user defined query)\b/.test(body)) return;
        if (/^[a-z_]+\s*:/.test(body)) return; // nested named check keys
        warnings.push({ line: idx + 1, message: "Unrecognised Soda check '" + body.slice(0, 60) + "' — verify SodaCL syntax." });
      });
    } else if (kind === "schema") {
      if (!/^version:\s*2\s*$/m.test(code)) {
        warnings.push({ line: 1, message: "dbt schema.yml should declare 'version: 2'." });
      }
      if (!/^(models|sources|unit_tests|semantic_models|metrics|exposures|saved_queries):/m.test(code)) {
        errors.push({ line: 1, message: "dbt YAML needs a top-level 'models:', 'sources:', 'unit_tests:', 'semantic_models:' or 'metrics:' block." });
      }
      // Shape checks for the non-model dbt YAML kinds, so a unit-test
      // or semantic-layer file is not rejected for lacking models:.
      if (/^unit_tests:/m.test(code) &&
          !(/^\s+model:\s*\S+/m.test(code) && /^\s+given:/m.test(code) &&
            /^\s+expect:/m.test(code))) {
        warnings.push({ line: 1, message: "unit_tests entries should declare model:, given: and expect:." });
      }
      if (/^semantic_models:/m.test(code) &&
          !(/^\s+model:\s*\S+/m.test(code) &&
            /^\s+(entities|dimensions|measures):/m.test(code))) {
        warnings.push({ line: 1, message: "semantic_models entries should declare model: plus entities:/dimensions:/measures:." });
      }
      if (/^metrics:/m.test(code) && !/^\s+type:\s*\S+/m.test(code)) {
        warnings.push({ line: 1, message: "metrics entries should declare a type: (simple/ratio/cumulative/derived)." });
      }
      var modelBlocks = code.split(/\n(?=\s*- name:)/);
      modelBlocks.forEach(function (block) {
        if (/columns:/.test(block) && !/- name:/.test(block.split("columns:")[1] || "")) {
          warnings.push({ line: 1, message: "A 'columns:' block lists no '- name:' entries." });
        }
      });
      var names = {}, nm;
      var nameRe = /^\s*- name:\s*(\S+)\s*$/gm;
      while ((nm = nameRe.exec(code))) {
        // Only flag duplicates at model level (2-space indent in practice
        // is ambiguous with columns, so this stays a warning).
        if (names[nm[1]]) warnings.push({ line: lineOf(code, nm.index), message: "Name '" + nm[1] + "' appears more than once — duplicate model/column entry?" });
        names[nm[1]] = true;
      }
    }
    return result(errors, warnings);
  }

  /* ---------------- Python ---------------- */
  function blankPython(code, errors) {
    var out = code.split(""), i = 0, n = code.length;
    while (i < n) {
      var c = code[i];
      if (c === "#") { while (i < n && code[i] !== "\n") out[i++] = " "; }
      else if (c === "'" || c === '"') {
        var triple = code.substr(i, 3) === c + c + c, q = triple ? c + c + c : c, s0 = i;
        for (var k = 0; k < q.length; k++) out[i++] = " ";
        var closed = false;
        while (i < n) {
          if (code[i] === "\\") { out[i] = " "; if (code[i + 1] && code[i + 1] !== "\n") out[i + 1] = " "; i += 2; continue; }
          if (code.substr(i, q.length) === q) { for (var j = 0; j < q.length; j++) out[i++] = " "; closed = true; break; }
          if (code[i] === "\n" && !triple) break;
          if (code[i] !== "\n") out[i] = " ";
          i++;
        }
        if (!closed) errors.push({ line: lineOf(code, s0), message: "Unterminated string literal starting here." });
      } else i++;
    }
    return out.join("");
  }

  function validatePython(code) {
    var errors = [], warnings = [];
    if (!guard(code, errors)) return result(errors, warnings);
    var blanked = blankPython(code, errors);
    checkBalance(blanked, code, errors, "Python");
    var lines = blanked.split("\n"), rawLines = code.split("\n");
    var indentStack = [0], prevOpener = null, sawTab = false, sawSpaceIndent = false;
    var depth = 0;
    lines.forEach(function (raw, idx) {
      var line = idx + 1;
      var depthBefore = depth;
      for (var i = 0; i < raw.length; i++) {
        if ("([{".indexOf(raw[i]) !== -1) depth++;
        else if (")]}".indexOf(raw[i]) !== -1) depth--;
      }
      var stripped = raw.trim();
      if (!stripped) return;
      var lead = rawLines[idx].match(/^[ \t]*/)[0];
      if (lead.indexOf("\t") !== -1) sawTab = true;
      if (lead.indexOf(" ") !== -1) sawSpaceIndent = true;
      if (depthBefore > 0) return; // continuation line: no indent rules

      var indent = lead.replace(/\t/g, "    ").length;
      if (prevOpener !== null) {
        if (indent <= prevOpener.indent) {
          errors.push({ line: line, message: "Expected an indented block after line " + prevOpener.line + " ('" + prevOpener.text + "')." });
        }
        prevOpener = null;
      }
      if (indent > indentStack[indentStack.length - 1]) {
        indentStack.push(indent);
      } else {
        while (indentStack.length > 1 && indent < indentStack[indentStack.length - 1]) indentStack.pop();
        if (indent !== indentStack[indentStack.length - 1]) {
          errors.push({ line: line, message: "Indentation (" + indent + " spaces) does not match any outer block level (" + indentStack.join(", ") + ")." });
          indentStack.push(indent);
        }
      }
      var opener = stripped.match(/^(def|class|if|elif|else|for|while|with|try|except|finally)\b/);
      if (opener) {
        if (!/:\s*$/.test(stripped) && depth <= depthBefore) {
          errors.push({ line: line, message: "Missing ':' at end of '" + opener[1] + "' statement." });
        } else if (/:\s*$/.test(stripped)) {
          prevOpener = { indent: indent, line: line, text: stripped.slice(0, 50) };
        }
        if (opener[1] === "def" && !/^def\s+[A-Za-z_]\w*\s*\(/.test(stripped)) {
          errors.push({ line: line, message: "Malformed function definition — expected 'def name(args):'." });
        }
        if (opener[1] === "class" && !/^class\s+[A-Za-z_]\w*/.test(stripped)) {
          errors.push({ line: line, message: "Malformed class definition — expected 'class Name:'." });
        }
        if ((opener[1] === "if" || opener[1] === "elif" || opener[1] === "while") &&
            /[^=!<>+\-*/%&|^]=(?!=)/.test(stripped.replace(/^(if|elif|while)\b/, ""))) {
          warnings.push({ line: line, message: "Single '=' in a condition — did you mean '=='?" });
        }
      }
      if (/^(import|from)\b/.test(stripped) &&
          !/^(import\s+[\w.]+(\s+as\s+\w+)?(\s*,\s*[\w.]+(\s+as\s+\w+)?)*|from\s+[\w.]+\s+import\s+.+)$/.test(stripped)) {
        errors.push({ line: line, message: "Malformed import statement: '" + stripped.slice(0, 60) + "'." });
      }
      if (/;\s*$/.test(stripped)) {
        warnings.push({ line: line, message: "Trailing semicolon — legal Python, usually a leftover." });
      }
    });
    if (prevOpener !== null) {
      errors.push({ line: prevOpener.line, message: "Block opened here has no body." });
    }
    if (sawTab && sawSpaceIndent) {
      warnings.push({ line: 1, message: "Mixed tabs and spaces in indentation — Python 3 rejects inconsistent mixing." });
    }
    return result(errors, warnings);
  }

  /* ---------------- dbt model ---------------- */
  function validateDbtModel(code, opts) {
    opts = opts || {};
    var errors = [], warnings = [];
    if (!guard(code, errors)) return result(errors, warnings);

    // Jinja balance.
    [["{{", "}}"], ["{%", "%}"], ["{#", "#}"]].forEach(function (pair) {
      var idx = 0, stack = [];
      while (idx < code.length) {
        var open = code.indexOf(pair[0], idx), close = code.indexOf(pair[1], idx);
        if (open === -1 && close === -1) break;
        if (close !== -1 && (open === -1 || close < open)) {
          if (!stack.length) errors.push({ line: lineOf(code, close), message: "Jinja close '" + pair[1] + "' without matching '" + pair[0] + "'." });
          else stack.pop();
          idx = close + 2;
        } else { stack.push(open); idx = open + 2; }
      }
      stack.forEach(function (o) {
        errors.push({ line: lineOf(code, o), message: "Unclosed Jinja '" + pair[0] + "' — missing '" + pair[1] + "'." });
      });
    });

    // config() parse.
    var config = {}, cfgMatch = code.match(/\{\{\s*config\(([\s\S]*?)\)\s*\}\}/);
    if (/\bconfig\s*\(/.test(code) && !cfgMatch) {
      errors.push({ line: lineOf(code, code.search(/\bconfig\s*\(/)), message: "config(...) is not a well-formed {{ config(...) }} block." });
    }
    if (cfgMatch) {
      var kvRe = /(\w+)\s*=\s*('([^']*)'|"([^"]*)"|\[([^\]]*)\]|[^,)]+)/g, km;
      while ((km = kvRe.exec(cfgMatch[1]))) {
        config[km[1]] = (km[3] !== undefined ? km[3] : km[4] !== undefined ? km[4] : (km[5] !== undefined ? km[5] : km[2].trim()));
      }
      var validMat = { table: 1, view: 1, incremental: 1, ephemeral: 1, materialized_view: 1 };
      if (config.materialized && !validMat[config.materialized]) {
        errors.push({ line: lineOf(code, cfgMatch.index), message: "Unknown materialized='" + config.materialized + "' — expected table/view/incremental/ephemeral." });
      }
      if (config.materialized === "incremental" && !config.unique_key) {
        warnings.push({ line: lineOf(code, cfgMatch.index), message: "Incremental model without unique_key — append-only; re-runs can duplicate rows." });
      }
    } else {
      warnings.push({ line: 1, message: "No {{ config(...) }} block — materialization falls back to project defaults." });
    }

    // ref / source resolution.
    var refs = [], sources = [], m;
    var refRe = /\bref\(\s*['"]([^'"]+)['"]\s*(?:,\s*['"]([^'"]+)['"]\s*)?\)/g;
    while ((m = refRe.exec(code))) refs.push({ pkg: m[2] ? m[1] : null, name: m[2] || m[1], line: lineOf(code, m.index) });
    var srcRe = /\bsource\(\s*['"]([^'"]+)['"]\s*,\s*['"]([^'"]+)['"]\s*\)/g;
    while ((m = srcRe.exec(code))) sources.push({ source: m[1], table: m[2], line: lineOf(code, m.index) });
    if (/\bref\(\s*[^'")\s]/.test(code)) {
      warnings.push({ line: lineOf(code, code.search(/\bref\(\s*[^'")\s]/)), message: "ref() with a non-literal argument — lineage tools cannot resolve it statically." });
    }
    if (opts.knownModels) {
      refs.forEach(function (r) {
        if (!r.pkg && opts.knownModels.indexOf(r.name) === -1) {
          errors.push({ line: r.line, message: "ref('" + r.name + "') does not resolve to a known model." });
        }
      });
    }
    if (opts.knownSources) {
      sources.forEach(function (s) {
        var key = s.source + "." + s.table;
        if (opts.knownSources.indexOf(key) === -1 && opts.knownSources.indexOf(s.source) === -1) {
          errors.push({ line: s.line, message: "source('" + s.source + "', '" + s.table + "') is not in the declared sources list." });
        }
      });
    }
    if (!refs.length && !sources.length) {
      warnings.push({ line: 1, message: "No ref()/source() found — hardcoded relations break lineage and environment promotion." });
    }

    // is_incremental guard.
    var usesThis = /\{\{\s*this\s*\}\}/.test(code);
    var guardUsed = /\bis_incremental\s*\(\s*\)/.test(code);
    if (config.materialized === "incremental" && usesThis && !guardUsed) {
      warnings.push({ line: lineOf(code, code.search(/\{\{\s*this\s*\}\}/)), message: "{{ this }} used without an is_incremental() guard ({% if is_incremental() %}) — first run will fail because the table does not exist yet." });
    }
    if (guardUsed && config.materialized && config.materialized !== "incremental") {
      warnings.push({ line: lineOf(code, code.search(/\bis_incremental/)), message: "is_incremental() guard in a '" + config.materialized + "' model — the guarded branch never runs." });
    }

    // SQL structure with Jinja neutralised.
    var sqlOnly = code
      .replace(/\{#[\s\S]*?#\}/g, " ")
      .replace(/\{%[\s\S]*?%\}/g, " ")
      .replace(/\{\{\s*config\([\s\S]*?\)\s*\}\}/, " ")
      .replace(/\{\{[\s\S]*?\}\}/g, " __jinja__ ");
    var sqlRes = validateSql(sqlOnly, { allowSelectStar: true });
    sqlRes.errors.forEach(function (e) { errors.push(e); });
    sqlRes.warnings.forEach(function (w) {
      if (!/Unknown function '__jinja__'/.test(w.message)) warnings.push(w);
    });

    var out = result(errors, warnings);
    out.config = config; out.refs = refs; out.sources = sources;
    return out;
  }

  /* ---------------- semantic (prompt coverage) ----------------
   * Structural validation passes semantically wrong code: a bundle can
   * parse perfectly while ignoring half the prompt. validateSemantic
   * extracts concepts the prompt asked for and checks each is present
   * in the generated code with comments stripped — the prompt echo in
   * "-- Generated ... from: <prompt>" headers and schema descriptions
   * must never count as evidence. Heuristic, not proof: presence of a
   * keyword does not prove correct logic, but absence proves the
   * concept was dropped. */
  function stripComments(code) {
    var noBlock = code.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/\{#[\s\S]*?#\}/g, " ");
    return noBlock.split("\n").filter(function (line) {
      if (/generated (by stackpile|from prompt)|prompt-to-code from/i.test(line)) return false;
      return true;
    }).map(function (line) {
      // SQL -- comments and Python/YAML # comments (not inside quotes:
      // only strip when the marker is at line start or after whitespace
      // and no quote precedes it on the line).
      var m = line.match(/^(\s*)(--.*|#.*)$/);
      if (m) return "";
      var dash = line.indexOf(" --");
      if (dash !== -1 && line.slice(0, dash).indexOf("'") === -1 && line.slice(0, dash).indexOf('"') === -1) {
        line = line.slice(0, dash);
      }
      var hash = line.indexOf(" #");
      if (hash !== -1 && line.slice(0, hash).indexOf("'") === -1 && line.slice(0, hash).indexOf('"') === -1) {
        line = line.slice(0, hash);
      }
      return line;
    }).join("\n");
  }

  function bundleCode(bundle) {
    if (typeof bundle === "string") return bundle;
    if (!bundle || typeof bundle !== "object") return null;
    var keys = ["dbtModel", "dbtSchemaYml", "sodaChecks", "airflowDag", "snowflakeSql", "pyspark"];
    var parts = [];
    keys.forEach(function (k) {
      var c = codeOf(bundle[k]);
      if (c !== null) parts.push(c);
    });
    if (!parts.length) {
      // Generic {name: code} map, skipping metadata fields.
      Object.keys(bundle).forEach(function (k) {
        if (/^(intent|assumptions|todos|unknowns|missing|aiGenerated)$/.test(k)) return;
        var c = codeOf(bundle[k]);
        if (c !== null) parts.push(c);
      });
    }
    return parts.length ? parts.join("\n") : null;
  }

  var SEM_STOP = { the: 1, a: 1, an: 1, table: 1, tables: 1, data: 1, with: 1, to: 1, on: 1, and: 1, from: 1, by: 1, per: 1, for: 1, in: 1, of: 1, if: 1, where: 1, when: 1, then: 1, into: 1, using: 1 };
  function semName(raw) {
    if (!raw) return null;
    var words = raw.toLowerCase().replace(/[^a-z0-9_ ]/g, " ").split(/\s+/)
      .filter(function (w) { return w && !SEM_STOP[w]; });
    if (!words.length || words.length > 3) return null;
    return words.join("_");
  }
  function nameInCode(name, code) {
    if (!name) return false;
    if (code.indexOf(name) !== -1) return true;
    var singular = name.replace(/s$/, "");
    return singular.length > 2 && new RegExp("\\b" + singular + "s?\\b").test(code);
  }

  function validateSemantic(prompt, bundle) {
    if (typeof prompt !== "string" || !prompt.trim()) {
      throw new Error("validateSemantic needs the original prompt text.");
    }
    var rawCode = bundleCode(bundle);
    if (rawCode === null) throw new Error("validateSemantic needs a bundle with generated code (or a code string).");
    var p = " " + prompt.toLowerCase().replace(/-/g, " ") + " ";
    var code = stripComments(rawCode).toLowerCase();
    var concepts = [], seen = {};
    function add(id, label, present, detail) {
      var key = id + "|" + (detail || "");
      if (seen[key]) return;
      seen[key] = true;
      concepts.push({ id: id, label: label, detail: detail || null, present: !!present });
    }
    var m;

    // Source table(s): "from orders"
    var srcRe = /\bfrom\s+(?:the\s+)?([a-z][a-z0-9_ ]*?)(?=,|\bwhere\b|\bjoin\b|\bgroup\b|\border\b|\blast\b|\brun\b|\bincremental\b|\bmerge\b|\bdedupe\b|\bexclude\b|\bonly\b|\bconvert\b|$)/g;
    while ((m = srcRe.exec(p))) {
      var src = semName(m[1]);
      if (src && !/^(utc|ist|raw|kafka)$/.test(src)) {
        add("source", "source table '" + src + "'", nameInCode(src, code), src);
      }
    }

    // Joins: generic + each named table must appear with a JOIN.
    if (/\bjoin/.test(p) || /\banti join\b/.test(p)) {
      var joinTables = [];
      var jtPatterns = [
        /\bjoining\s+([a-z][a-z0-9_ ]*?)\s+and\s+([a-z][a-z0-9_ ]*?)(?=,|\bif\b|\bwhere\b|\bon\b|$)/g,
        /\bjoin\s+([a-z][a-z0-9_ ]*?)(?=\s+(?:to|with|on|and)\b|,|$)/g,
        /\b([a-z][a-z0-9_]*)\s+joined\s+(?:with|to)\s+([a-z][a-z0-9_ ]*?)(?=,|\bif\b|\bwhere\b|\bon\b|$)/g,
        /\banti join\s+(?:with\s+)?([a-z][a-z0-9_ ]*?)(?=,|\bif\b|\bwhere\b|$)/g
      ];
      jtPatterns.forEach(function (re) {
        var jm;
        while ((jm = re.exec(p))) {
          for (var gi = 1; gi < jm.length; gi++) {
            var t = semName(jm[gi]);
            if (t && joinTables.indexOf(t) === -1) joinTables.push(t);
          }
        }
      });
      var hasJoin = /\bjoin\b/.test(code);
      if (!joinTables.length) {
        add("join", "join", hasJoin);
      } else {
        joinTables.forEach(function (t) {
          add("join-table", "join with '" + t + "'", hasJoin && nameInCode(t, code), t);
        });
      }
      if (/\banti join\b|\bnot in\b|\bmissing in\b|\bno matching\b/.test(p)) {
        add("anti-join", "anti-join (unmatched rows kept)", /left\s+(outer\s+)?join/.test(code) && /is\s+null/.test(code));
      }
    }

    // Conditional flag / derived indicator.
    if (/\bflag\b|\bat risk\b|\bindicator\b|\bmark\b[^.]*\bas\b|\bcase when\b/.test(p)) {
      add("flag", "conditional flag (CASE/WHEN)", /\bcase\s+when\b|\biff\s*\(|\bcount_if\s*\(|_flag\b/.test(code));
    }
    // Rate / share.
    if (/\brate\b|\bshare of\b|\bconversion\b|\bpercentage\b|\bpct\b/.test(p)) {
      add("rate", "rate/share calculation", /count_if\s*\(|\/\s*nullif\s*\(|\/\s*count\s*\(|_rate\b|_pct\b/.test(code));
    }

    // Window analytics.
    if (/\brolling\b|\bmoving (average|avg|sum)\b/.test(p)) {
      add("rolling-window", "rolling window", /\bover\s*\(/.test(code) && /(rows|range)\s+between/.test(code));
    }
    if (/\byoy\b|\byear over year\b|\bprevious (day|week|month|period|year)\b|\blag\b|\bgrowth\b/.test(p)) {
      add("lag", "lag/previous-period comparison", /\blag\s*\(/.test(code));
    }
    if (/\brank\b|\btop\s+\d+\b|\brow number\b|\blatest per\b/.test(p) && !/\bdedupe|deduplicate\b/.test(p)) {
      add("rank-window", "rank/row_number window", /\b(row_number|rank|dense_rank)\s*\(/.test(code));
    }
    if (/\bsessionize\b|\bsession gap\b|\bfunnel\b|\bcohort\b/.test(p)) {
      add("window-analytics", "session/funnel/cohort logic", /\bover\s*\(|\blag\s*\(|count_if\s*\(|cohort/.test(code));
    }

    // Filter values: exclude X / only X / status = 'x'
    var filtRe = /\b(?:exclude|excluding|only|filter(?:ed)? to|status is|status =)\s+'?([a-z][a-z0-9_]*)/g;
    while ((m = filtRe.exec(p))) {
      var val = m[1];
      if (SEM_STOP[val] || /^(rows|records|data|the)$/.test(val)) continue;
      add("filter-value", "filter value '" + val + "'", code.indexOf(val) !== -1, val);
    }
    // Numeric thresholds: tickets > 2, no login 14 days
    var thrRe = /([a-z][a-z0-9_ ]*?)\s*(>|>=|<|<=)\s*(\d+)/g;
    while ((m = thrRe.exec(p))) {
      add("threshold", "threshold '" + m[2] + " " + m[3] + "'",
        new RegExp("(>|>=|<|<=)\\s*" + m[3] + "\\b").test(code), m[2] + m[3]);
    }

    // Grain: time grain + by-dimension.
    var grains = { daily: "day", hourly: "hour", weekly: "week", monthly: "month", yearly: "year", annually: "year" };
    Object.keys(grains).forEach(function (g) {
      if (new RegExp("\\b" + g + "\\b").test(p) && !/\brun\b[^.]*\b(daily|hourly|weekly|monthly)\b/.test(p.replace(new RegExp("\\b" + g + "\\b"), ""))) {
        var unit = grains[g];
        add("grain", g + " grain",
          new RegExp("date_trunc\\s*\\(\\s*['\"]" + unit + "['\"]|trunc\\([^)]*['\"]" + unit + "['\"]|date_trunc\\s*\\(\\s*['\"]" + unit).test(code) ||
          new RegExp("\\b" + unit + "_(start|date)\\b|as\\s+" + unit + "\\b").test(code), g);
      }
    });
    var byRe = /\bby\s+([a-z][a-z0-9_]*)/g;
    while ((m = byRe.exec(p))) {
      var dim = m[1];
      if (SEM_STOP[dim] || /^(day|hour|week|month|year|date|the)$/.test(dim)) continue;
      add("dimension", "group by '" + dim + "'", nameInCode(dim, code) && /\bgroup\s+by\b/.test(code), dim);
    }

    // Aggregation.
    if (/\b(sum|total|revenue|sales|amount)\b/.test(p) && /\bby\b|\bdaily\b|\bhourly\b|\bmonthly\b/.test(p)) {
      add("aggregation", "aggregation (sum/count/avg)", /\b(sum|count|avg)\s*\(/.test(code));
    }

    // Schedule / cron.
    var cronInPrompt = p.match(/\b(\d{1,2}|\*)\s+(\d{1,2}|\*)\s+(\d{1,2}|\*)\s+(\d{1,2}|\*)\s+(\d{1,2}|\*)\b/);
    if (cronInPrompt) {
      add("schedule", "cron schedule '" + cronInPrompt[0].trim() + "'", code.indexOf(cronInPrompt[0].trim()) !== -1, cronInPrompt[0].trim());
    } else if (/\brun every\b|\bschedule\b|\bevery (day|hour|weekday|monday|15 minutes?)\b|\bdaily at\b|\bweekdays? at\b/.test(p)) {
      add("schedule", "schedule/cron", /schedule(_interval)?\s*=/.test(code) &&
        /["'](\d{1,2}|\*)\s+(\d{1,2}|\*)\s+/.test(code) || /@daily|@hourly|@weekly/.test(code));
    }

    // Incremental + unique_key.
    if (/\bincremental\b|\bupsert\b|\bmerge into\b/.test(p)) {
      add("incremental", "incremental materialization", /materialized\s*=\s*['"]incremental['"]|\bmerge\s+into\b/.test(code));
      add("unique-key", "incremental unique_key", /unique_key\s*=/.test(code));
    }

    // Mask / hash / PII.
    if (/\bmask\b|\bhash\b|\bredact\b|\bpii\b|\banonymi[sz]e\b/.test(p)) {
      add("mask-hash", "masking/hashing", /\bsha2\s*\(|\bmd5\s*\(|\bhash\s*\(|\*\*\*/.test(code));
      var maskColRe = /\b(?:mask|hash|redact)\s+(?:the\s+)?([a-z][a-z0-9_]*)/g;
      while ((m = maskColRe.exec(p))) {
        if (SEM_STOP[m[1]]) continue;
        add("mask-column", "masked column '" + m[1] + "'", nameInCode(m[1], code), m[1]);
      }
    }

    // Timezone conversion.
    if (/\btimezone\b|\btime zone\b|\butc to\b|\bto ist\b|\bconvert[^.]*\btime\b/.test(p)) {
      add("timezone", "timezone conversion", /convert_timezone\s*\(|at\s+time\s+zone|timezone\s*\(/.test(code));
    }

    // Currency / FX.
    if (/\bcurrency\b|\bfx\b|\bexchange rate\b|\bconvert[^.]*\b(usd|eur|inr|gbp)\b/.test(p)) {
      add("currency", "currency/FX conversion", /\bfx\b|exchange|rate\s*\*|\*\s*[a-z_.]*rate\b|\busd\b|\beur\b|\binr\b/.test(code));
    }

    // Delete handling / CDC.
    if (/\bdelete/.test(p) || /\bcdc\b/.test(p) || /\btombstone\b/.test(p)) {
      add("delete-handling", "delete/CDC handling",
        /\bdelete\s+from\b|op\s*=\s*'d'|_deleted\b|is_deleted\b|deleted_at\b/.test(code));
    }
    if (/\blate (data|arriving)\b|\blookback\b|\brestate\b/.test(p)) {
      add("late-data", "late-data lookback/restate", /lookback|dateadd\s*\(\s*day\s*,\s*-|interval\s+'?\d+\s+day/.test(code));
    }

    // Dedupe.
    if (/\bdedupe\b|\bdeduplicate\b|\bduplicates?\b|\blatest per\b|\bkeep latest\b/.test(p)) {
      add("dedupe", "deduplication", /\brow_number\s*\(|\bqualify\b|\bdistinct\b/.test(code));
    }

    // SCD / snapshot / history.
    if (/\bscd\b|\bslowly changing\b|\bsnapshot\b|\btype 2\b|\bhistory table\b|\beffective dating\b/.test(p)) {
      add("scd", "SCD/snapshot history", /snapshot|valid_from|effective_from|dbt_valid|is_current|row_hash/.test(code));
    }

    // Freshness SLA.
    if (/\bfreshness\b|\bfresh within\b|\bsla\b/.test(p)) {
      add("freshness", "freshness check", /freshness\s*\(|loaded_at_field|freshness:/.test(code));
    }

    var covered = concepts.filter(function (c) { return c.present; });
    var missing = concepts.filter(function (c) { return !c.present; });
    return {
      ok: missing.length === 0,
      coverage: concepts.length ? Math.round((covered.length / concepts.length) * 100) : 100,
      total: concepts.length,
      covered: covered.length,
      concepts: concepts,
      missing: missing,
      missingLabels: missing.map(function (c) { return c.label; })
    };
  }

  /* ---------------- aggregate ---------------- */
  function codeOf(v) { return typeof v === "string" ? v : (v && typeof v.code === "string" ? v.code : null); }
  function validateArtifacts(bundle, opts) {
    if (typeof opts === "string") opts = { prompt: opts };
    opts = opts || {};
    if (!bundle || typeof bundle !== "object") throw new Error("validateArtifacts needs a DePrompt.generateAll bundle object.");
    var plan = [
      ["dbtModel", function (c) { return validateDbtModel(c, opts); }],
      ["dbtSchemaYml", function (c) { return validateYaml(c, { kind: "schema" }); }],
      ["sodaChecks", function (c) { return validateYaml(c, { kind: "soda" }); }],
      ["airflowDag", validatePython],
      ["snowflakeSql", validateSql],
      ["pyspark", validatePython]
    ];
    var results = {}, errors = [], warnings = [], checked = 0;
    plan.forEach(function (entry) {
      var code = codeOf(bundle[entry[0]]);
      if (code === null) return;
      checked++;
      var r = entry[1](code);
      results[entry[0]] = r;
      r.errors.forEach(function (e) { errors.push({ artifact: entry[0], line: e.line, message: e.message }); });
      r.warnings.forEach(function (w) { warnings.push({ artifact: entry[0], line: w.line, message: w.message }); });
    });
    if (!checked) throw new Error("Bundle contains no recognisable artifacts (dbtModel/dbtSchemaYml/sodaChecks/airflowDag/snowflakeSql/pyspark).");
    var out = { ok: errors.length === 0, checked: checked, results: results, errors: errors, warnings: warnings };
    if (opts.prompt) {
      out.semantic = validateSemantic(opts.prompt, bundle);
      out.semantic.missing.forEach(function (c) {
        warnings.push({ artifact: "semantic", line: 1, message: "Prompt concept missing from generated code: " + c.label + " (semantic coverage " + out.semantic.coverage + "%)." });
      });
      if (!out.semantic.ok) out.ok = false;
    }
    return out;
  }

  return {
    validateSql: validateSql,
    validateYaml: validateYaml,
    validatePython: validatePython,
    validateDbtModel: validateDbtModel,
    validateSemantic: validateSemantic,
    validateArtifacts: validateArtifacts
  };
});
