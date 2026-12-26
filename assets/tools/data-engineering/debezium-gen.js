/* Stackpile tool: debezium-gen (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("debezium-gen",{id:"debezium-gen",cat:"Data Engineering",name:"CDC / Debezium Connector Generator",desc:"Generate a ready-to-review Debezium connector for Kafka Connect — PostgreSQL, MySQL or SQL Server — with the snapshot mode, decimal handling and heartbeat set deliberately, the source-database settings the connector silently assumes, and a schema-registry compatibility note. Add the outbox pattern and the connector emits the outbox table DDL plus the Event Router SMT that turns it into clean domain events. Generation only: nothing here connects to a database.",
 sample:"db.internal:5432 | orders_db | public.orders, public.customers | orders_server",
 extras:'<div class="row"><div><label class="f" for="dbzSource">Source database</label><select id="dbzSource"><option value="postgres">PostgreSQL</option><option value="mysql">MySQL</option><option value="sqlserver">SQL Server</option><option value="mongo">MongoDB</option></select></div><div><label class="f" for="dbzSnap">Snapshot mode</label><select id="dbzSnap"><option value="initial">initial — snapshot then stream</option><option value="when_needed">when_needed — snapshot only if offsets are lost</option><option value="never">never — stream only (tables must be caught up)</option><option value="schema_only">schema_only — schemas, no data</option><option value="initial_only">initial_only — snapshot, no streaming</option><option value="no_data">no_data — Postgres: structure only</option></select></div><div><label class="f" for="dbzRegistry">Schema registry</label><select id="dbzRegistry"><option value="confluent">Confluent / Apicurio (Avro)</option><option value="json">JSON Schema</option><option value="none">None — plain JSON</option></select></div><div><label class="f" for="dbzDecimal">Decimal handling</label><select id="dbzDecimal"><option value="string">string — exact (money-safe)</option><option value="precise">precise — bytes + scale</option><option value="double">double — lossy</option></select></div></div><label class="check"><input type="checkbox" id="dbzOutbox"> Include the outbox pattern (table + Event Router SMT)</label><label class="check"><input type="checkbox" id="dbzTomb" checked> Emit tombstones on delete</label><label class="check"><input type="checkbox" id="dbzHeart" checked> Heartbeat every 10s (keeps low-traffic slots alive)</label>',
 run:function(inp){
   var rawInp=String(inp==null?"":inp),detected=null,srcOverride=null,regOverride=null;
   var p=rawInp.split("|").map(function(x){return x.trim();});
   if(p.length!==4&&rawInp.indexOf("|")>=0)throw new Error("Use: host:port | database | schema.table, schema.table | server name (exactly 4 segments, got "+p.length+")");
   if(p.length!==4){
     // Naive routes: JDBC/connection URL, key=value lines, or plain English.
     var kv={},isKv=false;
     rawInp.split(/\n/).forEach(function(l){var m=l.match(/^\s*([A-Za-z_]+)\s*=\s*(.+)$/);if(m){kv[m[1].toLowerCase()]=m[2].trim();isKv=true;}});
     var jm=rawInp.match(/(?:jdbc:)?(postgresql|postgres|mysql|sqlserver|mongodb):\/\/(?:[^@/\s]+@)?([^:\/\s;]+)(?::(\d+))?(?:\/([A-Za-z0-9_.-]+))?/i)
       ||rawInp.match(/jdbc:sqlserver:\/\/([^:\/\s;]+)(?::(\d+))?;databaseName=([A-Za-z0-9_.-]+)/i);
     var srcWord=(rawInp.match(/\b(postgres(?:ql)?|mysql|sql ?server|mongo(?:db)?)\b/i)||[])[1];
     if(srcWord)srcOverride=/postgres/i.test(srcWord)?"postgres":/mysql/i.test(srcWord)?"mysql":/sql/i.test(srcWord)?"sqlserver":"mongo";
     if(/\bavro\b/i.test(rawInp))regOverride="confluent";
     else if(/json schema/i.test(rawInp))regOverride="json";
     else if(/plain json|no registry/i.test(rawInp))regOverride="none";
     var tablesM=rawInp.match(/tables?\s*[:=]?\s*([A-Za-z0-9_.$", ]+?)(?:\n|$|\bhost\b|\bserver\b|\bprefix\b|\bavro\b|\bjson\b)/i);
     var tableList=(kv.tables||kv.table||(tablesM?tablesM[1]:"")).replace(/\band\b/g,",").split(",").map(function(x){return x.trim().replace(/\.$/,"");}).filter(function(x){return /^[A-Za-z0-9_.$"]+$/.test(x);});
     if(!tableList.length){var toks=rawInp.match(/\b[A-Za-z_][A-Za-z0-9_$]*\.[A-Za-z_][A-Za-z0-9_$]*\b/g)||[];tableList=toks.filter(function(t){return !/^(db\.internal|schema\.registry)$/.test(t);});}
     var host=kv.host||kv.hostname||(rawInp.match(/\bhost(?:\s*[:=]\s*|\s+)([A-Za-z0-9._-]+(?::\d+)?)/i)||[])[1]||"";
     var dbName=kv.db||kv.database||kv.dbname||(rawInp.match(/\b(?:database|db)(?:\s*[:=]\s*|\s+)([A-Za-z0-9_.-]+)/i)||[])[1]||"";
     var serverName=kv.server||kv.prefix||kv.topic_prefix||(rawInp.match(/\b(?:server|prefix)(?:\s*[:=]\s*|\s+)([A-Za-z0-9_.-]+)/i)||[])[1]||"";
     if(jm&&jm.length>=4&&/sqlserver/i.test(rawInp)&&/databaseName=/i.test(rawInp)){srcOverride="sqlserver";host=jm[1]+(jm[2]?":"+jm[2]:"");dbName=jm[3];}
     else if(jm){srcOverride=/postgres/i.test(jm[1])?"postgres":/mysql/i.test(jm[1])?"mysql":/sqlserver/i.test(jm[1])?"sqlserver":"mongo";
       host=jm[2]+(jm[3]?":"+jm[3]:"");if(jm[4])dbName=jm[4];}
     if(!dbName&&srcWord){var after=rawInp.slice(rawInp.toLowerCase().indexOf(srcWord.toLowerCase())+srcWord.length).match(/[A-Za-z][A-Za-z0-9_.-]*/);if(after&&!/^(tables?|host|database|db)$/i.test(after[0]))dbName=after[0];}
     if(dbName&&tableList.length){
       var assumed=[];
       if(!host){host="db.internal";assumed.push("host assumed db.internal — replace with your database host");}
       if(!serverName){serverName=dbName.replace(/[^A-Za-z0-9._-]/g,"_")+"_server";assumed.push("server/topic prefix derived as "+serverName);}
       if(srcOverride)assumed.push("source="+srcOverride);
       if(regOverride)assumed.push("registry="+regOverride);
       detected=(jm?"connection URL":isKv?"key=value lines":"plain-English description")+(assumed.length?"; "+assumed.join("; "):"");
       p=[host,dbName,tableList.join(", "),serverName];
     }else throw new Error("Use: host:port | database | schema.table, schema.table | server name (exactly 4 segments) — or paste a JDBC URL / key=value lines (host=, db=, tables=) / English like \"postgres orders_db, tables public.orders, host db.internal, avro\".");
   }
   var src=($("dbzSource")&&$("dbzSource").value)||"postgres";
   var snap=($("dbzSnap")&&$("dbzSnap").value)||"initial";
   var reg=($("dbzRegistry")&&$("dbzRegistry").value)||"confluent";
   var decimal=($("dbzDecimal")&&$("dbzDecimal").value)||"string";
   if(srcOverride)src=srcOverride; if(regOverride)reg=regOverride;
   var outbox=!!($("dbzOutbox")&&$("dbzOutbox").checked),tomb=!!($("dbzTomb")&&$("dbzTomb").checked),heart=!!($("dbzHeart")&&$("dbzHeart").checked);
   if(["postgres","mysql","sqlserver","mongo"].indexOf(src)<0)throw new Error("Unknown source database '"+src+"'.");
   var snapModes={postgres:["initial","initial_only","never","always","no_data","when_needed"],
     mysql:["initial","initial_only","never","when_needed","schema_only_recovery"],
     sqlserver:["initial","initial_only","never","when_needed","schema_only"],
     mongo:["initial","initial_only","never","when_needed"]};
   if(snapModes[src].indexOf(snap)<0)throw new Error("snapshot.mode '"+snap+"' is not valid for "+src+" — valid: "+snapModes[src].join(", ")+". (schema_only is SQL Server; Postgres uses no_data; MySQL/Mongo have no schema-only snapshot.)");
   if(["string","precise","double"].indexOf(decimal)<0)throw new Error("decimal handling must be string, precise or double.");
   if(["confluent","json","none"].indexOf(reg)<0)throw new Error("Schema registry '"+reg+"' is not confluent, json or none — refusing to silently fall back to plain JSON.");
   // host:port, IPv6 bracket-aware
   var hostPort=p[0],host="",port="";
   var v6=hostPort.match(/^\[([0-9a-fA-F:]+)\](?::(\d+))?$/);
   if(v6){host=v6[1];port=v6[2]||"";}
   else{
     var idx=hostPort.lastIndexOf(":");
     if(idx>0){host=hostPort.slice(0,idx);port=hostPort.slice(idx+1);}
     else host=hostPort;
     if(host.indexOf(":")>=0)throw new Error("Host '"+hostPort+"' looks like a bare IPv6 address — bracket it: [::1]:5432.");
   }
   if(!host)throw new Error("Host is empty — a connector with an empty database.hostname will not deploy.");
   if(!/^[A-Za-z0-9._-]+$/.test(host)&&!/^[0-9a-fA-F:]+$/.test(host))throw new Error("Host '"+host+"' is not a valid hostname/IP.");
   var defaultPort={postgres:"5432",mysql:"3306",sqlserver:"1433",mongo:"27017"}[src];
   if(port==="")port=defaultPort;
   if(!/^\d+$/.test(port)||+port<1||+port>65535)throw new Error("Port must be an integer 1-65535, got '"+port+"' — refusing to silently default a garbage port.");
   var db=p[1],server=p[3];
   if(!db)throw new Error("Database name is empty.");
   if(!/^[A-Za-z0-9_][A-Za-z0-9_.-]*$/.test(db))throw new Error("Database name '"+db+"' is invalid (letters, digits, _ . -).");
   if(!server)throw new Error("Server name (topic.prefix) is empty.");
   if(server==="."||server===".."||!/^[A-Za-z0-9._-]+$/.test(server))throw new Error("Server name '"+server+"' is invalid as topic.prefix: letters, digits, . _ - only.");
   var tables=p[2].split(",").map(function(x){return x.trim();}).filter(Boolean);
   if(!tables.length)throw new Error("Table list is empty — give at least one table/collection to capture.");
   var seen={};
   tables.forEach(function(t){
     var ok;
     if(src==="mongo")ok=/^[A-Za-z0-9_][A-Za-z0-9_.-]*$/.test(t);
     else if(src==="mysql")ok=/^[A-Za-z0-9_$]+(\.[A-Za-z0-9_$]+)?$/.test(t);
     else ok=/^(?:"(?:[^"]|"")+"|[A-Za-z_][A-Za-z0-9_$]*)\.(?:"(?:[^"]|"")+"|[A-Za-z_][A-Za-z0-9_$]*)$/.test(t);
     if(!ok)throw new Error("Table '"+t+"' is not valid for "+src+(src==="mongo"?" (collection or db.collection)":src==="mysql"?" (table or db.table)":" (schema.table, quote names with spaces)")+".");
     if(seen[t])throw new Error("Table '"+t+"' is listed twice.");
     seen[t]=1;
   });
   var outboxTable={postgres:"public.outbox",mysql:db+".outbox",sqlserver:"dbo.outbox",mongo:db+".outbox"}[src];
   if(outbox&&tables.indexOf(outboxTable)<0)tables.push(outboxTable);
   var cfg={name:server+"-connector",config:{}};
   var c=cfg.config;
   c["tasks.max"]="1";
   if(src==="postgres"){c["connector.class"]="io.debezium.connector.postgresql.PostgresConnector";c["plugin.name"]="pgoutput";c["slot.name"]=server.replace(/\W/g,"_").toLowerCase()+"_slot";c["publication.autocreate.mode"]="filtered";}
   else if(src==="mysql"){
     c["connector.class"]="io.debezium.connector.mysql.MySqlConnector";
     c["database.server.id"]=String(100000+(server.split("").reduce(function(s,ch){return s+ch.charCodeAt(0);},0)%800000));
     c["schema.history.internal.kafka.bootstrap.servers"]="kafka:9092";
     c["schema.history.internal.kafka.topic"]=server+"_schema_history";
     c["include.schema.changes"]="true";
   }
   else if(src==="sqlserver"){
     c["connector.class"]="io.debezium.connector.sqlserver.SqlServerConnector";
     c["schema.history.internal.kafka.bootstrap.servers"]="kafka:9092";
     c["schema.history.internal.kafka.topic"]=server+"_schema_history";
   }
   else{
     c["connector.class"]="io.debezium.connector.mongodb.MongoDbConnector";
     c["mongodb.connection.string"]="mongodb://"+(host.indexOf(":")>=0?"["+host+"]":host)+":"+port+"/?replicaSet=rs0";
     c["capture.mode"]="change_streams_update_full";
     c["collection.include.list"]=tables.map(function(t){return t.indexOf(".")>=0?t:db+"."+t;}).join(",");
   }
   if(src!=="mongo"){
     c["database.hostname"]=host;c["database.port"]=port;
     c["database.user"]="${file:/secrets/connect.properties:db_user}";
     c["database.password"]="${file:/secrets/connect.properties:db_password}";
     if(src==="mysql")c["database.include.list"]=db; else c["database.dbname"]=db;
     c["table.include.list"]=tables.join(",");
   }else{
     c["mongodb.user"]="${file:/secrets/connect.properties:db_user}";
     c["mongodb.password"]="${file:/secrets/connect.properties:db_password}";
   }
   c["topic.prefix"]=server;
   c["snapshot.mode"]=snap;
   if(src!=="mongo")c["decimal.handling.mode"]=decimal;
   c["tombstones.on.delete"]=tomb?"true":"false";
   if(heart){c["heartbeat.interval.ms"]="10000";c["heartbeat.topics.prefix"]=server+"_heartbeat";}
   c["max.batch.size"]="2048";c["max.queue.size"]="8192";c["poll.interval.ms"]="500";
   if(reg==="confluent"){c["key.converter"]="io.confluent.connect.avro.AvroConverter";c["value.converter"]="io.confluent.connect.avro.AvroConverter";c["key.converter.schema.registry.url"]="http://schema-registry:8081";c["value.converter.schema.registry.url"]="http://schema-registry:8081";}
   else if(reg==="json"){c["key.converter"]="io.confluent.connect.json.JsonSchemaConverter";c["value.converter"]="io.confluent.connect.json.JsonSchemaConverter";c["key.converter.schema.registry.url"]="http://schema-registry:8081";c["value.converter.schema.registry.url"]="http://schema-registry:8081";}
   else{c["key.converter"]="org.apache.kafka.connect.json.JsonConverter";c["value.converter"]="org.apache.kafka.connect.json.JsonConverter";c["key.converter.schemas.enable"]="false";c["value.converter.schemas.enable"]="false";}
   if(outbox){
     c["transforms"]="outbox";
     c["transforms.outbox.type"]="io.debezium.transforms.outbox.EventRouter";
     c["transforms.outbox.route.topic.replacement"]="${routedByValue}.events";
     c["transforms.outbox.table.field.event.key"]="aggregateid";
     c["transforms.outbox.table.field.event.type"]="type";
     c["transforms.outbox.table.field.event.payload"]="payload";
     c["transforms.outbox.table.field.event.timestamp"]="timestamp";
     c["transforms.outbox.route.by.field"]="aggregatetype";
     c["transforms.outbox.table.expand.json.payload"]="true";
   }
   if(!outbox)return (detected?"// Detected: "+detected+" — remove this comment line before POSTing to Kafka Connect.\n":"")+JSON.stringify(cfg,null,2);
   var out=["// "+server+"-connector.json — register with:  POST /connectors (Kafka Connect REST)","// Secrets are referenced, never inlined: keep db_user/db_password in the secrets file.","",JSON.stringify(cfg,null,2),""];
   out.push("// ---- Source database settings this connector assumes ----");
   if(src==="postgres")out.push("// · wal_level = logical (requires a restart) and a replication slot per connector.","// · The connecting role needs REPLICATION + SELECT on every included table.","// · REPLICA IDENTITY FULL on tables whose updates must carry the before-image.","// · Watch slot lag: an idle connector with no heartbeat lets WAL pile up on the source.");
   else if(src==="mysql")out.push("// · binlog_format = ROW and binlog_row_image = FULL, GTIDs on (gtid_mode=ON, enforce_gtid_consistency=ON).","// · The connecting user needs SELECT, RELOAD, SHOW DATABASES, REPLICATION SLAVE, REPLICATION CLIENT.","// · Set binlog retention longer than your longest planned connector outage — expired binlogs force a re-snapshot.","// · database.server.id must be unique per MySQL connector against the same server — the generated value is derived from the server name; verify no clash.");
   else if(src==="sqlserver")out.push("// · CDC must be enabled per database (sys.sp_cdc_enable_db) and per table (sys.sp_cdc_enable_table).","// · The SQL Server Agent must be running — CDC capture jobs live there.","// · Poll interval vs change volume: busy tables want a smaller poll.interval.ms and bigger batches.");
   else out.push("// · Change streams require a replica set (or sharded cluster) — a standalone mongod cannot stream.","// · capture.mode=change_streams_update_full looks up the full document on updates; expect extra read load.","// · The user needs read + changeStream roles on the captured databases.");
   out.push("","// ---- Schema registry compatibility ----");
   if(reg!=="none")out.push("// Subjects default to BACKWARD compatibility: new fields need defaults, removed fields must","// have had defaults, and type promotions are limited (int → long is fine, string → int is not).","// Debezium's envelope (before/after/op/source) is stable; the row schemas are what evolve.","// Pin value.subject.name.strategy if several tables ever share one topic.");
   else out.push("// No registry: consumers must treat every field as optional and unknown fields as ignorable,","// or the first additive change breaks them. A registry is cheap insurance — add one before consumers multiply.");
   out.push("","-- ---- Outbox table (write events in the SAME transaction as the business change) ----");
   if(src==="mongo")out.push("// MongoDB: insert into the '"+db+".outbox' collection in the same multi-document transaction as the business write; fields: aggregatetype, aggregateid, type, payload, timestamp.");
   else{
     out.push("CREATE TABLE "+outboxTable+" (");
     out.push("  id "+(src==="mysql"?"CHAR(36)":"UUID")+" PRIMARY KEY,");
     out.push("  aggregatetype VARCHAR(255) NOT NULL,");
     out.push("  aggregateid VARCHAR(255) NOT NULL,");
     out.push("  type VARCHAR(255) NOT NULL,");
     out.push("  payload "+(src==="postgres"?"JSONB":"JSON")+",");
     out.push("  timestamp "+(src==="sqlserver"?"DATETIME2":"TIMESTAMP")+" NOT NULL DEFAULT CURRENT_TIMESTAMP");
     out.push(");");
   }
   out.push("-- The outbox table IS in table.include.list above ("+outboxTable+") so the Event Router SMT fires; other tables pass through as CDC topics.");
   out.push("-- Consumers must be idempotent: delivery is at-least-once, the event id is their dedupe key.");
   out.push("","// Generation only — validate against a staging database before this touches production data.");
   return out.join("\n");
 }});
