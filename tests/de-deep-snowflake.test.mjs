/* DE deep audit 2026-12-26 — snowflake group (11 tools).
   Scenario tests incl. exact audit-failing inputs and naive pastes.
   Run: node --test tests/de-deep-snowflake.test.mjs */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const IDS = ["copy-into","snowflake-auto-suspend","snowflake-cortex-ai-cost","snowflake-cost",
  "snowflake-credit-cost","snowflake-merge","snowflake-rbac","snowflake-sizer",
  "snowflake-time-travel-cost","snowpipe-cost","terraform-gen"];
const decode = (s) => s.replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">")
  .replace(/&quot;/g,'"').replace(/&#39;/g,"'");
function load(id){
  const els = {};
  const el = (eid) => (els[eid] ??= { id:eid, value:"", checked:false });
  const tools = {};
  const ctx = { console, __lazyFill:(i,o)=>{tools[i]=o;}, $:el };
  ctx.window = ctx; ctx.globalThis = ctx; ctx.self = ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT,"assets/tools/data-engineering/"+id+".js"),"utf8"),ctx,{filename:id});
  const tool = tools[id];
  const html = Array.isArray(tool.extras) ? tool.extras.join("\n") : String(tool.extras||"");
  for (const m of html.matchAll(/<input\b[^>]*\bid="([^"]+)"[^>]*>/g)){
    const v = m[0].match(/\bvalue="([^"]*)"/); if (v) el(m[1]).value = decode(v[1]);
    if (/\bchecked\b/.test(m[0])) el(m[1]).checked = true;
  }
  for (const m of html.matchAll(/<select\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/select>/g)){
    const opts = [...m[2].matchAll(/<option\b[^>]*\bvalue="([^"]*)"([^>]*)>/g)];
    const plain = [...m[2].matchAll(/<option>([^<]+)<\/option>/g)];
    const sel = opts.find(o=>/\bselected\b/.test(o[2])) || opts[0];
    if (sel) el(m[1]).value = decode(sel[1]);
    else if (plain[0]) el(m[1]).value = plain[0][1];
  }
  for (const m of html.matchAll(/<textarea\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/textarea>/g))
    el(m[1]).value = decode(m[2]);
  return { tool, el };
}
function run(id, inp, extras = {}){
  const { tool, el } = load(id);
  for (const [k,v] of Object.entries(extras)){ el(k).value = String(v); el(k).checked = v === true; }
  return tool.run(inp ?? tool.sample ?? "");
}

