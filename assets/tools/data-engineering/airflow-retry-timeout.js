/* Stackpile tool: airflow-retry-timeout (Data Engineering). Loaded on demand. Blog reference: https://dataengineerhub.blog/tools/airflow-retry-timeout/ */
"use strict";

__lazyFill("airflow-retry-timeout",{id:"airflow-retry-timeout",cat:"Data Engineering",name:"Airflow Retry and Timeout Calculator",desc:"Worst-case task duration from retries, retry delay, backoff and execution timeout, checked against the schedule interval.",
 sample:"retries=3, delay=5m, backoff=2, timeout=30m, runtime=12m, schedule=1h",
 extras:'<p class="hint">key=value pairs: retries, delay, backoff, max_delay, timeout, runtime, schedule. Durations like 5m, 90s, 2h. Or describe in English.</p>',
 run:function(inp){
  var s=String(inp||"").trim();if(!s)throw new Error("Use: retries=3, delay=5m, backoff=2, timeout=30m, runtime=12m, schedule=1h");
  function dur(v){var m=String(v).match(/^(\d+(?:\.\d+)?)\s*(s|sec|m|min|h|hr)?$/i);if(!m)return null;
   var n=parseFloat(m[1]),u=(m[2]||"m").toLowerCase();return n*(u[0]==="s"?1:u[0]==="h"?3600:60);}
  var kv={},detected="";
  if(s.indexOf("=")>=0){s.split(",").forEach(function(part){var m=part.trim().match(/^([a-z_]+)\s*=\s*(\S+)$/i);
    if(!m)throw new Error("Could not parse '"+part.trim()+"' — use key=value, e.g. retries=3, delay=5m, timeout=30m");kv[m[1].toLowerCase()]=m[2];});}
  else{detected="Detected: plain-English retry description.\n";
   var r=s.match(/(\d+)\s*retr/i);if(r)kv.retries=r[1];
   var d=s.match(/delay[^0-9]*(\d+(?:\.\d+)?\s*[smh])/i);if(d)kv.delay=d[1];
   var t=s.match(/timeout[^0-9]*(\d+(?:\.\d+)?\s*[smh])/i);if(t)kv.timeout=t[1];
   var rt=s.match(/(?:runs?|runtime|takes)[^0-9]*(\d+(?:\.\d+)?\s*[smh])/i);if(rt)kv.runtime=rt[1];
   if(!kv.retries&&!kv.timeout)throw new Error("Describe e.g. \"3 retries, 5m delay, 30m timeout, runs 12m\", or use key=value pairs.");}
  var retries=kv.retries==null?0:+kv.retries;
  if(!Number.isInteger(retries)||retries<0||retries>20)throw new Error("retries must be a whole number 0-20.");
  var delay=dur(kv.delay||"5m"),backoff=kv.backoff==null?1:parseFloat(kv.backoff),
      maxDelay=kv.max_delay?dur(kv.max_delay):Infinity,timeout=kv.timeout?dur(kv.timeout):null,
      runtime=kv.runtime?dur(kv.runtime):null,schedule=kv.schedule?dur(kv.schedule):null;
  if(delay==null||delay<0)throw new Error("delay must be a duration like 5m.");
  if(!(backoff>=1&&backoff<=10))throw new Error("backoff must be 1-10 (1 = fixed delay).");
  [["timeout",timeout],["runtime",runtime],["schedule",schedule]].forEach(function(x){if(x[1]!=null&&x[1]<=0)throw new Error(x[0]+" must be positive.");});
  var attempt=runtime!=null?runtime:(timeout!=null?timeout:0);
  var waits=[],total=attempt*(retries+1);
  for(var i=0;i<retries;i++){var w=Math.min(delay*Math.pow(backoff,i),maxDelay);waits.push(w);total+=w;}
  function f(sec){return sec>=3600?(sec/3600).toFixed(2)+"h":sec>=60?(sec/60).toFixed(1)+"m":Math.round(sec)+"s";}
  var verdict=schedule==null?"No schedule given — add schedule=1h to check overlap risk.":
    total>schedule?"WARNING: worst case "+f(total)+" exceeds schedule interval "+f(schedule)+" — runs will overlap/queue; cut retries/timeout or lengthen schedule.":
    "OK: worst case "+f(total)+" fits schedule interval "+f(schedule)+" with "+f(schedule-total)+" slack.";
  return detected+"Attempts: "+(retries+1)+" (1 + "+retries+" retries)\nPer-attempt bound: "+f(attempt)+(runtime!=null?" (runtime)":" (timeout)")+
   "\nRetry waits: "+(waits.length?waits.map(f).join(", "):"none")+"\nWorst-case total: "+f(total)+"\n"+verdict+
   "\n\ndefault_args: retries="+retries+", retry_delay=timedelta(seconds="+Math.round(delay)+")"+(backoff>1?", retry_exponential_backoff=True, max_retry_delay=timedelta(seconds="+Math.round(Math.min(maxDelay,delay*Math.pow(backoff,retries)))+")":"")+(timeout?", execution_timeout=timedelta(seconds="+Math.round(timeout)+")":"");
 }});
