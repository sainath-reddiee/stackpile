/* DE deep audit 26 Dec 2026: dbt-soda-lineage (12 tools).
   Audit-failing inputs + naive pastes. Run: node --test tests/de-deep-dbt-soda-lineage.test.mjs */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const decode = (s) => s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
function loadTool(id) {
  const els = {};
  const el = (eid) => (els[eid] ??= { id: eid, value: "", checked: false, style: {}, dataset: {},
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    addEventListener() {}, setAttribute() {}, getAttribute: () => null, appendChild() {},
    querySelector: () => null, querySelectorAll: () => [] });
  const tools = {};
  const ctx = { console, __lazyFill: (i, o) => (tools[i] = o), $: el,
    document: { getElementById: el, querySelector: () => null, querySelectorAll: () => [],
      createElement: () => el("__c"), body: el("__body") },
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    navigator: {}, location: { hash: "", search: "", href: "https://stackpile.dev/" },
    setTimeout, clearTimeout, TextEncoder, TextDecoder, URL, Blob: globalThis.Blob,
    crypto: globalThis.crypto, atob, btoa };
  ctx.window = ctx; ctx.globalThis = ctx; ctx.self = ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, "assets/tools/data-engineering", id + ".js"), "utf8"), ctx, { filename: id });
  const tool = tools[id];
  const html = Array.isArray(tool.extras) ? tool.extras.join("\n") : String(tool.extras || "");
  for (const m of html.matchAll(/<input\b[^>]*\bid="([^"]+)"[^>]*>/g)) {
    const v = m[0].match(/\bvalue="([^"]*)"/); if (v) el(m[1]).value = decode(v[1]);
    if (/\bchecked\b/.test(m[0])) el(m[1]).checked = true;
  }
  for (const m of html.matchAll(/<select\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/select>/g)) {
    const opts = [...m[2].matchAll(/<option\b[^>]*\bvalue="([^"]*)"([^>]*)>/g)];
    const sel = opts.find((o) => /\bselected\b/.test(o[2])) || opts[0];
    if (sel) el(m[1]).value = decode(sel[1]);
  }
  for (const m of html.matchAll(/<textarea\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/textarea>/g))
    el(m[1]).value = decode(m[2]);
  return { tool, el, ctx };
}
function run(id, inp, extras = {}) {
  const { tool, el } = loadTool(id);
  for (const [k, v] of Object.entries(extras)) { el(k).value = String(v); }
  return tool.run(inp ?? tool.sample ?? "");
}

/* dbt-ci */
test("dbt-ci: databricks + spark adapters generate install + profile", () => {
  assert.match(run("dbt-ci", "proj | databricks | main"), /dbt-databricks==/);
  assert.match(run("dbt-ci", "proj | databricks | main"), /type: databricks/);
  assert.match(run("dbt-ci", "proj | spark"), /dbt-spark==/);
});
test("dbt-ci: invalid git branch names are loud", () => {
  for (const b of ["main.", ".main", "a//b", "a.lock", "a@{b}", "HEAD"])
    assert.throws(() => run("dbt-ci", "p | snowflake | " + b), /not a valid git branch/);
  assert.match(run("dbt-ci", "p | snowflake | feature/x-1.2"), /branches: \['feature\/x-1.2'\]/);
});

/* dbt-cloud-cost: sample arithmetic ground truth 800000/1000*0.50 = 400 */
test("dbt-cloud-cost: price_per_1000_runs is actually charged (sample)", () => {
  const o = run("dbt-cloud-cost");
  assert.match(o, /Usage: 800,000 model runs = \$400\.00\/month/);
  assert.match(o, /Total: \$1,600\.00\/month \(\$19,200\.00\/year\)/);
});
test("dbt-cloud-cost: unknown/duplicate keys and fractional seats loud", () => {
  assert.throws(() => run("dbt-cloud-cost", "seats=1\nunknown_key=5"), /Unknown key 'unknown_key'/);
  assert.throws(() => run("dbt-cloud-cost", "seats=1\nseats=2"), /set twice/);
  assert.throws(() => run("dbt-cloud-cost", "seats=2.5"), /whole number/);
  assert.match(run("dbt-cloud-cost", "12 seats at $100 each, 800k model runs"), /Detected: plain-English/);
});

