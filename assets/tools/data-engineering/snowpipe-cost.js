/* Stackpile tool: snowpipe-cost (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. Blog reference: https://dataengineerhub.blog/tools/snowpipe-cost/ */
"use strict";
__lazyFill("snowpipe-cost",{id:"snowpipe-cost",cat:"Data Engineering",name:"Snowpipe File-Sizing & Cost Calculator",desc:"Snowpipe ingest cost and file-size guidance from files/day and average file size.",
 sample:"files_per_day=5000\navg_file_mb=20\nprice_per_credit=3",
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

  var F={"files_per_day": {"label": "files/day", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*files?\\s*(?:a|per|\\/)\\s*day"], "min": 1, "pos": true}, "avg_file_mb": {"label": "avg file size MB", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*MB\\s*(?:per|\\/)?\\s*file", "([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*MB\\s*(?:average|avg)"], "min": 0, "pos": true}, "price_per_credit": {"label": "$ per credit", "p": ["\\$\\s*([\\d.]+)\\s*(?:per|\\/)\\s*credit"], "def": 3, "min": 0, "pos": true}, "credits_per_1000_files": {"label": "credits per 1,000 files (overhead)", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*credits?\\s*(?:per|\\/)\\s*1,?000"], "def": 0.06, "min": 0}, "days_per_month": {"label": "days/month", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*days?\\s*(?:a|per|\\/)\\s*month"], "def": 30, "min": 1, "max": 31, "pos": true}};
  Object.keys(F).forEach(function(k){F[k].p=F[k].p.map(function(s){return new RegExp(s,"i");});});
  var r=__parse(inp,F,"files_per_day=5000\navg_file_mb=20\nprice_per_credit=3"),v=r.v,L=r.head.slice();
var gbDay=v.files_per_day*v.avg_file_mb/1024,overhead=v.files_per_day/1000*v.credits_per_1000_files*v.days_per_month;
L.push("Volume: "+gbDay.toFixed(1)+" GB/day ("+v.files_per_day.toLocaleString()+" files x "+v.avg_file_mb+" MB)",
"Per-file overhead estimate: "+overhead.toFixed(1)+" credits/month = "+__money(overhead*v.price_per_credit)+" (edit credits_per_1000_files to your measured rate; compute credits for actual loading are extra)");
if(v.avg_file_mb<100)L.push("File size verdict: "+v.avg_file_mb+" MB is below the 100-250 MB compressed sweet spot — batch/compact files to cut per-file overhead and improve micro-partition pruning. At 150 MB you would load ~"+Math.ceil(gbDay*1024/150).toLocaleString()+" files/day instead of "+v.files_per_day.toLocaleString()+".");
else if(v.avg_file_mb<=250)L.push("File size verdict: "+v.avg_file_mb+" MB is in the 100-250 MB compressed sweet spot.");
else L.push("File size verdict: "+v.avg_file_mb+" MB is above the sweet spot — very large files parallelise worse and delay availability; split toward 100-250 MB compressed.");
L.push("Note: Snowpipe Streaming prices per GB ingested instead; compare when files are tiny/streaming.");
  return L.join("\n");
 }});
