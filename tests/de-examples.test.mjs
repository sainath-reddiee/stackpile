import { test } from "node:test";
import assert from "node:assert";
import fs from "node:fs";
import vm from "node:vm";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const X = require("../assets/js/de-examples.js");

const REQUIRED = ["dbt-model", "soda-gen", "scd2-merge", "snowflake-merge",
  "dbt-manifest-lineage", "kafka-topic", "data-contract", "schema-diff",
  "avro-jsonschema", "incremental-gen", "dbt-tests", "partition-advisor"];

function loadTool(id, extras = {}) {
  const src = fs.readFileSync(
    new URL(`../assets/tools/data-engineering/${id}.js`, import.meta.url), "utf8");
  let tool;
  const sandbox = { console, window: {}, __lazyFill: (n, o) => { tool = o; }, $: (elId) => (elId in extras ? { value: extras[elId] } : null) };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(src, sandbox);
  return { tool, sandbox };
}

test("coverage: >=12 examples incl. required tools, unique ids, complete fields", () => {
  assert.ok(X.EXAMPLES.length >= 12, "at least 12 examples");
  const ids = X.EXAMPLES.map(e => e.toolId);
  assert.equal(new Set(ids).size, ids.length, "unique toolIds");
  for (const id of REQUIRED) assert.ok(ids.includes(id), `example for ${id}`);
  for (const e of X.EXAMPLES) {
    assert.ok(e.queryIntent && e.queryIntent.length >= 15, e.toolId + " queryIntent");
    assert.ok(e.title && e.exampleInput && e.exampleOutputSummary, e.toolId + " core fields");
    assert.ok(Array.isArray(e.steps) && e.steps.length >= 3, e.toolId + " steps");
    assert.ok(Array.isArray(e.faq) && e.faq.length >= 2, e.toolId + " faq");
    for (const f of e.faq) assert.ok(f.q && f.a, e.toolId + " faq pair");
    assert.ok(fs.existsSync(new URL(
      `../assets/tools/data-engineering/${e.toolId}.js`, import.meta.url)),
      `${e.toolId} tool file exists`);
  }
});

test("every example input runs through the real tool, output non-empty", () => {
  for (const e of X.EXAMPLES) {
    const { tool, sandbox } = loadTool(e.toolId, e.exampleExtras || {});
    let out;
    if (tool && typeof tool.run === "function") {
      out = tool.run(e.exampleInput);
    } else if (e.toolId === "dbt-manifest-lineage") {
      // Widget tool: exercise its exposed engine on the example manifest.
      const E = sandbox.__mfAcc;
      assert.ok(E && E.buildGraph, "manifest engine exposed");
      const g = E.buildGraph(JSON.parse(e.exampleInput));
      assert.equal(g.graph.length, 3, "source + 2 models in graph");
      const impact = E.impact(g, "source.analytics.raw.orders");
      assert.equal(impact.down.size, 2, "blast radius covers both models");
      out = "manifest graph: 3 nodes, source blast radius = 2 models";
    } else {
      assert.fail(`${e.toolId} has no run() and no known engine harness`);
    }
    assert.ok(typeof out === "string" && out.trim().length > 20,
      `${e.toolId} output non-empty, got: ${String(out).slice(0, 120)}`);
  }
});

test("API: listExamples copies, exampleForTool loud on unknown", () => {
  const list = X.listExamples();
  assert.equal(list.length, X.EXAMPLES.length);
  list[0].title = "mutated";
  assert.notEqual(X.EXAMPLES[0].title, "mutated");
  assert.equal(X.exampleForTool("soda-gen").toolId, "soda-gen");
  assert.throws(() => X.exampleForTool("nope"), /No worked example/);
});

test("ported batches: worked examples beyond the first four", () => {
  assert.equal(X.EXAMPLES.length, 43);
  const ids = X.EXAMPLES.map(e => e.toolId);
  const ported = ["bigquery-cost", "databricks-cost", "redshift-cost",
    "azure-fabric-capacity", "snowflake-auto-suspend",
    "airflow-retry-timeout", "airflow-data-interval-calculator",
    "pipeline-sla-freshness-deadline", "sql-anti-pattern-linter",
    "sql-case-when-generator", "sql-in-list-builder",
    "date-spine-generator", "access-matrix-auditor",
    "curl-to-python-converter", "ndjson-converter",
    "spark-skew-shuffle-estimator", "anomaly-threshold-calculator",
    "dbt-jinja-macro-playground", "openlineage-event-generator",
    "grok-log-pattern-builder", "bi-dashboard-query-cost", "cloud-egress",
    "date-format-code-converter", "dbt-cloud-cost", "ingestion-tool-cost",
    "pipeline-cost-per-run", "s3-storage-cost", "snowflake-cortex-ai-cost",
    "snowflake-time-travel-cost", "snowpipe-cost",
    "storage-lifecycle-savings"];
  for (const id of ported) assert.ok(ids.includes(id), `example for ${id}`);
  // Every ported example id is one of the 44 (de-blog-links keys).
  const links = require("../assets/js/de-blog-links.js");
  for (const id of ported) assert.ok(links.LINKS[id], `${id} in the 44`);
});

test("coverage: examples ∪ scenarios cover all 44 ported tools", () => {
  const portedIds = Object.keys(
    require("../assets/js/de-blog-links.js").LINKS);
  assert.equal(portedIds.length, 44, "44 ported ids in de-blog-links");
  const covered = new Set([
    ...X.EXAMPLES.map(e => e.toolId),
    ...require("../assets/js/de-scenarios.js")
      .listScenarios().map(s => s.toolId)
  ]);
  const missing = portedIds.filter(id => !covered.has(id));
  assert.deepEqual(missing, [],
    `ported tools without example/scenario: ${missing.join(", ")}`);
});
