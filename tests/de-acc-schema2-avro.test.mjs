/* DE accelerator wave 2: Avro schema generator + Avro/JSON Schema converter.
   Run: node --test tests/de-acc-schema2-avro.test.mjs */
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
for (const f of ["avro-schema", "avro-jsonschema"])
  vm.runInContext(fs.readFileSync(path.join(ROOT, "assets/tools/data-engineering", f + ".js"), "utf8"), ctx, { filename: f });
function run(id, inp, vals = {}) {
  for (const k in els) delete els[k];
  for (const [k, v] of Object.entries(vals)) { el(k).value = String(v); el(k).checked = v === true; }
  return tools[id].run(inp);
}
const field = (schema, name) => schema.fields.find((f) => f.name === name);

/* ---------- identity: titles/descriptions/samples byte-identical ---------- */
test("identity preserved + extras controls exist", () => {
  assert.equal(tools["avro-schema"].name, "Avro Schema Generator");
  assert.equal(tools["avro-schema"].desc, "Infer an Apache Avro record schema from a JSON sample — Kafka payloads and schema-registry work.");
  assert.equal(tools["avro-schema"].sample, '{"order_id":1024,"customer":"Asha","total":249.5,"paid":true,"tags":["etl"]}');
  assert.equal(tools["avro-jsonschema"].name, "Avro ⇄ JSON Schema Converter");
  assert.equal(tools["avro-jsonschema"].desc, "Convert an Avro record schema to a JSON Schema (and note the reverse mapping) — schema-registry and API teams meet here.");
  assert.equal(tools["avro-jsonschema"].sample, '{"type":"record","name":"Order","fields":[{"name":"order_id","type":"long"},{"name":"total","type":"double"},{"name":"paid","type":"boolean"}]}');
  for (const id of ["avName", "avNamespace", "avMoney", "avEnum", "avNullable"])
    assert.ok(tools["avro-schema"].extras.includes(`id="${id}"`), id);
  for (const id of ["ajDirection", "ajName", "ajNamespace", "ajCompat", "optB"])
    assert.ok(tools["avro-jsonschema"].extras.includes(`id="${id}"`), id);
});

/* ---------- avro-schema: sample, money, int/long ---------- */
test("schema: sample infers int (not long) + decimal money", () => {
  const s = JSON.parse(run("avro-schema", tools["avro-schema"].sample));
  assert.equal(s.name, "GeneratedRecord");
  assert.equal(s.namespace, "com.example");
  assert.equal(field(s, "order_id").type, "int");
  assert.deepEqual(field(s, "total").type, { type: "bytes", logicalType: "decimal", precision: 10, scale: 2 });
  assert.equal(field(s, "customer").type, "string");
  assert.equal(field(s, "paid").type, "boolean");
  assert.deepEqual(field(s, "tags").type, { type: "array", items: "string" });
  assert.match(s.doc, /decimal\(precision 10, scale 2\)/);
  assert.match(s.doc, /aliases/);
});
test("schema: int vs long by range, mixed widens to long, float to double", () => {
  const s = JSON.parse(run("avro-schema", JSON.stringify([
    { small: 5, big: 3000000000, mixed: 1, ratio: 0.5, neg: -2147483648 },
    { small: 2147483647, big: 6, mixed: 4000000000, ratio: 2, neg: -2147483649 },
  ])));
  assert.equal(field(s, "small").type, "int");
  assert.equal(field(s, "big").type, "long");
  assert.equal(field(s, "mixed").type, "long");
  assert.equal(field(s, "ratio").type, "double");
  assert.equal(field(s, "neg").type, "long");
});
test("schema: money precision/scale from samples; double mode is lossy-labelled", () => {
  const rows = JSON.stringify([{ unit_price: 123456789.123 }, { unit_price: 1.5 }]);
  const s = JSON.parse(run("avro-schema", rows));
  assert.deepEqual(field(s, "unit_price").type, { type: "bytes", logicalType: "decimal", precision: 12, scale: 3 });
  const d = JSON.parse(run("avro-schema", rows, { avMoney: "double" }));
  assert.equal(field(d, "unit_price").type, "double");
  assert.match(d.doc, /cannot represent most decimal amounts/);
  // integer money still decimal in decimal mode
  const i = JSON.parse(run("avro-schema", '[{"balance":100},{"balance":250}]'));
  assert.equal(field(i, "balance").type.logicalType, "decimal");
  assert.equal(field(i, "balance").type.scale, 2);
  // non-money float stays double, camelCase money hint works
  const c = JSON.parse(run("avro-schema", '{"totalAmount":9.99,"score":1.5}'));
  assert.equal(field(c, "totalAmount").type.logicalType, "decimal");
  assert.equal(field(c, "score").type, "double");
});
test("schema: record name / namespace extras + loud validation", () => {
  const s = JSON.parse(run("avro-schema", '{"id":1}', { avName: "OrderEvent", avNamespace: "com.acme.orders" }));
  assert.equal(s.name, "OrderEvent");
  assert.equal(s.namespace, "com.acme.orders");
  const bare = JSON.parse(run("avro-schema", '{"id":1}', { avNamespace: "-" }));
  assert.equal(bare.namespace, undefined);
  assert.throws(() => run("avro-schema", '{"id":1}', { avName: "Order Event" }), /not a valid Avro name/);
  assert.throws(() => run("avro-schema", '{"id":1}', { avNamespace: "com..example" }), /Namespace .* is not valid/);
  assert.throws(() => run("avro-schema", '{"order-id":1,"total":2}'), /'order-id' are not valid Avro names/);
  assert.throws(() => run("avro-schema", "not json"), /not valid JSON/);
  assert.throws(() => run("avro-schema", "[]"), /Empty array/);
  assert.throws(() => run("avro-schema", "[1,2]"), /not an object/);
});

