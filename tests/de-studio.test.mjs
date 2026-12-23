import { test } from "node:test";
import assert from "node:assert";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const Studio = require("../assets/js/de-studio.js");
const DePrompt = require("../assets/js/de-prompt.js");
const DeExport = require("../assets/js/de-export.js");

test("module loads in Node without a DOM; maybeMount is a safe no-op", () => {
  assert.equal(typeof Studio.maybeMount, "function");
  assert.equal(Studio.isDeTool({ id: "scd2-merge", cat: "Data Engineering" }), true);
  assert.equal(Studio.isDeTool({ id: "pdf-merge", cat: "PDF" }), false);
  assert.equal(Studio.isDeTool(null), false);
  assert.equal(Studio.maybeMount({ id: "scd2-merge", cat: "Data Engineering" }), false);
  assert.equal(Studio.maybeMount(null), false);
  assert.match(Studio.SAMPLE_PROMPT, /daily revenue by region/);
});

test("escapeHtml neutralises markup, quotes and ampersands", () => {
  assert.equal(
    Studio.escapeHtml('<script>alert("x")</script> & \'y\''),
    "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; &#39;y&#39;");
  assert.equal(Studio.escapeHtml(null), "");
  assert.equal(Studio.escapeHtml("plain_sql -- comment"), "plain_sql -- comment");
});

test("prompt bundle maps to a buildable dbt project spec", () => {
  const bundle = DePrompt.generateAll(Studio.SAMPLE_PROMPT);
  const spec = Studio.artifactsToExportSpec(bundle);
  assert.equal(spec.models.length, 1);
  assert.equal(spec.models[0].name, bundle.intent.target.name);
  assert.equal(spec.models[0].sql, bundle.dbtModel.code);
  assert.equal(spec.models[0].schemaYml, bundle.dbtSchemaYml.code);
  assert.equal(spec.sodaChecks, bundle.sodaChecks.code);
  assert.equal(spec.dag.code, bundle.airflowDag.code);
  assert.ok(spec.extraFiles["snowflake/" + spec.models[0].name + ".sql"]);
  assert.ok(spec.extraFiles["pyspark/" + spec.models[0].name + ".py"]);

  // Ground truth: DeExport accepts the spec and zips it.
  const files = DeExport.buildDbtProject(spec);
  const paths = Object.keys(files);
  assert.ok(paths.some((p) => p.endsWith("/" + spec.models[0].name + ".sql")));
  assert.ok(paths.includes("models/schema.yml"));
  assert.ok(paths.includes("soda/checks.yml"));
  assert.ok(paths.some((p) => p.startsWith("dags/") && p.endsWith(".py")));
  assert.ok(DeExport.zipStore(files).length > 0);
});

test("artifactsToExportSpec fails loudly before Generate", () => {
  assert.throws(() => Studio.artifactsToExportSpec(null), /Generate first/);
  assert.throws(() => Studio.artifactsToExportSpec({}), /Generate first/);
  assert.throws(
    () => Studio.artifactsToExportSpec({ dbtModel: { code: "  " } }),
    /Generate first/);
});

test("chain step outputs map to project slots, extras kept, failures named", () => {
  const steps = [
    { toolId: "data-contract", label: "Data contract", status: "ok",
      output: "contract: orders\n" },
    { toolId: "dbt-model", label: "dbt staging model", status: "ok",
      output: "-- models/staging/stg_orders.sql\nselect 1 as order_id\n" },
    { toolId: "dbt-tests", label: "dbt schema tests", status: "ok",
      output: "version: 2\nmodels:\n  - name: stg_orders\n" },
    { toolId: "soda-gen", label: "Soda checks", status: "ok",
      output: "checks for orders:\n  - row_count > 0\n" },
    { toolId: null, label: "Docs page", status: "ok", output: "# Orders\n" },
    { toolId: "dbt-ci", label: "dbt CI workflow", status: "skipped",
      output: "" }
  ];
  const r = Studio.chainExport(steps, "table-onboarding");
  assert.equal(r.spec.name, "table_onboarding_project");
  assert.deepEqual(r.spec.models.map((m) => m.name), ["stg_orders"]);
  assert.match(r.spec.models[0].schemaYml, /stg_orders/);
  assert.match(r.spec.sodaChecks, /row_count/);
  assert.equal(r.spec.extraFiles["contracts/data_contract.txt"],
    "contract: orders\n");
  assert.equal(r.spec.extraFiles["pipeline/docs_page.txt"], "# Orders\n");
  assert.deepEqual(r.skipped, ["dbt CI workflow"]);
  assert.equal(r.included.length, 5);

  const files = DeExport.buildDbtProject(r.spec);
  assert.ok(Object.keys(files).includes("models/staging/stg_orders.sql"));
  assert.ok(DeExport.zipStore(files).length > 0);
  // Spec-only wrapper agrees.
  assert.deepEqual(Studio.chainOutputsToExportSpec(steps, "table-onboarding"),
    r.spec);
});

