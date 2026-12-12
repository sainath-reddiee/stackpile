/* Stackpile tool: dq-sql-gen (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("dq-sql-gen",{id:"dq-sql-gen",cat:"Data Engineering",name:"Data Quality SQL Generator",desc:"Generate a runnable SQL data-quality check suite for a table — not-null, uniqueness, non-negative amounts and freshness — as one UNION ALL query that returns failure counts.",
 sample:"order_id\ncustomer_id\nemail\ntotal\ncreated_at",
 extras:'<label class="f" for="dqTable">Table</label><input type="text" id="dqTable" value="orders">',
 run:function(inp){
   var t=(($("dqTable")&&$("dqTable").value.trim())||"my_table");
   if(!/^[A-Za-z_][\w.]*$/.test(t))throw new Error("Table name '"+t+"' is not a plain identifier.");
   var cols=inp.split("\n").map(function(c){return c.trim();}).filter(Boolean);
   cols.forEach(function(c){if(!/^[A-Za-z_][\w]*$/.test(c))throw new Error("Column '"+c+"' is not a plain identifier — one real column name per line.");});
   cols=cols.filter(function(c,i){return cols.indexOf(c)===i;});
   if(!cols.length)throw new Error("Add one column per line.");
   var checks=[];
   cols.forEach(function(col){
     checks.push({n:"not_null_"+col,s:"SELECT COUNT(*) FROM "+t+" WHERE "+col+" IS NULL"});
     if(col==="id"||/_id$/.test(col))checks.push({n:"unique_"+col,s:"SELECT COUNT(*) FROM (SELECT "+col+" FROM "+t+" GROUP BY "+col+" HAVING COUNT(*) > 1) d"});
     if(/(^|_)(total|amount|price|cost|revenue|balance|qty|quantity)(_|$)/.test(col))checks.push({n:"non_negative_"+col,s:"SELECT COUNT(*) FROM "+t+" WHERE "+col+" < 0"});
     if(/(^|_)(created_at|updated_at|loaded_at|event_ts|placed_on|event_date)(_|$)|(_at|_ts|_date|_on)$/.test(col))checks.push({n:"freshness_"+col,s:"SELECT CASE WHEN MAX("+col+") < DATEADD(hour, -26, CURRENT_TIMESTAMP()) THEN 1 ELSE 0 END FROM "+t});
   });
   var out=["-- Data-quality checks for "+t+" — every row returns a failure count; 0 = pass","WITH checks AS ("];
   out.push(checks.map(function(c,i){return "  SELECT '"+c.n+"' AS check_name, ("+c.s+") AS failures"+(i<checks.length-1?" UNION ALL":"");}).join("\n"));
   out.push(")","SELECT check_name, failures,","  CASE WHEN failures = 0 THEN 'PASS' ELSE 'FAIL' END AS status","FROM checks","ORDER BY failures DESC;","","-- Freshness check uses DATEADD (Snowflake / SQL Server). Postgres: MAX(col) < now() - interval '26 hours'; BigQuery: MAX(col) < timestamp_sub(current_timestamp(), interval 26 hour).","-- Wire this into Soda / dbt tests / Great Expectations for scheduling and alerting; this SQL is the portable core every framework ends up running.");
   return out.join("\n");
 }});
