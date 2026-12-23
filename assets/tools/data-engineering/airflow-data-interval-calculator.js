/* Stackpile tool: airflow-data-interval-calculator (Data Engineering). Loaded on demand. Blog reference: https://dataengineerhub.blog/tools/airflow-data-interval-calculator/ */
"use strict";

__lazyFill("airflow-data-interval-calculator",{id:"airflow-data-interval-calculator",cat:"Data Engineering",name:"Airflow Data Interval Calculator",desc:"Compute logical date and data interval start/end for a schedule and timezone, DST-aware, with catchup run count.",
 sample:"@daily | 2026-01-01 | Asia/Kolkata | 2026-01-08",
 extras:'<p class="hint">Format: schedule (@hourly/@daily/@weekly or every N hours/days) | start_date | timezone | until_date. Or describe in English.</p>',
 run:function(inp){
  var s=String(inp||"").trim(),detected="",sched,start,tz,until;
  if(s.indexOf("|")>=0){var p=s.split("|").map(function(x){return x.trim();});
   if(p.length<3)throw new Error("Use: @daily | 2026-01-01 | Asia/Kolkata | 2026-01-08");
   sched=p[0];start=p[1];tz=p[2];until=p[3]||"";}
  else{
   var sm=s.match(/@(hourly|daily|weekly|monthly)/i)||s.match(/\b(hourly|daily|weekly|monthly)\b/i);
   var dm=s.match(/\b(\d{4}-\d{2}-\d{2})\b/g);
   var tzm=s.match(/\b([A-Za-z]+\/[A-Za-z_]+|UTC)\b/);
   if(!sm||!dm)throw new Error("Describe e.g. \"daily DAG starting 2026-01-01 in Asia/Kolkata until 2026-01-08\", or use: @daily | 2026-01-01 | Asia/Kolkata | 2026-01-08");
   detected="Detected: plain-English schedule description.\n";sched="@"+sm[1].toLowerCase();start=dm[0];tz=tzm?tzm[1]:"UTC";until=dm[1]||"";
  }
  var hours={"@hourly":1,"@daily":24,"@weekly":168,"@monthly":720}[sched.toLowerCase()];
  var em=sched.match(/every\s+(\d+)\s*(hour|day)/i); if(em)hours=+em[1]*(/day/i.test(em[2])?24:1);
  if(!hours)throw new Error("Schedule '"+sched+"' unsupported — use @hourly, @daily, @weekly, @monthly or 'every N hours/days'. Cron expressions: convert to interval first.");
  function parseDate(d,label){var m=String(d).match(/^(\d{4})-(\d{2})-(\d{2})$/);if(!m)throw new Error(label+" must be YYYY-MM-DD (got '"+d+"').");
   var dt=new Date(Date.UTC(+m[1],+m[2]-1,+m[3]));if(dt.getUTCFullYear()!=+m[1]||dt.getUTCMonth()!=+m[2]-1)throw new Error(label+" '"+d+"' is not a real date.");return dt;}
  var startD=parseDate(start,"start_date");
  try{new Intl.DateTimeFormat("en-US",{timeZone:tz});}catch(e){throw new Error("Timezone '"+tz+"' is not a valid IANA timezone (e.g. Asia/Kolkata, America/New_York, UTC).");}
  function fmt(dt){return new Intl.DateTimeFormat("en-CA",{timeZone:tz,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hour12:false}).format(dt).replace(",","");}
  var endD=new Date(startD.getTime()+hours*3600e3);
  var runs="";
  if(until){var untilD=parseDate(until,"until_date");if(untilD<=startD)throw new Error("until_date must be after start_date.");
   var n=Math.floor((untilD-startD)/(hours*3600e3));runs="\nCatchup runs from start to until: "+n+" (each creates a DagRun; set catchup=False to run only the latest).";}
  return detected+"Schedule: "+sched+" ("+hours+"h interval) in "+tz+"\nlogical_date (data_interval_start): "+fmt(startD)+" "+tz+
   "\ndata_interval_end: "+fmt(endD)+" "+tz+"\nEarliest the first run can start: at data_interval_end ("+fmt(endD)+"), not at start_date."+runs+
   "\n\nIn code: {{ data_interval_start }} / {{ data_interval_end }} / {{ logical_date }}. DST: wall-clock formatting via IANA tz; a "+hours+"h interval across a DST jump still spans "+hours+" absolute hours, so local clock time shifts by 1h that day — schedule in UTC if that matters.";
 }});
