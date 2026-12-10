/* Stackpile tool: html-table-data (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("html-table-data",{id:"html-table-data",cat:"Developer",name:"HTML Table → Data (CSV · JSON · TSV · Markdown)",desc:"Paste an HTML page or fragment and pull its first table out as data: CSV, JSON (array of objects keyed by the header row), TSV or a Markdown table. The mirror of the CSV → HTML Table tool — handy for rescuing numbers out of report emails and admin pages.",
 sample:"<table><tr><th>Name</th><th>Credits</th></tr><tr><td>COMPUTE_WH</td><td>1200</td></tr><tr><td>ETL_WH</td><td>860</td></tr></table>",
 extras:'<label class="f" for="htOut">Output format</label><select id="htOut"><option value="csv">CSV</option><option value="json">JSON</option><option value="tsv">TSV</option><option value="md">Markdown table</option></select>',
 run:function(inp){
   var doc=new DOMParser().parseFromString(inp,"text/html");
   var table=doc.querySelector("table");
   if(!table)throw new Error("No <table> found in that HTML.");
   var rows=[];
   table.querySelectorAll("tr").forEach(function(tr){
     var cells=[];
     tr.querySelectorAll("th,td").forEach(function(td){cells.push(td.textContent.replace(/\s+/g," ").trim());});
     if(cells.length)rows.push(cells);
   });
   if(!rows.length)throw new Error("The table has no rows with cells.");
   var fmt=($("htOut")&&$("htOut").value)||"csv";
   if(fmt==="json"){
     var head=rows[0],objs=rows.slice(1).map(function(r){var o={};head.forEach(function(h,j){o[h]=r[j]===undefined?"":r[j];});return o;});
     return JSON.stringify(objs,null,2);
   }
   if(fmt==="tsv")return rows.map(function(r){return r.join("\t");}).join("\n");
   if(fmt==="md"){
     var w=Math.max.apply(null,rows.map(function(r){return r.length;}));
     var norm=rows.map(function(r){while(r.length<w)r.push("");return r;});
     var lines=["| "+norm[0].join(" | ")+" |","| "+norm[0].map(function(){return "---";}).join(" | ")+" |"];
     norm.slice(1).forEach(function(r){lines.push("| "+r.join(" | ")+" |");});
     return lines.join("\n");
   }
   return rows.map(function(r){return r.map(csvEscape).join(",");}).join("\n");
 }});
