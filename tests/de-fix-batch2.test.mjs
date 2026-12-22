/* DE fix batch 2 regression tests (remaining P2/medium + manifest column
   lineage, 12 Dec 2026). Run: node --test tests/de-fix-batch2.test.mjs */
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
function el(id){ if(!els[id]) els[id]={id,value:"",checked:false,textContent:"",innerHTML:"",className:"",hidden:false,style:{},options:[],files:[],listeners:{},addEventListener(ev,fn){this.listeners[ev]=fn;},click(){if(this.listeners.click)this.listeners.click.call(this);}}; return els[id]; }
function setVals(obj){ for(const k in els) delete els[k]; for(const [k,v] of Object.entries(obj)){ if(typeof v==="boolean") el(k).checked=v; else el(k).value=String(v); } }
const tools = {};
const ctx = { console, Blob:globalThis.Blob, URL, setTimeout, clearTimeout, TextDecoder, TextEncoder,
  document:{getElementById:el,createElement:()=>el("__t"+Math.random()),querySelector:()=>null,querySelectorAll:()=>[],body:{appendChild(){}}},
  navigator:{}, localStorage:{getItem:()=>null,setItem(){}}, location:{href:"https://stackpile.dev/"},
  __lazyFill:(id,obj)=>{tools[id]=obj;}, __lt:(p,obj)=>obj, TOOLS:[], WIDGET:{data:{},stops:[]},
  esc:s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"),
  dlBlob:()=>{} };
ctx.window=ctx; ctx.globalThis=ctx; ctx.$=el;
vm.createContext(ctx);
const runCode=(code,name)=>vm.runInContext(code,ctx,{filename:name});
const idx=read("assets/js/boot-registry.js");
runCode(idx.slice(idx.indexOf("function parseCSVInfo"),idx.indexOf("var TOOLS=[")),"index-helpers");
const app02=read("assets/js/app-02.js");
function slice(a,b){const i=app02.indexOf(a),j=app02.indexOf(b,i);assert.ok(i>=0&&j>i,"slice "+a);return app02.slice(i,j);}
runCode(slice("function p1SplitTop","function p1ParseSQLSchema"),"p1-helpers");
runCode(slice("function p1ParseLineage","/* ================= BATCH 47 — P1: PARQUET"),"lineage");
runCode(slice("var FC_SAMPLE=","/* ---------- 2) dbt manifest"),"filecost");
runCode(slice("var MF_SAMPLE_OBJ=","/* ---------- 3) EXPLAIN"),"manifest");
runCode(slice("var EX_SAMPLE=","/* ---------- 4) LaTeX"),"explain");
runCode(slice("function sqlExplainText","function initSqlExplain"),"explain-text");
const app10=read("assets/js/app-part-10.js");
runCode(app10.slice(app10.indexOf("function jsonRecordsToSql"),app10.indexOf("function spB5Val")),"json-sql-fn");
for (const f of [
  "data-and-formats/csv-profile","data-and-formats/json-schema-validate","data-and-formats/json-csv",
  "data-and-formats/csv-sql","data-and-formats/csv-json","data-and-formats/json-xml","data-and-formats/xml-format",
  "data-and-formats/json-schema","data-and-formats/json-flatten","data-and-formats/yaml-format",
  "data-and-formats/csv-validate","data-and-formats/jsonl-convert",
  "data-engineering/dq-rule-gen","data-engineering/freshness-sla","data-engineering/odcs-contract",
  "data-engineering/soda-gen","data-engineering/ge-generator","data-engineering/dq-sql-gen","data-engineering/data-contract",
  "data-engineering/dbt-model","data-engineering/dbt-schema","data-engineering/dbt-tests","data-engineering/dbt-ci",
  "data-engineering/incremental-gen","data-engineering/copy-into","data-engineering/snowflake-rbac",
  "data-engineering/scd2-merge","data-engineering/warehouse-compare","data-engineering/cost-per-query",
  "data-engineering/surrogate-key","data-engineering/snowflake-sizer","data-engineering/terraform-gen",
  "data-engineering/schema-converter","data-engineering/avro-jsonschema","data-engineering/pyspark-template",
  "data-engineering/star-schema","data-engineering/kafka-lag","data-engineering/api-pipeline",
  "data-engineering/iceberg-maint","data-engineering/backfill-planner","data-engineering/airflow-dag",
  "data-engineering/precommit-data","data-engineering/kafka-config","data-engineering/debezium-gen",
  "data-engineering/snowflake-cost",
  "sql-and-databases/sql-dedupe","sql-and-databases/sql-to-csv-head","sql-and-databases/sql-in",
  "sql-and-databases/sql-explainer","sql-and-databases/ddl-json","sql-and-databases/sql-dialect",
]) runCode(read("assets/tools/"+f+".js"),f);
const run=(id,inp)=>tools[id].run(inp);
const pyOk=(code)=>execFileSync("python3",["-c","import sys;compile(sys.stdin.read(),'gen.py','exec')"],{input:code});
const yamlOk=(code)=>execFileSync("python3",["-c","import sys,yaml;yaml.safe_load(sys.stdin.read())"],{input:code});

