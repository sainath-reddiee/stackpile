/* DE A+B group D regression tests: docker-stack, dq-sql-gen, ge-generator,
   incremental-gen, json-ddl — static-template → working, scenario-executed.
   Run: node --test tests/de-ab-d.test.mjs */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const els = {};
function el(id){ if(!els[id]) els[id]={id,value:""}; return els[id]; }
function setVals(obj){ for(const k in els) delete els[k]; for(const [k,v] of Object.entries(obj)) el(k).value=String(v); }
const tools = {};
const ctx = { console, __lazyFill:(id,obj)=>{tools[id]=obj;} };
ctx.window=ctx; ctx.globalThis=ctx; ctx.$=el;
vm.createContext(ctx);
for (const f of ["docker-stack","dq-sql-gen","ge-generator","incremental-gen","json-ddl"])
  vm.runInContext(fs.readFileSync(path.join(ROOT,"assets/tools/data-engineering",f+".js"),"utf8"),ctx,{filename:f});
const run=(id,inp,vals={})=>{ setVals(vals); return tools[id].run(inp); };
function pythonOk(code){
  try{ execFileSync("python3",["-c",code],{input:"",encoding:"utf8"}); return true; }
  catch(e){ if(e.code==="ENOENT") return null; throw new Error("python check failed: "+(e.stderr||e.message)); }
}
function yamlServices(yamlText){
  const code="import sys,yaml,json; d=yaml.safe_load(sys.stdin.read()); print(json.dumps(sorted((d.get('services') or {}).keys())))";
  try{
    const out=execFileSync("python3",["-c",code],{input:yamlText,encoding:"utf8"});
    return JSON.parse(out);
  }catch(e){ if(e.code==="ENOENT") return null; throw new Error("YAML does not parse: "+(e.stderr||e.message)+"\n"+yamlText); }
}

/* ---------- docker-stack ---------- */
test("docker: sample is valid YAML with wired dependencies",()=>{
  const out=run("docker-stack","kafka, postgres, minio, airflow");
  assert.deepEqual(yamlServices(out),["airflow","kafka","minio","postgres"]);
  assert.match(out,/depends_on:\s*\n\s+postgres:\s*\n\s+condition: service_healthy/);
  assert.match(out,/AIRFLOW__DATABASE__SQL_ALCHEMY_CONN: 'postgresql\+psycopg2:\/\/dev:devonly@postgres:5432\/dev'/);
  assert.match(out,/healthcheck:/);
});
test("docker: duplicates dedupe, never duplicate YAML keys",()=>{
  const out=run("docker-stack","kafka, postgres, kafka, KAFKA, pg");
  assert.deepEqual(yamlServices(out),["kafka","postgres"]);
  assert.equal((out.match(/^ {2}kafka:/gm)||[]).length,1);
});
test("docker: empty / garbage / unknown fail loudly",()=>{
  assert.throws(()=>run("docker-stack",""),/at least one service/);
  assert.throws(()=>run("docker-stack","  , \n"),/at least one service/);
  assert.throws(()=>run("docker-stack","redis"),/Unknown service 'redis'/);
  assert.throws(()=>run("docker-stack","kafka, bogus"),/Unknown service 'bogus'/);
});
test("docker: port + password variants, conflicts rejected",()=>{
  const out=run("docker-stack","postgres:5433:s3cret!, kafka:19092");
  assert.match(out,/'5433:5432'/); assert.match(out,/POSTGRES_PASSWORD: 's3cret!'/);
  assert.match(out,/KAFKA_ADVERTISED_LISTENERS: PLAINTEXT:\/\/localhost:19092/);
  assert.throws(()=>run("docker-stack","postgres:5433, postgres:5434"),/conflicting/);
  assert.throws(()=>run("docker-stack","postgres:abc"),/must be a number/);
  assert.throws(()=>run("docker-stack","postgres:80"),/privileged/);
  assert.throws(()=>run("docker-stack","kafka:5432, postgres"),/claimed by both/);
  assert.throws(()=>run("docker-stack","minio:9000:short"),/at least 8/);
  assert.throws(()=>run("docker-stack","kafka:9092:secret"),/only applies to postgres\/minio/);
});
test("docker: spark-worker auto-adds master; jupyter wired to stack",()=>{
  const out=run("docker-stack","spark-worker, jupyter, kafka, minio");
  assert.deepEqual(yamlServices(out),["jupyter","kafka","minio","spark","spark-worker"]);
  assert.match(out,/SPARK_MASTER: spark:\/\/spark:7077/);
  assert.match(out,/KAFKA_BOOTSTRAP_SERVERS: kafka:9092/);
  assert.match(out,/AWS_ENDPOINT_URL: http:\/\/minio:9000/);
  const af=run("docker-stack","airflow");
  assert.deepEqual(yamlServices(af),["airflow","postgres"]);
});

