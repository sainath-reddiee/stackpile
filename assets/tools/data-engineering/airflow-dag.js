/* Stackpile tool: airflow-dag (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("airflow-dag",{id:"airflow-dag",cat:"Data Engineering",name:"Airflow DAG Generator",desc:"Generate a production-shaped Airflow DAG in Python — schedule, retries, catchup off, a real task — from one line of input.",
 sample:"nightly_orders | 0 2 * * * | load_orders",
 run:function(inp){
   var p=inp.split("|").map(function(x){return x.trim();});
   if(p.length<3)throw new Error("Use: dag_id | cron | task_id  — e.g. nightly_orders | 0 2 * * * | load_orders");
   if(!/^[A-Za-z_][\w.-]*$/.test(p[0]))throw new Error("dag_id '"+p[0]+"' must start with a letter/underscore and contain only letters, digits, underscore, dot or dash.");
   if(!/^[A-Za-z_][\w]*$/.test(p[2]))throw new Error("task_id '"+p[2]+"' must be a plain Python identifier (it becomes a function name).");
   var cronOk=/^@(daily|weekly|monthly|hourly|yearly|annually|midnight|once)$/.test(p[1])||p[1].split(/\s+/).length===5;
   if(!cronOk)throw new Error("Schedule '"+p[1]+"' is neither a 5-field cron expression nor an @daily/@weekly-style preset.");
   return "from datetime import datetime, timedelta\nfrom airflow import DAG\nfrom airflow.operators.python import PythonOperator\n\ndef "+p[2]+"(**context):\n    # TODO: replace with your extract / load code\n    print(context['ds'])\n\nwith DAG(\n    dag_id='"+p[0]+"',\n    schedule='"+p[1]+"',\n    start_date=datetime(2026, 1, 1),\n    catchup=False,\n    default_args={'retries': 2, 'retry_delay': timedelta(minutes=5)},\n    tags=['data-platform'],\n) as dag:\n    "+p[2]+"_task = PythonOperator(task_id='"+p[2]+"', python_callable="+p[2]+")";
 }});