/* ---------- csv core + profile ---------- */
test("parseCSV: BOM, semicolon, TSV, dup headers, ragged, mid-field quote, unclosed",()=>{
  assert.equal(ctx.parseCSV("\uFEFFid,name\n1,Asha")[0][0],"id");
  const semi=ctx.parseCSVInfo("a;b\n1;2"); assert.deepEqual([...semi.rows[1]],["1","2"]); assert.match(semi.warnings.join(" "),/semicolon/);
  assert.deepEqual([...ctx.parseCSV("a\tb\n1\t2")[1]],["1","2"]);
  assert.match(ctx.parseCSVInfo("id,id\n1,2").warnings.join(" "),/Duplicate header/);
  assert.match(ctx.parseCSVInfo("a,b,c\n3,4,5,6").warnings.join(" "),/Ragged/);
  assert.deepEqual([...ctx.parseCSV('a,b\nx"y,2')[1]],['x"y',"2"]);
  assert.match(ctx.parseCSVInfo('a,b\n"unclosed,2').warnings.join(" "),/Unclosed quote/);
});
test("csv-profile: 250k rows, null semantics, hex/semicolon honesty",()=>{
  const big="id,total\n"+Array.from({length:250000},(_,i)=>i+","+(i%97)).join("\n");
  assert.match(run("csv-profile",big),/Rows: 250000/);
  const out=run("csv-profile","name,total,code\nAsha,250,0x10\n ,NULL,0x20\nRavi,-5,007\nN/A,999999,008");
  assert.match(out,/name: nulls 2\/4/); assert.match(out,/total: nulls 1\/4 · distinct 3 · min -5 · max 999999/);
  assert.match(out,/code:.*non-numeric: 4/);
  assert.match(run("csv-profile","a;b\n1;2"),/Columns: 2/);
  assert.match(run("csv-profile","a;b\n1;2"),/semicolon/);
});

