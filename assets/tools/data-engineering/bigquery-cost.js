/* Stackpile tool: bigquery-cost (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. Blog reference: https://dataengineerhub.blog/tools/bigquery-cost/ */
"use strict";
__lazyFill("bigquery-cost",{id:"bigquery-cost",cat:"Data Engineering",name:"BigQuery Cost Calculator",desc:"On-demand vs capacity (slots) BigQuery cost from TB scanned and storage, with the break-even point.",
 sample:"tb_scanned_per_month=120\nprice_per_tb=6.25\nactive_storage_tb=20\nlongterm_storage_tb=80",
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

  var F={"tb_scanned_per_month": {"label": "TB scanned/month", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*TB\\s*(?:scanned\\s*)?(?:a|per|\\/)?\\s*month", "([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*TB\\s*scanned"], "min": 0, "pos": true}, "price_per_tb": {"label": "$ per TB (on-demand)", "p": ["\\$\\s*([\\d.]+)\\s*(?:per|\\/)\\s*TB"], "def": 6.25, "min": 0, "pos": true}, "active_storage_tb": {"label": "active storage TB", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*TB\\s*active"], "def": 0, "min": 0}, "longterm_storage_tb": {"label": "long-term storage TB", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*TB\\s*long[- ]term"], "def": 0, "min": 0}, "slot_price_per_hour": {"label": "$ per slot-hour (capacity)", "p": ["\\$\\s*([\\d.]+)\\s*(?:per|\\/)\\s*slot"], "def": 0.04, "min": 0, "pos": true}, "slots": {"label": "slots (capacity compare)", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*slots?\\b"], "def": 100, "min": 1, "pos": true}};
  Object.keys(F).forEach(function(k){F[k].p=F[k].p.map(function(s){return new RegExp(s,"i");});});
  var r=__parse(inp,F,"tb_scanned_per_month=120\nprice_per_tb=6.25\nactive_storage_tb=20\nlongterm_storage_tb=80"),v=r.v,L=r.head.slice();
var od=v.tb_scanned_per_month*v.price_per_tb,stor=v.active_storage_tb*1024*0.02+v.longterm_storage_tb*1024*0.01,cap=v.slots*v.slot_price_per_hour*730,be=cap/v.price_per_tb;
L.push("On-demand analysis: "+__money(od)+"/month ("+v.tb_scanned_per_month+" TB x $"+v.price_per_tb+")",
"Storage: "+__money(stor)+"/month (active $0.02/GB, long-term $0.01/GB assumptions)",
"Capacity compare: "+v.slots+" slots x $"+v.slot_price_per_hour+"/slot-hr x 730h = "+__money(cap)+"/month",
"Break-even: capacity wins above ~"+be.toFixed(1)+" TB scanned/month at this slot count. Verdict: "+(od>cap?"capacity cheaper at current scan volume.":"on-demand cheaper at current scan volume."),
"Note: minimum 10 MB billed per query/table, partition pruning and clustering cut billed bytes; physical vs logical storage billing changes storage math.");
  return L.join("\n");
 }});
