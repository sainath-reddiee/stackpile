/* DE accelerator wave 2: schema-converter + json-ddl rebuild.
   Run: node --test tests/de-acc-schema2-conv.test.mjs */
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
const ctx = { console, __lazyFill: (id, o) => (tools[id] = o) };
ctx.window = ctx; ctx.globalThis = ctx; ctx.$ = el;
vm.createContext(ctx);
for (const f of ["schema-converter", "json-ddl"])
  vm.runInContext(fs.readFileSync(path.join(ROOT, "assets/tools/data-engineering", f + ".js"), "utf8"), ctx, { filename: f });
function run(id, inp, vals = {}) {
  for (const k in els) delete els[k];
  for (const [k, v] of Object.entries(vals)) { el(k).value = String(v); el(k).checked = v === true; }
  return tools[id].run(inp);
}
const sc = (inp, vals = {}) => run("schema-converter", inp, { scTable: "orders", ...vals });
const jd = (inp, vals = {}) => run("json-ddl", inp, vals);
const SAMPLE = tools["schema-converter"].sample;

/* ---------- schema-converter: DDL targets ---------- */
test("sc: postgres native jsonb + NOT NULL from presence; flatten path columns; json strategy", () => {
  const pg = sc(SAMPLE, { scTarget: "postgres" });
  assert.match(pg, /create table orders \(/);
  assert.match(pg, /order_id bigint not null/);
  assert.match(pg, /total decimal\(18,2\) not null/);
  assert.match(pg, /tags text\[\] not null/);
  assert.match(pg, /address jsonb not null/);
  assert.match(pg, /\n  coupon text\n/); // optional: no NOT NULL
  assert.match(pg, /Warnings \(lossy conversions \/ verify\):/);
  assert.match(pg, /address: postgres has no typed struct column/);
  const flat = sc(SAMPLE, { scTarget: "postgres", scNested: "flatten" });
  assert.match(flat, /address_city text not null/);
  assert.match(flat, /address_pin text not null/);
  assert.ok(!/address jsonb/.test(flat), flat);
  const js = sc(SAMPLE, { scTarget: "snowflake", scNested: "json" });
  assert.match(js, /address variant not null/);
  assert.match(js, /tags array\(varchar\)/); // scalar arrays stay typed under json strategy
});
test("sc: snowflake OBJECT/ARRAY typed, bigquery STRUCT/ARRAY, duckdb STRUCT/LIST, mysql json+varchar", () => {
  const sf = sc(SAMPLE, { scTarget: "snowflake" });
  assert.match(sf, /address object\(city varchar not null, pin varchar not null\) not null/);
  assert.match(sf, /total number\(18,2\) not null/);
  assert.match(sf, /structured OBJECT\/ARRAY types enforce inner types/);
  const bq = sc(SAMPLE, { scTarget: "bigquery" });
  assert.match(bq, /address struct<city string not null, pin string not null> not null/);
  assert.match(bq, /tags array<string> not null/);
  assert.match(bq, /total numeric not null/);
  const duck = sc(SAMPLE, { scTarget: "duckdb" });
  assert.match(duck, /address struct\(city varchar, pin varchar\) not null/);
  assert.match(duck, /tags varchar\[\] not null/);
  const my = sc(SAMPLE, { scTarget: "mysql" });
  assert.match(my, /customer varchar\(255\) not null/);
  assert.match(my, /tags json not null/);
  assert.match(my, /address json not null/);
  assert.match(my, /MySQL varchar\(255\) is a guess from samples/);
  assert.match(my, /mysql has no array column/);
  const ss = sc('[{"uid":"550e8400-e29b-41d4-a716-446655440000","at":"2026-12-01T10:00:00Z","t":"10:30:00"}]', { scTarget: "sqlserver" });
  assert.match(ss, /uid uniqueidentifier not null/);
  assert.match(ss, /at datetimeoffset not null/);
  assert.match(ss, /\bt time not null/);
});
test("sc: decimal precision/scale from samples, int widening, reserved quoting per dialect", () => {
  const big = sc('[{"total":12345678901234.123}]', { scTarget: "postgres" });
  assert.match(big, /total decimal\(18,3\)/); // scale 3 from samples beats the scale-2 floor (precision floor 18)
  const bq = sc('[{"total":1.1234567891}]', { scTarget: "bigquery" });
  assert.match(bq, /total bignumeric/);
  assert.match(bq, /exceeds BigQuery NUMERIC\(38,9\)/);
  const q = sc('[{"order":1,"first name":"A","select":"x"}]', { scTarget: "mysql" });
  assert.match(q, /`order` bigint/);
  assert.match(q, /`first name` varchar\(255\)/);
  const q2 = sc('[{"order":1}]', { scTarget: "sqlserver" });
  assert.match(q2, /\[order\] bigint/);
});
test("sc: mixed unions + map inference are loud per column, never first-type", () => {
  const mixed = sc('[{"v":1},{"v":"x"}]', { scTarget: "postgres" });
  assert.match(mixed, /v jsonb/);
  assert.match(mixed, /v: mixed types across samples \(int\/string\)/);
  const mapIn = '[{"attrs":{"a":1,"b":2}},{"attrs":{"c":3,"d":4}}]';
  assert.match(sc(mapIn, { scTarget: "duckdb" }), /attrs map\(varchar, bigint\)/);
  assert.match(sc(mapIn, { scTarget: "bigquery" }), /attrs array<struct<key string, value int64>>/);
  const glue = JSON.parse(sc(mapIn, { scTarget: "glue" }));
  assert.equal(glue.StorageDescriptor.Columns[0].Type, "map<string,bigint>");
  assert.match(glue.Description, /inferred as a map \(string keys, int values\)/);
});

/* ---------- schema-converter: protobuf ---------- */
test("sc: protobuf proto3 — stable numbers, optional, repeated, nested, decimal-as-string", () => {
  const proto = sc(SAMPLE, { scTarget: "protobuf" });
  assert.match(proto, /^syntax = "proto3";/);
  assert.match(proto, /message Orders \{/);
  assert.match(proto, /int32 order_id = 1;/);
  assert.match(proto, /string total = 3; \/\/ decimal\(18,2\) as string/);
  assert.match(proto, /repeated string tags = 6;/);
  assert.match(proto, /message Address \{\n    string city = 1;\n    string pin = 2;\n  \}\n  Address address = 7;/);
  assert.match(proto, /optional string coupon = 8;/);
  assert.match(proto, /protobuf has no decimal type — emitted as string/);
  assert.match(proto, /never renumber/);
});
test("sc: protobuf timestamp import, int64 range, map<>, reserved rename, array of objects", () => {
  const inp = '[{"id":3000000000,"at":"2026-12-01T10:00:00Z","attrs":{"a":1,"b":2},"items":[{"sku":"a","qty":2}]},{"id":4,"at":"2026-12-02T10:00:00Z","attrs":{"c":3,"d":4},"message":"x","items":[]}]';
  const proto = sc(inp, { scTarget: "protobuf", scTable: "events" });
  assert.match(proto, /import "google\/protobuf\/timestamp.proto";/);
  assert.match(proto, /int64 id = 1;/);
  assert.match(proto, /google\.protobuf\.Timestamp at = 2;/);
  assert.match(proto, /map<string, int32> attrs = 3;/);
  assert.match(proto, /message Item \{\n    string sku = 1;\n    int32 qty = 2;/);
  assert.match(proto, /repeated Item items = 4;/);
  assert.match(proto, /optional string message_field = 5;/);
  const flat = sc(SAMPLE, { scTarget: "protobuf", scNested: "flatten" });
  assert.match(flat, /string address_city = 7;/);
  assert.match(flat, /string address_pin = 8;/);
  assert.ok(!/message Address/.test(flat), flat);
  const js = sc(SAMPLE, { scTarget: "protobuf", scNested: "json" });
  assert.match(js, /import "google\/protobuf\/struct.proto";/);
  assert.match(js, /google\.protobuf\.Struct address = 7;/);
});

/* ---------- schema-converter: avro / jsonschema / glue ---------- */
test("sc: avro logical types, money bytes, nested record, map, union", () => {
  const avro = JSON.parse(sc('[{"d":"2026-12-01","at":"2026-12-01T10:00:00Z","uid":"550e8400-e29b-41d4-a716-446655440000","total":9.5,"small":3,"big":3000000000}]', { scTarget: "avro" }));
  const by = Object.fromEntries(avro.fields.map((f) => [f.name, f.type]));
  assert.deepEqual(by.d, { type: "int", logicalType: "date" });
  assert.deepEqual(by.at, { type: "long", logicalType: "timestamp-millis" });
  assert.deepEqual(by.uid, { type: "string", logicalType: "uuid" });
  assert.deepEqual(by.total, { type: "bytes", logicalType: "decimal", precision: 18, scale: 2 });
  assert.equal(by.small, "long"); // avro/glue always widen ints; proto carries int32/int64 range
  assert.equal(by.big, "long");
  const nested = JSON.parse(sc(SAMPLE, { scTarget: "avro" }));
  const addr = nested.fields.find((f) => f.name === "address");
  assert.deepEqual(addr.type.fields.map((f) => f.name), ["city", "pin"]);
  const coupon = nested.fields.find((f) => f.name === "coupon");
  assert.deepEqual(coupon.type, ["null", "string"]);
  assert.equal(coupon.default, null);
});
test("sc: jsonschema nested required, nullable vs optional, map additionalProperties", () => {
  const js = JSON.parse(sc('[{"id":1,"note":null,"addr":{"city":"Pune"}},{"id":2,"note":"x","addr":{"city":"Goa","pin":"403001"},"extra":true}]', { scTarget: "jsonschema" }));
  assert.deepEqual(js.required, ["id", "addr"]); // note is nullable, extra optional
  assert.deepEqual(js.properties.note.type, ["string", "null"]);
  assert.deepEqual(js.properties.addr.required, ["city"]);
  const map = JSON.parse(sc('[{"attrs":{"a":1,"b":2}},{"attrs":{"c":3,"d":4}}]', { scTarget: "jsonschema" }));
  assert.deepEqual(map.properties.attrs, { type: "object", additionalProperties: { type: "integer", format: "int32" } });
});
test("sc: invalid input / target / nested strategy / flatten collision fail loudly", () => {
  assert.throws(() => sc("not json"), /valid JSON/);
  assert.throws(() => sc("[]"), /Paste a JSON object/);
  assert.throws(() => sc("[1,2]"), /every sample must be an object/);
  assert.throws(() => sc("{}"), /no keys/);
  assert.throws(() => sc('[{"a":1}]', { scTarget: "parquet" }), /Unknown target/);
  assert.throws(() => sc('[{"a":1}]', { scNested: "sideways" }), /Unknown nested strategy/);
  assert.throws(() => sc('[{"addr":{"city":"P"},"addr_city":"X"}]', { scNested: "flatten" }), /Flattening collides/);
});

/* ---------- json-ddl ---------- */
test("jd: defaults unchanged — snowflake variant/array, money decimal, widening", () => {
  const out = jd(tools["json-ddl"].sample);
  assert.match(out, /order_id bigint/);
  assert.match(out, /total decimal\(18,2\)/);
  assert.match(out, /tags array/);
  const widen = jd('[{"id":1,"total":10},{"id":2,"total":10.5}]');
  assert.match(widen, /total decimal\(18,2\)/);
  assert.match(widen, /int rows widened into it/);
  assert.match(widen, /Primary-key candidate: id \(unique, present and non-null in all 2 rows\)/);
  const mixed = jd('[{"v":1},{"v":"two"}]');
  assert.match(mixed, /v varchar {2}-- mixed types across rows \(int\+string\) widened to string/);
});
test("jd: nested strategies per dialect — flatten addr_city, variant-json, native STRUCT/ARRAY", () => {
  const nd = '{"id":1,"addr":{"city":"Pune","pin":"411001"},"items":[{"sku":"a","qty":2}]}\n{"id":2,"addr":{"city":"Goa"},"items":[]}';
  const flat = jd(nd, { jdDialect: "postgres", jdNested: "flatten" });
  assert.match(flat, /addr_city text/);
  assert.match(flat, /addr_pin text, {2}-- present in 1\/2 rows/);
  assert.match(flat, /items jsonb/); // arrays of objects cannot flatten
  assert.ok(!/addr jsonb/.test(flat), flat);
  const vj = jd('{"addr":{"city":"Pune"},"items":[{"sku":"a"}]}', { jdDialect: "bigquery", jdNested: "variant-json" });
  assert.match(vj, /addr JSON/);
  assert.match(vj, /items JSON/);
  const bq = jd('{"addr":{"city":"Pune","pin":411001},"items":[{"sku":"a","qty":2}]}', { jdDialect: "bigquery" });
  assert.match(bq, /addr STRUCT<city STRING, pin INT64>/);
  assert.match(bq, /items ARRAY<STRUCT<sku STRING, qty INT64>>/);
  const duck = jd('{"addr":{"city":"Pune"},"items":[{"sku":"a","qty":2}],"tags":["x"]}', { jdDialect: "duckdb" });
  assert.match(duck, /addr STRUCT\(city text\)/);
  assert.match(duck, /items STRUCT\(sku text, qty bigint\)\[\]/);
  const sf = jd('{"addr":{"city":"Pune"},"items":[{"sku":"a","qty":2}]}', { jdDialect: "snowflake" });
  assert.match(sf, /addr variant/);
  assert.match(sf, /typed alternative: OBJECT\(city varchar\)/);
  assert.match(sf, /items array {2}-- Snowflake ARRAY of OBJECT\(sku varchar, qty bigint\)/);
  const pg = jd('{"tags":["a"],"meta":{"x":1}}', { jdDialect: "postgres" });
  assert.match(pg, /tags text\[\]/);
  assert.match(pg, /meta jsonb/);
});
test("jd: varchar(n) hints + NOT NULL option honour presence and nulls", () => {
  const inp = '[{"id":1,"name":"Asha","note":"x"},{"id":2,"name":"Ravi Kumar","note":null}]';
  const out = jd(inp, { jdDialect: "postgres", jdVarchar: "hint", jdNotNull: "on" });
  assert.match(out, /id bigint not null/);
  assert.match(out, /name varchar\(16\) not null/); // longest 10 -> bucket 16
  assert.match(out, /note varchar\(16\) {2}-- null in 1\/2 rows/); // no NOT NULL: explicit null
  assert.match(out, /varchar\(n\) sizes are buckets/);
  const off = jd(inp, { jdDialect: "postgres" });
  assert.ok(!/not null/.test(off), off);
  assert.match(off, /name text/);
  const bq = jd(inp, { jdDialect: "bigquery", jdVarchar: "hint" });
  assert.match(bq, /name STRING/);
  assert.match(bq, /BigQuery STRING has no length parameter/);
});
test("jd: money scale from samples, time/uuid, pk candidate only when unique", () => {
  const out = jd('[{"total":12345678901234.123,"t":"10:30:00"}]', { jdDialect: "postgres" });
  assert.match(out, /total decimal\(18,3\)/);
  assert.match(out, /\bt time/);
  const dup = jd('[{"id":1},{"id":1}]');
  assert.ok(!/Primary-key candidate/.test(dup), dup);
});
test("jd: invalid input / dialect / nested strategy fail loudly", () => {
  assert.throws(() => jd("{}"), /no keys/);
  assert.throws(() => jd("[]"), /Empty array/);
  assert.throws(() => jd("[1,2,3]"), /not a JSON object/);
  assert.throws(() => jd("{not json"), /Invalid JSON/);
  assert.throws(() => jd(""), /Paste a JSON object/);
  assert.throws(() => jd("42"), /JSON primitive/);
  assert.throws(() => jd('{"a":1}', { jdTable: "x; DROP TABLE y" }), /not a plain/);
  assert.throws(() => jd('{"a":1}\n{bad}'), /Line 2 is not valid JSON/);
  assert.throws(() => jd('{"a":1}', { jdDialect: "mysql" }), /Unknown dialect/);
  assert.throws(() => jd('{"a":1}', { jdNested: "sideways" }), /Unknown nested strategy/);
  assert.throws(() => jd('{"addr":{"city":"P"},"addr_city":"X"}', { jdNested: "flatten" }), /Flattening collides/);
});
