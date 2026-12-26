/* DE A+B fix group F scenario tests: spark-sizing, star-schema,
   terraform-gen, warehouse-compare. Run: node --test tests/de-ab-f.test.mjs */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const els = {};
const el = (id) => (els[id] ??= { id, value: "" });
function setVals(obj) { for (const k in els) delete els[k]; for (const [k, v] of Object.entries(obj)) el(k).value = String(v); }
const tools = {};
const ctx = { console, __lazyFill: (id, obj) => { tools[id] = obj; }, $: el };
ctx.window = ctx; ctx.globalThis = ctx;
vm.createContext(ctx);
for (const f of ["spark-sizing", "star-schema", "terraform-gen", "warehouse-compare"])
  vm.runInContext(fs.readFileSync(path.join(ROOT, "assets/tools/data-engineering", f + ".js"), "utf8"), ctx, { filename: f });
const run = (id, inp) => tools[id].run(inp);

/* ---------- spark-sizing ---------- */
test("spark: defaults 6x16c/64GB keep the standard recipe and fit the node", () => {
  setVals({ spkNodes: 6, spkCores: 16, spkRam: 64, spkPerExec: 5, spkDyn: "off" });
  const out = run("spark-sizing");
  assert.match(out, /Executors per node: 3/);
  assert.match(out, /Total executors: 18/);
  assert.match(out, /spark\.executor\.cores=5/);
  assert.match(out, /spark\.executor\.memory=18g/);
});
test("spark: 2-core node never gets executor.cores=5 (audit FAIL)", () => {
  setVals({ spkNodes: 1, spkCores: 2, spkRam: 4, spkPerExec: 5, spkDyn: "off" });
  const out = run("spark-sizing");
  assert.match(out, /spark\.executor\.cores=2/);
  assert.doesNotMatch(out, /executor\.cores=5/);
  assert.match(out, /capped at 2/);
});
test("spark: 64 cores / 8GB is memory-capped, config fits RAM (audit FAIL)", () => {
  setVals({ spkNodes: 4, spkCores: 64, spkRam: 8, spkPerExec: 5, spkDyn: "off" });
  const out = run("spark-sizing");
  const perNode = +out.match(/Executors per node: (\d+)/)[1];
  assert.ok(perNode <= 3, out); // 7GB usable / >=2GB each
  assert.match(out, /Memory-bound/);
  assert.match(out, /spark\.executor\.instances=12/); // 3/node x 4 nodes, not 12/node
});
test("spark: garbage / empty / negative / fractional nodes fail loudly", () => {
  for (const bad of [{ spkNodes: "", spkCores: 16, spkRam: 64 }, { spkNodes: 6, spkCores: "abc", spkRam: 64 },
                     { spkNodes: -1, spkCores: 16, spkRam: 64 }, { spkNodes: 2.5, spkCores: 16, spkRam: 64 },
                     { spkNodes: 6, spkCores: 16, spkRam: 0 }]) {
    setVals({ spkPerExec: 5, spkDyn: "off", ...bad });
    assert.throws(() => run("spark-sizing"), /must be/);
  }
});
test("spark: variants change output — 2 cores/exec and dynamic allocation", () => {
  setVals({ spkNodes: 6, spkCores: 16, spkRam: 64, spkPerExec: 2, spkDyn: "off" });
  const small = run("spark-sizing");
  assert.match(small, /Executors per node: 7/);
  assert.match(small, /spark\.executor\.cores=2/);
  setVals({ spkNodes: 6, spkCores: 16, spkRam: 64, spkPerExec: 5, spkDyn: "on" });
  const dyn = run("spark-sizing");
  assert.match(dyn, /dynamicAllocation\.enabled=true/);
  assert.match(dyn, /dynamicAllocation\.maxExecutors=18/);
  assert.doesNotMatch(dyn, /executor\.instances/);
});
test("spark: huge cluster arithmetic stays consistent", () => {
  setVals({ spkNodes: 100, spkCores: 128, spkRam: 1024, spkPerExec: 5, spkDyn: "off" });
  const out = run("spark-sizing");
  assert.match(out, /Total executors: 2500/);
});

/* ---------- warehouse-compare ---------- */
const WC = { wcTB: 50, wcHrs: 200, wcStore: 10, wcSfRate: 2.50, wcBqRate: 6.25, wcDbRate: 0.12,
             wcSize: "Medium", wcGen: "gen1", wcBqMode: "ondemand", wcSlots: 100, wcSlotRate: 0.04, wcDbuHr: 10 };
