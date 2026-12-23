/* Stackpile tool: snowflake-auto-suspend (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. Blog reference: https://dataengineerhub.blog/tools/snowflake-auto-suspend/ */
"use strict";
__lazyFill("snowflake-auto-suspend",{id:"snowflake-auto-suspend",cat:"Data Engineering",name:"Warehouse Auto-Suspend Savings Calculator",desc:"Savings from tightening Snowflake auto-suspend: idle-tail credits at current vs proposed setting.",
 sample:"credits_per_hour=4\nsessions_per_day=40\ncurrent_suspend_seconds=600\nproposed_suspend_seconds=60\nprice_per_credit=3",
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

  var F={"credits_per_hour": {"label": "warehouse credits/hour", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*credits?\\s*(?:per|\\/)\\s*hour"], "min": 0, "pos": true}, "sessions_per_day": {"label": "warehouse starts/day", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*(?:sessions?|starts?|resumes?)\\s*(?:a|per|\\/)\\s*day"], "min": 1, "pos": true}, "current_suspend_seconds": {"label": "current auto-suspend sec", "p": ["current[^0-9\\n]*([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*(?:seconds?|sec|s)\\b"], "def": 600, "min": 0, "max": 86400}, "proposed_suspend_seconds": {"label": "proposed auto-suspend sec", "p": ["proposed[^0-9\\n]*([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*(?:seconds?|sec|s)\\b"], "def": 60, "min": 0, "max": 86400}, "price_per_credit": {"label": "$ per credit", "p": ["\\$\\s*([\\d.]+)\\s*(?:per|\\/)\\s*credit"], "def": 3, "min": 0, "pos": true}, "days_per_month": {"label": "days/month", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*days?\\s*(?:a|per|\\/)\\s*month"], "def": 30, "min": 1, "max": 31, "pos": true}};
  Object.keys(F).forEach(function(k){F[k].p=F[k].p.map(function(s){return new RegExp(s,"i");});});
  var r=__parse(inp,F,"credits_per_hour=4\nsessions_per_day=40\ncurrent_suspend_seconds=600\nproposed_suspend_seconds=60\nprice_per_credit=3"),v=r.v,L=r.head.slice();
function tail(sec){return Math.max(sec,60)/3600*v.sessions_per_day*v.days_per_month*v.credits_per_hour;}
var cur=tail(v.current_suspend_seconds),prop=tail(v.proposed_suspend_seconds);
L.push("Idle tail now ("+v.current_suspend_seconds+"s): "+cur.toFixed(1)+" credits/month = "+__money(cur*v.price_per_credit),
"Idle tail proposed ("+v.proposed_suspend_seconds+"s): "+prop.toFixed(1)+" credits/month = "+__money(prop*v.price_per_credit),
"Saving: "+__money((cur-prop)*v.price_per_credit)+"/month ("+(cur-prop).toFixed(1)+" credits)",
"Note: 60s minimum billing per resume applies; too-aggressive suspend loses local cache and adds resume latency for BI — 60-120s suits ETL, longer for interactive.");
  return L.join("\n");
 }});
