/* Stackpile tool: snowflake-cortex-ai-cost (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. Blog reference: https://dataengineerhub.blog/tools/snowflake-cortex-ai-cost/ */
"use strict";
__lazyFill("snowflake-cortex-ai-cost",{id:"snowflake-cortex-ai-cost",cat:"Data Engineering",name:"Snowflake Cortex AI Cost Calculator",desc:"Cortex LLM/AI function cost from tokens or documents, with per-1,000-request unit cost.",
 sample:"input_tokens_millions=120\noutput_tokens_millions=30\nprice_per_million_input=3\nprice_per_million_output=15",
 run:function(inp){

function __num(s){s=String(s).replace(/\$/g,"").trim();
 if(s.indexOf(",")>=0){if(!/^[+-]?\d{1,3}(,\d{3})+(\.\d+)?\s*[kKmMbB]?$/.test(s))return NaN;s=s.replace(/,/g,"");}
 var m=s.match(/^([+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?)\s*([kKmMbB])?$/);if(!m)return NaN;
 var v=parseFloat(m[1]);if(m[2])v*={k:1e3,K:1e3,m:1e6,M:1e6,b:1e9,B:1e9}[m[2]];return v;}
function __money(v){return (v<0?"-$":"$")+Math.abs(v).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2});}
function __parse(inp,F,example){
 var text=String(inp==null?"":inp),vals={},src={},kv=0,detected=[],ignored=[];
 var alias={};Object.keys(F).forEach(function(k){var a=F[k].alias||{};Object.keys(a).forEach(function(n){alias[n]={k:k,factor:a[n]};});});
 function put(k,v,how){
   if(vals[k]!==undefined)throw new Error("Duplicate '"+k+"' ("+F[k].label+") — give it once; the later value was not silently kept. Example:\n"+example);
   vals[k]=v;src[k]=how;kv++;
 }
 /* JSON object paste: {"credits":2500,...} — known keys used, rest named. */
 var jm=text.match(/\{[\s\S]*\}/);
 if(jm){try{var obj=JSON.parse(jm[0]);
   if(obj&&typeof obj==="object"&&!Array.isArray(obj)){
     Object.keys(obj).forEach(function(k){var lk=k.toLowerCase().replace(/[\s-]+/g,"_");
       if(F[lk]&&typeof obj[k]==="number")put(lk,obj[k],"json");
       else if(alias[lk]&&typeof obj[k]==="number")put(alias[lk].k,obj[k]*alias[lk].factor,"json");
       else ignored.push(k);});
     if(kv)detected.push("JSON object");
   }}catch(e){if(/Duplicate/.test(e.message))throw e;/* not JSON: fall through */}
 }
 /* CSV paste: header row of known keys + one value row. */
 if(!kv){
   var lines=text.split(/\r?\n/).filter(function(l){return l.trim();});
   if(lines.length>=2&&lines[0].indexOf(",")>=0){
     var head=lines[0].split(",").map(function(h){return h.trim().toLowerCase().replace(/[\s-]+/g,"_");});
     var known=head.filter(function(h){return F[h]||alias[h];});
     if(known.length>=1&&known.length>=head.length-1){
       var cells=lines[1].split(",");
       if(cells.length!==head.length)throw new Error("Detected a CSV header ("+head.join(", ")+") but the value row has "+cells.length+" cells for "+head.length+" columns. Example:\n"+example);
       head.forEach(function(h,i){var v=__num(cells[i]);
         if(F[h])put(h,v,"csv");else if(alias[h])put(alias[h].k,v*alias[h].factor,"csv");else ignored.push(h);});
       detected.push("CSV header row");
       if(lines.length>2)ignored.push((lines.length-2)+" extra CSV row(s) — only the first value row was used");
     }
   }
 }
 text.split(/\n+/).forEach(function(line){
   line.split(";").forEach(function(seg){
     var m=seg.match(/^\s*([a-z_]+)\s*[:=]\s*(\S+)(?:\s+#.*)?\s*$/i);
     if(!m)return;
     var lk=m[1].toLowerCase();
     if(F[lk])put(lk,__num(m[2]),"input");
     else if(alias[lk])put(alias[lk].k,__num(m[2])*alias[lk].factor,"input");
     else if(lk.indexOf("_")>=0&&/^[+-]?[\d.$]/.test(m[2]))
       throw new Error("Unknown key '"+lk+"' — valid keys: "+Object.keys(F).concat(Object.keys(alias)).join(", ")+". A typo'd key was not silently replaced by a default. Example:\n"+example);
   });
 });
 Object.keys(F).forEach(function(k){var f=F[k];
  if(vals[k]===undefined){for(var i=0;i<f.p.length;i++){var m=text.match(f.p[i]);if(m){
    var v=__num(m[1]);
    if(m[2]!==undefined&&f.unit){var u=f.unit[String(m[2]).toLowerCase()];if(u!==undefined)v*=u;}
    else if(m[2]===undefined&&f.rawFactor!==undefined)v*=f.rawFactor;
    vals[k]=v;src[k]="english";detected.push(f.label+"="+vals[k]);break;}}}
  if(vals[k]===undefined&&f.def!==undefined){vals[k]=f.def;src[k]="default";}
  if(vals[k]===undefined||isNaN(vals[k]))throw new Error("Missing/invalid '"+k+"' ("+f.label+"). Example:\n"+example);
  if(f.min!==undefined&&vals[k]<f.min)throw new Error(f.label+" must be >= "+f.min+" — got "+vals[k]+". No silent clamping.");
  if(f.max!==undefined&&vals[k]>f.max)throw new Error(f.label+" must be <= "+f.max+" — got "+vals[k]+".");
  if(f.pos&&!(vals[k]>0))throw new Error(f.label+" must be above zero — got "+vals[k]+".");
 });
 if(!kv&&!detected.length)throw new Error("Could not read any figures. Example:\n"+example);
 var head=[];
 if(detected.length)head.push(/^(JSON|CSV)/.test(detected[0])
   ?"Detected: "+detected.join(", ")+" — edit input to use labelled key=value lines."
   :"Detected: plain-English figures ("+detected.join(", ")+") — edit input to use labelled key=value lines.");
 if(ignored.length)head.push("Ignored (not used): "+ignored.join(", ")+".");
 var defs=Object.keys(F).filter(function(k){return src[k]==="default";})
   .map(function(k){return F[k].label+"="+F[k].def;});
 if(defs.length)head.push("Assumed defaults (not in your input): "+defs.join(", ")+" — add key=value lines to override.");
 head.push("Rates are editable assumptions as of Dec 2026 — verify against your cloud bill/contract before budgeting.");
 return {v:vals,src:src,head:head};
}
  var F={"input_tokens_millions": {"label": "input tokens (millions/mo)", "p": ["([\\d,]+(?:\\.\\d+)?)\\s*(million|billion|bn|m)\\s*(?:input|prompt)\\s*tokens?", "([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*(?:input|prompt)\\s*tokens?"], "unit": {"million": 1, "m": 1, "billion": 1000, "bn": 1000}, "rawFactor": 0.000001, "alias": {"input_tokens": 0.000001, "prompt_tokens": 0.000001}, "def": 0, "min": 0}, "output_tokens_millions": {"label": "output tokens (millions/mo)", "p": ["([\\d,]+(?:\\.\\d+)?)\\s*(million|billion|bn|m)\\s*(?:output|completion)\\s*tokens?", "([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*(?:output|completion)\\s*tokens?"], "unit": {"million": 1, "m": 1, "billion": 1000, "bn": 1000}, "rawFactor": 0.000001, "alias": {"output_tokens": 0.000001, "completion_tokens": 0.000001}, "def": 0, "min": 0}, "price_per_million_input": {"label": "$ per 1M input tokens", "p": ["\\$\\s*([\\d.]+)\\s*(?:per|\\/)\\s*(?:1M|million)\\s*input"], "def": 3, "min": 0}, "price_per_million_output": {"label": "$ per 1M output tokens", "p": ["\\$\\s*([\\d.]+)\\s*(?:per|\\/)\\s*(?:1M|million)\\s*output"], "def": 15, "min": 0}, "requests_per_month": {"label": "requests/month", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*requests?\\s*(?:a|per|\\/)\\s*month", "([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*requests?\\b"], "def": 0, "min": 0}};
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
