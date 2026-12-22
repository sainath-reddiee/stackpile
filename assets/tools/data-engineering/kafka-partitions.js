/* Stackpile tool: kafka-partitions (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("kafka-partitions",{id:"kafka-partitions",cat:"Data Engineering",name:"Kafka Partition Calculator",desc:"Estimate partitions from throughput and per-partition limits — the sizing conversation, with numbers.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="kpMBs">Target throughput (MB/s)</label><input type="number" id="kpMBs" value="50"></div><div><label class="f" for="kpPer">Per-partition throughput (MB/s)</label><input type="number" id="kpPer" value="10"></div><div><label class="f" for="kpCons">Consumer parallelism needed</label><input type="number" id="kpCons" value="12"></div></div>',
 noInput:true,run:function(){
   function num(id,label){
     var raw=String(($(id)&&$(id).value)||"").trim();
     if(raw==="")throw new Error(label+" is required — enter a number greater than 0.");
     var v=Number(raw);
     if(!isFinite(v))throw new Error(label+" must be a number, got \""+raw+"\".");
     if(v<=0)throw new Error(label+" must be greater than 0, got "+v+".");
     return v;
   }
   var t=num("kpMBs","Target throughput (MB/s)"),
       per=num("kpPer","Per-partition throughput (MB/s)"),
       cons=num("kpCons","Consumer parallelism needed");
   if(Math.floor(cons)!==cons)throw new Error("Consumer parallelism must be a whole number of consumers, got "+cons+" — partitions are integers, so round the consumer count up or down first.");
   var byT=Math.ceil(t/per),rec=Math.max(byT,cons);
   var out=["Partitions for throughput: "+byT+" ("+t+" MB/s ÷ "+per+" MB/s per partition)",
     "Partitions for consumer parallelism: "+cons,
     "Recommended starting point: "+rec+" partitions"];
   if(rec>4000)out.push("","⚠ "+rec.toLocaleString()+" partitions is beyond what a Kafka cluster handles comfortably (roughly ~4,000 partitions per broker is a common ceiling, and every partition costs file handles, memory and leader-election time). Before accepting this number: raise the per-partition throughput (bigger batches, compression, faster disks), split the stream across topics, or accept that this throughput needs a much larger cluster — do not just create "+rec.toLocaleString()+" partitions.");
   else if(rec>500)out.push("","⚠ "+rec.toLocaleString()+" partitions is a lot: check the per-partition throughput assumption first (batching/compression usually raise it), and remember each partition is a directory of segment files on every replica broker.");
   else if(rec>100)out.push("","Note: "+rec+" partitions is already substantial — sanity-check the per-partition throughput before creating them, since partitions can only increase later.");
   if(per>t)out.push("","Note: one partition at "+per+" MB/s already covers the "+t+" MB/s target — the recommendation is driven by consumer parallelism, not throughput.");
   out.push("","Partitions can only increase later (never decrease) and re-keying reshuffles ordering — start at the recommendation, not at 100. Ordering is per-partition, per-key only.");
   return out.join("\n");
 }});
