/* Stackpile tool: json-csv (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("json-csv",{id:"json-csv",cat:"Data & Formats",name:"JSON → CSV",desc:"Turn a JSON array of objects into CSV. Nested values are stringified; the header is the union of all keys.",
 sample:'[{"id":1,"name":"Asha","role":"Data Engineer"},{"id":2,"name":"Ravi","role":"Architect","team":"Platform"}]',
 run:function(inp){
   var data=JSON.parse(inp); if(!Array.isArray(data)) data=[data];
   if(!data.length) return "";
   var keys=[]; data.forEach(function(r){ if(r&&typeof r==="object") Object.keys(r).forEach(function(k){ if(keys.indexOf(k)<0)keys.push(k); }); });
   var lines=[keys.map(csvEscape).join(",")];
   data.forEach(function(r){ lines.push(keys.map(function(k){ var v=r?r[k]:""; if(v&&typeof v==="object")v=JSON.stringify(v); return csvEscape(v); }).join(",")); });
   return lines.join("\n");
 }});
