/* DE A+B group C: airflow-dag, api-pipeline, avro-schema, data-contract, dbt-schema.
   Static-template -> working: audit defects, messy input, variants, loud failures.
   Run: node --test tests/de-ab-c.test.mjs */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const tools = {};
const ctx = { console, URL, Intl, __lazyFill: (id, obj) => { tools[id] = obj; } };
ctx.window = ctx; ctx.globalThis = ctx;
vm.createContext(ctx);
for (const f of ["airflow-dag", "api-pipeline", "avro-schema", "data-contract", "dbt-schema"])
  vm.runInContext(fs.readFileSync(path.join(ROOT, "assets/tools/data-engineering/" + f + ".js"), "utf8"), ctx, { filename: f });
const run = (id, inp) => tools[id].run(inp);
const pyOk = (code) => execFileSync("python3", ["-c", "import sys; compile(sys.stdin.read(), 'gen.py', 'exec')"], { input: code });
const yamlParse = (txt) => JSON.parse(execFileSync("python3",
  ["-c", "import sys,yaml,json; print(json.dumps(yaml.safe_load(sys.stdin.read())))"],
  { input: txt, encoding: "utf8" }));

/* ---------- airflow-dag ---------- */
test("airflow: sample + chain + fan-out generate parseable Python", () => {
  pyOk(run("airflow-dag", tools["airflow-dag"].sample));
  const out = run("airflow-dag", "etl | 0 2 * * * | extract >> [clean, enrich] >> load");
  pyOk(out);
  assert.match(out, /extract_task >> \[clean_task, enrich_task\] >> load_task/);
  assert.match(out, /def clean\(\*\*context\)/);
});
test("airflow: invalid cron values fail loudly", () => {
  for (const bad of ["99 99 99 99 99", "foo bar baz qux zip", "0 25 * * *", "0 9 * * 5-2",
                     "*/999 * * * *", "*/0 * * * *", "0 9 * FOO *", "0 9 32 * *", "0 9 * * 8"])
    assert.throws(() => run("airflow-dag", `d | ${bad} | t`), /Cron|Schedule/, bad);
});
test("airflow: valid cron shapes pass (names, lists, steps, presets, None)", () => {
  for (const ok of ["30 2 * * 1-5", "0,30 9-17/2 * JAN MON-FRI", "@daily", "@once", "None", "0 0 29 2 *"])
    pyOk(run("airflow-dag", `d | ${ok} | t`));
  assert.match(run("airflow-dag", "d | None | t"), /schedule=None/);
});
test("airflow: keyword / duplicate / malformed task_ids rejected", () => {
  assert.throws(() => run("airflow-dag", "d | @daily | class"), /Python keyword/);
  assert.throws(() => run("airflow-dag", "d | @daily | a >> b >> a"), /appears twice/);
  assert.throws(() => run("airflow-dag", "d | @daily | a >> "), /empty stage/);
  assert.throws(() => run("airflow-dag", "d | @daily | a, b"), /parallel/);
});
test("airflow: options honoured and validated", () => {
  const out = run("airflow-dag", "d | 30 2 * * * | t | retries=5 | tz=Asia/Kolkata | owner=data-team | start=2026-04-01 | tags=etl,orders");
  pyOk(out);
  assert.match(out, /'retries': 5/);
  assert.match(out, /pendulum\.datetime\(2026, 4, 1, tz='Asia\/Kolkata'\)/);
  assert.match(out, /'owner': 'data-team'/);
  assert.match(out, /tags=\['etl', 'orders'\]/);
  assert.throws(() => run("airflow-dag", "d | @daily | t | retries=99"), /over 10/);
  assert.throws(() => run("airflow-dag", "d | @daily | t | tz=Mars/Olympus"), /IANA/);
  assert.throws(() => run("airflow-dag", "d | @daily | t | start=2026-02-30"), /real calendar/);
  assert.throws(() => run("airflow-dag", "d | @daily | t | bogus=1"), /Unknown option/);
  assert.throws(() => run("airflow-dag", "d | @daily | t | retries"), /key=value/);
});

