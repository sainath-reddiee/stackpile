import { test } from "node:test";
import assert from "node:assert";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { generateRows, runSelect, MAX_ROWS } = require("../assets/js/de-playground.js");

// Hand-built ground truth tables.
const orders = [
  { order_id: 1, customer_id: 10, status: "paid",      total: 100.0, region: "south", placed_on: "2026-01-05" },
  { order_id: 2, customer_id: 10, status: "cancelled", total: 50.0,  region: "south", placed_on: "2026-01-06" },
  { order_id: 3, customer_id: 11, status: "paid",      total: 200.0, region: "north", placed_on: "2026-01-07" },
  { order_id: 4, customer_id: 12, status: "shipped",   total: 150.0, region: "north", placed_on: "2026-01-08" },
  { order_id: 5, customer_id: 11, status: "paid",      total: null,  region: "north", placed_on: "2026-01-09" },
  { order_id: 6, customer_id: 13, status: "pending",   total: 75.0,  region: "east",  placed_on: "2026-01-10" },
];
const customers = [
  { customer_id: 10, customer_name: "Priya", city: "Hyderabad" },
  { customer_id: 11, customer_name: "Rohan", city: "Pune" },
  { customer_id: 12, customer_name: "Meera", city: "Chennai" },
];
const tables = { orders, customers };

