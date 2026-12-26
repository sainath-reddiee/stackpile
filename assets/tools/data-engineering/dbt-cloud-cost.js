/* Stackpile tool: dbt-cloud-cost (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. Blog reference: https://dataengineerhub.blog/tools/dbt-cloud-cost/ */
"use strict";
__lazyFill("dbt-cloud-cost",{id:"dbt-cloud-cost",cat:"Data Engineering",name:"dbt Cloud Cost Calculator",desc:"Seats plus model-run usage estimate for dbt Cloud, with the self-hosted break-even framing.",
 sample:"seats=12\nprice_per_seat=100\nmodel_runs_per_month=800000\nprice_per_1000_runs=0.50",
 run:function(inp){

function __num(s){s=String(s).replace(/[$,]/g,"").trim();var m=s.match(/^(-?\d+(?:\.\d+)?)\s*([kKmMbB])?$/);if(!m)return NaN;var v=parseFloat(m[1]);if(m[2])v*={k:1e3,K:1e3,m:1e6,M:1e6,b:1e9,B:1e9}[m[2]];return v;}
function __money(v){return "$"+v.toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2});}
function __parse(inp,F,example){
 var text=String(inp==null?"":inp),vals={},src={},kv=0;
 text.split(/\n+/).forEach(function(line){var m=line.match(/^\s*([a-z][a-z0-9_]*)\s*[:=]\s*(\S+)\s*$/i);if(m){var k=m[1].toLowerCase();if(!F[k])throw new Error("Unknown key '"+k+"' — supported keys: "+Object.keys(F).join(", ")+". A typo here would silently drop that figure from the total.");if(src[k]==="input")throw new Error("Key '"+k+"' is set twice — keep one value; the second would silently override the first.");vals[k]=__num(m[2]);src[k]="input";kv++;}});
 var detected=[];
 Object.keys(F).forEach(function(k){var f=F[k];
  if(vals[k]===undefined){for(var i=0;i<f.p.length;i++){var m=text.match(f.p[i]);if(m){vals[k]=__num(m[1]);src[k]="english";detected.push(f.label+"="+vals[k]);break;}}}
  if(vals[k]===undefined&&f.def!==undefined){vals[k]=f.def;src[k]="default";}
  if(vals[k]===undefined||isNaN(vals[k]))throw new Error("Missing/invalid '"+k+"' ("+f.label+"). Example:\n"+example);
  if(f.min!==undefined&&vals[k]<f.min)throw new Error(f.label+" must be >= "+f.min+" — got "+vals[k]+". No silent clamping.");
  if(f.max!==undefined&&vals[k]>f.max)throw new Error(f.label+" must be <= "+f.max+" — got "+vals[k]+".");
  if(f.pos&&!(vals[k]>0))throw new Error(f.label+" must be above zero — got "+vals[k]+".");
  if(f.int&&vals[k]%1!==0)throw new Error(f.label+" must be a whole number — got "+vals[k]+".");
 });
 if(!kv&&!detected.length)throw new Error("Could not read any figures. Example:\n"+example);
 var head=[];
 if(detected.length)head.push("Detected: plain-English figures ("+detected.join(", ")+") — edit input to use labelled key=value lines.");
 head.push("Rates are editable assumptions as of Dec 2026 — verify against your cloud bill/contract before budgeting.");
 return {v:vals,src:src,head:head};
}

  var F={"seats": {"int": true, "label": "developer seats", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*(?:seats?|developers?|users?)\\b"], "min": 1, "pos": true}, "price_per_seat": {"label": "$ per seat/month", "p": ["\\$\\s*([\\d.]+)\\s*(?:per|\\/)\\s*seat"], "def": 100, "min": 0, "pos": true}, "model_runs_per_month": {"int": true, "label": "model runs/month", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*model runs?"], "def": 0, "min": 0}, "price_per_1000_runs": {"label": "$ per 1,000 model runs", "p": ["\\$\\s*([\\d.]+)\\s*(?:per|\\/)\\s*1,?000"], "def": 0, "min": 0}};
  Object.keys(F).forEach(function(k){F[k].p=F[k].p.map(function(s){return new RegExp(s,"i");});});
  var r=__parse(inp,F,"seats=12\nprice_per_seat=100\nmodel_runs_per_month=800000\nprice_per_1000_runs=0.50"),v=r.v,L=r.head.slice();
var seat=v.seats*v.price_per_seat,usage=v.model_runs_per_month/1000*v.price_per_1000_runs;
L.push("Seats: "+v.seats+" x "+__money(v.price_per_seat)+" = "+__money(seat)+"/month",
"Usage: "+v.model_runs_per_month.toLocaleString()+" model runs = "+__money(usage)+"/month (rate assumption — set price_per_1000_runs to your plan)",
"Total: "+__money(seat+usage)+"/month ("+__money((seat+usage)*12)+"/year)",
"Compare: self-hosted dbt Core + orchestrator trades this for infra + maintenance time; warehouse compute is billed separately either way.");
  return L.join("\n");
 }});
