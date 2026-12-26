/* DE accelerator: dbt-lineage + sql-lineage exact edge-set tests, 22 Dec 2026.
   Run: node --test tests/de-acc-lineage.test.mjs */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");
const els = {};
const el = (id) => (els[id] ??= { id, value: "" });
const tools = {};
const ctx = { console, __lazyFill: (id, obj) => { tools[id] = obj; } };
ctx.window = ctx; ctx.globalThis = ctx; ctx.$ = el;
vm.createContext(ctx);
for (const f of ["dbt-lineage", "sql-lineage"])
  vm.runInContext(read("assets/tools/data-engineering/" + f + ".js"), ctx, { filename: f });

/* Exact edge set from the report's edge section (before EXECUTION/BUILD ORDER). */
function edges(report) {
  const head = report.split(/\n(?:EXECUTION ORDER|BUILD ORDER)/)[0];
  return [...head.matchAll(/^ {2}(.+?) → (.+)$/gm)].map(m => m[1] + " -> " + m[2]).sort();
}
const sql = (s) => tools["sql-lineage"].run(s);
const dbt = (s, sel = "") => { el("dbtLinSel").value = sel; return tools["dbt-lineage"].run(s); };

/* ---------- sql-lineage: statement targets ---------- */
test("sql: MERGE USING table (audit gap) + insert/update column mapping", () => {
  const o = sql("MERGE INTO dim_customer t USING stg_customer s ON t.id=s.id " +
    "WHEN MATCHED THEN UPDATE SET t.name = s.name " +
    "WHEN NOT MATCHED THEN INSERT (id, name) VALUES (s.id, s.name);");
  assert.deepEqual(edges(o), ["stg_customer -> dim_customer"]);
  assert.match(o, /name {2}← {2}stg_customer\.name/);
  assert.match(o, /id {2}← {2}stg_customer\.id/);
});
test("sql: MERGE USING subquery with join", () => {
  const o = sql("MERGE INTO dim t USING (SELECT a.id, b.name FROM stg_a a JOIN stg_b b ON a.id=b.id) s " +
    "ON t.id=s.id WHEN MATCHED THEN UPDATE SET t.name = s.name;");
  assert.deepEqual(edges(o), ["stg_a -> dim", "stg_b -> dim"]);
});
test("sql: UPDATE..FROM and DELETE..USING", () => {
  const o = sql("UPDATE fct_orders f SET total = s.total FROM stg_orders s JOIN raw_tax t ON t.id=s.tax_id WHERE f.id=s.id;" +
    "DELETE FROM fct_returns r USING stg_deletes d WHERE r.id=d.id;");
  assert.deepEqual(edges(o), ["raw_tax -> fct_orders", "stg_deletes -> fct_returns", "stg_orders -> fct_orders"]);
  assert.match(o, /total {2}← {2}stg_orders\.total/);
});
test("sql: INSERT..SELECT with UNION branches + insert column list", () => {
  const o = sql("INSERT INTO fct (order_id, amt) SELECT id, total FROM a UNION ALL SELECT id, total FROM b;");
  assert.deepEqual(edges(o), ["a -> fct", "b -> fct"]);
  assert.match(o, /order_id {2}← {2}a\.id, b\.id/);
  assert.match(o, /amt {2}← {2}a\.total, b\.total/);
});
test("sql: CTAS + VIEW + temp table chain, execution order", () => {
  const o = sql("CREATE TEMP TABLE tmp_x AS SELECT id FROM raw_a;" +
    "CREATE OR REPLACE VIEW v_b AS SELECT id FROM raw_b;" +
    "CREATE TABLE fct AS SELECT t.id, v.id AS vid FROM tmp_x t JOIN v_b v ON t.id=v.id;");
  assert.deepEqual(edges(o), ["raw_a -> tmp_x", "raw_b -> v_b", "tmp_x -> fct", "v_b -> fct"]);
  assert.match(o, /EXECUTION ORDER \(safe build sequence\)\n {2}raw_a → raw_b → tmp_x → v_b → fct/);
});
test("sql: CTE chain — table edges exact, column resolves through CTE, no phantom cols", () => {
  const o = sql("CREATE TABLE mart AS WITH x AS (SELECT o.total AS amt, o.id FROM raw_orders o), " +
    "y AS (SELECT x.amt, x.id, b.region FROM x JOIN raw_b b ON x.id=b.id) " +
    "SELECT y.amt*2 AS double_amt, y.id, y.region FROM y;");
  assert.deepEqual(edges(o), ["raw_b -> mart", "raw_orders -> mart"]);
  assert.match(o, /double_amt {2}← {2}raw_orders\.total/);
  assert.match(o, /region {2}← {2}raw_b\.region/);
  assert.doesNotMatch(o, /^ {4}amt {2}←/m);
});
test("sql: subquery in FROM — column resolves, not ?", () => {
  const o = sql("CREATE TABLE t AS SELECT s.id, b.name FROM (SELECT id FROM raw_a) s JOIN raw_b b ON s.id=b.id;");
  assert.deepEqual(edges(o), ["raw_a -> t", "raw_b -> t"]);
  assert.match(o, /id {2}← {2}raw_a\.id/);
});
test("sql: comma join + lateral", () => {
  const o = sql("CREATE TABLE t AS SELECT * FROM raw_a, raw_b WHERE raw_a.id=raw_b.id;" +
    "CREATE TABLE u AS SELECT * FROM raw_a a, LATERAL (SELECT * FROM raw_c c WHERE c.id=a.id) x;");
  assert.deepEqual(edges(o), ["raw_a -> t", "raw_a -> u", "raw_b -> t", "raw_c -> u"]);
});
test("sql: quoted + schema-qualified (Snowflake/BigQuery/Postgres), no schema stripping", () => {
  const o = sql('CREATE TABLE analytics."Fct Orders" AS SELECT o.id, c.email FROM raw."Orders" o ' +
    "JOIN `proj.raw.customers` c ON o.cid=c.id JOIN [mart].[regions] r ON o.rid=r.id;");
  assert.deepEqual(edges(o), [
    'proj.raw.customers -> analytics."Fct Orders"',
    'raw.Orders -> analytics."Fct Orders"',
    'mart.regions -> analytics."Fct Orders"',
  ].sort());
  const o2 = sql("CREATE TABLE a AS SELECT * FROM raw.orders o JOIN mart.orders m ON o.id=m.id;");
  assert.deepEqual(edges(o2), ["mart.orders -> a", "raw.orders -> a"]);
});
test("sql: comments/strings/jinja-comments invent no edges", () => {
  const o = sql("CREATE TABLE t AS SELECT id, 'from fake_table' AS note, '{{ ref('ghost') }}' AS x " +
    "FROM raw_a -- join ghost_table {{ ref('phantom') }}\n/* FROM phantom */ WHERE y='join specter';");
  assert.deepEqual(edges(o), ["raw_a -> t"]);
});
test("sql: dbt ref/source incl package + versioned, config ignored", () => {
  const o = sql("{{ config(materialized='table') }} SELECT a.id, c.email FROM {{ ref('stg_orders') }} a " +
    "JOIN {{ source('raw','customers') }} c ON a.cid=c.id " +
    "JOIN {{ ref('my_pkg','dim_customer', version=2) }} d ON a.cid=d.id " +
    "JOIN {{ ref(\"stg_items\", v=1) }} i ON a.id=i.oid");
  assert.deepEqual(edges(o), [
    "my_pkg.dim_customer -> (this model)",
    "raw.customers -> (this model)",
    "stg_items -> (this model)",
    "stg_orders -> (this model)",
  ]);
  assert.match(o, /raw\.customers \(dbt source\)/);
});
test("sql: cycle loud with members; self-reference loud", () => {
  const o = sql("CREATE TABLE a AS SELECT * FROM b; CREATE TABLE b AS SELECT * FROM a;");
  assert.deepEqual(edges(o), ["a -> b", "b -> a"]);
  assert.match(o, /⚠ CYCLE: a, b/);
  const o2 = sql("INSERT INTO fct SELECT * FROM fct WHERE dt='2026-01-01';");
  assert.deepEqual(edges(o2), ["fct -> fct"]);
  assert.match(o2, /Self-reference: fct/);
});
test("sql: orphan sources listed; Mermaid + DOT present; star noted", () => {
  const o = sql("CREATE TABLE mart AS SELECT * FROM stg_orders;");
  assert.match(o, /EXTERNAL \/ ORPHAN SOURCES[\s\S]*stg_orders/);
  assert.match(o, /SELECT \* — columns unknown/);
  assert.match(o, /flowchart LR/);
  assert.match(o, /"stg_orders" -> "mart";/);
});
test("sql: sample pipeline exact edges + column lineage + PII", () => {
  const o = sql(tools["sql-lineage"].extras.match(/<textarea id="linIn"[^>]*>([\s\S]*?)<\/textarea>/)[1]);
  assert.deepEqual(edges(o), [
    "fct_orders -> mart_customer_value",
    "raw_customers -> stg_customers",
    "raw_customers -> stg_orders",
    "raw_orders -> stg_orders",
    "stg_customers -> mart_customer_value",
    "stg_orders -> fct_orders",
  ]);
  assert.match(o, /customer_email {2}← {2}raw_customers\.email/);
  assert.match(o, /lifetime_value {2}← {2}fct_orders\.total/);
  assert.match(o, /PII TRACE[\s\S]*customer_email/);
});
test("sql: garbage fails loudly", () => {
  assert.throws(() => sql(""), /Paste pipeline SQL/);
  assert.throws(() => sql("GRANT SELECT ON t TO role_x;"), /No lineage-bearing/);
});