/* ---------- avro-schema: logical types, enum, map, unions ---------- */
test("schema: timestamp millis/micros, local timestamp, date, time, uuid", () => {
  const s = JSON.parse(run("avro-schema", JSON.stringify([{
    created_at: "2026-12-22T10:00:00.123Z",
    precise_at: "2026-12-22T10:00:00.123456+05:30",
    local_at: "2026-12-22T10:00:00",
    day: "2026-12-22", at: "10:30:00.5", at_us: "10:30:00.123456",
    uid: "550e8400-e29b-41d4-a716-446655440000",
    bad_day: "2026-02-30",
  }])));
  assert.deepEqual(field(s, "created_at").type, { type: "long", logicalType: "timestamp-millis" });
  assert.deepEqual(field(s, "precise_at").type, { type: "long", logicalType: "timestamp-micros" });
  assert.deepEqual(field(s, "local_at").type, { type: "long", logicalType: "local-timestamp-millis" });
  assert.deepEqual(field(s, "day").type, { type: "int", logicalType: "date" });
  assert.deepEqual(field(s, "at").type, { type: "int", logicalType: "time-millis" });
  assert.deepEqual(field(s, "at_us").type, { type: "long", logicalType: "time-micros" });
  assert.deepEqual(field(s, "uid").type, { type: "string", logicalType: "uuid" });
  assert.equal(field(s, "bad_day").type, "string");
  assert.match(s.doc, /no timezone/);
  assert.match(s.doc, /impossible calendar value/);
});
test("schema: enum inference with default symbol; off switch; no enum from names", () => {
  const rows = JSON.stringify([
    { status: "PENDING", customer: "Asha" }, { status: "PAID", customer: "Asha" },
    { status: "PENDING", customer: "Ravi" }, { status: "SHIPPED", customer: "Asha" },
  ]);
  const s = JSON.parse(run("avro-schema", rows));
  const st = field(s, "status").type;
  assert.equal(st.type, "enum");
  assert.equal(st.name, "StatusEnum");
  assert.deepEqual(st.symbols, ["PENDING", "PAID", "SHIPPED"]);
  assert.equal(st.default, "PENDING"); // most frequent
  assert.equal(field(s, "customer").type, "string");
  const off = JSON.parse(run("avro-schema", rows, { avEnum: "off" }));
  assert.equal(field(off, "status").type, "string");
  // fewer than 3 records: no enum
  const two = JSON.parse(run("avro-schema", '[{"status":"PENDING"},{"status":"PAID"}]'));
  assert.equal(field(two, "status").type, "string");
});
test("schema: map inference for key-varying objects; record kept when keys stable", () => {
  const s = JSON.parse(run("avro-schema", JSON.stringify([
    { id: 1, attrs: { color: "red", size: "L" }, customer: { name: "Asha", email: "a@x.io" } },
    { id: 2, attrs: { material: "cotton", brand: "x" }, customer: { name: "Ravi", email: "r@x.io" } },
    { id: 3, attrs: { origin: "IN", weight: "2kg" }, customer: { name: "Meera", phone: "123" } },
    { id: 4, attrs: { finish: "matte", care: "wash" }, customer: { name: "Kiran", email: "k@x.io" } },
  ])));
  assert.deepEqual(field(s, "attrs").type, { type: "map", values: "string" });
  assert.match(s.doc, /inferred as a map/);
  const cust = field(s, "customer").type;
  assert.equal(cust.type, "record");
  assert.equal(cust.name, "CustomerRecord");
  assert.deepEqual(field(cust, "email").type, ["null", "string"]);
  assert.equal(field(cust, "email").default, null);
  // data-like keys in a single record -> map, not a bad-name throw
  const m = JSON.parse(run("avro-schema", '{"id":1,"monthly":{"2026-01":10,"2026-02":20}}'));
  assert.deepEqual(field(m, "monthly").type, { type: "map", values: "int" });
});
test("schema: nullable-by-default, absent/null fields, mixed-type unions, nested arrays/records", () => {
  const rows = JSON.stringify([
    { id: 1, note: "hi", line_items: [{ sku: "a", qty: 1 }], ref: "x" },
    { id: 2, note: null, line_items: [{ sku: "b", qty: 2 }], ref: 42 },
    { id: 3, line_items: [], ref: "y" },
  ]);
  const s = JSON.parse(run("avro-schema", rows));
  assert.deepEqual(field(s, "note").type, ["null", "string"]);
  assert.equal(field(s, "note").default, null);
  assert.deepEqual(field(s, "ref").type, ["string", "int"]);
  const items = field(s, "line_items").type;
  assert.equal(items.type, "array");
  assert.equal(items.items.type, "record");
  assert.equal(items.items.name, "LineItemRecord");
  assert.equal(field(items.items, "qty").type, "int");
  const all = JSON.parse(run("avro-schema", '{"id":1,"name":"x"}', { avNullable: "on" }));
  assert.deepEqual(field(all, "id").type, ["null", "int"]);
  assert.equal(field(all, "id").default, null);
  assert.deepEqual(field(all, "name").type, ["null", "string"]);
});
test("schema: bytes only on strong base64 evidence", () => {
  const b64 = "aGVsbG8gd29ybGQhISEhISE=";
  const s = JSON.parse(run("avro-schema", JSON.stringify([{ payload_b64: b64, description: b64 }])));
  assert.equal(field(s, "payload_b64").type, "bytes");
  assert.equal(field(s, "description").type, "string");
});

