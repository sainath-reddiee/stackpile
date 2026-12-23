/* Stackpile tool: dag-dependency-visualiser (Data Engineering). Loaded on demand. Blog reference: https://dataengineerhub.blog/tools/dag-dependency-visualiser/ */
"use strict";

__lazyFill("dag-dependency-visualiser",{id:"dag-dependency-visualiser",cat:"Data Engineering",name:"DAG Dependency Visualiser",desc:"Turn task dependencies into layers, critical path and a Mermaid diagram, with cycle detection.",
 sample:"extract -> transform\ntransform -> load\ntransform -> quality_check\nquality_check -> load",
 extras:'<p class="hint">One edge per line: a -> b [| minutes]. Or paste Airflow >> chains. Durations enable critical-path math.</p>',
 run:function(inp){
  var s=String(inp||"").trim();if(!s)throw new Error("Use one edge per line: extract -> transform");
  var detected="",edges=[],dur={};
  s.split(/\n/).forEach(function(line){line=line.trim();if(!line||line[0]==="#")return;
   var dm=line.match(/\|\s*(\d+(?:\.\d+)?)\s*m?$/);var mins=dm?parseFloat(dm[1]):null;if(dm)line=line.slice(0,dm.index).trim();
   if(line.indexOf(">>")>=0){detected="Detected: Airflow >> chain paste.\n";
    var parts=line.split(">>").map(function(x){return x.trim().replace(/[\[\]()]/g,"");}).filter(Boolean);
    for(var i=0;i+1<parts.length;i++)edges.push([parts[i],parts[i+1]]);return;}
   var m=line.match(/^([A-Za-z0-9_.-]+)\s*->\s*([A-Za-z0-9_.-]+)$/);
   if(!m)throw new Error("Could not parse '"+line+"' — use: task_a -> task_b [| minutes]");
   edges.push([m[1],m[2]]);if(mins!=null)dur[m[2]]=mins;});
  if(!edges.length)throw new Error("No dependencies found — use: extract -> transform");
  var nodes={},adj={},indeg={};
  edges.forEach(function(e){nodes[e[0]]=nodes[e[1]]=1;(adj[e[0]]=adj[e[0]]||[]).push(e[1]);indeg[e[1]]=(indeg[e[1]]||0)+1;indeg[e[0]]=indeg[e[0]]||0;});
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
   crit="\nCritical path: "+path.join(" -> ")+" = "+best[path[path.length-1]]+"m (tasks without durations counted 0m — add | minutes to edges for exact math).";}
  var mermaid="```mermaid\ngraph LR\n"+edges.map(function(e){return "  "+e[0].replace(/[^A-Za-z0-9_]/g,"_")+" --> "+e[1].replace(/[^A-Za-z0-9_]/g,"_");}).join("\n")+"\n```";
  return detected+"Tasks: "+names.length+", edges: "+edges.length+", depth: "+(maxL+1)+" layers\n"+layers.join("\n")+crit+"\n\n"+mermaid;
 }});
