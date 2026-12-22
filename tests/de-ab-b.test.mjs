/* DE A+B fix batch B regression tests (iceberg-table, scd2-merge,
   schema-converter, dbt-ci, pyspark-template), 22 Dec 2026.
   Run: node --test tests/de-ab-b.test.mjs */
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
function setVals(obj){ for(const k in els) delete els[k]; for(const [k,v] of Object.entries(obj)) el(k).value=String(v); }
const tools = {};
const ctx = { console, Blob:globalThis.Blob, URL, setTimeout, clearTimeout, TextDecoder, TextEncoder,
  document:{getElementById:el,createElement:()=>el("__t"+Math.random()),querySelector:()=>null,querySelectorAll:()=>[],body:{appendChild(){}}},
  navigator:{}, localStorage:{getItem:()=>null,setItem(){}}, location:{href:"https://stackpile.dev/"},
  __lazyFill:(id,obj)=>{tools[id]=obj;}, __lt:(p,obj)=>obj, TOOLS:[], WIDGET:{data:{},stops:[]},
  esc:s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"),
  dlBlob:()=>{} };
ctx.window=ctx; ctx.globalThis=ctx; ctx.$=el;
vm.createContext(ctx);
for (const f of ["iceberg-table","scd2-merge","schema-converter","dbt-ci","pyspark-template"])
  vm.runInContext(read("assets/tools/data-engineering/"+f+".js"),ctx,{filename:f});
const run=(id,inp)=>tools[id].run(inp);
const pyOk=(code)=>execFileSync("python3",["-c","import sys;compile(sys.stdin.read(),'gen.py','exec')"],{input:code});
const yamlOk=(code)=>execFileSync("python3",["-c","import sys,yaml;yaml.safe_load(sys.stdin.read())"],{input:code});

/* ---------- iceberg-table ---------- */
test("iceberg: sample + nested struct/map/array stay one column",()=>{
  setVals({});
  const out=run("iceberg-table",tools["iceberg-table"].sample);
  assert.match(out,/CREATE TABLE lake\.analytics\.gold_orders/);
  assert.match(out,/total decimal\(10,2\)/);
  assert.match(out,/PARTITIONED BY \(days\(placed_on\)\)/);
  const nested=run("iceberg-table","events: id bigint, payload struct<a:int,b:string>, attrs map<string,int>, tags array<string>, amount decimal(18,2), ts timestamp");
  assert.match(nested,/payload struct<a: int, b: string>/);
  assert.match(nested,/attrs map<string, int>/);
  assert.match(nested,/tags array<string>/);
  assert.ok(!/^\s+b:string>/m.test(nested),nested);
  assert.match(nested,/PARTITIONED BY \(days\(ts\)\)/);
});
test("iceberg: garbage, dupes, bad types fail loudly; qualified name + variants",()=>{
  setVals({});
  assert.throws(()=>run("iceberg-table","t: !!!, ???"),/should be: col_name type/);
  assert.throws(()=>run("iceberg-table","my table!: id bigint"),/not a plain identifier/);
  assert.throws(()=>run("iceberg-table","t: id bigint, ID string"),/Duplicate column/);
  assert.throws(()=>run("iceberg-table","t: payload struct<a:int,b:string"),/Unbalanced/);
  assert.throws(()=>run("iceberg-table","t: total decimal(2,10)"),/scale must not exceed/);
  assert.throws(()=>run("iceberg-table","t: x money"),/not an Iceberg type/);
  assert.throws(()=>run("iceberg-table",""),/Use:/);
  const q=run("iceberg-table","cat.db.events: id bigint, region string, d date");
  assert.match(q,/CREATE TABLE cat\.db\.events/);
  setVals({iceCatalog:"warehouse.gold",icePart:"bucket",icePartCol:"region"});
  const b=run("iceberg-table","events: id bigint, region string, d date");
  assert.match(b,/CREATE TABLE warehouse\.gold\.events/);
  assert.match(b,/PARTITIONED BY \(bucket\(16, region\)\)/);
  setVals({icePart:"months",icePartCol:"id"});
  assert.throws(()=>run("iceberg-table","events: id bigint, d date"),/only applies to date\/timestamp/);
  setVals({icePart:"none"});
  assert.match(run("iceberg-table","events: id bigint"),/No partition spec/);
  setVals({icePart:"days",icePartCol:"nope"});
  assert.throws(()=>run("iceberg-table","events: id bigint, d date"),/not one of the columns/);
});

