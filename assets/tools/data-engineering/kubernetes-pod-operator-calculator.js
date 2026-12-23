/* Stackpile tool: kubernetes-pod-operator-calculator (Data Engineering). Loaded on demand. Blog reference: https://dataengineerhub.blog/tools/kubernetes-pod-operator-calculator/ */
"use strict";

__lazyFill("kubernetes-pod-operator-calculator",{id:"kubernetes-pod-operator-calculator",cat:"Data Engineering",name:"KubernetesPodOperator Calculator",desc:"Size CPU/memory requests and limits for KubernetesPodOperator tasks and check namespace quota headroom.",
 sample:"cpu=2, memory=4Gi, parallel=10, quota_cpu=32, quota_memory=64Gi",
 extras:'<p class="hint">key=value: cpu (cores), memory (Gi/Mi), parallel, limit_factor, quota_cpu, quota_memory. Or describe in English.</p>',
 run:function(inp){
  var s=String(inp||"").trim();if(!s)throw new Error("Use: cpu=2, memory=4Gi, parallel=10, quota_cpu=32, quota_memory=64Gi");
  function mem(v){var m=String(v).match(/^(\d+(?:\.\d+)?)\s*(gi|mi|g|m)?$/i);if(!m)return null;
   var n=parseFloat(m[1]),u=(m[2]||"gi").toLowerCase();return u[0]==="m"?n/1024:n;}
  var kv={},detected="";
  if(s.indexOf("=")>=0)s.split(",").forEach(function(part){var m=part.trim().match(/^([a-z_]+)\s*=\s*(\S+)$/i);
   if(!m)throw new Error("Could not parse '"+part.trim()+"' — use key=value pairs.");kv[m[1].toLowerCase()]=m[2];});
  else{detected="Detected: plain-English pod sizing description.\n";
   var c=s.match(/(\d+(?:\.\d+)?)\s*(?:cpu|cores?)/i);if(c)kv.cpu=c[1];
   var mm=s.match(/(\d+(?:\.\d+)?)\s*(gi|gb|mi|mb)\b/i);if(mm)kv.memory=mm[1]+mm[2];
   var p=s.match(/(\d+)\s*(?:parallel|concurrent|pods?|tasks?)/i);if(p)kv.parallel=p[1];
   if(!kv.cpu&&!kv.memory)throw new Error("Describe e.g. \"2 cpu, 4Gi memory, 10 parallel pods\", or use key=value pairs.");}
  var cpu=parseFloat(kv.cpu||"1"),memory=mem(kv.memory||"2Gi"),parallel=kv.parallel==null?1:+kv.parallel,
      lf=kv.limit_factor==null?1.5:parseFloat(kv.limit_factor);
  if(!(cpu>0&&cpu<=128))throw new Error("cpu must be >0 and <=128 cores.");
  if(memory==null||memory<=0||memory>1024)throw new Error("memory must be like 4Gi or 512Mi.");
  if(!Number.isInteger(parallel)||parallel<1||parallel>10000)throw new Error("parallel must be a whole number 1-10000.");
  if(!(lf>=1&&lf<=4))throw new Error("limit_factor must be 1-4 (limits = requests x factor).");
  var reqCpu=cpu*parallel,reqMem=memory*parallel,limCpu=cpu*lf,limMem=memory*lf;
  var quota="";
  if(kv.quota_cpu||kv.quota_memory){var qc=parseFloat(kv.quota_cpu||"0"),qm=mem(kv.quota_memory||"0")||0;
   quota="\nQuota check: requests need "+reqCpu+" CPU / "+reqMem.toFixed(1)+"Gi vs quota "+(qc||"—")+" CPU / "+(qm?qm+"Gi":"—")+" — "+
    ((qc&&reqCpu>qc)||(qm&&reqMem>qm)?"EXCEEDS quota: pods will stay Pending; cut parallel to "+Math.max(1,Math.floor(Math.min(qc?qc/cpu:parallel,qm?qm/memory:parallel)))+" or raise quota.":"fits with headroom.");}
  return detected+"Per pod: request "+cpu+" CPU / "+memory+"Gi, limit "+limCpu+" CPU / "+limMem.toFixed(1)+"Gi (x"+lf+")\n"+
   parallel+" parallel pods: total requests "+reqCpu+" CPU / "+reqMem.toFixed(1)+"Gi"+quota+
   "\n\nKubernetesPodOperator(\n  container_resources=k8s.V1ResourceRequirements(\n    requests={'cpu': '"+cpu+"', 'memory': '"+memory+"Gi'},\n    limits={'cpu': '"+limCpu+"', 'memory': '"+limMem.toFixed(1)+"Gi'}),\n  ...)\n\nNotes: scheduler places by requests, throttling/OOM by limits; memory limit below peak = OOMKill, so size memory from observed peak, CPU from average.";
 }});
