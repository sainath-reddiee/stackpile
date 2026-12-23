/* DE accelerator wave 2: schema-diff + seeded-test-data — scenario-executed.
   Run: node --test tests/de-acc-schema2-diff.test.mjs */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const els = {};
const el = (id) => (els[id] ??= { id, value: "", checked: false });
const tools = {};
const ctx = { console, __lazyFill: (id, obj) => { tools[id] = obj; } };
ctx.window = ctx; ctx.globalThis = ctx; ctx.$ = el;
/* Deliberately NO p1ParseSchemaText/p1TableDiff/p1ModelToDDL/csvEscape globals:
   both tools must be self-contained (browser globals are not required). */
vm.createContext(ctx);
for (const id of ["schema-diff", "seeded-test-data"])
  vm.runInContext(fs.readFileSync(path.join(ROOT, "assets/tools/data-engineering/" + id + ".js"), "utf8"), ctx, { filename: id });

const run = (id, inp, vals = {}) => {
  for (const k in els) delete els[k];
  for (const [k, v] of Object.entries(vals)) {
    if (k === "tdEdge") el(k).checked = !!v;
    else el(k).value = String(v);
  }
  return tools[id].run(inp);
};
const diff = (oldS, newS, dialect = "postgres") =>
  run("schema-diff", oldS, { sdDialect: dialect, sdTable: "orders", optB: newS });
const seed = (ddl, vals = {}) =>
  run("seeded-test-data", ddl, { tdRows: 10, tdSeed: "stackpile-42", tdOut: "insert", tdDialect: "ansi", tdEdge: true, ...vals });