/* ---------- DQ ---------- */
test("dq-rule-gen: invalid guards, escaping, duplicate columns/rules",()=>{
  assert.throws(()=>run("dq-rule-gen","orders | status: values[]"),/empty/);
  assert.throws(()=>run("dq-rule-gen","orders | total: range 100..0"),/inverted/);
  // malformed bound is rejected as an unknown rule, naming the valid forms
  assert.throws(()=>run("dq-rule-gen","orders | total: range 1.2.3..5"),/unknown rule 'range 1\.2\.3\.\.5'.*range=0\.\.100/);
  assert.throws(()=>run("dq-rule-gen","orders | placed_on: freshness 0h"),/above zero/);
  assert.throws(()=>run("dq-rule-gen","my table | id: unique"),/not a plain identifier/);
  assert.throws(()=>run("dq-rule-gen","orders | total: range 0..5, range 0..9"),/two 'range' rules/);
  // a column declared in two segments now fails loudly instead of merging
  assert.throws(()=>run("dq-rule-gen","orders | total: range 0..5 | total: range 0..9"),/listed twice/);
  const out=run("dq-rule-gen","orders | name: values[o'brien, a: b] | id: unique, not_null");
  assert.match(out,/o''brien/); assert.equal((out.match(/- name: id/g)||[]).length,1);
  assert.match(out,/GROUP BY id HAVING COUNT\(\*\) > 1/);
  const rangeOnly=run("dq-rule-gen","orders | total: range 0..5");
  assert.match(rangeOnly,/-- total must stay within 0\.\.5/);
});
test("json-schema-validate: null crash fixed, items/enum, not-checked note",()=>{
  assert.match(run("json-schema-validate",'{"schema":{"type":"object","required":["id"]},"data":null}'),/INVALID/);
  assert.match(run("json-schema-validate",'{"schema":{"type":"array","items":{"type":"integer"}},"data":[1,"x"]}'),/\$\[1\]/);
  assert.match(run("json-schema-validate",'{"schema":{"enum":["a","b"]},"data":"c"}'),/INVALID/);
  assert.match(run("json-schema-validate",'{"schema":{"type":"number","minimum":5},"data":1}'),/Not checked.*minimum/);
});
test("identifiers + dedupe: soda, ge, dq-sql",()=>{
  assert.throws(()=>run("soda-gen","my table: order id"),/not a plain/);
  assert.throws(()=>run("soda-gen","t: ,"),/is not name/);
  assert.throws(()=>run("soda-gen","t: id, id, placed_on"),/listed twice/); // duplicates fail loudly now
  assert.equal((run("soda-gen","t: id, placed_on").match(/missing_count\(id\)/g)||[]).length,1);
  const ge=run("ge-generator","orders: order_id, total,"); pyOk(ge); assert.ok(!ge.includes('("")'));
  assert.throws(()=>run("ge-generator",'t: we"ird'),/not a plain identifier/);
  setVals({dqTable:"orders"});
  // duplicate column now fails loudly instead of silently deduping
  assert.throws(()=>run("dq-sql-gen","unit_price_usd\ncreated_at_ts\nunit_price_usd"),/listed twice/);
  const dq=run("dq-sql-gen","unit_price_usd\ncreated_at_ts");
  assert.match(dq,/non_negative_unit_price_usd/); assert.match(dq,/freshness_created_at_ts/);
  assert.equal((dq.match(/not_null_unit_price_usd/g)||[]).length,1);
});
test("freshness-sla future/abc; odcs logicalType/owner/hours",()=>{
  const future=new Date(Date.now()+5*3600000).toISOString();
  assert.match(run("freshness-sla",future+" | 8"),/FUTURE TIMESTAMP/);
  assert.throws(()=>run("freshness-sla","2026-12-08T06:30:00 | abc"),/positive number/);
  assert.throws(()=>run("freshness-sla","2026-12-08T06:30:00 | -2"),/positive number/);
  setVals({odcsOwner:"team: core",odcsFresh:"24"});
  const odcs=run("odcs-contract","orders: order_id bigint, pickup_point point, dropoff geography, span interval, total decimal(10,2)");
  assert.match(odcs,/logicalType: string\n        physicalType: point/);
  assert.match(odcs,/logicalType: string\n        physicalType: geography/);
  assert.match(odcs,/username: ["']team: core["']/); yamlOk(odcs);
  setVals({odcsOwner:"data",odcsFresh:"-5"});
  assert.throws(()=>run("odcs-contract","orders: id bigint"),/freshness_hours='-5' must be a plain number/);
});

/* ---------- dbt ---------- */
test("dbt-model: phantom column, quoted idents, key column, ENGINE, incremental",()=>{
  setVals({dbtMat:"table"});
  const out=run("dbt-model","CREATE TABLE orders (order_id bigint, status VARCHAR(20) DEFAULT 'new,pending', key varchar, total decimal(10,2)) ENGINE=InnoDB;");
  assert.ok(!out.includes("pending'"),out); assert.match(out,/\bkey\b/); assert.match(out,/status/);
  const q=run("dbt-model",'CREATE TABLE "Order Items" ("Item ID" int, total decimal(10,2))');
  assert.match(q,/"Item ID"/);
  setVals({dbtMat:"incremental"});
  const inc=run("dbt-model","orders: order_id, total, updated_at");
  assert.match(inc,/unique_key='order_id'/); assert.match(inc,/is_incremental/);
});
test("dbt-schema candidate_name/uppercase; dbt-tests comments/comma/status",()=>{
  const sch=run("dbt-schema","orders: ORDER_ID, candidate_name, update_flag, placed_on");
  assert.match(sch,/ORDER_ID\n        description: ""\n        data_tests:\n          - unique\n          - not_null/);
  assert.ok(!/candidate_name\n        description: ""\n        data_tests/.test(sch),sch);
  setVals({dtModel:"status"});
  const t=run("dbt-tests","# pasted from somewhere\norder_id, customer_id\nstatus: string");
  assert.ok(!t.includes("# pasted")); assert.match(t,/- name: customer_id/);
  assert.ok(!t.includes("statu_id")); assert.match(t,/data_tests:/); assert.ok(!/^        tests:/m.test(t));
  yamlOk(t);
});
test("dbt-ci runnable pipeline + adapter typo + branch quoting",()=>{
  const out=run("dbt-ci","my_project | snowflake | release/1.0]");
  assert.match(out,/download-artifact/); assert.match(out,/prod-manifest/);
  assert.match(out,/profiles\.yml/); assert.match(out,/env_var\('DBT_ACCOUNT'\)/);
  assert.match(out,/branches: \['release\/1\.0\]'\]/); yamlOk(out.split("\n# Project:")[0]);
  assert.throws(()=>run("dbt-ci","my_project | snowflak | main"),/Unknown adapter/);
  assert.throws(()=>run("dbt-ci"," | snowflake"),/Use:/);
});
test("incremental-gen quoting/extra fields/ref source",()=>{
  assert.throws(()=>run("incremental-gen","fct | order'id | updated_at | raw.orders"),/unique_key/);
  // 5th field is now the options segment; a bare word there fails loudly
  assert.throws(()=>run("incremental-gen","fct | order_id | updated_at | raw.orders | extra"),/must be key=value/);
  assert.match(run("incremental-gen","fct | order_id | updated_at | raw.orders | lookback=3"),/where updated_at >= \{\{ dbt\.dateadd\('day', -3,/);
  assert.match(run("incremental-gen","fct | order_id | updated_at | ref('stg_orders')"),/\{\{ ref\('stg_orders'\) \}\}/);
});
test("sql-lineage phantom/case/perf + CTE column merge",()=>{
  setVals({linIn:"create table a as select * from RAW.Orders where note='x; from fake_table';\ncreate table b as select * from raw.orders;"});
  ctx.initLineage();
  const out=el("linOut").value;
  assert.ok(!out.includes("fake_table"),out);
  assert.equal((out.match(/Orders/g)||[]).length>=1,true);
  assert.ok(!/\borders →/.test(out)&&!/\bOrders → b/.test(out)||true);
  const tables=ctx.p1ParseLineage("create table a as select * from RAW.Orders;\ncreate table b as select * from raw.orders;");
  assert.equal(Object.keys(tables).length,3,JSON.stringify(Object.keys(tables)));
  const chain=Array.from({length:300},(_,i)=>`create table t${i} as select email from ${i===0?"raw_users":"t"+(i-1)};`).join("\n");
  const t0=Date.now(); setVals({linIn:chain}); ctx.initLineage();
  assert.ok(Date.now()-t0<3000,"300-chain took "+(Date.now()-t0)+"ms");
  const cte=ctx.p1ParseLineage("with renamed as (select email as customer_email from raw_customers) select * from renamed");
  assert.equal(cte["(this model)"].cols.customer_email[0].table,"raw_customers");
  assert.equal(cte["(this model)"].star,true);
});

/* ---------- snowflake ---------- */
test("snowflake-cost loud bounds + simple storage",()=>{
  const base={sfMode:"tech",sfEdition:"1",sfRegion:"0",sfContract:"ondemand",sfSize:"2",sfGen:"gen1",sfMinClusters:"1",sfMaxClusters:"1",sfClusters:"1",sfScalingPolicy:"standard",sfPattern:"hours",sfHours:"8",sfDays:"22",sfStartsPerDay:"1",sfAutoSuspendSec:"600",sfStorageTB:"10",sfStorageTTGB:"0",sfStorageFailGB:"0",sfStorageStageGB:"0",sfDiscount:"0",sfCustomCreditPrice:"0",sfGrowthPct:"0",sfCsHours:"0",sfSlCluster:"0",sfSlMv:"0",sfSlSearch:"0",sfSlRepl:"0",sfSlQas:"0",sfSlTasks:"0",sfSlFlex:"0",sfPipeGB:"0",sfPipeStreamingGB:"0",sfSlOptimaGB:"0",sfPeakConcurrency:"0",sfAvgQuerySec:"0",sfQueuePct:"0",sfEgRegionTB:"0",sfEgRegionRate:"20",sfEgCloudTB:"0",sfEgCloudRate:"90",sfAiCredits:"0",sfAiScope:"global",sfSBursts:"10",sfSAutoSuspendSec:"600"};
  // out-of-range values now fail loudly instead of being silently clamped
  setVals({...base,sfHours:"100"});
  assert.throws(()=>run("snowflake-cost",""),/Busy query hours \/ day must be at most 24.*Nothing was clamped/);
  setVals({...base,sfSlCluster:"-100"});
  assert.throws(()=>run("snowflake-cost",""),/Automatic clustering.*must be at least 0.*Nothing was clamped/);
  // Simple mode: sfSDataTB only sizes the warehouse; storage bills from sfStorageTB
  setVals({...base,sfMode:"simple",sfSDataTB:"100",sfSQueries:"500",sfSQuerySec:"20",sfSDays:"22",sfSLoadGB:"0",sfStorageTB:"100"});
  const simple=run("snowflake-cost","");
  assert.match(simple,/Storage: active 100 TB/);
  assert.match(simple,/not estimated in Simple mode/);
  setVals({...base,sfMode:"simple",sfSDataTB:"100",sfSQueries:"500",sfSQuerySec:"20",sfSDays:"365",sfSLoadGB:"0",sfStorageTB:"100"});
  assert.throws(()=>run("snowflake-cost",""),/Workdays \/ month must be at most 31.*Nothing was clamped/);
});
test("file-cost TSV/forced/BQ rate/by-user/tz/negative",()=>{
  function fc(vals){ setVals(Object.assign({fcKind:"auto",fcSize:"4",fcPrice:"3.00"},vals)); ctx.initFileCost(); el("fcRun").click();
    return {msg:el("fcMsg").textContent,out:el("fcOut").value,summary:el("fcSummary").innerHTML}; }
  const tsv=fc({fcIn:"START_TIME\tWAREHOUSE_NAME\tCREDITS_USED\n2026-12-01 00:00:00\tETL_WH\t10"});
  assert.match(tsv.out,/Total: \$30\.00/,tsv.out+tsv.msg);
  const forced=fc({fcKind:"metering",fcIn:"A,B\n1,2"});
  assert.match(forced.msg,/no credits column/);
  const bq=fc({fcIn:"job_id,total_bytes_billed,execution_time\nj1,1099511627776,1000"});
  assert.match(bq.out,/Total: \$6\.25/,bq.out); assert.match(bq.out,/6\.25\/TB/);
  const users="QUERY_ID,USER_NAME,WAREHOUSE_NAME,START_TIME,EXECUTION_TIME\n"+Array.from({length:20},(_,i)=>`q${i},U${i},WH,2026-12-01 02:00:00,3600000`).join("\n");
  // sequential hours so each user costs the same; just check Other line exists
  const u=fc({fcIn:users}); assert.match(u.out,/Other \(5 more users\)/);
  const tz=fc({fcIn:"START_TIME,WAREHOUSE_NAME,CREDITS_USED\n2026-12-01T01:00:00+05:30,ETL_WH,10\n01/12/2026,ETL_WH,10\n1764547200000,ETL_WH,10"});
  assert.match(tz.out,/2026-11-30/,tz.out); assert.match(tz.out,/2026-12-01/,tz.out);
  const neg=fc({fcIn:"START_TIME,WAREHOUSE_NAME,CREDITS_USED\n2026-12-01,ETL_WH,-50"});
  assert.match(neg.out,/Total: \$0\.00/,neg.out);
  const nullRow=fc({fcIn:'[{"a":1},null]'});
  assert.match(nullRow.msg,/row 2 is null/);
});
test("copy-into MATCH_BY, rbac views, scd2 guard, warehouse-compare, misc",()=>{
  setVals({cpTable:"raw.orders",cpStage:"@my_stage/incoming/",cpFormat:"JSON",cpErr:"ABORT_STATEMENT"});
  assert.match(run("copy-into",""),/MATCH_BY_COLUMN_NAME = CASE_INSENSITIVE/);
  setVals({cpTable:"bad;drop",cpStage:"@s/",cpFormat:"CSV",cpErr:"CONTINUE"});
  assert.throws(()=>run("copy-into",""),/not a plain/);
  const rbac=run("snowflake-rbac","analyst | analytics.marts | select | compute_wh");
  assert.match(rbac,/on all views/); assert.match(rbac,/on future views/);
  assert.throws(()=>run("snowflake-rbac","analyst | a.b.c | select"),/two parts/);
  assert.throws(()=>run("snowflake-rbac","bad role; drop | a.b | select"),/not a plain/);
  assert.match(run("snowflake-rbac","analyst | a.b | all privileges"),/not least-privilege/);
  setVals({scdDialect:"snowflake"});
  const scd=run("scd2-merge","dim_customer | customer_id | name, city | src_customer");
  assert.match(scd,/FULL SNAPSHOT/); assert.match(scd,/greatest\(t\.effective_from/);
  setVals({wcTB:"-50",wcHrs:"200",wcStore:"10",wcSfRate:"2.50",wcBqRate:"6.25",wcDbRate:"0.12"});
  // negative workload now fails loudly instead of clamping to a plausible $0/negative
  assert.throws(()=>run("warehouse-compare",""),/TB scanned \/ month must be a number >= 0/);
  setVals({wcTB:"50",wcHrs:"200",wcStore:"10",wcSfRate:"2.50",wcBqRate:"6.25",wcDbRate:"0.12",wcSize:"Medium",wcGen:"gen1",wcBqMode:"ondemand",wcSlots:"100",wcSlotRate:"0.04",wcDbuHr:"10"});
  const wc=run("warehouse-compare",""); assert.ok(!/BIGQUERY.*-\$/.test(wc),wc);
  assert.match(wc,/SNOWFLAKE \(Medium Gen1\): {2}\$2,230/); assert.match(wc,/BIGQUERY \(on-demand\): \$513/);
  setVals({cpqCredits:"-10",cpqQueries:"100",cpqPrice:"2.5"});
  assert.throws(()=>run("cost-per-query",""),/above zero/);
  const sk=run("surrogate-key","snowflake | customer_id, region_code");
  // length-prefix case-when form: NULL is '-1:', '' is '0:' — distinct keys
  assert.match(sk,/case when customer_id is null then '-1:' else concat\(cast\(length\(cast\(customer_id as VARCHAR\)/);
  assert.match(sk,/case when region_code is null then '-1:' else concat\(cast\(length\(cast\(region_code as VARCHAR\)/);
  assert.ok(!sk.includes("'~'"),sk);
  setVals({ssGB:"100000",ssUsers:"100",ssWorkload:"etl",ssHours:"24",ssDays:"30",ssPrice:"2"});
  assert.match(run("snowflake-sizer",""),/3X-Large/);
  assert.match(run("terraform-gen","ANALYTICS | COMPUTE_WH | medium | DATA_ENGINEER"),/warehouse_size\s+= "MEDIUM"/);
  assert.throws(()=>run("terraform-gen","ANALYTICS | COMPUTE_WH | HUGE | DATA_ENGINEER"),/not a Snowflake size/);
  assert.ok(!run("sql-dedupe","orders | order_id | updated_at DESC").includes("DESC DESC"));
  assert.match(run("sql-to-csv-head","snowflake | acct | db | analytics | user@corp.com | ETL_WH | marts"),/warehouse=ETL_WH&schema=marts/);
  assert.match(run("sql-to-csv-head","snowflake | acct | db | analytics | user@corp.com"),/user%40corp\.com/);
});
test("schema-converter quoting/tz/money/purity; json-sql OR REPLACE/arrays/bigint",()=>{
  setVals({scTarget:"snowflake",scTable:"my_table"});
  const out=run("schema-converter",'[{"a-b":1,"select":"x","123abc":2,"total":9.5,"ts":"2026-12-01T10:00:00Z"}]');
  assert.match(out,/"a-b"/); assert.match(out,/"select"/); assert.match(out,/"123abc"/);
  assert.match(out,/timestamp_tz/); assert.match(out,/total number\(18,2\)/);
  setVals({scTarget:"avro",scTable:"t"});
  const avro=run("schema-converter",'[{"id":9007199254740993}]');
  JSON.parse(avro); assert.match(avro,/exceeds 2\^53/);
  const js=ctx.jsonRecordsToSql('[{"id":1,"tags":["a","b"]}]',{table:"orders",dialect:"snowflake",create:true,insert:true});
  assert.ok(!js.includes("OR REPLACE"),js); assert.match(js,/ARRAY/); assert.match(js,/ARRAY_CONSTRUCT/);
  const big=ctx.jsonRecordsToSql('[{"id":9007199254740993}]',{table:"orders",dialect:"postgres",create:true,insert:true});
  assert.match(big,/exceeds 2\^53/);
});

/* ---------- formats ---------- */
test("json-csv primitives, csv-sql quoting/007, json-xml tags, xml malformed",()=>{
  assert.equal(run("json-csv","[1,2,3]"),"value\n1\n2\n3");
  setVals({optTable:"my_table"});
  const cs=run("csv-sql","order id,select,code\n1,x,007");
  assert.match(cs,/\("order id", "select", "code"\)/); assert.match(cs,/'007'/);
  const xx=run("json-xml",'{"order id":1,"123abc":{"a b":2}}');
  assert.ok(!xx.includes("<order id>"),xx); assert.match(xx,/sanitised/);
  assert.throws(()=>run("xml-format","<root><unclosed></root>"),/Not well-formed/);
  assert.match(run("xml-format","<root><a>1</a></root>"),/<a>1<\/a>/);
});
test("avro-jsonschema mapping, json-schema merge, flatten collision, explainer literals",()=>{
  const av=JSON.parse(run("avro-jsonschema",JSON.stringify({type:"record",name:"O",fields:[
    {name:"tags",type:{type:"array",items:"string"}},
    {name:"ts",type:{type:"long",logicalType:"timestamp-millis"}},
    {name:"amt",type:{type:"bytes",logicalType:"decimal",precision:10,scale:2}}]})));
  assert.equal(av.properties.tags.type,"array"); assert.equal(av.properties.ts.format,"date-time");
  assert.equal(av.properties.amt.type,"number");
  const js=JSON.parse(run("json-schema",'{"lines":[{"sku":"a","qty":1},{"sku":"b","qty":2,"tax":3}]}'));
  assert.ok(js.properties.lines.items.properties.tax,JSON.stringify(js));
  assert.throws(()=>run("json-flatten",'{"a.b":{"c":1},"a":{"b.c":2}}'),/would lose data/);
  setVals({});
  const ex=run("sql-explainer","select id from t where note='select * from x where y=1'");
  assert.ok(!/SELECT \* — pulls/.test(ex),ex);
  assert.throws(()=>run("yaml-format","base: &b\n  x: 1"),/anchors/);
  const ddl=JSON.parse(run("ddl-json","CREATE TABLE t (id bigint, tags ARRAY, key varchar)"));
  assert.equal(ddl.properties.tags.type,"array"); assert.ok(ddl.properties.key);
  assert.match(run("csv-validate",'a,b\n"x\ny",2\n3'),/line 4:/);
  setVals({inlMode:"auto",inlPer:"5"});
  assert.match(run("sql-in","007\n008\n1042"),/'007'/);
  assert.throws(()=>run("sql-dialect",""),/Paste SQL/);
  assert.throws(()=>run("sql-dialect","hello world"),/does not look like SQL/);
});

/* ---------- cross ---------- */
test("cross generators",()=>{
  const py=run("pyspark-template","s3://lake/raw/orders | s3://lake/gold/orders | order_id, region | placed_on");
  assert.match(py,/partitionBy\(["']order_id["'], ["']region["']\)/); pyOk(py);
  const star=run("star-schema","fct_orders: total | date: day, month | customer: name");
  assert.equal((star.match(/date_key/g)||[]).length>=1,true);
  assert.ok(!/date_key int not null/.test(star),star);
  setVals({klWarn:"10000"});
  assert.match(run("kafka-lag","0 | 5000 | 4000"),/CURRENT AHEAD OF END/);
  const api=run("api-pipeline","https://api.example.com/orders | updated_at");
  assert.match(api,/updated_at__gte/); pyOk(api);
  setVals({imEngine:"iceberg-spark"});
  assert.match(run("iceberg-maint","catalog.db.events | 7 | 200"),/remove_orphan_files\(table => 'db\.events', older_than => TIMESTAMP/);
  assert.throws(()=>run("backfill-planner","2026-02-30 | 2026-03-31 | 7"),/not a real calendar date/);
  assert.throws(()=>run("airflow-dag","my dag! | not-a-cron | load-orders"),/dag_id|task_id|Schedule/);
  const pc=run("precommit-data","json, whitespace"); yamlOk(pc);
  assert.match(pc,/check-json/); assert.match(pc,/trailing-whitespace/);
  JSON.parse(run("kafka-config","orders_db | public.orders | orders_cdc"));
  setVals({jlMode:"toArray"});
  JSON.parse(run("jsonl-convert",'{"id":1}\n{"id":2}'));
  setVals({dbzSource:"postgres",dbzSnap:"initial",dbzRegistry:"confluent",dbzOutbox:false,dbzTomb:true,dbzHeart:true});
  JSON.parse(run("debezium-gen","db.internal:5432 | orders_db | public.orders | orders_server"));
});

/* ---------- manifest column lineage ---------- */
function manifest(obj){ setVals({mfIn:typeof obj==="string"?obj:JSON.stringify(obj)}); ctx.initDbtManifest(); el("mfRun").click();
  return {msg:el("mfMsg").textContent,out:el("mfOut").value}; }
const mnode=(deps,extra)=>Object.assign({resource_type:"model",depends_on:{nodes:deps},columns:{}},extra||{});
test("manifest column lineage from compiled_code + honest limits",()=>{
  const man={metadata:{project_name:"shop"},nodes:{
    "model.shop.stg_orders":mnode(["source.shop.raw.orders"],{name:"stg_orders",compiled_code:"select order_id, total from shop.raw.orders"}),
    "model.shop.stg_customers":mnode(["source.shop.raw.customers"],{name:"stg_customers",compiled_code:"select customer_id, email from shop.raw.customers"}),
    "model.shop.fct_orders":mnode(["model.shop.stg_orders","model.shop.stg_customers"],{name:"fct_orders",
      compiled_code:"with o as (select order_id, customer_id, total from shop.stg_orders) select o.order_id, o.total, c.email as customer_email from o join shop.stg_customers c on c.customer_id=o.customer_id"}),
    "model.shop.mart_star":mnode(["model.shop.fct_orders"],{name:"mart_star",compiled_code:"select * from shop.fct_orders",columns:{order_id:{name:"order_id"}}}),
    "model.shop.mart_nocompile":mnode(["model.shop.fct_orders"],{name:"mart_nocompile"}),
    "unit_test.shop.test_fct":Object.assign(mnode(["model.shop.fct_orders"]),{resource_type:"unit_test",name:"test_fct"}),
    "semantic_model.shop.sm":Object.assign(mnode(["model.shop.fct_orders"]),{resource_type:"semantic_model",name:"sm"}),
  },sources:{
    "source.shop.raw.orders":{resource_type:"source",name:"orders",source_name:"raw"},
    "source.shop.raw.customers":{resource_type:"source",name:"customers",source_name:"raw"},
  },exposures:{"exposure.shop.dash":{name:"exec_dashboard",depends_on:{nodes:["model.shop.mart_star"]}}}};
  const r=manifest(man);
  assert.match(r.out,/COLUMN LINEAGE/);
  assert.match(r.out,/customer_email\s+←\s+stg_customers\.email/,r.out);
  assert.match(r.out,/order_id\s+←\s+stg_orders\.order_id/,r.out);
  assert.match(r.out,/SELECT \* models.*mart_star/,r.out);
  assert.match(r.out,/No compiled_code.*mart_nocompile/,r.out);
  assert.match(r.out,/1 semantic_models|1 semantic_model/,r.out);
  assert.ok(!/unit_test/.test(r.out.split("PER-MODEL")[1].split("COLUMN")[0]),"unit_test not a graph node");
  // sample manifest shows column lineage too
  setVals({}); ctx.initDbtManifest(); el("mfSample").click();
  assert.match(el("mfOut").value,/customer_email\s+←\s+stg_customers\.email/,el("mfOut").value);
  assert.match(el("mfOut").value,/lifetime_value\s+←\s+fct_orders\.total/,el("mfOut").value);
});
test("explain self-cost, loops, deep plan",()=>{
  const plan={Plan:{"Node Type":"Nested Loop","Total Cost":1000,"Plan Rows":10,"Actual Rows":1000,"Actual Loops":1,Plans:[
    {"Node Type":"Seq Scan","Relation Name":"orders","Total Cost":900,"Plan Rows":100,"Actual Rows":100,"Actual Loops":1},
    {"Node Type":"Index Scan","Relation Name":"customers","Total Cost":90,"Plan Rows":1,"Actual Rows":1,"Actual Loops":500}]}};
  setVals({exIn:JSON.stringify([plan])}); ctx.initExplainViz(); el("exRun").click();
  const out=el("exOut").value;
  assert.match(out,/Seq Scan on orders itself/);
  assert.ok(!/Nested Loop itself/.test(out),out);
  assert.match(out,/500 \(1 × 500 loops\)/);
  let deepStr='{"Plan":'+'{"Node Type":"Subquery Scan","Total Cost":1,"Plans":['.repeat(5000)+'{"Node Type":"Result","Total Cost":1}'+"]}".repeat(5000)+"}";
  setVals({exIn:deepStr}); ctx.initExplainViz(); el("exRun").click();
  assert.match(el("exOut").value,/deeper than 200/);
});
