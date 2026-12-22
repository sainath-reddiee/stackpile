/* Stackpile tool: kafka-config (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("kafka-config",{id:"kafka-config",cat:"Data Engineering",name:"Kafka / Debezium CDC Config",desc:"Generate a Debezium Postgres CDC connector JSON for Kafka Connect — snapshot, WAL decoding and table include list filled in.",
 sample:"orders_db | public.orders, public.customers | orders_cdc",
 run:function(inp){
   var p=String(inp==null?"":inp).split("|").map(function(x){return x.trim();});
   if(p.length<3||p.length>4)throw new Error("Use: database | schema.tables (comma list) | topic_prefix [| options] — options like snapshot=never, decimal=string, tombstones=true, slot=my_slot");
   var db=p[0],prefix=p[2];
   if(!db)throw new Error("Database name is empty — a connector with an empty database.dbname will not deploy.");
   if(!/^[A-Za-z0-9_][A-Za-z0-9_.-]*$/.test(db))throw new Error("Database name '"+db+"' is not a valid Postgres database name (letters, digits, _ . - only).");
   if(!prefix)throw new Error("Topic prefix is empty — Debezium needs topic.prefix to name the CDC topics.");
   if(prefix==="."||prefix===".."||!/^[A-Za-z0-9._-]+$/.test(prefix))throw new Error("Topic prefix '"+prefix+"' is invalid: Kafka topic names allow letters, digits, . _ - only (and not '.' or '..').");
   var rawTables=p[1].split(",").map(function(x){return x.trim();}).filter(Boolean);
   if(!rawTables.length)throw new Error("Table list is empty — give at least one schema.table to capture.");
   var ident=/^(?:"(?:[^"]|"")+"|[A-Za-z_][A-Za-z0-9_$]*)$/;
   var seen={},tables=[];
   rawTables.forEach(function(t){
     var parts=[],cur="",q=false;
     for(var i=0;i<t.length;i++){var ch=t[i];if(ch==='"')q=!q;if(ch==="."&&!q){parts.push(cur);cur="";}else cur+=ch;}
     parts.push(cur);
     if(q||parts.length!==2||!ident.test(parts[0].trim())||!ident.test(parts[1].trim()))
       throw new Error("Table '"+t+"' is not schema.table with valid identifiers (quote names with spaces/capitals, e.g. sales.\"Order Items\").");
     var norm=parts[0].trim()+"."+parts[1].trim();
     if(!seen[norm]){seen[norm]=1;tables.push(norm);}
   });
   var opts={snapshot:"initial",decimal:"double",tombstones:"false",slot:"debezium_slot",publication:"filtered",host:"${DB_HOST}",port:"5432",user:"${DB_USER}"};
   if(p[3]){
     p[3].split(",").forEach(function(kv){
       var m=kv.trim().match(/^([a-z]+)\s*=\s*(.+)$/);
       if(!m)throw new Error("Option '"+kv.trim()+"' is not key=value. Known: snapshot, decimal, tombstones, slot, publication, host, port, user.");
       if(!(m[1] in opts))throw new Error("Unknown option '"+m[1]+"'. Known: snapshot, decimal, tombstones, slot, publication, host, port, user.");
       opts[m[1]]=m[2].trim();
     });
   }
   var snaps=["initial","initial_only","never","always","no_data","when_needed"];
   if(snaps.indexOf(opts.snapshot)<0)throw new Error("snapshot must be one of "+snaps.join(", ")+" (got '"+opts.snapshot+"').");
   if(["double","string","precise"].indexOf(opts.decimal)<0)throw new Error("decimal must be double, string or precise (got '"+opts.decimal+"') — double loses precision on money columns; string/precise keep it exact.");
   if(["true","false"].indexOf(opts.tombstones)<0)throw new Error("tombstones must be true or false (got '"+opts.tombstones+"').");
   if(!/^[a-z0-9_]{1,63}$/.test(opts.slot))throw new Error("slot name '"+opts.slot+"' is invalid: Postgres replication slot names are lowercase letters, digits and _ (max 63).");
   if(["filtered","all_tables","disabled"].indexOf(opts.publication)<0)throw new Error("publication must be filtered, all_tables or disabled (got '"+opts.publication+"').");
   var port=Number(opts.port);
   if(!Number.isInteger(port)||port<1||port>65535)throw new Error("port must be an integer 1-65535 (got '"+opts.port+"').");
   var cfg={"name":"debezium-"+db,"config":{
     "connector.class":"io.debezium.connector.postgresql.PostgresConnector",
     "database.hostname":opts.host,"database.port":String(port),
     "database.user":opts.user,"database.password":"${DB_PASSWORD}",
     "database.dbname":db,"topic.prefix":prefix,
     "table.include.list":tables.join(","),
     "plugin.name":"pgoutput","slot.name":opts.slot,
     "publication.autocreate.mode":opts.publication,
     "snapshot.mode":opts.snapshot,"decimal.handling.mode":opts.decimal,
     "tombstones.on.delete":opts.tombstones==="true",
     "heartbeat.interval.ms":"10000",
     "key.converter":"org.apache.kafka.connect.json.JsonConverter",
     "key.converter.schemas.enable":false,
     "value.converter":"org.apache.kafka.connect.json.JsonConverter",
     "value.converter.schemas.enable":false}};
   return JSON.stringify(cfg,null,2);
 }});
