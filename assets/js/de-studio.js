/*
 * Stackpile DE Studio: prompt-to-pipeline panel on DE tools.
 *
 * One collapsed panel, sections: Prompt (with DeValidate badges),
 * Pipelines, Scenarios, Audit, Migrate, Perf, Playground, Examples.
 *  1. Prompt: plain-English intent -> DePrompt.generateAll cards
 *     (dbt model, schema.yml, Soda, Airflow, Snowflake, PySpark)
 *     with assumptions/TODOs/unknowns listed, copy buttons, and a
 *     "Download dbt project .zip" exit via DeExport.
 *  2. Click pipelines: DePipelines.renderPipelines chains, plus a
 *     zip download mapped from the (user-editable) step outputs
 *     currently shown in the cards.
 *  3. Scenarios: DeScenarios preset business cases; load prompt or
 *     open the matching tool with its artifact prefilled via share.
 *  4. Audit: paste an existing dbt project bundle/manifest ->
 *     DeAudit score/findings/fix previews + fixes zip download.
 * Prompt bundles and audit findings also render their companion
 * tools (/tool/<id> links + why) and pipeline-chain reference
 * (button opens the Pipelines tab on that chain), safe DOM only.
 * Share links (DeShare) encode prompt/tab/chain/input; opening one
 * restores state and regenerates. Garbage share params fail loudly
 * in the status line, never crash the tool.
 *
 * Deterministic mode is local only: no network, no auto-send.
 * Optional AI (BYOK) prompt mode reuses the AiByokUI provider bar:
 * exact prompt preview first, explicit Send click only, user's own
 * key direct to their provider, no key -> nothing sent. AI output
 * is labelled AI-generated and validated with the same badges.
 * Nothing runs until the user clicks Generate / Send / Run all.
 * Generated code is a draft: placeholders stay labelled TODO in the
 * artifacts themselves and in the assumptions list above them.
 *
 * Mount: de-ai-context.js maybeMount (called by app-part-10
 * selectTool) forwards to DeStudio.maybeMount(tool) guarded, so no
 * app-part edit was needed. Deep-link boot self-mounts from
 * window.activeTool. DE tools only (cat === "Data Engineering");
 * the panel is removed on every other tool.
 *
 * UMD: window.DeStudio in browser, module.exports in Node tests.
 * Pure mapping helpers (artifactsToExportSpec,
 * chainOutputsToExportSpec, escapeHtml) are exported for tests.
 */
