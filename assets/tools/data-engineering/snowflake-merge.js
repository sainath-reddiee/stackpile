/* Stackpile tool: snowflake-merge (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("snowflake-merge",{id:"snowflake-merge",cat:"Data Engineering",name:"Snowflake MERGE Generator",desc:"Generate an idempotent Snowflake MERGE (upsert) from a staging table — the pattern that stops duplicate loads for good.",
 sample:"orders | stg_orders | order_id | order_id, customer_id, total, placed_on",
 run:function(inp){
   var p=inp.split("|").map(function(x){return x.trim();});
   if(p.length<4)throw new Error("Use: target | staging | key | col1, col2, col3");
   var keys=p[2].split(",").map(function(c){return c.trim();}).filter(Boolean);
   var cols=[];p[3].split(",").forEach(function(c){c=c.trim();if(c&&cols.indexOf(c)<0)cols.push(c);});
   if(!keys.length)throw new Error("Give at least one key column (comma-separated for a composite key).");
   var missing=keys.filter(function(k){return cols.indexOf(k)<0;});
   if(missing.length)throw new Error("Key column(s) "+missing.join(", ")+" are not in the column list — the INSERT branch would write NULL keys. Add them to the list.");
   var updCols=cols.filter(function(c){return keys.indexOf(c)<0;});
   if(!updCols.length)throw new Error("The column list holds only key columns, so there is nothing to UPDATE on a match. Add at least one non-key column.");
   var on=keys.map(function(k){return "t."+k+" = s."+k;}).join(" AND ");
   var upd=updCols.map(function(c){return "t."+c+" = s."+c;}).join(", ");
   return "MERGE INTO "+p[0]+" t\nUSING "+p[1]+" s ON "+on+"\nWHEN MATCHED THEN UPDATE SET "+upd+"\nWHEN NOT MATCHED THEN INSERT ("+cols.join(", ")+") VALUES ("+cols.map(function(c){return "s."+c;}).join(", ")+");";
 }});