test("chain export: DAG slot, duplicate models, empty chain throws", () => {
  const spec = Studio.chainOutputsToExportSpec([
    { toolId: "airflow-dag", label: "Airflow DAG", status: "ok",
      output: "from airflow import DAG\n" },
    { toolId: "dbt-model", label: "dbt model", status: "ok",
      output: "select 1\n" },
    { toolId: "dbt-model", label: "dbt model 2", status: "ok",
      output: "select 2\n" }
  ], "pipeline-from-scratch");
  assert.equal(spec.dag.name, "pipeline_from_scratch_dag");
  assert.deepEqual(spec.models.map((m) => m.name), ["stg_model", "model_2"]);
  assert.ok(DeExport.zipStore(DeExport.buildDbtProject(spec)).length > 0);

  assert.throws(() => Studio.chainOutputsToExportSpec([], "x"),
    /run the pipeline first/);
  assert.throws(() => Studio.chainOutputsToExportSpec([
    { toolId: "soda-gen", label: "Soda checks", status: "error", output: "" }
  ], "x"), /run the pipeline first/);
});

const DeScenarios = require("../assets/js/de-scenarios.js");
const DeAudit = require("../assets/js/de-audit.js");
const DeShare = require("../assets/js/de-share.js");

test("scenario -> state and tool share url (prefilled, plain fallback)", () => {
  const sc = DeScenarios.getScenario("ecommerce-daily-revenue");
  const state = Studio.scenarioToState(sc);
  assert.equal(state.tab, "prompt");
  assert.equal(state.prompt, sc.prompt);
  assert.equal(state.chainId, sc.chainId);
  assert.equal(state.toolId, sc.toolId);
  assert.equal(state.input, sc.toolInput);
  assert.throws(() => Studio.scenarioToState({}), /no prompt/);
  assert.throws(() => Studio.scenarioToState(null), /no prompt/);

  const url = Studio.toolShareUrl(sc, DeShare);
  assert.ok(url.startsWith("/tool/" + sc.toolId + "?s=v1."));
  const restored = DeShare.parseShareUrl("https://stackpile.dev" + url);
  assert.equal(restored.toolId, sc.toolId);
  assert.equal(restored.input, sc.toolInput);
  // No share api / no input / no tool -> plain or null, never broken.
  assert.equal(Studio.toolShareUrl(sc, null), "/tool/" + sc.toolId);
  assert.equal(Studio.toolShareUrl({ toolId: "soda-gen" }, DeShare),
    "/tool/soda-gen");
  assert.equal(Studio.toolShareUrl({ prompt: "x" }, DeShare), null);
  // Every scenario maps to a loadable prompt state.
  for (const s of DeScenarios.SCENARIOS) {
    assert.equal(Studio.scenarioToState(s).prompt, s.prompt);
  }
});

