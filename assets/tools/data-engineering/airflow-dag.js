/* Stackpile tool: airflow-dag (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("airflow-dag",{id:"airflow-dag",cat:"Data Engineering",name:"Airflow DAG Generator",desc:"Generate a production-shaped Airflow DAG in Python — schedule, retries, catchup off, a real task — from one line of input.",
 sample:"nightly_orders | 0 2 * * * | load_orders",
 run:function(inp){
   var p=inp.split("|").map(function(x){return x.trim();});
   if(p.length<3)throw new Error("Use: dag_id | cron | task_id  — e.g. nightly_orders | 0 2 * * * | load_orders");
   return "from datetime import datetime, timedelta\nfrom airflow import DAG\nfrom airflow.operators.python import PythonOperator\n\ndef "+p[2]+"(**context):\n    # TODO: replace with your extract / load code\n    print(context['ds'])\n\nwith DAG(\n    dag_id='"+p[0]+"',\n    schedule='"+p[1]+"',\n    start_date=datetime(2026, 1, 1),\n    catchup=False,\n    default_args={'retries': 2, 'retry_delay': timedelta(minutes=5)},\n    tags=['data-platform'],\n) as dag:\n    "+p[2]+"_task = PythonOperator(task_id='"+p[2]+"', python_callable="+p[2]+")";
 }});
