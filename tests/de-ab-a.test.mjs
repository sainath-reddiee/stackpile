/* DE A+B fix batch A (broken tools) scenario tests, 22 Dec 2026.
   Run: node --test tests/de-ab-a.test.mjs */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");
const els = {};
function el(id){ if(!els[id]) els[id]={id,value:""}; return els[id]; }
function setVals(obj){ for(const k in els) delete els[k]; for(const [k,v] of Object.entries(obj)) el(k).value=String(v); }
const tools = {};
const ctx = { console, __lazyFill:(id,obj)=>{tools[id]=obj;} };
ctx.window=ctx; ctx.globalThis=ctx; ctx.$=el;
vm.createContext(ctx);
for(const f of ["kafka-partitions","mermaid-erd","parquet-designer","fact-designer","iceberg-maint"])
  vm.runInContext(read("assets/tools/data-engineering/"+f+".js"),ctx,{filename:f});
const run=(id,inp)=>tools[id].run(inp);

/* ---------- kafka-partitions ---------- */
test("kafka-partitions: sample defaults recommend max(throughput, consumers)",()=>{
  setVals({kpMBs:50,kpPer:10,kpCons:12});
  const o=run("kafka-partitions");
  assert.match(o,/Partitions for throughput: 5/);
  assert.match(o,/Recommended starting point: 12 partitions/);
});
test("kafka-partitions: audit failures now throw loudly",()=>{
  setVals({kpMBs:-50,kpPer:10,kpCons:-3});
  assert.throws(()=>run("kafka-partitions"),/greater than 0/);
  setVals({kpMBs:"",kpPer:"",kpCons:""});
  assert.throws(()=>run("kafka-partitions"),/required/);
  setVals({kpMBs:"abc",kpPer:10,kpCons:4});
  assert.throws(()=>run("kafka-partitions"),/must be a number/);
  setVals({kpMBs:50,kpPer:0,kpCons:4});
  assert.throws(()=>run("kafka-partitions"),/Per-partition.*greater than 0/);
  setVals({kpMBs:50,kpPer:10,kpCons:2.5});
  assert.throws(()=>run("kafka-partitions"),/whole number/);
});
test("kafka-partitions: huge throughput warns instead of silently recommending 100k",()=>{
  setVals({kpMBs:100000,kpPer:1,kpCons:12});
  const o=run("kafka-partitions");
  assert.match(o,/Recommended starting point: 100000 partitions/);
  assert.match(o,/⚠.*beyond what a Kafka cluster handles/);
});
test("kafka-partitions: fractional throughput, consumer-driven note",()=>{
  setVals({kpMBs:2.5,kpPer:10,kpCons:3});
  const o=run("kafka-partitions");
  assert.match(o,/Partitions for throughput: 1/);
  assert.match(o,/driven by consumer parallelism/);
});