test("audit sample is a bad project: low score, findings, fix zip", () => {
  const result = DeAudit.auditProject(Studio.AUDIT_SAMPLE);
  const sum = Studio.auditSummary(result);
  assert.ok(sum.score < 75, "sample should score badly, got " + sum.score);
  assert.ok(sum.findings > 0);
  assert.equal(sum.models, 2);
  assert.ok(sum.deductions.length > 0);
  assert.ok(sum.assumptions.length > 0);
  const withFix = result.findings.filter((f) => Studio.fixPreview(f));
  assert.ok(withFix.length > 0);
  const prev = Studio.fixPreview(withFix[0]);
  assert.ok(prev.path && prev.content && prev.apply);
  assert.equal(Studio.fixPreview({ fix: null }), null);
  assert.throws(() => Studio.auditSummary(null), /run the audit first/);
  const files = DeAudit.generateFixFiles(result.findings);
  assert.ok(files["AUDIT_FIXES.md"]);
  assert.ok(DeExport.zipStore(files).length > 0);
});

test("share restore mapping: prompt auto-generates, garbage tab warns", () => {
  assert.equal(Studio.shareRestorePlan(null), null);
  const plan = Studio.shareRestorePlan({
    toolId: "dbt-model", tab: "prompt", prompt: "daily revenue from orders"
  });
  assert.equal(plan.tab, "prompt");
  assert.equal(plan.autoGenerate, true);
  assert.equal(plan.expand, true);
  assert.equal(plan.tabWarning, "");

  const pipe = Studio.shareRestorePlan({
    tab: "pipelines", chainId: "table-onboarding", input: "CREATE TABLE t (id NUMBER)"
  });
  assert.equal(pipe.tab, "pipelines");
  assert.equal(pipe.chainId, "table-onboarding");
  assert.equal(pipe.autoGenerate, false);

  const weird = Studio.shareRestorePlan({ tab: "nope", prompt: "x from y" });
  assert.equal(weird.tab, "prompt");
  assert.match(weird.tabWarning, /Unknown tab/);

  // Round-trip: build state -> share url -> parse -> restore plan.
  const state = Studio.buildStudioShareState({
    toolId: "dbt-model", tab: "prompt",
    prompt: "daily revenue by region from orders", chainId: "", input: "  "
  });
  assert.deepEqual(Object.keys(state).sort(), ["prompt", "tab", "toolId"]);
  const url = DeShare.buildShareUrl("https://stackpile.dev/tool/dbt-model", state);
  const back = Studio.shareRestorePlan(DeShare.parseShareUrl(url));
  assert.equal(back.prompt, state.prompt);
  assert.equal(back.autoGenerate, true);
  // Invalid tab dropped at build time; garbage param throws loudly.
  assert.equal(Studio.buildStudioShareState({ tab: "bogus", prompt: "p" }).tab,
    undefined);
  assert.throws(
    () => DeShare.parseShareUrl("https://stackpile.dev/tool/x?s=garbage"),
    /share|version|decode/i);
});

const DeValidate = require("../assets/js/de-validate.js");
const DeMigrate = require("../assets/js/de-migrate.js");
const DePerf = require("../assets/js/de-perf.js");
const DePlayground = require("../assets/js/de-playground.js");
const DeExamples = require("../assets/js/de-examples.js");

test("tabs include migrate/perf/playground/examples; share state keeps them", () => {
  for (const t of ["prompt", "pipelines", "scenarios", "audit",
    "migrate", "perf", "playground", "examples"]) {
    assert.ok(Studio.TABS.includes(t), t);
    assert.equal(Studio.shareRestorePlan({ tab: t }).tab, t);
    assert.equal(
      Studio.buildStudioShareState({ tab: t, prompt: "p" }).tab, t);
  }
});

test("validation badges per artifact from a real generated bundle", () => {
  const bundle = DePrompt.generateAll(Studio.SAMPLE_PROMPT);
  const v = Studio.validationBadges(bundle, DeValidate);
  assert.equal(v.checked, 6);
  for (const a of Studio.ARTIFACTS) {
    assert.ok(v.badges[a.key], a.key);
    assert.match(v.badges[a.key].label, /valid|error/);
    assert.equal(typeof v.badges[a.key].ok, "boolean");
  }
  // Broken artifact surfaces errors, not a green badge.
  const broken = Studio.validationBadges(
    { dbtModel: { code: "select from where (((" } }, DeValidate);
  assert.equal(broken.ok, false);
  assert.ok(broken.badges.dbtModel.errors.length > 0);
  assert.match(broken.badges.dbtModel.label, /error/);
  assert.equal(Studio.validationBadges(bundle, null), null);
});