/* ---------- avro -> JSON Schema ---------- */
test("a2j: sample, required, int64/double formats", () => {
  const s = JSON.parse(run("avro-jsonschema", tools["avro-jsonschema"].sample));
  assert.equal(s.title, "Order");
  assert.equal(s.properties.order_id.format, "int64");
  assert.equal(s.properties.total.format, "double");
  assert.deepEqual(s.required, ["order_id", "total", "paid"]);
});
test("a2j: named refs -> $defs/$ref, nullable keeps null, default not required", () => {
  const s = JSON.parse(run("avro-jsonschema", JSON.stringify({
    type: "record", name: "Order", namespace: "com.example", doc: "An order.",
    fields: [
      { name: "id", type: "long", doc: "Primary key." },
      { name: "customer", type: { type: "record", name: "Customer", fields: [
        { name: "name", type: "string" },
        { name: "email", type: ["null", "string"], default: null },
        { name: "tier", type: "string", default: "basic" },
      ] } },
      { name: "billing", type: "Customer" },
      { name: "note", type: ["null", "string"], default: null },
      { name: "maybe", type: ["null", "int"] },
      { name: "status", type: { type: "enum", name: "Status", symbols: ["PENDING", "PAID"], default: "PENDING" }, default: "PENDING" },
      { name: "total", type: { type: "bytes", logicalType: "decimal", precision: 12, scale: 2 } },
      { name: "created_at", type: { type: "long", logicalType: "timestamp-millis" } },
      { name: "tags", type: { type: "array", items: "string" } },
      { name: "attrs", type: { type: "map", values: "long" } },
      { name: "hash", type: { type: "fixed", name: "Hash", size: 16 } },
    ],
  })));
  assert.equal(s.description, "An order.");
  assert.match(s.properties.id.description, /^Primary key\./);
  assert.deepEqual(s.properties.customer, { $ref: "#/$defs/com.example.Customer" });
  assert.deepEqual(s.properties.billing, { $ref: "#/$defs/com.example.Customer" });
  const cust = s.$defs["com.example.Customer"];
  assert.deepEqual(cust.required, ["name"]); // email + tier have defaults
  assert.deepEqual(cust.properties.email.type, ["null", "string"]);
  assert.equal(cust.properties.tier.default, "basic");
  assert.deepEqual(s.properties.note.type, ["null", "string"]);
  assert.equal(s.properties.note.default, null);
  assert.deepEqual(s.properties.maybe.anyOf.map((b) => b.type), ["null", "integer"]); // null preserved, int32 format kept
  assert.ok(s.required.includes("maybe")); // nullable but no default -> present-required
  assert.ok(!s.required.includes("note"));
  assert.ok(!s.required.includes("status"));
  assert.deepEqual(s.$defs["com.example.Status"].enum, ["PENDING", "PAID"]);
  assert.equal(s.properties.status.default, "PENDING");
  assert.equal(s.properties.total["x-avro-precision"], 12);
  assert.equal(s.properties.total["x-avro-scale"], 2);
  assert.equal(s.properties.created_at.format, "date-time");
  assert.equal(s.properties.attrs.additionalProperties.format, "int64");
  assert.equal(s.$defs["com.example.Hash"]["x-avro-fixedSize"], 16);
});
test("a2j: recursive record resolves through $defs; loud on invalid Avro", () => {
  const s = JSON.parse(run("avro-jsonschema", JSON.stringify({
    type: "record", name: "Node",
    fields: [{ name: "value", type: "string" }, { name: "next", type: ["null", "Node"], default: null }],
  })));
  assert.ok(s.$defs.Node);
  assert.match(JSON.stringify(s.properties.next), /\$defs\/Node/);
  assert.throws(() => run("avro-jsonschema", '{"type":"record","name":"O","fields":[{"name":"c","type":"Missing"}]}'),
    /undefined named type 'Missing'/);
  assert.throws(() => run("avro-jsonschema", '{"type":"record","name":"O","fields":[{"name":"a","type":["string","string"]}]}'),
    /two 'string' branches/);
  assert.throws(() => run("avro-jsonschema", '{"type":"record","name":"O","fields":[{"name":"a","type":["null","string"],"default":"x"}]}'),
    /default must be null/);
  assert.throws(() => run("avro-jsonschema", '{"type":"record","name":"O","fields":[{"name":"a","type":"int"},{"name":"a","type":"int"}]}'),
    /duplicate field/);
  assert.throws(() => run("avro-jsonschema", '{"type":"record","name":"O","fields":[{"name":"a","type":{"type":"bytes","logicalType":"decimal","precision":2,"scale":5}}]}'),
    /decimal scale/);
});

