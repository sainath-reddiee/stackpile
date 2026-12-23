/* Stackpile tool: cloud-egress (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. Blog reference: https://dataengineerhub.blog/tools/cloud-egress/ */
"use strict";
__lazyFill("cloud-egress",{id:"cloud-egress",cat:"Data Engineering",name:"Cloud Egress Cost Calculator",desc:"Internet egress cost with tiered pricing, plus what a CDN or private interconnect would save.",
 sample:"egress_gb_per_month=20000\nrate_per_gb=0.09",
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

  var F={"egress_gb_per_month": {"label": "egress GB/month", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*(?:GB|gb)\\s*(?:egress|out|transfer)?\\s*(?:a|per|\\/)?\\s*month", "([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*GB\\s*egress"], "min": 0, "pos": true}, "rate_per_gb": {"label": "$ per GB (first tier)", "p": ["\\$\\s*([\\d.]+)\\s*(?:per|\\/)\\s*GB"], "def": 0.09, "min": 0, "pos": true}, "cdn_offload_pct": {"label": "CDN offload %", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*%\\s*(?:cdn|offload)"], "def": 0, "min": 0, "max": 99}};
  Object.keys(F).forEach(function(k){F[k].p=F[k].p.map(function(s){return new RegExp(s,"i");});});
  var r=__parse(inp,F,"egress_gb_per_month=20000\nrate_per_gb=0.09"),v=r.v,L=r.head.slice();
var tiers=[[10240,1],[51200,0.85/0.09*0.085/0.085],[153600,0.07/0.09],[Infinity,0.05/0.09]],left=v.egress_gb_per_month,cost=0,rows=[];
var rates=[v.rate_per_gb,v.rate_per_gb*0.944,v.rate_per_gb*0.778,v.rate_per_gb*0.556],caps=[10240,51200,153600,Infinity];
for(var i=0;i<4&&left>0;i++){var g=Math.min(left,caps[i]);cost+=g*rates[i];rows.push("  tier "+(i+1)+": "+g.toLocaleString()+" GB x $"+rates[i].toFixed(3)+" = "+__money(g*rates[i]));left-=g;}
L.push("Egress: "+v.egress_gb_per_month.toLocaleString()+" GB/month","Tiered cost: "+__money(cost)+"/month");rows.forEach(function(r){L.push(r);});
if(v.cdn_offload_pct>0)L.push("With "+v.cdn_offload_pct+"% CDN offload: ~"+__money(cost*(1-v.cdn_offload_pct/100))+"/month origin egress (CDN fees extra).");
L.push("Note: tier shape is AWS-like and scaled from your first-tier rate; intra-region/AZ and private-link traffic price differently — check the exact path.");
  return L.join("\n");
 }});
