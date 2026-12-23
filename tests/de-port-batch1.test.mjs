import {test} from "node:test"; import assert from "node:assert/strict";
import fs from "node:fs"; import path from "node:path"; import vm from "node:vm";
import {fileURLToPath} from "node:url";
const ROOT=path.join(path.dirname(fileURLToPath(import.meta.url)),"..");
const IDS=["azure-fabric-capacity","bi-dashboard-query-cost","bigquery-cost","cloud-egress","databricks-cost","dbt-cloud-cost","ingestion-tool-cost","pipeline-cost-per-run","redshift-cost","s3-storage-cost","snowflake-auto-suspend","snowflake-cortex-ai-cost","snowflake-credit-cost","snowflake-time-travel-cost","snowpipe-cost","storage-lifecycle-savings"];
const tools={}; const ctx={console,__lazyFill:(id,o)=>tools[id]=o}; ctx.window=ctx; ctx.globalThis=ctx; vm.createContext(ctx);
for(const id of IDS) vm.runInContext(fs.readFileSync(path.join(ROOT,"assets/tools/data-engineering/"+id+".js"),"utf8"),ctx,{filename:id});
const NAIVE={
"azure-fabric-capacity":"F64 capacity running 10 hours per day, 22 days per month",
"bi-dashboard-query-cost":"40 dashboards refreshing 24 refreshes per day, 12 queries per refresh, 2.5 GB per query, 30% cache hits",
"bigquery-cost":"we scan 120 TB scanned per month, 20 TB active storage",
"cloud-egress":"20000 GB egress per month",
"databricks-cost":"16 DBU per hour, 8 hours per day, 22 days per month",
"dbt-cloud-cost":"12 seats, 800000 model runs",
"ingestion-tool-cost":"50M monthly active rows across 25 connectors",
"pipeline-cost-per-run":"45 minutes per run, 4 credits per hour, 4 runs per day",
"redshift-cost":"4 nodes, 24 hours per day, 30 TB storage",
"s3-storage-cost":"50 TB standard, 200 TB glacier",
"snowflake-auto-suspend":"4 credits per hour, 40 sessions per day, current 600 seconds, proposed 60 seconds",
"snowflake-cortex-ai-cost":"120 million input tokens, 30 million output tokens",
"snowflake-credit-cost":"2500 credits at $3 per credit",
"snowflake-time-travel-cost":"10 TB table, 2% churn, 7 days retention",
"snowpipe-cost":"5000 files per day, 20 MB per file",
"storage-lifecycle-savings":"500 TB total, 60% cold data"};
for(const id of IDS){
 test(id+": registered, sample runs, rates labelled",()=>{
  const t=tools[id]; assert.ok(t,id); assert.equal(t.cat,"Data Engineering");
  const out=t.run(t.sample); assert.match(out,/Rates are editable assumptions as of Dec 2026/); assert.match(out,/\$/);
 });
 test(id+": naive English paste + Detected line",()=>{
  const out=tools[id].run(NAIVE[id]); assert.match(out,/^Detected: plain-English figures/); assert.match(out,/\$/);
 });
 test(id+": garbage loud",()=>{ assert.throws(()=>tools[id].run("hello world no numbers here"),/Example|Missing|Could not|Give at least/); });
 test(id+": negative/range loud, no clamp",()=>{
  const bad=tools[id].sample.replace(/=([\d.]+)/,"=-5");
  assert.throws(()=>tools[id].run(bad));
 });
}
test("ground truth spot checks",()=>{
 assert.match(tools["snowflake-credit-cost"].run("credits=2500\nprice_per_credit=3"),/\$7,500\.00/);
 assert.match(tools["bigquery-cost"].run(tools["bigquery-cost"].sample),/On-demand analysis: \$750\.00/);
 assert.match(tools["pipeline-cost-per-run"].run(tools["pipeline-cost-per-run"].sample),/Cost per run: \$9\.00/);
 assert.match(tools["snowflake-auto-suspend"].run(tools["snowflake-auto-suspend"].sample),/Saving: \$/);
 assert.match(tools["snowpipe-cost"].run(tools["snowpipe-cost"].sample),/below the 100-250 MB/);
});
