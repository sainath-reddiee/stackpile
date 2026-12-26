/* Stackpile tool: s3-storage-cost (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. Blog reference: https://dataengineerhub.blog/tools/s3-storage-cost/ */
"use strict";
__lazyFill("s3-storage-cost",{id:"s3-storage-cost",cat:"Data Engineering",name:"S3 Storage Cost Calculator",desc:"S3 cost by storage class (Standard/IA/Glacier/Deep Archive) plus request costs.",
 sample:"standard_tb=50\ninfrequent_tb=100\nglacier_tb=200\ndeep_archive_tb=500",
 run:function(inp){

function __num(s){s=String(s).replace(/[$,]/g,"").trim();var m=s.match(/^(-?\d+(?:\.\d+)?)\s*([kKmMbB])?$/);if(!m)return NaN;var v=parseFloat(m[1]);if(m[2])v*={k:1e3,K:1e3,m:1e6,M:1e6,b:1e9,B:1e9}[m[2]];return v;}
function __money(v){return "$"+v.toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2});}
function __parse(inp,F,example){
 var text=String(inp==null?"":inp),vals={},src={},kv=0;
 text.replace(/,\s*(?=[a-z_]+\s*=)/gi,"\n").split(/\n+/).forEach(function(line){var m=line.match(/^\s*([a-z_]+)\s*([:=])\s*(\S+)\s*$/i);
  if(m&&!F[m[1].toLowerCase()]&&m[2]==="=")throw new Error("Unknown key '"+m[1].toLowerCase()+"' — known keys: "+Object.keys(F).join(", ")+". Nothing is silently ignored.");
  if(m&&F[m[1].toLowerCase()]){var k=m[1].toLowerCase();
   if(src[k]==="input")throw new Error("Key '"+k+"' given twice — keep one value; the last one would silently win.");
   vals[k]=__num(m[3]);src[k]="input";kv++;}});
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

  var F={"standard_tb": {"label": "Standard TB", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)[ \t]*TB[ \t]*standard(?!-?\\s*ia)", "standard(?!-?\\s*ia)[^0-9\\n]{0,20}([\\d,]+(?:\\.\\d+)?)\\s*TB"], "def": 0, "min": 0}, "infrequent_tb": {"label": "Standard-IA TB", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)[ \t]*TB[ \t]*(?:infrequent|IA\\b)", "(?:standard-ia|infrequent)[^0-9\\n]{0,20}([\\d,]+(?:\\.\\d+)?)\\s*TB"], "def": 0, "min": 0}, "glacier_tb": {"label": "Glacier Flexible TB", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)[ \t]*TB[ \t]*glacier(?!\\s*deep)", "glacier(?!\\s*deep)[^0-9\\n]{0,20}([\\d,]+(?:\\.\\d+)?)\\s*TB"], "def": 0, "min": 0}, "deep_archive_tb": {"label": "Deep Archive TB", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)[ \t]*TB[ \t]*deep", "(?:deep archive|glacier deep)[^0-9\\n]{0,20}([\\d,]+(?:\\.\\d+)?)\\s*TB"], "def": 0, "min": 0}, "put_requests_millions": {"label": "PUT requests (millions/mo)", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*million\\s*(?:PUT|put)"], "def": 0, "min": 0}, "get_requests_millions": {"label": "GET requests (millions/mo)", "p": ["([\\d,]+(?:\\.\\d+)?\\s*[kKmMbB]?)\\s*million\\s*(?:GET|get)"], "def": 0, "min": 0}, "standard_gb": {"label": "Standard GB", "p": ["([\\d,]+(?:\\.\\d+)?)\\s*GB\\s*standard(?!-?\\s*ia)"], "def": 0, "min": 0}, "infrequent_gb": {"label": "Standard-IA GB", "p": ["([\\d,]+(?:\\.\\d+)?)\\s*GB\\s*(?:infrequent|IA\\b)"], "def": 0, "min": 0}, "glacier_gb": {"label": "Glacier GB", "p": ["([\\d,]+(?:\\.\\d+)?)\\s*GB\\s*glacier(?!\\s*deep)"], "def": 0, "min": 0}, "deep_archive_gb": {"label": "Deep Archive GB", "p": ["([\\d,]+(?:\\.\\d+)?)\\s*GB\\s*deep"], "def": 0, "min": 0}, "standard_rate_per_gb": {"label": "Standard $/GB", "p": [], "def": 0.023, "min": 0}, "infrequent_rate_per_gb": {"label": "Standard-IA $/GB", "p": [], "def": 0.0125, "min": 0}, "glacier_rate_per_gb": {"label": "Glacier $/GB", "p": [], "def": 0.004, "min": 0}, "deep_archive_rate_per_gb": {"label": "Deep Archive $/GB", "p": [], "def": 0.00099, "min": 0}};
  Object.keys(F).forEach(function(k){F[k].p=F[k].p.map(function(s){return new RegExp(s,"i");});});
  var r=__parse(inp,F,"standard_tb=50\ninfrequent_tb=100\nglacier_tb=200\ndeep_archive_tb=500"),v=r.v,L=r.head.slice();
v.standard_tb+=v.standard_gb/1024;v.infrequent_tb+=v.infrequent_gb/1024;v.glacier_tb+=v.glacier_gb/1024;v.deep_archive_tb+=v.deep_archive_gb/1024;
L.push("Assumption: 1 TB = 1024 GB for the $/GB rates (binary); decimal-TB billing differs by ~2.4%. Rates editable via standard_rate_per_gb= etc.");
var classes=[["Standard",v.standard_tb,v.standard_rate_per_gb],["Standard-IA",v.infrequent_tb,v.infrequent_rate_per_gb],["Glacier Flexible",v.glacier_tb,v.glacier_rate_per_gb],["Deep Archive",v.deep_archive_tb,v.deep_archive_rate_per_gb]],total=0,any=false;
classes.forEach(function(c){if(c[1]>0){any=true;var cost=c[1]*1024*c[2];total+=cost;L.push(c[0]+": "+c[1]+" TB x $"+c[2]+"/GB = "+__money(cost)+"/month");}});
if(!any)throw new Error("Give at least one storage class, e.g. standard_tb=50");
var req=v.put_requests_millions*5+v.get_requests_millions*0.4;
if(req>0){total+=req;L.push("Requests: "+__money(req)+"/month (PUT $5/M, GET $0.40/M assumptions)");}
L.push("Total: "+__money(total)+"/month","Note: IA/Glacier have minimum storage durations and retrieval fees; small objects (<128KB) bill minimums in IA/Glacier classes.");
  return L.join("\n");
 }});
