/* Stackpile tool: csv-dedupe (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("csv-dedupe",{id:"csv-dedupe",cat:"Data & Formats",name:"CSV Dedupe & Clean",desc:"Trim whitespace, drop exact duplicate rows and empty rows from a CSV — clean a file before it ever reaches the warehouse.",
 sample:"id,name\n1, Asha \n1,Asha\n2,Ravi\n\n2,Ravi",
 run:function(inp){
   var rows=parseCSV(inp); if(!rows.length)return "";
   var seen={},out=[];
   rows.forEach(function(r,i){
     var clean=r.map(function(c){return String(c).trim();});
     if(i>0&&clean.every(function(c){return c==="";}))return;
     var key=clean.join("\u0001");
     if(i>0&&seen[key])return;
     seen[key]=1; out.push(clean.map(csvEscape).join(","));
   });
   return out.join("\n")+"\n\n-- kept "+(out.length-1)+" data row(s) of "+(rows.length-1);
 }});