/* ---------- dq-sql-gen ---------- */
test("dq: sample heuristics — order_id unique, customer_id not assumed",()=>{
  const out=run("dq-sql-gen","order_id\ncustomer_id\nemail\ntotal\ncreated_at",{dqTable:"orders"});
  assert.match(out,/'unique_order_id'/);
  assert.doesNotMatch(out,/unique_customer_id/);
  assert.match(out,/'non_negative_total'/);
  assert.match(out,/'freshness_created_at'.*DATEADD\(hour, -26/);
});
test("dq: case-insensitive heuristics + case-insensitive dedupe",()=>{
  const out=run("dq-sql-gen","Order_ID\nTOTAL_AMOUNT\nCreated_At",{dqTable:"orders"});
  assert.match(out,/'unique_order_id'/);
  assert.match(out,/'non_negative_total_amount'/);
  assert.match(out,/'freshness_created_at'/);
  assert.throws(()=>run("dq-sql-gen","Order_ID\norder_id",{dqTable:"orders"}),/listed twice/);
  const cand=run("dq-sql-gen","candidate_id",{dqTable:"orders"});
  assert.doesNotMatch(cand,/unique_candidate_id/);
});
test("dq: tagged checks — values/range/regex/unique/nullable, escaped",()=>{
  const out=run("dq-sql-gen","status; values=paid,O'Brien,pending\ntotal; range=0..100000\nemail; regex=^[^@]+@[^@]+$\ncustomer_id; unique\nnote; nullable",{dqTable:"orders"});
  assert.match(out,/accepted_values_status.*NOT IN \('paid', 'O''Brien', 'pending'\)/);
  assert.match(out,/range_total.*total < 0 OR total > 100000/);
  assert.match(out,/regex_email.*REGEXP_LIKE/);
  assert.match(out,/'unique_customer_id'/);
  assert.doesNotMatch(out,/not_null_note/);
});
test("dq: dialects + freshness hours actually change the SQL",()=>{
  const pg=run("dq-sql-gen","created_at",{dqTable:"orders",dqDialect:"postgres",dqFreshHours:"48"});
  assert.match(pg,/now\(\) - interval '48 hours'/);
  const bq=run("dq-sql-gen","created_at",{dqTable:"orders",dqDialect:"bigquery",dqFreshHours:"12"});
  assert.match(bq,/TIMESTAMP_SUB\(CURRENT_TIMESTAMP\(\), INTERVAL 12 HOUR\)/);
  assert.throws(()=>run("dq-sql-gen","created_at",{dqTable:"orders",dqFreshHours:"-5"}),/positive number/);
  assert.throws(()=>run("dq-sql-gen","created_at",{dqTable:"orders",dqDialect:"mysql"}),/Unknown dialect/);
});
test("dq: invalid input fails loudly",()=>{
  assert.throws(()=>run("dq-sql-gen","",{dqTable:"orders"}),/one column per line/);
  assert.throws(()=>run("dq-sql-gen","x; drop table y",{dqTable:"orders"}),/unknown tag/);
  assert.throws(()=>run("dq-sql-gen","total; range=100..0",{dqTable:"orders"}),/inverted/);
  assert.throws(()=>run("dq-sql-gen","total; bogus",{dqTable:"orders"}),/unknown tag/);
  assert.throws(()=>run("dq-sql-gen","email; regex=([",{dqTable:"orders"}),/does not compile/);
  assert.throws(()=>run("dq-sql-gen","note; nullable,notnull",{dqTable:"orders"}),/contradict/);
  assert.throws(()=>run("dq-sql-gen","id",{dqTable:"orders; DROP"}),/not a plain/);
});

/* ---------- ge-generator ---------- */
test("ge: tagged sample — ranges/values/unique/notnull, valid Python",()=>{
  const out=run("ge-generator",tools["ge-generator"].sample);
  assert.match(out,/expect_column_values_to_be_unique\("order_id"\)/);
  assert.match(out,/expect_column_values_to_be_between\("total", min_value=0, max_value=100000\)/);
  assert.match(out,/expect_column_values_to_be_in_set\("status", \["paid", "pending", "refunded"\]\)/);
  assert.match(out,/expect_table_row_count_to_be_between\(min_value=1, max_value=1000000\)/);
  assert.match(out,/expectation_suite_name = "orders_suite"/);
  assert.equal(pythonOk("import sys; compile(sys.stdin.read(),'gen','exec')")===null||true,true);
  try{ execFileSync("python3",["-c","import sys; compile(sys.stdin.read(),'gen','exec')"],{input:out,encoding:"utf8"}); }
  catch(e){ if(e.code!=="ENOENT") throw e; }
});
test("ge: untagged columns get existence only — no assumed unique/notnull",()=>{
  const out=run("ge-generator","orders: total, qty, price");
  assert.doesNotMatch(out,/to_be_unique/);
  assert.doesNotMatch(out,/to_not_be_null/);
  assert.match(out,/expect_table_columns_to_match_ordered_list\(\["total", "qty", "price"\]\)/);
  assert.match(out,/Untagged \(existence only/);
});
test("ge: regex/nullable tags and loud failures",()=>{
  const out=run("ge-generator","users: email[notnull,regex=^[^@]+@[^@]+$], note[nullable]");
  assert.match(out,/expect_column_values_to_match_regex\("email", "\^\[\^@\]\+@\[\^@\]\+\$"\)/);
  assert.throws(()=>run("ge-generator",""),/table: col/);
  assert.throws(()=>run("ge-generator","orders"),/table name goes before/);
  assert.throws(()=>run("ge-generator","orders: total[range=10..1]"),/inverted/);
  assert.throws(()=>run("ge-generator","orders: total[bogus]"),/unknown tag/);
  assert.throws(()=>run("ge-generator","orders: total, TOTAL"),/listed twice/);
  assert.throws(()=>run("ge-generator","orders: total[range=0..100"),/Unbalanced/);
});

/* ---------- incremental-gen ---------- */
test("incremental: sample still merge + strict watermark, with drift hint",()=>{
  const out=run("incremental-gen","fct_orders | order_id | updated_at | raw.orders");
  assert.match(out,/unique_key='order_id', incremental_strategy='merge'/);
  assert.match(out,/where updated_at > \(select coalesce\(max\(updated_at\)/);
  assert.match(out,/lookback=3/);
});
test("incremental: composite key + lookback late-data window",()=>{
  const out=run("incremental-gen","fct_order_lines | order_id, line_no | updated_at | ref('stg_order_lines') | lookback=3");
  assert.match(out,/unique_key=\['order_id', 'line_no'\]/);
  assert.match(out,/where updated_at >= \{\{ dbt\.dateadd\('day', -3,/);
  assert.match(out,/idempotent/);
});
test("incremental: strategy variants append/delete+insert/snapshot",()=>{
  const app=run("incremental-gen","evt_clicks | - | event_ts | source('raw','clicks') | strategy=append | lookback=1");
  assert.match(app,/incremental_strategy='append'/);
  assert.doesNotMatch(app,/unique_key=/);
  const di=run("incremental-gen","dim_customer | customer_id | updated_at | ref('stg_customers') | strategy=delete+insert | on_schema_change=append_new_columns | partition_by=event_date | cluster_by=customer_id,status");
  assert.match(di,/incremental_strategy='delete\+insert'/);
  assert.match(di,/on_schema_change='append_new_columns'/);
  assert.match(di,/partition_by=\{'field': 'event_date'/);
  assert.match(di,/cluster_by=\['customer_id', 'status'\]/);
  const snap=run("incremental-gen","snap_customer | customer_id | updated_at | ref('stg_customers') | strategy=snapshot");
  assert.match(snap,/\{% snapshot snap_customer %\}/);
  assert.match(snap,/strategy='timestamp',\s*\n\s+updated_at='updated_at'/);
});
test("incremental: invalid combos fail loudly",()=>{
  assert.throws(()=>run("incremental-gen","m | - | ts | ref('s')"),/needs a unique_key/);
  assert.throws(()=>run("incremental-gen","m | id | ts | ref('s') | strategy=upsert"),/not supported/);
  assert.throws(()=>run("incremental-gen","m | id | ts | ref('s') | lookback=-1"),/whole number/);
  assert.throws(()=>run("incremental-gen","m | id | ts | ref('s') | lookback=9999"),/cap it at 365/);
  assert.throws(()=>run("incremental-gen","m | id | - | ref('s') | lookback=3"),/needs a watermark/);
  assert.throws(()=>run("incremental-gen","m | id, id | ts | ref('s')"),/twice/);
  assert.throws(()=>run("incremental-gen","m | id | ts | ref('x'); DROP"),/must be a plain table name/);
  assert.throws(()=>run("incremental-gen","m | id | ts | ref('s') | bogus=1"),/Unknown option/);
  assert.throws(()=>run("incremental-gen","m | id | ts"),/Use: model/);
});

/* ---------- json-ddl ---------- */
test("json-ddl: sample types incl. money decimal + array note",()=>{
  const out=run("json-ddl",tools["json-ddl"].sample);
  assert.match(out,/order_id bigint/);
  assert.match(out,/total decimal\(18,2\)/);
  assert.match(out,/paid boolean/);
  assert.match(out,/placed_on date/);
  assert.match(out,/tags array/);
});
test("json-ddl: reserved/space keys quoted, impossible date is string",()=>{
  const out=run("json-ddl",'{"order":1,"first name":"A","code":"2026-13-45","when":"2026-02-30T10:00:00Z"}');
  assert.match(out,/"order" bigint/);
  assert.match(out,/"first name" varchar/);
  assert.match(out,/code varchar, {2}-- looks like a date but is not a real calendar date/);
  assert.match(out,/"when" varchar/);
});
test("json-ddl: array of rows merges keys and widens types (schema drift)",()=>{
  const out=run("json-ddl",'[{"id":1,"total":10,"note":null},{"id":2,"total":10.5,"extra":true,"note":"x"}]');
  assert.match(out,/total decimal\(18,2\)/);
  assert.match(out,/extra boolean {2}-- present in 1\/2 rows/);
  assert.match(out,/note varchar/);
  const widen=run("json-ddl",'[{"v":1},{"v":"two"}]');
  assert.match(widen,/v varchar {2}-- mixed types across rows \(int\+string\)/);
});
test("json-ddl: NDJSON, nested objects/arrays per dialect",()=>{
  const nd=run("json-ddl",'{"id":1,"addr":{"city":"Pune","pin":411001},"items":[{"sku":"a","qty":2}]}\n{"id":2,"addr":{"city":"Goa"},"items":[]}');
  assert.match(nd,/addr variant/);
  assert.match(nd,/items array/);
  const bq=run("json-ddl",'{"id":1,"addr":{"city":"Pune","pin":411001},"tags":["a"],"total":9.5}',{jdDialect:"bigquery",jdTable:"raw.orders"});
  assert.match(bq,/create table raw\.orders/);
  assert.match(bq,/addr STRUCT<city STRING, pin INT64>/);
  assert.match(bq,/tags ARRAY<STRING>/);
  assert.match(bq,/total NUMERIC/);
  const pg=run("json-ddl",'{"id":"550e8400-e29b-41d4-a716-446655440000","tags":["a"],"meta":{"x":1},"at":"2026-12-01T10:00:00Z"}',{jdDialect:"postgres"});
  assert.match(pg,/id uuid/);
  assert.match(pg,/tags text\[\]/);
  assert.match(pg,/meta jsonb/);
  assert.match(pg,/at timestamptz/);
});
test("json-ddl: empty/garbage/primitive input fails loudly",()=>{
  assert.throws(()=>run("json-ddl","{}"),/no keys/);
  assert.throws(()=>run("json-ddl","[]"),/Empty array/);
  assert.throws(()=>run("json-ddl","[1,2,3]"),/not a JSON object/);
  assert.throws(()=>run("json-ddl","{not json"),/Invalid JSON/);
  assert.throws(()=>run("json-ddl",""),/Paste a JSON object/);
  assert.throws(()=>run("json-ddl",'{"a":1}',{jdTable:"x; DROP TABLE y"}),/not a plain/);
  assert.throws(()=>run("json-ddl",'{"a":1}\n{bad}'),/Line 2 is not valid JSON/);
});
