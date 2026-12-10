/* Stackpile tool: sql-dedupe (SQL & Databases). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("sql-dedupe",{id:"sql-dedupe",cat:"SQL & Databases",name:"SQL Dedupe Query (ROW_NUMBER)",desc:"Generate a dedupe query that keeps the latest row per key — paste table, key and order column.",
 sample:"orders | order_id | updated_at",
 run:function(inp){
   var p=inp.split("|").map(function(x){return x.trim();});
   if(p.length<3)throw new Error("Use: table | key_column | order_by_column");
   return "SELECT *\nFROM "+p[0]+"\nQUALIFY ROW_NUMBER() OVER (\n  PARTITION BY "+p[1]+"\n  ORDER BY "+p[2]+" DESC\n) = 1;\n\n-- Snowflake / BigQuery / DuckDB support QUALIFY.\n-- Elsewhere, wrap it: SELECT * FROM (SELECT *, ROW_NUMBER() OVER (...) rn FROM t) WHERE rn = 1";
 }});
