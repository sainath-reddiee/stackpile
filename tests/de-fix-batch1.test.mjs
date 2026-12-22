/* DE fix batch 1 regression tests (P0/P1 silent corruption, 12 Dec 2026).
   Run: node --test tests/de-fix-batch1.test.mjs
   Binary fixtures are the deep-test harness files (pyarrow/fastavro),
   embedded base64 so the suite is self-contained. */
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
const runCode=(code,name)=>vm.runInContext(code,ctx,{filename:name});
const idx=read("assets/js/boot-registry.js");
runCode(idx.slice(idx.indexOf("function parseCSV"),idx.indexOf("var TOOLS=[")),"index-helpers");
const app17=read("assets/js/app-part-17.js");
runCode("var SPX={};\n"+app17.slice(app17.indexOf("SPX.yamlScalar="),app17.indexOf("SPX.xmlToObj=")),"spx-yaml");
const app02=read("assets/js/app-02.js");
function slice(a,b){const i=app02.indexOf(a),j=app02.indexOf(b,i);assert.ok(i>=0&&j>i,"slice "+a);return app02.slice(i,j);}
runCode(slice("function p1SplitTop","function initLineage"),"lineage-helpers");
runCode(slice("function initLineage","/* ================= BATCH 47"),"initLineage");
runCode(slice("function thriftReader","function pqPlainDecode"),"parquet-footer");
runCode(slice("function avroReader","function avroSchemaFields"),"avro");
runCode(slice("function fbReader","/* ---- DDL from"),"arrow");
runCode(slice("var FC_SAMPLE=","/* ---------- 2) dbt manifest"),"filecost");
runCode(slice("function mfShort","/* ---------- 3) EXPLAIN"),"manifest");
runCode(slice("var EX_SAMPLE=","/* ---------- 4) LaTeX"),"explain");
const app11=read("assets/js/app-part-11.js");
runCode(app11.slice(app11.indexOf("function xmlText"),app11.indexOf("function runDocx")),"xmlText");
runCode(app11.slice(app11.indexOf("function xlsxSheetToCsv"),app11.indexOf("function runXlsx(f)")),"xlsx");
for (const f of ["developer/cron","data-and-formats/yaml-json","data-and-formats/json-yaml",
  "data-engineering/avro-schema","data-engineering/soda-gen","data-engineering/partition-advisor",
  "data-engineering/iceberg-table","data-engineering/data-contract","data-engineering/odcs-contract",
  "data-engineering/dbt-tests","data-engineering/streaming-gen","data-engineering/cron-airflow",
  "data-engineering/data-mask","data-engineering/airflow-validator","data-engineering/snowflake-merge",
  "data-engineering/dbt-lineage","sql-and-databases/sql-dialect"])
  runCode(read("assets/tools/"+f+".js"),f);
