/* Stackpile tool: debezium-gen (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("debezium-gen",{id:"debezium-gen",cat:"Data Engineering",name:"CDC / Debezium Connector Generator",desc:"Generate a ready-to-review Debezium connector for Kafka Connect — PostgreSQL, MySQL or SQL Server — with the snapshot mode, decimal handling and heartbeat set deliberately, the source-database settings the connector silently assumes, and a schema-registry compatibility note. Add the outbox pattern and the connector emits the outbox table DDL plus the Event Router SMT that turns it into clean domain events. Generation only: nothing here connects to a database.",
 sample:"db.internal:5432 | orders_db | public.orders, public.customers | orders_server",
 extras:'<div class="row"><div><label class="f" for="dbzSource">Source database</label><select id="dbzSource"><option value="postgres">PostgreSQL</option><option value="mysql">MySQL</option><option value="sqlserver">SQL Server</option></select></div><div><label class="f" for="dbzSnap">Snapshot mode</label><select id="dbzSnap"><option value="initial">initial — snapshot then stream</option><option value="when_needed">when_needed — snapshot only if offsets are lost</option><option value="never">never — stream only (tables must be caught up)</option><option value="schema_only">schema_only — schemas, no data</option></select></div><div><label class="f" for="dbzRegistry">Schema registry</label><select id="dbzRegistry"><option value="confluent">Confluent / Apicurio (Avro)</option><option value="json">JSON Schema</option><option value="none">None — plain JSON</option></select></div></div><label class="check"><input type="checkbox" id="dbzOutbox"> Include the outbox pattern (table + Event Router SMT)</label><label class="check"><input type="checkbox" id="dbzTomb" checked> Emit tombstones on delete</label><label class="check"><input type="checkbox" id="dbzHeart" checked> Heartbeat every 10s (keeps low-traffic slots alive)</label>',
 run:function(inp){
   var p=inp.split("|").map(function(x){return x.trim();});
   if(p.length<4)throw new Error("Use: host:port | database | schema.table, schema.table | server name");
   var hp=p[0].split(":"),host=hp[0],port=hp[1]||"",db=p[1],tables=p[2].split(",").map(function(x){return x.trim();}).filter(Boolean),server=p[3];
   var src=($("dbzSource")&&$("dbzSource").value)||"postgres";
   var snap=($("dbzSnap")&&$("dbzSnap").value)||"initial";
   var reg=($("dbzRegistry")&&$("dbzRegistry").value)||"confluent";
   var outbox=$("dbzOutbox")&&$("dbzOutbox").checked,tomb=$("dbzTomb")&&$("dbzTomb").checked,heart=$("dbzHeart")&&$("dbzHeart").checked;
   var cfg={name:server+"-connector",config:{}};
   var c=cfg.config;
   if(src==="postgres"){c["connector.class"]="io.debezium.connector.postgresql.PostgresConnector";c["plugin.name"]="pgoutput";c["slot.name"]=server.replace(/\W/g,"_")+"_slot";if(!port)port="5432";}
   else if(src==="mysql"){c["connector.class"]="io.debezium.connector.mysql.MySqlConnector";c["database.server.id"]="85744";if(!port)port="3306";}
   else{c["connector.class"]="io.debezium.connector.sqlserver.SqlServerConnector";if(!port)port="1433";}
   c["database.hostname"]=host;c["database.port"]=port;c["database.user"]="${file:/secrets/connect.properties:db_user}";c["database.password"]="${file:/secrets/connect.properties:db_password}";c["database.dbname"]=db;
   c["topic.prefix"]=server;
   c["table.include.list"]=tables.join(",");
   c["snapshot.mode"]=snap;
   c["decimal.handling.mode"]="string";
   c["tombstones.on.delete"]=tomb?"true":"false";
   if(heart)c["heartbeat.interval.ms"]="10000";
   c["max.batch.size"]="2048";c["max.queue.size"]="8192";c["poll.interval.ms"]="500";
   if(reg==="confluent"){c["key.converter"]="io.confluent.connect.avro.AvroConverter";c["value.converter"]="io.confluent.connect.avro.AvroConverter";c["key.converter.schema.registry.url"]="http://schema-registry:8081";c["value.converter.schema.registry.url"]="http://schema-registry:8081";}
   else if(reg==="json"){c["key.converter"]="org.apache.kafka.connect.json.JsonConverter";c["value.converter"]="org.apache.kafka.connect.json.JsonConverter";c["key.converter.schemas.enable"]="false";c["value.converter.schemas.enable"]="false";}
   else{c["key.converter"]="org.apache.kafka.connect.storage.StringConverter";c["value.converter"]="org.apache.kafka.connect.json.JsonConverter";c["value.converter.schemas.enable"]="false";}
   if(outbox){
     c["transforms"]="outbox";
     c["transforms.outbox.type"]="io.debezium.transforms.outbox.EventRouter";
     c["transforms.outbox.route.topic.replacement"]="${routedByValue}.events";
     c["transforms.outbox.table.field.event.key"]="aggregateid";
     c["transforms.outbox.table.field.event.type"]="type";
     c["transforms.outbox.table.field.event.payload"]="payload";
     c["transforms.outbox.route.by.field"]="aggregatetype";
   }
   if(!outbox){
     /* Pure JSON so it can be POSTed / saved as-is. Source-database and
        registry notes live in this tool's guide below. */
     return JSON.stringify(cfg,null,2);
   }
   var out=["// "+server+"-connector.json — register with:  POST /connectors (Kafka Connect REST)","// Secrets are referenced, never inlined: keep db_user/db_password in the secrets file.","",JSON.stringify(cfg,null,2),""];
   out.push("// ---- Source database settings this connector assumes ----");
   if(src==="postgres")out.push("// · wal_level = logical (requires a restart) and a replication slot per connector.","// · The connecting role needs REPLICATION + SELECT on every included table.","// · REPLICA IDENTITY FULL on tables whose updates must carry the before-image.","// · Watch slot lag: an idle connector with no heartbeat lets WAL pile up on the source.");
   else if(src==="mysql")out.push("// · binlog_format = ROW and binlog_row_image = FULL, GTIDs on (gtid_mode=ON, enforce_gtid_consistency=ON).","// · The connecting user needs SELECT, RELOAD, SHOW DATABASES, REPLICATION SLAVE, REPLICATION CLIENT.","// · Set binlog retention longer than your longest planned connector outage — expired binlogs force a re-snapshot.");
   else out.push("// · CDC must be enabled per database (sys.sp_cdc_enable_db) and per table (sys.sp_cdc_enable_table).","// · The SQL Server Agent must be running — CDC capture jobs live there.","// · Poll interval vs change volume: busy tables want a smaller poll.interval.ms and bigger batches.");
   out.push("","// ---- Schema registry compatibility ----");
   if(reg==="confluent")out.push("// Subjects default to BACKWARD compatibility: new fields need defaults, removed fields must","// have had defaults, and type promotions are limited (int → long is fine, string → int is not).","// Debezium's envelope (before/after/op/source) is stable; the row schemas are what evolve.","// Pin value.subject.name.strategy if several tables ever share one topic.");
   else out.push("// No registry: consumers must treat every field as optional and unknown fields as ignorable,","// or the first additive change breaks them. A registry is cheap insurance — add one before consumers multiply.");
   out.push("","-- ---- Outbox table (write events in the SAME transaction as the business change) ----");
   out.push("CREATE TABLE outbox (");
   out.push("  id "+(src==="mysql"?"CHAR(36)":"UUID")+" PRIMARY KEY,");
   out.push("  aggregatetype VARCHAR(255) NOT NULL,");
   out.push("  aggregateid VARCHAR(255) NOT NULL,");
   out.push("  type VARCHAR(255) NOT NULL,");
   out.push("  payload "+(src==="postgres"?"JSONB":"JSON")+",");
   out.push("  timestamp "+(src==="sqlserver"?"DATETIME2":"TIMESTAMP")+" NOT NULL DEFAULT CURRENT_TIMESTAMP");
   out.push(");");
   out.push("-- Add the outbox table to table.include.list, and let the Event Router SMT above route it.");
   out.push("-- Consumers must be idempotent: delivery is at-least-once, the event id is their dedupe key.");
   out.push("","// Generation only — validate against a staging database before this touches production data.");
   return out.join("\n");
 }});
