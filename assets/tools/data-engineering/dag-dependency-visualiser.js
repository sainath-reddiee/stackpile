/* Stackpile tool: dag-dependency-visualiser (Data Engineering). Loaded on demand. Blog reference: https://dataengineerhub.blog/tools/dag-dependency-visualiser/ */
"use strict";

__lazyFill("dag-dependency-visualiser",{id:"dag-dependency-visualiser",cat:"Data Engineering",name:"DAG Dependency Visualiser",desc:"Turn task dependencies into layers, critical path and a Mermaid diagram, with cycle detection.",
 sample:"extract -> transform\ntransform -> load\ntransform -> quality_check\nquality_check -> load",
 extras:'<p class="hint">One edge per line: a -> b [| minutes]. Or paste Airflow >> chains (lists included: [a, b] >> c) or DAG Python with task assignments. Durations enable critical-path math.</p>',
 run:function(inp){
  var s=String(inp||"").trim();if(!s)throw new Error("Use one edge per line: extract -> transform");
  var detected="",edges=[],dur={},dupes=0,edgeSeen={};
  function addEdge(a,b){var k=a+"\u0000"+b;
   if(edgeSeen[k]){dupes++;return;}edgeSeen[k]=1;edges.push([a,b]);}
  function setDur(name,mins,line){
   if(dur[name]!=null&&dur[name]!==mins)throw new Error("Conflicting durations for '"+name+"' ("+dur[name]+"m vs "+mins+"m in '"+line+"') — keep one.");
   dur[name]=mins;}
  function splitChain(line){
   /* Split on >> / << at bracket depth 0, keeping operators. */
   var parts=[],depth=0,cur="";
   for(var i=0;i<line.length;i++){
    var c=line[i];
    if(c==="["||c==="(")depth++;
    if(c==="]"||c===")")depth--;
    if(depth===0&&(line.substr(i,2)===">>"||line.substr(i,2)==="<<")){
     parts.push(cur.trim(),line.substr(i,2));cur="";i++;continue;}
    cur+=c;}
   parts.push(cur.trim());
   return parts;
  }
  function stageNames(stage,line){
   var st=stage.trim();
   if(/^\[.*\]$/.test(st))return st.slice(1,-1).split(",").map(function(x){return x.trim();}).filter(Boolean);
   if(/[\[\],]/.test(st))throw new Error("Could not parse stage '"+st+"' in '"+line+"' — use [a, b] for parallel tasks or a single task name.");
   return st?[st]:[];
  }
  var lines=s.split(/\n/);
  var isPython=lines.some(function(l){return /^\s*\w+\s*=\s*\w*(Operator|Sensor)\s*\(/.test(l)||/^\s*(from|import|with|def)\b/.test(l);});
  var varToTask={},ignored=0;
  if(isPython){
   detected="Detected: Airflow DAG Python paste — task_ids read from assignments, dependencies from >> / << lines.\n";
   lines.forEach(function(line){
    var m=line.match(/^\s*(\w+)\s*=\s*\w*(?:Operator|Sensor)\s*\([\s\S]*?task_id\s*=\s*['"]([^'"]+)['"]/);
    if(m)varToTask[m[1]]=m[2];
    var m2=line.match(/^\s*(\w+)\s*=\s*(\w+)\s*\(/);
    if(m2&&!varToTask[m2[1]])varToTask[m2[1]]=m2[1];
   });
  }
  lines.forEach(function(rawLine){
   var line=rawLine.trim();if(!line||line[0]==="#")return;
   var dm=line.match(/\|\s*(\d+(?:\.\d+)?)\s*m?$/);var mins=dm?parseFloat(dm[1]):null;
   var body=dm?line.slice(0,dm.index).trim():line;
   if(body.indexOf(">>")>=0||body.indexOf("<<")>=0){
    if(!isPython)detected="Detected: Airflow >> chain paste.\n";
    var parts=splitChain(body);
    var stages=[];
    for(var i=0;i<parts.length;i+=2){
     var names=stageNames(parts[i],line).map(function(n){
      n=n.replace(/[()]/g,"").trim();
      return varToTask[n]||n;});
     if(!names.length)throw new Error("Empty stage around '>>' in '"+line+"'.");
     names.forEach(function(n){
      if(!/^[^\s<>\[\],|]+$/.test(n))throw new Error("Task name '"+n+"' in '"+line+"' contains spaces or chain punctuation — use a plain task_id.");
     });
     stages.push(names);
    }
    for(var j=0;j+1<stages.length;j++){
     var op=parts[j*2+1],left=stages[j],right=stages[j+1];
     left.forEach(function(a){right.forEach(function(b){
      if(op===">>")addEdge(a,b);else addEdge(b,a);});});
    }
    if(mins!=null)stages[stages.length-1].forEach(function(n){setDur(n,mins,line);});
    return;
   }
   var durOnly=body.match(/^([^\s|]+)$/);
   if(mins!=null&&durOnly&&body.indexOf("->")<0){setDur(durOnly[1],mins,line);return;}
   var m=body.match(/^(.+?)\s*->\s*(.+)$/);
   if(m&&!isPython){
    var a=m[1].trim(),b=m[2].trim();
    [a,b].forEach(function(n){
     if(!/^[^\s<>\[\],|]+$/.test(n))throw new Error("Task name '"+n+"' contains spaces or punctuation — use one edge per line: task_a -> task_b [| minutes]");
    });
    addEdge(a,b);if(mins!=null)setDur(b,mins,line);return;
   }
   if(isPython){ignored++;return;}
   throw new Error("Could not parse '"+line+"' — use: task_a -> task_b [| minutes], an Airflow chain like [a, b] >> c, or paste DAG Python with task assignments and >> lines.");
  });
  if(!edges.length)throw new Error("No dependencies found — use: extract -> transform, or [a, b] >> c, or DAG Python containing >> lines.");
  if(isPython&&ignored)detected+="Detected: "+ignored+" non-dependency Python line(s) ignored (imports, operator arguments, etc.).\n";
  if(dupes)detected+="Detected: "+dupes+" duplicate edge(s) removed.\n";
  var nodes={},adj={},indeg={};
  edges.forEach(function(e){nodes[e[0]]=nodes[e[1]]=1;(adj[e[0]]=adj[e[0]]||[]).push(e[1]);indeg[e[1]]=(indeg[e[1]]||0)+1;indeg[e[0]]=indeg[e[0]]||0;});
  Object.keys(dur).forEach(function(n){if(!nodes[n])throw new Error("Duration given for '"+n+"' but it is not in any dependency — check the spelling against the chain.");});
  var names=Object.keys(nodes),queue=names.filter(function(n){return !indeg[n];}),order=[],layer={};
  queue.forEach(function(n){layer[n]=0;});
  while(queue.length){var n=queue.shift();order.push(n);
   (adj[n]||[]).forEach(function(m){layer[m]=Math.max(layer[m]||0,layer[n]+1);if(--indeg[m]===0)queue.push(m);});}
  if(order.length<names.length){var cyc=names.filter(function(n){return order.indexOf(n)<0;});
   throw new Error("Cycle detected involving: "+cyc.join(", ")+" — a DAG cannot contain a loop; break one of these edges.");}
  var maxL=Math.max.apply(null,names.map(function(n){return layer[n];})),layers=[];
  for(var l=0;l<=maxL;l++)layers.push("Layer "+l+": "+names.filter(function(n){return layer[n]===l;}).join(", "));
  var crit="";
  if(Object.keys(dur).length){var best={},prev={};
   order.forEach(function(n){best[n]=best[n]||dur[n]||0;(adj[n]||[]).forEach(function(m){
     var cand=best[n]+(dur[m]||0);if(cand>(best[m]||0)){best[m]=cand;prev[m]=n;}});});
   var end=names.reduce(function(a,b){return best[a]>=best[b]?a:b;}),path=[end];
   while(prev[end]){end=prev[end];path.unshift(end);}
   var missing=names.filter(function(n){return dur[n]==null;});
   crit="\nCritical path: "+path.join(" -> ")+" = "+best[path[path.length-1]]+"m"+
    (missing.length?" (no duration for "+missing.join(", ")+" — counted 0m, so this is a lower bound; add 'task | minutes' lines for exact math)":"")+".";}
  var mid={},usedMid={};
  names.forEach(function(n){
   var base=n.replace(/[^A-Za-z0-9_]/g,"_")||"task",id=base,k=2;
   while(usedMid[id]&&usedMid[id]!==n)id=base+"_"+(k++);
   usedMid[id]=n;mid[n]=id;});
  var mermaid="```mermaid\ngraph LR\n"+
   names.map(function(n){return "  "+mid[n]+"[\""+n.replace(/"/g,"'")+"\"]";}).join("\n")+"\n"+
   edges.map(function(e){return "  "+mid[e[0]]+" --> "+mid[e[1]];}).join("\n")+"\n```";
  return detected+"Tasks: "+names.length+", edges: "+edges.length+", depth: "+(maxL+1)+" layers\n"+layers.join("\n")+crit+"\n\n"+mermaid;
 }});
