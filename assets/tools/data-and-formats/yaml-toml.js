/* Stackpile tool: yaml-toml (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("yaml-toml",{id:"yaml-toml",cat:"Data & Formats",name:"YAML → TOML",desc:"Convert simple YAML (maps, nested maps, scalars, inline lists) to TOML — for moving configs between the dbt/Airflow world and the Rust/Python tooling world.",
 sample:"name: nightly_etl\nretries: 2\ntags: [etl, nightly]\nowner:\n  team: data\n  active: true",
 run:function(inp){
   var root={},stack=[[-1,root]];
   function coerce(v){if(/^-?\d+$/.test(v))return parseInt(v,10);if(/^-?\d*\.\d+$/.test(v))return parseFloat(v);if(v==="true")return true;if(v==="false")return false;return v;}
   inp.split("\n").forEach(function(line){
     if(!line.trim()||line.trim().indexOf("#")===0)return;
     var indent=line.match(/^\s*/)[0].length,txt=line.trim();
     while(stack.length&&stack[stack.length-1][0]>=indent)stack.pop();
     var parent=stack[stack.length-1][1];
     var m=txt.match(/^([^:]+):\s*(.*)$/);if(!m)return;
     var key=m[1].trim(),val=m[2].trim();
     if(val===""){var child={};parent[key]=child;stack.push([indent,child]);}
     else if(val.charAt(0)==="["&&val.charAt(val.length-1)==="]"){parent[key]=val.slice(1,-1).split(",").map(function(x){return coerce(x.trim().replace(/^["']|["']$/g,""));}).filter(function(x){return x!=="";});}
     else parent[key]=coerce(val.replace(/^["']|["']$/g,""));
   });
   function tv(v){if(typeof v==="string")return JSON.stringify(v);if(Array.isArray(v))return "["+v.map(tv).join(", ")+"]";return String(v);}
   function emit(obj,prefix,out){
     Object.keys(obj).forEach(function(k){var v=obj[k];if(!(v&&typeof v==="object"&&!Array.isArray(v)))out.push(k+" = "+tv(v));});
     Object.keys(obj).forEach(function(k){var v=obj[k];if(v&&typeof v==="object"&&!Array.isArray(v)){out.push("","["+(prefix?prefix+".":"")+k+"]");emit(v,(prefix?prefix+".":"")+k,out);}});
     return out;
   }
   return emit(root,"",[]).join("\n")+"\n\n-- simple YAML only (maps + scalars + inline lists), the same subset as YAML → JSON";
 }});
