/*
 * Stackpile DE click pipelines: end-to-end chains over the existing
 * data-engineering accelerator tools.
 *
 * Why this exists: the DE tools are strong single steps, but
 * engineers work end-to-end (onboard a table, ship a model, stand up
 * a pipeline). A chain runs the steps in order, mapping each step's
 * output into the next tool's native input, with every step's output
 * editable before it is used downstream in the UI.
 *
 * Relationship to preset-pipelines.js: that runner is file-based
 * (PDF/CSV/image chains with their own engines). These chains are
 * text/artifact-based and reuse the DE tools themselves via an
 * injected runner, so a tool improvement improves every chain.
 *
 * Mapping honesty: outputs are NOT blindly piped. dbt-tests rejects
 * model SQL, soda-gen wants schema.yml, dbt-ci wants a project name.
 * The engine first extracts a chain context (table, columns, SLA,
 * schedule) from the user's artifact using de-input-sniff.js when
 * present, then each step builds its tool's native input from that
 * context and prior outputs. Every assumption (project name, staging
 * name, schedule) is stated in the step input/output, never silent.
 *
 * Failure semantics (stated, loud):
 *  - A required step that throws (or whose input builder throws, or
 *    that returns empty output) stops the chain: later steps are
 *    marked "skipped" with the reason, chain status "error".
 *  - An optional step that fails is marked "error" and the chain
 *    continues; chain status "partial" if everything else passed.
 *  - Unknown chain id / empty input throw immediately.
 *
 * No network, no storage, no telemetry. Deterministic local steps
 * (docs/readme/alert SQL) are labelled kind:"generated", toolId:null.
 *
 * UMD: window.DePipelines in browser, module.exports in Node tests.
 * UI: renderPipelines(el) mounts picker+input+step cards. If an
 * element with id "dePipelines" exists at DOMContentLoaded the panel
 * auto-mounts there; otherwise the parent page wires the mount.
 */