/* ---------- dbt-lineage ---------- */
test("dbt: text lines back-compatible, exact edges + build order", () => {
  const o = dbt(tools["dbt-lineage"].sample);
  assert.deepEqual(edges(o), [
    "fct_orders -> rpt_revenue",
    "raw_customers -> stg_customers",
    "raw_orders -> stg_orders",
    "stg_customers -> fct_orders",
    "stg_orders -> fct_orders",
  ]);
  assert.match(o, /BUILD ORDER[\s\S]*fct_orders → rpt_revenue/);
  assert.match(o, /ORPHAN UPSTREAMS[\s\S]*raw_orders, raw_customers|ORPHAN UPSTREAMS[\s\S]*raw_customers, raw_orders/);
});
test("dbt: multi-model SQL blocks, ref/source/package/versioned, no comment/string fakes", () => {
  const o = dbt([
    "-- model: stg_orders",
    "{{ config(materialized='view') }}",
    "SELECT * FROM {{ source('raw','orders') }} -- {{ ref('ghost') }}",
    "-- model: stg_customers",
    "SELECT '{{ ref('phantom') }}' AS x, * FROM {{ source('raw','customers') }}",
    "-- fct_orders.sql",
    "SELECT * FROM {{ ref('stg_orders') }} o JOIN {{ ref('stg_customers') }} c ON o.cid=c.id",
    "JOIN {{ ref('my_pkg','dim_date', version=2) }} d ON o.dt=d.dt",
  ].join("\n"));
  assert.deepEqual(edges(o), [
    "my_pkg.dim_date_v2 -> fct_orders",
    "raw.customers -> stg_customers",
    "raw.orders -> stg_orders",
    "stg_customers -> fct_orders",
    "stg_orders -> fct_orders",
  ]);
  assert.match(o, /SOURCES: raw\.orders, raw\.customers/);
  assert.doesNotMatch(o, /ghost|phantom/);
});
test("dbt: case duplicates merge; dup lines merge", () => {
  const o = dbt("FCT: stg_a\nfct: stg_b, stg_a\nstg_a:\nstg_b:");
  assert.deepEqual(edges(o), ["stg_a -> FCT", "stg_b -> FCT"]);
  assert.match(o, /Models: 3/);
});
test("dbt: selection +model / model+ / @model / depth", () => {
  const g = "stg_a: raw_a\nstg_b: raw_b\nfct: stg_a, stg_b\nrpt: fct\nmart: rpt, stg_b\nraw_a:\nraw_b:";
  assert.match(dbt(g, "+fct"), /SELECTION '\+fct' → 5 node\(s\)[\s\S]*stg_a → stg_b → fct|SELECTION '\+fct' → 5/);
  assert.match(dbt(g, "fct+"), /SELECTION 'fct\+' → 3 node\(s\)/);
  assert.match(dbt(g, "@fct"), /SELECTION '@fct' → 7 node\(s\)/); // downstream mart pulls stg_b+raw_b
  assert.match(dbt(g, "1+fct"), /SELECTION '1\+fct' → 3 node\(s\)/);
  assert.match(dbt(g, "fct+1"), /SELECTION 'fct\+1' → 2 node\(s\)/);
  assert.throws(() => dbt(g, "+nope"), /unknown model/);
  assert.throws(() => dbt(g, "fct++"), /not understood/);
});
test("dbt: cycle + self-loop + orphan loud; Mermaid/DOT", () => {
  const o = dbt("a: b\nb: a\nc: missing_model");
  assert.match(o, /⚠ CYCLE: a, b/);
  assert.match(o, /ORPHAN UPSTREAMS[\s\S]*missing_model/);
  assert.match(o, /flowchart LR/);
  assert.match(o, /"b" -> "a";/);
  assert.match(dbt("x: x"), /self-loop/);
});
test("dbt: garbage fails loudly", () => {
  assert.throws(() => dbt(""), /Paste at least one 'model:/);
  assert.throws(() => dbt("SELECT * FROM {{ ref('stg') }}"), /No models found|without a '-- model/);
});
