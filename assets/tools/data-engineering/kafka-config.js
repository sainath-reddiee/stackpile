/* Stackpile tool: kafka-config (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("kafka-config",{id:"kafka-config",cat:"Data Engineering",name:"Kafka / Debezium CDC Config",desc:"Generate a Debezium Postgres CDC connector JSON for Kafka Connect — snapshot, WAL decoding and table include list filled in.",
 sample:"orders_db | public.orders, public.customers | orders_cdc",
 run:function(inp){
   var p=inp.split("|").map(function(x){return x.trim();});
   if(p.length<3)throw new Error("Use: database | schema.tables (comma list) | topic_prefix");
   var cfg={"name":"debezium-"+p[0],"config":{"connector.class":"io.debezium.connector.postgresql.PostgresConnector","database.hostname":"${DB_HOST}","database.dbname":p[0],"topic.prefix":p[2],"table.include.list":p[1].replace(/\s+/g,""),"plugin.name":"pgoutput","slot.name":"debezium_slot","publication.autocreate.mode":"filtered","snapshot.mode":"initial","decimal.handling.mode":"double","tombstones.on.delete":false}};
   return JSON.stringify(cfg,null,2)+"\n\n-- Requires: wal_level = logical on Postgres, and a replication slot per connector.";
 }});