(function (root, factory) {
  "use strict";
  var sniff = null;
  if (root && root.DeInputSniff) sniff = root.DeInputSniff;
  if (!sniff && typeof require === "function") {
    try { sniff = require("./de-input-sniff.js"); } catch (e) { sniff = null; }
  }
  var api = factory(root, sniff);
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.DePipelines = api;
})(typeof self !== "undefined" ? self : typeof globalThis !== "undefined" ? globalThis : this,
function (root, sniff) {
  "use strict";

  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function slug(s) {
    return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "") || "my_pipeline";
  }

  /* ---------------- context extraction ----------------
   * One pass over the user's artifact. Uses de-input-sniff parsers
   * when available; falls back to conservative regex extraction.
   * Never invents columns: if none can be extracted, columns=[] and
   * step builders that need them throw loudly with an example. */
  function extractContext(input) {
    var text = String(input == null ? "" : input);
    var ctx = { original: text, format: "unknown", table: null,
      columns: [], slaHours: null, schedule: null, lastLoaded: null,
      assumptions: [] };
    if (sniff && sniff.detectFormat) {
      try { ctx.format = sniff.detectFormat(text).format; } catch (e) { /* keep unknown */ }
    }
    // DDL via sniff parser (types + PK preserved).
    if (sniff && sniff.parseDDL && /create\s+table/i.test(text)) {
      try {
        var ddl = sniff.parseDDL(text);
        var t = (ddl.tables || ddl)[0];
        if (t) {
          ctx.table = t.name;
          ctx.columns = (t.columns || []).map(function (c) {
            return { name: c.name, type: c.type || "string",
              primaryKey: !!c.primaryKey, nullable: c.nullable !== false };
          });
        }
      } catch (e) { /* fall through to regex */ }
    }
    // dbt schema.yml via sniff parser.
    if (!ctx.columns.length && sniff && sniff.parseDbtSchemaYml &&
        /^(version|models|sources)\s*:/m.test(text)) {
      try {
        var y = sniff.parseDbtSchemaYml(text);
        var m = (y.models || [])[0] || ((y.sources || [])[0] || {}).tables?.[0];
        if (m) {
          ctx.table = m.name;
          ctx.columns = (m.columns || []).map(function (c) {
            return { name: c.name, type: c.data_type || c.type || "string" };
          });
        }
      } catch (e) { /* fall through */ }
    }
    // CSV header.
    if (!ctx.columns.length && sniff && sniff.parseCSVHeaderRows &&
        ctx.format === "csv") {
      try {
        var csv = sniff.parseCSVHeaderRows(text);
        ctx.columns = (csv.columns || []).map(function (c) {
          return { name: c.name, type: c.type || "string",
            nullable: !!c.nullable };
        });
        ctx.assumptions.push("table name unknown from CSV; using 'my_table' — rename it");
        ctx.table = ctx.table || "my_table";
      } catch (e) { /* fall through */ }
    }
    // Native "table: col1, col2" DSL.
    if (!ctx.columns.length) {
      var nat = text.trim().match(/^([A-Za-z_][\w.]*)\s*:\s*([A-Za-z_][\w\s,]*)$/m);
      if (nat) {
        ctx.table = nat[1];
        ctx.columns = nat[2].split(",").map(function (c) {
          return { name: c.trim(), type: "string" };
        }).filter(function (c) { return c.name; });
        if (ctx.format === "unknown") ctx.format = "native-dsl";
      }
    }
    // SQL select list (last resort, conservative: plain identifiers).
    if (!ctx.columns.length && /\bselect\b/i.test(text)) {
      var sel = text.match(/select\s+([\s\S]*?)\s+from\s+([A-Za-z_][\w.]*)/i);
      if (sel && sel[1].trim() !== "*") {
        ctx.table = ctx.table || sel[2].split(".").pop();
        ctx.columns = sel[1].split(",").map(function (part) {
          var p = part.trim().replace(/^.*\bas\s+/i, "").replace(/^.*\./, "");
          return /^[A-Za-z_]\w*$/.test(p) ? { name: p, type: "string" } : null;
        }).filter(Boolean);
      }
    }
    if (!ctx.table) {
      var tm = text.match(/\b([A-Za-z_][\w.]*)\s+(?:table|topic|model|dataset)\b/i) ||
        text.match(/\b(?:table|topic|model|dataset)\s+([A-Za-z_][\w.]*)/i) ||
        text.match(/\bfrom\s+([A-Za-z_][\w.]*)/i);
      if (tm) ctx.table = tm[1].split(".").pop();
    }
    // SLA / freshness figures from English.
    var sla = text.match(/(?:sla|fresh(?:ness)?|stale|within)\D{0,20}?(\d+(?:\.\d+)?)\s*(h|hr|hours?|min|minutes?)/i) ||
      text.match(/(\d+(?:\.\d+)?)\s*(h|hr|hours?)\s*(?:sla|fresh)/i);
    if (sla) {
      ctx.slaHours = /min/i.test(sla[2]) ? Number(sla[1]) / 60 : Number(sla[1]);
    }
    var ts = text.match(/\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2})?/);
    if (ts) ctx.lastLoaded = ts[0].replace(" ", "T");
    // Schedule words.
    if (/\bhourly\b/i.test(text)) ctx.schedule = "0 * * * *";
    else if (/\bdaily\b|\bevery day\b|\bnightly\b/i.test(text)) ctx.schedule = "0 2 * * *";
    else if (/\bweekly\b/i.test(text)) ctx.schedule = "0 2 * * 1";
    var cron = text.match(/\b(\d{1,2}|\*)\s+(\d{1,2}|\*)\s+(\S+)\s+(\S+)\s+(\S+)\b/);
    if (cron && /cron|schedule/i.test(text)) ctx.schedule = cron[0];
    return ctx;
  }

  function needColumns(ctx, stepLabel) {
    if (!ctx.columns.length) {
      throw new Error(stepLabel + ": could not extract columns from your input. " +
        "Paste a CREATE TABLE, a dbt schema.yml, a CSV with header, a SELECT with named " +
        "columns, or native syntax like: orders: order_id, customer_id, total");
    }
    return ctx.columns;
  }
  function tableOf(ctx) { return ctx.table || "my_table"; }
  function nativeCols(ctx) {
    return tableOf(ctx) + ": " + needColumns(ctx, "input mapping")
      .map(function (c) { return c.name; }).join(", ");
  }
  /* dbt-tests wants simple type names; NUMBER(10,2) breaks its
   * 'name: type' grammar (comma). Normalize warehouse types. */
  function simpleType(t) {
    var u = String(t || "string").toUpperCase().replace(/\(.*\)/, "").trim();
    if (/^(NUMBER|NUMERIC|DECIMAL|FLOAT|DOUBLE|REAL|MONEY)$/.test(u)) return "numeric";
    if (/^(INT|INTEGER|BIGINT|SMALLINT|TINYINT|LONG)$/.test(u)) return "bigint";
    if (/^(VARCHAR|CHAR|TEXT|STRING|NVARCHAR)$/.test(u)) return "string";
    if (/^TIMESTAMP/.test(u)) return "timestamp";
    if (u === "DATE") return "date";
    if (/^(BOOLEAN|BOOL)$/.test(u)) return "boolean";
    return u.toLowerCase();
  }
  function typedCols(ctx) {
    return needColumns(ctx, "input mapping").map(function (c) {
      return c.name + ": " + simpleType(c.type);
    }).join("\n");
  }
  function prevOutput(results, toolId) {
    for (var i = results.length - 1; i >= 0; i--) {
      if (results[i].toolId === toolId && results[i].status === "ok") {
        return results[i].output;
      }
    }
    return null;
  }
  /* schema.yml for soda-gen: prefer dbt-tests output when it looks
   * like YAML; otherwise the original artifact (soda-gen sniffs
   * schema.yml / DDL / CSV itself). */
  function schemaYmlInput(ctx, results) {
    var y = prevOutput(results, "dbt-tests");
    if (y && /models\s*:|columns\s*:/.test(y)) return y;
    return ctx.original;
  }

  /* ---------------- generated (local) steps ---------------- */
  function docsStep(ctx, results) {
    var t = tableOf(ctx);
    var cols = ctx.columns.map(function (c) {
      return "| " + c.name + " | " + (c.type || "string") + " | " +
        (c.primaryKey ? "primary key" : c.nullable === false ? "not null" : "") + " |";
    }).join("\n");
    var done = results.filter(function (r) { return r.status === "ok"; })
      .map(function (r) { return "- " + r.label + " (" + (r.toolId || "generated") + ")"; })
      .join("\n");
    return "# " + t + "\n\nGenerated by the Stackpile table-onboarding chain. " +
      "Review every artifact before committing it.\n\n## Columns\n\n" +
      "| column | type | notes |\n|---|---|---|\n" + (cols || "| (none extracted) | | |") +
      "\n\n## Artifacts produced\n\n" + done +
      (ctx.assumptions.length ? "\n\n## Assumptions\n\n" +
        ctx.assumptions.map(function (a) { return "- " + a; }).join("\n") : "") + "\n";
  }
  function readmeStep(ctx, results) {
    var name = slug(tableOf(ctx)) + "_pipeline";
    var done = results.filter(function (r) { return r.status === "ok"; })
      .map(function (r) { return "- " + r.label + " (" + (r.toolId || "generated") + ")"; })
      .join("\n");
    return "# " + name + "\n\nGenerated by the Stackpile pipeline-from-scratch chain.\n\n" +
      "Schedule: `" + (ctx.schedule || "0 2 * * * (assumed daily 02:00 — verify)") + "`\n\n" +
      "## Artifacts\n\n" + done + "\n\n## Before first run\n\n" +
      "- Replace placeholder source/table names and credentials.\n" +
      "- Run the Soda checks against a dev target first.\n" +
      "- Confirm the schedule timezone with the owning team.\n";
  }
  function alertSqlStep(ctx) {
    var t = tableOf(ctx);
    var sla = ctx.slaHours;
    var tsCol = (ctx.columns.filter(function (c) {
      return /(_at|_ts|timestamp|loaded|updated|created)/i.test(c.name);
    })[0] || {}).name;
    if (!tsCol) {
      throw new Error("alert SQL: no timestamp column found in your input, so a " +
        "freshness alert would guess. Name the load/update timestamp column, e.g. " +
        "paste the DDL or add 'loaded_at timestamp' to the column list.");
    }
    if (!sla) {
      throw new Error("alert SQL: no SLA found in your input. State it, e.g. " +
        "'orders table, SLA 4 hours, loaded_at timestamp'.");
    }
    return "-- Freshness alert for " + t + " (SLA " + sla + "h). " +
      "Returns 1 row when breached; wire to your alerting.\n" +
      "select '" + t + "' as table_name,\n" +
      "       max(" + tsCol + ") as last_loaded_at,\n" +
      "       datediff(hour, max(" + tsCol + "), current_timestamp()) as hours_stale\n" +
      "from " + t + "\n" +
      "having hours_stale > " + sla + ";\n";
  }


  /* key=value / key: value figures from chain input (cost/airflow
   * chains). Missing key -> stated assumption, never silent. */
  function kv(ctx, key, fallback) {
    var m = ctx.original.match(new RegExp(key + "\\s*[=:]\\s*([^\\n,;]+)", "i"));
    if (m) return m[1].trim();
    ctx.assumptions.push(key + " not given; assumed " + fallback + " — edit step input to your real value");
    return fallback;
  }
  function summaryStep(title) {
    return function (ctx, results) {
      var done = results.filter(function (r) { return r.status === "ok"; })
        .map(function (r) { return "- " + r.label + " (" + (r.toolId || "generated") + ")"; }).join("\n");
      return "# " + title + "\n\nGenerated by the Stackpile click-pipeline chain. " +
        "Rates/figures are editable assumptions — verify against your bill/contract.\n\n## Steps\n\n" + done +
        (ctx.assumptions.length ? "\n\n## Assumptions\n\n" + ctx.assumptions.map(function(a){return "- "+a;}).join("\n") : "") + "\n";
    };
  }

  /* Sectioned input for heterogeneous chains: "## name" headers split
   * one paste into per-tool artifacts. No headers at all -> the whole
   * paste goes to the step (single-artifact use; the tool itself
   * validates). Headers present but this section missing -> loud
   * error naming the section to add; these steps are optional, so
   * the sections that are present still run. */
  function sectionInput(ctx, name, label) {
    var re = /^##\s+([A-Za-z0-9_-]+)\s*$/gm, m, found = null, any = false;
    while ((m = re.exec(ctx.original))) {
      any = true;
      if (m[1].toLowerCase() === name) {
        var start = re.lastIndex;
        var rest = ctx.original.slice(start);
        var next = /^##\s+[A-Za-z0-9_-]+\s*$/m.exec(rest);
        found = rest.slice(0, next ? next.index : undefined).trim();
      }
    }
    if (found) return found;
    if (!any) return ctx.original;
    throw new Error(label + ": no '## " + name + "' section in your input — add one " +
      "with that header; this step is skipped, the other sections still run.");
  }

  /* ---------------- chain definitions ----------------
   * step: {toolId|null, label, optional?, build(ctx, results)->input,
   *        generate?(ctx, results)->output for local steps} */
  var CHAINS = [
    {
      id: "table-onboarding",
      title: "Table onboarding",
      desc: "DDL or CSV in — data contract, dbt model, dbt tests, Soda checks and docs out.",
      inputLabel: "Paste a CREATE TABLE, a CSV sample, or native syntax (orders: order_id, total)",
      sample: "CREATE TABLE orders (\n  order_id NUMBER PRIMARY KEY,\n  customer_id NUMBER NOT NULL,\n  status VARCHAR,\n  total NUMBER(10,2),\n  placed_on TIMESTAMP\n)",
      steps: [
        { toolId: "data-contract", label: "Data contract",
          build: function (ctx) { return ctx.original; } },
        { toolId: "dbt-model", label: "dbt staging model",
          build: function (ctx) {
            return ctx.format === "ddl" ? ctx.original : nativeCols(ctx);
          } },
        { toolId: "dbt-tests", label: "dbt schema tests",
          build: function (ctx) { return typedCols(ctx); } },
        { toolId: "soda-gen", label: "Soda checks",
          build: function (ctx, results) { return schemaYmlInput(ctx, results); } },
        { toolId: null, label: "Docs page", generate: docsStep }
      ]
    },
    {
      id: "new-dbt-model",
      title: "New dbt model",
      desc: "Prompt or SQL in — dbt model, schema tests, Soda checks and CI workflow out.",
      inputLabel: "Paste a SELECT, a CREATE TABLE, or describe the model (daily orders by region, exclude cancelled, incremental)",
      sample: "select order_id, customer_id, sum(total) as revenue, placed_on\nfrom raw.orders\nwhere status <> 'cancelled'\ngroup by 1, 2, 4",
      steps: [
        { toolId: "dbt-model", label: "dbt model",
          build: function (ctx) { return ctx.original; } },
        { toolId: "dbt-tests", label: "dbt schema tests",
          build: function (ctx) { return typedCols(ctx); } },
        { toolId: "soda-gen", label: "Soda checks",
          build: function (ctx, results) { return schemaYmlInput(ctx, results); } },
        { toolId: "dbt-ci", label: "dbt CI workflow",
          build: function (ctx) {
            ctx.assumptions.push("dbt-ci: project name 'my_project', adapter 'snowflake', " +
              "branch 'main' assumed — edit the step input to your real values");
            return "my_project | snowflake | main";
          } }
      ]
    },
    {
      id: "pipeline-from-scratch",
      title: "Pipeline from scratch",
      desc: "Plain English in — Airflow DAG, dbt model, Soda checks and README out.",
      inputLabel: "Describe it: table, columns, schedule (e.g. orders table with order_id, total, placed_on, daily)",
      sample: "orders table with order_id, customer_id, total, placed_on, load daily",
      steps: [
        { toolId: "airflow-dag", label: "Airflow DAG",
          build: function (ctx) {
            var sched = ctx.schedule || "0 2 * * *";
            if (!ctx.schedule) ctx.assumptions.push(
              "airflow-dag: no schedule found; assumed daily 02:00 (0 2 * * *) — verify");
            return slug(tableOf(ctx)) + "_pipeline | " + sched +
              " | load_" + slug(tableOf(ctx));
          } },
        { toolId: "dbt-model", label: "dbt model",
          build: function (ctx) {
            // English column lists: "with a, b, c" extraction.
            if (!ctx.columns.length) {
              var m = ctx.original.match(/with\s+([A-Za-z_][\w\s,]*?)(?:,?\s+(?:load|daily|hourly|weekly|every)\b|$)/i);
              if (m) ctx.columns = m[1].split(",").map(function (c) {
                return { name: c.trim(), type: "string" };
              }).filter(function (c) { return /^[A-Za-z_]\w*$/.test(c.name); });
            }
            return nativeCols(ctx);
          } },
        { toolId: "soda-gen", label: "Soda checks",
          build: function (ctx) { return nativeCols(ctx); } },
        { toolId: null, label: "README", generate: readmeStep }
      ]
    },
    {
      id: "migration",
      title: "Migration to dbt",
      desc: "Stored-procedure SQL or description in — dbt model, reconciliation checks and Soda checks out.",
      inputLabel: "Paste the legacy SELECT / stored-procedure body, or its CREATE TABLE",
      sample: "insert into analytics.orders_daily\nselect order_id, customer_id, total, placed_on\nfrom raw.orders where placed_on >= current_date - 1",
      steps: [
        { toolId: "dbt-model", label: "dbt model",
          build: function (ctx) {
            // Strip a leading INSERT INTO ... so the SELECT is the model body.
            return ctx.original.replace(/^\s*insert\s+into\s+[\w.]+\s*/i, "");
          } },
        { toolId: "dq-sql-gen", label: "Reconciliation checks (DQ SQL)",
          build: function (ctx) {
            return needColumns(ctx, "reconciliation checks")
              .map(function (c) { return c.name; }).join("\n");
          } },
        { toolId: "soda-gen", label: "Soda checks",
          build: function (ctx) { return nativeCols(ctx); } }
      ]
    },
    {
      id: "incident-checks",
      title: "Incident checks",
      desc: "Table + SLA in plain English — freshness verdict, Soda checks and alert SQL out.",
      inputLabel: "e.g. orders table, SLA 4 hours, last loaded 2026-12-23T06:30:00, columns order_id, total, loaded_at",
      sample: "orders table, SLA 4 hours, last loaded 2026-12-23T06:30:00, columns order_id, total, loaded_at",
      steps: [
        { toolId: "freshness-sla", label: "Freshness SLA verdict", optional: true,
          build: function (ctx) {
            if (!ctx.lastLoaded || !ctx.slaHours) {
              throw new Error("freshness verdict needs a last-loaded timestamp and an SLA, " +
                "e.g. 'last loaded 2026-12-23T06:30:00, SLA 4 hours'. " +
                "Skipping this step; Soda checks and alert SQL still run.");
            }
            return ctx.lastLoaded + " | " + ctx.slaHours;
          } },
        { toolId: "soda-gen", label: "Soda checks",
          build: function (ctx) {
            if (!ctx.columns.length) {
              var m = ctx.original.match(/columns?\s+([A-Za-z_][\w\s,]*)$/i);
              if (m) ctx.columns = m[1].split(",").map(function (c) {
                return { name: c.trim(), type: "string" };
              }).filter(function (c) { return /^[A-Za-z_]\w*$/.test(c.name); });
            }
            return nativeCols(ctx);
          } },
        { toolId: null, label: "Alert SQL", generate: alertSqlStep }
      ]
    },
    {
      id: "cost-review",
      title: "Warehouse cost review",
      desc: "Usage figures in — Snowflake credit cost, auto-suspend savings, BigQuery compare and per-run cost out.",
      inputLabel: "key=value lines: credits, price_per_credit, credits_per_hour, sessions_per_day, current_suspend_seconds, tb_scanned_per_month, runtime_minutes, runs_per_day",
      sample: "credits=2500\nprice_per_credit=3\ncredits_per_hour=4\nsessions_per_day=40\ncurrent_suspend_seconds=600\nproposed_suspend_seconds=60\ntb_scanned_per_month=120\nruntime_minutes=45\nruns_per_day=4",
      steps: [
        { toolId: "snowflake-credit-cost", label: "Snowflake credit cost",
          build: function (ctx) { return "credits=" + kv(ctx,"credits","2500") + "\nprice_per_credit=" + kv(ctx,"price_per_credit","3"); } },
        { toolId: "snowflake-auto-suspend", label: "Auto-suspend savings",
          build: function (ctx) { return "credits_per_hour=" + kv(ctx,"credits_per_hour","4") + "\nsessions_per_day=" + kv(ctx,"sessions_per_day","40") + "\ncurrent_suspend_seconds=" + kv(ctx,"current_suspend_seconds","600") + "\nproposed_suspend_seconds=" + kv(ctx,"proposed_suspend_seconds","60") + "\nprice_per_credit=" + kv(ctx,"price_per_credit","3"); } },
        { toolId: "bigquery-cost", label: "BigQuery compare", optional: true,
          build: function (ctx) { return "tb_scanned_per_month=" + kv(ctx,"tb_scanned_per_month","120") + "\nprice_per_tb=" + kv(ctx,"price_per_tb","6.25") + "\nactive_storage_tb=" + kv(ctx,"active_storage_tb","20") + "\nlongterm_storage_tb=" + kv(ctx,"longterm_storage_tb","80"); } },
        { toolId: "pipeline-cost-per-run", label: "Cost per pipeline run",
          build: function (ctx) { return "runtime_minutes=" + kv(ctx,"runtime_minutes","45") + "\ncredits_per_hour=" + kv(ctx,"credits_per_hour","4") + "\nprice_per_credit=" + kv(ctx,"price_per_credit","3") + "\nruns_per_day=" + kv(ctx,"runs_per_day","4") + "\ndays_per_month=" + kv(ctx,"days_per_month","30") + "\nrecords_per_run=" + kv(ctx,"records_per_run","2000000"); } },
        { toolId: null, label: "Cost summary", generate: summaryStep("Warehouse cost review") }
      ]
    },
    {
      id: "airflow-pipeline",
      title: "Airflow pipeline setup",
      desc: "Connection + schedule in — connection URI (masked), data interval, retry/timeout budget and SLA deadline out.",
      inputLabel: "key=value lines: host, database, schedule, timezone, retries, runtime, deadline",
      sample: "host=db.example.com\ndatabase=analytics\nuser=etl_user\nschedule=@daily\ntimezone=Asia/Kolkata\nstart_date=2026-01-01\nretries=3\nruntime=12m\ndeadline=07:00",
      steps: [
        { toolId: "airflow-connection-uri-builder", label: "Connection URI (masked)",
          build: function (ctx) { return "postgres | " + kv(ctx,"host","db.example.com") + " | " + kv(ctx,"port","5432") + " | " + kv(ctx,"user","etl_user") + " | ${DB_PASSWORD} | " + kv(ctx,"database","analytics"); } },
        { toolId: "airflow-data-interval-calculator", label: "Data interval",
          build: function (ctx) { return kv(ctx,"schedule","@daily") + " | " + kv(ctx,"start_date","2026-01-01") + " | " + kv(ctx,"timezone","Asia/Kolkata") + " | " + kv(ctx,"end_date","2026-01-08"); } },
        { toolId: "airflow-retry-timeout", label: "Retry / timeout budget",
          build: function (ctx) { return "retries=" + kv(ctx,"retries","3") + ", delay=" + kv(ctx,"delay","5m") + ", backoff=" + kv(ctx,"backoff","2") + ", timeout=" + kv(ctx,"timeout","30m") + ", runtime=" + kv(ctx,"runtime","12m") + ", schedule=" + kv(ctx,"schedule_window","1h"); } },
        { toolId: "pipeline-sla-freshness-deadline", label: "SLA deadline",
          build: function (ctx) { return "deadline=" + kv(ctx,"deadline","07:00") + ", runtime=" + kv(ctx,"sla_runtime","45m") + ", buffer=" + kv(ctx,"buffer","15m") + ", upstream_delay=" + kv(ctx,"upstream_delay","20m"); } },
        { toolId: null, label: "Pipeline summary", generate: summaryStep("Airflow pipeline setup") }
      ]
    },
    {
      id: "sql-quality",
      title: "SQL quality review",
      desc: "SQL in — anti-pattern lint, query explanation, naming lint and referential-integrity checks out.",
      inputLabel: "Paste a SELECT (optionally CREATE TABLE for naming, and child -> parent lines for FK checks)",
      sample: "SELECT * FROM orders o, customers c WHERE upper(o.status) = 'PAID' AND o.customer_id NOT IN (SELECT id FROM blacklist) ORDER BY rand() LIMIT 10",
      steps: [
        { toolId: "sql-anti-pattern-linter", label: "Anti-pattern lint",
          build: function (ctx) { return ctx.original; } },
        { toolId: "sql-query-explainer", label: "Query explanation", optional: true,
          build: function (ctx) { return ctx.original; } },
        { toolId: "naming-convention-linter", label: "Naming lint", optional: true,
          build: function (ctx) {
            if (/create\s+table/i.test(ctx.original)) return ctx.original;
            ctx.assumptions.push("naming lint: no DDL given; linting extracted table/columns from your SQL");
            var cols = ctx.columns.length ? ctx.columns : [{name:"id"}];
            return "CREATE TABLE " + tableOf(ctx) + " (" + cols.map(function(c){return c.name+" VARCHAR";}).join(", ") + ")";
          } },
        { toolId: "referential-integrity-checker", label: "Referential-integrity checks", optional: true,
          build: function (ctx) {
            var fk = ctx.original.match(/^.*->.*$/gm);
            if (fk) return fk.join("\n");
            var seen = {}; var cols = ctx.columns.filter(function(c){return /_id$/.test(c.name);});
            (ctx.original.match(/\b([A-Za-z][A-Za-z0-9]*_id)\b/g) || []).forEach(function(n){ if(!seen[n]){seen[n]=1; if(!cols.some(function(c){return c.name===n;})) cols.push({name:n});} });
            if (!cols.length) throw new Error("no *_id columns or 'child -> parent' lines found; FK checks skipped");
            ctx.assumptions.push("FK checks inferred from *_id column names — verify parent tables");
            return cols.map(function(c){return tableOf(ctx)+"."+c.name+" -> "+c.name.replace(/_id$/,"")+"s.id";}).join("\n");
          } },
        { toolId: null, label: "Quality summary", generate: summaryStep("SQL quality review") }
      ]
    },
    {
      id: "access-security",
      title: "Access & security review",
      desc: "Access matrix CSV in — access audit, network policy and retention purge SQL out.",
      inputLabel: "Paste access CSV (user,role,resource,permission); optionally IP lines and 'purge <table> older than N days on <col>'",
      sample: "user,role,resource,permission\nalice,ANALYST,PROD.SALES.ORDERS,SELECT\ncarol,ACCOUNTADMIN,*,ALL\nerin,,PROD.HR.EMPLOYEES,SELECT\nfrank,PUBLIC,PROD.HR.EMPLOYEES,SELECT",
      steps: [
        { toolId: "access-matrix-auditor", label: "Access matrix audit",
          build: function (ctx) { return ctx.original; } },
        { toolId: "cidr-network-policy-generator", label: "Network policy", optional: true,
          build: function (ctx) {
            var ips = ctx.original.match(/^.*\b\d{1,3}(\.\d{1,3}){3}(\/\d{1,2})?.*$/gm);
            if (!ips) { ctx.assumptions.push("network policy: no IPs given; using documentation-range examples (203.0.113.0/24 etc.) — replace with your real ranges"); return "office 203.0.113.10\nvpn 198.51.100.0/24\nblock 45.155.204.0/24"; }
            return ips.join("\n");
          } },
        { toolId: "retention-purge-sql-generator", label: "Retention purge SQL", optional: true,
          build: function (ctx) {
            var m = ctx.original.match(/purge[^\n]*/i);
            if (m) return m[0];
            ctx.assumptions.push("retention: no purge rule given; assumed purge orders older than 730 days on placed_at — verify before running");
            return "purge orders older than 730 days on placed_at, batch 10000, snowflake";
          } },
        { toolId: null, label: "Security summary", generate: summaryStep("Access & security review") }
      ]
    },
    {
      id: "cloud-cost-compare",
      title: "Cloud cost comparison",
      desc: "Usage figures in — Azure Fabric, Databricks, Redshift, Snowflake Cortex AI, BI dashboard and egress costs side by side.",
      inputLabel: "key=value lines: cu, azure_hours_per_day, databricks_hours_per_day, redshift_hours_per_day, days_per_month, dbu_per_hour, nodes, dashboards, egress_gb_per_month (rates editable)",
      sample: "cu=64\nazure_hours_per_day=10\ndays_per_month=22\nprice_per_cu_hour=0.18\ndbu_per_hour=16\ndatabricks_hours_per_day=8\nprice_per_dbu=0.55\nvm_cost_per_hour=2.40\nnodes=4\nprice_per_node_hour=1.086\nredshift_hours_per_day=24\nstorage_tb=30\ninput_tokens_millions=120\noutput_tokens_millions=30\nprice_per_million_input=3\nprice_per_million_output=15\ndashboards=40\nrefreshes_per_day=24\nqueries_per_refresh=12\ngb_per_query=2.5\nprice_per_tb=6.25\ncache_hit_pct=30\negress_gb_per_month=20000\nrate_per_gb=0.09",
      steps: [
        { toolId: "azure-fabric-capacity", label: "Azure Fabric capacity cost",
          build: function (ctx) { return "cu=" + kv(ctx,"cu","64") + "\nhours_per_day=" + kv(ctx,"azure_hours_per_day","10") + "\ndays_per_month=" + kv(ctx,"days_per_month","22") + "\nprice_per_cu_hour=" + kv(ctx,"price_per_cu_hour","0.18"); } },
        { toolId: "databricks-cost", label: "Databricks cost",
          build: function (ctx) { return "dbu_per_hour=" + kv(ctx,"dbu_per_hour","16") + "\nhours_per_day=" + kv(ctx,"databricks_hours_per_day","8") + "\ndays_per_month=" + kv(ctx,"days_per_month","22") + "\nprice_per_dbu=" + kv(ctx,"price_per_dbu","0.55") + "\nvm_cost_per_hour=" + kv(ctx,"vm_cost_per_hour","2.40"); } },
        { toolId: "redshift-cost", label: "Redshift cost",
          build: function (ctx) { return "nodes=" + kv(ctx,"nodes","4") + "\nprice_per_node_hour=" + kv(ctx,"price_per_node_hour","1.086") + "\nhours_per_day=" + kv(ctx,"redshift_hours_per_day","24") + "\nstorage_tb=" + kv(ctx,"storage_tb","30"); } },
        { toolId: "snowflake-cortex-ai-cost", label: "Snowflake Cortex AI cost",
          build: function (ctx) { return "input_tokens_millions=" + kv(ctx,"input_tokens_millions","120") + "\noutput_tokens_millions=" + kv(ctx,"output_tokens_millions","30") + "\nprice_per_million_input=" + kv(ctx,"price_per_million_input","3") + "\nprice_per_million_output=" + kv(ctx,"price_per_million_output","15"); } },
        { toolId: "bi-dashboard-query-cost", label: "BI dashboard query cost",
          build: function (ctx) { return "dashboards=" + kv(ctx,"dashboards","40") + "\nrefreshes_per_day=" + kv(ctx,"refreshes_per_day","24") + "\nqueries_per_refresh=" + kv(ctx,"queries_per_refresh","12") + "\ngb_per_query=" + kv(ctx,"gb_per_query","2.5") + "\nprice_per_tb=" + kv(ctx,"price_per_tb","6.25") + "\ncache_hit_pct=" + kv(ctx,"cache_hit_pct","30"); } },
        { toolId: "cloud-egress", label: "Cloud egress cost",
          build: function (ctx) { return "egress_gb_per_month=" + kv(ctx,"egress_gb_per_month","20000") + "\nrate_per_gb=" + kv(ctx,"rate_per_gb","0.09"); } },
        { toolId: null, label: "Cost comparison summary", generate: summaryStep("Cloud cost comparison") }
      ]
    },
    {
      id: "ingestion-storage",
      title: "Ingestion & storage cost",
      desc: "Volumes in — ingestion tool, Snowpipe, S3 storage, lifecycle savings and Snowflake time-travel costs out.",
      inputLabel: "key=value lines: monthly_active_rows, files_per_day, standard_tb, infrequent_tb, glacier_tb, total_tb, cold_pct, table_tb, retention_days (rates editable)",
      sample: "monthly_active_rows=50000000\nprice_per_million_rows=8\nconnectors=25\nfiles_per_day=5000\navg_file_mb=20\nprice_per_credit=3\nstandard_tb=50\ninfrequent_tb=100\nglacier_tb=200\ndeep_archive_tb=500\ntotal_tb=500\ncold_pct=60\ncurrent_rate_per_gb=0.023\narchive_rate_per_gb=0.004\nretrieval_gb_per_month=500\ntable_tb=10\ndaily_churn_pct=2\nretention_days=7\nprice_per_tb_month=23",
      steps: [
        { toolId: "ingestion-tool-cost", label: "Ingestion tool cost",
          build: function (ctx) { return "monthly_active_rows=" + kv(ctx,"monthly_active_rows","50000000") + "\nprice_per_million_rows=" + kv(ctx,"price_per_million_rows","8") + "\nconnectors=" + kv(ctx,"connectors","25"); } },
        { toolId: "snowpipe-cost", label: "Snowpipe cost",
          build: function (ctx) { return "files_per_day=" + kv(ctx,"files_per_day","5000") + "\navg_file_mb=" + kv(ctx,"avg_file_mb","20") + "\nprice_per_credit=" + kv(ctx,"price_per_credit","3"); } },
        { toolId: "s3-storage-cost", label: "S3 storage cost",
          build: function (ctx) { return "standard_tb=" + kv(ctx,"standard_tb","50") + "\ninfrequent_tb=" + kv(ctx,"infrequent_tb","100") + "\nglacier_tb=" + kv(ctx,"glacier_tb","200") + "\ndeep_archive_tb=" + kv(ctx,"deep_archive_tb","500"); } },
        { toolId: "storage-lifecycle-savings", label: "Storage lifecycle savings",
          build: function (ctx) { return "total_tb=" + kv(ctx,"total_tb","500") + "\ncold_pct=" + kv(ctx,"cold_pct","60") + "\ncurrent_rate_per_gb=" + kv(ctx,"current_rate_per_gb","0.023") + "\narchive_rate_per_gb=" + kv(ctx,"archive_rate_per_gb","0.004") + "\nretrieval_gb_per_month=" + kv(ctx,"retrieval_gb_per_month","500"); } },
        { toolId: "snowflake-time-travel-cost", label: "Snowflake time-travel cost",
          build: function (ctx) { return "table_tb=" + kv(ctx,"table_tb","10") + "\ndaily_churn_pct=" + kv(ctx,"daily_churn_pct","2") + "\nretention_days=" + kv(ctx,"retention_days","7") + "\nprice_per_tb_month=" + kv(ctx,"price_per_tb_month","23"); } },
        { toolId: null, label: "Ingestion & storage summary", generate: summaryStep("Ingestion & storage cost") }
      ]
    },
    {
      id: "sql-authoring",
      title: "SQL authoring",
      desc: "Sectioned paste in — CASE WHEN, IN list, join preview, date spine and date-format conversion out.",
      inputLabel: "Sections headed ## case, ## values, ## join, ## spine, ## date-format (omit a section to skip that step)",
      sample: "## case\nstatus: paid -> Revenue, pending -> Pipeline, refunded -> Refund, cancelled -> Lost\n## values\nORD-1001\nORD-1002\nO'Brien-7\nORD-1001\n## join\nleft:\norder_id,customer_id,total\n101,1,50\n102,2,75\n103,3,20\n104,2,10\nright:\ncustomer_id,name,region\n1,Asha,IN\n2,Ravi,IN\n4,Mei,SG\nkey: customer_id\ntype: left\n## spine\n2026-01-01 to 2026-12-31 daily snowflake\n## date-format\n%Y-%m-%d %H:%M:%S",
      steps: [
        { toolId: "sql-case-when-generator", label: "CASE WHEN generator", optional: true,
          build: function (ctx) { return sectionInput(ctx, "case", "CASE WHEN generator"); } },
        { toolId: "sql-in-list-builder", label: "IN-list builder", optional: true,
          build: function (ctx) { return sectionInput(ctx, "values", "IN-list builder"); } },
        { toolId: "join-visualiser", label: "Join visualiser", optional: true,
          build: function (ctx) { return sectionInput(ctx, "join", "Join visualiser"); } },
        { toolId: "date-spine-generator", label: "Date spine", optional: true,
          build: function (ctx) { return sectionInput(ctx, "spine", "Date spine"); } },
        { toolId: "date-format-code-converter", label: "Date format converter", optional: true,
          build: function (ctx) { return sectionInput(ctx, "date-format", "Date format converter"); } },
        { toolId: null, label: "SQL authoring summary", generate: summaryStep("SQL authoring") }
      ]
    },
    {
      id: "data-quality-observability",
      title: "Data quality & observability",
      desc: "Sectioned paste in — anomaly thresholds, CSV format detection, checksum verification, grok log pattern and OpenLineage event out.",
      inputLabel: "Sections headed ## counts, ## csv, ## checksum, ## logs, ## lineage (omit a section to skip that step)",
      sample: "## counts\nday,row_count\n2026-12-01,10240\n2026-12-02,10180\n2026-12-03,10310\n2026-12-04,10090\n2026-12-05,10220\n2026-12-06,10150\n2026-12-07,4100\n2026-12-08,10260\n2026-12-09,10190\n2026-12-10,10340\n## csv\norder_id,customer,amount,placed_on,postcode\n1001,\"Acme, Inc.\",1299.50,2026-12-01,001234\n1002,Beta Traders,250.00,2026-12-02,560001\n1003,Gamma Labs,,2026-12-03,110001\n## checksum\nmanifest:\norders.csv  ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad\ncustomers.csv  7ab89ee68f05e585abbdf75303e58bbac519161a2fac7f5fc6fa273b8c1b6c22\n---\nfile: orders.csv\nabc\nfile: customers.csv\nid,name\n1,Asha\n2,Ravi\n## logs\n203.0.113.7 - alice [10/Oct/2026:13:55:36 +0000] \"GET /api/orders?id=42 HTTP/1.1\" 200 2326 \"https://example.com/cart\" \"Mozilla/5.0\" 84ms\n198.51.100.23 - bob [10/Oct/2026:13:55:41 +0000] \"POST /api/checkout HTTP/1.1\" 201 512 \"-\" \"curl/8.0\" 132ms\n## lineage\ninsert into mart.order_summary (order_id, customer_id, total_amount)\nselect o.order_id, o.customer_id, sum(o.amount) as total_amount\nfrom raw.orders o\njoin raw.customers c on c.customer_id = o.customer_id\ngroup by 1, 2",
      steps: [
        { toolId: "anomaly-threshold-calculator", label: "Anomaly thresholds", optional: true,
          build: function (ctx) { return sectionInput(ctx, "counts", "Anomaly thresholds"); } },
        { toolId: "csv-delimiter-encoding-detector", label: "CSV delimiter/encoding detection", optional: true,
          build: function (ctx) { return sectionInput(ctx, "csv", "CSV delimiter/encoding detection"); } },
        { toolId: "file-checksum-verifier", label: "Checksum verification", optional: true,
          build: function (ctx) { return sectionInput(ctx, "checksum", "Checksum verification"); } },
        { toolId: "grok-log-pattern-builder", label: "Grok log pattern", optional: true,
          build: function (ctx) { return sectionInput(ctx, "logs", "Grok log pattern"); } },
        { toolId: "openlineage-event-generator", label: "OpenLineage event", optional: true,
          build: function (ctx) { return sectionInput(ctx, "lineage", "OpenLineage event"); } },
        { toolId: null, label: "Quality & observability summary", generate: summaryStep("Data quality & observability") }
      ]
    },
    {
      id: "dev-utilities",
      title: "Dev utilities",
      desc: "Sectioned paste in — cURL to Python, NDJSON conversion, pandas dtypes to DDL, DAG layers, Kubernetes pod sizing and Spark skew estimate out.",
      inputLabel: "Sections headed ## curl, ## ndjson, ## dtypes, ## dag, ## kubernetes, ## spark (use YOUR_API_TOKEN, never a real secret)",
      sample: "## curl\ncurl -X GET 'https://api.example.com/v1/orders?limit=100&page=1' -H 'Authorization: Bearer YOUR_API_TOKEN' -H 'Accept: application/json'\n## ndjson\n{\"order_id\":101,\"customer\":\"Asha\",\"amount\":249.5}\n{\"order_id\":102,\"customer\":\"Ben\",\"amount\":99,\"coupon\":\"SAVE10\"}\n{\"order_id\":103,\"customer\":\"Cora\",\"amount\":1200}\n## dtypes\norder_id          int64\ncustomer_name    object\namount          float64\nis_paid            bool\ncreated_at  datetime64[ns]\ndtype: object\n## dag\nextract -> transform\ntransform -> load\ntransform -> quality_check\nquality_check -> load\n## kubernetes\ncpu=2, memory=4Gi, parallel=10, quota_cpu=32, quota_memory=64Gi\n## spark\n500 GB shuffle, 200 partitions, largest key is 18% of the data, 20 executors with 5 cores each, small table 8 GB",
      steps: [
        { toolId: "curl-to-python-converter", label: "cURL to Python", optional: true,
          build: function (ctx) { return sectionInput(ctx, "curl", "cURL to Python"); } },
        { toolId: "ndjson-converter", label: "NDJSON conversion", optional: true,
          build: function (ctx) { return sectionInput(ctx, "ndjson", "NDJSON conversion"); } },
        { toolId: "pandas-to-sql-ddl-generator", label: "pandas dtypes to SQL DDL", optional: true,
          build: function (ctx) { return sectionInput(ctx, "dtypes", "pandas dtypes to SQL DDL"); } },
        { toolId: "dag-dependency-visualiser", label: "DAG dependency layers", optional: true,
          build: function (ctx) { return sectionInput(ctx, "dag", "DAG dependency layers"); } },
        { toolId: "kubernetes-pod-operator-calculator", label: "Kubernetes pod sizing", optional: true,
          build: function (ctx) { return sectionInput(ctx, "kubernetes", "Kubernetes pod sizing"); } },
        { toolId: "spark-skew-shuffle-estimator", label: "Spark skew/shuffle estimate", optional: true,
          build: function (ctx) { return sectionInput(ctx, "spark", "Spark skew/shuffle estimate"); } },
        { toolId: null, label: "Dev utilities summary", generate: summaryStep("Dev utilities") }
      ]
    },
    {
      id: "dbt-platform",
      title: "dbt platform",
      desc: "Macro template + platform figures in — rendered Jinja, dbt CI workflow and dbt Cloud cost out.",
      inputLabel: "## macro section (vars header + Jinja template), plus key=value lines: seats, price_per_seat, model_runs_per_month, price_per_1000_runs",
      sample: "## macro\nvars: start_date=2026-01-01, env=prod, cols=[order_id, customer_id, total]\n---\n{{ config(materialized='table', tags=['daily']) }}\nselect\n{% for c in cols %}  {{ c }}{{ ',' if not loop.last }}\n{% endfor %}from {{ ref('stg_orders') }}\nwhere placed_on >= '{{ var('start_date') }}'\n{% if env == 'prod' %}  and is_test = false{% endif %}\n## cost\nseats=12\nprice_per_seat=100\nmodel_runs_per_month=800000\nprice_per_1000_runs=0.50",
      steps: [
        { toolId: "dbt-jinja-macro-playground", label: "Jinja macro render", optional: true,
          build: function (ctx) { return sectionInput(ctx, "macro", "Jinja macro render"); } },
        { toolId: "dbt-ci", label: "dbt CI workflow", optional: true,
          build: function (ctx) {
            ctx.assumptions.push("dbt-ci: project name 'my_project', adapter 'snowflake', " +
              "branch 'main' assumed — edit the step input to your real values");
            return "my_project | snowflake | main";
          } },
        { toolId: "dbt-cloud-cost", label: "dbt Cloud cost",
          build: function (ctx) { return "seats=" + kv(ctx,"seats","12") + "\nprice_per_seat=" + kv(ctx,"price_per_seat","100") + "\nmodel_runs_per_month=" + kv(ctx,"model_runs_per_month","800000") + "\nprice_per_1000_runs=" + kv(ctx,"price_per_1000_runs","0.50"); } },
        { toolId: null, label: "dbt platform summary", generate: summaryStep("dbt platform") }
      ]
    }

  ];

  function chainById(id) {
    for (var i = 0; i < CHAINS.length; i++) {
      if (CHAINS[i].id === id) return CHAINS[i];
    }
    return null;
  }

  /* Default browser runner: look the tool up in the page catalog.
   * Reading .run triggers tool-lazy.js to fetch+register the tool
   * file synchronously, exactly as opening the tool page does. */
  function defaultRunner(toolId, input) {
    var tools = (root && root.TOOLS) || [];
    for (var i = 0; i < tools.length; i++) {
      if (tools[i].id === toolId) {
        if (typeof tools[i].run !== "function") {
          throw new Error("tool '" + toolId + "' has no runnable generator on this page");
        }
        return tools[i].run(input);
      }
    }
    throw new Error("tool '" + toolId + "' not found in the page catalog");
  }

  /*
   * runChain(chainId, input, toolRunner?, opts?) -> Promise<{
   *   chainId, status: "ok"|"partial"|"error",
   *   context, assumptions: [..],
   *   steps: [{index, toolId, label, kind, optional, input, output,
   *             status: "ok"|"error"|"skipped", error}]
   * }>
   * toolRunner(toolId, input, step) may be sync or async; defaults
   * to the browser catalog runner. opts.onStep(result) fires as each
   * step settles (UI progress). opts.editedInputs: {index: string}
   * overrides a step's built input (UI edit-then-rerun).
   */
  async function runChain(chainId, input, toolRunner, opts) {
    var chain = chainById(chainId);
    if (!chain) throw new Error("unknown pipeline: " + chainId +
      " (known: " + CHAINS.map(function (c) { return c.id; }).join(", ") + ")");
    if (!String(input == null ? "" : input).trim()) {
      throw new Error(chain.title + ": input is empty. " + chain.inputLabel + ".");
    }
    var runner = toolRunner || defaultRunner;
    opts = opts || {};
    var ctx = extractContext(input);
    var results = [];
    var blockedBy = null, anyOptionalFailure = false;
    for (var i = 0; i < chain.steps.length; i++) {
      var step = chain.steps[i];
      var r = { index: i, toolId: step.toolId || null, label: step.label,
        kind: step.toolId ? "tool" : "generated", optional: !!step.optional,
        input: null, output: null, status: "ok", error: null };
      if (blockedBy) {
        r.status = "skipped";
        r.error = "Skipped because required step '" + blockedBy + "' failed.";
        results.push(r);
        if (opts.onStep) opts.onStep(r);
        continue;
      }
      try {
        if (step.generate) {
          r.input = ctx.original;
          r.output = step.generate(ctx, results);
        } else {
          r.input = (opts.editedInputs && opts.editedInputs[i] != null)
            ? String(opts.editedInputs[i]) : step.build(ctx, results);
          var out = await runner(step.toolId, r.input, step);
          r.output = out == null ? "" :
            (typeof out === "string" ? out : JSON.stringify(out, null, 2));
        }
        if (!String(r.output).trim()) {
          throw new Error(step.label + " produced empty output — treating as failure " +
            "rather than passing nothing downstream.");
        }
      } catch (e) {
        r.status = "error";
        r.error = (e && e.message) || String(e);
        if (step.optional) anyOptionalFailure = true;
        else blockedBy = step.label;
      }
      results.push(r);
      if (opts.onStep) opts.onStep(r);
    }
    return {
      chainId: chain.id,
      status: blockedBy ? "error" : (anyOptionalFailure ? "partial" : "ok"),
      context: { format: ctx.format, table: ctx.table,
        columns: ctx.columns.map(function (c) { return c.name; }),
        slaHours: ctx.slaHours, schedule: ctx.schedule },
      assumptions: ctx.assumptions.slice(),
      steps: results
    };
  }

  /* ---------------- UI ---------------- */
  var CSS = ""
    + ".dep-panel{margin:18px 0;padding:16px;border:2px solid var(--ink,#26190e);border-radius:18px;background:var(--panel,#fffaf0)}"
    + ".dep-panel h2{margin:0 0 4px;font-size:1.15rem}"
    + ".dep-panel .dep-sub{margin:0 0 12px;font-size:.88rem;color:var(--ink-2,#5b4a38)}"
    + ".dep-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 10px}"
    + ".dep-panel select,.dep-panel textarea{font:inherit;border:1.5px solid var(--line,#d8c9ae);border-radius:10px;padding:9px 11px;background:var(--bg,#fff);color:var(--ink,#26190e)}"
    + ".dep-panel textarea{width:100%;box-sizing:border-box;font-family:ui-monospace,Menlo,monospace;font-size:.84rem}"
    + ".dep-card{border:1.5px solid var(--line,#d8c9ae);border-radius:14px;padding:12px;margin:0 0 10px;background:var(--bg,#fff)}"
    + ".dep-card h3{margin:0 0 2px;font-size:.98rem}"
    + ".dep-card .dep-meta{font-size:.78rem;font-weight:700;color:var(--ink-2,#5b4a38);margin:0 0 8px}"
    + ".dep-card[data-status=error]{border-color:#b3261e}.dep-card[data-status=skipped]{opacity:.65}"
    + ".dep-err{color:#b3261e;font-weight:700;font-size:.86rem;white-space:pre-wrap}"
    + ".dep-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;align-items:center}";
  function injectCss(doc) {
    if (doc.getElementById("depCss")) return;
    var st = doc.createElement("style");
    st.id = "depCss"; st.textContent = CSS;
    doc.head.appendChild(st);
  }

  /*
   * renderPipelines(el, opts?) — mount the chain panel into el.
   * opts.toolRunner overrides the browser catalog runner (tests /
   * alternate hosts). Returns {run, setChain} handle.
   * Step outputs are editable textareas; "Re-run from here" feeds
   * the edited output of a step as the edited input of the next
   * tool step where the user asks for it, otherwise re-runs the
   * whole chain with edited step inputs preserved.
   */
  function renderPipelines(el, opts) {
    opts = opts || {};
    var doc = el.ownerDocument || (root && root.document);
    if (!doc) throw new Error("renderPipelines needs a DOM element");
    injectCss(doc);
    el.classList.add("dep-panel");
    el.innerHTML =
      "<h2>Data engineering click pipelines</h2>" +
      '<p class="dep-sub">One paste, end to end: each step runs the real tool, ' +
      "shows its output, and maps it into the next step. Edit any output, copy it, " +
      "or open the step in its tool. Everything runs on this device.</p>" +
      '<div class="dep-row"><label for="depChain">Pipeline</label>' +
      '<select id="depChain">' + CHAINS.map(function (c) {
        return '<option value="' + esc(c.id) + '">' + esc(c.title) + "</option>";
      }).join("") + "</select>" +
      '<button type="button" class="act" data-dep-run>Run all</button></div>' +
      '<p class="dep-sub" data-dep-desc></p>' +
      '<label class="f" for="depInput" data-dep-inputlabel></label>' +
      '<textarea id="depInput" rows="7" spellcheck="false"></textarea>' +
      '<div class="msg" data-dep-status role="status" aria-live="polite"></div>' +
      '<div data-dep-steps></div>';
    var select = el.querySelector("#depChain");
    var inputEl = el.querySelector("#depInput");
    var descEl = el.querySelector("[data-dep-desc]");
    var labelEl = el.querySelector("[data-dep-inputlabel]");
    var statusEl = el.querySelector("[data-dep-status]");
    var stepsEl = el.querySelector("[data-dep-steps]");
    var editedInputs = {};

    function setChain(id) {
      var chain = chainById(id) || CHAINS[0];
      select.value = chain.id;
      descEl.textContent = chain.desc + " Steps: " +
        chain.steps.map(function (s) { return s.label; }).join(" → ") + ".";
      labelEl.textContent = chain.inputLabel;
      inputEl.value = chain.sample;
      editedInputs = {};
      stepsEl.innerHTML = "";
      statusEl.textContent = "";
      return chain;
    }
    select.addEventListener("change", function () { setChain(select.value); });

    function cardHtml(r) {
      var open = r.toolId
        ? '<a class="act2" href="/tool/' + esc(r.toolId) + '">Open in tool</a>' : "";
      var body = r.status === "ok"
        ? '<textarea rows="10" spellcheck="false" data-dep-out="' + r.index + '">' +
          esc(r.output) + "</textarea>"
        : '<p class="dep-err">' + esc(r.error || r.status) + "</p>" +
          (r.input ? '<textarea rows="4" spellcheck="false" data-dep-in="' + r.index +
            '">' + esc(r.input) + "</textarea>" : "");
      return '<section class="dep-card" data-status="' + esc(r.status) + '">' +
        "<h3>" + (r.toolId && typeof spToolIcon === "function" ? spToolIcon(r.toolId, "cat-ico", "Data Engineering") + " " : "") + (r.index + 1) + ". " + esc(r.label) + "</h3>" +
        '<p class="dep-meta">' + esc(r.toolId || "generated locally") + " · " +
        esc(r.status) + (r.optional ? " · optional" : "") + "</p>" + body +
        '<div class="dep-actions">' +
        (r.status === "ok"
          ? '<button type="button" class="act2" data-dep-copy="' + r.index + '">Copy output</button>' : "") +
        open + "</div></section>";
    }

    async function run() {
      var chain = chainById(select.value);
      statusEl.textContent = "Running " + chain.title + "…";
      stepsEl.innerHTML = "";
      try {
        var res = await runChain(chain.id, inputEl.value, opts.toolRunner, {
          editedInputs: editedInputs,
          onStep: function (r) {
            stepsEl.insertAdjacentHTML("beforeend", cardHtml(r));
          }
        });
        statusEl.textContent = "Done: " + res.status +
          (res.assumptions.length
            ? " · Assumptions: " + res.assumptions.join("; ") : "");
        stepsEl.querySelectorAll("[data-dep-copy]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var ta = stepsEl.querySelector(
              '[data-dep-out="' + btn.getAttribute("data-dep-copy") + '"]');
            if (ta && root.navigator && root.navigator.clipboard) {
              root.navigator.clipboard.writeText(ta.value);
              btn.textContent = "Copied";
            }
          });
        });
        // Edited step inputs (shown on error cards) persist for re-run.
        stepsEl.querySelectorAll("[data-dep-in]").forEach(function (ta) {
          ta.addEventListener("change", function () {
            editedInputs[ta.getAttribute("data-dep-in")] = ta.value;
          });
        });
        return res;
      } catch (e) {
        statusEl.textContent = (e && e.message) || String(e);
        return null;
      }
    }
    el.querySelector("[data-dep-run]").addEventListener("click", run);
    setChain(CHAINS[0].id);
    return { run: run, setChain: setChain };
  }

  // Auto-mount when the host page provides the mount point.
  if (root && root.document) {
    var tryMount = function () {
      var el = root.document.getElementById("dePipelines");
      if (el && !el.getAttribute("data-dep-mounted")) {
        el.setAttribute("data-dep-mounted", "1");
        try { renderPipelines(el); } catch (e) { /* panel optional */ }
      }
    };
    if (root.document.readyState === "loading") {
      root.document.addEventListener("DOMContentLoaded", tryMount);
    } else tryMount();
  }

  return {
    CHAINS: CHAINS,
    chainById: chainById,
    extractContext: extractContext,
    runChain: runChain,
    defaultRunner: defaultRunner,
    renderPipelines: renderPipelines
  };
});