test("migrateRun normalizes dialect/proc/etl modes with notes", () => {
  const d = Studio.migrateRun("dialect", Studio.MIGRATE_SAMPLES.dialect,
    DeMigrate, "oracle");
  assert.match(d.outputs[0].code, /COALESCE/);
  assert.ok(d.groups.some((g) => g[0] === "Conversions applied"));

  const p = Studio.migrateRun("proc", Studio.MIGRATE_SAMPLES.proc, DeMigrate);
  assert.ok(p.outputs.some((o) => /dbt model fct_orders/.test(o.label)));
  assert.ok(p.outputs.some((o) => /Reconciliation/.test(o.label)));
  assert.ok(p.groups.length > 0);

  const e = Studio.migrateRun("etl", Studio.MIGRATE_SAMPLES.etl, DeMigrate);
  assert.match(e.outputs[0].code, /fct_orders/);
  assert.ok(e.outputs.some((o) => /schema\.yml/.test(o.label)));
  assert.ok(e.groups.some((g) => /Transformations/.test(g[0])));

  assert.throws(() => Studio.migrateRun("nope", "x", DeMigrate), /Unknown migrate mode/);
  assert.throws(() => Studio.migrateRun("dialect", "  ", DeMigrate), /Paste the legacy/);
  assert.throws(() => Studio.migrateRun("dialect", "select 1", null), /did not load/);
});

test("perfRun: sample stats produce report + ranked recommendations", () => {
  const r = Studio.perfRun(Studio.PERF_SAMPLE, DePerf);
  assert.match(r.report, /Cost\/perf analysis/);
  assert.match(r.report, /pruning/i);
  assert.ok(r.recommendations.length > 0);
  assert.ok(r.recommendations[0].title && r.recommendations[0].action);
  assert.throws(() => Studio.perfRun("", DePerf), /Describe the query stats/);
  assert.throws(() => Studio.perfRun("x", null), /did not load/);
});

test("playgroundRun: DDL sample rows + group-by SQL grid data", () => {
  const r = Studio.playgroundRun(Studio.PLAYGROUND_DDL, 200,
    Studio.PLAYGROUND_SQL, DePlayground);
  assert.equal(r.table, "orders");
  assert.equal(r.generated, 200);
  assert.deepEqual(r.columns, ["region", "orders", "revenue"]);
  assert.ok(r.rowCount > 0 && r.rowCount <= 10);
  const total = r.rows.reduce((a, row) => a + row.orders, 0);
  assert.ok(total <= 200);
  // Deterministic: same run, same rows.
  assert.deepEqual(
    Studio.playgroundRun(Studio.PLAYGROUND_DDL, 200,
      Studio.PLAYGROUND_SQL, DePlayground).rows, r.rows);
  assert.throws(() => Studio.playgroundRun(Studio.PLAYGROUND_DDL, 0,
    Studio.PLAYGROUND_SQL, DePlayground), /whole number/);
  assert.throws(() => Studio.playgroundRun(Studio.PLAYGROUND_DDL, 10,
    "SELECT * FROM orders UNION SELECT * FROM orders", DePlayground),
    /unsupported/i);
  assert.equal(Studio.formatCell(null), "NULL");
  assert.equal(Studio.formatCell(1464.4099999), "1464.41");
  assert.equal(Studio.formatCell(5), "5");
});

