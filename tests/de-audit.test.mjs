import { test } from "node:test";
import assert from "node:assert";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const DeAudit = require("../assets/js/de-audit.js");
const DeExport = require("../assets/js/de-export.js");
const { parseBundle, auditProject, generateFixFiles } = DeAudit;

const GOOD = {
  "dbt_project.yml": "name: shop\nprofile: shop\nmodel-paths: [models]\n",
  "models/staging/stg_orders.sql":
    "select order_id, customer_id, total, placed_at\nfrom {{ source('raw', 'orders') }}\n",
  "models/marts/fct_orders.sql":
    "{{ config(materialized='incremental', unique_key='order_id') }}\n" +
    "select order_id, customer_id, total\nfrom {{ ref('stg_orders') }}\n" +
    "{% if is_incremental() %} where placed_at > (select max(placed_at) from {{ this }}) {% endif %}\n",
  "models/schema.yml": `version: 2
sources:
  - name: raw
    database: ANALYTICS
    schema: RAW
    loaded_at_field: _loaded_at
    freshness:
      warn_after: {count: 12, period: hour}
      error_after: {count: 24, period: hour}
    tables:
      - name: orders
        description: Raw orders from the shop backend.
models:
  - name: stg_orders
    description: Cleaned orders, one row per order.
    columns:
      - name: order_id
        description: Primary key.
        data_tests: [unique, not_null]
      - name: customer_id
        description: FK to customers.
        data_tests: [not_null]
  - name: fct_orders
    description: Order fact, one row per order, owned by analytics.
    config:
      contract:
        enforced: true
    columns:
      - name: order_id
        description: Primary key.
        data_type: bigint
        data_tests: [unique, not_null]
      - name: customer_id
        description: FK to customers.
        data_type: bigint
        data_tests: [not_null]
      - name: total
        description: Order total in INR.
        data_type: numeric(12, 2)
`,
  "tests/assert_total_non_negative.sql":
    "select order_id from {{ ref('fct_orders') }} where total < 0\n",
  "snapshots/customers_snapshot.sql":
    "{% snapshot customers_snapshot %}\n" +
    "{{ config(target_schema='snapshots', unique_key='customer_id', strategy='timestamp', updated_at='updated_at') }}\n" +
    "select customer_id, tier, updated_at from {{ source('raw', 'orders') }}\n{% endsnapshot %}\n"
};

const BAD = {
  "models/staging/stg_orders.sql":
    "select * from PROD_DB.RAW.ORDERS\n",
  "models/marts/fct_orders.sql":
    "{{ config(materialized='incremental') }}\n" +
    "select order_id, customer_id, total from {{ ref('stg_orders') }}\n" +
    "join {{ ref('dim_missing') }} using (customer_id)\n",
  "models/marts/fct_returns.sql":
    "select return_id, order_id from {{ source('raw', 'returns') }}\n",
  "models/schema.yml": `version: 2
sources:
  - name: raw
    tables:
      - name: orders
models:
  - name: fct_orders
    columns:
      - name: order_id
      - name: total
        description: Order total.
`,
  "snapshots/customers_snapshot.sql":
    "{% snapshot customers_snapshot %}\n{{ config(target_schema='snapshots') }}\n" +
    "select customer_id, tier from {{ ref('stg_orders') }}\n{% endsnapshot %}\n"
};

function rulesOf(result) {
  return result.findings.map((f) => f.rule);
}

test("good project: high score, no critical/major findings", () => {
  const r = auditProject(GOOD);
  assert.ok(r.score >= 90, "score " + r.score + " findings " + JSON.stringify(r.findings, null, 1));
  assert.equal(r.summary.critical, 0);
  assert.equal(r.summary.major, 0);
  assert.equal(r.summary.models, 2);
  assert.equal(r.summary.marts, 1);
  assert.ok(r.summary.genericTests >= 5);
  assert.equal(r.summary.singularTests, 1);
  // Deductions math is stated and consistent.
  const sum = r.deductions.reduce((s, d) => s + d.points, 0);
  assert.equal(r.totalDeducted, sum);
  assert.equal(r.score, Math.max(0, 100 - sum));
});

