/* Stackpile tool: dbt-lineage (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("dbt-lineage",{id:"dbt-lineage",cat:"Data Engineering",name:"dbt Lineage Generator (Text Graph)",desc:"Paste 'model: upstream1, upstream2' lines and get a readable lineage graph plus the build order — the in-browser lineage starter the research asked for.",
 sample:"stg_orders: raw_orders\nstg_customers: raw_customers\nfct_orders: stg_orders, stg_customers\nrpt_revenue: fct_orders",
 run:function(inp){
   var edges={},nodes={},warnings=[];
   inp.split("\n").forEach(function(l){
     if(!l.trim()||l.trim().indexOf("#")===0)return;
     var m=l.match(/^([^:]+):\s*(.*)$/);
     if(!m){warnings.push("Ignored unparseable line: "+l.trim());return;}
     var model=m[1].trim();nodes[model]=1;
     if(!edges[model])edges[model]=[];
     m[2].split(",").map(function(x){return x.trim();}).filter(Boolean).forEach(function(u){
       nodes[u]=1;
       if(u===model)warnings.push(model+" lists itself as an upstream (self-loop) — ignored in the build order.");
       else if(edges[model].indexOf(u)<0)edges[model].push(u);
     });
   });
   if(!Object.keys(nodes).length)throw new Error("Paste at least one 'model: upstream1, upstream2' line (a root model is 'model:' with nothing after the colon).");
   var out=["LINEAGE (upstream → downstream):"];
   Object.keys(edges).forEach(function(model){edges[model].forEach(function(u){out.push("  "+u+" → "+model);});});
   /* Kahn topo; leftovers are in (or downstream of) a cycle */
   var indeg={},down={};
   Object.keys(nodes).forEach(function(n){indeg[n]=0;down[n]=[];});
   Object.keys(edges).forEach(function(model){edges[model].forEach(function(u){indeg[model]++;down[u].push(model);});});
   var queue=Object.keys(nodes).filter(function(n){return indeg[n]===0;}).sort(),order=[];
   while(queue.length){var n=queue.shift();order.push(n);down[n].forEach(function(t){if(--indeg[t]===0)queue.push(t);});}
   var cyclic=Object.keys(nodes).filter(function(n){return order.indexOf(n)<0;});
   out.push("","BUILD ORDER (topological):");
   out.push("  "+(order.length?order.join(" → "):"(none — every model is in a cycle)"));
   if(cyclic.length)out.push("","⚠ CYCLE: "+cyclic.join(", ")+" could not be ordered — they form (or depend on) a dependency cycle. dbt itself forbids cycles, so check these lines for a wrong upstream.");
   if(warnings.length)out.push("","Warnings:",warnings.map(function(w){return "  • "+w;}).join("\n"));
   var edgeCount=Object.keys(edges).reduce(function(a,k){return a+edges[k].length;},0);
   out.push("","Models: "+Object.keys(nodes).length+" · Edges: "+edgeCount);
   return out.join("\n");
 }});
