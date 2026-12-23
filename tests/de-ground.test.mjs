import { test } from "node:test";
import assert from "node:assert";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const G = require("../assets/js/de-ground.js");
const P = require("../assets/js/de-prompt.js");

const ORDERS_DDL = `CREATE TABLE raw.orders (
  order_id NUMBER PRIMARY KEY,
  customer_id NUMBER,
  region VARCHAR,
  status VARCHAR,
  total_amount NUMERIC(10,2),
  placed_at TIMESTAMP,
  updated_at TIMESTAMP
);`;

test("orders DDL + daily revenue prompt -> real columns, no placeholders", () => {
  const ctx = G.parseContext(ORDERS_DDL);
  assert.ok(ctx.tables["raw.orders"]);
  assert.deepEqual(ctx.tables["raw.orders"].pk, ["order_id"]);
  assert.equal(ctx.tables["raw.orders"].columns.length, 7);

  const intent = P.parseIntent(
    "daily revenue by region from orders, exclude cancelled, incremental");
  const grounded = G.groundIntent(intent, ctx);
  assert.equal(grounded.metrics[0].column, "total_amount");
  assert.equal(grounded.metrics[0].known, true);
  assert.equal(grounded.timeColumn, "placed_at");
  assert.equal(grounded.incremental.uniqueKey, "order_id");
  assert.equal(grounded.incremental.watermarkColumn, "placed_at");
  assert.equal(grounded.grounding.table, "raw.orders");
  assert.ok(grounded.grounding.replacements.length >= 3);
  // Placeholder TODOs resolved, replacements stated in assumptions.
  assert.ok(!grounded.todos.some((t) => /placeholder/.test(t)),
    JSON.stringify(grounded.todos));
  assert.ok(grounded.assumptions.some((a) => /total_amount/.test(a)));

  const bundle = P.generateAll(grounded);
  assert.match(bundle.dbtModel.code, /sum\(total_amount\) as total_revenue/);
  assert.match(bundle.dbtModel.code, /date_trunc\('day', placed_at\)/);
  assert.match(bundle.dbtModel.code, /unique_key='order_id'/);
  assert.ok(!/unique_key='unique_key_column'|'revenue' is a placeholder/.test(
    bundle.dbtModel.code));

  // Original intent untouched.
  assert.equal(intent.metrics[0].column, "revenue");
});

test("schema.yml source: pk from unique+not_null, source grounded", () => {
  const ctx = G.parseContext(`version: 2
sources:
  - name: raw
    schema: raw
    tables:
      - name: orders
        columns:
          - name: order_id
            data_type: number
            tests: [unique, not_null]
          - name: gross_revenue
            data_type: numeric
          - name: created_at
            data_type: timestamp
          - name: region
            data_type: varchar
          - name: status
            data_type: varchar
models:
  - name: stg_orders
    columns:
      - name: order_id
      - name: gross_revenue
`);
  assert.deepEqual(ctx.tables["raw.orders"].pk, ["order_id"]);
  assert.equal(ctx.models[0].name, "stg_orders");
  assert.equal(ctx.conventions.namingPrefixes.stg, 1);

  const grounded = G.groundIntent(P.parseIntent(
    "daily revenue by region from orders, incremental"), ctx);
  assert.equal(grounded.metrics[0].column, "gross_revenue");
  assert.equal(grounded.timeColumn, "created_at");
  assert.equal(grounded.incremental.uniqueKey, "order_id");
  assert.equal(grounded.source.sourceName, "raw");
});

test("manifest.json: models, sources, materializations, test-node pk", () => {
  const manifest = {
    metadata: { dbt_version: "1.8.0" },
    nodes: {
      "model.shop.stg_orders": {
        resource_type: "model", name: "stg_orders", schema: "staging",
        config: { materialized: "view", schema: "staging" },
        columns: { order_id: { data_type: "NUMBER" },
          total_amount: { data_type: "NUMERIC" } },
        depends_on: { nodes: ["source.shop.raw.orders"] }
      },
      "model.shop.fct_orders": {
        resource_type: "model", name: "fct_orders", schema: "marts",
        config: { materialized: "incremental", schema: "marts" },
        columns: { order_id: { data_type: "NUMBER" } },
        depends_on: { nodes: ["model.shop.stg_orders"] }
      },
      "test.shop.unique_stg_orders_order_id": {
        resource_type: "test", name: "unique_stg_orders_order_id",
        column_name: "order_id", test_metadata: { name: "unique" },
        depends_on: { nodes: ["model.shop.stg_orders"] }
      },
      "test.shop.not_null_stg_orders_order_id": {
        resource_type: "test", name: "not_null_stg_orders_order_id",
        column_name: "order_id", test_metadata: { name: "not_null" },
        depends_on: { nodes: ["model.shop.stg_orders"] }
      }
    },
    sources: {
      "source.shop.raw.orders": {
        source_name: "raw", name: "orders", identifier: "orders",
        schema: "raw", database: "prod",
        columns: { order_id: { data_type: "NUMBER" },
          placed_at: { data_type: "TIMESTAMP" } }
      }
    }
  };
  const ctx = G.parseContext(JSON.stringify(manifest));
  assert.equal(ctx.models.length, 2);
  assert.deepEqual(ctx.tables["stg_orders"].pk, ["order_id"]);
  assert.ok(ctx.tables["raw.orders"]);
  assert.equal(ctx.conventions.namingPrefixes.fct, 1);
  assert.equal(ctx.conventions.namingPrefixes.stg, 1);
  assert.ok(ctx.conventions.schemas.includes("marts"));
  assert.ok(ctx.conventions.schemas.includes("raw"));
});