test("warehouse: defaults reproduce audit numbers and name the cheapest", () => {
  setVals(WC);
  const out = run("warehouse-compare");
  assert.match(out, /SNOWFLAKE \(Medium Gen1\): {2}\$2,230/);   // 200*4*2.5 + 10*23
  assert.match(out, /BIGQUERY \(on-demand\): \$513/);            // 50*6.25 + 10*20
  assert.match(out, /DATABRICKS.*\$470/);                        // 200*10*0.12 + 230
  assert.match(out, /Cheapest on these inputs: Databricks/);
});
test("warehouse: garbage / negative / all-zero fail loudly, never silent $0", () => {
  setVals({ ...WC, wcTB: "abc" }); assert.throws(() => run("warehouse-compare"), /TB scanned/);
  setVals({ ...WC, wcHrs: -5 }); assert.throws(() => run("warehouse-compare"), /Compute hours/);
  setVals({ ...WC, wcTB: 0, wcHrs: 0, wcStore: 0 }); assert.throws(() => run("warehouse-compare"), /Enter a workload/);
  setVals({ ...WC, wcSfRate: "" }); assert.throws(() => run("warehouse-compare"), /Snowflake \$ \/ credit/);
});
test("warehouse: size + Gen2 variants change Snowflake math consistently", () => {
  setVals({ ...WC, wcSize: "Large", wcGen: "gen2" });
  const out = run("warehouse-compare");
  // 200 hrs * 8 * 1.35 credits * $2.50 = $5,400 + $230 storage
  assert.match(out, /SNOWFLAKE \(Large Gen2\): {2}\$5,630/);
  assert.match(out, /10\.8 credits\/hr/);
});
test("warehouse: BigQuery slot mode prices slot-hours and requires hours", () => {
  setVals({ ...WC, wcBqMode: "slots", wcSlots: 100, wcSlotRate: 0.04 });
  const out = run("warehouse-compare");
  assert.match(out, /BIGQUERY \(Editions slots\): \$1,000/); // 100*200*0.04=800 + 200 storage
  setVals({ ...WC, wcBqMode: "slots", wcHrs: 0 });
  assert.throws(() => run("warehouse-compare"), /slot-hours/);
});
test("warehouse: asymmetric workload is called out, not silently rigged", () => {
  setVals({ ...WC, wcTB: 5000, wcHrs: 0 });
  assert.match(run("warehouse-compare"), /Asymmetric inputs/);
});

