/* Stackpile tool: redshift-cost (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. Blog reference: https://dataengineerhub.blog/tools/redshift-cost/ */
"use strict";
__lazyFill("redshift-cost",{id:"redshift-cost",cat:"Data Engineering",name:"Redshift Cost Calculator",desc:"Provisioned node vs serverless Redshift cost from nodes, hours and managed storage.",
 sample:"nodes=4\nprice_per_node_hour=1.086\nhours_per_day=24\nstorage_tb=30",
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

  var F={"nodes": {"int": true, "label": "nodes", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*nodes?\\b"], "min": 1, "pos": true}, "price_per_node_hour": {"label": "$ per node-hour", "p": ["\\$\\s*([\\d.]+)\\s*(?:per|\\/)\\s*node"], "def": 1.086, "min": 0, "pos": true}, "hours_per_day": {"label": "hours/day", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*hours?\\s*(?:a|per|\\/)\\s*day"], "def": 24, "min": 0, "max": 24, "pos": true}, "days_per_month": {"label": "days/month", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*days?\\s*(?:a|per|\\/)\\s*month"], "def": 30, "min": 1, "max": 31, "pos": true}, "storage_tb": {"label": "managed storage TB", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*TB\\s*(?:storage|managed)"], "def": 0, "min": 0}, "reserved_discount_pct": {"label": "reserved discount %", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*%\\s*reserved"], "def": 0, "min": 0, "max": 75}, "storage_price_per_gb": {"label": "managed storage $/GB-month", "p": [], "def": 0.024, "min": 0}, "serverless_rpu_hours_per_month": {"label": "serverless RPU-hours/month", "p": ["([\\d,]+(?:\\.\\d+)?)\\s*RPU[- ]hours?"], "def": 0, "min": 0}, "price_per_rpu_hour": {"label": "$ per RPU-hour (serverless)", "p": ["\\$\\s*([\\d.]+)\\s*(?:per|\\/)\\s*RPU"], "def": 0.36, "min": 0, "pos": true}};
  Object.keys(F).forEach(function(k){F[k].p=F[k].p.map(function(s){return Array.isArray(s)?[new RegExp(s[0],"i"),s[1]]:new RegExp(s,"i");});});
  var r=__parse(inp,F,"nodes=4\nprice_per_node_hour=1.086\nhours_per_day=24\nstorage_tb=30"),v=r.v,L=r.head.slice();
var compute=v.nodes*v.price_per_node_hour*v.hours_per_day*v.days_per_month,stor=v.storage_tb*1024*v.storage_price_per_gb;
L.push("Compute: "+v.nodes+" nodes x $"+v.price_per_node_hour+"/hr x "+(v.hours_per_day*v.days_per_month)+"h = "+__money(compute)+"/month",
"Managed storage: "+__money(stor)+"/month ("+v.storage_tb+" TB x 1,024 GB/TB x $"+v.storage_price_per_gb+"/GB)","Total on-demand: "+__money(compute+stor)+"/month");
if(v.reserved_discount_pct>0)L.push("Reserved ("+v.reserved_discount_pct+"% off compute; storage unchanged): "+__money(compute*(1-v.reserved_discount_pct/100)+stor)+"/month");
if(v.serverless_rpu_hours_per_month>0){
  var sl=v.serverless_rpu_hours_per_month*v.price_per_rpu_hour+stor;
  L.push("Serverless compare: "+v.serverless_rpu_hours_per_month+" RPU-hours x $"+v.price_per_rpu_hour+" + storage = "+__money(sl)+"/month — "+(sl<compute+stor?"cheaper than provisioned by "+__money(compute+stor-sl)+"/month.":"more than provisioned by "+__money(sl-compute-stor)+"/month."),
  "Break-even: serverless = provisioned at ~"+Math.round(compute/v.price_per_rpu_hour).toLocaleString()+" RPU-hours/month at this RPU rate (storage cancels).");
}else L.push("Serverless compare: set serverless_rpu_hours_per_month (and price_per_rpu_hour) to price RPU-hours against this provisioned total; break-even is ~"+Math.round(compute/v.price_per_rpu_hour).toLocaleString()+" RPU-hours/month at the assumed $"+v.price_per_rpu_hour+"/RPU-hour.");
L.push("Note: serverless bills RPU-hours only while querying — spiky/BI workloads often beat always-on provisioned; pause provisioned clusters off-hours if schedule allows.");
  return L.join("\n");
 }});
