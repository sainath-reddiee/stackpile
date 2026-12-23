/* Stackpile tool: redshift-cost (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. Blog reference: https://dataengineerhub.blog/tools/redshift-cost/ */
"use strict";
__lazyFill("redshift-cost",{id:"redshift-cost",cat:"Data Engineering",name:"Redshift Cost Calculator",desc:"Provisioned node vs serverless Redshift cost from nodes, hours and managed storage.",
 sample:"nodes=4\nprice_per_node_hour=1.086\nhours_per_day=24\nstorage_tb=30",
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

  var F={"nodes": {"label": "nodes", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*nodes?\\b"], "min": 1, "pos": true}, "price_per_node_hour": {"label": "$ per node-hour", "p": ["\\$\\s*([\\d.]+)\\s*(?:per|\\/)\\s*node"], "def": 1.086, "min": 0, "pos": true}, "hours_per_day": {"label": "hours/day", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*hours?\\s*(?:a|per|\\/)\\s*day"], "def": 24, "min": 0, "max": 24, "pos": true}, "days_per_month": {"label": "days/month", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*days?\\s*(?:a|per|\\/)\\s*month"], "def": 30, "min": 1, "max": 31, "pos": true}, "storage_tb": {"label": "managed storage TB", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*TB\\s*(?:storage|managed)"], "def": 0, "min": 0}, "reserved_discount_pct": {"label": "reserved discount %", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*%\\s*reserved"], "def": 0, "min": 0, "max": 75}};
  Object.keys(F).forEach(function(k){F[k].p=F[k].p.map(function(s){return new RegExp(s,"i");});});
  var r=__parse(inp,F,"nodes=4\nprice_per_node_hour=1.086\nhours_per_day=24\nstorage_tb=30"),v=r.v,L=r.head.slice();
var compute=v.nodes*v.price_per_node_hour*v.hours_per_day*v.days_per_month,stor=v.storage_tb*1024*0.024;
L.push("Compute: "+v.nodes+" nodes x $"+v.price_per_node_hour+"/hr x "+(v.hours_per_day*v.days_per_month)+"h = "+__money(compute)+"/month",
"Managed storage: "+__money(stor)+"/month ($0.024/GB assumption)","Total on-demand: "+__money(compute+stor)+"/month");
if(v.reserved_discount_pct>0)L.push("Reserved ("+v.reserved_discount_pct+"% off compute): "+__money(compute*(1-v.reserved_discount_pct/100)+stor)+"/month");
L.push("Note: serverless bills RPU-hours only while querying — spiky/BI workloads often beat always-on provisioned; pause provisioned clusters off-hours if schedule allows.");
  return L.join("\n");
 }});
