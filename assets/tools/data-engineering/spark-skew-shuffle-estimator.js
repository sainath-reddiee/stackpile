/* Stackpile tool: spark-skew-shuffle-estimator (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("spark-skew-shuffle-estimator",{id:"spark-skew-shuffle-estimator",cat:"Data Engineering",name:"Spark Skew & Shuffle Estimator",desc:"Estimate shuffle volume, partition size and skew factor from data size, partitions and the largest key — with salting, AQE and broadcast math shown.",
 sample:"500 GB shuffle, 200 partitions, largest key is 18% of the data, 20 executors with 5 cores each, small table 8 GB",
 extras:'<div class="row"><div><label class="f" for="sskTargetMb">Target partition size (MB)</label><input type="number" id="sskTargetMb" value="128"></div><div><label class="f" for="sskBroadcastMb">Broadcast threshold (MB)</label><input type="number" id="sskBroadcastMb" value="10"></div></div><p class="hint">English stats or key=value: data_gb=500 partitions=200 largest_key_pct=18 executors=20 cores_per_executor=5 small_table_gb=8. Optional: rows=, avg_task_sec=, shuffle_fraction=, largest_partition_gb=.</p>',
 run:function(inp){
  var text=String(inp==null?"":inp).trim();
  if(!text)throw new Error("Describe the stage: data size (GB), partitions, largest key % — e.g. \"500 GB shuffle, 200 partitions, largest key 18%, 20 executors, 5 cores each\" or key=value lines.");
  function extraNum(id,def,label,min,max){
    var e=$(id),raw=e?String(e.value==null?"":e.value).trim():"";
    if(raw==="")return def;
    if(!/^\d+(\.\d+)?$/.test(raw))throw new Error(label+" must be a positive number — got '"+raw+"'.");
    var v=parseFloat(raw);
    if(v<min||v>max)throw new Error(label+" must be between "+min+" and "+max+" — got "+v+".");
    return v;
  }
  var targetMb=extraNum("sskTargetMb",128,"Target partition size (MB)",1,1048576);
  var broadcastMb=extraNum("sskBroadcastMb",10,"Broadcast threshold (MB)",0,1048576);

  var vals={},sources={};
  function set(key,value,source){
    if(value===null||value===undefined||!isFinite(value))return;
    if(vals[key]!==undefined&&Math.abs(vals[key]-value)>1e-9)
      throw new Error("Conflicting values for "+key+": "+vals[key]+" ("+sources[key]+") vs "+value+" ("+source+") — keep one; averaging two different stages' stats produces a confident wrong answer.");
    vals[key]=value;sources[key]=source;
  }
  function toGb(num,unit){
    var u=String(unit||"gb").toLowerCase();
    return (u==="tb"||u==="tib")?num*1024:(u==="mb"||u==="mib")?num/1024:(u==="kb"||u==="kib")?num/1048576:num;
  }
  var __knownKv={data_gb:1,shuffle_gb:1,data_tb:1,partition:1,partitions:1,largest_key_pct:1,hot_key_pct:1,key_pct:1,largest_partition_gb:1,executor:1,executors:1,cores_per_executor:1,executor_cores:1,total_cores:1,cores:1,small_table_gb:1,small_side_gb:1,join_side_gb:1,rows:1,avg_task_sec:1,median_task_sec:1,shuffle_fraction:1,compression_ratio:1};
  text.split(/[\s,;]+/).forEach(function(tok){var m=tok.match(/^([a-z_]+)=(-?[\d.]+)$/i);
    if(m&&!__knownKv[m[1].toLowerCase()])throw new Error("Unknown key '"+m[1].toLowerCase()+"' — known keys: "+Object.keys(__knownKv).join(", ")+". Nothing is silently ignored.");
    if(m&&parseFloat(m[2])<0)throw new Error("Key '"+m[1].toLowerCase()+"' must not be negative — got "+m[2]+".");});
  var __csvPct=null,__csvKey=null;
  var __lines=text.split(/\n/).map(function(x){return x.trim();}).filter(Boolean);
  if(__lines.length>=3&&/key|count/i.test(__lines[0])){
    var __rows=__lines.slice(1).map(function(l){var a=l.split(",");return [a[0],parseFloat(String(a[1]||"").replace(/,/g,""))];})
      .filter(function(r){return isFinite(r[1])&&r[1]>=0;});
    if(__rows.length>=2){var __tot=__rows.reduce(function(a,r){return a+r[1];},0);
      var __top=__rows.slice().sort(function(a,b){return b[1]-a[1];})[0];
      if(__tot>0){__csvPct=__top[1]/__tot*100;__csvKey=__top[0];}}
  }
  var t=" "+text.replace(/,/g,"")+" ";
  var m;

  // key=value pairs first (they are unambiguous)
  var kvRe=/\b(data_gb|shuffle_gb|data_tb|partitions?|largest_key_pct|hot_key_pct|key_pct|largest_partition_gb|executors?|cores_per_executor|executor_cores|total_cores|cores|small_table_gb|small_side_gb|join_side_gb|rows|avg_task_sec|median_task_sec|shuffle_fraction|compression_ratio)\s*[:=]\s*([\d.]+)\s*(%|gb|tb|mb)?/gi;
  while((m=kvRe.exec(t))){
    var k=m[1].toLowerCase(),v=parseFloat(m[2]);
    if(k==="data_gb"||k==="shuffle_gb")set("dataGb",v,k+"=");
    else if(k==="data_tb")set("dataGb",v*1024,k+"=");
    else if(k.indexOf("partition")===0&&k!=="largest_partition_gb")set("partitions",v,k+"=");
    else if(/key_pct$/.test(k))set("largestKeyPct",v,k+"=");
    else if(k==="largest_partition_gb")set("largestPartitionGb",v,k+"=");
    else if(k.indexOf("executor")===0&&k!=="executor_cores")set("executors",v,k+"=");
    else if(k==="cores_per_executor"||k==="executor_cores")set("coresPerExecutor",v,k+"=");
    else if(k==="total_cores"||k==="cores")set("totalCores",v,k+"=");
    else if(/small|join_side/.test(k))set("smallGb",v,k+"=");
    else if(k==="rows")set("rows",v,k+"=");
    else if(/task_sec/.test(k))set("avgTaskSec",v,k+"=");
    else if(k==="shuffle_fraction")set("shuffleFraction",v,k+"=");
    else if(k==="compression_ratio")set("compression",v,k+"=");
  }

  // English patterns run on text with key=value pairs removed, so
  // "data_gb=100 partitions=400" is not re-read as "100 partitions".
  var te=t.replace(/\b(?:data_gb|shuffle_gb|data_tb|partitions?|largest_key_pct|hot_key_pct|key_pct|largest_partition_gb|executors?|cores_per_executor|executor_cores|total_cores|cores|small_table_gb|small_side_gb|join_side_gb|rows|avg_task_sec|median_task_sec|shuffle_fraction|compression_ratio)\s*[:=]\s*[\d.]+\s*(?:%|gb|tb|mb)?/gi," ");
  t=te;
  if((m=t.match(/\b([\d.]+)\s*(tib|gib|mib|tb|gb|mb)\s*(?:of\s+)?(?:shuffle|data|input|stage)\b/i))||
     (m=t.match(/\b(?:shuffle|data|input|stage)(?:\s+size)?\s*(?:is|of|:|=)?\s*([\d.]+)\s*(tib|gib|mib|tb|gb|mb)\b/i)))
    set("dataGb",toGb(parseFloat(m[1]),m[2]),"English data size");
  if((m=t.match(/\b([\d.]+)\s*(?:shuffle\s+)?partitions?\b/i)))set("partitions",parseFloat(m[1]),"English partitions");
  if((m=t.match(/\b(?:largest|hottest|biggest|top|hot)\s+key[^%\d]{0,30}([\d.]+)\s*%/i))||
     (m=t.match(/\b([\d.]+)\s*%\s*(?:of\s+(?:the\s+)?(?:data|rows|shuffle)\s+)?(?:is\s+)?(?:one|a single|the largest|the hottest)\s+key/i)))
    set("largestKeyPct",parseFloat(m[1]),"English largest key %");
  if((m=t.match(/\b(?:largest|hottest|biggest|max(?:imum)?)\s+partition[^0-9]{0,20}([\d.]+)\s*(tib|gib|mib|tb|gb|mb)\b/i)))
    set("largestPartitionGb",toGb(parseFloat(m[1]),m[2]),"English largest partition");
  if((m=t.match(/\b([\d.]+)\s*executors?\b/i)))set("executors",parseFloat(m[1]),"English executors");
  if((m=t.match(/\b([\d.]+)\s*cores?\s*(?:each|per\s+executor|\/\s*executor)\b/i))||
     (m=t.match(/\bexecutors?\s+with\s+([\d.]+)\s*cores?\b/i)))
    set("coresPerExecutor",parseFloat(m[1]),"English cores/executor");
  else if((m=t.match(/\b([\d.]+)\s*(?:total\s+)?cores?\b/i)))set("totalCores",parseFloat(m[1]),"English cores");
  if((m=t.match(/\b(?:small(?:er)?\s+(?:table|side)|dimension(?:\s+table)?|lookup(?:\s+table)?)[^0-9]{0,20}([\d.]+)\s*(tib|gib|mib|tb|gb|mb)\b/i)))
    set("smallGb",toGb(parseFloat(m[1]),m[2]),"English small side");
  if((m=t.match(/\b([\d.]+)\s*(billion|million|b|m|k)?\s*rows?\b/i))){
    var mult={billion:1e9,million:1e6,b:1e9,m:1e6,k:1e3}[(m[2]||"").toLowerCase()]||1;
    set("rows",parseFloat(m[1])*mult,"English rows");
  }
  if((m=t.match(/\b(?:avg|average|median)\s+task[^0-9]{0,20}([\d.]+)\s*(?:s|sec|seconds?)\b/i)))
    set("avgTaskSec",parseFloat(m[1]),"English avg task time");

  if(vals.dataGb===undefined){
    var __bare=t.match(/\b([\d.]+)\s*(tib|gib|mib|tb|gb|mb)\b/i);
    if(__bare)set("dataGb",toGb(parseFloat(__bare[1]),__bare[2]),"English bare size (assumed data/shuffle size)");
  }
  if(__csvPct!==null)set("largestKeyPct",Math.round(__csvPct*100)/100,"CSV key counts (hottest key '"+__csvKey+"')");
  if(vals.dataGb===undefined&&__csvPct!==null)
    throw new Error("Detected: CSV key counts — hottest key '"+__csvKey+"' is "+(Math.round(__csvPct*100)/100)+"% of rows. Add data size + partitions, e.g. data_gb=500 partitions=200 largest_key_pct="+(Math.round(__csvPct*100)/100));
  if(vals.dataGb===undefined)
    throw new Error("No data/shuffle size found in: \""+text.slice(0,120)+"\". The estimate needs it: add e.g. \"500 GB shuffle\" or data_gb=500, plus partitions and the largest key's share (\"largest key 18%\").");
  var assumptions=[];
  if(vals.partitions===undefined){vals.partitions=200;assumptions.push("partitions not given — assumed 200 (Spark's spark.sql.shuffle.partitions default). If AQE coalescing is on, the real post-shuffle count may be far lower.");}
  // Validate ranges loudly.
  function range(key,label,min,max,integer){
    var v=vals[key];if(v===undefined)return;
    if(integer&&Math.floor(v)!==v)throw new Error(label+" must be a whole number — got "+v+".");
    if(v<min||v>max)throw new Error(label+" must be between "+min+" and "+max+" — got "+v+". Check for a unit slip (MB vs GB, fraction vs percent).");
  }
  range("dataGb","Data size (GB)",0.000001,10485760,false);
  range("partitions","Partitions",1,1000000,true);
  range("largestKeyPct","Largest key %",0.000001,100,false);
  range("largestPartitionGb","Largest partition (GB)",0.000001,10485760,false);
  range("executors","Executors",1,100000,true);
  range("coresPerExecutor","Cores per executor",1,128,true);
  range("totalCores","Total cores",1,1000000,true);
  range("smallGb","Small side (GB)",0,10485760,false);
  range("rows","Rows",1,1e15,false);
  range("avgTaskSec","Avg task seconds",0.001,86400,false);
  range("shuffleFraction","Shuffle fraction",0.000001,1,false);
  range("compression","Compression ratio",0.01,1,false);
  if(vals.largestPartitionGb!==undefined&&vals.largestPartitionGb>vals.dataGb)
    throw new Error("Largest partition ("+vals.largestPartitionGb+" GB) is bigger than the whole dataset ("+vals.dataGb+" GB) — one of the two numbers (or its unit) is wrong.");
  if(vals.executors!==undefined&&vals.coresPerExecutor!==undefined&&vals.totalCores!==undefined&&
     vals.executors*vals.coresPerExecutor!==vals.totalCores)
    throw new Error("Executor math conflicts: "+vals.executors+" executors × "+vals.coresPerExecutor+" cores = "+(vals.executors*vals.coresPerExecutor)+", but total cores given as "+vals.totalCores+". Fix one.");

  var dataGb=vals.dataGb,partitions=vals.partitions;
  var shuffleFraction=vals.shuffleFraction!==undefined?vals.shuffleFraction:1;
  var compression=vals.compression!==undefined?vals.compression:1;
  if(vals.shuffleFraction===undefined)assumptions.push("shuffle volume = data size (shuffle_fraction=1). For a join/aggregation where only some columns/rows shuffle, pass shuffle_fraction= to scale it.");
  if(vals.compression===undefined)assumptions.push("no compression factor applied — shuffle bytes on disk/network are usually compressed (lz4/zstd), so real transfer is often 2-4× smaller; pass compression_ratio=0.3 etc. if you know it.");
  var shuffleGb=dataGb*shuffleFraction*compression;
  var avgPartMb=shuffleGb*1024/partitions;
  var idealPartitions=Math.max(1,Math.ceil(shuffleGb*1024/targetMb));
  var totalCores=vals.totalCores!==undefined?vals.totalCores:
    (vals.executors!==undefined&&vals.coresPerExecutor!==undefined?vals.executors*vals.coresPerExecutor:undefined);

  var hotGb=null,hotBasis=null;
  if(vals.largestKeyPct!==undefined){hotGb=shuffleGb*vals.largestKeyPct/100;hotBasis="largest key = "+vals.largestKeyPct+"% × "+fmt(shuffleGb)+" GB shuffle";}
  if(vals.largestPartitionGb!==undefined){
    var lpGb=vals.largestPartitionGb*shuffleFraction*compression;
    if(hotGb!==null&&Math.abs(lpGb-hotGb)/Math.max(lpGb,hotGb)>0.5)
      assumptions.push("largest partition ("+fmt(lpGb)+" GB) and largest key ("+fmt(hotGb)+" GB) differ a lot — the partition figure is used for the hot-partition math since it is what a task actually processes; the gap is other keys hashing into the same partition.");
    hotGb=Math.max(hotGb||0,lpGb);hotBasis="largest partition "+fmt(lpGb)+" GB";
  }
  function fmt(x){return String(parseFloat((x>=100?Math.round(x):x>=10?x.toFixed(1):x>=1?x.toFixed(2):x.toFixed(3))));}
  function fmtMb(mb){return mb>=1024?fmt(mb/1024)+" GB":mb>=1?fmt(mb)+" MB":fmt(mb*1024)+" KB";}

  var out=["Detected: "+fmt(dataGb)+" GB data, "+partitions.toLocaleString("en-US")+" partitions"+
    (vals.largestKeyPct!==undefined?", largest key "+vals.largestKeyPct+"%":"")+
    (vals.largestPartitionGb!==undefined?", largest partition "+fmt(vals.largestPartitionGb)+" GB":"")+
    (vals.executors!==undefined?", "+vals.executors+" executors":"")+
    (totalCores!==undefined?" ("+totalCores.toLocaleString("en-US")+" cores)":"")+
    (vals.smallGb!==undefined?", small side "+fmt(vals.smallGb)+" GB":"")+"."];
  assumptions.forEach(function(a){out.push("Assumption: "+a);});
  out.push("",
    "Shuffle estimate: "+fmt(shuffleGb)+" GB written + "+fmt(shuffleGb)+" GB read = "+fmt(shuffleGb*2)+" GB total shuffle IO"+
    (shuffleFraction!==1||compression!==1?" ("+fmt(dataGb)+" GB × fraction "+shuffleFraction+" × compression "+compression+")":"")+
    (vals.executors?" — ~"+fmt(shuffleGb/vals.executors)+" GB written per executor if balanced":"")+".",
    "Average partition: "+fmt(shuffleGb)+" GB / "+partitions.toLocaleString("en-US")+" = "+fmtMb(avgPartMb)+
    (avgPartMb>targetMb*2?" — over 2× the "+targetMb+" MB target: tasks are fat, spill/GC risk. Partitions for ~"+targetMb+" MB: "+idealPartitions.toLocaleString("en-US")+" (spark.sql.shuffle.partitions="+idealPartitions+"), subject to the skew warning below.":
     avgPartMb<targetMb/4?" — under a quarter of the "+targetMb+" MB target: too many small tasks, scheduler overhead dominates. Partitions for ~"+targetMb+" MB: "+idealPartitions.toLocaleString("en-US")+", or let AQE coalesce (spark.sql.adaptive.coalescePartitions.enabled=true).":
     " — in a healthy range around the "+targetMb+" MB target (ideal ≈ "+idealPartitions.toLocaleString("en-US")+" partitions)."));
  if(vals.rows)out.push("Row size check: "+fmt(dataGb)+" GB / "+vals.rows.toLocaleString("en-US")+" rows ≈ "+Math.round(dataGb*1e9/vals.rows).toLocaleString("en-US")+" bytes/row; ~"+Math.round(vals.rows/partitions).toLocaleString("en-US")+" rows per partition on average.");
  if(totalCores){
    var waves=partitions/totalCores;
    out.push("Parallelism: "+partitions.toLocaleString("en-US")+" tasks on "+totalCores.toLocaleString("en-US")+" cores = "+waves.toFixed(2)+" wave(s)"+
      (partitions<totalCores?" — fewer tasks than cores: "+(totalCores-partitions)+" core(s) idle in this stage no matter what. Raise partitions toward "+idealPartitions.toLocaleString("en-US")+" (or at least "+totalCores+").":
       waves<2?" — under 2 waves: one straggler task sets the stage time. 2-4× cores in partitions smooths variance.":
       " — enough waves to smooth variance, if no single partition dominates (below)."));
  }

  if(hotGb===null){
    out.push("",
      "Skew: UNKNOWN — no largest-key % or largest-partition size was given, so the math above assumes a uniform key distribution. That is the assumption skew breaks: one key with share p lands entirely in one partition, making it p × "+partitions+" = "+(0.01*partitions).toFixed(1)+"× the average partition per 1% of data. Get the number from the Spark UI (max vs median shuffle read per task) or: SELECT key, COUNT(*) c FROM t GROUP BY key ORDER BY c DESC LIMIT 10 — then re-run with largest_key_pct=.");
  }else{
    var skewFactor=hotGb*1024/avgPartMb;
    out.push("",
      "Skew: hottest partition ≥ "+fmt(hotGb)+" GB ("+hotBasis+"; other keys hashing to the same partition only add to it).",
      "Skew factor: "+fmt(hotGb)+" GB hot vs "+fmtMb(avgPartMb)+" average = "+skewFactor.toFixed(1)+"× the average partition. The stage cannot finish faster than this one task, however many executors you add — the other "+(partitions-1).toLocaleString("en-US")+" tasks finishing early just idle.",
      skewFactor>=10?"Verdict: SEVERE skew (≥10×). Raising spark.sql.shuffle.partitions does NOT help — a single key always hashes to one partition. Fix the key distribution (below), not the partition count.":
      skewFactor>=3?"Verdict: material skew (3-10×). AQE skew handling or salting should pay for itself; more partitions alone will not split the hot key.":
      skewFactor>=1.5?"Verdict: mild skew (1.5-3×). AQE + sane partition count is probably enough; salting is likely over-engineering.":
      "Verdict: no meaningful skew (<1.5×) — tune partition count/parallelism, not the key.");
    if(vals.avgTaskSec!==undefined)
      out.push("Time math (linear-in-bytes assumption): avg task "+vals.avgTaskSec+"s × skew "+skewFactor.toFixed(1)+"× ≈ "+fmt(vals.avgTaskSec*skewFactor)+"s for the hot task — that is the stage's floor even with infinite cores.");
    // Salting math
    var saltBuckets=Math.max(1,Math.ceil(hotGb*1024/targetMb));
    out.push("",
      "Salting math: to bring the hot key's "+fmt(hotGb)+" GB down to ~"+targetMb+" MB pieces needs ceil("+fmt(hotGb*1024)+" MB / "+targetMb+" MB) = "+saltBuckets.toLocaleString("en-US")+" salt bucket(s).");
    if(saltBuckets<=1)out.push("  Hot key already fits the target size — no salting needed.");
    else if(saltBuckets<=100)out.push(
      "  Salt the skewed side: key' = concat(key, '_', floor(rand()*"+saltBuckets+")); replicate the other side "+saltBuckets+"× (explode(array(0.."+(saltBuckets-1)+"))) and join on key'. Cost: the other side's shuffle grows "+saltBuckets+"× — worth it only if that side is much smaller than "+fmt(hotGb)+" GB. For aggregation, partial-aggregate by (key, salt) then re-aggregate by key.");
    else out.push(
      "  ⚠ "+saltBuckets.toLocaleString("en-US")+" buckets is impractical as a blanket salt (the other side replicates "+saltBuckets.toLocaleString("en-US")+"×). Better: isolate the hot key(s) — filter them out, process/broadcast-join that slice separately, union with the normal path; or pre-aggregate before the shuffle so the hot key arrives pre-combined.");
    // AQE
    var aqeThresholdMb=256;
    out.push("",
      "AQE skew join: "+(hotGb*1024>aqeThresholdMb&&skewFactor>5?
        "this stage qualifies on the defaults (hot partition "+fmtMb(hotGb*1024)+" > 256 MB threshold and "+skewFactor.toFixed(1)+"× > 5× factor) — AQE will split the skewed partition in a sort-merge join:":
        "defaults would NOT trigger yet (needs hot partition > 256 MB AND > 5× the median; here "+fmtMb(hotGb*1024)+" and ~"+skewFactor.toFixed(1)+"× vs average) — lower the threshold/factor below, or fix it with salting:"),
      "  spark.sql.adaptive.enabled=true",
      "  spark.sql.adaptive.skewJoin.enabled=true",
      "  spark.sql.adaptive.skewJoin.skewedPartitionFactor=5",
      "  spark.sql.adaptive.skewJoin.skewedPartitionThresholdInBytes=256MB",
      "  Note: AQE skew splitting helps joins; a skewed GROUP BY still sends one key to one reducer — pre-aggregate or salt for aggregations.");
  }

  out.push("");
  if(vals.smallGb!==undefined){
    var smallMb=vals.smallGb*1024;
    if(smallMb<=broadcastMb)
      out.push("Broadcast: small side "+fmtMb(smallMb)+" ≤ threshold "+broadcastMb+" MB — broadcast it and skip the big shuffle entirely: spark.sql.autoBroadcastJoinThreshold="+Math.ceil(smallMb)+"MB (or hint /*+ BROADCAST(small) */). The "+fmt(shuffleGb)+" GB shuffle above mostly disappears; every executor holds a "+fmtMb(smallMb)+" copy.");
    else if(smallMb<=100)
      out.push("Broadcast: small side "+fmtMb(smallMb)+" exceeds the "+broadcastMb+" MB default threshold but is in the range teams often broadcast deliberately (≤~100 MB) IF executor memory has room for a copy plus build-side hash table (~2-3× the raw size, so budget ~"+fmtMb(smallMb*3)+" per executor). Try /*+ BROADCAST(small) */ and watch executor memory/GC; the prize is deleting most of the "+fmt(shuffleGb)+" GB shuffle.");
    else
      out.push("Broadcast: small side "+fmtMb(smallMb)+" is too big to broadcast safely (>~100 MB; hash table alone would need ~"+fmtMb(smallMb*3)+" per executor). Keep the shuffle join and attack skew/partition count instead.");
  }else{
    out.push("Broadcast check: no small-side size given. If the other join side is ≤ "+broadcastMb+" MB (spark.sql.autoBroadcastJoinThreshold default), broadcasting deletes this shuffle — pass small_table_gb= to check. Between "+broadcastMb+" MB and ~100 MB it is a deliberate, memory-checked choice, not a default.");
  }
  return out.join("\n");
 }});
