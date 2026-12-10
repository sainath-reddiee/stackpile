/* Stackpile tool: cron-airflow (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("cron-airflow",{id:"cron-airflow",cat:"Data Engineering",name:"Cron → Airflow Schedule",desc:"Convert a cron expression into an Airflow DAG schedule — with the preset if one exists, and the two traps (Airflow runs in UTC by default; catchup) called out.",
 sample:"30 2 * * 1-5",
 run:function(inp){
   var expr=inp.trim().replace(/\s+/g," ");
   if(expr.split(" ").length!==5)throw new Error("Expected a 5-field cron expression.");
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
   "-- Read this before you ship it:",
   "-- 1) Airflow interprets cron in the DAG's timezone — UTC unless you pass a tz-aware start_date (pendulum). \"30 2 * * 1-5\" above means 02:30 UTC Mon-Fri, not 02:30 IST.",
   "-- 2) catchup=False: without it, a DAG created today with a 2026-01-01 start date backfills every missed run.",
   "-- 3) The run executes AFTER the interval ends — a @daily DAG for Monday runs at Tuesday 00:00. Use data_interval_start in templates when the date matters.",
   presets[expr]?"-- 4) Your expression matches the "+sched+" preset, so the preset is used — identical behaviour, easier to read.":"-- 4) No preset matches this expression, so the raw cron is used."].join("\n");
 }});
