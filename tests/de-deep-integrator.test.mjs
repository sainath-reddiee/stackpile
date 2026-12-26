/* Integrator residuals (DE deep audit 26 Dec 2026): file-cost widget strict
   numeric parsing in shared app-02.js initFileCost(). */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");
const els = {};
function el(id){ if(!els[id]) els[id]={id,value:"",checked:false,textContent:"",innerHTML:"",className:"",hidden:false,style:{},files:[],listeners:{},addEventListener(ev,fn){this.listeners[ev]=fn;},click(){if(this.listeners.click)this.listeners.click.call(this);}}; return els[id]; }
function setVals(obj){ for(const k in els) delete els[k]; for(const [k,v] of Object.entries(obj)) el(k).value=String(v); }
const ctx = { console, setTimeout, clearTimeout,
  document:{getElementById:el,createElement:()=>el("__t"+Math.random()),querySelector:()=>null,querySelectorAll:()=>[],body:{appendChild(){}}},
  WIDGET:{data:{},stops:[]},
  esc:s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"),
  dlBlob:()=>{} };
ctx.window=ctx; ctx.globalThis=ctx; ctx.$=el;
vm.createContext(ctx);
const idx=read("assets/js/boot-registry.js");
vm.runInContext(idx.slice(idx.indexOf("function parseCSV"),idx.indexOf("var TOOLS=[")),ctx,{filename:"helpers"});
const app02=read("assets/js/app-02.js");
const i=app02.indexOf("var FC_SAMPLE="), j=app02.indexOf("/* ---------- 2) dbt manifest",i);
assert.ok(i>=0&&j>i);
vm.runInContext(app02.slice(i,j),ctx,{filename:"filecost"});
const CSV="START_TIME,WAREHOUSE_NAME,CREDITS_USED\n2026-12-01 00:00:00,ETL_WH,10";
function fc(vals){ setVals(Object.assign({fcKind:"auto",fcSize:"4",fcPrice:"3.00",fcIn:CSV},vals)); ctx.initFileCost(); el("fcRun").click();
  return {msg:el("fcMsg").textContent,out:el("fcOut").value}; }
test("file-cost widget: price '3abc' and empty price are loud, no $3 substitution",()=>{
  assert.match(fc({fcPrice:"3abc"}).msg,/Price must be a plain number/);
  assert.match(fc({fcPrice:""}).msg,/Price must be a plain number/);
  assert.match(fc({fcPrice:"-1"}).msg,/Price must be a plain number/);
  assert.match(fc({}).out,/Total: \$30\.00/);
});
test("file-cost widget: negative/bad credit cells clamped to 0 WITH warning, '3abc' not 3",()=>{
  const r=fc({fcIn:"START_TIME,WAREHOUSE_NAME,CREDITS_USED\n2026-12-01 00:00:00,ETL_WH,-5\n2026-12-01 01:00:00,ETL_WH,3abc\n2026-12-01 02:00:00,ETL_WH,10"});
  assert.match(r.out,/Total: \$30\.00/,r.out);
  assert.match(r.out,/negative numeric value\(s\).*clamped to 0/);
  assert.match(r.out,/non-numeric value\(s\).*read as 0/);
});
