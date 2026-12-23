import { test } from "node:test";
import assert from "node:assert";
import fs from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const S = require("../assets/js/de-scenarios.js");
const Prompt = require("../assets/js/de-prompt.js");
const Pipelines = require("../assets/js/de-pipelines.js");

const EXPECTED_CATEGORIES = ["ecommerce", "payments", "clickstream",
  "cdc-scd2", "subscription", "inventory", "marketing", "fraud",
  "iot", "healthcare"];

function loadTool(id) {
  const src = fs.readFileSync(
    new URL(`../assets/tools/data-engineering/${id}.js`, import.meta.url), "utf8");
  let tool;
  new Function("__lazyFill", "$", src)((name, obj) => { tool = obj; }, () => null);
  return tool;
}

test("library shape: >=18 scenarios, unique ids, full category coverage", () => {
  const all = S.listScenarios();
  assert.ok(all.length >= 18, `expected >=18 scenarios, got ${all.length}`);
  assert.equal(new Set(all.map(s => s.id)).size, all.length, "unique ids");
  assert.deepEqual([...S.CATEGORIES].sort(), [...EXPECTED_CATEGORIES].sort());
  for (const cat of EXPECTED_CATEGORIES) {
    assert.ok(S.listScenarios(cat).length >= 2, `${cat} has >=2 scenarios`);
  }
  const chainIds = new Set(Pipelines.CHAINS.map(c => c.id));
  for (const s of all) {
    assert.ok(s.title && s.description && s.prompt, `${s.id} title/description/prompt`);
    assert.ok(Array.isArray(s.expectedArtifacts) && s.expectedArtifacts.length,
      `${s.id} expectedArtifacts`);
    if (s.chainId) assert.ok(chainIds.has(s.chainId), `${s.id} chain ${s.chainId} exists`);
    if (s.toolId) {
      assert.ok(s.toolInput, `${s.id} toolInput present with toolId`);
      assert.ok(fs.existsSync(new URL(
        `../assets/tools/data-engineering/${s.toolId}.js`, import.meta.url)),
        `${s.id} tool file ${s.toolId} exists`);
    }
  }
});

test("every prompt parses via DePrompt generateAll, artifacts non-empty", () => {
  for (const s of S.listScenarios()) {
    const bundle = Prompt.generateAll(s.prompt); // throws loudly if unparseable
    for (const key of s.expectedArtifacts) {
      assert.ok(bundle[key] && typeof bundle[key].code === "string" &&
        bundle[key].code.trim().length > 0,
        `${s.id}: artifact ${key} generated`);
    }
    assert.ok(bundle.intent.source.name, `${s.id}: source extracted`);
  }
});

test("every toolInput runs ok through the real tool", () => {
  const cache = {};
  let ran = 0;
  for (const s of S.listScenarios()) {
    if (!s.toolId) continue;
    const tool = cache[s.toolId] ||= loadTool(s.toolId);
    const out = tool.run(s.toolInput);
    assert.ok(typeof out === "string" && out.trim().length > 0,
      `${s.id}: ${s.toolId} produced output`);
    ran++;
  }
  assert.ok(ran >= 18, `expected >=18 tool runs, got ${ran}`);
});

test("API: list filter, getScenario, search ranking, loud unknowns", () => {
  assert.equal(S.listScenarios("payments").length, 3);
  assert.ok(S.listScenarios({ toolId: "soda-gen" }).length >= 3);
  assert.ok(S.listScenarios({ chainId: "incident-checks" })
    .every(s => s.chainId === "incident-checks"));
  assert.throws(() => S.listScenarios(42), /filter must be/);

  const one = S.getScenario("ecommerce-daily-revenue");
  assert.equal(one.category, "ecommerce");
  assert.throws(() => S.getScenario("nope"), /unknown scenario 'nope'/);

  const hits = S.searchScenarios("scd type 2");
  assert.ok(hits.length >= 2 && hits.every(s => s.category === "cdc-scd2"));
  assert.equal(S.searchScenarios("")[0].id, S.listScenarios()[0].id);
  assert.deepEqual(S.searchScenarios("zzzz-not-a-thing"), []);
  // Returned objects are copies: mutating one must not poison the library.
  one.title = "mutated";
  assert.notEqual(S.getScenario("ecommerce-daily-revenue").title, "mutated");
});

test("ported batches: cost/airflow/sql/misc scenarios with executed inputs", () => {
  const all = S.listScenarios();
  assert.equal(all.length, 49);
  const toolIds = new Set(all.map(s => s.toolId));
  // One executed scenario per batch at minimum, named tools pinned.
  const batches = {
    cost: ["snowflake-credit-cost", "databricks-cost", "azure-fabric-capacity"],
    airflow: ["airflow-retry-timeout", "pipeline-sla-freshness-deadline"],
    sql: ["sql-anti-pattern-linter", "sql-case-when-generator",
      "sql-in-list-builder", "date-spine-generator"],
    misc: ["access-matrix-auditor", "curl-to-python-converter",
      "ndjson-converter", "spark-skew-shuffle-estimator",
      "anomaly-threshold-calculator", "dbt-jinja-macro-playground",
      "openlineage-event-generator", "grok-log-pattern-builder"],
    coverageCompletion: ["airflow-connection-uri-builder",
      "cidr-network-policy-generator", "csv-delimiter-encoding-detector",
      "dag-dependency-visualiser", "file-checksum-verifier",
      "join-visualiser", "kubernetes-pod-operator-calculator",
      "naming-convention-linter", "pandas-to-sql-ddl-generator",
      "referential-integrity-checker", "retention-purge-sql-generator",
      "sql-query-explainer"]
  };
  for (const [batch, ids] of Object.entries(batches)) {
    for (const id of ids) assert.ok(toolIds.has(id), `${batch} scenario for ${id}`);
  }
  for (const chain of ["cost-review", "airflow-pipeline", "sql-quality",
                       "access-security"]) {
    assert.ok(S.listScenarios({ chainId: chain }).length >= 1,
      `${chain} has a scenario`);
  }
  assert.ok(S.listScenarios({ chainId: "cost-review" }).length >= 3);
  assert.ok(S.listScenarios({ chainId: "sql-quality" }).length >= 3);
});

test("coverage: scenarios ∪ examples cover all 44 ported tools", () => {
  const portedIds = Object.keys(
    require("../assets/js/de-blog-links.js").LINKS);
  assert.equal(portedIds.length, 44, "44 ported ids in de-blog-links");
  const covered = new Set([
    ...S.listScenarios().map(s => s.toolId),
    ...require("../assets/js/de-examples.js").EXAMPLES.map(e => e.toolId)
  ]);
  const missing = portedIds.filter(id => !covered.has(id));
  assert.deepEqual(missing, [],
    `ported tools without scenario/example: ${missing.join(", ")}`);
});
