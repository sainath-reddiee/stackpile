/* Stackpile tool: dbt-manifest-lineage (Data Engineering). Loaded on demand by assets/js/tool-lazy.js.
   Accelerator rebuild (22 Dec 2026): unique_id-keyed graph (cross-package name
   collisions stay distinct), all resource types (models, sources, seeds, snapshots,
   exposures, metrics, semantic models, saved queries), disabled reporting,
   parent_map/child_map reconciliation, named cycles, dbt selection syntax
   (+model, model+, model+2, @model, tag:/path:/source:/package:/resource_type:),
   node search, impact incl. exposures/metrics/tests, best-effort column lineage
   from compiled_code, Mermaid/DOT/JSON/CSV/SVG export, render/report caps and
   bitset blast-radius so 5-20MB manifests stay responsive. Engine is pure and
   exposed as __mfAcc for tests; widget init registers via window.__widgetInit. */
"use strict";
(function(){
function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
function csvEsc(s){s=String(s==null?"":s);return /[",\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;}

/* ---------------- engine ---------------- */
var GRAPH_TYPES={model:1,source:1,seed:1,snapshot:1,exposure:1,metric:1,semantic_model:1,saved_query:1,analysis:1};
function shortOf(uid,obj){
  var p=String(uid).split(".");
  if(p[0]==="source")return p.slice(2).join(".");
  if(obj&&obj.version!=null)return (obj.name||p[p.length-2])+".v"+obj.version;
  return (obj&&obj.name)||p[p.length-1];
}
function parseManifestText(text){
  text=String(text||"").trim();
  if(!text)throw new Error("Paste a manifest.json or pick the file first.");
  var man;
  try{man=JSON.parse(text);}
  catch(e){
    var m=/position (\d+)/.exec(e.message),hint="";
    if(m){var pos=+m[1],before=text.slice(0,pos),line=before.split("\n").length,col=pos-before.lastIndexOf("\n");
      hint=" Parse stopped at character "+pos+" (line "+line+", column "+col+"): …"+text.slice(Math.max(0,pos-40),pos)+"◀here▶"+text.slice(pos,pos+40)+"… — a truncated download/copy is the usual cause; re-copy the whole target/manifest.json.";}
    throw new Error("That is not valid JSON: "+e.message+"."+hint);
  }
  return buildGraph(man);
}
function buildGraph(man){
  if(!man||typeof man!=="object"||Array.isArray(man)||(!man.nodes&&!man.sources))
    throw new Error("No nodes or sources in this JSON — a dbt manifest has both. Check you picked target/manifest.json.");
  ["nodes","sources","exposures","metrics","semantic_models","saved_queries","disabled"].forEach(function(k){
    if(man[k]!=null&&(typeof man[k]!=="object"||Array.isArray(man[k])))
      throw new Error("This JSON has "+k+" in the wrong shape — a dbt manifest stores it as an object keyed by unique_id. Check you picked target/manifest.json (not run_results.json or catalog.json).");
  });
  var nodes=new Map(); /* uid -> node */
  function reg(uid,obj,bucket){
    if(!obj||typeof obj!=="object")obj={};
    var type=obj.resource_type||bucket.replace(/s$/,"");
    nodes.set(uid,{uid:uid,type:type,name:obj.name||shortOf(uid,obj),short:shortOf(uid,obj),
      pkg:obj.package_name||String(uid).split(".")[1]||"",deps:[],children:[],
      columns:obj.columns?Object.keys(obj.columns):[],
      compiled:obj.compiled_code||obj.compiled_sql||"",
      tags:(obj.config&&obj.config.tags)||obj.tags||[],
      path:obj.original_file_path||obj.path||"",
      materialized:(obj.config&&obj.config.materialized)||"",
      sourceName:obj.source_name||"",version:obj.version!=null?obj.version:null,
      latestVersion:obj.latest_version!=null?obj.latest_version:null,
      enabled:!(obj.config&&obj.config.enabled===false),tests:0,testNames:[]});
  }
  Object.keys(man.sources||{}).forEach(function(u){reg(u,man.sources[u],"source");});
  Object.keys(man.nodes||{}).forEach(function(u){reg(u,man.nodes[u],"node");});
  ["exposures","metrics","semantic_models","saved_queries"].forEach(function(k){
    Object.keys(man[k]||{}).forEach(function(u){if(!nodes.has(u))reg(u,man[k][u],k);});
  });
  if(!nodes.size)throw new Error("This manifest is empty — 0 nodes and 0 sources. Run dbt compile/parse first, then use the fresh target/manifest.json.");
  var warnings=[],missing=[],selfDeps=[];
  function rawDeps(uid){
    var o=(man.nodes&&man.nodes[uid])||(man.sources&&man.sources[uid])||
      (man.exposures&&man.exposures[uid])||(man.metrics&&man.metrics[uid])||
      (man.semantic_models&&man.semantic_models[uid])||(man.saved_queries&&man.saved_queries[uid])||{};
    return (o.depends_on&&o.depends_on.nodes)||[];
  }
  nodes.forEach(function(n,uid){
    rawDeps(uid).forEach(function(dep){
      if(dep===uid){selfDeps.push(uid);return;}
      if(!nodes.has(dep)){missing.push({from:uid,dep:dep});return;}
      if(n.deps.indexOf(dep)<0)n.deps.push(dep);
    });
  });
  /* reconcile parent_map / child_map against depends_on (depends_on wins) */
  var mapDiffs=[];
  if(man.parent_map&&typeof man.parent_map==="object"){
    Object.keys(man.parent_map).forEach(function(uid){
      if(!nodes.has(uid))return;
      var inMap=man.parent_map[uid]||[],inDeps=nodes.get(uid).deps;
      inMap.forEach(function(p){if(nodes.has(p)&&inDeps.indexOf(p)<0)mapDiffs.push(uid+" ← "+p+" in parent_map only");});
      inDeps.forEach(function(p){if(inMap.indexOf(p)<0)mapDiffs.push(uid+" ← "+p+" in depends_on only");});
    });
  }
  if(man.child_map&&typeof man.child_map==="object"){
    Object.keys(man.child_map).forEach(function(uid){
      if(!nodes.has(uid))return;
      (man.child_map[uid]||[]).forEach(function(c){
        if(nodes.has(c)&&nodes.get(c).deps.indexOf(uid)<0&&mapDiffs.length<50)
          mapDiffs.push(c+" ← "+uid+" in child_map only");
      });
    });
  }
  nodes.forEach(function(n){n.deps.forEach(function(d){nodes.get(d).children.push(n.uid);});});
  /* display names: disambiguate collisions with package */
  var byShort=new Map();
  nodes.forEach(function(n){if(!byShort.has(n.short))byShort.set(n.short,[]);byShort.get(n.short).push(n.uid);});
  nodes.forEach(function(n){
    n.display=byShort.get(n.short).length>1?n.pkg+"."+n.short:n.short;
  });
  /* tests attach (not graph nodes) */
  var testCount=0,unitTestCount=0;
  nodes.forEach(function(n){
    if(n.type==="test"||n.type==="unit_test"){
      if(n.type==="test")testCount++;else unitTestCount++;
      n.deps.forEach(function(d){var t=nodes.get(d);if(t&&GRAPH_TYPES[t.type]){t.tests++;t.testNames.push(n.name);}});
    }
  });
  var graph=[...nodes.values()].filter(function(n){return GRAPH_TYPES[n.type];});
  /* cycles: iterative DFS naming the loop */
  var cycles=[],state=new Map(),stack=[];
  graph.forEach(function(root){
    if(state.get(root.uid))return;
    var work=[{uid:root.uid,i:0}];state.set(root.uid,1);stack.push(root.uid);
    while(work.length){
      var f=work[work.length-1],n=nodes.get(f.uid);
      if(f.i<n.deps.length){
        var d=n.deps[f.i++];
        if(!GRAPH_TYPES[nodes.get(d).type])continue;
        var st=state.get(d)||0;
        if(st===1){var idx=stack.indexOf(d);if(idx>=0)cycles.push(stack.slice(idx).concat([d]));}
        else if(st===0){state.set(d,1);stack.push(d);work.push({uid:d,i:0});}
      }else{state.set(f.uid,2);stack.pop();work.pop();}
    }
  });
  /* topo build order (Kahn); cycle members appended, flagged */
  var indeg=new Map(),queue=[];
  graph.forEach(function(n){var d=n.deps.filter(function(x){return GRAPH_TYPES[nodes.get(x).type];}).length;indeg.set(n.uid,d);if(!d)queue.push(n.uid);});
  queue.sort(function(a,b){return nodes.get(a).display.localeCompare(nodes.get(b).display);});
  var order=[],qi=0;
  while(qi<queue.length){
    var u=queue[qi++];order.push(u);
    nodes.get(u).children.forEach(function(c){
      if(!GRAPH_TYPES[nodes.get(c).type])return;
      var v=indeg.get(c)-1;indeg.set(c,v);
      if(!v)queue.push(c);
    });
  }
  var inCycle=graph.filter(function(n){return indeg.get(n.uid)>0;}).map(function(n){return n.uid;});
  var disabledList=[];
  Object.keys(man.disabled||{}).forEach(function(u){disabledList.push(u);});
  nodes.forEach(function(n){if(!n.enabled&&disabledList.indexOf(n.uid)<0)disabledList.push(n.uid);});
  return {man:man,nodes:nodes,graph:graph,byShort:byShort,order:order,inCycle:inCycle,
    cycles:cycles,missing:missing,selfDeps:selfDeps,mapDiffs:mapDiffs,
    disabled:disabledList,testCount:testCount,unitTestCount:unitTestCount,
    meta:man.metadata||{}};
}
function bfs(g,startUid,dir,maxDepth){
  if(!g.nodes.has(startUid))throw new Error("No node '"+startUid+"' in this manifest — use a unique_id from the graph (e.g. model.my_project.fct_orders).");
  var seen=new Set(),q=[startUid],depth={[startUid]:0},qi=0;
  while(qi<q.length){
    var u=q[qi++],d=depth[u];
    if(maxDepth!=null&&d>=maxDepth)continue;
    var next=dir==="down"?g.nodes.get(u).children:g.nodes.get(u).deps;
    for(var i=0;i<next.length;i++){
      var v=next[i];
      if(!GRAPH_TYPES[g.nodes.get(v).type])continue;
      if(!seen.has(v)){seen.add(v);depth[v]=d+1;q.push(v);}
    }
  }
  seen.delete(startUid);
  return seen;
}
function resolveName(g,token){
  if(g.nodes.has(token))return [token];
  var hits=[];
  g.nodes.forEach(function(n){
    if(!GRAPH_TYPES[n.type])return;
    if(n.display===token||n.short===token||n.name===token||n.pkg+"."+n.short===token||
       (n.type==="source"&&(n.sourceName+"."+n.name)===token))hits.push(n.uid);
  });
  return hits;
}
function globMatch(pat,str){
  var re=new RegExp("^"+pat.split("*").map(function(s){return s.replace(/[.+?^${}()|[\]\\]/g,"\\$&");}).join(".*")+"$","i");
  return re.test(str);
}
function selectTerm(g,term){
  var m,up=undefined,down=undefined,at=false,body=term;
  if(body[0]==="@"){at=true;body=body.slice(1);}
  m=/^(\d*)\+(.+)$/.exec(body);
  if(m){up=m[1]===""?null:+m[1];body=m[2];}
  m=/^(.+?)\+(\d*)$/.exec(body);
  if(m&&(body.indexOf(":")<0||/^(tag|path|source|package|resource_type|type|fqn|config\.materialized):.+\+\d*$/.test(body))){down=m[2]===""?null:+m[2];body=m[1];}
  var seeds=new Set();
  var sel=/^([a-z_.]+):(.+)$/.exec(body);
  if(sel&&["tag","path","source","package","resource_type","type","fqn","config.materialized"].indexOf(sel[1])>=0){
    var kind=sel[1],val=sel[2];
    g.graph.forEach(function(n){
      var hit=false;
      if(kind==="tag")hit=n.tags.indexOf(val)>=0;
      else if(kind==="path")hit=n.path.indexOf(val)>=0||globMatch(val,n.path);
      else if(kind==="source")hit=n.type==="source"&&(n.sourceName===val||n.sourceName+"."+n.name===val);
      else if(kind==="package")hit=n.pkg===val;
      else if(kind==="resource_type"||kind==="type")hit=n.type===val;
      else if(kind==="fqn")hit=globMatch(val,n.pkg+"."+n.short)||globMatch(val,n.uid);
      else if(kind==="config.materialized")hit=n.materialized===val;
      if(hit)seeds.add(n.uid);
    });
    if(!seeds.size)throw new Error("Selector '"+term+"' matched nothing in this manifest.");
  }else if(sel&&/^[a-z_]+:/.test(body)&&body.indexOf(".")<0&&!g.nodes.has(body)){
    throw new Error("Unsupported selector '"+term+"'. Supported: model name, +model, model+, model+2, 2+model, @model, tag:, path:, source:, package:, resource_type:, fqn:, config.materialized:. (state:/result: need run artifacts this tool does not have.)");
  }else if(body.indexOf("*")>=0){
    g.graph.forEach(function(n){if(globMatch(body,n.short)||globMatch(body,n.display))seeds.add(n.uid);});
    if(!seeds.size)throw new Error("Selector '"+term+"' matched nothing in this manifest.");
  }else{
    var hits=resolveName(g,body);
    if(!hits.length)throw new Error("No node named '"+body+"' in this manifest. Search above, or use tag:/path:/source: selectors.");
    if(hits.length>1)throw new Error("'"+body+"' is ambiguous — it matches "+hits.join(", ")+". Qualify it as package."+body+" or use the unique_id.");
    seeds.add(hits[0]);
  }
  var out=new Set(seeds);
  seeds.forEach(function(uid){
    if(up!==undefined||at)bfs(g,uid,"up",at?null:up).forEach(function(x){out.add(x);});
    if(down!==undefined||at)bfs(g,uid,"down",at?null:down).forEach(function(x){out.add(x);});
    if(at){ /* @model: children, plus parents of children (dbt semantics) */
      bfs(g,uid,"down",null).forEach(function(c){
        bfs(g,c,"up",null).forEach(function(x){out.add(x);});
      });
    }
  });
  return out;
}
function select(g,expr){
  expr=String(expr||"").trim();
  if(!expr)throw new Error("Type a dbt selection — e.g. +fct_orders, fct_orders+, tag:daily, source:raw, @mart_customer_value.");
  var union=new Set();
  expr.split(/\s+/).forEach(function(term){
    var parts=term.split(",");
    var acc=null;
    parts.forEach(function(p){
      var s=selectTerm(g,p);
      acc=acc===null?s:new Set([...acc].filter(function(x){return s.has(x);}));
    });
    acc.forEach(function(x){union.add(x);});
  });
  return union;
}
function impact(g,uid){
  if(!g.nodes.has(uid))throw new Error("No node '"+uid+"' in this manifest — use a unique_id from the graph (e.g. model.my_project.fct_orders).");
  var down=bfs(g,uid,"down",null);
  var byType={};
  down.forEach(function(u){var t=g.nodes.get(u).type;byType[t]=(byType[t]||0)+1;});
  var testsHit=0;
  g.nodes.forEach(function(n){
    if((n.type==="test"||n.type==="unit_test")&&n.deps.some(function(d){return d===uid||down.has(d);}))testsHit++;
  });
  return {down:down,byType:byType,testsHit:testsHit,
    exposures:[...down].filter(function(u){return g.nodes.get(u).type==="exposure";}),
    metrics:[...down].filter(function(u){return g.nodes.get(u).type==="metric";})};
}
/* blast radius for all graph nodes via bitsets in reverse topo order */
function blastRadii(g){
  var list=g.order.concat(g.inCycle),idx=new Map();
  list.forEach(function(u,i){idx.set(u,i);});
  var words=Math.ceil(list.length/32)||1;
  var bits=list.map(function(){return new Uint32Array(words);});
  for(var i=list.length-1;i>=0;i--){
    var n=g.nodes.get(list[i]);
    n.children.forEach(function(c){
      var ci=idx.get(c);if(ci===undefined)return;
      bits[i][ci>>5]|=(1<<(ci&31));
      var cb=bits[ci];
      for(var w=0;w<words;w++)bits[i][w]|=cb[w];
    });
  }
  var counts=new Map();
  list.forEach(function(u,i){
    var c=0;for(var w=0;w<words;w++){var x=bits[i][w];while(x){x&=x-1;c++;}}
    counts.set(u,c);
  });
  return counts;
}
/* best-effort column lineage from compiled_code */
function columnLineage(g,uid){
  if(!g.nodes.has(uid))throw new Error("No node '"+uid+"' in this manifest — use a unique_id from the graph (e.g. model.my_project.fct_orders).");
  var n=g.nodes.get(uid),code=String(n.compiled||"").trim();
  if(!code)return {status:"no-compiled",cols:{}};
  var sql=code.replace(/--.*$/gm," ").replace(/\s+/g," ");
  var selM=/\bselect\b([\s\S]*?)\bfrom\b/i.exec(sql);
  if(!selM)return {status:"unparsed",cols:{}};
  var list=selM[1].replace(/^\s*distinct\s+/i,"");
  /* alias map from from/join */
  var aliases={};
  var re=/\b(?:from|join)\s+("?[\w]+"?(?:\."?[\w]+"?){0,2})(?:\s+(?:as\s+)?(\w+))?/gi,m;
  while((m=re.exec(sql))){
    var tbl=m[1].replace(/"/g,""),parts=tbl.split("."),base=parts[parts.length-1];
    aliases[base.toLowerCase()]=base;
    if(m[2]&&!/^(on|where|group|order|join|left|right|inner|outer|full|cross|union|limit)$/i.test(m[2]))
      aliases[m[2].toLowerCase()]=base;
  }
  var items=[],depth=0,cur="";
  for(var i=0;i<list.length;i++){
    var ch=list[i];
    if(ch==="(")depth++;if(ch===")")depth--;
    if(ch===","&&depth===0){items.push(cur);cur="";}else cur+=ch;
  }
  if(cur.trim())items.push(cur);
  var cols={},star=false;
  items.forEach(function(it){
    it=it.trim();if(!it)return;
    if(it==="*"||/\.\*$/.test(it)){star=true;return;}
    var am=/^(.*?)\s+(?:as\s+)?"?(\w+)"?$/i.exec(it),expr=it,out=null;
    if(am&&!/^(case|when|then|else|end)$/i.test(am[2])){expr=am[1].trim();out=am[2];}
    var q=/^"?(\w+)"?\."?(\w+)"?$/.exec(expr);
    if(q){cols[out||q[2]]=[(aliases[q[1].toLowerCase()]||q[1])+"."+q[2]];return;}
    if(/^"?\w+"?$/.test(expr)){cols[out||expr.replace(/"/g,"")]=["(unqualified) "+expr.replace(/"/g,"")];return;}
    if(out){
      var refs=[],rr=/"?(\w+)"?\."?(\w+)"?/g,rm;
      while((rm=rr.exec(expr)))refs.push((aliases[rm[1].toLowerCase()]||rm[1])+"."+rm[2]);
      cols[out]=refs.length?refs:["(expression) "+expr.slice(0,60)];
    }
  });
  return {status:star?"star":"ok",cols:cols,star:star};
}
function exportMermaid(g,subset){
  var lines=["graph LR"],ids=new Map();
  var list=subset?g.graph.filter(function(n){return subset.has(n.uid);}):g.graph;
  list.forEach(function(n,i){ids.set(n.uid,"n"+i);lines.push("  n"+i+'["'+n.display.replace(/"/g,"'")+" ("+n.type+')"]');});
  list.forEach(function(n){n.deps.forEach(function(d){
    if(ids.has(d))lines.push("  "+ids.get(d)+" --> "+ids.get(n.uid));
  });});
  return lines.join("\n");
}
function exportDot(g,subset){
  var lines=["digraph dbt_lineage {","  rankdir=LR;"];
  var list=subset?g.graph.filter(function(n){return subset.has(n.uid);}):g.graph;
  list.forEach(function(n){lines.push('  "'+n.uid.replace(/"/g,'\\"')+'" [label="'+n.display.replace(/\\/g,"\\\\").replace(/"/g,'\\"')+"\\n"+n.type+'"];');});
  list.forEach(function(n){n.deps.forEach(function(d){
    if(!subset||subset.has(d))lines.push('  "'+d+'" -> "'+n.uid+'";');
  });});
  lines.push("}");
  return lines.join("\n");
}
function exportJson(g,subset){
  var list=subset?g.graph.filter(function(n){return subset.has(n.uid);}):g.graph;
  return JSON.stringify({project:g.meta.project_name||null,dbt_version:g.meta.dbt_version||null,
    nodes:list.map(function(n){return {unique_id:n.uid,name:n.display,type:n.type,package:n.pkg,
      depends_on:n.deps.filter(function(d){return !subset||subset.has(d);}),tests:n.tests,tags:n.tags,path:n.path};}),
    edges:list.reduce(function(a,n){return a+n.deps.filter(function(d){return !subset||subset.has(d);}).length;},0)},null,2);
}
function summary(g){
  var byType={},byPkg={};
  g.graph.forEach(function(n){byType[n.type]=(byType[n.type]||0)+1;byPkg[n.pkg]=(byPkg[n.pkg]||0)+1;});
  var models=g.graph.filter(function(n){return n.type==="model";});
  var tested=models.filter(function(n){return n.tests>0;});
  return {byType:byType,byPkg:byPkg,models:models.length,tested:tested.length};
}
var ENGINE={parseManifestText:parseManifestText,buildGraph:buildGraph,select:select,impact:impact,
  bfs:bfs,columnLineage:columnLineage,exportMermaid:exportMermaid,exportDot:exportDot,
  exportJson:exportJson,summary:summary,blastRadii:blastRadii,resolveName:resolveName};
if(typeof window!=="undefined")window.__mfAcc=ENGINE;
if(typeof globalThis!=="undefined")globalThis.__mfAcc=ENGINE;

/* ---------------- widget UI ---------------- */
var SAMPLE={metadata:{dbt_version:"1.9.0",adapter_type:"snowflake",project_name:"analytics"},
 nodes:{
  "model.analytics.stg_orders":{resource_type:"model",name:"stg_orders",package_name:"analytics",depends_on:{nodes:["source.analytics.raw.orders"]},columns:{order_id:{name:"order_id"},customer_id:{name:"customer_id"},total:{name:"total"}},compiled_code:"select order_id, customer_id, total from analytics.raw.orders"},
  "model.analytics.stg_customers":{resource_type:"model",name:"stg_customers",package_name:"analytics",depends_on:{nodes:["source.analytics.raw.customers"]},columns:{customer_id:{name:"customer_id"},email:{name:"email"},region:{name:"region"}},compiled_code:"select customer_id, email, region from analytics.raw.customers"},
  "model.analytics.fct_orders":{resource_type:"model",name:"fct_orders",package_name:"analytics",depends_on:{nodes:["model.analytics.stg_orders","model.analytics.stg_customers"]},columns:{order_id:{name:"order_id"},customer_id:{name:"customer_id"},total:{name:"total"},customer_email:{name:"customer_email"}},compiled_code:"select o.order_id, o.customer_id, o.total, c.email as customer_email from analytics.stg_orders o join analytics.stg_customers c on c.customer_id = o.customer_id"},
  "model.analytics.mart_customer_value":{resource_type:"model",name:"mart_customer_value",package_name:"analytics",depends_on:{nodes:["model.analytics.fct_orders"]},columns:{customer_id:{name:"customer_id"},lifetime_value:{name:"lifetime_value"}},compiled_code:"select customer_id, sum(total) as lifetime_value from analytics.fct_orders group by customer_id"},
  "model.analytics.stg_legacy_feed":{resource_type:"model",name:"stg_legacy_feed",package_name:"analytics",depends_on:{nodes:["source.analytics.raw.legacy_feed"]},columns:{id:{name:"id"}}},
  "test.analytics.not_null_stg_orders_order_id.abc":{resource_type:"test",name:"not_null_stg_orders_order_id",package_name:"analytics",depends_on:{nodes:["model.analytics.stg_orders"]}},
  "test.analytics.unique_fct_orders_order_id.def":{resource_type:"test",name:"unique_fct_orders_order_id",package_name:"analytics",depends_on:{nodes:["model.analytics.fct_orders"]}},
  "test.analytics.relationships_fct_orders.ghi":{resource_type:"test",name:"relationships_fct_orders",package_name:"analytics",depends_on:{nodes:["model.analytics.fct_orders","model.analytics.stg_customers"]}}
 },
 sources:{
  "source.analytics.raw.orders":{resource_type:"source",name:"orders",source_name:"raw",package_name:"analytics"},
  "source.analytics.raw.customers":{resource_type:"source",name:"customers",source_name:"raw",package_name:"analytics"},
  "source.analytics.raw.legacy_feed":{resource_type:"source",name:"legacy_feed",source_name:"raw",package_name:"analytics"}
 },
 exposures:{"exposure.analytics.exec_dashboard":{name:"exec_dashboard",resource_type:"exposure",package_name:"analytics",depends_on:{nodes:["model.analytics.mart_customer_value"]}}}
};
function el(id){return document.getElementById(id);}
function dl(name,text,type){
  var b=new Blob([text],{type:type||"text/plain"});
  if(typeof dlBlob==="function"){dlBlob(b,name);return;}
  var a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=name;a.click();
  setTimeout(function(){URL.revokeObjectURL(a.href);},4000);
}
function init(){
  var g=null,lastSelection=null,svg="";
  function msg(t,ok){var m=el("mfMsg");m.textContent=t;m.className="msg "+(ok?"ok":"err");}
  function disp(uid){return g.nodes.get(uid).display;}
  function renderGraph(subset){
    var list=g.order.concat(g.inCycle).filter(function(u){return !subset||subset.has(u);});
    if(list.length>400){
      el("mfGraph").innerHTML='<p class="msg">'+list.length.toLocaleString()+' nodes — too many to draw legibly. Run a selection (e.g. +model or tag:daily) to draw a subgraph; the full report below is unaffected.</p>';
      svg="";return;
    }
    var depth=new Map();list.forEach(function(u){depth.set(u,0);});
    list.forEach(function(u){g.nodes.get(u).deps.forEach(function(d){
      if(depth.has(d))depth.set(u,Math.max(depth.get(u),depth.get(d)+1));});});
    var layers={};list.forEach(function(u){(layers[depth.get(u)]=layers[depth.get(u)]||[]).push(u);});
    var BW=196,BH=46,GX=84,GY=20,PAD=14,pos={},maxX=0,maxY=0;
    Object.keys(layers).forEach(function(dp){var x=PAD+(+dp)*(BW+GX),y=PAD;
      layers[dp].forEach(function(u){pos[u]={x:x,y:y};y+=BH+GY;});
      maxX=Math.max(maxX,x+BW);maxY=Math.max(maxY,y);});
    var colFor={source:"#8a6d3b",model:"#0e7a5f",seed:"#5b5ea6",snapshot:"#5b5ea6",exposure:"#b3541e",metric:"#7d3c98",semantic_model:"#7d3c98"};
    var s='<svg xmlns="http://www.w3.org/2000/svg" width="'+(maxX+PAD)+'" height="'+(maxY+PAD)+'" viewBox="0 0 '+(maxX+PAD)+" "+(maxY+PAD)+'" font-family="ui-monospace, Menlo, Consolas, monospace">';
    list.forEach(function(u){g.nodes.get(u).deps.forEach(function(d){
      if(!pos[d]||!pos[u])return;
      var x1=pos[d].x+BW,y1=pos[d].y+BH/2,x2=pos[u].x,y2=pos[u].y+BH/2,mx=Math.max(26,(x2-x1)/2);
      s+='<path d="M'+x1+" "+y1+" C "+(x1+mx)+" "+y1+", "+(x2-mx)+" "+y2+", "+x2+" "+y2+'" fill="none" stroke="#0e7a5f" stroke-width="2"/><path d="M'+x2+" "+y2+' l -9 -4.5 v 9 z" fill="#0e7a5f"/>';
    });});
    list.forEach(function(u){var p=pos[u],n=g.nodes.get(u),c=colFor[n.type]||"#444";
      s+='<g><rect x="'+p.x+'" y="'+p.y+'" width="'+BW+'" height="'+BH+'" rx="9" fill="#fffdf7" stroke="'+c+'" stroke-width="2.5"/>'
        +'<text x="'+(p.x+10)+'" y="'+(p.y+20)+'" font-size="12" font-weight="700" fill="#26190e">'+esc(n.display.length>25?n.display.slice(0,24)+"…":n.display)+"</text>"
        +'<text x="'+(p.x+10)+'" y="'+(p.y+37)+'" font-size="10" fill="#7d6c57">'+esc(n.type)+(n.type==="model"?(n.tests?" · "+n.tests+" test"+(n.tests>1?"s":""):" · no tests"):"")+"</text></g>";
    });
    s+="</svg>";svg=s;el("mfGraph").innerHTML=s;
  }
  function report(){
    var sum=summary(g),out=[];
    out.push("DBT MANIFEST LINEAGE — "+(g.meta.project_name||"project")+(g.meta.dbt_version?" · dbt "+g.meta.dbt_version:"")+(g.meta.adapter_type?" · "+g.meta.adapter_type:"")+(g.meta.generated_at?" · generated "+g.meta.generated_at:""));
    out.push(g.graph.length.toLocaleString()+" graph nodes ("+Object.keys(sum.byType).sort().map(function(t){return sum.byType[t]+" "+t+(sum.byType[t]>1?"s":"");}).join(", ")+") · packages: "+Object.keys(sum.byPkg).sort().map(function(p){return p+" ("+sum.byPkg[p]+")";}).join(", ")+" · "+g.testCount+" tests, "+g.unitTestCount+" unit tests · test coverage: "+sum.tested+" of "+sum.models+" models ("+(sum.models?Math.round(sum.tested/sum.models*100):0)+"%).");
    if(g.disabled.length)out.push("Disabled (not in graph): "+g.disabled.length+" — "+g.disabled.slice(0,20).join(", ")+(g.disabled.length>20?" and "+(g.disabled.length-20)+" more":"")+".");
    var orderNames=g.order.map(disp);
    out.push("",g.cycles.length?"BUILD ORDER (⚠ cycle present — NOT a safe run sequence)":"BUILD ORDER (safe dbt run sequence)",
      "  "+orderNames.slice(0,300).join(" → ")+(orderNames.length>300?" → … ("+(orderNames.length-300)+" more; use a selection or JSON export for the full order)":""));
    out.push("","PER-NODE LINEAGE");
    var cap=500;
    g.order.concat(g.inCycle).slice(0,cap).forEach(function(u){var n=g.nodes.get(u);
      out.push("  "+n.display+" ["+n.type+(n.pkg?" · "+n.pkg:"")+"] ← "+(n.deps.length?n.deps.map(disp).join(", "):"(root)")
        +(n.columns.length?" · columns: "+n.columns.slice(0,30).join(", ")+(n.columns.length>30?", …":""):"")
        +(n.type==="model"?" · tests: "+n.tests:"")+(n.tags.length?" · tags: "+n.tags.join(","):""));
    });
    if(g.graph.length>cap)out.push("  … "+(g.graph.length-cap)+" more nodes not printed (report cap) — search/select above or export JSON.");
    out.push("","COLUMN LINEAGE (best-effort static read of compiled_code; output ← upstream table.column)");
    var noCompiled=[],starModels=[],shown=0;
    g.order.forEach(function(u){var n=g.nodes.get(u);if(n.type!=="model")return;
      var cl=columnLineage(g,u);
      if(cl.status==="no-compiled"){noCompiled.push(n.display);return;}
      if(cl.status==="star"&&!Object.keys(cl.cols).length){starModels.push(n.display);return;}
      if(!Object.keys(cl.cols).length)return;
      if(shown>=200)return;shown++;
      out.push("  "+n.display+":");
      Object.keys(cl.cols).forEach(function(c){out.push("    "+c+"  ←  "+cl.cols[c].join(", "));});
      if(cl.star)out.push("    + SELECT * present: star-expanded columns not claimed (needs catalog.json).");
    });
    if(starModels.length)out.push("  SELECT * models (no column mapping claimed): "+starModels.slice(0,30).join(", ")+(starModels.length>30?" and "+(starModels.length-30)+" more":"")+".");
    if(noCompiled.length)out.push("  No compiled_code for "+noCompiled.length+" model(s): "+noCompiled.slice(0,20).join(", ")+(noCompiled.length>20?" and "+(noCompiled.length-20)+" more":"")+" — run dbt compile; nothing is guessed.");
    var radii=blastRadii(g);
    var fanout=g.graph.slice().sort(function(a,b){return radii.get(b.uid)-radii.get(a.uid);}).slice(0,8);
    out.push("","MOST RELIED-ON (largest downstream blast radius)");
    fanout.forEach(function(n){out.push("  "+n.display+": "+radii.get(n.uid)+" downstream node(s)");});
    out.push("","FINDINGS");
    var found=false;
    g.cycles.forEach(function(c){found=true;out.push("  • ⚠ Dependency cycle: "+c.map(disp).join(" → ")+" — dbt forbids cycles; this manifest is stale or hand-edited.");});
    g.selfDeps.forEach(function(u){found=true;out.push("  • "+disp(u)+" depends on itself ("+u+") — stale or hand-edited manifest.");});
    g.missing.slice(0,20).forEach(function(x){found=true;out.push("  • "+disp(x.from)+" depends on "+x.dep+", which is not in this manifest (deleted model, missing package, or stale manifest) — edge not drawn.");});
    if(g.missing.length>20)out.push("  • … and "+(g.missing.length-20)+" more missing dependencies.");
    if(g.mapDiffs.length){found=true;out.push("  • parent_map/child_map disagree with depends_on on "+g.mapDiffs.length+" edge(s) (depends_on used): "+g.mapDiffs.slice(0,10).join("; ")+(g.mapDiffs.length>10?"; …":"")+". Regenerate the manifest.");}
    var orphans=g.graph.filter(function(n){return n.type==="model"&&!n.deps.length;});
    if(orphans.length){found=true;out.push("  • Models with no upstream: "+orphans.slice(0,30).map(function(n){return n.display;}).join(", ")+(orphans.length>30?" and "+(orphans.length-30)+" more":"")+" — missing ref()/source(), or reading a table dbt does not know.");}
    var untested=g.graph.filter(function(n){return n.type==="model"&&!n.tests;});
    if(untested.length){found=true;out.push("  • Models with no tests ("+untested.length+"): "+untested.slice(0,30).map(function(n){return n.display;}).join(", ")+(untested.length>30?" and "+(untested.length-30)+" more":"")+".");}
    var leaves=g.graph.filter(function(n){return n.type==="model"&&!n.children.some(function(c){return GRAPH_TYPES[g.nodes.get(c).type];});});
    if(leaves.length){found=true;out.push("  • Leaf models nothing consumes ("+leaves.length+"): "+leaves.slice(0,30).map(function(n){return n.display;}).join(", ")+(leaves.length>30?" and "+(leaves.length-30)+" more":"")+" — retirement candidates, or BI dependency lives outside dbt (add an exposure).");}
    var collisions=[...g.byShort.entries()].filter(function(e){return e[1].length>1;});
    collisions.forEach(function(e){found=true;out.push("  • Name '"+e[0]+"' exists in multiple packages ("+e[1].join(", ")+") — kept as distinct nodes above; qualify selections as package."+e[0]+".");});
    if(!found)out.push("  • No orphans, cycles, missing deps or map disagreements; every model carries a test.");
    out.push("","Static limits: the manifest is what dbt compiled at its last run — a stale manifest draws a stale graph. Column lineage is a best-effort static read of compiled_code; SELECT * cannot be expanded without catalog.json and unqualified columns stay unattributed.");
    return out.join("\n");
  }
  function build(){
    try{g=parseManifestText(el("mfIn").value);}
    catch(e){msg(e.message,false);return;}
    lastSelection=null;
    renderGraph(null);
    var sel=el("mfImpact");
    sel.innerHTML=g.graph.slice().sort(function(a,b){return a.display.localeCompare(b.display);})
      .map(function(n){return '<option value="'+esc(n.uid)+'">'+esc(n.display)+" ("+esc(n.type)+")</option>";}).join("");
    el("mfOut").value=report();
    msg("Parsed "+g.graph.length.toLocaleString()+" graph nodes — graph drawn above. Try a selection: +model, model+, tag:daily, @model.",true);
  }
  function needGraph(){if(!g){build();}return !!g;}
  el("mfRun").addEventListener("click",build);
  el("mfSample").addEventListener("click",function(){el("mfIn").value=JSON.stringify(SAMPLE,null,2);build();});
  el("mfSvg").addEventListener("click",function(){
    if(!svg){msg("Draw the lineage first (selections over 400 nodes are not drawn).",false);return;}
    dl("dbt-lineage.svg",svg,"image/svg+xml");});
  el("mfCsv").addEventListener("click",function(){
    if(!needGraph())return;
    var lines=["upstream_unique_id,upstream,downstream_unique_id,downstream,downstream_type"];
    g.graph.forEach(function(n){n.deps.forEach(function(d){
      if(lastSelection&&!(lastSelection.has(d)&&lastSelection.has(n.uid)))return;
      lines.push([csvEsc(d),csvEsc(disp(d)),csvEsc(n.uid),csvEsc(n.display),n.type].join(","));});});
    dl("dbt-lineage-edges.csv",lines.join("\n"),"text/csv");});
  el("mfMermaid").addEventListener("click",function(){if(!needGraph())return;dl("dbt-lineage.mmd",exportMermaid(g,lastSelection));});
  el("mfDot").addEventListener("click",function(){if(!needGraph())return;dl("dbt-lineage.dot",exportDot(g,lastSelection));});
  el("mfJson").addEventListener("click",function(){if(!needGraph())return;dl("dbt-lineage.json",exportJson(g,lastSelection),"application/json");});
  el("mfImpactBtn").addEventListener("click",function(){
    if(!needGraph())return;
    var uid=el("mfImpact").value;if(!uid)return;
    var imp=impact(g,uid),down=[...imp.down];
    var rep=["IMPACT: "+disp(uid)+" ("+uid+") changes or breaks",
      "Downstream (direct + transitive): "+down.length+" node(s)"+(down.length?" — "+down.slice(0,100).map(disp).join(", ")+(down.length>100?" and "+(down.length-100)+" more":""):""),
      "By type: "+(Object.keys(imp.byType).sort().map(function(t){return imp.byType[t]+" "+t;}).join(", ")||"none"),
      imp.exposures.length?"Exposures affected: "+imp.exposures.map(disp).join(", ")+".":"No exposure claims it or its downstream.",
      imp.metrics.length?"Metrics affected: "+imp.metrics.map(disp).join(", ")+".":"No metric claims it or its downstream.",
      "Tests that would run/fail downstream: "+imp.testsHit,
      "Blast radius: "+down.length+" of "+g.graph.length+" graph nodes.",
      "Equivalent dbt selection: "+disp(uid)+"+   ·   rebuild set: dbt build --select "+disp(uid)+"+"].join("\n");
    el("mfOut").value=rep+"\n\n———\n"+el("mfOut").value;
    msg("Impact for "+disp(uid)+": "+down.length+" downstream node(s).",true);
  });
  el("mfSelectBtn").addEventListener("click",function(){
    if(!needGraph())return;
    var expr=el("mfSelect").value;
    try{lastSelection=select(g,expr);}
    catch(e){msg(e.message,false);return;}
    renderGraph(lastSelection);
    var names=g.order.concat(g.inCycle).filter(function(u){return lastSelection.has(u);});
    var rep=["SELECTION: "+expr+"  →  "+lastSelection.size+" node(s)",
      "Build order: "+names.slice(0,200).map(disp).join(" → ")+(names.length>200?" → … ("+(names.length-200)+" more)":""),
      "Exports (CSV/Mermaid/DOT/JSON) now cover this selection; clear by re-running Draw lineage."].join("\n");
    el("mfOut").value=rep+"\n\n———\n"+el("mfOut").value;
    msg("Selection '"+expr+"' matched "+lastSelection.size+" node(s).",true);
  });
  el("mfSearch").addEventListener("input",function(){
    if(!g)return;
    var q=el("mfSearch").value.trim().toLowerCase();if(!q)return;
    var hits=g.graph.filter(function(n){return n.display.toLowerCase().indexOf(q)>=0||n.uid.toLowerCase().indexOf(q)>=0;});
    if(hits.length===1){el("mfImpact").value=hits[0].uid;msg("Found "+hits[0].display+" ("+hits[0].uid+") — impact target set.",true);}
    else msg(hits.length?hits.length+" matches: "+hits.slice(0,12).map(function(n){return n.display;}).join(", ")+(hits.length>12?", …":""):"No node matches '"+q+"'.",!!hits.length);
  });
  el("mfFile").addEventListener("change",function(){
    var f=this.files&&this.files[0];if(!f)return;
    f.text().then(function(t){el("mfIn").value=t;build();}).catch(function(e){msg("Could not read that file: "+e.message,false);});
  });
  var wrap=el("mfIn");
  wrap.addEventListener("dragover",function(e){e.preventDefault();});
  wrap.addEventListener("drop",function(e){e.preventDefault();
    var f=e.dataTransfer&&e.dataTransfer.files&&e.dataTransfer.files[0];
    if(f)f.text().then(function(t){el("mfIn").value=t;build();});});
}
if(typeof window!=="undefined"){window.__widgetInit=window.__widgetInit||{};window.__widgetInit["dbtmanifest-acc"]=init;}
})();

__lazyFill("dbt-manifest-lineage",{id:"dbt-manifest-lineage",cat:"Data Engineering",name:"dbt Manifest Lineage (from manifest.json)",desc:"Drop a dbt manifest.json — the file dbt writes to target/manifest.json on every run — and get the lineage a live catalog would draw, without connecting to one: the drawn model graph (download as SVG), the safe build order, per-model upstream and downstream, test coverage per model, orphan and most-relied-on models, an impact analysis for any model, and column lineage read from each model's compiled_code (output column ← upstream table.column; SELECT * and missing compiled_code are stated, not faked). Parsed entirely in this tab from the manifest you provide; no dbt run, no warehouse, no catalog.",noInput:true,hideTextUI:true,widget:"dbtmanifest-acc",
 extras:'<label class="f" for="mfFile">manifest.json file — or paste its contents below</label><input type="file" id="mfFile" accept=".json,application/json">'
 +'<label class="f" for="mfIn">manifest.json contents</label><textarea id="mfIn" spellcheck="false" style="min-height:130px" placeholder="Paste the manifest JSON here, or pick the file above."></textarea>'
 +'<div class="actions"><button type="button" class="act" id="mfRun">Draw lineage</button><button type="button" class="act2" id="mfSample">Load sample manifest</button><button type="button" class="act2" id="mfSvg">Download SVG</button><button type="button" class="act2" id="mfCsv">Download edges (CSV)</button><button type="button" class="act2" id="mfMermaid">Mermaid</button><button type="button" class="act2" id="mfDot">DOT</button><button type="button" class="act2" id="mfJson">JSON</button></div>'
 +'<p class="msg" id="mfMsg">The manifest is parsed locally — no catalog or warehouse is contacted.</p>'
 +'<div class="wbox" id="mfGraph" style="overflow:auto;max-height:520px"></div>'
 +'<div class="sf-row"><div style="flex:1;min-width:220px"><label class="f" for="mfSearch">Search nodes</label><input type="text" id="mfSearch" placeholder="fct_orders, raw.orders, model.analytics.…"></div>'
 +'<div style="flex:2;min-width:260px"><label class="f" for="mfSelect">dbt selection (+model, model+, model+2, @model, tag:daily, source:raw, path:models/marts)</label><input type="text" id="mfSelect" placeholder="+fct_orders  ·  tag:daily  ·  @mart_customer_value"></div>'
 +'<div><label class="f">&nbsp;</label><button type="button" class="act2" id="mfSelectBtn">Select</button></div></div>'
 +'<div class="sf-row"><div style="flex:1;min-width:220px"><label class="f" for="mfImpact">Impact: if this model changes or breaks, what is downstream?</label><select id="mfImpact"></select></div><div><label class="f">&nbsp;</label><button type="button" class="act2" id="mfImpactBtn">Analyse impact</button></div></div>'
 +'<label class="f" for="mfOut">Lineage report</label><textarea id="mfOut" class="out" readonly spellcheck="false" style="min-height:220px" placeholder="Build order, per-model lineage, test coverage and impact analysis land here."></textarea>'});