/* ---------- scd2-merge ---------- */
test("scd2: composite key emits valid joins in every dialect",()=>{
  for(const d of ["generic","snowflake","postgres","bigquery","databricks"]){
    setVals({scdDialect:d});
    const out=run("scd2-merge","dim | id, region | name, tier | src");
    // expire join itself (MERGE ON, or generic's EXISTS) must pin BOTH keys;
    // dedupe partitions by both; delete-expire + insert joins likewise
    assert.match(out,/\) s on s\.id = t\.id and s\.region = t\.region and t\.is_current|_rn = 1\) s where s\.id = t\.id and s\.region = t\.region/,d+"\n"+out);
    assert.match(out,/partition by s\.id, s\.region/,d);
    assert.match(out,/not exists \(select 1 from src s where s\.id = t\.id and s\.region = t\.region\)/,d);
    assert.match(out,/left join dim t on t\.id = s\.id and t\.region = s\.region and t\.is_current/,d);
    assert.ok(!/s\.id, region/.test(out),d+" invalid composite SQL:\n"+out);
    assert.match(out,/insert into dim \(id, region, name, tier,/,d);
    assert.match(out,/FULL SNAPSHOT/,d);
  }
  setVals({scdDialect:"snowflake"});
  const single=run("scd2-merge",tools["scd2-merge"].sample);
  // source is now a dedupe subquery aliased s, joined on the key + is_current
  assert.match(single,/using \(select s\.customer_id,/);
  assert.match(single,/\) s on s\.customer_id = t\.customer_id and t\.is_current/);
  assert.match(single,/greatest\(t\.effective_from/);
});
test("scd2: empty tracked, injection, key overlap fail loudly; variants",()=>{
  setVals({});
  assert.throws(()=>run("scd2-merge","dim | id |  | src"),/Use:/);
  assert.throws(()=>run("scd2-merge","dim; drop table x | id | name | src"),/not a plain table name/);
  assert.throws(()=>run("scd2-merge","dim | id | name; drop | src"),/not a plain column name/);
  assert.throws(()=>run("scd2-merge","dim | id | id, name | src"),/also a business key/);
  assert.throws(()=>run("scd2-merge","dim | id, id | name | src"),/Duplicate/);
  assert.throws(()=>run("scd2-merge","dim | id | name | src | extra"),/Use:/);
  setVals({scdDialect:"postgres",scdDeletes:"incremental",scdEff:"timestamp"});
  const inc=run("scd2-merge","mart.dim_customer | customer_id | name | staging.src_customer");
  assert.match(inc,/INCREMENTAL source/);
  assert.ok(!/not exists/.test(inc),inc);
  assert.match(inc,/timestamp '9999-12-31 00:00:00'/);
  assert.match(inc,/insert into mart\.dim_customer/);
});

