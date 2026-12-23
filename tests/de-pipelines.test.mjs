import { test } from "node:test";
import assert from "node:assert";
import fs from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const P = require("../assets/js/de-pipelines.js");

const DDL = `CREATE TABLE orders (
  order_id NUMBER PRIMARY KEY,
  customer_id NUMBER NOT NULL,
  status VARCHAR,
  total NUMBER(10,2),
  placed_on TIMESTAMP
)`;

test("chain definitions: 15 chains, every tool id exists in boot registry", () => {
  assert.equal(P.CHAINS.length, 15);
  assert.deepEqual(P.CHAINS.map(c => c.id),
    ["table-onboarding", "new-dbt-model", "pipeline-from-scratch", "migration", "incident-checks",
     "cost-review", "airflow-pipeline", "sql-quality", "access-security",
     "cloud-cost-compare", "ingestion-storage", "sql-authoring",
     "data-quality-observability", "dev-utilities", "dbt-platform"]);
  const boot = fs.readFileSync(new URL("../assets/js/boot-registry.js", import.meta.url), "utf8");
  for (const chain of P.CHAINS) {
    assert.ok(chain.sample && chain.inputLabel, chain.id + " sample/label");
    assert.ok(chain.steps.length >= 3, chain.id + " steps");
    for (const step of chain.steps) {
      if (step.toolId) {
        assert.ok(boot.includes(`id:"${step.toolId}"`),
          `${chain.id} step tool ${step.toolId} in boot registry`);
        assert.ok(fs.existsSync(new URL(
          `../assets/tools/data-engineering/${step.toolId}.js`, import.meta.url)),
          `${step.toolId} tool file exists`);
      } else {
        assert.equal(typeof step.generate, "function", chain.id + " generated step");
      }
    }
  }
});

test("extractContext: DDL table/columns/PK, English SLA/schedule", () => {
  const ctx = P.extractContext(DDL);
  assert.equal(ctx.table, "orders");
  assert.deepEqual(ctx.columns.map(c => c.name),
    ["order_id", "customer_id", "status", "total", "placed_on"]);
  assert.equal(ctx.columns[0].primaryKey, true);
  const en = P.extractContext("orders table, SLA 4 hours, load daily, last loaded 2026-12-23T06:30:00");
  assert.equal(en.slaHours, 4);
  assert.equal(en.schedule, "0 2 * * *");
  assert.equal(en.lastLoaded, "2026-12-23T06:30:00");
});

