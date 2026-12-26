/* Stackpile tool: spark-partition (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("spark-partition",{id:"spark-partition",cat:"Data Engineering",name:"Spark Partition & Shuffle Planner",desc:"How many partitions should this Spark job use? Data size, average row size and a target partition size in — partition count, rows per partition and the repartition / coalesce calls out. Pairs with the executor sizing calculator: partitions are the work, executors are the workers.",
 sample:"500 | 1 | 128",
 extras:'<div class="row"><div><label class="f" for="spCores">Total executor cores</label><input type="number" id="spCores" value="90"></div><div><label class="f" for="spWorkload">Workload</label><select id="spWorkload"><option value="join" selected>Join / aggregation (shuffle)</option><option value="write">Write / file output</option><option value="stream">Streaming micro-batch</option><option value="etl">ETL transform</option></select></div><div><label class="f" for="spAqe">Adaptive Query Execution</label><select id="spAqe"><option value="on" selected>On (Spark 3+ default)</option><option value="off">Off</option></select></div></div>',
 run:function(inp){
  function sel(id,def){var e=$(id);return e&&e.value?String(e.value):def;}
  var __raw=String(inp==null?"":inp).trim(),__note="";
  if(__raw&&__raw.indexOf("|")<0){
    var __sz=__raw.match(/([\d,]+(?:\.\d+)?)\s*(KiB|MiB|GiB|TiB|KB|MB|GB|TB|PB)\b/i);
    var __cores=__raw.match(/(\d+)\s*(?:executor\s*)?cores?\b/i);
    var __row=__raw.match(/([\d,]+(?:\.\d+)?)\s*(bytes?|KB|MB)\s*(?:\/\s*row|per row|rows?\b)/i);
    var __tgt=__raw.match(/(?:target|partition)[^0-9]{0,20}([\d,]+(?:\.\d+)?)\s*(MB|GB)\b/i);
    if(__sz){__raw=__sz[1]+" "+__sz[2]+" | "+(__row?__row[1]+" "+__row[2]:"1")+" | "+(__tgt?__tgt[1]+" "+__tgt[2]:"128")+(__cores?" | cores="+__cores[1]:"");
      __note="Detected: plain-English figures (data="+__sz[0]+(__cores?", cores="+__cores[1]:"")+"). Assumptions: "+(__row?"row size as given":"1 KB/row")+"; "+(__tgt?"target as given":"128 MB target partition")+".\n";}
  }
  var p=__raw.split("|").map(function(x){return x.trim();});
  if(p.length<3||p.length>4)throw new Error("Use: data size (500, 500 GB, 2 TB) | average row size KB | target partition MB [| options: cores=90, skew=user_id:40%, small=200MB, files=12000, key=user_id]");
  // Strict numbers: parseFloat("500GB") silently accepting garbage was the old bug.
  function sizeGB(raw){
    var m=raw.replace(/,/g,"").match(/^(\d+(?:\.\d+)?)\s*(KiB|MiB|GiB|TiB|PiB|KB|MB|GB|TB|PB)?$/i);
    if(!m)throw new Error("Data size '"+raw+"' is not a number with an optional unit — e.g. 500, 500 GB, 2 TB.");
    var mult={KB:1/1048576,KIB:1/1048576,MB:1/1024,MIB:1/1024,GB:1,GIB:1,TB:1024,TIB:1024,PB:1048576,PIB:1048576}[(m[2]||"GB").toUpperCase()];
    return parseFloat(m[1])*mult;
  }
  function posNum(raw,label,min,max){
    if(!/^\d+(?:\.\d+)?$/.test(raw))throw new Error(label+" must be a plain positive number — got '"+raw+"'.");
    var v=parseFloat(raw);
    if(v<min||v>max)throw new Error(label+" must be between "+min+" and "+max+" — got "+v+".");
    return v;
  }
  var gb=sizeGB(p[0]);
  if(!(gb>0))throw new Error("Data size must be greater than 0.");
  var __rm=p[1].replace(/,/g,"").match(/^(\d+(?:\.\d+)?)\s*(bytes?|B|KB|KiB|MB|MiB)?(?:\s*(?:\/\s*row|per row|rows?))?$/i);
  if(!__rm)throw new Error("Average row size must be a plain positive number (KB) or carry a unit — got '"+p[1]+"'. Example: 500 GB | 1 KB | 128 MB");
  var rowKb=parseFloat(__rm[1])*({b:1/1024,byte:1/1024,bytes:1/1024,kb:1,kib:1,mb:1024,mib:1024}[(__rm[2]||"kb").toLowerCase()]);
  if(rowKb<0.001||rowKb>1048576)throw new Error("Average row size (KB) must be between 0.001 and 1048576 — got "+rowKb+".");
  var __tm=p[2].replace(/,/g,"").match(/^(\d+(?:\.\d+)?)\s*(KB|KiB|MB|MiB|GB|GiB)?(?:\s*partitions?)?$/i);
  if(!__tm)throw new Error("Target partition size must be a plain positive number (MB) or carry a unit — got '"+p[2]+"'. Example: 500 GB | 1 KB | 128 MB");
  var tgtMb=parseFloat(__tm[1])*({kb:1/1024,kib:1/1024,mb:1,mib:1,gb:1024,gib:1024}[(__tm[2]||"mb").toLowerCase()]);
  if(tgtMb<1||tgtMb>8192)throw new Error("Target partition size (MB) must be between 1 and 8192 — got "+tgtMb+".");
  var coresRaw=sel("spCores","90"), workload=sel("spWorkload","join"), aqe=sel("spAqe","on")==="on";
  if(["join","write","stream","etl"].indexOf(workload)<0)throw new Error("Unknown workload '"+workload+"' — join, write, stream or etl.");
  var opts={};
  if(p[3]){
    p[3].split(",").map(function(x){return x.trim();}).filter(Boolean).forEach(function(kv){
      var m=kv.match(/^([a-z]+)=(.+)$/i);
      if(!m)throw new Error("Option '"+kv+"' should be key=value — cores=90, skew=user_id:40%, small=200MB, files=12000, key=user_id.");
      var k=m[1].toLowerCase();
      if(["cores","skew","small","files","key"].indexOf(k)<0)throw new Error("Unknown option '"+k+"' — use cores, skew, small, files or key.");
      if(opts[k]!==undefined)throw new Error("Option '"+k+"' given twice.");
      opts[k]=m[2].trim();
    });
  }
  var cores=opts.cores!==undefined?posNum(opts.cores,"Total executor cores",1,1000000):posNum(String(coresRaw),"Total executor cores",1,1000000);
  if(Math.floor(cores)!==cores)throw new Error("Total executor cores must be a whole number — got "+cores+".");
  var key=null;
  if(opts.key!==undefined){if(!/^[A-Za-z_][\w]*$/.test(opts.key))throw new Error("key '"+opts.key+"' is not a plain column identifier.");key=opts.key;}
  var skew=null;
  if(opts.skew!==undefined){
    var sm=opts.skew.match(/^([A-Za-z_][\w]*):(\d+(?:\.\d+)?)%$/);
    if(!sm)throw new Error("skew should look like skew=user_id:40% (hottest key's share of rows).");
    var pct=parseFloat(sm[2]);
    if(pct<=0||pct>=100)throw new Error("skew share must be between 0% and 100% (exclusive) — got "+pct+"%.");
    skew={col:sm[1],pct:pct};
    if(key&&key.toLowerCase()!==skew.col.toLowerCase())throw new Error("key="+key+" and skew column "+skew.col+" disagree — salting advice needs one join key.");
    key=skew.col;
  }
  var smallMB=null;
  if(opts.small!==undefined){
    var sgb=sizeGB(opts.small); smallMB=sgb*1024;
    if(!(smallMB>0))throw new Error("small= (small join side) must be greater than 0.");
  }
  var curFiles=null;
  if(opts.files!==undefined){curFiles=posNum(opts.files,"Current file count",1,1e12);if(Math.floor(curFiles)!==curFiles)throw new Error("files= must be a whole number.");}

  var totalMb=gb*1024, parts=Math.max(1,Math.ceil(totalMb/tgtMb));
  var rows=Math.floor(totalMb*1024/rowKb);
  var perPart=Math.floor(rows/parts);
  var actualMb=totalMb/parts;
  var waves=parts/cores;
  // Shuffle partitions: enough for ~2 waves at target size, rounded to a multiple of cores.
  var shuffle=Math.max(cores,Math.ceil(parts/cores)*cores);
  var out=["Data: "+gb+" GB ≈ "+rows.toLocaleString("en-US")+" rows at "+rowKb+" KB/row",
    "Partitions at "+tgtMb+" MB each: "+parts+"  (≈ "+perPart.toLocaleString("en-US")+" rows per partition, actual ≈ "+actualMb.toFixed(1)+" MB)",
    "Executor cores: "+cores+" → "+waves.toFixed(2)+" waves of tasks"+(waves<1?" — under one wave: most cores idle, lower the target size or accept it for small data":waves>20?" — many waves; fine if partitions stay ≥64 MB":""),
    ""];
  if(tgtMb<32)out.push("⚠ Target "+tgtMb+" MB is under ~32 MB: task scheduling/serialisation overhead will dominate. 128–256 MB is the usual band.");
  if(tgtMb>512)out.push("⚠ Target "+tgtMb+" MB is over 512 MB: one straggler task holds the stage hostage and spill risk climbs. 128–256 MB is the usual band.");
  if(parts>100000)out.push("⚠ "+parts.toLocaleString("en-US")+" partitions is a lot of tasks for one stage — driver scheduling and shuffle metadata become the bottleneck; raise the target size.");
  out.push("# Read / write at the planned size",
    key?"df = df.repartition("+parts+", \""+key+"\")   # full shuffle, co-locates the join key":"df = df.repartition("+parts+")            # full shuffle — use when redistributing by a new key",
    "df = df.coalesce("+Math.max(1,Math.floor(parts/4))+")               # no shuffle — use only to reduce count before a write",
    "");
  if(workload==="write"||workload==="etl"){
    out.push("# File output: one file per partition at write time",
      "Output files ≈ "+parts.toLocaleString("en-US")+" × ~"+actualMb.toFixed(0)+" MB. Aim 128–512 MB/file; fewer, larger files beat thousands of small ones for every reader.",
      "df.write"+(key?".partitionBy(\"<low-cardinality col>\")":"")+".parquet(path)  # partitionBy only on low-cardinality filter columns");
    if(curFiles!==null){
      var avgCur=totalMb/curFiles;
      out.push("Current layout: "+curFiles.toLocaleString("en-US")+" files averaging "+avgCur.toFixed(1)+" MB"+(avgCur<32?" — small-files problem: compact toward "+parts.toLocaleString("en-US")+" files ("+(curFiles/parts).toFixed(1)+"× fewer).":avgCur>512?" — files are oversized for parallel reads; split toward "+parts.toLocaleString("en-US")+".":" — already in the healthy band."));
    }
    out.push("");
  }
  out.push("# Shuffle partitions for joins / aggregations (separate knob from file partitions)",
    "spark.conf.set(\"spark.sql.shuffle.partitions\", \""+shuffle+"\")  # "+(shuffle/cores)+" wave(s) × "+cores+" cores");
  if(aqe){
    out.push("spark.conf.set(\"spark.sql.adaptive.enabled\", \"true\")",
      "spark.conf.set(\"spark.sql.adaptive.coalescePartitions.enabled\", \"true\")",
      "spark.conf.set(\"spark.sql.adaptive.advisoryPartitionSizeInBytes\", \""+Math.round(tgtMb*1048576)+"\")  # AQE coalesces small shuffle partitions toward "+tgtMb+" MB",
      "spark.conf.set(\"spark.sql.adaptive.skewJoin.enabled\", \"true\")",
      "# With AQE on, shuffle.partitions is a starting ceiling, not the final count — AQE merges",
      "# tiny partitions and splits skewed ones at runtime. Set it generously, not precisely.");
  }else{
    out.push("⚠ AQE off: shuffle.partitions is exact. Too low = giant spill-prone tasks; too high = thousands of tiny tasks. Revisit per stage size, or turn AQE on (Spark 3+).");
  }
  if(smallMB!==null){
    out.push("");
    if(smallMB<=256)out.push("# Broadcast join: small side "+smallMB.toFixed(0)+" MB fits the broadcast band",
      "spark.conf.set(\"spark.sql.autoBroadcastJoinThreshold\", \""+Math.round(smallMB*1048576)+"\")",
      "from pyspark.sql.functions import broadcast",
      "df = big.join(broadcast(small), \""+(key||"<key>")+"\")  # no shuffle of the big side at all");
    else out.push("⚠ Small side is "+smallMB.toFixed(0)+" MB — too big to broadcast safely (driver + every executor holds a copy). Use a sort-merge join at "+shuffle+" shuffle partitions"+(skew?", with salting below":"")+".");
  }
  if(skew){
    var hotMb=totalMb*skew.pct/100, hotRows=Math.floor(rows*skew.pct/100);
    var buckets=Math.max(2,Math.ceil(hotMb/tgtMb));
    out.push("",
      "# Skew: hottest "+skew.col+" value holds "+skew.pct+"% ≈ "+hotRows.toLocaleString("en-US")+" rows ≈ "+hotMb.toFixed(0)+" MB in ONE partition ("+(hotMb/tgtMb).toFixed(1)+"× target) — that task decides stage time.",
      "# Salt it into "+buckets+" buckets so each salted piece ≈ "+(hotMb/buckets).toFixed(0)+" MB:",
      "from pyspark.sql import functions as F",
      "big = big.withColumn(\"_salt\", (F.rand()*"+buckets+").cast(\"int\"))",
      "small = small.withColumn(\"_salt\", F.explode(F.sequence(F.lit(0), F.lit("+(buckets-1)+"))))  # replicate small side "+buckets+"×",
      "df = big.join(small, [\""+skew.col+"\", \"_salt\"]).drop(\"_salt\")",
      "# AQE skewJoin splits skewed partitions automatically for joins — try that first;",
      "# salting is for aggregations and when AQE's split factor is not enough.");
  }
  if(workload==="stream"){
    out.push("",
      "# Streaming: partitions = parallelism ceiling per micro-batch. Size for peak batch,",
      "# not average: if a batch is ~"+gb+" GB the plan above holds; if that is hourly volume,",
      "# divide by batches/hour first. Watch trigger interval vs batch duration, not just count.");
  }
  out.push("",
    "Rules of thumb:",
    "- Aim for 128–256 MB per partition in memory; under ~32 MB the task overhead dominates,",
    "  over ~1 GB a single straggler holds the stage hostage.",
    "- Partitions should be a small multiple of total executor cores, so waves stay even.",
    "- repartition() costs a shuffle; coalesce() does not — but coalesce can leave a few",
    "  giant partitions, so never coalesce below the target size before a join.");
  return __note+out.join("\n");
 }});