test("bad project: every seeded rule fires with a fix", () => {
  const r = auditProject(BAD);
  const rules = rulesOf(r);
  for (const expected of [
    "no-tests-at-all", "incremental-no-unique-key", "snapshot-no-strategy",
    "ref-missing-model", "source-not-declared", "model-no-schema-entry",
    "id-missing-tests", "source-no-freshness", "hardcoded-relation",
    "mart-no-description", "select-star", "no-data-contract",
    "column-undocumented"
  ]) {
    assert.ok(rules.includes(expected), "missing rule " + expected + " in " + rules.join(","));
  }
  assert.ok(r.score < 40, "score " + r.score);
  assert.equal(r.grade, "F");
  for (const f of r.findings) {
    assert.ok(f.fix && f.fix.path && f.fix.content, "finding without fix: " + f.rule);
    assert.ok(["critical", "major", "minor"].includes(f.severity));
    assert.ok(f.message.length > 10);
  }
  // Findings sorted critical first.
  assert.equal(r.findings[0].severity, "critical");
  // Fixes are honest: TODO placeholders, not invented docs.
  const schemaFix = r.findings.find((f) => f.rule === "model-no-schema-entry").fix;
  assert.match(schemaFix.content, /TODO: describe/);
  const idFix = r.findings.find((f) => f.rule === "id-missing-tests").fix;
  assert.match(idFix.content, /data_tests: \[unique, not_null\]/);
});

test("generateFixFiles merges fragments and zips via DeExport", () => {
  const r = auditProject(BAD);
  const files = generateFixFiles(r.findings);
  assert.ok(files["models/_audit_fixes.yml"].includes("version: 2"));
  assert.ok(files["models/_audit_fixes.yml"].includes("- name: stg_orders"));
  assert.ok(files["models/_audit_fixes_sources.yml"].includes("- name: raw"));
  assert.ok(files["AUDIT_FIXES.md"].includes("MERGED"));
  assert.ok(files["models/dim_missing.sql"].includes("TODO"));
  assert.ok(Object.keys(files).some((p) => p.startsWith("tests/assert_")));
  const zip = DeExport.zipStore(files);
  assert.ok(zip instanceof Uint8Array && zip.length > 100);
  assert.equal(zip[0], 0x50); // 'P' of PK zip signature
  assert.throws(() => generateFixFiles("nope"), /findings array/);
});

test("bundle paste: --- path --- headers parsed and audited", () => {
  const bundle = [
    "--- models/stg_orders.sql ---",
    "select order_id from {{ source('raw', 'orders') }}",
    "--- models/schema.yml ---",
    "version: 2",
    "models:",
    "  - name: stg_orders",
    "    description: Orders staging.",
    "    columns:",
    "      - name: order_id",
    "        description: PK.",
    "        data_tests: [unique, not_null]",
    ""
  ].join("\n");
  const parsed = parseBundle(bundle);
  assert.equal(parsed.kind, "bundle");
  assert.deepEqual(Object.keys(parsed.files).sort(),
    ["models/schema.yml", "models/stg_orders.sql"]);
  const r = auditProject(bundle);
  assert.ok(rulesOf(r).includes("source-not-declared"));
  assert.ok(!rulesOf(r).includes("id-missing-tests"));
  assert.throws(() => parseBundle(bundle + "\n--- models/stg_orders.sql ---\nselect 1\n"),
    /Duplicate file/);
});

