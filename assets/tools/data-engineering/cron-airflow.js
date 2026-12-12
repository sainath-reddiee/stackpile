/* Stackpile tool: cron-airflow (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("cron-airflow",{id:"cron-airflow",cat:"Data Engineering",name:"Cron → Airflow Schedule",desc:"Convert a cron expression into an Airflow DAG schedule — with the preset if one exists, and the two traps (Airflow runs in UTC by default; catchup) called out.",
 sample:"30 2 * * 1-5",
 run:function(inp){
   var expr=inp.trim().replace(/\s+/g," ");
   var f=expr.split(" ");
   if(f.length!==5)throw new Error("Expected a 5-field cron expression.");
   var MON={JAN:1,FEB:2,MAR:3,APR:4,MAY:5,JUN:6,JUL:7,AUG:8,SEP:9,OCT:10,NOV:11,DEC:12};
   var DOW={SUN:0,MON:1,TUE:2,WED:3,THU:4,FRI:5,SAT:6};
   var RANGES=[[0,59,"minute"],[0,23,"hour"],[1,31,"day-of-month"],[1,12,"month"],[0,7,"day-of-week"]];
   f.forEach(function(field,i){
     field.split(",").forEach(function(p){
       var range=p,sm=p.match(/^(.+)\/(\d+)$/);
       if(sm){range=sm[1];if(+sm[2]<1)throw new Error("Invalid step in "+RANGES[i][2]+" field '"+p+"'.");}
       else if(p.indexOf("/")>=0)throw new Error("Invalid "+RANGES[i][2]+" field '"+p+"'.");
       if(range==="*")return;
       range.split("-").forEach(function(tok){
         var up=tok.toUpperCase(),v=(i===3&&MON[up]!==undefined)?MON[up]:(i===4&&DOW[up]!==undefined)?DOW[up]:(/^\d+$/.test(tok)?+tok:NaN);
         if(isNaN(v)||v<RANGES[i][0]||v>RANGES[i][1])throw new Error("Invalid "+RANGES[i][2]+" value '"+tok+"' — allowed range is "+RANGES[i][0]+"-"+RANGES[i][1]+(i===3?" or JAN-DEC":i===4?" or SUN-SAT":"")+".");
       });
     });
   });
   var presets={"0 0 * * *":"@daily","0 * * * *":"@hourly","0 0 * * 0":"@weekly","0 0 1 * *":"@monthly","*/15 * * * *":"*/15 * * * *"};
   var sched=presets[expr]||expr;
   return ["from airflow import DAG","from airflow.operators.empty import EmptyOperator","from datetime import datetime","",
   "with DAG(",
   "    dag_id=\"my_dag\",",
   "    schedule=\""+sched+"\",",
   "    start_date=datetime(2026, 1, 1),",
   "    catchup=False,",
   ") as dag:",
   "    EmptyOperator(task_id=\"start\")",
   "",
   "# Read this before you ship it:",
   "# 1) Airflow interprets cron in the DAG's timezone — UTC unless you pass a tz-aware start_date (pendulum). \""+expr+"\" above is read in that timezone, not your local time.",
   "# 2) catchup=False: without it, a DAG created today with a 2026-01-01 start date backfills every missed run.",
   "# 3) The run executes AFTER the interval ends — a @daily DAG for Monday runs at Tuesday 00:00. Use data_interval_start in templates when the date matters.",
   presets[expr]?"# 4) Your expression matches the "+sched+" preset, so the preset is used — identical behaviour, easier to read.":"# 4) No preset matches this expression, so the raw cron is used."].join("\n");
 }});