test("exampleTryPlan: fill on same tool, share-link elsewhere", () => {
  const examples = DeExamples.listExamples();
  assert.equal(examples.length, 43); // de-examples.test.mjs is the count owner
  const ex = examples[0];
  assert.ok(ex.steps.length > 0 && ex.faq.length > 0);
  const fill = Studio.exampleTryPlan(ex, ex.toolId, DeShare);
  assert.equal(fill.action, "fill");
  assert.equal(fill.input, ex.exampleInput);
  const link = Studio.exampleTryPlan(ex, "some-other-tool", DeShare);
  assert.equal(link.action, "link");
  assert.ok(link.url.startsWith("/tool/" + ex.toolId + "?s=v1."));
  const restored = DeShare.parseShareUrl("https://stackpile.dev" + link.url);
  assert.equal(restored.input, ex.exampleInput);
  // No share api -> plain tool link, never broken.
  assert.equal(Studio.exampleTryPlan(ex, "x", null).url, "/tool/" + ex.toolId);
  assert.throws(() => Studio.exampleTryPlan({}, "x", DeShare), /no tool/);
  for (const e of examples) {
    assert.ok(Studio.exampleTryPlan(e, null, DeShare).url);
  }
});

test("buildAiPrompt: grounded context verbatim, sections, never-invent rules", () => {
  const ctx = "CREATE TABLE raw.orders (order_id NUMBER, gross_amount NUMERIC(10,2), status VARCHAR)";
  const p = Studio.buildAiPrompt({ prompt: "daily revenue by region", context: ctx });
  assert.equal(p.grounded, true);
  assert.ok(p.user.includes(ctx));
  assert.match(p.system, /senior data engineer/);
  assert.match(p.system, /Never invent table names, column names/);
  assert.match(p.system, /ONLY the tables and columns/);
  for (const h of ["## dbt model", "## dbt schema.yml", "## Soda checks",
                   "## Airflow DAG", "## Assumptions and TODOs"]) {
    assert.ok(p.system.includes(h), h);
  }
  const bare = Studio.buildAiPrompt({ prompt: "churn flag model" });
  assert.equal(bare.grounded, false);
  assert.match(bare.user, /none provided/);
  assert.match(bare.system, /TODO placeholders/);
  assert.throws(() => Studio.buildAiPrompt({ prompt: "  " }), /nothing was sent/);
  assert.throws(() => Studio.buildAiPrompt({}), /Describe the pipeline/);
});

test("parseAiArtifacts: sectioned response -> bundle cards shape + notes", () => {
  const text = [
    "## dbt model", "```sql",
    "{{ config(materialized='incremental', unique_key='order_id') }}",
    "select order_id, gross_amount from {{ source('raw', 'orders') }}",
    "```",
    "## dbt schema.yml", "```yaml",
    "version: 2", "models:", "  - name: ai_model", "```",
    "## Soda checks", "```yaml",
    "checks for orders:", "  - duplicate_count(order_id) = 0", "```",
    "## Airflow DAG", "```python",
    "from airflow import DAG", "```",
    "## Assumptions and TODOs",
    "- Assumed status values are final",
    "- TODO: confirm watermark column"
  ].join("\n");
  const b = Studio.parseAiArtifacts(text);
  assert.equal(b.aiGenerated, true);
  assert.deepEqual(b.missing, []);
  assert.match(b.dbtModel.code, /unique_key='order_id'/);
  assert.match(b.dbtSchemaYml.code, /version: 2/);
  assert.match(b.sodaChecks.code, /duplicate_count/);
  assert.match(b.airflowDag.code, /from airflow/);
  assert.deepEqual(b.intent.assumptions, ["Assumed status values are final"]);
  assert.deepEqual(b.intent.todos, ["TODO: confirm watermark column"]);
  // Zip path reuses the same export mapping.
  const spec = Studio.artifactsToExportSpec(b);
  assert.equal(spec.models[0].sql, b.dbtModel.code);
  assert.equal(spec.sodaChecks, b.sodaChecks.code);
});

test("parseAiArtifacts: missing sections named, garbage loud", () => {
  const b = Studio.parseAiArtifacts(
    "## dbt model\n```sql\nselect 1 as order_id\n```\n");
  assert.deepEqual(b.missing, ["dbt schema.yml", "Soda checks", "Airflow DAG"]);
  assert.match(b.intent.todos.join(" "), /missing section/);
  assert.throws(() => Studio.parseAiArtifacts("Sure! Here is a model..."),
    /Could not parse any artifact section/);
  assert.throws(() => Studio.parseAiArtifacts(""), /empty response/);
  assert.throws(() => Studio.parseAiArtifacts(null), /empty response/);
});

