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
   var findings=[];function add(sev,msg,line){findings.push({sev:sev,msg:msg,line:line||0});}
   /* ---------- self-contained parsing helpers (no new globals) ---------- */
   /* Blank comments (and optionally string contents) while preserving every
      character position and newline, so line numbers stay true and a
      catchup=True inside a comment or a ">>" inside a bash_command can
      never produce a finding. */
   function mask(src,blankStrings){
     var out=src.split(""),i=0,n=src.length;
     while(i<n){
       var c=src.charAt(i);
       if(c==="#"){while(i<n&&src.charAt(i)!=="\n"){out[i]=" ";i++;}continue;}
       if(c==="'"||c==='"'){
         var triple=src.substr(i,3)===c+c+c,q=triple?c+c+c:c,j=i+q.length;
         while(j<n){
           if(src.charAt(j)==="\\"){j+=2;continue;}
           if(src.substr(j,q.length)===q){j+=q.length;break;}
           if(!triple&&src.charAt(j)==="\n")break;
           j++;
         }
         if(blankStrings)for(var k=i;k<Math.min(j,n);k++)if(out[k]!=="\n")out[k]=" ";
         i=j;continue;
       }
       i++;
     }
     return out.join("");
   }
   var code=mask(inp,false),masked=mask(inp,true);
   var codeLines=code.split("\n"),maskedLines=masked.split("\n");
   var lineStarts=[0];
   for(var li=0;li<inp.length;li++)if(inp.charAt(li)==="\n")lineStarts.push(li+1);
   function lineAt(idx){
     var lo=0,hi=lineStarts.length-1;
     while(lo<hi){var mid=(lo+hi+1)>>1;if(lineStarts[mid]<=idx)lo=mid;else hi=mid-1;}
     return lo+1;
   }
   function lineOf(re){for(var i=0;i<maskedLines.length;i++)if(re.test(maskedLines[i]))return i+1;return 0;}
   /* Balanced-bracket body starting at src[openIdx], string/comment aware.
      (p1Balanced from app-02.js does this too; a local copy keeps the tool
      correct even if that global is absent, and handles triple quotes.) */
   function bal(src,openIdx,open,close){
     var depth=0,i=openIdx,n=src.length;
     while(i<n){
       var c=src.charAt(i);
       if(c==="#"){while(i<n&&src.charAt(i)!=="\n")i++;continue;}
       if(c==="'"||c==='"'){
         var triple=src.substr(i,3)===c+c+c,q=triple?c+c+c:c;i+=q.length;
         while(i<n){
           if(src.charAt(i)==="\\"){i+=2;continue;}
           if(src.substr(i,q.length)===q){i+=q.length;break;}
           if(!triple&&src.charAt(i)==="\n")break;
           i++;
         }
         continue;
       }
       if(c===open)depth++;
       else if(c===close){depth--;if(depth===0)return{body:src.slice(openIdx+1,i),end:i};}
       i++;
     }
     return{body:src.slice(openIdx+1),end:n};
   }
   function splitTop(s){
     var parts=[],depth=0,cur="",i=0;
     while(i<s.length){
       var c=s.charAt(i);
       if(c==="'"||c==='"'){
         var triple=s.substr(i,3)===c+c+c,q=triple?c+c+c:c,start=i;i+=q.length;
         while(i<s.length){
           if(s.charAt(i)==="\\"){i+=2;continue;}
           if(s.substr(i,q.length)===q){i+=q.length;break;}
           if(!triple&&s.charAt(i)==="\n")break;
           i++;
         }
         cur+=s.slice(start,i);continue;
       }
       if(c==="("||c==="["||c==="{")depth++;
       if(c===")"||c==="]"||c==="}")depth--;
       if(c===","&&depth===0){parts.push(cur);cur="";i++;continue;}
       cur+=c;i++;
     }
     if(cur.trim())parts.push(cur);
     return parts;
   }
   /* Parse a call-arg body or dict body into positional + keyword/dict entries. */
   function parseArgs(body){
     var pos=[],kw={};
     splitTop(body).forEach(function(part){
       var t=part.trim();if(!t)return;
       var m=t.match(/^(?:["'](\w+)["']\s*:|(\w+)\s*=(?!=))\s*([\s\S]*)$/);
       if(m){var key=m[1]||m[2];(kw[key]=kw[key]||[]).push(m[3].trim());}
       else pos.push(t);
     });
     return{pos:pos,kw:kw};
   }
   function litStr(v){
     if(v===undefined||v===null)return null;
     var m=String(v).trim().match(/^(?:[rbfuRBFU]{0,2})("([^"\\]*)"|'([^'\\]*)')$/);
     return m?(m[2]!==undefined?m[2]:m[3]):null;
   }
   function isTrue(v){return v!==undefined&&/^True\b/.test(String(v).trim());}
   function intVal(v){var t=String(v===undefined?"":v).trim();return /^-?\d+$/.test(t)?parseInt(t,10):null;}
   function mergeKw(dst,src){Object.keys(src).forEach(function(k){dst[k]=(dst[k]||[]).concat(src[k]);});}
   /* ---------- scope pass: what runs at parse time vs inside a task ---------- */
   var dagAssignVars={};
   maskedLines.forEach(function(L){
     var m=L.match(/^\s*(\w+)\s*=\s*DAG\s*\(/);if(m)dagAssignVars[m[1]]=1;
   });
   var scope=[],defs=[],stack=[],pendingDec=[],decDepth=0;
   for(var si=0;si<lines.length;si++){
     var mline=maskedLines[si],trim=mline.trim();
     var indent=mline.match(/^[\t ]*/)[0].replace(/\t/g,"    ").length;
     if(!trim){scope.push({indent:indent,inDef:false,runtime:false,dagCtx:null,defName:null});continue;}
     while(stack.length&&stack[stack.length-1].indent>=indent)stack.pop();
     var innerDef=null,dagCtx=null;
     for(var bi=stack.length-1;bi>=0;bi--){
       if(!innerDef&&stack[bi].type==="def")innerDef=stack[bi];
       if(!dagCtx&&stack[bi].dagCtx)dagCtx=stack[bi].dagCtx;
     }
     /* Inside a plain/@task def = runtime; inside @dag body, with DAG, class
        body or module level = executed on every scheduler parse. */
     var runtime=!!(innerDef&&!innerDef.isDagFn);
     scope.push({indent:indent,inDef:!!innerDef,runtime:runtime,dagCtx:dagCtx,
                 defName:innerDef?innerDef.name:null,innerDef:innerDef});
     if(pendingDec.length&&decDepth>0){
       /* Continuation of a multi-line decorator, e.g. @dag(\n dag_id=...,\n):
          keep the decorator pending until the def it decorates. */
       decDepth+=(mline.match(/\(/g)||[]).length-(mline.match(/\)/g)||[]).length;
       continue;
     }
     if(trim.charAt(0)==="@"){
       pendingDec.push({text:codeLines[si].trim(),name:(trim.match(/^@([\w.]+)/)||[])[1]||"",line:si+1,idx:lineStarts[si]+indent});
       decDepth=(mline.match(/\(/g)||[]).length-(mline.match(/\)/g)||[]).length;
       continue;
     }
     var defM=trim.match(/^def\s+(\w+)\s*\(/);
     var withM=trim.match(/^with\s+([\s\S]+?):?\s*$/);
     if(defM){
       var decNames=pendingDec.map(function(d){return d.name.split(".").pop();});
       var blk={type:"def",indent:indent,name:defM[1],line:si+1,
                isDagFn:decNames.indexOf("dag")>=0,isTaskFn:decNames.indexOf("task")>=0||pendingDec.some(function(d){return /^task\./.test(d.name);}),
                decorators:pendingDec.slice(),dagCtx:null};
       if(blk.isDagFn)blk.dagCtx="dagfn:"+blk.name;
       defs.push(blk);stack.push(blk);
     }else if(/^class\s+\w+/.test(trim)){
       stack.push({type:"class",indent:indent,name:(trim.match(/^class\s+(\w+)/)||[])[1],line:si+1,dagCtx:null});
     }else if(withM){
       var isDagWith=/\bDAG\s*\(/.test(mline)||!!dagAssignVars[(trim.match(/^with\s+(\w+)\s*:/)||[])[1]];
       var wid=null;
       var idm=codeLines[si].match(/\bDAG\s*\(\s*(?:dag_id\s*=\s*)?["']([^"']+)["']/)||codeLines[si].match(/dag_id\s*=\s*["']([^"']+)["']/);
       if(idm)wid=idm[1];
       stack.push({type:"with",indent:indent,line:si+1,dagCtx:isDagWith?("dag:"+(wid||("with@"+(si+1)))):null});
     }else if(/^(for|while|if|elif|else|try|except|finally)\b/.test(trim)){
       stack.push({type:"block",indent:indent,line:si+1,dagCtx:null});
     }
     pendingDec=[];
   }
   /* ---------- DAG definitions + default_args ---------- */
   var dagOcc=[],dagKwMap={},dagBodies=[];
   var dagRe=/\bDAG\s*\(/g,dm2;
   while((dm2=dagRe.exec(code))!==null){
     var dLine=lineAt(dm2.index),dTrim=maskedLines[dLine-1].trim();
     if(/^(def|class|from|import)\b/.test(dTrim))continue;
     var dbal=bal(code,code.indexOf("(",dm2.index),"(",")");
     var dargs=parseArgs(dbal.body);
     var did=litStr((dargs.kw.dag_id||[])[0])||litStr(dargs.pos[0]);
     dagOcc.push({id:did,line:dLine,args:dargs});
     dagBodies.push(dbal.body);mergeKw(dagKwMap,dargs.kw);
   }
   var dagFns=defs.filter(function(d){return d.isDagFn;});
   dagFns.forEach(function(d){
     var dec=d.decorators.filter(function(x){return x.name.split(".").pop()==="dag";})[0];
     var args={pos:[],kw:{}},body="";
     if(dec){
       var paren=code.indexOf("(",dec.idx);
       var defIdx=lineStarts[d.line-1];
       if(paren>=0&&paren<defIdx){var b=bal(code,paren,"(",")");body=b.body;args=parseArgs(body);}
     }
     var id=litStr((args.kw.dag_id||[])[0])||d.name;
     dagOcc.push({id:id,line:d.line,args:args,fn:d.name});
     if(body){dagBodies.push(body);mergeKw(dagKwMap,args.kw);}
     d.dagId=id;
   });
   var dagCall=dagOcc.length>0;
   if(!dagCall)add("ERROR","No DAG( … ) or @dag definition found — this does not look like a DAG file.",0);
   var dagIdLines={};
   dagOcc.forEach(function(o){
     if(!o.id)return;
     (dagIdLines[o.id]=dagIdLines[o.id]||[]).push(o.line);
     if(!/^[\w.-]+$/.test(o.id))add("ERROR","dag_id \""+o.id+"\" (line "+o.line+") contains characters Airflow does not allow in a dag_id (letters, digits, underscore, dot, dash only).",o.line);
   });
   Object.keys(dagIdLines).forEach(function(id){
     if(dagIdLines[id].length>1)add("ERROR","Duplicate dag_id \""+id+"\" defined "+dagIdLines[id].length+" times in this file (lines "+dagIdLines[id].join(", ")+") — Airflow keys DAGs by dag_id, so one definition silently shadows the other. Rename one.",dagIdLines[id][0]);
   });
   var defArgMap={},defArgBodies=[];
   var daRe=/default_args\s*=\s*\{/g,dam2;
   while((dam2=daRe.exec(code))!==null){
     var dbb=bal(code,code.indexOf("{",dam2.index),"{","}");
     defArgBodies.push(dbb.body);mergeKw(defArgMap,parseArgs(dbb.body).kw);
   }
   (dagKwMap.default_args||[]).forEach(function(v){
     var t=v.trim();
     if(t.charAt(0)==="{"){var inner=bal(t,0,"{","}").body;defArgBodies.push(inner);mergeKw(defArgMap,parseArgs(inner).kw);}
   });
   var both=dagBodies.join("\n")+"\n"+defArgBodies.join("\n");
   /* DAG-only params smuggled into default_args get passed to every operator. */
   ["catchup","schedule","schedule_interval","tags","max_active_runs","dag_id"].forEach(function(k){
     if(defArgMap[k])add("ERROR","default_args contains "+k+" — that is a DAG parameter, not an operator parameter; Airflow passes default_args to every task constructor, so this fails at import. Move "+k+" onto the DAG/@dag itself.",lineOf(/default_args/));
   });
   /* ---------- tasks: operators, sensors, @task, mapped/TaskFlow calls ---------- */
   var taskVars={},ctors=[],taskIdOcc=[];
   function assignedVar(idx){
     var ln=lineAt(idx),prefix=code.slice(lineStarts[ln-1],idx);
     var m=prefix.match(/(\w+)\s*=(?!=)\s*$/);
     return m?m[1]:null;
   }
   function noteTaskId(id,line,ctx){
     if(id===null||id===undefined)return;
     taskIdOcc.push({id:id,line:line,ctx:ctx||"file"});
     if(!/^[\w.-]+$/.test(id))add("ERROR","task_id \""+id+"\" (line "+line+") contains characters Airflow does not allow in a task_id (letters, digits, underscore, dot, dash only).",line);
   }
   function registerTask(name,entry){
     var prev=taskVars[name];
     if(prev&&prev.ctor&&entry.ctor&&prev.line!==entry.line)
       add("WARN","Variable \""+name+"\" is assigned a second task at line "+entry.line+", overwriting the task from line "+prev.line+" — the first task can no longer be wired into the graph and will run unwired (or was left behind by an edit). Give each task its own variable.",entry.line);
     taskVars[name]=entry;
   }
   var ctorRe=/([A-Za-z_][\w.]*?(?:Operator|Sensor))(\.partial)?\s*\(/g,cm;
   while((cm=ctorRe.exec(code))!==null){
     var cLine=lineAt(cm.index),cTrim=maskedLines[cLine-1].trim();
     if(/^(def|class|from|import)\b/.test(cTrim))continue;
     var cbal=bal(code,code.indexOf("(",cm.index),"(",")");
     var cargs=parseArgs(cbal.body);
     var opShort=cm[1].split(".").pop();
     var tid=litStr((cargs.kw.task_id||[])[0]);
     var cScope=scope[cLine-1]||{};
     var dagKwVal=(cargs.kw.dag||[])[0];
     var ctx=dagKwVal?("dagarg:"+dagKwVal.trim()):(cScope.dagCtx||"file");
     var ctor={op:opShort,task_id:tid,line:cLine,args:cargs,partial:!!cm[2],ctx:ctx,varName:assignedVar(cm.index)};
     ctors.push(ctor);
     noteTaskId(tid,cLine,ctx);
     if(ctor.varName)registerTask(ctor.varName,{op:opShort,task_id:tid||ctor.varName,line:cLine,ctor:ctor});
   }
   var taskFns={};
   defs.filter(function(d){return d.isTaskFn;}).forEach(function(d){
     var dec=d.decorators.filter(function(x){return x.name.split(".").pop()==="task";})[0];
     var args={pos:[],kw:{}};
     if(dec){
       var paren=code.indexOf("(",dec.idx),defIdx=lineStarts[d.line-1];
       if(paren>=0&&paren<defIdx)args=parseArgs(bal(code,paren,"(",")").body);
     }
     var tid=litStr((args.kw.task_id||[])[0])||d.name;
     var dScope=scope[d.line-1]||{};
     taskFns[d.name]={name:d.name,task_id:tid,line:d.line,args:args,ctx:dScope.dagCtx||"file",instantiatedBy:null};
     noteTaskId(tid,d.line,taskFns[d.name].ctx);
     if(!taskVars[d.name])taskVars[d.name]={op:"@task",task_id:tid,line:d.line,placeholder:true,fn:d.name};
   });
   /* Mapped / TaskFlow-call assignments: x = extract(), x = extract.expand(...),
      x = extract.partial(task_id=...).expand(...) */
   var expandRe=/(\w+)\s*=\s*(\w+)(\.partial\s*\(|\.expand\s*\()/g,em;
   while((em=expandRe.exec(code))!==null){
     var base=em[2];
     if(!taskFns[base]&&!taskVars[base])continue;
     var eLine=lineAt(em.index),eTid=null;
     if(/partial/.test(em[3])){
       var pb=bal(code,code.indexOf("(",em.index+em[0].length-1),"(",")");
       eTid=litStr((parseArgs(pb.body).kw.task_id||[])[0]);
       if(!/^\s*\.expand\s*\(/.test(code.slice(pb.end+1,pb.end+40)))continue;
     }
     var baseEntry=taskVars[base];
     registerTask(em[1],{op:"@task (mapped)",task_id:eTid||(taskFns[base]?taskFns[base].task_id:(baseEntry?baseEntry.task_id:base)),line:eLine});
     if(taskFns[base])taskFns[base].instantiatedBy=em[1];
   }
   codeLines.forEach(function(L,idx){
     var m=L.match(/^\s*(\w+)\s*=\s*(\w+)\s*\(/);
     if(m&&taskFns[m[2]]&&m[1]!==m[2]&&!taskVars[m[1]]){
       registerTask(m[1],{op:"@task",task_id:taskFns[m[2]].task_id,line:idx+1});
       taskFns[m[2]].instantiatedBy=m[1];
     }
   });
   /* Duplicate task_id within the same DAG context (same id in two different
      DAGs in one file is legal and is not flagged). */
   var tidGroups={};
   taskIdOcc.forEach(function(o){var k=o.ctx+"|"+o.id;(tidGroups[k]=tidGroups[k]||[]).push(o);});
   Object.keys(tidGroups).forEach(function(k){
     var g=tidGroups[k];
     if(g.length>1)add("ERROR","Duplicate task_id \""+g[0].id+"\" defined "+g.length+" times in the same DAG (lines "+g.map(function(o){return o.line;}).join(", ")+") — Airflow requires task_ids to be unique within a DAG and will refuse to load it. Rename one, or use dynamic task mapping (.expand) if these are meant to be parallel instances of one task.",g[0].line);
   });
   /* ---------- dependencies: >>, <<, set_upstream/downstream, chain() ---------- */
   var taskNamesAll=Object.keys(taskVars);
   var edges={};taskNamesAll.forEach(function(n){edges[n]={};});
   function addEdge(a,b){if(edges[a]&&taskVars[b])edges[a][b]=1;} /* a>>a kept: self-loop is a cycle */
   function namesIn(text){
     var out=[],words=text.match(/\b\w+\b/g)||[];
     words.forEach(function(w){if(taskVars[w]&&out.indexOf(w)<0)out.push(w);});
     return out;
   }
   var joinedLines=[],buf="";
   maskedLines.forEach(function(L){
     buf=buf?buf+" "+L.trim():L;
     if(/(>>|<<)\s*$/.test(L)||/^\s*(>>|<<)/.test(L)&&buf!==L){/* chain continues */}
     else{joinedLines.push(buf);buf="";}
   });
   if(buf)joinedLines.push(buf);
   joinedLines.forEach(function(L){
     var t=L.replace(/^\s*\w+\s*=(?!=)/," ").replace(/^\s*return\b/," ");
     if(!/>>|<</.test(t))return;
     var parts=t.split(/(>>|<<)/),seq=[];
     parts.forEach(function(p){seq.push(p===">>"||p==="<<"?p:namesIn(p));});
     for(var i=0;i+2<seq.length;i+=2){
       var left=seq[i],op=seq[i+1],right=seq[i+2];
       if(!Array.isArray(left)||!Array.isArray(right))continue;
       left.forEach(function(a){right.forEach(function(b){if(op===">>")addEdge(a,b);else addEdge(b,a);});});
     }
   });
   var suRe=/(\w+)\.set_(upstream|downstream)\s*\(/g,sm;
   while((sm=suRe.exec(masked))!==null){
     if(!taskVars[sm[1]])continue;
     var sbal=bal(masked,masked.indexOf("(",sm.index),"(",")");
     namesIn(sbal.body).forEach(function(n){
       if(sm[2]==="upstream")addEdge(n,sm[1]);else addEdge(sm[1],n);
     });
   }
   var chainRe=/\b(chain|cross_downstream)\s*\(/g,chm;
   while((chm=chainRe.exec(masked))!==null){
     var chLine=lineAt(chm.index);
     if(/^(def|class|from|import)\b/.test(maskedLines[chLine-1].trim()))continue;
     var chbal=bal(masked,masked.indexOf("(",chm.index),"(",")");
     var groups=splitTop(chbal.body).map(function(a){return namesIn(a);}).filter(function(g){return g.length;});
     if(chm[1]==="chain"){
       for(var gi=0;gi+1<groups.length;gi++)
         groups[gi].forEach(function(a){groups[gi+1].forEach(function(b){addEdge(a,b);});});
     }else if(groups.length>=2){
       groups[0].forEach(function(a){groups[1].forEach(function(b){addEdge(a,b);});});
     }
   }
   var wired={};
   Object.keys(edges).forEach(function(a){Object.keys(edges[a]).forEach(function(b){wired[a]=1;wired[b]=1;});});
   /* A @task placeholder that was instantiated into a variable (e = extract())
      is not a separate task; the variable is. Keep the placeholder only when
      the function name itself is wired (extract() >> load()). */
   var taskNames=taskNamesAll.filter(function(n){
     var e=taskVars[n];
     return !(e.placeholder&&taskFns[e.fn]&&taskFns[e.fn].instantiatedBy&&!wired[n]);
   });
   var indeg={};taskNames.forEach(function(n){indeg[n]=0;});
   Object.keys(edges).forEach(function(a){Object.keys(edges[a]).forEach(function(b){if(indeg[b]!==undefined)indeg[b]++;});});
   var color={},cyclePath=null;
   taskNames.forEach(function(n){color[n]=0;});
   /* Iterative DFS: a recursive walk overflows the JS stack on a DAG with
      thousands of chained tasks. */
   taskNames.forEach(function(root){
     if(cyclePath||color[root]!==0)return;
     var stack=[{n:root,neighbors:Object.keys(edges[root]),i:0}],path=[root];
     color[root]=1;
     while(stack.length&&!cyclePath){
       var frame=stack[stack.length-1];
       if(frame.i>=frame.neighbors.length){color[frame.n]=2;stack.pop();path.pop();continue;}
       var nb=frame.neighbors[frame.i++];
       if(color[nb]===1){cyclePath=path.slice(path.indexOf(nb)).concat(nb);break;}
       if(color[nb]===0){color[nb]=1;path.push(nb);stack.push({n:nb,neighbors:Object.keys(edges[nb]||{}),i:0});}
     }
   });
   if(cyclePath)add("ERROR","Dependency cycle: "+cyclePath.map(function(n){return taskVars[n].task_id;}).join(" → ")+" — Airflow will refuse to load this DAG.",0);
   taskNames.forEach(function(n){
     if(!wired[n]&&taskNames.length>1)add("WARN","Task “"+taskVars[n].task_id+"” (variable "+n+", line "+taskVars[n].line+") is defined but never wired into the dependency graph — it runs in parallel with everything, or was forgotten.",taskVars[n].line);
   });
   var topo=null;
   if(!cyclePath&&taskNames.length){
     var ind2={},queue=[],ord=[];
     taskNames.forEach(function(n){ind2[n]=indeg[n];if(ind2[n]===0)queue.push(n);});
     while(queue.length){var n2=queue.shift();ord.push(n2);Object.keys(edges[n2]).forEach(function(b){if(ind2[b]!==undefined&&--ind2[b]===0)queue.push(b);});}
     if(ord.length===taskNames.length)topo=ord;
   }
   /* ---------- lint checks ---------- */
   function collectKw(name){
     var out=[];
     (defArgMap[name]||[]).forEach(function(v){out.push({value:v,line:lineOf(new RegExp("['\"]"+name+"['\"]\\s*:|\\b"+name+"\\s*=")),where:"default_args"});});
     (dagKwMap[name]||[]).forEach(function(v){out.push({value:v,line:lineOf(new RegExp("\\b"+name+"\\s*=")),where:"DAG"});});
     ctors.forEach(function(c){(c.args.kw[name]||[]).forEach(function(v){out.push({value:v,line:c.line,where:"task",varName:c.varName,ctor:c});});});
     Object.keys(taskFns).forEach(function(fn){(taskFns[fn].args.kw[name]||[]).forEach(function(v){out.push({value:v,line:taskFns[fn].line,where:"@task",varName:fn});});});
     return out;
   }
   function cronError(s){
     var F=[["minute",0,59,null],["hour",0,23,null],["day-of-month",1,31,null],
            ["month",1,12,{JAN:1,FEB:2,MAR:3,APR:4,MAY:5,JUN:6,JUL:7,AUG:8,SEP:9,OCT:10,NOV:11,DEC:12}],
            ["day-of-week",0,7,{SUN:0,MON:1,TUE:2,WED:3,THU:4,FRI:5,SAT:6}]];
     var fields=s.trim().split(/\s+/);
     if(fields.length!==5)return "has "+fields.length+" field(s) — Airflow cron is 5 fields (minute hour day-of-month month day-of-week); a 6th field usually means a Quartz/seconds expression pasted in, which Airflow will reject";
     var single=[null,null,null,null,null],err=null;
     fields.forEach(function(f,i){
       if(err)return;
       var name=F[i][0],lo=F[i][1],hi=F[i][2],names=F[i][3];
       function val(tok){
         if(names&&names[tok.toUpperCase()]!==undefined)return names[tok.toUpperCase()];
         if(!/^\d+$/.test(tok)){err=name+" field '"+f+"': '"+tok+"' is not a number"+(names?" or a valid name":"");return null;}
         var n=+tok;
         if(n<lo||n>hi){err=name+" field '"+f+"': "+n+" is outside "+lo+"-"+hi;return null;}
         return n;
       }
       if(/^[A-Za-z]+$|^\d+$/.test(f))single[i]=val(f);
       f.split(",").forEach(function(part){
         if(err)return;
         if(!part){err=name+" field '"+f+"' has an empty list item";return;}
         var sp=part.split("/");
         if(sp.length>2){err=name+" field '"+f+"': '"+part+"' has more than one step slash";return;}
         var base=sp[0],step=null;
         if(sp.length===2){
           if(!/^\d+$/.test(sp[1])||+sp[1]<1){err=name+" field '"+f+"': step '"+sp[1]+"' must be a positive integer";return;}
           step=+sp[1];
           if(step>hi-lo+1){err=name+" field '"+f+"': step "+step+" exceeds the whole "+name+" range";return;}
         }
         if(base==="*")return;
         var rp=base.split("-");
         if(rp.length===1){val(rp[0]);/* 2/15 legal croniter */}
         else if(rp.length===2){var a=val(rp[0]),b=val(rp[1]);if(!err&&a>b)err=name+" field '"+f+"': range '"+base+"' is reversed ("+a+" > "+b+"); cron does not wrap ranges";}
         else err=name+" field '"+f+"': '"+part+"' is not a value, range, list or step";
       });
     });
     if(err)return err;
     /* DOM impossible only fatal when DOW unrestricted (OR rule rescues). */
     var dowRestricted=!(fields[4]==="*"||fields[4]==="*/1");
     if(!dowRestricted&&single[2]!==null&&single[3]!==null){
       var maxDom=[31,29,31,30,31,30,31,31,30,31,30,31][single[3]-1];
       if(single[2]>maxDom)return "can never fire: day-of-month "+single[2]+" does not exist in month "+single[3];
     }
     return null;
   }
   /* schedule */
   var schedVals=(dagKwMap.schedule||[]).concat(dagKwMap.schedule_interval||[]);
   if(dagCall&&!schedVals.length)add("WARN","No schedule found on the DAG — it will only run when triggered manually. If that is deliberate, schedule=None makes the intent explicit.",lineOf(/DAG\s*\(|@dag/));
   if(dagKwMap.schedule&&dagKwMap.schedule_interval)add("ERROR","Both schedule= and schedule_interval= are set — they are the same setting in two spellings; keep schedule= only.",lineOf(/schedule_interval/));
   if(dagKwMap.schedule_interval&&ver==="3")add("ERROR","schedule_interval was removed in Airflow 3 — use schedule=. This DAG will fail to import on Airflow 3.",lineOf(/schedule_interval/));
   if(dagKwMap.schedule_interval&&ver==="2")add("INFO","schedule_interval is the Airflow 2 spelling; schedule= works in 2.4+ and is the only spelling in Airflow 3.",lineOf(/schedule_interval/));
   var scheduleIsNone=false;
   schedVals.forEach(function(v){
     var t=v.trim();
     if(/^None\b/.test(t)){scheduleIsNone=true;return;}
     var s=litStr(t);
     if(s===null)return; /* timedelta / Dataset list / variable: not a cron literal */
     if(s==="") {add("ERROR","schedule=\"\" is empty — use schedule=None for manual-only, a preset like \"@daily\", or a 5-field cron.",lineOf(/schedule/));return;}
     if(s.charAt(0)==="@"){
       if(s==="@reboot")add("ERROR","schedule=\"@reboot\" is a system-cron preset Airflow does not support — use a 5-field cron, @daily/@hourly-style preset, None, or a Dataset schedule.",lineOf(/schedule/));
       else if(!/^@(once|hourly|daily|midnight|weekly|monthly|quarterly|yearly|annually)$/.test(s))
         add("ERROR","schedule=\""+s+"\" is not an Airflow preset (@once, @hourly, @daily, @midnight, @weekly, @monthly, @quarterly, @yearly) — check the spelling or write a 5-field cron.",lineOf(/schedule/));
       return;
     }
     var ce=cronError(s);
     if(ce)add("ERROR","Invalid cron schedule \""+s+"\": "+ce+". Airflow will fail to load this DAG until the schedule is fixed.",lineOf(/schedule/));
   });
   /* start_date / end_date */
   var sdVals=(dagKwMap.start_date||[]).concat(defArgMap.start_date||[]);
   if(!sdVals.length&&dagCall)add("ERROR","No start_date on the DAG or in default_args — the DAG will fail to load (Airflow requires one).",lineOf(/DAG\s*\(|@dag/));
   if(dagOcc.length>1)dagOcc.forEach(function(o){
     var hasSd=(o.args.kw.start_date||[]).length||((o.args.kw.default_args||[]).length&&(defArgMap.start_date||[]).length);
     if(!hasSd)add("ERROR","DAG \""+(o.id||"(unnamed)")+"\" (line "+o.line+") has no start_date of its own — with multiple DAGs in one file, another DAG's start_date does not cover it; Airflow requires one per DAG.",o.line);
     var hasSched=(o.args.kw.schedule||o.args.kw.schedule_interval||[]).length;
     if(!hasSched)add("WARN","DAG \""+(o.id||"(unnamed)")+"\" (line "+o.line+") has no schedule of its own — it will only run when triggered manually. If deliberate, schedule=None makes the intent explicit.",o.line);
   });
   var sdDate=null;
   if(sdVals.length){
     var sdExpr=sdVals[0].trim(),sdLine=lineOf(/start_date/);
     if(/datetime\.now|datetime\.today|date\.today/.test(sdExpr))add("ERROR","start_date uses "+sdExpr+" — it moves every time the scheduler parses the file, so scheduling becomes non-deterministic. Pin a fixed datetime.",sdLine);
     if(/\bdays_ago\s*\(/.test(sdExpr))add(ver==="3"?"ERROR":"WARN","start_date uses days_ago() — deprecated"+(ver==="3"?" and removed in Airflow 3":"")+" and it makes the start date move daily. Pin a fixed datetime instead.",sdLine);
     var sdm=sdExpr.match(/(?:datetime|pendulum\.datetime)\s*\(\s*(\d{4})\s*,\s*(\d{1,2})\s*,\s*(\d{1,2})/);
     if(sdm){
       var chk=new Date(Date.UTC(+sdm[1],+sdm[2]-1,+sdm[3]));
       if(chk.getUTCFullYear()!==+sdm[1]||chk.getUTCMonth()!==+sdm[2]-1||chk.getUTCDate()!==+sdm[3])
         add("ERROR","start_date "+sdExpr+" is not a real calendar date — Airflow will fail to load this DAG.",sdLine);
       else{
         sdDate=chk;
         if(chk.getTime()>Date.now()+86400000)add("INFO","start_date is in the future ("+sdm[1]+"-"+sdm[2]+"-"+sdm[3]+") — the DAG will not schedule its first run until then. Fine if deliberate; a common cause of 'my DAG never runs' if not.",sdLine);
       }
     }
     var naive=/^datetime\s*\(/.test(sdExpr)&&!/tzinfo\s*=/.test(sdExpr);
     var pendulumNaive=/^pendulum\.datetime\s*\(/.test(sdExpr)&&!/\btz\s*=/.test(sdExpr);
     var tzIntent=!!(dagKwMap.timezone||dagKwMap.tz)||/pendulum\.timezone|ZoneInfo\s*\(|timezone_name/.test(code);
     if(naive&&tzIntent)add("WARN","start_date is a naive datetime ("+sdExpr+") but this file sets a timezone elsewhere — Airflow reads a naive start_date as UTC, so the schedule will fire offset from the local time you intended. Use pendulum.datetime(..., tz=\"…\") or datetime(..., tzinfo=…) so start_date and schedule agree.",sdLine);
     else if(naive)add("INFO","start_date is a naive datetime — Airflow interprets it as UTC. If the cron is meant as local time, use pendulum.datetime(..., tz=\"Asia/Kolkata\") (or your zone) or the DAG fires hours off from intent.",sdLine);
     else if(pendulumNaive)add("INFO","start_date is pendulum.datetime(...) without tz= — that defaults to UTC. Add tz=\"…\" if the schedule is meant as local time.",sdLine);
   }
   var edVals=(dagKwMap.end_date||[]).concat(defArgMap.end_date||[]);
   if(edVals.length&&sdDate){
     var edm=edVals[0].match(/(?:datetime|pendulum\.datetime)\s*\(\s*(\d{4})\s*,\s*(\d{1,2})\s*,\s*(\d{1,2})/);
     if(edm&&Date.UTC(+edm[1],+edm[2]-1,+edm[3])<sdDate.getTime())
       add("ERROR","end_date ("+edVals[0].trim()+") is before start_date — this DAG can never schedule a run.",lineOf(/end_date/));
   }
   /* catchup / depends_on_past / max_active_runs */
   var catchupVals=dagKwMap.catchup||[];
   var catchup=catchupVals.some(isTrue);
   if(catchup){
     var est="";
     if(sdDate){
       var days=Math.max(0,Math.floor((Date.now()-sdDate.getTime())/86400000));
       var perDay=/@daily|@midnight/.test(both)?1:/@hourly/.test(both)?24:0;
       if(!perDay&&schedVals.length){var cs=litStr(schedVals[0]);if(cs&&/^0\s+\d+\s+\*\s+\*\s+\*$/.test(cs.trim()))perDay=1;}
       if(perDay)est=" At this schedule that is roughly "+(days*perDay).toLocaleString()+" backfill runs waiting to fire the moment the DAG is unpaused.";
       else est=" The start_date is "+days+" days in the past.";
     }
     add("WARN","catchup=True — every missed interval since start_date becomes a run."+est+" Set catchup=False unless a backfill is genuinely wanted (then bound it with max_active_runs and an end_date).",lineOf(/catchup/));
     if(scheduleIsNone)add("INFO","catchup=True with schedule=None has no effect — there are no schedule intervals to catch up. Remove one of the two so the intent is clear.",lineOf(/catchup/));
   }else if(dagCall&&!catchupVals.length){
     add("INFO","catchup is not set — it defaults to True in Airflow's config in most installs, which surprises everyone exactly once. Set it explicitly.",lineOf(/DAG\s*\(|@dag/));
   }
   if(catchup&&!dagKwMap.max_active_runs)add("WARN","catchup=True without max_active_runs — a backfill can consume the whole worker pool and starve today's runs.",0);
   (dagKwMap.max_active_runs||[]).forEach(function(v){
     var n=intVal(v);
     if(n!==null&&n<1)add("ERROR","max_active_runs="+n+" — the DAG can never run. It must be at least 1.",lineOf(/max_active_runs/));
   });
   var dopVals=collectKw("depends_on_past").filter(function(o){return isTrue(o.value);});
   if(dopVals.length)add("WARN","depends_on_past=True — one failed run blocks every later run until it is manually cleared. Powerful for stateful loads, a footgun for everything else.",dopVals[0].line);
   if(dopVals.length&&catchup)add("WARN","depends_on_past=True and catchup=True together: the backfill runs strictly one interval at a time, each waiting on the previous, and a single failed historical run blocks the entire backfill and every run after it. If the backfill is deliberate, bound it (max_active_runs, end_date) and expect to babysit failures in order; otherwise set catchup=False.",lineOf(/catchup/));
   /* SLA / retries / tags / owner / timeout */
   var slaVals=collectKw("sla");
   if(ver==="3"&&slaVals.length)add("ERROR","sla= was removed in Airflow 3 — this DAG will fail to import / the SLA will not fire. Replace it with a deadline alert (Airflow 3) or an external freshness check.",slaVals[0].line);
   else if(ver==="3")add("INFO","No deadline alert / freshness check found — Airflow 3 removed sla=, so use deadline alerts if freshness matters.",0);
   else if(!slaVals.length)add("WARN","No sla= anywhere — nothing will page anyone when a run overruns. Add sla=timedelta(…) plus an sla_miss_callback if freshness matters.",0);
   else if(!/sla_miss_callback/.test(masked))add("INFO","sla= is set but no sla_miss_callback — misses are only recorded in the logs and the UI.",0);
   var retriesVals=collectKw("retries"),retryDelayVals=collectKw("retry_delay");
   var retriesInBoth=!!(defArgMap.retries||dagKwMap.retries);
   if(!retriesVals.length)add("WARN","No retries in default_args or on the DAG — the first transient failure fails the run. retries=2 with retry_delay is the usual floor.",0);
   else if(!retriesInBoth)add("INFO","retries is set on individual task(s) but not in default_args — tasks without it get no retries. Put the floor in default_args and override per task where needed.",retriesVals[0].line);
   retriesVals.forEach(function(o){
     var n=intVal(o.value);
     if(n===0)add("WARN","retries=0 ("+o.where+(o.varName?", task "+o.varName:"")+") — the first transient failure (a network blip, a throttled API) fails the whole run with no second chance. retries=2 with a retry_delay is the usual floor; keep 0 only for tasks that must never re-run.",o.line);
     else if(n!==null&&n>5)add("WARN","retries="+n+" ("+o.where+") is very high — a genuinely broken task will burn worker slots retrying for a long time before anyone is paged. Cap retries and alert on failure instead.",o.line);
   });
   var maxRetries=0;
   retriesVals.forEach(function(o){var n=intVal(o.value);if(n!==null&&n>maxRetries)maxRetries=n;});
   if(maxRetries>=1&&!retryDelayVals.length)
     add("WARN","retries is set but no retry_delay anywhere — Airflow's default is 5 minutes, which may hammer a struggling downstream or waste the retry window. Set retry_delay explicitly (and consider retry_exponential_backoff=True for APIs).",retriesVals[0].line);
   retryDelayVals.forEach(function(o){
     if(/timedelta\s*\(\s*(0|seconds\s*=\s*0|minutes\s*=\s*0)\s*\)/.test(o.value))
       add("WARN","retry_delay is zero ("+o.where+") — retries fire immediately, hammering whatever just failed. Give the downstream time to recover (minutes, with backoff).",o.line);
   });
   if(collectKw("retry_exponential_backoff").some(function(o){return isTrue(o.value);})&&!collectKw("max_retry_delay").length)
     add("INFO","retry_exponential_backoff=True without max_retry_delay — delays can grow unboundedly across retries. Cap it with max_retry_delay=timedelta(…).",lineOf(/retry_exponential_backoff/));
   if(!collectKw("execution_timeout").length)add("INFO","No execution_timeout on any task — a hung task holds its slot until something external kills it.",0);
   if(!dagKwMap.tags)add("INFO","No tags= on the DAG — tags are how a 200-DAG deployment stays searchable; add team and domain at minimum.",0);
   if(!defArgMap.owner&&!dagKwMap.owner)add("INFO","No owner in default_args — when this pages at 3 AM, the UI should say whose it is.",0);
   if(/provide_context\s*=\s*True/.test(masked))add("INFO","provide_context=True is a no-op since Airflow 2 (context is always provided) — the line can go.",lineOf(/provide_context/));
   if(/\bDummyOperator\b/.test(masked))add(ver==="3"?"ERROR":"WARN","DummyOperator is deprecated"+(ver==="3"?" and removed in Airflow 3":"")+" — use EmptyOperator instead.",lineOf(/DummyOperator/));
   /* sensors: poke mode holds a worker slot for the whole wait */
   var sensorIssues={mode:[],timeout:[],poke:[],badMode:[],badVal:[]};
   ctors.filter(function(c){return /Sensor$/.test(c.op);}).forEach(function(c){
     var label=c.task_id||c.varName||c.op;
     var mode=litStr((c.args.kw.mode||[])[0]);
     if((c.args.kw.mode||[]).length&&mode!==null&&mode!=="poke"&&mode!=="reschedule")
       sensorIssues.badMode.push({label:label,line:c.line,mode:mode});
     else if(!(c.args.kw.mode||[]).length)sensorIssues.mode.push({label:label,line:c.line});
     if(mode!=="reschedule"&&!(c.args.kw.timeout||[]).length)sensorIssues.timeout.push({label:label,line:c.line});
     if(!(c.args.kw.poke_interval||[]).length)sensorIssues.poke.push({label:label,line:c.line});
     ["timeout","poke_interval"].forEach(function(k){
       var n=intVal((c.args.kw[k]||[])[0]);
       if(n!==null&&n<=0)sensorIssues.badVal.push({label:label,line:c.line,k:k,n:n});
     });
   });
   function emitSensor(list,sev,msgFn){
     if(!list.length)return;
     if(list.length<=4)list.forEach(function(x){add(sev,msgFn(x.label,x),x.line);});
     else add(sev,msgFn(list.map(function(x){return x.label;}).join(", "),list[0])+" ("+list.length+" sensors)",list[0].line);
   }
   emitSensor(sensorIssues.badMode,"ERROR",function(l,x){return "Sensor \""+l+"\" has mode=\""+x.mode+"\" — the only modes are \"poke\" and \"reschedule\"; Airflow will fail to load this task.";});
   emitSensor(sensorIssues.mode,"WARN",function(l){return "Sensor \""+l+"\" sets no mode= — it defaults to poke mode, holding a worker slot for the entire wait. For waits longer than a few minutes use mode=\"reschedule\" so the slot is freed between checks; set mode=\"poke\" explicitly if the wait is genuinely short.";});
   emitSensor(sensorIssues.timeout,"WARN",function(l){return "Sensor \""+l+"\" pokes with no timeout= — if the file/event never arrives it pokes until execution_timeout or forever, holding its slot. Set timeout= (seconds) so it fails loudly instead.";});
   emitSensor(sensorIssues.poke,"INFO",function(l){return "Sensor \""+l+"\" sets no poke_interval= — it checks every 60s by default. Set it explicitly to match how fast the upstream can actually land.";});
   emitSensor(sensorIssues.badVal,"ERROR",function(l,x){return "Sensor \""+l+"\" has "+x.k+"="+x.n+" — it must be a positive number of seconds.";});
   /* trigger_rule validity + misuse */
   var VALID_TR={all_success:1,all_failed:1,all_done:1,one_success:1,one_failed:1,none_failed:1,none_failed_min_one_success:1,none_skipped:1,always:1};
   var VALID_TR_ENUM={ALL_SUCCESS:1,ALL_FAILED:1,ALL_DONE:1,ONE_SUCCESS:1,ONE_FAILED:1,NONE_FAILED:1,NONE_FAILED_MIN_ONE_SUCCESS:1,NONE_SKIPPED:1,ALWAYS:1};
   collectKw("trigger_rule").forEach(function(o){
     var s=litStr(o.value),enumM=o.value.trim().match(/^TriggerRule\.(\w+)$/);
     if(s!==null&&!VALID_TR[s])
       add("ERROR","trigger_rule=\""+s+"\" ("+o.where+(o.varName?", task "+o.varName:"")+") is not a valid trigger rule — Airflow will fail to load this DAG. Valid: "+Object.keys(VALID_TR).join(", ")+".",o.line);
     else if(enumM&&!VALID_TR_ENUM[enumM[1]])
       add("ERROR","trigger_rule=TriggerRule."+enumM[1]+" is not a TriggerRule member — valid members: "+Object.keys(VALID_TR_ENUM).join(", ")+".",o.line);
     if(o.where==="default_args")
       add("WARN","trigger_rule is set in default_args, so it applies to every task including roots and joins — that changes the meaning of the whole graph (e.g. all_done everywhere hides upstream failures). Set trigger_rule on the specific join/cleanup task instead.",o.line);
     if(o.varName&&taskVars[o.varName]&&indeg[o.varName]===0&&s!==null&&s!=="all_success"&&VALID_TR[s])
       add("WARN","Task \""+(taskVars[o.varName].task_id)+"\" has trigger_rule=\""+s+"\" but no upstream tasks — the rule has nothing to react to, so the task simply runs at the start. If this is a cleanup/join task, wire it downstream of the tasks it should react to.",o.line);
   });
   /* email alerting with nowhere to send */
   var emailVals=collectKw("email").filter(function(o){return !/^None\b/.test(o.value.trim())&&o.value.trim()!=="[]";});
   ["email_on_failure","email_on_retry"].forEach(function(k){
     var on=collectKw(k).filter(function(o){return isTrue(o.value);});
     if(on.length&&!emailVals.length)
       add("WARN",k+"=True but no email= address is set anywhere (default_args or task) — failure mail has no recipient and will error or vanish. Set email=[\"oncall@example.com\"] in default_args, or turn "+k+" off and alert via on_failure_callback.",on[0].line);
   });
   emailVals.forEach(function(o){
     var s=litStr(o.value);
     if(s!==null&&s.indexOf("@")<0)add("WARN","email=\""+s+"\" does not look like an email address — failure mail will bounce or fail to send.",o.line);
   });
   /* pool / queue: set-but-nonexistent means tasks queue forever */
   var pools={},queues={};
   collectKw("pool").forEach(function(o){var s=litStr(o.value);if(s)pools[s]=o.line;});
   Object.keys(pools).forEach(function(pn){
     add("INFO","Tasks use pool=\""+pn+"\" — make sure that pool exists (Admin > Pools) with enough slots; a missing or full pool leaves tasks queued forever with no error.",pools[pn]);
   });
   collectKw("pool_slots").forEach(function(o){
     var n=intVal(o.value);
     if(n!==null&&n<1)add("ERROR","pool_slots="+n+" ("+o.where+") — a task must consume at least 1 pool slot.",o.line);
     else if(n!==null&&n>1)add("INFO","pool_slots="+n+" ("+o.where+") — each such task consumes "+n+" pool slots; check the pool size still allows the parallelism you expect.",o.line);
   });
   if(collectKw("pool_slots").length&&!collectKw("pool").length)
     add("INFO","pool_slots is set but no pool= anywhere — pool_slots has no effect in the default pool sizing most installs use; set pool= as well or drop it.",lineOf(/pool_slots/));
   collectKw("queue").forEach(function(o){var s=litStr(o.value);if(s)queues[s]=o.line;});
   Object.keys(queues).forEach(function(q){
     add("INFO","Tasks use queue=\""+q+"\" — make sure a worker actually listens on that queue (Celery/Kubernetes executor); a queue with no worker means tasks sit queued forever with no error.",queues[q]);
   });
   /* callbacks pointing at names that do not exist */
   var definedNames={};
   defs.forEach(function(d){definedNames[d.name]=1;});
   maskedLines.forEach(function(L){
     var im=L.match(/^\s*from\s+[\w.]+\s+import\s+(.+)$/)||L.match(/^\s*import\s+(.+)$/);
     if(im)im[1].replace(/[()]/g,"").split(",").forEach(function(part){
       var bits=part.trim().split(/\s+as\s+/);
       definedNames[(bits[1]||bits[0]).trim().split(".")[0]]=1;
     });
   });
   ["on_failure_callback","on_success_callback","on_retry_callback","on_execute_callback","sla_miss_callback"].forEach(function(k){
     collectKw(k).forEach(function(o){
       var v=o.value.trim();
       if(/^[A-Za-z_]\w*$/.test(v)&&v!=="None"&&!definedNames[v])
         add("ERROR",k+"="+v+" but no function or import named \""+v+"\" exists in this file — the DAG will fail to import with a NameError. Define the callback above the DAG or fix the name.",o.line);
     });
   });
   /* heavy work at parse time: the scheduler re-parses DAG files constantly */
   var HEAVY=[
     [/\brequests\.(get|post|put|patch|delete|head|request)\s*\(/,"an HTTP request (requests.*)"],
     [/\bhttpx\.(get|post|put|patch|delete|head|request)\s*\(/,"an HTTP request (httpx.*)"],
     [/\burllib\.request\.urlopen\s*\(/,"an HTTP request (urllib)"],
     [/\bVariable\.(get|set)\s*\(/,"Variable.get/set (a metadata-DB query)"],
     [/\bConnection\.get_connection_from_secrets\s*\(/,"a Connection lookup (a metadata-DB query)"],
     [/\bboto3\.(client|resource|Session)\s*\(/,"a boto3 client/session"],
     [/\b(psycopg2|pymysql|mysql\.connector|snowflake\.connector)\.connect\s*\(/,"a database connection"],
     [/\bcreate_engine\s*\(/,"a SQLAlchemy engine/connection"],
     [/\bpd\.read_(csv|sql|parquet|excel|json)\s*\(/,"a pandas data load (pd.read_*)"],
     [/\bSparkSession\.builder\b/,"a SparkSession build"],
     [/\bsubprocess\.(run|Popen|call|check_output)\s*\(|\bos\.system\s*\(/,"a subprocess call"],
     [/\.execute\s*\(/,"a database query (.execute(...))"]
   ];
   var heavyHits={};
   maskedLines.forEach(function(L,idx){
     var sc=scope[idx];
     if(!sc||sc.runtime)return;
     var trim=L.trim();
     if(!trim||/^(def|class|from|import)\b/.test(trim))return;
     var lambdaAt=L.indexOf("lambda");
     HEAVY.forEach(function(h){
       var m=h[0].exec(L);
       if(!m)return;
       if(lambdaAt>=0&&m.index>lambdaAt)return;
       (heavyHits[h[1]]=heavyHits[h[1]]||[]).push(idx+1);
     });
   });
   Object.keys(heavyHits).forEach(function(label){
     var ls=heavyHits[label];
     add("WARN","Top-level code does "+label+" at line "+ls[0]+(ls.length>1?" (and "+(ls.length-1)+" more place(s))":"")+" — DAG files are re-parsed by the scheduler every few seconds, so this runs constantly, slows parsing for every DAG, and breaks DAG loading entirely when the external system is down. Move it inside a task callable so it runs once per task run.",ls[0]);
   });
   /* XCom carrying large data */
   var xcomRe=/xcom_push\s*\(/g,xm,xcomCount=0;
   while((xm=xcomRe.exec(code))!==null){
     var xbal=bal(code,code.indexOf("(",xm.index),"(",")");
     var xargs=parseArgs(xbal.body);
     var xval=((xargs.kw.value||[])[0]||xargs.pos[1]||"").trim();
     if(/^(df|dataframe|records|rows)\b/.test(xval)||/\.(to_json|to_dict|to_csv|to_parquet|to_records)\s*\(/.test(xval)||/\bread_(csv|sql|parquet)\s*\(/.test(xval)){
       xcomCount++;
       if(xcomCount<=4)add("WARN","xcom_push passes large data ("+xval.slice(0,60)+") through XCom at line "+lineAt(xm.index)+" — XCom lives in the metadata DB (small, ~48KB-ish practical limit on Postgres) and will bloat or fail. Write the data to S3/GCS/a table and push only the URI or key.",lineAt(xm.index));
     }
   }
   maskedLines.forEach(function(L,idx){
     var sc=scope[idx];
     if(sc&&sc.innerDef&&sc.innerDef.isTaskFn&&/^\s*return\s+(df|dataframe)\s*$/.test(L))
       add("WARN","@task returns a dataframe (line "+(idx+1)+") — TaskFlow returns go through XCom, which lives in the metadata DB and cannot carry large data. Write it to object storage/a table and return the URI or key instead.",idx+1);
   });
   /* @task / @dag wiring that never becomes a DAG. One pass over call sites
      (name -> lines) so a file with thousands of @task defs stays linear. */
   var callSites={},callSiteRe=/\b(\w+)\s*(?:\(|\.expand\s*\(|\.partial\s*\()/g,csm;
   while((csm=callSiteRe.exec(masked))!==null)
     (callSites[csm[1]]=callSites[csm[1]]||[]).push(lineAt(csm.index));
   Object.keys(taskFns).forEach(function(fn){
     var f=taskFns[fn];
     if(f.ctx!=="file")return;
     var calledInDag=(callSites[fn]||[]).some(function(cl){
       return cl!==f.line&&scope[cl-1]&&scope[cl-1].dagCtx;
     });
     if(!calledInDag)add("WARN","@task \""+fn+"\" is defined outside any @dag/with DAG and is never called inside one — it is not part of any DAG and will never run. Define it inside the @dag function, or call it inside a with DAG(...) block.",f.line);
   });
   dagFns.forEach(function(d){
     var called=(callSites[d.name]||[]).some(function(cl){return cl!==d.line;});
     if(!called)add("ERROR","@dag function \""+d.name+"\" is never called — the DAG is never instantiated, so it will not appear in Airflow at all. Add "+d.name+"() at the end of the file.",d.line);
   });
   var dagAssignNames=Object.keys(dagAssignVars);
   if(dagAssignNames.length){
     var unattached=ctors.filter(function(c){return c.ctx==="file"&&!(c.args.kw.dag||[]).length;});
     if(unattached.length)add("WARN","DAG is created as "+dagAssignNames[0]+" = DAG(...) without a with block, and "+unattached.length+" task(s) pass no dag= and sit outside any DAG context — those tasks are not attached to the DAG and will not run as part of it. Use with DAG(...) as dag: or pass dag="+dagAssignNames[0]+" to each task.",unattached[0].line);
   }
   (function(){
     var depth={"(":0,"[":0,"{":0},pair={")":"(","]":"[","}":"{"},bad=false;
     for(var i=0;i<masked.length;i++){var c=masked[i];
       if(depth[c]!==undefined)depth[c]++;
       else if(pair[c]){depth[pair[c]]--;if(depth[pair[c]]<0)bad=true;}}
     if(bad||depth["("]||depth["["]||depth["{"])
       add("ERROR","Brackets are unbalanced in this paste — it is not parseable Python as-is (truncated paste?). Fix the syntax first; findings below may be unreliable until then.",0);
   })();
   /* ---------- report ---------- */
   var sevRank={ERROR:0,WARN:1,INFO:2};
   findings.sort(function(a,b){return sevRank[a.sev]-sevRank[b.sev]||a.line-b.line;});
   var counts={ERROR:0,WARN:0,INFO:0};findings.forEach(function(f){counts[f.sev]++;});
   var seenTid={},taskIdList=[];
   taskNames.forEach(function(n){var id=taskVars[n].task_id;if(!seenTid[id]){seenTid[id]=1;taskIdList.push(id);}});
   var out=["Airflow DAG static review — "+counts.ERROR+" error(s), "+counts.WARN+" warning(s), "+counts.INFO+" note(s) · Airflow "+ver+".x rules","Tasks found: "+(taskIdList.length?taskIdList.join(", "):"none recognised"),""];
   if(!findings.length)out.push("✓ No findings — this DAG passes every static check this tool runs.");
   findings.forEach(function(f){out.push((f.sev==="ERROR"?"✗":f.sev==="WARN"?"⚠":"·")+" ["+f.sev+"]"+(f.line?" (line "+f.line+")":"")+" "+f.msg);});
   if(topo)out.push("","Execution order (topological): "+topo.map(function(n){return taskVars[n].task_id;}).join(" → "));
   out.push("","Static limits: this reads the code's shape without importing it. Dynamically generated tasks","(loops over configs, factory functions, TaskFlow calls feeding >>) are followed only as far as","the text shows them — run `airflow dags list-import-errors` and a DagBag test in CI for the ground truth.");
   return out.join("\n");
 }});