/* ---------- JSON Schema -> Avro ---------- */
test("j2a: reverse conversion exact (required, enum, formats, map, nested)", () => {
  const s = JSON.parse(run("avro-jsonschema", JSON.stringify({
    $schema: "https://json-schema.org/draft/2020-12/schema", title: "Order", type: "object",
    required: ["id", "status"],
    properties: {
      id: { type: "integer", format: "int64" },
      qty: { type: "integer", format: "int32" },
      total: { type: "number" },
      status: { type: "string", enum: ["PENDING", "PAID"], default: "PENDING" },
      email: { type: ["string", "null"] },
      created_at: { type: "string", format: "date-time" },
      day: { type: "string", format: "date" },
      uid: { type: "string", format: "uuid" },
      items: { type: "array", items: { type: "object", required: ["sku"], properties: { sku: { type: "string" }, qty: { type: "integer", minimum: 0, maximum: 100 } } } },
      attrs: { type: "object", additionalProperties: { type: "string" } },
    },
  }), { ajNamespace: "com.example" }));
  assert.equal(s.name, "Order");
  assert.equal(s.namespace, "com.example");
  assert.equal(field(s, "id").type, "long");
  assert.deepEqual(field(s, "qty").type, ["null", "int"]);
  assert.deepEqual(field(s, "total").type, ["null", "double"]);
  const st = field(s, "status");
  assert.equal(st.type.type, "enum");
  assert.deepEqual(st.type.symbols, ["PENDING", "PAID"]);
  assert.equal(st.default, "PENDING");
  assert.deepEqual(field(s, "email").type, ["null", "string"]);
  assert.equal(field(s, "email").default, null);
  assert.deepEqual(field(s, "created_at").type, ["null", { type: "long", logicalType: "timestamp-millis" }]);
  assert.deepEqual(field(s, "day").type[1], { type: "int", logicalType: "date" });
  assert.deepEqual(field(s, "uid").type[1], { type: "string", logicalType: "uuid" });
  const items = field(s, "items").type[1];
  assert.equal(items.items.name, "ItemRecord");
  assert.deepEqual(field(items.items, "qty").type, ["null", "int"]); // bounds -> int
  assert.deepEqual(field(s, "attrs").type, ["null", { type: "map", values: "string" }]);
});
test("j2a: anyOf/oneOf unions, $defs/$ref reuse + recursion, name/namespace extras", () => {
  const s = JSON.parse(run("avro-jsonschema", JSON.stringify({
    type: "object", required: ["id", "ref"],
    properties: {
      id: { type: "string" },
      ref: { anyOf: [{ type: "string" }, { type: "integer", format: "int32" }, { type: "null" }] },
      home: { $ref: "#/$defs/Address" },
      work: { $ref: "#/$defs/Address" },
    },
    $defs: { Address: { type: "object", required: ["city"], properties: { city: { type: "string" }, zip: { type: "string" } } } },
  }), { ajName: "CustomerEvent", ajNamespace: "com.acme" }));
  assert.equal(s.name, "CustomerEvent");
  assert.equal(s.namespace, "com.acme");
  assert.deepEqual(field(s, "ref").type, ["string", "int", "null"]);
  assert.equal(field(s, "home").type[1].name, "AddressRecord");
  assert.equal(field(s, "work").type[1], "AddressRecord"); // reference, not redefinition
  const tree = JSON.parse(run("avro-jsonschema", JSON.stringify({
    title: "Tree", type: "object", required: ["value"],
    properties: { value: { type: "string" }, child: { $ref: "#/$defs/Node" } },
    $defs: { Node: { type: "object", required: ["value"], properties: { value: { type: "string" }, next: { $ref: "#/$defs/Node" } } } },
  })));
  assert.equal(field(tree, "child").type[1].name, "NodeRecord");
  assert.deepEqual(field(field(tree, "child").type[1], "next").type, ["null", "NodeRecord"]);
});
test("j2a: loud on unsupported constructs and invalid names/symbols", () => {
  assert.throws(() => run("avro-jsonschema", '{"type":"object","allOf":[{"type":"object","properties":{"a":{"type":"string"}}}]}'),
    /Unsupported JSON Schema construct 'allOf'/);
  assert.throws(() => run("avro-jsonschema", '{"type":"object","patternProperties":{"^x":{"type":"string"}}}'),
    /patternProperties/);
  assert.throws(() => run("avro-jsonschema", '{"type":"object","properties":{"status":{"type":"string","enum":["in-progress","done"]}}}'),
    /not valid Avro symbols/);
  assert.throws(() => run("avro-jsonschema", '{"type":"object","properties":{"order-id":{"type":"string"}}}'),
    /not valid Avro field names/);
  assert.throws(() => run("avro-jsonschema", '{"type":"object","properties":{"a":{"type":"string"}},"additionalProperties":{"type":"string"}}'),
    /cannot also be an open map/);
  assert.throws(() => run("avro-jsonschema", '{"type":"object","required":["ghost"],"properties":{"a":{"type":"string"}}}'),
    /not in properties/);
  assert.throws(() => run("avro-jsonschema", '{"$ref":"https://example.com/schema.json"}'),
    /External \$ref/);
});
test("round-trip: Avro decimal + nullable survive Avro -> JSON -> Avro", () => {
  const avro = {
    type: "record", name: "Order", namespace: "com.example",
    fields: [
      { name: "id", type: "long" },
      { name: "total", type: { type: "bytes", logicalType: "decimal", precision: 12, scale: 2 } },
      { name: "note", type: ["null", "string"], default: null },
    ],
  };
  const json = run("avro-jsonschema", JSON.stringify(avro));
  const back = JSON.parse(run("avro-jsonschema", json));
  assert.equal(back.name, "Order");
  assert.equal(field(back, "id").type, "long");
  assert.deepEqual(field(back, "total").type, { type: "bytes", logicalType: "decimal", precision: 12, scale: 2 });
  assert.deepEqual(field(back, "note").type, ["null", "string"]);
  assert.equal(field(back, "note").default, null);
});