/* ---------- api-pipeline ---------- */
test("api: sample + every pagination/auth variant is parseable Python", () => {
  pyOk(run("api-pipeline", tools["api-pipeline"].sample));
  for (const pg of ["page", "offset", "cursor", "link", "none"])
    for (const au of ["none", "bearer", "api_key", "basic"])
      pyOk(run("api-pipeline", `https://api.example.com/orders | updated_at | pagination=${pg} | auth=${au}`));
});
test("api: garbage / credentialed / non-http URLs rejected", () => {
  assert.throws(() => run("api-pipeline", "not a url at all | updated_at"), /not a valid URL/);
  assert.throws(() => run("api-pipeline", "https://user:secret@api.example.com/x | id"), /embedded credentials/);
  assert.throws(() => run("api-pipeline", "ftp://api.example.com/x | id"), /not http/);
});
test("api: quote injection is escaped into a string literal, not live code", () => {
  const out = run("api-pipeline", "https://x.com/';import os;os.system('id')# | id");
  pyOk(out);
  const base = out.split("\n").find((l) => l.startsWith("BASE ="));
  assert.match(base, /^BASE = "https:[^"]*"$/); /* whole payload inside one quoted literal */
});
test("api: cursor URL auto-detects cursor pagination; stale params stripped", () => {
  const out = run("api-pipeline", "https://api.example.com/orders?cursor=abc&page=3 | id");
  pyOk(out);
  assert.match(out, /Detected cursor pagination/);
  assert.match(out, /params\['cursor'\] = token/);
  assert.ok(!out.includes("cursor=abc"));
  assert.ok(!out.includes("page=3"));
});
test("api: watermark variants, auth env vars, option validation", () => {
  const full = run("api-pipeline", "https://api.example.com/orders | none | auth=bearer");
  pyOk(full);
  // watermark=none: constants are explicitly None and the since param is
  // guarded off (params only gets it when SINCE_PARAM is set) — full load
  assert.match(full, /^SINCE_PARAM = None$/m);
  assert.match(full, /^WATERMARK_FIELD = None$/m);
  assert.match(full, /params = \{SINCE_PARAM: since\} if SINCE_PARAM and since is not None else \{\}/);
  assert.match(full, /env\('API_TOKEN'\)/);
  const since = run("api-pipeline", "https://api.example.com/orders | updated_at | since_param=updated_after | page_size=250");
  pyOk(since);
  assert.match(since, /^SINCE_PARAM = "updated_after"$/m);
  assert.match(since, /params = \{SINCE_PARAM: since\}/);
  assert.match(since, /^PAGE_SIZE = 250$/m);
  assert.match(since, /'per_page': PAGE_SIZE/);
  assert.throws(() => run("api-pipeline", "https://a.com/x | id | pagination=sideways"), /must be page/);
  assert.throws(() => run("api-pipeline", "https://a.com/x | id | auth=oauth"), /must be none/);
  assert.throws(() => run("api-pipeline", "https://a.com/x | id | page_size=0"), /1-1000/);
  assert.throws(() => run("api-pipeline", "https://a.com/x | meta.updated_at"), /plain field name/);
});

