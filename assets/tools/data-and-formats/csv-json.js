/* Stackpile tool: csv-json (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("csv-json",{id:"csv-json",cat:"Data & Formats",name:"CSV → JSON",desc:"Convert CSV (first row = header) into a JSON array. Quoted fields and embedded commas are handled.",
 sample:"id,name,role\n1,Asha,Data Engineer\n2,Ravi,Architect",
 run:function(inp){
   if(!inp.trim())throw new Error("Paste CSV first — a header row plus data rows.");
   var info=parseCSVInfo(inp),rows=info.rows; if(rows.length<2) throw new Error("CSV needs a header row plus at least one data row.");
   var head=rows[0],out=[];
   for(var i=1;i<rows.length;i++){ var o={}; head.forEach(function(h,j){ o[h]=rows[i][j]===undefined?"":rows[i][j]; }); out.push(o); }
   var res=JSON.stringify(out,null,2);
   if(info.warnings.length)res+="\n\n-- ⚠ "+info.warnings.join("\n-- ⚠ ")+"\n-- (Remove these comment lines before parsing the JSON.)";
   return res;
 }});
