/* Stackpile tool: snowflake-merge (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("snowflake-merge",{id:"snowflake-merge",cat:"Data Engineering",name:"Snowflake MERGE Generator",desc:"Generate an idempotent Snowflake MERGE (upsert) from a staging table — the pattern that stops duplicate loads for good.",
 sample:"orders | stg_orders | order_id | order_id, customer_id, total, placed_on",
 run:function(inp){
   var p=inp.split("|").map(function(x){return x.trim();});
   if(p.length<4)throw new Error("Use: target | staging | key | col1, col2, col3");
   var cols=p[3].split(",").map(function(c){return c.trim();});
   var upd=cols.filter(function(c){return c!==p[2];}).map(function(c){return "t."+c+" = s."+c;}).join(", ");
   return "MERGE INTO "+p[0]+" t\nUSING "+p[1]+" s ON t."+p[2]+" = s."+p[2]+"\nWHEN MATCHED THEN UPDATE SET "+upd+"\nWHEN NOT MATCHED THEN INSERT ("+cols.join(", ")+") VALUES ("+cols.map(function(c){return "s."+c;}).join(", ")+");";
 }});
