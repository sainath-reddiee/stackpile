/* DE deep audit 2026-12-26: cost-sizing (11 tools).
   Ground truth recomputed independently in comments. */
import {test} from "node:test"; import assert from "node:assert/strict";
import fs from "node:fs"; import path from "node:path"; import vm from "node:vm";
import {fileURLToPath} from "node:url";
const ROOT=path.join(path.dirname(fileURLToPath(import.meta.url)),"..");
const IDS=["azure-fabric-capacity","bi-dashboard-query-cost","bigquery-cost","cloud-egress",
"cost-per-query","databricks-cost","file-cost-analysis","ingestion-tool-cost",
"pipeline-cost-per-run","redshift-cost","warehouse-compare"];
function load(id){
  const els={}; const el=(e)=>(els[e]??={id:e,value:"",checked:false});
  const tools={}; const ctx={console,__lazyFill:(i,o)=>tools[i]=o,$:el};
  ctx.window=ctx; ctx.globalThis=ctx; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT,"assets/tools/data-engineering/"+id+".js"),"utf8"),ctx,{filename:id});
  const t=tools[id];
  // seed extras defaults (input value / select selected-or-first)
  const html=String(t.extras||"");
  for(const m of html.matchAll(/<input\b[^>]*\bid="([^"]+)"[^>]*>/g)){
    const v=m[0].match(/\bvalue="([^"]*)"/); if(v)el(m[1]).value=v[1];}
  for(const m of html.matchAll(/<select\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/select>/g)){
    const opts=[...m[2].matchAll(/<option\b[^>]*\bvalue="([^"]*)"([^>]*)>/g)];
    const sel=opts.find(o=>/\bselected\b/.test(o[2]))||opts[0]; if(sel)el(m[1]).value=sel[1];}
  return {t,el};
}
function run(id,inp,vals={}){const {t,el}=load(id);
  for(const [k,v] of Object.entries(vals))el(k).value=String(v);
  return t.run(inp??t.sample??"");}

/* ---- shared parser: strictness that was silently-wrong ---- */
test("parser: typo/unknown/duplicate keys loud, never default-substituted",()=>{
  assert.throws(()=>run("azure-fabric-capacity","cu=64\nreserved_discount=10"),/Unknown option 'reserved_discount'/);
  assert.throws(()=>run("redshift-cost","nodes=4\nstorage_price=0.01"),/Unknown option/);
  assert.throws(()=>run("azure-fabric-capacity","cu=64\ncu=128"),/given twice/);
  assert.throws(()=>run("azure-fabric-capacity","cu=64\nprice_per_cu_hour=0.18 EUR"),/must be one plain number/);
});
test("parser: negative/scientific/non-USD English loud, not misread",()=>{
  assert.throws(()=>run("azure-fabric-capacity","-64 CU, 10 hours per day"),/Negative figure/);
  assert.throws(()=>run("bigquery-cost","we scan 1e6 TB scanned per month"),/Scientific notation/);
  assert.throws(()=>run("bigquery-cost","120 TB scanned per month at €5 per TB"),/USD/);
});
test("parser: JSON + CSV header + CSV key,value naive pastes",()=>{
  assert.match(run("azure-fabric-capacity",'{"cu":64,"hours_per_day":10,"days_per_month":22,"price_per_cu_hour":0.18}'),/Detected: JSON object/);
  assert.match(run("azure-fabric-capacity",'{"cu":64,"hours_per_day":10,"days_per_month":22,"price_per_cu_hour":0.18}'),/Pay-as-you-go: \$2,534\.40/); // 64*10*22*.18
  assert.match(run("cloud-egress","egress_gb_per_month,rate_per_gb\n20000,0.09"),/Detected: CSV usage export/);
  assert.match(run("cloud-egress","egress_gb_per_month,20000\nrate_per_gb,0.09"),/Detected: CSV key,value/);
  assert.throws(()=>run("cloud-egress","egress_gb_per_month,rate_per_gb\n20000,0.09\n30000,0.09"),/ONE data row/);
  assert.throws(()=>run("azure-fabric-capacity",'{"cu":64,"bogus":1}'),/Unknown option 'bogus'/);
});
test("parser: assumed defaults listed; native sample unchanged",()=>{
  const out=run("databricks-cost","dbu_per_hour=16");
  assert.match(out,/Assumed defaults.*hours_per_day=8.*price_per_dbu=0\.55.*vm_cost_per_hour=0/);
  assert.match(run("pipeline-cost-per-run"),/Assumed defaults: none/);
  assert.match(run("pipeline-cost-per-run"),/Cost per run: \$9\.00/);
});

