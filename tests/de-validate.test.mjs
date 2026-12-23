import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const V = require("../assets/js/de-validate.js");
const DePrompt = require("../assets/js/de-prompt.js");

const PROMPTS = [
  "daily revenue by region from orders, exclude cancelled, incremental",
  "hourly sessions from clickstream last 7 days",
  "payments dedupe latest per payment_id from payments",
  "only active customers count from customers run every day at 2am",
];

test("generated artifacts pass validation (no errors)", () => {
  for (const p of PROMPTS) {
    const bundle = DePrompt.generateAll(p);
    const r = V.validateArtifacts(bundle);
    assert.equal(r.checked, 6, p);
    assert.deepEqual(r.errors, [], p + " -> " + JSON.stringify(r.errors));
    assert.equal(r.ok, true, p);
  }
});

test("validateSql: broken variants fail with line numbers", () => {
  let r = V.validateSql("select a, b,\nfrom orders");
  assert.equal(r.ok, false);
  assert.ok(r.errors.some((e) => /Trailing comma/.test(e.message) && e.line === 1), JSON.stringify(r.errors));

  r = V.validateSql("select (a + b\nfrom orders");
  assert.ok(r.errors.some((e) => /Unclosed '\('/.test(e.message) && e.line === 1));

  r = V.validateSql("select 'oops\nfrom orders");
  assert.ok(r.errors.some((e) => /Unterminated string/.test(e.message)));

  r = V.validateSql("where status = 'x'\nfrom orders");
  assert.ok(r.errors.some((e) => /WHERE without FROM|Clause/.test(e.message)));

  r = V.validateSql("select from orders");
  assert.ok(r.errors.some((e) => /no columns/.test(e.message)));

  r = V.validateSql("select my_udf(a) from orders");
  assert.equal(r.ok, true);
  assert.ok(r.warnings.some((w) => /Unknown function 'my_udf'/.test(w.message)));

  r = V.validateSql("select a,, b from orders");
  assert.ok(r.errors.some((e) => /Doubled comma/.test(e.message)));

  assert.equal(V.validateSql("select sum(revenue) from raw.orders where status != 'cancelled' group by 1").ok, true);
  assert.equal(V.validateSql("").ok, false);
});

test("validateYaml: tabs, duplicate keys, soda/schema shape", () => {
  let r = V.validateYaml("version: 2\nmodels:\n\t- name: x\n");
  assert.ok(r.errors.some((e) => /Tab/.test(e.message) && e.line === 3), JSON.stringify(r.errors));

  r = V.validateYaml("version: 2\nversion: 2\nmodels: []\n");
  assert.ok(r.errors.some((e) => /Duplicate key 'version'/.test(e.message) && e.line === 2));

  r = V.validateYaml("checks for orders:\n  - row_count > 0\n  - bogus_check_xyz = 0\n", { kind: "soda" });
  assert.equal(r.ok, true);
  assert.ok(r.warnings.some((w) => /Unrecognised Soda check/.test(w.message) && w.line === 3));

  r = V.validateYaml("- row_count > 0\n", { kind: "soda" });
  assert.ok(r.errors.some((e) => /checks for/.test(e.message)));

  r = V.validateYaml("foo: bar\n", { kind: "schema" });
  assert.ok(r.errors.some((e) => /models.*sources/.test(e.message)));

  assert.equal(V.validateYaml("version: 2\nmodels:\n  - name: fct_orders\n    columns:\n      - name: order_id\n").ok, true);
});

test("validatePython: missing colon, indent, imports, balance", () => {
  let r = V.validatePython("def run()\n    return 1\n");
  assert.ok(r.errors.some((e) => /Missing ':'/.test(e.message) && e.line === 1), JSON.stringify(r.errors));

  r = V.validatePython("if True:\nreturn 1\n");
  assert.ok(r.errors.some((e) => /indented block/.test(e.message) && e.line === 2));

  r = V.validatePython("x = (1 + 2\n");
  assert.ok(r.errors.some((e) => /Unclosed/.test(e.message)));

  r = V.validatePython("import from os\n");
  assert.ok(r.errors.some((e) => /Malformed import/.test(e.message)));

  r = V.validatePython("def f(:\n    pass\n");
  assert.ok(r.errors.length >= 1);

  r = V.validatePython("if x = 1:\n    pass\n");
  assert.ok(r.warnings.some((w) => /did you mean '=='/.test(w.message)));

  assert.equal(V.validatePython("from datetime import datetime\n\ndef f(x):\n    if x:\n        return 1\n    return 0\n").ok, true);
});

