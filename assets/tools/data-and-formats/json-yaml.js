/* Stackpile tool: json-yaml (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("json-yaml",{id:"json-yaml",cat:"Data & Formats",name:"JSON → YAML",desc:"Convert JSON to clean YAML for dbt schema files, Airflow configs and Kubernetes manifests.",
 sample:'{"name":"nightly_etl","schedule":"0 2 * * *","tasks":["extract","transform","load"],"retries":2}',
 run:function(inp){
   var obj=JSON.parse(inp);
   function y(v,ind){ var pad=new Array(ind+1).join("  ");
     if(Array.isArray(v)){ if(!v.length)return "[]"; return v.map(function(x){ if(x&&typeof x==="object")return "\n"+pad+"- "+y(x,ind+1).replace(/^\s+/,""); return "\n"+pad+"- "+y(x,0); }).join(""); }
     if(v&&typeof v==="object"){ var ks=Object.keys(v); if(!ks.length)return "{}"; return ks.map(function(k){ var val=v[k]; if(val&&typeof val==="object")return "\n"+pad+k+":"+y(val,ind+1); return "\n"+pad+k+": "+y(val,0); }).join(""); }
     if(typeof v==="string"){
       var ambiguous=v===""||/^(true|false|null|yes|no|on|off|y|n|~)$/i.test(v)||/^-?(\d+|\d*\.\d+|\d+\.\d*|\.\d+)([eE][+-]?\d+)?$/.test(v)||/^-?\.(inf|nan)$/i.test(v)||/^0[xX][0-9a-fA-F]+$/.test(v)||/^\d{4}-\d{2}-\d{2}/.test(v)||/[:#\n\r\t]/.test(v)||/^[-?:,\[\]{}#&*!|>'"%@`]/.test(v)||/\s$/.test(v)||/^\s/.test(v)||v.indexOf(": ")>=0||v.indexOf(" #")>=0;
       return ambiguous?JSON.stringify(v):v;
     }
     return String(v); }
   return y(obj,0).replace(/^\n+/,"");
 }});
