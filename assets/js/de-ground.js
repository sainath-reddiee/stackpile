/*
 * Stackpile DE tools: schema grounding + project conventions.
 *
 * Prompt-to-code alone guesses placeholder columns (revenue, event_at,
 * unique_key_column) because it has no project context — that is the
 * gap vs an IDE copilot that reads the repo. This module closes it:
 * paste the artifacts an engineer already has (DDL, dbt schema.yml,
 * manifest.json, dbt_project.yml, or a bundle of them) and the intent
 * is grounded in real tables/columns before generation.
 *
 * Honesty rules (accelerator_tool_depth skill):
 *  - every replacement is recorded in assumptions + grounding.replacements
 *    with the reason it matched; nothing is swapped silently;
 *  - a placeholder with no confident match stays a placeholder and its
 *    TODO stays — grounding never invents a column;
 *  - garbage context throws loudly with an example that works.
 *
 * UMD: window.DeGround in browser, module.exports in Node tests.
 * Uses DeInputSniff parsers when loadable, own parsers otherwise.
 */
(function (root, factory) {
  "use strict";
  var sniff = null;
  if (root && root.DeInputSniff) sniff = root.DeInputSniff;
  if (!sniff && typeof require === "function") {
    try { sniff = require("./de-input-sniff.js"); } catch (e) { sniff = null; }
  }
  var api = factory(sniff);
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.DeGround = api;
})(typeof self !== "undefined" ? self : typeof globalThis !== "undefined" ? globalThis : this, function (sniff) {
  "use strict";

  var PLACEHOLDERS = { event_at: 1, unique_key_column: 1, source_table: 1,
    updated_at: 1 };
  var PREFIXES = ["stg", "int", "fct", "dim", "agg", "mart", "rpt", "src", "raw"];
  // Metric noun -> column names that mean it in real schemas, best first.
  var METRIC_SYNONYMS = {
    revenue: ["revenue", "gross_revenue", "net_revenue", "total_revenue",
      "total_amount", "order_total", "amount", "total_price", "gross_amount",
      "net_amount", "sales_amount", "line_total"],
    sales: ["sales", "sales_amount", "total_amount", "amount", "revenue"],
    amount: ["amount", "total_amount", "gross_amount", "net_amount"],
    quantity: ["quantity", "qty", "units", "unit_count", "quantity_sold"],
    price: ["price", "unit_price", "total_price", "amount"],
    cost: ["cost", "total_cost", "unit_cost", "amount"],
    profit: ["profit", "gross_profit", "net_profit", "margin_amount"],
    margin: ["margin", "gross_margin", "margin_amount"],
    discount: ["discount", "discount_amount"],
    tax: ["tax", "tax_amount"],
    balance: ["balance", "account_balance", "current_balance"],
    gmv: ["gmv", "gross_merchandise_value", "total_amount", "amount"],
    arr: ["arr", "annual_recurring_revenue", "mrr"],
    mrr: ["mrr", "monthly_recurring_revenue", "arr"],
    churn: ["churn", "churned", "is_churned"]
  };
  var TIME_PREFERENCE = ["placed_at", "ordered_at", "order_date", "created_at",
    "event_at", "occurred_at", "event_time", "event_date", "transaction_at",
    "purchased_at", "signup_at", "started_at", "timestamp", "date",
    "updated_at", "modified_at", "loaded_at", "ingested_at"];
  var NUMERIC_TYPE = /\b(number|numeric|decimal|int|bigint|smallint|float|double|real|money)\b/i;
  var TEMPORAL_TYPE = /\b(date|time|timestamp|datetime)\b/i;

  function snake(s) {
    return String(s == null ? "" : s).trim().toLowerCase()
      .replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  }
  function singular(w) {
    w = String(w || "");
    if (/ies$/.test(w)) return w.slice(0, -3) + "y";
    if (/ses$/.test(w)) return w.slice(0, -2);
    if (/s$/.test(w) && !/ss$/.test(w)) return w.slice(0, -1);
    return w;
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function uniq(list) {
    var seen = {}, out = [];
    list.forEach(function (x) { if (x && !seen[x]) { seen[x] = 1; out.push(x); } });
    return out;
  }

  // ---------------------------------------------------------- own parsers
  // Fallbacks when DeInputSniff is not loaded (script order in browser).
  function parseDDLOwn(text) {
    var tables = [], re = /create\s+(?:or\s+replace\s+)?(?:temp(?:orary)?\s+|transient\s+|external\s+)?table\s+(?:if\s+not\s+exists\s+)?("?[\w]+"?(?:\."?[\w]+"?)?)\s*\(([\s\S]*?)\)\s*(?:;|$)/gi, m;
    while ((m = re.exec(text)) !== null) {
      var name = m[1].replace(/"/g, "").toLowerCase(), cols = [], pk = [];
      splitTop(m[2]).forEach(function (part) {
        var p = part.trim();
        var pkM = p.match(/^primary\s+key\s*\(([^)]+)\)/i);
        if (pkM) { pk = pkM[1].split(",").map(function (x) { return snake(x); }); return; }
        if (/^(constraint|foreign\s+key|unique|check|index)\b/i.test(p)) return;
        var cm = p.match(/^"?([A-Za-z_][\w]*)"?\s+([A-Za-z]+(?:\s*\([^)]*\))?)/);
        if (!cm) return;
        var isPk = /\bprimary\s+key\b/i.test(p);
        if (isPk) pk.push(snake(cm[1]));
        cols.push({ name: snake(cm[1]), type: cm[2].toUpperCase(),
          nullable: !/\bnot\s+null\b/i.test(p) && !isPk, primaryKey: isPk });
      });
      cols.forEach(function (c) { if (pk.indexOf(c.name) !== -1) c.primaryKey = true; });
      if (cols.length) tables.push({ name: name, columns: cols, primaryKey: pk });
    }
    return tables;
  }
  function splitTop(s) {
    var out = [], depth = 0, cur = "", q = null;
    for (var i = 0; i < s.length; i++) {
      var ch = s[i];
      if (q) { cur += ch; if (ch === q) q = null; continue; }
      if (ch === "'" || ch === '"') { q = ch; cur += ch; continue; }
      if (ch === "(") depth++;
      if (ch === ")") depth--;
      if (ch === "," && depth === 0) { out.push(cur); cur = ""; continue; }
      cur += ch;
    }
    if (cur.trim()) out.push(cur);
    return out;
  }

  // Minimal indentation YAML walk for schema.yml / dbt_project.yml shapes
  // we need (names, columns, tests, +materialized/+schema). Loud on tabs.
  function yamlLines(text) {
    if (/\t/.test(text)) throw new Error("YAML context contains tabs — " +
      "replace tabs with spaces and paste again.");
    return String(text).replace(/\r\n?/g, "\n").split("\n")
      .map(function (l) {
        var indent = l.match(/^ */)[0].length;
        return { indent: indent, text: l.trim() };
      })
      .filter(function (l) { return l.text && l.text[0] !== "#"; });
  }

  function parseSchemaYmlOwn(text) {
    var models = [], sources = [], section = null, cur = null, curTable = null,
      inColumns = false, curCol = null;
    yamlLines(text).forEach(function (l) {
      var t = l.text;
      if (l.indent === 0) {
        section = /^models\s*:/.test(t) ? "models"
          : /^sources\s*:/.test(t) ? "sources" : null;
        cur = curTable = curCol = null; inColumns = false; return;
      }
      var nameM = t.match(/^-?\s*name\s*:\s*["']?([\w.-]+)["']?\s*$/);
      if (/^tables\s*:/.test(t)) { inColumns = false; return; }
      if (/^columns\s*:/.test(t)) { inColumns = true; return; }
      if (nameM && !inColumns && l.indent <= 4) {
        if (section === "models") { cur = { name: nameM[1], columns: [] }; models.push(cur); }
        else if (section === "sources" && !cur) {
          cur = { name: nameM[1], tables: [] }; sources.push(cur);
        } else if (section === "sources") {
          curTable = { name: nameM[1], columns: [] }; cur.tables.push(curTable);
        }
        return;
      }
      if (nameM && inColumns) {
        curCol = { name: snake(nameM[1]), type: "", tests: [] };
        var owner = section === "sources" ? curTable : cur;
        if (owner) owner.columns.push(curCol);
        return;
      }
      if (curCol) {
        var dt = t.match(/^data_type\s*:\s*(.+)$/);
        if (dt) curCol.type = dt[1].trim().toUpperCase();
        var tests = t.match(/^tests\s*:\s*\[(.*)\]\s*$/);
        if (tests) curCol.tests = tests[1].split(",").map(function (x) {
          return { name: x.trim() };
        }).filter(function (x) { return x.name; });
        var oneTest = t.match(/^-\s*(unique|not_null)\s*$/);
        if (oneTest) curCol.tests.push({ name: oneTest[1] });
      }
      if (section === "sources" && cur && !curTable) {
        var sch = t.match(/^schema\s*:\s*["']?([\w]+)/);
        if (sch) cur.schema = sch[1];
        var db = t.match(/^database\s*:\s*["']?([\w]+)/);
        if (db) cur.database = db[1];
      }
    });
    return { models: models, sources: sources };
  }

  function parseDbtProject(text) {
    var out = { name: null, folderConfig: {} }, stack = [], inModels = false;
    yamlLines(text).forEach(function (l) {
      var t = l.text;
      if (l.indent === 0) {
        inModels = /^models\s*:/.test(t);
        stack = [];
        var nm = t.match(/^name\s*:\s*["']?([\w-]+)/);
        if (nm) out.name = nm[1];
        return;
      }
      if (!inModels) return;
      while (stack.length && stack[stack.length - 1].indent >= l.indent) stack.pop();
      var cfg = t.match(/^\+(materialized|schema)\s*:\s*["']?([\w]+)/);
      if (cfg) {
        var path = stack.map(function (s) { return s.key; }).join("/");
        out.folderConfig[path] = out.folderConfig[path] || {};
        out.folderConfig[path][cfg[1]] = cfg[2];
        return;
      }
      var key = t.match(/^([\w-]+)\s*:\s*$/);
      if (key) stack.push({ indent: l.indent, key: key[1] });
    });
    return out;
  }

  // ------------------------------------------------------------- context
  function emptyContext() {
    return { tables: {}, models: [], sources: [], detected: [],
      assumptions: [],
      conventions: { namingPrefixes: {}, prefixes: [], materializations: {},
        schemas: [], defaultMaterialization: null, targetPrefix: null,
        projectName: null } };
  }

  function addTable(ctx, table) {
    var key = table.name.toLowerCase();
    var existing = ctx.tables[key];
    if (existing) { // merge columns, keep richer info
      var byName = {};
      existing.columns.forEach(function (c) { byName[c.name] = c; });
      table.columns.forEach(function (c) {
        if (!byName[c.name]) { existing.columns.push(c); byName[c.name] = c; }
        else if (!byName[c.name].type && c.type) byName[c.name].type = c.type;
      });
      existing.pk = uniq(existing.pk.concat(table.pk || []));
      return existing;
    }
    var parts = key.split(".");
    table.shortName = parts[parts.length - 1];
    table.schema = parts.length > 1 ? parts[parts.length - 2] : (table.schema || null);
    table.pk = table.pk || [];
    ctx.tables[key] = table;
    return table;
  }

  function pkFromTests(columns) {
    return columns.filter(function (c) {
      var names = (c.tests || []).map(function (t) { return t.name || t; });
      return names.indexOf("unique") !== -1 && names.indexOf("not_null") !== -1;
    }).map(function (c) { return c.name; });
  }

  function ingestSchema(ctx, parsed) {
    (parsed.sources || []).forEach(function (src) {
      ctx.sources.push({ name: src.name, schema: src.schema || null,
        database: src.database || null,
        tables: (src.tables || []).map(function (t) { return t.name; }) });
      (src.tables || []).forEach(function (t) {
        var cols = (t.columns || []).map(function (c) {
          return { name: snake(c.name), type: (c.dataType || c.type || "").toUpperCase(),
            tests: c.tests || [] };
        });
        addTable(ctx, { name: (src.schema ? src.schema + "." : "") + t.name,
          columns: cols, pk: pkFromTests(cols), sourceName: src.name,
          schema: src.schema || null });
      });
    });
    (parsed.models || []).forEach(function (m) {
      var cols = (m.columns || []).map(function (c) {
        return { name: snake(c.name), type: (c.dataType || c.type || "").toUpperCase(),
          tests: c.tests || [] };
      });
      ctx.models.push({ name: m.name, columns: cols, pk: pkFromTests(cols),
        materialization: m.materialization || null, schema: m.schema || null });
      addTable(ctx, { name: m.name, columns: cols, pk: pkFromTests(cols),
        isModel: true });
    });
  }

  function ingestManifest(ctx, manifest) {
    var nodes = manifest.nodes || {}, sources = manifest.sources || {};
    Object.keys(sources).forEach(function (id) {
      var s = sources[id];
      var cols = Object.keys(s.columns || {}).map(function (cn) {
        return { name: snake(cn),
          type: String((s.columns[cn] || {}).data_type || "").toUpperCase() };
      });
      addTable(ctx, { name: (s.schema ? s.schema + "." : "") +
        (s.identifier || s.name), columns: cols, pk: [],
        sourceName: s.source_name || null, schema: s.schema || null });
      ctx.sources.push({ name: s.source_name, schema: s.schema || null,
        database: s.database || null, tables: [s.identifier || s.name] });
    });
    Object.keys(nodes).forEach(function (id) {
      var n = nodes[id];
      if (n.resource_type !== "model" && n.resource_type !== "snapshot") return;
      var cols = Object.keys(n.columns || {}).map(function (cn) {
        return { name: snake(cn),
          type: String((n.columns[cn] || {}).data_type || "").toUpperCase() };
      });
      var cfg = n.config || {};
      ctx.models.push({ name: n.name, columns: cols, pk: [],
        materialization: cfg.materialized || null,
        schema: cfg.schema || n.schema || null,
        dependsOn: ((n.depends_on || {}).nodes || []) });
      addTable(ctx, { name: n.name, columns: cols, pk: [], isModel: true,
        schema: cfg.schema || n.schema || null });
    });
    // unique+not_null test nodes identify PKs in a manifest.
    var testPk = {};
    Object.keys(nodes).forEach(function (id) {
      var n = nodes[id];
      if (n.resource_type !== "test" || !n.column_name) return;
      var meta = n.test_metadata || {};
      var deps = ((n.depends_on || {}).nodes || []);
      deps.forEach(function (d) {
        var key = d + "|" + snake(n.column_name);
        testPk[key] = testPk[key] || {};
        testPk[key][meta.name] = 1;
      });
    });
    Object.keys(testPk).forEach(function (key) {
      if (!(testPk[key].unique && testPk[key].not_null)) return;
      var parts = key.split("|"), node = nodes[parts[0]];
      if (!node) return;
      var table = ctx.tables[String(node.name).toLowerCase()];
      if (table) table.pk = uniq(table.pk.concat([parts[1]]));
      ctx.models.forEach(function (m) {
        if (m.name === node.name) m.pk = uniq((m.pk || []).concat([parts[1]]));
      });
    });
  }

  function deriveConventions(ctx, project) {
    var conv = ctx.conventions, prefixCounts = {}, matCounts = {};
    ctx.models.forEach(function (m) {
      var pm = String(m.name).match(/^([a-z]+)_/);
      if (pm && PREFIXES.indexOf(pm[1]) !== -1)
        prefixCounts[pm[1]] = (prefixCounts[pm[1]] || 0) + 1;
      if (m.materialization)
        matCounts[m.materialization] = (matCounts[m.materialization] || 0) + 1;
      if (m.schema) conv.schemas.push(m.schema);
    });
    Object.keys(ctx.tables).forEach(function (k) {
      if (ctx.tables[k].schema) conv.schemas.push(ctx.tables[k].schema);
    });
    ctx.sources.forEach(function (s) { if (s.schema) conv.schemas.push(s.schema); });
    conv.namingPrefixes = prefixCounts;
    conv.prefixes = Object.keys(prefixCounts).sort(function (a, b) {
      return prefixCounts[b] - prefixCounts[a];
    });
    conv.materializations = matCounts;
    conv.schemas = uniq(conv.schemas);
    if (project) {
      conv.projectName = project.name || null;
      conv.folderConfig = project.folderConfig || {};
      Object.keys(conv.folderConfig).forEach(function (path) {
        var fc = conv.folderConfig[path];
        if (fc.schema) conv.schemas = uniq(conv.schemas.concat([fc.schema]));
        // models/<project>/marts: +materialized table -> marts convention
        var leaf = path.split("/").pop();
        if (fc.materialized) conv.materializations[leaf] = fc.materialized;
      });
      var rootCfg = conv.folderConfig[project.name] || {};
      if (rootCfg.materialized) conv.defaultMaterialization = rootCfg.materialized;
    }
    if (!conv.defaultMaterialization) {
      var best = null, bestN = 0;
      Object.keys(matCounts).forEach(function (m) {
        if (matCounts[m] > bestN) { best = m; bestN = matCounts[m]; }
      });
      conv.defaultMaterialization = best;
    }
    // Aggregate/fact targets follow the project's own habit.
    conv.targetPrefix = prefixCounts.agg ? "agg"
      : prefixCounts.fct ? "fct" : prefixCounts.mart ? "mart" : null;
    return conv;
  }

  function splitBundle(text) {
    var parts = [], re = /^---\s+(.+?)\s+---\s*$/gm, m, last = null;
    while ((m = re.exec(text)) !== null) {
      if (last) parts.push({ path: last.path, text: text.slice(last.end, m.index) });
      last = { path: m[1].trim(), end: re.lastIndex };
    }
    if (last) parts.push({ path: last.path, text: text.slice(last.end) });
    return parts;
  }

  function ingestText(ctx, text, label) {
    var t = String(text || "").trim();
    if (!t) return false;
    var used = false;
    // manifest.json
    if (/^\{/.test(t)) {
      try {
        var parsed = JSON.parse(t);
        if (parsed && (parsed.nodes || parsed.sources) && parsed.metadata) {
          ingestManifest(ctx, parsed);
          ctx.detected.push("manifest.json (" + ctx.models.length + " models)");
          return true;
        }
      } catch (e) { /* not JSON; fall through */ }
    }
    var isProject = /dbt_project\.ya?ml/i.test(label || "") ||
      (/^name\s*:/m.test(t) && /^profile\s*:/m.test(t)) ||
      /model-paths\s*:/.test(t);
    if (isProject) {
      ctx._project = parseDbtProject(t);
      ctx.detected.push("dbt_project.yml" +
        (ctx._project.name ? " (project " + ctx._project.name + ")" : ""));
      used = true;
    }
    if (/create\s+(or\s+replace\s+)?(temp(orary)?\s+|transient\s+|external\s+)?table\b/i.test(t)) {
      var ddlTables = null;
      if (sniff && sniff.parseDDL) {
        try { ddlTables = sniff.parseDDL(t).tables; } catch (e) { ddlTables = null; }
      }
      if (!ddlTables) ddlTables = parseDDLOwn(t);
      ddlTables.forEach(function (tb) {
        addTable(ctx, { name: tb.name.toLowerCase(),
          columns: tb.columns.map(function (c) {
            return { name: snake(c.name), type: String(c.type || "").toUpperCase(),
              nullable: c.nullable, primaryKey: !!c.primaryKey };
          }),
          pk: tb.primaryKey || tb.pk || [] });
      });
      if (ddlTables.length) {
        ctx.detected.push("DDL (" + ddlTables.length + " table(s): " +
          ddlTables.map(function (x) { return x.name; }).join(", ") + ")");
        used = true;
      }
    }
    if (!isProject && (/^models\s*:/m.test(t) || /^sources\s*:/m.test(t)) &&
        (/^version\s*:\s*2/m.test(t) || /schema\.ya?ml/i.test(label || "") ||
         /^\s*-\s+name\s*:/m.test(t))) {
      var schema = null;
      if (sniff && sniff.parseDbtSchemaYml) {
        try { schema = sniff.parseDbtSchemaYml(t); } catch (e) { schema = null; }
      }
      if (!schema) schema = parseSchemaYmlOwn(t);
      ingestSchema(ctx, schema);
      ctx.detected.push("dbt schema.yml (" + (schema.models || []).length +
        " models, " + (schema.sources || []).length + " sources)");
      used = true;
    }
    return used;
  }

  /*
   * parseContext(text) -> context. Accepts one artifact or a bundle
   * separated by "--- path ---" headers. Throws on empty/garbage.
   */
  function parseContext(text) {
    var raw = String(text == null ? "" : text).trim();
    if (!raw) throw new Error("Empty context. Paste DDL, a dbt schema.yml, " +
      "manifest.json or dbt_project.yml, e.g. " +
      "'CREATE TABLE raw.orders (order_id NUMBER PRIMARY KEY, total_amount NUMERIC, placed_at TIMESTAMP)'.");
    var ctx = emptyContext();
    var parts = splitBundle(raw);
    var used = false;
    if (parts.length) {
      parts.forEach(function (p) { if (ingestText(ctx, p.text, p.path)) used = true; });
    } else {
      used = ingestText(ctx, raw, "");
    }
    if (!used || (!Object.keys(ctx.tables).length && !ctx._project)) {
      throw new Error("Could not recognise any table, model or project " +
        "config in that context. Paste DDL (CREATE TABLE ...), a dbt " +
        "schema.yml (version: 2 / models: / sources:), manifest.json, or " +
        "dbt_project.yml — bundle several with '--- path ---' headers.");
    }
    deriveConventions(ctx, ctx._project || null);
    delete ctx._project;
    ctx.assumptions.push("Context detected: " + ctx.detected.join("; ") + ".");
    return ctx;
  }

  // ------------------------------------------------------------ grounding
  function tableList(ctx) {
    return Object.keys(ctx.tables).map(function (k) { return ctx.tables[k]; });
  }

  function findTable(ctx, sourceName) {
    var tables = tableList(ctx);
    if (!sourceName || sourceName === "source_table") {
      return tables.length === 1 ? tables[0] : null;
    }
    var want = sourceName.toLowerCase(), wantShort = want.split(".").pop();
    var exact = tables.filter(function (t) {
      return t.name === want || t.shortName === wantShort;
    });
    if (exact.length) return exact[0];
    var sing = tables.filter(function (t) {
      return singular(t.shortName) === singular(wantShort) ||
        t.shortName === "stg_" + wantShort ||
        singular(t.shortName.replace(/^stg_/, "")) === singular(wantShort);
    });
    return sing.length ? sing[0] : null;
  }

  function scoreMetricColumn(metric, col, table) {
    var name = col.name;
    if (/_id$/.test(name) || (table.pk || []).indexOf(name) !== -1) {
      // Countable metrics count an id; sums never sum an id.
      return metric.agg === "count" &&
        singular(name.replace(/_id$/, "")) === singular(metric.column)
        ? 90 : -1;
    }
    var synonyms = METRIC_SYNONYMS[metric.column] || [metric.column];
    var idx = synonyms.indexOf(name);
    if (idx !== -1) return 100 - idx * 4;
    var wantTokens = metric.column.split("_"), colTokens = name.split("_");
    var overlap = wantTokens.filter(function (x) {
      return colTokens.indexOf(x) !== -1;
    }).length;
    if (overlap && NUMERIC_TYPE.test(col.type || "")) return 60 + overlap * 10;
    if (overlap) return 45 + overlap * 10;
    return -1;
  }

  function bestColumn(table, scorer) {
    var best = null, bestScore = 0;
    table.columns.forEach(function (c) {
      var s = scorer(c);
      if (s > bestScore) { bestScore = s; best = c; }
    });
    return bestScore >= 45 ? best : null;
  }

  function dropTodos(it, needles) {
    it.todos = (it.todos || []).filter(function (todo) {
      return !needles.some(function (n) { return todo.indexOf(n) !== -1; });
    });
  }

  /*
   * groundIntent(intent, context) -> new intent grounded in real
   * columns. Context may be a parseContext result or raw text.
   * Replacements recorded in intent.assumptions + intent.grounding.
   */
  function groundIntent(intent, context) {
    if (!intent || typeof intent !== "object" || !intent.source) {
      throw new Error("groundIntent needs a DePrompt intent object " +
        "(parseIntent output).");
    }
    var ctx = typeof context === "string" ? parseContext(context) : context;
    if (!ctx || !ctx.tables) {
      throw new Error("groundIntent needs a parseContext result or context text.");
    }
    var it = clone(intent);
    it.assumptions = it.assumptions || [];
    it.todos = it.todos || [];
    var replacements = [], unmatched = [];
    function replaced(field, from, to, why) {
      replacements.push({ field: field, from: from, to: to, reason: why });
      it.assumptions.push("Grounded " + field + ": '" + from + "' -> '" + to +
        "' (" + why + ").");
    }

    var table = findTable(ctx, it.source.name);
    if (!table) {
      unmatched.push("source '" + it.source.name + "' not found in context (" +
        tableList(ctx).map(function (t) { return t.name; }).join(", ") + ")");
      it.grounding = { table: null, replacements: replacements, unmatched: unmatched };
      it.todos.push("Source '" + it.source.name + "' is not in the pasted " +
        "context — check the table name or paste its DDL/schema.");
      return it;
    }
    if (it.source.name === "source_table" || !it.source.name) {
      it.source.name = table.shortName;
      replaced("source", "source_table", table.shortName,
        "only table in context: " + table.name);
      dropTodos(it, ["source_table"]);
    } else {
      it.assumptions.push("Grounded source: '" + it.source.name + "' matched " +
        table.name + " (" + table.columns.length + " columns" +
        (table.pk && table.pk.length ? ", pk " + table.pk.join("+") : "") + ").");
    }
    it.source.groundedTable = table.name;
    if (table.sourceName) it.source.sourceName = table.sourceName;
    var colNames = {};
    table.columns.forEach(function (c) { colNames[c.name] = c; });

    // Metrics: placeholder measure -> real numeric column.
    (it.metrics || []).forEach(function (met) {
      if (met.known && colNames[met.column]) return;
      if (met.known && !colNames[met.column]) {
        unmatched.push("metric column '" + met.column + "' not in " + table.name);
        it.todos.push("Metric column '" + met.column + "' named in the prompt " +
          "is not a column of " + table.name + " — check the name.");
        return;
      }
      var col = bestColumn(table, function (c) {
        return scoreMetricColumn(met, c, table);
      });
      if (col) {
        replaced("metric " + met.alias, met.column, col.name,
          "matched column of " + table.name + (col.type ? " (" + col.type + ")" : ""));
        met.column = col.name; met.known = true; met.grounded = true;
        dropTodos(it, ["'" + met.raw + "' is a placeholder",
          "Metric '" + met.alias + "'"]);
      } else {
        unmatched.push("metric '" + met.column + "' has no matching column in " +
          table.name);
      }
    });

    // Time column placeholder -> real temporal column.
    var timeCol = null;
    if (it.timeColumn && PLACEHOLDERS[it.timeColumn]) {
      timeCol = bestColumn(table, function (c) {
        var pref = TIME_PREFERENCE.indexOf(c.name);
        if (pref !== -1) return 100 - pref * 3;
        if (TEMPORAL_TYPE.test(c.type || "")) return 70;
        if (/(_at|_date|_time|_timestamp)$/.test(c.name)) return 65;
        return -1;
      });
      if (timeCol) {
        var from = it.timeColumn;
        it.timeColumn = timeCol.name;
        it.assumptions = it.assumptions.map(function (a) {
          return a.replace("Incremental watermark assumed to be '" + from + "'",
              "Incremental watermark grounded to '" + timeCol.name + "'")
            .replace("'" + from + "'", "'" + timeCol.name + "'");
        });
        replaced("time column", from, timeCol.name,
          "temporal column of " + table.name);
        dropTodos(it, ["'" + from + "' is a placeholder"]);
      } else unmatched.push("no temporal column in " + table.name +
        " for placeholder '" + it.timeColumn + "'");
    } else if (it.timeColumn && colNames[it.timeColumn]) {
      timeCol = colNames[it.timeColumn];
    }

    // Watermark follows the grounded time column.
    if (it.incremental && it.incremental.enabled) {
      if (PLACEHOLDERS[it.incremental.watermarkColumn] && timeCol) {
        it.incremental.watermarkColumn = timeCol.name;
      }
      // Unique key placeholder -> primary key.
      if (!it.incremental.uniqueKey ||
          it.incremental.uniqueKey === "unique_key_column") {
        var pk = (table.pk && table.pk.length) ? table.pk : null;
        if (!pk) {
          var idCols = table.columns.filter(function (c) {
            return c.name === singular(table.shortName) + "_id";
          });
          if (idCols.length === 1) pk = [idCols[0].name];
        }
        if (pk && pk.length === 1) {
          replaced("incremental unique_key", "unique_key_column", pk[0],
            "primary key of " + table.name);
          it.incremental.uniqueKey = pk[0];
          dropTodos(it, ["'unique_key_column' is a placeholder"]);
        } else if (pk && pk.length > 1) {
          unmatched.push("composite primary key (" + pk.join(", ") +
            ") — set unique_key as a list manually");
          it.todos.push("Composite primary key (" + pk.join(", ") + ") on " +
            table.name + " — set unique_key=['" + pk.join("', '") +
            "'] in the model config.");
        } else unmatched.push("no primary key found on " + table.name);
      }
    }

    // Dedupe / SCD keys and ordering.
    if (it.dedupe) {
      if ((!it.dedupe.key || it.dedupe.key === "unique_key_column") &&
          table.pk && table.pk.length === 1) {
        replaced("dedupe key", it.dedupe.key || "unique_key_column",
          table.pk[0], "primary key of " + table.name);
        it.dedupe.key = table.pk[0];
        dropTodos(it, ["'unique_key_column' is a placeholder"]);
      }
      if (it.dedupe.orderBy && PLACEHOLDERS[it.dedupe.orderBy] && timeCol) {
        it.dedupe.orderBy = timeCol.name;
      }
    }
    if (it.scd && it.scd.key && !colNames[it.scd.key] &&
        table.pk && table.pk.length === 1) {
      replaced("SCD key", it.scd.key, table.pk[0],
        "primary key of " + table.name);
      it.scd.key = table.pk[0];
      dropTodos(it, ["'" + it.scd.key + "' is a placeholder"]);
    }

    // Dimensions + filter columns: exact or <name>_name/_code variant.
    (it.dimensions || []).forEach(function (dim) {
      if (colNames[dim.name]) { dim.known = true; return; }
      var variant = [dim.name + "_name", dim.name + "_code",
        singular(dim.name) + "_name"].filter(function (v) {
          return colNames[v];
        })[0];
      if (variant) {
        replaced("dimension", dim.name, variant, "column of " + table.name);
        if (it.grain && it.grain.columns) {
          it.grain.columns = it.grain.columns.map(function (g) {
            return g === dim.name ? variant : g;
          });
        }
        dim.name = variant; dim.known = true;
      } else unmatched.push("dimension '" + dim.name + "' not in " + table.name);
    });
    (it.filters || []).forEach(function (f) {
      if (colNames[f.column]) return;
      var variant = [singular(table.shortName) + "_" + f.column,
        f.column + "_name", "order_" + f.column].filter(function (v) {
          return colNames[v];
        })[0];
      if (variant) {
        replaced("filter column", f.column, variant, "column of " + table.name);
        f.column = variant;
      } else unmatched.push("filter column '" + f.column + "' not in " + table.name);
    });

    it.grounding = { table: table.name, replacements: replacements,
      unmatched: unmatched };
    return it;
  }

  // ----------------------------------------------------------- conventions
  function conventionPrefix(it, conv) {
    if (conv.targetPrefix) return conv.targetPrefix;
    if (it && it.scd) return conv.namingPrefixes && conv.namingPrefixes.dim ? "dim" : null;
    return null;
  }

  /*
   * applyConventions(artifacts, conventions) -> new artifacts with the
   * target renamed to the project prefix and materialization set to the
   * project default. Accepts a DePrompt.generateAll bundle (values
   * {code,...}) or a plain {name: code} map; conventions may be a
   * parseContext result. Input is not mutated. Incremental models keep
   * materialized='incremental' — conventions never downgrade that.
   */
  function applyConventions(artifacts, conventions) {
    if (!artifacts || typeof artifacts !== "object") {
      throw new Error("applyConventions needs an artifacts bundle " +
        "(DePrompt.generateAll output).");
    }
    var conv = conventions && conventions.conventions
      ? conventions.conventions : conventions;
    if (!conv || typeof conv !== "object") {
      throw new Error("applyConventions needs conventions from parseContext.");
    }
    var out = clone(artifacts);
    var it = out.intent || null;
    var applied = [];

    // Target prefix rename.
    var prefix = conventionPrefix(it, conv);
    var oldName = it && it.target ? it.target.name : null;
    var newName = null;
    if (prefix && oldName && !(it.target && it.target.explicit)) {
      var base = oldName.replace(new RegExp("^(" + PREFIXES.join("|") + ")_"), "");
      newName = prefix + "_" + base;
      if (newName !== oldName) {
        it.target.name = newName;
        applied.push("Target renamed '" + oldName + "' -> '" + newName +
          "' (project prefix '" + prefix + "_').");
      } else newName = null;
    }

    var mat = conv.defaultMaterialization ||
      (conv.materializations && (conv.materializations.marts ||
        conv.materializations.mart));
    var keepIncremental = it && it.incremental && it.incremental.enabled;

    Object.keys(out).forEach(function (key) {
      if (key === "intent") return;
      var art = out[key];
      var code = typeof art === "string" ? art
        : art && typeof art.code === "string" ? art.code : null;
      if (code == null) return;
      var next = code;
      if (newName && oldName) {
        next = next.replace(new RegExp("\\b" + oldName + "\\b", "g"), newName);
      }
      if (mat && !keepIncremental && key === "dbtModel") {
        var replacedMat = next.replace(/materialized\s*=\s*'(table|view)'/,
          "materialized='" + mat + "'");
        if (replacedMat !== next) {
          applied.push("Materialization set to '" + mat +
            "' (project convention).");
          next = replacedMat;
        }
      }
      if (typeof art === "string") out[key] = next;
      else {
        art.code = next;
        if (newName && oldName && art.assumptions) {
          art.assumptions = art.assumptions.map(function (a) {
            return a.split(oldName).join(newName);
          });
        }
      }
    });
    if (keepIncremental && mat && mat !== "incremental") {
      applied.push("Kept materialized='incremental' (prompt asked for " +
        "incremental; project default '" + mat + "' not applied).");
    }
    out.conventionsApplied = applied;
    if (it) {
      it.assumptions = (it.assumptions || []).concat(applied);
    }
    return out;
  }

  return {
    parseContext: parseContext,
    groundIntent: groundIntent,
    applyConventions: applyConventions,
    // exposed for reuse/testing
    _parseDDLOwn: parseDDLOwn,
    _parseSchemaYmlOwn: parseSchemaYmlOwn,
    _parseDbtProject: parseDbtProject
  };
});