/* ---------- ported cost tools: shared parser ---------- */
test("credit-cost: typo/duplicate keys loud, JSON/CSV/scientific pastes work", () => {
  assert.throws(() => run("snowflake-credit-cost","credits=2500\nprice_per_creditt=99"), /Unknown key 'price_per_creditt'/);
  assert.throws(() => run("snowflake-credit-cost","credits=100\ncredits=2500"), /Duplicate 'credits'/);
  assert.match(run("snowflake-credit-cost",'{"credits":2500,"price_per_credit":3.5,"region":"aws"}'),
    /Detected: JSON object[\s\S]*Ignored \(not used\): region[\s\S]*2,500 credits x \$3\.5 = \$8,750\.00/);
  assert.match(run("snowflake-credit-cost","credits,price_per_credit\n2500,3.5"), /Detected: CSV header row[\s\S]*\$8,750\.00/);
  assert.match(run("snowflake-credit-cost","credits=1e6 # january\nprice_per_credit=.5"), /1,000,000 credits x \$0\.5 = \$500,000\.00/);
  assert.throws(() => run("snowflake-credit-cost","-500 credits at $3 per credit"), /credits must be >= 0 — got -500/);
  assert.throws(() => run("snowflake-credit-cost","credits=1,5"), /Missing\/invalid 'credits'/);
  assert.match(run("snowflake-credit-cost"), /6X-Large \(512 credits\/hr/);
  assert.match(run("snowflake-credit-cost","2500 Snowflake credits at 3 dollars per credit"), /\$7,500\.00/);
});

test("auto-suspend: minutes, never, zero, worse-proposed", () => {
  const out = run("snowflake-auto-suspend",
    "4 credits per hour, 40 sessions per day, current auto-suspend is 10 minutes, proposed 2 minutes, $3 per credit");
  assert.match(out, /current auto-suspend sec=600, proposed auto-suspend sec=120/);
  assert.match(out, /Saving: \$1,920\.00\/month \(640\.0 credits\)/);
  assert.throws(() => run("snowflake-auto-suspend",
    "4 credits per hour, 40 sessions per day, current auto-suspend never, proposed 60 seconds"), /'never'/);
  assert.throws(() => run("snowflake-auto-suspend",
    "credits_per_hour=4\nsessions_per_day=40\ncurrent_suspend_seconds=0\nproposed_suspend_seconds=60"), /never suspend/);
  assert.match(run("snowflake-auto-suspend",
    "credits_per_hour=4\nsessions_per_day=40\ncurrent_suspend_seconds=60\nproposed_suspend_seconds=600"),
    /Extra cost \(proposed suspend is longer\): \$2,160\.00/);
});

test("cortex: M/billion/raw tokens, defaults disclosed", () => {
  assert.match(run("snowflake-cortex-ai-cost","120M input tokens and 30M output tokens a month"),
    /Input tokens: 120M[\s\S]*Total: \$810\.00/);
  assert.match(run("snowflake-cortex-ai-cost","1.2 billion input tokens, 300 million output tokens"),
    /Input tokens: 1200M[\s\S]*Total: \$8,100\.00/);
  assert.match(run("snowflake-cortex-ai-cost","input_tokens=120000000\noutput_tokens=30000000"), /Total: \$810\.00/);
  assert.match(run("snowflake-cortex-ai-cost","120,000,000 input tokens and 30,000,000 output tokens"), /Total: \$810\.00/);
  assert.match(run("snowflake-cortex-ai-cost","input_tokens_millions=120"),
    /Assumed defaults \(not in your input\):.*\$ per 1M input tokens=3/);
});

test("time-travel: churn/retention phrasing and GB sizes", () => {
  const out = run("snowflake-time-travel-cost",
    "10 TB table, churn is 5% daily, retention of 30 days, $23 per TB");
  assert.match(out, /Time Travel \(30d x 5% daily churn\): ~15\.00 TB/);
  assert.match(out, /Total storage: \$655\.50\/month/);
  assert.match(run("snowflake-time-travel-cost","500 GB table, 2% churn, 7 days retention"),
    /Base table storage: 0\.49 TB/);
});

test("snowpipe: averaging phrasing, GB files, defaults disclosed", () => {
  assert.match(run("snowpipe-cost","5000 files a day averaging 20 MB each"), /Volume: 97\.7 GB\/day/);
  assert.match(run("snowpipe-cost","5000 files per day, 0.5 GB per file"), /512 MB is above the sweet spot/);
  assert.match(run("snowpipe-cost"), /Assumed defaults.*credits per 1,000 files \(overhead\)=0\.06/);
});

/* ---------- snowflake-sizer ---------- */
test("sizer: volume ladder, unreachable target, impossible hours, blanks, Gen2", () => {
  assert.match(run("snowflake-sizer","",{ssGB:5000000,ssScanPct:50,ssTargetMin:0}), /Start with: 6X-Large/);
  assert.match(run("snowflake-sizer","",{ssGB:100000,ssScanPct:100,ssTargetMin:1}), /target is NOT met even at the largest size/);
  const imp = run("snowflake-sizer","",{ssHours:24,ssDays:31,ssSessions:100,ssSuspend:86400});
  assert.match(imp, /capped at 24 hr\/day/);
  assert.match(imp, /2,976 credits\/month/);
  assert.match(run("snowflake-sizer","",{ssScanPct:""}), /Blank fields assumed: Typical scan %=100/);
  assert.match(run("snowflake-sizer","",{ssGen:"gen2"}), /Medium \(5\.4 credits\/hour per cluster incl\. 1\.35× Gen2\)/);
  assert.match(run("snowflake-sizer","",{ssSuspend:30}), /AUTO_SUSPEND = 60s \(raised from 30s/);
  assert.throws(() => run("snowflake-sizer","",{ssGB:-5}), /must be between/);
});

/* ---------- terraform-gen ---------- */
test("terraform: PUBLIC schema, duplicate options, BQ location, sniffers", () => {
  const sample = run("terraform-gen");
  assert.doesNotMatch(sample, /resource "snowflake_schema"/);
  assert.match(sample, /Schema PUBLIC is auto-created/);
  assert.match(sample, /schema_name = "\$\{snowflake_database\.this\.name\}\.PUBLIC"/);
  assert.match(run("terraform-gen","ANALYTICS | COMPUTE_WH | MEDIUM | DATA_ENGINEER | MART"),
    /resource "snowflake_schema" "this" \{[\s\S]*name {5}= "MART"/);
  assert.throws(() => run("terraform-gen",
    "ANALYTICS | COMPUTE_WH | MEDIUM | DATA_ENGINEER | MARTS | grants=read, grants=write"), /Option 'grants' given twice/);
  assert.match(run("terraform-gen","bigquery | my-project-1 | analytics | asia-south1"),
    /location {19}= "asia-south1"/);
  assert.match(run("terraform-gen","database=ANALYTICS\nwarehouse=COMPUTE_WH\nsize=MEDIUM\nrole=DATA_ENGINEER\nschema=MARTS"),
    /# Detected: key=value lines/);
  assert.match(run("terraform-gen",
    "CREATE DATABASE ANALYTICS; CREATE WAREHOUSE COMPUTE_WH WAREHOUSE_SIZE=MEDIUM; CREATE ROLE DATA_ENGINEER;"),
    /# Detected: CREATE DATABASE\/WAREHOUSE\/ROLE DDL/);
  assert.match(run("terraform-gen","database ANALYTICS warehouse COMPUTE_WH size MEDIUM role DATA_ENGINEER"),
    /# Detected: labelled plain English/);
  assert.match(run("terraform-gen","ANALYTICS | COMPUTE_WH | 2XLARGE | DATA_ENGINEER"), /warehouse_size {6}= "2X-LARGE"/);
  assert.throws(() => run("terraform-gen",'aws | my-bucket-1 | analytics | ap-south-1 | kms_key=abc"def'),
    /not a KMS key id\/ARN/);
  const az = run("terraform-gen",
    "ANALYTICS_LONG_DATABASE_NAME | COMPUTE_WH | MEDIUM | DATA_ENGINEER | MARTS | backend=azurerm");
  assert.match(az, /storage_account_name = "[a-z0-9]{3,24}"/);
});

/* ---------- copy-into ---------- */
test("copy-into: blank defaults, identity, history, null_if, encoding", () => {
  assert.throws(() => run("copy-into","",{cpTable:""}), /Target table is blank/);
  assert.throws(() => run("copy-into","",{cpStage:""}), /Stage \/ path is blank/);
  assert.throws(() => run("copy-into","",{cpColumns:'order_id, "ORDER_ID", total'}), /listed twice/);
  assert.match(run("copy-into","",{cpColumns:'"order_id", "ORDER_ID", total'}),
    /COPY INTO RAW\.ORDERS \("order_id", "ORDER_ID", TOTAL\)/);
  assert.match(run("copy-into","",{cpTable:"order"}), /COPY INTO "ORDER"/);
  assert.match(run("copy-into","",{cpTable:"db1.sch1.orders"}), /TABLE_NAME => 'DB1\.SCH1\.ORDERS'/);
  assert.match(run("copy-into","",{cpFormatOpts:"null_if=('NULL','')"}), /NULL_IF = \('NULL', ''\)/);
  assert.match(run("copy-into","",{cpFormatOpts:"encoding=UTF-8"}), /ENCODING = UTF8/);
  assert.match(run("copy-into","",{cpFiles:"orders+1.csv"}), /FILES = \('orders\+1\.csv'\)/);
  assert.match(run("copy-into","",{cpFormat:"JSON"}), /newline-delimited JSON set format option strip_outer_array=false/);
});

/* ---------- snowflake-merge ---------- */
test("merge: identity, DDL strings/quoted cols, scripting raise, English", () => {
  assert.match(run("snowflake-merge",'orders | stg | "order_id" | "order_id", "ORDER_ID", total'),
    /INSERT \("order_id", "ORDER_ID", total\)/);
  assert.throws(() => run("snowflake-merge",'orders | stg | "order_id" | order_id, total'),
    /not in the column list/);
  assert.match(run("snowflake-merge",'CREATE TABLE orders ("Order Id" NUMBER PRIMARY KEY, total NUMBER(10,2));'),
    /Detected: CREATE TABLE orders \(2 columns\)/);
  assert.match(run("snowflake-merge",
    "CREATE TABLE orders (order_id NUMBER PRIMARY KEY, status VARCHAR DEFAULT 'a,b', total NUMBER);"),
    /Detected: CREATE TABLE orders \(3 columns\)/);
  const fail = run("snowflake-merge","orders | stg | order_id | order_id, total",{sfDedupe:"fail"});
  assert.match(fail, /declare\n  dup_keys number;\n  dup_exception exception \(-20001,/);
  assert.match(fail, /raise dup_exception;/);
  assert.doesNotMatch(fail, /raise exception \(/);
  assert.match(run("snowflake-merge",
    "merge stg_orders into orders on order_id, columns: order_id, customer_id, total"),
    /Detected: plain English/);
  assert.throws(() => run("snowflake-merge","merge stg_orders into orders on order_id"),
    /no column list/);
  assert.doesNotMatch(run("snowflake-merge","orders | stg | order_id | order_id, total",
    {sfMode:"insert-only",sfChange:"always"}), /always update/);
});

/* ---------- snowflake-rbac ---------- */
test("rbac: single schema, quoted PUBLIC, user order, exempt, English", () => {
  assert.throws(() => run("snowflake-rbac","analyst | marts | select | compute_wh"),
    /single name — give database\.schema/);
  assert.throws(() => run("snowflake-rbac",'"PUBLIC" | analytics.marts | select | compute_wh'),
    /'PUBLIC' is a Snowflake system role/);
  assert.match(run("snowflake-rbac",
    "user: alice = ANALYST_ACCESS\nanalyst_access | analytics.marts | select | compute_wh"),
    /⚠ ANALYST_ACCESS is an access role/);
  assert.match(run("snowflake-rbac",
    "masking: db.sch.pol on db.sch.tbl.email type=string exempt=ACCOUNTADMIN"),
    /is_role_in_session\('ACCOUNTADMIN'\)/);
  assert.match(run("snowflake-rbac","give analyst select on analytics.marts and usage on compute_wh"),
    /Detected: plain English[\s\S]*grant SELECT on all tables in schema ANALYTICS\.MARTS/);
  assert.match(run("snowflake-rbac","grant select, insert on analytics.marts to analyst"),
    /Detected: plain English[\s\S]*grant INSERT on all tables/);
  assert.match(run("snowflake-rbac","analyst | analytics.marts | table:ownership | compute_wh"),
    /OWNERSHIP cannot be granted on future tables/);
  assert.throws(() => run("snowflake-rbac",
    "transfer: function db.sch.f(banana) to NEW_OWNER copy grants"), /not a recognised Snowflake type/);
  assert.throws(() => run("snowflake-rbac","grant: schema analytics : usage to ANALYST"),
    /single name — give database\.schema/);
});

/* ---------- snowflake-cost ---------- */
test("cost: busy cap, suspend equation, CSV guards, strict numbers", () => {
  const never = run("snowflake-cost","",{sfAutoSuspendSec:0,sfHours:24,sfDays:31,sfStartsPerDay:1});
  assert.match(never, /busy 730 hr, idle 0 hr/);
  assert.match(never, /Total warehouse: 3,942 credits/);
  assert.match(run("snowflake-cost","",{sfAutoSuspendSec:30,sfHours:0,sfStartsPerDay:10,sfDays:22}),
    /10 start\(s\) x 60s billed idle tail \(60-second minimum/);
  assert.throws(() => run("snowflake-cost","",{sfHours:"0x10"}), /must be a plain number/);
  assert.throws(() => run("snowflake-cost","",
    {sfCsv:'WAREHOUSE_NAME,CREDITS_USED,START_TIME\nWH1,"1,5",2026-12-01'}), /ambiguous comma/);
  assert.match(run("snowflake-cost","",
    {sfCsv:'WAREHOUSE_NAME,CREDITS_USED,START_TIME\nWH1,"1,500.5",2026-12-01'}),
    /Total credits used \(before cloud-services adjustment\): 1,500\.5/);
  assert.throws(() => run("snowflake-cost","",{sfCsv:"WAREHOUSE_NAME,CREDITS_USED\nWH1,10,999"}),
    /3 cells for 2 header columns/);
  assert.throws(() => run("snowflake-cost","",
    {sfCsv:"WAREHOUSE_NAME,CREDITS_USED,CREDITS_USED\nWH1,10,999"}), /header repeats column/);
  const both = run("snowflake-cost","",
    {sfCsv:"WAREHOUSE_NAME,CREDITS_USED,EXECUTION_TIME,START_TIME\nWH1,10,5000,2026-12-01 10:00:00"});
  assert.match(both, /WAREHOUSE_METERING_HISTORY/);
  assert.match(both, /QUERY_HISTORY/);
  assert.match(run("snowflake-cost","",{sfMode:"simple",sfSDataTB:5000}), /Simple sizing caps at 2X-Large/);
  assert.match(run("snowflake-cost","",{sfEgCloudTB:5,sfEgCloudRate:0}), /\$0\/TB rate/);
});

/* ---------- samples still run ---------- */
test("all 11 samples/defaults run", () => {
  for (const id of IDS) assert.ok(run(id).length > 50, id);
});
