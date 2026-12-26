/* Stackpile tool: kafka-topic (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
/* Input flexibility: plain-English evidence -> native DSL, decisions derived.
   Native pipe input returns null (byte-identical output). */
function __flexKafkaTopic(inp){
  var s=String(inp==null?"":inp),t=s.trim();
  if(!t||t.indexOf("|")>=0)return null;
  if(!/[a-z]/i.test(t))return null;
  function num(re){var m=t.match(re);return m?parseFloat(m[1].replace(/,/g,"")):null;}
  function scaled(re){
    var m=t.match(re);if(!m)return null;
    var mult={k:1e3,m:1e6,b:1e9}[ (m[2]||"").toLowerCase() ]||1;
    return parseFloat(m[1].replace(/,/g,""))*mult;
  }
  var msgs=scaled(/([\d,.]+)\s*([kmb])?\s*(?:msgs?|messages?|events?|records?)\s*(?:\/|per)\s*(?:sec|second|s)\b/i);
  var rateMB=num(/([\d,.]+)\s*mb\s*(?:\/|per)\s*(?:sec|second|s)\b/i);
  var sizeB=null,sm;
  if((sm=t.match(/([\d,.]+)\s*(kb|mb|bytes?|b)\s*(?:messages?|msgs?|events?|each|per message|avg|average)?\b/i))&&/message|msg|event|each|avg|size/i.test(t.slice(Math.max(0,sm.index-20),sm.index+sm[0].length+10))){
    var v=parseFloat(sm[1].replace(/,/g,""));
    sizeB=/kb/i.test(sm[2])?v*1024:/mb/i.test(sm[2])?v*1048576:v;
  }
  if(msgs!=null&&rateMB==null)rateMB=msgs*(sizeB||1024)/1048576;
  var brokers=num(/(\d+)\s*brokers?\b/i);
  var retention=null,rm;
  if((rm=t.match(/(?:keep|retention|retain|store)[^0-9]{0,20}(\d+(?:\.\d+)?)\s*(hours?|hrs?|h|days?|d|weeks?|w)\b/i))||
     (rm=t.match(/(\d+(?:\.\d+)?)\s*(hours?|days?|weeks?)\s*(?:retention|of data)?/i))){
    var rv=parseFloat(rm[1]),unit=rm[2].toLowerCase();
    retention=/^h/.test(unit)?Math.max(1,Math.round(rv))+"h":/^w/.test(unit)?Math.round(rv*7):Math.round(rv);
  }
  var explicitParts=num(/(\d+)\s*partitions?\b/i)||num(/partitions?\s*[:=]\s*(\d+)/i);
  var explicitRf=num(/(?:\brf\b|replication(?:\s*factor)?)\s*[:=]?\s*(\d+)/i);
  var kvRet=num(/retention[_ ]?days?\s*[:=]\s*(\d+(?:\.\d+)?)/i);
  if(kvRet!=null)retention=Math.round(kvRet);
  if(/compact/i.test(t))var cleanup=/compact\s*,\s*delete|compact and delete/i.test(t)?"compact,delete":"compact";
  var topic=null,tm;
  if((tm=t.match(/["'`]([A-Za-z0-9._-]+)["'`]/)))topic=tm[1];
  else if((tm=t.match(/\b([A-Za-z][\w.-]*)\s+topic\b/i)))topic=tm[1];
  else if((tm=t.match(/\btopic\s*[:=]\s*([A-Za-z][\w.-]*)/i)))topic=tm[1];
  else if((tm=t.match(/\btopic\s+(?:called\s+|named\s+)?([A-Za-z][\w.-]*)/i)))topic=tm[1];
  if(!topic&&explicitParts!=null){var ft=t.match(/^([A-Za-z][\w.-]*)\s*[,\n]/);if(ft&&!/^(topic|create|make)$/i.test(ft[1]))topic=ft[1];}
  if(rateMB==null&&brokers==null&&retention==null&&explicitParts==null)return null; // not English evidence; native error teaches
  if(!topic)
    throw new Error("Detected plain-English topic description but no topic name — name it, e.g. \"orders topic, 50k msgs/sec, keep 7 days, 3 brokers, 2KB messages\", or use: orders.created | 12 | 7 | 3");
  if(rateMB==null&&explicitParts==null)
    throw new Error("Detected plain-English topic description but no throughput or partition count — give either, e.g. \"orders topic, 12 partitions, RF 3, retention 7 days\" or \"orders topic, 50k msgs/sec, keep 7 days, 3 brokers, 2KB messages\", or use: orders.created | 12 | 7 | 3");
  // Evidence-first derivation, assumptions stated in the Detected line.
  var perPartMB=10; // conservative per-partition throughput, same assumption as kafka-partitions
  var parts=explicitParts!=null?explicitParts:Math.max(1,Math.ceil(rateMB/perPartMB));
  if(explicitParts==null&&brokers)parts=Math.max(parts,Math.min(brokers,parts*2)); // spread across brokers when close
  var rf=explicitRf!=null?explicitRf:(brokers?Math.min(3,brokers):3);
  var ret=retention==null?(cleanup==="compact"?-1:7):retention;
  var opts=[];
  if(brokers)opts.push("brokers="+brokers);
  if(rateMB!=null)opts.push("rate="+Math.round(rateMB*100)/100);
  if(sizeB)opts.push("valuesize="+Math.round(sizeB));
  [["minisr",/(?:minisr|min_insync(?:\.replicas)?)\s*[:=]\s*(\d+)/i],["keys",/\bkeys\s*[:=]\s*([\d,]+)/i],["maxmsg",/\bmaxmsg\s*[:=]\s*([\d,]+)/i]].forEach(function(pair){var v=num(pair[1]);if(v!=null)opts.push(pair[0]+"="+v);});
  var native=topic+" | "+parts+" | "+ret+" | "+rf+(cleanup?" | "+cleanup:"")+" | "+opts.join(", ");
  return {native:native,
    note:("# Detected: plain-English evidence ("+(msgs!=null?Math.round(msgs).toLocaleString("en-US")+" msgs/sec":"")+(sizeB?", ~"+Math.round(sizeB)+"B messages":"")+(rateMB!=null?", ~"+(Math.round(rateMB*10)/10)+" MB/s":"")+(brokers?", "+brokers+" brokers":"")+", retention "+ret+(typeof ret==="number"&&ret>0?" day(s)":"")+") — "+(explicitParts!=null?"partitions="+parts+" as stated":"derived partitions="+parts+" (assumes ~"+perPartMB+" MB/s per partition)")+", replication factor="+rf+(explicitRf!=null?" as stated":brokers?" (min(3, brokers))":" (default 3)")+". Adjust partitions for consumer parallelism.").replace("evidence (, ","evidence (")};
}
__lazyFill("kafka-topic",{id:"kafka-topic",cat:"Data Engineering",name:"Kafka Topic Config Generator",desc:"Generate the kafka-topics create command plus safe producer/consumer settings for a topic — partitions, retention and replication decided up front.",
 sample:"orders.created | 12 | 7 | 3",
 extras:'<p class="hint">Optional 6th segment: brokers=6, rate=50 (MB/s), keys=1000000, valuesize=1024 (bytes, compaction), minisr=2, maxmsg=1048576 — adds storage, durability and compaction math.</p>',
 run:function(inp){var __flex=__flexKafkaTopic(inp);var __out=(function(inp){
   var p=String(inp==null?"":inp).split("|").map(function(x){return x.trim();});
   if(p.length<4||p.length>6)throw new Error("Use: topic | partitions | retention (days, 12h, 2w, or -1/infinite) | replication factor [| cleanup: delete|compact|compact,delete] [| brokers=6, rate=50, keys=1000000, valuesize=1024, minisr=2, maxmsg=1048576]");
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
   var cleanup="delete",optSeg=null,cleanupSeg=null;
   [p[4],p[5]].forEach(function(seg){
     if(seg==null||seg==="")return;
     if(seg.indexOf("=")>=0){if(optSeg)throw new Error("Options given twice — combine into one segment.");optSeg=seg;}
     else{if(cleanupSeg)throw new Error("Cleanup policy given twice ('"+cleanupSeg+"' and '"+seg+"') — keep one segment.");cleanupSeg=seg;cleanup=seg.toLowerCase().replace(/\s+/g,"");}
   });
   if(["delete","compact","compact,delete"].indexOf(cleanup)<0)
     throw new Error("cleanup must be delete, compact or compact,delete (got '"+p[4]+"').");
   var compact=cleanup.indexOf("compact")>=0;
   var opts={};
   if(optSeg)optSeg.split(",").forEach(function(kv){
     var m=kv.trim().match(/^([a-z]+)\s*=\s*(.+)$/);
     if(!m)throw new Error("Option '"+kv.trim()+"' is not key=value. Known: brokers, rate, keys, valuesize, minisr, maxmsg.");
     if(["brokers","rate","keys","valuesize","minisr","maxmsg"].indexOf(m[1])<0)throw new Error("Unknown option '"+m[1]+"'. Known: brokers, rate, keys, valuesize, minisr, maxmsg.");
     if(opts[m[1]]!=null)throw new Error("Option '"+m[1]+"' is given twice — keep one value instead of silently overwriting the first.");
     var v=Number(m[2].trim());
     if(!isFinite(v)||v<=0)throw new Error("Option "+m[1]+" must be a positive number, got '"+m[2].trim()+"'.");
     opts[m[1]]=v;
   });
   ["brokers","keys","valuesize","minisr","maxmsg"].forEach(function(k){
     if(opts[k]!=null&&Math.floor(opts[k])!==opts[k])throw new Error("Option "+k+" must be a whole number, got "+opts[k]+".");
   });
   if(opts.brokers!=null&&rf>opts.brokers)throw new Error("Replication factor "+rf+" exceeds broker count "+opts.brokers+" — kafka-topics creation would fail (replication factor larger than available brokers).");
   var minIsr=opts.minisr!=null?opts.minisr:(rf===1?1:rf-1);
   if(minIsr>rf)throw new Error("minisr="+minIsr+" exceeds replication factor "+rf+" — writes with acks=all could never succeed.");
   if(minIsr<1)throw new Error("minisr must be at least 1.");
   var maxMsg=opts.maxmsg||1048576;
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
   var cfgPairs=[["cleanup.policy",cleanup],["min.insync.replicas",String(minIsr)],["max.message.bytes",String(maxMsg)]];
   if(cleanup!=="compact")cfgPairs.unshift(["retention.ms",String(ms)]);
   else cfgPairs.push(["delete.retention.ms","86400000"],["min.cleanable.dirty.ratio","0.5"],["segment.ms","3600000"]);
   if(cleanup==="compact,delete")cfgPairs.push(["delete.retention.ms","86400000"],["min.cleanable.dirty.ratio","0.5"]);
   var cliCfg=cfgPairs.map(function(kv){return "--config "+kv[0]+"="+kv[1];}).join(" ");
   var notes=[
     "- Partitions ("+parts+") cap consumer parallelism: at most one active consumer per partition in a group. Partitions can only increase later, and adding them breaks key ordering guarantees across the change."];
   if(parts>1000)notes.push("- WARNING: "+parts+" partitions is very high — each partition is files/handles/recovery time on every broker. Re-check throughput math before creating this.");
   if(rf===1)notes.push("- WARNING: replication factor 1 means one broker loss = data loss and downtime for this topic. Use RF>=3 in production.");
   else notes.push("- Replication factor "+rf+" needs at least "+rf+" brokers; min.insync.replicas="+minIsr+" with acks=all tolerates "+(rf-minIsr)+" broker loss(es) for writes.");
   if(compact)notes.push("- Compaction keeps the latest value per key: producers MUST set a key, and null-value tombstones delete keys after delete.retention.ms.");
   else notes.push("- Retention is time AND size — whichever limit hits first wins; set retention.bytes on hot topics.");
   var capacity=[];
   if(opts.rate!=null&&ms>0){
     var days=ms/86400000,logicalGB=opts.rate*86400*days/1024,storedGB=logicalGB*rf;
     capacity.push("# Capacity: "+opts.rate+" MB/s × "+days+" day(s) × RF "+rf,
       "#   Logical "+logicalGB.toFixed(1)+" GB, stored "+storedGB.toFixed(1)+" GB ("+(storedGB/1024).toFixed(2)+" TB) + ~5-10% index/segment overhead, before compression",
       "#   Per partition "+(storedGB/parts).toFixed(2)+" GB across replicas; ingest "+(opts.rate*86400/1024).toFixed(1)+" GB/day logical");
     if(opts.brokers)capacity.push("#   Per broker ("+opts.brokers+", balanced): "+(storedGB/opts.brokers).toFixed(1)+" GB, "+(parts*rf/opts.brokers).toFixed(1)+" replicas/broker");
     capacity.push("#   retention.bytes guardrail suggestion: "+Math.round(logicalGB*1024*1024*1024/parts)+" bytes/partition (caps disk if rate spikes; time retention then yields)");
   }
   if(compact&&opts.keys!=null){
     var vs=opts.valuesize||1024;
     var compactGB=opts.keys*vs/1073741824;
     capacity.push("# Compaction sizing: "+opts.keys.toLocaleString("en-US")+" keys × "+vs+" B avg value = "+compactGB.toFixed(2)+" GB logical steady-state, "+(compactGB*rf).toFixed(2)+" GB stored at RF "+rf,
       "#   Plus dirty headroom: min.cleanable.dirty.ratio=0.5 means up to ~2x before cleaning is forced; budget "+(compactGB*rf*2).toFixed(2)+" GB. Keys/partition ~"+Math.round(opts.keys/parts).toLocaleString("en-US")+".");
   }
   var durability=["# Durability scenarios (acks=all, min.insync.replicas="+minIsr+", RF "+rf+"):"];
   for(var loss=0;loss<=Math.min(rf,3);loss++){
     var isr=rf-loss;
     durability.push("#   Lose "+loss+" broker(s): ISR "+isr+" — "+(isr>=minIsr&&isr>0?"writes continue, no acknowledged data lost":isr>0?"writes BLOCK (ISR < min.insync) until a replica returns — availability traded for durability":"topic unavailable; data survives only if a replica disk returns"));
   }
   durability.push("#   acks=1 would keep writing through those losses but can lose acknowledged messages on leader crash; acks=0 can lose silently. Idempotent producer + acks=all is the safe default below.");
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
     "# Notes"].concat(notes).concat(capacity.length?[""].concat(capacity):[]).concat([""].concat(durability)).concat(["",
     "# Terraform (manage the topic as code, not as a CLI one-off)","",
     "resource \"kafka_topic\" \""+topic.replace(/[^A-Za-z0-9_]/g,"_")+"\" {",
     "  name               = \""+topic+"\"",
     "  partitions         = "+parts,
     "  replication_factor = "+rf,"",
     "  config = {",tfCfg,"  }","}","",
     "# Topic properties file (for kafka-configs.sh --add-config file)",
     props]).join("\n");
 })(__flex?__flex.native:inp);return __flex?__flex.note+"\n"+__out:__out;}});