test("manifest.json input: nodes, sources, test attachment", () => {
  const manifest = {
    metadata: { dbt_schema_version: "https://schemas.getdbt.com/dbt/manifest/v12.json" },
    nodes: {
      "model.shop.stg_orders": {
        resource_type: "model", name: "stg_orders",
        original_file_path: "models/staging/stg_orders.sql",
        patch_path: "shop://models/schema.yml",
        description: "Cleaned orders.",
        config: { materialized: "view" },
        raw_code: "select order_id from {{ source('raw', 'orders') }}",
        columns: { order_id: { name: "order_id", description: "PK.", data_type: "bigint" } }
      },
      "model.shop.fct_orders": {
        resource_type: "model", name: "fct_orders",
        original_file_path: "models/marts/fct_orders.sql",
        description: "",
        config: { materialized: "incremental" },
        raw_code: "select * from {{ ref('stg_orders') }}",
        columns: {}
      },
      "test.shop.unique_stg_orders_order_id.abc": {
        resource_type: "test", name: "unique_stg_orders_order_id",
        column_name: "order_id",
        test_metadata: { name: "unique", kwargs: { column_name: "order_id" } },
        depends_on: { nodes: ["model.shop.stg_orders"] }
      },
      "test.shop.not_null_stg_orders_order_id.def": {
        resource_type: "test", name: "not_null_stg_orders_order_id",
        column_name: "order_id",
        test_metadata: { name: "not_null", kwargs: { column_name: "order_id" } },
        depends_on: { nodes: ["model.shop.stg_orders"] }
      }
    },
    sources: {
      "source.shop.raw.orders": {
        resource_type: "source", source_name: "raw", name: "orders",
        path: "models/sources.yml", freshness: null, loaded_at_field: null
      }
    }
  };
  const r = auditProject(JSON.stringify(manifest));
  assert.equal(r.kind, "manifest");
  const rules = rulesOf(r);
  assert.ok(rules.includes("incremental-no-unique-key"));
  assert.ok(rules.includes("select-star"));
  assert.ok(rules.includes("source-no-freshness"));
  assert.ok(rules.includes("no-data-contract"));
  assert.ok(!rules.includes("no-tests-at-all"));
  // unique+not_null from test nodes satisfy the id rule for stg_orders.
  assert.ok(!r.findings.some((f) => f.rule === "id-missing-tests" && f.message.includes("stg_orders")));
  // Object form also accepted.
  assert.equal(auditProject(manifest).score, r.score);
});

test("single schema.yml and single model SQL pastes", () => {
  const yml = "version: 2\nmodels:\n  - name: fct_sales\n    columns:\n      - name: sale_id\n";
  const parsed = parseBundle(yml);
  assert.equal(parsed.kind, "single-schema-yml");
  const r = auditProject(yml);
  assert.ok(rulesOf(r).includes("id-missing-tests"));

  const sql = "select order_id, total from {{ ref('stg_orders') }}";
  assert.equal(parseBundle(sql).kind, "single-model-sql");
  assert.ok(rulesOf(auditProject(sql)).includes("ref-missing-model"));
});

test("garbage is loud, never a plausible empty audit", () => {
  assert.throws(() => auditProject(""), /empty/);
  assert.throws(() => auditProject("hello world, no dbt here"), /Could not recognise/);
  assert.throws(() => auditProject("{}"), /not a dbt manifest/);
  assert.throws(() => auditProject("{not json"), /not valid JSON/);
  assert.throws(() => auditProject({}), /no files/);
  assert.throws(() => auditProject({ "README.md": "# hi" }), /No dbt models/);
  assert.throws(() => auditProject(42), /needs a/);
  assert.throws(
    () => auditProject({ "models/schema.yml": "version: 2\nmodels:\n\t- name: x\n" }),
    /tab indentation/);
});

test("hardcoded relation detection excludes CTEs and table functions", () => {
  const files = {
    "models/m.sql":
      "with orders as (select order_id from {{ ref('stg_orders') }})\n" +
      "select o.order_id from orders o join unnest(o.tags) as tag\n",
    "models/stg_orders.sql": "select order_id from {{ source('raw', 'orders') }}\n",
    "models/schema.yml": `version: 2
sources:
  - name: raw
    loaded_at_field: _loaded_at
    freshness: {warn_after: {count: 1, period: hour}, error_after: {count: 2, period: hour}}
    tables: [{name: orders}]
models:
  - name: stg_orders
    description: Staging.
    columns:
      - name: order_id
        description: PK.
        data_tests: [unique, not_null]
  - name: m
    description: Model.
    columns:
      - name: order_id
        description: PK.
        data_tests: [unique, not_null]
`
  };
  const r = auditProject(files);
  assert.ok(!rulesOf(r).includes("hardcoded-relation"),
    JSON.stringify(r.findings, null, 1));
});

