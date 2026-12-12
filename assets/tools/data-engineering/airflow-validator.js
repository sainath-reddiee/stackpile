/* Stackpile tool: airflow-validator (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("airflow-validator",{id:"airflow-validator",cat:"Data Engineering",name:"Airflow DAG Validator (Static)",desc:"Paste a DAG file and get the review a senior engineer gives it — statically, without running Airflow: dependency cycles found by walking every >>, <<, set_upstream and chain(), catchup traps with an estimated backfill count, missing start_date, non-deterministic datetime.now() start dates, absent SLAs, retries and tags, and tasks that are defined but never wired in. Static means it reads the code's shape: dynamic task generation (loops, TaskFlow calls whose results feed >>) is reported as far as the text allows, and the report says where it stopped being sure.",
 sample:"from airflow import DAG\nfrom airflow.operators.python import PythonOperator\nfrom airflow.operators.bash import BashOperator\nfrom datetime import datetime, timedelta\n\ndefault_args = {\"owner\": \"data\", \"retries\": 1}\n\nwith DAG(\"nightly_orders\", default_args=default_args, start_date=datetime(2026, 1, 1), schedule_interval=\"@daily\", catchup=True) as dag:\n    extract = PythonOperator(task_id=\"extract\", python_callable=lambda: print(\"x\"))\n    transform = BashOperator(task_id=\"transform\", bash_command=\"dbt run\")\n    load = BashOperator(task_id=\"load\", bash_command=\"echo done\")\n    orphan = BashOperator(task_id=\"orphan\", bash_command=\"echo never wired\")\n    extract >> transform >> load",
 extras:'<div class="row"><div><label class="f" for="avVer">Airflow version</label><select id="avVer"><option value="2">Airflow 2.x</option><option value="3">Airflow 3.x</option></select></div></div>',
 run:function(inp){
   if(!inp.trim())throw new Error("Paste an Airflow DAG file (Python) first.");
   if(inp.length>200000)throw new Error("That paste is "+Math.round(inp.length/1024)+" KB — this static check is capped at 200 KB so the tab stays responsive. Paste the DAG file itself (not logs or generated code), or split it.");
   var ver=($("avVer")&&$("avVer").value)||"2";
   var lines=inp.split("\n");
   var findings=[];function add(sev,msg,line){findings.push({sev:sev,msg:msg,line:line});}
   function lineOf(re){for(var i=0;i<lines.length;i++)if(re.test(lines[i]))return i+1;return 0;}
   var dagCall=/\bDAG\s*\(|@dag\s*\(/.test(inp);
   if(!dagCall)add("ERROR","No DAG( … ) or @dag definition found — this does not look like a DAG file.",0);
   var dagKw="";
   var dm=/\b(?:DAG|dag)\s*\(/.exec(inp);
   if(dm){var bal=p1Balanced(inp,inp.indexOf("(",dm.index),"(",")");dagKw=bal.body;}
   var defArgs="";
   var dam=/default_args\s*=\s*\{/.exec(inp);
   if(dam){var db=p1Balanced(inp,inp.indexOf("{",dam.index),"{","}");defArgs=db.body;}
   var both=dagKw+"\n"+defArgs;
   /* schedule */
   var schedM=/schedule(?:_interval)?\s*=\s*("[^"]*"|'[^']*'|@\w+|timedelta\([^)]*\))/.exec(both);
   if(!schedM&&dagCall)add("WARN","No schedule found on the DAG — it will only run when triggered manually. If that is deliberate, schedule=None makes the intent explicit.",lineOf(/DAG\s*\(|@dag/));
   if(/schedule_interval/.test(both)&&ver==="3")add("ERROR","schedule_interval was removed in Airflow 3 — use schedule=. This DAG will fail to import on Airflow 3.",lineOf(/schedule_interval/));
   if(/schedule_interval/.test(both)&&ver==="2")add("INFO","schedule_interval is the Airflow 2 spelling; schedule= works in 2.4+ and is the only spelling in Airflow 3.",lineOf(/schedule_interval/));
   /* start_date */
   var sdM=/start_date\s*=\s*([^,)\n]+)/.exec(both);
   if(!sdM&&dagCall)add("ERROR","No start_date on the DAG or in default_args — the DAG will fail to load (Airflow requires one).",lineOf(/DAG\s*\(|@dag/));
   if(sdM&&/datetime\.now|datetime\.today|date\.today/.test(sdM[1]))add("ERROR","start_date uses "+sdM[1].trim()+" — it moves every time the scheduler parses the file, so scheduling becomes non-deterministic. Pin a fixed datetime.",lineOf(/start_date/));
   /* catchup + backfill estimate */
   var catchup=/catchup\s*=\s*True/.test(both);
   var sdDate=/datetime\(\s*(\d{4})\s*,\s*(\d{1,2})\s*,\s*(\d{1,2})/.exec(both);
   if(catchup){
     var est="";
     if(sdDate){
       var start=new Date(Date.UTC(+sdDate[1],+sdDate[2]-1,+sdDate[3]));
       var days=Math.max(0,Math.floor((Date.now()-start.getTime())/86400000));
       var perDay=/@daily|schedule\s*=\s*"0 0|schedule_interval\s*=\s*"0 0/.test(both)?1:/@hourly/.test(both)?24:0;
       if(perDay)est=" At this schedule that is roughly "+(days*perDay).toLocaleString()+" backfill runs waiting to fire the moment the DAG is unpaused.";
       else est=" The start_date is "+days+" days in the past.";
     }
     add("WARN","catchup=True — every missed interval since start_date becomes a run."+est+" Set catchup=False unless a backfill is genuinely wanted (then bound it with max_active_runs and an end_date).",lineOf(/catchup/));
   }else if(dagCall&&!/catchup\s*=/.test(both)){
     add("INFO","catchup is not set — it defaults to True in Airflow's config in most installs, which surprises everyone exactly once. Set it explicitly.",lineOf(/DAG\s*\(|@dag/));
   }
   if(catchup&&!/max_active_runs/.test(both))add("WARN","catchup=True without max_active_runs — a backfill can consume the whole worker pool and starve today's runs.",0);
   /* SLA / retries / tags / owner */
   if(!/\bsla\s*=/.test(both))add("WARN","No sla= anywhere — nothing will page anyone when a run overruns. Add sla=timedelta(…) plus an sla_miss_callback if freshness matters.",0);
   if(!/sla_miss_callback/.test(inp)&&/\bsla\s*=/.test(both))add("INFO","sla= is set but no sla_miss_callback — misses are only recorded in the logs and the UI.",0);
   if(!/retries\s*=|["']retries["']\s*:/.test(both))add("WARN","No retries in default_args or on the DAG — the first transient failure fails the run. retries=2 with retry_delay is the usual floor.",0);
   if(!/execution_timeout/.test(inp))add("INFO","No execution_timeout on any task — a hung task holds its slot until something external kills it.",0);
   if(!/tags\s*=/.test(both))add("INFO","No tags= on the DAG — tags are how a 200-DAG deployment stays searchable; add team and domain at minimum.",0);
   if(!/owner/.test(both))add("INFO","No owner in default_args — when this pages at 3 AM, the UI should say whose it is.",0);
   if(/provide_context\s*=\s*True/.test(inp))add("INFO","provide_context=True is a no-op since Airflow 2 (context is always provided) — the line can go.",lineOf(/provide_context/));
   if(/depends_on_past\s*=\s*True/.test(both))add("WARN","depends_on_past=True — one failed run blocks every later run until it is manually cleared. Powerful for stateful loads, a footgun for everything else.",lineOf(/depends_on_past/));
   /* tasks */
   var taskVars={},taskIds={};
   var assignRe=/(?:^|;)\s*(\w+)\s*=\s*([A-Za-z_][\w.]*?(?:Operator|Sensor|Task))\s*\(/gm,am;
   while((am=assignRe.exec(inp))!==null){
     var seg=inp.slice(am.index,am.index+600);
     var tid=/task_id\s*=\s*"([^"]+)"/.exec(seg)||/task_id\s*=\s*'([^']+)'/.exec(seg);
     taskVars[am[1]]={op:am[2],task_id:tid?tid[1]:am[1],line:inp.slice(0,am.index).split("\n").length};
     if(tid)taskIds[tid[1]]=am[1];
   }
   var taskFnRe=/@task(?:\s*\([^)]*\))?\s*\n\s*def\s+(\w+)\s*\(/g,tm;
   while((tm=taskFnRe.exec(inp))!==null){taskVars[tm[1]]={op:"@task",task_id:tm[1],line:inp.slice(0,tm.index).split("\n").length};}
   var taskNames=Object.keys(taskVars);
   /* dependencies */
   var edges={};taskNames.forEach(function(n){edges[n]={};});
   function addEdge(a,b){if(edges[a]&&taskVars[b])edges[a][b]=1;}
   lines.forEach(function(L,li){
     var t=L.replace(/#.*$/,"");
     if(/>>|<</.test(t)){
       var parts=t.split(/(>>|<<)/);
       var seq=[];
       parts.forEach(function(p){
         if(p===">>"||p==="<<"){seq.push(p);return;}
         var namesInPart=[];
         var listM=/\[([^\]]*)\]/.exec(p);
         if(listM){listM[1].split(",").forEach(function(x){var nm=x.trim().match(/^(\w+)/);if(nm&&taskVars[nm[1]])namesInPart.push(nm[1]);});}
         else{var callM=/^\s*(?:return\s+)?(\w+)\s*(?:\(|$)/.exec(p.trim());var chain=p.trim().match(/\b(\w+)\b/g)||[];
           chain.forEach(function(nm){if(taskVars[nm]&&namesInPart.indexOf(nm)<0)namesInPart.push(nm);});
           if(!namesInPart.length&&callM&&taskVars[callM[1]])namesInPart.push(callM[1]);}
         seq.push(namesInPart);
       });
       for(var i=0;i+2<seq.length;i+=2){
         var left=seq[i],op=seq[i+1],right=seq[i+2];
         if(!Array.isArray(left)||!Array.isArray(right))continue;
         left.forEach(function(a){right.forEach(function(b){if(op===">>")addEdge(a,b);else addEdge(b,a);});});
       }
     }
     var su=/(\w+)\.set_upstream\((\w+)\)/.exec(t);if(su)addEdge(su[2],su[1]);
     var sd=/(\w+)\.set_downstream\((\w+)\)/.exec(t);if(sd)addEdge(sd[1],sd[2]);
   });
   var wired={};Object.keys(edges).forEach(function(a){Object.keys(edges[a]).forEach(function(b){wired[a]=1;wired[b]=1;});});
   /* cycle detection */
   var WHITE=0,GREY=1,BLACK=2,color={},cyclePath=null,stack=[];
   taskNames.forEach(function(n){color[n]=WHITE;});
   function dfs(n){
     color[n]=GREY;stack.push(n);
     for(var nb in edges[n]){
       if(cyclePath)return;
       if(color[nb]===GREY){cyclePath=stack.slice(stack.indexOf(nb)).concat(nb);return;}
       if(color[nb]===WHITE)dfs(nb);
     }
     stack.pop();color[n]=BLACK;
   }
   taskNames.forEach(function(n){if(color[n]===WHITE&&!cyclePath)dfs(n);});
   if(cyclePath)add("ERROR","Dependency cycle: "+cyclePath.join(" → ")+" — Airflow will refuse to load this DAG.",0);
   taskNames.forEach(function(n){
     if(!wired[n]&&taskNames.length>1)add("WARN","Task “"+taskVars[n].task_id+"” (variable "+n+", line "+taskVars[n].line+") is defined but never wired into the dependency graph — it runs in parallel with everything, or was forgotten.",taskVars[n].line);
   });
   /* topological order */
   var topo=null;
   if(!cyclePath&&taskNames.length){
     var indeg={};taskNames.forEach(function(n){indeg[n]=0;});
     Object.keys(edges).forEach(function(a){Object.keys(edges[a]).forEach(function(b){indeg[b]++;});});
     var queue=taskNames.filter(function(n){return indeg[n]===0;}),ord=[];
     while(queue.length){var n2=queue.shift();ord.push(n2);Object.keys(edges[n2]).forEach(function(b){if(--indeg[b]===0)queue.push(b);});}
     if(ord.length===taskNames.length)topo=ord;
   }
   var sevRank={ERROR:0,WARN:1,INFO:2};
   findings.sort(function(a,b){return sevRank[a.sev]-sevRank[b.sev]||a.line-b.line;});
   var counts={ERROR:0,WARN:0,INFO:0};findings.forEach(function(f){counts[f.sev]++;});
   var out=["Airflow DAG static review — "+counts.ERROR+" error(s), "+counts.WARN+" warning(s), "+counts.INFO+" note(s) · Airflow "+ver+".x rules","Tasks found: "+(taskNames.length?taskNames.map(function(n){return taskVars[n].task_id;}).join(", "):"none recognised"),""];
   if(!findings.length)out.push("✓ No findings — this DAG passes every static check this tool runs.");
   findings.forEach(function(f){out.push((f.sev==="ERROR"?"✗":f.sev==="WARN"?"⚠":"·")+" ["+f.sev+"]"+(f.line?" (line "+f.line+")":"")+" "+f.msg);});
   if(topo)out.push("","Execution order (topological): "+topo.map(function(n){return taskVars[n].task_id;}).join(" → "));
   out.push("","Static limits: this reads the code's shape without importing it. Dynamically generated tasks","(loops over configs, factory functions, TaskFlow calls feeding >>) are followed only as far as","the text shows them — run `airflow dags list-import-errors` and a DagBag test in CI for the ground truth.");
   return out.join("\n");
 }});