/* ---- per-tool arithmetic ---- */
test("azure: SKU whitelist + reserved billed 730h",()=>{
  assert.throws(()=>run("azure-fabric-capacity","cu=3"),/not a purchasable SKU/);
  assert.throws(()=>run("azure-fabric-capacity","cu=64.5"),/whole number/);
  const s=run("azure-fabric-capacity"); // PAYG 64*220*.18=2534.40; reserved 64*730*.18*.6=5045.76
  assert.match(s,/Pay-as-you-go: \$2,534\.40/); assert.match(s,/Reserved.*\$5,045\.76.*MORE than PAYG/);
  const full=run("azure-fabric-capacity","cu=64\nhours_per_day=24\ndays_per_month=30\nprice_per_cu_hour=0.18");
  assert.match(full,/Pay-as-you-go: \$8,294\.40/); assert.match(full,/saves \$3,248\.64/);
});
test("bi: int dashboards, cache 100, MB naive",()=>{
  assert.throws(()=>run("bi-dashboard-query-cost","dashboards=2.5\ngb_per_query=2"),/whole number/);
  assert.match(run("bi-dashboard-query-cost","dashboards=40\ngb_per_query=2\ncache_hit_pct=100"),/After 100% cache hits: \$0\.00/);
  // 40*24*10*30=288000 q; 500MB=0.48828125GB; TB=137.329; x6.25=858.31
  assert.match(run("bi-dashboard-query-cost","40 dashboards, each query scans 500 MB, 24 refreshes per day"),/\$858\.31/);
});
test("bigquery: free tier opt-in, editable storage, break-even",()=>{
  assert.match(run("bigquery-cost"),/On-demand analysis: \$750\.00/); // pinned native
  const f=run("bigquery-cost","tb_scanned_per_month=120\nfree_tb_per_month=1");
  assert.match(f,/On-demand analysis: \$743\.75/); assert.match(f,/above ~468\.2 TB/); // 1+2920/6.25
  assert.throws(()=>run("bigquery-cost","tb_scanned_per_month=120\nslots=100.5"),/whole number/);
  assert.match(run("bigquery-cost","tb_scanned_per_month=10\nactive_storage_tb=10\nactive_storage_price_per_gb=0.05"),/Storage: \$512\.00/); // 10*1024*.05
});
test("egress: tier widths + CDN re-tiered (ground truth)",()=>{
  // 10240*.09 + 40960*.085 + 102400*.07 + 46400*.05 = 921.60+3481.60+7168+2320 = 13891.20
  const out=run("cloud-egress","egress_gb_per_month=200000\nrate_per_gb=0.09");
  assert.match(out,/Tiered cost: \$13,891\.20/);
  // remaining 100000: 921.60+3481.60+48800*.07=7819.20 (not half of 13891.20)
  assert.match(run("cloud-egress","egress_gb_per_month=200000\ncdn_offload_pct=50"),/100,000 GB origin egress re-priced through the tiers = \$7,819\.20/);
  assert.match(run("cloud-egress","20 TB egress per month"),/Egress: 20,480 GB/);
  assert.match(run("cloud-egress","egress_gb_per_month=50\nfree_gb_per_month=100"),/Tiered cost: \$0\.00/);
});
test("databricks: VM $0 warning, spot VM-only",()=>{
  assert.match(run("databricks-cost","dbu_per_hour=16"),/VM cost is \$0/);
  const out=run("databricks-cost"); // DBU 16*176*.55=1548.80 VM 2.4*176=422.40
  assert.match(out,/Total: \$1,971\.20/); assert.doesNotMatch(out,/VM cost is \$0/);
});
test("ingestion: sign-aware verdict, break-even, million-rows naive",()=>{
  const out=run("ingestion-tool-cost","monthly_active_rows=1000000\nself_host_monthly=5000");
  assert.match(out,/managed is CHEAPER by \$4,992\.00/);
  assert.match(out,/Break-even:.*625,000,000 monthly active rows/); // 5000/8*1e6=625M
  assert.match(run("ingestion-tool-cost","50 million rows per month, 25 connectors"),/\$400\.00\/month/);
  assert.throws(()=>run("ingestion-tool-cost","monthly_active_rows=50M\nconnectors=2.5"),/whole number/);
});
test("pipeline: hours/run naive + overlap warning",()=>{
  assert.match(run("pipeline-cost-per-run","1.5 hours per run, 4 credits per hour, 4 runs per day"),/Cost per run: \$18\.00/); // 1.5*4*3
  assert.match(run("pipeline-cost-per-run","runtime_minutes=100000\nruns_per_day=100"),/more than one warehouse-day/);
});
test("redshift: nodes int, serverless compare + break-even",()=>{
  assert.throws(()=>run("redshift-cost","nodes=2.5"),/whole number/);
  // compute 4*1.086*720=3127.68 storage 30*1024*.024=737.28; serverless 5000*.36+737.28=2537.28
  const out=run("redshift-cost","nodes=4\nstorage_tb=30\nserverless_rpu_hours_per_month=5000");
  assert.match(out,/Serverless compare:.*\$2,537\.28.*cheaper than provisioned by \$1,327\.68/);
  assert.match(out,/Break-even:.*8,688 RPU-hours/); // 3127.68/.36=8688
});

