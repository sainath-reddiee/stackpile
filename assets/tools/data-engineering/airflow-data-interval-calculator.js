/* Stackpile tool: airflow-data-interval-calculator (Data Engineering). Loaded on demand. Blog reference: https://dataengineerhub.blog/tools/airflow-data-interval-calculator/ */
"use strict";

__lazyFill("airflow-data-interval-calculator",{id:"airflow-data-interval-calculator",cat:"Data Engineering",name:"Airflow Data Interval Calculator",desc:"Compute logical date and data interval start/end for a schedule and timezone, DST-aware, with catchup run count.",
 sample:"@daily | 2026-01-01 | Asia/Kolkata | 2026-01-08",
 extras:'<p class="hint">Format: schedule (@hourly/@daily/@weekly/@monthly or every N hours/days) | start_date | timezone | until_date. Or describe in English. start_date is read as wall-clock midnight in the timezone.</p>',
 run:function(inp){
  var s=String(inp||"").trim(),detected="",sched,start,tz,until;
  if(s.indexOf("|")>=0){var p=s.split("|").map(function(x){return x.trim();});
   if(p.length<3||p.length>4)throw new Error("Use: @daily | 2026-01-01 | Asia/Kolkata | 2026-01-08");
   sched=p[0];start=p[1];tz=p[2];until=p[3]||"";}
  else{
   var sm=s.match(/@(hourly|daily|weekly|monthly)/i)||s.match(/\bevery\s+(\d+)\s+(hours?|days?)\b/i)||s.match(/\b(hourly|daily|weekly|monthly)\b/i);
   var dm=s.match(/\b(\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2})?)\b/g);
   var tzm=s.match(/\b([A-Za-z]+(?:\/[A-Za-z_+-]+)+|UTC)\b/);
   if(!sm||!dm)throw new Error("Describe e.g. \"daily DAG starting 2026-01-01 in Asia/Kolkata until 2026-01-08\", or use: @daily | 2026-01-01 | Asia/Kolkata | 2026-01-08");
   detected="Detected: plain-English schedule description.\n";
   sched=sm[2]?"every "+sm[1]+" "+sm[2]:("@"+sm[1].toLowerCase());
   start=dm[0];tz=tzm?tzm[1]:"UTC";until=dm[1]||"";
   if(!tzm)detected+="Detected: no timezone named — assuming UTC (name one, e.g. Asia/Kolkata, if the schedule is local).\n";
  }
  try{new Intl.DateTimeFormat("en-US",{timeZone:tz});}catch(e){throw new Error("Timezone '"+tz+"' is not a valid IANA timezone (e.g. Asia/Kolkata, America/New_York, UTC).");}
  var dtf=new Intl.DateTimeFormat("en-CA",{timeZone:tz,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",hour12:false});
  function parts(ms){var o={};dtf.formatToParts(new Date(ms)).forEach(function(x){o[x.type]=x.value;});
   return{y:+o.year,mo:+o.month,d:+o.day,h:+o.hour%24,mi:+o.minute,s:+o.second};}
  function wallMs(ms){var q=parts(ms);return Date.UTC(q.y,q.mo-1,q.d,q.h,q.mi,q.s);}
  function offsetMs(ms){return wallMs(ms)-Math.floor(ms/1000)*1000;}
  /* Wall-clock (as UTC ms) in tz -> instant; first occurrence in a fold,
     loud in a spring-forward gap. */
  function wallToInstant(wall,label){
   var seen={},out=[];
   [-18,-9,-3,0,3,9,18].forEach(function(h){var c=wall-offsetMs(wall+h*3600000);
    if(!seen[c]&&wallMs(c)===wall){seen[c]=1;out.push(c);}});
   if(!out.length)throw new Error(label+" does not exist in "+tz+" — it falls in a spring-forward DST gap. Pick a wall time outside the gap.");
   return Math.min.apply(null,out);
  }
  function parseWall(d,label){
   var m=String(d).match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?$/);
   if(!m)throw new Error(label+" must be YYYY-MM-DD or YYYY-MM-DDTHH:MM (got '"+d+"').");
   var wall=Date.UTC(+m[1],+m[2]-1,+m[3],+(m[4]||0),+(m[5]||0));
   var chk=new Date(wall);
   if(chk.getUTCFullYear()!==+m[1]||chk.getUTCMonth()!==+m[2]-1||chk.getUTCDate()!==+m[3]||+(m[4]||0)>23||+(m[5]||0)>59)
    throw new Error(label+" '"+d+"' is not a real calendar date/time.");
   return wall;
  }
  function fmt(ms){var q=parts(ms);function z(n){return String(n).padStart(2,"0");}
   return q.y+"-"+z(q.mo)+"-"+z(q.d)+" "+z(q.h)+":"+z(q.mi);}
  var startWall=parseWall(start,"start_date");
  var startMs=wallToInstant(startWall,"start_date "+start);
  /* Schedule step: presets are cron in the DAG timezone, so boundaries are
     wall-clock (a @daily interval over spring-forward is 23 absolute hours,
     @monthly is a calendar month). 'every N hours/days' is an Airflow
     timedelta schedule: absolute elapsed time. */
  var step,kind;
  var em=sched.match(/^every\s+(\d+)\s*(hours?|days?)$/i);
  if(em){var n=+em[1];
   if(n<1||n>24*366)throw new Error("Interval 'every "+n+" "+em[2]+"' is out of range — use 1 to "+(24*366)+" hours (or the equivalent in days).");
   step=function(ms){return ms+n*(/day/i.test(em[2])?86400000:3600000);};
   kind="timedelta schedule: each interval is exactly "+n+" "+em[2]+" of absolute time, so the local clock time shifts across a DST change.";
  }else{
   var preset=sched.toLowerCase();
   if(["@hourly","@daily","@weekly","@monthly"].indexOf(preset)<0)
    throw new Error("Schedule '"+sched+"' unsupported — use @hourly, @daily, @weekly, @monthly or 'every N hours/days'. For a cron expression use the Cron → Airflow Schedule tool, which computes its ticks and data intervals.");
   step=function(ms){var q=parts(ms),w=Date.UTC(q.y,q.mo-1,q.d,q.h,q.mi,q.s),nw;
    if(preset==="@hourly")nw=w+3600000;
    else if(preset==="@daily")nw=w+86400000;
    else if(preset==="@weekly")nw=w+7*86400000;
    else{var y=q.y,mo=q.mo; /* +1 calendar month, day clamped */
     var last=new Date(Date.UTC(y,mo+1,0)).getUTCDate();
     nw=Date.UTC(y,mo,Math.min(q.d,last),q.h,q.mi,q.s);}
    return wallToInstant(nw,"The next "+preset+" boundary");
   };
   kind="cron preset in "+tz+": boundaries are wall-clock, so an interval spanning a DST change is 23/25 absolute hours for @daily (a calendar month for @monthly, day clamped at month-end), not a fixed hour count.";
  }
  var endMs=step(startMs),absH=(endMs-startMs)/3600000;
  var runs="";
  if(until){
   var untilMs=wallToInstant(parseWall(until,"until_date"),"until_date "+until);
   if(untilMs<=startMs)throw new Error("until_date must be after start_date.");
   var count=0,cur=startMs;
   while(count<100000){var nx=step(cur);if(nx>untilMs)break;count++;cur=nx;}
   if(count>=100000)throw new Error("That range needs over 100,000 catchup runs — check the schedule and dates; no real backfill should create that many DagRuns at once.");
   runs="\nCatchup runs with data_interval_end on/before until_date: "+count+" (each creates a DagRun; set catchup=False to run only the latest).";
  }
  return detected+"Schedule: "+sched+" in "+tz+" — "+kind+
   "\nDetected: start_date "+start+" read as wall-clock time in "+tz+" (midnight unless a time was given); it is the first logical_date below. If your DAG start_date is naive, Airflow reads it as UTC instead — align the two or every boundary shifts."+
   "\nlogical_date (data_interval_start): "+fmt(startMs)+" "+tz+" ("+new Date(startMs).toISOString()+")"+
   "\ndata_interval_end: "+fmt(endMs)+" "+tz+" ("+new Date(endMs).toISOString()+") — "+absH+" absolute hours later"+
   "\nEarliest the first run can start: at data_interval_end ("+fmt(endMs)+" "+tz+"), not at start_date."+runs+
   "\n\nIn code: {{ data_interval_start }} / {{ data_interval_end }} / {{ logical_date }}.";
 }});
