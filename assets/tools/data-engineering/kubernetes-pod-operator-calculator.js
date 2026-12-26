/* Stackpile tool: kubernetes-pod-operator-calculator (Data Engineering). Loaded on demand. Blog reference: https://dataengineerhub.blog/tools/kubernetes-pod-operator-calculator/ */
"use strict";

__lazyFill("kubernetes-pod-operator-calculator",{id:"kubernetes-pod-operator-calculator",cat:"Data Engineering",name:"KubernetesPodOperator Calculator",desc:"Size CPU/memory requests and limits for KubernetesPodOperator tasks and check namespace quota headroom.",
 sample:"cpu=2, memory=4Gi, parallel=10, quota_cpu=32, quota_memory=64Gi",
 extras:'<p class="hint">key=value: cpu (cores or millicores like 500m), memory (Gi/Mi binary or GB/MB decimal), parallel, limit_factor, quota_cpu, quota_memory. Or describe in English.</p>',
 run:function(inp){
  var s=String(inp||"").trim();if(!s)throw new Error("Use: cpu=2, memory=4Gi, parallel=10, quota_cpu=32, quota_memory=64Gi");
  /* Memory -> Gi. Binary suffixes Gi/Mi/Ki are powers of 1024; decimal
     GB/MB/KB and bare G/M/K (Kubernetes SI) are powers of 1000. */
  function mem(v,label){var m=String(v).match(/^(\d+(?:\.\d+)?)\s*(gi|mi|ki|gb|mb|kb|g|m|k)?$/i);
   if(!m)throw new Error(label+"='"+v+"' must be a memory size like 4Gi, 512Mi or 4GB.");
   var n=parseFloat(m[1]),u=(m[2]||"gi").toLowerCase(),bytes;
   if(u==="gi")bytes=n*Math.pow(1024,3);else if(u==="mi")bytes=n*Math.pow(1024,2);
   else if(u==="ki")bytes=n*1024;else if(u==="gb"||u==="g")bytes=n*1e9;
   else if(u==="mb"||u==="m")bytes=n*1e6;else bytes=n*1e3;
   return bytes/Math.pow(1024,3);}
  function cpuVal(v,label){var m=String(v).match(/^(\d+(?:\.\d+)?)(m)?$/i);
   if(!m)throw new Error(label+"='"+v+"' must be cores (2, 0.5) or millicores (500m).");
   return parseFloat(m[1])/(m[2]?1000:1);}
  var kv={},detected="";
  var KNOWN={cpu:1,memory:1,parallel:1,limit_factor:1,quota_cpu:1,quota_memory:1};
  if(s.indexOf("=")>=0)s.split(",").forEach(function(part){var m=part.trim().match(/^([a-z_]+)\s*=\s*(\S+)$/i);
   if(!m)throw new Error("Could not parse '"+part.trim()+"' — use key=value pairs.");
   var k=m[1].toLowerCase();
   if(!KNOWN[k])throw new Error("Unknown key '"+k+"' — supported: "+Object.keys(KNOWN).join(", ")+". A typo here would silently drop that setting.");
   if(kv[k]!==undefined)throw new Error("Key '"+k+"' given twice — keep one value.");
   kv[k]=m[2];});
  else{detected="Detected: plain-English pod sizing description.\n";
   var c=s.match(/(\d+(?:\.\d+)?)\s*(?:cpu|cores?)/i)||s.match(/(\d+)\s*millicores?/i);
   if(c)kv.cpu=/millicore/i.test(s.slice(c.index,c.index+30))?c[1]+"m":c[1];
   var mm=s.match(/(\d+(?:\.\d+)?)\s*(gi|gb|mi|mb)\b/i);if(mm)kv.memory=mm[1]+mm[2];
   var p=s.match(/(\d+)\s*(?:parallel|concurrent|pods?|tasks?)/i);if(p)kv.parallel=p[1];
   if(!kv.cpu&&!kv.memory)throw new Error("Describe e.g. \"2 cpu, 4Gi memory, 10 parallel pods\", or use key=value pairs.");}
  var cpu=cpuVal(kv.cpu||"1","cpu"),memory=mem(kv.memory||"2Gi","memory");
  if(kv.parallel!==undefined&&!/^\d+$/.test(kv.parallel))throw new Error("parallel='"+kv.parallel+"' must be a whole number 1-10000.");
  var parallel=kv.parallel==null?1:+kv.parallel;
  if(kv.limit_factor!==undefined&&!/^\d+(?:\.\d+)?$/.test(kv.limit_factor))throw new Error("limit_factor='"+kv.limit_factor+"' must be a number 1-4.");
  var lf=kv.limit_factor==null?1.5:parseFloat(kv.limit_factor);
  if(!(cpu>0&&cpu<=128))throw new Error("cpu must be >0 and <=128 cores (500m = 0.5).");
  if(!(memory>0&&memory<=1024))throw new Error("memory must be >0 and <=1024Gi, like 4Gi, 512Mi or 4GB.");
  if(parallel<1||parallel>10000)throw new Error("parallel must be a whole number 1-10000.");
  if(!(lf>=1&&lf<=4))throw new Error("limit_factor must be 1-4 (limits = requests x factor).");
  function fmtCpu(c){return c<1?Math.round(c*1000)+"m":String(Math.round(c*1000)/1000);}
  function fmtMem(gi){return gi<1?Math.round(gi*1024)+"Mi":(Math.round(gi*100)/100)+"Gi";}
  var reqCpu=cpu*parallel,reqMem=memory*parallel,limCpu=cpu*lf,limMem=memory*lf;
  var quota="";
  if(kv.quota_cpu||kv.quota_memory){
   var qc=kv.quota_cpu?cpuVal(kv.quota_cpu,"quota_cpu"):0;
   var qm=kv.quota_memory?mem(kv.quota_memory,"quota_memory"):0;
   if(qc<0||qm<0)throw new Error("Quota values cannot be negative.");
   var over=(qc&&reqCpu>qc)||(qm&&reqMem>qm);
   quota="\nQuota check: requests need "+fmtCpu(reqCpu)+" CPU / "+fmtMem(reqMem)+" vs quota "+(qc?fmtCpu(qc)+" CPU":"—")+" / "+(qm?fmtMem(qm):"—")+" — "+
    (over?"EXCEEDS quota: pods will stay Pending; cut parallel to "+Math.max(1,Math.floor(Math.min(qc?qc/cpu:parallel,qm?qm/memory:parallel)))+" or raise quota.":"fits with headroom.");
  }
  return detected+"Per pod: request "+fmtCpu(cpu)+" CPU / "+fmtMem(memory)+", limit "+fmtCpu(limCpu)+" CPU / "+fmtMem(limMem)+" (x"+lf+")\n"+
   parallel+" parallel pods: total requests "+fmtCpu(reqCpu)+" CPU / "+fmtMem(reqMem)+quota+
   "\n\nKubernetesPodOperator(\n  container_resources=k8s.V1ResourceRequirements(\n    requests={'cpu': '"+fmtCpu(cpu)+"', 'memory': '"+fmtMem(memory)+"'},\n    limits={'cpu': '"+fmtCpu(limCpu)+"', 'memory': '"+fmtMem(limMem)+"'}),\n  ...)\n\nNotes: scheduler places by requests, throttling/OOM by limits; memory limit below peak = OOMKill, so size memory from observed peak, CPU from average. Memory shown in binary Gi/Mi (4GB decimal = 3.73Gi).";
 }});
