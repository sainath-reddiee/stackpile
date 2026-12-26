/* Stackpile tool: pipeline-sla-freshness-deadline (Data Engineering). Loaded on demand. Blog reference: https://dataengineerhub.blog/tools/pipeline-sla-freshness-deadline/ */
"use strict";

__lazyFill("pipeline-sla-freshness-deadline",{id:"pipeline-sla-freshness-deadline",cat:"Data Engineering",name:"Pipeline SLA Freshness Deadline Calculator",desc:"Work backwards from a freshness SLA to latest start time, alert threshold and slack for a pipeline run.",
 sample:"deadline=07:00, runtime=45m, buffer=15m, upstream_delay=20m",
 extras:'<p class="hint">key=value: deadline (HH:MM), runtime, buffer, upstream_delay, sla (max allowed minutes/hours from pipeline start to deadline, e.g. sla=2h). Or describe in English.</p>',
 run:function(inp){
  var s=String(inp||"").trim();if(!s)throw new Error("Use: deadline=07:00, runtime=45m, buffer=15m, upstream_delay=20m");
  function dur(v,label){var m=String(v).match(/^(\d+(?:\.\d+)?)\s*(s|m|min|mins|h|hr|hrs)?$/i);
   if(!m)throw new Error(label+"='"+v+"' must be a duration like 45m or 2h.");
   var n=parseFloat(m[1]),u=(m[2]||"m").toLowerCase();return n*(u[0]==="s"?1/60:u[0]==="h"?60:1);}
  var kv={},detected="";
  var KNOWN={deadline:1,runtime:1,buffer:1,upstream_delay:1,sla:1};
  if(s.indexOf("=")>=0)s.split(",").forEach(function(part){var m=part.trim().match(/^([a-z_]+)\s*=\s*(\S+)$/i);
   if(!m)throw new Error("Could not parse '"+part.trim()+"' — use key=value pairs.");
   var k=m[1].toLowerCase();
   if(!KNOWN[k])throw new Error("Unknown key '"+k+"' — supported: "+Object.keys(KNOWN).join(", ")+". A typo here would silently drop that setting.");
   if(kv[k]!==undefined)throw new Error("Key '"+k+"' given twice — keep one value.");
   kv[k]=m[2];});
  else{detected="Detected: plain-English SLA description.\n";
   var d=s.match(/\b(?:by|deadline|ready at)\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i);
   if(d&&(d[2]||d[3])){var hh=+d[1];if(d[3]){if(/pm/i.test(d[3])&&hh<12)hh+=12;if(/am/i.test(d[3])&&hh===12)hh=0;}
    kv.deadline=hh+":"+(d[2]||"00");}
   var r=s.match(/(?:runtime|takes|runs)\s*(?:for\s*)?(\d+(?:\.\d+)?\s*[mh])/i);if(r)kv.runtime=r[1];
   var b=s.match(/buffer\s*(?:of\s*)?(\d+(?:\.\d+)?\s*[mh])/i);if(b)kv.buffer=b[1];
   var u=s.match(/upstream\s*(?:delay\s*)?(?:of\s*)?(\d+(?:\.\d+)?\s*[mh])/i);if(u)kv.upstream_delay=u[1];
   var sl=s.match(/\bsla\s*(?:of\s*)?(\d+(?:\.\d+)?\s*[mh])/i);if(sl)kv.sla=sl[1];
   if(!kv.deadline||!kv.runtime)throw new Error("Describe e.g. \"data ready by 07:00, pipeline takes 45m, buffer 15m\", or use key=value pairs.");}
  var dm=String(kv.deadline||"").match(/^(\d{1,2}):(\d{2})$/);
  if(!dm||+dm[1]>23||+dm[2]>59)throw new Error("deadline must be HH:MM 24h (got '"+kv.deadline+"').");
  if(!kv.runtime)throw new Error("runtime is required, e.g. runtime=45m.");
  var runtime=dur(kv.runtime,"runtime"),buffer=kv.buffer?dur(kv.buffer,"buffer"):0,
      up=kv.upstream_delay?dur(kv.upstream_delay,"upstream_delay"):0,
      sla=kv.sla?dur(kv.sla,"sla"):null;
  if(runtime<=0)throw new Error("runtime must be a positive duration like 45m.");
  if(sla!=null&&sla<=0)throw new Error("sla must be a positive duration like 2h.");
  var deadlineMin=+dm[1]*60+ +dm[2];
  function clock(min){var day=min<0?" (previous day)":min>=1440?" (next day)":"";
   min=((Math.round(min)%1440)+1440)%1440;var h=Math.floor(min/60),m=min%60;
   return (h<10?"0":"")+h+":"+(m<10?"0":"")+m+day;}
  var latestStart=deadlineMin-runtime-buffer,upstreamReady=latestStart-up,alertAt=deadlineMin-buffer;
  var slaLine="";
  if(sla!=null){
   var need=runtime+buffer;
   slaLine="\nSLA window: "+sla+"m allowed from start to deadline vs runtime+buffer "+need+"m — "+
    (need<=sla?"fits with "+(sla-need)+"m to spare; the pipeline must still start by "+clock(deadlineMin-sla)+" at the earliest SLA boundary, and "+clock(latestStart)+" to keep its buffer."
              :"BREACHES by construction: even starting on time, runtime+buffer exceeds the SLA window by "+(need-sla)+"m. Cut runtime/buffer or renegotiate the SLA.");
  }
  return detected+"Deadline: data ready by "+clock(deadlineMin)+"\nLatest pipeline start: "+clock(latestStart)+" (deadline - runtime "+runtime+"m - buffer "+buffer+"m)"+
   (up?"\nUpstream must be ready by: "+clock(upstreamReady)+" (allows "+up+"m upstream delay)":"")+
   "\nAlert if not finished by: "+clock(alertAt)+" (buffer breach — still "+buffer+"m to deadline)"+
   "\nSlack if started on time: "+buffer+"m buffer = "+Math.round(buffer/runtime*100)+"% of runtime"+(buffer<runtime*0.2?" — thin; consider buffer >=20% of runtime for variance.":".")+slaLine+
   "\n\nAirflow 2: sla=timedelta(minutes="+Math.round(sla!=null?sla:runtime+buffer)+") on the final task with an sla_miss_callback, or a freshness check scheduled at "+clock(alertAt)+". Airflow 3 removed sla= — use a deadline alert / freshness check at "+clock(alertAt)+" instead.";
 }});
