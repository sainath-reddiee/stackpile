import { test } from "node:test";
import assert from "node:assert";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const Sniff = require("../assets/js/de-input-sniff.js");
const DeAi = require("../assets/js/de-ai-context.js");

// Artifacts from naive-user-friction.md (22 Dec 2026).
const DDL = `CREATE TABLE analytics.orders (
  order_id bigint primary key,
  customer_id bigint not null,
  total number(12,2) not null,
  status varchar(20),
  placed_on timestamp
);`;
const SCHEMA_YML = `version: 2
models:
  - name: orders
    description: Order facts
    columns:
      - name: order_id
        data_tests: [unique, not_null]
      - name: customer_id
        data_tests:
          - relationships:
              to: ref('customers')
              field: customer_id
      - name: status
        data_tests:
          - accepted_values:
              values: [placed, paid, shipped, cancelled]
sources:
  - name: raw
    database: analytics
    schema: raw
    tables:
      - name: orders_raw
        columns:
          - name: id
            data_type: bigint
`;
const SQL = `select o.order_id, o.total, c.name
from raw.orders o
left join raw.customers c on c.customer_id = o.customer_id
where o.placed_on >= '2026-01-01'`;
const CSV = `order_id,customer_id,total,status,placed_on
1,42,99.50,paid,2026-01-01
2,43,10.00,placed,2026-01-02
3,42,55.25,paid,2026-01-03
4,,12.00,cancelled,2026-01-04`;

test("detectFormat: friction artifacts", () => {
  assert.equal(Sniff.detectFormat(DDL).format, "ddl");
  assert.equal(Sniff.detectFormat(SCHEMA_YML).format, "dbt-schema-yml");
  assert.equal(Sniff.detectFormat(SQL).format, "sql-select");
  assert.equal(Sniff.detectFormat(CSV).format, "csv");
  assert.equal(Sniff.detectFormat('{"a":1}').format, "json");
  assert.equal(Sniff.detectFormat('{"a":1}\n{"a":2}').format, "json");
  assert.equal(Sniff.detectFormat("orders topic, 50k msgs/sec, keep 7 days, 3 brokers").format, "english-numbers");
  assert.equal(Sniff.detectFormat("orders.created | 12 | 7 | 3").format, "native-dsl");
  assert.equal(Sniff.detectFormat("orders: order_id, customer_id, total").format, "native-dsl");
  assert.equal(Sniff.detectFormat("").format, "unknown");
  assert.equal(Sniff.detectFormat("hello there friend").format, "unknown");
  for (const txt of [DDL, SCHEMA_YML, SQL, CSV]) {
    const d = Sniff.detectFormat(txt);
    assert.ok(d.confidence >= 0.85, d.format + " confidence " + d.confidence);
    assert.ok(d.evidence.length >= 1);
  }
});

test("parseDDL: table, columns, types, constraints", () => {
  const { tables } = Sniff.parseDDL(DDL);
  assert.equal(tables.length, 1);
  assert.equal(tables[0].name, "analytics.orders");
  assert.deepEqual(tables[0].primaryKey, ["order_id"]);
  assert.deepEqual(tables[0].columns.map((c) => c.name),
    ["order_id", "customer_id", "total", "status", "placed_on"]);
  const total = tables[0].columns[2];
  assert.equal(total.type, "number(12,2)");
  assert.equal(total.nullable, false);
  assert.equal(tables[0].columns[3].nullable, true);
  assert.equal(tables[0].columns[0].primaryKey, true);
  // Nested type + table-level composite PK.
  const t2 = Sniff.parseDDL(
    "create table events (id bigint, region varchar(10), payload struct<a:int,b:string>, primary key (id, region))");
  assert.deepEqual(t2.tables[0].primaryKey, ["id", "region"]);
  assert.equal(t2.tables[0].columns[2].type, "struct<a:int,b:string>");
  assert.throws(() => Sniff.parseDDL("select 1"), /No CREATE TABLE/);
  assert.throws(() => Sniff.parseDDL("create table x (a int"), /unbalanced/);
});

