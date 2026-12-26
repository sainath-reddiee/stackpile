/* Stackpile tool: airflow-dag (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("airflow-dag",{id:"airflow-dag",cat:"Data Engineering",name:"Airflow DAG Generator",desc:"Generate a production-shaped Airflow DAG in Python — schedule, retries, catchup off, a real task — from one line of input.",
 sample:"nightly_orders | 0 2 * * * | load_orders",
 extras:'<div class="row"><div><label class="f" for="adStyle">DAG style</label><select id="adStyle"><option value="classic">Classic operators</option><option value="taskflow">TaskFlow (@dag / @task)</option></select></div></div>',
 run:function(inp){
   var KW={False:1,None:1,True:1,and:1,as:1,assert:1,async:1,await:1,break:1,class:1,continue:1,def:1,del:1,elif:1,else:1,except:1,finally:1,for:1,from:1,global:1,if:1,import:1,in:1,is:1,lambda:1,nonlocal:1,not:1,or:1,pass:1,raise:1,return:1,try:1,while:1,with:1,yield:1};
   /* Names the generated file imports or defines itself: a task with one of
      these ids would shadow the import and break the DAG at parse time. */
   var RESERVED={DAG:1,Dataset:1,PythonOperator:1,BashOperator:1,FileSensor:1,datetime:1,timedelta:1,pendulum:1,dag:1,task:1,sla_miss_alert:1,on_failure_alert:1,get_current_context:1};
   var SUPPORTED="retries, retry_delay_min, owner, tz, catchup, start, tags, style, sla_hours, alert, datasets, map, max_active_runs, pool, pool_slots";
   var rawIn=String(inp),detectedNote="";
   if(rawIn.indexOf("|")<0&&/\bDAG\b/i.test(rawIn)&&!/\b(Operator|Sensor)\s*\(/.test(rawIn)){
     /* Plain-English DAG description -> native form, labelled. Only
        explicit shapes: a named dag, a schedule word/cron, and a task
        list/chain of plain identifiers. Anything vaguer stays loud. */
     var low=rawIn.toLowerCase();
     var idM=rawIn.match(/(?:called|named)\s+([A-Za-z_][\w.-]*)/)||rawIn.match(/\bDAG\s+([a-z][a-z0-9_]*_[a-z0-9_]+)\b/);
     var cronM=rawIn.match(/\b(\d{1,2}\s+\d{1,2}\s+[\d*,\/\-]+\s+[\d*,\/\-A-Za-z]+\s+[\d*,\/\-A-Za-z]+)\b/);
     var schedE=cronM?cronM[1]:/\bhourly\b/.test(low)?"@hourly":/\bweekly\b/.test(low)?"@weekly":
       /\bmonthly\b/.test(low)?"@monthly":/\bweekdays?\b/.test(low)?"0 0 * * 1-5":
       /\bdaily\b|every\s+day/.test(low)?"@daily":null;
     var taskM=rawIn.match(/tasks?\s*[:]?\s+([a-z][a-z0-9_]*(?:\s*(?:,|>>|->|then)\s*[a-z][a-z0-9_]*)+)/i)||
       rawIn.match(/(?:that|to)\s+([a-z][a-z0-9_]*(?:\s+then\s+[a-z][a-z0-9_]*)+)/i);
     if(idM&&schedE&&taskM){
       var chain=taskM[1].split(/\s*(?:,|>>|->|then)\s*/).filter(Boolean).join(" >> ");
       detectedNote="# Detected: plain-English DAG description read as dag_id="+idM[1]+", schedule="+schedE+", tasks "+chain+". Review before use.\n";
       rawIn=idM[1]+" | "+schedE+" | "+chain;
     }
   }
   var p=rawIn.split("|").map(function(x){return x.trim();});
   if(p.length<3||!p[0]||!p[2])throw new Error("Use: dag_id | cron | task_chain  — e.g. nightly_orders | 0 2 * * * | extract >> transform >> load  (options after more | : "+SUPPORTED+"). Task suffixes: extract:bash, wait_file:sensor, load:python, process:map. For a dataset-triggered DAG use schedule None plus datasets=a,b.");
   var dagId=p[0];
   if(!/^[A-Za-z_][\w.-]*$/.test(dagId))throw new Error("dag_id '"+dagId+"' must start with a letter/underscore and contain only letters, digits, underscore, dot or dash.");
   if(dagId.length>250)throw new Error("dag_id is "+dagId.length+" characters — Airflow caps dag_id at 250.");
   /* ---- task chain: a >> b >> [c:bash, d:sensor] >> e:map ---- */
   var stages=p[2].split(">>").map(function(s){return s.trim();});
   var tasks=[],taskById={};
   var stageTasks=stages.map(function(st){
     if(!st)throw new Error("Task chain '"+p[2]+"' has an empty stage around '>>'.");
     var names;
     if(/^\[.*\]$/.test(st))names=st.slice(1,-1).split(",").map(function(x){return x.trim();});
     else if(/[\[\],]/.test(st))throw new Error("Task stage '"+st+"': use [a, b] for parallel tasks, or a single task_id.");
     else names=[st];
     if(!names.length||names.some(function(n){return !n;}))throw new Error("Task stage '"+st+"' lists an empty task_id.");
     return names.map(function(tok){
       var parts=tok.split(":"),n=parts[0].trim(),op=null,mapped=false;
       for(var si=1;si<parts.length;si++){
         var suf=parts[si].trim().toLowerCase();
         if(!suf)throw new Error("Task '"+tok+"' has an empty suffix after ':'. Suffixes: :python, :bash, :sensor, :map (e.g. extract:bash, wait_file:sensor, process:map).");
         if(suf==="map"){
           if(mapped)throw new Error("Task '"+tok+"' repeats :map — write it once, e.g. "+n+":map.");
           mapped=true;
         }else if(suf==="python"||suf==="bash"||suf==="sensor"){
           if(op)throw new Error("Task '"+tok+"' names two operators (:"+op+" and :"+suf+") — a task is one operator; pick one.");
           op=suf;
         }else throw new Error("Task '"+tok+"': unknown suffix ':"+suf+"'. Supported suffixes: :python (default), :bash (BashOperator), :sensor (FileSensor, poke mode), :map (dynamic task mapping).");
       }
       if(!/^[A-Za-z_][\w]*$/.test(n))throw new Error("task_id '"+n+"' must be a plain Python identifier (it becomes a function/variable name).");
       if(KW[n])throw new Error("task_id '"+n+"' is a Python keyword — def "+n+"(...) would not parse. Rename it, e.g. "+n+"_task.");
       if(RESERVED[n])throw new Error("task_id '"+n+"' would shadow the '"+n+"' name the generated DAG imports/defines itself and break it at parse time. Rename it, e.g. "+n+"_step.");
       if(taskById[n])throw new Error("task_id '"+n+"' appears twice in the chain; Airflow task_ids must be unique within a DAG.");
       var t={id:n,op:op||"python",map:mapped};
       taskById[n]=t;tasks.push(t);
       return t;
     });
   });
   if(tasks.length>100)throw new Error(tasks.length+" tasks in one chain — this generator caps at 100; split the DAG or generate the repetitive part with :map dynamic mapping.");
   tasks.forEach(function(t){
     if(taskById[t.id+"_task"])throw new Error("task_ids '"+t.id+"' and '"+t.id+"_task' collide in the generated code (the operator variable for '"+t.id+"' is "+t.id+"_task, which would overwrite the '"+t.id+"_task' callable). Rename one of them.");
   });
   /* ---- options ---- */
   var opt={retries:2,retry_delay_min:5,owner:null,tz:null,catchup:false,start:"2026-01-01",tags:["data-platform"],
            style:null,sla_hours:null,alert:null,datasets:null,map:null,max_active_runs:null,pool:null,pool_slots:null};
   var seenOpt={};
   for(var i=3;i<p.length;i++){
     var m=p[i].match(/^([a-z_]+)\s*=\s*(.+)$/);
     if(!m)throw new Error("Option '"+p[i]+"' is not key=value. Supported: "+SUPPORTED+".");
     var k=m[1],v=m[2].trim();
     if(seenOpt[k])throw new Error("Option '"+k+"' is given twice — remove one; silently keeping the last value is how the wrong retries/SLA ships.");
     seenOpt[k]=1;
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
       var tagSeen={};
       tags.forEach(function(t){if(tagSeen[t])throw new Error("tags='"+v+"' repeats tag '"+t+"'.");tagSeen[t]=1;});
       opt.tags=tags;
     }
     else if(k==="style"){
       if(!/^(classic|taskflow)$/i.test(v))throw new Error("style='"+v+"' must be classic (operators) or taskflow (@dag/@task).");
       opt.style=v.toLowerCase();
     }
     else if(k==="sla_hours"){
       if(!/^\d+(\.\d+)?$/.test(v))throw new Error("sla_hours='"+v+"' must be a positive number of hours, e.g. sla_hours=4 or sla_hours=0.5.");
       var sh=parseFloat(v);
       if(!(sh>0)||sh>168)throw new Error("sla_hours="+v+" must be over 0 and at most 168 (one week) — an SLA longer than that never pages anyone in time.");
       opt.sla_hours=sh;
     }
     else if(k==="alert"){
       if(!/^(email|slack|none)$/i.test(v))throw new Error("alert='"+v+"' must be email, slack or none.");
       opt.alert=v.toLowerCase();
     }
     else if(k==="datasets"){
       var ds=v.split(",").map(function(x){return x.trim();});
       if(ds.length>20)throw new Error("datasets lists "+ds.length+" datasets — cap is 20; a DAG waiting on more than that should be split.");
       var dsSeen={};
       ds.forEach(function(x){
         if(!/^[A-Za-z0-9][\w\-.\/:@%+=~]*$/.test(x))throw new Error("dataset '"+x+"' contains characters this generator will not emit; use a plain name or URI (e.g. orders, s3://bucket/orders) with no spaces or quotes.");
         if(dsSeen[x])throw new Error("datasets='"+v+"' repeats dataset '"+x+"'.");
         dsSeen[x]=1;
       });
       opt.datasets=ds;
     }
     else if(k==="map"){
       if(!/^[A-Za-z_][\w]*$/.test(v))throw new Error("map='"+v+"' must be a task_id from the chain (the task to expand with dynamic task mapping).");
       opt.map=v;
     }
     else if(k==="max_active_runs"){
       if(!/^\d+$/.test(v))throw new Error("max_active_runs='"+v+"' must be a positive integer.");
       var mar=+v;
       if(mar<1||mar>100)throw new Error("max_active_runs="+mar+" must be 1-100 (0 would mean the DAG can never run; over 100 concurrent runs of one DAG is a backfill accident, not a setting).");
       opt.max_active_runs=mar;
     }
     else if(k==="pool"){
       if(!/^[A-Za-z0-9][\w.-]*$/.test(v))throw new Error("pool='"+v+"' must be a plain pool name (letters/digits/underscore/dot/dash). The pool must exist in Airflow (Admin > Pools) or tasks stay queued forever.");
       opt.pool=v;
     }
     else if(k==="pool_slots"){
       if(!/^\d+$/.test(v)||+v<1||+v>100)throw new Error("pool_slots='"+v+"' must be an integer 1-100 (slots each task consumes from its pool).");
       opt.pool_slots=+v;
     }
     else if(k==="sla")throw new Error("Unknown option 'sla' — use sla_hours=<hours> (e.g. sla_hours=4) so the unit is explicit.");
     else throw new Error("Unknown option '"+k+"'. Supported: "+SUPPORTED+".");
   }
   if(opt.pool_slots!==null&&!opt.pool)throw new Error("pool_slots="+opt.pool_slots+" has no effect without pool=<name> — add pool=… or drop pool_slots.");
   if(opt.map){
     var mt=taskById[opt.map];
     if(!mt)throw new Error("map="+opt.map+" names a task that is not in the chain ("+tasks.map(function(t){return t.id;}).join(", ")+"). Fix the spelling or add the task to the chain.");
     if(mt.map)throw new Error("Task '"+opt.map+"' is already mapped via the :map suffix — specify dynamic mapping once (suffix or map=, not both).");
     mt.map=true;
   }
   /* style: explicit input option wins over the select; select wins over classic */
   var style=opt.style;
   if(!style){
     var sel=null;
     try{if(typeof $==="function")sel=$("adStyle");}catch(e){sel=null;}
     if(sel&&sel.value){
       if(sel.value!=="classic"&&sel.value!=="taskflow")throw new Error("DAG style select has unexpected value '"+sel.value+"' — expected classic or taskflow.");
       style=sel.value;
     }else style="classic";
   }
   var dagFn=dagId.replace(/[.-]/g,"_")+"_dag";
   if(style==="taskflow"&&(taskById[dagFn]||tasks.some(function(t){return t.id+"_task"===dagFn;})))
     throw new Error("A task_id collides with the generated @dag function name '"+dagFn+"' — rename that task or the dag_id.");
   /* ---- schedule: datasets, preset, None, or a fully validated 5-field cron ---- */
   var sched=p[1],schedPy,schedComment="";
   if(opt.datasets){
     if(sched&&!/^none$/i.test(sched))throw new Error("datasets="+opt.datasets.join(",")+" and schedule '"+sched+"' are mutually exclusive — a DAG is either cron/preset-scheduled or dataset-triggered. Use schedule None with datasets=…, or drop datasets=… and keep the cron.");
     if(opt.catchup)throw new Error("catchup=true with datasets=… makes no sense — a dataset-triggered DAG has no schedule intervals to catch up. Drop catchup (it stays False) or use a cron schedule.");
     schedPy="["+opt.datasets.map(function(x){return "Dataset('"+x+"')";}).join(", ")+"]";
     schedComment="  # dataset-triggered: runs when ALL listed datasets have updated since the last run";
   }
   else if(!sched)throw new Error("Schedule is empty — give a 5-field cron, an @daily-style preset, None for manual-only, or None plus datasets=a,b for a dataset-triggered DAG.");
   else if(/^none$/i.test(sched)){schedPy="None";schedComment="  # manual trigger only (or add datasets=a,b to trigger on data arrival)";}
   else if(/^@(once|hourly|daily|midnight|weekly|monthly|quarterly|yearly|annually)$/.test(sched)){schedPy="'"+sched+"'";}
   else{
     var F=[["minute",0,59,null],["hour",0,23,null],["day-of-month",1,31,null],
            ["month",1,12,{JAN:1,FEB:2,MAR:3,APR:4,MAY:5,JUN:6,JUL:7,AUG:8,SEP:9,OCT:10,NOV:11,DEC:12}],
            ["day-of-week",0,7,{SUN:0,MON:1,TUE:2,WED:3,THU:4,FRI:5,SAT:6}]];
     var fields=sched.split(/\s+/);
     if(fields.length!==5)throw new Error("Schedule '"+sched+"' is neither a 5-field cron expression, an @daily/@weekly-style preset, nor None.");
     var single=[null,null,null,null,null];
     fields.forEach(function(f,i){
       var name=F[i][0],lo=F[i][1],hi=F[i][2],names=F[i][3];
       function val(tok){
         if(names&&names[tok.toUpperCase()]!==undefined)return names[tok.toUpperCase()];
         if(!/^\d+$/.test(tok))throw new Error("Cron "+name+" field '"+f+"': '"+tok+"' is not a number"+(names?" or a valid name":"")+".");
         var n=+tok;
         if(n<lo||n>hi)throw new Error("Cron "+name+" field '"+f+"': "+n+" is outside "+lo+"-"+hi+".");
         return n;
       }
       if(/^[A-Za-z]+$|^\d+$/.test(f))single[i]=val(f);
       f.split(",").forEach(function(part){
         if(!part)throw new Error("Cron "+name+" field '"+f+"' has an empty list item.");
         var sp=part.split("/");
         if(sp.length>2)throw new Error("Cron "+name+" field '"+f+"': '"+part+"' has more than one step slash.");
         var base=sp[0],step=null;
         if(sp.length===2){
           if(!/^\d+$/.test(sp[1])||+sp[1]<1)throw new Error("Cron "+name+" field '"+f+"': step '"+sp[1]+"' must be a positive integer.");
           step=+sp[1];
           if(step>hi-lo+1)throw new Error("Cron "+name+" field '"+f+"': step "+step+" exceeds the whole "+name+" range ("+(hi-lo+1)+" values) — write the single value it would fire at instead.");
         }
         if(base==="*")return;
         var rp=base.split("-");
         if(rp.length===1){val(rp[0]);/* single-value step 2/15 is legal croniter: 2,17,32,47 (2-max/15). */}
         else if(rp.length===2){
           var a=val(rp[0]),b=val(rp[1]);
           if(a>b)throw new Error("Cron "+name+" field '"+f+"': range '"+base+"' is reversed ("+a+" > "+b+"); cron does not wrap ranges.");
         }else throw new Error("Cron "+name+" field '"+f+"': '"+part+"' is not a value, range, list or step.");
       });
     });
     /* Impossible DOM is fatal only when DOW is unrestricted: with both
        restricted the cron OR rule fires on the weekday match alone
        (0 0 30 2 MON = Mondays in February). */
     var dowRestricted=!(fields[4]==="*"||fields[4]==="*/1");
     function expandField(f,i){
       var lo=F[i][1],hi=F[i][2],names=F[i][3],set={};
       f.split(",").forEach(function(part){
         var sp=part.split("/"),step=sp[1]?+sp[1]:1,base=sp[0],a,b;
         function v(tok){return names&&names[tok.toUpperCase()]!==undefined?names[tok.toUpperCase()]:+tok;}
         if(base==="*"){a=lo;b=hi;}
         else if(base.indexOf("-")>=0){var rp=base.split("-");a=v(rp[0]);b=v(rp[1]);}
         else{a=v(base);b=sp[1]?hi:a;}
         for(var x=a;x<=b;x+=step)set[x]=1;
       });
       return Object.keys(set).map(Number);
     }
     if(!dowRestricted){
       var doms=expandField(fields[2],2),mons=expandField(fields[3],3);
       var maxDom=[31,29,31,30,31,30,31,31,30,31,30,31];
       var possible=doms.some(function(d){return mons.some(function(mo){return d<=maxDom[mo-1];});});
       if(!possible)throw new Error("Cron '"+sched+"' can never fire: day-of-month "+doms.join(",")+" does not exist in month(s) "+mons.join(",")+" (February has at most 29, leap years only). Fix the day or the month, or restrict day-of-week if you meant the cron OR rule.");
     }
     schedPy="'"+sched+"'";
   }
   /* ---- emit ---- */
   var sd=opt.start.split("-").map(Number);
   var hasPython=tasks.some(function(t){return t.op==="python";});
   var hasBash=tasks.some(function(t){return t.op==="bash";});
   var hasSensor=tasks.some(function(t){return t.op==="sensor";});
   var lines=[];
   if(opt.tz)lines.push("import pendulum");
   lines.push("from datetime import "+(opt.tz?"timedelta":"datetime, timedelta"));
   if(style==="taskflow")lines.push("from airflow.decorators import dag"+(hasPython?", task":""));
   else lines.push("from airflow import DAG");
   if(opt.datasets)lines.push("from airflow.datasets import Dataset  # Airflow 2.4+; renamed Asset in Airflow 3");
   if(style==="classic"&&hasPython)lines.push("from airflow.operators.python import PythonOperator");
   if(hasBash)lines.push("from airflow.operators.bash import BashOperator");
   if(hasSensor)lines.push("from airflow.sensors.filesystem import FileSensor");
   lines.push("");
   if(opt.sla_hours!==null){
     lines.push("def sla_miss_alert(dag, task_list, blocking_task_list, slas, blocking_tis):");
     lines.push("    # TODO: page the on-call (Slack/PagerDuty/email) — an SLA miss nobody hears about is just a log line.");
     lines.push("    print(f'SLA missed in {dag.dag_id}: {[t.task_id for t in task_list]}')");
     lines.push("");
   }
   if(opt.alert==="email"||opt.alert==="slack"){
     lines.push("def on_failure_alert(context):");
     if(opt.alert==="slack"){
       lines.push("    # TODO: post to Slack — read the webhook from an Airflow Connection/Variable or env var, never hardcode it here.");
       lines.push("    ti = context['task_instance']");
       lines.push("    print(f\"SLACK ALERT: {ti.dag_id}.{ti.task_id} failed on {context['ds']}\")");
     }else{
       lines.push("    # Email alerting is on via email_on_failure below; use this hook for anything extra (ticket, chat, metrics).");
       lines.push("    ti = context['task_instance']");
       lines.push("    print(f\"FAILED: {ti.dag_id}.{ti.task_id} on {context['ds']}\")");
     }
     lines.push("");
   }
   function pyDef(t,indent){
     var out=[];
     if(style==="taskflow")out.push(indent+"@task(task_id='"+t.id+"')");
     var sig=t.map?"item":"";
     if(style!=="taskflow")sig+=(sig?", ":"")+"**context";
     out.push(indent+"def "+t.id+"("+sig+"):");

     out.push(indent+"    # TODO: replace with your "+t.id.replace(/_/g," ")+" code");
     if(t.map)out.push(indent+"    print(item"+(style==="taskflow"?")":", context['ds'])"));
     else if(style==="taskflow")out.push(indent+"    print('"+t.id+"')");
     else out.push(indent+"    print(context['ds'])");
     return out;
   }
   if(style==="classic"){
     tasks.forEach(function(t){
       if(t.op!=="python")return;
       pyDef(t,"").forEach(function(l){lines.push(l);});
       lines.push("");
     });
   }
   /* default_args entries: [pyLine, trailingComment] */
   var da=[];
   if(opt.owner)da.push(["'owner': '"+opt.owner+"',",""]);
   da.push(["'retries': "+opt.retries+",",""]);
   da.push(["'retry_delay': timedelta(minutes="+opt.retry_delay_min+"),",""]);
   if(opt.sla_hours!==null)da.push(["'sla': timedelta(hours="+opt.sla_hours+"),","  # Airflow 2 SLA; Airflow 3 replaced SLAs with deadline alerts"]);
   if(opt.pool)da.push(["'pool': '"+opt.pool+"',","  # pool must exist (Admin > Pools) or tasks stay queued forever"]);
   if(opt.pool_slots!==null)da.push(["'pool_slots': "+opt.pool_slots+",",""]);
   if(opt.alert==="email"){
     da.push(["'email': ['alerts@example.com'],","  # TODO: real on-call address(es)"]);
     da.push(["'email_on_failure': True,",""]);
     da.push(["'email_on_retry': False,",""]);
     da.push(["'on_failure_callback': on_failure_alert,",""]);
   }else if(opt.alert==="slack"){
     da.push(["'email_on_failure': False,","  # alerting goes to Slack via the callback, not email"]);
     da.push(["'on_failure_callback': on_failure_alert,",""]);
   }else if(opt.alert==="none"){
     da.push(["'email_on_failure': False,","  # alert=none: failures are visible in the UI only"]);
   }
   if(style==="taskflow")lines.push("@dag(");
   else lines.push("with DAG(");
   lines.push("    dag_id='"+dagId+"',");
   lines.push("    schedule="+schedPy+","+schedComment);
   lines.push("    start_date="+(opt.tz
     ?"pendulum.datetime("+sd[0]+", "+sd[1]+", "+sd[2]+", tz='"+opt.tz+"'),  # schedule fires in "+opt.tz+", not UTC"
     :"datetime("+sd[0]+", "+sd[1]+", "+sd[2]+"),  # naive = UTC in Airflow; add | tz=Asia/Kolkata for local-time schedules"));
   lines.push("    catchup="+(opt.catchup
     ?"True,  # WARNING: backfills every missed interval since start_date"
     :"False,"+(opt.datasets?"  # dataset-triggered DAGs have no intervals to catch up":"")));
   if(opt.max_active_runs!==null)lines.push("    max_active_runs="+opt.max_active_runs+",  # cap concurrent runs (backfills queue instead of stampeding)");
   if(opt.sla_hours!==null)lines.push("    sla_miss_callback=sla_miss_alert,");
   lines.push("    default_args={");
   da.forEach(function(e){lines.push("        "+e[0]+e[1]);});
   lines.push("    },");
   lines.push("    tags=["+opt.tags.map(function(t){return "'"+t+"'";}).join(", ")+"],");
   if(style==="taskflow"){lines.push(")");lines.push("def "+dagFn+"():");}
   else lines.push(") as dag:");
   if(style==="taskflow"){
     var pyTasks=tasks.filter(function(t){return t.op==="python";});
     pyTasks.forEach(function(t,idx){
       pyDef(t,"    ").forEach(function(l){lines.push(l);});
       if(idx<pyTasks.length-1)lines.push("");
     });
     if(pyTasks.length)lines.push("");
   }
   tasks.forEach(function(t){
     var v=t.id+"_task";
     if(t.op==="python"){
       if(style==="taskflow"){
         lines.push("    "+v+" = "+(t.map
           ?t.id+".expand(item=['item-1', 'item-2'])  # TODO: expand over the real items (list or upstream XCom)"
           :t.id+"()"));
       }else if(t.map){
         lines.push("    "+v+" = PythonOperator.partial(task_id='"+t.id+"', python_callable="+t.id+").expand(");
         lines.push("        op_kwargs=[{'item': 'item-1'}, {'item': 'item-2'}],  # TODO: real items, or expand over an upstream XCom");
         lines.push("    )");
       }else lines.push("    "+v+" = PythonOperator(task_id='"+t.id+"', python_callable="+t.id+")");
     }else if(t.op==="bash"){
       if(t.map){
         lines.push("    "+v+" = BashOperator.partial(task_id='"+t.id+"').expand(");
         lines.push("        bash_command=['echo TODO item-1', 'echo TODO item-2'],  # TODO: one command per mapped instance");
         lines.push("    )");
       }else lines.push("    "+v+" = BashOperator(task_id='"+t.id+"', bash_command='echo TODO: "+t.id.replace(/_/g," ")+"')  # TODO: real command");
     }else{ /* sensor */
       if(t.map){
         lines.push("    "+v+" = FileSensor.partial(task_id='"+t.id+"', mode='poke', poke_interval=60, timeout=3600).expand(");
         lines.push("        filepath=['/data/incoming/"+t.id+"-1.csv', '/data/incoming/"+t.id+"-2.csv'],  # TODO: real paths");
         lines.push("    )");
       }else lines.push("    "+v+" = FileSensor(task_id='"+t.id+"', filepath='/data/incoming/"+t.id+".csv', mode='poke', poke_interval=60, timeout=3600)  # TODO: real path; poke holds a worker slot — use mode='reschedule' for long waits");
     }
   });
   if(stageTasks.length>1){
     lines.push("    "+stageTasks.map(function(st){
       return st.length===1?st[0].id+"_task":"["+st.map(function(t){return t.id+"_task";}).join(", ")+"]";
     }).join(" >> "));
   }
   if(style==="taskflow"){lines.push("");lines.push("");lines.push(dagFn+"()");}
   return detectedNote+lines.join("\n");
 }});