/* ---------- schema-converter ---------- */
const SAMPLE='[{"order_id":1024,"total":499.5,"tags":["a"],"address":{"city":"Hyd"}},{"order_id":1025,"total":120.0,"tags":[],"address":{"city":"Pune","pin":"411001"},"coupon":"X"}]';
test("schema-converter: money stays decimal in avro/jsonschema/glue, not string",()=>{
  setVals({scTarget:"avro",scTable:"orders"});
  const avro=JSON.parse(run("schema-converter",SAMPLE));
  const total=avro.fields.find(f=>f.name==="total");
  assert.deepEqual(total.type,{type:"bytes",logicalType:"decimal",precision:18,scale:2});
  const coupon=avro.fields.find(f=>f.name==="coupon");
  assert.deepEqual(coupon.type,["null","string"]); assert.equal(coupon.default,null);
  const addr=avro.fields.find(f=>f.name==="address");
  assert.deepEqual(addr.type.fields.map(f=>f.name),["city","pin"],"nested fields merged across samples");
  setVals({scTarget:"jsonschema",scTable:"orders"});
  const js=JSON.parse(run("schema-converter",SAMPLE));
  assert.equal(js.properties.total.type,"number");
  assert.match(js.properties.total.description,/decimal\(18,2\)/);
  setVals({scTarget:"glue",scTable:"orders"});
  const glue=JSON.parse(run("schema-converter",SAMPLE));
  assert.equal(glue.StorageDescriptor.Columns.find(c=>c.Name==="total").Type,"decimal(18,2)");
  setVals({scTarget:"postgres",scTable:"orders"});
  assert.match(run("schema-converter",SAMPLE),/total decimal\(18,2\)/);
});
test("schema-converter: mixed array/scalar never silently first-type; invalid loud",()=>{
  setVals({scTarget:"postgres",scTable:"t"});
  const pg=run("schema-converter",'[{"a":[1,"x"]}]');
  assert.match(pg,/a jsonb/); assert.ok(!/bigint\[\]/.test(pg),pg);
  assert.match(pg,/mixed element types/);
  setVals({scTarget:"avro",scTable:"t"});
  const avro=JSON.parse(run("schema-converter",'[{"a":[1,"x"]}]'));
  assert.deepEqual(avro.fields[0].type,{type:"array",items:["long","string"]});
  setVals({scTarget:"glue",scTable:"t"});
  const glue=JSON.parse(run("schema-converter",'[{"a":[1,"x"]}]'));
  assert.equal(glue.StorageDescriptor.Columns[0].Type,"array<uniontype<bigint,string>>");
  setVals({scTarget:"postgres",scTable:"t"});
  const mixed=run("schema-converter",'[{"v":1},{"v":"x"}]');
  assert.match(mixed,/v jsonb/); assert.match(mixed,/mixed types across samples/);
  assert.throws(()=>run("schema-converter","not json"),/valid JSON/);
  assert.throws(()=>run("schema-converter","[]"),/Paste a JSON object/);
  assert.throws(()=>run("schema-converter","42"),/Paste a JSON object/);
  setVals({scTarget:"parquet",scTable:"t"});
  assert.throws(()=>run("schema-converter",'[{"a":1}]'),/Unknown target/);
  // element type merged across samples, empty first array does not pin string
  setVals({scTarget:"postgres",scTable:"t"});
  assert.match(run("schema-converter",'[{"a":[]},{"a":[1,2]}]'),/a bigint\[\]/);
});