/* ---------- star-schema ---------- */
test("star: sample gains natural keys, unknown members, grain note", () => {
  const out = run("star-schema", tools["star-schema"].sample);
  assert.match(out, /create table dim_customer/);
  assert.match(out, /customer_id varchar not null, {2}-- natural\/business key/);
  assert.match(out, /insert into dim_customer \(customer_key, customer_id, name, city, tier\) values \(-1, 'Unknown'/);
  assert.match(out, /date_key int not null/);
  assert.match(out, /total decimal\(18,2\)/);
});
test("star: dim_ prefix is never doubled (audit FAIL)", () => {
  const out = run("star-schema", "fct_orders: total | dim_customer: name");
  assert.match(out, /create table dim_customer \(/);
  assert.doesNotMatch(out, /dim_dim_/);
  assert.match(out, /customer_key bigint not null references dim_customer\(customer_key\)/);
});
test("star: SCD2 dimension gets effective dating; SCD1 does not", () => {
  const out = run("star-schema", "fct_orders: total | customer[scd2]: name, tier | product[scd1]: name");
  assert.match(out, /SCD Type 2/);
  assert.match(out, /effective_from date not null/);
  assert.match(out, /is_current boolean not null default true/);
  assert.equal((out.match(/effective_from/g) || []).length, 2); // DDL + unknown-member insert, product excluded
});
test("star: typed attributes/measures, additivity and degenerate dimensions", () => {
  const out = run("star-schema",
    "fct_orders(grain=order_line): total:decimal(12,2), qty:int, balance:decimal(12,2):semi-additive, margin_pct:double:non-additive, order_number:varchar:degenerate | customer: name:varchar(100), signup_date:date, is_active:boolean");
  assert.match(out, /Grain: one row per order_line/);
  assert.match(out, /name varchar\(100\)/);
  assert.match(out, /signup_date date/);
  // Comma precedes the comment (a comma inside/after it would not separate).
  assert.match(out, /balance decimal\(12,2\), {2}-- semi-additive/);
  assert.match(out, /margin_pct double, {2}-- NON-additive/);
  assert.match(out, /order_number varchar {2}-- degenerate dimension/);
  assert.match(out, /Careful: balance \(semi-additive\), margin_pct \(non-additive\)/);
});
test("star: supplied natural key and date dim are not duplicated", () => {
  const out = run("star-schema", "fct_orders: total | customer: customer_id, name | date: day_name");
  assert.equal((out.match(/customer_id varchar/g) || []).length, 1);
  assert.doesNotMatch(out, /yyyymmdd/);
});
test("star: garbage, duplicates, bad types and collisions fail loudly", () => {
  assert.throws(() => run("star-schema", "fct_orders: total"), /Use: fact/);
  assert.throws(() => run("star-schema", "fct_orders: total | customer: name, name"), /Duplicate column/);
  assert.throws(() => run("star-schema", "fct_orders: total | customer: name | customer: city"), /Duplicate dimension/);
  assert.throws(() => run("star-schema", "fct_orders: total:money | customer: name"), /not supported/);
  assert.throws(() => run("star-schema", "fct_orders: total:decimal(12,2):sometimes | customer: name"), /additive, semi-additive/);
  assert.throws(() => run("star-schema", "fct_orders: customer_key | customer: name"), /collides with the generated foreign key/);
  // [scd3] is now supported but needs a :tracked attribute; unknown variants still throw.
  assert.throws(() => run("star-schema", "fct_orders: total | customer[scd3]: name"), /no attribute is marked :tracked/);
  assert.throws(() => run("star-schema", "fct_orders: total | customer[scd9]: name"), /dimension variant is \[scd1\], \[scd2\], \[scd3\]/);
  assert.throws(() => run("star-schema", "fct orders: total | customer: name"), /not a plain identifier/);
});

/* ---------- terraform-gen ---------- */
test("terraform: sample now includes provider pin, schema and usable grants", () => {
  const out = run("terraform-gen", tools["terraform-gen"].sample);
  assert.match(out, /required_providers/);
  assert.match(out, /source {2}= "snowflakedb\/snowflake"/);
  assert.match(out, /# Schema PUBLIC is auto-created/); // PUBLIC exists with DB; a snowflake_schema resource would fail apply as already-existing
  assert.doesNotMatch(out, /resource "snowflake_schema"/);
  assert.match(out, /warehouse_size {6}= "MEDIUM"/);
  assert.match(out, /snowflake_grant_privileges_to_account_role" "db_usage"/);
  assert.match(out, /snowflake_grant_privileges_to_account_role" "warehouse_usage"/);
  assert.match(out, /"CREATE TABLE"/); // default grants=write
  // braces balance
  assert.equal((out.match(/\{/g) || []).length, (out.match(/\}/g) || []).length);
});
test("terraform: variants change output — schema, grants=read, multi-cluster, timeout", () => {
  const out = run("terraform-gen", "ANALYTICS | COMPUTE_WH | x-large | ANALYST | MART | grants=read, multi_cluster=1-3, statement_timeout=3600, auto_suspend=120");
  assert.match(out, /name {5}= "MART"/);
  assert.match(out, /warehouse_size {6}= "X-LARGE"/);
  assert.match(out, /auto_suspend {8}= 120/);
  assert.match(out, /min_cluster_count {3}= 1/);
  assert.match(out, /max_cluster_count {3}= 3/);
  assert.match(out, /statement_timeout_in_seconds = 3600/);
  assert.doesNotMatch(out, /CREATE TABLE/);
  assert.match(out, /privileges {8}= \["SELECT"\]/);
});
test("terraform: extra/unknown fields fail loudly instead of being ignored (audit FAIL)", () => {
  assert.throws(() => run("terraform-gen", "ANALYTICS | COMPUTE_WH | MEDIUM | R | PUBLIC | grants=read | extra"), /Too many fields/);
  assert.throws(() => run("terraform-gen", "ANALYTICS | COMPUTE_WH | MEDIUM | R | PUBLIC | owner=me"), /Unknown option 'owner'/);
  assert.throws(() => run("terraform-gen", "ANALYTICS | COMPUTE_WH | MEDIUM | R | PUBLIC | grants=admin"), /grants must be/);
  assert.throws(() => run("terraform-gen", "ANALYTICS | COMPUTE_WH | MEDIUM | R | PUBLIC | multi_cluster=3-1"), /invalid/);
  assert.throws(() => run("terraform-gen", "ANALYTICS | COMPUTE_WH | MEDIUM | R | PUBLIC | auto_suspend=soon"), /whole number/);
});
test("terraform: identifier and size validation kept", () => {
  assert.throws(() => run("terraform-gen", 'ANALYTICS"; DROP | COMPUTE_WH | MEDIUM | R'), /not a plain Snowflake identifier/);
  assert.throws(() => run("terraform-gen", "ANALYTICS | COMPUTE_WH | HUGE | R"), /not a Snowflake size/);
  assert.throws(() => run("terraform-gen", "ANALYTICS | COMPUTE_WH"), /Use: DATABASE/);
  const out = run("terraform-gen", "A | W | xsmall | R | S | grants=none, provider_version=>= 0.100.0");
  assert.match(out, /version = ">= 0\.100\.0"/);
  assert.match(out, /grants=none/);
  assert.doesNotMatch(out, /grant_privileges/);
});
