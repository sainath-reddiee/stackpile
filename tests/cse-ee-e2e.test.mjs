// CSE + EE E2E audit (13 Dec 2026): every tool runs on its defaults with
// no NaN/undefined output, known values hold, blank input fails friendly
// (never a TypeError crash), extras markup has no fixed widths that would
// overflow a phone panel, and both pipelines produce downloads.
import fs from "node:fs"; import assert from "node:assert"; import {createRequire} from "node:module";
const root=new URL("../",import.meta.url);
let tools={}; globalThis.__lazyFill=(id,o)=>tools[id]=o;
globalThis.fmt=(n,d=4)=>isFinite(n)?String(Number(Number(n).toFixed(d))):String(n);
let els={}; globalThis.$=id=>els[id]||(els[id]={value:"",checked:false});
function seed(x){els={};
  for(const m of x.matchAll(/<textarea[^>]*id="([^"]+)"[^>]*>([\s\S]*?)<\/textarea>/g))els[m[1]]={value:m[2]};
  for(const m of x.matchAll(/<input[^>]*id="([^"]+)"[^>]*>/g)){const v=m[0].match(/value="([^"]*)"/);els[m[1]]={value:v?v[1]:"",checked:/checked/.test(m[0])};}
  for(const m of x.matchAll(/<select[^>]*id="([^"]+)"[^>]*>([\s\S]*?)<\/select>/g)){const o=[...m[2].matchAll(/value="([^"]*)"/g)].map(y=>y[1]);const s=m[2].match(/<option[^>]*value="([^"]*)"[^>]*selected/);els[m[1]]={value:s?s[1]:(o[0]||"")};}
}
for(const c of ["computer-science","electrical-engineering"])
  for(const f of fs.readdirSync(new URL(`assets/tools/${c}`,root)))
    eval(fs.readFileSync(new URL(`assets/tools/${c}/${f}`,root),"utf8"));
assert.equal(Object.keys(tools).length,20,"20 tools");
const known={"circuit-solver":"27.0000 ohm","ac-phasor-power":"71.176 Hz",
  "cable-sizing":"2.5 mm2","harmonics-thd":"28.32%","kmap-solver":"SOP:  F = C",
  "page-replacement":"Optimal: 9 faults","vlsm-subnet-planner":"192.168.1.0/26",
  "automata-simulator":"Result: ACCEPT"};
for(const [id,t] of Object.entries(tools)){
  assert.ok(!/style="[^"]*(width|min-width):\s*[4-9]\d\dpx/.test(t.extras||""),id+" no fixed wide style");
  seed(t.extras||""); const out=String(t.run());
  assert.ok(out.length>200,id+" output length");
  assert.ok(!/NaN|undefined|\[object Object\]/.test(out),id+" clean output");
  if(known[id])assert.ok(out.includes(known[id]),id+" known value "+known[id]);
  seed(t.extras||""); for(const e of Object.values(els))e.value="";
  try{t.run();}catch(e){assert.ok(!/Cannot read|not a function|is not defined/.test(e.message),id+" blank friendly: "+e.message);}
}
const api=createRequire(import.meta.url)("../assets/js/preset-cse-ee.js");
for(const [id,text] of [["vlsm-network-plan","192.168.1.0/24\nLAN,100\nWiFi,50"],
                        ["load-cable-sizing-report","AC,2,1500\nFridge,1,200"]]){
  let cur={files:[new File([text],"in.txt")]};
  for(const fn of api.stepChains()[id])cur=await fn(cur);
  assert.equal(cur.downloads.length,2,id+" 2 downloads");
  assert.ok(cur.downloads.every(d=>d.blob&&d.blob.size>50),id+" download sizes");
}
console.log("cse-ee-e2e PASS: 20 tools defaults+known+blank, layout markup, 2 pipelines");
