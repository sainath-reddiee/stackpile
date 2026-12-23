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
