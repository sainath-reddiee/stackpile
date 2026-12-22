/* Stackpile tool: spark-sizing (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("spark-sizing",{id:"spark-sizing",cat:"Data Engineering",name:"Spark Executor Sizing Calculator",desc:"The standard Spark executor recipe — 5 cores per executor, one core and ~1 GB per node left for the OS — from your cluster's nodes, cores and RAM.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="spkNodes">Worker nodes</label><input type="number" id="spkNodes" value="6"></div><div><label class="f" for="spkCores">Cores per node</label><input type="number" id="spkCores" value="16"></div><div><label class="f" for="spkRam">RAM per node (GB)</label><input type="number" id="spkRam" value="64"></div></div><div class="row"><div><label class="f" for="spkPerExec">Target cores / executor</label><select id="spkPerExec"><option value="5" selected>5 (standard)</option><option value="4">4</option><option value="3">3</option><option value="2">2 (memory-heavy)</option></select></div><div><label class="f" for="spkDyn">Dynamic allocation</label><select id="spkDyn"><option value="off" selected>Off — fixed instances</option><option value="on">On — min/max executors</option></select></div></div>',
 noInput:true,run:function(){
  function num(id,label,min,max,integer){
    var e=$(id),raw=e?String(e.value).trim():"";
    if(!/^\d+(\.\d+)?$/.test(raw))throw new Error(label+" must be a positive number — got '"+(raw||"(empty)")+"'.");
    var v=parseFloat(raw);
    if(integer&&Math.floor(v)!==v)throw new Error(label+" must be a whole number — got "+raw+".");
    if(v<min||v>max)throw new Error(label+" must be between "+min+" and "+max+" — got "+raw+".");
    return v;
  }
  function sel(id,def){var e=$(id);return e&&e.value?String(e.value):def;}
  var n=num("spkNodes","Worker nodes",1,10000,true),
      c=num("spkCores","Cores per node",1,512,true),
      r=num("spkRam","RAM per node (GB)",1,8192,false),
      target=parseInt(sel("spkPerExec","5"),10),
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
  var over=Math.max(0.384,memPer*0.1);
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
  lines.push("--conf spark.executor.cores="+execCores+" \\",
    "--conf spark.executor.memory="+heapS+" \\",
    "--conf spark.executor.memoryOverhead="+overS+" \\",
    "--conf spark.sql.shuffle.partitions="+(execs*execCores*2),
    "");
  warnings.forEach(function(w){lines.push("⚠ "+w);});
  if(warnings.length)lines.push("");
  lines.push("Why ~5 cores: storage throughput peaks around 5 concurrent tasks per executor;",
    "more cores per executor mostly buys garbage-collection pain. Shuffle partitions",
    "start at 2× total executor cores; raise for skew, lower for small stages.");
  return lines.join("\n");
}});