test("generateRows: DDL deterministic, types respected", () => {
  const ddl = "CREATE TABLE raw.orders (order_id NUMBER PRIMARY KEY, customer_id NUMBER, status VARCHAR(20), total NUMERIC(10,2), placed_on DATE, created_at TIMESTAMP, is_paid BOOLEAN, code VARCHAR(3), PRIMARY KEY (order_id));";
  const a = generateRows(ddl, 50, 7);
  const b = generateRows(ddl, 50, 7);
  const c = generateRows(ddl, 50, 8);
  assert.deepStrictEqual(a, b, "same seed = same rows");
  assert.notDeepStrictEqual(a.rows, c.rows, "different seed differs");
  assert.strictEqual(a.name, "orders");
  assert.strictEqual(a.rows.length, 50);
  assert.deepStrictEqual(a.rows.map(r => r.order_id), Array.from({ length: 50 }, (_, i) => i + 1));
  for (const r of a.rows) {
    assert.ok(Number.isInteger(r.customer_id) && r.customer_id >= 1 && r.customer_id <= 20);
    assert.ok(["pending", "paid", "shipped", "delivered", "cancelled"].includes(r.status));
    assert.ok(typeof r.total === "number" && r.total >= 0 && r.total < 100000000);
    assert.strictEqual(Math.round(r.total * 100) / 100, r.total, "scale 2");
    assert.match(r.placed_on, /^\d{4}-\d{2}-\d{2}$/);
    assert.match(r.created_at, /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
    assert.strictEqual(typeof r.is_paid, "boolean");
    assert.ok(r.code.length <= 3, "varchar(3) respected");
  }
});

test("generateRows: NOT NULL vs nullable, CSV header + rows inference", () => {
  const t = generateRows("CREATE TABLE t (id BIGINT NOT NULL, note VARCHAR NOT NULL, opt VARCHAR NULL)", 200, 3);
  assert.ok(t.rows.every(r => r.note !== null && r.id !== null));
  assert.ok(t.rows.some(r => r.opt === null), "nullable gets some NULLs");
  assert.ok(t.rows.some(r => r.opt !== null));

  const csv = generateRows("order_id,customer_name,total,placed_on,is_paid", 10, "seed-x");
  assert.deepStrictEqual(csv.columns.map(c => c.name),
    ["order_id", "customer_name", "total", "placed_on", "is_paid"]);
  assert.strictEqual(csv.rows[0].order_id, 1);
  assert.strictEqual(typeof csv.rows[0].total, "number");
  assert.strictEqual(typeof csv.rows[0].is_paid, "boolean");
  assert.match(csv.rows[0].placed_on, /^\d{4}-\d{2}-\d{2}$/);
  assert.match(csv.rows[0].customer_name, /^[A-Z][a-z]+ [A-Z][a-z]+$/);

  const withRows = generateRows("id,amount,when_at\n1,10.5,2026-01-01 10:00:00\n2,20,2026-01-02 11:00:00", 5, 1);
  assert.strictEqual(typeof withRows.rows[0].amount, "number");
  assert.match(withRows.rows[0].when_at, /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);

  const obj = generateRows({ name: "dim", columns: [{ name: "k", type: "uuid", primaryKey: true }, { name: "v", type: "integer" }] }, 3, 1);
  assert.match(obj.rows[0].k, /^[0-9a-f-]{36}$/);
  assert.throws(() => generateRows("orders", -1), /whole number/);
  assert.throws(() => generateRows("orders", MAX_ROWS + 1), /cap/);
  assert.throws(() => generateRows("", 5), /empty/);
  assert.throws(() => generateRows("CREATE TABLE t (a INT, a INT)", 5), /duplicate column/);
});

test("runSelect: filter, IN, IS NULL, LIKE, BETWEEN, AND/OR", () => {
  let r = runSelect("SELECT order_id, total FROM orders WHERE status = 'paid' ORDER BY order_id", tables);
  assert.deepStrictEqual(r.rows, [
    { order_id: 1, total: 100 }, { order_id: 3, total: 200 }, { order_id: 5, total: null }]);
  assert.deepStrictEqual(r.columns, ["order_id", "total"]);
  assert.strictEqual(r.rowCount, 3);
  assert.strictEqual(typeof r.ms, "number");

  r = runSelect("SELECT order_id FROM orders WHERE status IN ('paid','shipped') AND total >= 150 ORDER BY order_id", tables);
  assert.deepStrictEqual(r.rows.map(x => x.order_id), [3, 4]);

  r = runSelect("SELECT order_id FROM orders WHERE total IS NULL", tables);
  assert.deepStrictEqual(r.rows, [{ order_id: 5 }]);
  r = runSelect("SELECT count(*) AS n FROM orders WHERE total IS NOT NULL", tables);
  assert.deepStrictEqual(r.rows, [{ n: 5 }]);

  r = runSelect("SELECT order_id FROM orders WHERE region LIKE 'n%' ORDER BY order_id", tables);
  assert.deepStrictEqual(r.rows.map(x => x.order_id), [3, 4, 5]);
  r = runSelect("SELECT order_id FROM orders WHERE region LIKE 'N%'", tables);
  assert.strictEqual(r.rowCount, 0, "LIKE case-sensitive");
  r = runSelect("SELECT order_id FROM orders WHERE region ILIKE 'N%' ORDER BY order_id", tables);
  assert.deepStrictEqual(r.rows.map(x => x.order_id), [3, 4, 5]);

  r = runSelect("SELECT order_id FROM orders WHERE total BETWEEN 75 AND 150 ORDER BY total", tables);
  assert.deepStrictEqual(r.rows.map(x => x.order_id), [6, 1, 4]);

  r = runSelect("SELECT order_id FROM orders WHERE (region = 'east' OR status = 'cancelled') AND NOT total < 60", tables);
  assert.deepStrictEqual(r.rows.map(x => x.order_id), [6]);

  // NULL comparison is never true (order 5 total NULL excluded even by !=)
  r = runSelect("SELECT order_id FROM orders WHERE total != 100 ORDER BY order_id", tables);
  assert.deepStrictEqual(r.rows.map(x => x.order_id), [2, 3, 4, 6]);
});

test("runSelect: GROUP BY aggregates + HAVING ground truth", () => {
  const r = runSelect(
    `SELECT region, count(*) AS n, count(total) AS priced, sum(total) AS revenue,
            avg(total) AS avg_total, min(total) AS lo, max(total) AS hi
     FROM orders GROUP BY region ORDER BY region`, tables);
  assert.deepStrictEqual(r.rows, [
    { region: "east",  n: 1, priced: 1, revenue: 75,  avg_total: 75,  lo: 75,  hi: 75 },
    { region: "north", n: 3, priced: 2, revenue: 350, avg_total: 175, lo: 150, hi: 200 },
    { region: "south", n: 2, priced: 2, revenue: 150, avg_total: 75,  lo: 50,  hi: 100 },
  ]);

  const h = runSelect(
    "SELECT customer_id, count(*) AS n FROM orders GROUP BY customer_id HAVING count(*) > 1 ORDER BY customer_id", tables);
  assert.deepStrictEqual(h.rows, [{ customer_id: 10, n: 2 }, { customer_id: 11, n: 2 }]);

  const d = runSelect("SELECT count(DISTINCT region) AS regions, count(DISTINCT customer_id) AS custs FROM orders", tables);
  assert.deepStrictEqual(d.rows, [{ regions: 3, custs: 4 }]);

  const empty = runSelect("SELECT count(*) AS n, sum(total) AS s FROM orders WHERE status = 'refunded'", tables);
  assert.deepStrictEqual(empty.rows, [{ n: 0, s: null }]);

  assert.throws(() => runSelect("SELECT region, status, count(*) FROM orders GROUP BY region", tables),
    /must appear in GROUP BY/);
});

test("runSelect: inner JOIN, qualified cols, ambiguity loud", () => {
  const r = runSelect(
    `SELECT o.order_id, c.customer_name, o.total
     FROM orders o JOIN customers c ON o.customer_id = c.customer_id
     WHERE o.status = 'paid' ORDER BY o.order_id`, tables);
  assert.deepStrictEqual(r.rows, [
    { order_id: 1, customer_name: "Priya", total: 100 },
    { order_id: 3, customer_name: "Rohan", total: 200 },
    { order_id: 5, customer_name: "Rohan", total: null },
  ]); // order 6 customer 13 has no customer row -> inner join drops it

  const agg = runSelect(
    `SELECT c.city, sum(o.total) AS revenue FROM orders o
     INNER JOIN customers c ON o.customer_id = c.customer_id
     GROUP BY c.city ORDER BY revenue DESC`, tables);
  assert.deepStrictEqual(agg.rows, [
    { city: "Pune", revenue: 200 }, { city: "Hyderabad", revenue: 150 }, { city: "Chennai", revenue: 150 }]);

  assert.throws(() => runSelect(
    "SELECT customer_id FROM orders o JOIN customers c ON o.customer_id = c.customer_id", tables),
    /ambiguous column 'customer_id'/);
});

test("runSelect: DISTINCT, ORDER BY nulls, LIMIT/OFFSET, star", () => {
  let r = runSelect("SELECT DISTINCT region FROM orders ORDER BY region", tables);
  assert.deepStrictEqual(r.rows.map(x => x.region), ["east", "north", "south"]);

  r = runSelect("SELECT order_id, total FROM orders ORDER BY total ASC", tables);
  assert.deepStrictEqual(r.rows.map(x => x.order_id), [2, 6, 1, 4, 3, 5], "nulls last ASC");
  r = runSelect("SELECT order_id, total FROM orders ORDER BY total DESC LIMIT 2 OFFSET 1", tables);
  assert.deepStrictEqual(r.rows.map(x => x.order_id), [3, 4], "nulls first DESC, then 200,150");

  r = runSelect("SELECT * FROM customers WHERE customer_id = 11", tables);
  assert.deepStrictEqual(r.columns, ["customer_id", "customer_name", "city"]);
  assert.deepStrictEqual(r.rows, [{ customer_id: 11, customer_name: "Rohan", city: "Pune" }]);
});

test("runSelect: generated data end-to-end (generate -> query)", () => {
  const gen = generateRows(
    "CREATE TABLE orders (order_id NUMBER PRIMARY KEY, customer_id NUMBER, status VARCHAR, total NUMERIC(10,2), region VARCHAR)",
    200, 42);
  const cust = generateRows("CREATE TABLE customers (customer_id NUMBER PRIMARY KEY, customer_name VARCHAR, city VARCHAR)", 20, 42);
  const r = runSelect(
    `SELECT region, count(*) AS n, sum(total) AS revenue FROM orders
     WHERE status != 'cancelled' GROUP BY region ORDER BY region`,
    { orders: gen, customers: cust });
  // Ground truth recomputed in plain JS from the same rows.
  const expect = {};
  for (const row of gen.rows) {
    if (row.status === "cancelled") continue;
    expect[row.region] = expect[row.region] || { region: row.region, n: 0, revenue: 0 };
    expect[row.region].n++;
    expect[row.region].revenue += row.total;
  }
  const expected = Object.values(expect).sort((a, b) => a.region < b.region ? -1 : 1);
  assert.strictEqual(r.rowCount, expected.length);
  r.rows.forEach((row, i) => {
    assert.strictEqual(row.region, expected[i].region);
    assert.strictEqual(row.n, expected[i].n);
    assert.ok(Math.abs(row.revenue - expected[i].revenue) < 1e-6);
  });

  const j = runSelect(
    "SELECT count(*) AS n FROM orders o JOIN customers c ON o.customer_id = c.customer_id",
    { orders: gen, customers: cust });
  assert.strictEqual(j.rows[0].n, 200, "FK ids 1..20 all join to 20 customers");
});

test("runSelect: unsupported features loud, naming the feature", () => {
  const cases = [
    ["SELECT * FROM orders WHERE order_id IN (SELECT order_id FROM orders)", /subquery in IN/],
    ["SELECT * FROM (SELECT * FROM orders) x", /subquery in FROM/],
    ["WITH x AS (SELECT * FROM orders) SELECT * FROM x", /CTEs/],
    ["SELECT row_number() OVER (PARTITION BY region) FROM orders", /window functions|unsupported function/],
    ["SELECT region FROM orders UNION SELECT region FROM orders", /UNION/],
    ["SELECT * FROM orders o LEFT JOIN customers c ON o.customer_id = c.customer_id", /LEFT JOIN/],
    ["SELECT CASE WHEN total > 1 THEN 'x' END FROM orders", /CASE/],
    ["SELECT cast(total AS int) FROM orders", /CAST/],
    ["SELECT coalesce(total, 0) FROM orders", /unsupported function COALESCE/],
    ["SELECT total * 2 FROM orders", /arithmetic/],
    ["DELETE FROM orders", /DELETE/],
    ["SELECT * FROM orders o JOIN customers c ON o.customer_id > c.customer_id", /only equality/],
  ];
  for (const [sql, re] of cases) assert.throws(() => runSelect(sql, tables), re, sql);
});

test("runSelect: unknown table/column loud with available list", () => {
  assert.throws(() => runSelect("SELECT * FROM payments", tables), /unknown table 'payments'.*orders, customers/);
  assert.throws(() => runSelect("SELECT amount FROM orders", tables), /unknown column 'amount'.*order_id/);
  assert.throws(() => runSelect("", tables), /non-empty SELECT/);
  assert.throws(() => runSelect("SELECT * FROM orders", {}), /no tables/);
  assert.throws(() => runSelect("SELECT * FROM orders LIMIT -1", tables), /LIMIT|expected/);
  // schema-qualified FROM resolves to bare table
  const r = runSelect("SELECT count(*) AS n FROM raw.orders", tables);
  assert.deepStrictEqual(r.rows, [{ n: 6 }]);
});
