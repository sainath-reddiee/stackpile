/* Test runner for Batch SP (Students + Productivity).
   Usage: node scripts/test-students-prod.js
   Loads each tool file in a vm sandbox with stubs for $, __lazyFill,
   document and localStorage, calls run() where the tool has one, and
   checks the output against INDEPENDENTLY computed expectations
   (hand-computed values below, never the tool's own formula).
   Exit 0 only if every check passes. */
"use strict";
const fs=require("fs"),path=require("path"),vm=require("vm");
const ROOT=path.join(__dirname,"..");
const TOOLS=[
 {id:"speed-distance-time",cat:"Students",file:"students/speed-distance-time.js"},
 {id:"multiplication-tables",cat:"Students",file:"students/multiplication-tables.js"},
 {id:"mental-maths",cat:"Students",file:"students/mental-maths.js"},
 {id:"roman-numerals",cat:"Students",file:"students/roman-numerals.js"},
 {id:"cooking-converter",cat:"Productivity",file:"productivity/cooking-converter.js"},
 {id:"shopping-list",cat:"Productivity",file:"productivity/shopping-list.js"},
 {id:"interval-timer",cat:"Productivity",file:"productivity/interval-timer.js"},
 {id:"alarm-clock",cat:"Productivity",file:"productivity/alarm-clock.js"},
 {id:"tally-counter",cat:"Productivity",file:"productivity/tally-counter.js"},
];
let pass=0,fail=0;const failures=[];
function ok(name,cond,detail){
  if(cond){pass++;console.log("  PASS "+name);}
  else{fail++;failures.push(name+(detail?" ("+detail+")":""));console.log("  FAIL "+name+(detail?" ("+detail+")":""));}
}
function throws(name,fn,needle){
  try{fn();ok(name,false,"did not throw");}
  catch(e){ok(name,!needle||String(e.message).indexOf(needle)>=0,"threw: "+e.message);}
}
function makeCtx(){
  const inputs={};const elements={};
  const store=new Map();
  const localStorage={getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};
  const document={
    getElementById:function(id){
      if(!elements[id])elements[id]={value:"",textContent:"",innerHTML:"",checked:false};
      return elements[id];
    }
  };
  const win={localStorage:localStorage};
  let captured=null;
  const sandbox={
    window:win,document:document,localStorage:localStorage,
    console:console,Math:Math,Date:Date,JSON:JSON,
    setTimeout:setTimeout,clearTimeout:clearTimeout,
    setInterval:setInterval,clearInterval:clearInterval,
    __lazyFill:function(id,full){captured=full;},
    $:function(id){if(!inputs[id])inputs[id]={value:""};return inputs[id];}
  };
  sandbox.window.window=sandbox.window;
  vm.createContext(sandbox);
  return {sandbox:sandbox,inputs:inputs,elements:elements,store:store,get captured(){return captured;}};
}
function loadTool(t){
  const ctx=makeCtx();
  const src=fs.readFileSync(path.join(ROOT,"assets","tools",t.file),"utf8");
  vm.runInContext(src,ctx.sandbox,{filename:t.file});
  if(!ctx.captured)throw new Error(t.id+": __lazyFill was not called");
  return {tool:ctx.captured,ctx:ctx};
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

async function main(){
  console.log("Batch SP harness: "+TOOLS.length+" tools");
  /* ---- registry checks: index.html stubs + manifest ---- */
  const html=fs.readFileSync(path.join(ROOT,"index.html"),"utf8");
  const manifest=JSON.parse(fs.readFileSync(path.join(ROOT,"assets","tools","manifest.json"),"utf8"));
  for(const t of TOOLS){
    ok(t.id+" in index.html stub",html.indexOf('id:"'+t.id+'"')>=0);
    ok(t.id+" in manifest",!!manifest[t.id]&&manifest[t.id].cat===t.cat&&manifest[t.id].file===t.file);
  }

  /* ---- 1. speed-distance-time ---- */
  console.log("speed-distance-time");
  { const {tool,ctx}=loadTool(TOOLS[0]);
    ok("extras names the mode fields",tool.extras.indexOf("sdtMode")>=0&&tool.extras.indexOf("sdtA")>=0);
    ctx.inputs.sdtMode={value:"speed"};ctx.inputs.sdtA={value:"120"};ctx.inputs.sdtB={value:"2"};
    let out=tool.run();
    ok("speed 120 km / 2 h = 60 km/h",out.indexOf("Answer: 60 km/h")>=0,out);
    ctx.inputs.sdtMode={value:"distance"};ctx.inputs.sdtA={value:"60"};ctx.inputs.sdtB={value:"2.5"};
    out=tool.run();
    ok("distance 60 km/h x 2.5 h = 150 km",out.indexOf("Answer: 150 km")>=0,out);
    ctx.inputs.sdtMode={value:"time"};ctx.inputs.sdtA={value:"150"};ctx.inputs.sdtB={value:"50"};
    out=tool.run();
    ok("time 150 km / 50 km/h = 3 hours",out.indexOf("Answer: 3 hours (3 h 0 min)")>=0,out);
    ctx.inputs.sdtA={value:"0"};
    throws("zero distance throws",()=>tool.run(),"above zero");
    ctx.inputs.sdtA={value:""};
    throws("empty input throws",()=>tool.run(),"above zero");
  }

  /* ---- 2. multiplication-tables ---- */
  console.log("multiplication-tables");
  { const {tool,ctx}=loadTool(TOOLS[1]);
    ctx.inputs.mtNum={value:"7"};ctx.inputs.mtUpTo={value:"12"};
    const out=tool.run();
    let all=true;
    for(let i=1;i<=12;i++){if(out.indexOf("7 x "+i+" = "+(7*i))<0)all=false;}
    ok("7 table lines 1..12 all correct",all,out);
    ok("check line 7 x 12 = 84",out.indexOf("7 x 12 = 84")>=0);
    ctx.inputs.mtNum={value:"0"};
    throws("table 0 throws",()=>tool.run(),"1 to 99");
    ctx.inputs.mtNum={value:"7"};ctx.inputs.mtUpTo={value:"21"};
    throws("up-to 21 throws",()=>tool.run(),"1 to 20");
  }

  /* ---- 3. mental-maths ---- */
  console.log("mental-maths");
  { const {tool,ctx}=loadTool(TOOLS[2]);
    ctx.inputs.mmOp={value:"multiply"};ctx.inputs.mmCount={value:"5"};ctx.inputs.mmMax={value:"12"};
    const out=tool.run();
    const lines=out.split("\n");
    const qlines=lines.filter(l=>/^\d+\. \d+ [+\-x\/] \d+ = \?$/.test(l));
    const alines=lines.filter(l=>/^\d+\. \d+ [+\-x\/] \d+ = \d+$/.test(l));
    ok("5 questions generated",qlines.length===5,"got "+qlines.length);
    ok("5 answers printed",alines.length===5,"got "+alines.length);
    let answersOk=alines.length===5;
    alines.forEach(l=>{
      const m=l.match(/^(\d+)\. (\d+) ([+\-x\/]) (\d+) = (\d+)$/);
      if(!m){answersOk=false;return;}
      const a=+m[2],op=m[3],b=+m[4],ans=+m[5];
      const exp=op==="+"?a+b:op==="-"?a-b:op==="x"?a*b:a/b;
      if(exp!==ans)answersOk=false;
    });
    ok("every printed answer recomputes correctly",answersOk);
    ctx.inputs.mmCount={value:"3"};
    throws("count 3 throws",()=>tool.run(),"5 to 20");
  }

  /* ---- 4. roman-numerals ---- */
  console.log("roman-numerals");
  { const {tool,ctx}=loadTool(TOOLS[3]);
    ctx.inputs.rnDir={value:"to"};ctx.inputs.rnVal={value:"2026"};
    let out=tool.run();
    ok("2026 = MMXXVI",out.indexOf("Roman: MMXXVI")>=0,out);
    ok("breakdown shows 1000 = M",out.indexOf("1000 = M")>=0);
    ctx.inputs.rnVal={value:"4"};
    ok("4 = IV",tool.run().indexOf("Roman: IV")>=0);
    ctx.inputs.rnDir={value:"from"};ctx.inputs.rnVal={value:"XLII"};
    out=tool.run();
    ok("XLII = 42",out.indexOf("Number: 42")>=0,out);
    ctx.inputs.rnDir={value:"to"};ctx.inputs.rnVal={value:"4000"};
    throws("4000 throws",()=>tool.run(),"1 to 3999");
    ctx.inputs.rnVal={value:"ABC"};
    throws("ABC throws",()=>tool.run(),"whole number");
    ctx.inputs.rnDir={value:"from"};ctx.inputs.rnVal={value:"IIII"};
    throws("IIII (non-standard) throws",()=>tool.run(),"not a standard Roman numeral");
  }

  /* ---- 5. cooking-converter ---- */
  console.log("cooking-converter");
  { const {tool,ctx}=loadTool(TOOLS[4]);
    ctx.inputs.ccAmt={value:"1"};ctx.inputs.ccFrom={value:"cup"};ctx.inputs.ccTo={value:"ml"};ctx.inputs.ccIng={value:"water"};
    let out=tool.run();
    ok("1 cup = 240 ml",out.indexOf("Answer: 1 cup = 240 ml")>=0,out);
    ctx.inputs.ccAmt={value:"2"};ctx.inputs.ccFrom={value:"tbsp"};ctx.inputs.ccTo={value:"ml"};
    ok("2 tbsp = 30 ml",tool.run().indexOf("Answer: 2 tbsp = 30 ml")>=0);
    ctx.inputs.ccAmt={value:"100"};ctx.inputs.ccFrom={value:"g"};ctx.inputs.ccTo={value:"oz"};
    out=tool.run();
    ok("100 g = 3.53 oz (100/28.3495)",out.indexOf("Answer: 100 g = 3.53 oz")>=0,out);
    ctx.inputs.ccAmt={value:"500"};ctx.inputs.ccFrom={value:"g"};ctx.inputs.ccTo={value:"ml"};ctx.inputs.ccIng={value:"flour"};
    out=tool.run();
    ok("500 g flour = 909.09 ml (500/0.55)",out.indexOf("Answer: 500 g of flour = 909.09 ml")>=0,out);
    ctx.inputs.ccAmt={value:"0"};
    throws("amount 0 throws",()=>tool.run(),"above zero");
  }

  /* ---- 6. shopping-list ---- */
  console.log("shopping-list");
  { const {tool,ctx}=loadTool(TOOLS[5]);
    ok("run on empty list says empty",tool.run().indexOf("Shopping list is empty")>=0);
    ok("states on-device storage",tool.run().indexOf("only in this browser")>=0);
    ctx.elements.slItem={value:"Milk 1 litre",textContent:"",innerHTML:"",checked:false};
    ctx.sandbox.window.spShopAdd();
    let out=tool.run();
    ok("added item listed unticked",out.indexOf("[ ] Milk 1 litre")>=0,out);
    ctx.sandbox.window.spShopToggle(0);
    out=tool.run();
    ok("ticked item shows [x]",out.indexOf("[x] Milk 1 litre")>=0,out);
    const raw=ctx.store.get("stackpile_shopping_list_v1");
    ok("item persisted to localStorage",!!raw&&JSON.parse(raw)[0].t==="Milk 1 litre",raw);
    const ctx2=makeCtx();
    ctx2.store.set("stackpile_shopping_list_v1",raw);
    const src=fs.readFileSync(path.join(ROOT,"assets","tools",TOOLS[5].file),"utf8");
    vm.runInContext(src,ctx2.sandbox,{filename:TOOLS[5].file});
    ok("list survives a fresh load from localStorage",ctx2.captured.run().indexOf("Milk 1 litre")>=0);
    ctx.sandbox.window.spShopClearDone();
    ok("clear ticked empties the list",tool.run().indexOf("Shopping list is empty")>=0);
  }

  /* ---- 7. interval-timer ---- */
  console.log("interval-timer");
  { const {tool,ctx}=loadTool(TOOLS[6]);
    ctx.inputs.itWork={value:"30"};ctx.inputs.itRest={value:"10"};ctx.inputs.itRounds={value:"8"};
    const out=tool.run();
    ok("plan total 8*(30+10)-10 = 310 s",out.indexOf("Total session: 310 seconds (5 min 10 s)")>=0,out);
    ok("round 8 work starts at 280 s",out.indexOf("Round 8: work 30s (280s - 310s)")>=0,out);
    ctx.inputs.itRounds={value:"0"};
    throws("rounds 0 throws",()=>tool.run(),"1 to 50");
    ctx.inputs.itRounds={value:"8"};ctx.inputs.itWork={value:"5"};ctx.inputs.itRest={value:"2"};
    ctx.elements.itWork={value:"5",textContent:"",innerHTML:"",checked:false};
    ctx.elements.itRest={value:"2",textContent:"",innerHTML:"",checked:false};
    ctx.elements.itRounds={value:"1",textContent:"",innerHTML:"",checked:false};
    ctx.elements.itDisp={value:"",textContent:"",innerHTML:"",checked:false};
    ctx.elements.itMain={value:"",textContent:"Start",innerHTML:"",checked:false};
    try{
      ctx.sandbox.window.spItToggle();
      await sleep(350);
      const d=ctx.sandbox.window.spIt;
      ok("live timer ticks down (leftMs below start)",d.leftMs<5000,"leftMs="+d.leftMs);
      ok("display shows Work phase",ctx.elements.itDisp.innerHTML.indexOf("Work")>=0,ctx.elements.itDisp.innerHTML);
      ctx.sandbox.window.spItToggle();
      ok("pause stops the run",d.run===false);
      ctx.sandbox.window.spItReset();
      ok("reset restores 5 s and clears timer",d.leftMs===5000&&d.timer===null,"leftMs="+d.leftMs);
    }finally{
      ctx.sandbox.window.spItStop();
    }
  }

  /* ---- 8. alarm-clock ---- */
  console.log("alarm-clock");
  { const {tool,ctx}=loadTool(TOOLS[7]);
    ctx.inputs.acTime={value:""};
    ok("empty time returns instructions, no alarm",tool.run().indexOf("Enter a time above")>=0&&!ctx.sandbox.window.spAlarm.timer);
    ctx.inputs.acTime={value:"25:99"};
    ctx.elements.acTime={value:"25:99",textContent:"",innerHTML:"",checked:false};
    throws("25:99 throws",()=>tool.run(),"not on the clock");
    const now=new Date();
    const target=new Date(now.getTime()+157*60000);
    const hh=String(target.getHours()).padStart(2,"0"),mm=String(target.getMinutes()).padStart(2,"0");
    ctx.inputs.acTime={value:hh+":"+mm};
    ctx.elements.acTime={value:hh+":"+mm,textContent:"",innerHTML:"",checked:false};
    ctx.elements.acDisp={value:"",textContent:"",innerHTML:"",checked:false};
    let out;
    try{
      out=tool.run();
      const m=out.match(/in (\d+) h (\d+) min/);
      ok("alarm arms for HH:MM",!!m&&out.indexOf("Alarm set for "+hh+":"+mm)>=0,out);
      if(m){
        const gotH=+m[1],gotM=+m[2];
        let expDate=new Date(now.getFullYear(),now.getMonth(),now.getDate(),+hh,+mm,0,0);
        if(expDate<=now)expDate=new Date(expDate.getTime()+24*60*60*1000);
        const expTotal=Math.round((expDate-now)/60000);
        const expH=Math.floor(expTotal/60),expM=expTotal%60;
        ok("wait matches independent clock math (within 1 min)",Math.abs((gotH*60+gotM)-(expH*60+expM))<=1,"got "+gotH+"h "+gotM+"m, expected "+expH+"h "+expM+"m");
      }
      ok("a timeout is scheduled",!!ctx.sandbox.window.spAlarm.timer);
    }finally{
      ctx.sandbox.window.spAlarmCancel();
    }
    ok("cancel clears the alarm",!ctx.sandbox.window.spAlarm.timer);
  }

  /* ---- 9. tally-counter ---- */
  console.log("tally-counter");
  { const {tool,ctx}=loadTool(TOOLS[8]);
    ok("starts at 0",tool.run().indexOf("Count: 0")>=0);
    ctx.elements.tcDisp={value:"",textContent:"",innerHTML:"",checked:false};
    ctx.sandbox.window.spTally(1);ctx.sandbox.window.spTally(1);ctx.sandbox.window.spTally(1);
    ctx.sandbox.window.spTally(-1);
    ok("+1 x3 then -1 gives count 2",tool.run().indexOf("Count: 2")>=0);
    ctx.sandbox.window.spTallyReset();
    ok("reset returns to 0",tool.run().indexOf("Count: 0")>=0);
  }

  /* ---- docs file ---- */
  console.log("docs");
  { const docs=fs.readFileSync(path.join(ROOT,"assets","js","docs","students-prod.js"),"utf8");
    for(const t of TOOLS)ok("docs entry "+t.id,docs.indexOf('TOOL_DOCS["'+t.id+'"]')>=0);
    ok("docs file has no em/en dash",!/[\u2013\u2014]/.test(docs));
    ok("docs script tag follows business-design.js",html.indexOf('<script src="assets/js/docs/students-prod.js"></script>')>html.indexOf("business-design.js"));
  }

  console.log("\n"+pass+" passed, "+fail+" failed");
  if(fail){console.log("Failures:");failures.forEach(f=>console.log(" - "+f));process.exit(1);}
  console.log("Registry count: 9");
  console.log("Verified live in harness (run() executed, output asserted): 9");
  console.log("Source-verified only: 0");
  console.log("Note: audible beeps and real-time ringing/ticking were not observed in Node (no AudioContext); live timer tick, pause, reset, alarm arm and cancel were exercised with stubbed timers.");
}
main().catch(e=>{console.error("HARNESS ERROR:",e);process.exit(1);});
