/* DE accelerator wave 1: Spark/lakehouse — scenario-executed, exact assertions.
   Run: node --test tests/de-acc-lakehouse.test.mjs */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const els = {};
function el(id){ if(!els[id]) els[id]={id,value:""}; return els[id]; }
function setVals(obj){ for(const k in els) delete els[k]; for(const [k,v] of Object.entries(obj)) el(k).value=String(v); }
const tools = {};
const ctx = { console, __lazyFill:(id,obj)=>{tools[id]=obj;} };
ctx.window=ctx; ctx.globalThis=ctx; ctx.$=el;
vm.createContext(ctx);
for (const f of ["spark-partition","spark-sizing","iceberg-maint","iceberg-table","parquet-designer","partition-advisor"])
  vm.runInContext(fs.readFileSync(path.join(ROOT,"assets/tools/data-engineering",f+".js"),"utf8"),ctx,{filename:f});
const run=(id,inp,vals={})=>{ setVals(vals); return tools[id].run(inp); };

/* ---------- spark-partition ---------- */
test("spark-partition: sample math exact, AQE configs, waves",()=>{
  const o=run("spark-partition","500 | 1 | 128",{spCores:90,spWorkload:"join",spAqe:"on"});
  assert.match(o,/524,288,000 rows/);
  assert.match(o,/Partitions at 128 MB each: 4000/);
  assert.match(o,/131,072 rows per partition/);
  assert.match(o,/44\.44 waves/);
  assert.match(o,/spark\.sql\.shuffle\.partitions", "4050"/); // ceil(4000/90)*90
  assert.match(o,/advisoryPartitionSizeInBytes", "134217728"/);
  assert.match(o,/skewJoin\.enabled", "true"/);
});
test("spark-partition: units, skew salting math, broadcast, strict parsing",()=>{
  const o=run("spark-partition","2 TB | 2 | 256 | skew=user_id:40%, cores=200",{spWorkload:"join",spAqe:"on"});
  assert.match(o,/Partitions at 256 MB each: 8192/);
  assert.match(o,/hottest user_id value holds 40%/);
  assert.match(o,/Salt it into 3277 buckets/); // hot 40% of 2TB = 838,861 MB / 256 MB target
  assert.match(o,/repartition\(8192, "user_id"\)/);
  const b=run("spark-partition","500 | 1 | 128 | small=200MB, key=customer_id",{spCores:90});
  assert.match(b,/autoBroadcastJoinThreshold", "209715200"/);
  assert.match(b,/broadcast\(small\), "customer_id"/);
  const big=run("spark-partition","500 | 1 | 128 | small=2GB",{spCores:90});
  assert.match(big,/too big to broadcast/);
  for(const bad of ["500GBx | 1 | 128","500 | 1 | 128 | junk","500 | 1 | 128 | cores=abc",
                    "500 | 1 | 128 | skew=user_id:140%","500 | 1 | 128 | bogus=1",
                    "500 | 1 | 99999","-5 | 1 | 128","500 | 0 | 128"])
    assert.throws(()=>run("spark-partition",bad,{spCores:90}),/./,bad);
});
test("spark-partition: write file-count math + small-files diagnosis",()=>{
  const o=run("spark-partition","500 | 1 | 256 | files=50000",{spCores:90,spWorkload:"write"});
  assert.match(o,/Output files ≈ 2,000 × ~256 MB/);
  assert.match(o,/Current layout: 50,000 files averaging 10\.2 MB — small-files problem/);
});

/* ---------- spark-sizing ---------- */
test("spark-sizing: legacy defaults unchanged + driver/GC/memory split",()=>{
  const o=run("spark-sizing","",{spkNodes:6,spkCores:16,spkRam:64,spkPerExec:5,spkDyn:"off"});
  assert.match(o,/Executors per node: 3/);
  assert.match(o,/Total executors: 18/);
  assert.match(o,/spark\.executor\.memory=18g/);
  assert.match(o,/spark\.driver\.cores=4/);
  assert.match(o,/spark\.driver\.memory=2g/);
  assert.match(o,/UseG1GC/);
  assert.match(o,/unified region/);
});
test("spark-sizing: presets override cores/RAM, workload changes overhead",()=>{
  const o=run("spark-sizing","",{spkNodes:4,spkCores:2,spkRam:4,spkPerExec:5,spkDyn:"off",spkPreset:"r5.4xlarge",spkWorkload:"etl"});
  assert.match(o,/Instance preset: r5\.4xlarge \(16 vCPU \/ 128 GB/);
  assert.match(o,/Executors per node: 3/); // 15 usable cores /5
  const sh=run("spark-sizing","",{spkNodes:6,spkCores:16,spkRam:64,spkPerExec:5,spkDyn:"on",spkWorkload:"shuffle"});
  assert.match(sh,/overhead .*\(20% for shuffle/);
  assert.match(sh,/shuffleTracking\.enabled=true/);
  assert.match(sh,/dynamicAllocation\.maxExecutors=18/);
  assert.throws(()=>run("spark-sizing","",{spkNodes:6,spkCores:16,spkRam:64,spkPreset:"x1.mega"}),/Unknown instance preset/);
  assert.throws(()=>run("spark-sizing","",{spkNodes:6,spkCores:16,spkRam:64,spkWorkload:"batch"}),/Unknown workload/);
});

/* ---------- iceberg-maint ---------- */
test("iceberg-maint: Spark sort strategy, retain, orphan dry-run",()=>{
  const o=run("iceberg-maint","catalog.db.events | 7 | 200 | retain=25, strategy=sort, sort=event_date+region, orphanDays=5, minFiles=5",{imEngine:"iceberg-spark"});
  assert.match(o,/strategy => 'sort', sort_order => 'zorder\(event_date, region\)'/);
  assert.match(o,/'min-input-files', '5'/);
  assert.match(o,/retain_last => 25/);
  assert.match(o,/remove_orphan_files\(table => 'db\.events', older_than => TIMESTAMP '\d{4}-\d{2}-\d{2} 00:00:00', dry_run => true\)/);
  assert.match(o,/rewrite_position_delete_files/);
});
test("iceberg-maint: Flink TableMaintenance + Delta liquid + safety guards",()=>{
  const f=run("iceberg-maint","catalog.db.events | 14 | 256",{imEngine:"iceberg-flink"});
  assert.match(f,/TableMaintenance\.forTable/);
  assert.match(f,/targetFileSizeBytes\(268435456L\)/);
  assert.match(f,/maxSnapshotAge\(Duration\.ofDays\(14\)\)/);
  assert.match(f,/retainLast\(10\)/);
  const d=run("iceberg-maint","db.events | 7 | 200 | liquid=event_date+region",{imEngine:"delta"});
  assert.match(d,/ALTER TABLE db\.events CLUSTER BY \(event_date, region\);/);
  assert.doesNotMatch(d,/ZORDER BY/);
  assert.throws(()=>run("iceberg-maint","catalog.db.events | 7 | 200 | orphanDays=1",{imEngine:"iceberg-spark"}),/unsafe/);
  assert.throws(()=>run("iceberg-maint","catalog.db.events | 7 | 200 | strategy=sort",{imEngine:"iceberg-spark"}),/needs sort=/);
  assert.throws(()=>run("iceberg-maint","db.events | 7 | 200 | a,b,c,d,e",{imEngine:"delta"}),/dilutes/);
  assert.throws(()=>run("iceberg-maint","db.events | 7 | 200 | liquid=a+b+c+d+e",{imEngine:"delta"}),/at most 4/);
  const t=run("iceberg-maint","catalog.db.events | 14 | 256 | orphanDays=7",{imEngine:"iceberg-trino"});
  assert.match(t,/remove_orphan_files\(retention_threshold => '7d'\)/);
});

/* ---------- iceberg-table ---------- */
test("iceberg-table: multi-transform spec, sort order, format/write props",()=>{
  const o=run("iceberg-table","events: id bigint, customer_id bigint, region string, placed_on timestamp, total decimal(18,2)",
    {icePart:"auto",icePartCol:"days(placed_on), bucket(32, customer_id), region",iceFormat:"2",iceSort:"customer_id, placed_on",iceWriteMode:"merge"});
  assert.match(o,/PARTITIONED BY \(days\(placed_on\), bucket\(32, customer_id\), region\)/);
  assert.match(o,/'write\.delete\.mode' = 'merge-on-read'/);
  assert.match(o,/ALTER TABLE lake\.analytics\.events WRITE ORDERED BY customer_id, placed_on;/);
  assert.match(o,/'write\.target-file-size-bytes' = '536870912'/);
  const v3=run("iceberg-table","t: id uuid, at timestamp",{iceFormat:"3"});
  assert.match(v3,/'format-version' = '3'/);
  assert.match(v3,/id uuid/);
  assert.match(v3,/Format v3: deletion vectors/);
  assert.throws(()=>run("iceberg-table","t: id bigint, d date",{iceFormat:"1",iceWriteMode:"merge"}),/no row-level deletes/);
  assert.throws(()=>run("iceberg-table","t: id bigint, d date",{icePartCol:"bucket(0, id)"}),/whole number/);
  assert.throws(()=>run("iceberg-table","t: id bigint, d date",{icePartCol:"days(id)"}),/only applies to date/);
  assert.throws(()=>run("iceberg-table","t: id bigint, d date",{iceSort:"nope"}),/not one of the columns/);
});

/* ---------- parquet-designer ---------- */
test("parquet: typed encoding plan, ingest math, engine configs",()=>{
  const o=run("parquet-designer","orders | 500 GB | event_date:date, status:string(5), user_id:long(high), amount:decimal | ingest=2GB/day, row=1KB, days=365",
    {pqEngine:"iceberg",pqRead:"mixed"});
  assert.match(o,/Partition on \(in order\): event_date, status, amount/);
  assert.match(o,/Leave user_id out of the partition spec/);
  assert.match(o,/status \(string, cardinality 5\): dictionary encoding/);
  assert.match(o,/amount \(decimal\): plain \+ byte-stream-split/);
  assert.match(o,/Ingest 2\.00 GB\/day → ~8 files\/day at 256 MB/);
  assert.match(o,/steady state ~730\.0 GB, ~2,920 files/);
  assert.match(o,/write\.parquet\.row-group-size-bytes/);
  assert.match(o,/bloom filters on lookup keys/);
  const small=run("parquet-designer","t | 10 GB | event_date | ingest=100MB/day",{pqEngine:"spark"});
  assert.match(small,/small-files trap/);
  assert.throws(()=>run("parquet-designer","t | 10 GB | x:money"),/not recognised/);
  assert.throws(()=>run("parquet-designer","t | 10 GB | x | ingest=2GB/week"),/ingest should look like/);
});

/* ---------- partition-advisor ---------- */
test("advisor: granularity + partition-count math, cardinality math",()=>{
  const o=run("partition-advisor","events | 2.4B | event_date, region(50) | daily append | iceberg",{paRowBytes:200,paSpanDays:365});
  assert.match(o,/daily granularity — ~1\.32 GB\/day over 365 days → ~365 partitions at ~1\.32 GB each/);
  assert.match(o,/Cardinality math: region=50 = 50 distinct combinations/);
  assert.match(o,/hidden partitioning \(days\(event_date\)\)/);
  const hourly=run("partition-advisor","events | 100B | event_date | streaming | bigquery",{paRowBytes:200,paSpanDays:365});
  assert.match(hourly,/hourly granularity/);
  assert.match(hourly,/BigQuery caps a table at 4,000 partitions/);
});
test("advisor: snowflake depth, delta liquid, wide-row verdict, dedupe",()=>{
  const sf=run("partition-advisor","events | 2.4B | event_date, region | append | snowflake",{paRowBytes:200,paSpanDays:365});
  assert.match(sf,/CLUSTER BY \(event_date, region\)/);
  assert.match(sf,/micro-partitions \(~30,720 of them/); // 480GB*1024/16
  assert.match(sf,/SYSTEM\$CLUSTERING_INFORMATION\('events'\)/);
  const dl=run("partition-advisor","events | 2.4B | event_date, region | merge | delta",{});
  assert.match(dl,/liquid clustering \(CLUSTER BY event_date, region\)/);
  const wide=run("partition-advisor","events | 5M | event_date | append",{paRowBytes:20000,paSpanDays:365});
  assert.match(wide,/VERDICT: Partitioning\/clustering is worth it/); // 100GB despite 5M rows
  const dup=run("partition-advisor","events | 2.4B | Event_Date, event_date | append",{});
  assert.match(dup,/duplicate filter\(s\) ignored: event_date/);
  assert.throws(()=>run("partition-advisor","events | 2.4B | event_date | append",{paRowBytes:"abc"}),/must be a positive number/);
});