test("parseDbtSchemaYml: models, tests, sources", () => {
  const doc = Sniff.parseDbtSchemaYml(SCHEMA_YML);
  assert.equal(doc.version, 2);
  assert.equal(doc.models.length, 1);
  assert.equal(doc.models[0].name, "orders");
  const cols = Object.fromEntries(doc.models[0].columns.map((c) => [c.name, c]));
  assert.deepEqual(cols.order_id.tests.map((t) => t.name), ["unique", "not_null"]);
  assert.equal(cols.customer_id.tests[0].name, "relationships");
  assert.equal(cols.customer_id.tests[0].args.field, "customer_id");
  assert.deepEqual(cols.status.tests[0].args.values, ["placed", "paid", "shipped", "cancelled"]);
  assert.equal(doc.sources[0].name, "raw");
  assert.equal(doc.sources[0].tables[0].columns[0].dataType, "bigint");
  assert.throws(() => Sniff.parseDbtSchemaYml("foo: bar"), /not a dbt schema|No 'models:'/);
  assert.throws(() => Sniff.parseDbtSchemaYml("version: 2\nmodels:\n\t- name: x"), /tab/);
});

test("parseCSVHeaderRows: type/nullability/enum inference", () => {
  const r = Sniff.parseCSVHeaderRows(CSV);
  assert.equal(r.rowCount, 4);
  const cols = Object.fromEntries(r.columns.map((c) => [c.name, c]));
  assert.equal(cols.order_id.type, "integer");
  assert.equal(cols.order_id.unique, true);
  assert.equal(cols.customer_id.nullable, true);
  assert.equal(cols.total.type, "decimal");
  assert.equal(cols.placed_on.type, "date");
  assert.deepEqual(cols.status.enumValues, ["cancelled", "paid", "placed"]);
  assert.throws(() => Sniff.parseCSVHeaderRows("a,b\n1"), /ragged|fields/);
  assert.throws(() => Sniff.parseCSVHeaderRows("a,a\n1,2"), /twice/);
  assert.throws(() => Sniff.parseCSVHeaderRows("a,b"), /at least one data row/);
});

test("parseEnglishNumbers: kafka + partition evidence", () => {
  const k = Sniff.parseEnglishNumbers("orders topic, 50k msgs/sec, keep 7 days, 3 brokers");
  assert.equal(k.metrics.messagesPerSecond, 50000);
  assert.equal(k.metrics.retentionDays, 7);
  assert.equal(k.metrics.brokers, 3);
  const p = Sniff.parseEnglishNumbers("events table, 2.4B rows, 40 GB/day, retain 90 days, snowflake");
  assert.equal(p.metrics.rows, 2400000000);
  assert.equal(p.metrics.gbPerDay, 40);
  assert.equal(p.metrics.retentionDays, 90);
  const s = Sniff.parseEnglishNumbers("about 2 TB total, replication factor 3, 12 consumers");
  assert.equal(s.metrics.sizeGB, 2048);
  assert.equal(s.metrics.replicationFactor, 3);
  assert.equal(s.metrics.consumers, 12);
  // Bare numbers are never guessed.
  assert.throws(() => Sniff.parseEnglishNumbers("orders 12 7 3"), /No quantities with units/);
});

test("AI convert action: prompt carries sample + paste, ONLY-output rule", () => {
  const tool = { id: "soda-gen", cat: "Data Engineering", name: "Soda Checks Generator",
    desc: "Generate SodaCL checks.", sample: "orders: order_id, customer_id, total, placed_on" };
  const p = DeAi.buildPrompt({
    tool,
    inputs: [
      { label: "Main input", value: SCHEMA_YML },
      { label: "SLA tier", value: "standard" }
    ],
    output: "Error: Column '2' in 'version' is not name[:type][tags]",
    businessContext: "Snowflake + dbt",
    action: "convert"
  });
  assert.equal(p.action, "convert");
  assert.match(p.system, /Return ONLY the converted input/);
  assert.match(p.system, /ERROR:/);
  assert.ok(p.user.includes("sample input (follow this syntax exactly):\norders: order_id, customer_id, total, placed_on"));
  assert.ok(p.user.includes("User paste to convert:\nversion: 2"));
  assert.ok(p.user.includes("accepted_values"));
  assert.ok(p.user.includes("- SLA tier: standard"));
  assert.ok(!p.user.includes("Deterministic tool output:"));
  // Convert is a listed action; extract strips fences, passes plain text.
  assert.ok(DeAi.ACTIONS.some((a) => a.id === "convert"));
  assert.equal(DeAi.extractConvertedInput("```\norders: order_id\n```"), "orders: order_id");
  assert.equal(DeAi.extractConvertedInput("orders: order_id"), "orders: order_id");
});