const run=(id,inp)=>tools[id].run(inp);
const FIX={parquet:"UEFSMRUAFUwVTCwVCBUAFQYVBhwYCAEAAAAAACAAGAgBAAAAAAAAABYAKAgBAAAAAAAgABgIAQAAAAAAAAAREQAAAAIAAAAIAQEAAAAAAAAAAgAAAAAAAAADAAAAAAAAAAEAAAAAACAAFQAVUBVQLBUIFQAVBhUGHDYCKA7gsIXgsLbgsL4g8J+agBgEQXNoYRERAAAAAgAAAAMLBAAAAEFzaGEEAAAAUmF2aQ4AAADgsIXgsLbgsL4g8J+agBUAFTwVPCwVCBUAFQYVBhwYCAAAAAAAMG9AGAgAAAAAAABUQBYCKAgAAAAAADBvQBgIAAAAAAAAVEAREQAAAAIAAAADBwAAAAAAMG9AAAAAAAAAVEAAAAAAABBeQBUAFQ4VDiwVCBUAFQYVBhwYAQEYAQAWAigBARgBABERAAAAAgAAAAMHBRUAFSQVJCwVCBUAFQYVBhwYBPtSAAAYBDRRAAAWAigE+1IAABgENFEAABERAAAAAgAAAAMLNFEAADVRAAD7UgAAFQAVPBU8LBUIFQAVBhUGHBgIAKCljsNhBgAYCAC6LQKQYQYAFgIoCACgpY7DYQYAGAgAui0CkGEGABERAAAAAgAAAAMNALotApBhBgDAuLZOsGEGAACgpY7DYQYAFQAVKhUqLBUIFQAVBhUGHBgFAAAB4kAYBf///9jxFgIoBQAAAeJAGAX////Y8RERAAAAAgAAAAMLAAAB4kAAAAAAAf///9jxFQQZjDUAGAZzY2hlbWEVDgAVBCUCGAhvcmRlcl9pZAAVDCUCGAhjdXN0b21lciUATBwAAAAVCiUCGAV0b3RhbAAVACUCGARwYWlkABUCJQIYCXBsYWNlZF9vbiUMTGwAAAAVBCUCGAJ0cyUUTIwRHCwAAAAAABUOFQoVAhgGYW1vdW50JQoVBBUULFwVBBUUAAAAFggZHBl8JgAcFQQZJQYAGRgIb3JkZXJfaWQVABYIFsoBFsoBJgg8GAgBAAAAAAAgABgIAQAAAAAAAAAWACgIAQAAAAAAIAAYCAEAAAAAAAAAEREAGRwVABUAFQIAPCkGGSYACAAAACYAHBUMGSUGABkYCGN1c3RvbWVyFQAWCBaqARaqASbSATw2AigO4LCF4LC24LC+IPCfmoAYBEFzaGEREQAZHBUAFQAVAgA8FiwZBhkmAgYAAAAmABwVChklBgAZGAV0b3RhbBUAFggWugEWugEm/AI8GAgAAAAAADBvQBgIAAAAAAAAVEAWAigIAAAAAAAwb0AYCAAAAAAAAFRAEREAGRwVABUAFQIAPCkGGSYCBgAAACYAHBUAGSUGABkYBHBhaWQVABYIFlQWVCa2BDwYAQEYAQAWAigBARgBABERABkcFQAVABUCADwpBhkmAgYAAAAmABwVAhklBgAZGAlwbGFjZWRfb24VABYIFoIBFoIBJooFPBgE+1IAABgENFEAABYCKAT7UgAAGAQ0UQAAEREAGRwVABUAFQIAPCkGGSYCBgAAACYAHBUEGSUGABkYAnRzFQAWCBa6ARa6ASaMBjwYCACgpY7DYQYAGAgAui0CkGEGABYCKAgAoKWOw2EGABgIALotApBhBgAREQAZHBUAFQAVAgA8KQYZJgIGAAAAJgAcFQ4ZJQYAGRgGYW1vdW50FQAWCBaQARaQASbGBzwYBQAAAeJAGAX////Y8RYCKAUAAAHiQBgF////2PEREQAZHBUAFQAVAgA8KQYZJgIGAAAAFs4IFggmCBbOCAAZHBgMQVJST1c6c2NoZW1hGOwELy8vLy84Z0JBQUFRQUFBQUFBQUtBQXdBQmdBRkFBZ0FDZ0FBQUFBQkJBQU1BQUFBQ0FBSUFBQUFCQUFJQUFBQUJBQUFBQWNBQUFCWUFRQUFGQUVBQU9BQUFBQzBBQUFBZ0FBQUFFQUFBQUFFQUFBQTFQNy8vd0FBQVFjUUFBQUFJQUFBQUFRQUFBQUFBQUFBQmdBQUFHRnRiM1Z1ZEFBQUNBQU1BQVFBQ0FBSUFBQUFDZ0FBQUFJQUFBQU0vLy8vQUFBQkNoQUFBQUFjQUFBQUJBQUFBQUFBQUFBQ0FBQUFkSE1BQUFnQURBQUdBQWdBQ0FBQUFBQUFBZ0FFQUFBQUF3QUFBRlZVUXdCSS8vLy9BQUFCQ0JBQUFBQWNBQUFBQkFBQUFBQUFBQUFKQUFBQWNHeGhZMlZrWDI5dUFBQUFydi8vL3dBQUFBQjQvLy8vQUFBQkJoQUFBQUFZQUFBQUJBQUFBQUFBQUFBRUFBQUFjR0ZwWkFBQUFBQ2svLy8vb1AvLy93QUFBUU1RQUFBQUhBQUFBQVFBQUFBQUFBQUFCUUFBQUhSdmRHRnNBQVlBQ0FBR0FBWUFBQUFBQUFJQTBQLy8vd0FBQVFVUUFBQUFJQUFBQUFRQUFBQUFBQUFBQ0FBQUFHTjFjM1J2YldWeUFBQUFBQVFBQkFBRUFBQUFFQUFVQUFnQUJnQUhBQXdBQUFBUUFCQUFBQUFBQUFFQ0VBQUFBQ1FBQUFBRUFBQUFBQUFBQUFnQUFBQnZjbVJsY2w5cFpBQUFBQUFJQUF3QUNBQUhBQWdBQUFBQUFBQUJRQUFBQUFBQUFBQT0AGCBwYXJxdWV0LWNwcC1hcnJvdyB2ZXJzaW9uIDI2LjAuMRl8HAAAHAAAHAAAHAAAHAAAHAAAHAAAALMFAABQQVIx",avro:"T2JqAQQUYXZyby5jb2RlYwxzbmFwcHkWYXZyby5zY2hlbWG+CnsidHlwZSI6ICJyZWNvcmQiLCAibmFtZSI6ICJPcmRlciIsICJuYW1lc3BhY2UiOiAiY29tLmV4YW1wbGUiLCAiZmllbGRzIjogW3sibmFtZSI6ICJvcmRlcl9pZCIsICJ0eXBlIjogImxvbmcifSwgeyJuYW1lIjogImN1c3RvbWVyIiwgInR5cGUiOiBbIm51bGwiLCAic3RyaW5nIl0sICJkZWZhdWx0IjogbnVsbH0sIHsibmFtZSI6ICJ0b3RhbCIsICJ0eXBlIjogImRvdWJsZSJ9LCB7Im5hbWUiOiAicGFpZCIsICJ0eXBlIjogImJvb2xlYW4ifSwgeyJuYW1lIjogInN0YXR1cyIsICJ0eXBlIjogeyJ0eXBlIjogImVudW0iLCAibmFtZSI6ICJTdGF0dXMiLCAic3ltYm9scyI6IFsiUExBQ0VEIiwgIlBBSUQiLCAiU0hJUFBFRCJdfX0sIHsibmFtZSI6ICJ0YWdzIiwgInR5cGUiOiB7InR5cGUiOiAiYXJyYXkiLCAiaXRlbXMiOiAic3RyaW5nIn19LCB7Im5hbWUiOiAibWV0YSIsICJ0eXBlIjogeyJ0eXBlIjogInJlY29yZCIsICJuYW1lIjogIk1ldGEiLCAiZmllbGRzIjogW3sibmFtZSI6ICJjaXR5IiwgInR5cGUiOiAic3RyaW5nIn0sIHsibmFtZSI6ICJwaW4iLCAidHlwZSI6IFsibnVsbCIsICJsb25nIl0sICJkZWZhdWx0IjogbnVsbH1dfX0sIHsibmFtZSI6ICJ0cyIsICJ0eXBlIjogeyJ0eXBlIjogImxvbmciLCAibG9naWNhbFR5cGUiOiAidGltZXN0YW1wLW1pbGxpcyJ9fV19AOMvKvm3eWh4YKbskpdv0lMEjAFEHAICCEFzaGEAAQFoMG9AAQIEAmECYgAGSHlkAuKFPYCA5oK5ZoKABQEAIAElSAAAAFRAAAAABkJscgDAqe2CuWbSJPwc4y8q+bd5aHhgpuySl2/SUw==",feather:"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"};
const bytes=(k)=>new Uint8Array(Buffer.from(FIX[k],"base64"));

