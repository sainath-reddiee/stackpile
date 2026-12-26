import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs"; import path from "node:path"; import vm from "node:vm";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const MANIFEST = JSON.parse(fs.readFileSync(path.join(ROOT,"assets/tools/manifest.json"),"utf8"));
function loadTool(id){
  const els={}; const el=(eid)=>(els[eid]??={id:eid,value:"",checked:false});
  const tools={}; const ctx={console,__lazyFill:(i,o)=>tools[i]=o,$:el};
  ctx.window=ctx; ctx.globalThis=ctx; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT,"assets/tools",MANIFEST[id].file),"utf8"),ctx);
  const tool=tools[id]; const html=String(tool.extras||"");
  for(const m of html.matchAll(/<input\b[^>]*\bid="([^"]+)"[^>]*>/g)){const v=m[0].match(/\bvalue="([^"]*)"/); if(v)el(m[1]).value=v[1];}
  for(const m of html.matchAll(/<select\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/select>/g)){
    const opts=[...m[2].matchAll(/<option\b[^>]*\bvalue="([^"]*)"([^>]*)>/g)];
    const sel=opts.find(o=>/\bselected\b/.test(o[2]))||opts[0]; if(sel)el(m[1]).value=sel[1];}
  return {tool,el};
}
function run(id,inp,ex={}){const {tool,el}=loadTool(id);
  for(const [k,v] of Object.entries(ex))el(k).value=String(v);
  return tool.run(inp ?? tool.sample ?? "");}
const throws=(id,inp,ex,re)=>assert.throws(()=>run(id,inp,ex),re);

