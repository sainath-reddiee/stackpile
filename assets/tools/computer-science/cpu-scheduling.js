/* Stackpile tool: cpu-scheduling (Computer Science). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("cpu-scheduling",{id:"cpu-scheduling",cat:"Computer Science",name:"CPU Scheduling Simulator",desc:"FCFS, SJF, SRTF, Round Robin and Priority scheduling with Gantt charts, waiting/turnaround tables and a side-by-side comparison.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="csProc">Processes — one per line: name, arrival, burst, priority (lower = higher priority)</label><textarea id="csProc" rows="6">P1,0,5,2\nP2,1,3,1\nP3,2,1,3\nP4,4,2,2</textarea></div></div><div class="row"><div><label class="f" for="csAlgo">Algorithm</label><select id="csAlgo"><option value="all">Compare all five</option><option value="fcfs">FCFS</option><option value="sjf">SJF (non-preemptive)</option><option value="srtf">SRTF (preemptive SJF)</option><option value="rr">Round Robin</option><option value="priority">Priority (non-preemptive)</option></select></div><div><label class="f" for="csQuantum">Round Robin quantum</label><input type="number" id="csQuantum" value="2" min="1" step="1"></div></div><p class="mono">Priority is only used by the Priority algorithm; leave it out (name, arrival, burst) if you do not need it. Idle CPU time is shown as IDLE in the Gantt chart.</p>',
 noInput:true,
 run:function(){
  var raw=($("csProc").value||"").trim();
  if(!raw)throw new Error("Enter at least one process, one per line: name, arrival, burst, priority. Example: P1,0,5,2");
  var algo=($("csAlgo")&&$("csAlgo").value)||"all";
  var quantum=parseFloat($("csQuantum").value);
  if(!(quantum>0)||Math.floor(quantum)!==quantum)throw new Error("Round Robin quantum must be a whole number of at least 1.");
  var procs=[],seen={};
  raw.split(/\n/).forEach(function(line,i){
    line=line.trim();if(!line)return;
    var p=line.split(/[,\s]+/).filter(Boolean);
    if(p.length<3||p.length>4)throw new Error("Line "+(i+1)+" ('"+line+"') must be: name, arrival, burst[, priority].");
    var name=p[0],arr=Number(p[1]),burst=Number(p[2]),pri=p.length===4?Number(p[3]):0;
    if(seen[name])throw new Error("Duplicate process name '"+name+"'. Give every process a unique name.");
    seen[name]=1;
    if(!isFinite(arr)||arr<0)throw new Error("Process "+name+": arrival time must be 0 or more.");
    if(!isFinite(burst)||burst<=0)throw new Error("Process "+name+": burst time must be above 0.");
    if(!isFinite(pri))throw new Error("Process "+name+": priority must be a number (lower = higher priority).");
    procs.push({name:name,arrival:arr,burst:burst,priority:pri,idx:procs.length});
  });
  if(procs.length>50)throw new Error("At most 50 processes — beyond that the Gantt chart stops being readable. Split the workload.");
  function clone(){return procs.map(function(p){return {name:p.name,arrival:p.arrival,burst:p.burst,priority:p.priority,idx:p.idx,remaining:p.burst,firstStart:null,completion:null};});}
  function mergeGantt(g){var out=[];g.forEach(function(s){if(s.end<=s.start)return;var last=out[out.length-1];if(last&&last.name===s.name&&last.end===s.start)last.end=s.end;else out.push({name:s.name,start:s.start,end:s.end});});return out;}
  function finish(gantt,list){
    var rows=list.map(function(p){var tat=p.completion-p.arrival,wt=tat-p.burst,rt=p.firstStart-p.arrival;return {name:p.name,arrival:p.arrival,burst:p.burst,priority:p.priority,completion:p.completion,tat:tat,wt:wt,rt:rt};});
    rows.sort(function(a,b){return a.name<b.name?-1:1;});
    function avg(k){return rows.reduce(function(s,r){return s+r[k];},0)/rows.length;}
    return {gantt:mergeGantt(gantt),rows:rows,avgWT:avg("wt"),avgTAT:avg("tat"),avgRT:avg("rt")};
  }
  function nonPreemptive(keyFn){
    var list=clone(),time=0,done=0,gantt=[];
    while(done<list.length){
      var ready=list.filter(function(p){return p.completion===null&&p.arrival<=time;});
      if(!ready.length){var nxt=Math.min.apply(null,list.filter(function(p){return p.completion===null;}).map(function(p){return p.arrival;}));gantt.push({name:"IDLE",start:time,end:nxt});time=nxt;continue;}
      ready.sort(function(a,b){var d=keyFn(a)-keyFn(b);if(d)return d;if(a.arrival!==b.arrival)return a.arrival-b.arrival;return a.idx-b.idx;});
      var p=ready[0];p.firstStart=time;gantt.push({name:p.name,start:time,end:time+p.burst});time+=p.burst;p.completion=time;done++;
    }
    return finish(gantt,list);
  }
  function srtf(){
    var list=clone(),time=0,done=0,gantt=[],guard=0;
    while(done<list.length&&guard++<100000){
      var ready=list.filter(function(p){return p.completion===null&&p.arrival<=time;});
      if(!ready.length){var nxt=Math.min.apply(null,list.filter(function(p){return p.completion===null;}).map(function(p){return p.arrival;}));gantt.push({name:"IDLE",start:time,end:nxt});time=nxt;continue;}
      ready.sort(function(a,b){if(a.remaining!==b.remaining)return a.remaining-b.remaining;if(a.arrival!==b.arrival)return a.arrival-b.arrival;return a.idx-b.idx;});
      var p=ready[0];if(p.firstStart===null)p.firstStart=time;
      var future=list.filter(function(q){return q.completion===null&&q.arrival>time;}).map(function(q){return q.arrival;});
      var runFor=p.remaining;
      if(future.length)runFor=Math.min(runFor,Math.min.apply(null,future)-time);
      gantt.push({name:p.name,start:time,end:time+runFor});time+=runFor;p.remaining-=runFor;
      if(p.remaining<=0){p.completion=time;done++;}
    }
    return finish(gantt,list);
  }
  function rr(){
    var list=clone(),time=0,gantt=[],queue=[],enqueued={},done=0,guard=0;
    function enqueueArrivals(upTo){list.slice().sort(function(a,b){return a.arrival-b.arrival||a.idx-b.idx;}).forEach(function(p){if(!enqueued[p.name]&&p.arrival<=upTo&&p.completion===null){enqueued[p.name]=1;queue.push(p);}});}
    while(done<list.length&&guard++<100000){
      enqueueArrivals(time);
      if(!queue.length){var nxt=Math.min.apply(null,list.filter(function(p){return p.completion===null;}).map(function(p){return p.arrival;}));gantt.push({name:"IDLE",start:time,end:nxt});time=nxt;continue;}
      var p=queue.shift();if(p.firstStart===null)p.firstStart=time;
      var runFor=Math.min(quantum,p.remaining);
      gantt.push({name:p.name,start:time,end:time+runFor});time+=runFor;p.remaining-=runFor;
      enqueueArrivals(time);
      if(p.remaining<=0){p.completion=time;done++;}else queue.push(p);
    }
    return finish(gantt,list);
  }
  var ALGOS={
    fcfs:{label:"FCFS (First Come, First Served)",note:"Runs processes in arrival order; simple and fair, but a long job at the front makes everyone behind it wait (convoy effect).",fn:function(){return nonPreemptive(function(p){return p.arrival;});}},
    sjf:{label:"SJF (Shortest Job First, non-preemptive)",note:"Among arrived processes, the shortest burst runs next. Optimal average waiting time for a fixed set, but long jobs can starve.",fn:function(){return nonPreemptive(function(p){return p.burst;});}},
    srtf:{label:"SRTF (Shortest Remaining Time First, preemptive)",note:"Preempts whenever a newly arrived process has less remaining time than the running one.",fn:srtf},
    rr:{label:"Round Robin (quantum = "+quantum+")",note:"Each ready process gets at most one quantum per turn, then goes to the back of the queue. Small quantum = responsive but more context switches.",fn:rr},
    priority:{label:"Priority (non-preemptive, lower number = higher priority)",note:"Highest-priority arrived process runs to completion. Ties break by arrival, then input order. Starvation is possible without ageing.",fn:function(){return nonPreemptive(function(p){return p.priority;});}}
  };
  function fmt(x){return String(Math.round(x*100)/100);}
  function render(key,res){
    var lines=["=== "+ALGOS[key].label+" ===",ALGOS[key].note,"",
      "Gantt chart:  "+res.gantt.map(function(s){return "| "+s.name+" "+fmt(s.start)+"-"+fmt(s.end)+" ";}).join("")+"|","",
      "Process  Arrival  Burst  Priority  Completion  Turnaround  Waiting  Response"];
    res.rows.forEach(function(r){lines.push([r.name,r.arrival,r.burst,r.priority,r.completion,r.tat,r.wt,r.rt].map(function(v){return String(v);}).join("        "));});
    lines.push("","Average waiting time    = "+fmt(res.avgWT),
      "Average turnaround time = "+fmt(res.avgTAT),
      "Average response time   = "+fmt(res.avgRT),
      "Formulas: turnaround = completion - arrival; waiting = turnaround - burst; response = first start - arrival.");
    return lines.join("\n");
  }
  var keys=algo==="all"?["fcfs","sjf","srtf","rr","priority"]:[algo];
  if(!ALGOS[keys[0]])throw new Error("Pick an algorithm: FCFS, SJF, SRTF, Round Robin, Priority, or compare all.");
  var results={};keys.forEach(function(k){results[k]=ALGOS[k].fn();});
  var out=["CPU scheduling — "+procs.length+" process(es): "+procs.map(function(p){return p.name+"(arr "+p.arrival+", burst "+p.burst+", pri "+p.priority+")";}).join("  "),"",
    "Ties break by earlier arrival, then input order. Context-switch time is assumed to be zero.",""];
  keys.forEach(function(k){out.push(render(k,results[k]),"");});
  if(keys.length>1){
    out.push("=== Comparison (lower is better) ===","Algorithm          Avg waiting  Avg turnaround  Avg response");
    keys.slice().sort(function(a,b){return results[a].avgWT-results[b].avgWT;}).forEach(function(k){
      out.push(ALGOS[k].label.split(" (")[0]+"  "+fmt(results[k].avgWT)+"  "+fmt(results[k].avgTAT)+"  "+fmt(results[k].avgRT));
    });
    var best=keys.slice().sort(function(a,b){return results[a].avgWT-results[b].avgWT;})[0];
    out.push("","Lowest average waiting time here: "+ALGOS[best].label+" ("+fmt(results[best].avgWT)+"). That is a property of this workload, not a universal ranking — SJF/SRTF need burst times known in advance, which real schedulers only estimate.");
  }
  out.push("","Limits: integer-friendly textbook model — no I/O bursts, no context-switch cost, no multiple cores, no ageing. Priority is non-preemptive here; some textbooks define it preemptively, so check which your course uses.");
  return out.join("\n");
 }});
