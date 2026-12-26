/* Stackpile tool: sql-lineage (Data Engineering). Loaded on demand by assets/js/tool-lazy.js.
   Accelerator rebuild 22 Dec 2026: self-contained parser (MERGE/UPDATE/DELETE targets,
   comma joins, quoted/schema-qualified names, dbt ref/source incl. package+versioned,
   column lineage through CTEs/subqueries, cycle/orphan warnings, Mermaid + DOT export).
   The widget init below overrides the legacy initLineage in app-02.js when this file loads. */
"use strict";
(function(){
var IDENT='(?:"[^"]+"|`[^`]+`|\\[[^\\]]+\\]|[A-Za-z_][\\w$]*)';
var QNAME=IDENT+'(?:\\s*\\.\\s*'+IDENT+')*';
var CLAUSE_END=/^(where|group|order|having|limit|qualify|window|union|intersect|except|when|returning|fetch|offset|pivot|unpivot)$/i;
var NOT_TABLE=/^(select|values|unnest|lateral|json_table|table|pivot|unpivot|rows|only)$/i;
var NOT_ALIAS=/^(on|where|group|order|left|right|inner|outer|full|cross|join|union|intersect|except|having|limit|qualify|window|using|when|set|values|returning|fetch|offset|and|or|as|natural|semi|anti|asof|connect|start)$/i;

function unquotePart(p){p=p.trim();if(/^".*"$/.test(p))return p.slice(1,-1).replace(/""/g,'"');
  if(/^`.*`$/.test(p))return p.slice(1,-1);if(/^\[.*\]$/.test(p))return p.slice(1,-1);return p;}
function splitQName(q){var parts=[],cur="",qch=null;
  for(var i=0;i<q.length;i++){var c=q[i];
    if(qch){cur+=c;if(c===qch)qch=null;}
    else if(c==='"'||c==='`'){qch=c;cur+=c;}
    else if(c==='['){qch=']';cur+=c;}
    else if(c==='.'){parts.push(cur);cur="";}
    else cur+=c;}
  if(cur.trim())parts.push(cur);
  return parts.map(unquotePart).filter(Boolean);}

/* Mask strings/comments/jinja in one scan so ref() inside a comment or string
   literal can never invent an edge, while real ref()/source() become placeholder
   identifiers carrying their true node name. */
function maskSql(sql,refs){
  var s=String(sql||""),out="",i=0;
  while(i<s.length){
    var two=s.substr(i,2);
    if(two==="--"){var e=s.indexOf("\n",i);if(e<0)e=s.length;out+=" ";i=e;continue;}
    if(two==="/*"){var e2=s.indexOf("*/",i+2);out+=" ";i=e2<0?s.length:e2+2;continue;}
    if(s[i]==="'"){i++;while(i<s.length){if(s[i]==="'"){if(s[i+1]==="'"){i+=2;continue;}i++;break;}i++;}out+="''";continue;}
    if(two==="$$"){var e3=s.indexOf("$$",i+2);out+="''";i=e3<0?s.length:e3+2;continue;}
    if(two==="{{"||two==="{%"){
      var close=two==="{{"?"}}":"%}",e4=s.indexOf(close,i+2);
      var body=e4<0?s.slice(i+2):s.slice(i+2,e4);
      var node=null;
      var rm=/^\s*ref\s*\(\s*(['"])([^'"]+)\1\s*(?:,\s*(['"])([^'"]+)\3)?\s*(?:,\s*(?:version|v)\s*=\s*(\d+))?\s*\)/.exec(body);
      var sm=/^\s*source\s*\(\s*(['"])([^'"]+)\1\s*,\s*(['"])([^'"]+)\3\s*\)/.exec(body);
      if(rm){node=rm[4]?{key:(rm[2]+"."+rm[4]).toLowerCase(),display:rm[2]+"."+rm[4],kind:"model"}
                     :{key:rm[2].toLowerCase(),display:rm[2],kind:"model"};
        if(rm[5])node.version=rm[5];}
      else if(sm)node={key:(sm[2]+"."+sm[4]).toLowerCase(),display:sm[2]+"."+sm[4],kind:"source"};
      if(node){var ph="__sp_ref_"+refs.length+"__";refs.push(node);out+=" "+ph+" ";}
      else out+=" ";
      i=e4<0?s.length:e4+2;continue;}
    out+=s[i];i++;
  }
  return out;
}
function splitStatements(s){var parts=[],cur="",depth=0;
  for(var i=0;i<s.length;i++){var c=s[i];
    if(c==="(")depth++;else if(c===")")depth=Math.max(0,depth-1);
    if(c===";"&&depth===0){parts.push(cur);cur="";}else cur+=c;}
  if(cur.trim())parts.push(cur);
  return parts.map(function(x){return x.trim();}).filter(Boolean);}
function splitTop(s,sep){var parts=[],cur="",depth=0,qch=null;
  for(var i=0;i<s.length;i++){var c=s[i];
    if(qch){cur+=c;if(c===qch)qch=null;continue;}
    if(c==='"'||c==='`'){qch=c;cur+=c;continue;}
    if(c==="(")depth++;else if(c===")")depth--;
    if(c===sep&&depth===0){parts.push(cur);cur="";}else cur+=c;}
  if(cur.trim())parts.push(cur);return parts;}
function depthAt(s,idx){var d=0;for(var i=0;i<idx;i++){if(s[i]==="(")d++;else if(s[i]===")")d--;}return d;}

function parseLineage(sql){
  var refs=[],masked=maskSql(sql,refs);
  var stmts=splitStatements(masked);
  var tables={},order=[],warnings=[];
  function node(key,display,kind){
    if(!tables[key]){tables[key]={key:key,display:display||key,kind:kind||"table",up:{},cols:{},star:false,produced:false};order.push(key);}
    if(kind&&tables[key].kind==="table")tables[key].kind=kind;
    return tables[key];}
  function nameOf(raw){
    raw=raw.trim();
    var pm=/^__sp_ref_(\d+)__$/.exec(raw);
    if(pm){var r=refs[+pm[1]];return{key:r.key,display:r.display,kind:r.kind};}
    var parts=splitQName(raw);
    if(!parts.length)return null;
    return{key:parts.join(".").toLowerCase(),
      display:parts.map(function(p){return /[\s-]/.test(p)?'"'+p+'"':p;}).join("."),kind:"table"};}
  var stmtInfos=[];
  stmts.forEach(function(st){
    /* CTE / subquery-alias names: name [(cols)] AS ( SELECT|WITH|VALUES ... */
    var ctes={},cm,cre=new RegExp("("+IDENT+")\\s*(?:\\([^)]*\\))?\\s+as\\s*\\(\\s*(?:select|with|values)\\b","gi");
    while((cm=cre.exec(st))!==null)ctes[unquotePart(cm[1]).toLowerCase()]=1;
    var target=null,insertCols=null,kind=null,m;
    m=new RegExp("create\\s+(?:or\\s+replace\\s+)?(?:temp\\s+|temporary\\s+|unlogged\\s+|global\\s+temp\\s+)?(?:table|view|materialized\\s+view)\\s+(?:if\\s+not\\s+exists\\s+)?("+QNAME+")","i").exec(st);
    if(m){target=nameOf(m[1]);kind=/temp/i.test(m[0])?"temp":"table";}
    if(!target){m=new RegExp("insert\\s+into\\s+("+QNAME+")\\s*(?:\\(([^)]*)\\))?","i").exec(st);
      if(m){target=nameOf(m[1]);kind="table";
        if(m[2]&&!/select/i.test(m[2]))insertCols=m[2].split(",").map(function(x){return unquotePart(x.trim());}).filter(Boolean);}}
    if(!target){m=new RegExp("merge\\s+into\\s+("+QNAME+")","i").exec(st);
      if(m){target=nameOf(m[1]);kind="table";}}
    if(!target){m=new RegExp("^\\s*(?:with[\\s\\S]*?\\)\\s*)?update\\s+(?:only\\s+)?("+QNAME+")","i").exec(st);
      if(m){target=nameOf(m[1]);kind="table";}}
    if(!target){m=new RegExp("delete\\s+(?:from\\s+)?("+QNAME+")","i").exec(st);
      if(m){target=nameOf(m[1]);kind="table";}}
    var isDelete=/^\s*(?:with[\s\S]*?\)\s*)?delete\b/i.test(st);
    if(!target&&/^\s*\(?\s*(with|select)\b/i.test(st)){target={key:"(this model)",display:"(this model)",kind:"model"};kind="model";}
    if(!target){if(/\b(select|insert|merge|update|delete|create)\b/i.test(st))
      warnings.push("Statement not recognised as lineage-bearing, skipped: "+st.replace(/\s+/g," ").slice(0,90)+"…");
      return;}
    var tn=node(target.key,target.display,kind);tn.produced=true;
    var alias={},sources={};
    function regSource(raw,aliasName){
      var nm=nameOf(raw);if(!nm)return null;
      if(ctes[nm.key]||ctes[nm.key.split(".").pop()])return null;
      node(nm.key,nm.display,nm.kind);
      sources[nm.key]=1;tn.up[nm.key]=1;
      if(aliasName)alias[aliasName.toLowerCase()]=nm.key;
      var last=nm.key.split(".").pop();
      if(!alias[last])alias[last]=nm.key;
      alias[nm.key]=nm.key;
      return nm.key;}
    /* FROM/JOIN/USING table refs + comma joins inside FROM segments */
    var kwRe=/\b(from|join|using)\b/gi,km,firstFromSkipped=false;
    while((km=kwRe.exec(st))!==null){
      var kw=km[1].toLowerCase(),pos=km.index+km[0].length;
      if(isDelete&&kw==="from"&&!firstFromSkipped){firstFromSkipped=true;continue;}
      var rest=st.slice(pos);
      var lead=/^\s+(?:lateral\s+)?/i.exec(rest);if(lead)rest=rest.slice(lead[0].length);
      if(rest[0]==="(")continue; /* subquery: inner FROM/JOIN caught by this scan */
      var tm=new RegExp("^("+QNAME+")").exec(rest);
      if(!tm)continue;
      var rawName=tm[1];
      if(NOT_TABLE.test(unquotePart(rawName)))continue;
      var after=rest.slice(rawName.length);
      if(/^\s*\(/.test(after)&&!/^__sp_ref_/.test(rawName))continue; /* table function */
      if(kw==="using"&&!/merge|delete/i.test(st.slice(0,km.index)))continue; /* JOIN..USING(cols) handled: paren case above */
      var am=/^\s+(?:as\s+)?([A-Za-z_][\w$]*)/i.exec(after);
      var aliasName=am&&!NOT_ALIAS.test(am[1])?am[1]:null;
      regSource(rawName,aliasName);
      if(kw==="from"){
        /* comma joins: scan this FROM segment at its own paren depth */
        var segDepth=depthAt(st,pos),i=pos,segEnd=st.length;
        while(i<st.length){var c=st[i];
          if(c===")"){segEnd=i;break;}
          if(c==="("){var d=1;i++;while(i<st.length&&d>0){if(st[i]==="(")d++;else if(st[i]===")")d--;i++;}continue;}
          var wm=/^[A-Za-z_][\w$]*/.exec(st.slice(i));
          if(wm){if(CLAUSE_END.test(wm[0])||/^join$/i.test(wm[0])){segEnd=i;break;}i+=wm[0].length;continue;}
          i++;}
        var seg=st.slice(pos,segEnd);
        splitTop(seg,",").slice(1).forEach(function(part){
          var p=part.trim().replace(/^lateral\s+/i,"");
          if(!p||p[0]==="(")return;
          var pm2=new RegExp("^("+QNAME+")").exec(p);
          if(!pm2||NOT_TABLE.test(unquotePart(pm2[1])))return;
          var aft=p.slice(pm2[1].length);
          if(/^\s*\(/.test(aft))return;
          var am2=/^\s+(?:as\s+)?([A-Za-z_][\w$]*)/i.exec(aft);
          regSource(pm2[1],am2&&!NOT_ALIAS.test(am2[1])?am2[1]:null);});
      }
    }
    if(tn.up[target.key])warnings.push("Self-reference: "+tn.display+" reads its own output (incremental/self-join pattern) — edge kept, excluded from execution order.");
    stmtInfos.push({st:st,target:target,tn:tn,alias:alias,ctes:ctes,insertCols:insertCols,sources:Object.keys(sources)});
  });
  /* ---- column lineage (best-effort, labelled in report) ---- */
  stmtInfos.forEach(function(info){
    var st=info.st,tn=info.tn;
    /* scope output maps for CTEs: name -> {outCol:[{table,col}]} */
    var scopeMaps={};
    function resolveRef(aliasName,col,depth){
      var a=aliasName.toLowerCase();
      if(scopeMaps[a]&&depth<8){
        var hit=scopeMaps[a][col.toLowerCase()];
        if(hit)return hit;
        return[{table:null,col:col}];}
      var key=info.alias[a];
      if(key)return[{table:tables[key].display,col:col}];
      return[{table:null,col:col}];}
    function parseSelectList(listText,depth,localSrc){
      var out={};
      splitTop(listText,",").forEach(function(item,ix){
        var it=item.trim();if(!it)return;
        it=it.replace(/^distinct\s+/i,"").replace(/^all\s+/i,"");
        if(it==="*"||new RegExp("^"+QNAME+"\\.\\*$").test(it)){tn.star=true;return;}
        var targetCol=null,expr=it;
        var asM=new RegExp("\\bas\\s+("+IDENT+")\\s*$","i").exec(it);
        if(asM){targetCol=unquotePart(asM[1]);expr=it.slice(0,asM.index);}
        else{var bare=new RegExp("^("+QNAME+")$").exec(it);
          if(bare)targetCol=splitQName(bare[1]).pop();
          else{var tail=new RegExp("^([\\s\\S]*\\S)\\s+("+IDENT+")$").exec(it);
            if(tail&&(/[.)]/.test(tail[1])||/^case\b/i.test(tail[1])||/\s/.test(tail[1]))&&!/^(end|else|then)$/i.test(tail[2])){targetCol=unquotePart(tail[2]);expr=tail[1];}}}
        if(!targetCol)targetCol="(expression "+(ix+1)+")";
        var srcs=[],qm,qre=new RegExp("("+IDENT+")\\s*\\.\\s*("+IDENT+")","g");
        while((qm=qre.exec(expr))!==null){
          var a=unquotePart(qm[1]),c=unquotePart(qm[2]);
          if(/^\d+$/.test(a))continue;
          resolveRef(a,c,depth||0).forEach(function(r){srcs.push(r);});}
        if(!srcs.length){
          var bareCol=new RegExp("^("+IDENT+")$").exec(expr.trim());
          var srcKeys=localSrc&&localSrc.length?localSrc:info.sources;
          if(bareCol&&srcKeys.length===1)srcs.push({table:tables[srcKeys[0]].display,col:unquotePart(bareCol[1])});
          else if(bareCol&&srcKeys.length>1)srcs.push({table:null,col:unquotePart(bareCol[1])});
          else if(srcKeys.length===1){
            var idre=/([A-Za-z_][\w$]*)(\s*\()?/g,idm;
            while((idm=idre.exec(expr))!==null){
              if(idm[2])continue;
              if(/^(case|when|then|else|end|and|or|not|null|true|false|distinct|as|cast|interval|over|partition|rows|range|preceding|following|current|row)$/i.test(idm[1]))continue;
              srcs.push({table:tables[srcKeys[0]].display,col:idm[1]});break;}}}
        if(!srcs.length&&targetCol.indexOf("(expression")!==0)
          srcs.push({table:null,col:"(expression: "+expr.trim().slice(0,40)+")"});
        if(srcs.length){
          var k=targetCol.toLowerCase();
          if(!out[k])out[k]={col:targetCol,srcs:srcs};
          else srcs.forEach(function(r){ /* UNION branch merge */
            if(!out[k].srcs.some(function(x){return x.table===r.table&&x.col===r.col;}))out[k].srcs.push(r);});}
      });
      return out;}
    /* collect SELECT lists with depth + enclosing CTE name */
    var selects=[],sm2,sre=/\bselect\b/gi;
    while((sm2=sre.exec(st))!==null){
      var start=sm2.index+sm2[0].length,d0=depthAt(st,sm2.index),i=start,end=st.length;
      while(i<st.length){var c=st[i];
        if(c==="("){var d=1;i++;while(i<st.length&&d>0){if(st[i]==="(")d++;else if(st[i]===")")d--;i++;}continue;}
        if(c===")"){end=i;break;}
        var wm=/^[A-Za-z_][\w$]*/.exec(st.slice(i));
        if(wm){if(/^(from|union|intersect|except)$/i.test(wm[0])){end=i;break;}i+=wm[0].length;continue;}
        i++;}
      selects.push({list:st.slice(start,end),depth:d0,index:sm2.index,listEnd:end});}
    function localSources(sel){
      var seg=st.slice(sel.listEnd),keys=[],seenK={};
      var kw=/\b(from|join|union|intersect|except)\b/gi,m3;
      while((m3=kw.exec(seg))!==null){
        var abs=sel.listEnd+m3.index;
        if(/^(union|intersect|except)$/i.test(m3[1])&&depthAt(st,abs)<=sel.depth)break;
        if(depthAt(st,abs)<sel.depth)break;
        if(/^(union|intersect|except)$/i.test(m3[1]))continue;
        var rest=seg.slice(m3.index+m3[0].length).replace(/^\s+(?:lateral\s+)?/i,"");
        if(rest[0]==="(")continue;
        var tm2=new RegExp("^("+QNAME+")").exec(rest);
        if(!tm2)continue;
        var nm3=nameOf(tm2[1]);
        if(!nm3||info.ctes[nm3.key]||info.ctes[nm3.key.split(".").pop()])continue;
        if(!seenK[nm3.key]){seenK[nm3.key]=1;keys.push(nm3.key);}}
      return keys;}
    /* CTE scope maps first (inner selects in textual order) */
    var cteRe=new RegExp("("+IDENT+")\\s*(?:\\(([^)]*)\\))?\\s+as\\s*\\(\\s*(select|with)\\b","gi"),cm2;
    while((cm2=cteRe.exec(st))!==null){
      var cname=unquotePart(cm2[1]).toLowerCase();
      var inner=selects.filter(function(x){return x.index>cm2.index;})[0];
      if(inner){var parsed=parseSelectList(inner.list,1,localSources(inner)),map={};
        Object.keys(parsed).forEach(function(k){map[k]=parsed[k].srcs;});
        scopeMaps[cname]=map;}}
    /* subquery alias scope maps: (SELECT ...) alias */
    var sqRe=/\(\s*select\b/gi,sqm;
    while((sqm=sqRe.exec(st))!==null){
      var d=1,j=sqm.index+1;
      while(j<st.length&&d>0){if(st[j]==="(")d++;else if(st[j]===")")d--;j++;}
      var am3=/^\s+(?:as\s+)?([A-Za-z_][\w$]*)/i.exec(st.slice(j));
      if(am3&&!NOT_ALIAS.test(am3[1])){
        var inner2=selects.filter(function(x){return x.index>sqm.index;})[0];
        if(inner2){var p2=parseSelectList(inner2.list,1,localSources(inner2)),map2={};
          Object.keys(p2).forEach(function(k){map2[k]=p2[k].srcs;});
          scopeMaps[am3[1].toLowerCase()]=map2;}}}
    if(selects.length&&!/^\s*(?:with[\s\S]*?\)\s*)?(update|delete)\b/i.test(st)){
      var minDepth=Math.min.apply(null,selects.map(function(x){return x.depth;}));
      var outer=selects.filter(function(x){return x.depth===minDepth;});
      var merged={};
      outer.forEach(function(sel,branch){
        var parsed=parseSelectList(sel.list,0,localSources(sel));
        Object.keys(parsed).forEach(function(k){
          if(!merged[k])merged[k]=parsed[k];
          else parsed[k].srcs.forEach(function(r){
            if(!merged[k].srcs.some(function(x){return x.table===r.table&&x.col===r.col;}))merged[k].srcs.push(r);});});});
      var keys=Object.keys(merged);
      keys.forEach(function(k,ix){
        var colName=(info.insertCols&&info.insertCols[ix])?info.insertCols[ix]:merged[k].col;
        tn.cols[colName]=merged[k].srcs;});
    }
    /* MERGE / UPDATE assignments */
    var setSegs=[],segM,setSegRe=/\bset\b([\s\S]*?)(?=\bwhen\b|\bwhere\b|\bfrom\b|$)/gi;
    while((segM=setSegRe.exec(st))!==null)setSegs.push(segM[1]);
    var setText=setSegs.join(" , ");
    var setRe=new RegExp("(?:^|[,\\s])("+QNAME+")\\s*=\\s*([^,]+?)(?=,\\s*"+QNAME+"\\s*=|$)","gi"),stm;
    if(/\b(merge|update)\b/i.test(st)){
      while((stm=setRe.exec(setText))!==null){
        var lhs=splitQName(stm[1]).pop(),rhs=stm[2];
        if(/^(on|when)$/i.test(lhs))continue;
        var srcs2=[],qm2,qre2=new RegExp("("+IDENT+")\\s*\\.\\s*("+IDENT+")","g");
        while((qm2=qre2.exec(rhs))!==null)
          resolveRef(unquotePart(qm2[1]),unquotePart(qm2[2]),0).forEach(function(r){srcs2.push(r);});
        if(srcs2.length&&!tn.cols[lhs])tn.cols[lhs]=srcs2;}
      var insM=/insert\s*\(([^)]*)\)\s*values\s*\(([^)]*)\)/i.exec(st);
      if(insM){var icols=insM[1].split(",").map(function(x){return unquotePart(x.trim());});
        var ivals=splitTop(insM[2],",");
        icols.forEach(function(c,ix){var v=ivals[ix]||"";
          var qm3=new RegExp("("+IDENT+")\\s*\\.\\s*("+IDENT+")").exec(v);
          if(qm3&&!tn.cols[c])tn.cols[c]=resolveRef(unquotePart(qm3[1]),unquotePart(qm3[2]),0);});}
    }
  });
  return{tables:tables,order:order,warnings:warnings};
}
function graphReport(g){
  var tables=g.tables,names=g.order.slice();
  var edges=[];names.forEach(function(n){Object.keys(tables[n].up).forEach(function(u){edges.push([u,n]);});});
  edges.sort(function(a,b){return (a[0]+a[1])<(b[0]+b[1])?-1:1;});
  /* Kahn, self-edges excluded, cycle members named */
  var indeg={},down={};
  names.forEach(function(n){indeg[n]=0;down[n]=[];});
  edges.forEach(function(e){if(e[0]===e[1])return;indeg[e[1]]++;down[e[0]].push(e[1]);});
  var queue=names.filter(function(n){return indeg[n]===0;}).sort(),exec=[],seen={};
  while(queue.length){var n=queue.shift();exec.push(n);seen[n]=1;
    down[n].slice().sort().forEach(function(t){if(--indeg[t]===0)queue.push(t);});}
  var cyclic=names.filter(function(n){return !seen[n];});
  var orphans=names.filter(function(n){return !tables[n].produced;});
  var out=[];
  out.push("TABLE LINEAGE ("+names.length+" tables, "+edges.length+" edges)");
  if(edges.length)edges.forEach(function(e){out.push("  "+tables[e[0]].display+" → "+tables[e[1]].display);});
  else out.push("  (no edges — no statement read a source table)");
  out.push("","EXECUTION ORDER"+(cyclic.length?" (⚠ cycle present — NOT a safe build sequence)":" (safe build sequence)"));
  out.push("  "+(exec.length?exec.map(function(n){return tables[n].display;}).join(" → "):"(none)"));
  if(cyclic.length)out.push("","⚠ CYCLE: "+cyclic.map(function(n){return tables[n].display;}).join(", ")+
    " form (or depend on) a dependency loop — no execution order satisfies every edge.");
  if(orphans.length)out.push("","EXTERNAL / ORPHAN SOURCES (read but never produced here — verify they exist upstream):",
    "  "+orphans.map(function(n){return tables[n].display+(tables[n].kind==="source"?" (dbt source)":"");}).join(", "));
  out.push("","COLUMN LINEAGE (best-effort static attribution; target ← sources)");
  var anyCol=false;
  exec.concat(cyclic).forEach(function(n){
    var cols=tables[n].cols,cks=Object.keys(cols);
    if(tables[n].star)out.push("  "+tables[n].display+": SELECT * — columns unknown statically (itself a finding).");
    if(!cks.length)return;anyCol=true;
    out.push("  "+tables[n].display+":");
    cks.forEach(function(c){out.push("    "+c+"  ←  "+cols[c].map(function(s){return (s.table||"?")+"."+s.col;}).join(", "));});});
  if(!anyCol)out.push("  (no column mapping could be attributed)");
  var PII=/(email|phone|mobile|ssn|social_security|aadhaar|aadhar|\bpan\b|passport|credit_?card|card_?number|\bcvv\b|iban|bank_?account|salary|payroll|dob|birth|address|first_?name|last_?name|full_?name|customer_?name|patient)/i;
  var pii=[];
  names.forEach(function(n){Object.keys(tables[n].cols).forEach(function(c){
    if(PII.test(c)||tables[n].cols[c].some(function(s){return PII.test(s.col);}))pii.push(tables[n].display+"."+c);});});
  out.push("","PII TRACE (name-based): "+(pii.length?pii.join(", "):"no sensitive-looking column names mapped"));
  if(g.warnings.length)out.push("","Warnings:",g.warnings.map(function(w){return "  • "+w;}).join("\n"));
  var mid={};names.forEach(function(n,i){mid[n]="n"+i;});
  out.push("","MERMAID:","flowchart LR");
  names.forEach(function(n){out.push('  '+mid[n]+'["'+tables[n].display.replace(/"([^"]*)"/g,"$1").replace(/"/g,"'")+'"]');});
  edges.forEach(function(e){out.push("  "+mid[e[0]]+" --> "+mid[e[1]]);});
  out.push("","DOT:","digraph lineage {","  rankdir=LR;");
  function dotQ(d){return '"'+String(d).replace(/"([^"]*)"/g,"$1").replace(/\\/g,"\\\\").replace(/"/g,'\\"')+'"';}
  edges.forEach(function(e){out.push('  '+dotQ(tables[e[0]].display)+' -> '+dotQ(tables[e[1]].display)+';');});
  out.push("}");
  out.push("","Static limits: dynamic SQL and macros beyond ref/source are followed as far as the text allows; column lineage is best-effort (expressions, SELECT * and unqualified columns in multi-source queries may show ?).");
  return{report:out.join("\n"),exec:exec,cyclic:cyclic,edges:edges};
}
function runLineage(inp){
  var sql=inp;
  if(!sql||!String(sql).trim()){
    try{var el=document.getElementById("linIn");if(el)sql=el.value;}catch(e){}
  }
  if(!sql||!String(sql).trim())throw new Error("Paste pipeline SQL first — CREATE TABLE AS, INSERT INTO … SELECT, MERGE, UPDATE, DELETE or a dbt model SELECT.");
  var g=parseLineage(sql);
  if(!g.order.length)throw new Error("No lineage-bearing statements found. Paste CREATE TABLE/VIEW AS, INSERT INTO … SELECT, MERGE INTO … USING, UPDATE … FROM, DELETE … USING, or a bare dbt model SELECT with ref()/source().");
  return graphReport(g).report;
}
/* Widget: same ids as before (linIn/linRun/linGraph/linImpact/linImpactBtn/linOut/linMsg). */
function escHtml(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");}
function initLineageAcc(){
  var d={g:null};
  try{if(typeof WIDGET!=="undefined")WIDGET.data.lin=d;}catch(e){}
  function el(id){return document.getElementById(id);}
  function downstream(start){
    var down={};Object.keys(d.g.tables).forEach(function(t){
      Object.keys(d.g.tables[t].up).forEach(function(u){(down[u]=down[u]||[]).push(t);});});
    var seen={},queue=[start],out=[];
    for(var i=0;i<queue.length;i++)(down[queue[i]]||[]).forEach(function(t){
      if(!seen[t]){seen[t]=1;out.push(t);queue.push(t);}});
    return out;}
  function build(){
    var sql=el("linIn").value,g;
    try{g=parseLineage(sql);if(!g.order.length)throw new Error("No lineage-bearing statements found — paste CREATE TABLE AS, INSERT INTO … SELECT, MERGE, UPDATE, DELETE or a dbt model SELECT.");}
    catch(e){el("linMsg").textContent=e.message;el("linMsg").className="msg err";return;}
    d.g=g;
    var names=g.order,tables=g.tables,rep=graphReport(g);
    el("linMsg").textContent=names.length+" tables, "+rep.edges.length+" edges in the graph."+(rep.cyclic.length?" ⚠ cycle present.":"");
    el("linMsg").className="msg "+(rep.cyclic.length?"err":"ok");
    var depth={};names.forEach(function(n){depth[n]=0;});
    for(var iter=0;iter<=names.length;iter++){var changed=false;
      names.forEach(function(n){Object.keys(tables[n].up).forEach(function(u){
        if(u!==n&&depth[u]!==undefined&&depth[n]<=depth[u]){depth[n]=depth[u]+1;changed=true;}});});
      if(!changed)break;}
    var layers={};names.forEach(function(n){(layers[depth[n]]=layers[depth[n]]||[]).push(n);});
    var BW=200,BH=44,GX=80,GY=22,PAD=14,pos={},maxX=0,maxY=0;
    Object.keys(layers).forEach(function(dp){var x=PAD+(+dp)*(BW+GX),y=PAD;
      layers[dp].forEach(function(n){pos[n]={x:x,y:y};y+=BH+GY;});
      maxX=Math.max(maxX,x+BW);maxY=Math.max(maxY,y);});
    var s='<svg xmlns="http://www.w3.org/2000/svg" width="'+(maxX+PAD)+'" height="'+(maxY+PAD)+'" viewBox="0 0 '+(maxX+PAD)+" "+(maxY+PAD)+'" font-family="ui-monospace, Menlo, Consolas, monospace">';
    rep.edges.forEach(function(e){if(!pos[e[0]]||!pos[e[1]]||e[0]===e[1])return;
      var x1=pos[e[0]].x+BW,y1=pos[e[0]].y+BH/2,x2=pos[e[1]].x,y2=pos[e[1]].y+BH/2,mx=Math.max(26,(x2-x1)/2);
      s+='<path d="M'+x1+" "+y1+" C "+(x1+mx)+" "+y1+", "+(x2-mx)+" "+y2+", "+x2+" "+y2+'" fill="none" stroke="var(--teal,#0e7a5f)" stroke-width="2"/><path d="M'+x2+" "+y2+' l -9 -4.5 v 9 z" fill="var(--teal,#0e7a5f)"/>';});
    names.forEach(function(n){var p=pos[n],label=tables[n].display;
      s+='<g><rect x="'+(p.x+3)+'" y="'+(p.y+3)+'" width="'+BW+'" height="'+BH+'" rx="9" fill="var(--ink,#26190e)" opacity="0.85"/><rect x="'+p.x+'" y="'+p.y+'" width="'+BW+'" height="'+BH+'" rx="9" fill="var(--paper,#fffdf7)" stroke="var(--ink,#26190e)" stroke-width="2"/><text x="'+(p.x+10)+'" y="'+(p.y+27)+'" font-size="12.5" font-weight="700" fill="var(--ink,#26190e)">'+escHtml(label.length>26?label.slice(0,25)+"…":label)+"</text></g>";});
    s+="</svg>";
    el("linGraph").innerHTML=s;
    el("linImpact").innerHTML=names.map(function(n){return '<option value="'+escHtml(n)+'">'+escHtml(tables[n].display)+"</option>";}).join("");
    el("linOut").value=rep.report;
  }
  el("linRun").addEventListener("click",build);
  el("linImpactBtn").addEventListener("click",function(){
    if(!d.g){build();if(!d.g)return;}
    var start=el("linImpact").value,down=downstream(start),tables=d.g.tables;
    var colsDown={};
    down.forEach(function(n){Object.keys(tables[n].cols).forEach(function(c){
      tables[n].cols[c].forEach(function(sc){
        if(sc.table===tables[start].display||down.some(function(x){return tables[x].display===sc.table;}))
          colsDown[tables[n].display+"."+c]=1;});});});
    var rep=["WHAT-IF: "+tables[start].display+" changes or breaks",
      "Directly and transitively downstream: "+(down.length?down.map(function(n){return tables[n].display;}).join(", "):"nothing — it is a leaf in this pipeline."),
      "Affected downstream columns: "+(Object.keys(colsDown).length?Object.keys(colsDown).join(", "):"none mapped"),
      down.length?"Blast radius: "+down.length+" of "+Object.keys(tables).length+" tables.":"This table feeds nothing else here — the safest kind to change."].join("\n");
    el("linOut").value=rep+"\n\n———\n"+el("linOut").value;
  });
  build();
}
try{initLineage=initLineageAcc;}catch(e){}
__lazyFill("sql-lineage",{id:"sql-lineage",cat:"Data Engineering",name:"Lineage Diagrammer (SQL & dbt)",desc:"Paste the SQL of a small pipeline — CREATE TABLE AS, INSERT INTO … SELECT, views, dbt ref() and source() calls included — and get the lineage a catalog would draw: the table graph, column-level lineage (which source column feeds which target column), the safe execution order, a what-if impact analysis for any table, and a PII trace showing where sensitive columns flow. Parsed statically in this tab: no dbt run, no warehouse, no manifest file needed.",
 noInput:true,widget:"lineage",
 extras:'<label class="f" for="linIn">Pipeline SQL — one or more statements</label><textarea id="linIn" spellcheck="false" style="min-height:190px">CREATE TABLE stg_orders AS\nSELECT o.order_id, o.customer_id, o.total, c.email AS customer_email\nFROM raw_orders o\nJOIN raw_customers c ON c.id = o.customer_id;\n\nCREATE TABLE stg_customers AS\nSELECT id AS customer_id, name, email, region FROM raw_customers;\n\nINSERT INTO fct_orders (order_id, customer_id, total, customer_email)\nSELECT order_id, customer_id, total, customer_email FROM stg_orders;\n\nCREATE TABLE mart_customer_value AS\nSELECT f.customer_id, s.email, SUM(f.total) AS lifetime_value\nFROM fct_orders f\nJOIN stg_customers s ON s.customer_id = f.customer_id\nGROUP BY f.customer_id, s.email;</textarea>'
 +'<div class="actions"><button type="button" class="act" id="linRun">Build lineage</button></div>'
 +'<div class="wbox" id="linGraph" style="overflow:auto;max-height:480px"></div>'
 +'<div class="sf-row"><div style="flex:1;min-width:220px"><label class="f" for="linImpact">What-if: this table changes or breaks — what is downstream?</label><select id="linImpact"></select></div><div><label class="f">&nbsp;</label><button type="button" class="act2" id="linImpactBtn">Analyse impact</button></div></div>'
 +'<label class="f" for="linOut">Lineage report</label><textarea id="linOut" class="out" readonly spellcheck="false" style="min-height:220px" placeholder="Execution order, column lineage, PII trace and impact analysis land here."></textarea>'
 +'<p class="msg" id="linMsg"></p>',
 run:runLineage});
})();