test("validateDbtModel: config, ref/source resolution, jinja, guard", () => {
  const good = "{{ config(materialized='incremental', unique_key='order_id') }}\n" +
    "select * from {{ ref('stg_orders') }}\n{% if is_incremental() %} where event_at > (select max(event_at) from {{ this }}) {% endif %}";
  let r = V.validateDbtModel(good, { knownModels: ["stg_orders"] });
  assert.equal(r.ok, true, JSON.stringify(r.errors));
  assert.equal(r.config.materialized, "incremental");
  assert.deepEqual(r.refs.map((x) => x.name), ["stg_orders"]);

  r = V.validateDbtModel(good, { knownModels: ["other_model"] });
  assert.ok(r.errors.some((e) => /does not resolve/.test(e.message) && e.line === 2));

  r = V.validateDbtModel("select * from {{ source('raw', 'orders') }}", { knownSources: ["raw.customers"] });
  assert.ok(r.errors.some((e) => /not in the declared sources/.test(e.message)));

  r = V.validateDbtModel("{{ config(materialized='banana') }}\nselect 1 as a");
  assert.ok(r.errors.some((e) => /Unknown materialized/.test(e.message)));

  r = V.validateDbtModel("select * from {{ ref('x') }");
  assert.ok(r.errors.some((e) => /Unclosed Jinja/.test(e.message)));

  r = V.validateDbtModel("{{ config(materialized='incremental', unique_key='id') }}\n" +
    "select * from {{ ref('stg') }} where ts > (select max(ts) from {{ this }})");
  assert.ok(r.warnings.some((w) => /is_incremental\(\) guard/.test(w.message)));

  r = V.validateDbtModel("{{ config(materialized='incremental') }}\nselect * from {{ ref('stg') }}");
  assert.ok(r.warnings.some((w) => /without unique_key/.test(w.message)));
});

test("validateArtifacts: broken bundle aggregates with artifact names", () => {
  const bundle = DePrompt.generateAll(PROMPTS[0]);
  bundle.snowflakeSql = { code: "select a,\nfrom orders" };
  bundle.airflowDag = { code: "def broken()\n    pass\n" };
  const r = V.validateArtifacts(bundle);
  assert.equal(r.ok, false);
  assert.ok(r.errors.some((e) => e.artifact === "snowflakeSql"));
  assert.ok(r.errors.some((e) => e.artifact === "airflowDag" && e.line === 1));
  assert.throws(() => V.validateArtifacts({}), /no recognisable artifacts/);
  assert.throws(() => V.validateArtifacts(null), /bundle/);
});

test("validateSemantic: churn prompt with missing join is detected", () => {
  const prompt = "flag at-risk customers joining subscriptions and support tickets if no login 14 days and tickets > 2";
  // Prompt echo in the header comment must not count as evidence.
  const bad = { dbtModel: { code:
    "-- Generated by Stackpile prompt-to-code from: \"" + prompt + "\"\n" +
    "select customer_id, case when true then 1 else 0 end as at_risk_flag from subscriptions" } };
  const r = V.validateSemantic(prompt, bad);
  assert.equal(r.ok, false);
  assert.ok(r.coverage < 100, JSON.stringify(r));
  assert.ok(r.missingLabels.some((l) => /join with 'support_tickets'/.test(l)), JSON.stringify(r.missingLabels));
  assert.ok(r.missingLabels.some((l) => /threshold/.test(l)));
  // The real generated bundle covers the join + flag.
  const good = V.validateSemantic(prompt, DePrompt.generateAll(prompt));
  assert.equal(good.coverage, 100, JSON.stringify(good.missingLabels));
});

test("validateSemantic: good bundle scores high coverage", () => {
  const prompt = "daily revenue by region from orders, exclude cancelled, incremental, run every day at 2am";
  const r = V.validateSemantic(prompt, DePrompt.generateAll(prompt));
  assert.ok(r.coverage >= 90, JSON.stringify(r));
  assert.deepEqual(r.missing, []);
  const ids = r.concepts.map((c) => c.id);
  for (const id of ["source", "filter-value", "grain", "dimension", "schedule", "incremental", "unique-key"]) {
    assert.ok(ids.includes(id), id + " in " + ids.join(","));
  }
});

test("validateSemantic: dropped concepts are named (timezone, mask, dedupe, scd, window)", () => {
  const plain = { dbtModel: { code: "select * from customers" } };
  let r = V.validateSemantic("mask email and hash phone from customers convert timezone UTC to Asia/Kolkata", plain);
  assert.ok(r.missingLabels.some((l) => /masking/.test(l)), JSON.stringify(r.missingLabels));
  assert.ok(r.missingLabels.some((l) => /timezone/.test(l)));

  r = V.validateSemantic("rolling 7 day average revenue by region from orders",
    { snowflakeSql: { code: "select region, sum(revenue) from raw.orders group by 1" } });
  assert.ok(r.missingLabels.some((l) => /rolling window/.test(l)), JSON.stringify(r.missingLabels));

  r = V.validateSemantic("payments dedupe latest per payment_id from payments", plain);
  assert.ok(r.missingLabels.some((l) => /deduplication/.test(l)));

  r = V.validateSemantic("scd type 2 snapshot of customers from customers", plain);
  assert.ok(r.missingLabels.some((l) => /SCD/.test(l)));

  assert.throws(() => V.validateSemantic("", plain), /prompt/);
  assert.throws(() => V.validateSemantic("daily revenue from orders", {}), /bundle/);
});