/* ---------- formats P0 ---------- */
test("parquet: truncated files error fast, never hang or fake-empty",()=>{
  const full=bytes("parquet");
  assert.ok(ctx.pqParse(full).rows>0,"valid fixture parses");
  assert.throws(()=>ctx.pqParse(full.slice(0,100)),/truncated/i);
  assert.throws(()=>ctx.pqParse(full.slice(0,Math.floor(full.length/2))),/truncated/i);
  const badLen=full.slice(); new DataView(badLen.buffer).setUint32(badLen.length-8,999999,true);
  assert.throws(()=>ctx.pqParse(badLen),/footer length/i);
  assert.throws(()=>ctx.pqParse(new TextEncoder().encode("PAR1garbagegarbage")),/truncated|footer/i);
});
test("avro: snappy OCF decodes (CRC32 suffix stripped)",async()=>{
  const ocf=ctx.avroParseOCF(bytes("avro"));
  assert.equal(ocf.codec,"snappy");
  const recs=await ctx.avroPreview(ocf,5);
  assert.ok(recs.length>0);
});
test("feather: timestamp[us] renders the real instant, not 1970",async()=>{
  const u8=bytes("feather"), parsed=ctx.arrowParseFile(u8);
  const prev=await ctx.arrowPreview(u8,parsed,5);
  const flat=JSON.stringify(prev.rows);
  assert.ok(flat.includes("2026-12-01"),flat);
  assert.ok(!flat.includes("1970-01-21"),flat);
});
test("xlsx: sparse cells keep columns, booleans and date serials convert",()=>{
  const sheet='<worksheet><sheetData>'
    +'<row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c><c r="C1" t="s"><v>2</v></c><c r="D1" t="s"><v>3</v></c><c r="E1" t="s"><v>4</v></c></row>'
    +'<row r="2"><c r="A2"><v>3</v></c><c r="C2"><v>120.25</v></c><c r="E2" t="b"><v>1</v></c></row>'
    +'<row r="3"><c r="A3" s="1"><v>46357.4375</v></c><c r="B3" t="b"><v>0</v></c></row>'
    +'</sheetData></worksheet>';
  const styles='<styleSheet><cellXfs count="2"><xf numFmtId="0"/><xf numFmtId="14" applyNumberFormat="1"/></cellXfs></styleSheet>';
  const rows=ctx.xlsxSheetToCsv(sheet,["id","note","total","x","paid"],styles);
  assert.equal(rows[1],"3,,120.25,,TRUE");
  assert.ok(rows[2].startsWith("2026-12-01T10:30:00"),rows[2]);
  assert.ok(rows[2].includes("FALSE"),rows[2]);
});
test("cron: DOM/DOW OR, names, Feb29 window, range validation",()=>{
  const orOut=run("cron","0 9 1 * 1");
  assert.match(orOut,/EITHER matches \(OR\)/);
  assert.ok(!/No run found/.test(run("cron","0 2 * * MON-FRI")));
  assert.ok(!/No run found/.test(run("cron","0 0 1 JAN *")));
  assert.match(run("cron","0 0 29 2 *"),/2028/);
  assert.match(run("cron","59 23 31 12 *"),/Next 5 runs/);
  assert.throws(()=>run("cron","61 * * * *"),/minute.*0-59/);
  assert.throws(()=>run("cron","0 0 * * FUNDAY"),/day of week/);
  assert.throws(()=>run("cron","*/0 * * * *"),/step/);
});
test("yaml-json: lists, null, quoted scalars survive; anchors error",()=>{
  const out=JSON.parse(run("yaml-json",'tags:\n  - a\n  - b\nnote: null\nname: "nightly: etl"\nempty:\nnumstr: 007\nlist: [1, 2, 3]'));
  assert.deepEqual(out.tags,["a","b"]);
  assert.equal(out.note,null);
  assert.equal(out.name,"nightly: etl");
  assert.equal(out.empty,null);
  assert.equal(out.numstr,"007");
  assert.deepEqual(out.list,[1,2,3]);
  assert.throws(()=>run("yaml-json","a: &x 1\nb: *x"),/anchors/);
});
test("json-yaml: ambiguous strings are quoted",()=>{
  const out=run("json-yaml",JSON.stringify({empty:"",yes:"yes",code:"007",ver:"1.0",plain:"nightly"}));
  assert.match(out,/empty: ""/);
  assert.match(out,/yes: "yes"/);
  assert.match(out,/code: "007"/);
  assert.match(out,/ver: "1\.0"/);
  assert.match(out,/plain: nightly/);
  const back=JSON.parse(run("yaml-json",out));
  assert.deepEqual(back,{empty:"",yes:"yes",code:"007",ver:"1.0",plain:"nightly"});
});
test("avro-schema: defaults only on null unions, unique nested names",()=>{
  const s=JSON.parse(run("avro-schema",'{"order_id":1,"meta":{"x":1},"lines":[{"sku":"a"}],"other":{"y":2},"note":null}'));
  const names=[];
  (function walk(t){ if(t&&typeof t==="object"){ if(t.type==="record"){names.push(t.name); t.fields.forEach(f=>{ if(f.default===null) assert.ok(Array.isArray(f.type)&&f.type[0]==="null","default null on "+f.name); walk(f.type);});} else if(t.type==="array") walk(t.items); else if(Array.isArray(t)) t.forEach(walk);} })(s);
  assert.equal(new Set(names).size,names.length,"duplicate record names "+names);
});