/* ---------- compatibility matrix ---------- */
const rec = (fields, extra = {}) => JSON.stringify({ type: "record", name: "Order", ...extra, fields });
function verdicts(newS, oldS, mode) {
  const out = run("avro-jsonschema", newS, mode ? { optB: oldS, ajCompat: mode } : { optB: oldS });
  const get = (m) => {
    const mm = out.match(new RegExp(m + " \\([^)]*\\): (PASS|FAIL)"));
    return mm && mm[1];
  };
  return { out, back: get("BACKWARD"), fwd: get("FORWARD"),
    full: (out.match(/FULL \(both directions\): (PASS|FAIL)/) || [])[1] };
}
test("compat: field added with/without default, field removed", () => {
  const oldS = rec([{ name: "id", type: "int" }]);
  let v = verdicts(rec([{ name: "id", type: "int" }, { name: "note", type: ["null", "string"], default: null }]), oldS);
  assert.deepEqual([v.back, v.fwd, v.full], ["PASS", "PASS", "PASS"]);
  assert.match(v.out, /filled from its default/);
  v = verdicts(rec([{ name: "id", type: "int" }, { name: "email", type: "string" }]), oldS);
  assert.deepEqual([v.back, v.fwd, v.full], ["FAIL", "PASS", "FAIL"]);
  assert.match(v.out, /Order\.email: reader requires this field/);
  // removed: old field had a default -> both pass; without -> FORWARD fails
  const oldDef = rec([{ name: "id", type: "int" }, { name: "note", type: ["null", "string"], default: null }]);
  v = verdicts(oldS, oldDef);
  assert.deepEqual([v.back, v.fwd], ["PASS", "PASS"]);
  const oldNoDef = rec([{ name: "id", type: "int" }, { name: "note", type: "string" }]);
  v = verdicts(oldS, oldNoDef);
  assert.deepEqual([v.back, v.fwd], ["PASS", "FAIL"]);
});
test("compat: type widening int->long->double, narrowing, string<->bytes", () => {
  const oldS = rec([{ name: "id", type: "int" }, { name: "amt", type: "long" }, { name: "s", type: "string" }]);
  let v = verdicts(rec([{ name: "id", type: "long" }, { name: "amt", type: "double" }, { name: "s", type: "bytes" }]), oldS);
  assert.equal(v.back, "PASS");
  assert.equal(v.fwd, "FAIL"); // old int reader cannot read new long
  assert.match(v.out, /type widened int -> long/);
  v = verdicts(rec([{ name: "id", type: "int" }]), rec([{ name: "id", type: "long" }]));
  assert.deepEqual([v.back, v.fwd], ["FAIL", "PASS"]);
  // string<->bytes alone is FULL compatible
  v = verdicts(rec([{ name: "s", type: "bytes" }]), rec([{ name: "s", type: "string" }]));
  assert.deepEqual([v.back, v.fwd, v.full], ["PASS", "PASS", "PASS"]);
  // unrelated change breaks both
  v = verdicts(rec([{ name: "id", type: "string" }]), rec([{ name: "id", type: "int" }]));
  assert.deepEqual([v.back, v.fwd], ["FAIL", "FAIL"]);
});
test("compat: enum symbols added/removed, enum default rescues", () => {
  const en = (symbols, def) => ({ type: "enum", name: "Status", symbols, ...(def ? { default: def } : {}) });
  let v = verdicts(rec([{ name: "status", type: en(["PENDING", "PAID", "SHIPPED"]) }]),
                   rec([{ name: "status", type: en(["PENDING", "PAID"]) }]));
  assert.deepEqual([v.back, v.fwd], ["PASS", "FAIL"]);
  assert.match(v.out, /SHIPPED do not exist in the reader enum/);
  // old enum has a default -> FORWARD rescued
  v = verdicts(rec([{ name: "status", type: en(["PENDING", "PAID", "SHIPPED"]) }]),
               rec([{ name: "status", type: en(["PENDING", "PAID"], "PENDING") }]));
  assert.deepEqual([v.back, v.fwd], ["PASS", "PASS"]);
  // symbol removed in new -> BACKWARD fails unless new enum has default
  v = verdicts(rec([{ name: "status", type: en(["PENDING"]) }]),
               rec([{ name: "status", type: en(["PENDING", "PAID"]) }]));
  assert.deepEqual([v.back, v.fwd], ["FAIL", "PASS"]);
  v = verdicts(rec([{ name: "status", type: en(["PENDING"], "PENDING") }]),
               rec([{ name: "status", type: en(["PENDING", "PAID"]) }]));
  assert.deepEqual([v.back, v.fwd], ["PASS", "PASS"]);
});
test("compat: union branch changes, renames with/without aliases, decimal scale", () => {
  let v = verdicts(rec([{ name: "note", type: ["null", "string"], default: null }]),
                   rec([{ name: "note", type: "string" }]));
  assert.deepEqual([v.back, v.fwd], ["PASS", "FAIL"]);
  v = verdicts(rec([{ name: "note", type: "string" }]),
               rec([{ name: "note", type: ["null", "string"], default: null }]));
  assert.deepEqual([v.back, v.fwd], ["FAIL", "PASS"]);
  // field rename: alias on new field saves BACKWARD
  v = verdicts(rec([{ name: "customer_name", type: "string", aliases: ["cust_name"] }]),
               rec([{ name: "cust_name", type: "string" }]));
  assert.equal(v.back, "PASS");
  assert.match(v.out, /via reader alias/);
  v = verdicts(rec([{ name: "customer_name", type: "string" }]),
               rec([{ name: "cust_name", type: "string" }]));
  assert.equal(v.back, "FAIL");
  // record rename without alias breaks; with alias passes BACKWARD
  const renamed = JSON.stringify({ type: "record", name: "OrderV2", fields: [{ name: "id", type: "int" }] });
  v = verdicts(renamed, rec([{ name: "id", type: "int" }]));
  assert.deepEqual([v.back, v.fwd], ["FAIL", "FAIL"]);
  assert.match(v.out, /record name changed/);
  const renamedAlias = JSON.stringify({ type: "record", name: "OrderV2", aliases: ["Order"], fields: [{ name: "id", type: "int" }] });
  v = verdicts(renamedAlias, rec([{ name: "id", type: "int" }]));
  assert.equal(v.back, "PASS");
  // decimal scale change breaks both
  const dec = (scale) => rec([{ name: "total", type: { type: "bytes", logicalType: "decimal", precision: 12, scale } }]);
  v = verdicts(dec(4), dec(2));
  assert.deepEqual([v.back, v.fwd], ["FAIL", "FAIL"]);
  assert.match(v.out, /decimal scale changed 2 -> 4/);
});
test("compat: mode select, nested record change, mode without old schema is loud", () => {
  const oldS = rec([{ name: "id", type: "int" }]);
  const newS = rec([{ name: "id", type: "int" }, { name: "email", type: "string" }]);
  const out = run("avro-jsonschema", newS, { optB: oldS, ajCompat: "BACKWARD" });
  assert.match(out, /BACKWARD \(new schema reads data written by old\): FAIL/);
  assert.match(out, /FORWARD would be: PASS/);
  assert.throws(() => run("avro-jsonschema", newS, { ajCompat: "FULL" }), /\(OLD\) schema box is empty/);
  // nested: field added without default inside a nested record breaks BACKWARD
  const nest = (extra) => rec([{ name: "customer", type: { type: "record", name: "Customer",
    fields: [{ name: "name", type: "string" }, ...extra] } }]);
  const v = verdicts(nest([{ name: "email", type: "string" }]), nest([]));
  assert.equal(v.back, "FAIL");
  assert.match(v.out, /Order\.customer\.email/);
  // no second schema -> pure JSON out, no report appended
  const plain = run("avro-jsonschema", tools["avro-jsonschema"].sample);
  assert.doesNotMatch(plain, /Compatibility check/);
  JSON.parse(plain);
});