/* ---- originals ---- */
test("cost-per-query: headers, JSON, quoted/thousands, tiny precision",()=>{
  const cpq={cpqCredits:1200,cpqQueries:45000,cpqPrice:2.5};
  assert.match(run("cost-per-query","model,queries,credits\nfct,1000,400",cpq),/fct: \$1,000\.00/);
  assert.match(run("cost-per-query",'[{"name":"fct","queries":1000,"units":400}]',cpq),/Detected: JSON attribution/);
  assert.match(run("cost-per-query",'"fct, orders","1,000",400',cpq),/fct, orders: \$1,000\.00/);
  const tiny=run("cost-per-query","",{cpqCredits:0.001,cpqQueries:1000000,cpqPrice:0.01});
  assert.match(tiny,/Period cost: \$0\.000010/); assert.match(tiny,/Cost per query: \$0\.000000000010/);
  assert.match(run("cost-per-query","a,10,0\nb,10,5",cpq),/a: \$0\.00/);
});
test("file-cost: English/JSON, databricks price, overflow, loud empty",()=>{
  assert.throws(()=>run("file-cost-analysis",""),/size_tb is required/);
  assert.match(run("file-cost-analysis","10 TB parquet dataset, 200 queries per day scanning 5%"),/Detected: plain-English[\s\S]*\$4,680\.00/);
  assert.match(run("file-cost-analysis",'{"size_tb":10,"format":"parquet"}'),/Detected: JSON object/);
  // 100*30*10*30/3600=250 DBU x $0.55 = 137.50 (was $750 at $3 credit price)
  assert.match(run("file-cost-analysis","size_tb=10, engine=databricks, queries_per_day=100"),/\$137\.50\/month at \$0\.55\/DBU/);
  assert.match(run("file-cost-analysis","size_tb=10, storage_usd_tb_month=99"),/\(your override\)/);
  assert.throws(()=>run("file-cost-analysis","size_tb=1000000, growth_pct_month=100, months=120"),/absurd stored size/);
});
test("warehouse-compare: inp never ignored, tiny $, free TB, break-even text",()=>{
  assert.match(run("warehouse-compare","tb_scanned=5000, compute_hours=10"),/5000 TB scanned · 10 compute hrs/);
  assert.match(run("warehouse-compare","tb_scanned=5000 compute_hours=10"),/5000 TB scanned · 10 compute hrs/);
  assert.match(run("warehouse-compare","500 TB scanned, 200 compute hours, 10 TB storage"),/Detected: plain-English/);
  assert.throws(()=>run("warehouse-compare","garbage paste 999"),/NOT silently used/);
  assert.throws(()=>run("warehouse-compare","bogus=1"),/Unknown option 'bogus'/);
  const tiny=run("warehouse-compare","",{wcTB:0.01,wcHrs:0.01,wcStore:0});
  assert.match(tiny,/SNOWFLAKE.*\$0\.1000/); assert.match(tiny,/BIGQUERY.*\$0\.0625/);
  // defaults pinned: SF 2230 BQ 513 DB 470; with 1 free TB BQ=(49*6.25+200)=506.25->$506
  assert.match(run("warehouse-compare",""),/BIGQUERY \(on-demand\): \$513/);
  assert.match(run("warehouse-compare","",{wcBqFreeTB:1}),/BIGQUERY \(on-demand\): \$506/);
  assert.match(run("warehouse-compare",""),/Snowflake vs Databricks: no positive break-even|Snowflake = Databricks at/);
});
test("all 11 samples/extras run and label assumptions",()=>{
  for(const id of IDS){
    const inp=id==="file-cost-analysis"?"size_tb=10":undefined;
    const out=run(id,inp);
    assert.ok(out.length>100,id); assert.match(out,/\$/,id);
  }
});
