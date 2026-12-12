/* Stackpile tool: iceberg-table (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("iceberg-table",{id:"iceberg-table",cat:"Data Engineering",name:"Iceberg / Lakehouse DDL",desc:"Generate an Apache Iceberg CREATE TABLE with partitioning in Spark SQL syntax (USING iceberg, days() transform) — from “table: col type, …”. Snowflake managed Iceberg tables use different DDL (CATALOG / EXTERNAL_VOLUME), so treat this output as Spark.",
 sample:"gold_orders: order_id bigint, customer_id bigint, total decimal(10,2), placed_on date",
 run:function(inp){
   var m=inp.trim().match(/^([^:]+):\s*(.+)$/); if(!m)throw new Error("Use: table_name: col1 type, col2 type");
   var cols=[];{var depth=0,cur="";for(var i=0;i<m[2].length;i++){var ch=m[2][i];if(ch==="(")depth++;else if(ch===")")depth--;if(ch===","&&depth===0){cols.push(cur.trim());cur="";}else cur+=ch;}if(cur.trim())cols.push(cur.trim());}
   var dateCol=cols.filter(function(c){return /\b(date|timestamp)\b/i.test(c);})[0];
   var part=dateCol?dateCol.split(/\s+/)[0]:"";
   return "CREATE TABLE lake.analytics."+m[1].trim()+" (\n    "+cols.join(",\n    ")+"\n) USING iceberg"+(part?"\nPARTITIONED BY (days("+part+"))":"")+"\nTBLPROPERTIES ('format-version' = '2', 'write.parquet.compression-codec' = 'zstd');";
 }});
