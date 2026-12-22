/* DE accelerator: snowflake-cost — warehouse/storage/serverless/CSV math,
   scenario-executed with exact assertions.
   Run: node --test tests/de-acc-sfcost.test.mjs */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = fs.readFileSync(path.join(ROOT, "assets/tools/data-engineering/snowflake-cost.js"), "utf8");

/* Defaults mirror the extras HTML exactly. */
const DEF = {
  sfMode: "tech", sfEdition: "1", sfRegion: "0", sfContract: "ondemand",
  sfSDataTB: "10", sfSQueries: "500", sfSQuerySec: "20", sfSDays: "22",
  sfSBursts: "10", sfSAutoSuspendSec: "600", sfSLoadGB: "0",
  sfSize: "2", sfGen: "gen2", sfMinClusters: "1", sfMaxClusters: "1",
  sfClusters: "1", sfScalingPolicy: "standard", sfPattern: "hours",
  sfHours: "8", sfDays: "22", sfStartsPerDay: "1", sfAutoSuspendSec: "600",
  sfCsHours: "0", sfPeakConcurrency: "0", sfAvgQuerySec: "0", sfQueuePct: "0",
  sfSlCluster: "0", sfSlMv: "0", sfSlSearch: "0", sfSlRepl: "0",
  sfSlQas: "0", sfSlTasks: "0", sfSlFlex: "0", sfPipeGB: "0",
  sfPipeStreamingGB: "0", sfSlOptimaGB: "0",
  sfEgRegionTB: "0", sfEgRegionRate: "20", sfEgCloudTB: "0", sfEgCloudRate: "90",
  sfStorageTB: "10", sfStorageTTGB: "0", sfStorageFailGB: "0", sfStorageStageGB: "0",
  sfDiscount: "0", sfCustomCreditPrice: "0", sfGrowthPct: "0",
  sfAiCredits: "0", sfAiScope: "global", sfCsv: "",
};

function load(globals = {}) {
  const els = {};
  const el = (id) => (els[id] ??= { id, value: "" });
  const tools = {};
  const ctx = { console, __lazyFill: (id, obj) => { tools[id] = obj; }, ...globals };
  ctx.window = ctx; ctx.globalThis = ctx; ctx.$ = el;
  vm.createContext(ctx);
  vm.runInContext(SRC, ctx, { filename: "snowflake-cost" });
  const run = (over = {}) => {
    for (const k in els) delete els[k];
    for (const [k, v] of Object.entries({ ...DEF, ...over })) el(k).value = String(v);
    return tools["snowflake-cost"].run();
  };
  return { tool: tools["snowflake-cost"], run };
}
const { tool, run } = load();
const has = (out, s) => assert.ok(out.includes(s), "missing: " + s + "\n---\n" + out);

test("sfcost: title/description/sample untouched, extras registered, ids unique", () => {
  assert.equal(tool.name, "Snowflake Cost Calculator");
  assert.equal(tool.sample, "");
  assert.match(tool.desc, /Prices from Snowflake's Service Consumption Table, effective December 7, 2026\.$/);
  const reg = fs.readFileSync(path.join(ROOT, "assets/js/boot-registry.js"), "utf8");
  const stub = reg.match(/__lt\("data-engineering\/snowflake-cost",\{.*?\},\[([^\]]*)\]\)/);
  assert.ok(stub, "boot stub exists");
  assert.ok(stub[1].includes('"extras"'), "stub keys include extras: " + stub[1]);
  const ids = [...tool.extras.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length, "duplicate extras ids: " + ids);
  for (const id of Object.keys(DEF)) assert.ok(ids.includes(id), "extras missing #" + id);
  for (const legacy of ["sfMode","sfEdition","sfRegion","sfSize","sfGen","sfClusters","sfPattern","sfHours","sfDays","sfCsHours","sfSlCluster","sfPipeGB","sfStorageTB","sfDiscount","sfAiCredits"])
    assert.ok(ids.includes(legacy), "legacy id kept: " + legacy);
});

