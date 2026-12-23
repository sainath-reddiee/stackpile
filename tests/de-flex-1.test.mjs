import { test } from "node:test";
import assert from "node:assert";
import fs from "node:fs";

function load(id) {
  const src = fs.readFileSync(new URL(`../assets/tools/data-engineering/${id}.js`, import.meta.url), "utf8");
  let tool;
  const fn = new Function("__lazyFill", "$", src + "\nreturn null;");
  fn((name, obj) => { tool = obj; }, () => null);
  return tool;
}
const sf = load("snowflake-merge"), scd = load("scd2-merge"),
      pii = load("pii-classifier"), soda = load("soda-gen");

test("snowflake-merge: DDL + English staging/key note", () => {
  const out = sf.run(`CREATE TABLE analytics.orders (
    order_id NUMBER PRIMARY KEY,
    customer_id NUMBER NOT NULL,
    total NUMBER(12,2),
    placed_on DATE
  );
  Staging is stg_orders, merge on order_id`);
  assert.match(out, /^-- Detected: CREATE TABLE analytics\.orders \(4 columns\)/);
  assert.match(out, /key order_id from your note/);
  assert.match(out, /staging stg_orders from your note/);
  assert.match(out, /MERGE INTO analytics\.orders/i);
});

test("snowflake-merge: DDL only, PK + assumed staging stated", () => {
  const out = sf.run("CREATE TABLE orders (order_id NUMBER PRIMARY KEY, total NUMBER(12,2))");
  assert.match(out, /from PRIMARY KEY/);
  assert.match(out, /assumed staging stg_orders \(verify\)/);
});

test("snowflake-merge: ambiguous key fails loudly with candidates", () => {
  assert.throws(
    () => sf.run("CREATE TABLE orders (order_id NUMBER, customer_id NUMBER, total NUMBER)"),
    /several key candidates: order_id, customer_id/);
});

test("scd2-merge: DDL dim table", () => {
  const out = scd.run(`CREATE TABLE dim_customer (
    customer_id NUMBER PRIMARY KEY, name VARCHAR, city VARCHAR, tier VARCHAR,
    effective_from DATE, effective_to DATE, is_current BOOLEAN)`);
  assert.match(out, /^-- Detected: CREATE TABLE dim_customer/);
  assert.match(out, /assumed source src_customer \(verify\)/);
  assert.ok(!/tracked.*effective_from/.test(out.split("\n")[0]));
});

test("pii-classifier: DDL paste", () => {
  const out = pii.run(`CREATE TABLE customers (
    customer_id NUMBER, email VARCHAR, date_of_birth DATE, total NUMBER(10,2))`);
  assert.match(out, /^Detected: CREATE TABLE customers \(4 columns\)/);
  assert.match(out, /email: (RESTRICTED|CONFIDENTIAL)/);
});

test("soda-gen: dbt schema.yml tests map to checks", () => {
  const out = soda.run(`version: 2
models:
  - name: orders
    columns:
      - name: order_id
        data_type: bigint
        data_tests:
          - unique
          - not_null
      - name: status
        data_tests:
          - accepted_values:
              values: ['pending', 'paid', 'shipped']
      - name: customer_id
        data_tests:
          - relationships:
              to: ref('customers')
              field: customer_id`);
  assert.match(out, /^# Detected: dbt schema\.yml/);
  assert.match(out, /checks for orders:/);
  assert.match(out, /duplicate_count\(order_id\)/);
  assert.match(out, /missing_count\(order_id\) = 0/);
  assert.match(out, /invalid_count\(status\)/);
  assert.match(out, /pending/);
  assert.match(out, /must exist in customers \(customer_id\)/);
});

test("soda-gen: DDL and CSV header", () => {
  const ddl = soda.run("CREATE TABLE orders (order_id NUMBER PRIMARY KEY, total NUMBER(12,2) NOT NULL, placed_on DATE)");
  assert.match(ddl, /^# Detected: CREATE TABLE DDL/);
  assert.match(ddl, /duplicate_count\(order_id\)/);
  const csv = soda.run("order_id,customer_id,total,placed_on\n1,10,99.50,2026-12-01\n2,11,10.00,2026-12-02");
  assert.match(csv, /^# Detected: CSV header \(4 columns/);
  assert.match(csv, /checks for my_table:/);
});

test("native DSL unchanged, no Detected line", () => {
  assert.ok(!sf.run("orders | stg_orders | order_id | order_id, customer_id, total, placed_on").includes("Detected:"));
  assert.ok(!scd.run("dim_customer | customer_id | name, city, tier | src_customer").includes("Detected:"));
  assert.ok(!pii.run("order_id, customer_email, total").includes("Detected:"));
  assert.ok(!soda.run("orders: order_id, customer_id, total, placed_on").includes("Detected:"));
});
