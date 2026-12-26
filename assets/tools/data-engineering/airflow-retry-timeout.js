/* Stackpile tool: airflow-retry-timeout (Data Engineering). Loaded on demand. Blog reference: https://dataengineerhub.blog/tools/airflow-retry-timeout/ */
"use strict";

__lazyFill("airflow-retry-timeout",{id:"airflow-retry-timeout",cat:"Data Engineering",name:"Airflow Retry and Timeout Calculator",desc:"Worst-case task duration from retries, retry delay, backoff and execution timeout, checked against the schedule interval.",
 sample:"retries=3, delay=5m, backoff=2, timeout=30m, runtime=12m, schedule=1h",
 extras:'<p class="hint">key=value pairs: retries, delay, backoff, max_delay, timeout, runtime, schedule. Durations like 5m, 90s, 2h. Or describe in English.</p>',
 run:function(inp){
  var s=String(inp||"").trim();if(!s)throw new Error("Use: retries=3, delay=5m, backoff=2, timeout=30m, runtime=12m, schedule=1h");
  function dur(v,label){var m=String(v).match(/^(\d+(?:\.\d+)?)\s*(s|sec|secs|m|min|mins|h|hr|hrs)?$/i);
   if(!m)throw new Error(label+"='"+v+"' must be a non-negative duration like 90s, 5m or 2h.");
   var n=parseFloat(m[1]),u=(m[2]||"m").toLowerCase();return n*(u[0]==="s"?1:u[0]==="h"?3600:60);}
  var kv={},detected="";
  var KNOWN={retries:1,delay:1,backoff:1,max_delay:1,timeout:1,runtime:1,schedule:1};
  if(s.indexOf("=")>=0){s.split(",").forEach(function(part){var m=part.trim().match(/^([a-z_]+)\s*=\s*(\S+)$/i);
    if(!m)throw new Error("Could not parse '"+part.trim()+"' — use key=value, e.g. retries=3, delay=5m, timeout=30m");
    var k=m[1].toLowerCase();
    if(!KNOWN[k])throw new Error("Unknown key '"+k+"' — supported: "+Object.keys(KNOWN).join(", ")+". A typo here would silently drop that setting.");
    if(kv[k]!==undefined)throw new Error("Key '"+k+"' given twice — keep one value.");
    kv[k]=m[2];});}
  else{detected="Detected: plain-English retry description.\n";
   var r=s.match(/(\d+)\s*retr/i);if(r)kv.retries=r[1];
   var d=s.match(/(\d+(?:\.\d+)?\s*[smh])\s*(?:retry\s*)?delay/i)||s.match(/delay\s*(?:of\s*)?(\d+(?:\.\d+)?\s*[smh])/i);if(d)kv.delay=d[1];
   var t=s.match(/(\d+(?:\.\d+)?\s*[smh])\s*(?:execution\s*)?timeout/i)||s.match(/timeout\s*(?:of\s*)?(\d+(?:\.\d+)?\s*[smh])/i);if(t)kv.timeout=t[1];
   var rt=s.match(/(?:runs?|runtime|takes)\s*(?:for\s*)?(\d+(?:\.\d+)?\s*[smh])/i);if(rt)kv.runtime=rt[1];
   if(/exponential\s*backoff/i.test(s))kv.backoff="2";
   var md=s.match(/max(?:imum)?\s*(?:retry\s*)?delay\s*(?:of\s*)?(\d+(?:\.\d+)?\s*[smh])/i);if(md)kv.max_delay=md[1];
   if(/\bhourly\b|every\s+hour/i.test(s))kv.schedule="1h";
   else if(/\bdaily\b|every\s+day/i.test(s))kv.schedule="24h";
   else{var sc=s.match(/schedule\s*(?:of\s*)?(\d+(?:\.\d+)?\s*[smh])/i);if(sc)kv.schedule=sc[1];}
   if(!kv.retries&&!kv.timeout)throw new Error("Describe e.g. \"3 retries, 5m delay, 30m timeout, runs 12m\", or use key=value pairs.");}
  if(kv.retries!==undefined&&!/^\d+$/.test(kv.retries))throw new Error("retries='"+kv.retries+"' must be a whole number 0-20.");
  var retries=kv.retries==null?0:+kv.retries;
  if(retries>20)throw new Error("retries must be a whole number 0-20.");
  var delay=dur(kv.delay||"5m","delay");
  if(kv.backoff!==undefined&&!/^\d+(?:\.\d+)?$/.test(kv.backoff))throw new Error("backoff='"+kv.backoff+"' must be a number 1-10 (1 = fixed delay, 2 = Airflow exponential).");
  var backoff=kv.backoff==null?1:parseFloat(kv.backoff);
  if(!(backoff>=1&&backoff<=10))throw new Error("backoff must be 1-10 (1 = fixed delay).");
  var maxDelay=kv.max_delay?dur(kv.max_delay,"max_delay"):Infinity;
  if(maxDelay===0)throw new Error("max_delay must be positive.");
  var timeout=kv.timeout?dur(kv.timeout,"timeout"):null,
      runtime=kv.runtime?dur(kv.runtime,"runtime"):null,
      schedule=kv.schedule?dur(kv.schedule,"schedule"):null;
  [["timeout",timeout],["runtime",runtime],["schedule",schedule]].forEach(function(x){
   if(x[1]!=null&&x[1]<=0)throw new Error(x[0]+" must be positive.");});
  var notes=[];
  if(delay===0&&retries>0)notes.push("WARNING: delay=0 — retries fire immediately, hammering whatever just failed.");
  var attempt,attemptLabel;
  if(runtime!=null&&timeout!=null&&runtime>timeout){
   attempt=timeout;attemptLabel="timeout (runtime "+runtime/60+"m exceeds it — the task is killed at the timeout, so the bound is the timeout, and every attempt will fail)";
   notes.push("WARNING: runtime exceeds execution_timeout — this task can never succeed as configured; raise the timeout or cut the runtime.");
  }else if(runtime!=null){attempt=runtime;attemptLabel="runtime";}
  else if(timeout!=null){attempt=timeout;attemptLabel="timeout";}
  else{attempt=0;attemptLabel="unknown — give runtime= or timeout= for a worst case";}
  var waits=[],total=attempt*(retries+1);
  for(var i=0;i<retries;i++){var w=Math.min(delay*Math.pow(backoff,i),maxDelay);waits.push(w);total+=w;}
  function f(sec){return sec>=3600?(sec/3600).toFixed(2)+"h":sec>=60?(sec/60).toFixed(1)+"m":Math.round(sec)+"s";}
  var verdict=schedule==null?"No schedule given — add schedule=1h to check overlap risk.":
    total>schedule?"WARNING: worst case "+f(total)+" exceeds schedule interval "+f(schedule)+" — runs will overlap/queue; cut retries/timeout or lengthen schedule.":
    "OK: worst case "+f(total)+" fits schedule interval "+f(schedule)+" with "+f(schedule-total)+" slack.";
  /* Airflow retry_exponential_backoff is a fixed x2 multiplier; a custom
     backoff cannot be expressed in default_args. */
  var codeNote="";
  if(backoff>1&&backoff!==2){
   var afWaits=[];for(var j=0;j<retries;j++)afWaits.push(Math.min(delay*Math.pow(2,j),maxDelay));
   codeNote="\nNOTE: backoff="+backoff+" is not expressible in Airflow — retry_exponential_backoff is a fixed x2 multiplier, so the default_args below would actually wait "+(afWaits.length?afWaits.map(f).join(", "):"none")+", not the waits above. Use backoff=2 for Airflow's behaviour, or implement a custom retry delay in an on_retry_callback.";
  }
  var maxRetryDelay=Math.min(maxDelay,delay*Math.pow(2,Math.max(0,retries-1)));
  return detected+"Attempts: "+(retries+1)+" (1 + "+retries+" retries)\nPer-attempt bound: "+f(attempt)+" ("+attemptLabel+")"+
   "\nRetry waits: "+(waits.length?waits.map(f).join(", "):"none")+"\nWorst-case total: "+f(total)+"\n"+verdict+
   (notes.length?"\n"+notes.join("\n"):"")+
   "\n\ndefault_args: retries="+retries+", retry_delay=timedelta(seconds="+Math.round(delay)+")"+(backoff>1?", retry_exponential_backoff=True, max_retry_delay=timedelta(seconds="+Math.round(maxRetryDelay)+")":"")+(timeout?", execution_timeout=timedelta(seconds="+Math.round(timeout)+")":"")+codeNote;
 }});