test("sfcost: default Technical — Medium Gen2 AWS, idle tail, editions, annual", () => {
  /* 4 x 1.35 = 5.4 cr/hr; busy 8x22=176h -> 950.4; idle 600s x22 = 3.6667h -> 19.8;
     warehouse 970.2 cr x $3 = $2,910.60; storage 10TB x $23 = $230; total $3,140.60 */
  const out = run();
  has(out, "Medium Gen2 — 4 x 1.35 = 5.4 credits/hr per cluster");
  has(out, "X-Small 1 · Small 2 · Medium 4 · Large 8 · X-Large 16 · 2X-Large 32 · 3X-Large 64 · 4X-Large 128 · 5X-Large 256 · 6X-Large 512");
  has(out, "busy 5.4 x 1 cluster(s) x 176 hr = 950.4 credits + idle tail 5.4 x 1 cluster(s) x 3.6667 hr = 19.8 credits");
  has(out, "Total warehouse: 970.2 credits x $3.00 = $2,910.60");
  has(out, "Same billed hours on Gen1: 718.6667 credits = $2,156.00");
  has(out, "cuts busy runtime by more than 25.9%");
  has(out, "cutting AUTO_SUSPEND from 600s to 60s would remove up to 17.82 idle credits/month = $53.46");
  has(out, "Monthly total: compute $2,910.60 + storage $230.00 + transfer $0.00 + AI $0.00 = $3,140.60");
  has(out, "Annual projection: $37,687.20 (= monthly x 12, no growth)");
  has(out, "Standard: 970.2 credits x $2.00 + $230.00 non-credit = $2,170.40 / month");
  has(out, "Business Critical: 970.2 credits x $4.00 + $230.00 non-credit = $4,110.80 / month");
  has(out, "Virtual Private Snowflake (VPS): 970.2 credits x $6.00 + $230.00 non-credit = $6,051.20 / month");
});

test("sfcost: every Gen1 size XS-6XL bills its ladder rate", () => {
  const ladder = [1, 2, 4, 8, 16, 32, 64, 128, 256, 512];
  ladder.forEach((rate, i) => {
    /* 1 busy hr, 1 day, suspend 60s: credits = rate x (1 + 60/3600) */
    const out = run({ sfGen: "gen1", sfSize: String(i), sfHours: "1", sfDays: "1", sfAutoSuspendSec: "60", sfStorageTB: "0" });
    has(out, `${rate} credits/hr per cluster`);
    const credits = rate * (1 + 60 / 3600);
    has(out, `Total warehouse: ${credits.toLocaleString("en-US", { maximumFractionDigits: 4 })} credits`);
  });
  /* Snowpark-optimized MEMORY_16X Medium = 6 cr/hr */
  has(run({ sfGen: "sp", sfSize: "2" }), "Snowpark-optimized (MEMORY_16X) — 6 credits/hr per cluster");
});

test("sfcost: Gen2 Azure multiplier 1.25 via boot globals; Gen2/SP limits loud", () => {
  const azure = load({ SF_REGIONS: [{ cloud: "Azure", name: "East US", p: [2, 3, 4, 6], storage: 23 }] });
  const out = azure.run();
  has(out, "Medium Gen2 — 4 x 1.25 = 5 credits/hr per cluster");
  has(out, "cuts busy runtime by more than 20%");
  assert.throws(() => run({ sfSize: "8", sfGen: "gen2" }), /Gen2 warehouses top out at 4X-Large/);
  assert.throws(() => run({ sfSize: "0", sfGen: "sp" }), /Snowpark-optimized \(MEMORY_16X\) warehouses start at Medium/);
});

test("sfcost: multi-cluster min/avg/max, economy policy, idle at min clusters", () => {
  /* Large Gen1 8cr; busy 8x3x200h=4800; idle 8x2x(2x300s x20d=3.3333h)=53.3333 */
  const out = run({ sfSize: "3", sfGen: "gen1", sfMinClusters: "2", sfMaxClusters: "5", sfClusters: "3",
    sfScalingPolicy: "economy", sfHours: "10", sfDays: "20", sfStartsPerDay: "2", sfAutoSuspendSec: "300" });
  has(out, "Clusters: min 2, average while busy 3, max 5 (Auto-scale, Economy policy");
  has(out, "floor 16 credits/hr while up, average busy 24 credits/hr, ceiling 40 credits/hr");
  has(out, "busy 8 x 3 cluster(s) x 200 hr = 4,800 credits + idle tail 8 x 2 cluster(s) x 3.3333 hr = 53.3333 credits");
  has(out, "Total warehouse: 4,853.3333 credits x $3.00 = $14,560.00");
  assert.throws(() => run({ sfEdition: "0", sfMaxClusters: "3", sfClusters: "2" }), /require Enterprise edition or higher/);
  assert.throws(() => run({ sfMinClusters: "3", sfMaxClusters: "2", sfClusters: "2" }), /MAX_CLUSTER_COUNT \(2\) is below MIN_CLUSTER_COUNT \(3\)/);
  assert.throws(() => run({ sfMinClusters: "1", sfMaxClusters: "2", sfClusters: "2.5" }), /must lie between MIN_CLUSTER_COUNT \(1\) and MAX_CLUSTER_COUNT \(2\)/);
  assert.throws(() => run({ sfSize: "7", sfGen: "gen1", sfMaxClusters: "11", sfClusters: "1" }), /exceeds the 10-cluster limit for a 4X-Large/);
});

