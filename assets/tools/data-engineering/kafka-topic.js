/* Stackpile tool: kafka-topic (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("kafka-topic",{id:"kafka-topic",cat:"Data Engineering",name:"Kafka Topic Config Generator",desc:"Generate the kafka-topics create command plus safe producer/consumer settings for a topic — partitions, retention and replication decided up front.",
 sample:"orders.created | 12 | 7 | 3",
 run:function(inp){
   var p=String(inp==null?"":inp).split("|").map(function(x){return x.trim();});
   if(p.length<4||p.length>5)throw new Error("Use: topic | partitions | retention (days, 12h, 2w, or -1/infinite) | replication factor [| cleanup: delete|compact|compact,delete]");
   var topic=p[0];
   if(!topic)throw new Error("Topic name is empty.");
   if(topic==="."||topic===".."||topic.length>249||!/^[A-Za-z0-9._-]+$/.test(topic))
     throw new Error("Topic name '"+topic+"' is invalid: Kafka allows letters, digits, . _ - only, max 249 chars, not '.' or '..'. (This also keeps the copy-paste shell command safe.)");
   function posInt(s,label,max){
     if(!/^\d+$/.test(s))throw new Error(label+" must be a positive whole number (got '"+s+"').");
     var n=parseInt(s,10);
     if(n<1||n>max)throw new Error(label+" must be between 1 and "+max+" (got "+n+").");
     return n;
   }
   var parts=posInt(p[1],"Partitions",10000);
   var rf=posInt(p[3],"Replication factor",10);
   var cleanup=(p[4]||"delete").toLowerCase().replace(/\s+/g,"");
   if(["delete","compact","compact,delete"].indexOf(cleanup)<0)
     throw new Error("cleanup must be delete, compact or compact,delete (got '"+p[4]+"').");
   var compact=cleanup.indexOf("compact")>=0;
   // Retention: plain number = days; suffix h/d/w; -1 or infinite = forever.
   var retRaw=p[2].toLowerCase(),ms=null,retLabel="";
   if(retRaw==="-1"||retRaw==="infinite"||retRaw==="forever"){ms=-1;retLabel="infinite";}
   else{
     var m=retRaw.match(/^(\d+(?:\.\d+)?)\s*(h|d|w)?$/);
     if(!m)throw new Error("Retention '"+p[2]+"' is not understood: use days (7), hours (12h), weeks (2w), or -1/infinite for forever.");
     var mult=m[2]==="h"?3600000:m[2]==="w"?604800000:86400000;
     ms=Math.round(parseFloat(m[1])*mult);
     if(ms<=0)throw new Error("Retention must be positive, or -1/infinite for forever (got '"+p[2]+"'). Zero/negative retention deletes data immediately.");
     retLabel=(ms/86400000)+" day(s)";
   }
   if(compact&&cleanup==="compact"&&ms!==-1&&p[2])
     throw new Error("cleanup=compact keeps the latest value per key forever, so a finite retention ("+p[2]+") contradicts it. Use retention -1, or cleanup=compact,delete if you want compaction plus a time cap.");
   if(compact&&ms===-1)retLabel="infinite (compacted: latest value per key kept)";
   var minIsr=rf===1?1:rf-1;
   var cfgPairs=[["cleanup.policy",cleanup],["min.insync.replicas",String(minIsr)]];
   if(cleanup!=="compact")cfgPairs.unshift(["retention.ms",String(ms)]);
   else cfgPairs.push(["delete.retention.ms","86400000"],["min.cleanable.dirty.ratio","0.5"],["segment.ms","3600000"]);
   if(cleanup==="compact,delete")cfgPairs.push(["delete.retention.ms","86400000"]);
   var cliCfg=cfgPairs.map(function(kv){return "--config "+kv[0]+"="+kv[1];}).join(" ");
   var notes=[
     "- Partitions ("+parts+") cap consumer parallelism: at most one active consumer per partition in a group. Partitions can only increase later, and adding them breaks key ordering guarantees across the change."];
   if(parts>1000)notes.push("- WARNING: "+parts+" partitions is very high — each partition is files/handles/recovery time on every broker. Re-check throughput math before creating this.");
   if(rf===1)notes.push("- WARNING: replication factor 1 means one broker loss = data loss and downtime for this topic. Use RF>=3 in production.");
   else notes.push("- Replication factor "+rf+" needs at least "+rf+" brokers; min.insync.replicas="+minIsr+" with acks=all tolerates "+(rf-minIsr)+" broker loss(es) for writes.");
   if(compact)notes.push("- Compaction keeps the latest value per key: producers MUST set a key, and null-value tombstones delete keys after delete.retention.ms.");
   else notes.push("- Retention is time AND size — whichever limit hits first wins; set retention.bytes on hot topics.");
   var tfCfg=cfgPairs.map(function(kv){return "    \""+kv[0]+"\" = \""+kv[1]+"\"";}).join("\n");
   var props=cfgPairs.map(function(kv){return kv[0]+"="+kv[1];}).join("\n");
   return ["# Create the topic ("+topic+": "+parts+" partitions, RF "+rf+", retention "+retLabel+", cleanup "+cleanup+")",
     "kafka-topics.sh --bootstrap-server localhost:9092 --create \\",
     "  --topic "+topic+" --partitions "+parts+" --replication-factor "+rf+" \\",
     "  "+cliCfg,"",
     "# Producer — the safe defaults","acks=all","enable.idempotence=true",
     "max.in.flight.requests.per.connection=5","compression.type=zstd","",
     "# Consumer","enable.auto.commit=false   # commit after processing, not before",
     "auto.offset.reset=earliest  # new groups start from the beginning, on purpose","",
     "# Notes"].concat(notes).concat(["",
     "# Terraform (manage the topic as code, not as a CLI one-off)","",
     "resource \"kafka_topic\" \""+topic.replace(/[^A-Za-z0-9_]/g,"_")+"\" {",
     "  name               = \""+topic+"\"",
     "  partitions         = "+parts,
     "  replication_factor = "+rf,"",
     "  config = {",tfCfg,"  }","}","",
     "# Topic properties file (for kafka-configs.sh --add-config file)",
     props,"max.message.bytes=1048576"]).join("\n");
 }});
