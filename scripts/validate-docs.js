/* usage: node scripts/validate-docs.js assets/js/docs/more-1.js
   Loads a docs file in a sandbox and checks its shape. Exit 1 on any problem. */
const fs=require("fs"),path=require("path"),vm=require("vm");
const file=process.argv[2];if(!file){console.error("give a docs file");process.exit(2);}
const win={TOOL_DOCS:{}};const ctx=vm.createContext({window:win,TOOL_DOCS:win.TOOL_DOCS,console});
const src=fs.readFileSync(file,"utf8");
try{vm.runInContext(src,ctx,{filename:file});}catch(e){console.error("PARSE/RUN ERROR:",e.message);process.exit(1);}
const D=win.TOOL_DOCS;const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,"..","assets","tools","manifest.json"),"utf8"));
const wl=path.join(__dirname,"worklist.json");const known=new Set(Object.keys(manifest));
if(fs.existsSync(wl))JSON.parse(fs.readFileSync(wl,"utf8")).forEach(t=>known.add(t.id));
let bad=0;const err=(id,m)=>{bad++;console.log("  "+id+": "+m);};
const isS=x=>typeof x==="string"&&x.trim().length>0;
for(const id of Object.keys(D)){const d=D[id];
  if(!known.has(id))err(id,"unknown tool id");
  if(!isS(d.lead)||d.lead.length<40||d.lead.length>320)err(id,"lead missing or length not 40-320");
  if(!Array.isArray(d.steps)||d.steps.length<2||d.steps.length>6||!d.steps.every(isS))err(id,"steps needs 2-6 strings");
  if(d.tips&&!(Array.isArray(d.tips)&&d.tips.every(isS)))err(id,"tips shape");
  if(d.traps&&!(Array.isArray(d.traps)&&d.traps.every(isS)))err(id,"traps shape");
  if(!d.tips&&!d.traps)err(id,"needs tips or traps");
  if(!Array.isArray(d.cheat)||!d.cheat.length)err(id,"cheat needs at least one table");
  else d.cheat.forEach(t=>{if(!isS(t.t)||!Array.isArray(t.c)||!Array.isArray(t.r)||!t.r.length)err(id,"cheat table shape");else t.r.forEach(r=>{if(!Array.isArray(r)||r.length!==t.c.length)err(id,"cheat row width "+JSON.stringify(r).slice(0,50))});});
  if(!Array.isArray(d.faq)||d.faq.length<1||!d.faq.every(q=>Array.isArray(q)&&q.length===2&&isS(q[0])&&isS(q[1])))err(id,"faq needs 1+ [q,a] pairs");
  if(!Array.isArray(d.related)||d.related.length<2||!d.related.every(r=>known.has(r)))err(id,"related needs 2+ existing ids: "+JSON.stringify((d.related||[]).filter(r=>!known.has(r))));
  if(d.recipes)err(id,"leave recipes out");
  const txt=JSON.stringify(d);if(/[\u2013\u2014]/.test(txt))err(id,"contains en/em dash");
  if(/\b(certainly|absolutely|great question)\b/i.test(txt))err(id,"filler phrase");
}
console.log(Object.keys(D).length+" entries, "+bad+" problems");process.exit(bad?1:0);
