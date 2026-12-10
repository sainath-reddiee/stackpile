/* Stackpile tool: csv-json (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("csv-json",{id:"csv-json",cat:"Data & Formats",name:"CSV → JSON",desc:"Convert CSV (first row = header) into a JSON array. Quoted fields and embedded commas are handled.",
 sample:"id,name,role\n1,Asha,Data Engineer\n2,Ravi,Architect",
 run:function(inp){
   var rows=parseCSV(inp); if(rows.length<2) return "[]";
   var head=rows[0],out=[];
   for(var i=1;i<rows.length;i++){ var o={}; head.forEach(function(h,j){ o[h]=rows[i][j]===undefined?"":rows[i][j]; }); out.push(o); }
   return JSON.stringify(out,null,2);
 }});