/* ---------- avro-schema ---------- */
const avro = (inp) => JSON.parse(run("avro-schema", inp));
test("avro: sample infers; logical types for timestamp/date/uuid", () => {
  const s = avro(tools["avro-schema"].sample);
  assert.deepEqual(s.fields.map((f) => f.name), ["order_id", "customer", "total", "paid", "tags"]);
  const lt = avro('{"ts":"2026-01-01T10:00:00Z","d":"2026-01-01","u":"550e8400-e29b-41d4-a716-446655440000"}');
  assert.deepEqual(lt.fields[0].type, { type: "long", logicalType: "timestamp-millis" });
  assert.deepEqual(lt.fields[1].type, { type: "int", logicalType: "date" });
  assert.deepEqual(lt.fields[2].type, { type: "string", logicalType: "uuid" });
});
test("avro: schema drift across records merges into unions, nothing dropped", () => {
  const s = avro('[{"a":1,"b":"x"},{"a":2,"c":true},{"a":"three","b":null}]');
  const byName = Object.fromEntries(s.fields.map((f) => [f.name, f]));
  assert.deepEqual(Object.keys(byName).sort(), ["a", "b", "c"]);
  assert.deepEqual(byName.a.type, ["int", "string"]); /* small ints infer int, not long (wave-2) */
  assert.deepEqual(byName.b.type, ["null", "string"]); assert.equal(byName.b.default, null);
  assert.deepEqual(byName.c.type, ["null", "boolean"]); assert.equal(byName.c.default, null);
  assert.match(s.doc, /absent from some records/);
});
test("avro: mixed-type arrays and nested record drift merge", () => {
  const s = avro('[{"misc":[1,"two",null],"addr":{"city":"Hyd"}},{"misc":[3.5],"addr":{"city":"Pune","pin":411001}}]');
  const byName = Object.fromEntries(s.fields.map((f) => [f.name, f]));
  assert.deepEqual([...byName.misc.type.items].sort(), ["double", "null", "string"]); /* 1 and 3.5 widen int->double */
  const addrFields = Object.fromEntries(byName.addr.type.fields.map((f) => [f.name, f]));
  assert.deepEqual(addrFields.pin.type, ["null", "int"]); /* 411001 fits int */
});
test("avro: invalid names / empty / garbage fail loudly", () => {
  assert.throws(() => run("avro-schema", '{"order-id":1,"123abc":2,"with space":3,"":4}'), /not valid Avro names/);
  assert.throws(() => run("avro-schema", "[]"), /Empty array/);
  assert.throws(() => run("avro-schema", "[{},{}]"), /empty object/);
  assert.throws(() => run("avro-schema", "[1,2]"), /not an object/);
  assert.throws(() => run("avro-schema", "not json"), /not valid JSON/);
  assert.throws(() => run("avro-schema", "42"), /Paste a JSON object/);
});

/* ---------- data-contract ---------- */
test("contract: sample parses as YAML with honest required flags", () => {
  const y = yamlParse(run("data-contract", tools["data-contract"].sample));
  assert.equal(y.dataset, "orders");
  assert.equal(y.schema.length, 4);
  assert.equal(y.schema[2].type, "decimal(10,2)");
  assert.ok(y.schema.every((c) => c.required === false));
});
test("contract: constraints parsed into fields, not folded into type", () => {
  const y = yamlParse(run("data-contract",
    "orders: id bigint PK, email varchar(255) unique not null, total decimal(10,2) default 0, customer_id bigint references customers(id), note text null, pan varchar(10) pii"));
  const byName = Object.fromEntries(y.schema.map((c) => [c.name, c]));
  assert.equal(byName.id.type, "bigint"); assert.equal(byName.id.primary_key, true); assert.equal(byName.id.required, true);
  assert.equal(byName.email.type, "varchar(255)"); assert.equal(byName.email.unique, true); assert.equal(byName.email.required, true);
  assert.equal(byName.total.default, 0);
  assert.equal(byName.customer_id.references, "customers.id");
  assert.equal(byName.note.required, false);
  assert.equal(byName.pan.classification, "pii");
  const rules = y.quality.map((q) => q.rule);
  assert.ok(rules.includes("no_duplicates_on(id)"));
  assert.ok(rules.includes("email is not null"));
});
test("contract: CREATE TABLE paste, composite PK, options", () => {
  const y = yamlParse(run("data-contract",
    "CREATE TABLE analytics.events (event_id bigint, day date not null, payload variant, PRIMARY KEY (event_id, day)); | owner=growth-team | freshness_hours=6 | availability=99.9 | version=2.1.0"));
  assert.equal(y.dataset, "analytics.events");
  assert.equal(y.owner, "growth-team");
  assert.equal(y.sla.freshness_hours, 6);
  assert.equal(y.version, "2.1.0");
  assert.ok(y.quality.map((q) => q.rule).includes("no_duplicates_on(event_id, day)"));
});
test("contract: duplicates / missing type / unknown constraint fail loudly", () => {
  assert.throws(() => run("data-contract", "orders: id bigint, ID bigint"), /Duplicate column/);
  assert.throws(() => run("data-contract", "orders: id, total"), /no type/);
  assert.throws(() => run("data-contract", "orders: id wibble"), /not a recognised SQL type/);
  assert.throws(() => run("data-contract", "orders: id bigint frobnicate"), /unrecognised constraint/);
  assert.throws(() => run("data-contract", "orders: id bigint | freshness_hours=9999"), /out of range \(0 < value ≤ 8760\)/);
  assert.throws(() => run("data-contract", "garbage"), /CREATE TABLE/);
});