test("aiSendGate: no key refuses, key/ollama pass", () => {
  const no = Studio.aiSendGate({ provider: "gemini" }, () => false);
  assert.equal(no.ok, false);
  assert.equal(no.error.code, "no-key");
  assert.match(no.error.message, /nothing was sent/);
  assert.equal(Studio.aiSendGate({ provider: "gemini" }, () => true).ok, true);
  assert.equal(Studio.aiSendGate({ provider: "ollama" }, () => false).ok, true);
  assert.equal(Studio.aiSendGate({}, null).ok, false);
});

test("groundedGenerate: real DeGround API grounds placeholders, honest when absent", () => {
  const DeGround = require("../assets/js/de-ground.js");
  const ctx = "CREATE TABLE raw.orders (order_id NUMBER PRIMARY KEY, " +
    "customer_id NUMBER, region VARCHAR, status VARCHAR, " +
    "total_amount NUMERIC(10,2), placed_at TIMESTAMP)";
  const absent = Studio.groundedGenerate(Studio.SAMPLE_PROMPT, ctx, DePrompt, null);
  assert.equal(absent.contextUsed, false);
  assert.ok(absent.bundle.dbtModel.code);

  const used = Studio.groundedGenerate(
    Studio.SAMPLE_PROMPT, ctx, DePrompt, DeGround);
  assert.equal(used.contextUsed, true);
  assert.deepEqual(
    used.replacements.map((r) => r.from + "->" + r.to).sort(),
    ["event_at->placed_at", "revenue->total_amount",
     "unique_key_column->order_id"]);
  assert.deepEqual(used.unmatched, []);
  assert.match(used.detected.join(";"), /DDL \(1 table\(s\): raw\.orders\)/);
  // Real columns in every artifact; no placeholder TODOs remain.
  for (const key of ["dbtModel", "dbtSchemaYml", "sodaChecks",
      "airflowDag", "snowflakeSql", "pyspark"]) {
    const art = used.bundle[key];
    assert.match(art.code, /total_amount/, key);
    assert.match(art.code, /placed_at/, key);
    assert.match(art.code, /order_id/, key);
    assert.ok(!art.todos.some((t) => /placeholder/i.test(t)),
      key + " placeholder TODO: " + art.todos.join(" | "));
  }
  assert.deepEqual(used.bundle.intent.todos, []);
  assert.match(used.bundle.dbtModel.code, /sum\(total_amount\)/);
  assert.match(used.bundle.dbtModel.code, /unique_key='order_id'/);

  const noCtx = Studio.groundedGenerate(Studio.SAMPLE_PROMPT, "", DePrompt, DeGround);
  assert.equal(noCtx.contextUsed, false);
  assert.throws(
    () => Studio.groundedGenerate(Studio.SAMPLE_PROMPT, "hello world", DePrompt, DeGround),
    /Could not recognise/);
  assert.throws(() => Studio.groundedGenerate("x", "", null, null), /did not load/);
});

