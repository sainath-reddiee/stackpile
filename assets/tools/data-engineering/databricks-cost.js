/* Stackpile tool: databricks-cost (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. Blog reference: https://dataengineerhub.blog/tools/databricks-cost/ */
"use strict";
__lazyFill("databricks-cost",{id:"databricks-cost",cat:"Data Engineering",name:"Databricks Cost Calculator",desc:"DBU plus VM cost for jobs/all-purpose clusters, with spot savings and cost per run.",
 sample:"dbu_per_hour=16\nhours_per_day=8\ndays_per_month=22\nprice_per_dbu=0.55\nvm_cost_per_hour=2.40",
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

  var F={"dbu_per_hour": {"label": "DBU/hour", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*DBU\\s*(?:per|\\/)?\\s*hour"], "min": 0, "pos": true}, "hours_per_day": {"label": "hours/day", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*hours?\\s*(?:a|per|\\/)\\s*day"], "def": 8, "min": 0, "max": 24, "pos": true}, "days_per_month": {"label": "days/month", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*days?\\s*(?:a|per|\\/)\\s*month"], "def": 22, "min": 1, "max": 31, "pos": true}, "price_per_dbu": {"label": "$ per DBU", "p": ["\\$\\s*([\\d.]+)\\s*(?:per|\\/)\\s*DBU"], "def": 0.55, "min": 0, "pos": true}, "vm_cost_per_hour": {"label": "VM $/hour", "p": ["VM[^$\\n]*\\$\\s*([\\d.]+)"], "def": 0, "min": 0}, "spot_saving_pct": {"label": "spot saving % (VM)", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*%\\s*spot"], "def": 0, "min": 0, "max": 90}, "runs_per_day": {"label": "runs/day", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*runs?\\s*(?:a|per|\\/)\\s*day"], "def": 0, "min": 0}};
  Object.keys(F).forEach(function(k){F[k].p=F[k].p.map(function(s){return new RegExp(s,"i");});});
  var r=__parse(inp,F,"dbu_per_hour=16\nhours_per_day=8\ndays_per_month=22\nprice_per_dbu=0.55\nvm_cost_per_hour=2.40"),v=r.v,L=r.head.slice();
var hrs=v.hours_per_day*v.days_per_month,dbu=v.dbu_per_hour*hrs*v.price_per_dbu,vm=v.vm_cost_per_hour*hrs*(1-v.spot_saving_pct/100);
L.push("Runtime: "+hrs+" h/month","DBU cost: "+__money(dbu)+"/month ("+(v.dbu_per_hour*hrs).toLocaleString()+" DBU x $"+v.price_per_dbu+")",
"VM cost: "+__money(vm)+"/month"+(v.spot_saving_pct?" (after "+v.spot_saving_pct+"% spot saving)":""),"Total: "+__money(dbu+vm)+"/month");
if(v.runs_per_day>0)L.push("Cost per run: "+__money((dbu+vm)/(v.runs_per_day*v.days_per_month))+" ("+v.runs_per_day+" runs/day)");
L.push("Note: $/DBU varies by workload type (jobs vs all-purpose vs SQL), cloud and tier — edit price_per_dbu to your contract rate. Serverless bundles VM into DBU price.");
  return L.join("\n");
 }});
