/* Stackpile tool: csv-sql (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("csv-sql",{id:"csv-sql",cat:"Data & Formats",name:"CSV → SQL INSERT",desc:"Generate INSERT statements from CSV — handy for seed data, fixtures and quick warehouse loads.",
 sample:"id,name,monthly_credits\n1,COMPUTE_WH,1200\n2,ETL_WH,860",
 extras:'<label class="f" for="optTable">Table name</label><input type="text" id="optTable" value="my_table">',
 run:function(inp){
   var info=parseCSVInfo(inp),rows=info.rows; if(rows.length<2) throw new Error("CSV needs a header row plus at least one data row.");
   var table=($("optTable")&&$("optTable").value.trim())||"my_table";
   if(!/^[A-Za-z_][\w.]*$/.test(table))throw new Error("Table name '"+table+"' is not a plain identifier.");
   function qi(h){return '"'+String(h).replace(/"/g,'""')+'"';}
   var head=rows[0],lines=[];
   for(var i=1;i<rows.length;i++){ lines.push("INSERT INTO "+table+" ("+head.map(qi).join(", ")+") VALUES ("+head.map(function(h,j){return sqlStr(rows[i][j]);}).join(", ")+");"); }
   var out=lines.join("\n");
   out+="\n\n-- Empty fields become NULL; leading-zero codes like 007 stay quoted strings, not numbers.";
   info.warnings.forEach(function(w){out+="\n-- ⚠ "+w;});
   return out;
 }});
