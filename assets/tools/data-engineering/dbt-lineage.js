/* Stackpile tool: dbt-lineage (Data Engineering). Loaded on demand by assets/js/tool-lazy.js.
   Accelerator rebuild 22 Dec 2026: text lines (back-compatible) OR multi-model SQL
   blocks with real ref()/source() parsing (package + versioned refs, no false edges
   from comments/strings), dbt selection syntax (+model, model+, +model+, depth,
   @model), cycle/orphan warnings, Mermaid + DOT export. */
"use strict";
__lazyFill("dbt-lineage",{id:"dbt-lineage",cat:"Data Engineering",name:"dbt Lineage Generator (Text Graph)",desc:"Paste 'model: upstream1, upstream2' lines and get a readable lineage graph plus the build order — the in-browser lineage starter the research asked for.",
 sample:"stg_orders: raw_orders\nstg_customers: raw_customers\nfct_orders: stg_orders, stg_customers\nrpt_revenue: fct_orders",
 extras:'<div class="row"><div><label class="f" for="dbtLinSel">dbt selection (optional): +model, model+, @model, model+2, 2+model</label><input type="text" id="dbtLinSel" placeholder="+fct_orders"></div></div>',
 run:function(inp){
   var nodes={},order=[],warnings=[];
   function node(key,display,kind){
     if(!nodes[key]){nodes[key]={key:key,display:display,kind:kind||"model",up:{},defined:false};order.push(key);}
     if(kind&&nodes[key].kind==="model"&&kind!=="model")nodes[key].kind=kind;
     return nodes[key];}
   function addEdge(upKey,upDisplay,upKind,modelKey){
     node(upKey,upDisplay,upKind);nodes[modelKey].up[upKey]=1;}
   /* Extract ref()/source() from model SQL; comments and string literals are
      masked in the same scan so a ref mentioned in either cannot invent an edge. */
   function extractRefs(sql){
     var refs=[],s=String(sql),out="",i=0;
     while(i<s.length){
       var two=s.substr(i,2);
       if(two==="--"){var e=s.indexOf("\n",i);i=e<0?s.length:e;continue;}
       if(two==="/*"){var e2=s.indexOf("*/",i+2);i=e2<0?s.length:e2+2;continue;}
       if(s[i]==="'"){i++;while(i<s.length){if(s[i]==="'"){if(s[i+1]==="'"){i+=2;continue;}i++;break;}i++;}continue;}
       if(two==="{{"||two==="{%"){
         var close=two==="{{"?"}}":"%}",e4=s.indexOf(close,i+2);
         var body=e4<0?s.slice(i+2):s.slice(i+2,e4);
         var rm=/^\s*ref\s*\(\s*(['"])([^'"]+)\1\s*(?:,\s*(['"])([^'"]+)\3)?\s*(?:,\s*(?:version|v)\s*=\s*(\d+))?\s*\)/.exec(body);
         var sm=/^\s*source\s*\(\s*(['"])([^'"]+)\1\s*,\s*(['"])([^'"]+)\3\s*\)/.exec(body);
         if(rm){var rd=rm[4]?(rm[2]+"."+rm[4]):rm[2];if(rm[5])rd=rd+"_v"+rm[5];
           refs.push({key:rd.toLowerCase(),display:rd,kind:"model"});}
         else if(sm)refs.push({key:(sm[2]+"."+sm[4]).toLowerCase(),display:sm[2]+"."+sm[4],kind:"source"});
         else if(/^\s*(ref|source)\s*\(/.test(body))
           warnings.push("Unparseable ref/source call ignored (dynamic name?): {{"+body.trim().slice(0,60)+"}}");
         i=e4<0?s.length:e4+2;continue;}
       i++;
     }
     return refs;
   }
   var text=String(inp||"");
   if(!text.trim())throw new Error("Paste at least one 'model: upstream1, upstream2' lines, or model SQL blocks headed by '-- model: name' with ref()/source() calls.");
   /* Split into blocks: '-- model: name', '-- name.sql' or '### name' headers. */
   var lines=text.split("\n"),blocks=[],cur=null;
   lines.forEach(function(l){
     var hm=/^\s*--\s*model\s*:\s*([A-Za-z_][\w.]*)\s*$/i.exec(l)
        ||/^\s*--\s*([A-Za-z_][\w]*)\.sql\s*$/i.exec(l)
        ||/^\s*#{2,}\s*([A-Za-z_][\w.]*)\s*$/.exec(l);
     if(hm){cur={name:hm[1],sql:[]};blocks.push(cur);}
     else if(cur)cur.sql.push(l);
     else blocks.push({name:null,sql:[l]});
   });
   var sawSql=false;
   blocks.forEach(function(b){
     if(b.name){
       sawSql=true;
       var key=b.name.toLowerCase(),n=node(key,b.name,"model");
       if(n.defined)warnings.push(b.name+" is defined more than once — upstreams from every definition were merged; check for a duplicated model file.");
       n.defined=true;
       extractRefs(b.sql.join("\n")).forEach(function(r){
         if(r.key===key)warnings.push(b.name+" refs itself (self-loop) — dbt would reject this; edge kept and flagged.");
         addEdge(r.key,r.display,r.kind,key);});
     }else{
       b.sql.forEach(function(l){
         var t=l.trim().replace(/\s+(#|--).*$/,"").trim();
         if(!t||t.indexOf("#")===0||t.indexOf("--")===0)return;
         if(/\{\{/.test(t)){warnings.push("SQL without a '-- model: name' header was ignored — add a header above each model so its refs attach to the right node: "+t.slice(0,70));return;}
         var m=/^([A-Za-z_][\w.]*)\s*:\s*(.*)$/.exec(t);
         if(!m){warnings.push("Ignored unparseable line: "+t);return;}
         var model=m[1],mk=model.toLowerCase(),n=node(mk,model,"model");
         if(n.defined)warnings.push(model+" is defined more than once — upstreams from every line were merged; check for a duplicated definition.");
         n.defined=true;
         m[2].split(",").map(function(x){return x.trim();}).filter(Boolean).forEach(function(u){
           var sm2=/^source:([A-Za-z_][\w]*)\.([A-Za-z_][\w]*)$/i.exec(u);
           if(sm2)addEdge((sm2[1]+"."+sm2[2]).toLowerCase(),sm2[1]+"."+sm2[2],"source",mk);
           else{
             var qm=/^"([^"]+)"$/.exec(u),disp=qm?qm[1]:u;
             if(!qm&&!/^[A-Za-z_][\w.]*$/.test(u))throw new Error("Upstream '"+u+"' for "+model+" is not a plain model name — use model: upstream1, upstream2 (quote names with spaces: \"my model\").");
             if(disp.toLowerCase()===mk)warnings.push(model+" lists itself as an upstream (self-loop) — dbt would reject this; edge kept and flagged.");
             addEdge(disp.toLowerCase(),disp,"model",mk);}});
       });
     }
   });
   if(!order.length)throw new Error("No models found. Paste 'model: upstream1, upstream2' lines, or SQL blocks headed by '-- model: name'.");
   var edges=[];order.forEach(function(n){Object.keys(nodes[n].up).forEach(function(u){edges.push([u,n]);});});
   edges.sort(function(a,b){return (a[0]+a[1])<(b[0]+b[1])?-1:1;});
   var down={};order.forEach(function(n){down[n]=[];});
   edges.forEach(function(e){down[e[0]].push(e[1]);});
   function closure(start,adj,depth){
     var seen={},frontier=[start],d=0;
     seen[start]=1;
     while(frontier.length&&(depth===null||d<depth)){
       var next=[];
       frontier.forEach(function(n){(adj[n]||[]).forEach(function(t){
         if(!seen[t]){seen[t]=1;next.push(t);}});});
       frontier=next;d++;}
     return seen;}
   var upAdj={};order.forEach(function(n){upAdj[n]=Object.keys(nodes[n].up);});
   /* build order + cycle members */
   var indeg={};order.forEach(function(n){indeg[n]=upAdj[n].length;});
   var queue=order.filter(function(n){return indeg[n]===0;}).sort(),build=[],seenB={};
   while(queue.length){var n=queue.shift();build.push(n);seenB[n]=1;
     down[n].slice().sort().forEach(function(t){if(--indeg[t]===0)queue.push(t);});}
   var cyclic=order.filter(function(n){return !seenB[n];});
   var orphans=order.filter(function(n){return !nodes[n].defined&&nodes[n].kind!=="source";});
   var sources=order.filter(function(n){return nodes[n].kind==="source";});
   var roots=order.filter(function(n){return upAdj[n].length===0;});
   var leaves=order.filter(function(n){return down[n].length===0;});
   var out=["LINEAGE (upstream → downstream):"];
   if(edges.length)edges.forEach(function(e){out.push("  "+nodes[e[0]].display+" → "+nodes[e[1]].display);});
   else out.push("  (no edges — every model is a root)");
   out.push("","BUILD ORDER (topological):");
   out.push("  "+(build.length?build.map(function(n){return nodes[n].display;}).join(" → "):"(none — every model is in a cycle)"));
   if(cyclic.length)out.push("","⚠ CYCLE: "+cyclic.map(function(n){return nodes[n].display;}).join(", ")+
     " could not be ordered — they form (or depend on) a dependency cycle. dbt forbids cycles; check these models' refs.");
   if(orphans.length)out.push("","⚠ ORPHAN UPSTREAMS (referenced but never defined here — missing model, typo, or package model):",
     "  "+orphans.map(function(n){return nodes[n].display;}).join(", "));
   if(sources.length)out.push("","SOURCES: "+sources.map(function(n){return nodes[n].display;}).join(", "));
   out.push("","Roots: "+roots.map(function(n){return nodes[n].display;}).join(", ")+
     " · Leaves: "+leaves.map(function(n){return nodes[n].display;}).join(", "));
   /* selection */
   var sel="";
   try{var el=(typeof $!=="undefined")?$("dbtLinSel"):null;if(el&&el.value)sel=String(el.value).trim();}catch(e){}
   if(sel){
     var picked={};
     sel.split(/[\s,]+/).filter(Boolean).forEach(function(tok){
       var m2=/^(@)?(\d+)?(\+)?([A-Za-z_][\w.]*)(\+)?(\d+)?$/.exec(tok);
       if(!m2)throw new Error("Selection token not understood: '"+tok+"'. Use +model, model+, +model+, model+2, 2+model or @model.");
       var name=m2[4].toLowerCase();
       if(!nodes[name])throw new Error("Selection names an unknown model: '"+m2[4]+"'. Known: "+order.map(function(n){return nodes[n].display;}).join(", "));
       var set;
       if(m2[1]){ /* @model: model + downstream + upstream of that downstream */
         var ds=closure(name,down,null);set={};
         Object.keys(ds).forEach(function(x){
           Object.keys(closure(x,upAdj,null)).forEach(function(y){set[y]=1;});});
       }else{
         set={};set[name]=1;
         if(m2[3])Object.keys(closure(name,upAdj,m2[2]?+m2[2]:null)).forEach(function(x){set[x]=1;});
         if(m2[5])Object.keys(closure(name,down,m2[6]?+m2[6]:null)).forEach(function(x){set[x]=1;});
       }
       Object.keys(set).forEach(function(x){picked[x]=1;});
     });
     var pickedList=build.concat(cyclic).filter(function(n){return picked[n];});
     out.push("","SELECTION '"+sel+"' → "+pickedList.length+" node(s) in build order:",
       "  "+pickedList.map(function(n){return nodes[n].display;}).join(" → "),
       "  dbt equivalent: dbt build --select "+sel);
   }
   if(warnings.length)out.push("","Warnings:",warnings.map(function(w){return "  • "+w;}).join("\n"));
   var mid={};order.forEach(function(n,i){mid[n]="n"+i;});
   out.push("","MERMAID:","flowchart LR");
   order.forEach(function(n){out.push('  '+mid[n]+'["'+nodes[n].display.replace(/"/g,"'")+'"]');});
   edges.forEach(function(e){out.push("  "+mid[e[0]]+" --> "+mid[e[1]]);});
   out.push("","DOT:","digraph lineage {","  rankdir=LR;");
   function dotQ(x){return '"'+String(x).replace(/\\/g,"\\\\").replace(/"/g,'\\"')+'"';}
   edges.forEach(function(e){out.push('  '+dotQ(nodes[e[0]].display)+' -> '+dotQ(nodes[e[1]].display)+';');});
   out.push("}");
   out.push("","Models: "+order.filter(function(n){return nodes[n].kind==="model";}).length+
     " · Sources: "+sources.length+" · Edges: "+edges.length+
     (sawSql?" · parsed from model SQL ref()/source()":""));
   return out.join("\n");
 }});
