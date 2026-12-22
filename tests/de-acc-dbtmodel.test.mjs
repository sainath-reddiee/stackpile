/* Accelerator rebuild tests: dbt-model + dbt-tests, 22 Dec 2026.
   Run: node --test tests/de-acc-dbtmodel.test.mjs */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");
const els = {};
function el(id){ if(!els[id]) els[id]={id,value:""}; return els[id]; }
function setVals(obj){ for(const k in els) delete els[k]; for(const [k,v] of Object.entries(obj)) el(k).value=String(v); }
const tools = {};
const ctx = { console, __lazyFill:(id,obj)=>{tools[id]=obj;}, $:el };
ctx.window=ctx; vm.createContext(ctx);
for (const f of ["dbt-model","dbt-tests"])
  vm.runInContext(read("assets/tools/data-engineering/"+f+".js"),ctx,{filename:f});
const run=(id,inp)=>tools[id].run(inp);
const yamlOk=(code)=>execFileSync("python3",["-c","import sys,yaml;yaml.safe_load(sys.stdin.read())"],{input:code});

/* ---------- dbt-model ---------- */
test("model: sample table + view + ephemeral",()=>{
  setVals({});
  const out=run("dbt-model",tools["dbt-model"].sample);
  assert.match(out,/\{\{ config\(materialized='table'\) \}\}/);
  assert.match(out,/source\('raw', 'orders'\)/);
  setVals({dbtMat:"ephemeral"});
  assert.match(run("dbt-model",tools["dbt-model"].sample),/materialized='ephemeral'[\s\S]*inlined as a CTE/);
});
test("model: composite unique_key + >= watermark (audit gaps)",()=>{
  setVals({dbtMat:"incremental",dbtKey:"order_id, line_no",dbtLookback:"3"});
  const out=run("dbt-model","order_lines: order_id, line_no, qty, updated_at");
  assert.match(out,/unique_key=\['order_id', 'line_no'\]/);
  assert.match(out,/incremental_strategy='merge'/);
  assert.match(out,/where updated_at >= dateadd\(day, -3,/);
  assert.ok(!/updated_at > \(/.test(out),out);
});
test("model: adapter strategies — BQ insert_overwrite, delete+insert, append",()=>{
  setVals({dbtMat:"incremental",dbtAdapter:"bigquery",dbtPartition:"placed_on:date",dbtCluster:"customer_id"});
  assert.throws(()=>run("dbt-model","orders: order_id, customer_id, placed_on"),/partition_by 'placed_on:date' is not one of the columns/);
  setVals({dbtMat:"incremental",dbtAdapter:"bigquery",dbtPartition:"placed_on",dbtCluster:"customer_id"});
  const bq=run("dbt-model","orders: order_id:bigint, customer_id:bigint, placed_on:date, updated_at:timestamp");
  assert.match(bq,/incremental_strategy='insert_overwrite'/);
  assert.match(bq,/partition_by=\{'field': 'placed_on', 'data_type': 'date', 'granularity': 'day'\}/);
  assert.match(bq,/cluster_by=\['customer_id'\]/);
  setVals({dbtMat:"incremental",dbtAdapter:"postgres",dbtStrategy:"delete+insert",dbtLookback:"7"});
  const pg=run("dbt-model","orders: order_id, total, updated_at");
  assert.match(pg,/incremental_strategy='delete\+insert'/);
  assert.match(pg,/interval '7 days'/);
  setVals({dbtMat:"incremental",dbtStrategy:"append"});
  const ap=run("dbt-model","events: event_id, payload, created_at");
  assert.match(ap,/incremental_strategy='append'/);
  assert.ok(!/unique_key/.test(ap),ap);
});
test("model: invalid combos fail loudly",()=>{
  const inp="orders: order_id, customer_id, total, placed_on";
  setVals({dbtMat:"incremental",dbtAdapter:"bigquery",dbtStrategy:"insert_overwrite"});
  assert.throws(()=>run("dbt-model",inp),/insert_overwrite without partition_by/);
  setVals({dbtMat:"incremental",dbtAdapter:"snowflake",dbtStrategy:"insert_overwrite"});
  assert.throws(()=>run("dbt-model",inp),/BigQuery \(and Spark\) strategy/);
  setVals({dbtMat:"incremental",dbtAdapter:"bigquery",dbtStrategy:"delete+insert"});
  assert.throws(()=>run("dbt-model",inp),/does not support delete\+insert/);
  setVals({dbtMat:"table",dbtStrategy:"merge"});
  assert.throws(()=>run("dbt-model",inp),/only applies to materialized='incremental'/);
  setVals({dbtMat:"incremental",dbtKey:"nope"});
  assert.throws(()=>run("dbt-model",inp),/unique_key 'nope' is not one of the columns/);
  setVals({dbtMat:"incremental"});
  assert.throws(()=>run("dbt-model","orders: order_id, total"),/needs a watermark column/);
  setVals({dbtAdapter:"postgres",dbtPartition:"placed_on"});
  assert.throws(()=>run("dbt-model",inp),/dbt-postgres has no partition_by/);
  setVals({dbtAdapter:"snowflake",dbtPartition:"placed_on"});
  assert.throws(()=>run("dbt-model",inp),/use cluster_by instead/);
  setVals({dbtContract:"yes"});
  assert.throws(()=>run("dbt-model",inp),/needs a data_type for every column/);
  setVals({dbtLookback:"-2",dbtMat:"incremental"});
  assert.throws(()=>run("dbt-model",inp),/whole number/);
});
test("model: snapshot SCD2 block + bracket DDL + contract/tags/hooks/dedupe",()=>{
  setVals({dbtMat:"snapshot",dbtKey:"customer_id"});
  const snap=run("dbt-model","customers: customer_id, email, updated_at");
  assert.match(snap,/\{% snapshot customers_snapshot %\}/);
  assert.match(snap,/strategy='timestamp'/);
  assert.match(snap,/updated_at='updated_at'/);
  assert.match(snap,/\{% endsnapshot %\}/);
  setVals({});
  const ddl=run("dbt-model","CREATE TABLE [dbo].[Events] (id bigint, amount decimal(10,2), created_at datetime2)");
  assert.match(ddl,/source\('raw', 'Events'\)/);
  assert.match(ddl,/amount/);
  setVals({dbtContract:"yes",dbtTags:"daily, finance",dbtOwner:"data-eng",dbtHooks:"| grant select on {{ this }} to role reporter"});
  const c=run("dbt-model","CREATE TABLE orders (order_id bigint, total numeric(12,2), placed_on date)");
  assert.match(c,/contract=\{'enforced': true\}/);
  assert.match(c,/tags=\['daily', 'finance'\]/);
  assert.match(c,/meta=\{'owner': 'data-eng'\}/);
  assert.match(c,/post_hook="grant select on \{\{ this \}\} to role reporter"/);
  assert.match(c,/order_id: bigint/);
  setVals({dbtMat:"incremental",dbtDedupe:"yes",dbtAdapter:"snowflake"});
  assert.match(run("dbt-model","orders: order_id, total, updated_at"),/qualify row_number\(\) over \(partition by order_id order by updated_at desc\) = 1/);
  setVals({dbtMat:"incremental",dbtDedupe:"yes",dbtAdapter:"postgres"});
  assert.match(run("dbt-model","orders: order_id, total, updated_at"),/row_number\(\) over \(partition by order_id order by updated_at desc\) as _rn/);
  setVals({dbtSchemaChange:"sync_all_columns",dbtMat:"incremental"});
  assert.match(run("dbt-model","orders: order_id, total, updated_at"),/on_schema_change='sync_all_columns'/);
});

/* ---------- dbt-tests ---------- */
test("tests: sample generic YAML parses, one PK",()=>{
  setVals({dtModel:"orders"});
  const out=run("dbt-tests",tools["dbt-tests"].sample);
  yamlOk(out);
  assert.equal((out.match(/- unique$/gm)||[]).length,1,out);
  assert.match(out,/- name: order_id[\s\S]*?- unique[\s\S]*?- not_null/);
  setVals({dtModel:"users"});
  const u=run("dbt-tests","id: bigint\nuser_id: bigint\nemail: string");
  yamlOk(u);
  assert.equal((u.match(/- unique$/gm)||[]).length,1,u);
  assert.match(u,/unique is asserted only on user_id/);
});
test("tests: relationships + accepted_values syntax, type-aware",()=>{
  setVals({dtModel:"orders"});
  const out=run("dbt-tests","order_id: bigint\ncustomer_id: bigint -> customers.customer_id\nstatus: string [pending, paid, shipped]\ntotal: string");
  yamlOk(out);
  assert.match(out,/- relationships:\s*\n\s+arguments:\s*\n\s+to: ref\('customers'\)\s*\n\s+field: customer_id/);
  assert.match(out,/values: \['pending', 'paid', 'shipped'\]/);
  assert.ok(!/TODO_value/.test(out),out);
  /* total:string must not get money not_null */
  const totalBlock=out.split("- name: total")[1];
  assert.ok(!/data_tests/.test(totalBlock),out);
  assert.throws(()=>run("dbt-tests","customer_id: bigint -> customers"),/Relationships syntax/);
  assert.throws(()=>run("dbt-tests","order_id: bigint\nORDER_ID: bigint"),/Duplicate column/);
});
test("tests: severity/store_failures/where config + composite key",()=>{
  setVals({dtModel:"order_lines",dtKey:"order_id, line_no",dtSeverity:"warn",dtStore:"yes",dtWhere:"created_at >= '2024-01-01'"});
  const out=run("dbt-tests","order_id: bigint\nline_no: int\nqty: int\ncreated_at: timestamp");
  yamlOk(out);
  assert.match(out,/unique_combination_of_columns/);
  assert.match(out,/combination_of_columns: \[order_id, line_no\]/);
  assert.match(out,/severity: warn/);
  assert.match(out,/store_failures: true/);
  assert.match(out,/where: "created_at >= '2024-01-01'"/);
  setVals({dtModel:"orders",dtKey:"nope"});
  assert.throws(()=>run("dbt-tests","order_id: bigint"),/Business key 'nope'/);
});
test("tests: singular suite — duplicate key, reconciliation, freshness, orphans, money",()=>{
  setVals({dtModel:"orders",dtKind:"singular",dtSource:"stg_orders"});
  const out=run("dbt-tests","order_id: bigint\ncustomer_id: bigint -> customers.customer_id\ntotal: numeric\ncreated_at: timestamp\nplaced_on: date");
  assert.match(out,/assert_orders_no_duplicate_key\.sql[\s\S]*group by order_id\s*\nhaving count\(\*\) > 1/);
  assert.match(out,/assert_orders_reconciles_with_stg_orders\.sql/);
  assert.match(out,/assert_orders_fresh\.sql[\s\S]*interval '26 hours'/);
  assert.match(out,/assert_orders_no_future_created_at\.sql/);
  assert.match(out,/assert_orders_no_future_placed_on\.sql/);
  assert.match(out,/assert_orders_customer_id_no_orphans\.sql[\s\S]*left join \{\{ ref\('customers'\) \}\}/);
  assert.match(out,/assert_orders_total_non_negative\.sql[\s\S]*where total < 0/);
  setVals({dtModel:"orders",dtKind:"singular"});
  assert.throws(()=>run("dbt-tests","note: string"),/No singular tests/);
});
test("tests: unit test YAML given/expect parses with typed rows",()=>{
  setVals({dtModel:"orders",dtKind:"unit",dtSource:"stg_orders"});
  const out=run("dbt-tests",tools["dbt-tests"].sample);
  yamlOk(out);
  assert.match(out,/unit_tests:/);
  assert.match(out,/input: ref\('stg_orders'\)/);
  assert.match(out,/status: 'TODO|status: 'status_1'/);
  assert.match(out,/expect:\s*\n\s+rows:/);
  setVals({dtModel:"orders",dtKind:"all",dtSource:"stg_orders"});
  const all=run("dbt-tests",tools["dbt-tests"].sample);
  assert.match(all,/version: 2/);
  assert.match(all,/assert_orders_no_duplicate_key/);
  assert.match(all,/unit_tests:/);
  yamlOk(all.split("-- tests/")[0]);
});