test("sfcost: 60-second minimum, always-on and never-suspend idle math", () => {
  /* busy 36s/day + 10 starts x 30s tail = 336s < 10x60s minimum -> 600s/day */
  const min = run({ sfGen: "gen1", sfSize: "0", sfHours: "0.01", sfDays: "10", sfStartsPerDay: "10", sfAutoSuspendSec: "30", sfStorageTB: "0" });
  has(min, "= 0.1667 hr/day x 10 days = 1.6667 hr/month (60-second minimum per start applied)");
  has(min, "Total warehouse: 1.6667 credits x $3.00 = $5.00");
  /* always on XS Gen1: 730 cr; busy 8 x 30.4167 = 243.3333h, idle 486.6667h */
  const always = run({ sfGen: "gen1", sfSize: "0", sfPattern: "always", sfStorageTB: "0" });
  has(always, "Billed time: 730 hr/month always on; busy 243.3333 hr, idle 486.6667 hr");
  has(always, "Total warehouse: 730 credits x $3.00 = $2,190.00");
  /* AUTO_SUSPEND=0 scheduled: still 730h, busy only 8x22=176h */
  const never = run({ sfGen: "gen1", sfSize: "0", sfAutoSuspendSec: "0", sfStorageTB: "0" });
  has(never, "never suspends = 730 hr/month; busy 176 hr, idle 554 hr");
  has(never, "AUTO_SUSPEND = 0 means the warehouse never suspends");
});

test("sfcost: cloud services 4.4/hr with daily 10% adjustment, both sides", () => {
  /* XS Gen1 1 busy hr + 60s tail, 10 days: wh/day = 1.0167cr.
     CS 1hr/day = 4.4cr; allowance 0.1017; billed 4.2983/day x10 = 42.9833cr */
  const billed = run({ sfGen: "gen1", sfSize: "0", sfHours: "1", sfDays: "10", sfAutoSuspendSec: "60", sfCsHours: "1", sfStorageTB: "0" });
  has(billed, "1 hr/day x 4.4 = 4.4 credits/day used; daily allowance = min(used, 10% of 1.0167 warehouse credits/day) = 0.1017; billed 4.2983/day x 10 days = 42.9833 credits = $128.95");
  /* default warehouse 44.1cr/day: CS 0.5hr=2.2cr < 4.41 allowance -> billed 0 */
  const free = run({ sfCsHours: "0.5" });
  has(free, "daily allowance = min(used, 10% of 44.1 warehouse credits/day) = 2.2; billed 0/day x 22 days = 0 credits");
});

test("sfcost: serverless multipliers, Snowpipe/streaming/Optima per-GB", () => {
  /* 10x2 + 5x2 + 5x2 + 5x2 + 10x1 + 100x0.9 + 100x0.5 + 1000x0.0037 x2 + 1000x0.007
     = 20+10+10+10+10+90+50+3.7+3.7+7 = 214.4 cr x $3 = $643.20 */
  const out = run({ sfSlCluster: "10", sfSlMv: "5", sfSlSearch: "5", sfSlRepl: "5", sfSlQas: "10",
    sfSlTasks: "100", sfSlFlex: "100", sfPipeGB: "1000", sfPipeStreamingGB: "1000", sfSlOptimaGB: "1000" });
  has(out, "Serverless features: 214.4 credits");
  has(out, "Automatic clustering (classic) 10 compute-hr x 2 = 20");
  has(out, "Serverless tasks 100 compute-hr x 0.9 = 90");
  has(out, "Snowpipe 1,000 GB x 0.0037 = 3.7");
  has(out, "Optima Clustering 1,000 uncompressed GB x 0.007 = 7");
  has(out, "= $643.20");
  has(out, "never counts toward the 10% adjustment");
});

test("sfcost: storage active + Time Travel + Fail-safe + stage in GB-month", () => {
  /* 2TB=2048GB +512+256+256 = 3072GB = 3TB x $23 = $69; $23/1024=$0.022461/GB */
  const out = run({ sfStorageTB: "2", sfStorageTTGB: "512", sfStorageFailGB: "256", sfStorageStageGB: "256" });
  has(out, "active 2 TB (2,048 GB) + Time Travel 512 GB + Fail-safe 256 GB + stage/clone 256 GB = 3,072 GB-month = 3 TB-month");
  has(out, "3 TB x $23.00/TB-month ($0.022461/GB-month) = $69.00 / month");
});

