import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const M = require("../assets/js/de-migrate.js");

test("oracle: NVL/DECODE/SYSDATE/DUAL/ROWNUM", () => {
  const r = M.convertDialect(
    "SELECT NVL(amount, 0), DECODE(status, 'A', 'active', 'I', 'inactive', 'unknown'), SYSDATE FROM orders WHERE ROWNUM <= 10",
    "oracle");
  assert.match(r.sql, /COALESCE\(amount, 0\)/);
  assert.match(r.sql, /CASE status WHEN 'A' THEN 'active' WHEN 'I' THEN 'inactive' ELSE 'unknown' END/);
  assert.match(r.sql, /CURRENT_TIMESTAMP\(\)/);
  assert.match(r.sql, /LIMIT 10/);
  assert.doesNotMatch(r.sql, /ROWNUM|NVL|DECODE|SYSDATE/);
  assert.ok(r.conversions.length >= 4);
});

test("oracle: FROM DUAL removed, string literal untouched", () => {
  const r = M.convertDialect("SELECT 'NVL(x) ROWNUM' AS label, 1 FROM DUAL", "oracle");
  assert.match(r.sql, /'NVL\(x\) ROWNUM' AS label, 1\s*$/);
  assert.doesNotMatch(r.sql, /DUAL/);
});

test("oracle: CONNECT BY and (+) flagged, TODO prepended, not dropped", () => {
  const r = M.convertDialect(
    "SELECT e.name FROM emp e, dept d WHERE e.dept_id = d.id (+) CONNECT BY PRIOR e.id = e.mgr_id",
    "oracle");
  assert.ok(r.flags.some(f => f.code === "connect-by"));
  assert.ok(r.flags.some(f => f.code === "outer-join-plus"));
  assert.match(r.sql, /-- TODO\(migrate\):/);
  assert.match(r.sql, /CONNECT BY/); // left in place, not silently removed
});

