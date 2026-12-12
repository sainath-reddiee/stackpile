/* Stackpile tool: json-csv (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("json-csv",{id:"json-csv",cat:"Data & Formats",name:"JSON → CSV",desc:"Turn a JSON array of objects into CSV. Nested values are stringified; the header is the union of all keys.",
 sample:'[{"id":1,"name":"Asha","role":"Data Engineer"},{"id":2,"name":"Ravi","role":"Architect","team":"Platform"}]',
 run:function(inp){
   var data;try{data=JSON.parse(inp);}catch(e){throw new Error("Input must be valid JSON: "+e.message);}
   if(!Array.isArray(data)) data=[data];
   if(!data.length) throw new Error("Empty array — there are no rows to write.");
   var warn=typeof bigIntWarn==="function"?bigIntWarn(inp):"";
   var hasObject=data.some(function(r){return r&&typeof r==="object"&&!Array.isArray(r);});
   if(!hasObject){
     var lines=["value"];
     data.forEach(function(v){lines.push(csvEscape(v&&typeof v==="object"?JSON.stringify(v):v));});
     return lines.join("\n")+(warn?"\n\n"+warn:"");
   }
   var keys=[]; data.forEach(function(r){ if(r&&typeof r==="object"&&!Array.isArray(r)) Object.keys(r).forEach(function(k){ if(keys.indexOf(k)<0)keys.push(k); }); });
   var lines=[keys.map(csvEscape).join(",")],sawNull=false;
   data.forEach(function(r){
     if(!r||typeof r!=="object"||Array.isArray(r)){lines.push(keys.map(function(k,i){return i===0?csvEscape(r==null?"":JSON.stringify(r)):"";}).join(","));return;}
     lines.push(keys.map(function(k){ var v=r[k]; if(v===null)sawNull=true; if(v&&typeof v==="object")v=JSON.stringify(v); return csvEscape(v); }).join(","));
   });
   var out=lines.join("\n");
   if(sawNull)out+="\n\n-- Note: JSON null and empty string both write as an empty CSV field — CSV cannot tell them apart on re-import.";
   if(warn)out+="\n\n"+warn;
   return out;
 }});
