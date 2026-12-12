/* Stackpile tool: sql-dedupe (SQL & Databases). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("sql-dedupe",{id:"sql-dedupe",cat:"SQL & Databases",name:"SQL Dedupe Query (ROW_NUMBER)",desc:"Generate a dedupe query that keeps the latest row per key — paste table, key and order column.",
 sample:"orders | order_id | updated_at",
 run:function(inp){
   var p=inp.split("|").map(function(x){return x.trim();});
   if(p.length<3)throw new Error("Use: table | key_column | order_by_column");
   if(!/^[A-Za-z_][\w.]*$/.test(p[0]))throw new Error("Table '"+p[0]+"' is not a plain identifier.");
   var keys=p[1].split(",").map(function(c){return c.trim();}).filter(Boolean);
   keys.forEach(function(c){if(!/^[A-Za-z_][\w]*$/.test(c))throw new Error("Key column '"+c+"' is not a plain identifier.");});
   var ord=p[2].replace(/\s+(desc|asc)$/i,"");
   if(!/^[A-Za-z_][\w]*$/.test(ord))throw new Error("Order column '"+p[2]+"' must be one plain column name (direction is added for you).");
   p[1]=keys.join(", ");p[2]=ord;
   return "SELECT *\nFROM "+p[0]+"\nQUALIFY ROW_NUMBER() OVER (\n  PARTITION BY "+p[1]+"\n  ORDER BY "+p[2]+" DESC\n) = 1;\n\n-- Snowflake / BigQuery / DuckDB support QUALIFY.\n-- Elsewhere, wrap it: SELECT * FROM (SELECT *, ROW_NUMBER() OVER (...) rn FROM t) WHERE rn = 1";
 }});
