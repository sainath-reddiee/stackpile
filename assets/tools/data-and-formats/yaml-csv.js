/* Stackpile tool: yaml-csv (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("yaml-csv",{id:"yaml-csv",cat:"Data & Formats",name:"YAML → CSV",desc:"Convert a YAML list of records into CSV — the shape warehouse seed files and config exports actually ship in. A single map becomes a one-row CSV; anything else is reported, not mangled.",
 sample:"- id: 1\n  name: Asha\n  role: Data Engineer\n- id: 2\n  name: Ravi\n  role: Architect",
 run:function(inp){
   var obj=SPX.parseYAML(inp);
   var rows=Array.isArray(obj)?obj:(obj&&typeof obj==="object"?[obj]:null);
   if(!rows)throw new Error("The YAML needs to be a list of records (or one map).");
   if(!rows.length)return "";
   if(rows.some(function(r){return !r||typeof r!=="object"||Array.isArray(r);}))throw new Error("Every item in the list needs to be a map of fields.");
   var keys=[];
   rows.forEach(function(r){Object.keys(r).forEach(function(k){if(keys.indexOf(k)<0)keys.push(k);});});
   var lines=[keys.map(csvEscape).join(",")];
   rows.forEach(function(r){
     lines.push(keys.map(function(k){
       var v=r[k];
       if(v&&typeof v==="object")v=JSON.stringify(v);
       return csvEscape(v===null||v===undefined?"":String(v));
     }).join(","));
   });
   return lines.join("\n");
 }});