test("runChain with fake runner: order, mapping, generated docs", async () => {
  const calls = [];
  const fake = (toolId, input) => {
    calls.push([toolId, input]);
    if (toolId === "dbt-tests") return "version: 2\nmodels:\n  - name: orders\n    columns: []";
    return toolId + " output";
  };
  const res = await P.runChain("table-onboarding", DDL, fake);
  assert.equal(res.status, "ok");
  assert.deepEqual(calls.map(c => c[0]),
    ["data-contract", "dbt-model", "dbt-tests", "soda-gen"]);
  // dbt-tests gets typed column lines, not model SQL.
  assert.match(calls[2][1], /order_id: /);
  // soda-gen gets the schema.yml from dbt-tests output.
  assert.match(calls[3][1], /models:/);
  const docs = res.steps[4];
  assert.equal(docs.kind, "generated");
  assert.match(docs.output, /# orders/);
  assert.match(docs.output, /\| order_id \|/);
});

test("failure semantics: required failure skips rest, loudly", async () => {
  const fake = (toolId) => {
    if (toolId === "dbt-model") throw new Error("model boom");
    return "ok";
  };
  const res = await P.runChain("table-onboarding", DDL, fake);
  assert.equal(res.status, "error");
  assert.equal(res.steps[1].status, "error");
  assert.match(res.steps[1].error, /model boom/);
  assert.equal(res.steps[2].status, "skipped");
  assert.match(res.steps[2].error, /dbt staging model/);
});

test("failure semantics: optional freshness failure -> partial, chain continues", async () => {
  const fake = (toolId) => toolId + " output";
  const res = await P.runChain("incident-checks",
    "orders table, SLA 4 hours, columns order_id, total, loaded_at", fake);
  assert.equal(res.status, "partial");
  assert.equal(res.steps[0].status, "error");
  assert.match(res.steps[0].error, /last-loaded timestamp/);
  assert.equal(res.steps[1].status, "ok");
  assert.equal(res.steps[2].status, "ok");
  assert.match(res.steps[2].output, /max\(loaded_at\)/);
  assert.match(res.steps[2].output, /hours_stale > 4/);
});

test("empty output is a loud failure, unknown chain / empty input throw", async () => {
  const res = await P.runChain("migration",
    "select order_id, total from raw.orders", () => "  ");
  assert.equal(res.status, "error");
  assert.match(res.steps[0].error, /empty output/);
  await assert.rejects(() => P.runChain("nope", "x", () => "y"), /unknown pipeline/);
  await assert.rejects(() => P.runChain("migration", " ", () => "y"), /input is empty/);
});

test("pipeline-from-scratch: English schedule/name mapping + assumptions stated", async () => {
  const calls = [];
  const fake = (toolId, input) => { calls.push([toolId, input]); return "out"; };
  const res = await P.runChain("pipeline-from-scratch",
    "orders table with order_id, customer_id, total, placed_on, load daily", fake);
  assert.equal(res.status, "ok");
  assert.equal(calls[0][0], "airflow-dag");
  assert.match(calls[0][1], /^orders_pipeline \| 0 2 \* \* \* \| load_orders$/);
  assert.match(calls[1][1], /^orders: order_id, customer_id, total, placed_on$/);
  assert.match(res.steps[3].output, /# orders_pipeline/);
});

test("real tools end-to-end: table onboarding from DDL", async () => {
  const load = (id) => {
    const src = fs.readFileSync(
      new URL(`../assets/tools/data-engineering/${id}.js`, import.meta.url), "utf8");
    let tool;
    new Function("__lazyFill", "$", src)((name, obj) => { tool = obj; }, () => null);
    return tool;
  };
  const cache = {};
  const runner = (toolId, input) => (cache[toolId] ||= load(toolId)).run(input);
  const res = await P.runChain("table-onboarding", DDL, runner);
  assert.equal(res.status, "ok",
    res.steps.map(s => s.label + "=" + s.status + (s.error ? " (" + s.error + ")" : "")).join("; "));
  assert.match(res.steps[0].output, /dataset: orders/);
  assert.match(res.steps[1].output, /source\('raw', 'orders'\)/);
  assert.match(res.steps[3].output, /checks for orders:/);
  assert.match(res.steps[4].output, /# orders/);
});

test("real tools: incident chain sample runs ok", async () => {
  const load = (id) => {
    const src = fs.readFileSync(
      new URL(`../assets/tools/data-engineering/${id}.js`, import.meta.url), "utf8");
    let tool;
    new Function("__lazyFill", "$", src)((name, obj) => { tool = obj; }, () => null);
    return tool;
  };
  const chain = P.chainById("incident-checks");
  const res = await P.runChain("incident-checks", chain.sample,
    (toolId, input) => load(toolId).run(input));
  assert.equal(res.status, "ok",
    res.steps.map(s => s.label + "=" + s.status + (s.error ? " (" + s.error + ")" : "")).join("; "));
});

test("real tools: 4 new chains (ported tools) run ok on samples", async () => {
  const load = (id) => {
    const src = fs.readFileSync(
      new URL(`../assets/tools/data-engineering/${id}.js`, import.meta.url), "utf8");
    let tool;
    new Function("__lazyFill", "$", src)((name, obj) => { tool = obj; }, () => null);
    return tool;
  };
  const cache = {};
  const runner = (toolId, input) => (cache[toolId] ||= load(toolId)).run(input);
  for (const id of ["cost-review", "airflow-pipeline", "sql-quality", "access-security"]) {
    const chain = P.chainById(id);
    const res = await P.runChain(id, chain.sample, runner);
    assert.equal(res.status, "ok", id + ": " +
      res.steps.map(s => s.label + "=" + s.status + (s.error ? " (" + s.error + ")" : "")).join("; "));
    for (const s of res.steps) assert.ok(s.output && s.output.trim().length > 20, id + " " + s.label);
  }
});

test("coverage: all 44 ported blog tools appear in at least one chain step", () => {
  const links = fs.readFileSync(
    new URL("../assets/js/de-blog-links.js", import.meta.url), "utf8");
  const ported = [...links.matchAll(/"([a-z0-9-]+)":\s*\{\s*"blogToolUrl"/g)]
    .map(m => m[1]);
  assert.equal(ported.length, 44, "ported ids parsed from de-blog-links.js");
  const inChains = new Set(P.CHAINS.flatMap(c => c.steps.map(s => s.toolId)));
  const missing = ported.filter(id => !inChains.has(id));
  assert.deepEqual(missing, [], "ported tools missing from chains: " + missing.join(", "));
});

test("real tools: 6 coverage chains run ok on samples (29 ported tools)", async () => {
  const load = (id) => {
    const src = fs.readFileSync(
      new URL(`../assets/tools/data-engineering/${id}.js`, import.meta.url), "utf8");
    let tool;
    new Function("__lazyFill", "$", src)((name, obj) => { tool = obj; }, () => null);
    return tool;
  };
  const cache = {};
  const runner = (toolId, input) => (cache[toolId] ||= load(toolId)).run(input);
  const expected = {
    "cloud-cost-compare": ["azure-fabric-capacity", "databricks-cost", "redshift-cost",
      "snowflake-cortex-ai-cost", "bi-dashboard-query-cost", "cloud-egress"],
    "ingestion-storage": ["ingestion-tool-cost", "snowpipe-cost", "s3-storage-cost",
      "storage-lifecycle-savings", "snowflake-time-travel-cost"],
    "sql-authoring": ["sql-case-when-generator", "sql-in-list-builder", "join-visualiser",
      "date-spine-generator", "date-format-code-converter"],
    "data-quality-observability": ["anomaly-threshold-calculator",
      "csv-delimiter-encoding-detector", "file-checksum-verifier",
      "grok-log-pattern-builder", "openlineage-event-generator"],
    "dev-utilities": ["curl-to-python-converter", "ndjson-converter",
      "pandas-to-sql-ddl-generator", "dag-dependency-visualiser",
      "kubernetes-pod-operator-calculator", "spark-skew-shuffle-estimator"],
    "dbt-platform": ["dbt-jinja-macro-playground", "dbt-ci", "dbt-cloud-cost"]
  };
  for (const [id, toolIds] of Object.entries(expected)) {
    const chain = P.chainById(id);
    assert.deepEqual(chain.steps.filter(s => s.toolId).map(s => s.toolId), toolIds, id);
    const res = await P.runChain(id, chain.sample, runner);
    assert.equal(res.status, "ok", id + ": " +
      res.steps.map(s => s.label + "=" + s.status + (s.error ? " (" + s.error + ")" : "")).join("; "));
    for (const s of res.steps) assert.ok(s.output && s.output.trim().length > 20, id + " " + s.label);
    // Generated summary step closes every new chain.
    const last = res.steps[res.steps.length - 1];
    assert.equal(last.kind, "generated", id + " summary kind");
    assert.match(last.output, /## Steps/, id + " summary");
  }
  // kv chains: sample supplies every key, so no assumed figures.
  for (const id of ["cloud-cost-compare", "ingestion-storage"]) {
    const res = await P.runChain(id, P.chainById(id).sample, runner);
    assert.deepEqual(res.assumptions, [], id + " sample assumptions");
  }
  // Curl sample carries only the YOUR_API_TOKEN placeholder, and the
  // converter masks it into an environment lookup.
  const dev = P.chainById("dev-utilities");
  assert.match(dev.sample, /Bearer YOUR_API_TOKEN/);
  const devRes = await P.runChain("dev-utilities", dev.sample, runner);
  assert.match(devRes.steps[0].output, /os\.environ\["API_TOKEN"\]/);
  assert.doesNotMatch(devRes.steps[0].output, /YOUR_API_TOKEN/);
});

test("sectioned chains: missing section is a loud optional skip, rest still run", async () => {
  const calls = [];
  const fake = (toolId, input) => { calls.push([toolId, input]); return "out"; };
  const res = await P.runChain("sql-authoring",
    "## values\nORD-1001\nORD-1002", fake);
  assert.equal(res.status, "partial");
  assert.deepEqual(calls.map(c => c[0]), ["sql-in-list-builder"]);
  assert.equal(calls[0][1], "ORD-1001\nORD-1002");
  const caseStep = res.steps[0];
  assert.equal(caseStep.status, "error");
  assert.match(caseStep.error, /no '## case' section/);
  assert.equal(res.steps[1].status, "ok");
  assert.equal(res.steps[res.steps.length - 1].status, "ok");
  // No section headers at all: whole paste goes to each step.
  const bare = await P.runChain("sql-authoring",
    "status: paid -> Revenue", fake);
  assert.equal(bare.steps[0].input, "status: paid -> Revenue");
});
