/* DE accelerator wave 2 sizing/compare: snowflake-sizer, warehouse-compare,
   transfer-time. Exact math assertions. Run: node --test tests/de-acc-sizing.test.mjs */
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
for (const f of ["snowflake-sizer","warehouse-compare","transfer-time"])
  vm.runInContext(read("assets/tools/data-engineering/"+f+".js"),ctx,{filename:f});
const run=(id)=>tools[id].run();

/* ---------- snowflake-sizer ---------- */
const SS={ssGB:200,ssUsers:8,ssWorkload:"bi",ssHours:10,ssDays:22,ssPrice:3};
test("sizer: legacy defaults unchanged (Medium, 880 credits)",()=>{
  setVals(SS); const out=run("snowflake-sizer");
  assert.match(out,/Start with: Medium \(4 credits\/hour/);
  assert.match(out,/880 credits\/month ≈ \$2,640\/month/); // 4*1*10*22
  assert.match(out,/Why this size:/);
});
test("sizer: scan % + target runtime drives size up with reasoning",()=>{
  // 200GB * 25% = 50GB scan; BI 30 GB/min/credit; 0.1min target needs 16.67 cr/hr -> 2X-Large (32)
  setVals({...SS,ssScanPct:25,ssTargetMin:0.1});
  const out=run("snowflake-sizer");
  assert.match(out,/Start with: 2X-Large \(32 credits\/hour/);
  assert.match(out,/Typical scan: 50 GB/);
  assert.match(out,/needs ≥16\.67 credits\/hr/);
});
test("sizer: queueing math — slots, utilisation, cluster cap warning",()=>{
  setVals({...SS,ssUsers:64,ssBurst:2}); // BI 8 slots/cluster -> 8 clusters, avg conc 32/64 slots = 50%
  let out=run("snowflake-sizer");
  assert.match(out,/peak 64 needs 8 cluster\(s\)/);
  assert.match(out,/50% utilisation/);
  setVals({...SS,ssUsers:100,ssWorkload:"etl"}); // ETL 4 slots -> 25 required, cap 10
  out=run("snowflake-sizer");
  assert.match(out,/peak 100 needs 25 cluster\(s\)/);
  assert.match(out,/exceed the modelled max of 10/);
});
test("sizer: idle tail + 60s minimum + Gen2 + economy policy in cost math",()=>{
  setVals({...SS,ssSessions:4,ssSuspend:120});
  let out=run("snowflake-sizer");
  // tail = 4*22*120/3600 = 2.93h; credits = 4*(220+2.93)=891.7 -> 892
  assert.match(out,/idle tail 2\.93 h/);
  assert.match(out,/892 credits\/month/);
  setVals({...SS,ssGen:"gen2"});
  out=run("snowflake-sizer");
  assert.match(out,/1,188 credits\/month/); // 880*1.35
  setVals({...SS,ssUsers:64,ssPolicy:"economy"});
  out=run("snowflake-sizer");
  assert.match(out,/3\.33 avg clusters/); // 1+(8-1)/3
});
test("sizer: spill shifts up; garbage loud",()=>{
  setVals({...SS,ssSpill:"yes"});
  assert.match(run("snowflake-sizer"),/Start with: Large/);
  setVals({...SS,ssScanPct:"abc"}); assert.throws(()=>run("snowflake-sizer"),/Typical scan/);
  setVals({...SS,ssWorkload:"quantum"}); assert.throws(()=>run("snowflake-sizer"),/unknown/);
  setVals({...SS,ssBurst:0.5}); assert.throws(()=>run("snowflake-sizer"),/between/);
});

/* ---------- warehouse-compare ---------- */
const WC={wcTB:50,wcHrs:200,wcStore:10,wcSfRate:2.5,wcBqRate:6.25,wcDbRate:0.12,
  wcSize:"Medium",wcGen:"gen1",wcBqMode:"ondemand",wcSlots:100,wcSlotRate:0.04,wcDbuHr:10};
test("compare: defaults incl DuckDB, ranking, break-evens exact",()=>{
  setVals(WC); const out=run("warehouse-compare");
  assert.match(out,/SNOWFLAKE \(Medium Gen1\): {2}\$2,230/);   // 200*4*2.5+230
  assert.match(out,/BIGQUERY \(on-demand\): \$513/);            // 50*6.25+200=512.5
  assert.match(out,/DATABRICKS.*\$470/);                        // 200*10*.12+230
  assert.match(out,/DUCKDB \/ MOTHERDUCK.*\$530/);              // 200*1.5+230
  assert.match(out,/Cheapest on these inputs: Databricks/);
  assert.match(out,/BigQuery on-demand = Snowflake at 324\.8 TB/); // (2230-200)/6.25
  assert.match(out,/Snowflake = BigQuery at 28.25 billed hrs/);     // (512.5-230)/10
  assert.match(out,/VM cost is \$0/);
});
test("compare: egress + idle hours hit hour-priced platforms, not BQ on-demand",()=>{
  setVals({...WC,wcEgressTB:2,wcEgressRate:90});
  let out=run("warehouse-compare");
  assert.match(out,/SNOWFLAKE.*\$2,410/); // +180 egress
  assert.match(out,/BIGQUERY.*\$693/);
  setVals({...WC,wcIdleHrs:100,wcShape:"idle"});
  out=run("warehouse-compare");
  assert.match(out,/SNOWFLAKE.*\$3,230/); // 300*4*2.5+230
  assert.match(out,/BIGQUERY \(on-demand\): \$513/); // idle free
  assert.match(out,/Idle-heavy reading/);
});
test("compare: VM cost, clusters, cloud-services %, editable storage",()=>{
  setVals({...WC,wcDbVmRate:0.5});
  assert.match(run("warehouse-compare"),/DATABRICKS.*\$570/); // 200*(1.2+0.5)+230
  setVals({...WC,wcSfClusters:3,wcSfCloudPct:10});
  // compute 200*4*3*2.5=6000, cloud 600, storage 230 => 6830
  assert.match(run("warehouse-compare"),/SNOWFLAKE.*\$6,830/);
  setVals({...WC,wcSfStoreRate:46});
  assert.match(run("warehouse-compare"),/SNOWFLAKE.*\$2,460/); // 2000+460
});
test("compare: garbage/shape loud, asymmetric called out",()=>{
  setVals({...WC,wcShape:"spiky"}); assert.throws(()=>run("warehouse-compare"),/Workload shape/);
  setVals({...WC,wcEgressTB:-1}); assert.throws(()=>run("warehouse-compare"),/Egress/);
  setVals({...WC,wcTB:5000,wcHrs:0}); assert.match(run("warehouse-compare"),/Asymmetric inputs/);
});

/* ---------- transfer-time ---------- */
const DT={dtMode:"size",dtEff:80,dtSize:500,dtSizeUnit:1e9,dtBw:100,dtBwUnit:1e6,
  dtParallel:8,dtRtt:20,dtWindowKB:1024,dtFiles:1000,dtFileMs:5,dtCompression:0,
  dtSrcCap:0,dtSinkCap:0,dtDeadlineHrs:0,dtEgressRate:0.09,dtManagedRate:0,dtDeviceDays:7,dtDeviceCost:300};
test("transfer: baseline math + bottleneck + file overhead + egress cost",()=>{
  setVals(DT); const out=run("transfer-time");
  assert.match(out,/Bottleneck: link at 100 Mbps/);
  assert.match(out,/At 80% efficiency:\s+13h 53m 20s {2}\(50,000 seconds\)/); // 500GB*8/100Mbps/0.8
  assert.match(out,/Per-file overhead: 1,000 files × 5 ms ÷ 8 streams = 0.63 seconds/);
  assert.match(out,/Network egress: 500 GB × \$0\.09\/GB = \$45/);
  assert.match(out,/Break-even ≈ 6\.05 TB/); // 100Mbps*0.8*7d/8
});
test("transfer: latency/window caps a single stream; parallelism fixes it",()=>{
  // 1MB window / 100ms RTT = 81.92 Mbps per stream despite 10 Gbps link
  setVals({...DT,dtSize:8,dtBw:10,dtBwUnit:1e9,dtEff:100,dtParallel:1,dtRtt:100,dtFiles:1,dtFileMs:0});
  let out=run("transfer-time");
  assert.match(out,/Bottleneck: parallel streams × window\/RTT at 81\.92 Mbps/);
  assert.match(out,/\(781 seconds\)/); // 8GB*8/81.92Mbps = 781.25
  setVals({...DT,dtSize:8,dtBw:10,dtBwUnit:1e9,dtEff:100,dtParallel:200,dtRtt:100,dtFiles:1,dtFileMs:0});
  out=run("transfer-time");
  assert.match(out,/Bottleneck: link at 10,000 Mbps/);
});
test("transfer: compression, deadline verdict, source cap",()=>{
  setVals({...DT,dtCompression:50});
  assert.match(run("transfer-time"),/250 GB on the wire/);
  setVals({...DT,dtDeadlineHrs:1});
  assert.match(run("transfer-time"),/Deadline 1 h: needs ≥1,389.13 Mbps.*MISSED/);
  setVals({...DT,dtSrcCap:50});
  assert.match(run("transfer-time"),/Bottleneck: source read cap at 50 Mbps/);
});
test("transfer: garbage never silently defaults",()=>{
  setVals({...DT,dtBw:"100junk"}); assert.throws(()=>run("transfer-time"),/plain number/);
  setVals({...DT,dtEff:"80abc"}); assert.throws(()=>run("transfer-time"),/Efficiency/);
  setVals({...DT,dtParallel:0}); assert.throws(()=>run("transfer-time"),/Parallel streams/);
  setVals({...DT,dtMode:"carrier-pigeon"}); assert.throws(()=>run("transfer-time"),/Size given as/);
});