test("dbt_project.yml conventions + applyConventions renames/materializes", () => {
  const bundle = `--- dbt_project.yml ---
name: shop
profile: shop
models:
  shop:
    staging:
      +materialized: view
      +schema: staging
    marts:
      +materialized: table
      +schema: marts
--- models/schema.yml ---
version: 2
models:
  - name: fct_orders
    columns:
      - name: order_id
  - name: fct_payments
    columns:
      - name: payment_id
  - name: stg_orders
    columns:
      - name: order_id
`;
  const ctx = G.parseContext(bundle);
  assert.equal(ctx.conventions.projectName, "shop");
  assert.equal(ctx.conventions.materializations.marts, "table");
  assert.equal(ctx.conventions.materializations.staging, "view");
  assert.equal(ctx.conventions.targetPrefix, "fct");
  assert.ok(ctx.conventions.schemas.includes("marts"));

  const artifacts = P.generateAll(
    "daily revenue by region from orders");
  assert.equal(artifacts.intent.target.name, "agg_order_day");
  const applied = G.applyConventions(artifacts, ctx);
  assert.equal(applied.intent.target.name, "fct_order_day");
  assert.match(applied.dbtSchemaYml.code, /name: fct_order_day/);
  assert.ok(!/\bagg_order_day\b/.test(applied.airflowDag.code));
  assert.ok(applied.conventionsApplied.some((a) => /fct_order_day/.test(a)));
  // Input bundle not mutated.
  assert.equal(artifacts.intent.target.name, "agg_order_day");
});

test("applyConventions never downgrades incremental", () => {
  const ctx = G.parseContext(`name: shop
profile: shop
models:
  shop:
    +materialized: table
`);
  assert.equal(ctx.conventions.defaultMaterialization, "table");
  const artifacts = P.generateAll(
    "daily revenue by region from orders, incremental");
  const applied = G.applyConventions(artifacts, ctx.conventions);
  assert.match(applied.dbtModel.code, /materialized='incremental'/);
  assert.ok(applied.conventionsApplied.some((a) => /Kept materialized/.test(a)));
});

test("unmatched placeholder stays TODO, never invented", () => {
  const ctx = G.parseContext(
    "CREATE TABLE raw.events (event_id NUMBER PRIMARY KEY, payload VARCHAR)");
  const grounded = G.groundIntent(P.parseIntent(
    "daily revenue by region from events, incremental"), ctx);
  assert.equal(grounded.metrics[0].known, false);
  assert.ok(grounded.todos.some((t) => /revenue.*placeholder/.test(t)));
  assert.ok(grounded.grounding.unmatched.length >= 1);
  assert.equal(grounded.incremental.uniqueKey, "event_id");
});

test("unknown source is loud in grounding, garbage context throws", () => {
  const ctx = G.parseContext(ORDERS_DDL);
  const grounded = G.groundIntent(
    P.parseIntent("daily revenue from payments"), ctx);
  assert.equal(grounded.grounding.table, null);
  assert.ok(grounded.todos.some((t) => /not in the pasted context/.test(t)));

  assert.throws(() => G.parseContext(""), /Empty context/);
  assert.throws(() => G.parseContext("hello world, no schema here"),
    /Could not recognise/);
  assert.throws(() => G.groundIntent(null, ctx), /intent object/);
});

test("dimension/filter variants ground to real columns", () => {
  const ctx = G.parseContext(`CREATE TABLE raw.orders (
    order_id NUMBER PRIMARY KEY, region_name VARCHAR,
    order_status VARCHAR, total_amount NUMERIC, placed_at TIMESTAMP)`);
  const grounded = G.groundIntent(P.parseIntent(
    "daily revenue by region from orders, exclude cancelled"), ctx);
  assert.equal(grounded.dimensions[0].name, "region_name");
  assert.deepEqual(grounded.grain.columns, ["region_name"]);
  assert.equal(grounded.filters[0].column, "order_status");
});
