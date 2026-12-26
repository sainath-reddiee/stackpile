import { test } from "node:test";
import assert from "node:assert";
import fs from "node:fs";
function load(id){const src=fs.readFileSync(new URL(`../assets/tools/data-engineering/${id}.js`,import.meta.url),"utf8");
 let tool;new Function("__lazyFill","$",src)((n,o)=>{tool=o;},()=>null);return tool;}
const ids=["airflow-connection-uri-builder","airflow-data-interval-calculator","airflow-retry-timeout",
 "dag-dependency-visualiser","kubernetes-pod-operator-calculator","pipeline-sla-freshness-deadline"];
const T={};ids.forEach(id=>T[id]=load(id));

test("samples run",()=>{for(const id of ids){const out=T[id].run(T[id].sample);assert.ok(out.length>50,id);}});

test("connection: password never echoed, URI paste masked",()=>{
 const out=T["airflow-connection-uri-builder"].run("postgres://etl_user:SuperSecret123@db.example.com:5432/analytics");
 assert.match(out,/Detected: existing connection URI/);assert.ok(!out.includes("SuperSecret123"));assert.match(out,/\*\*\*\*/);
 const en=T["airflow-connection-uri-builder"].run("postgres on db.example.com port 5432 user etl_user schema analytics");
 assert.match(en,/Detected: plain-English/);assert.match(en,/AIRFLOW_CONN_ANALYTICS/);
 assert.throws(()=>T["airflow-connection-uri-builder"].run("garbage"),/Could not detect/);
 assert.throws(()=>T["airflow-connection-uri-builder"].run("postgres | h | 99999 | u | p | s"),/Port must be/);});

test("data interval: daily + catchup + English + bad tz",()=>{
 const out=T["airflow-data-interval-calculator"].run(T["airflow-data-interval-calculator"].sample);
 assert.match(out,/logical_date/);assert.match(out,/Catchup runs.*7/);
 assert.match(T["airflow-data-interval-calculator"].run("daily DAG starting 2026-01-01 in Asia/Kolkata until 2026-01-08"),/Detected:/);
 assert.throws(()=>T["airflow-data-interval-calculator"].run("@daily | 2026-01-01 | Mars/Olympus"),/not a valid IANA/);
 assert.throws(()=>T["airflow-data-interval-calculator"].run("nonsense"),/Describe e\.g\./);});

test("retry: worst case math + overlap warning + English",()=>{
 const out=T["airflow-retry-timeout"].run("retries=3, delay=5m, backoff=2, timeout=30m, runtime=12m, schedule=1h");
 assert.match(out,/Attempts: 4/);assert.match(out,/WARNING/); // 48m + 5+10+20=83m > 60m
 assert.match(T["airflow-retry-timeout"].run("3 retries, 5m delay, 30m timeout, runs 12m"),/Detected:/);
 assert.throws(()=>T["airflow-retry-timeout"].run("retries=99"),/retries must be/);
 assert.throws(()=>T["airflow-retry-timeout"].run("hello"),/Describe e\.g\./);});

test("dag visualiser: layers, mermaid, >> paste, cycle loud",()=>{
 const out=T["dag-dependency-visualiser"].run(T["dag-dependency-visualiser"].sample);
 assert.match(out,/Layer 0: extract/);assert.match(out,/```mermaid/);
 assert.match(T["dag-dependency-visualiser"].run("a >> b >> c"),/Detected: Airflow/);
 assert.match(T["dag-dependency-visualiser"].run("a -> b | 10\nb -> c | 5"),/Critical path: a -> b -> c = 15m/);
 assert.throws(()=>T["dag-dependency-visualiser"].run("a -> b\nb -> a"),/Cycle detected/);
 assert.throws(()=>T["dag-dependency-visualiser"].run("???"),/Could not parse/);});

test("k8s pod: quota exceed + English + validation",()=>{
 const out=T["kubernetes-pod-operator-calculator"].run("cpu=4, memory=8Gi, parallel=10, quota_cpu=32, quota_memory=64Gi");
 assert.match(out,/EXCEEDS quota/);assert.match(out,/KubernetesPodOperator/);
 assert.match(T["kubernetes-pod-operator-calculator"].run("2 cpu, 4Gi memory, 10 parallel pods"),/Detected:/);
 assert.throws(()=>T["kubernetes-pod-operator-calculator"].run("cpu=-1"),/cpu='-1' must be/);
 assert.throws(()=>T["kubernetes-pod-operator-calculator"].run("hello"),/Describe e\.g\./);});

test("sla deadline: backwards math + English + validation",()=>{
 const out=T["pipeline-sla-freshness-deadline"].run(T["pipeline-sla-freshness-deadline"].sample);
 assert.match(out,/Latest pipeline start: 06:00/);assert.match(out,/Upstream must be ready by: 05:40/);
 assert.match(T["pipeline-sla-freshness-deadline"].run("data ready by 07:00, pipeline takes 45m, buffer 15m"),/Detected:/);
 assert.throws(()=>T["pipeline-sla-freshness-deadline"].run("deadline=25:00, runtime=45m"),/deadline must be/);
 assert.throws(()=>T["pipeline-sla-freshness-deadline"].run("hello"),/Describe e\.g\./);});
