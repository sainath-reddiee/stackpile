/* Stackpile tool: csv-multiline (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("csv-multiline",{id:"csv-multiline",cat:"Data & Formats",name:"CSV → Multiline Records",desc:"Expand CSV into readable multiline records — one block per row, 'Header: value' per line — for pasting a row into a ticket, an email or a review doc without the comma soup. The reverse direction of the multiline listings other CSV tools produce.",
 sample:"id,name,role\n1,Asha,Data Engineer\n2,Ravi,Architect",
 run:function(inp){
   var rows=parseCSV(inp);
   if(rows.length<2)throw new Error("CSV needs a header row plus at least one data row.");
   var head=rows[0];
   var out=[];
   for(var i=1;i<rows.length;i++){
     out.push("— Record "+i+" —");
     head.forEach(function(h,j){out.push(h+": "+(rows[i][j]===undefined?"":rows[i][j]));});
     out.push("");
   }
   return out.join("\n").trim();
 }});
