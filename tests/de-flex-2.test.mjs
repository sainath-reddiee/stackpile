/* Input flexibility group 2: naive pastes work first try, native DSL unchanged.
   Run: node --test tests/de-flex-2.test.mjs */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");
const els = {};
function el(id){ if(!els[id]) els[id]={id,value:""}; return els[id]; }
function setVals(obj){ for(const k in els) delete els[k]; for(const [k,v] of Object.entries(obj)) el(k).value=String(v); }
const tools = {};
const ctx = { console, __lazyFill:(id,obj)=>{tools[id]=obj;}, $:el, URL, Intl, Date };
ctx.window=ctx; vm.createContext(ctx);
const IDS=["dbt-model","incremental-gen","data-contract","kafka-topic","partition-advisor"];
for (const f of IDS)
  vm.runInContext(read("assets/tools/data-engineering/"+f+".js"),ctx,{filename:f});
const run=(id,inp)=>tools[id].run(inp);
const hash=(s)=>crypto.createHash("sha256").update(s).digest("hex").slice(0,16);

test("native samples byte-identical to pre-flexibility output",()=>{
  setVals({});
  assert.equal(hash(run("dbt-model",tools["dbt-model"].sample)),"5865db7adc76d6ca");
  assert.equal(hash(run("incremental-gen",tools["incremental-gen"].sample)),"adec5d8c8b163737");
  assert.equal(hash(run("data-contract",tools["data-contract"].sample)),"7d317c4f170b6ee1");
  assert.equal(hash(run("kafka-topic",tools["kafka-topic"].sample)),"690b7fd1801f1a51");
  assert.equal(hash(run("partition-advisor",tools["partition-advisor"].sample)),"74f6780108205366");
});

test("dbt-model: raw SELECT with join extracts columns + upstream",()=>{
  setVals({});
  const out=run("dbt-model",
    "select o.order_id, o.customer_id, o.total, o.updated_at, c.name as customer_name\n"+
    "from raw.orders o left join raw.customers c on c.id = o.customer_id\nwhere o.total > 0");
  assert.match(out,/^-- Detected: raw SQL SELECT \(5 columns; upstream: raw\.orders, raw\.customers\)/);
  assert.match(out,/order_id/); assert.match(out,/customer_name/);
});

test("dbt-model: existing model SQL with config/ref; SELECT * loud",()=>{
  setVals({});
  const out=run("dbt-model",
    "{{ config(materialized='table') }}\nselect order_id, total, updated_at from {{ ref('stg_orders') }}");
  assert.match(out,/^-- Detected: existing dbt model SQL/);
  assert.throws(()=>run("dbt-model","select * from raw.orders"),/SELECT \*/);
});

test("incremental-gen: existing incremental model SQL extracted",()=>{
  setVals({});
  const out=run("incremental-gen",
    "{{ config(materialized='incremental', unique_key='order_id', incremental_strategy='merge') }}\n"+
    "select order_id, customer_id, total, updated_at from {{ source('raw','orders') }}\n"+
    "{% if is_incremental() %} where updated_at > (select max(updated_at) from {{ this }}) {% endif %}");
  assert.match(out,/^-- Detected: existing dbt incremental model \(unique_key=order_id, watermark=updated_at/);
  assert.match(out,/fct_orders/);
});

test("incremental-gen: raw SELECT fallback key/watermark; ambiguous loud",()=>{
  setVals({});
  const out=run("incremental-gen","select order_id, total, updated_at from raw.orders");
  assert.match(out,/^-- Detected: raw SQL SELECT/);
  assert.throws(()=>run("incremental-gen","select total, amount from raw.orders"),/unique_key|watermark/);
});

test("data-contract: CSV header+rows infers types/nullability/pk",()=>{
  setVals({});
  const out=run("data-contract",
    "order_id,customer_id,total,placed_on,status\n"+
    "1,10,99.50,2026-12-01,paid\n2,11,10.00,2026-12-02,pending\n3,10,5.25,2026-12-03,paid");
  assert.match(out,/^# Detected: CSV sample \(5 columns, 3 sample rows\)/);
  assert.match(out,/order_id/); assert.match(out,/decimal|number/);
});

test("data-contract: JSON sample and dbt schema.yml",()=>{
  setVals({});
  const j=run("data-contract",'[{"order_id":1,"total":9.99,"placed_on":"2026-12-01"},{"order_id":2,"total":1.50,"placed_on":"2026-12-02"}]');
  assert.match(j,/^# Detected: JSON sample/);
  const y=run("data-contract",
    "version: 2\nmodels:\n  - name: orders\n    columns:\n"+
    "      - name: order_id\n        data_type: bigint\n        tests:\n          - unique\n          - not_null\n"+
    "      - name: total\n        data_type: decimal(10,2)\n");
  assert.match(y,/^# Detected: dbt schema\.yml/);
  assert.match(y,/orders/); assert.match(y,/order_id/);
});

test("kafka-topic: plain English evidence derives partitions/RF",()=>{
  setVals({});
  const out=run("kafka-topic","orders topic, 50k msgs/sec, keep 7 days, 3 brokers, 2KB messages");
  assert.match(out,/^# Detected: plain-English evidence \(50,000 msgs\/sec, ~2048B messages/);
  assert.match(out,/derived partitions=\d+/);
  assert.match(out,/replication factor=3/);
  assert.match(out,/orders/);
  assert.throws(()=>run("kafka-topic","orders topic, keep 7 days, 3 brokers"),/throughput/);
});

test("partition-advisor: plain English + engine: prefix accepted, error fixed",()=>{
  setVals({});
  const out=run("partition-advisor",
    "events table, 2.4 billion rows, 40 GB/day, queries filter by event_date and region, Snowflake, daily append");
  assert.match(out,/^Detected: plain-English description \(table=events, rows=2,400,000,000, 40 GB\/day/);
  assert.match(out,/filters=event_date, region/);
  const prefixed=run("partition-advisor","events | 2400000000 | event_date, region | daily append | engine: snowflake");
  assert.match(prefixed,/^Detected: engine segment/);
  assert.throws(()=>run("partition-advisor","events | 100 | event_date | daily append | oracle"),
    (e)=>{ assert.doesNotMatch(e.message,/engine: snowflake\|/); return true; });
});
