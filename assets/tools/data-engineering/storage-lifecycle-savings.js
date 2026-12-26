/* Stackpile tool: storage-lifecycle-savings (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. Blog reference: https://dataengineerhub.blog/tools/storage-lifecycle-savings/ */
"use strict";
__lazyFill("storage-lifecycle-savings",{id:"storage-lifecycle-savings",cat:"Data Engineering",name:"Storage Lifecycle Savings Calculator",desc:"Savings from moving cold data to cheaper storage tiers, net of retrieval costs.",
 sample:"total_tb=500\ncold_pct=60\ncurrent_rate_per_gb=0.023\narchive_rate_per_gb=0.004\nretrieval_gb_per_month=500",
 run:function(inp){

function __num(s){s=String(s).replace(/[$,]/g,"").trim();var m=s.match(/^(-?\d+(?:\.\d+)?)\s*([kKmMbB])?$/);if(!m)return NaN;var v=parseFloat(m[1]);if(m[2])v*={k:1e3,K:1e3,m:1e6,M:1e6,b:1e9,B:1e9}[m[2]];return v;}
function __money(v){return "$"+v.toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2});}
function __parse(inp,F,example){
 var text=String(inp==null?"":inp),vals={},src={},kv=0;
 text.replace(/,\s*(?=[a-z_]+\s*=)/gi,"\n").split(/\n+/).forEach(function(line){var m=line.match(/^\s*([a-z_]+)\s*([:=])\s*(\S+)\s*$/i);
  if(m&&!F[m[1].toLowerCase()]&&m[2]==="=")throw new Error("Unknown key '"+m[1].toLowerCase()+"' — known keys: "+Object.keys(F).join(", ")+". Nothing is silently ignored.");
  if(m&&F[m[1].toLowerCase()]){var k=m[1].toLowerCase();
   if(src[k]==="input")throw new Error("Key '"+k+"' given twice — keep one value; the last one would silently win.");
   vals[k]=__num(m[3]);src[k]="input";kv++;}});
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

  var F={"total_tb": {"label": "total storage TB", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*TB\\s*(?:total|of data)"], "def": 0, "min": 0}, "cold_pct": {"label": "cold data %", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*%\\s*cold", "cold[^0-9\\n]{0,15}([\\d,]+(?:\\.\\d+)?)\\s*%"], "def": -1, "min": -1, "max": 100}, "current_rate_per_gb": {"label": "current $/GB-month", "p": ["current[^$\\n]*\\$\\s*([\\d.]+)"], "def": 0.023, "min": 0, "pos": true}, "archive_rate_per_gb": {"label": "archive $/GB-month", "p": ["archive[^$\\n]*\\$\\s*([\\d.]+)"], "def": 0.004, "min": 0}, "retrieval_gb_per_month": {"label": "retrieval GB/month", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*GB\\s*retriev"], "def": 0, "min": 0}, "retrieval_rate_per_gb": {"label": "retrieval $/GB", "p": ["retrieval[^$\\n]*\\$\\s*([\\d.]+)\\s*(?:per|\\/)\\s*GB"], "def": 0.01, "min": 0}, "total_gb": {"label": "total storage GB", "p": [], "def": 0, "min": 0}, "cold_tb": {"label": "cold data TB", "p": ["([\\d,]+(?:\\.\\d+)?)\\s*TB\\s*cold"], "def": 0, "min": 0}};
  Object.keys(F).forEach(function(k){F[k].p=F[k].p.map(function(s){return new RegExp(s,"i");});});
  var r=__parse(inp,F,"total_tb=500\ncold_pct=60\ncurrent_rate_per_gb=0.023\narchive_rate_per_gb=0.004\nretrieval_gb_per_month=500"),v=r.v,L=r.head.slice();
if(v.total_gb>0){if(v.total_tb>0)throw new Error("Give total_tb OR total_gb, not both — they would double-count.");v.total_tb=v.total_gb/1024;}
if(!(v.total_tb>0))throw new Error("Missing/invalid 'total_tb' (total storage TB) — or give total_gb=. Example:\ntotal_tb=500\ncold_pct=60");
if(v.cold_tb>0){if(v.cold_pct>=0)throw new Error("Give cold_pct OR cold_tb, not both.");
 if(v.cold_tb>v.total_tb)throw new Error("cold_tb ("+v.cold_tb+") exceeds total_tb ("+v.total_tb+") — cold data cannot exceed the whole table.");
 v.cold_pct=v.cold_tb/v.total_tb*100;}
if(v.cold_pct<0)throw new Error("Missing/invalid 'cold_pct' (cold data %) — or give cold_tb=. Example:\ntotal_tb=500\ncold_pct=60");
var coldGB=v.total_tb*1024*v.cold_pct/100,now=coldGB*v.current_rate_per_gb,arch=coldGB*v.archive_rate_per_gb,retr=v.retrieval_gb_per_month*v.retrieval_rate_per_gb;
L.push("Cold data: "+(v.total_tb*v.cold_pct/100).toFixed(1)+" TB ("+v.cold_pct+"% of "+v.total_tb+" TB)",
"Staying put: "+__money(now)+"/month","Archived: "+__money(arch)+"/month + retrieval "+__money(retr)+"/month",
"Net saving: "+__money(now-arch-retr)+"/month ("+__money((now-arch-retr)*12)+"/year)",
(now-arch-retr<0?"⚠ VERDICT: this move LOSES money at these rates — archive+retrieval costs more than staying put. Do not lifecycle on price alone.":"VERDICT: saving is positive at these rates, before early-deletion/minimum-duration charges."),
"Assumption: 1 TB = 1024 GB for the $/GB rates (binary).",
"Note: check minimum storage duration, retrieval latency/fees and early-deletion charges before lifecycle rules move data you still query.");
  return L.join("\n");
 }});