test("sfcost: capacity discount, custom price, growth annual, egress + AI", () => {
  const cap = run({ sfContract: "capacity", sfDiscount: "25" });
  has(cap, "Per-credit price: $3.00 list less 25% capacity discount = $2.25");
  has(cap, "Standard: 970.2 credits x $1.50");
  const custom = run({ sfCustomCreditPrice: "2.5" });
  has(custom, "overridden by custom $2.50");
  has(custom, "Enterprise: 970.2 credits x $2.50 + $230.00 non-credit = $2,655.50 / month");
  has(custom, "Standard: 970.2 credits x $2.00");
  /* monthly $3,140.60 growing 10%/mo: 3140.6 x (1.1^12-1)/0.1 = $67,159.48 */
  has(run({ sfGrowthPct: "10" }), "Annual projection: $67,159.48");
  const eg = run({ sfEgRegionTB: "2", sfEgCloudTB: "1", sfAiCredits: "100", sfAiScope: "regional" });
  has(eg, "Data transfer out: $130.00"); /* 2x$20 + 1x$90 */
  has(eg, "AI Credits (Cortex — a separate currency): 100 x $2.20 = $220.00");
});

test("sfcost: right-sizing from concurrency, queue and runtime", () => {
  const out = run({ sfSize: "3", sfGen: "gen1", sfMinClusters: "2", sfMaxClusters: "5", sfClusters: "3",
    sfScalingPolicy: "economy", sfPeakConcurrency: "48", sfAvgQuerySec: "4", sfQueuePct: "25" });
  has(out, "peak 48 queries / 8 concurrent per cluster (default MAX_CONCURRENCY_LEVEL) = 6 cluster(s) needed");
  has(out, "Scale OUT: raise MAX_CLUSTER_COUNT to at least 6");
  has(out, "Queueing: 25% of elapsed is queued (>=20%)");
  has(out, "Trial one size DOWN (Medium, 4 credits/hr)");
  const up = run({ sfAvgQuerySec: "600" });
  has(up, "Trial one size UP (Large, 10.8 credits/hr)");
  has(up, "must cut runtime below 300s (more than 50% faster)");
  const floor = run({ sfMinClusters: "4", sfMaxClusters: "4", sfClusters: "4", sfPeakConcurrency: "8" });
  has(floor, "Floor is too high: MIN_CLUSTER_COUNT 4 > peak need 1");
  /* Snowpark Medium down-size must not throw (SP starts at Medium) */
  has(run({ sfGen: "sp", sfSize: "2", sfAvgQuerySec: "3" }), "Trial one size DOWN (Small Gen1 — Snowpark-optimized starts at Medium, 2 credits/hr)");
});

test("sfcost: Simple mode busy + burst idle tails, Snowpipe", () => {
  /* Medium Gen2 5.4cr; busy 500x20s=2.7778h/day; idle 10x600s=1.6667h/day;
     billed 4.4444x22=97.7778h -> 528cr; idle 36.6667h -> 198cr = $594 (37.5%) */
  const out = run({ sfMode: "simple", sfSLoadGB: "1000" });
  has(out, "Medium Gen2 (4 x 1.35 = 5.4 credits/hr on AWS)");
  has(out, "Busy time: 500 queries x 20s = 2.7778 hr/day");
  has(out, "Warehouse compute: 5.4 credits/hr x 97.7778 billed hr = 528 credits x $3.00 = $1,584.00");
  has(out, "Idle waste inside that: 36.6667 idle hr x 5.4 = 198 credits = $594.00 (37.5% of billed warehouse time)");
  has(out, "Snowpipe loading: 1,000 GB x 0.0037 = 3.7 credits = $11.10");
  has(out, "Monthly total: compute $1,595.10 + storage $230.00");
  assert.throws(() => run({ sfMode: "simple", sfSQueries: "5000", sfSQuerySec: "60" }), /over 24\. That needs concurrency/);
  assert.throws(() => run({ sfMode: "simple", sfSQuerySec: "0" }), /not replaced with a 1-second or 60-second guess/);
});

