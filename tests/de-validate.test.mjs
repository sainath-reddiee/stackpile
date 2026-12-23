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
