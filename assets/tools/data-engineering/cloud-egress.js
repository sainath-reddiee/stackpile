/* Stackpile tool: cloud-egress (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. Blog reference: https://dataengineerhub.blog/tools/cloud-egress/ */
"use strict";
__lazyFill("cloud-egress",{id:"cloud-egress",cat:"Data Engineering",name:"Cloud Egress Cost Calculator",desc:"Internet egress cost with tiered pricing, plus what a CDN or private interconnect would save.",
 sample:"egress_gb_per_month=20000\nrate_per_gb=0.09",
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

  var F={"egress_gb_per_month": {"label": "egress GB/month", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*(?:GB|gb)\\s*(?:egress|out|transfer)?\\s*(?:a|per|\\/)?\\s*month", "([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*GB\\s*egress", ["([\\d,]+(?:\\.\\d+)?)\\s*TB\\s*(?:egress|out|transfer)(?:\\s*(?:a|per|\\/)\\s*month)?", 1024]], "min": 0, "pos": true}, "rate_per_gb": {"label": "$ per GB (first tier)", "p": ["\\$\\s*([\\d.]+)\\s*(?:per|\\/)\\s*GB"], "def": 0.09, "min": 0, "pos": true}, "cdn_offload_pct": {"label": "CDN offload %", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*%\\s*(?:cdn|offload)"], "def": 0, "min": 0, "max": 100}, "free_gb_per_month": {"label": "free GB/month deducted", "p": ["([\\d,]+(?:\\.\\d+)?)\\s*GB\\s*free"], "def": 0, "min": 0}};
  Object.keys(F).forEach(function(k){F[k].p=F[k].p.map(function(s){return Array.isArray(s)?[new RegExp(s[0],"i"),s[1]]:new RegExp(s,"i");});});
  var r=__parse(inp,F,"egress_gb_per_month=20000\nrate_per_gb=0.09"),v=r.v,L=r.head.slice();
/* AWS-like tier BOUNDS 10/50/150 TB -> widths; rates scale from first tier */
var widths=[10240,40960,102400,Infinity],rates=[v.rate_per_gb,v.rate_per_gb*85/90,v.rate_per_gb*70/90,v.rate_per_gb*50/90];
function tiered(gb){var left=gb,c=0,rows=[],from=0;for(var i=0;i<4&&left>0;i++){var g=Math.min(left,widths[i]);c+=g*rates[i];rows.push("  tier "+(i+1)+" ("+from.toLocaleString()+"-"+(widths[i]===Infinity?"∞":(from+widths[i]).toLocaleString())+" GB): "+g.toLocaleString()+" GB x $"+rates[i].toFixed(4)+" = "+__money(g*rates[i]));left-=g;from+=widths[i];}return {cost:c,rows:rows};}
var billable=Math.max(0,v.egress_gb_per_month-v.free_gb_per_month),t=tiered(billable),cost=t.cost;
L.push("Egress: "+v.egress_gb_per_month.toLocaleString()+" GB/month"+(v.free_gb_per_month?" ("+billable.toLocaleString()+" billable after "+v.free_gb_per_month+" GB free)":" (free tier NOT deducted — set free_gb_per_month=100 for the common 100 GB/month free allowance)"),"Tiered cost: "+__money(cost)+"/month");t.rows.forEach(function(r){L.push(r);});
if(v.cdn_offload_pct>0){var rem=billable*(1-v.cdn_offload_pct/100);L.push("With "+v.cdn_offload_pct+"% CDN offload: "+rem.toLocaleString()+" GB origin egress re-priced through the tiers = "+__money(tiered(rem).cost)+"/month (CDN fees extra; not simply "+v.cdn_offload_pct+"% off, because the cheapest tiers are the ones offloaded first).");}
L.push("Note: tier shape is AWS-like (first 10 TB, next 40 TB, next 100 TB, then rest; 1 TB = 1,024 GB here) and scaled from your first-tier rate; intra-region/AZ and private-link traffic price differently — check the exact path.");
  return L.join("\n");
 }});