test("companion tools: per-finding ids from the 44, roll-up, score intact", () => {
  const links = require("../assets/js/de-blog-links.js");
  const ported = new Set(Object.keys(links.LINKS));
  assert.equal(ported.size, 44);
  const r = auditProject(BAD);
  // Score/grade contract unchanged by the additive fields.
  const sum = r.deductions.reduce((a, d) => a + d.points, 0);
  assert.equal(r.score, Math.max(0, 100 - sum));
  assert.ok(r.grade);
  for (const f of r.findings) {
    assert.ok(Array.isArray(f.companionTools) && f.companionTools.length >= 1,
      `${f.rule} recommends a companion tool`);
    for (const c of f.companionTools) {
      assert.ok(ported.has(c.id), `${f.rule} companion ${c.id} is one of the 44`);
      assert.ok(c.why && c.why.length > 20, `${c.id} why stated`);
    }
  }
  const byRule = {};
  for (const f of r.findings) (byRule[f.rule] ||= []).push(f);
  const idsFor = rule => new Set((byRule[rule] || [])
    .flatMap(f => f.companionTools.map(c => c.id)));
  assert.ok(idsFor("select-star").has("sql-anti-pattern-linter"));
  assert.ok(idsFor("select-star").has("snowflake-credit-cost"));
  assert.ok(idsFor("select-star").has("snowflake-auto-suspend"));
  assert.ok(idsFor("source-no-freshness").has("pipeline-sla-freshness-deadline"));
  assert.ok(idsFor("source-no-freshness").has("anomaly-threshold-calculator"));
  assert.ok(idsFor("hardcoded-relation").has("openlineage-event-generator"));
  assert.ok(idsFor("hardcoded-relation").has("access-matrix-auditor"));
  assert.equal(byRule["source-no-freshness"][0].chainId, "airflow-pipeline");
  assert.equal(byRule["select-star"][0].chainId, "sql-quality");
  // Roll-up: deduped, counts match findings, rules listed.
  const rollIds = r.companionTools.map(c => c.id);
  assert.equal(new Set(rollIds).size, rollIds.length, "roll-up deduped");
  for (const c of r.companionTools) {
    assert.ok(ported.has(c.id));
    assert.equal(c.findings,
      r.findings.filter(f => f.companionTools.some(x => x.id === c.id)).length);
    assert.ok(c.rules.length >= 1);
  }
  // Every rule in the map points only at the 44 / known chains.
  for (const [rule, spec] of Object.entries(DeAudit.COMPANION_TOOLS)) {
    assert.ok(DeAudit.RULES[rule], `${rule} is a real rule`);
    for (const [id] of spec.tools) assert.ok(ported.has(id), `${rule} -> ${id}`);
  }
});

test("companion tools: PII-looking columns escalate to access review", () => {
  const r = auditProject({
    "models/marts/fct_people.sql":
      "select person_id, email, salary from {{ ref('stg_people') }}\n",
    "models/schema.yml": `version: 2
models:
  - name: fct_people
    description: People fact.
    columns:
      - name: person_id
        description: PK.
        data_tests: [unique, not_null]
      - name: email
`
  });
  const undoc = r.findings.filter(f => f.rule === "column-undocumented");
  assert.ok(undoc.length >= 1);
  const ids = new Set(undoc.flatMap(f => f.companionTools.map(c => c.id)));
  assert.ok(ids.has("access-matrix-auditor"), "PII -> access audit");
  assert.ok(ids.has("cidr-network-policy-generator"), "PII -> network policy");
});
