/* Stackpile tool: airflow-dag (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("airflow-dag",{id:"airflow-dag",cat:"Data Engineering",name:"Airflow DAG Generator",desc:"Generate a production-shaped Airflow DAG in Python — schedule, retries, catchup off, a real task — from one line of input.",
 sample:"nightly_orders | 0 2 * * * | load_orders",
 run:function(inp){
   var KW={False:1,None:1,True:1,and:1,as:1,assert:1,async:1,await:1,break:1,class:1,continue:1,def:1,del:1,elif:1,else:1,except:1,finally:1,for:1,from:1,global:1,if:1,import:1,in:1,is:1,lambda:1,nonlocal:1,not:1,or:1,pass:1,raise:1,return:1,try:1,while:1,with:1,yield:1};
   var p=String(inp).split("|").map(function(x){return x.trim();});
   if(p.length<3||!p[0]||!p[1]||!p[2])throw new Error("Use: dag_id | cron | task_chain  — e.g. nightly_orders | 0 2 * * * | extract >> transform >> load  (options after more | : retries=3, tz=Asia/Kolkata, owner=team, catchup=false, start=2026-01-01, tags=a,b)");
   var dagId=p[0];
   if(!/^[A-Za-z_][\w.-]*$/.test(dagId))throw new Error("dag_id '"+dagId+"' must start with a letter/underscore and contain only letters, digits, underscore, dot or dash.");
   /* ---- schedule: preset, None, or a fully validated 5-field cron ---- */
   var sched=p[1], schedPy;
   if(/^none$/i.test(sched)){schedPy="None";}
   else if(/^@(once|hourly|daily|midnight|weekly|monthly|quarterly|yearly|annually)$/.test(sched)){schedPy="'"+sched+"'";}
   else{
     var F=[["minute",0,59,null],["hour",0,23,null],["day-of-month",1,31,null],
            ["month",1,12,{JAN:1,FEB:2,MAR:3,APR:4,MAY:5,JUN:6,JUL:7,AUG:8,SEP:9,OCT:10,NOV:11,DEC:12}],
            ["day-of-week",0,7,{SUN:0,MON:1,TUE:2,WED:3,THU:4,FRI:5,SAT:6}]];
     var fields=sched.split(/\s+/);
     if(fields.length!==5)throw new Error("Schedule '"+sched+"' is neither a 5-field cron expression, an @daily/@weekly-style preset, nor None.");
     fields.forEach(function(f,i){
       var name=F[i][0],lo=F[i][1],hi=F[i][2],names=F[i][3];
       function val(tok){
         if(names&&names[tok.toUpperCase()]!==undefined)return names[tok.toUpperCase()];
         if(!/^\d+$/.test(tok))throw new Error("Cron "+name+" field '"+f+"': '"+tok+"' is not a number"+(names?" or a valid name":"")+".");
         var n=+tok;
         if(n<lo||n>hi)throw new Error("Cron "+name+" field '"+f+"': "+n+" is outside "+lo+"-"+hi+".");
         return n;
       }
       f.split(",").forEach(function(part){
         if(!part)throw new Error("Cron "+name+" field '"+f+"' has an empty list item.");
         var sp=part.split("/");
         if(sp.length>2)throw new Error("Cron "+name+" field '"+f+"': '"+part+"' has more than one step slash.");
         var base=sp[0],step=null;
         if(sp.length===2){
           if(!/^\d+$/.test(sp[1])||+sp[1]<1)throw new Error("Cron "+name+" field '"+f+"': step '"+sp[1]+"' must be a positive integer.");
           step=+sp[1];
           if(step>hi-lo+1)throw new Error("Cron "+name+" field '"+f+"': step "+step+" exceeds the whole "+name+" range ("+(hi-lo+1)+" values) — that schedule would never fire as written.");
         }
         if(base==="*")return;
         var rp=base.split("-");
         if(rp.length===1){val(rp[0]);if(step!==null)throw new Error("Cron "+name+" field '"+f+"': '"+part+"' puts a step on a single value; use */"+step+" or a range like "+rp[0]+"-"+hi+"/"+step+".");}
         else if(rp.length===2){
           var a=val(rp[0]),b=val(rp[1]);
           if(a>b)throw new Error("Cron "+name+" field '"+f+"': range '"+base+"' is reversed ("+a+" > "+b+"); cron does not wrap ranges.");
         }else throw new Error("Cron "+name+" field '"+f+"': '"+part+"' is not a value, range, list or step.");
       });
     });
     schedPy="'"+sched+"'";
   }
   /* ---- task chain: a >> b >> [c, d] >> e ---- */
   var stages=p[2].split(">>").map(function(s){return s.trim();});
   var tasks=[],seen={};
   var stageTasks=stages.map(function(st){
     if(!st)throw new Error("Task chain '"+p[2]+"' has an empty stage around '>>'.");
     var names;
     if(/^\[.*\]$/.test(st))names=st.slice(1,-1).split(",").map(function(x){return x.trim();});
     else if(/[\[\],]/.test(st))throw new Error("Task stage '"+st+"': use [a, b] for parallel tasks, or a single task_id.");
     else names=[st];
     if(!names.length||names.some(function(n){return !n;}))throw new Error("Task stage '"+st+"' lists an empty task_id.");
     names.forEach(function(n){
       if(!/^[A-Za-z_][\w]*$/.test(n))throw new Error("task_id '"+n+"' must be a plain Python identifier (it becomes a function name).");
       if(KW[n])throw new Error("task_id '"+n+"' is a Python keyword — def "+n+"(...) would not parse. Rename it, e.g. "+n+"_task.");
       if(seen[n])throw new Error("task_id '"+n+"' appears twice in the chain; Airflow task_ids must be unique within a DAG.");
       seen[n]=1;tasks.push(n);
     });
     return names;
   });
   /* ---- options ---- */
   var opt={retries:2,retry_delay_min:5,owner:null,tz:null,catchup:false,start:"2026-01-01",tags:["data-platform"]};
   for(var i=3;i<p.length;i++){
     var m=p[i].match(/^([a-z_]+)\s*=\s*(.+)$/);
     if(!m)throw new Error("Option '"+p[i]+"' is not key=value. Supported: retries, retry_delay_min, owner, tz, catchup, start, tags.");
     var k=m[1],v=m[2].trim();
     if(k==="retries"||k==="retry_delay_min"){
       if(!/^\d+$/.test(v))throw new Error(k+"='"+v+"' must be a non-negative integer.");
       var n=+v;
       if(k==="retries"&&n>10)throw new Error("retries="+n+" is over 10 — that hides real failures for hours; cap it and alert instead.");
       if(k==="retry_delay_min"&&(n<1||n>1440))throw new Error("retry_delay_min="+n+" must be 1-1440.");
       opt[k]=n;
     }
     else if(k==="owner"){
       if(!/^[A-Za-z0-9][\w .-]*$/.test(v))throw new Error("owner='"+v+"' contains characters this generator will not emit; use a plain team/person name.");
       opt.owner=v;
     }
     else if(k==="tz"){
       if(!/^(UTC|[A-Za-z_]+\/[A-Za-z_+-]+(\/[A-Za-z_+-]+)?)$/.test(v))throw new Error("tz='"+v+"' is not an IANA timezone name (e.g. Asia/Kolkata, America/New_York, UTC).");
       try{new Intl.DateTimeFormat("en",{timeZone:v});}
       catch(e){throw new Error("tz='"+v+"' is not a recognised IANA timezone — check the spelling (e.g. Asia/Kolkata).");}
       opt.tz=v;
     }
     else if(k==="catchup"){
       if(!/^(true|false)$/i.test(v))throw new Error("catchup='"+v+"' must be true or false.");
       opt.catchup=/^true$/i.test(v);
     }
     else if(k==="start"){
       var dm=v.match(/^(\d{4})-(\d{2})-(\d{2})$/);
       if(!dm)throw new Error("start='"+v+"' must be YYYY-MM-DD.");
       var d=new Date(Date.UTC(+dm[1],+dm[2]-1,+dm[3]));
       if(d.getUTCFullYear()!==+dm[1]||d.getUTCMonth()!==+dm[2]-1||d.getUTCDate()!==+dm[3])throw new Error("start='"+v+"' is not a real calendar date.");
       opt.start=v;
     }
     else if(k==="tags"){
       var tags=v.split(",").map(function(x){return x.trim();});
       if(tags.some(function(t){return !/^[A-Za-z0-9][\w.-]*$/.test(t);}))throw new Error("tags='"+v+"': each tag must be letters/digits/underscore/dot/dash, comma-separated.");
       opt.tags=tags;
     }
     else throw new Error("Unknown option '"+k+"'. Supported: retries, retry_delay_min, owner, tz, catchup, start, tags.");
   }
   /* ---- emit ---- */
   var sd=opt.start.split("-").map(Number);
   var lines=[];
   if(opt.tz)lines.push("import pendulum");
   lines.push("from datetime import "+(opt.tz?"timedelta":"datetime, timedelta"));
   lines.push("from airflow import DAG");
   lines.push("from airflow.operators.python import PythonOperator");
   lines.push("");
   tasks.forEach(function(t){
     lines.push("def "+t+"(**context):");
     lines.push("    # TODO: replace with your "+t.replace(/_/g," ")+" code");
     lines.push("    print(context['ds'])");
     lines.push("");
   });
   var da=["'retries': "+opt.retries,"'retry_delay': timedelta(minutes="+opt.retry_delay_min+")"];
   if(opt.owner)da.unshift("'owner': '"+opt.owner+"'");
   lines.push("with DAG(");
   lines.push("    dag_id='"+dagId+"',");
   lines.push("    schedule="+schedPy+",");
   lines.push("    start_date="+(opt.tz
     ?"pendulum.datetime("+sd[0]+", "+sd[1]+", "+sd[2]+", tz='"+opt.tz+"'),  # schedule fires in "+opt.tz+", not UTC"
     :"datetime("+sd[0]+", "+sd[1]+", "+sd[2]+"),  # naive = UTC in Airflow; add | tz=Asia/Kolkata for local-time schedules"));
   lines.push("    catchup="+(opt.catchup?"True,  # WARNING: backfills every missed interval since start_date":"False,"));
   lines.push("    default_args={"+da.join(", ")+"},");
   lines.push("    tags=["+opt.tags.map(function(t){return "'"+t+"'";}).join(", ")+"],");
   lines.push(") as dag:");
   tasks.forEach(function(t){
     lines.push("    "+t+"_task = PythonOperator(task_id='"+t+"', python_callable="+t+")");
   });
   if(stageTasks.length>1){
     lines.push("    "+stageTasks.map(function(st){
       return st.length===1?st[0]+"_task":"["+st.map(function(t){return t+"_task";}).join(", ")+"]";
     }).join(" >> "));
   }
   return lines.join("\n");
 }});
