/* Accelerator wave 1: orchestration/ingestion tools, 22 Dec 2026.
   Run: node --test tests/de-acc-orchestration.test.mjs */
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
const ctx = { console, __lazyFill:(id,obj)=>{tools[id]=obj;}, $:el, URL, Intl, Date };
ctx.window=ctx; vm.createContext(ctx);
const IDS=["airflow-dag","airflow-validator","cron-airflow","backfill-planner","api-pipeline","incremental-gen","pyspark-template"];
for (const f of IDS)
  vm.runInContext(read("assets/tools/data-engineering/"+f+".js"),ctx,{filename:f});
const run=(id,inp)=>tools[id].run(inp);
const pyOk=(code)=>execFileSync("python3",["-c","import sys;compile(sys.stdin.read(),'gen.py','exec')"],{input:code});

/* ---------- airflow-dag ---------- */
test("dag: classic sample compiles, taskflow + operators + mapping + sla/alert compile",()=>{
  setVals({});
  pyOk(run("airflow-dag",tools["airflow-dag"].sample));
  const tf=run("airflow-dag","nightly | 0 2 * * * | wait:sensor >> extract:bash >> load:map | style=taskflow | sla_hours=4 | alert=slack | max_active_runs=2 | pool=etl");
  pyOk(tf);
  assert.match(tf,/@dag\(/); assert.match(tf,/FileSensor/); assert.match(tf,/\.expand\(/);
  assert.match(tf,/sla_miss_callback/); assert.match(tf,/on_failure_callback/);
  setVals({adStyle:"taskflow"});
  assert.match(run("airflow-dag","d | @daily | a >> b"),/@dag\(/);
  setVals({});
  const ds=run("airflow-dag","consumer | None | load | datasets=s3://lake/orders,dbt://fct_orders");
  pyOk(ds); assert.match(ds,/schedule=\[Dataset\(/);
});
test("dag: loud validation",()=>{
  setVals({});
  assert.throws(()=>run("airflow-dag","d | 0 2 * * * | a | datasets=x"),/dataset/i);
  assert.throws(()=>run("airflow-dag","d | 0 0 31 2 * | a"),/never|impossible|February/i);
  assert.throws(()=>run("airflow-dag","d | @daily | timedelta >> a"),/shadow|reserved/i);
  assert.throws(()=>run("airflow-dag","d | @daily | a >> a_task"),/collid/i);
  assert.throws(()=>run("airflow-dag","d | @daily | a:kafka"),/operator|suffix/i);
  assert.throws(()=>run("airflow-dag","d | @daily | a | retries=2 | retries=3"),/twice|duplicate/i);
});

/* ---------- airflow-validator ---------- */
test("validator: load-blocking defects are ERRORs",()=>{
  setVals({});
  const dup='from airflow import DAG\nfrom airflow.operators.bash import BashOperator\nfrom datetime import datetime\nwith DAG("d",start_date=datetime(2026,1,1),schedule="@daily",catchup=False) as dag:\n a=BashOperator(task_id="x",bash_command="e")\n b=BashOperator(task_id="x",bash_command="e")\n a>>b';
  assert.match(run("airflow-validator",dup),/\[ERROR\][^\n]*duplicate task_id/i);
  assert.match(run("airflow-validator",dup.replace('"@daily"','"99 25 * * *"')),/\[ERROR\][^\n]*cron/i);
  const cyc=dup.replace('task_id="x",bash_command="e")\n a>>b','task_id="y",bash_command="e")\n a>>b>>a');
  assert.match(run("airflow-validator",cyc),/cycle/i);
});
test("validator: sample findings kept, no false orphan for chain/TaskFlow",()=>{
  setVals({});
  const s=run("airflow-validator",tools["airflow-validator"].sample);
  assert.match(s,/catchup=True/); assert.match(s,/orphan/);
  const tf='from airflow.decorators import dag,task\nfrom datetime import datetime\n@dag(start_date=datetime(2026,1,1),schedule="@daily",catchup=False,tags=["x"])\ndef d():\n @task\n def extract(): pass\n @task\n def load(): pass\n e=extract()\n e>>load()\nd()';
  assert.ok(!/never wired/.test(run("airflow-validator",tf)),run("airflow-validator",tf));
});

/* ---------- cron-airflow ---------- */
test("cron: DST spring-forward skips, fall-back ticks once, Kolkata exact",()=>{
  setVals({});
  const spring=run("cron-airflow","30 2 * * * | America/New_York | 2026-03-06T00:00");
  assert.match(spring,/2026-03-07T07:30:00Z/);
  assert.ok(!spring.includes("2026-03-08T"),spring);
  assert.match(spring,/2026-03-09T06:30:00Z/);
  const fall=run("cron-airflow","30 1 * * * | America/New_York | 2026-10-30T00:00");
  assert.equal((fall.match(/2026-11-01T05:30:00Z/g)||[]).length>=1,true);
  assert.ok(!/^\s+\d+\. 2026-11-01.*06:30:00Z/m.test(fall),fall); // second fold named in note, not a tick
  const ist=run("cron-airflow","30 2 * * 1-5 | Asia/Kolkata | 2026-03-06T00:00");
  assert.match(ist,/Asia\/Kolkata/); assert.match(ist,/T21:00:00Z/);
});
test("cron: impossible + OR semantics loud",()=>{
  setVals({});
  assert.throws(()=>run("cron-airflow","0 0 30 2 *"),/never|impossible|February/i);
  assert.match(run("cron-airflow","0 0 1 * 1 | UTC | 2026-03-01T00:00"),/OR/i);
  assert.throws(()=>run("cron-airflow","0 0 * * * | Mars/Olympus"),/timezone/i);
});

/* ---------- backfill-planner ---------- */
test("backfill: waves + cost arithmetic exact, month unit, guard",()=>{
  setVals({});
  const out=run("backfill-planner","2026-01-01 | 2026-03-31 | 7 | parallelism=4 | hours_per_chunk=2 | cost_per_hour=10");
  assert.match(out,/13 × 7-days/); assert.match(out,/4 waves|Wave 4/);
  assert.match(out,/257\.14|25\.71/);
  const mon=run("backfill-planner","2026-01-31 | 2026-04-30 | 1 | unit=month");
  assert.match(mon,/2026-02-28/); assert.match(mon,/2026-03-31/);
  assert.throws(()=>run("backfill-planner","2020-01-01 | 2026-01-01 | 1"),/chunk/i);
  assert.match(run("backfill-planner","2026-01-01 | 2026-01-31 | 7 | mode=append"),/not.idempotent|⛔/i);
});

/* ---------- api-pipeline ---------- */
test("api: sinks + rate limit + state compile across pagination/auth",()=>{
  for(const sink of ["jsonl","parquet","duckdb","snowflake-stage"])
    for(const pg of ["page","cursor","offset","link","none"]){
      setVals({});
      pyOk(run("api-pipeline",`https://api.example.com/orders | updated_at | pagination=${pg} | auth=bearer | sink=${sink} | rps=2`));
    }
  setVals({});
  const out=run("api-pipeline","https://api.example.com/orders | updated_at | sink=jsonl");
  assert.match(out,/os\.replace/); assert.match(out,/Retry-After|retry_after/i);
  assert.throws(()=>run("api-pipeline","https://api.example.com/orders | updated_at | sink=kafka"),/sink/i);
});

/* ---------- incremental-gen ---------- */
test("incremental: adapter x strategy matrix loud + valid",()=>{
  setVals({});
  assert.throws(()=>run("incremental-gen","fct | id | updated_at | raw.t | adapter=bigquery | strategy=insert_overwrite"),/partition_by/);
  assert.throws(()=>run("incremental-gen","fct | id | updated_at | raw.t | adapter=bigquery | strategy=delete+insert"),/bigquery/i);
  const mb=run("incremental-gen","fct | id | event_time | raw.t | adapter=snowflake | strategy=microbatch | begin=2026-01-01");
  assert.match(mb,/microbatch/);
  const mg=run("incremental-gen","fct | id, line_no | updated_at | raw.t | adapter=postgres | strategy=merge");
  assert.match(mg,/unique_key=\['id', 'line_no'\]|unique_key=\["id", "line_no"\]/);
});

/* ---------- pyspark-template ---------- */
test("pyspark: merge/streaming compile, checkpoint loud",()=>{
  setVals({psFormat:"delta",psMerge:"merge"});
  pyOk(run("pyspark-template","s3://a/in | s3://a/out | id | placed_on"));
  setVals({psFormat:"iceberg",psMerge:"merge"});
  assert.match(run("pyspark-template","s3://a/in | catalog.db.out | id | placed_on"),/MERGE INTO/);
  setVals({psSink:"streaming"});
  assert.throws(()=>run("pyspark-template","s3://a/in | s3://a/out | id | placed_on"),/checkpoint/i);
  setVals({});
  pyOk(run("pyspark-template",tools["pyspark-template"].sample));
});

/* ---------- stubs ---------- */
test("boot stubs carry extras for orchestration tools with controls",()=>{
  const reg=read("assets/js/boot-registry.js");
  for(const id of ["airflow-dag","cron-airflow","backfill-planner","api-pipeline","incremental-gen","pyspark-template"]){
    const m=reg.match(new RegExp('__lt\\("data-engineering/'+id+'",\\{.*?\\},\\[([^\\]]*)\\]\\)'));
    assert.ok(m,id+" stub exists");
    assert.ok(m[1].includes('"extras"'),id+" stub keys "+m[1]);
  }
});