/* ---------- dbt-ci ---------- */
test("dbt-ci: manifest fetched by run-id with token, real fallback, pinned dbt",()=>{
  setVals({});
  const out=run("dbt-ci",tools["dbt-ci"].sample);
  assert.match(out,/gh run list --workflow 'deploy\.yml' --branch 'main' --status success/);
  assert.match(out,/uses: actions\/download-artifact@v4/);
  assert.match(out,/run-id: \$\{\{ steps\.prod\.outputs\.run_id \}\}/);
  assert.match(out,/github-token: \$\{\{ secrets\.GITHUB_TOKEN \}\}/);
  assert.match(out,/actions: read/);
  assert.match(out,/if \[ -f \.\/prod-manifest\/manifest\.json \]; then/);
  assert.match(out,/dbt build --select state:modified\+ --state \.\/prod-manifest/);
  assert.match(out,/dbt build --project-dir my_project\n/);
  assert.match(out,/pip install "dbt-snowflake==1\.9\.\*"/);
  assert.match(out,/actions\/upload-artifact@v4/);
  yamlOk(out.split("\n# ---")[0]);
  setVals({dbtCiVersion:"1.8.7",dbtCiWorkflow:"prod.yml"});
  const pinned=run("dbt-ci","shop | duckdb | release/1.0");
  assert.match(pinned,/dbt-duckdb==1\.8\.7/);
  assert.match(pinned,/--workflow 'prod\.yml' --branch 'release\/1\.0'/);
  yamlOk(pinned.split("\n# ---")[0]);
});
test("dbt-ci: injection/typos fail loudly, branch quoted",()=>{
  setVals({});
  const out=run("dbt-ci","my_project | snowflake | release/1.0]");
  assert.match(out,/branches: \['release\/1\.0\]'\]/);
  yamlOk(out.split("\n# ---")[0]);
  assert.throws(()=>run("dbt-ci","my_project | snowflak | main"),/Unknown adapter/);
  assert.throws(()=>run("dbt-ci"," | snowflake"),/Use:/);
  assert.throws(()=>run("dbt-ci","proj; rm -rf | snowflake"),/no spaces or shell/);
  assert.throws(()=>run("dbt-ci","p | snowflake | main | extra"),/Use:/);
  assert.throws(()=>run("dbt-ci","p | snowflake | -evil"),/not a valid git branch/);
  setVals({dbtCiVersion:"latest"});
  assert.throws(()=>run("dbt-ci","p | snowflake"),/version pin/);
  setVals({dbtCiWorkflow:"../evil.yml"});
  assert.throws(()=>run("dbt-ci","p | snowflake"),/workflow file name/);
});

/* ---------- pyspark-template ---------- */
test("pyspark: sample compiles, format/mode/updated honoured (audit input)",()=>{
  setVals({});
  const py=run("pyspark-template",tools["pyspark-template"].sample);
  pyOk(py);
  assert.match(py,/appName\("orders_job"\)/);
  assert.match(py,/partitionOverwriteMode', 'dynamic'/);
  assert.match(py,/WARNING: no updated-at/);
  // exact audit failure input: extra fields were silently ignored
  const csv=run("pyspark-template","a | b | id | dt | csv | append");
  pyOk(csv);
  assert.match(csv,/format\("csv"\)/);
  assert.match(csv,/mode\("append"\)/);
  assert.ok(!/parquet/.test(csv),csv);
  const upd=run("pyspark-template","s3://lake/raw/orders | s3://lake/gold/orders | order_id, region | placed_on | delta | overwrite | updated_at");
  pyOk(upd);
  assert.match(upd,/Window\.partitionBy\("order_id", "region"\)\.orderBy\(F\.col\("updated_at"\)\.desc_nulls_last\(\)\)/);
  assert.match(upd,/format\("delta"\)/);
  setVals({psFormat:"json",psMode:"errorifexists",psUpdated:"updated_at"});
  const viaExtras=run("pyspark-template","s3://x/in | s3://x/out | id | dt");
  pyOk(viaExtras);
  assert.match(viaExtras,/format\("json"\)/); assert.match(viaExtras,/mode\("errorifexists"\)/);
});
test("pyspark: garbage fails loudly, paths escaped",()=>{
  setVals({});
  assert.throws(()=>run("pyspark-template","a | b | id"),/Use:/);
  assert.throws(()=>run("pyspark-template","a | b | id | dt | parquet | append | u | extra"),/Too many positional fields/);
  assert.throws(()=>run("pyspark-template","a | b | id | dt | parquet2"),/Unknown format/);
  assert.throws(()=>run("pyspark-template","a | b | id | dt | parquet | clobber"),/Unknown write mode/);
  assert.throws(()=>run("pyspark-template","a | a | id | dt"),/same path/);
  assert.throws(()=>run("pyspark-template","a | b | id, id | dt"),/Duplicate dedupe key/);
  assert.throws(()=>run("pyspark-template","a | b | id;drop | dt"),/not a plain identifier/);
  const esc=run("pyspark-template","s3://lake/it's | s3://lake/gold/orders | order_id | placed_on");
  // apostrophe sits safely inside a double-quoted literal (pyOk proves it parses)
  pyOk(esc); assert.match(esc,/load\("s3:\/\/lake\/it's"\)/);
});