/* ---------- dbt-schema ---------- */
test("dbt: sample parses; exactly one unique (the grain), FK not_null", () => {
  const y = yamlParse(run("dbt-schema", tools["dbt-schema"].sample));
  const cols = Object.fromEntries(y.models[0].columns.map((c) => [c.name, c]));
  assert.deepEqual(cols.order_id.data_tests, ["unique", "not_null"]);
  assert.deepEqual(cols.customer_id.data_tests, ["not_null"]);
  assert.equal(y.models[0].columns.filter((c) => (c.data_tests || []).includes("unique")).length, 1);
});
test("dbt: id + user_id does not double-assert unique", () => {
  const y = yamlParse(run("dbt-schema", "users: id, user_id, email"));
  const cols = Object.fromEntries(y.models[0].columns.map((c) => [c.name, c]));
  assert.ok(cols.id.data_tests.includes("unique"));
  assert.ok(!cols.user_id.data_tests.includes("unique"));
});
test("dbt: accepted values, relationships, typed columns", () => {
  const y = yamlParse(run("dbt-schema",
    "orders: order_id, customer_id->customers.customer_id, status(placed,paid,shipped), total numeric, note string"));
  const cols = Object.fromEntries(y.models[0].columns.map((c) => [c.name, c]));
  const rel = cols.customer_id.data_tests.find((t) => typeof t === "object" && t.relationships);
  assert.equal(rel.relationships.to, "ref('customers')");
  assert.equal(rel.relationships.field, "customer_id");
  const av = cols.status.data_tests.find((t) => typeof t === "object" && t.accepted_values);
  assert.deepEqual(av.accepted_values.values, ["placed", "paid", "shipped"]);
  assert.deepEqual(cols.total.data_tests, ["not_null"]);
  assert.equal(cols.note.data_tests, undefined);
});
test("dbt: source kind with freshness; model rejects source options", () => {
  const y = yamlParse(run("dbt-schema",
    "orders: order_id, loaded_at timestamp | kind=source | database=raw | schema=shopify | loaded_at=loaded_at | freshness_warn_hours=6 | freshness_error_hours=12"));
  const src = y.sources[0];
  assert.equal(src.database, "raw");
  assert.equal(src.loaded_at_field, "loaded_at");
  assert.equal(src.freshness.warn_after.count, 6);
  assert.equal(src.tables[0].name, "orders");
  assert.throws(() => run("dbt-schema", "orders: order_id | database=raw"), /kind=source/);
  assert.throws(() => run("dbt-schema", "orders: order_id | kind=source | freshness_warn_hours=6"), /loaded_at/);
});
test("dbt: case-variant duplicates and bad input fail loudly", () => {
  assert.throws(() => run("dbt-schema", "orders: Order_ID, order_id"), /Duplicate column/);
  assert.throws(() => run("dbt-schema", "orders: status(a,a)"), /listed twice/);
  assert.throws(() => run("dbt-schema", "orders: status()"), /empty value/);
  assert.throws(() => run("dbt-schema", "orders:"), /Use: model_name/);
  assert.throws(() => run("dbt-schema", "orders: order_id | kind=seed"), /must be model or source/);
});
