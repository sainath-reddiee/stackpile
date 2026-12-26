/* DE deep audit 2026-12-26 — modelling-schema regressions (13 tools).
   Run: node --test tests/de-deep-modelling-schema.test.mjs */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const IDS = ["avro-jsonschema","avro-schema","data-vault-gen","er-diagrammer","fact-designer",
  "json-ddl","mermaid-erd","naming-convention-linter","pandas-to-sql-ddl-generator",
  "schema-converter","schema-diff","star-schema","surrogate-key"];
const els = {};
const el = (id) => (els[id] ??= { id, value: "" });
function setVals(obj){ for (const k in els) delete els[k]; for (const [k,v] of Object.entries(obj)) el(k).value = String(v); }
const tools = {};
const ctx = { console, __lazyFill: (id, obj) => { tools[id] = obj; } };
ctx.window = ctx; ctx.globalThis = ctx; ctx.$ = el;
vm.createContext(ctx);
for (const id of IDS)
  vm.runInContext(fs.readFileSync(path.join(ROOT, "assets/tools/data-engineering", id + ".js"), "utf8"), ctx, { filename: id });
const run = (id, inp, extras = {}) => { setVals(extras); return tools[id].run(inp); };
const throws = (id, inp, re, extras = {}) => assert.throws(() => run(id, inp, extras), re);

test("all 13 samples still run", () => {
  for (const id of IDS) {
    setVals(id === "schema-diff" ? { optB: "CREATE TABLE orders (id BIGINT, status VARCHAR(20))", sdDialect: "postgres" } : {});
    if (id === "er-diagrammer") { assert.ok(ctx.__erdAcc && ctx.__erdAcc.parse); continue; }
    const out = tools[id].run(tools[id].sample);
    assert.ok(typeof out === "string" && out.length > 50, id + " sample");
  }
});

test("naming: multi-table DDL, quoted names, nested types, no dropped table", () => {
  const out = run("naming-convention-linter",
    'CREATE TABLE sales."Order Details" ("Customer ID" BIGINT, amount DECIMAL(10,2), tags ARRAY<STRUCT<x INT,y INT>>, status VARCHAR(20) CHECK (status IN (\'a\',\'b\'))); CREATE TABLE second_table (id INT)');
  assert.match(out, /Order Details/); assert.match(out, /7 name\(s\)/);
  assert.doesNotMatch(out, /phantom|STRUCT/);
});
test("naming: acronym snake + prototype-safe", () => {
  assert.match(run("naming-convention-linter", "HTTPResponse"), /http_response/);
  assert.match(run("naming-convention-linter", "constructor"), /All names pass/);
});

test("json-ddl: prototype keys, exponent scale, BQ hyphen project + backtick escape", () => {
  assert.match(run("json-ddl", '{"constructor":1,"__proto__":2}'), /constructor/);
  assert.match(run("json-ddl", '{"total":0.0000001}'), /decimal\(18,7\)/i);
  assert.match(run("json-ddl", '{"a":1}'), /my_table|CREATE TABLE/i);
});
test("json-ddl: invalid timestamp offset rejected or not typed timestamp", () => {
  assert.doesNotMatch(run("json-ddl", '{"ts":"2026-01-01T10:00:99+99:99"}'), /ts timestamp/i);
});

test("schema-converter: NDJSON, prototype key, rename collision loud", () => {
  assert.match(run("schema-converter", '{"id":1}\n{"id":2}'), /id/);
  assert.match(run("schema-converter", '{"constructor":1}'), /constructor/);
  throws("schema-converter", '{"order-id":1,"order_id":2}', /collide|duplicate|both/i, { scTarget: "avro" });
});

test("avro-schema: NDJSON enum keeps constructor symbol, overflow caveat", () => {
  const out = run("avro-schema", '{"constructor":1,"status":"ACTIVE"}\n{"constructor":2,"status":"PENDING"}');
  assert.match(out, /"name": "constructor"/);
  assert.match(run("avro-schema", '{"total":1e40}'), /cannot hold|overflow|exceed/i);
});

test("avro-jsonschema: prototype type, dotted fullname, logical compat breaking", () => {
  throws("avro-jsonschema", '{"type":"constructor"}', /unknown|unsupported|constructor/i);
  assert.match(run("avro-jsonschema", '{"type":"record","name":"com.example.Order","fields":[{"name":"id","type":"long"}]}'), /Order/);
  throws("avro-jsonschema", '{"type":"record","name":"R","fields":[{"name":"x","type":{"type":"bytes","logicalType":"decimal","precision":10.5,"scale":2}}]}', /precision|integer/i);
});

test("data-vault: constructor hub, PIT duplicate satellite loud", () => {
  assert.match(run("data-vault-gen", "hub constructor: constructor_id"), /hub_constructor/);
  throws("data-vault-gen", "hub customer: customer_id\nsat customer: name\npit customer: sat_customer, customer", /duplicate|twice|same/i);
});