test("sfcost: metering CSV — totals, top warehouse, daily adjustment, run-rate", () => {
  /* Dec1: compute 120, CS 12 -> billed 120. Dec2: compute 80, CS 15 -> 80+7=87.
     Total used 227, billed 207, waived 20. Run-rate 103.5/day x 365/12. */
  const out = run({ sfCsv: [
    "WAREHOUSE_NAME,CREDITS_USED,CREDITS_USED_COMPUTE,CREDITS_USED_CLOUD_SERVICES,START_TIME",
    "WH_A,110,100,10,2026-12-01 00:00:00",
    "WH_A,95,80,15,2026-12-02 00:00:00",
    "WH_B,22,20,2,2026-12-01 00:00:00",
  ].join("\n") });
  has(out, "CSV ANALYSIS (separate from the estimate above — not added to it)");
  has(out, "Total credits used (before cloud-services adjustment): 227 = compute 200 + cloud services 27 x $3.00 = $681.00");
  has(out, "WH_A: 205 credits (90.3%)");
  has(out, "WH_B: 22 credits (9.7%)");
  has(out, "= 207 credits = $621.00 (adjustment waived 20 credits)");
  has(out, "Run-rate: 103.5 billed credits/day x 30.4167 days = 3,148.125 credits/month = $9,444.38/month");
  has(out, "metering history alone cannot prove idle time");
  /* estimate itself is unchanged by the CSV (no double-count) */
  has(out, "Monthly total: compute $2,910.60 + storage $230.00 + transfer $0.00 + AI $0.00 = $3,140.60");
});

test("sfcost: query-history CSV — top user/warehouse, queue %, gap idle", () => {
  const out = run({ sfCsv: [
    "WAREHOUSE_NAME,USER_NAME,WAREHOUSE_SIZE,EXECUTION_TIME,TOTAL_ELAPSED_TIME,QUEUED_OVERLOAD_TIME,START_TIME,END_TIME",
    "WH_A,ALICE,Medium,3600000,3600000,0,2026-12-01T00:00:00Z,2026-12-01T01:00:00Z",
    "WH_A,BOB,Medium,1800000,3600000,1800000,2026-12-01T02:00:00Z,2026-12-01T03:00:00Z",
  ].join("\n") });
  has(out, "QUERY_HISTORY carries no credits — no credit total is invented from it");
  has(out, "Execution time total: 5,400s; elapsed total: 7,200s; queued overload total: 1,800s (25% of elapsed");
  has(out, "ALICE: 3,600 execution s (66.7%)");
  has(out, "BOB: 1,800 execution s (33.3%)");
  has(out, "WH_A: span 3 hr, busy (merged query intervals) 2 hr, idle-within-span 1 hr — at Medium Gen1 4 credits/hr and one cluster that idle span is up to 4 credits");
  /* quoted fields + semicolon delimiter */
  const q = run({ sfCsv: 'WAREHOUSE_NAME;CREDITS_USED;START_TIME\n"WH;X";10;2026-12-01' });
  has(q, '"WH;X"'.slice(1, -1) + ": 10 credits (100%)");
});

test("sfcost: loud validation — no silent defaults, clamps or fallbacks", () => {
  assert.throws(() => run({ sfHours: "" }), /Busy query hours \/ day is blank/);
  assert.throws(() => run({ sfHours: "30" }), /must be at most 24, got 30\. Nothing was clamped/);
  assert.throws(() => run({ sfStorageTB: "-5" }), /Active storage \(TB\) must be at least 0, got -5/);
  assert.throws(() => run({ sfDays: "22.5" }), /Days \/ month must be a whole number/);
  assert.throws(() => run({ sfDiscount: "25" }), /discount was entered with On-demand selected/);
  assert.throws(() => run({ sfContract: "capacity", sfDiscount: "25", sfCustomCreditPrice: "2.5" }), /not discounted twice/);
  assert.throws(() => run({ sfRegion: "99" }), /Cloud & region selection "99" is out of range/);
  assert.throws(() => run({ sfEdition: "9" }), /Edition selection "9" is out of range/);
  assert.throws(() => run({ sfGen: "gen3" }), /Warehouse generation must be one of gen1, gen2, sp/);
  assert.throws(() => run({ sfStartsPerDay: "0" }), /starts\/resumes per day is 0/);
  assert.throws(() => run({ sfCsv: "FOO,BAR\n1,2" }), /CSV header not recognised/);
  assert.throws(() => run({ sfCsv: "WAREHOUSE_NAME,CREDITS_USED\nWH_A,abc" }), /CSV line 2: CREDITS_USED must be numeric, got "abc"/);
  assert.throws(() => run({ sfCsv: "WAREHOUSE_NAME,CREDITS_USED\nWH_A,-3" }), /CREDITS_USED is negative/);
  assert.throws(() => run({ sfCsv: "WAREHOUSE_NAME,CREDITS_USED" }), /header row plus at least one data row/);
});
