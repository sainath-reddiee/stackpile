/* Stackpile tool: pipeline-sla-freshness-deadline (Data Engineering). Loaded on demand. Blog reference: https://dataengineerhub.blog/tools/pipeline-sla-freshness-deadline/ */
"use strict";

__lazyFill("pipeline-sla-freshness-deadline",{id:"pipeline-sla-freshness-deadline",cat:"Data Engineering",name:"Pipeline SLA Freshness Deadline Calculator",desc:"Work backwards from a freshness SLA to latest start time, alert threshold and slack for a pipeline run.",
 sample:"deadline=07:00, runtime=45m, buffer=15m, upstream_delay=20m",
 extras:'<p class="hint">key=value: deadline (HH:MM), runtime, buffer, upstream_delay, sla (max data age). Or describe in English.</p>',
 run:function(inp){
  var s=String(inp||"").trim();if(!s)throw new Error("Use: deadline=07:00, runtime=45m, buffer=15m, upstream_delay=20m");
  function dur(v){var m=String(v).match(/^(\d+(?:\.\d+)?)\s*(s|m|min|h|hr)?$/i);if(!m)return null;
   var n=parseFloat(m[1]),u=(m[2]||"m").toLowerCase();return n*(u[0]==="s"?1/60:u[0]==="h"?60:1);}
  var kv={},detected="";
  if(s.indexOf("=")>=0)s.split(",").forEach(function(part){var m=part.trim().match(/^([a-z_]+)\s*=\s*(\S+)$/i);
   if(!m)throw new Error("Could not parse '"+part.trim()+"' — use key=value pairs.");kv[m[1].toLowerCase()]=m[2];});
  else{detected="Detected: plain-English SLA description.\n";
   var d=s.match(/\b(?:by|deadline|ready at)\s*(\d{1,2}:\d{2})/i);if(d)kv.deadline=d[1];
   var r=s.match(/(?:runtime|takes|runs)\s*(?:for\s*)?(\d+(?:\.\d+)?\s*[mh])/i);if(r)kv.runtime=r[1];
   var b=s.match(/buffer\s*(?:of\s*)?(\d+(?:\.\d+)?\s*[mh])/i);if(b)kv.buffer=b[1];
   if(!kv.deadline||!kv.runtime)throw new Error("Describe e.g. \"data ready by 07:00, pipeline takes 45m, buffer 15m\", or use key=value pairs.");}
  var dm=String(kv.deadline||"").match(/^(\d{1,2}):(\d{2})$/);
  if(!dm||+dm[1]>23||+dm[2]>59)throw new Error("deadline must be HH:MM 24h (got '"+kv.deadline+"').");
  var runtime=dur(kv.runtime||""),buffer=kv.buffer?dur(kv.buffer):0,up=kv.upstream_delay?dur(kv.upstream_delay):0;
  if(runtime==null||runtime<=0)throw new Error("runtime must be a positive duration like 45m.");
  if(buffer==null||buffer<0||up==null||up<0)throw new Error("buffer/upstream_delay must be durations like 15m.");
  var deadlineMin=+dm[1]*60+ +dm[2];
  function clock(min){min=((Math.round(min)%1440)+1440)%1440;var h=Math.floor(min/60),m=min%60;
   return (h<10?"0":"")+h+":"+(m<10?"0":"")+m;}
  var latestStart=deadlineMin-runtime-buffer,upstreamReady=latestStart-up,alertAt=deadlineMin-buffer;
  return detected+"Deadline: data ready by "+clock(deadlineMin)+"\nLatest pipeline start: "+clock(latestStart)+" (deadline - runtime "+runtime+"m - buffer "+buffer+"m)"+
   (up?"\nUpstream must be ready by: "+clock(upstreamReady)+" (allows "+up+"m upstream delay)":"")+
   "\nAlert if not finished by: "+clock(alertAt)+" (buffer breach — still "+buffer+"m to deadline)"+
   "\nSlack if started on time: "+buffer+"m buffer = "+Math.round(buffer/runtime*100)+"% of runtime"+(buffer<runtime*0.2?" — thin; consider buffer >=20% of runtime for variance.":".")+
   "\n\nAirflow: sla=timedelta(minutes="+Math.round(runtime+buffer)+") on the final task, or a freshness check scheduled at "+clock(alertAt)+".";
 }});
