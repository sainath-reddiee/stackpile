/* DE accelerator: soda-gen — SodaCL production checks, scenario-executed.
   Run: node --test tests/de-acc-soda.test.mjs */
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
vm.runInContext(fs.readFileSync(path.join(ROOT,"assets/tools/data-engineering/soda-gen.js"),"utf8"),ctx,{filename:"soda-gen"});
const run=(inp,vals={})=>{ setVals(vals); return tools["soda-gen"].run(inp); };
function yaml(yamlText){
  const code="import sys,yaml,json; print(json.dumps(yaml.safe_load(sys.stdin.read())))";
  try{ return JSON.parse(execFileSync("python3",["-c",code],{input:yamlText,encoding:"utf8"})); }
  catch(e){ if(e.code==="ENOENT") return null; throw new Error("YAML does not parse: "+(e.stderr||e.message)+"\n"+yamlText); }
}
function checks(out,ds){ const d=yaml(out); assert.ok(d&&d["checks for "+ds],"dataset "+ds+" in parsed YAML:\n"+out); return d["checks for "+ds]; }
function heads(list){ return list.map(c=>Object.keys(c)[0]); }

test("soda: legacy sample still works, valid YAML, freshness warn/fail",()=>{
  const out=run("orders: order_id, customer_id, total, placed_on");
  const list=checks(out,"orders"), h=heads(list);
  assert.ok(h.includes("row_count > 0"));
  assert.ok(h.includes("duplicate_count(order_id) = 0"));
  assert.ok(!h.includes("duplicate_count(customer_id) = 0"),"FK column is not assumed unique");
  assert.ok(h.includes("missing_count(total) = 0"));
  const fresh=list.find(c=>Object.keys(c)[0].startsWith("freshness("));
  assert.equal(Object.keys(fresh)[0],"freshness(placed_on) < 26h");
  assert.equal(fresh["freshness(placed_on) < 26h"].warn,"when > 12h");
  assert.equal(fresh["freshness(placed_on) < 26h"].fail,"when > 26h");
});

test("soda: full accelerator table — types/schema, values, range, format, missing%, references, filter, rowcount, custom SQL",()=>{
  const out=run(
    "orders[rowcount=100..1000000, filter=country = 'US']: order_id:bigint[unique,notnull], status[values=paid|pending|refunded], total:decimal(18,2)[range=0..100000,notnull], email[format=email,missing<=1%], customer_id[references=customers.id], updated_at:timestamp[fresh=12h..26h]\n"+
    "  sql: No negative totals | SELECT order_id FROM orders WHERE total < 0",
    {sodaTier:"critical",sodaEnv:"prod"});
  const list=checks(out,"orders"), h=heads(list);
  assert.ok(h.includes("row_count between 100 and 1000000"));
  const schema=list.find(c=>Object.keys(c)[0]==="schema").schema;
  assert.deepEqual(schema.fail["when required column missing"],
    ["order_id","status","total","email","customer_id","updated_at"]);
  assert.equal(schema.warn["when wrong column type"].total,"decimal(18,2)");
  assert.equal(schema.warn["when wrong column type"].order_id,"bigint");
  const status=list.find(c=>JSON.stringify(c).includes("valid values"));
  assert.deepEqual(Object.values(status)[0]["valid values"],["paid","pending","refunded"]);
  const range=list.find(c=>JSON.stringify(c).includes("valid min"));
  assert.equal(Object.values(range)[0]["valid min"],0);
  assert.equal(Object.values(range)[0]["valid max"],100000);
  const email=list.find(c=>Object.keys(c)[0]==="missing_percent(email) <= 1%");
  assert.equal(Object.values(email)[0].warn,"when > 0.5%");
  assert.equal(Object.values(email)[0].fail,"when > 1%");
  assert.ok(h.some(x=>x==="invalid_count(email) = 0"));
  assert.ok(h.includes("values in (customer_id) must exist in customers (id)"));
  const custom=list.find(c=>Object.keys(c)[0]==="failed rows");
  assert.match(Object.values(custom)[0]["fail query"],/SELECT order_id FROM orders WHERE total < 0/);
  for(const c of list){
    const cfg=Object.values(c)[0];
    assert.equal(cfg.filter,"country = 'US'","filter on every check");
    assert.equal(cfg.attributes.sla_tier,"critical");
    assert.equal(cfg.attributes.environment,"prod");
    assert.ok(cfg.name,"every check named");
  }
});