(function (root, factory) {
  "use strict";
  var api = factory(root);
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.DeStudio = api;
})(typeof self !== "undefined" ? self : typeof globalThis !== "undefined" ? globalThis : this, function (root) {
  "use strict";

  var DE_CAT = "Data Engineering";
  var SAMPLE_PROMPT =
    "daily revenue by region from orders, exclude cancelled, incremental";

  var ARTIFACTS = [
    { key: "dbtModel", label: "dbt model (.sql)" },
    { key: "dbtSchemaYml", label: "dbt schema.yml (tests + docs)" },
    { key: "sodaChecks", label: "Soda checks (.yml)" },
    { key: "airflowDag", label: "Airflow DAG (.py)" },
    { key: "snowflakeSql", label: "Snowflake SQL" },
    { key: "pyspark", label: "PySpark job (.py)" }
  ];

  function escapeHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function snake(s, fallback) {
    var out = String(s == null ? "" : s).trim().toLowerCase()
      .replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
    if (!out || /^[0-9]/.test(out)) out = (fallback || "stackpile") +
      (out ? "_" + out : "");
    return out;
  }

  function codeOf(artifact) {
    if (!artifact) return "";
    return typeof artifact === "string" ? artifact : String(artifact.code || "");
  }

  function uniq(list) {
    var seen = {}, out = [];
    (list || []).forEach(function (x) {
      var v = String(x == null ? "" : x).trim();
      if (v && !seen[v]) { seen[v] = 1; out.push(v); }
    });
    return out;
  }

  /* ------------------------------------------------ export mapping */

  /*
   * DePrompt.generateAll bundle -> DeExport.buildDbtProject spec.
   * Model + schema.yml + Soda + DAG land in their project slots;
   * Snowflake/PySpark variants ride along as extraFiles so nothing
   * generated is silently dropped from the zip.
   */
  function artifactsToExportSpec(bundle) {
    if (!bundle || !codeOf(bundle.dbtModel).trim()) {
      throw new Error("Nothing to export yet — click Generate first, " +
        "then download the project zip.");
    }
    var intent = bundle.intent || {};
    var target = snake(intent.target && intent.target.name, "model");
    var spec = {
      name: target + "_project",
      models: [{
        name: target,
        sql: codeOf(bundle.dbtModel),
        schemaYml: codeOf(bundle.dbtSchemaYml) || undefined
      }],
      extraFiles: {}
    };
    if (codeOf(bundle.sodaChecks).trim()) {
      spec.sodaChecks = codeOf(bundle.sodaChecks);
    }
    if (codeOf(bundle.airflowDag).trim()) {
      spec.dag = { name: target + "_dag", code: codeOf(bundle.airflowDag) };
    }
    if (codeOf(bundle.snowflakeSql).trim()) {
      spec.extraFiles["snowflake/" + target + ".sql"] =
        codeOf(bundle.snowflakeSql);
    }
    if (codeOf(bundle.pyspark).trim()) {
      spec.extraFiles["pyspark/" + target + ".py"] = codeOf(bundle.pyspark);
    }
    if (!Object.keys(spec.extraFiles).length) delete spec.extraFiles;
    return spec;
  }

  // Best-effort model name from a dbt-model step output. Only names
  // the output itself states are used; otherwise a labelled fallback.
  function deriveModelName(output, fallback) {
    var text = String(output || "");
    var m = text.match(/models\/(?:staging\/|marts\/)?([a-z][a-z0-9_]*)\.sql/i) ||
      text.match(/--\s*model(?:\s+name)?\s*[:=]\s*([a-z][a-z0-9_]*)/i) ||
      text.match(/alias\s*=\s*['"]([a-z][a-z0-9_]*)['"]/i);
    return snake(m ? m[1] : fallback, "model");
  }

  var CHAIN_EXTRA_PATHS = {
    "data-contract": "contracts/data_contract.txt",
    "dbt-ci": ".github/workflows/dbt-ci.yml",
    "dq-sql-gen": "checks/reconciliation_checks.sql",
    "freshness-sla": "checks/freshness_sla.txt"
  };

  /*
   * Click-pipeline step outputs -> DeExport spec. steps:
   * [{toolId, label, output, status}] as shown in the cards (user
   * edits included). dbt-model/dbt-tests/soda-gen/airflow-dag map
   * to project slots; every other ok step is kept under pipeline/
   * (or its conventional path) instead of being dropped. Failed /
   * skipped / empty steps are excluded and named in spec.skipped
   * is NOT a buildDbtProject field, so callers read the returned
   * {spec, included, skipped} wrapper from chainExport() below;
   * this function returns the spec only for direct use in tests.
   */
  function chainOutputsToExportSpec(steps, chainId) {
    return chainExport(steps, chainId).spec;
  }

  function chainExport(steps, chainId) {
    var list = Array.isArray(steps) ? steps : [];
    var spec = { name: snake(chainId, "pipeline") + "_project",
      models: [], extraFiles: {} };
    var soda = [], included = [], skipped = [], usedPaths = {};
    var modelNames = {};

    function extra(path, content) {
      var p = path, n = 2;
      while (usedPaths[p]) {
        p = path.replace(/(\.[^.]+)$/, "_" + n + "$1");
        if (p === path) p = path + "_" + n;
        n++;
      }
      usedPaths[p] = 1;
      spec.extraFiles[p] = content;
    }

    list.forEach(function (step, i) {
      var output = step && step.output != null ? String(step.output) : "";
      var label = (step && step.label) || ("step " + (i + 1));
      if (!step || (step.status && step.status !== "ok") || !output.trim()) {
        skipped.push(label);
        return;
      }
      included.push(label);
      var toolId = step.toolId || null;
      if (toolId === "dbt-model") {
        var name = deriveModelName(output,
          spec.models.length ? "model_" + (spec.models.length + 1) : "stg_model");
        if (modelNames[name]) name = name + "_" + (spec.models.length + 1);
        modelNames[name] = 1;
        spec.models.push({ name: name, sql: output });
      } else if (toolId === "dbt-tests") {
        var last = spec.models[spec.models.length - 1];
        if (last && !last.schemaYml) last.schemaYml = output;
        else extra("models/schema.yml", output);
      } else if (toolId === "soda-gen") {
        soda.push({ name: soda.length ? "soda_checks_" + (soda.length + 1)
          : "soda_checks", content: output });
      } else if (toolId === "airflow-dag" && !spec.dag) {
        spec.dag = { name: snake(chainId, "pipeline") + "_dag", code: output };
      } else if (toolId && CHAIN_EXTRA_PATHS[toolId]) {
        extra(CHAIN_EXTRA_PATHS[toolId], output);
      } else {
        extra("pipeline/" + snake(toolId || label, "step") + ".txt", output);
      }
    });

    if (soda.length === 1) spec.sodaChecks = soda[0].content;
    else if (soda.length > 1) spec.sodaChecks = soda;
    if (!Object.keys(spec.extraFiles).length) delete spec.extraFiles;
    if (!spec.models.length && !spec.sodaChecks && !spec.dag &&
        !spec.extraFiles) {
      throw new Error("No completed pipeline steps to export — run the " +
        "pipeline first, then download the project zip.");
    }
    return { spec: spec, included: included, skipped: skipped };
  }


  /* --------------------------------------- scenarios/audit/share */

  var TABS = ["prompt", "pipelines", "scenarios", "audit",
    "migrate", "perf", "playground", "examples"];

  var AUDIT_SAMPLE = [
    "--- models/marts/fct_orders.sql ---",
    "{{ config(materialized='incremental') }}",
    "select * from raw.orders",
    "--- models/staging/stg_customers.sql ---",
    "select customer_id, email from {{ source('raw', 'customers') }}",
    "--- models/schema.yml ---",
    "version: 2",
    "models:",
    "  - name: stg_customers",
    "    columns:",
    "      - name: customer_id",
    "      - name: email",
    "sources:",
    "  - name: raw",
    "    tables:",
    "      - name: customers",
    ""
  ].join("\n");

  // Scenario -> studio/share state. Prompt is the entry; chainId and
  // tool artifact ride along so share links restore the full setup.
  function scenarioToState(scenario) {
    if (!scenario || !scenario.prompt) {
      throw new Error("Scenario has no prompt to load.");
    }
    var state = { tab: "prompt", prompt: scenario.prompt };
    if (scenario.chainId) state.chainId = scenario.chainId;
    if (scenario.toolId) state.toolId = scenario.toolId;
    if (scenario.toolInput) state.input = scenario.toolInput;
    return state;
  }

  // /tool/<id> link carrying toolInput as share state when DeShare is
  // available and the payload fits; plain tool link otherwise (never
  // mint a broken link). Returns null when scenario has no tool.
  function toolShareUrl(scenario, shareApi) {
    if (!scenario || !scenario.toolId) return null;
    var plain = "/tool/" + scenario.toolId;
    if (!scenario.toolInput || !shareApi || !shareApi.buildShareUrl) {
      return plain;
    }
    try {
      return shareApi.buildShareUrl(plain, {
        toolId: scenario.toolId, input: scenario.toolInput
      });
    } catch (e) {
      return plain;
    }
  }

  // Finding -> displayable fix preview (path/apply/note/content).
  function fixPreview(finding) {
    var fix = finding && finding.fix;
    if (!fix) return null;
    return {
      path: fix.path || "",
      apply: fix.apply || "create",
      note: fix.note || "",
      content: String(fix.content || "")
    };
  }

  /*
   * Companion tools -> renderable links + chain references.
   * Shapes in: audit finding companionTools [{id, why}] with the
   * finding's chainId beside it; audit roll-up [{id, why, rules,
   * findings}]; prompt bundle.companionTools [{id, why, chainId}].
   * chainIds: extra chain id(s) not carried on the tools (audit).
   * Ids are internal constants, but validate the slug anyway so a
   * malformed id can never become an href; dupes keep first why.
   */
  var COMPANION_ID = /^[a-z0-9][a-z0-9-]*$/;
  function companionLinks(companions, chainIds) {
    var tools = [], seenTool = {}, chains = [], seenChain = {};
    function addChain(id) {
      var v = String(id == null ? "" : id).trim();
      if (COMPANION_ID.test(v) && !seenChain[v]) {
        seenChain[v] = 1; chains.push(v);
      }
    }
    (Array.isArray(chainIds) ? chainIds : [chainIds]).forEach(addChain);
    (companions || []).forEach(function (c) {
      if (!c) return;
      addChain(c.chainId);
      var id = String(c.id == null ? "" : c.id).trim();
      if (!COMPANION_ID.test(id) || seenTool[id]) return;
      seenTool[id] = 1;
      tools.push({ id: id, href: "/tool/" + id,
        why: String(c.why || ""),
        findings: typeof c.findings === "number" && c.findings > 0
          ? c.findings : 0 });
    });
    return { tools: tools, chains: chains };
  }

  function auditSummary(result) {
    if (!result || typeof result.score !== "number") {
      throw new Error("No audit result yet — run the audit first.");
    }
    var sum = result.summary || {};
    return {
      score: result.score, grade: result.grade || "?",
      kind: result.kind || "files",
      findings: (result.findings || []).length,
      critical: sum.critical || 0, major: sum.major || 0,
      minor: sum.minor || 0,
      models: sum.models || 0, files: sum.files || 0,
      deductions: result.deductions || [],
      assumptions: result.assumptions || []
    };
  }

  // Share state -> restore plan. Unknown tab falls back to prompt
  // with a warning; prompt presence means expand + regenerate.
  function shareRestorePlan(state) {
    if (!state || typeof state !== "object") return null;
    var tab = TABS.indexOf(state.tab) !== -1 ? state.tab : "prompt";
    return {
      tab: tab,
      tabWarning: state.tab && tab !== state.tab
        ? "Unknown tab '" + state.tab + "' in share link — opened Prompt instead."
        : "",
      prompt: state.prompt || "",
      chainId: state.chainId || "",
      input: state.input || "",
      toolId: state.toolId || "",
      expand: true,
      autoGenerate: !!state.prompt
    };
  }

  // Current UI values -> share state (empties omitted; DeShare also
  // drops empties and validates ids loudly).
  function buildStudioShareState(values) {
    var v = values || {}, state = {};
    ["toolId", "prompt", "chainId", "input", "tab"].forEach(function (k) {
      if (v[k] != null && String(v[k]).trim() !== "") state[k] = String(v[k]);
    });
    if (state.tab && TABS.indexOf(state.tab) === -1) delete state.tab;
    return state;
  }


  /* --------------------------------- validate/migrate/perf/etc */

  var MIGRATE_SAMPLES = {
    dialect: "SELECT NVL(amount, 0) AS amount, SYSDATE AS loaded_at\n" +
      "FROM orders WHERE ROWNUM <= 10",
    proc: "CREATE PROCEDURE load_orders AS BEGIN\n" +
      "  DELETE FROM fct_orders;\n" +
      "  INSERT INTO fct_orders\n" +
      "  SELECT order_id, amount FROM raw.orders WHERE amount > 0;\nEND",
    etl: "Source: raw.orders (order_id, status, amount)\n" +
      "Filter: status != 'cancelled'\n" +
      "Aggregator: group by status, sum(amount) as revenue\n" +
      "Target: fct_orders (key: order_id)"
  };
  var PERF_SAMPLE = "scanned 2.3 TB, 900M rows, took 14 minutes on " +
    "X-Large, partitions 3800 of 4000, spilled 40 GB, runs 24 times " +
    "a day, filters on order_date and region, 6 joins, output 120 rows";
  var PLAYGROUND_DDL = "CREATE TABLE orders (\n" +
    "  order_id NUMBER, customer_id NUMBER, region VARCHAR,\n" +
    "  status VARCHAR, amount NUMERIC(10,2), placed_on DATE\n)";
  var PLAYGROUND_SQL = "SELECT region, count(*) AS orders, " +
    "sum(amount) AS revenue\nFROM orders\n" +
    "WHERE status != 'cancelled'\nGROUP BY region\nORDER BY revenue DESC";

  // Cards to render for a bundle: a routed bundle.artifact (unit
  // test, semantic metric, GDPR delete, pivot...) is the thing the
  // user actually asked for, so it gets its own card FIRST; the
  // standard slot holding the identical code is then skipped so the
  // same code is not shown twice.
  function artifactCards(bundle) {
    var cards = [];
    var routed = bundle && codeOf(bundle.artifact).trim()
      ? codeOf(bundle.artifact) : "";
    if (routed) {
      var type = bundle.intent && bundle.intent.artifactType;
      cards.push({ key: "artifact",
        label: "Requested artifact" + (type
          ? " — " + String(type).replace(/_/g, " ") : ""),
        code: routed, routed: true });
    }
    ARTIFACTS.forEach(function (a) {
      var code = codeOf(bundle && bundle[a.key]);
      if (!code.trim()) return;
      if (routed && code === routed) return; // duplicate slot
      cards.push({ key: a.key, label: a.label, code: code });
    });
    return cards;
  }

  // One-line semantic-coverage summary for the status line.
  function semanticText(validation) {
    var sem = validation && validation.semantic;
    if (!sem) return "";
    return " Semantic coverage " + sem.coverage + "% (" + sem.covered +
      "/" + sem.total + " prompt concepts in code)" +
      (sem.missingLabels && sem.missingLabels.length
        ? "; missing: " + sem.missingLabels.join(", ") + "." : ".");
  }

  // Bundle -> per-artifact validation badge data. Null when the
  // validator is unavailable (panel still renders, badge says so).
  // Pass the prompt so semantic coverage is checked, not just syntax.
  function validationBadges(bundle, validateApi, prompt) {
    if (!validateApi || !validateApi.validateArtifacts) return null;
    var r = validateApi.validateArtifacts(bundle,
      prompt ? { prompt: prompt } : undefined);
    var badges = {};
    ARTIFACTS.forEach(function (a) {
      var res = r.results[a.key];
      if (!res) return;
      badges[a.key] = {
        ok: res.ok, errors: res.errors || [], warnings: res.warnings || [],
        label: res.ok
          ? "\u2713 valid" + (res.warnings.length
              ? " \u00b7 " + res.warnings.length + " warning(s)" : "")
          : "\u2717 " + res.errors.length + " error(s)" +
            (res.warnings.length
              ? " \u00b7 " + res.warnings.length + " warning(s)" : "")
      };
    });
    // Routed artifact card reuses the badge of the slot holding the
    // identical code (it was validated there).
    if (bundle && codeOf(bundle.artifact).trim() && !badges.artifact) {
      for (var i = 0; i < ARTIFACTS.length; i++) {
        if (codeOf(bundle[ARTIFACTS[i].key]) === codeOf(bundle.artifact) &&
            badges[ARTIFACTS[i].key]) {
          badges.artifact = badges[ARTIFACTS[i].key];
          break;
        }
      }
    }
    return { ok: r.ok, checked: r.checked, errors: r.errors,
      warnings: r.warnings, badges: badges,
      semantic: r.semantic || null };
  }

  function noteList(items, fmt) {
    return (items || []).map(fmt || function (x) { return String(x); });
  }

  // Normalize the three migrate modes to outputs + note groups.
  function migrateRun(mode, input, migrateApi, dialect) {
    if (!migrateApi) throw new Error("Migration engine did not load — reload the page and retry.");
    if (!input || !String(input).trim()) {
      throw new Error("Paste the legacy SQL / procedure / mapping first — the sample shows the format.");
    }
    var r, outputs = [], groups = [];
    if (mode === "dialect") {
      r = migrateApi.convertDialect(input, dialect || "oracle");
      outputs.push({ label: "Snowflake SQL (from " + r.from + ")", code: r.sql });
      groups.push(["Conversions applied", noteList(r.conversions, function (c) {
        return c.detail + " \u00d7" + c.count; })]);
      groups.push(["Flagged — not converted", noteList(r.flags, function (f) {
        return typeof f === "string" ? f : (f.message || JSON.stringify(f)); })]);
      groups.push(["TODO before running", noteList(r.todos)]);
    } else if (mode === "proc") {
      r = migrateApi.storedProcToDbt(input);
      (r.models || []).forEach(function (m) {
        outputs.push({ label: "dbt model " + m.name + " (.sql)", code: m.sql });
      });
      (r.tests || []).forEach(function (t) {
        outputs.push({ label: "Reconciliation test " + t.name + " (.sql)", code: t.sql });
      });
      groups.push(["Assumptions — check these", noteList(r.assumptions)]);
      groups.push(["Flagged — needs a decision", noteList(r.flags, function (f) {
        return typeof f === "string" ? f : (f.message || JSON.stringify(f)); })]);
      groups.push(["TODO before running", noteList(r.todos)]);
    } else if (mode === "etl") {
      r = migrateApi.etlMappingToDbt(input);
      outputs.push({ label: "dbt model " + r.model.name + " (.sql)", code: r.model.sql });
      if (r.schemaYml) outputs.push({ label: "dbt schema.yml (tests + docs)", code: r.schemaYml });
      groups.push(["Transformations mapped", noteList(r.transformations, function (t) {
        return t.type + ": " + t.detail; })]);
      groups.push(["Assumptions — check these", noteList(r.assumptions)]);
      groups.push(["TODO before running", noteList(r.todos)]);
    } else {
      throw new Error("Unknown migrate mode '" + mode + "' — pick dialect, stored procedure, or ETL mapping.");
    }
    if (!outputs.length) throw new Error("Migration produced no output — check the input format against the sample.");
    return { outputs: outputs,
      groups: groups.filter(function (g) { return g[1].length; }) };
  }

  function perfRun(input, perfApi) {
    if (!perfApi || !perfApi.analyzeQuery) {
      throw new Error("Perf advisor did not load — reload the page and retry.");
    }
    if (!input || !String(input).trim()) {
      throw new Error("Describe the query stats first, e.g. \"" + PERF_SAMPLE + "\".");
    }
    var r = perfApi.analyzeQuery(input);
    return { result: r,
      report: perfApi.formatReport ? perfApi.formatReport(r) : "",
      recommendations: r.recommendations || [],
      assumptions: r.assumptions || [], unknowns: r.unknowns || [] };
  }

  function formatCell(v) {
    if (v === null || v === undefined) return "NULL";
    if (typeof v === "number") {
      return Number.isInteger(v) ? String(v)
        : String(Math.round(v * 100) / 100);
    }
    return String(v);
  }

  // DDL -> seeded sample rows -> mini SELECT. Display capped in UI.
  function playgroundRun(ddl, n, sql, pgApi) {
    if (!pgApi || !pgApi.generateRows || !pgApi.runSelect) {
      throw new Error("Playground engine did not load — reload the page and retry.");
    }
    var count = Number(n);
    if (!Number.isInteger(count) || count < 1) {
      throw new Error("Row count must be a whole number >= 1 (cap " +
        (pgApi.MAX_ROWS || 100000) + ").");
    }
    var gen = pgApi.generateRows(ddl, count);
    var tables = {};
    tables[gen.name] = gen.rows;
    var r = pgApi.runSelect(sql, tables);
    return { table: gen.name, generated: gen.rows.length,
      columns: r.columns, rows: r.rows, rowCount: r.rowCount, ms: r.ms };
  }

  // Example -> try plan: fill current tool input when already on
  // that tool, else share-link to it with the example prefilled.
  function exampleTryPlan(example, currentToolId, shareApi) {
    if (!example || !example.toolId) {
      throw new Error("Example has no tool to try.");
    }
    if (example.toolId === currentToolId) {
      return { action: "fill", toolId: example.toolId,
        input: example.exampleInput || "" };
    }
    return { action: "link", toolId: example.toolId,
      url: toolShareUrl({ toolId: example.toolId,
        toolInput: example.exampleInput }, shareApi) };
  }


  /* ------------------------------------------------ AI prompt mode */

  var AI_SECTIONS = [
    { key: "dbtModel", heading: "dbt model", fence: "sql" },
    { key: "dbtSchemaYml", heading: "dbt schema.yml", fence: "yaml" },
    { key: "sodaChecks", heading: "Soda checks", fence: "yaml" },
    { key: "airflowDag", heading: "Airflow DAG", fence: "python" }
  ];
  var AI_MAX_CONTEXT = 60000;

  function capText(text, label) {
    var t = String(text == null ? "" : text);
    if (t.length <= AI_MAX_CONTEXT) return t;
    return t.slice(0, AI_MAX_CONTEXT) + "\n[... " + label +
      " truncated at " + AI_MAX_CONTEXT + " characters for this prompt ...]";
  }

  /*
   * Exact AI prompt for free-form prompt-to-code. Grounded schema /
   * context (DDL, schema.yml, conventions) is included verbatim and
   * visible in the preview; the model is told to use only those
   * columns and mark everything else TODO, never invent.
   */
  function buildAiPrompt(opts) {
    opts = opts || {};
    var prompt = String(opts.prompt || "").trim();
    if (!prompt) {
      throw new Error("Describe the pipeline first, e.g. \"" +
        SAMPLE_PROMPT + "\" — nothing was sent.");
    }
    var context = String(opts.context || "").trim();
    var system = [
      "You are a senior data engineer generating a production-minded dbt + Soda + Airflow bundle for a Stackpile user.",
      "Never invent table names, column names, keys, or numbers. If the request or the grounded schema does not name something you need, write a clearly marked TODO placeholder in the code and list it under Assumptions and TODOs.",
      context
        ? "A grounded project schema/context is provided below. Use ONLY the tables and columns it names, with their exact spelling and types. Anything not in it is a TODO, not a guess."
        : "No grounded schema was provided, so source tables/columns you cannot know must be TODO placeholders, not invented names presented as real.",
      "Handle production edge cases explicitly where relevant: late/duplicate data, CDC deletes, timezone boundaries, idempotent backfills, PII. State what you assumed.",
      "Output EXACTLY these sections, in this order, each code section containing ONE fenced code block and nothing else:",
      "## dbt model",
      "```sql",
      "...",
      "```",
      "## dbt schema.yml",
      "```yaml",
      "...",
      "```",
      "## Soda checks",
      "```yaml",
      "...",
      "```",
      "## Airflow DAG",
      "```python",
      "...",
      "```",
      "## Assumptions and TODOs",
      "- one bullet per assumption or TODO",
      "No prose outside those sections. Your output will be labelled AI-generated, parsed into artifact cards, and validated before use."
    ].join("\n");
    var lines = ["Request:", prompt, ""];
    lines.push("Project schema/context (grounding, provided by the user):");
    lines.push(context ? capText(context, "project context")
      : "(none provided — use TODO placeholders for unknown schema)");
    return { system: system, user: lines.join("\n"), grounded: !!context };
  }

  var AI_HEADING_KEYS = [
    [/dbt\s*model/i, "dbtModel"],
    [/schema\.?ya?ml|dbt\s*schema/i, "dbtSchemaYml"],
    [/soda/i, "sodaChecks"],
    [/airflow|dag/i, "airflowDag"],
    [/assumption|todo/i, "notes"]
  ];

  /*
   * Parse the sectioned AI response into the same bundle shape the
   * deterministic generator returns, so cards/badges/zip reuse one
   * path. Missing sections are named, never fabricated; a response
   * with no recognisable artifact section throws loudly.
   */
  function parseAiArtifacts(text) {
    var raw = String(text == null ? "" : text);
    if (!raw.trim()) {
      throw new Error("AI returned an empty response — no artifacts parsed.");
    }
    var sections = {}, notes = [], current = null;
    raw.split(/\r?\n/).forEach(function (line) {
      var h = line.match(/^#{1,4}\s+(.+?)\s*#*\s*$/);
      if (h) {
        current = null;
        for (var i = 0; i < AI_HEADING_KEYS.length; i++) {
          if (AI_HEADING_KEYS[i][0].test(h[1])) {
            current = AI_HEADING_KEYS[i][1];
            break;
          }
        }
        if (current && current !== "notes" && !sections[current]) {
          sections[current] = [];
        }
        return;
      }
      if (current === "notes") notes.push(line);
      else if (current) sections[current].push(line);
    });
    var bundle = { aiGenerated: true, intent: {
      assumptions: [], todos: [], unknowns: [],
      target: { name: "ai_model" } } };
    var missing = [];
    AI_SECTIONS.forEach(function (sec) {
      var body = (sections[sec.key] || []).join("\n");
      var fence = body.match(/```[a-zA-Z0-9_-]*\n([\s\S]*?)(?:```|$)/);
      var code = (fence ? fence[1] : body).trim();
      if (code) bundle[sec.key] = { code: code };
      else missing.push(sec.heading);
    });
    if (!bundle.dbtModel && !bundle.dbtSchemaYml &&
        !bundle.sodaChecks && !bundle.airflowDag) {
      throw new Error("Could not parse any artifact section (dbt model / " +
        "schema.yml / Soda / Airflow DAG) from the AI response — the raw " +
        "answer is shown above; ask again or switch to Deterministic mode.");
    }
    notes.forEach(function (line) {
      var item = line.replace(/^\s*[-*]\s*/, "").trim();
      if (!item) return;
      if (/todo/i.test(item)) bundle.intent.todos.push(item);
      else bundle.intent.assumptions.push(item);
    });
    if (missing.length) {
      bundle.intent.todos.push("AI response missing section(s): " +
        missing.join(", ") + " — generate those separately.");
    }
    bundle.missing = missing;
    if (bundle.dbtModel) {
      bundle.intent.target.name =
        deriveModelName(bundle.dbtModel.code, "ai_model");
    }
    return bundle;
  }

  // Send gate (testable): no key and not keyless Ollama -> refuse.
  function aiSendGate(selection, hasKey) {
    var provider = selection && selection.provider;
    if (provider === "ollama") return { ok: true };
    if (typeof hasKey === "function" && hasKey(provider)) return { ok: true };
    return { ok: false, error: { code: "no-key",
      message: "No API key configured for this provider — nothing was " +
        "sent. Add your own key (BYOK) to use AI mode, or use " +
        "Deterministic mode (no key needed)." } };
  }

  /*
   * Deterministic generation with optional grounding, via the real
   * DeGround API: parseContext(text) -> groundIntent(intent, ctx) ->
   * DePrompt.generateAll(groundedIntent) -> applyConventions(bundle,
   * ctx). generateAll accepts an intent object (asIntent). Unparseable
   * context throws loudly from parseContext. Without context (or
   * without the module) generate ungrounded and say so
   * (contextUsed:false) instead of pretending the context applied.
   */
  function groundedGenerate(prompt, context, promptApi, groundApi) {
    if (!promptApi || !promptApi.generateAll) {
      throw new Error("Prompt engine did not load — reload the page and retry.");
    }
    var ctxText = String(context || "").trim();
    if (ctxText && groundApi &&
        typeof groundApi.parseContext === "function" &&
        typeof groundApi.groundIntent === "function" &&
        typeof groundApi.applyConventions === "function" &&
        typeof promptApi.parseIntent === "function") {
      var ctx = groundApi.parseContext(ctxText);
      var grounded = groundApi.groundIntent(
        promptApi.parseIntent(prompt), ctx);
      var bundle = groundApi.applyConventions(
        promptApi.generateAll(grounded), ctx);
      var grounding = grounded.grounding || {};
      return { bundle: bundle, contextUsed: true,
        detected: ctx.detected || [],
        replacements: grounding.replacements || [],
        unmatched: grounding.unmatched || [],
        conventionsApplied: bundle.conventionsApplied || [] };
    }
    return { bundle: promptApi.generateAll(prompt), contextUsed: false,
      replacements: [], unmatched: [] };
  }

  function isDeTool(tool) {
    return !!(tool && tool.cat === DE_CAT &&
      typeof tool.id === "string" && tool.id);
  }

  /* ------------------------------------------------------------ UI */

  var CSS = ""
    + ".de-studio{margin:18px 0}"
    + ".de-studio .des-card{border:1.5px solid var(--line,#d8c9ae);"
    + "border-radius:14px;padding:12px;margin:0 0 10px;background:var(--bg,#fff)}"
    + ".de-studio .des-card h3{margin:0 0 8px;font-size:.98rem}"
    + ".de-studio textarea{width:100%;box-sizing:border-box}"
    + ".de-studio .des-notes{margin:0 0 12px;padding-left:18px;font-size:.88rem}"
    + ".de-studio .des-tab[aria-selected=true]{font-weight:800}"
    + ".de-studio [role=tablist]{display:flex;flex-wrap:wrap;gap:6px}"
    + ".de-studio .des-tablewrap{overflow-x:auto;margin:0 0 10px}"
    + ".de-studio table.des-grid{border-collapse:collapse;font-size:.88rem}"
    + ".de-studio table.des-grid th,.de-studio table.des-grid td{"
    + "border:1px solid var(--line,#d8c9ae);padding:4px 8px;text-align:left;"
    + "white-space:nowrap}"
    + ".de-studio .des-badge{font-size:.82rem;font-weight:700;margin:0 0 6px}"
    + ".de-studio .des-companions{margin:10px 0}"
    + ".de-studio .des-companions h4{margin:8px 0 4px;font-size:.92rem}"
    + ".de-studio .des-companions .des-notes{margin-bottom:6px}";

  function injectCss(doc) {
    if (doc.getElementById("deStudioCss")) return;
    var st = doc.createElement("style");
    st.id = "deStudioCss";
    st.textContent = CSS;
    doc.head.appendChild(st);
  }

  var panel = null;
  var currentToolId = null;
  var lastBundle = null;
  var pipelinesMounted = false;
  var scenariosMounted = false;
  var lastAudit = null;
  var shareRestoreAttempted = false;

  function setStatus(msg, isError) {
    if (!panel) return;
    var el = panel.querySelector("[data-des-status]");
    if (!el) return;
    el.textContent = msg || "";
    el.style.color = isError ? "#b3261e" : "";
    el.style.fontWeight = isError ? "700" : "";
  }

  /*
   * Companion section as safe DOM only (createElement/textContent,
   * never innerHTML with data): tool links + chain reference
   * button(s) that open the Pipelines tab on that chain. Plain
   * whole-phrase text nodes, so page-translate's MutationObserver
   * can dictionary/MT-translate them like other Studio strings.
   * Returns null when there is nothing valid to show.
   */
  function companionSection(doc, companions, chainIds, heading) {
    var view = companionLinks(companions, chainIds);
    if (!doc || (!view.tools.length && !view.chains.length)) return null;
    var sec = doc.createElement("div");
    sec.className = "des-companions";
    sec.setAttribute("data-des-companions", "");
    var h = doc.createElement("h4");
    h.textContent = heading || "Companion tools";
    sec.appendChild(h);
    if (view.tools.length) {
      var ul = doc.createElement("ul");
      ul.className = "des-notes";
      view.tools.forEach(function (t) {
        var li = doc.createElement("li");
        var a = doc.createElement("a");
        a.setAttribute("href", t.href);
        a.textContent = t.id;
        li.appendChild(a);
        var rest = (t.why ? " — " + t.why : "") +
          (t.findings > 1
            ? " (recommended by " + t.findings + " findings)" : "");
        if (rest) li.appendChild(doc.createTextNode(rest));
        ul.appendChild(li);
      });
      sec.appendChild(ul);
    }
    view.chains.forEach(function (chainId) {
      var p = doc.createElement("p");
      p.className = "msg";
      p.appendChild(doc.createTextNode("Pipeline chain: "));
      var btn = doc.createElement("button");
      btn.setAttribute("type", "button");
      btn.className = "act2";
      btn.setAttribute("data-des-chain", chainId);
      var chain = root.DePipelines && root.DePipelines.chainById
        ? root.DePipelines.chainById(chainId) : null;
      btn.textContent = chain && chain.title
        ? chain.title + " (" + chainId + ")" : chainId;
      btn.addEventListener("click", function () { openChain(chainId); });
      p.appendChild(btn);
      sec.appendChild(p);
    });
    return sec;
  }

  // Open the Pipelines tab with a chain selected (same select +
  // change-event path share-restore uses; unknown id = no-op).
  function selectChain(chainId) {
    mountPipelines();
    var select = panel.querySelector("[data-des-pipelines] #depChain");
    if (!select) return false;
    var known = Array.prototype.some.call(select.options, function (o) {
      return o.value === chainId;
    });
    if (!known) return false;
    select.value = chainId;
    try {
      select.dispatchEvent(new root.Event("change", { bubbles: true }));
    } catch (e) { /* sample input stays as-is */ }
    return true;
  }

  function openChain(chainId) {
    expandPanel();
    switchTab("pipelines");
    if (selectChain(chainId)) {
      setStatus("Pipeline chain '" + chainId + "' selected — paste " +
        "your input and Run all, or edit the sample first.");
    }
  }

  function notesHtml(bundle) {
    var intent = bundle.intent || {};
    var groups = [
      ["Assumptions — check these", uniq([].concat(intent.assumptions || [],
        ARTIFACTS.reduce(function (acc, a) {
          return acc.concat((bundle[a.key] || {}).assumptions || []);
        }, [])))],
      ["TODO before running", uniq([].concat(intent.todos || [],
        ARTIFACTS.reduce(function (acc, a) {
          return acc.concat((bundle[a.key] || {}).todos || []);
        }, [])))],
      ["Not understood from the prompt", uniq(intent.unknowns || [])]
    ];
    return groups.filter(function (g) { return g[1].length; })
      .map(function (g) {
        return "<h3>" + escapeHtml(g[0]) + "</h3><ul class=\"des-notes\">" +
          g[1].map(function (n) {
            return "<li>" + escapeHtml(n) + "</li>";
          }).join("") + "</ul>";
      }).join("");
  }

  function renderBundle(bundle, prompt) {
    var wrap = panel.querySelector("[data-des-results]");
    var validation = null;
    try { validation = validationBadges(bundle, root.DeValidate, prompt); }
    catch (e) { validation = null; }
    var cards = artifactCards(bundle).map(function (a) {
      var badge = validation && validation.badges[a.key];
      var badgeHtml = badge
        ? '<p class="des-badge" style="color:' +
          (badge.ok ? "#1e7d32" : "#b3261e") + '">' +
          escapeHtml(badge.label) + "</p>" +
          (badge.errors.length || badge.warnings.length
            ? '<ul class="des-notes">' +
              badge.errors.map(function (e) {
                return "<li>Error line " + e.line + ": " +
                  escapeHtml(e.message) + "</li>"; }).join("") +
              badge.warnings.map(function (w) {
                return "<li>Warning line " + w.line + ": " +
                  escapeHtml(w.message) + "</li>"; }).join("") + "</ul>"
            : "")
        : '<p class="des-badge">Validation unavailable — reload to check</p>';
      return '<section class="des-card"><h3>' + escapeHtml(a.label) +
        "</h3>" + badgeHtml +
        '<textarea class="out" readonly spellcheck="false" rows="12" ' +
        'data-des-artifact="' + escapeHtml(a.key) + '">' +
        escapeHtml(a.code) + "</textarea>" +
        '<div class="actions"><button type="button" class="act2" ' +
        'data-des-copy="' + escapeHtml(a.key) + '">Copy</button></div></section>';
    }).join("");
    var semLine = semanticText(validation).trim();
    wrap.innerHTML = (semLine
      ? '<p class="msg" data-des-semantic><strong>' +
        escapeHtml(semLine) + "</strong></p>"
      : "") + (bundle.aiGenerated
      ? '<p class="msg"><strong>AI-generated — verify before use.</strong> ' +
        "Validation badges are structural checks, not proof of correctness.</p>"
      : "") + notesHtml(bundle) + cards;
    var compSec = companionSection(root.document, bundle.companionTools,
      null, "Companion tools for this bundle");
    if (compSec) {
      var firstCard = wrap.querySelector(".des-card");
      if (firstCard) wrap.insertBefore(compSec, firstCard);
      else wrap.appendChild(compSec);
    }
    wrap.querySelectorAll("[data-des-copy]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var ta = wrap.querySelector(
          '[data-des-artifact="' + btn.getAttribute("data-des-copy") + '"]');
        if (!ta) return;
        if (root.navigator && root.navigator.clipboard &&
            root.navigator.clipboard.writeText) {
          root.navigator.clipboard.writeText(ta.value).then(function () {
            btn.textContent = "Copied";
          }, function () { ta.select(); });
        } else {
          ta.select();
        }
      });
    });
    var dl = panel.querySelector("[data-des-download]");
    if (dl) dl.disabled = false;
  }

  function promptValues() {
    var input = panel.querySelector("[data-des-prompt]");
    var ctx = panel.querySelector("[data-des-context]");
    return { prompt: input ? input.value.trim() : "",
      context: ctx ? ctx.value : "" };
  }

  function onGenerate() {
    var v = promptValues();
    if (!v.prompt) {
      setStatus("Describe the pipeline first, e.g. \"" + SAMPLE_PROMPT + "\".", true);
      return;
    }
    var r;
    try {
      r = groundedGenerate(v.prompt, v.context, root.DePrompt, root.DeGround);
    } catch (e) {
      lastBundle = null;
      setStatus((e && e.message) || String(e), true);
      return;
    }
    lastBundle = r.bundle;
    renderBundle(lastBundle, v.prompt);
    var val = null;
    try { val = validationBadges(lastBundle, root.DeValidate, v.prompt); } catch (e) {}
    setStatus("Generated locally from your prompt — deterministic draft, " +
      "nothing was sent anywhere." +
      (v.context.trim()
        ? (r.contextUsed
            ? " Project context applied via grounding" +
              (r.detected && r.detected.length
                ? " (" + r.detected.join("; ") + ")" : "") +
              (r.replacements && r.replacements.length
                ? ". Grounded: " + r.replacements.map(function (x) {
                    return x.from + " → " + x.to;
                  }).join(", ") + "."
                : ". No placeholder replacements were needed.") +
              (r.unmatched && r.unmatched.length
                ? " Unmatched in context: " + r.unmatched.join("; ") + "."
                : "") +
              (r.conventionsApplied && r.conventionsApplied.length
                ? " " + r.conventionsApplied.join(" ") : "")
            : " Note: project context was NOT used in Deterministic mode " +
              "(grounding module unavailable) — AI mode includes it in " +
              "the prompt.")
        : "") +
      (val ? " Validation: " + val.checked + " artifacts checked, " +
        val.errors.length + " error(s), " + val.warnings.length +
        " warning(s) — badges on each card." + semanticText(val) : "") +
      " Resolve the TODOs before running.");
  }

  /* ------------------------------------------------ AI mode (BYOK) */

  var aiProviderBar = null, aiNoKeyCard = null, aiByokReady = null;

  function loadByokUi() {
    if (root.AiByokUI) return Promise.resolve(root.AiByokUI);
    return new Promise(function (resolve, reject) {
      var sc = root.document.createElement("script");
      sc.src = "assets/js/ai-byok-ui.js" +
        (root.__SPV ? "?v=" + encodeURIComponent(String(root.__SPV)) : "");
      sc.async = true;
      sc.onload = function () {
        if (root.AiByokUI) resolve(root.AiByokUI);
        else reject(new Error("The BYOK module loaded but did not start."));
      };
      sc.onerror = function () {
        reject(new Error("Could not load the BYOK module — nothing was sent."));
      };
      (root.document.head || root.document.documentElement).appendChild(sc);
    });
  }

  function ensureAiByok() {
    if (!aiByokReady) {
      aiByokReady = loadByokUi()
        .then(function (UI) { return UI.loadCore().then(function () { return UI; }); })
        .catch(function (e) { aiByokReady = null; throw e; });
    }
    return aiByokReady;
  }

  function mountAiControls(UI) {
    var barEl = panel.querySelector("[data-des-ai-bar]");
    var noKeyEl = panel.querySelector("[data-des-ai-nokey]");
    // Provider bar renders its own "Uses your API key" line; no
    // separate badge (that duplicated the line — fixed 23 Dec).
    if (!aiProviderBar && barEl) {
      aiProviderBar = UI.mountProviderBar(barEl, {
        onChange: function (sel) {
          if (aiNoKeyCard) aiNoKeyCard.update(sel.provider);
        }
      });
    }
    if (!aiNoKeyCard && noKeyEl && aiProviderBar) {
      aiNoKeyCard = UI.mountNoKeyCard(noKeyEl,
        { provider: aiProviderBar.getSelection().provider });
    }
  }

  function aiStatus(msg, isError) {
    var el = panel.querySelector("[data-des-ai-status]");
    if (el) {
      el.textContent = msg || "";
      el.style.color = isError ? "#b3261e" : "";
      el.style.fontWeight = isError ? "700" : "";
    }
    if (isError) setStatus(msg, true);
  }

  function currentAiPrompt() {
    var v = promptValues();
    return buildAiPrompt(v);
  }

  function showAiPreview() {
    var p = currentAiPrompt();
    var pre = panel.querySelector("[data-des-ai-preview]");
    if (pre) {
      pre.hidden = false;
      pre.value = "SYSTEM:\n" + p.system + "\n\nUSER:\n" + p.user;
    }
    return p;
  }

  function onAiPreview() {
    try {
      var p = showAiPreview();
      aiStatus("Exact prompt shown below — nothing sent yet." +
        (p.grounded ? " Project context is included verbatim."
          : " No project context: unknown schema will come back as TODOs."));
    } catch (e) {
      aiStatus((e && e.message) || String(e), true);
    }
  }

  function onAiSend() {
    var prompt;
    try { prompt = showAiPreview(); }
    catch (e) { aiStatus((e && e.message) || String(e), true); return; }
    var sendBtn = panel.querySelector("[data-des-ai-send]");
    var rawWrap = panel.querySelector("[data-des-ai-raw-wrap]");
    var rawEl = panel.querySelector("[data-des-ai-raw]");
    if (sendBtn) sendBtn.disabled = true;
    aiStatus("Loading your provider settings…");
    ensureAiByok().then(function (UI) {
      mountAiControls(UI);
      var selection = aiProviderBar ? aiProviderBar.getSelection() : {};
      var core = root.AiByok;
      var gate = aiSendGate(selection, function (p) {
        return !!(core && core.hasKey && core.hasKey(p));
      });
      if (!gate.ok) {
        if (aiNoKeyCard) aiNoKeyCard.refresh();
        aiStatus(gate.error.message, true);
        return null;
      }
      if (rawWrap) rawWrap.hidden = false;
      return UI.runChat({
        selection: selection,
        system: prompt.system,
        messages: [{ role: "user",
          parts: [{ type: "text", text: prompt.user }] }],
        outputEl: rawEl,
        statusEl: panel.querySelector("[data-des-ai-status]"),
        stopBtn: panel.querySelector("[data-des-ai-stop]"),
        filename: "stackpile-de-studio-ai.txt"
      });
    }).then(function (r) {
      if (!r) return;
      if (r.ok) {
        try {
          lastBundle = parseAiArtifacts(r.text);
        } catch (e) {
          lastBundle = null;
          aiStatus((e && e.message) || String(e), true);
          return;
        }
        renderBundle(lastBundle, promptValues().prompt);
        var val = null;
        try { val = validationBadges(lastBundle, root.DeValidate,
          promptValues().prompt); } catch (e) {}
        aiStatus("Done. AI-generated artifacts below — verify before use" +
          (lastBundle.missing.length
            ? "; missing section(s): " + lastBundle.missing.join(", ") : "") +
          (val ? ". Validation: " + val.errors.length + " error(s), " +
            val.warnings.length + " warning(s)." + semanticText(val) : "."));
        setStatus("AI-generated bundle ready — labelled on the cards, " +
          "validation badges applied, zip download enabled.");
      } else if (r.error) {
        aiStatus(r.error.message || "The AI request failed. Nothing else was sent.", true);
        if (r.error.code === "no-key" && aiNoKeyCard) aiNoKeyCard.refresh();
      }
    }).catch(function (e) {
      aiStatus((e && e.message) || "Could not load the BYOK module — nothing was sent.", true);
    }).then(function () {
      if (sendBtn) sendBtn.disabled = false;
    });
  }

  function onModeChange() {
    var mode = panel.querySelector("[data-des-mode]");
    var ai = mode && mode.value === "ai";
    var aiBox = panel.querySelector("[data-des-ai]");
    var gen = panel.querySelector("[data-des-generate]");
    if (aiBox) aiBox.hidden = !ai;
    if (gen) gen.hidden = !!ai;
    if (ai) {
      ensureAiByok().then(mountAiControls).catch(function (e) {
        aiStatus((e && e.message) || "Could not load the BYOK module — nothing was sent.", true);
      });
    }
  }

  function downloadSpec(spec, doneMsg) {
    if (!root.DeExport || !root.DeExport.downloadProject) {
      setStatus("Export module did not load — reload the page and retry.", true);
      return;
    }
    try {
      var r = root.DeExport.downloadProject(spec);
      setStatus(doneMsg + " (" + r.filename + ", " + r.files + " files).");
    } catch (e) {
      setStatus((e && e.message) || String(e), true);
    }
  }

  function onDownloadPrompt() {
    try {
      downloadSpec(artifactsToExportSpec(lastBundle),
        "Downloaded dbt project zip");
    } catch (e) {
      setStatus((e && e.message) || String(e), true);
    }
  }

  // Read the pipeline cards exactly as shown (user edits included).
  function readChainSteps() {
    var steps = [];
    panel.querySelectorAll("[data-des-pipelines] .dep-card").forEach(
      function (card) {
        var meta = card.querySelector(".dep-meta");
        var head = card.querySelector("h3");
        var out = card.querySelector("[data-dep-out]");
        var toolId = meta ? meta.textContent.split("·")[0].trim() : "";
        steps.push({
          toolId: toolId && toolId !== "generated locally" ? toolId : null,
          label: head ? head.textContent.replace(/^\d+\.\s*/, "") : "step",
          status: card.getAttribute("data-status") || (out ? "ok" : "error"),
          output: out ? out.value : ""
        });
      });
    return steps;
  }

  function onDownloadChain() {
    var select = panel.querySelector("[data-des-pipelines] #depChain");
    try {
      var r = chainExport(readChainSteps(), select ? select.value : "pipeline");
      downloadSpec(r.spec, "Downloaded pipeline project zip from " +
        r.included.length + " completed step(s)" +
        (r.skipped.length
          ? "; excluded: " + r.skipped.join(", ") : ""));
    } catch (e) {
      setStatus((e && e.message) || String(e), true);
    }
  }

  function mountPipelines() {
    if (pipelinesMounted) return;
    var host = panel.querySelector("[data-des-pipelines]");
    if (!host) return;
    if (!root.DePipelines || !root.DePipelines.renderPipelines) {
      host.innerHTML = '<p class="msg">Click-pipeline engine did not ' +
        "load — reload the page and retry.</p>";
      return;
    }
    try {
      root.DePipelines.renderPipelines(host);
      pipelinesMounted = true;
    } catch (e) {
      host.innerHTML = '<p class="msg">' +
        escapeHtml((e && e.message) || String(e)) + "</p>";
    }
  }


  function switchTab(tab) {
    if (!panel || TABS.indexOf(tab) === -1) tab = "prompt";
    panel.querySelectorAll("[data-des-tab]").forEach(function (b) {
      b.setAttribute("aria-selected",
        b.getAttribute("data-des-tab") === tab ? "true" : "false");
    });
    panel.querySelectorAll("[data-des-section]").forEach(function (sec) {
      sec.hidden = sec.getAttribute("data-des-section") !== tab;
    });
    if (tab === "pipelines") mountPipelines();
    if (tab === "scenarios") mountScenarios();
    if (tab === "examples") mountExamples();
  }

  function expandPanel() {
    if (!panel) return;
    var body = panel.querySelector("[data-des-body]");
    var toggle = panel.querySelector("[data-des-toggle]");
    if (body) body.hidden = false;
    if (toggle) toggle.setAttribute("aria-expanded", "true");
  }

  /* ---------------------------------------------------- scenarios */

  function renderScenarios() {
    var host = panel.querySelector("[data-des-scenario-cards]");
    if (!host) return;
    if (!root.DeScenarios) {
      host.innerHTML = '<p class="msg">Scenario library did not load — ' +
        "reload the page and retry.</p>";
      return;
    }
    var q = panel.querySelector("[data-des-scenario-search]");
    var cat = panel.querySelector("[data-des-scenario-cat]");
    var list = root.DeScenarios.searchScenarios(q ? q.value : "");
    if (cat && cat.value) {
      list = list.filter(function (sc) { return sc.category === cat.value; });
    }
    if (!list.length) {
      host.innerHTML = '<p class="msg">No scenarios match — clear the ' +
        "search or pick another category.</p>";
      return;
    }
    host.innerHTML = list.map(function (sc) {
      var toolUrl = toolShareUrl(sc, root.DeShare);
      return '<section class="des-card"><h3>' + (sc.toolId && typeof spToolIcon === "function" ? spToolIcon(sc.toolId, "cat-ico", "Data Engineering") + " " : "") + escapeHtml(sc.title) +
        '</h3><p class="msg">' + escapeHtml(sc.category) + " · " +
        escapeHtml(sc.description || "") + "</p>" +
        '<p class="msg"><em>' + escapeHtml(sc.prompt) + "</em></p>" +
        '<div class="actions">' +
        '<button type="button" class="act2" data-des-scenario-load="' +
        escapeHtml(sc.id) + '">Load prompt</button>' +
        (toolUrl
          ? '<a class="act2" style="text-decoration:none" href="' +
            escapeHtml(toolUrl) + '">Open tool</a>'
          : "") +
        "</div></section>";
    }).join("");
    host.querySelectorAll("[data-des-scenario-load]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        try {
          var sc = root.DeScenarios.getScenario(
            btn.getAttribute("data-des-scenario-load"));
          var state = scenarioToState(sc);
          var input = panel.querySelector("[data-des-prompt]");
          if (input) input.value = state.prompt;
          switchTab("prompt");
          onGenerate();
          setStatus("Scenario '" + sc.title + "' loaded and generated " +
            "locally — tweak the prompt or download the project zip.");
        } catch (e) {
          setStatus((e && e.message) || String(e), true);
        }
      });
    });
  }

  function mountScenarios() {
    if (scenariosMounted) { renderScenarios(); return; }
    var cat = panel.querySelector("[data-des-scenario-cat]");
    if (cat && root.DeScenarios && root.DeScenarios.CATEGORIES) {
      cat.innerHTML = '<option value="">All categories</option>' +
        root.DeScenarios.CATEGORIES.map(function (c) {
          return '<option value="' + escapeHtml(c) + '">' +
            escapeHtml(c) + "</option>";
        }).join("");
    }
    var q = panel.querySelector("[data-des-scenario-search]");
    if (q) q.addEventListener("input", renderScenarios);
    if (cat) cat.addEventListener("change", renderScenarios);
    scenariosMounted = true;
    renderScenarios();
  }

  /* -------------------------------------------------------- audit */

  function renderAudit(result) {
    var host = panel.querySelector("[data-des-audit-results]");
    var sum = auditSummary(result);
    var ded = sum.deductions.map(function (d) {
      return "<li>" + escapeHtml(d.rule) + " (" + escapeHtml(d.severity) +
        ") × " + d.count + " = −" + d.points + " pts</li>";
    }).join("");
    var findings = (result.findings || []).map(function (f, fi) {
      var fix = fixPreview(f);
      return '<section class="des-card" data-des-finding="' + fi + '"><h3>[' +
        escapeHtml(f.severity) + "] " + escapeHtml(f.rule) + "</h3>" +
        '<p class="msg">' + escapeHtml(f.path || "") + "</p><p>" +
        escapeHtml(f.message) + "</p>" +
        (fix
          ? "<details><summary>Fix preview — " + escapeHtml(fix.path) +
            " (" + escapeHtml(fix.apply) + ")</summary>" +
            (fix.note ? '<p class="msg">' + escapeHtml(fix.note) + "</p>" : "") +
            '<textarea class="out" readonly spellcheck="false" rows="10">' +
            escapeHtml(fix.content) + "</textarea></details>"
          : '<p class="msg">No generated fix for this finding.</p>') +
        "</section>";
    }).join("");
    host.innerHTML =
      "<h3>Score " + sum.score + "/100 · Grade " + escapeHtml(sum.grade) +
      "</h3>" +
      '<p class="msg">' + sum.findings + " finding(s): " + sum.critical +
      " critical, " + sum.major + " major, " + sum.minor + " minor · " +
      sum.models + " model(s) in " + sum.files + " file(s), input kind: " +
      escapeHtml(sum.kind) + "</p>" +
      (ded ? "<h3>Deductions</h3><ul class=\"des-notes\">" + ded + "</ul>" : "") +
      (sum.assumptions.length
        ? "<h3>Assumptions</h3><ul class=\"des-notes\">" +
          sum.assumptions.map(function (a) {
            return "<li>" + escapeHtml(a) + "</li>";
          }).join("") + "</ul>"
        : "") +
      findings;
    // Companion tools: deduped roll-up first, then per finding
    // (each with its own chain reference). Safe DOM, appended
    // after the escaped-HTML render above.
    var rollup = companionSection(root.document, result.companionTools,
      (result.findings || []).map(function (f) { return f.chainId; }),
      "Companion tools across findings");
    if (rollup) {
      var firstFinding = host.querySelector("[data-des-finding]");
      if (firstFinding) host.insertBefore(rollup, firstFinding);
      else host.appendChild(rollup);
    }
    (result.findings || []).forEach(function (f, fi) {
      var card = host.querySelector('[data-des-finding="' + fi + '"]');
      var sec = companionSection(root.document, f.companionTools,
        f.chainId, "Companion tools for this finding");
      if (card && sec) card.appendChild(sec);
    });
    var dl = panel.querySelector("[data-des-audit-download]");
    if (dl) dl.disabled = !result.findings.length;
  }

  function onAudit() {
    var input = panel.querySelector("[data-des-audit-input]");
    var text = input ? input.value.trim() : "";
    if (!root.DeAudit || !root.DeAudit.auditProject) {
      setStatus("Audit engine did not load — reload the page and retry.", true);
      return;
    }
    if (!text) {
      setStatus("Paste a project bundle or manifest.json first — the " +
        "sample shows the format.", true);
      return;
    }
    try {
      lastAudit = root.DeAudit.auditProject(text);
    } catch (e) {
      lastAudit = null;
      setStatus((e && e.message) || String(e), true);
      return;
    }
    renderAudit(lastAudit);
    var sum = auditSummary(lastAudit);
    setStatus("Audit done locally: score " + sum.score + "/100 (grade " +
      sum.grade + "), " + sum.findings + " finding(s). Review fix " +
      "previews, then download the fixes zip.");
  }

  function onDownloadAuditFixes() {
    if (!lastAudit || !root.DeAudit || !root.DeExport ||
        !root.DeExport.zipStore || !root.DeExport.downloadProject) {
      setStatus("Run the audit first, then download the fixes zip.", true);
      return;
    }
    try {
      var files = root.DeAudit.generateFixFiles(lastAudit.findings);
      // downloadProject zips the files map via DeExport.zipStore.
      var r = root.DeExport.downloadProject(files, "stackpile-audit-fixes.zip");
      setStatus("Downloaded audit fixes zip (" + r.filename + ", " +
        r.files + " files). Merge schema fragments — see AUDIT_FIXES.md.");
    } catch (e) {
      setStatus((e && e.message) || String(e), true);
    }
  }

  /* -------------------------------------------------------- share */

  function currentShareState(tab) {
    if (tab === "pipelines") {
      var select = panel.querySelector("[data-des-pipelines] #depChain");
      var input = panel.querySelector("[data-des-pipelines] #depInput");
      return buildStudioShareState({
        toolId: currentToolId, tab: "pipelines",
        chainId: select ? select.value : "",
        input: input ? input.value : ""
      });
    }
    var prompt = panel.querySelector("[data-des-prompt]");
    return buildStudioShareState({
      toolId: currentToolId, tab: "prompt",
      prompt: prompt ? prompt.value : ""
    });
  }

  function showShareUrl(url) {
    var el = panel.querySelector("[data-des-share-url]");
    if (el) {
      el.hidden = false;
      el.value = url;
      el.select();
    }
  }

  function onShare(tab) {
    if (!root.DeShare || !root.DeShare.buildShareUrl) {
      setStatus("Share module did not load — reload the page and retry.", true);
      return;
    }
    var url;
    try {
      var base = root.location
        ? root.location.origin + root.location.pathname
        : "/tool/" + (currentToolId || "dbt-model");
      url = root.DeShare.buildShareUrl(base, currentShareState(tab));
    } catch (e) {
      setStatus((e && e.message) || String(e), true);
      return;
    }
    if (root.navigator && root.navigator.clipboard &&
        root.navigator.clipboard.writeText) {
      root.navigator.clipboard.writeText(url).then(function () {
        setStatus("Share link copied — it encodes this exact setup " +
          "(prompt/tab/chain/input) in the URL. Nothing was sent anywhere.");
      }, function () {
        showShareUrl(url);
        setStatus("Clipboard unavailable — copy the share link shown below.");
      });
    } else {
      showShareUrl(url);
      setStatus("Copy the share link shown below — it encodes this exact setup.");
    }
  }

  function applyRestorePlan(plan) {
    expandPanel();
    switchTab(plan.tab);
    if (plan.chainId) selectChain(plan.chainId);
    if (plan.input && plan.tab === "pipelines") {
      var depInput = panel.querySelector("[data-des-pipelines] #depInput");
      if (depInput) depInput.value = plan.input;
    } else if (plan.input && !plan.prompt && root.document) {
      // Scenario "Open tool" link: prefill the tool's main input.
      var main = root.document.getElementById("toolInput");
      if (main) {
        main.value = plan.input;
        try {
          main.dispatchEvent(new root.Event("input", { bubbles: true }));
        } catch (e) { /* older browsers */ }
      }
    }
    if (plan.prompt) {
      var promptEl = panel.querySelector("[data-des-prompt]");
      if (promptEl) promptEl.value = plan.prompt;
      switchTab("prompt");
      onGenerate();
    }
    setStatus((plan.tabWarning ? plan.tabWarning + " " : "") +
      "Restored shared setup from the link — generated locally, " +
      "nothing was sent anywhere.");
  }

  // On load: restore ?s= share state once. Garbage param = loud
  // status, panel still usable, never a crash.
  function maybeRestoreShare() {
    if (shareRestoreAttempted || !panel || !root.location) return;
    var search = root.location.search || "";
    if (!/[?&]s=/.test(search)) return;
    shareRestoreAttempted = true;
    if (!root.DeShare || !root.DeShare.parseShareUrlAsync) {
      expandPanel();
      setStatus("This link carries shared DE Studio state, but the " +
        "share module did not load — reload the page to restore it.", true);
      return;
    }
    root.DeShare.parseShareUrlAsync(root.location.href).then(function (state) {
      var plan = shareRestorePlan(state);
      if (plan) applyRestorePlan(plan);
    }, function (e) {
      expandPanel();
      setStatus("Could not restore shared setup: " +
        ((e && e.message) || String(e)) +
        " The tool itself is unaffected.", true);
    });
  }


  /* ------------------------------------------- migrate/perf/etc UI */

  var examplesMounted = false;

  function outputCardsHtml(outputs, copyAttr) {
    return outputs.map(function (o, i) {
      return '<section class="des-card"><h3>' + escapeHtml(o.label) +
        '</h3><textarea class="out" readonly spellcheck="false" rows="12" ' +
        copyAttr + '="' + i + '">' + escapeHtml(o.code) + "</textarea>" +
        '<div class="actions"><button type="button" class="act2" ' +
        'data-des-copy-out="' + copyAttr + ":" + i + '">Copy</button></div></section>';
    }).join("");
  }

  function wireCopyOut(host) {
    host.querySelectorAll("[data-des-copy-out]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var parts = btn.getAttribute("data-des-copy-out").split(":");
        var ta = host.querySelector(
          "[" + parts[0] + '="' + parts[1] + '"]');
        if (!ta) return;
        if (root.navigator && root.navigator.clipboard &&
            root.navigator.clipboard.writeText) {
          root.navigator.clipboard.writeText(ta.value).then(function () {
            btn.textContent = "Copied";
          }, function () { ta.select(); });
        } else ta.select();
      });
    });
  }

  function groupsHtml(groups) {
    return (groups || []).map(function (g) {
      return "<h3>" + escapeHtml(g[0]) + "</h3><ul class=\"des-notes\">" +
        g[1].map(function (n) {
          return "<li>" + escapeHtml(n) + "</li>";
        }).join("") + "</ul>";
    }).join("");
  }

  function onMigrate() {
    var mode = panel.querySelector("[data-des-migrate-mode]").value;
    var dialect = panel.querySelector("[data-des-migrate-dialect]").value;
    var input = panel.querySelector("[data-des-migrate-input]").value;
    var host = panel.querySelector("[data-des-migrate-results]");
    try {
      var r = migrateRun(mode, input, root.DeMigrate, dialect);
      host.innerHTML = groupsHtml(r.groups) +
        outputCardsHtml(r.outputs, "data-des-migrate-out");
      wireCopyOut(host);
      setStatus("Migration draft generated locally — conversions, flags " +
        "and TODOs are listed above the output; nothing was silently dropped.");
    } catch (e) {
      host.innerHTML = "";
      setStatus((e && e.message) || String(e), true);
    }
  }

  function onMigrateMode() {
    var mode = panel.querySelector("[data-des-migrate-mode]").value;
    var input = panel.querySelector("[data-des-migrate-input]");
    var dialectWrap = panel.querySelector("[data-des-migrate-dialect-wrap]");
    if (dialectWrap) dialectWrap.hidden = mode !== "dialect";
    if (input && MIGRATE_SAMPLES[mode]) input.value = MIGRATE_SAMPLES[mode];
  }

  function onPerf() {
    var input = panel.querySelector("[data-des-perf-input]").value;
    var host = panel.querySelector("[data-des-perf-results]");
    try {
      var r = perfRun(input, root.DePerf);
      var recs = r.recommendations.map(function (rec, i) {
        return '<section class="des-card"><h3>' + (i + 1) + ". [" +
          escapeHtml(rec.severity || "") + "] " +
          escapeHtml(rec.title || "") + "</h3>" +
          (rec.why ? '<p class="msg">Why: ' + escapeHtml(rec.why) + "</p>" : "") +
          (rec.action ? "<p>Do: " + escapeHtml(rec.action) + "</p>" : "") +
          (rec.math ? '<p class="msg">' + escapeHtml(rec.math) + "</p>" : "") +
          "</section>";
      }).join("");
      host.innerHTML =
        outputCardsHtml([{ label: "Cost/perf report", code: r.report }],
          "data-des-perf-out") +
        groupsHtml([
          ["Assumptions — check these", r.assumptions],
          ["Not understood from the stats", r.unknowns]
        ].filter(function (g) { return g[1].length; })) + recs;
      wireCopyOut(host);
      setStatus("Perf analysis done locally from your stated stats — " +
        r.recommendations.length + " ranked recommendation(s) with math.");
    } catch (e) {
      host.innerHTML = "";
      setStatus((e && e.message) || String(e), true);
    }
  }

  function onPlayground() {
    var ddl = panel.querySelector("[data-des-pg-ddl]").value;
    var n = panel.querySelector("[data-des-pg-rows]").value;
    var sql = panel.querySelector("[data-des-pg-sql]").value;
    var host = panel.querySelector("[data-des-pg-results]");
    try {
      var r = playgroundRun(ddl, n, sql, root.DePlayground);
      var shown = r.rows.slice(0, 100);
      var grid = '<div class="des-tablewrap"><table class="des-grid"><thead><tr>' +
        r.columns.map(function (c) {
          return "<th>" + escapeHtml(c) + "</th>";
        }).join("") + "</tr></thead><tbody>" +
        shown.map(function (row) {
          return "<tr>" + r.columns.map(function (c) {
            return "<td>" + escapeHtml(formatCell(row[c])) + "</td>";
          }).join("") + "</tr>";
        }).join("") + "</tbody></table></div>";
      host.innerHTML = '<p class="msg">' + r.rowCount + " row(s) from " +
        r.generated + " generated sample rows in " +
        escapeHtml(r.table) + " (" + r.ms + " ms)" +
        (r.rows.length > shown.length
          ? " — showing first " + shown.length : "") + "</p>" + grid;
      setStatus("Playground ran locally on seeded sample data — " +
        "shape/logic check only, not warehouse execution.");
    } catch (e) {
      host.innerHTML = "";
      setStatus((e && e.message) || String(e), true);
    }
  }

  function renderExamples() {
    var host = panel.querySelector("[data-des-example-cards]");
    if (!host) return;
    if (!root.DeExamples || !root.DeExamples.listExamples) {
      host.innerHTML = '<p class="msg">Examples did not load — reload ' +
        "the page and retry.</p>";
      return;
    }
    host.innerHTML = root.DeExamples.listExamples().map(function (ex) {
      var plan = exampleTryPlan(ex, currentToolId, root.DeShare);
      var tryBtn = plan.action === "fill"
        ? '<button type="button" class="act2" data-des-example-try="' +
          escapeHtml(ex.toolId) + '">Try example</button>'
        : '<a class="act2" style="text-decoration:none" href="' +
          escapeHtml(plan.url) + '">Try example</a>';
      return '<section class="des-card"><h3>' + (ex.toolId && typeof spToolIcon === "function" ? spToolIcon(ex.toolId, "cat-ico", "Data Engineering") + " " : "") + escapeHtml(ex.title) +
        '</h3><p class="msg">' + escapeHtml(ex.queryIntent || "") +
        " · tool: " + escapeHtml(ex.toolId) + "</p>" +
        '<p class="msg"><em>' + escapeHtml(ex.exampleInput || "") +
        "</em></p><p>" + escapeHtml(ex.exampleOutputSummary || "") + "</p>" +
        "<details><summary>Steps</summary><ol class=\"des-notes\">" +
        (ex.steps || []).map(function (st) {
          return "<li>" + escapeHtml(st) + "</li>";
        }).join("") + "</ol></details>" +
        ((ex.faq || []).length
          ? "<details><summary>FAQ</summary>" + ex.faq.map(function (f) {
              return "<p><strong>" + escapeHtml(f.q) + "</strong><br>" +
                escapeHtml(f.a) + "</p>";
            }).join("") + "</details>"
          : "") +
        '<div class="actions">' + tryBtn + "</div></section>";
    }).join("");
    host.querySelectorAll("[data-des-example-try]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var ex = root.DeExamples.exampleForTool(
          btn.getAttribute("data-des-example-try"));
        var plan = exampleTryPlan(ex, currentToolId, root.DeShare);
        var main = root.document.getElementById("toolInput");
        if (plan.action === "fill" && main) {
          main.value = plan.input;
          try {
            main.dispatchEvent(new root.Event("input", { bubbles: true }));
          } catch (e) { /* older browsers */ }
          setStatus("Example input placed in the tool above — click Run " +
            "on the tool to see the output.");
          main.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      });
    });
  }

  function mountExamples() {
    if (examplesMounted) { renderExamples(); return; }
    examplesMounted = true;
    renderExamples();
  }

  function buildPanel(doc) {
    injectCss(doc);
    var el = doc.createElement("section");
    el.id = "deStudio";
    el.className = "de-studio";
    el.setAttribute("aria-label", "DE Studio — prompt to pipeline");
    el.innerHTML =
      '<div class="actions">' +
        '<button type="button" class="act2" data-des-toggle ' +
        'aria-expanded="false">DE Studio — prompt to pipeline</button>' +
      "</div>" +
      "<div data-des-body hidden>" +
        '<p class="msg">Start from intent or run an end-to-end click ' +
        "pipeline, then download the whole dbt project as a zip. " +
        "Deterministic mode runs on this device — no network, nothing " +
        "sent. Optional AI (BYOK) mode previews the exact prompt and " +
        "sends only on your click, with your own key. Output is a draft: " +
        "assumptions and TODO placeholders are listed, never hidden.</p>" +
        '<div class="actions" role="tablist">' +
          '<button type="button" class="act2 des-tab" data-des-tab="prompt" ' +
          'aria-selected="true">Prompt to code</button>' +
          '<button type="button" class="act2 des-tab" data-des-tab="pipelines" ' +
          'aria-selected="false">Click pipelines</button>' +
          '<button type="button" class="act2 des-tab" data-des-tab="scenarios" ' +
          'aria-selected="false">Scenarios</button>' +
          '<button type="button" class="act2 des-tab" data-des-tab="audit" ' +
          'aria-selected="false">Audit</button>' +
          '<button type="button" class="act2 des-tab" data-des-tab="migrate" ' +
          'aria-selected="false">Migrate</button>' +
          '<button type="button" class="act2 des-tab" data-des-tab="perf" ' +
          'aria-selected="false">Perf</button>' +
          '<button type="button" class="act2 des-tab" data-des-tab="playground" ' +
          'aria-selected="false">Playground</button>' +
          '<button type="button" class="act2 des-tab" data-des-tab="examples" ' +
          'aria-selected="false">Examples</button>' +
        "</div>" +
        '<div data-des-section="prompt">' +
          '<label class="f" for="deStudioPrompt">Describe the pipeline</label>' +
          '<textarea id="deStudioPrompt" data-des-prompt rows="3" ' +
          'spellcheck="false" placeholder="e.g. ' +
          escapeHtml(SAMPLE_PROMPT) + '">' +
          escapeHtml(SAMPLE_PROMPT) + "</textarea>" +
          '<label class="f" for="deStudioContext">Project schema/context ' +
          "(optional DDL/schema.yml)</label>" +
          '<textarea id="deStudioContext" data-des-context rows="4" ' +
          'spellcheck="false" placeholder="Paste CREATE TABLE DDL, ' +
          "dbt schema.yml, manifest.json, or dbt_project.yml — both " +
          "modes ground on exactly these columns; unknown columns " +
          'stay TODO"></textarea>' +
          '<label class="f" for="deStudioMode">Mode</label>' +
          '<select id="deStudioMode" data-des-mode>' +
            '<option value="deterministic">Deterministic (local, no key)</option>' +
            '<option value="ai">AI (BYOK — your key, preview first)</option>' +
          "</select>" +
          "<div data-des-ai hidden>" +
            '<p class="msg">Free-form prompt via your own API key: ' +
            "content goes directly from your browser to the provider " +
            "you choose, not to Stackpile. Nothing is sent until you " +
            "preview the exact prompt and click Send. No key = " +
            "nothing sent. Result is labelled AI-generated and " +
            "validated like deterministic output.</p>" +
            "<div data-des-ai-bar></div>" +
            "<div data-des-ai-nokey></div>" +
            '<div class="actions">' +
              '<button type="button" class="act2" data-des-ai-preview-btn>' +
              "Preview exact prompt</button>" +
              '<button type="button" class="act" data-des-ai-send>Send to AI</button>' +
              '<button type="button" class="act2" data-des-ai-stop hidden>Stop</button>' +
            "</div>" +
            '<label class="f" for="deStudioAiPreview">Exact prompt that will be sent</label>' +
            '<textarea id="deStudioAiPreview" data-des-ai-preview class="out" ' +
            'readonly spellcheck="false" rows="12" hidden></textarea>' +
            '<div class="msg" data-des-ai-status role="status" aria-live="polite"></div>' +
            "<div data-des-ai-raw-wrap hidden>" +
              "<h3>AI-generated — verify before use (raw answer)</h3>" +
              "<div data-des-ai-raw></div>" +
            "</div>" +
          "</div>" +
          '<div class="actions">' +
            '<button type="button" class="act" data-des-generate>Generate</button>' +
            '<button type="button" class="act2" data-des-download disabled>' +
            "Download dbt project .zip</button>" +
            '<button type="button" class="act2" data-des-share="prompt">' +
            "Copy share link</button>" +
          "</div>" +
          "<div data-des-results></div>" +
        "</div>" +
        '<div data-des-section="pipelines" hidden>' +
          "<div data-des-pipelines></div>" +
          '<div class="actions">' +
            '<button type="button" class="act2" data-des-download-chain>' +
            "Download project .zip from pipeline steps</button>" +
            '<button type="button" class="act2" data-des-share="pipelines">' +
            "Copy share link</button>" +
          "</div>" +
          '<p class="msg">Zip is built from the step outputs exactly as ' +
          "shown above (your edits included): dbt model, schema tests, " +
          "Soda checks and DAG go to their project folders, other steps " +
          "are kept under pipeline/. Failed or skipped steps are excluded " +
          "and named in the status line.</p>" +
        "</div>" +
        '<div data-des-section="scenarios" hidden>' +
          '<p class="msg">Preset business cases — load the prompt into ' +
          "Prompt to code, or open the matching tool with a real " +
          "artifact prefilled. All data is synthetic.</p>" +
          '<label class="f" for="deStudioScenarioSearch">Search scenarios</label>' +
          '<input id="deStudioScenarioSearch" data-des-scenario-search ' +
          'type="search" placeholder="e.g. payments dedupe, scd2, mrr">' +
          '<label class="f" for="deStudioScenarioCat">Category</label>' +
          '<select id="deStudioScenarioCat" data-des-scenario-cat>' +
          '<option value="">All categories</option></select>' +
          "<div data-des-scenario-cards></div>" +
        "</div>" +
        '<div data-des-section="audit" hidden>' +
          '<p class="msg">Audit the dbt project you already have: paste ' +
          "files separated by --- path --- headers, a schema.yml, model " +
          "SQL, or manifest.json. Score deductions are stated per rule; " +
          "every finding carries a generated fix. Runs locally.</p>" +
          '<label class="f" for="deStudioAuditInput">Project bundle / manifest</label>' +
          '<textarea id="deStudioAuditInput" data-des-audit-input rows="12" ' +
          'spellcheck="false">' + escapeHtml(AUDIT_SAMPLE) + "</textarea>" +
          '<div class="actions">' +
            '<button type="button" class="act" data-des-audit-run>Run audit</button>' +
            '<button type="button" class="act2" data-des-audit-download disabled>' +
            "Download fixes .zip</button>" +
          "</div>" +
          "<div data-des-audit-results></div>" +
        "</div>" +

        '<div data-des-section="migrate" hidden>' +
          '<p class="msg">Migration accelerators: dialect SQL to ' +
          "Snowflake, stored procedure to dbt models + reconciliation " +
          "tests, or Informatica/Talend/SSIS mapping to dbt. Every " +
          "rewrite is listed; anything unsafe is flagged, never dropped.</p>" +
          '<label class="f" for="deStudioMigrateMode">Mode</label>' +
          '<select id="deStudioMigrateMode" data-des-migrate-mode>' +
            '<option value="dialect">Dialect SQL \u2192 Snowflake</option>' +
            '<option value="proc">Stored procedure \u2192 dbt</option>' +
            '<option value="etl">ETL mapping \u2192 dbt</option>' +
          "</select>" +
          '<div data-des-migrate-dialect-wrap>' +
          '<label class="f" for="deStudioMigrateDialect">Source dialect</label>' +
          '<select id="deStudioMigrateDialect" data-des-migrate-dialect>' +
            '<option value="oracle">Oracle</option>' +
            '<option value="teradata">Teradata</option>' +
            '<option value="sqlserver">SQL Server</option>' +
            '<option value="mysql">MySQL</option>' +
            '<option value="postgres">Postgres</option>' +
          "</select></div>" +
          '<label class="f" for="deStudioMigrateInput">Legacy input</label>' +
          '<textarea id="deStudioMigrateInput" data-des-migrate-input rows="8" ' +
          'spellcheck="false">' + escapeHtml(MIGRATE_SAMPLES.dialect) +
          "</textarea>" +
          '<div class="actions">' +
            '<button type="button" class="act" data-des-migrate-run>Convert</button>' +
          "</div>" +
          "<div data-des-migrate-results></div>" +
        "</div>" +
        '<div data-des-section="perf" hidden>' +
          '<p class="msg">Cost/perf advisor: describe the query in ' +
          "plain English stats, or paste EXPLAIN / query-profile text. " +
          "Recommendations are ranked with the math shown; credit price " +
          "assumptions are stated, not hidden.</p>" +
          '<label class="f" for="deStudioPerfInput">Query stats</label>' +
          '<textarea id="deStudioPerfInput" data-des-perf-input rows="4" ' +
          'spellcheck="false">' + escapeHtml(PERF_SAMPLE) + "</textarea>" +
          '<div class="actions">' +
            '<button type="button" class="act" data-des-perf-run>Analyze</button>' +
          "</div>" +
          "<div data-des-perf-results></div>" +
        "</div>" +
        '<div data-des-section="playground" hidden>' +
          '<p class="msg">Sample-data playground: seeded rows from ' +
          "your DDL, then a mini SELECT engine runs locally. Supported: " +
          "SELECT/FROM, inner JOIN ON equality, WHERE, GROUP BY with " +
          "count/sum/avg/min/max, HAVING, ORDER BY, LIMIT, DISTINCT. " +
          "Not supported (fails loudly): subqueries, CTEs, window " +
          "functions, UNION, outer joins, CASE/CAST. Shape/logic check " +
          "only — not a warehouse.</p>" +
          '<label class="f" for="deStudioPgDdl">Table DDL</label>' +
          '<textarea id="deStudioPgDdl" data-des-pg-ddl rows="4" ' +
          'spellcheck="false">' + escapeHtml(PLAYGROUND_DDL) + "</textarea>" +
          '<label class="f" for="deStudioPgRows">Sample rows</label>' +
          '<input id="deStudioPgRows" data-des-pg-rows type="number" ' +
          'min="1" max="100000" value="200">' +
          '<label class="f" for="deStudioPgSql">SELECT query</label>' +
          '<textarea id="deStudioPgSql" data-des-pg-sql rows="5" ' +
          'spellcheck="false">' + escapeHtml(PLAYGROUND_SQL) + "</textarea>" +
          '<div class="actions">' +
            '<button type="button" class="act" data-des-pg-run>Run</button>' +
          "</div>" +
          "<div data-des-pg-results></div>" +
        "</div>" +
        '<div data-des-section="examples" hidden>' +
          '<p class="msg">Worked examples for the DE accelerators — ' +
          "try one in its tool with the example input prefilled.</p>" +
          "<div data-des-example-cards></div>" +
        "</div>" +
        '<input data-des-share-url readonly hidden ' +
        'aria-label="Share link" style="width:100%;box-sizing:border-box">' +
        '<div class="msg" data-des-status role="status" aria-live="polite"></div>' +
      "</div>";

    var toggle = el.querySelector("[data-des-toggle]");
    var body = el.querySelector("[data-des-body]");
    toggle.addEventListener("click", function () {
      var open = body.hidden;
      body.hidden = !open;
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    el.querySelectorAll("[data-des-tab]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        switchTab(btn.getAttribute("data-des-tab"));
      });
    });
    el.querySelectorAll("[data-des-share]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        onShare(btn.getAttribute("data-des-share"));
      });
    });
    el.querySelector("[data-des-audit-run]")
      .addEventListener("click", onAudit);
    el.querySelector("[data-des-audit-download]")
      .addEventListener("click", onDownloadAuditFixes);
    el.querySelector("[data-des-migrate-run]")
      .addEventListener("click", onMigrate);
    el.querySelector("[data-des-migrate-mode]")
      .addEventListener("change", onMigrateMode);
    el.querySelector("[data-des-perf-run]")
      .addEventListener("click", onPerf);
    el.querySelector("[data-des-pg-run]")
      .addEventListener("click", onPlayground);
    el.querySelector("[data-des-generate]")
      .addEventListener("click", onGenerate);
    el.querySelector("[data-des-mode]")
      .addEventListener("change", onModeChange);
    el.querySelector("[data-des-ai-preview-btn]")
      .addEventListener("click", onAiPreview);
    el.querySelector("[data-des-ai-send]")
      .addEventListener("click", onAiSend);
    el.querySelector("[data-des-download]")
      .addEventListener("click", onDownloadPrompt);
    el.querySelector("[data-des-download-chain]")
      .addEventListener("click", onDownloadChain);
    return el;
  }

  /*
   * Mount for DE tools, remove for everything else. Forwarded from
   * de-ai-context maybeMount on every tool open; cheap, idempotent,
   * never throws into selectTool (caller guards, and so do we).
   */
  function maybeMount(tool) {
    if (!root || !root.document) return false;
    var doc = root.document;
    if (!isDeTool(tool)) {
      currentToolId = null;
      if (panel && panel.parentNode) panel.parentNode.removeChild(panel);
      return false;
    }
    if (!panel) panel = buildPanel(doc);
    var anchor = doc.getElementById("deAiContext") ||
      doc.getElementById("textUI") || doc.getElementById("toolExtras");
    if (anchor && anchor.parentNode && panel.previousSibling !== anchor) {
      anchor.parentNode.insertBefore(panel, anchor.nextSibling);
    }
    if (currentToolId !== tool.id) {
      // Fresh tool: collapse. Prompt + generated cards persist so
      // switching tools does not destroy work in progress.
      currentToolId = tool.id;
      var body = panel.querySelector("[data-des-body]");
      var toggle = panel.querySelector("[data-des-toggle]");
      if (body) body.hidden = true;
      if (toggle) toggle.setAttribute("aria-expanded", "false");
    }
    maybeRestoreShare();
    return true;
  }

  // Deep-link boot: selectTool may have run before this deferred script.
  if (root && root.document && root.activeTool) {
    try { maybeMount(root.activeTool); } catch (e) { /* optional panel */ }
  }

  return {
    DE_CAT: DE_CAT,
    SAMPLE_PROMPT: SAMPLE_PROMPT,
    ARTIFACTS: ARTIFACTS,
    isDeTool: isDeTool,
    escapeHtml: escapeHtml,
    artifactsToExportSpec: artifactsToExportSpec,
    chainOutputsToExportSpec: chainOutputsToExportSpec,
    chainExport: chainExport,
    TABS: TABS.slice(),
    AUDIT_SAMPLE: AUDIT_SAMPLE,
    scenarioToState: scenarioToState,
    toolShareUrl: toolShareUrl,
    fixPreview: fixPreview,
    companionLinks: companionLinks,
    companionSection: companionSection,
    auditSummary: auditSummary,
    shareRestorePlan: shareRestorePlan,
    buildStudioShareState: buildStudioShareState,
    MIGRATE_SAMPLES: MIGRATE_SAMPLES,
    PERF_SAMPLE: PERF_SAMPLE,
    PLAYGROUND_DDL: PLAYGROUND_DDL,
    PLAYGROUND_SQL: PLAYGROUND_SQL,
    validationBadges: validationBadges,
    artifactCards: artifactCards,
    semanticText: semanticText,
    migrateRun: migrateRun,
    perfRun: perfRun,
    playgroundRun: playgroundRun,
    formatCell: formatCell,
    exampleTryPlan: exampleTryPlan,
    AI_SECTIONS: AI_SECTIONS,
    buildAiPrompt: buildAiPrompt,
    parseAiArtifacts: parseAiArtifacts,
    aiSendGate: aiSendGate,
    groundedGenerate: groundedGenerate,
    maybeMount: maybeMount
  };
});