/* ---------- mermaid-erd ---------- */
test("mermaid-erd: sample infers relationships and PK/FK",()=>{
  const o=run("mermaid-erd",tools["mermaid-erd"].sample);
  assert.match(o,/customers \|\|--o\{ orders : "customer_id"/);
  assert.match(o,/orders \|\|--o\{ order_items : "order_id"/);
  assert.match(o,/bigint customer_id PK/);
  assert.match(o,/bigint customer_id FK/);
});
test("mermaid-erd: decimal(10,2) and varchar(100) stay one valid column",()=>{
  const o=run("mermaid-erd","order_items: order_item_id bigint, qty decimal(10,2), name varchar(100), payload struct<a:int,b:string>");
  assert.match(o,/decimal qty/);
  assert.match(o,/varchar name/);
  // struct<a:int,b:string> becomes one valid Mermaid type token (letters/
  // digits/underscores) that keeps the field detail instead of bare "struct".
  assert.match(o,/struct_of_a_int_b_string payload/);
  assert.equal((o.match(/payload/g)||[]).length,1);
  assert.ok(!o.includes("2)"),o);
  assert.ok(!o.includes("("),o);
  assert.ok(!o.includes("<"),o);
});
test("mermaid-erd: irregular plurals are PK, self-references relate",()=>{
  const o=run("mermaid-erd","people: person_id bigint, name string\ncategories: category_id bigint, parent_category_id bigint, label string\nemployees: employee_id bigint, manager_id bigint");
  assert.match(o,/bigint person_id PK/);
  assert.match(o,/bigint category_id PK/);
  assert.match(o,/categories \|\|--o\{ categories : "parent_category_id"/);
  assert.match(o,/employees \|\|--o\{ employees : "manager_id"/);
});
test("mermaid-erd: garbage, duplicates throw; quoted names sanitised",()=>{
  assert.throws(()=>run("mermaid-erd",""),/one line per table/);
  assert.throws(()=>run("mermaid-erd","not a table line"),/Cannot parse line/);
  // Quoted names are now supported: sanitised to a valid entity + mapping note.
  const quoted=run("mermaid-erd",'"weird name": id bigint');
  assert.match(quoted,/%% weird name is drawn as weird_name/);
  assert.match(quoted,/weird_name \{/);
  assert.match(quoted,/bigint id PK/);
  assert.throws(()=>run("mermaid-erd","t: id bigint\nt: id bigint"),/defined twice/);
  assert.throws(()=>run("mermaid-erd","t: id bigint, id string"),/appears twice/);
  assert.throws(()=>run("mermaid-erd","t: qty decimal(10,2"),/Unbalanced/);
  assert.throws(()=>run("mermaid-erd","t: !!! ???"),/Cannot parse column/);
});
test("mermaid-erd: messy types normalised, 100 tables fine",()=>{
  const o=run("mermaid-erd","events: event_id bigint, amount double precision, created_at timestamp with time zone, tags array<string>");
  assert.match(o,/double amount/); assert.match(o,/timestamp created_at/); assert.match(o,/array tags/);
  const many=Array.from({length:100},(_,i)=>`t${i}: t${i}_id bigint`).join("\n");
  assert.match(run("mermaid-erd",many),/t99 \{/);
});

/* ---------- parquet-designer ---------- */
test("parquet-designer: sample 500 GB math",()=>{
  const o=run("parquet-designer",tools["parquet-designer"].sample);
  assert.match(o,/Partition on \(in order\): date, region/);
  assert.match(o,/~2,000 files at 256 MB/);
});
test("parquet-designer: units honoured (audit: 2 TB, 50 MB)",()=>{
  assert.match(run("parquet-designer","events | 2 TB | event_date"),/~8,192 files at 256 MB/);
  const small=run("parquet-designer","lookup | 50 MB | country");
  assert.match(small,/do not partition/);
  assert.match(small,/~1 files at 256 MB/);
  assert.match(run("parquet-designer","t | 1.5tb | d"),/~6,144 files/);
  assert.match(run("parquet-designer","t | 2,048 MB | d"),/~8 files/);
});
test("parquet-designer: garbage/negative/empty throw",()=>{
  assert.throws(()=>run("parquet-designer","t | banana | x"),/number and a unit/);
  assert.throws(()=>run("parquet-designer","t | -5 GB | x"),/number and a unit/);
  assert.throws(()=>run("parquet-designer","t | 0 GB | x"),/greater than 0/);
  assert.throws(()=>run("parquet-designer"," | 500 GB | date"),/not a valid identifier/);
  assert.throws(()=>run("parquet-designer","t | 500 GB | "),/at least one filter column/);
  assert.throws(()=>run("parquet-designer","t | 500 | date"),/number and a unit/);
});
test("parquet-designer: high-cardinality partition advice refused/flagged",()=>{
  const o=run("parquet-designer","events | 500 GB | user_id, session_id");
  assert.match(o,/Do NOT partition on user_id, session_id/);
  const mixed=run("parquet-designer","events | 500 GB | event_date, user_id");
  assert.match(mixed,/Partition on \(in order\): event_date/);
  assert.match(mixed,/Leave user_id out/);
});

/* ---------- fact-designer ---------- */
test("fact-designer: sample classifies semi/non/additive",()=>{
  const o=run("fact-designer",tools["fact-designer"].sample);
  assert.match(o,/create table fct_sales \(/);
  assert.match(o,/balance decimal\(18,2\),  -- SEMI-ADDITIVE/);
  assert.match(o,/margin_pct decimal\(18,2\)  -- NON-ADDITIVE/);
});
test("fact-designer: audit garbage throws, unknown kind never additive",()=>{
  assert.throws(()=>run("fact-designer","fct x; DROP | grain | rev enue:additive, 123abc:semi"),/not a valid identifier/);
  assert.throws(()=>run("fact-designer","fct | grain | weird:banana"),/unknown additivity "banana"/);
  assert.throws(()=>run("fact-designer","fct | grain | revenue"),/no additivity/);
  assert.throws(()=>run("fact-designer","fct |  | revenue:additive"),/Declare the grain/);
  assert.throws(()=>run("fact-designer","fct | grain | Revenue:additive, revenue:semi"),/listed twice/);
});
test("fact-designer: dimension keys and per-measure types",()=>{
  const o=run("fact-designer","mart.fct_orders | one row per order | qty:additive:bigint, fx_rate:non:decimal(12,6) | date_key, customer_key, product_key");
  assert.match(o,/create table mart\.fct_orders \(/);
  assert.match(o,/customer_key int not null,  -- joins dim_customer/);
  assert.match(o,/qty bigint,/);
  assert.match(o,/fx_rate decimal\(12,6\)/);
  assert.throws(()=>run("fact-designer","fct | g | qty:additive:varchar(9)"),/unsupported type/);
  assert.throws(()=>run("fact-designer","fct | g | date_key:additive"),/dimension key, not a measure/);
});

/* ---------- iceberg-maint ---------- */
test("iceberg-maint: sample Spark routine",()=>{
  setVals({imEngine:"iceberg-spark"});
  const o=run("iceberg-maint",tools["iceberg-maint"].sample);
  assert.match(o,/CALL catalog\.system\.rewrite_data_files\(table => 'db\.events'/);
  assert.match(o,/target-file-size-bytes', '209715200'/);
});
test("iceberg-maint: injection and single-segment Spark names throw",()=>{
  setVals({imEngine:"delta"});
  assert.throws(()=>run("iceberg-maint","x; DROP TABLE y | 7 | 200 | a); VACUUM z; --"),/not a valid qualified identifier/);
  assert.throws(()=>run("iceberg-maint","db.events | 7 | 200 | a); VACUUM z; --"),/ZORDER column .* not a valid identifier/);
  setVals({imEngine:"iceberg-spark"});
  assert.throws(()=>run("iceberg-maint","events | 7 | 200"),/catalog\.db\.table/);
  assert.throws(()=>run("iceberg-maint","db.events | 7 | 200"),/catalog\.db\.table/);
});
test("iceberg-maint: Delta retention floor, fractional numbers refused",()=>{
  setVals({imEngine:"delta"});
  assert.throws(()=>run("iceberg-maint","db.events | 1 | 200"),/168-hour/);
  assert.match(run("iceberg-maint","db.events | 7 | 200 | event_date, region"),/OPTIMIZE db\.events ZORDER BY \(event_date, region\);/);
  setVals({imEngine:"iceberg-spark"});
  assert.throws(()=>run("iceberg-maint","catalog.db.events | 7.9 | 200.5"),/whole number/);
  assert.throws(()=>run("iceberg-maint","catalog.db.events | seven | 200"),/whole number/);
  assert.throws(()=>run("iceberg-maint","catalog.db.events | 7 | 200 | event_date"),/only apply to Delta/);
});
test("iceberg-maint: Trino variant and unknown engine",()=>{
  setVals({imEngine:"iceberg-trino"});
  const o=run("iceberg-maint","catalog.db.events | 14 | 256");
  assert.match(o,/ALTER TABLE catalog\.db\.events EXECUTE optimize\(file_size_threshold => '256MB'\)/);
  assert.match(o,/expire_snapshots\(retention_threshold => '14d'\)/);
  setVals({imEngine:"hive"});
  assert.throws(()=>run("iceberg-maint","catalog.db.events | 7 | 200"),/Unknown engine/);
});
