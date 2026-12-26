/* Stackpile tool: kafka-partitions (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("kafka-partitions",{id:"kafka-partitions",cat:"Data Engineering",name:"Kafka Partition Calculator",desc:"Estimate partitions from throughput and per-partition limits — the sizing conversation, with numbers.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="kpMBs">Target throughput (MB/s)</label><input type="number" id="kpMBs" value="50"></div><div><label class="f" for="kpPer">Per-partition throughput (MB/s)</label><input type="number" id="kpPer" value="10"></div><div><label class="f" for="kpCons">Consumer parallelism needed</label><input type="number" id="kpCons" value="12"></div></div><div class="row"><div><label class="f" for="kpRetention">Retention (days, optional)</label><input type="number" id="kpRetention" value=""></div><div><label class="f" for="kpRf">Replication factor (optional)</label><input type="number" id="kpRf" value=""></div><div><label class="f" for="kpBrokers">Brokers (optional)</label><input type="number" id="kpBrokers" value=""></div><div><label class="f" for="kpGrowth">Growth headroom % (optional)</label><input type="number" id="kpGrowth" value=""></div></div>',
 noInput:true,run:function(){
   function num(id,label,required,whole,allowZero){
     var raw=String(($(id)&&$(id).value)||"").trim();
     if(raw===""){if(required)throw new Error(label+" is required — enter a number greater than 0.");return null;}
     var v=Number(raw);
     if(!isFinite(v))throw new Error(label+" must be a number, got \""+raw+"\".");
     if(allowZero?v<0:v<=0)throw new Error(label+" must be "+(allowZero?"0 or more":"greater than 0")+", got "+v+".");
     if(whole&&Math.floor(v)!==v)throw new Error(label+" must be a whole number, got "+v+".");
     return v;
   }
   var t=num("kpMBs","Target throughput (MB/s)",true),
       per=num("kpPer","Per-partition throughput (MB/s)",true),
       cons=num("kpCons","Consumer parallelism needed",true,true);
   if(Math.floor(cons)!==cons)throw new Error("Consumer parallelism must be a whole number of consumers, got "+cons+" — partitions are integers, so round the consumer count up or down first.");
   var retention=num("kpRetention","Retention (days)",false),
       rf=num("kpRf","Replication factor",false,true),
       brokers=num("kpBrokers","Brokers",false,true),
       growth=num("kpGrowth","Growth headroom %",false,false,true);
   if(rf!==null&&rf>10)throw new Error("Replication factor "+rf+" is unrealistic (max 10 here) — check the input.");
   if(brokers!==null&&rf!==null&&rf>brokers)throw new Error("Replication factor "+rf+" exceeds broker count "+brokers+" — topic creation would fail; add brokers or lower RF.");
   var byT=Math.ceil(t/per),rec=Math.max(byT,cons);
   var fmt=function(n){return Math.round(n).toLocaleString("en-US");};
   var out=["Partitions for throughput: "+byT+" ("+t+" MB/s ÷ "+per+" MB/s per partition)",
     "Partitions for consumer parallelism: "+cons,
     "Recommended starting point: "+rec+" partitions"];
   if(growth!==null){
     var grown=Math.ceil(rec*(1+growth/100));
     out.push("With "+growth+"% growth headroom: "+grown+" partitions (partitions can only increase later, and adding them reshuffles key ordering — buying headroom now is cheaper than repartitioning).");
   }
   if(growth!==null&&growth>1000)out.push("⚠ Growth headroom of "+growth+"% is over 10x — check for a misplaced decimal (1000% = 11x the partitions) before creating that many.");
   if(retention!==null&&retention>3650)out.push("⚠ Retention of "+retention+" days is over 10 years — check the unit (days, not hours) before sizing storage for it.");
   if(retention!==null){
     var rfv=rf||3;
     var logicalGB=t*86400*retention/1024, storedGB=logicalGB*rfv;
     out.push("","Capacity at "+t+" MB/s × "+retention+" day(s) retention:",
       "  Logical data: "+logicalGB.toFixed(1)+" GB ("+(logicalGB/1024).toFixed(2)+" TB)",
       "  Stored with RF "+rfv+(rf===null?" (assumed — set RF for exact math)":"")+": "+storedGB.toFixed(1)+" GB ("+(storedGB/1024).toFixed(2)+" TB) before compression gains / index overhead (~5-10%)",
       "  Per partition: "+(logicalGB/rec).toFixed(2)+" GB logical, "+(storedGB/rec).toFixed(2)+" GB across replicas",
       "  Ingest per day: "+(t*86400/1024).toFixed(1)+" GB/day logical");
     if(brokers!==null)out.push("  Per broker ("+brokers+" brokers, balanced): "+(storedGB/brokers).toFixed(1)+" GB for this topic; replicas per broker "+(rec*rfv/brokers).toFixed(1));
     out.push("  Segment roll: at 1 GB segments a partition rolls every "+(1024/(t/rec)/3600).toFixed(1)+" h — very small/large values argue for segment.bytes tuning.");
   }
   if(brokers!==null){
     out.push("","Broker load: "+rec+" partitions × RF "+(rf||3)+" = "+fmt(rec*(rf||3))+" replicas, "+(rec*(rf||3)/brokers).toFixed(1)+" replicas/broker, "+(rec/brokers).toFixed(1)+" leaders/broker if balanced.");
     if(rec*(rf||3)/brokers>4000)out.push("⚠ Over ~4,000 replicas/broker: controller metadata, file handles and recovery time suffer — more brokers or fewer partitions.");
   }
   if(rf!==null){
     var minIsr=rf===1?1:rf-1;
     out.push("Durability: RF "+rf+" + min.insync.replicas="+minIsr+" + acks=all tolerates "+(rf-minIsr)+" broker loss(es) for writes; losing "+(rf-minIsr+1)+" blocks producers (by design — no silent data loss). RF 1 = one disk loss is data loss.");
   }
   if(rec>4000)out.push("","⚠ "+rec.toLocaleString()+" partitions is beyond what a Kafka cluster handles comfortably (roughly ~4,000 partitions per broker is a common ceiling, and every partition costs file handles, memory and leader-election time). Before accepting this number: raise the per-partition throughput (bigger batches, compression, faster disks), split the stream across topics, or accept that this throughput needs a much larger cluster — do not just create "+rec.toLocaleString()+" partitions.");
   else if(rec>500)out.push("","⚠ "+rec.toLocaleString()+" partitions is a lot: check the per-partition throughput assumption first (batching/compression usually raise it), and remember each partition is a directory of segment files on every replica broker.");
   else if(rec>100)out.push("","Note: "+rec+" partitions is already substantial — sanity-check the per-partition throughput before creating them, since partitions can only increase later.");
   if(per>t)out.push("","Note: one partition at "+per+" MB/s already covers the "+t+" MB/s target — the recommendation is driven by consumer parallelism, not throughput.");
   out.push("","Partitions can only increase later (never decrease) and re-keying reshuffles ordering — start at the recommendation, not at 100. Ordering is per-partition, per-key only.");
   return out.join("\n");
 }});
