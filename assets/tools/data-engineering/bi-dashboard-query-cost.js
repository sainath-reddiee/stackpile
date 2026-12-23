/* Stackpile tool: bi-dashboard-query-cost (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. Blog reference: https://dataengineerhub.blog/tools/bi-dashboard-query-cost/ */
"use strict";
__lazyFill("bi-dashboard-query-cost",{id:"bi-dashboard-query-cost",cat:"Data Engineering",name:"BI Dashboard Query Cost Calculator",desc:"What dashboards really cost: refreshes x queries x GB scanned, with cache-hit savings and per-dashboard breakdown.",
 sample:"dashboards=40\nrefreshes_per_day=24\nqueries_per_refresh=12\ngb_per_query=2.5\nprice_per_tb=6.25\ncache_hit_pct=30",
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

  var F={"dashboards": {"label": "dashboards", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*dashboards?"], "min": 1, "pos": true}, "refreshes_per_day": {"label": "refreshes/day", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*refresh(?:es)?\\s*(?:a|per|\\/)\\s*day"], "def": 24, "min": 0, "max": 1440, "pos": true}, "queries_per_refresh": {"label": "queries/refresh", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*quer(?:y|ies)\\s*(?:per|\\/)\\s*refresh"], "def": 10, "min": 1, "pos": true}, "gb_per_query": {"label": "GB scanned/query", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*GB\\s*(?:scanned\\s*)?(?:per|\\/)\\s*quer"], "min": 0, "pos": true}, "price_per_tb": {"label": "$ per TB scanned", "p": ["\\$\\s*([\\d.]+)\\s*(?:per|\\/)\\s*TB"], "def": 6.25, "min": 0, "pos": true}, "cache_hit_pct": {"label": "cache hit %", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*%\\s*cache"], "def": 0, "min": 0, "max": 99}, "days_per_month": {"label": "days/month", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*days?\\s*(?:a|per|\\/)\\s*month"], "def": 30, "min": 1, "max": 31, "pos": true}};
  Object.keys(F).forEach(function(k){F[k].p=F[k].p.map(function(s){return new RegExp(s,"i");});});
  var r=__parse(inp,F,"dashboards=40\nrefreshes_per_day=24\nqueries_per_refresh=12\ngb_per_query=2.5\nprice_per_tb=6.25\ncache_hit_pct=30"),v=r.v,L=r.head.slice();
var q=v.dashboards*v.refreshes_per_day*v.queries_per_refresh*v.days_per_month,tb=q*v.gb_per_query/1024,gross=tb*v.price_per_tb,net=gross*(1-v.cache_hit_pct/100);
L.push("Queries/month: "+q.toLocaleString(),"Data scanned: "+tb.toFixed(2)+" TB/month","Gross scan cost: "+__money(gross)+"/month","After "+v.cache_hit_pct+"% cache hits: "+__money(net)+"/month ("+__money(net/v.dashboards)+" per dashboard)",
"Levers: materialise/aggregate behind hot dashboards, partition+cluster filters, reduce auto-refresh on low-traffic boards, result cache TTL.");
  return L.join("\n");
 }});