test("sqlserver: TOP, brackets, ISNULL, GETDATE, DATEADD unit, NOLOCK", () => {
  const r = M.convertDialect(
    "SELECT TOP 25 [order id], ISNULL(total, 0), GETDATE(), DATEADD(day, 7, placed_on) FROM [orders] WITH (NOLOCK)",
    "sqlserver");
  assert.match(r.sql, /"order id"/);
  assert.match(r.sql, /COALESCE\(total, 0\)/);
  assert.match(r.sql, /CURRENT_TIMESTAMP\(\)/);
  assert.match(r.sql, /DATEADD\(day, 7, placed_on\)/);
  assert.match(r.sql, /LIMIT 25/);
  assert.doesNotMatch(r.sql, /NOLOCK|TOP 25|\[/);
});

test("sqlserver: CONVERT and CHARINDEX/LEN", () => {
  const r = M.convertDialect("SELECT CONVERT(varchar(10), placed_on), CHARINDEX('x', name), LEN(name) FROM t", "sqlserver");
  assert.match(r.sql, /placed_on::varchar\(10\)/);
  assert.match(r.sql, /POSITION\('x' IN name\)/);
  assert.match(r.sql, /LENGTH\(name\)/);
});

test("mysql: DATE_ADD interval, 2-arg DATEDIFF, IF, LIMIT offset,count, backticks", () => {
  const r = M.convertDialect(
    "SELECT `order_id`, DATE_ADD(placed_on, INTERVAL 7 DAY), DATEDIFF(shipped_on, placed_on), IF(total > 0, 'paid', 'free'), IFNULL(note, '') FROM `orders` LIMIT 20, 10",
    "mysql");
  assert.match(r.sql, /"order_id"/);
  assert.match(r.sql, /DATEADD\(day, 7, placed_on\)/);
  assert.match(r.sql, /DATEDIFF\(day, placed_on, shipped_on\)/);
  assert.match(r.sql, /IFF\(total > 0, 'paid', 'free'\)/);
  assert.match(r.sql, /COALESCE\(note, ''\)/);
  assert.match(r.sql, /LIMIT 10 OFFSET 20/);
});

test("mysql: || flagged as OR-vs-concat ambiguity", () => {
  const r = M.convertDialect("SELECT first_name || last_name FROM t", "mysql");
  assert.ok(r.flags.some(f => f.code === "concat-or"));
});

test("teradata: SEL, TOP, ZEROIFNULL, INDEX, SUBSTRING FROM/FOR", () => {
  const r = M.convertDialect(
    "SEL TOP 5 ZEROIFNULL(amount), INDEX(name, 'x'), SUBSTRING(name FROM 1 FOR 3) FROM t",
    "teradata");
  assert.match(r.sql, /^SELECT/);
  assert.match(r.sql, /COALESCE\(amount, 0\)/);
  assert.match(r.sql, /POSITION\('x' IN name\)/);
  assert.match(r.sql, /SUBSTRING\(name, 1, 3\)/);
  assert.match(r.sql, /LIMIT 5/);
});

test("postgres: STRING_AGG, SERIAL/RETURNING flagged, || kept with note", () => {
  const r = M.convertDialect(
    "SELECT STRING_AGG(tag, ','), first_name || ' ' || last_name FROM t", "postgres");
  assert.match(r.sql, /LISTAGG\(tag, ','\)/);
  assert.ok(r.conversions.some(c => c.rule === "concat"));
  const r2 = M.convertDialect("CREATE TABLE t (id SERIAL PRIMARY KEY)", "postgres");
  assert.ok(r2.flags.some(f => f.code === "serial"));
});

test("nested function args split correctly", () => {
  const r = M.convertDialect("SELECT NVL(COALESCE(a, b), DECODE(x, 1, 'one', 'other')) FROM t", "oracle");
  assert.match(r.sql, /COALESCE\(COALESCE\(a, b\), CASE x WHEN 1 THEN 'one' ELSE 'other' END\)/);
});

test("garbage dialect / empty SQL throw loudly", () => {
  assert.throws(() => M.convertDialect("", "oracle"), /needs SQL/);
  assert.throws(() => M.convertDialect("SELECT 1", "db2"), /Unknown source dialect/);
});

test("stored proc: insert + temp + merge -> models + reconciliation", () => {
  const r = M.storedProcToDbt(`
    CREATE PROCEDURE load_fct_orders AS
    BEGIN
      CREATE TEMP TABLE stg_orders AS SELECT order_id, amount FROM raw_orders WHERE amount > 0;
      INSERT INTO fct_orders (order_id, amount, total_amount)
      SELECT order_id, amount, amount * 1.1 FROM stg_orders;
      MERGE INTO dim_customer USING stg_customer ON dim_customer.customer_id = stg_customer.customer_id
      WHEN MATCHED THEN UPDATE SET name = stg_customer.name;
      COMMIT;
    END`);
  assert.equal(r.procedure, "load_fct_orders");
  assert.deepEqual(r.models.map(m => m.name), ["stg_orders", "fct_orders", "dim_customer"]);
  const fct = r.models.find(m => m.name === "fct_orders");
  assert.match(fct.sql, /materialized='table'/);
  assert.match(fct.sql, /SELECT order_id, amount/);
  const dim = r.models.find(m => m.name === "dim_customer");
  assert.match(dim.sql, /materialized='incremental'/);
  const rec = r.tests.find(t => t.name === "reconcile_fct_orders");
  assert.match(rec.sql, /count\(\*\) as row_count/);
  assert.match(rec.sql, /sum\(amount\)/);
  assert.match(rec.sql, /ref\('fct_orders'\)/);
  assert.ok(r.assumptions.some(a => /Transaction control/.test(a)));
});

test("stored proc: cursor/update/delete flagged, garbage loud", () => {
  const r = M.storedProcToDbt(`
    CREATE PROCEDURE p AS BEGIN
      DECLARE c CURSOR FOR SELECT id FROM t;
      UPDATE fct SET flag = 1 WHERE id = @id;
      DELETE FROM fct WHERE flag = 0;
    END`);
  assert.ok(r.flags.some(f => f.code === "procedural-loop"));
  assert.ok(r.todos.some(t => /UPDATE on fct/.test(t)));
  assert.ok(r.todos.some(t => /DELETE FROM fct/.test(t)));
  assert.ok(r.todos.some(t => /dbt vars/.test(t)));
  assert.throws(() => M.storedProcToDbt("SELECT 1"), /No INSERT\/MERGE/);
  assert.throws(() => M.storedProcToDbt(""), /needs procedure SQL/);
});

test("etl mapping: source/filter/joiner/lookup/expression/aggregator/target", () => {
  const r = M.etlMappingToDbt(`
    Source: raw.orders (order_id, customer_id, status, amount)
    Filter: status != 'cancelled'
    Joiner: dim_customer on orders.customer_id = dim_customer.customer_id
    Lookup: dim_region on orders.region_id = dim_region.region_id
    Expression: amount_with_tax = amount * 1.18
    Aggregator: group by status, sum(amount_with_tax) as revenue
    Target: fct_orders (key: order_id)`);
  assert.equal(r.model.name, "fct_orders");
  assert.match(r.model.sql, /source\('raw', 'orders'\)/);
  assert.match(r.model.sql, /where status != 'cancelled'/);
  assert.match(r.model.sql, /join \{\{ ref\('dim_customer'\) \}\}/);
  assert.match(r.model.sql, /left join \{\{ ref\('dim_region'\) \}\}/);
  assert.match(r.model.sql, /amount \* 1\.18 as amount_with_tax/);
  assert.match(r.model.sql, /group by status/);
  assert.match(r.model.sql, /sum\(amount_with_tax\) as revenue/);
  assert.match(r.schemaYml, /- name: order_id/);
  assert.match(r.schemaYml, /- unique/);
  assert.ok(r.assumptions.some(a => /LEFT JOIN/.test(a)));
});

test("etl mapping: router/sorter/unplaced lines become todos, garbage loud", () => {
  const r = M.etlMappingToDbt(`
    Source: raw.events
    Router: high_value when amount > 1000, rest otherwise
    Sorter: event_at asc
    Some manual FTP step nobody documented
    Target: fct_events`);
  assert.ok(r.todos.some(t => /Router present/.test(t)));
  assert.ok(r.todos.some(t => /Could not place/.test(t)));
  assert.ok(r.todos.some(t => /No target key/.test(t)));
  assert.ok(r.assumptions.some(a => /Sorter/.test(a)));
  assert.throws(() => M.etlMappingToDbt("hello world"), /No Source:\/Target:/);
  assert.throws(() => M.etlMappingToDbt(""), /needs a mapping description/);
});