test("soda: multiple tables in one file, qualified names, nullable skips missing",()=>{
  const out=run("analytics.prod.orders: order_id[unique], note[nullable]\ncustomers: id[unique,notnull], email[format=email,nullable]");
  assert.ok(checks(out,"analytics.prod.orders"));
  const cust=checks(out,"customers"), h=heads(cust);
  assert.ok(h.includes("duplicate_count(id) = 0"));
  assert.ok(!h.includes("missing_count(email) = 0"));
  assert.ok(h.some(x=>x==="invalid_count(email) = 0"));
  assert.match(out,/valid format: email/);
});

test("soda: SLA tiers change default freshness; explicit fresh overrides",()=>{
  const crit=run("orders: id, updated_at[fresh]",{sodaTier:"critical"});
  assert.match(crit,/freshness\(updated_at\) < 12h/); assert.match(crit,/warn: when > 6h/);
  const relaxed=run("orders: id, updated_at[fresh]",{sodaTier:"relaxed"});
  assert.match(relaxed,/freshness\(updated_at\) < 4d/); assert.match(relaxed,/warn: when > 2d/);
  const explicit=run("orders: id, updated_at[fresh=30m]",{sodaTier:"critical"});
  assert.match(explicit,/freshness\(updated_at\) < 30m/); assert.doesNotMatch(explicit,/warn:/);
});

test("soda: regex + uuid format + global filter extra",()=>{
  const out=run("users: user_id[format=uuid], code[regex=^[A-Z]{3}-[0-9]+$]",{sodaFilter:"created_at >= current_date - 7"});
  yaml(out);
  assert.match(out,/valid format: uuid/);
  assert.match(out,/valid regex: '\^\[A-Z\]\{3\}-\[0-9\]\+\$'/);
  assert.match(out,/filter: 'created_at >= current_date - 7'/);
});

test("soda: invalid input fails loudly — tags, thresholds, duplicates, contradictions",()=>{
  assert.throws(()=>run(""),/one table per line/);
  assert.throws(()=>run("orders"),/table_name: col1/);
  assert.throws(()=>run("my table: order id"),/not a plain/);
  assert.throws(()=>run("t: ,"),/at least one column|not name/);
  assert.throws(()=>run("orders: id, ID"),/listed twice/);
  assert.throws(()=>run("orders: id\norders: total"),/listed twice/);
  assert.throws(()=>run("orders: id[bogus]"),/unknown tag 'bogus'/);
  assert.throws(()=>run("orders: total[range=100..0]"),/inverted/);
  assert.throws(()=>run("orders: status[values=paid||pending]"),/empty entry/);
  assert.throws(()=>run("orders: status[values=paid|paid]"),/repeats 'paid'/);
  assert.throws(()=>run("orders: email[format=phone]"),/unknown format 'phone'/);
  assert.throws(()=>run("orders: email[missing<=101%]"),/between 0 and 100/);
  assert.throws(()=>run("orders: email[missing<=1%,notnull]"),/contradict/);
  assert.throws(()=>run("orders: note[nullable,notnull]"),/contradict/);
  assert.throws(()=>run("orders: updated_at[fresh=26h..12h]"),/warn threshold must be below fail/);
  assert.throws(()=>run("orders: updated_at[fresh=soon]"),/positive duration/);
  assert.throws(()=>run("orders: customer_id[references=customers]"),/unknown tag/);
  assert.throws(()=>run("orders: total:money"),/unknown type 'money'/);
  assert.throws(()=>run("orders[rowcount=100..10]: id"),/inverted/);
  assert.throws(()=>run("orders[owner=me]: id"),/unknown option 'owner=me'/);
  assert.throws(()=>run("orders: id\n  sql: Bad | DELETE FROM orders"),/must be a SELECT/);
  assert.throws(()=>run("  sql: Orphan | SELECT 1"),/no table above/);
  assert.throws(()=>run("orders: id[regex=([a-z]"),/unbalanced|does not compile/);
  assert.throws(()=>run("orders: id",{sodaTier:"urgent"}),/Unknown SLA tier/);
  assert.throws(()=>run("orders: id",{sodaFilter:"x=1; DROP TABLE y"}),/single SQL predicate/);
});
