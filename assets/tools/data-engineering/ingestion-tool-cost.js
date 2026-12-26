/* Stackpile tool: ingestion-tool-cost (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. Blog reference: https://dataengineerhub.blog/tools/ingestion-tool-cost/ */
"use strict";
__lazyFill("ingestion-tool-cost",{id:"ingestion-tool-cost",cat:"Data Engineering",name:"Ingestion Tool Cost Calculator",desc:"Managed ingestion (MAR/row-based) vs self-hosted connector cost from monthly active rows.",
 sample:"monthly_active_rows=50000000\nprice_per_million_rows=8\nconnectors=25",
 run:function(inp){

function __num(s){s=String(s).replace(/[$,]/g,"").trim().replace(/%$/,"");var m=s.match(/^(-?\d+(?:\.\d+)?)\s*([kKmMbB])?$/);if(!m)return NaN;var v=parseFloat(m[1]);if(m[2])v*={k:1e3,K:1e3,m:1e6,M:1e6,b:1e9,B:1e9}[m[2]];return v;}
function __money(v){if(!isFinite(v))throw new Error("Result overflowed — inputs are too large to price meaningfully; check units (GB vs TB, rows vs millions).");var a=Math.abs(v);var d=a>0&&a<0.01?6:2;return "$"+v.toLocaleString(undefined,{minimumFractionDigits:d,maximumFractionDigits:d});}
function __parse(inp,F,example){
 var text=String(inp==null?"":inp),vals={},src={},kv=0,detected=[];
 function set(k,val,how){if(vals[k]!==undefined)throw new Error("Option '"+k+"' given twice — keep one value. Example:\n"+example);vals[k]=val;src[k]=how;kv++;}
 var norm=function(s){return String(s).trim().toLowerCase().replace(/[\s-]+/g,"_");};
 var trimmed=text.trim();
 if(/^[{\[]/.test(trimmed)){
   var j;try{j=JSON.parse(trimmed);}catch(e){throw new Error("That looks like JSON but does not parse: "+e.message+". Example:\n"+example);}
   if(Array.isArray(j)||!j||typeof j!=="object")throw new Error("JSON input must be one object of figures, e.g. {\""+Object.keys(F)[0]+"\": 10}. Example:\n"+example);
   Object.keys(j).forEach(function(k){var nk=norm(k);if(!F[nk])throw new Error("Unknown option '"+k+"' — supported: "+Object.keys(F).join(", ")+".");set(nk,__num(j[k]),"json");});
   detected.push("JSON object ("+Object.keys(j).join(", ")+")");
 }else{
   var lines=text.split(/\n+/).map(function(x){return x.trim();}).filter(Boolean);
   var csvHead=lines.length>=2?lines[0].split(/[,;\t]/).map(norm):[];
   if(csvHead.length>=2&&csvHead.every(function(h){return F[h];})){
     if(lines.length>2)throw new Error("CSV usage export: expected a header row plus ONE data row of totals — aggregate multiple rows first, or use key=value lines. Example:\n"+example);
     var cells=lines[1].split(/[,;\t]/);
     if(cells.length!==csvHead.length)throw new Error("CSV data row has "+cells.length+" cells for "+csvHead.length+" headers. Example:\n"+example);
     csvHead.forEach(function(h,i){set(h,__num(cells[i]),"csv");});
     detected.push("CSV usage export ("+csvHead.join(", ")+")");
   }else{
     lines.forEach(function(line){
       var m=line.match(/^([a-z_][a-z0-9_ ]*?)\s*[:=]\s*(.+)$/i);
       if(m&&(/^[a-z_]+$/i.test(m[1].trim())||F[norm(m[1])])){
         var k=norm(m[1]);
         if(!F[k])throw new Error("Unknown option '"+m[1].trim()+"' — supported: "+Object.keys(F).join(", ")+". Nothing was silently ignored.");
         var raw=m[2].trim();
         if(!/^\$?\s*-?[\d,]+(?:\.\d+)?\s*[kKmMbB%]?$/.test(raw))throw new Error("Option '"+k+"' must be one plain number — got '"+raw+"'. Example:\n"+example);
         set(k,__num(raw),"input");return;
       }
       var c=line.match(/^([a-z_][a-z0-9_]*)\s*[,;\t]\s*(\S+)$/i);
       if(c){var ck=norm(c[1]);if(!F[ck])throw new Error("Unknown option '"+c[1]+"' — supported: "+Object.keys(F).join(", ")+".");set(ck,__num(c[2]),"csv");}
     });
     if(kv&&lines.some(function(l){return /^[a-z_][a-z0-9_]*\s*[,;\t]/i.test(l);}))detected.push("CSV key,value rows");
   }
 }
 if(/[€£₹]/.test(text)&&!detected.length)throw new Error("Prices here are USD ($). Convert the €/£/₹ rate to USD first, then paste it as a $ figure or key=value — the non-USD rate was NOT silently replaced by a default.");
 if(/(^|[^\w.])-\s*\d/.test(text)&&!kv)throw new Error("Negative figure in the paste — costs and volumes here cannot be negative; check for a stray minus sign. Example:\n"+example);
 if(/\d(?:\.\d+)?e[+-]?\d/i.test(text)&&!kv)throw new Error("Scientific notation (like 1e6) is not read safely here — write the figure out (1000000 or 1M). Example:\n"+example);
 var eng=[];
 Object.keys(F).forEach(function(k){var f=F[k];
  if(vals[k]===undefined){for(var i=0;i<f.p.length;i++){var pat=Array.isArray(f.p[i])?f.p[i][0]:f.p[i],fac=Array.isArray(f.p[i])?f.p[i][1]:1;var m=text.match(pat);if(m){vals[k]=__num(m[1])*fac;src[k]="english";eng.push(f.label+"="+vals[k]);break;}}}
  if(vals[k]===undefined&&f.def!==undefined){vals[k]=f.def;src[k]="default";}
  if(vals[k]===undefined||isNaN(vals[k])||!isFinite(vals[k]))throw new Error("Missing/invalid '"+k+"' ("+f.label+"). Example:\n"+example);
  if(f.int&&Math.floor(vals[k])!==vals[k])throw new Error(f.label+" must be a whole number — got "+vals[k]+".");
  if(f.min!==undefined&&vals[k]<f.min)throw new Error(f.label+" must be >= "+f.min+" — got "+vals[k]+". No silent clamping.");
  if(f.max!==undefined&&vals[k]>f.max)throw new Error(f.label+" must be <= "+f.max+" — got "+vals[k]+".");
  if(f.pos&&!(vals[k]>0))throw new Error(f.label+" must be above zero — got "+vals[k]+".");
 });
 if(!kv&&!eng.length)throw new Error("Could not read any figures. Example:\n"+example);
 var head=[];
 if(detected.length)head.push("Detected: "+detected.join("; ")+" — figures taken as labelled.");
 if(eng.length)head.push("Detected: plain-English figures ("+eng.join(", ")+") — edit input to use labelled key=value lines.");
 head.push("Rates are editable assumptions as of Dec 2026 — verify against your cloud bill/contract before budgeting.");
 var assumed=Object.keys(F).filter(function(k){return src[k]==="default";}).map(function(k){return k+"="+vals[k];});
 head.push(assumed.length?"Assumed defaults (not in your input — override with key=value): "+assumed.join(", ")+".":"Assumed defaults: none — every figure came from your input.");
 return {v:vals,src:src,head:head};
}

  var F={"monthly_active_rows": {"int": true, "label": "monthly active rows", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*(?:monthly active rows|MAR|rows?\\s*(?:a|per|\\/)\\s*month)", ["([\\d,]+(?:\\.\\d+)?)\\s*million\\s+(?:monthly active\\s+)?rows?(?:\\s*(?:a|per|\\/)\\s*month)?", 1000000], ["([\\d,]+(?:\\.\\d+)?)\\s*billion\\s+(?:monthly active\\s+)?rows?(?:\\s*(?:a|per|\\/)\\s*month)?", 1000000000]], "min": 0, "pos": true}, "price_per_million_rows": {"label": "$ per million rows", "p": ["\\$\\s*([\\d.]+)\\s*(?:per|\\/)\\s*million"], "def": 8, "min": 0, "pos": true}, "connectors": {"int": true, "label": "connectors", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*connectors?"], "def": 0, "min": 0}, "self_host_monthly": {"label": "self-hosted $/month (infra+time)", "p": ["self[- ]host[^$\\n]*\\$\\s*([\\d,]+)"], "def": 0, "min": 0}, "free_rows_per_month": {"label": "free rows/month deducted", "p": [], "def": 0, "min": 0}};
  Object.keys(F).forEach(function(k){F[k].p=F[k].p.map(function(s){return Array.isArray(s)?[new RegExp(s[0],"i"),s[1]]:new RegExp(s,"i");});});
  var r=__parse(inp,F,"monthly_active_rows=50000000\nprice_per_million_rows=8\nconnectors=25"),v=r.v,L=r.head.slice();
var billable=Math.max(0,v.monthly_active_rows-v.free_rows_per_month);
var managed=billable/1e6*v.price_per_million_rows;
L.push("Managed ingestion: "+(billable/1e6).toFixed(2)+"M billable rows x $"+v.price_per_million_rows+"/M = "+__money(managed)+"/month"+(v.free_rows_per_month?" (after "+v.free_rows_per_month.toLocaleString()+" free rows)":" (free tier NOT deducted — set free_rows_per_month if your plan has one)")+(v.connectors?" across "+v.connectors+" connectors ("+__money(managed/v.connectors)+"/connector)":""));
if(v.self_host_monthly>0){
  var diff=managed-v.self_host_monthly,be=v.self_host_monthly/v.price_per_million_rows*1e6+v.free_rows_per_month;
  L.push("Self-hosted estimate: "+__money(v.self_host_monthly)+"/month — "+(diff>0?"managed premium "+__money(diff)+"/month buys connector maintenance, schema-drift handling and support.":diff<0?"managed is CHEAPER by "+__money(-diff)+"/month at this volume, before counting connector maintenance.":"exactly break-even at this volume."),
  "Break-even: managed = self-hosted at ~"+Math.round(be).toLocaleString()+" monthly active rows at $"+v.price_per_million_rows+"/M (flat rate assumed; volume tiers move this).");
}
L.push("Note: MAR pricing tiers drop sharply with volume and free tiers exist; rows that are re-synced after schema changes can spike MAR — check vendor counting rules.");
  return L.join("\n");
 }});
