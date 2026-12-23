/* Stackpile tool: snowflake-credit-cost (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. Blog reference: https://dataengineerhub.blog/tools/snowflake-credit-cost/ */
"use strict";
__lazyFill("snowflake-credit-cost",{id:"snowflake-credit-cost",cat:"Data Engineering",name:"Snowflake Credit Cost Converter",desc:"Convert Snowflake credits to dollars and warehouse-hours by size, at your contract credit price.",
 sample:"credits=2500\nprice_per_credit=3",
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

  var F={"credits": {"label": "credits", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*credits?\\b"], "min": 0, "pos": true}, "price_per_credit": {"label": "$ per credit", "p": ["\\$\\s*([\\d.]+)\\s*(?:per|\\/)\\s*credit"], "def": 3, "min": 0, "pos": true}};
  Object.keys(F).forEach(function(k){F[k].p=F[k].p.map(function(s){return new RegExp(s,"i");});});
  var r=__parse(inp,F,"credits=2500\nprice_per_credit=3"),v=r.v,L=r.head.slice();
var sizes=[["X-Small",1],["Small",2],["Medium",4],["Large",8],["X-Large",16],["2X-Large",32],["3X-Large",64],["4X-Large",128]];
L.push(v.credits.toLocaleString()+" credits x $"+v.price_per_credit+" = "+__money(v.credits*v.price_per_credit));
sizes.forEach(function(s){L.push("  = "+(v.credits/s[1]).toLocaleString(undefined,{maximumFractionDigits:1})+" hours on "+s[0]+" ("+s[1]+" credits/hr, single cluster)");});
L.push("Note: Gen2 warehouses and serverless features bill at different credit rates; multi-cluster multiplies by cluster count. Credit price varies by edition/region/capacity contract.");
  return L.join("\n");
 }});