test("validateArtifacts: optional prompt adds semantic coverage", () => {
  const prompt = "daily revenue by region from orders, exclude cancelled, incremental, run every day at 2am";
  const bundle = DePrompt.generateAll(prompt);
  const r = V.validateArtifacts(bundle, { prompt });
  assert.ok(r.semantic, "semantic result attached");
  assert.ok(r.semantic.coverage >= 90, JSON.stringify(r.semantic.missingLabels));
  assert.equal(r.ok, true, JSON.stringify(r.errors));

  // Same bundle, prompt asking for a join it does not contain.
  const r2 = V.validateArtifacts(bundle,
    "flag at-risk customers joining subscriptions and support tickets if tickets > 2");
  assert.equal(r2.ok, false);
  assert.ok(r2.semantic.missingLabels.some((l) => /join/.test(l)));
  assert.ok(r2.warnings.some((w) => w.artifact === "semantic" && /missing/.test(w.message)));

  // Without a prompt, behaviour is unchanged (no semantic key).
  assert.equal(V.validateArtifacts(bundle).semantic, undefined);
});

test("SQL keywords before ( are not unknown functions", () => {
  const r = V.validateSql(
    "with x as (select customer_id, amount from orders where status in ('paid','shipped')) " +
    "select x.customer_id from x join payments on (x.customer_id = payments.customer_id) " +
    "where exists (select 1 from refunds where refunds.customer_id = x.customer_id)");
  assert.ok(!r.warnings.some((w) => /Unknown function/.test(w.message)),
    JSON.stringify(r.warnings));
  // A real unknown function is still flagged.
  const r2 = V.validateSql("select frobnicate(amount) from orders");
  assert.ok(r2.warnings.some((w) => /Unknown function 'frobnicate'/.test(w.message)));
});

test("unit-test / semantic YAML shapes are not false positives", () => {
  for (const prompt of [
    "write a dbt unit test for fct_orders",
    "define semantic metric monthly_active_users from events",
  ]) {
    const bundle = DePrompt.generateAll(prompt);
    const r = V.validateArtifacts(bundle, { prompt });
    assert.ok(!r.errors.some((e) => /top-level/.test(e.message)),
      prompt + ": " + JSON.stringify(r.errors));
    assert.equal(V.validateYaml(bundle.artifact.code).ok, true,
      prompt + " artifact YAML: " +
      JSON.stringify(V.validateYaml(bundle.artifact.code).errors));
  }
  // Metrics-only and unit-test-only YAML validate standalone.
  assert.equal(V.validateYaml(
    "version: 2\n\nmetrics:\n  - name: revenue\n    type: simple\n").ok, true);
  assert.equal(V.validateYaml(
    "version: 2\n\nunit_tests:\n  - name: test_x\n    model: x\n" +
    "    given: []\n    expect:\n      rows: []\n").ok, true);
  // A schema file with no recognised top-level block still errors.
  assert.equal(V.validateYaml("version: 2\n\nfoo:\n  - name: x\n").ok, false);
});

test("commas inside string literals / IN lists are not trailing commas", () => {
  for (const sql of [
    "select system$clustering_information('orders', '(order_date, region)')",
    "alter table orders cluster by (order_date, region)",
    "select * from (select month, sales from orders) " +
      "pivot (sum(sales) for month in ('jan', 'feb', 'mar'))",
    "select order_id from orders where status in ('paid', 'shipped')",
  ]) {
    const r = V.validateSql(sql);
    assert.ok(!r.errors.some((e) => /Trailing comma/.test(e.message)),
      sql + " -> " + JSON.stringify(r.errors));
  }
  // Real trailing commas still error.
  assert.ok(V.validateSql("select a, b, from orders").errors
    .some((e) => /Trailing comma/.test(e.message)));
  assert.ok(V.validateSql("select sum(a, ) from orders").errors
    .some((e) => /Trailing comma/.test(e.message)));
  // Clustering/pivot bundles no longer carry phantom comma errors.
  for (const prompt of ["cluster orders by order_date, region",
    "pivot sales by month in (jan, feb) from orders"]) {
    const r = V.validateArtifacts(DePrompt.generateAll(prompt), { prompt });
    assert.ok(!r.errors.some((e) => /Trailing comma/.test(e.message)),
      prompt + ": " + JSON.stringify(r.errors));
  }
});
