/* Stackpile tool: ingestion-tool-cost (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. Blog reference: https://dataengineerhub.blog/tools/ingestion-tool-cost/ */
"use strict";
__lazyFill("ingestion-tool-cost",{id:"ingestion-tool-cost",cat:"Data Engineering",name:"Ingestion Tool Cost Calculator",desc:"Managed ingestion (MAR/row-based) vs self-hosted connector cost from monthly active rows.",
 sample:"monthly_active_rows=50000000\nprice_per_million_rows=8\nconnectors=25",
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

  var F={"monthly_active_rows": {"label": "monthly active rows", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*(?:monthly active rows|MAR|rows?\\s*(?:a|per|\\/)\\s*month)"], "min": 0, "pos": true}, "price_per_million_rows": {"label": "$ per million rows", "p": ["\\$\\s*([\\d.]+)\\s*(?:per|\\/)\\s*million"], "def": 8, "min": 0, "pos": true}, "connectors": {"label": "connectors", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*connectors?"], "def": 0, "min": 0}, "self_host_monthly": {"label": "self-hosted $/month (infra+time)", "p": ["self[- ]host[^$\\n]*\\$\\s*([\\d,]+)"], "def": 0, "min": 0}};
  Object.keys(F).forEach(function(k){F[k].p=F[k].p.map(function(s){return new RegExp(s,"i");});});
  var r=__parse(inp,F,"monthly_active_rows=50000000\nprice_per_million_rows=8\nconnectors=25"),v=r.v,L=r.head.slice();
var managed=v.monthly_active_rows/1e6*v.price_per_million_rows;
L.push("Managed ingestion: "+(v.monthly_active_rows/1e6).toFixed(1)+"M rows x $"+v.price_per_million_rows+"/M = "+__money(managed)+"/month"+(v.connectors?" across "+v.connectors+" connectors ("+__money(managed/v.connectors)+"/connector)":""));
if(v.self_host_monthly>0)L.push("Self-hosted estimate: "+__money(v.self_host_monthly)+"/month — managed premium "+__money(managed-v.self_host_monthly)+"/month buys connector maintenance, schema-drift handling and support.");
L.push("Note: MAR pricing tiers drop sharply with volume and free tiers exist; rows that are re-synced after schema changes can spike MAR — check vendor counting rules.");
  return L.join("\n");
 }});
