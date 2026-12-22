/* DE A+B fix group E scenario tests (22 Dec 2026): kafka-config, kafka-topic,
   partition-advisor, pii-classifier, snowflake-sizer.
   Run: node --test tests/de-ab-e.test.mjs */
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
for (const f of ["kafka-config","kafka-topic","partition-advisor","pii-classifier","snowflake-sizer"])
  vm.runInContext(read("assets/tools/data-engineering/"+f+".js"),ctx,{filename:f});
const run=(id,inp)=>tools[id].run(inp);

/* ---------- kafka-config ---------- */
test("kafka-config: sample yields valid Debezium JSON",()=>{
  const cfg=JSON.parse(run("kafka-config",tools["kafka-config"].sample));
  assert.equal(cfg.config["database.dbname"],"orders_db");
  assert.equal(cfg.config["table.include.list"],"public.orders,public.customers");
  assert.equal(cfg.config["snapshot.mode"],"initial");
});
test("kafka-config: empty fields fail loudly, never undeployable JSON",()=>{
  assert.throws(()=>run("kafka-config"," | | "),/empty/i);
  assert.throws(()=>run("kafka-config","db |  | prefix"),/empty/i);
  assert.throws(()=>run("kafka-config","db | public.t | "),/empty/i);
});
test("kafka-config: quoted identifiers preserved, not mangled",()=>{
  const cfg=JSON.parse(run("kafka-config",'sales | sales."Order Items", public.users | cdc'));
  assert.equal(cfg.config["table.include.list"],'sales."Order Items",public.users');
});
test("kafka-config: variants + validation",()=>{
  const cfg=JSON.parse(run("kafka-config","db | public.t | p | snapshot=never, decimal=string, tombstones=true, slot=my_slot"));
  assert.equal(cfg.config["snapshot.mode"],"never");
  assert.equal(cfg.config["decimal.handling.mode"],"string");
  assert.equal(cfg.config["tombstones.on.delete"],true);
  assert.equal(cfg.config["slot.name"],"my_slot");
  assert.throws(()=>run("kafka-config","db | public.t | p | snapshot=bogus"),/snapshot/);
  assert.throws(()=>run("kafka-config","db | public.t | p | bogus=1"),/Unknown option/);
  assert.throws(()=>run("kafka-config","db | public.t | p | port=99999"),/port/);
  assert.throws(()=>run("kafka-config","db | notatable | p"),/schema\.table/);
  assert.throws(()=>run("kafka-config","db | public.t | bad prefix!"),/Topic prefix/);
  assert.throws(()=>run("kafka-config","a|b|c|d|e"),/Use:/);
});

/* ---------- kafka-topic ---------- */
test("kafka-topic: sample math consistent everywhere",()=>{
  const out=run("kafka-topic",tools["kafka-topic"].sample);
  assert.match(out,/--partitions 12 --replication-factor 3/);
  assert.match(out,/retention\.ms=604800000/); // 7 days
  assert.equal((out.match(/retention\.ms"?\s*=\s*"?604800000/g)||[]).length,3); // CLI, TF, props
  assert.match(out,/min\.insync\.replicas=2/);
});
test("kafka-topic: garbage numbers fail loudly",()=>{
  assert.throws(()=>run("kafka-topic","t | abc | xyz | q"),/Partitions/);
  assert.throws(()=>run("kafka-topic","t | 0 | 7 | 3"),/between 1/);
  assert.throws(()=>run("kafka-topic","t | 2.5 | 7 | 3"),/whole number/);
  assert.throws(()=>run("kafka-topic","t | 12 | -5 | 3"),/Retention/);
  assert.throws(()=>run("kafka-topic"," | | | "),/empty/i);
});
test("kafka-topic: shell injection in topic name rejected",()=>{
  assert.throws(()=>run("kafka-topic",'x"; rm -rf / # | 12 | 7 | 3'),/invalid/);
});
test("kafka-topic: compacted + infinite retention variant",()=>{
  const out=run("kafka-topic","user.profile | 6 | -1 | 3 | compact");
  assert.match(out,/cleanup\.policy=compact/);
  assert.doesNotMatch(out,/retention\.ms=-86400000/);
  assert.match(out,/delete\.retention\.ms=86400000/);
  assert.throws(()=>run("kafka-topic","t | 6 | 7 | 3 | compact"),/contradicts/);
  const cd=run("kafka-topic","t | 6 | 30 | 3 | compact,delete");
  assert.match(cd,/cleanup\.policy=compact,delete/);
  assert.match(cd,/retention\.ms=2592000000/);
});
test("kafka-topic: retention units + RF=1 warning + minISR follows RF",()=>{
  assert.match(run("kafka-topic","t | 6 | 12h | 3"),/retention\.ms=43200000/);
  assert.match(run("kafka-topic","t | 6 | 2w | 3"),/retention\.ms=1209600000/);
  assert.match(run("kafka-topic","t | 6 | 7 | 1"),/WARNING: replication factor 1/);
  assert.match(run("kafka-topic","t | 6 | 7 | 5"),/min\.insync\.replicas=4/);
});