test("validationBadges passes prompt: semantic coverage + missing concepts", () => {
  const DeValidate = require("../assets/js/de-validate.js");
  const prompt = "daily revenue by region from orders, exclude cancelled, incremental";
  const bundle = DePrompt.generateAll(prompt);
  const v = Studio.validationBadges(bundle, DeValidate, prompt);
  assert.ok(v.semantic, "semantic attached when prompt passed");
  assert.equal(typeof v.semantic.coverage, "number");
  assert.match(Studio.semanticText(v), /Semantic coverage \d+% \(\d+\/\d+/);
  // Prompt asking for concepts the bundle lacks names them as missing.
  const v2 = Studio.validationBadges(bundle, DeValidate,
    "flag at-risk customers joining subscriptions and support tickets if tickets > 2");
  assert.ok(v2.semantic.missingLabels.length > 0);
  assert.match(Studio.semanticText(v2), /missing: /);
  // No prompt -> no semantic, empty text (back-compat).
  const v3 = Studio.validationBadges(bundle, DeValidate);
  assert.equal(v3.semantic, null);
  assert.equal(Studio.semanticText(v3), "");
});

test("artifactCards: routed artifact first, duplicate slot skipped", () => {
  const DeValidate = require("../assets/js/de-validate.js");
  const prompt = "write a dbt unit test for fct_orders";
  const bundle = DePrompt.generateAll(prompt);
  assert.ok(bundle.artifact && bundle.artifact.code, "routed artifact present");
  const cards = Studio.artifactCards(bundle);
  assert.equal(cards[0].key, "artifact");
  assert.match(cards[0].label, /Requested artifact/);
  assert.equal(cards[0].code, bundle.artifact.code);
  // Identical code appears exactly once across cards.
  assert.equal(cards.filter((c) => c.code === bundle.artifact.code).length, 1);
  // Artifact card gets a validation badge via its duplicate slot.
  const v = Studio.validationBadges(bundle, DeValidate, prompt);
  assert.ok(v.badges.artifact, "artifact badge present");
  assert.equal(v.badges.artifact.ok, true,
    JSON.stringify(v.badges.artifact.errors));
  // Plain bundle: standard six cards, no artifact card.
  const plain = Studio.artifactCards(DePrompt.generateAll(Studio.SAMPLE_PROMPT));
  assert.equal(plain.length, 6);
  assert.ok(!plain.some((c) => c.key === "artifact"));
});

test("semantic coverage rendered as dedicated visible element in results", () => {
  const fs = require("node:fs");
  const src = fs.readFileSync(new URL("../assets/js/de-studio.js", import.meta.url), "utf8");
  // Not only appended to the long status line: renderBundle prepends a
  // dedicated data-des-semantic element so it cannot be truncated away.
  assert.match(src, /data-des-semantic/);
  assert.match(src, /var semLine = semanticText\(validation\)\.trim\(\)/);
  assert.ok(src.indexOf("data-des-semantic") < src.indexOf("notesHtml(bundle) + cards"),
    "semantic element precedes notes/cards in results DOM");
});

test("companionLinks: prompt bundle shape -> /tool links + deduped chains", () => {
  const bundle = DePrompt.generateAll(Studio.SAMPLE_PROMPT);
  assert.ok(bundle.companionTools.length > 0, "bundle carries companions");
  const view = Studio.companionLinks(bundle.companionTools, null);
  assert.equal(view.tools.length, bundle.companionTools.length);
  for (const t of view.tools) {
    assert.equal(t.href, "/tool/" + t.id);
    assert.ok(t.why.length > 0, t.id + " why kept");
  }
  // Chains deduped in first-seen order, from the tools' own chainId.
  const expectChains = [...new Set(
    bundle.companionTools.map((c) => c.chainId).filter(Boolean))];
  assert.deepEqual(view.chains, expectChains);
  assert.ok(view.chains.includes("cost-review"));
});

test("companionLinks: audit finding + roll-up shapes, chain beside tools", () => {
  const result = DeAudit.auditProject(Studio.AUDIT_SAMPLE);
  for (const f of result.findings) {
    const view = Studio.companionLinks(f.companionTools, f.chainId);
    assert.deepEqual(view.tools.map((t) => t.id),
      f.companionTools.map((c) => c.id), f.rule);
    assert.deepEqual(view.chains, f.chainId ? [f.chainId] : [], f.rule);
  }
  const roll = Studio.companionLinks(result.companionTools,
    result.findings.map((f) => f.chainId));
  assert.equal(roll.tools.length, result.companionTools.length);
  assert.ok(roll.tools.some((t) => t.findings > 1),
    "roll-up findings count carried through");
  assert.deepEqual(roll.chains,
    [...new Set(result.findings.map((f) => f.chainId).filter(Boolean))]);
});

test("companionLinks: malformed ids/chains dropped, dupes keep first why", () => {
  const view = Studio.companionLinks([
    { id: "sql-anti-pattern-linter", why: "first", chainId: "sql-quality" },
    { id: "sql-anti-pattern-linter", why: "second", chainId: "sql-quality" },
    { id: "javascript:alert(1)", why: "x" },
    { id: "../etc/passwd", why: "x" },
    { id: 'x" onclick="evil()', why: "x" },
    { id: "", why: "x" }, null, { why: "no id" }
  ], ["bad chain!", null, "incident-checks", "incident-checks"]);
  assert.deepEqual(view.tools, [{
    id: "sql-anti-pattern-linter",
    href: "/tool/sql-anti-pattern-linter", why: "first", findings: 0 }]);
  assert.deepEqual(view.chains, ["incident-checks", "sql-quality"]);
  assert.deepEqual(Studio.companionLinks(null, null),
    { tools: [], chains: [] });
  assert.deepEqual(Studio.companionLinks([], ""), { tools: [], chains: [] });
});

// Minimal fake DOM: records structure; innerHTML setter throws so the
// test proves companionSection builds with safe DOM only.
function fakeDoc() {
  class El {
    constructor(tag) {
      this.tagName = tag.toUpperCase(); this.children = [];
      this.attrs = {}; this.className = ""; this._text = "";
      this.listeners = {};
    }
    set textContent(v) { this._text = String(v); this.children = []; }
    get textContent() {
      return this._text + this.children.map((c) => c.textContent).join("");
    }
    set innerHTML(v) { throw new Error("innerHTML used: " + v); }
    appendChild(c) { this.children.push(c); return c; }
    setAttribute(k, v) { this.attrs[k] = String(v); }
    getAttribute(k) { return this.attrs[k]; }
    addEventListener(ev, fn) { this.listeners[ev] = fn; }
  }
  return {
    createElement: (tag) => new El(tag),
    createTextNode: (t) => {
      const n = new El("#text"); n._text = String(t); return n;
    }
  };
}
function findAll(el, tag, out = []) {
  if (el.tagName === tag) out.push(el);
  for (const c of el.children) findAll(c, tag, out);
  return out;
}

test("companionSection: safe-DOM links, why as text, chain button", () => {
  const doc = fakeDoc();
  const sec = Studio.companionSection(doc, [
    { id: "join-visualiser", why: "See <b>fan-out</b> & unmatched keys.",
      chainId: "sql-quality" },
    { id: "naming-convention-linter", why: "Lint names.", findings: 4 }
  ], null, "Companion tools for this finding");
  assert.ok(sec);
  assert.equal(sec.className, "des-companions");
  assert.equal(findAll(sec, "H4")[0].textContent,
    "Companion tools for this finding");
  const links = findAll(sec, "A");
  assert.deepEqual(links.map((a) => a.getAttribute("href")),
    ["/tool/join-visualiser", "/tool/naming-convention-linter"]);
  assert.deepEqual(links.map((a) => a.textContent),
    ["join-visualiser", "naming-convention-linter"]);
  // Markup in why stays literal text; findings count shown for roll-up.
  assert.match(sec.textContent, /See <b>fan-out<\/b> & unmatched keys\./);
  assert.equal(findAll(sec, "B").length, 0, "why markup not parsed");
  assert.match(sec.textContent, /recommended by 4 findings/);
  const btns = findAll(sec, "BUTTON");
  assert.equal(btns.length, 1);
  assert.equal(btns[0].getAttribute("data-des-chain"), "sql-quality");
  assert.match(sec.textContent, /Pipeline chain: /);
  assert.equal(typeof btns[0].listeners.click, "function");
  // Nothing valid -> null, so callers append nothing.
  assert.equal(Studio.companionSection(doc, [], null), null);
  assert.equal(Studio.companionSection(doc, [{ id: "bad id" }], "no chain"),
    null);
  assert.equal(Studio.companionSection(null,
    [{ id: "join-visualiser", why: "x" }], null), null);
});

test("companion sections wired into prompt + audit render paths", () => {
  const fs = require("node:fs");
  const src = fs.readFileSync(
    new URL("../assets/js/de-studio.js", import.meta.url), "utf8");
  assert.match(src,
    /companionSection\(root\.document, bundle\.companionTools/);
  assert.match(src,
    /companionSection\(root\.document, result\.companionTools/);
  assert.match(src,
    /companionSection\(root\.document, f\.companionTools,\s*f\.chainId/);
});
