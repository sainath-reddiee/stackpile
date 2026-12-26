/* Stackpile tool: spark-sizing (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("spark-sizing",{id:"spark-sizing",cat:"Data Engineering",name:"Spark Executor Sizing Calculator",desc:"The standard Spark executor recipe — 5 cores per executor, one core and ~1 GB per node left for the OS — from your cluster's nodes, cores and RAM.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="spkNodes">Worker nodes</label><input type="number" id="spkNodes" value="6"></div><div><label class="f" for="spkCores">Cores per node</label><input type="number" id="spkCores" value="16"></div><div><label class="f" for="spkRam">RAM per node (GB)</label><input type="number" id="spkRam" value="64"></div></div><div class="row"><div><label class="f" for="spkPerExec">Target cores / executor</label><select id="spkPerExec"><option value="5" selected>5 (standard)</option><option value="4">4</option><option value="3">3</option><option value="2">2 (memory-heavy)</option></select></div><div><label class="f" for="spkDyn">Dynamic allocation</label><select id="spkDyn"><option value="off" selected>Off — fixed instances</option><option value="on">On — min/max executors</option></select></div></div><div class="row"><div><label class="f" for="spkPreset">Cloud instance preset (per worker)</label><select id="spkPreset"><option value="custom" selected>Custom cores/RAM above</option><option value="m5.4xlarge">AWS m5.4xlarge — 16 vCPU / 64 GiB</option><option value="r5.4xlarge">AWS r5.4xlarge — 16 vCPU / 128 GiB</option><option value="c5.9xlarge">AWS c5.9xlarge — 36 vCPU / 72 GiB</option><option value="m5.8xlarge">AWS m5.8xlarge — 32 vCPU / 128 GiB</option><option value="n2-standard-16">GCP n2-standard-16 — 16 vCPU / 64 GB</option><option value="n2-highmem-16">GCP n2-highmem-16 — 16 vCPU / 128 GB</option></select></div><div><label class="f" for="spkWorkload">Workload</label><select id="spkWorkload"><option value="etl" selected>ETL / SQL</option><option value="shuffle">Shuffle-heavy joins</option><option value="ml">ML / iterative (cache-heavy)</option><option value="stream">Streaming</option></select></div></div>',
 noInput:true,run:function(inp){
  function num(id,label,min,max,integer){
    var e=$(id),raw=e?String(e.value).trim():"";
    if(!/^\d+(\.\d+)?$/.test(raw))throw new Error(label+" must be a positive number — got '"+(raw||"(empty)")+"'.");
    var v=parseFloat(raw);
    if(integer&&Math.floor(v)!==v)throw new Error(label+" must be a whole number — got "+raw+".");
    if(v<min||v>max)throw new Error(label+" must be between "+min+" and "+max+" — got "+raw+".");
    return v;
  }
  function sel(id,def){var e=$(id);return e&&e.value?String(e.value):def;}
  var PRESETS={"m5.4xlarge":[16,64],"r5.4xlarge":[16,128],"c5.9xlarge":[36,72],"m5.8xlarge":[32,128],"n2-standard-16":[16,64],"n2-highmem-16":[16,128]};
  var preset=sel("spkPreset","custom"), workload=sel("spkWorkload","etl");
  if(preset!=="custom"&&!PRESETS[preset])throw new Error("Unknown instance preset '"+preset+"'.");
  if(["etl","shuffle","ml","stream"].indexOf(workload)<0)throw new Error("Unknown workload '"+workload+"' — etl, shuffle, ml or stream.");
  var __note="",__ov={};
  var __raw=String(inp==null?"":inp).trim();
  if(__raw){
    var __kv={};__raw.split(/[\s,;]+/).forEach(function(tok){var m=tok.match(/^([a-z_]+)=(-?[\d.]+)$/i);if(m)__kv[m[1].toLowerCase()]=m[2];});
    function __pick(keys,re){for(var i=0;i<keys.length;i++)if(__kv[keys[i]]!==undefined)return __kv[keys[i]];
      var m=__raw.match(re);return m?m[1]:undefined;}
    __ov.nodes=__pick(["nodes","workers","worker_nodes"],/(\d+)\s*(?:worker\s*)?nodes?\b/i);
    __ov.cores=__pick(["cores","cores_per_node","vcpu"],/(\d+)\s*(?:v?cores?|vcpu)\b/i);
    __ov.ram=__pick(["ram","ram_gb","memory","memory_gb"],/([\d.]+)\s*(?:GB|GiB)\s*(?:RAM|memory)?\b/i);
    __ov.target=__pick(["cores_per_executor","target"],/(\d+)\s*cores?\s*(?:per|\/)\s*executor/i);
    if(__ov.nodes===undefined&&__ov.cores===undefined&&__ov.ram===undefined)
      throw new Error("Could not read cluster figures from text input — it is NOT ignored. Use the form fields, or text like: 2 nodes, 8 cores, 32 GB RAM each (or nodes=2 cores=8 ram_gb=32).");
    __note="Detected: text input overrides form fields ("+Object.keys(__ov).filter(function(k){return __ov[k]!==undefined;}).map(function(k){return k+"="+__ov[k];}).join(", ")+").\n";
    if(__ov.cores!==undefined||__ov.ram!==undefined)preset="custom";
  }
  function __numOv(v,id,label,min,max,integer){
    if(v===undefined)return num(id,label,min,max,integer);
    if(!/^\d+(\.\d+)?$/.test(String(v)))throw new Error(label+" must be a positive number — got '"+v+"'.");
    var x=parseFloat(v);if(integer&&Math.floor(x)!==x)throw new Error(label+" must be a whole number — got "+v+".");
    if(x<min||x>max)throw new Error(label+" must be between "+min+" and "+max+" — got "+v+".");return x;}
  if(["off","on"].indexOf(sel("spkDyn","off"))<0)throw new Error("Dynamic allocation must be off or on — got '"+sel("spkDyn","off")+"'.");
  var n=__numOv(__ov.nodes,"spkNodes","Worker nodes",1,10000,true),
      c=preset==="custom"?__numOv(__ov.cores,"spkCores","Cores per node",1,512,true):PRESETS[preset][0],
      r=preset==="custom"?__numOv(__ov.ram,"spkRam","RAM per node (GB)",1,8192,false):PRESETS[preset][1],
      target=__ov.target!==undefined?parseInt(__ov.target,10):parseInt(sel("spkPerExec","5"),10),
      dyn=sel("spkDyn","off")==="on";
  if([2,3,4,5].indexOf(target)<0)throw new Error("Target cores / executor must be 2, 3, 4 or 5.");
  /* Reserve 1 core + 1 GB for OS/YARN only when the node can afford it. */
  var coreReserve=c>=4?1:0, ramReserve=r>=8?1:Math.min(0.5,r/4);
  var usableCores=c-coreReserve, usableRam=r-ramReserve;
  /* An executor needs at least ~2 GB (heap + overhead) to be worth running. */
  var byCores=Math.max(1,Math.floor(usableCores/target));
  var byRam=Math.max(1,Math.floor(usableRam/2));
  var perNode=Math.min(byCores,byRam);
  var execCores=Math.min(target,Math.floor(usableCores/perNode));
  if(execCores<1)execCores=1;
  var execs=perNode*n;
  var memPer=usableRam/perNode;
  var overFrac={etl:0.1,shuffle:0.2,ml:0.15,stream:0.2}[workload];
  var over=Math.max(0.384,memPer*overFrac);
  var heap=memPer-over;
  if(heap<0.5)throw new Error("Only "+memPer.toFixed(2)+" GB per executor fits on a "+r+" GB node — add RAM or use fewer, larger nodes. Minimum workable is ~1 GB heap + overhead per executor.");
  function gb(x){return x>=10?String(Math.floor(x)):x.toFixed(1).replace(/\.0$/,"");}
  var heapS=gb(heap)+"g",overS=over>=1?gb(over)+"g":Math.round(over*1024)+"m";
  var warnings=[];
  if(byRam<byCores)warnings.push("Memory-bound: cores alone allow "+byCores+" executors/node, but "+r+" GB RAM only fits "+perNode+" at >=2 GB each. "+(usableCores-perNode*execCores)+" cores/node stay idle — bigger-RAM nodes or fewer cores/node would balance this.");
  if(execCores<target)warnings.push("Executor cores capped at "+execCores+" (node has "+c+" cores) — the "+target+"-core recipe does not fit this node.");
  if(perNode===1&&n===1)warnings.push("Single executor on a single node: fine for dev, no parallelism or fault tolerance.");
  var lines=[
    "Executors per node: "+perNode+"  ("+c+" cores"+(coreReserve?" − 1 for the OS":"")+", "+target+" cores/executor target"+(byRam<byCores?", capped by RAM":"")+")",
    "Total executors: "+execs+" across "+n+" worker node"+(n===1?"":"s")+"  ("+(execs*execCores)+" executor cores)",
    "Memory per executor: "+memPer.toFixed(1)+" GB → heap "+heapS+" + overhead "+overS+"  (node check: "+perNode+" × "+memPer.toFixed(1)+" GB + "+ramReserve+" GB OS = "+r+" GB)",
    ""
  ];
  if(dyn){
    lines.push("--conf spark.dynamicAllocation.enabled=true \\",
      "--conf spark.dynamicAllocation.minExecutors="+Math.max(1,Math.floor(execs/4))+" \\",
      "--conf spark.dynamicAllocation.maxExecutors="+execs+" \\",
      "--conf spark.dynamicAllocation.initialExecutors="+Math.max(1,Math.floor(execs/2))+" \\");
  }else{
    lines.push("--conf spark.executor.instances="+execs+" \\");
  }
  var drvCores=Math.min(4,Math.max(1,execCores)), drvMem=Math.min(32,Math.max(2,Math.ceil(execs/25)*2));
  lines.push("--conf spark.executor.cores="+execCores+" \\",
    "--conf spark.executor.memory="+heapS+" \\",
    "--conf spark.executor.memoryOverhead="+overS+" \\",
    "--conf spark.driver.cores="+drvCores+" \\",
    "--conf spark.driver.memory="+drvMem+"g \\",
    "--conf spark.driver.memoryOverhead="+Math.max(384,Math.round(drvMem*102.4))+"m \\",
    "--conf spark.sql.shuffle.partitions="+(execs*execCores*2),
    "");
  if(preset!=="custom")lines.splice(3,0,"Instance preset: "+preset+" ("+c+" vCPU / "+r+" GB per worker) — cores/RAM fields ignored.");
  lines.push("Memory split per executor: heap "+heapS+" (unified region ~"+(heap*0.6).toFixed(1)+" GB execution+storage at memory.fraction=0.6, storage share ~"+(heap*0.3).toFixed(1)+" GB) + overhead "+overS+" ("+Math.round(overFrac*100)+"% for "+workload+" — off-heap, shuffle buffers, native libs).",
    "Driver: "+drvCores+" cores / "+drvMem+"g heap — sized for "+execs+" executors' task metadata"+(workload==="ml"?" and model broadcast; collect() of big results still OOMs any driver":"")+"; raise it if you collect() large results or run many concurrent jobs.",
    heap>=8?"GC: heap ≥8 GB — use G1GC: --conf spark.executor.extraJavaOptions=\"-XX:+UseG1GC -XX:InitiatingHeapOccupancyPercent=35\" (and the same for the driver). Watch GC time in the Spark UI; >10% of task time = shrink heap per executor (more, smaller executors) before tuning flags."
          :"GC: heap under 8 GB — default G1GC on modern JDKs is fine; watch GC time in the Spark UI before tuning flags.");
  if(dyn)lines.push("Dynamic allocation needs shuffle data to survive executor removal: enable the external shuffle service (YARN) or spark.dynamicAllocation.shuffleTracking.enabled=true (Kubernetes/standalone), else removed executors force stage recomputation.",
    "executorIdleTimeout defaults can thrash on bursty stages — set spark.dynamicAllocation.executorIdleTimeout=120s+ for shuffle-heavy jobs.");
  if(workload==="stream")lines.push("Streaming: fixed executors usually beat dynamic allocation (state stores + receivers dislike churn) — if you keep dynamic allocation on, set minExecutors to cover peak state, not average load.");
  lines.push("");
  warnings.forEach(function(w){lines.push("⚠ "+w);});
  if(warnings.length)lines.push("");
  lines.push("Why ~5 cores: storage throughput peaks around 5 concurrent tasks per executor;",
    "more cores per executor mostly buys garbage-collection pain. Shuffle partitions",
    "start at 2× total executor cores; raise for skew, lower for small stages.");
  return __note+lines.join("\n");
}});
