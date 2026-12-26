/* Stackpile tool: kafka-config (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("kafka-config",{id:"kafka-config",cat:"Data Engineering",name:"Kafka / Debezium CDC Config",desc:"Generate a Debezium Postgres CDC connector JSON for Kafka Connect — snapshot, WAL decoding and table include list filled in.",
 sample:"orders_db | public.orders, public.customers | orders_cdc",
 extras:'<p class="hint">Options segment: snapshot=, decimal=string|precise|double, converter=avro|jsonschema|json, registry=https://…, unwrap=true, tombstones=, slot=, publication=, heartbeat=10000, host=, port=, user=</p>',
 run:function(inp){
   var rawInp=String(inp==null?"":inp),detected=null;
   if(/\b(mysql|sql ?server|mongo(?:db)?)\b/i.test(rawInp)&&rawInp.indexOf("|")<0)
     throw new Error("This generator emits a PostgreSQL Debezium connector only — for MySQL/SQL Server/MongoDB use the CDC / Debezium Connector Generator tool instead of silently getting a Postgres config.");
   var p=rawInp.split("|").map(function(x){return x.trim();});
   if((p.length<3||p.length>4)&&rawInp.indexOf("|")<0){
     var kv={},isKv=false;
     rawInp.split(/\n/).forEach(function(l){var m=l.match(/^\s*([A-Za-z_]+)\s*=\s*(.+)$/);if(m){kv[m[1].toLowerCase()]=m[2].trim();isKv=true;}});
     var jm=rawInp.match(/(?:jdbc:)?postgres(?:ql)?:\/\/(?:[^@/\s]+@)?([^:\/\s]+)(?::(\d+))?(?:\/([A-Za-z0-9_.-]+))?/i);
     var tablesM=rawInp.match(/tables?\s*[:=]?\s*([A-Za-z0-9_.$", ]+?)(?:\n|$|\bhost\b|\bprefix\b|\bavro\b)/i);
     var tableList=(kv.tables||kv.table||(tablesM?tablesM[1]:"")).replace(/\band\b/g,",").split(",").map(function(x){return x.trim().replace(/\.$/,"");}).filter(function(x){return /^[A-Za-z0-9_.$"]+$/.test(x)&&x.indexOf(".")>0;});
     if(!tableList.length)tableList=(rawInp.match(/\b[A-Za-z_][A-Za-z0-9_$]*\.[A-Za-z_][A-Za-z0-9_$]*\b/g)||[]).filter(function(t){return !/^(db\.internal|schema\.registry)$/.test(t);});
     var dbName=kv.db||kv.database||kv.dbname||(jm&&jm[3])||(rawInp.match(/\b(?:database|db)(?:\s*[:=]\s*|\s+)([A-Za-z0-9_.-]+)/i)||[])[1]||"";
     if(!dbName){var pw=rawInp.match(/postgres(?:ql)?\s+(?:db\s+)?([A-Za-z][A-Za-z0-9_.-]*)/i);if(pw&&!/^tables?$/i.test(pw[1]))dbName=pw[1];}
     var host=kv.host||kv.hostname||(jm?jm[1]:""),port=kv.port||(jm&&jm[2])||"";
     var prefix=kv.prefix||kv.topic_prefix||(rawInp.match(/\bprefix(?:\s*[:=]\s*|\s+)([A-Za-z0-9_.-]+)/i)||[])[1]||"";
     if(dbName&&tableList.length){
       var assumed=[],optParts=[];
       if(host)optParts.push("host="+host); if(port)optParts.push("port="+port);
       if(kv.user)optParts.push("user="+kv.user);
       if(/\bavro\b/i.test(rawInp))optParts.push("converter=avro");
       if(!prefix){prefix=dbName.replace(/[^A-Za-z0-9._-]/g,"_")+"_cdc";assumed.push("topic prefix derived as "+prefix);}
       if(!host)assumed.push("host left as ${DB_HOST} placeholder");
       detected=(jm?"JDBC URL":isKv?"key=value lines":"plain-English description")+(assumed.length?"; "+assumed.join("; "):"");
       p=[dbName,tableList.join(", "),prefix,optParts.join(", ")];
     }
   }
   if(p.length<3||p.length>4)throw new Error("Use: database | schema.tables (comma list) | topic_prefix [| options] — options like snapshot=never, decimal=string, converter=avro, unwrap=true, tombstones=true, slot=my_slot — or paste a JDBC URL / key=value lines (host=, db=, tables=) / English like \"postgres db orders_db tables public.orders\".");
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
     if(seen[norm])throw new Error("Table '"+norm+"' is listed twice — duplicate include entries are a config smell; keep one.");
     seen[norm]=1;tables.push(norm);
   });
   var opts={snapshot:"initial",decimal:"string",tombstones:"false",slot:"debezium_slot",publication:"filtered",host:"${DB_HOST}",port:"5432",user:"${DB_USER}",converter:"json",registry:"http://schema-registry:8081",unwrap:"false",heartbeat:"10000"};
   var seenOpt={};
   if(p[3]){
     p[3].split(",").forEach(function(kv){
       var m=kv.trim().match(/^([a-z]+)\s*=\s*(.+)$/);
       if(!m)throw new Error("Option '"+kv.trim()+"' is not key=value. Known: "+Object.keys(opts).join(", ")+".");
       if(!(m[1] in opts))throw new Error("Unknown option '"+m[1]+"'. Known: "+Object.keys(opts).join(", ")+".");
       if(seenOpt[m[1]])throw new Error("Option '"+m[1]+"' is given twice — keep one value instead of silently overwriting the first.");
       seenOpt[m[1]]=1;opts[m[1]]=m[2].trim();
     });
   }
   var snaps=["initial","initial_only","never","always","no_data","when_needed"];
   if(snaps.indexOf(opts.snapshot)<0)throw new Error("snapshot must be one of "+snaps.join(", ")+" (got '"+opts.snapshot+"').");
   if(["double","string","precise"].indexOf(opts.decimal)<0)throw new Error("decimal must be double, string or precise (got '"+opts.decimal+"') — double loses precision on money columns; string/precise keep it exact.");
   ["tombstones","unwrap"].forEach(function(k){if(["true","false"].indexOf(opts[k])<0)throw new Error(k+" must be true or false (got '"+opts[k]+"').");});
   if(opts.unwrap==="true"&&opts.tombstones==="true")throw new Error("unwrap=true with tombstones=true: ExtractNewRecordState drops tombstones by default (drop.tombstones) — pick one behaviour explicitly: unwrap=true,tombstones=false for clean rows, or no unwrap for envelope+tombstones.");
   if(!/^[a-z0-9_]{1,63}$/.test(opts.slot))throw new Error("slot name '"+opts.slot+"' is invalid: Postgres replication slot names are lowercase letters, digits and _ (max 63).");
   if(["filtered","all_tables","disabled"].indexOf(opts.publication)<0)throw new Error("publication must be filtered, all_tables or disabled (got '"+opts.publication+"').");
   if(["avro","jsonschema","json"].indexOf(opts.converter)<0)throw new Error("converter must be avro, jsonschema or json (got '"+opts.converter+"').");
   if(opts.converter!=="json"&&!/^https?:\/\/[^\s]+$/.test(opts.registry))throw new Error("registry must be an http(s) schema-registry URL for converter="+opts.converter+" (got '"+opts.registry+"').");
   var port=Number(opts.port);
   if(!Number.isInteger(port)||port<1||port>65535)throw new Error("port must be an integer 1-65535 (got '"+opts.port+"').");
   if(!/^\$\{[A-Z_][A-Z0-9_]*\}$/.test(opts.host)&&!/^[A-Za-z0-9._-]+$/.test(opts.host)&&!/^[0-9a-fA-F:]+$/.test(opts.host))
     throw new Error("host '"+opts.host+"' is not a valid hostname/IP (or a ${DB_HOST}-style placeholder).");
   if(!/^\$\{[A-Z_][A-Z0-9_]*\}$/.test(opts.user)&&!/^[A-Za-z0-9_.-]+$/.test(opts.user))
     throw new Error("user '"+opts.user+"' is not a valid database user name (or a ${DB_USER}-style placeholder); passwords are never inlined — the config references ${DB_PASSWORD}.");
   var heartbeat=Number(opts.heartbeat);
   if(!Number.isInteger(heartbeat)||heartbeat<0)throw new Error("heartbeat must be a whole number of ms >= 0 (got '"+opts.heartbeat+"'); 0 disables it — idle slots then accumulate WAL.");
   var cfg={"name":"debezium-"+db,"config":{
     "connector.class":"io.debezium.connector.postgresql.PostgresConnector",
     "tasks.max":"1",
     "database.hostname":opts.host,"database.port":String(port),
     "database.user":opts.user,"database.password":"${DB_PASSWORD}",
     "database.dbname":db,"topic.prefix":prefix,
     "table.include.list":tables.join(","),
     "plugin.name":"pgoutput","slot.name":opts.slot,
     "publication.autocreate.mode":opts.publication,
     "snapshot.mode":opts.snapshot,"decimal.handling.mode":opts.decimal,
     "tombstones.on.delete":opts.tombstones==="true",
     "heartbeat.interval.ms":String(heartbeat),
     "heartbeat.topics.prefix":prefix+"_heartbeat",
     "snapshot.locking.mode":"shared",
     "max.batch.size":"2048","max.queue.size":"8192","poll.interval.ms":"500"}};
   var c=cfg.config;
   if(opts.converter==="avro"){
     c["key.converter"]="io.confluent.connect.avro.AvroConverter";
     c["value.converter"]="io.confluent.connect.avro.AvroConverter";
     c["key.converter.schema.registry.url"]=opts.registry;
     c["value.converter.schema.registry.url"]=opts.registry;
   }else if(opts.converter==="jsonschema"){
     c["key.converter"]="io.confluent.connect.json.JsonSchemaConverter";
     c["value.converter"]="io.confluent.connect.json.JsonSchemaConverter";
     c["key.converter.schema.registry.url"]=opts.registry;
     c["value.converter.schema.registry.url"]=opts.registry;
   }else{
     c["key.converter"]="org.apache.kafka.connect.json.JsonConverter";
     c["value.converter"]="org.apache.kafka.connect.json.JsonConverter";
     c["key.converter.schemas.enable"]=false;
     c["value.converter.schemas.enable"]=false;
   }
   if(opts.unwrap==="true"){
     c["transforms"]="unwrap";
     c["transforms.unwrap.type"]="io.debezium.transforms.ExtractNewRecordState";
     c["transforms.unwrap.drop.tombstones"]="true";
     c["transforms.unwrap.delete.handling.mode"]="rewrite";
     c["transforms.unwrap.add.fields"]="op,source.ts_ms,source.lsn";
     c["transforms.unwrap.add.headers"]="op";
   }
   return (detected?"// Detected: "+detected+" — remove this comment line before POSTing to Kafka Connect.\n":"")+JSON.stringify(cfg,null,2);
 }});