test("iceberg-maint: quoted, English, DDL loud, irrelevant opts, ground truth bytes",()=>{
  assert.match(run("iceberg-maint","`catalog`.`db`.`events` | 7 | 200"),/209715200/); // 200*1048576
  assert.match(run("iceberg-maint","Maintain catalog.db.events keep 30 days target 512 MB"),/Detected:.*536870912/s);
  throws("iceberg-maint","CREATE TABLE catalog.db.events (id BIGINT)",{},/catalog\.db\.events \| 7 \| 200/);
  throws("iceberg-maint","catalog.db.events | 7 | 200 | minFiles=5",{imEngine:"delta"},/silently ignored/);
  throws("iceberg-maint","db.events | 7 | 200 | retain=5",{imEngine:"iceberg-trino"},/silently ignored/);
  assert.match(run("iceberg-maint","catalog.db.events | 7 | 200",{imEngine:"delta"}),/maxFileSize = 209715200/);
  throws("iceberg-maint","catalog.db.events; DROP TABLE x | 7 | 200",{},/not a valid/);
});
test("iceberg-table: DDL, CSV loud example, aliases, truncate bigint, map key",()=>{
  const o=run("iceberg-table","CREATE TABLE lake.analytics.orders (order_id BIGINT PRIMARY KEY, total DECIMAL(10,2), placed_on DATE, PRIMARY KEY (order_id))");
  assert.match(o,/Detected: CREATE TABLE DDL/); assert.match(o,/PARTITIONED BY \(days\(placed_on\)\)/);
  throws("iceberg-table","order_id,customer_id,total,placed_on",{},/orders: order_id bigint/);
  assert.match(run("iceberg-table","orders: order_id bigint, customer_id bigint, total decimal(18,2), placed_on date"),/CREATE TABLE/);
  assert.match(run("iceberg-table","orders: id bigint, amount numeric(12,2), flag bool, x decimal(10)"),/decimal\(12,2\)[\s\S]*boolean[\s\S]*decimal\(10,0\)/);
  assert.match(run("iceberg-table","orders: id bigint, placed_on date",{icePart:"truncate",icePartCol:"id"}),/truncate\(10, id\)/);
  throws("iceberg-table","orders: id bigint, x map<array<int>,string>",{},/primitive/);
});
test("parquet-designer: GiB, quoted, English, DDL, file math",()=>{
  assert.match(run("parquet-designer","orders | 500 GiB | `date`, \"region\""),/~2,000 files/); // 500*1024/256
  assert.match(run("parquet-designer","500 GB orders partitioned by date and region"),/Detected:/);
  assert.match(run("parquet-designer","CREATE TABLE orders (order_id BIGINT, placed_on DATE, region VARCHAR) -- 500 GB"),/placed_on, region/);
  throws("parquet-designer","orders | -5 GB | date",{},/needs a number/);
});
test("partition-advisor: DDL filters, billion, size, sci notation",()=>{
  const o=run("partition-advisor","CREATE TABLE events (event_date DATE, region VARCHAR, user_id BIGINT) -- 2.4B rows");
  assert.match(o,/filters=event_date, region/); assert.match(o,/480 GB/); // 2.4e9*200B
  assert.match(run("partition-advisor","events | 2.4 billion rows | event_date | append"),/2,400,000,000/);
  assert.match(run("partition-advisor","events | 480 GB | event_date | append"),/2,400,000,000/);
  assert.match(run("partition-advisor","events | 1e12 | event_date | merge"),/1,000,000,000,000/);
});
test("pyspark-template: multi-partition, none, English, python compiles",()=>{
  for(const [inp,ex] of [["s3://b/in | s3://b/out | order_id | placed_on, region",{}],
    ["s3://b/in | s3://b/out | none | none",{}],
    ["Read s3://lake/raw/orders parquet, dedupe on order_id, write partitioned by placed_on to s3://lake/gold/orders",{}],
    ["s3://b/in | lake.db.tbl | id | none",{psFormat:"iceberg"}],
    [undefined,{}]]){
    const o=run("pyspark-template",inp,ex);
    execFileSync("python3",["-c","import sys;compile(sys.stdin.read(),'x','exec')"],{input:o});}
  assert.match(run("pyspark-template","s3://b/in | s3://b/out | order_id | placed_on, region"),/partitionBy\("placed_on", "region"\)/);
  throws("pyspark-template","CREATE TABLE orders (order_id BIGINT, placed_on DATE)",{},/s3:\/\/lake\/raw\/orders/);
});
test("s3-storage-cost: label-first English, GB, rates, unknown/dup, math",()=>{
  const o=run("s3-storage-cost","Standard: 50 TB\nGlacier: 200 TB");
  assert.match(o,/Glacier Flexible: 200 TB/); assert.match(o,/\$1,996\.80/); // 50*1024*.023 + 200*1024*.004
  assert.match(run("s3-storage-cost","standard_gb=51200"),/\$1,177\.60/);
  assert.match(run("s3-storage-cost","standard_tb=50, standard_rate_per_gb=0.1"),/\$5,120\.00/);
  throws("s3-storage-cost","standard_tb=50\nstandard_tb=60",{},/twice/);
  throws("s3-storage-cost","standard_tb=50\nbogus=1",{},/Unknown key/);
});
test("spark-partition: units + English, partition math",()=>{
  assert.match(run("spark-partition","500 GB | 1 KB rows | 128 MB partitions"),/Partitions at 128 MB each: 4000/);
  assert.match(run("spark-partition","500GB data, 90 cores"),/Detected:/);
  assert.match(run("spark-partition","500 GiB | 512 bytes | 128 MiB"),/1,048,576,000 rows/);
});
test("spark-sizing: text input not ignored, garbage loud",()=>{
  assert.match(run("spark-sizing","2 nodes, 8 cores, 32 GB RAM each"),/Total executors: 2 across 2/);
  assert.match(run("spark-sizing","nodes=2 cores=8 ram_gb=32"),/Detected:/);
  throws("spark-sizing","garbage!!!",{},/NOT ignored/);
  assert.match(run("spark-sizing",""),/Total executors: 18/);
});
test("spark-skew: GiB, bare size, CSV, unknown/negative",()=>{
  assert.match(run("spark-skew-shuffle-estimator","500 GiB, 200 partitions, largest key 18%"),/90 GB/);
  assert.match(run("spark-skew-shuffle-estimator","500 GB, 200 partitions"),/500 GB data/);
  throws("spark-skew-shuffle-estimator","key,count\nus,900000\nuk,50000\nde,50000",{},/90%/);
  throws("spark-skew-shuffle-estimator","data_gb=500 partitions=200 bogus=1",{},/Unknown key/);
  throws("spark-skew-shuffle-estimator","data_gb=-5 partitions=200",{},/negative/);
});
test("storage-lifecycle: total_gb/cold_tb, verdict, unknown",()=>{
  assert.match(run("storage-lifecycle-savings","total_gb=512000\ncold_tb=300"),/\$5,836\.80/);
  assert.match(run("storage-lifecycle-savings","total_tb=500\ncold_pct=60\narchive_rate_per_gb=0.1"),/LOSES money/);
  throws("storage-lifecycle-savings","total_tb=500\ncold_pct=60\nbogus=1",{},/Unknown key/);
  throws("storage-lifecycle-savings","total_tb=500\ncold_tb=600",{},/exceeds/);
});
test("transfer-time: text input not ignored, garbage loud, no Invalid Date, math",()=>{
  const o=run("transfer-time","2 TB over 1 Gbps");
  assert.match(o,/Detected:/); assert.match(o,/16,000 seconds/); // 2e12*8/1e9
  throws("transfer-time","garbage",{},/NOT ignored/);
  assert.doesNotMatch(run("transfer-time","",{dtSize:"999999",dtSizeUnit:"1000000000000000"}),/Invalid Date/);
  assert.match(run("transfer-time",""),/40,000 seconds/);
});
