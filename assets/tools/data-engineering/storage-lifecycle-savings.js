/* Stackpile tool: storage-lifecycle-savings (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. Blog reference: https://dataengineerhub.blog/tools/storage-lifecycle-savings/ */
"use strict";
__lazyFill("storage-lifecycle-savings",{id:"storage-lifecycle-savings",cat:"Data Engineering",name:"Storage Lifecycle Savings Calculator",desc:"Savings from moving cold data to cheaper storage tiers, net of retrieval costs.",
 sample:"total_tb=500\ncold_pct=60\ncurrent_rate_per_gb=0.023\narchive_rate_per_gb=0.004\nretrieval_gb_per_month=500",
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

  var F={"total_tb": {"label": "total storage TB", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*TB\\b"], "min": 0, "pos": true}, "cold_pct": {"label": "cold data %", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*%\\s*cold"], "min": 0, "max": 100}, "current_rate_per_gb": {"label": "current $/GB-month", "p": ["current[^$\\n]*\\$\\s*([\\d.]+)"], "def": 0.023, "min": 0, "pos": true}, "archive_rate_per_gb": {"label": "archive $/GB-month", "p": ["archive[^$\\n]*\\$\\s*([\\d.]+)"], "def": 0.004, "min": 0}, "retrieval_gb_per_month": {"label": "retrieval GB/month", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*GB\\s*retriev"], "def": 0, "min": 0}, "retrieval_rate_per_gb": {"label": "retrieval $/GB", "p": ["retrieval[^$\\n]*\\$\\s*([\\d.]+)\\s*(?:per|\\/)\\s*GB"], "def": 0.01, "min": 0}};
  Object.keys(F).forEach(function(k){F[k].p=F[k].p.map(function(s){return new RegExp(s,"i");});});
  var r=__parse(inp,F,"total_tb=500\ncold_pct=60\ncurrent_rate_per_gb=0.023\narchive_rate_per_gb=0.004\nretrieval_gb_per_month=500"),v=r.v,L=r.head.slice();
var coldGB=v.total_tb*1024*v.cold_pct/100,now=coldGB*v.current_rate_per_gb,arch=coldGB*v.archive_rate_per_gb,retr=v.retrieval_gb_per_month*v.retrieval_rate_per_gb;
L.push("Cold data: "+(v.total_tb*v.cold_pct/100).toFixed(1)+" TB ("+v.cold_pct+"% of "+v.total_tb+" TB)",
"Staying put: "+__money(now)+"/month","Archived: "+__money(arch)+"/month + retrieval "+__money(retr)+"/month",
"Net saving: "+__money(now-arch-retr)+"/month ("+__money((now-arch-retr)*12)+"/year)",
"Note: check minimum storage duration, retrieval latency/fees and early-deletion charges before lifecycle rules move data you still query.");
  return L.join("\n");
 }});
