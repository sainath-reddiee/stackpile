/* Stackpile tool: snowflake-cortex-ai-cost (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. Blog reference: https://dataengineerhub.blog/tools/snowflake-cortex-ai-cost/ */
"use strict";
__lazyFill("snowflake-cortex-ai-cost",{id:"snowflake-cortex-ai-cost",cat:"Data Engineering",name:"Snowflake Cortex AI Cost Calculator",desc:"Cortex LLM/AI function cost from tokens or documents, with per-1,000-request unit cost.",
 sample:"input_tokens_millions=120\noutput_tokens_millions=30\nprice_per_million_input=3\nprice_per_million_output=15",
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

  var F={"input_tokens_millions": {"label": "input tokens (millions/mo)", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*million\\s*input tokens?"], "def": 0, "min": 0}, "output_tokens_millions": {"label": "output tokens (millions/mo)", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*million\\s*output tokens?"], "def": 0, "min": 0}, "price_per_million_input": {"label": "$ per 1M input tokens", "p": ["\\$\\s*([\\d.]+)\\s*(?:per|\\/)\\s*(?:1M|million)\\s*input"], "def": 3, "min": 0}, "price_per_million_output": {"label": "$ per 1M output tokens", "p": ["\\$\\s*([\\d.]+)\\s*(?:per|\\/)\\s*(?:1M|million)\\s*output"], "def": 15, "min": 0}, "requests_per_month": {"label": "requests/month", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*requests?\\s*(?:a|per|\\/)\\s*month"], "def": 0, "min": 0}};
  Object.keys(F).forEach(function(k){F[k].p=F[k].p.map(function(s){return new RegExp(s,"i");});});
  var r=__parse(inp,F,"input_tokens_millions=120\noutput_tokens_millions=30\nprice_per_million_input=3\nprice_per_million_output=15"),v=r.v,L=r.head.slice();
if(v.input_tokens_millions===0&&v.output_tokens_millions===0)throw new Error("Give input_tokens_millions and/or output_tokens_millions, e.g. input_tokens_millions=120");
var ci=v.input_tokens_millions*v.price_per_million_input,co=v.output_tokens_millions*v.price_per_million_output;
L.push("Input tokens: "+v.input_tokens_millions+"M x $"+v.price_per_million_input+" = "+__money(ci)+"/month",
"Output tokens: "+v.output_tokens_millions+"M x $"+v.price_per_million_output+" = "+__money(co)+"/month","Total: "+__money(ci+co)+"/month");
if(v.requests_per_month>0)L.push("Per 1,000 requests: "+__money((ci+co)/v.requests_per_month*1000));
L.push("Note: Cortex bills in credits by model/function and token counts vary — convert your model's credit rate to $/1M tokens and edit the prices. Warehouse compute for the calling query is extra.");
  return L.join("\n");
 }});