/* ---- INSERT parser: returns [{table, cols, values}] with JS values ---- */
function parseInserts(out) {
  const rows = [];
  const re = /INSERT INTO [`"\[]?([\w]+)[`"\]]?\s*\(([^)]*)\)\s*VALUES\s*\(/g;
  let m;
  while ((m = re.exec(out)) !== null) {
    const table = m[1];
    const cols = m[2].split(",").map((s) => s.trim().replace(/[`"\[\]]/g, ""));
    let i = re.lastIndex, depth = 1, cur = "", parts = [], q = null;
    for (; i < out.length; i++) {
      const c = out[i];
      if (q) { cur += c; if (c === q) { if (out[i + 1] === q) cur += out[++i]; else q = null; } continue; }
      if (c === "'") { q = c; cur += c; continue; }
      if (c === "(" || c === "[") depth++;
      if (c === ")" || c === "]") { depth--; if (depth === 0) { parts.push(cur); break; } }
      if (c === "," && depth === 1) { parts.push(cur); cur = ""; continue; }
      cur += c;
    }
    re.lastIndex = i;
    const values = parts.map((p) => parseValue(p.trim()));
    assert.equal(values.length, cols.length, `value count for ${table}`);
    const obj = { table, cols, values, byCol: {} };
    cols.forEach((c, idx) => { obj.byCol[c] = values[idx]; });
    rows.push(obj);
  }
  return rows;
}
function parseValue(s) {
  if (s === "NULL") return null;
  if (s === "TRUE" || s === "1") return s === "TRUE" ? true : 1;
  if (s === "FALSE" || s === "0") return s === "FALSE" ? false : 0;
  const arr = /^ARRAY\[(.*)\]$/s.exec(s) || /^\[(.*)\]$/s.exec(s);
  if (arr) return arr[1].trim() === "" ? [] : splitVals(arr[1]).map((x) => parseValue(x.trim()));
  if (/^'(?:[^']|'')*'$/.test(s)) return s.slice(1, -1).replace(/''/g, "'");
  if (/^-?\d+(?:\.\d+)?$/.test(s)) return Number(s);
  return s;
}
function splitVals(s) {
  const parts = []; let cur = "", q = null, depth = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { cur += c; if (c === q) { if (s[i + 1] === q) cur += s[++i]; else q = null; } continue; }
    if (c === "'") { q = c; cur += c; continue; }
    if (c === "(" || c === "[") depth++;
    if (c === ")" || c === "]") depth--;
    if (c === "," && depth === 0) { parts.push(cur); cur = ""; continue; }
    cur += c;
  }
  if (cur.trim()) parts.push(cur);
  return parts;
}
const charLen = (s) => Array.from(String(s)).length;

/* ================= schema-diff ================= */

test("schema-diff: sample is SAFE (decimal widening + NOT NULL with default)", () => {
  const out = diff(tools["schema-diff"].sample,
    "CREATE TABLE orders (\n  order_id BIGINT PRIMARY KEY,\n  customer_id BIGINT NOT NULL,\n  total NUMERIC(12,2),\n  placed_on DATE,\n  status VARCHAR(20) NOT NULL DEFAULT 'pending'\n);");
  assert.match(out, /VERDICT: SAFE — 0 breaking/);
  assert.match(out, /\[COMPATIBLE\] column orders\.total type DECIMAL\(10,2\) → DECIMAL\(12,2\) \(widening/);
  assert.match(out, /\[COMPATIBLE\] column orders\.status .* NOT NULL DEFAULT 'pending'/);
  assert.match(out, /ALTER TABLE "orders" ALTER COLUMN "total" TYPE NUMERIC\(12,2\);/);
  assert.match(out, /ADD COLUMN "status" VARCHAR\(20\) NOT NULL DEFAULT 'pending';/);
  assert.match(out, /MIGRATION DOWN/);
  assert.match(out, /DROP COLUMN "status";/);
});

test("schema-diff: breaking vs compatible classification matrix", () => {
  const base = "CREATE TABLE t (id BIGINT PRIMARY KEY, a VARCHAR(50), b INT, c DECIMAL(10,2));";
  const cases = [
    // [newDDL, verdict, pattern]
    ["CREATE TABLE t (id BIGINT PRIMARY KEY, a VARCHAR(50), b INT, c DECIMAL(10,2), d TEXT);", "SAFE", /\[COMPATIBLE\] column t\.d .*nullable/],
    ["CREATE TABLE t (id BIGINT PRIMARY KEY, a VARCHAR(50), b INT, c DECIMAL(10,2), d INT NOT NULL);", "BREAKING", /\[BREAKING\] column t\.d .* NOT NULL with no DEFAULT/],
    ["CREATE TABLE t (id BIGINT PRIMARY KEY, a VARCHAR(50), b INT);", "BREAKING", /\[BREAKING\] column t\.c .* dropped/],
    ["CREATE TABLE t (id BIGINT PRIMARY KEY, a VARCHAR(100), b INT, c DECIMAL(10,2));", "SAFE", /VARCHAR\(50\) → VARCHAR\(100\) \(widening/],
    ["CREATE TABLE t (id BIGINT PRIMARY KEY, a VARCHAR(10), b INT, c DECIMAL(10,2));", "BREAKING", /VARCHAR\(50\) → VARCHAR\(10\) \(narrowing/],
    ["CREATE TABLE t (id BIGINT PRIMARY KEY, a TEXT, b INT, c DECIMAL(10,2));", "SAFE", /bounded string → TEXT/],
    ["CREATE TABLE t (id BIGINT PRIMARY KEY, a VARCHAR(50), b BIGINT, c DECIMAL(10,2));", "SAFE", /INT → BIGINT \(widening/],
    ["CREATE TABLE t (id BIGINT PRIMARY KEY, a VARCHAR(50), b SMALLINT, c DECIMAL(10,2));", "BREAKING", /INT → SMALLINT \(narrowing/],
    ["CREATE TABLE t (id BIGINT PRIMARY KEY, a VARCHAR(50), b INT, c DECIMAL(12,2));", "SAFE", /DECIMAL\(10,2\) → DECIMAL\(12,2\) \(widening/],
    ["CREATE TABLE t (id BIGINT PRIMARY KEY, a VARCHAR(50), b INT, c DECIMAL(10,4));", "BREAKING", /DECIMAL\(10,2\) → DECIMAL\(10,4\) \(narrowing/],
    ["CREATE TABLE t (id BIGINT PRIMARY KEY, a VARCHAR(50), b INT, c DECIMAL(8,2));", "BREAKING", /DECIMAL\(10,2\) → DECIMAL\(8,2\) \(narrowing/],
    ["CREATE TABLE t (id BIGINT PRIMARY KEY, a VARCHAR(50) NOT NULL, b INT, c DECIMAL(10,2));", "BREAKING", /nullability tightened/],
    ["CREATE TABLE t (id BIGINT PRIMARY KEY, a VARCHAR(50), b INT, c DECIMAL(10,2) DEFAULT 0);", "SAFE", /\[COMPATIBLE\] column t\.c default \(none\) → 0/],
    ["CREATE TABLE t (id BIGINT PRIMARY KEY, a VARCHAR(50), b VARCHAR(20), c DECIMAL(10,2));", "BREAKING", /INT → VARCHAR\(20\) \(incompatible/],
    ["CREATE TABLE t (id BIGINT, a VARCHAR(50), b INT, c DECIMAL(10,2), PRIMARY KEY (id, b));", "BREAKING", /primary key of t changed \(id → b,id\)/],
  ];
  for (const [newDDL, verdict, pat] of cases) {
    const out = diff(base, newDDL);
    assert.match(out, new RegExp("VERDICT: " + verdict + " —"), newDDL);
    assert.match(out, pat, newDDL);
  }
  // loosen nullability + drop table + identical
  assert.match(diff("CREATE TABLE t (id INT PRIMARY KEY, a VARCHAR(9) NOT NULL);",
    "CREATE TABLE t (id INT PRIMARY KEY, a VARCHAR(9));"), /VERDICT: SAFE/);
  assert.match(diff("CREATE TABLE t (id INT PRIMARY KEY, a VARCHAR(9) NOT NULL);",
    "CREATE TABLE t (id INT PRIMARY KEY, a VARCHAR(9));"), /nullability loosened/);
  const dropped = diff(base + "\nCREATE TABLE gone (id INT PRIMARY KEY);", base);
  assert.match(dropped, /VERDICT: BREAKING — 1 breaking/);
  assert.match(dropped, /\[BREAKING\] table gone dropped/);
  assert.match(dropped, /DROP TABLE "gone";/);
  assert.match(dropped, /Recreate gone \(structure only/);
  const same = diff(base, base.replace("DECIMAL", "NUMERIC")); // synonym = identical
  assert.match(same, /VERDICT: SAFE — 0 breaking, 0 caution, 0 compatible/);
  assert.match(same, /structurally identical/);
});

test("schema-diff: NOT NULL addition emits add-nullable → backfill → enforce steps", () => {
  const out = diff("CREATE TABLE t (id INT PRIMARY KEY);",
    "CREATE TABLE t (id INT PRIMARY KEY, status VARCHAR(20) NOT NULL);");
  const up = out.split("MIGRATION DOWN")[0];
  const iAdd = up.indexOf('ADD COLUMN "status" VARCHAR(20);');
  const iBackfill = up.indexOf('UPDATE "t" SET "status" = <value for existing rows>');
  const iEnforce = up.indexOf('ALTER COLUMN "status" SET NOT NULL;');
  assert.ok(iAdd >= 0 && iBackfill > iAdd && iEnforce > iBackfill, up);
  // tighten nullability also backfills first
  const tight = diff("CREATE TABLE t (id INT PRIMARY KEY, a INT);",
    "CREATE TABLE t (id INT PRIMARY KEY, a INT NOT NULL);");
  assert.match(tight, /UPDATE "t" SET "a" = <value replacing NULLs> WHERE "a" IS NULL;/);
  assert.match(tight, /SET NOT NULL;/);
});

test("schema-diff: rename detection — RENAME COLUMN, confidence, never silent drop+add", () => {
  const out = diff(
    "CREATE TABLE customers (id BIGINT PRIMARY KEY, cust_name VARCHAR(50) NOT NULL, email VARCHAR(120));",
    "CREATE TABLE customers (id BIGINT PRIMARY KEY, customer_name VARCHAR(50) NOT NULL, email VARCHAR(120));");
  assert.match(out, /probable rename customers\.cust_name → customer_name/);
  assert.match(out, /confidence: high/);
  assert.match(out, /Verify this is a rename, not a drop\+add/);
  assert.match(out, /ALTER TABLE "customers" RENAME COLUMN "cust_name" TO "customer_name";/);
  assert.match(out, /RENAME COLUMN "customer_name" TO "cust_name";/); // DOWN
  assert.ok(!out.includes('DROP COLUMN "cust_name"'), "rename must not drop");
  assert.ok(!out.includes('ADD COLUMN "customer_name"'), "rename must not add");
  assert.match(out, /VERDICT: BREAKING/); // readers of old name break
  // different type at same position is NOT a rename
  const notRename = diff(
    "CREATE TABLE t (id INT PRIMARY KEY, a VARCHAR(50));",
    "CREATE TABLE t (id INT PRIMARY KEY, b INT);");
  assert.ok(!notRename.includes("RENAME COLUMN"));
  assert.match(notRename, /column t\.a .* dropped/);
  // SQL Server rename syntax
  const ss = diff("CREATE TABLE t (id INT PRIMARY KEY, cust_name VARCHAR(50));",
    "CREATE TABLE t (id INT PRIMARY KEY, customer_name VARCHAR(50));", "sqlserver");
  assert.match(ss, /EXEC sp_rename 't\.cust_name', 'customer_name', 'COLUMN';/);
});

test("schema-diff: multi-table, constraints, indexes, per-dialect migration SQL", () => {
  const oldS = `CREATE TABLE customers (id BIGINT PRIMARY KEY, email VARCHAR(120) UNIQUE);
CREATE TABLE orders (id BIGINT PRIMARY KEY, customer_id BIGINT, total DECIMAL(10,2), CHECK (total >= 0));
CREATE INDEX idx_orders_total ON orders (total);`;
  const newS = `CREATE TABLE customers (id BIGINT PRIMARY KEY, email VARCHAR(120) UNIQUE);
CREATE TABLE orders (id BIGINT PRIMARY KEY, customer_id BIGINT NOT NULL REFERENCES customers(id), total DECIMAL(12,2), CHECK (total >= 0), CHECK (total < 1000000), UNIQUE (customer_id, total));
CREATE INDEX idx_orders_customer ON orders (customer_id);
CREATE TABLE shipments (id BIGINT PRIMARY KEY, order_id BIGINT REFERENCES orders(id));`;
  const out = diff(oldS, newS);
  assert.match(out, /\[COMPATIBLE\] table shipments added/);
  assert.match(out, /CREATE TABLE "shipments"/);
  assert.match(out, /\[CAUTION\] foreign key added: orders\(customer_id\) → customers\(id\)/);
  assert.match(out, /ADD CONSTRAINT "fk_orders_customer_id" FOREIGN KEY \("customer_id"\) REFERENCES "customers" \("id"\);/);
  assert.match(out, /\[CAUTION\] CHECK constraint added on orders: \(total < 1000000\)/);
  assert.match(out, /\[CAUTION\] unique constraint added on orders\(customer_id, total\)/);
  assert.match(out, /\[COMPATIBLE\] index idx_orders_customer added/);
  assert.match(out, /CREATE INDEX "idx_orders_customer" ON "orders" \("customer_id"\);/);
  assert.match(out, /\[CAUTION\] index idx_orders_total dropped/);
  assert.match(out, /DROP INDEX "idx_orders_total";/);

  const my = diff("CREATE TABLE t (id INT PRIMARY KEY, a VARCHAR(50));",
    "CREATE TABLE t (id INT PRIMARY KEY, a VARCHAR(100) NOT NULL DEFAULT 'x');", "mysql");
  assert.match(my, /ALTER TABLE `t` MODIFY COLUMN `a` VARCHAR\(100\) NOT NULL DEFAULT 'x';/);
  const bq = diff("CREATE TABLE t (id INT64, a STRING);",
    "CREATE TABLE t (id INT64, a STRING, b INT64 NOT NULL);", "bigquery");
  assert.match(bq, /BigQuery cannot add a REQUIRED column/);
  assert.match(bq, /ADD COLUMN `b` INT64;/);
  const sf = diff("CREATE TABLE t (id INT, a VARCHAR(100));",
    "CREATE TABLE t (id INT, a VARCHAR(10));", "snowflake");
  assert.match(sf, /ALTER COLUMN "a" SET DATA TYPE VARCHAR\(10\);/);
  assert.match(sf, /Snowflake only allows widening/);
  const ss = diff("CREATE TABLE t (id INT PRIMARY KEY, a VARCHAR(50));",
    "CREATE TABLE t (id INT PRIMARY KEY, a VARCHAR(100));", "sqlserver");
  assert.match(ss, /ALTER TABLE \[t\] ALTER COLUMN \[a\] VARCHAR\(100\) NULL;/);
});

test("schema-diff: line format still works; loud validation", () => {
  const out = diff("id: BIGINT\nname: VARCHAR(50)", "id: BIGINT\nname: VARCHAR(50)\nemail: VARCHAR(120)");
  assert.match(out, /VERDICT: SAFE/);
  assert.match(out, /ADD COLUMN "email" VARCHAR\(120\);/);
  assert.throws(() => diff("", "CREATE TABLE t (id INT);"), /old schema is empty/);
  assert.throws(() => diff("CREATE TABLE t (id INT);", "  "), /new schema is empty/);
  assert.throws(() => diff("nonsense here", "CREATE TABLE t (id INT);"), /neither CREATE TABLE/);
  assert.throws(() => diff("CREATE TABLE t (id INT, id INT);", "CREATE TABLE t (id INT);"), /appears twice/);
  assert.throws(() => diff("CREATE TABLE t (id INT);", "CREATE TABLE t (id INT);", "oracle"), /Unknown dialect/);
});

/* ================= seeded-test-data ================= */

test("seeded: audit regressions — VARCHAR(3), NUMERIC(5,2) CHECK<100, TEXT[]/INT[] arrays", () => {
  const out = seed(`CREATE TABLE items (
    id BIGINT PRIMARY KEY,
    code VARCHAR(3) NOT NULL UNIQUE,
    price NUMERIC(5,2) NOT NULL CHECK (price < 100 AND price >= 0),
    tags TEXT[] NOT NULL,
    nums INT[] NOT NULL
  );`, { tdRows: 50 });
  const rows = parseInserts(out);
  assert.equal(rows.length, 50);
  const codes = new Set();
  for (const r of rows) {
    assert.ok(charLen(r.byCol.code) <= 3, `code ${r.byCol.code} exceeds VARCHAR(3)`);
    assert.ok(!codes.has(r.byCol.code), `duplicate unique code ${r.byCol.code}`);
    codes.add(r.byCol.code);
    assert.ok(r.byCol.price >= 0 && r.byCol.price < 100, `price ${r.byCol.price} violates CHECK`);
    assert.ok(Array.isArray(r.byCol.tags), `tags must be an array literal, got ${JSON.stringify(r.byCol.tags)}`);
    r.byCol.tags.forEach((t) => assert.equal(typeof t, "string"));
    assert.ok(Array.isArray(r.byCol.nums), "nums must be an array literal");
    r.byCol.nums.forEach((x) => assert.ok(Number.isInteger(x)));
  }
  // numeric scale preserved in the raw SQL (2dp)
  for (const m of out.matchAll(/, (\d+\.\d+), ARRAY/g))
    assert.match(m[1], /^\d+\.\d{2}$/);
  // edge row hits the in-constraint extreme 99.99, not 999.99/902.81
  assert.ok(rows.some((r) => r.byCol.price === 99.99), "edge max within CHECK");
});

test("seeded: multi-table FK integrity, parents first, unique email", () => {
  const out = seed(`CREATE TABLE orders (
      order_id BIGINT PRIMARY KEY,
      customer_id BIGINT NOT NULL REFERENCES customers(id),
      total DECIMAL(10,2) NOT NULL CHECK (total > 0)
    );
    CREATE TABLE customers (
      id BIGINT PRIMARY KEY,
      email VARCHAR(120) NOT NULL UNIQUE,
      name VARCHAR(80)
    );`, { tdRows: 25 });
  const rows = parseInserts(out);
  assert.equal(rows.length, 50);
  assert.equal(rows[0].table, "customers", "parents generated first");
  assert.equal(rows[25].table, "orders");
  const parentIds = new Set(rows.filter((r) => r.table === "customers").map((r) => r.byCol.id));
  const emails = new Set();
  for (const r of rows.filter((x) => x.table === "customers")) {
    assert.match(r.byCol.email, /^[^@\s]+@[^@\s]+\.[^@\s]+$/);
    assert.ok(!emails.has(r.byCol.email), "unique email duplicated");
    emails.add(r.byCol.email);
  }
  for (const r of rows.filter((x) => x.table === "orders")) {
    assert.ok(parentIds.has(r.byCol.customer_id), `FK ${r.byCol.customer_id} not in parents`);
    assert.ok(r.byCol.total > 0);
  }
});

test("seeded: CHECK in-list / BETWEEN / LENGTH, enum, defaults, not-null", () => {
  const out = seed(`CREATE TABLE t (
    id INT PRIMARY KEY,
    status VARCHAR(20) NOT NULL CHECK (status IN ('paid','pending','failed')),
    qty INT NOT NULL CHECK (qty BETWEEN 1 AND 5),
    label VARCHAR(30) CHECK (LENGTH(label) >= 3 AND LENGTH(label) <= 8),
    mood ENUM('happy','sad') NOT NULL DEFAULT 'happy',
    note VARCHAR(10)
  );`, { tdRows: 40 });
  const rows = parseInserts(out);
  assert.equal(rows.length, 40);
  for (const r of rows) {
    assert.ok(["paid", "pending", "failed"].includes(r.byCol.status), r.byCol.status);
    assert.ok(r.byCol.qty >= 1 && r.byCol.qty <= 5, `qty ${r.byCol.qty}`);
    if (r.byCol.label !== null)
      assert.ok(charLen(r.byCol.label) >= 3 && charLen(r.byCol.label) <= 8, `label ${r.byCol.label}`);
    assert.ok(["happy", "sad"].includes(r.byCol.mood));
    assert.ok(r.byCol.status !== null && r.byCol.qty !== null && r.byCol.mood !== null);
    if (r.byCol.note !== null) assert.ok(charLen(r.byCol.note) <= 10);
  }
});

test("seeded: determinism — same seed identical, different seed differs", () => {
  const ddl = tools["seeded-test-data"].sample;
  const a = seed(ddl), b = seed(ddl), c = seed(ddl, { tdSeed: "other-seed" });
  assert.equal(a, b);
  assert.notEqual(a.replace(/seed “[^”]*”/g, ""), c.replace(/seed “[^”]*”/g, ""));
  const rows = parseInserts(a);
  assert.equal(rows.length, 10);
  for (const r of rows) {
    assert.ok(charLen(r.byCol.customer_name) <= 80);
    assert.ok(r.byCol.customer_name !== null && r.byCol.total !== null);
    if (r.byCol.email !== null) assert.ok(charLen(r.byCol.email) <= 120);
    assert.match(r.byCol.placed_on ?? "2026-01-01", /^\d{4}-\d{2}-\d{2}$/);
  }
});

test("seeded: uuid/email/date formats and edge rows stay in-constraint", () => {
  const out = seed(`CREATE TABLE t (
    id UUID PRIMARY KEY,
    email VARCHAR(20) NOT NULL UNIQUE,
    d DATE NOT NULL,
    ts TIMESTAMP,
    amount DECIMAL(5,2) CHECK (amount <= 10)
  );`, { tdRows: 12 });
  const rows = parseInserts(out);
  const ids = new Set();
  for (const r of rows) {
    assert.match(r.byCol.id, /^[0-9a-f]{8}-[0-9a-f]{4}-4000-8000-[0-9a-f]{12}$/);
    assert.ok(!ids.has(r.byCol.id)); ids.add(r.byCol.id);
    assert.ok(charLen(r.byCol.email) <= 20, `email ${r.byCol.email} exceeds VARCHAR(20)`);
    assert.match(r.byCol.email, /^[^@\s]+@[^@\s]+$/);
    assert.match(r.byCol.d, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(!Number.isNaN(Date.parse(r.byCol.d)), "valid date");
    if (r.byCol.amount !== null) assert.ok(r.byCol.amount <= 10 && r.byCol.amount >= -999.99);
  }
  assert.ok(rows.some((r) => r.byCol.d === "2024-02-29"), "leap-day edge row");
  assert.ok(rows.some((r) => r.byCol.ts === null), "nullable edge NULL");
});

test("seeded: CSV + dialect quoting", () => {
  const ddl = "CREATE TABLE t (id INT PRIMARY KEY, tags TEXT[], ok BOOLEAN);";
  const csv = seed(ddl, { tdRows: 3, tdOut: "csv" });
  const lines = csv.split("\n").filter((l) => l && !l.startsWith("--"));
  assert.equal(lines[0], "id,tags,ok");
  assert.equal(lines.length, 4);
  const my = seed(ddl, { tdRows: 2, tdDialect: "mysql" });
  assert.match(my, /INSERT INTO `t` \(`id`, `tags`, `ok`\) VALUES \(\d+, '(\[.*\])', [01]\);/);
  const bq = seed(ddl, { tdRows: 2, tdDialect: "bigquery" });
  assert.match(bq, /INSERT INTO `t` \(`id`, `tags`, `ok`\) VALUES \(\d+, \[.*\], (TRUE|FALSE)\);/);
});

test("seeded: loud validation — row count, impossible unique, unsupported CHECK, missing FK parent", () => {
  const ddl = "CREATE TABLE t (id INT PRIMARY KEY);";
  assert.throws(() => seed(ddl, { tdRows: 501 }), /between 1 and 500/);
  assert.throws(() => seed(ddl, { tdRows: 0 }), /between 1 and 500/);
  assert.throws(() => seed(ddl, { tdRows: "abc" }), /whole number/);
  assert.throws(() => seed(ddl, { tdSeed: "  " }), /Seed must not be empty/);
  assert.throws(() => seed("CREATE TABLE t (id INT PRIMARY KEY, s VARCHAR(5) UNIQUE CHECK (s IN ('a','b')));", { tdRows: 10 }),
    /only 2 possible value/);
  assert.throws(() => seed("CREATE TABLE t (id INT PRIMARY KEY, x INT CHECK (x > 0 OR x < -5));"), /OR/);
  assert.throws(() => seed("CREATE TABLE t (id INT PRIMARY KEY, x INT CHECK (x > y));"), /Unsupported CHECK|unknown column/);
  assert.throws(() => seed("CREATE TABLE t (id INT PRIMARY KEY, c BIGINT REFERENCES missing(id));"), /not in the pasted DDL/);
  assert.throws(() => seed("not ddl at all"), /No CREATE TABLE/);
  assert.throws(() => seed("CREATE TABLE t (id INT, id INT);"), /appears twice/);
});