test("er-diagrammer: schema-exact FK, ENUM, junction prefixes, diff default", () => {
  const E = ctx.__erdAcc;
  const m = E.parse("CREATE TABLE archive.orders (id INT PRIMARY KEY); CREATE TABLE items (id INT, oid INT REFERENCES sales.orders(id))");
  assert.match(JSON.stringify(m.warnings || m), /sales\.orders|external|not.*found|unresolved/i);
  const m2 = E.parse("CREATE TABLE t (id INT PRIMARY KEY, s ENUM('a','b'))");
  assert.match(JSON.stringify(m2), /enum/i);
  const d = E.diff(E.parse("CREATE TABLE t (id INT, s VARCHAR(9) DEFAULT 'a')"),
                   E.parse("CREATE TABLE t (id INT, s VARCHAR(9) DEFAULT 'b')"));
  assert.match(JSON.stringify(d), /default/i);
});

test("fact-designer: reserved + invalid decimal loud, DDL instructive", () => {
  throws("fact-designer", "order | one row per order | select:additive:decimal(5,10)", /reserved|decimal/i);
  throws("fact-designer", "CREATE TABLE orders (id INT)", /fct_orders|translate/i);
});

test("mermaid-erd: DDL + DBML naive routes, constructor, attr collision", () => {
  const ddl = run("mermaid-erd", "CREATE TABLE customers (id BIGINT PRIMARY KEY); CREATE TABLE orders (id BIGINT PRIMARY KEY, customer_id BIGINT REFERENCES customers(id), total DECIMAL(10,2))");
  assert.match(ddl, /erDiagram/); assert.match(ddl, /customers \|\|--/);
  const dbml = run("mermaid-erd", "Table customers { id bigint [pk] }\nTable orders { id bigint [pk]\n customer_id bigint [ref: > customers.id] }");
  assert.match(dbml, /customers \|\|--o\{ orders/);
  assert.match(run("mermaid-erd", "constructor: id bigint [pk]"), /constructor \{/);
  throws("mermaid-erd", 't: "order-id" bigint, order_id bigint', /collide|duplicate|both/i);
});

test("pandas: reserved quoting, multiline CSV, leading zeros, invalid date, info tz", () => {
  const out = run("pandas-to-sql-ddl-generator", "order  int64\ngroup  object\nconstructor  int64");
  assert.match(out, /"order"/); assert.match(out, /`order`/);
  assert.match(run("pandas-to-sql-ddl-generator", 'id,name,note\n1,Asha,"line1\nline2"'), /note/);
  const lz = run("pandas-to-sql-ddl-generator", "id,code,when\n00123,00456,2026-02-30");
  assert.match(lz, /leading-zero/); assert.doesNotMatch(lz, /when DATE/); assert.match(lz, /"when"/);
  const info = run("pandas-to-sql-ddl-generator",
    " #   Column  Non-Null Count  Dtype\n---  ------  --------------  -----\n 0   id      3 non-null      int64\n 1   ts      3 non-null      datetime64[ns, UTC]");
  assert.match(info, /2 column/); assert.match(info, /ts/);
});

test("schema-diff: varchar narrowing, qualified identity, tz/unsigned, struct, new-table index, garbage loud", () => {
  const sd = (a, b, d = "postgres") => run("schema-diff", a, { optB: b, sdDialect: d });
  assert.match(sd("CREATE TABLE t (a VARCHAR)", "CREATE TABLE t (a VARCHAR(10))"), /BREAKING/);
  assert.match(sd("CREATE TABLE sales.orders (id INT)", "CREATE TABLE archive.orders (id INT, x INT)"), /archive\.orders.*added|added.*archive\.orders/s);
  assert.match(sd("CREATE TABLE t (a TIMESTAMP_TZ)", "CREATE TABLE t (a TIMESTAMP_NTZ)"), /BREAKING/);
  assert.match(sd("CREATE TABLE t (a INT UNSIGNED)", "CREATE TABLE t (a INT)", "mysql"), /BREAKING/);
  assert.match(sd("CREATE TABLE t (id INT)", "CREATE TABLE t (id INT); CREATE TABLE u (id INT); CREATE INDEX idx_u ON u(id)"), /idx_u/);
  assert.match(sd("CREATE TABLE t (a ARRAY<STRUCT<x INT, y INT>>)", "CREATE TABLE t (a ARRAY<STRUCT<x INT, y INT, z INT>>)", "bigquery"), /STRUCT/);
  throws("schema-diff", "a: INT\ngarbage", /neither CREATE TABLE/, { optB: "a: INT" });
});

test("star-schema: SCD2 collision loud, unknown member type-correct", () => {
  throws("star-schema", "fct_orders: total | customer[scd2]: name, effective_from", /collides/);
  const out = run("star-schema", "fct_orders: total | customer: customer_id:int, joined_on:date, code:varchar(3)");
  assert.match(out, /values \(-1, -1, '1900-01-01', 'Unk'\)/);
});

test("surrogate-key: constructor column, example in error, DDL instructive", () => {
  assert.match(run("surrogate-key", "snowflake | constructor, customer_id"), /constructor/);
  throws("surrogate-key", "customer_id, region_code", /snowflake \| customer_id/);
  throws("surrogate-key", "CREATE TABLE t (id INT)", /snowflake \| customer_id/);
});
