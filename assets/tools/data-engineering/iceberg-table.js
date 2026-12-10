/* Stackpile tool: iceberg-table (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("iceberg-table",{id:"iceberg-table",cat:"Data Engineering",name:"Iceberg / Lakehouse DDL",desc:"Generate an Apache Iceberg CREATE TABLE with partitioning for Spark / Snowflake — from “table: col type, …”.",
 sample:"gold_orders: order_id bigint, customer_id bigint, total decimal(10,2), placed_on date",
 run:function(inp){
   var m=inp.trim().match(/^([^:]+):\s*(.+)$/); if(!m)throw new Error("Use: table_name: col1 type, col2 type");
   var cols=m[2].split(",").map(function(c){return c.trim();});
   var dateCol=cols.filter(function(c){/date|timestamp/i.test(c);})[0];
   var part=dateCol?dateCol.split(/\s+/)[0]:"";
   return "CREATE TABLE lake.analytics."+m[1].trim()+" (\n    "+cols.join(",\n    ")+"\n) USING iceberg"+(part?"\nPARTITIONED BY (days("+part+"))":"")+"\nTBLPROPERTIES ('format-version' = '2', 'write.parquet.compression-codec' = 'zstd');";
 }});
