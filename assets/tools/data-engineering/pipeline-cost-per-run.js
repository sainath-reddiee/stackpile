/* Stackpile tool: pipeline-cost-per-run (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. Blog reference: https://dataengineerhub.blog/tools/pipeline-cost-per-run/ */
"use strict";
__lazyFill("pipeline-cost-per-run",{id:"pipeline-cost-per-run",cat:"Data Engineering",name:"Pipeline Cost Per Run Calculator",desc:"True cost of one pipeline run from runtime and compute rate, rolled up to monthly and per-record.",
 sample:"runtime_minutes=45\ncredits_per_hour=4\nprice_per_credit=3\nruns_per_day=4\ndays_per_month=30\nrecords_per_run=2000000",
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

  var F={"runtime_minutes": {"label": "runtime minutes/run", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*(?:minutes?|mins?)\\s*(?:per|\\/)?\\s*run", "([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*minutes?\\b"], "min": 0, "pos": true}, "credits_per_hour": {"label": "credits/hour (compute)", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*credits?\\s*(?:per|\\/)\\s*hour"], "def": 4, "min": 0, "pos": true}, "price_per_credit": {"label": "$ per credit/unit", "p": ["\\$\\s*([\\d.]+)\\s*(?:per|\\/)\\s*credit"], "def": 3, "min": 0, "pos": true}, "runs_per_day": {"label": "runs/day", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*runs?\\s*(?:a|per|\\/)\\s*day"], "def": 1, "min": 0, "pos": true}, "days_per_month": {"label": "days/month", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*days?\\s*(?:a|per|\\/)\\s*month"], "def": 30, "min": 1, "max": 31, "pos": true}, "records_per_run": {"label": "records/run", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*records?\\s*(?:per|\\/)\\s*run"], "def": 0, "min": 0}};
  Object.keys(F).forEach(function(k){F[k].p=F[k].p.map(function(s){return new RegExp(s,"i");});});
  var r=__parse(inp,F,"runtime_minutes=45\ncredits_per_hour=4\nprice_per_credit=3\nruns_per_day=4\ndays_per_month=30\nrecords_per_run=2000000"),v=r.v,L=r.head.slice();
var per=v.runtime_minutes/60*v.credits_per_hour*v.price_per_credit,mo=per*v.runs_per_day*v.days_per_month;
L.push("Cost per run: "+__money(per)+" ("+v.runtime_minutes+" min x "+v.credits_per_hour+" credits/hr x $"+v.price_per_credit+")",
"Monthly: "+__money(mo)+" ("+v.runs_per_day+" runs/day x "+v.days_per_month+" days)");
if(v.records_per_run>0)L.push("Per million records: "+__money(per/v.records_per_run*1e6));
L.push("Note: add idle/auto-suspend tail and failed-run retries for true cost; halving runtime at double warehouse size is usually cost-neutral but buys SLA headroom.");
  return L.join("\n");
 }});