/* dbt-jinja-macro-playground */
test("jinja: ref version is rendered, not dropped; bad kwargs loud", () => {
  assert.match(run("dbt-jinja-macro-playground", "{{ ref('fct_orders', version=2) }}"), /fct_orders_v2/);
  assert.throws(() => run("dbt-jinja-macro-playground", "{{ var('x', default=1) }}"), /no keyword/);
  assert.throws(() => run("dbt-jinja-macro-playground", "{{ ref('a', v=2) }}"), /only version=/);
});

/* dbt-lineage */
test("dbt-lineage: self-loop is cyclic, not in build order", () => {
  const o = run("dbt-lineage", "a: a");
  assert.match(o, /BUILD ORDER \(topological\):\n {2}\(none/);
  assert.match(o, /⚠ CYCLE: a /);
});
test("dbt-lineage: trailing comment, quoted upstream, duplicate definition", () => {
  const o = run("dbt-lineage", "a: b # comment\nb: c");
  assert.match(o, /c → b → a/); assert.doesNotMatch(o, /b # comment/);
  const q = run("dbt-lineage", 'a: "quoted model", b');
  assert.match(q, /"quoted model" -> "a";/); assert.doesNotMatch(q, /""/);
  assert.match(run("dbt-lineage", "fct: stg\nfct: other"), /defined more than once/);
  assert.throws(() => run("dbt-lineage", "a: not a model!"), /not a plain model name/);
});

/* dbt-manifest-lineage (widget-only engine) */
const MANIFEST = { metadata: { project_name: "shop", dbt_version: "1.9.0" }, nodes: {
  "model.shop.stg_orders": { resource_type: "model", name: "stg_orders", package_name: "shop",
    depends_on: { nodes: ["source.shop.raw.orders"] }, tags: ["daily"],
    compiled_code: "select order_id from raw.orders" },
  "model.shop.fct_orders": { resource_type: "model", name: "fct_orders", package_name: "shop",
    depends_on: { nodes: ["model.shop.stg_orders"] },
    compiled_code: "select o.order_id from stg_orders o" } },
  sources: { "source.shop.raw.orders": { resource_type: "source", name: "orders", source_name: "raw" } },
  disabled: {} };
test("manifest: tag:daily+ selects downstream; unknown uid loud", () => {
  const { ctx } = loadTool("dbt-manifest-lineage");
  const A = ctx.__mfAcc, g = A.parseManifestText(JSON.stringify(MANIFEST));
  assert.deepEqual([...A.select(g, "tag:daily+")].sort(),
    ["model.shop.fct_orders", "model.shop.stg_orders"]);
  assert.deepEqual([...A.select(g, "+fct_orders")].sort(),
    ["model.shop.fct_orders", "model.shop.stg_orders", "source.shop.raw.orders"]);
  assert.throws(() => A.impact(g, "nope"), /No node 'nope'/);
  assert.throws(() => A.columnLineage(g, "nope"), /No node 'nope'/);
  assert.equal(A.impact(g, "model.shop.stg_orders").down.size, 1);
});

/* dbt-model naive pastes */
test("dbt-model: CSV header and schema.yml pastes", () => {
  const csv = run("dbt-model", "order_id,customer_id,total\n1,2,3");
  assert.match(csv, /Detected: CSV header/); assert.match(csv, /order_id/);
  const yml = run("dbt-model", "models:\n  - name: orders\n    columns:\n      - name: id\n        data_type: bigint\n      - name: total");
  assert.match(yml, /Detected: dbt schema\.yml/); assert.match(yml, /source\('raw', 'orders'\)/);
});

/* dbt-schema */
test("dbt-schema: DDL/CSV pastes, comma options, quoted accepted values", () => {
  assert.match(run("dbt-schema", "create table orders (id bigint primary key, total numeric(10,2))"),
    /Detected: CREATE TABLE DDL[\s\S]*- name: total/);
  assert.match(run("dbt-schema", "order_id,total\n1,2"), /Detected: CSV header/);
  const o = run("dbt-schema", "orders: status('a,b',c) | kind=source, database=raw, schema=shop");
  assert.match(o, /values: \["a,b", c\]/); assert.match(o, /database: raw/);
  assert.match(run("dbt-schema", "orders: id | kind=source schema=raw"), /sources:/);
});

/* dbt-tests */
test("dbt-tests: DDL/CSV pastes and numeric(10,2) native", () => {
  assert.match(run("dbt-tests", "create table orders (id bigint, total numeric(10,2))"),
    /Detected: CREATE TABLE DDL[\s\S]*data_type: numeric\(10,2\)/);
  assert.match(run("dbt-tests", "id,total,created_on\n1,9.5,2024-01-01"), /Detected: CSV header/);
  assert.match(run("dbt-tests", "total: numeric(10,2)"), /data_type: numeric\(10,2\)/);
});

/* incremental-gen (no defect; pin adapter/strategy validation) */
test("incremental-gen: adapter/strategy matrix validation", () => {
  assert.throws(() => run("incremental-gen", "fct | id | updated_at | raw.t | adapter=bigquery | strategy=delete+insert"),
    /not supported on adapter=bigquery/);
  assert.match(run("incremental-gen", "fct | id | updated_at | raw.t | adapter=databricks"),
    /incremental_strategy='merge'/);
  assert.match(run("incremental-gen",
    "select order_id, updated_at from {{ source('raw','orders') }} where updated_at > (select max(updated_at) from {{ this }})"),
    /unique_key=order_id, watermark=updated_at/);
});

/* openlineage-event-generator */
test("openlineage: strings/comments invent no inputs; quoted names kept", () => {
  assert.match(run("openlineage-event-generator", "insert into t select * from s where x='from fake_table'"),
    /inputs \[s\]/);
  assert.match(run("openlineage-event-generator", "insert into t select * from s -- from comment_table\nwhere x=1 /* join block_table */"),
    /inputs \[s\]/);
  assert.match(run("openlineage-event-generator", 'insert into "My Table" select * from "Raw Orders"'),
    /inputs \[Raw Orders\], outputs \[My Table\]/);
  assert.match(run("openlineage-event-generator", "insert into `my-proj.mart.t` select * from `my-proj.raw.s`"),
    /outputs \[my-proj\.mart\.t\]/);
  const ev = run("openlineage-event-generator");
  const json = JSON.parse(ev.slice(ev.indexOf("\n[\n") + 1, ev.lastIndexOf("]") + 1));
  assert.equal(json[0].eventType, "START");
  assert.deepEqual(json[0].inputs.map((i) => i.name), ["raw.orders", "raw.customers"]);
});

/* soda-gen (no defect; pin YAML quoting) */
test("soda-gen: YAML quoting of values/regex", () => {
  const o = run("soda-gen", "orders: status[values=it's|paid], note[values=yes|no|123]");
  assert.match(o, /valid values: \['it''s', paid\]/);
  assert.match(o, /valid values: \['yes', 'no', '123'\]/);
});

/* sql-lineage */
test("sql-lineage: DOT quoting, aggregate/case columns, update/delete honesty", () => {
  const q = run("sql-lineage", "", { linIn: 'create table "My Table" as select * from "Raw Orders" o' });
  assert.match(q, /"Raw Orders" -> "My Table";/); assert.doesNotMatch(q, /""/);
  const c = run("sql-lineage", "", { linIn: "create table t as select a, count(*) cnt, case when x>1 then 'y' end flag from src group by a,x" });
  assert.match(c, /cnt {2}←/); assert.match(c, /flag {2}← {2}src\.x/);
  const u = run("sql-lineage", "", { linIn: "update mart.t set a=s.a from raw.s s where t.id=s.id" });
  assert.match(u, /a {2}← {2}raw\.s\.a/); assert.doesNotMatch(u, /id {2}←/);
  const d = run("sql-lineage", "", { linIn: "delete from mart.t where id in (select id from raw.s)" });
  assert.match(d, /raw\.s → mart\.t/); assert.doesNotMatch(d, /id {2}←/);
});
test("sql-lineage + dbt-lineage: large graph stays correct", () => {
  const lines = []; for (let i = 1; i < 200; i++) lines.push(`m${i}: m${i - 1}`);
  const o = run("dbt-lineage", lines.join("\n"));
  assert.match(o, /Edges: 199/);
});
