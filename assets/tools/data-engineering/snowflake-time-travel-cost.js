/* Stackpile tool: snowflake-time-travel-cost (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. Blog reference: https://dataengineerhub.blog/tools/snowflake-time-travel-cost/ */
"use strict";
__lazyFill("snowflake-time-travel-cost",{id:"snowflake-time-travel-cost",cat:"Data Engineering",name:"Time Travel & Fail-safe Cost Calculator",desc:"Storage cost of Snowflake Time Travel retention plus Fail-safe, driven by table size and daily churn.",
 sample:"table_tb=10\ndaily_churn_pct=2\nretention_days=7\nprice_per_tb_month=23",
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

  var F={"table_tb": {"label": "table size TB", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*TB\\s*(?:table|data)?\\b"], "min": 0, "pos": true}, "daily_churn_pct": {"label": "daily churn %", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*%\\s*(?:daily\\s*)?churn"], "def": 2, "min": 0, "max": 100}, "retention_days": {"label": "Time Travel retention days", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*days?\\s*(?:retention|time travel)"], "def": 7, "min": 0, "max": 90}, "price_per_tb_month": {"label": "$ per TB-month storage", "p": ["\\$\\s*([\\d.]+)\\s*(?:per|\\/)\\s*TB"], "def": 23, "min": 0, "pos": true}};
  Object.keys(F).forEach(function(k){F[k].p=F[k].p.map(function(s){return new RegExp(s,"i");});});
  var r=__parse(inp,F,"table_tb=10\ndaily_churn_pct=2\nretention_days=7\nprice_per_tb_month=23"),v=r.v,L=r.head.slice();
var tt=v.table_tb*v.daily_churn_pct/100*v.retention_days,fs=v.table_tb*v.daily_churn_pct/100*7,base=v.table_tb;
L.push("Base table storage: "+base.toFixed(2)+" TB = "+__money(base*v.price_per_tb_month)+"/month",
"Time Travel ("+v.retention_days+"d x "+v.daily_churn_pct+"% daily churn): ~"+tt.toFixed(2)+" TB = "+__money(tt*v.price_per_tb_month)+"/month",
"Fail-safe (7d, permanent tables): ~"+fs.toFixed(2)+" TB = "+__money(fs*v.price_per_tb_month)+"/month",
"Total storage: "+__money((base+tt+fs)*v.price_per_tb_month)+"/month",
"Note: churn model assumes changed micro-partitions are retained whole; transient/temporary tables skip Fail-safe. Reducing retention on high-churn staging tables is the usual saving.");
  return L.join("\n");
 }});