/* ---------- generators ---------- */
test("missing-return trio: soda freshness, partition date, iceberg partition",()=>{
  assert.match(run("soda-gen","orders: order_id, placed_on"),/freshness\(placed_on\)/);
  assert.match(run("partition-advisor","events | 2400000000 | event_date, region | daily append"),/Partition by event_date/);
  const ice=run("iceberg-table","gold_orders: order_id bigint, total decimal(10,2), placed_on date");
  assert.match(ice,/total decimal\(10,2\)/);
  assert.match(ice,/PARTITIONED BY \(days\(placed_on\)\)/);
});
test("contracts: decimal(10,2) is one column",()=>{
  for(const id of ["data-contract","odcs-contract"]){
    setVals({odcsOwner:"data-platform",odcsFresh:"24"});
    const out=run(id,"orders: order_id bigint, total decimal(10,2), placed_on timestamp");
    assert.ok(!/name: 2\)/.test(out),id+" bogus column:\n"+out);
    assert.match(out,/decimal\(10,2\)/);
  }
});
test("dbt-tests: footer is a YAML comment",()=>{
  setVals({dtModel:"orders"});
  const out=run("dbt-tests","order_id: bigint\nstatus: string");
  assert.ok(!/^--/m.test(out));
  assert.match(out,/^version: 2/m); // clean dbt YAML, no SQL comments
});
test("streaming-gen: PySpark compiles (all sinks), no SQL comments",()=>{
  for(const sink of ["console","kafka","iceberg","files"]){
    setVals({stEngine:"pyspark",stTopic:"orders.events",stFormat:"json",stSink:sink,stWmCol:"event_ts",stWmDelay:"10 minutes"});
    const out=run("streaming-gen","event_id: string\ntotal: decimal(10,2)\nevent_ts: timestamp");
    assert.ok(!/^--/m.test(out),sink);
    execFileSync("python3",["-c","import sys;compile(sys.stdin.read(),'gen.py','exec')"],{input:out});
  }
});
test("cron-airflow: valid Python, real expression in notes, ranges checked",()=>{
  const out=run("cron-airflow","0 0 * * 0");
  execFileSync("python3",["-c","import sys;compile(sys.stdin.read(),'dag.py','exec')"],{input:out});
  // preset is pinned via an explicit timetable now, not a bare schedule string
  assert.match(out,/schedule=CronDataIntervalTimetable\("@weekly", timezone="UTC"\)/);
  assert.ok(out.includes("Cron: 0 0 * * 0"),"report must show the actual expression: "+out);
  // a non-preset expression reaches the timetable verbatim, still valid Python
  const raw=run("cron-airflow","15 3 * * 2");
  execFileSync("python3",["-c","import sys;compile(sys.stdin.read(),'dag.py','exec')"],{input:raw});
  assert.match(raw,/CronDataIntervalTimetable\("15 3 \* \* 2"/);
  assert.throws(()=>run("cron-airflow","99 25 32 13 8"),/Invalid/);
});
test("data-mask: spaced/dashed Luhn cards masked, non-cards kept",()=>{
  const out=run("data-mask","card 4111 1111 1111 1111 and 4111-1111-1111-1111 and ref 1234 5678 9012 3456");
  assert.ok(!out.includes("4111 1111"),out);
  assert.ok(!out.includes("4111-1111"),out);
  assert.ok(!out.includes("4111"),out);
  // generalize strategy now renders card…<last4> (was ************<last4>)
  assert.equal((out.match(/card…1111/g)||[]).length,2,out);
  assert.ok(out.includes("1234 5678 9012 3456"),"non-Luhn grouping must stay: "+out);
});
test("airflow-validator: dict retries recognised, size guard, semicolon tasks",()=>{
  setVals({avVer:"2"});
  const sample=tools["airflow-validator"].sample;
  assert.ok(!/No retries/.test(run("airflow-validator",sample)));
  assert.throws(()=>run("airflow-validator","x".repeat(200001)),/200 KB/);
  const semi='from airflow import DAG\nfrom airflow.operators.bash import BashOperator\ndefault_args={"retries":1}\nwith DAG("d",default_args=default_args,start_date=datetime(2026,1,1),schedule="@daily",catchup=False) as dag:\n    a=BashOperator(task_id="a",bash_command="x"); b=BashOperator(task_id="b",bash_command="y")\n    a >> b >> a';
  assert.match(run("airflow-validator",semi),/Dependency cycle/);
});
test("snowflake-merge: composite, key-only, missing key, dedupe",()=>{
  const comp=run("snowflake-merge","orders | stg | order_id, line_id | order_id, line_id, total");
  assert.match(comp,/ON t\.order_id = s\.order_id AND t\.line_id = s\.line_id/);
  assert.throws(()=>run("snowflake-merge","orders | stg | order_id | order_id"),/nothing to UPDATE/);
  assert.throws(()=>run("snowflake-merge","orders | stg | order_id | customer_id, total"),/not in the column list/);
  const dup=run("snowflake-merge","orders | stg | order_id | order_id, total, total");
  assert.equal((dup.match(/t\.total/g)||[]).length,1);
});
test("sql-dialect: variant access not mangled, FLATTEN/PIVOT/MERGE warned",()=>{
  setVals({sdDir:"sf-bq"});
  const out=run("sql-dialect","SELECT f.value:name::STRING FROM t, LATERAL FLATTEN(input => src) f");
  assert.ok(!out.includes("value:CAST"),out);
  assert.match(out,/CAST\(f\.value:name AS STRING\)/);
  assert.match(out,/FLATTEN has no direct BigQuery form/);
  assert.match(out,/variant access/);
  assert.match(run("sql-dialect","SELECT * FROM t PIVOT (SUM(x) FOR m IN ('jan'))"),/PIVOT syntax/);
  assert.match(run("sql-dialect","MERGE INTO t USING s ON t.id=s.id WHEN MATCHED THEN UPDATE SET t.x=s.x"),/MERGE was left/);
});
test("dbt-lineage: cycle warned, dup merged, root kept, empty errors",()=>{
  assert.match(run("dbt-lineage","a: b\nb: c\nc: a"),/CYCLE/);
  const dup=run("dbt-lineage","fct: stg_a\nfct: stg_b\nroot:");
  assert.match(dup,/stg_a → fct/); assert.match(dup,/stg_b → fct/);
  assert.match(dup,/Models: 4/);
  assert.throws(()=>run("dbt-lineage",""),/at least one/);
});

/* ---------- snowflake money / explain ---------- */
function fileCost(vals){ setVals(Object.assign({fcKind:"auto",fcSize:"4",fcPrice:"3.00"},vals)); ctx.initFileCost(); el("fcRun").click();
  return {msg:el("fcMsg").textContent,out:el("fcOut").value,summary:el("fcSummary").innerHTML}; }
const total=s=>{const m=s.match(/Total: \$([\d,]+\.\d\d)/);return m?parseFloat(m[1].replace(/,/g,"")):null;};
test("metering: no double-count, 10% cloud allowance applied",()=>{
  const csv="START_TIME,WAREHOUSE_NAME,CREDITS_USED,CREDITS_USED_COMPUTE,CREDITS_USED_CLOUD_SERVICES\n"
    +"2026-12-01 00:00:00,ETL_WH,10.0,9.0,1.0\n2026-12-01 01:00:00,ETL_WH,20.0,19.0,1.0\n2026-12-02 00:00:00,BI_WH,5.0,5.0,0.0";
  const r=fileCost({fcIn:csv});
  // day1 compute 28 cloud 2 (allowance 2.8 covers all cloud) + day2 5 = 33cr * $3
  assert.equal(total(r.out),99,r.out);
  assert.match(r.out,/allowance removed 2\.00/);
  const r2=fileCost({fcIn:"START_TIME,WAREHOUSE_NAME,CREDITS_USED_COMPUTE,CREDITS_USED_CLOUD_SERVICES\n2026-12-01 00:00:00,ETL_WH,10,5"});
  assert.equal(total(r2.out),(10+5-1)*3,r2.out); // billed cloud = 5 - 10%*10
});
test("query history: overlap shares the hour, WAREHOUSE_SIZE honoured",()=>{
  const overlap="QUERY_ID,USER_NAME,WAREHOUSE_NAME,START_TIME,EXECUTION_TIME\n"
    +Array.from({length:10},(_,i)=>`q${i},U,WH,2026-12-01 02:00:00,3600000`).join("\n");
  assert.equal(total(fileCost({fcIn:overlap}).out),12);
  const large="QUERY_ID,WAREHOUSE_NAME,WAREHOUSE_SIZE,CLUSTER_NUMBER,START_TIME,EXECUTION_TIME\nq1,ETL_WH,Large,1,2026-12-01 02:00:00,3600000";
  const r=fileCost({fcIn:large});
  assert.equal(total(r.out),24,r.out);
  assert.match(r.summary,/WAREHOUSE_SIZE/);
});
test("explain: Snowflake Operations tree with pruning stats",()=>{
  const sf={GlobalStats:{partitionsTotal:120,partitionsAssigned:12,bytesAssigned:1073741824},Operations:[
    {id:0,parent:null,operation:"Result",estimatedRows:10,bytesAssigned:1073741824},
    {id:1,parent:0,operation:"Aggregate",estimatedRows:10,bytesAssigned:900000000},
    {id:2,parent:1,operation:"Join",estimatedRows:100,bytesAssigned:1000000000},
    {id:3,parent:2,operation:"TableScan",objects:["ANALYTICS.PUBLIC.ORDERS"],partitionsTotal:100,partitionsAssigned:10,bytesAssigned:900000000},
    {id:4,parent:2,operation:"TableScan",objects:["ANALYTICS.PUBLIC.CUSTOMERS"],partitionsTotal:20,partitionsAssigned:2,bytesAssigned:100000000}]};
  setVals({exIn:JSON.stringify(sf)}); ctx.initExplainViz(); el("exRun").click();
  const out=el("exOut").value;
  assert.match(out,/Snowflake/);
  assert.match(out,/5 operator nodes/);
  assert.match(out,/TableScan on ANALYTICS\.PUBLIC\.ORDERS/);
  assert.match(out,/partitions 10\/100/);
});

/* ---------- dbt manifest + sql lineage ---------- */
function manifest(obj){ setVals({mfIn:typeof obj==="string"?obj:JSON.stringify(obj)}); ctx.initDbtManifest(); el("mfRun").click();
  return {msg:el("mfMsg").textContent,out:el("mfOut").value}; }
const node=(deps,extra)=>Object.assign({resource_type:"model",depends_on:{nodes:deps},columns:{}},extra||{});
test("manifest: >100-deep chain orders correctly",()=>{
  const nodes={}; const N=150;
  for(let i=0;i<N;i++){ const name="m"+String(N-i).padStart(3,"0");
    nodes["model.p."+name]=node(i===0?[]:["model.p.m"+String(N-i+1).padStart(3,"0")]); }
  const r=manifest({metadata:{project_name:"p"},nodes,sources:{}});
  const order=r.out.split("\n").find(l=>l.includes(" → ")).split(" → ").map(s=>s.trim());
  assert.equal(order.length,N);
  for(let i=1;i<N;i++) assert.ok(order.indexOf("m"+String(N-i+1).padStart(3,"0"))<order.indexOf("m"+String(N-i).padStart(3,"0")),"edge "+i);
});
test("manifest: cycle, versioned name, collision, dangling, null/empty",()=>{
  const cyc=manifest({nodes:{"model.p.a":node(["model.p.b"]),"model.p.b":node(["model.p.c"]),"model.p.c":node(["model.p.a"])},sources:{}});
  assert.match(cyc.out,/cycle/i); assert.match(cyc.out,/NOT a safe run sequence/);
  const ver=manifest({nodes:{"model.shop.fct_orders.v2":node([]),"model.shop.mart":node(["model.shop.fct_orders.v2"])},sources:{}});
  assert.match(ver.out,/fct_orders\.v2/); assert.ok(!/← v2\b/.test(ver.out),ver.out);
  const col=manifest({nodes:{"model.shop.stg_orders":node([]),"model.dbt_utils.stg_orders":node([]),"model.shop.uses":node(["model.dbt_utils.stg_orders"])},sources:{}});
  assert.match(col.out,/Name collision/);
  const dang=manifest({nodes:{"model.p.a":node(["model.p.deleted_model","source.p.raw.gone"])},sources:{}});
  assert.match(dang.out,/deleted_model/); assert.match(dang.out,/raw\.gone/);
  assert.match(manifest("null").msg,/No nodes or sources/);
  assert.match(manifest({nodes:{},sources:{}}).msg,/empty/);
});
test("sql-lineage: bare dbt model SQL with config/ref/source + alias",()=>{
  const sql="{{ config(materialized='table') }}\nselect a.email as customer_email, b.total\nfrom {{ ref('stg_a') }} a\njoin {{ source('raw','orders') }} b on a.id=b.id";
  setVals({linIn:sql}); ctx.initLineage();
  const out=el("linOut").value;
  assert.match(out,/\(this model\)/);
  assert.match(out,/customer_email\s+←\s+stg_a\.email/,out);
  assert.ok(!/← \?\.email/.test(out),out);
});
test("sql-lineage: cycle warned",()=>{
  setVals({linIn:"create table a as select * from b;\ncreate table b as select * from a;"});
  ctx.initLineage();
  assert.match(el("linOut").value,/CYCLE/);
});
