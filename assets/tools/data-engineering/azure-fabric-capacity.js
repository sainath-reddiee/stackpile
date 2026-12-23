/* Stackpile tool: azure-fabric-capacity (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. Blog reference: https://dataengineerhub.blog/tools/azure-fabric-capacity/ */
"use strict";
__lazyFill("azure-fabric-capacity",{id:"azure-fabric-capacity",cat:"Data Engineering",name:"Azure Fabric Capacity Calculator",desc:"Size Microsoft Fabric capacity units and estimate pay-as-you-go vs reserved monthly cost from CU and active hours.",
 sample:"cu=64\nhours_per_day=10\ndays_per_month=22\nprice_per_cu_hour=0.18",
 run:function(inp){

function __num(s){s=String(s).replace(/[$,]/g,"").trim();var m=s.match(/^(-?\d+(?:\.\d+)?)\s*([kKmMbB])?$/);if(!m)return NaN;var v=parseFloat(m[1]);if(m[2])v*={k:1e3,K:1e3,m:1e6,M:1e6,b:1e9,B:1e9}[m[2]];return v;}
function __money(v){return "$"+v.toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2});}
function __parse(inp,F,example){
 var text=String(inp==null?"":inp),vals={},src={},kv=0;
 text.split(/\n+/).forEach(function(line){var m=line.match(/^\s*([a-z_]+)\s*[:=]\s*(\S+)\s*$/i);if(m&&F[m[1].toLowerCase()]){vals[m[1].toLowerCase()]=__num(m[2]);src[m[1].toLowerCase()]="input";kv++;}});
 var detected=[];
 Object.keys(F).forEach(function(k){var f=F[k];
  if(vals[k]===undefined){for(var i=0;i<f.p.length;i++){var m=text.match(f.p[i]);if(m){vals[k]=__num(m[1]);src[k]="english";detected.push(f.label+"="+vals[k]);break;}}}
  if(vals[k]===undefined&&f.def!==undefined){vals[k]=f.def;src[k]="default";}
  if(vals[k]===undefined||isNaN(vals[k]))throw new Error("Missing/invalid '"+k+"' ("+f.label+"). Example:\n"+example);
  if(f.min!==undefined&&vals[k]<f.min)throw new Error(f.label+" must be >= "+f.min+" — got "+vals[k]+". No silent clamping.");
  if(f.max!==undefined&&vals[k]>f.max)throw new Error(f.label+" must be <= "+f.max+" — got "+vals[k]+".");
  if(f.pos&&!(vals[k]>0))throw new Error(f.label+" must be above zero — got "+vals[k]+".");
 });
 if(!kv&&!detected.length)throw new Error("Could not read any figures. Example:\n"+example);
 var head=[];
 if(detected.length)head.push("Detected: plain-English figures ("+detected.join(", ")+") — edit input to use labelled key=value lines.");
 head.push("Rates are editable assumptions as of Dec 2026 — verify against your cloud bill/contract before budgeting.");
 return {v:vals,src:src,head:head};
}

  var F={"cu": {"label": "capacity units (CU)", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*(?:CU|capacity units?)\\b", "\\bF(\\d+)\\b"], "min": 2, "max": 2048, "pos": true}, "hours_per_day": {"label": "active hours/day", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*(?:hours?|hrs?)\\s*(?:a|per|\\/)\\s*day"], "def": 24, "min": 0, "max": 24, "pos": true}, "days_per_month": {"label": "days/month", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*days?\\s*(?:a|per|\\/)\\s*month"], "def": 30, "min": 1, "max": 31, "pos": true}, "price_per_cu_hour": {"label": "$ per CU-hour", "p": ["\\$\\s*([\\d.]+)\\s*(?:per|\\/)\\s*CU"], "def": 0.18, "min": 0, "pos": true}, "reserved_discount_pct": {"label": "reserved discount %", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*%\\s*reserved"], "def": 40, "min": 0, "max": 90}};
  Object.keys(F).forEach(function(k){F[k].p=F[k].p.map(function(s){return new RegExp(s,"i");});});
  var r=__parse(inp,F,"cu=64\nhours_per_day=10\ndays_per_month=22\nprice_per_cu_hour=0.18"),v=r.v,L=r.head.slice();
var hrs=v.cu*v.hours_per_day*v.days_per_month,mo=hrs*v.price_per_cu_hour,res=mo*(1-v.reserved_discount_pct/100);
L.push("SKU: F"+v.cu+" ("+v.cu+" CU)","CU-hours/month: "+hrs.toLocaleString(),"Pay-as-you-go: "+__money(mo)+"/month","Reserved ("+v.reserved_discount_pct+"% saving assumption): "+__money(res)+"/month — saves "+__money(mo-res)+"/month if utilisation is steady.",
"Note: Fabric smoothing/bursting can throttle when CU debt accumulates; size for peak concurrent workloads, not average. Pause capacity when idle — PAYG bills while running.");
  return L.join("\n");
 }});