/* ---------- partition-advisor ---------- */
test("partition-advisor: sample verdict + date partition",()=>{
  const out=run("partition-advisor",tools["partition-advisor"].sample);
  assert.match(out,/2,400,000,000 rows/);
  assert.match(out,/Partition by event_date/);
  assert.match(out,/Cluster \/ sort by region/);
});
test("partition-advisor: unit suffixes parsed, garbage fails loudly",()=>{
  assert.match(run("partition-advisor","t | 2.4B | event_date | append"),/2,400,000,000 rows/);
  assert.match(run("partition-advisor","t | 500M | event_date | append"),/500,000,000 rows/);
  assert.throws(()=>run("partition-advisor","t | banana | x | append"),/not a number/);
  assert.throws(()=>run("partition-advisor","t | -100 | x | append"),/not a number/);
  assert.throws(()=>run("partition-advisor","t | 0 | x | append"),/positive/);
});
test("partition-advisor: small table, empty filters, high-cardinality warning",()=>{
  assert.match(run("partition-advisor","t | 100000 | region | append"),/Don't partition yet/);
  assert.match(run("partition-advisor","t | 500M |  | append"),/\(none given\)/);
  const out=run("partition-advisor","t | 500M | user_id(90000000), event_date | append");
  assert.match(out,/Do NOT partition on user_id/);
  assert.doesNotMatch(out,/Partition by user_id/);
});
test("partition-advisor: engine variants differ",()=>{
  assert.match(run("partition-advisor","t | 2.4B | event_date, region | append | snowflake"),/CLUSTER BY \(event_date, region\)/);
  assert.match(run("partition-advisor","t | 2.4B | event_date | append | iceberg"),/hidden partitioning \(days\(event_date\)\)/);
  assert.match(run("partition-advisor","t | 2.4B | event_date, region | merge | bigquery"),/require partition filters/);
  assert.throws(()=>run("partition-advisor","t | 2.4B | event_date | append | oracle"),/Engine/);
});

/* ---------- pii-classifier ---------- */
test("pii-classifier: sample tiers",()=>{
  const out=run("pii-classifier",tools["pii-classifier"].sample);
  assert.match(out,/customer_email: CONFIDENTIAL/);
  assert.match(out,/ssn_last4: RESTRICTED/);
  assert.match(out,/total: INTERNAL/);
  assert.match(out,/Summary:/);
});
test("pii-classifier: audit false positives fixed",()=>{
  const out=run("pii-classifier","file_name, hostname, table_name, product_name");
  assert.doesNotMatch(out,/CONFIDENTIAL|RESTRICTED/);
});
test("pii-classifier: audit false negatives fixed",()=>{
  const out=run("pii-classifier","company_pan, dateOfBirth, password_hash, otp_code, latitude, device_id");
  assert.match(out,/company_pan: RESTRICTED/);
  assert.match(out,/dateOfBirth: CONFIDENTIAL/);
  assert.match(out,/password_hash: RESTRICTED/);
  assert.match(out,/otp_code: RESTRICTED/);
  assert.match(out,/latitude: CONFIDENTIAL/);
  assert.match(out,/device_id: CONFIDENTIAL/);
});
test("pii-classifier: sample values raise tier with evidence",()=>{
  // ABCPE1234F: 4th char P is a valid PAN holder type (individual).
  const out=run("pii-classifier","contact_ref = a@b.com\nref_code = ABCPE1234F\nmisc = 4111 1111 1111 1111");
  assert.match(out,/contact_ref: CONFIDENTIAL \(high confidence\) — sample value looks like email/);
  assert.match(out,/ref_code: RESTRICTED \(high confidence\) — sample value looks like India PAN/);
  assert.match(out,/misc: RESTRICTED/);
  // ABCDE1234F is PAN-shaped but D is not a holder type — not a real PAN.
  assert.doesNotMatch(run("pii-classifier","ref_code = ABCDE1234F"),/ref_code: RESTRICTED/);
});
test("pii-classifier: empty/garbage fail loudly, regime variant",()=>{
  assert.throws(()=>run("pii-classifier",""),/Paste column/);
  assert.throws(()=>run("pii-classifier","!!!"),/not a column name/);
  assert.match(run("pii-classifier","regime: hipaa\ndiagnosis_code"),/diagnosis_code: RESTRICTED/);
  assert.throws(()=>run("pii-classifier","regime: mars\nemail"),/Regime/);
});

/* ---------- snowflake-sizer ---------- */
test("snowflake-sizer: sample defaults, credits math adds up",()=>{
  setVals({ssGB:200,ssUsers:8,ssWorkload:"bi",ssHours:10,ssDays:22,ssPrice:3});
  const out=run("snowflake-sizer");
  assert.match(out,/Start with: Medium \(4 credits\/hour/);
  assert.match(out,/4 cr\/hr × 1 avg clusters/);
  assert.match(out,/880 credits\/month ≈ \$2,640\/month/); // 4*1*10*22=880, *$3
});
test("snowflake-sizer: garbage/negative fail loudly, never silent X-Small",()=>{
  setVals({ssGB:"",ssUsers:"abc",ssWorkload:"bi",ssHours:10,ssDays:22,ssPrice:3});
  assert.throws(()=>run("snowflake-sizer"),/must be a number/);
  setVals({ssGB:-50,ssUsers:-3,ssWorkload:"bi",ssHours:10,ssDays:22,ssPrice:3});
  assert.throws(()=>run("snowflake-sizer"),/between/);
  setVals({ssGB:200,ssUsers:2.5,ssWorkload:"bi",ssHours:10,ssDays:22,ssPrice:3});
  assert.throws(()=>run("snowflake-sizer"),/whole number/);
});
test("snowflake-sizer: multi-cluster + workload variants + cost consistency",()=>{
  setVals({ssGB:50000,ssUsers:100,ssWorkload:"etl",ssHours:24,ssDays:30,ssPrice:2});
  const out=run("snowflake-sizer");
  assert.match(out,/3X-Large \(64 credits\/hour/);
  assert.match(out,/multi-cluster min 1, max 10/);
  // avg clusters 5.5: 64*5.5*24*30 = 253,440 credits, *$2 = $506,880
  assert.match(out,/253,440 credits\/month ≈ \$506,880\/month/);
  setVals({ssGB:200,ssUsers:8,ssWorkload:"ml",ssHours:10,ssDays:22,ssPrice:3});
  assert.match(run("snowflake-sizer"),/Start with: Large \(8 credits\/hour/); // ML shifts up a size
  setVals({ssGB:5,ssUsers:2,ssWorkload:"bi",ssHours:10,ssDays:22,ssPrice:3});
  assert.match(run("snowflake-sizer"),/Start with: X-Small \(1 credits\/hour/);
});
