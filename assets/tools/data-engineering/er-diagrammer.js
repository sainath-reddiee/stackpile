/* Stackpile tool: er-diagrammer (Data Engineering). Loaded on demand by assets/js/tool-lazy.js.
   Accelerator rebuild (22 Dec 2026): self-contained modelling engine — the old
   parser/exporters in app-02.js (p1ParseSchemaText & friends, widget
   "erdstudio" dispatched straight to initErdStudio) are no longer used by this
   tool. This file parses DBML / SQL DDL / Prisma into one model and exports
   DDL (postgres/snowflake/bigquery/mysql/sqlite), DBML, Mermaid and a data
   dictionary, draws an SVG ER diagram and diffs two schemas into an up/down
   migration. Prisma relation fields are never columns, @default(autoincrement())
   becomes a real identity/autoincrement per dialect (never the invalid literal
   "DEFAULT autoincrement("), composite PK/FK, quoted names, enums, DBML
   refs > < - <>, indexes, notes and checks are modelled, and anything
   unsupported fails loudly with a line number instead of being dropped.
   Widget name is "erdstudio-acc" so app-part-13 falls through to
   window.__widgetInit (the old "erdstudio" name is hard-dispatched to the
   legacy initErdStudio). Pure engine exposed as globalThis.__erdAcc for tests. */
"use strict";
(function(){

/* ---------------- small helpers ---------------- */
function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
function lineAt(text,idx){return String(text).slice(0,Math.max(0,idx||0)).split("\n").length;}
function fail(msg,text,idx){throw new Error(msg+(text!=null&&idx!=null?" (line "+lineAt(text,idx)+")":""));}
function trim(s){return String(s==null?"":s).trim();}
/* Replace comments with spaces (newlines kept) so offsets/lines stay true.
   Strings ('...', "...", `...`, '''...''') are preserved verbatim. */
function stripComments(text,style){
  var s=String(text),out="",i=0,n=s.length;
  while(i<n){
    var ch=s[i],two=s.slice(i,i+2),three=s.slice(i,i+3);
    if(three==="'''"||three==='"""'){var e=s.indexOf(three,i+3);if(e<0)e=n-3;out+=s.slice(i,e+3);i=e+3;continue;}
    if(ch==="'"||ch==='"'||ch==="`"){
      var j=i+1;while(j<n){if(s[j]===ch){if(s[j+1]===ch){j+=2;continue;}j++;break;}if(ch==="'"&&s[j]==="\\"&&style==="sql"){j+=2;continue;}j++;}
      out+=s.slice(i,j);i=j;continue;
    }
    if(two==="/*"){var e2=s.indexOf("*/",i+2);if(e2<0)fail("Unterminated /* comment",s,i);var seg=s.slice(i,e2+2);out+=seg.replace(/[^\n]/g," ");i=e2+2;continue;}
    if((style==="sql"&&two==="--"&&/[\s]/.test(s[i+2]||" "))||((style==="dbml"||style==="prisma")&&two==="//")){
      var e3=s.indexOf("\n",i);if(e3<0)e3=n;out+=s.slice(i,e3).replace(/./g," ");i=e3;continue;
    }
    out+=ch;i++;
  }
  return out;
}
/* Split on top-level commas. Tracks (), [], {} and <> (for struct<...>);
   a stray ">" (DBML ref operator) never drives depth negative. */
function splitTop(s){
  var parts=[],depth=0,angle=0,cur="",start=0;
  for(var i=0;i<s.length;i++){
    var ch=s[i];
    if(ch==="'"||ch==='"'||ch==="`"){
      var j=i+1;while(j<s.length){if(s[j]===ch){if(s[j+1]===ch){j+=2;continue;}j++;break;}j++;}
      cur+=s.slice(i,j);i=j-1;continue;
    }
    if(ch==="("||ch==="["||ch==="{")depth++;
    else if(ch==="<"&&depth===0&&/[\w>]/.test(s[i-1]||""))angle++;
    else if(ch===")"||ch==="]"||ch==="}"){depth--;if(depth<0)throw new Error("Unbalanced \""+ch+"\" in: "+trim(s).slice(0,120));}
    else if(ch===">"){if(angle>0)angle--;}
    if(ch===","&&depth===0&&angle===0){parts.push({text:cur,offset:start});cur="";start=i+1;}else cur+=ch;
  }
  if(depth!==0||angle!==0)throw new Error("Unbalanced brackets in: "+trim(s).slice(0,120)+" — check decimal(10,2), struct<...> and [attrs] are closed.");
  if(trim(cur))parts.push({text:cur,offset:start});
  return parts;
}
function balancedEnd(s,start,open,close){
  var depth=0;
  for(var i=start;i<s.length;i++){
    var ch=s[i];
    if(ch==="'"||ch==='"'||ch==="`"){
      var j=i+1;while(j<s.length){if(s[j]===ch){if(s[j+1]===ch){j+=2;continue;}j++;break;}j++;}
      i=j-1;continue;
    }
    if(ch===open)depth++;
    else if(ch===close){depth--;if(depth===0)return i;}
  }
  return -1;
}
function unquoteIdent(tok){
  tok=trim(tok);
  if(/^".*"$/.test(tok))return tok.slice(1,-1).replace(/""/g,'"');
  if(/^`.*`$/.test(tok))return tok.slice(1,-1).replace(/``/g,"`");
  if(/^\[.*\]$/.test(tok))return tok.slice(1,-1);
  return tok;
}
var IDENT_SRC='(?:"(?:[^"]|"")+"|`(?:[^`]|``)+`|\\[[^\\]]+\\]|[A-Za-z_][\\w$]*)';
function splitQualified(name){
  var parts=[],cur="",i=0,s=trim(name);
  while(i<s.length){
    var ch=s[i];
    if(ch==='"'||ch==="`"||ch==="["){
      var close=ch==="["?"]":ch,j=i+1;
      while(j<s.length&&s[j]!==close)j++;
      cur+=s.slice(i,Math.min(j+1,s.length));i=j+1;continue;
    }
    if(ch==="."){parts.push(unquoteIdent(cur));cur="";i++;continue;}
    cur+=ch;i++;
  }
  if(cur)parts.push(unquoteIdent(cur));
  return parts.filter(function(p){return p!=="";});
}
function parseNameList(inner){
  return splitTop(inner).map(function(p){
    var t=trim(p.text).replace(/\s+(asc|desc|nulls\s+(first|last))$/i,"").replace(/\s+[A-Za-z_][\w]*_ops$/i,"");
    var m=t.match(new RegExp("^("+IDENT_SRC+")"));
    if(!m)throw new Error("Cannot parse column name in list: \""+trim(p.text)+"\"");
    return unquoteIdent(m[1]);
  });
}
function normType(t){
  t=trim(t).toLowerCase().replace(/\s+/g," ").replace(/\s*\(\s*/g,"(").replace(/\s*\)/g,")").replace(/\s*,\s*/g,",");
  t=t.replace(/\s*\[\s*\]/g,"[]").replace(/\s*<\s*/g,"<").replace(/\s*>\s*/g,">");
  return t;
}
function typeParts(t){
  t=normType(t);
  var arr=false;
  while(/\[\]$/.test(t)){arr=true;t=t.slice(0,-2);}
  if(/ array$/.test(t)){arr=true;t=t.slice(0,-6);}
  var m=t.match(/^([a-z][a-z0-9_ ]*?)(?:\((\d+(?:,\d+)?)\))?(<.*>)?$/);
  if(!m)return{base:t,params:null,array:arr,angle:null};
  return{base:m[1].trim(),params:m[2]||null,array:arr,angle:m[3]||null};
}

/* ---------------- model ---------------- */
function newModel(fmt){return{format:fmt,tables:[],enums:[],refs:[],warnings:[]};}
function newTable(name,schema){return{name:name,schema:schema||null,alias:null,note:null,cols:[],indexes:[],uniques:[],checks:[],fks:[]};}
function newCol(name,type){return{name:name,type:normType(type),pk:false,unique:false,notNull:false,
  "default":null,defaultKind:null,autoIncrement:false,note:null,generated:null,fk:null};}
function tableKey(t){return (t.schema?t.schema+".":"")+t.name;}
function findTable(model,name,schema){
  var i,t;
  if(schema){for(i=0;i<model.tables.length;i++){t=model.tables[i];
    if((t.name===name||t.alias===name)&&t.schema===schema)return t;}
    return null; /* schema-qualified reference must match that schema, never a same-named table elsewhere */}
  var hits=model.tables.filter(function(x){return x.name===name||x.alias===name;});
  return hits.length?hits[0]:null;
}
function addTable(model,t,text,idx){
  if(model.tables.some(function(x){return tableKey(x)===tableKey(t);}))
    fail("Table \""+tableKey(t)+"\" is defined twice — merge the definitions so nothing is silently overwritten.",text,idx);
  model.tables.push(t);return t;
}
function addCol(table,col,text,idx){
  if(table.cols.some(function(c){return c.name===col.name;}))
    fail("Column \""+col.name+"\" appears twice in table "+table.name+".",text,idx);
  table.cols.push(col);return col;
}
function addRef(model,ref){
  var key=function(r){return[r.fromTable,r.fromCols.join(","),r.toTable,r.toCols.join(","),r.m2m?"m2m":""].join("|");};
  if(model.refs.some(function(r){return key(r)===key(ref);}))return;
  model.refs.push(ref);
}
function addFk(model,table,fk){
  fk.fromTable=tableKey(table);
  table.fks.push(fk);
  addRef(model,{fromTable:fk.fromTable,fromCols:fk.cols.slice(),toTable:fk.refTable,
    toCols:(fk.refCols||[]).slice(),m2m:false,name:fk.name||null,
    onDelete:fk.onDelete||null,onUpdate:fk.onUpdate||null});
}
/* Resolve/validate every ref; strict=true (DBML/Prisma) errors on a missing
   target table, SQL only warns (FK to a table outside the paste is legit). */
function finalize(model,strict){
  model.tables.forEach(function(t){
    if(!t.cols.length)throw new Error("Table \""+tableKey(t)+"\" has no columns.");
    t.cols.forEach(function(c){
      if(c.type==="serial"){c.type="int";c.autoIncrement=true;}
      if(c.type==="bigserial"){c.type="bigint";c.autoIncrement=true;}
      if(c.type==="smallserial"){c.type="smallint";c.autoIncrement=true;}
      if(c.pk)c.notNull=true;
    });
  });
  model.refs.forEach(function(r){
    var fromParts=splitQualified(r.fromTable),toParts=splitQualified(r.toTable);
    var from=findTable(model,fromParts[fromParts.length-1],fromParts.length>1?fromParts.slice(0,-1).join("."):null);
    var to=findTable(model,toParts[toParts.length-1],toParts.length>1?toParts.slice(0,-1).join("."):null);
    if(!from)throw new Error("Relationship starts at unknown table \""+r.fromTable+"\".");
    r.fromTable=tableKey(from);
    if(!to){
      if(strict)throw new Error("Relationship "+r.fromTable+"."+r.fromCols.join(",")+" points at table \""+r.toTable+"\", which is not defined in this schema — define it or fix the name.");
      model.warnings.push("Foreign key "+r.fromTable+"("+r.fromCols.join(", ")+") references "+r.toTable+", which is not in this paste — kept as an external reference.");
      return;
    }
    r.toTable=tableKey(to);
    if(!r.toCols.length){
      var pks=to.cols.filter(function(c){return c.pk;}).map(function(c){return c.name;});
      if(!pks.length)throw new Error("Relationship "+r.fromTable+" -> "+r.toTable+" names no target column and "+r.toTable+" has no primary key to point at.");
      r.toCols=pks;
    }
    if(r.fromCols.length!==r.toCols.length)
      throw new Error("Relationship "+r.fromTable+"("+r.fromCols.join(",")+") -> "+r.toTable+"("+r.toCols.join(",")+") has mismatched column counts ("+r.fromCols.length+" vs "+r.toCols.length+").");
    r.fromCols.forEach(function(cn){
      if(!from.cols.some(function(c){return c.name===cn;}))
        throw new Error("Relationship uses column \""+cn+"\", which does not exist on table "+r.fromTable+".");
    });
    r.toCols.forEach(function(cn){
      if(!to.cols.some(function(c){return c.name===cn;}))
        throw new Error("Relationship points at column \""+cn+"\", which does not exist on table "+r.toTable+".");
    });
    from.fks.forEach(function(fk){
      if(fk.cols.join(",")===r.fromCols.join(",")){fk.refTable=r.toTable;fk.refCols=r.toCols.slice();}
    });
    if(!r.m2m&&r.fromCols.length===1){
      var col=from.cols.filter(function(c){return c.name===r.fromCols[0];})[0];
      if(col)col.fk={table:r.toTable,col:r.toCols[0]};
    }
  });
  return model;
}
function refCardinality(model,r){
  if(r.m2m)return"many-to-many";
  var from=findTable(model,splitQualified(r.fromTable).pop(),null);
  if(!from)return"many-to-one";
  var cols=r.fromCols;
  var pkCols=from.cols.filter(function(c){return c.pk;}).map(function(c){return c.name;});
  var sameSet=function(a,b){return a.length===b.length&&a.every(function(x){return b.indexOf(x)>=0;});};
  if(pkCols.length&&sameSet(cols,pkCols))return"one-to-one";
  if(cols.length===1){var c=from.cols.filter(function(x){return x.name===cols[0];})[0];if(c&&c.unique)return"one-to-one";}
  if(from.uniques.some(function(u){return sameSet(u,cols);}))return"one-to-one";
  if(from.indexes.some(function(ix){return ix.unique&&sameSet(ix.cols,cols);}))return"one-to-one";
  return"many-to-one";
}
function topoOrder(model){
  var names=model.tables.map(tableKey),indeg=Object.create(null),adj=Object.create(null);
  names.forEach(function(n){indeg[n]=0;adj[n]=[];});
  model.refs.forEach(function(r){
    if(r.m2m||r.fromTable===r.toTable)return;
    if(indeg[r.fromTable]==null||indeg[r.toTable]==null)return;
    adj[r.toTable].push(r.fromTable);indeg[r.fromTable]++;
  });
  var queue=names.filter(function(n){return indeg[n]===0;}),out=[];
  while(queue.length){
    var n=queue.shift();out.push(n);
    adj[n].forEach(function(m){if(--indeg[m]===0)queue.push(m);});
  }
  var cyclic=names.filter(function(n){return out.indexOf(n)<0;});
  return{order:out.concat(cyclic),cyclic:cyclic};
}
function summary(model){
  return{
    tables:model.tables.map(function(t){return{
      name:tableKey(t),
      cols:t.cols.map(function(c){return{name:c.name,type:c.type,pk:!!c.pk,unique:!!c.unique,
        notNull:!!c.notNull,autoIncrement:!!c.autoIncrement,
        "default":c["default"],defaultKind:c.defaultKind,note:c.note||null};}),
      pk:t.cols.filter(function(c){return c.pk;}).map(function(c){return c.name;}),
      uniques:t.uniques.map(function(u){return u.slice();}),
      indexes:t.indexes.map(function(ix){return{cols:ix.cols.slice(),unique:!!ix.unique,name:ix.name||null};}),
      checks:t.checks.map(function(c){return c.expr;})
    };}),
    enums:model.enums.map(function(e){return{name:e.name,values:e.values.map(function(v){return v.name;})};}),
    refs:model.refs.map(function(r){return{from:r.fromTable,fromCols:r.fromCols.slice(),
      to:r.toTable,toCols:r.toCols.slice(),cardinality:refCardinality(model,r)};}),
    warnings:model.warnings.slice()
  };
}

/* ---------------- SQL DDL parser ---------------- */
function splitStatements(text){
  var stmts=[],start=0,i=0,n=text.length;
  while(i<n){
    var ch=text[i];
    if(ch==="'"||ch==='"'||ch==="`"){
      var j=i+1;while(j<n){if(text[j]===ch){if(text[j+1]===ch){j+=2;continue;}j++;break;}j++;}
      i=j;continue;
    }
    if(ch==="$"){
      var dm=text.slice(i).match(/^\$[A-Za-z_][\w]*\$|^\$\$/);
      if(dm){var e=text.indexOf(dm[0],i+dm[0].length);if(e>=0){i=e+dm[0].length;continue;}}
    }
    if(ch===";"){var seg=text.slice(start,i);if(trim(seg))stmts.push({text:seg,offset:start});start=i+1;}
    i++;
  }
  var tail=text.slice(start);
  if(trim(tail))stmts.push({text:tail,offset:start});
  return stmts;
}
var FK_ACTION="(?:cascade|set\\s+null|set\\s+default|restrict|no\\s+action)";
function parseFkTail(rest){
  var out={onDelete:null,onUpdate:null};
  var re=new RegExp("on\\s+(delete|update)\\s+("+FK_ACTION+")","gi"),m;
  while((m=re.exec(rest))){
    var act=m[2].toUpperCase().replace(/\s+/g," ");
    if(m[1].toLowerCase()==="delete")out.onDelete=act;else out.onUpdate=act;
  }
  return out;
}
function parseSqlColumn(item,table,model,fullText,idx){
  var m=item.match(new RegExp("^\\s*("+IDENT_SRC+")\\s+([\\s\\S]+)$"));
  if(!m)fail("Cannot parse column definition \""+trim(item).slice(0,100)+"\" in table "+table.name+" — expected: name type [constraints].",fullText,idx);
  var name=unquoteIdent(m[1]),rest=trim(m[2]);
  var tm=rest.match(/^(double\s+precision|timestamp\s+(?:with|without)\s+time\s+zone|time\s+(?:with|without)\s+time\s+zone|character\s+varying|bit\s+varying|[A-Za-z_][\w]*(?:\s*\.\s*[A-Za-z_][\w]*)?)/i);
  if(!tm)fail("Column \""+name+"\" in table "+table.name+" has no recognisable type: \""+rest.slice(0,80)+"\".",fullText,idx);
  var type=tm[1],pos=tm[1].length;
  var pm=rest.slice(pos).match(/^\s*\(\s*\d+(?:\s*,\s*\d+)?\s*\)/);
  if(pm){type+=pm[0].replace(/\s+/g,"");pos+=pm[0].length;}
  else if(/^(enum|set)$/i.test(type)&&/^\s*\(/.test(rest.slice(pos))){
    var eopen=rest.indexOf("(",pos),eclose=balancedEnd(rest,eopen,"(",")");
    if(eclose<0)fail("Unbalanced ENUM/SET value list on column \""+name+"\".",fullText,idx);
    type+=rest.slice(eopen,eclose+1).replace(/\s+/g," ");pos=eclose+1;}
  if(rest[pos]==="<"){
    var ae=balancedEnd(rest,pos,"<",">");
    if(ae<0)fail("Unbalanced <...> in type of column \""+name+"\".",fullText,idx);
    type+=rest.slice(pos,ae+1);pos=ae+1;
  }
  var am;
  while((am=rest.slice(pos).match(/^\s*(?:\[\s*\d*\s*\]|array\b)/i))){type+="[]";pos+=am[0].length;}
  var um=rest.slice(pos).match(/^\s+unsigned\b/i);
  if(um){type+=" unsigned";pos+=um[0].length;}
  var col=newCol(name,type);
  rest=trim(rest.slice(pos));
  var guard=0;
  while(rest&&guard++<40){
    var mm;
    if((mm=rest.match(/^primary\s+key\b/i))){col.pk=true;}
    else if((mm=rest.match(/^not\s+null\b/i))){col.notNull=true;}
    else if((mm=rest.match(/^null\b/i))){col.notNull=false;}
    else if((mm=rest.match(/^unique\b(?:\s+(?:key|index))?/i))){col.unique=true;}
    else if((mm=rest.match(/^auto_?increment\b/i))){col.autoIncrement=true;}
    else if((mm=rest.match(/^identity\b(?:\s*\([^)]*\))?/i))){col.autoIncrement=true;}
    else if((mm=rest.match(/^generated\s+(?:always|by\s+default)\s+as\s+identity\b(?:\s*\([^)]*\))?/i))){col.autoIncrement=true;}
    else if((mm=rest.match(/^generated\s+always\s+as\s*/i))){
      var gr=rest.slice(mm[0].length);
      if(gr[0]==="("){var ge=balancedEnd(gr,0,"(",")");if(ge<0)fail("Unbalanced GENERATED expression on column \""+name+"\".",fullText,idx);
        col.generated=gr.slice(1,ge);mm=[rest.slice(0,mm[0].length+ge+1)];}
      else fail("GENERATED ALWAYS AS on column \""+name+"\" needs a parenthesised expression.",fullText,idx);
      var st=rest.slice(mm[0].length).match(/^\s*(stored|virtual)\b/i);if(st)mm=[mm[0]+st[0]];
    }
    else if((mm=rest.match(/^default\s+/i))){
      var dr=rest.slice(mm[0].length),expr=null,consumed=0;
      if(dr[0]==="("){var de=balancedEnd(dr,0,"(",")");if(de<0)fail("Unbalanced DEFAULT (...) on column \""+name+"\".",fullText,idx);
        expr=dr.slice(0,de+1);consumed=de+1;}
      else if(dr[0]==="'"){var q=1;while(q<dr.length){if(dr[q]==="'"){if(dr[q+1]==="'"){q+=2;continue;}q++;break;}q++;}
        expr=dr.slice(0,q);consumed=q;}
      else{
        var dm2=dr.match(/^[+-]?\d+(?:\.\d+)?|^[A-Za-z_][\w]*(?:\s*\([^)]*\))?/);
        if(!dm2)fail("Cannot parse DEFAULT value on column \""+name+"\": \""+dr.slice(0,60)+"\".",fullText,idx);
        expr=dm2[0].replace(/\s+/g,"");consumed=dm2[0].length;
      }
      var cast=dr.slice(consumed).match(/^\s*::\s*[A-Za-z_][\w]*(?:\s*\(\s*\d+(?:\s*,\s*\d+)?\s*\))?(?:\[\])?/);
      if(cast)consumed+=cast[0].length;
      if(/^autoincrement\s*\(/i.test(expr))col.autoIncrement=true;
      else if(/^(now|current_timestamp)(\(\))?$/i.test(expr)){col.defaultKind="now";col["default"]="CURRENT_TIMESTAMP";}
      else if(/^(gen_random_uuid|uuid_generate_v4|uuid|newid)\(\)$/i.test(expr)){col.defaultKind="uuid";col["default"]=expr;}
      else col["default"]=expr;
      mm=[rest.slice(0,mm[0].length+consumed)];
    }
    else if((mm=rest.match(new RegExp("^references\\s+((?:"+IDENT_SRC+")(?:\\s*\\.\\s*(?:"+IDENT_SRC+"))*)\\s*(?:\\(([^)]*)\\))?","i")))){
      var acts=parseFkTail(rest.slice(mm[0].length));
      var actLen=0,actRe=new RegExp("^\\s*on\\s+(?:delete|update)\\s+"+FK_ACTION,"i"),am2;
      var tail=rest.slice(mm[0].length);
      while((am2=tail.match(actRe))){actLen+=am2[0].length;tail=tail.slice(am2[0].length);}
      addFk(model,table,{cols:[name],refTable:splitQualified(mm[1]).join("."),
        refCols:mm[2]?parseNameList(mm[2]):[],onDelete:acts.onDelete,onUpdate:acts.onUpdate,name:null});
      mm=[rest.slice(0,mm[0].length+actLen)];
    }
    else if((mm=rest.match(/^check\s*/i))){
      var cr=rest.slice(mm[0].length);
      if(cr[0]!=="(")fail("CHECK on column \""+name+"\" needs a parenthesised expression.",fullText,idx);
      var ce=balancedEnd(cr,0,"(",")");if(ce<0)fail("Unbalanced CHECK (...) on column \""+name+"\".",fullText,idx);
      table.checks.push({name:null,expr:trim(cr.slice(1,ce))});
      mm=[rest.slice(0,mm[0].length+ce+1)];
    }
    else if((mm=rest.match(/^collate\s+(?:"[^"]+"|[A-Za-z_][\w-]*)/i))){
      model.warnings.push("COLLATE on "+table.name+"."+name+" is not modelled and will not be re-exported.");
    }
    else if((mm=rest.match(/^comment\s+('(?:[^']|'')*')/i))){col.note=mm[1].slice(1,-1).replace(/''/g,"'");}
    else if((mm=rest.match(/^constraint\s+(?:"[^"]+"|`[^`]+`|[A-Za-z_][\w]*)\s+/i))){/* named inline constraint: constraint parsed next */}
    else fail("Unsupported column constraint on "+table.name+"."+name+": \""+rest.slice(0,80)+"\" — supported: PRIMARY KEY, NOT NULL, UNIQUE, DEFAULT, REFERENCES, CHECK, GENERATED ... AS IDENTITY, AUTO_INCREMENT, COMMENT.",fullText,idx);
    rest=trim(rest.slice(mm[0].length));
  }
  return addCol(table,col,fullText,idx);
}
function parseSqlTableItem(item,table,model,fullText,idx){
  var s=trim(item),m;
  var cname=null;
  if((m=s.match(new RegExp("^constraint\\s+("+IDENT_SRC+")\\s+([\\s\\S]+)$","i")))){cname=unquoteIdent(m[1]);s=trim(m[2]);}
  if((m=s.match(/^primary\s+key\s*\(([\s\S]*)\)\s*$/i))){
    parseNameList(m[1]).forEach(function(cn){
      var c=table.cols.filter(function(x){return x.name===cn;})[0];
      if(!c)fail("PRIMARY KEY names column \""+cn+"\", which does not exist on table "+table.name+" (define columns before the key).",fullText,idx);
      c.pk=true;
    });
    return;
  }
  if((m=s.match(new RegExp("^foreign\\s+key\\s*\\(([^)]*)\\)\\s*references\\s+((?:"+IDENT_SRC+")(?:\\s*\\.\\s*(?:"+IDENT_SRC+"))*)\\s*(?:\\(([^)]*)\\))?([\\s\\S]*)$","i")))){
    var acts=parseFkTail(m[4]||"");
    addFk(model,table,{cols:parseNameList(m[1]),refTable:splitQualified(m[2]).join("."),
      refCols:m[3]?parseNameList(m[3]):[],onDelete:acts.onDelete,onUpdate:acts.onUpdate,name:cname});
    return;
  }
  if((m=s.match(new RegExp("^unique\\s*(?:(?:key|index)\\s+("+IDENT_SRC+")\\s*)?\\(([^)]*)\\)\\s*$","i")))){
    var ucols=parseNameList(m[2]);
    if(ucols.length===1){var uc=table.cols.filter(function(x){return x.name===ucols[0];})[0];if(uc)uc.unique=true;}
    table.uniques.push(ucols);
    return;
  }
  if((m=s.match(new RegExp("^(?:key|index)\\s+("+IDENT_SRC+")\\s*\\(([^)]*)\\)\\s*$","i")))){
    table.indexes.push({name:unquoteIdent(m[1]),cols:parseNameList(m[2]),unique:false,type:null});
    return;
  }
  if((m=s.match(/^check\s*\(/i))){
    var open=s.indexOf("("),ce=balancedEnd(s,open,"(",")");
    if(ce<0)fail("Unbalanced CHECK (...) in table "+table.name+".",fullText,idx);
    table.checks.push({name:cname,expr:trim(s.slice(open+1,ce))});
    return;
  }
  if(/^(exclude|like|period|fulltext|spatial)\b/i.test(s))
    fail("Unsupported table element in "+table.name+": \""+s.slice(0,80)+"\" — EXCLUDE/LIKE/PERIOD/FULLTEXT are not modelled; remove it or model the columns explicitly.",fullText,idx);
  parseSqlColumn(s,table,model,fullText,idx);
}
function parseSQL(text){
  var clean=stripComments(text,"sql");
  var model=newModel("sql");
  var stmts=splitStatements(clean);
  if(!stmts.length)throw new Error("No SQL statements found — paste CREATE TABLE statements.");
  var deferred=[];
  stmts.forEach(function(st){
    var s=trim(st.text),m;
    if((m=s.match(new RegExp("^create\\s+table\\s+(?:if\\s+not\\s+exists\\s+)?((?:"+IDENT_SRC+")(?:\\s*\\.\\s*(?:"+IDENT_SRC+"))*)\\s*","i")))){
      var rest=s.slice(m[0].length);
      if(!/^\(/.test(rest))
        fail("CREATE TABLE "+m[1]+" has no column list — CREATE TABLE AS SELECT / LIKE forms are not modelled; paste the explicit column definitions.",text,st.offset);
      var open=s.indexOf("(",m[0].length-1),close=balancedEnd(s,open,"(",")");
      if(close<0)fail("Unbalanced parentheses in CREATE TABLE "+m[1]+".",text,st.offset);
      var parts=splitQualified(m[1]);
      var table=addTable(model,newTable(parts[parts.length-1],parts.length>1?parts.slice(0,-1).join("."):null),text,st.offset);
      splitTop(s.slice(open+1,close)).forEach(function(item){
        if(!trim(item.text))return;
        parseSqlTableItem(item.text,table,model,text,st.offset+open+1+item.offset);
      });
      var trailing=trim(s.slice(close+1));
      if(trailing)model.warnings.push("Table options after CREATE TABLE "+tableKey(table)+" (\""+trailing.slice(0,60)+"\") are not modelled and will not be re-exported.");
      return;
    }
    if((m=s.match(new RegExp("^create\\s+type\\s+((?:"+IDENT_SRC+")(?:\\s*\\.\\s*(?:"+IDENT_SRC+"))*)\\s+as\\s+enum\\s*\\(([\\s\\S]*)\\)\\s*$","i")))){
      var vals=splitTop(m[2]).map(function(p){
        var v=trim(p.text);
        if(!/^'(?:[^']|'')*'$/.test(v))fail("Enum value "+v+" is not a quoted string.",text,st.offset);
        return{name:v.slice(1,-1).replace(/''/g,"'"),note:null};
      });
      var ep=splitQualified(m[1]);
      model.enums.push({name:ep[ep.length-1],schema:ep.length>1?ep.slice(0,-1).join("."):null,values:vals});
      return;
    }
    if(/^create\s+(unique\s+)?index\b/i.test(s)||/^alter\s+table\b/i.test(s)){deferred.push(st);return;}
    fail("Unsupported SQL statement: \""+s.slice(0,90)+"\" — this tool models CREATE TABLE, CREATE TYPE ... AS ENUM, CREATE INDEX and ALTER TABLE ADD constraint/column.",text,st.offset);
  });
  deferred.forEach(function(st){
    var s=trim(st.text),m;
    if((m=s.match(new RegExp("^create\\s+(unique\\s+)?index\\s+(?:if\\s+not\\s+exists\\s+)?(?:("+IDENT_SRC+")\\s+)?on\\s+((?:"+IDENT_SRC+")(?:\\s*\\.\\s*(?:"+IDENT_SRC+"))*)\\s*(?:using\\s+([A-Za-z_][\\w]*)\\s*)?\\(([^)]*)\\)([\\s\\S]*)$","i")))){
      var tp=splitQualified(m[3]);
      var t=findTable(model,tp[tp.length-1],tp.length>1?tp.slice(0,-1).join("."):null);
      if(!t)fail("CREATE INDEX references table \""+m[3]+"\", which is not defined in this paste.",text,st.offset);
      t.indexes.push({name:m[2]?unquoteIdent(m[2]):null,cols:parseNameList(m[5]),unique:!!m[1],type:m[4]?m[4].toLowerCase():null});
      if(/where/i.test(m[6]||""))model.warnings.push("Partial index "+(m[2]||"")+" on "+t.name+": its WHERE predicate is not modelled and will not be re-exported.");
      return;
    }
    if((m=s.match(new RegExp("^alter\\s+table\\s+(?:if\\s+exists\\s+)?((?:"+IDENT_SRC+")(?:\\s*\\.\\s*(?:"+IDENT_SRC+"))*)\\s+add\\s+([\\s\\S]+)$","i")))){
      var ap=splitQualified(m[1]);
      var at=findTable(model,ap[ap.length-1],ap.length>1?ap.slice(0,-1).join("."):null);
      if(!at)fail("ALTER TABLE references table \""+m[1]+"\", which is not defined in this paste.",text,st.offset);
      parseSqlTableItem(trim(m[2]).replace(/^column\s+(?:if\s+not\s+exists\s+)?/i,""),at,model,text,st.offset);
      return;
    }
    fail("Unsupported statement: \""+s.slice(0,90)+"\" — only ALTER TABLE ... ADD constraint/column is modelled.",text,st.offset);
  });
  if(!model.tables.length)throw new Error("No CREATE TABLE statements found in the SQL.");
  return finalize(model,false);
}

/* ---------------- DBML parser ---------------- */
function dbmlString(tok){
  tok=trim(tok);
  if(/^'''[\s\S]*'''$/.test(tok))return tok.slice(3,-3);
  if(/^'(?:[^']|'')*'$/.test(tok))return tok.slice(1,-1).replace(/''/g,"'");
  if(/^"(?:[^"]|"")*"$/.test(tok))return tok.slice(1,-1).replace(/""/g,'"');
  if(/^`[\s\S]*`$/.test(tok))return tok.slice(1,-1);
  return null;
}
function parseDbmlEndpoint(s){
  var m=trim(s).match(new RegExp("^((?:"+IDENT_SRC+")(?:\\s*\\.\\s*(?:"+IDENT_SRC+"))*)\\s*\\.\\s*(?:\\(([^)]*)\\)|("+IDENT_SRC+"))$"));
  if(!m)return null;
  return{table:splitQualified(m[1]).join("."),cols:m[2]?parseNameList(m[2]):[unquoteIdent(m[3])]};
}
function applyDbmlRef(model,left,op,right,attrs,text,idx){
  var acts={onDelete:null,onUpdate:null};
  if(attrs){
    splitTop(attrs).forEach(function(p){
      var am=trim(p.text).match(/^(delete|update)\s*:\s*([A-Za-z ]+)$/i);
      if(am){var v=am[2].trim().toUpperCase().replace(/\s+/g," ");
        if(["CASCADE","SET NULL","SET DEFAULT","RESTRICT","NO ACTION"].indexOf(v)<0)
          fail("Unsupported Ref action \""+am[2].trim()+"\" — use cascade, set null, set default, restrict or no action.",text,idx);
        if(am[1].toLowerCase()==="delete")acts.onDelete=v;else acts.onUpdate=v;}
      else if(trim(p.text))fail("Unsupported Ref setting \""+trim(p.text)+"\" — supported: delete:/update: cascade|set null|set default|restrict|no action.",text,idx);
    });
  }
  var from,to,m2m=false,oneToOne=false;
  if(op===">"){from=left;to=right;}
  else if(op==="<"){from=right;to=left;}
  else if(op==="-"){from=left;to=right;oneToOne=true;}
  else if(op==="<>" ){from=left;to=right;m2m=true;}
  else fail("Unknown relationship operator \""+op+"\" — use > (many-to-one), < (one-to-many), - (one-to-one) or <> (many-to-many).",text,idx);
  if(m2m){
    addRef(model,{fromTable:from.table,fromCols:from.cols,toTable:to.table,toCols:to.cols,m2m:true,name:null,onDelete:null,onUpdate:null});
    return;
  }
  var fp=splitQualified(from.table);
  var fromTable=findTable(model,fp[fp.length-1],fp.length>1?fp.slice(0,-1).join("."):null);
  if(!fromTable)fail("Relationship starts at table \""+from.table+"\", which is not defined — define the table before the Ref, or check the name.",text,idx);
  if(oneToOne&&from.cols.length===1){
    var c=fromTable.cols.filter(function(x){return x.name===from.cols[0];})[0];
    if(c)c.unique=true;
  }
  addFk(model,fromTable,{cols:from.cols,refTable:to.table,refCols:to.cols,
    onDelete:acts.onDelete,onUpdate:acts.onUpdate,name:null});
}
function parseDbmlColumn(line,table,model,text,idx){
  var m=line.match(new RegExp("^\\s*("+IDENT_SRC+")\\s+(\"[^\"]+\"|[A-Za-z_][\\w]*(?:\\s*\\(\\s*\\d+(?:\\s*,\\s*\\d+)?\\s*\\))?(?:\\s*\\[\\s*\\])?(?:\\s*<[^>]*>)?)\\s*(?:\\[([\\s\\S]*)\\])?\\s*$"));
  if(!m)fail("Cannot parse DBML column line \""+trim(line).slice(0,100)+"\" in table "+table.name+" — expected: name type [pk, not null, ref: > other.id].",text,idx);
  var col=newCol(unquoteIdent(m[1]),unquoteIdent(m[2]));
  addCol(table,col,text,idx);
  if(m[3]==null)return col;
  splitTop(m[3]).forEach(function(p){
    var a=trim(p.text),am;
    if(!a)return;
    if(/^(pk|primary key)$/i.test(a))col.pk=true;
    else if(/^unique$/i.test(a))col.unique=true;
    else if(/^not null$/i.test(a))col.notNull=true;
    else if(/^null$/i.test(a))col.notNull=false;
    else if(/^increment$/i.test(a))col.autoIncrement=true;
    else if((am=a.match(/^default\s*:\s*([\s\S]+)$/i))){
      var v=trim(am[1]),str=dbmlString(v);
      if(/^`/.test(v)){
        var expr=v.slice(1,-1);
        if(/^autoincrement\s*\(/i.test(expr))col.autoIncrement=true;
        else if(/^(now|current_timestamp)(\(\))?$/i.test(expr)){col.defaultKind="now";col["default"]="CURRENT_TIMESTAMP";}
        else if(/^(gen_random_uuid|uuid|uuid_generate_v4)\(\)$/i.test(expr)){col.defaultKind="uuid";col["default"]=expr;}
        else col["default"]=expr;
      }
      else if(str!=null)col["default"]="'"+str.replace(/'/g,"''")+"'";
      else if(/^-?\d+(\.\d+)?$/.test(v)||/^(true|false)$/i.test(v))col["default"]=v.toLowerCase();
      else fail("Cannot parse default \""+v+"\" on "+table.name+"."+col.name+" — use default: `expr`, default: 'text', a number or true/false.",text,idx);
    }
    else if((am=a.match(/^note\s*:\s*([\s\S]+)$/i))){
      var nv=dbmlString(am[1]);
      if(nv==null)fail("Note on "+table.name+"."+col.name+" must be quoted: note: 'text'.",text,idx);
      col.note=nv;
    }
    else if((am=a.match(/^ref\s*:\s*(<>|>|<|-)\s*([\s\S]+)$/i))){
      var ep=parseDbmlEndpoint(am[2]);
      if(!ep)fail("Cannot parse ref target \""+trim(am[2])+"\" on "+table.name+"."+col.name+" — expected ref: > other_table.column.",text,idx);
      applyDbmlRef(model,{table:tableKey(table),cols:[col.name]},am[1],ep,null,text,idx);
    }
    else if((am=a.match(/^check\s*:\s*`([\s\S]*)`$/i))){table.checks.push({name:null,expr:trim(am[1])});}
    else fail("Unsupported DBML column setting \""+a+"\" on "+table.name+"."+col.name+" — supported: pk, unique, not null, null, increment, default:, note:, ref:, check:.",text,idx);
  });
  return col;
}
function parseDBML(text){
  var clean=stripComments(text,"dbml");
  var model=newModel("dbml");
  var pos=0,n=clean.length;
  while(true){
    while(pos<n&&/[\s;]/.test(clean[pos]))pos++;
    if(pos>=n)break;
    var rest=clean.slice(pos),m;
    if((m=rest.match(new RegExp("^Table\\s+((?:"+IDENT_SRC+")(?:\\s*\\.\\s*(?:"+IDENT_SRC+"))*)(?:\\s+as\\s+("+IDENT_SRC+"))?\\s*(?:\\[[^\\]]*\\]\\s*)?\\{","i")))){
      var tp=splitQualified(m[1]);
      var table=newTable(tp[tp.length-1],tp.length>1?tp.slice(0,-1).join("."):null);
      if(m[2])table.alias=unquoteIdent(m[2]);
      addTable(model,table,text,pos);
      var open=pos+m[0].length-1,close=balancedEnd(clean,open,"{","}");
      if(close<0)fail("Table "+table.name+" is missing its closing }.",text,pos);
      var body=clean.slice(open+1,close),bpos=0;
      while(bpos<body.length){
        var lineEnd=body.indexOf("\n",bpos);if(lineEnd<0)lineEnd=body.length;
        var line=body.slice(bpos,lineEnd),lt=trim(line),lm;
        if(!lt){bpos=lineEnd+1;continue;}
        if(/^indexes\s*\{/i.test(lt)){
          var iopen=body.indexOf("{",bpos),iclose=balancedEnd(body,iopen,"{","}");
          if(iclose<0)fail("indexes block in table "+table.name+" is missing its closing }.",text,open+1+bpos);
          body.slice(iopen+1,iclose).split("\n").forEach(function(il){
            il=trim(il);if(!il)return;
            var im=il.match(/^(?:\(([^)]*)\)|([A-Za-z_][\w]*|"[^"]+"))\s*(?:\[([\s\S]*)\])?$/);
            if(!im)fail("Cannot parse index line \""+il+"\" in table "+table.name+" — expected: (col_a, col_b) [unique, name: 'idx'].",text,open+1+bpos);
            var ix={cols:im[1]?parseNameList(im[1]):[unquoteIdent(im[2])],unique:false,name:null,type:null};
            if(im[3])splitTop(im[3]).forEach(function(p){
              var a=trim(p.text),am2;
              if(/^unique$/i.test(a))ix.unique=true;
              else if(/^pk$/i.test(a)){ix.cols.forEach(function(cn){
                var c=table.cols.filter(function(x){return x.name===cn;})[0];
                if(!c)fail("Index pk names unknown column \""+cn+"\" on "+table.name+".",text,open+1+bpos);
                c.pk=true;});}
              else if((am2=a.match(/^name\s*:\s*([\s\S]+)$/i)))ix.name=dbmlString(am2[1])||trim(am2[1]);
              else if((am2=a.match(/^type\s*:\s*([A-Za-z_][\w]*)$/i)))ix.type=am2[1].toLowerCase();
              else if(/^note\s*:/i.test(a)){/* index note accepted, not exported */}
              else if(a)fail("Unsupported index setting \""+a+"\" in table "+table.name+" — supported: unique, pk, name:, type:, note:.",text,open+1+bpos);
            });
            table.indexes.push(ix);
          });
          bpos=iclose+1;continue;
        }
        if((lm=lt.match(/^Note\s*:\s*([\s\S]+)$/i))){
          var nv=dbmlString(lm[1]);
          if(nv==null)fail("Table Note in "+table.name+" must be quoted: Note: 'text'.",text,open+1+bpos);
          table.note=nv;bpos=lineEnd+1;continue;
        }
        if(/^Note\s*\{/i.test(lt)){
          var nopen=body.indexOf("{",bpos),nclose=balancedEnd(body,nopen,"{","}");
          if(nclose<0)fail("Note block in table "+table.name+" is missing its closing }.",text,open+1+bpos);
          var inner=trim(body.slice(nopen+1,nclose));
          table.note=dbmlString(inner)!=null?dbmlString(inner):inner;
          bpos=nclose+1;continue;
        }
        parseDbmlColumn(line,table,model,text,open+1+bpos);
        bpos=lineEnd+1;
      }
      pos=close+1;continue;
    }
    if((m=rest.match(new RegExp("^Enum\\s+("+IDENT_SRC+")\\s*\\{","i")))){
      var eopen=pos+m[0].length-1,eclose=balancedEnd(clean,eopen,"{","}");
      if(eclose<0)fail("Enum "+m[1]+" is missing its closing }.",text,pos);
      var vals=[];
      clean.slice(eopen+1,eclose).split("\n").forEach(function(vl){
        vl=trim(vl);if(!vl)return;
        var vm=vl.match(/^([A-Za-z_][\w]*|"[^"]+")\s*(?:\[([\s\S]*)\])?$/);
        if(!vm)fail("Cannot parse enum value line \""+vl+"\" — expected: value_name [note: 'text'].",text,pos);
        var note=null;
        if(vm[2]){var nm=vm[2].match(/note\s*:\s*('(?:[^']|'')*'|'''[\s\S]*''')/i);if(nm)note=dbmlString(nm[1]);}
        vals.push({name:unquoteIdent(vm[1]),note:note});
      });
      if(!vals.length)fail("Enum "+m[1]+" has no values.",text,pos);
      model.enums.push({name:unquoteIdent(m[1]),schema:null,values:vals});
      pos=eclose+1;continue;
    }
    if((m=rest.match(/^Ref\s*(?:([A-Za-z_][\w]*)\s*)?:\s*([^\n]+)/i))){
      var rm=trim(m[2]).match(/^([\s\S]+?)\s*(<>|>|<|-)\s*([\s\S]+?)(?:\s*\[([^\]]*)\])?$/);
      if(!rm)fail("Cannot parse Ref line \""+trim(m[2])+"\" — expected: Ref: orders.customer_id > customers.id.",text,pos);
      var left=parseDbmlEndpoint(rm[1]),right=parseDbmlEndpoint(rm[3]);
      if(!left||!right)fail("Cannot parse Ref endpoints in \""+trim(m[2])+"\" — expected table.column on both sides (composite: table.(a, b)).",text,pos);
      applyDbmlRef(model,left,rm[2],right,rm[4]||null,text,pos);
      pos+=m[0].length;continue;
    }
    if((m=rest.match(/^Ref\s+([A-Za-z_][\w]*)\s*\{/i))){
      var ropen=pos+m[0].length-1,rclose=balancedEnd(clean,ropen,"{","}");
      if(rclose<0)fail("Ref block is missing its closing }.",text,pos);
      var rbody=trim(clean.slice(ropen+1,rclose));
      var rm2=rbody.match(/^([\s\S]+?)\s*(<>|>|<|-)\s*([\s\S]+?)(?:\s*\[([^\]]*)\])?$/);
      if(!rm2)fail("Cannot parse Ref block \""+rbody.slice(0,90)+"\" — expected one relationship: a.b > c.d.",text,pos);
      var l2=parseDbmlEndpoint(rm2[1]),r2=parseDbmlEndpoint(rm2[3]);
      if(!l2||!r2)fail("Cannot parse Ref block endpoints \""+rbody.slice(0,90)+"\".",text,pos);
      applyDbmlRef(model,l2,rm2[2],r2,rm2[4]||null,text,pos);
      pos=rclose+1;continue;
    }
    if((m=rest.match(/^(Project|TableGroup)\b[^{]*\{/i))){
      var popen=pos+m[0].length-1,pclose=balancedEnd(clean,popen,"{","}");
      if(pclose<0)fail(m[1]+" block is missing its closing }.",text,pos);
      model.warnings.push(m[1]+" block is presentation metadata — skipped, not modelled or re-exported.");
      pos=pclose+1;continue;
    }
    fail("Cannot parse DBML at \""+trim(rest).slice(0,90)+"\" — expected Table, Enum or Ref blocks.",text,pos);
  }
  if(!model.tables.length)throw new Error("No Table blocks found — DBML input looks like: Table orders { id bigint [pk] }.");
  return finalize(model,true);
}

/* ---------------- Prisma parser ---------------- */
var PRISMA_SCALARS={Int:"int",BigInt:"bigint",Float:"double",Decimal:"decimal",String:"text",
  Boolean:"boolean",DateTime:"timestamp",Json:"json",Bytes:"bytes"};
var PRISMA_DB_TYPES={VarChar:"varchar",Char:"char",Text:"text",Decimal:"decimal",Int:"int",
  BigInt:"bigint",SmallInt:"smallint",TinyInt:"tinyint",Float:"float",Double:"double",
  Boolean:"boolean",Date:"date",Time:"time",Timestamp:"timestamp",DateTime:"timestamp",
  Uuid:"uuid",Json:"json",JsonB:"jsonb",ByteA:"bytes",Blob:"bytes",Money:"money",Real:"real"};
function prismaAttrArgs(rest,name){
  var m=rest.match(new RegExp("@"+name+"\\s*\\("));
  if(!m)return null;
  var open=rest.indexOf("(",m.index),close=balancedEnd(rest,open,"(",")");
  if(close<0)throw new Error("Unbalanced @"+name+"(...) in Prisma field: "+trim(rest).slice(0,100));
  return rest.slice(open+1,close);
}
function parsePrisma(text){
  var clean=stripComments(text,"prisma");
  var model=newModel("prisma");
  var blocks=[],pos=0,n=clean.length;
  while(pos<n){
    var rest=clean.slice(pos);
    var m=rest.match(/^\s*(model|enum|datasource|generator|type)\s+([A-Za-z_][\w]*)\s*\{/);
    if(!m){
      if(!trim(rest))break;
      fail("Cannot parse Prisma at \""+trim(rest).slice(0,90)+"\" — expected model/enum/datasource/generator blocks.",text,pos);
    }
    var open=pos+m[0].length-1,close=balancedEnd(clean,open,"{","}");
    if(close<0)fail("Prisma "+m[1]+" "+m[2]+" is missing its closing }.",text,pos);
    blocks.push({kind:m[1],name:m[2],body:clean.slice(open+1,close),offset:open+1});
    pos=close+1;
  }
  var modelNames=Object.create(null),enumNames=Object.create(null);
  blocks.forEach(function(b){
    if(b.kind==="model")modelNames[b.name]=b;
    if(b.kind==="enum")enumNames[b.name]=b;
    if(b.kind==="datasource"||b.kind==="generator")
      model.warnings.push("Prisma "+b.kind+" block \""+b.name+"\" is connection/tooling config — skipped, not modelled.");
    if(b.kind==="type")
      fail("Prisma composite type \""+b.name+"\" is not modelled — inline its fields on the model or model it as its own table.",text,b.offset);
  });
  if(!Object.keys(modelNames).length)throw new Error("No Prisma model blocks found — expected: model User { id Int @id }.");
  blocks.filter(function(b){return b.kind==="enum";}).forEach(function(b){
    var vals=[];
    b.body.split("\n").forEach(function(l){
      l=trim(l);if(!l||/^@@/.test(l))return;
      if(/^[A-Za-z_][\w]*(\s+[A-Za-z_][\w]*)+$/.test(l)){ /* compact: ADMIN USER on one line */
        l.split(/\s+/).forEach(function(v){vals.push({name:v,note:null});});return;
      }
      var vm=l.match(/^([A-Za-z_][\w]*)\s*(?:@map\(\s*"([^"]*)"\s*\))?\s*$/);
      if(!vm)fail("Cannot parse Prisma enum value \""+l+"\" in enum "+b.name+".",text,b.offset);
      vals.push({name:vm[2]||vm[1],note:vm[2]?("Prisma value "+vm[1]):null});
    });
    if(!vals.length)fail("Prisma enum "+b.name+" has no values.",text,b.offset);
    model.enums.push({name:b.name,schema:null,values:vals});
  });
  var relations=[],tableOfModel=Object.create(null);
  blocks.filter(function(b){return b.kind==="model";}).forEach(function(b){
    var mapM=b.body.match(/@@map\(\s*"([^"]+)"\s*\)/);
    var schemaM=b.body.match(/@@schema\(\s*"([^"]+)"\s*\)/);
    var table=newTable(mapM?mapM[1]:b.name,schemaM?schemaM[1]:null);
    addTable(model,table,text,b.offset);
    tableOfModel[b.name]=table;
    b._table=table;b._fields=Object.create(null);b._pending=[];
    b.body.split("\n").forEach(function(rawLine){
      var line=trim(rawLine);
      if(!line)return;
      if(/^@@/.test(line)){
        var bm;
        if((bm=line.match(/^@@(id|unique|index)\(\s*\[([^\]]*)\]\s*(?:,[\s\S]*)?\)\s*$/)))
          b._pending.push({kind:bm[1],cols:parseNameList(bm[2])});
        else if(/^@@(map|schema)\(/.test(line)){/* handled above */}
        else if(/^@@ignore\b/.test(line))model.warnings.push("Model "+b.name+" is @@ignore-d in Prisma — it is still modelled here; drop it from the paste if it should not exist.");
        else fail("Unsupported Prisma block attribute \""+line.slice(0,80)+"\" on model "+b.name+" — supported: @@id, @@unique, @@index, @@map, @@schema.",text,b.offset);
        return;
      }
      var fm=line.match(/^([A-Za-z_][\w]*)\s+([A-Za-z_][\w]*)(\[\]|\?)?\s*([\s\S]*)$/);
      if(!fm){
        if(/\sUnsupported\(/.test(line))
          fail("Prisma Unsupported(...) field in model "+b.name+" cannot be modelled: \""+line.slice(0,90)+"\" — give it a concrete type.",text,b.offset);
        fail("Cannot parse Prisma field \""+line.slice(0,100)+"\" in model "+b.name+" — expected: name Type @attrs.",text,b.offset);
      }
      var fname=fm[1],ftype=fm[2],mod=fm[3]||"",attrs=fm[4]||"";
      if(/@ignore\b/.test(attrs)){model.warnings.push("Field "+b.name+"."+fname+" is @ignore-d — skipped, not a column.");return;}
      var isModel=!!modelNames[ftype],isEnum=!!enumNames[ftype],isScalar=Object.prototype.hasOwnProperty.call(PRISMA_SCALARS,ftype);
      if(!isModel&&!isEnum&&!isScalar)
        fail("Field "+b.name+"."+fname+" has unknown type \""+ftype+"\" — not a Prisma scalar, enum or model in this paste. Define the model/enum or fix the type.",text,b.offset);
      if(isModel){
        var relArgs=prismaAttrArgs(attrs,"relation");
        var rel={fromModel:b.name,field:fname,toModel:ftype,list:mod==="[]",optional:mod==="?",
          fields:null,references:null,onDelete:null,onUpdate:null,name:null};
        if(relArgs!=null){
          var fld=relArgs.match(/fields\s*:\s*\[([^\]]*)\]/);
          var ref=relArgs.match(/references\s*:\s*\[([^\]]*)\]/);
          if(fld)rel.fields=parseNameList(fld[1]);
          if(ref)rel.references=parseNameList(ref[1]);
          var actMap={Cascade:"CASCADE",Restrict:"RESTRICT",NoAction:"NO ACTION",SetNull:"SET NULL",SetDefault:"SET DEFAULT"};
          var od=relArgs.match(/onDelete\s*:\s*([A-Za-z]+)/),ou=relArgs.match(/onUpdate\s*:\s*([A-Za-z]+)/);
          if(od){if(!actMap[od[1]])fail("Unknown onDelete action \""+od[1]+"\" on "+b.name+"."+fname+".",text,b.offset);rel.onDelete=actMap[od[1]];}
          if(ou){if(!actMap[ou[1]])fail("Unknown onUpdate action \""+ou[1]+"\" on "+b.name+"."+fname+".",text,b.offset);rel.onUpdate=actMap[ou[1]];}
          var nm=relArgs.match(/(?:^|,)\s*(?:name\s*:\s*)?"([^"]+)"/);
          if(nm)rel.name=nm[1];
        }
        relations.push(rel);
        b._fields[fname]={relation:rel};
        return;
      }
      var colName=fname;
      var mapArgs=prismaAttrArgs(attrs,"map");
      if(mapArgs!=null){var mm2=mapArgs.match(/"([^"]*)"/);if(mm2)colName=mm2[1];}
      var type=isEnum?ftype:PRISMA_SCALARS[ftype];
      var dbM=attrs.match(/@db\.([A-Za-z_][\w]*)(?:\(\s*([\d\s,]+)\))?/);
      if(dbM){
        if(!Object.prototype.hasOwnProperty.call(PRISMA_DB_TYPES,dbM[1]))
          model.warnings.push("@db."+dbM[1]+" on "+b.name+"."+fname+" is not mapped — base type "+type+" kept; check the DDL type for your database.");
        else type=PRISMA_DB_TYPES[dbM[1]]+(dbM[2]?"("+dbM[2].replace(/\s+/g,"")+")":"");
      }
      if(mod==="[]")type+="[]";
      var col=newCol(colName,type);
      col.notNull=mod!=="?";
      if(/@id\b/.test(attrs)){col.pk=true;col.notNull=true;}
      if(/@unique\b/.test(attrs))col.unique=true;
      if(/@updatedAt\b/.test(attrs))col.note="Prisma @updatedAt (maintained by the Prisma client, not a database default)";
      var defArgs=prismaAttrArgs(attrs,"default");
      if(defArgs!=null){
        var d=trim(defArgs);
        if(/^autoincrement\(\)$/.test(d))col.autoIncrement=true;
        else if(/^now\(\)$/.test(d)){col.defaultKind="now";col["default"]="CURRENT_TIMESTAMP";}
        else if(/^uuid\(\)$/.test(d)){col.defaultKind="uuid";col["default"]="gen_random_uuid()";}
        else if(/^cuid\(\)$/.test(d)){col.defaultKind="cuid";col["default"]=null;
          model.warnings.push(b.name+"."+fname+" defaults to cuid() in the Prisma client — no database default exists, so DDL carries none.");}
        else if(/^dbgenerated\(/.test(d)){
          var dg=d.match(/^dbgenerated\(\s*"([\s\S]*)"\s*\)$/);
          if(!dg)fail("Cannot parse @default(dbgenerated(...)) on "+b.name+"."+fname+".",text,b.offset);
          col["default"]=dg[1];
        }
        else if(/^"(?:[^"\\]|\\.)*"$/.test(d))col["default"]="'"+d.slice(1,-1).replace(/\\"/g,'"').replace(/'/g,"''")+"'";
        else if(/^-?\d+(\.\d+)?$/.test(d)||/^(true|false)$/.test(d))col["default"]=d;
        else if(isEnum&&/^[A-Za-z_][\w]*$/.test(d)){
          var en=model.enums.filter(function(e){return e.name===ftype;})[0];
          if(en&&!en.values.some(function(v){return v.name===d;}))
            fail("Default \""+d+"\" on "+b.name+"."+fname+" is not a value of enum "+ftype+" ("+en.values.map(function(v){return v.name;}).join(", ")+").",text,b.offset);
          col["default"]="'"+d+"'";
        }
        else fail("Unsupported @default("+d+") on "+b.name+"."+fname+" — supported: autoincrement(), now(), uuid(), cuid(), dbgenerated(\"...\"), literals and enum values.",text,b.offset);
      }
      addCol(table,col,text,b.offset);
      b._fields[fname]={col:col};
    });
    b._pending.forEach(function(p){
      var cols=p.cols.map(function(cn){
        var f=b._fields[cn];
        if(!f||!f.col)fail("@@" +p.kind+" on model "+b.name+" names \""+cn+"\", which is not a scalar field of the model.",text,b.offset);
        return f.col.name;
      });
      if(p.kind==="id")cols.forEach(function(cn){
        table.cols.filter(function(c){return c.name===cn;})[0].pk=true;});
      else if(p.kind==="unique"){
        if(cols.length===1)table.cols.filter(function(c){return c.name===cols[0];})[0].unique=true;
        table.uniques.push(cols);
      }
      else table.indexes.push({name:null,cols:cols,unique:false,type:null});
    });
  });
  var consumed=Object.create(null);
  relations.forEach(function(rel){
    var key=rel.fromModel+"."+rel.field;
    if(consumed[key])return;
    var fromTable=tableOfModel[rel.fromModel],toTable=tableOfModel[rel.toModel];
    if(rel.fields&&rel.fields.length){
      var fromBlock=modelNames[rel.fromModel],toBlock=modelNames[rel.toModel];
      var fkCols=rel.fields.map(function(cn){
        var f=fromBlock._fields[cn];
        if(!f||!f.col)fail("@relation on "+rel.fromModel+"."+rel.field+" lists fields: ["+rel.fields.join(", ")+"] but \""+cn+"\" is not a scalar field of "+rel.fromModel+".",text,fromBlock.offset);
        return f.col.name;
      });
      var refCols=(rel.references&&rel.references.length?rel.references:[]).map(function(cn){
        var f=toBlock._fields[cn];
        if(!f||!f.col)fail("@relation on "+rel.fromModel+"."+rel.field+" references \""+cn+"\", which is not a scalar field of "+rel.toModel+".",text,fromBlock.offset);
        return f.col.name;
      });
      if(!refCols.length){
        refCols=toTable.cols.filter(function(c){return c.pk;}).map(function(c){return c.name;});
        if(!refCols.length)fail("@relation on "+rel.fromModel+"."+rel.field+" has no references: [...] and "+rel.toModel+" has no @id to point at.",text,fromBlock.offset);
      }
      addFk(model,fromTable,{cols:fkCols,refTable:tableKey(toTable),refCols:refCols,
        onDelete:rel.onDelete,onUpdate:rel.onUpdate,name:rel.name});
      consumed[key]=1;
      return;
    }
    var back=relations.filter(function(r){
      return r.fromModel===rel.toModel&&r.toModel===rel.fromModel&&!(r.fields&&r.fields.length)&&!consumed[r.fromModel+"."+r.field]&&r!==rel;
    })[0];
    var owning=relations.filter(function(r){
      return r.fromModel===rel.toModel&&r.toModel===rel.fromModel&&(r.fields&&r.fields.length);
    })[0];
    if(owning)return;
    if(rel.list&&back&&back.list){
      var aPk=fromTable.cols.filter(function(c){return c.pk;}).map(function(c){return c.name;});
      var bPk=toTable.cols.filter(function(c){return c.pk;}).map(function(c){return c.name;});
      if(!aPk.length||!bPk.length)
        fail("Implicit many-to-many "+rel.fromModel+"."+rel.field+" <-> "+rel.toModel+"."+back.field+" needs an @id on both models.",text,modelNames[rel.fromModel].offset);
      addRef(model,{fromTable:tableKey(fromTable),fromCols:aPk,toTable:tableKey(toTable),toCols:bPk,m2m:true,name:rel.name,onDelete:null,onUpdate:null});
      model.warnings.push("Implicit many-to-many "+rel.fromModel+" <-> "+rel.toModel+": Prisma creates a hidden join table; DDL export creates an explicit junction table.");
      consumed[key]=1;consumed[rel.toModel+"."+back.field]=1;
      return;
    }
    if(rel.list&&back&&!back.list)return;
    if(!rel.list&&back&&back.list)
      fail("Relation "+rel.fromModel+"."+rel.field+" has no @relation(fields: [...], references: [...]) — Prisma needs the scalar FK declared on this side, e.g. "+rel.toModel.toLowerCase()+"Id Int plus @relation(fields: ["+rel.toModel.toLowerCase()+"Id], references: [id]).",text,modelNames[rel.fromModel].offset);
    if(back&&!rel.list&&!back.list)
      fail("One-to-one relation "+rel.fromModel+"."+rel.field+" / "+rel.toModel+"."+back.field+" declares no @relation(fields: [...]) on either side — one side must own the FK scalar.",text,modelNames[rel.fromModel].offset);
    fail("Relation "+rel.fromModel+"."+rel.field+" -> "+rel.toModel+" has no matching back-relation and no @relation(fields: [...]) — add the opposite field on "+rel.toModel+" or declare the FK fields.",text,modelNames[rel.fromModel].offset);
  });
  return finalize(model,true);
}

/* ---------------- format detection ---------------- */
function detectFormat(text){
  var s=String(text||"");
  if(/\bcreate\s+(table|type|unique\s+index|index|view|sequence|schema|extension|function|trigger)\b/i.test(s)||/\balter\s+table\b/i.test(s)||/^\s*(select|insert|update|delete|drop|grant)\b/i.test(s))return"sql";
  if(/\bmodel\s+[A-Za-z_][\w]*\s*\{/.test(s)||/\b(datasource|generator)\s+[A-Za-z_][\w]*\s*\{/.test(s))return"prisma";
  if(/^\s*Table\s+["`\w]/im.test(s)||/^\s*Ref\s*:/im.test(s)||/^\s*Enum\s+\w+\s*\{/im.test(s))return"dbml";
  return null;
}
function parse(text,fmt){
  text=String(text||"");
  if(!trim(text))throw new Error("Paste a schema first — DBML (Table orders { ... }), SQL CREATE TABLE statements, or Prisma models.");
  fmt=fmt&&fmt!=="auto"?fmt:detectFormat(text);
  if(!fmt)throw new Error("Could not tell which format this is — no CREATE TABLE, Prisma model or DBML Table block found. Pick the format explicitly or check the paste.");
  if(fmt==="sql")return parseSQL(text);
  if(fmt==="dbml")return parseDBML(text);
  if(fmt==="prisma")return parsePrisma(text);
  throw new Error("Unknown format \""+fmt+"\" — use auto, dbml, sql or prisma.");
}

/* ---------------- DDL export ---------------- */
var DIALECTS=["postgres","snowflake","bigquery","mysql","sqlite"];
function quoteIdent(name,dialect){
  if(dialect==="bigquery")return"`"+String(name).replace(/\\/g,"\\\\").replace(/`/g,"\\`")+"`";
  if(dialect==="mysql")return"`"+String(name).replace(/`/g,"``")+"`";
  return'"'+String(name).replace(/"/g,'""')+'"';
}
function quoteQualified(qualified,dialect){
  return splitQualified(qualified).map(function(p){return quoteIdent(p,dialect);}).join(".");
}
function mapType(col,dialect,model,notes){
  var p=typeParts(col.type),base=p.base,params=p.params;
  var enumDef=model.enums.filter(function(e){return e.name.toLowerCase()===base;})[0];
  if(enumDef&&!p.array){
    if(dialect==="postgres")return quoteQualified((enumDef.schema?enumDef.schema+".":"")+enumDef.name,dialect);
    if(dialect==="mysql")return"ENUM("+enumDef.values.map(function(v){return"'"+v.name.replace(/'/g,"''")+"'";}).join(", ")+")";
    notes.push("Enum "+enumDef.name+" has no native type in "+dialect+" — column "+col.name+" is text; add a CHECK if you need the value list enforced.");
    return dialect==="bigquery"?"STRING":dialect==="snowflake"?"VARCHAR":"TEXT";
  }
  if(/^(enum|set)\(/.test(col.type)){
    if(dialect==="mysql")return col.type.toUpperCase();
    notes.push("Type "+col.type+" on "+col.name+" has no native "+dialect+" equivalent — stored as text; add a CHECK if the value list must be enforced.");
    return dialect==="bigquery"?"STRING":dialect==="snowflake"?"VARCHAR":"TEXT";
  }
  if(p.angle){
    if(dialect==="bigquery")return col.type.toUpperCase().replace(/\s+/g,"");
    notes.push("Type "+col.type+" on "+col.name+" has no direct "+dialect+" equivalent — mapped to JSON-ish storage; reshape before relying on it.");
    return dialect==="postgres"?"JSONB":dialect==="snowflake"?"VARIANT":dialect==="mysql"?"JSON":"TEXT";
  }
  var inner=mapScalar(base,params,dialect,col,notes);
  if(p.array){
    if(dialect==="postgres")return inner+"[]";
    if(dialect==="bigquery")return"ARRAY<"+inner+">";
    if(dialect==="snowflake")return"ARRAY";
    notes.push("Array column "+col.name+" ("+col.type+") is stored as "+(dialect==="mysql"?"JSON":"TEXT")+" in "+dialect+" — no native array type.");
    return dialect==="mysql"?"JSON":"TEXT";
  }
  return inner;
}
function mapScalar(base,params,dialect,col,notes){
  var unsigned=/ unsigned$/.test(base);base=base.replace(/ unsigned$/,"");
  var P=params?"("+params+")":"";
  switch(base){
    case "int":case "integer":case "int4":
      return dialect==="bigquery"?"INT64":dialect==="sqlite"?"INTEGER":"INT"+(unsigned&&dialect==="mysql"?" UNSIGNED":"");
    case "bigint":case "int8":case "long":
      return dialect==="bigquery"?"INT64":dialect==="sqlite"?"INTEGER":"BIGINT"+(unsigned&&dialect==="mysql"?" UNSIGNED":"");
    case "smallint":case "int2":
      return dialect==="bigquery"?"INT64":dialect==="sqlite"?"INTEGER":"SMALLINT";
    case "tinyint":
      return dialect==="bigquery"?"INT64":dialect==="sqlite"?"INTEGER":dialect==="postgres"?"SMALLINT":"TINYINT";
    case "decimal":case "numeric":case "number":{
      var dp=params?params.split(",").map(function(x){return parseInt(x,10);}):null;
      if(dp&&dialect==="bigquery"&&(dp[0]>38||(dp[1]||0)>9)){notes.push("Decimal("+params+") on "+col.name+" exceeds BigQuery NUMERIC(38,9) — emitted as BIGNUMERIC.");return"BIGNUMERIC";}
      if(dp&&dialect==="snowflake"&&(dp[0]>38||(dp[1]||0)>38)){notes.push("Decimal("+params+") on "+col.name+" exceeds Snowflake NUMBER(38,38) — capped; larger values overflow/round.");return"NUMBER("+Math.min(dp[0],38)+","+Math.min(dp[1]||0,38)+")";}
      if(dp&&dialect==="mysql"&&(dp[0]>65||(dp[1]||0)>30)){notes.push("Decimal("+params+") on "+col.name+" exceeds MySQL DECIMAL(65,30) — capped.");return"DECIMAL("+Math.min(dp[0],65)+","+Math.min(dp[1]||0,30)+")";}
      if(dialect==="bigquery")return"NUMERIC"+P;
      if(dialect==="snowflake")return"NUMBER"+(P||"(38,0)");
      if(dialect==="sqlite")return"NUMERIC"+P;
      return"DECIMAL"+P;}
    case "float":case "real":case "float4":
      return dialect==="bigquery"?"FLOAT64":dialect==="sqlite"?"REAL":dialect==="postgres"?"REAL":"FLOAT";
    case "double":case "double precision":case "float8":
      return dialect==="bigquery"?"FLOAT64":dialect==="sqlite"?"REAL":dialect==="postgres"?"DOUBLE PRECISION":"DOUBLE";
    case "varchar":case "character varying":
      if(dialect==="bigquery")return"STRING";
      if(dialect==="sqlite")return"TEXT";
      return"VARCHAR"+(P||(dialect==="mysql"?"(255)":""));
    case "char":case "character":
      if(dialect==="bigquery")return"STRING";
      if(dialect==="sqlite")return"TEXT";
      return"CHAR"+(P||"(1)");
    case "text":case "string":case "clob":
      return dialect==="bigquery"?"STRING":dialect==="snowflake"?"VARCHAR":"TEXT";
    case "boolean":case "bool":
      return dialect==="bigquery"?"BOOL":dialect==="sqlite"?"INTEGER":"BOOLEAN";
    case "date":return"DATE";
    case "time":case "time without time zone":return dialect==="sqlite"?"TEXT":"TIME";
    case "time with time zone":return dialect==="postgres"?"TIMETZ":dialect==="sqlite"?"TEXT":"TIME";
    case "timestamp":case "datetime":case "timestamp without time zone":
      return dialect==="snowflake"?"TIMESTAMP_NTZ":dialect==="sqlite"?"TEXT":dialect==="mysql"?"DATETIME":"TIMESTAMP";
    case "timestamp with time zone":case "timestamptz":
      return dialect==="snowflake"?"TIMESTAMP_TZ":dialect==="bigquery"?"TIMESTAMP":dialect==="sqlite"?"TEXT":dialect==="mysql"?"TIMESTAMP":"TIMESTAMPTZ";
    case "uuid":case "guid":
      if(dialect==="postgres")return"UUID";
      if(dialect==="mysql")return"CHAR(36)";
      if(dialect==="snowflake")return"VARCHAR(36)";
      if(dialect==="bigquery")return"STRING";
      return"TEXT";
    case "json":case "jsonb":
      if(dialect==="postgres")return base.toUpperCase();
      if(dialect==="snowflake")return"VARIANT";
      if(dialect==="bigquery")return"JSON";
      if(dialect==="mysql")return"JSON";
      return"TEXT";
    case "bytes":case "bytea":case "blob":case "binary":case "varbinary":
      if(dialect==="postgres")return"BYTEA";
      if(dialect==="snowflake")return"BINARY";
      if(dialect==="bigquery")return"BYTES";
      return"BLOB";
    case "money":
      if(dialect==="postgres")return"MONEY";
      return dialect==="sqlite"?"NUMERIC":"DECIMAL(19,4)";
    default:
      notes.push("Type "+col.type+" on "+col.name+" is kept as-is for "+dialect+" — verify it exists there.");
      return col.type.toUpperCase();
  }
}
function defaultSql(col,dialect,notes){
  if(col.autoIncrement)return null;
  if(col.defaultKind==="now")return dialect==="bigquery"?"CURRENT_TIMESTAMP()":"CURRENT_TIMESTAMP";
  if(col.defaultKind==="uuid"){
    if(dialect==="postgres")return"gen_random_uuid()";
    if(dialect==="mysql")return"(UUID())";
    if(dialect==="snowflake")return"UUID_STRING()";
    if(dialect==="bigquery")return"GENERATE_UUID()";
    notes.push("Column "+col.name+" defaults to a generated UUID — SQLite has no built-in generator, so no DEFAULT is emitted; generate it in the app.");
    return null;
  }
  if(col.defaultKind==="cuid")return null;
  var d=col["default"];
  if(d==null)return null;
  if(/autoincrement\s*\(/i.test(d))return null;
  return d;
}
function columnDDL(col,table,dialect,model,notes){
  var s="  "+quoteIdent(col.name,dialect)+" "+mapType(col,dialect,model,notes);
  var sqliteInlinePk=dialect==="sqlite"&&col.pk&&table.cols.filter(function(c){return c.pk;}).length===1;
  if(col.autoIncrement&&!/^(int|integer|bigint|smallint|tinyint|int2|int4|int8|long)(\(|\s|$)/.test(col.type)){
    notes.push("Column "+table.name+"."+col.name+" is autoincrement but typed "+col.type+" — identity/autoincrement needs an integer type, so none is emitted; fix the source type.");
  }else if(col.autoIncrement){
    if(dialect==="postgres")s+=" GENERATED BY DEFAULT AS IDENTITY";
    else if(dialect==="mysql")s+=" AUTO_INCREMENT";
    else if(dialect==="snowflake")s="  "+quoteIdent(col.name,dialect)+" NUMBER(38,0) AUTOINCREMENT";
    else if(dialect==="sqlite"&&sqliteInlinePk)s+=" PRIMARY KEY AUTOINCREMENT";
    else if(dialect==="bigquery")notes.push("Column "+table.name+"."+col.name+" is autoincrement in the source — BigQuery has no identity columns, so no default is emitted; generate keys in the load.");
    else if(dialect==="sqlite")notes.push("Column "+table.name+"."+col.name+" is autoincrement but not the sole primary key — SQLite only autoincrements an INTEGER PRIMARY KEY, so no AUTOINCREMENT is emitted.");
  }
  if(col.generated!=null){
    if(dialect==="postgres"||dialect==="mysql"||dialect==="sqlite")s+=" GENERATED ALWAYS AS ("+col.generated+") STORED";
    else notes.push("Generated column "+table.name+"."+col.name+" ("+col.generated+") is emitted as a plain column for "+dialect+" — recreate the generation expression there.");
  }
  if(col.notNull&&!sqliteInlinePk)s+=" NOT NULL";
  var def=defaultSql(col,dialect,notes);
  if(def!=null&&col.generated==null)s+=" DEFAULT "+def;
  var enumDef=model.enums.filter(function(e){return e.name.toLowerCase()===typeParts(col.type).base;})[0];
  if(enumDef&&dialect==="sqlite")
    s+=" CHECK ("+quoteIdent(col.name,dialect)+" IN ("+enumDef.values.map(function(v){return"'"+v.name.replace(/'/g,"''")+"'";}).join(", ")+"))";
  return s;
}
function fkConstraint(fk,dialect){
  var s=(fk.name?"CONSTRAINT "+quoteIdent(fk.name,dialect)+" ":"")+
    "FOREIGN KEY ("+fk.cols.map(function(c){return quoteIdent(c,dialect);}).join(", ")+") REFERENCES "+
    quoteQualified(fk.refTable,dialect)+(fk.refCols&&fk.refCols.length?" ("+fk.refCols.map(function(c){return quoteIdent(c,dialect);}).join(", ")+")":"");
  if(dialect==="bigquery")return s+" NOT ENFORCED";
  if(fk.onDelete)s+=" ON DELETE "+fk.onDelete;
  if(fk.onUpdate)s+=" ON UPDATE "+fk.onUpdate;
  return s;
}
function createTableDDL(table,dialect,model,notes,opts){
  opts=opts||{};
  var lines=table.cols.map(function(c){return columnDDL(c,table,dialect,model,notes);});
  var pks=table.cols.filter(function(c){return c.pk;}).map(function(c){return c.name;});
  var sqliteInlinePk=dialect==="sqlite"&&pks.length===1&&table.cols.filter(function(c){return c.pk;})[0].autoIncrement;
  if(pks.length&&!sqliteInlinePk)
    lines.push("  PRIMARY KEY ("+pks.map(function(c){return quoteIdent(c,dialect);}).join(", ")+")"+(dialect==="bigquery"?" NOT ENFORCED":""));
  if(dialect==="bigquery"){
    table.cols.filter(function(c){return c.unique;}).forEach(function(c){
      notes.push("UNIQUE on "+table.name+"."+c.name+" is not enforced by BigQuery — dropped from DDL, enforce it in the load/tests.");});
    table.uniques.forEach(function(u){
      notes.push("UNIQUE ("+u.join(", ")+") on "+table.name+" is not enforced by BigQuery — dropped from DDL.");});
    table.checks.forEach(function(c){
      notes.push("CHECK ("+c.expr+") on "+table.name+" has no BigQuery equivalent — dropped from DDL, enforce it in the load/tests.");});
  }else{
    table.cols.filter(function(c){return c.unique&&!(pks.length===1&&pks[0]===c.name);}).forEach(function(c){
      lines.push("  UNIQUE ("+quoteIdent(c.name,dialect)+")");});
    table.uniques.forEach(function(u){
      if(u.length===1&&table.cols.some(function(c){return c.name===u[0]&&c.unique;}))return;
      lines.push("  UNIQUE ("+u.map(function(c){return quoteIdent(c,dialect);}).join(", ")+")");});
    table.checks.forEach(function(c){
      lines.push("  "+(c.name?"CONSTRAINT "+quoteIdent(c.name,dialect)+" ":"")+"CHECK ("+c.expr+")");});
  }
  if(!opts.deferFks)table.fks.forEach(function(fk){lines.push("  "+fkConstraint(fk,dialect));});
  return"CREATE TABLE "+quoteQualified(tableKey(table),dialect)+" (\n"+lines.join(",\n")+"\n);";
}
function toDDL(model,dialect){
  dialect=dialect||"postgres";
  if(DIALECTS.indexOf(dialect)<0)throw new Error("Unknown dialect \""+dialect+"\" — use "+DIALECTS.join(", ")+".");
  var notes=[],out=[];
  if(dialect==="postgres"){
    model.enums.forEach(function(e){
      out.push("CREATE TYPE "+quoteQualified((e.schema?e.schema+".":"")+e.name,dialect)+" AS ENUM ("+
        e.values.map(function(v){return"'"+v.name.replace(/'/g,"''")+"'";}).join(", ")+");");
    });
  }
  var topo=topoOrder(model),byKey=Object.create(null);
  model.tables.forEach(function(t){byKey[tableKey(t)]=t;});
  var deferFks=topo.cyclic.length>0&&dialect!=="sqlite";
  if(topo.cyclic.length)
    notes.push("Circular foreign keys among "+topo.cyclic.join(", ")+" — "+
      (dialect==="sqlite"?"SQLite cannot add FKs after CREATE TABLE, so they stay inline; load with PRAGMA foreign_keys=OFF or deferrable constraints."
        :"tables are created first and FKs added with ALTER TABLE afterwards."));
  topo.order.forEach(function(k){out.push(createTableDDL(byKey[k],dialect,model,notes,{deferFks:deferFks}));});
  if(deferFks){
    topo.order.forEach(function(k){
      byKey[k].fks.forEach(function(fk){
        out.push("ALTER TABLE "+quoteQualified(k,dialect)+" ADD "+fkConstraint(fk,dialect)+";");
      });
    });
  }
  model.refs.filter(function(r){return r.m2m;}).forEach(function(r){
    var a=splitQualified(r.fromTable).pop(),b=splitQualified(r.toTable).pop();
    var fromT=byKey[r.fromTable],toT=byKey[r.toTable];
    var jtName=a+"_"+b,jn=2;
    while(model.tables.some(function(t){return tableKey(t)===jtName;}))jtName=a+"_"+b+"_"+(jn++);
    var jt=newTable(jtName,null);
    var aPrefix=a===b?"from_"+a:a,bPrefix=a===b?"to_"+b:b;
    var mkCols=function(cols,prefix,srcT){
      return cols.map(function(cn){
        var src=srcT.cols.filter(function(c){return c.name===cn;})[0];
        var nc=newCol(prefix+"_"+cn,src?src.type:"bigint");nc.pk=true;nc.notNull=true;
        jt.cols.push(nc);return nc.name;
      });
    };
    var aCols=mkCols(r.fromCols,aPrefix,fromT),bCols=mkCols(r.toCols,bPrefix,toT);
    jt.fks.push({cols:aCols,refTable:r.fromTable,refCols:r.fromCols.slice(),onDelete:"CASCADE",onUpdate:null,name:null});
    jt.fks.push({cols:bCols,refTable:r.toTable,refCols:r.toCols.slice(),onDelete:"CASCADE",onUpdate:null,name:null});
    out.push("-- Junction table for the many-to-many between "+r.fromTable+" and "+r.toTable+"\n"+
      createTableDDL(jt,dialect,model,notes,{}));
  });
  model.tables.forEach(function(t){
    t.indexes.forEach(function(ix){
      if(dialect==="bigquery"||dialect==="snowflake"){
        notes.push("Index "+(ix.name||"("+ix.cols.join(", ")+")")+" on "+t.name+" is not emitted for "+dialect+" (no secondary indexes"+(dialect==="snowflake"?" — consider clustering":"")+").");
        return;
      }
      var iname=ix.name||("idx_"+t.name+"_"+ix.cols.join("_"));
      out.push("CREATE "+(ix.unique?"UNIQUE ":"")+"INDEX "+quoteIdent(iname,dialect)+" ON "+
        quoteQualified(tableKey(t),dialect)+" ("+ix.cols.map(function(c){return quoteIdent(c,dialect);}).join(", ")+");");
    });
  });
  var header=model.warnings.concat(notes).map(function(w){return"-- NOTE: "+w;});
  return (header.length?header.join("\n")+"\n\n":"")+out.join("\n\n")+"\n";
}

/* ---------------- DBML export ---------------- */
function dbmlIdent(name){
  return /^[A-Za-z_][\w]*$/.test(name)?name:'"'+String(name).replace(/"/g,'""')+'"';
}
function toDBML(model){
  var out=[];
  model.enums.forEach(function(e){
    out.push("Enum "+dbmlIdent(e.name)+" {\n"+e.values.map(function(v){
      return"  "+dbmlIdent(v.name)+(v.note?" [note: '"+String(v.note).replace(/'/g,"''")+"']":"");
    }).join("\n")+"\n}");
  });
  model.tables.forEach(function(t){
    var lines=t.cols.map(function(c){
      var attrs=[];
      if(c.pk)attrs.push("pk");
      if(c.autoIncrement)attrs.push("increment");
      if(c.notNull&&!c.pk)attrs.push("not null");
      if(c.unique)attrs.push("unique");
      if(c.defaultKind==="now")attrs.push("default: `now()`");
      else if(c.defaultKind==="uuid")attrs.push("default: `gen_random_uuid()`");
      else if(c["default"]!=null){
        var d=c["default"];
        if(/^'/.test(d)||/^-?\d/.test(d)||/^(true|false)$/i.test(d))attrs.push("default: "+d);
        else attrs.push("default: `"+d+"`");
      }
      if(c.generated!=null)attrs.push("note: 'generated: "+String(c.generated).replace(/'/g,"''")+"'");
      else if(c.note)attrs.push("note: '"+String(c.note).replace(/'/g,"''")+"'");
      var type=/^[a-z][a-z0-9_]*(\(\d+(,\d+)?\))?(\[\])?(<.*>)?$/.test(c.type)?c.type:'"'+c.type+'"';
      return"  "+dbmlIdent(c.name)+" "+type+(attrs.length?" ["+attrs.join(", ")+"]":"");
    });
    t.checks.forEach(function(c){lines.push("  // check: "+c.expr);});
    var idxLines=[];
    t.uniques.forEach(function(u){
      if(u.length===1&&t.cols.some(function(c){return c.name===u[0]&&c.unique;}))return;
      idxLines.push("    ("+u.map(dbmlIdent).join(", ")+") [unique]");
    });
    t.indexes.forEach(function(ix){
      var attrs=[];
      if(ix.unique)attrs.push("unique");
      if(ix.name)attrs.push("name: '"+ix.name.replace(/'/g,"''")+"'");
      if(ix.type)attrs.push("type: "+ix.type);
      idxLines.push("    ("+ix.cols.map(dbmlIdent).join(", ")+")"+(attrs.length?" ["+attrs.join(", ")+"]":""));
    });
    if(idxLines.length){lines.push("  indexes {");lines=lines.concat(idxLines);lines.push("  }");}
    if(t.note)lines.push("  Note: '"+String(t.note).replace(/'/g,"''")+"'");
    out.push("Table "+(t.schema?dbmlIdent(t.schema)+".":"")+dbmlIdent(t.name)+" {\n"+lines.join("\n")+"\n}");
  });
  model.refs.forEach(function(r){
    var card=refCardinality(model,r);
    var op=r.m2m?"<>":card==="one-to-one"?"-":">";
    var ep=function(tbl,cols){
      var q=splitQualified(tbl).map(dbmlIdent).join(".");
      return cols.length===1?q+"."+dbmlIdent(cols[0]):q+".("+cols.map(dbmlIdent).join(", ")+")";
    };
    var attrs=[];
    if(r.onDelete)attrs.push("delete: "+r.onDelete.toLowerCase());
    if(r.onUpdate)attrs.push("update: "+r.onUpdate.toLowerCase());
    out.push("Ref"+(r.name?" "+r.name:"")+": "+ep(r.fromTable,r.fromCols)+" "+op+" "+ep(r.toTable,r.toCols)+
      (attrs.length?" ["+attrs.join(", ")+"]":""));
  });
  return out.join("\n\n")+"\n";
}

/* ---------------- Mermaid export ---------------- */
function mermaidEntity(name,used,notes){
  var base=splitQualified(name).join("_").replace(/[^\w]/g,"_");
  if(/^\d/.test(base))base="T_"+base;
  if(!base)base="entity";
  var cand=base,i=2;
  while(used[cand]){cand=base+"_"+(i++);}
  used[cand]=name;
  if(cand!==name&&notes)notes.push(name+" is drawn as "+cand+" (Mermaid entity names are letters/digits/underscores).");
  return cand;
}
function mermaidType(type){
  var p=typeParts(type);
  var base=p.base.replace(/\s+/g,"_");
  if(base==="character_varying")base="varchar";
  if(base==="double_precision")base="double";
  if(/timestamp/.test(base))base="timestamp";
  else if(/time/.test(base))base="time";
  base=base.replace(/[^\w]/g,"_");
  if(p.angle)base=base+"_of_"+p.angle.replace(/[<>]/g,"").replace(/[^\w]+/g,"_").replace(/^_+|_+$/g,"");
  if(p.array)base=base+"_array";
  return base||"string";
}
function mermaidAttrName(name){
  var s=String(name).replace(/[^\w]/g,"_");
  if(/^\d/.test(s))s="c_"+s;
  return s||"col";
}
function toMermaid(model){
  var notes=[],used=Object.create(null),entityOf=Object.create(null);
  model.tables.forEach(function(t){entityOf[tableKey(t)]=mermaidEntity(tableKey(t),used,notes);});
  var out=["erDiagram"];
  notes.forEach(function(n){out.push("  %% "+n);});
  model.refs.forEach(function(r){
    var fromE=entityOf[r.fromTable],toE=entityOf[r.toTable];
    if(!fromE||!toE){out.push("  %% external reference: "+r.fromTable+"."+r.fromCols.join(",")+" -> "+r.toTable+"."+r.toCols.join(","));return;}
    var card=refCardinality(model,r);
    var fromT=findTable(model,splitQualified(r.fromTable).pop(),null);
    var fkNullable=fromT&&r.fromCols.some(function(cn){
      var c=fromT.cols.filter(function(x){return x.name===cn;})[0];return c&&!c.notNull;});
    var label=((r.name?r.name+" ":"")+r.fromCols.join("+")).replace(/"/g,"'");
    if(r.m2m)out.push("  "+fromE+" }|--|{ "+toE+" : \""+label+"\"");
    else if(card==="one-to-one")out.push("  "+toE+" ||--"+(fkNullable?"o|":"||")+" "+fromE+" : \""+label+"\"");
    else out.push("  "+toE+" ||--"+(fkNullable?"o{":"|{")+" "+fromE+" : \""+label+"\"");
  });
  model.tables.forEach(function(t){
    out.push("  "+entityOf[tableKey(t)]+" {");
    var fkCols=Object.create(null);
    t.fks.forEach(function(fk){fk.cols.forEach(function(c){fkCols[c]=1;});});
    t.cols.forEach(function(c){
      var keys=[];
      if(c.pk)keys.push("PK");
      if(fkCols[c.name])keys.push("FK");
      if(c.unique&&!c.pk)keys.push("UK");
      var comment=c.note?String(c.note).replace(/"/g,"'").replace(/\s+/g," "):null;
      out.push("    "+mermaidType(c.type)+" "+mermaidAttrName(c.name)+
        (keys.length?" "+keys.join(", "):"")+(comment?" \""+comment+"\"":""));
    });
    out.push("  }");
  });
  return out.join("\n")+"\n";
}

/* ---------------- data dictionary ---------------- */
function mdCell(s){return String(s==null?"":s).replace(/\|/g,"\\|").replace(/\n/g," ");}
function toDictionary(model){
  var out=["# Data dictionary",""];
  if(model.warnings.length){
    out.push("## Warnings","");
    model.warnings.forEach(function(w){out.push("- "+w);});
    out.push("");
  }
  if(model.enums.length){
    out.push("## Enums","");
    model.enums.forEach(function(e){
      out.push("### "+e.name,"","Values: "+e.values.map(function(v){return"`"+v.name+"`";}).join(", "),"");
    });
  }
  var topo=topoOrder(model),byKey=Object.create(null);
  model.tables.forEach(function(t){byKey[tableKey(t)]=t;});
  topo.order.forEach(function(k){
    var t=byKey[k];
    out.push("## "+k,"");
    if(t.note)out.push(t.note,"");
    out.push("| Column | Type | Key | Nullable | Default | References | Notes |");
    out.push("|---|---|---|---|---|---|---|");
    t.cols.forEach(function(c){
      var keys=[c.pk?"PK":null,c.fk?"FK":null,c.unique?"UQ":null].filter(Boolean).join(", ");
      var def=c.autoIncrement?"autoincrement":c.defaultKind==="now"?"now()":
        c.defaultKind==="uuid"?"generated uuid":c["default"]||"";
      out.push("| "+mdCell(c.name)+" | "+mdCell(c.type)+" | "+keys+" | "+(c.notNull?"no":"yes")+
        " | "+mdCell(def)+" | "+(c.fk?mdCell(c.fk.table+"."+c.fk.col):"")+" | "+mdCell(c.note||"")+" |");
    });
    out.push("");
    t.fks.filter(function(fk){return fk.cols.length>1;}).forEach(function(fk){
      out.push("- Foreign key ("+fk.cols.join(", ")+") → "+fk.refTable+"("+fk.refCols.join(", ")+")"+
        (fk.onDelete?", on delete "+fk.onDelete:""));
    });
    t.uniques.forEach(function(u){out.push("- Unique ("+u.join(", ")+")");});
    t.indexes.forEach(function(ix){
      out.push("- "+(ix.unique?"Unique index":"Index")+(ix.name?" `"+ix.name+"`":"")+" on ("+ix.cols.join(", ")+")"+(ix.type?", "+ix.type:""));
    });
    t.checks.forEach(function(c){out.push("- Check"+(c.name?" `"+c.name+"`":"")+": `"+c.expr+"`");});
    if(t.fks.length||t.uniques.length||t.indexes.length||t.checks.length)out.push("");
  });
  if(model.refs.length){
    out.push("## Relationships","");
    model.refs.forEach(function(r){
      out.push("- "+r.fromTable+"."+r.fromCols.join(", ")+" → "+r.toTable+"."+r.toCols.join(", ")+
        " ("+refCardinality(model,r)+")");
    });
    out.push("");
  }
  out.push("## Load / delete order","");
  if(topo.cyclic.length)
    out.push("Circular references among "+topo.cyclic.join(", ")+" — no clean parent-first order exists; load with deferred constraints or nullable FKs filled in a second pass.","");
  out.push("Insert parents before children: "+topo.order.join(" → "));
  out.push("Delete in the reverse order: "+topo.order.slice().reverse().join(" → "),"");
  var anomalies=[];
  model.tables.forEach(function(t){
    if(!t.cols.some(function(c){return c.pk;}))
      anomalies.push(tableKey(t)+" has no primary key — upserts and SCD2 merges have nothing stable to join on.");
    t.cols.forEach(function(c){
      if(/(_at|_on|date|time)$/i.test(c.name)&&/^(varchar|text|char)/.test(c.type))
        anomalies.push(tableKey(t)+"."+c.name+" looks like a date/time stored as "+c.type+" — comparisons and range filters will misbehave.");
    });
  });
  if(anomalies.length){
    out.push("## Anomalies","");
    anomalies.forEach(function(a){out.push("- "+a);});
    out.push("");
  }
  return out.join("\n");
}

/* ---------------- migration diff ---------------- */
function diffModels(oldM,newM,dialect){
  dialect=dialect||"postgres";
  if(DIALECTS.indexOf(dialect)<0)throw new Error("Unknown dialect \""+dialect+"\".");
  var notes=[],up=[],down=[],warn=[];
  var oldBy=Object.create(null),newBy=Object.create(null);
  oldM.tables.forEach(function(t){oldBy[tableKey(t)]=t;});
  newM.tables.forEach(function(t){newBy[tableKey(t)]=t;});
  var q=function(n){return quoteIdent(n,dialect);};
  var qq=function(n){return quoteQualified(n,dialect);};
  var oldEnums=Object.create(null),newEnums=Object.create(null);
  oldM.enums.forEach(function(e){oldEnums[e.name]=e;});
  newM.enums.forEach(function(e){newEnums[e.name]=e;});
  Object.keys(newEnums).forEach(function(name){
    if(!oldEnums[name]){
      if(dialect==="postgres")up.push("CREATE TYPE "+q(name)+" AS ENUM ("+newEnums[name].values.map(function(v){return"'"+v.name.replace(/'/g,"''")+"'";}).join(", ")+");");
      else up.push("-- new enum "+name+" ("+newEnums[name].values.map(function(v){return v.name;}).join(", ")+") — no native enum type in "+dialect);
      down.unshift(dialect==="postgres"?"DROP TYPE "+q(name)+";":"-- drop enum "+name);
      return;
    }
    oldEnums[name].values.forEach(function(v){
      if(!newEnums[name].values.some(function(x){return x.name===v.name;})){
        up.push("-- enum "+name+" loses value '"+v.name+"' — recreating the type and rewriting dependent columns is manual; rows holding '"+v.name+"' must be migrated first");
        down.unshift("-- restore enum value '"+v.name+"' on "+name+" manually");
        warn.push("Removing enum value '"+v.name+"' from "+name+" breaks rows/readers still using it.");
      }
    });
    newEnums[name].values.forEach(function(v){
      if(!oldEnums[name].values.some(function(x){return x.name===v.name;})){
        up.push(dialect==="postgres"?"ALTER TYPE "+q(name)+" ADD VALUE '"+v.name.replace(/'/g,"''")+"';"
          :"-- enum "+name+" gains value '"+v.name+"' — update the CHECK/ENUM list in "+dialect);
        down.unshift("-- enum value '"+v.name+"' cannot be removed from "+name+" without recreating the type");
        warn.push("Adding enum value '"+v.name+"' to "+name+" cannot run inside a transaction block on older Postgres.");
      }
    });
  });
  topoOrder(newM).order.forEach(function(k){
    if(oldBy[k])return;
    up.push(createTableDDL(newBy[k],dialect,newM,notes,{}));
    newBy[k].indexes.forEach(function(ix){
      if(dialect==="bigquery"||dialect==="snowflake"){up.push("-- index on "+k+"("+ix.cols.join(", ")+") — not emitted for "+dialect);return;}
      var iname=ix.name||("idx_"+newBy[k].name+"_"+ix.cols.join("_"));
      up.push("CREATE "+(ix.unique?"UNIQUE ":"")+"INDEX "+q(iname)+" ON "+qq(k)+" ("+ix.cols.map(q).join(", ")+");");
    });
    down.unshift("DROP TABLE "+qq(k)+";");
  });
  Object.keys(newBy).forEach(function(k){
    var o=oldBy[k];if(!o)return;
    var nt=newBy[k],oCols=Object.create(null),nCols=Object.create(null);
    o.cols.forEach(function(c){oCols[c.name]=c;});
    nt.cols.forEach(function(c){nCols[c.name]=c;});
    nt.cols.forEach(function(c){
      var oc=oCols[c.name];
      if(!oc){
        up.push("ALTER TABLE "+qq(k)+" ADD COLUMN "+trim(columnDDL(c,nt,dialect,newM,notes))+";");
        if(c.unique&&!c.pk)up.push(dialect==="bigquery"?"-- UNIQUE on "+k+"."+c.name+" is not enforced by BigQuery — enforce it in the load"
          :"ALTER TABLE "+qq(k)+" ADD CONSTRAINT "+q("uq_"+nt.name+"_"+c.name)+" UNIQUE ("+q(c.name)+");");
        down.unshift("ALTER TABLE "+qq(k)+" DROP COLUMN "+q(c.name)+";");
        if(c.notNull&&c["default"]==null&&!c.autoIncrement)
          warn.push("Adding NOT NULL column "+k+"."+c.name+" with no default fails on a non-empty table — add it nullable, backfill, then set NOT NULL.");
        else if(c.notNull)warn.push("Adding NOT NULL column "+k+"."+c.name+" rewrites/locks the table on some engines — check the online-DDL path for "+dialect+".");
        return;
      }
      if(normType(oc.type)!==normType(c.type)){
        var newType=mapType(c,dialect,newM,notes);
        if(dialect==="snowflake")
          up.push("ALTER TABLE "+qq(k)+" ALTER COLUMN "+q(c.name)+" SET DATA TYPE "+newType+";");
        else if(dialect==="postgres")
          up.push("ALTER TABLE "+qq(k)+" ALTER COLUMN "+q(c.name)+" TYPE "+newType+";");
        else if(dialect==="mysql")
          up.push("ALTER TABLE "+qq(k)+" MODIFY COLUMN "+trim(columnDDL(c,nt,dialect,newM,notes))+";");
        else up.push("-- type change "+k+"."+c.name+" "+oc.type+" -> "+c.type+": "+dialect+" needs a table rebuild / new column + backfill; not emitted automatically.");
        down.unshift("-- revert type of "+k+"."+c.name+" to "+oc.type+" manually (data may not convert back)");
        warn.push("Changing type of "+k+"."+c.name+" ("+oc.type+" -> "+c.type+") can lock and rewrite the table and fail on unconvertible rows.");
      }
      if(oc.notNull!==c.notNull){
        if(c.notNull){
          up.push(dialect==="mysql"?"ALTER TABLE "+qq(k)+" MODIFY COLUMN "+trim(columnDDL(c,nt,dialect,newM,notes))+";"
            :dialect==="sqlite"||dialect==="bigquery"?"-- set NOT NULL on "+k+"."+c.name+" manually in "+dialect
            :"ALTER TABLE "+qq(k)+" ALTER COLUMN "+q(c.name)+" SET NOT NULL;");
          warn.push("SET NOT NULL on "+k+"."+c.name+" scans the table and fails if any NULLs exist — backfill first.");
        }else{
          up.push(dialect==="mysql"?"ALTER TABLE "+qq(k)+" MODIFY COLUMN "+trim(columnDDL(c,nt,dialect,newM,notes))+";"
            :dialect==="sqlite"||dialect==="bigquery"?"-- drop NOT NULL on "+k+"."+c.name+" manually in "+dialect
            :"ALTER TABLE "+qq(k)+" ALTER COLUMN "+q(c.name)+" DROP NOT NULL;");
        }
        down.unshift("-- revert nullability of "+k+"."+c.name+" to "+(oc.notNull?"NOT NULL":"nullable"));
      }
    });
    o.cols.forEach(function(c){
      if(nCols[c.name])return;
      up.push("ALTER TABLE "+qq(k)+" DROP COLUMN "+q(c.name)+";");
      down.unshift("ALTER TABLE "+qq(k)+" ADD COLUMN "+trim(columnDDL(c,o,dialect,oldM,notes))+"; -- data in this column is NOT restored by the down migration");
      warn.push("Dropping column "+k+"."+c.name+" destroys its data and takes a lock — confirm nothing reads it.");
    });
    nt.cols.forEach(function(c){
      var oc=oCols[c.name];if(!oc)return;
      var od=oc.defaultKind==="now"?"CURRENT_TIMESTAMP":oc.defaultKind==="uuid"?"generated uuid":oc["default"];
      var nd=c.defaultKind==="now"?"CURRENT_TIMESTAMP":c.defaultKind==="uuid"?"generated uuid":c["default"];
      if(String(od==null?"":od)!==String(nd==null?"":nd)){
        var defVal=defaultSql(c,dialect,notes);
        if(dialect==="postgres"||dialect==="snowflake"||dialect==="bigquery")
          up.push("ALTER TABLE "+qq(k)+" ALTER COLUMN "+q(c.name)+(defVal!=null?" SET DEFAULT "+defVal+";":" DROP DEFAULT;"));
        else if(dialect==="mysql")
          up.push("ALTER TABLE "+qq(k)+" ALTER COLUMN "+q(c.name)+(defVal!=null?" SET DEFAULT "+defVal+";":" DROP DEFAULT;"));
        else up.push("-- default of "+k+"."+c.name+" changes "+(od==null?"(none)":od)+" -> "+(nd==null?"(none)":nd)+": SQLite needs a table rebuild");
        down.unshift("-- revert default of "+k+"."+c.name+" to "+(od==null?"(none)":od)+" manually");
      }
      if(!!oc.unique!==!!c.unique&&!(c.pk||oc.pk)){
        if(c.unique)up.push(dialect==="bigquery"?"-- UNIQUE on "+k+"."+c.name+" is not enforced by BigQuery — enforce it in the load"
          :"ALTER TABLE "+qq(k)+" ADD CONSTRAINT "+q("uq_"+nt.name+"_"+c.name)+" UNIQUE ("+q(c.name)+");");
        else up.push(dialect==="bigquery"?"-- UNIQUE on "+k+"."+c.name+" was never enforced by BigQuery"
          :dialect==="mysql"?"ALTER TABLE "+qq(k)+" DROP INDEX "+q("uq_"+nt.name+"_"+c.name)+"; -- constraint name assumed"
          :"ALTER TABLE "+qq(k)+" DROP CONSTRAINT "+q("uq_"+nt.name+"_"+c.name)+"; -- constraint name assumed");
        down.unshift("-- revert UNIQUE on "+k+"."+c.name+" manually");
        if(c.unique)warn.push("Adding UNIQUE on "+k+"."+c.name+" fails if duplicates exist.");
      }
    });
    var ckKey=function(ck){return ck.expr.replace(/\s+/g," ").toLowerCase();};
    nt.checks.forEach(function(ck){
      if(o.checks.some(function(x){return ckKey(x)===ckKey(ck);}))return;
      up.push(dialect==="bigquery"?"-- CHECK ("+ck.expr+") on "+k+" has no BigQuery equivalent — enforce it in the load"
        :"ALTER TABLE "+qq(k)+" ADD "+(ck.name?"CONSTRAINT "+q(ck.name)+" ":"")+"CHECK ("+ck.expr+");");
      down.unshift("-- drop CHECK ("+ck.expr+") on "+k+" manually (constraint name may be generated)");
      warn.push("Adding CHECK ("+ck.expr+") on "+k+" validates existing rows.");
    });
    o.checks.forEach(function(ck){
      if(nt.checks.some(function(x){return ckKey(x)===ckKey(ck);}))return;
      up.push(dialect==="bigquery"?"-- CHECK ("+ck.expr+") on "+k+" was never enforced by BigQuery"
        :"ALTER TABLE "+qq(k)+" DROP CONSTRAINT "+q(ck.name||("ck_"+o.name+"_check"))+"; -- constraint name assumed; check the real one");
      down.unshift("ALTER TABLE "+qq(k)+" ADD CHECK ("+ck.expr+");");
    });
    var oPk=o.cols.filter(function(c){return c.pk;}).map(function(c){return c.name;}).join(",");
    var nPk=nt.cols.filter(function(c){return c.pk;}).map(function(c){return c.name;}).join(",");
    if(oPk!==nPk){
      up.push("-- primary key of "+k+" changes ("+(oPk||"none")+" -> "+(nPk||"none")+") — manual steps: drop the old constraint, prove uniqueness, then add PRIMARY KEY ("+nPk+")");
      down.unshift("-- restore primary key of "+k+" to ("+(oPk||"none")+") manually");
      warn.push("Primary-key change on "+k+" is a table rewrite on most engines and breaks dependent FKs — plan a maintenance window.");
    }
    var fkKey=function(fk){return fk.cols.join(",")+"->"+fk.refTable+"("+fk.refCols.join(",")+")";};
    nt.fks.forEach(function(fk){
      if(o.fks.some(function(x){return fkKey(x)===fkKey(fk);}))return;
      if(dialect==="sqlite")up.push("-- add foreign key "+fkKey(fk)+" on "+k+": SQLite needs a table rebuild");
      else up.push("ALTER TABLE "+qq(k)+" ADD "+fkConstraint(fk,dialect)+";");
      down.unshift(dialect==="sqlite"?"-- remove foreign key "+fkKey(fk)+" on "+k+" via table rebuild"
        :"ALTER TABLE "+qq(k)+" DROP CONSTRAINT "+q(fk.name||("fk_"+nt.name+"_"+fk.cols.join("_")))+"; -- constraint name assumed; check the real one");
      warn.push("Adding FK "+fkKey(fk)+" validates every existing row in "+k+" and locks both tables — clean orphans first.");
    });
    o.fks.forEach(function(fk){
      if(nt.fks.some(function(x){return fkKey(x)===fkKey(fk);}))return;
      up.push(dialect==="sqlite"?"-- remove foreign key "+fkKey(fk)+" on "+k+": SQLite needs a table rebuild"
        :dialect==="mysql"?"ALTER TABLE "+qq(k)+" DROP FOREIGN KEY "+q(fk.name||("fk_"+o.name+"_"+fk.cols.join("_")))+"; -- constraint name assumed; check the real one"
        :"ALTER TABLE "+qq(k)+" DROP CONSTRAINT "+q(fk.name||("fk_"+o.name+"_"+fk.cols.join("_")))+"; -- constraint name assumed; check the real one");
      down.unshift(dialect==="sqlite"?"-- re-add foreign key "+fkKey(fk)+" on "+k+" via table rebuild"
        :"ALTER TABLE "+qq(k)+" ADD "+fkConstraint(fk,dialect)+";");
    });
    nt.indexes.forEach(function(ix){
      if(o.indexes.some(function(x){return x.cols.join(",")===ix.cols.join(",")&&!!x.unique===!!ix.unique;}))return;
      if(dialect==="bigquery"||dialect==="snowflake"){up.push("-- new index on "+k+"("+ix.cols.join(", ")+") — not emitted for "+dialect);return;}
      var iname=ix.name||("idx_"+nt.name+"_"+ix.cols.join("_"));
      up.push("CREATE "+(ix.unique?"UNIQUE ":"")+"INDEX "+(dialect==="postgres"?"CONCURRENTLY ":"")+q(iname)+" ON "+qq(k)+" ("+ix.cols.map(q).join(", ")+");");
      down.unshift("DROP INDEX "+q(iname)+(dialect==="mysql"?" ON "+qq(k):"")+";");
      if(dialect!=="postgres")warn.push("Creating index "+iname+" on "+k+" may lock writes in "+dialect+" — use the online/concurrent path if available.");
    });
    o.indexes.forEach(function(ix){
      if(nt.indexes.some(function(x){return x.cols.join(",")===ix.cols.join(",")&&!!x.unique===!!ix.unique;}))return;
      var iname=ix.name||("idx_"+o.name+"_"+ix.cols.join("_"));
      up.push(dialect==="bigquery"||dialect==="snowflake"?"-- index "+iname+" on "+k+" — no secondary index to drop in "+dialect
        :"DROP INDEX "+q(iname)+(dialect==="mysql"?" ON "+qq(k):"")+";");
      down.unshift("CREATE "+(ix.unique?"UNIQUE ":"")+"INDEX "+q(iname)+" ON "+qq(k)+" ("+ix.cols.map(q).join(", ")+");");
    });
  });
  topoOrder(oldM).order.slice().reverse().forEach(function(k){
    if(newBy[k])return;
    up.push("DROP TABLE "+qq(k)+";");
    down.unshift(createTableDDL(oldBy[k],dialect,oldM,notes,{})+" -- structure only; dropped data is NOT restored");
    warn.push("Dropping table "+k+" destroys its data — confirm nothing reads it and take a backup first.");
  });
  var out=["-- MIGRATION — UP ("+dialect+")",""];
  out=out.concat(up.length?up:["-- No structural differences."]);
  out.push("","-- MIGRATION — DOWN (reverses UP, in order)","");
  out=out.concat(down.length?down:["-- Nothing to reverse."]);
  var allWarn=warn.concat(notes);
  if(allWarn.length){
    out.push("","-- LOCK & SAFETY WARNINGS");
    allWarn.forEach(function(w){out.push("-- • "+w);});
  }
  return out.join("\n")+"\n";
}

/* ---------------- SVG rendering ---------------- */
function renderSVG(model){
  var tables=model.tables;
  var cols=Math.max(1,Math.ceil(Math.sqrt(tables.length)));
  var boxW=260,rowH=19,headH=28,gapX=70,gapY=46,pad=24,pos=Object.create(null);
  tables.forEach(function(t,i){
    pos[tableKey(t)]={x:pad+(i%cols)*(boxW+gapX),y:0,h:headH+t.cols.length*rowH+8};
  });
  var rowY=pad;
  for(var r=0;r*cols<tables.length;r++){
    var maxH=0;
    tables.slice(r*cols,(r+1)*cols).forEach(function(t){
      var p=pos[tableKey(t)];p.y=rowY;if(p.h>maxH)maxH=p.h;});
    rowY+=maxH+gapY;
  }
  var width=pad*2+cols*boxW+(cols-1)*gapX,height=rowY-gapY+pad;
  var s='<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'" viewBox="0 0 '+width+" "+height+'" font-family="ui-monospace,Menlo,Consolas,monospace">';
  s+='<rect width="100%" height="100%" fill="#fffdf7"/>';
  s+='<defs><marker id="erdArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#0e7a5f"/></marker></defs>';
  model.refs.forEach(function(ref){
    var a=pos[ref.fromTable],b=pos[ref.toTable];
    if(!a||!b)return;
    var card=refCardinality(model,ref);
    var label=ref.fromCols.join("+")+" ("+(card==="many-to-many"?"M:N":card==="one-to-one"?"1:1":"N:1")+")";
    if(ref.fromTable===ref.toTable){
      var x1=a.x+boxW,y1=a.y+headH+10,y2=a.y+headH+34;
      s+='<path d="M'+x1+","+y1+" C "+(x1+44)+","+y1+" "+(x1+44)+","+y2+" "+x1+","+y2+'" fill="none" stroke="#0e7a5f" stroke-width="1.6" marker-end="url(#erdArrow)"/>';
      s+='<text x="'+(x1+48)+'" y="'+((y1+y2)/2)+'" font-size="10" fill="#7d6c57">'+esc(label)+"</text>";
      return;
    }
    var aCx=a.x+boxW/2,bCx=b.x+boxW/2,fx,fy,tx,ty;
    if(Math.abs(aCx-bCx)>boxW/2){fx=aCx<bCx?a.x+boxW:a.x;tx=aCx<bCx?b.x:b.x+boxW;fy=a.y+headH/2;ty=b.y+headH/2;}
    else{fx=aCx;tx=bCx;fy=a.y<b.y?a.y+a.h:a.y;ty=a.y<b.y?b.y:b.y+b.h;}
    var mx=(fx+tx)/2,my=(fy+ty)/2;
    s+='<path d="M'+fx+","+fy+" C "+mx+","+fy+" "+mx+","+ty+" "+tx+","+ty+'" fill="none" stroke="#0e7a5f" stroke-width="1.6" marker-end="url(#erdArrow)"/>';
    s+='<text x="'+mx+'" y="'+(my-4)+'" font-size="10" text-anchor="middle" fill="#7d6c57">'+esc(label)+"</text>";
  });
  tables.forEach(function(t){
    var p=pos[tableKey(t)],fkCols={};
    t.fks.forEach(function(fk){fk.cols.forEach(function(c){fkCols[c]=1;});});
    s+='<g><rect x="'+p.x+'" y="'+p.y+'" width="'+boxW+'" height="'+p.h+'" rx="8" fill="#ffffff" stroke="#26190e" stroke-width="1.4"/>';
    s+='<path d="M'+p.x+","+(p.y+headH)+" h"+boxW+'" stroke="#26190e" stroke-width="1"/>';
    s+='<text x="'+(p.x+10)+'" y="'+(p.y+19)+'" font-size="13" font-weight="700" fill="#26190e">'+esc(tableKey(t))+"</text>";
    t.cols.forEach(function(c,i){
      var y=p.y+headH+16+i*rowH;
      var tags=[c.pk?"PK":null,fkCols[c.name]?"FK":null,c.unique&&!c.pk?"UQ":null].filter(Boolean).join(" ");
      s+='<text x="'+(p.x+10)+'" y="'+y+'" font-size="11" fill="#26190e">'+esc(c.name)+"</text>";
      s+='<text x="'+(p.x+boxW-10)+'" y="'+y+'" font-size="10" text-anchor="end" fill="#7d6c57">'+
        esc(c.type+(tags?"  "+tags:"")+(c.notNull?"":"  ?"))+"</text>";
    });
    s+="</g>";
  });
  return s+"</svg>";
}

/* ---------------- widget ---------------- */
function init(){
  function el(id){return document.getElementById(id);}
  var renderBtn=el("erdRender");
  if(!renderBtn||renderBtn.dataset.erdAccBound)return;
  renderBtn.dataset.erdAccBound="1";
  function msg(text,ok){var m=el("erdMsg");if(m){m.textContent=text;m.className="msg "+(ok?"ok":"err");}}
  function parseInput(id){
    var fmt=(el("erdFmt")&&el("erdFmt").value)||"auto";
    try{
      var model=parse(el(id).value,fmt);
      msg(model.tables.length+" tables, "+model.refs.length+" relationships, "+model.enums.length+
        " enums parsed ("+model.format+")."+(model.warnings.length?" Warnings: "+model.warnings.join(" "):""),true);
      return model;
    }catch(e){msg(e.message,false);return null;}
  }
  function draw(){var m=parseInput("erdIn");if(m)el("erdCanvas").innerHTML=renderSVG(m);}
  function download(blob,name){
    var a=document.createElement("a");
    a.href=URL.createObjectURL(blob);a.download=name;
    document.body.appendChild(a);a.click();
    setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},400);
  }
  renderBtn.addEventListener("click",draw);
  el("erdSvg").addEventListener("click",function(){
    var m=parseInput("erdIn");if(m)download(new Blob([renderSVG(m)],{type:"image/svg+xml"}),"er-diagram.svg");
  });
  el("erdPng").addEventListener("click",function(){
    var m=parseInput("erdIn");if(!m)return;
    var img=new Image();
    img.onload=function(){
      var cv=document.createElement("canvas");
      cv.width=img.width*2;cv.height=img.height*2;
      var ctx=cv.getContext("2d");
      ctx.fillStyle="#fffdf7";ctx.fillRect(0,0,cv.width,cv.height);
      ctx.scale(2,2);ctx.drawImage(img,0,0);
      cv.toBlob(function(b){
        if(b)download(b,"er-diagram.png");
        else msg("The PNG render failed in this browser — the SVG download is the same diagram in vector form.",false);
      },"image/png");
    };
    img.onerror=function(){msg("The PNG render failed in this browser — the SVG download is the same diagram in vector form.",false);};
    img.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(renderSVG(m));
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-erd-exp]"),function(btn){
    btn.addEventListener("click",function(){
      var kind=btn.getAttribute("data-erd-exp");
      var m=parseInput("erdIn");if(!m)return;
      var dialect=(el("erdDialect")&&el("erdDialect").value)||"postgres";
      try{
        if(kind==="dictionary")el("erdOut").value=toDictionary(m);
        else if(kind==="mermaid")el("erdOut").value=toMermaid(m);
        else if(kind==="dbml")el("erdOut").value=toDBML(m);
        else if(kind==="ddl")el("erdOut").value=toDDL(m,dialect);
        else if(kind==="diff"){
          if(!trim(el("erdIn2").value)){msg("Paste the newer schema in the second box first.",false);return;}
          var m2=parseInput("erdIn2");if(!m2)return;
          el("erdOut").value=diffModels(m,m2,dialect);
          msg("Migration diff written ("+dialect+"). Read the lock warnings before running it.",true);
        }
      }catch(e){msg(e.message,false);}
    });
  });
  draw();
}

var api={parse:parse,parseDBML:parseDBML,parseSQL:parseSQL,parsePrisma:parsePrisma,
  detectFormat:detectFormat,toDDL:toDDL,toDBML:toDBML,toMermaid:toMermaid,
  toDictionary:toDictionary,diff:diffModels,renderSVG:renderSVG,summary:summary,
  refCardinality:refCardinality,DIALECTS:DIALECTS.slice()};
if(typeof globalThis!=="undefined")globalThis.__erdAcc=api;
if(typeof window!=="undefined"){window.__widgetInit=window.__widgetInit||{};window.__widgetInit["erdstudio-acc"]=init;}
})();

if(typeof __lazyFill==="function")__lazyFill("er-diagrammer",{id:"er-diagrammer",cat:"Data Engineering",name:"ER Diagrammer & Data Dictionary",desc:"Paste a schema as DBML, SQL CREATE TABLE statements or Prisma models and get the whole modelling workbench: a drawn ER diagram (download as SVG or PNG), the data dictionary as Markdown, and exports as Mermaid, DBML or DDL for five dialects. Paste a second, newer schema and it also writes the migration between the two — ALTER statements up and down, with lock warnings. Parsed and drawn entirely in this tab; the notation handling is written in-house from the public DBML spec, not lifted from any diagram tool.",
 noInput:true,hideTextUI:true,widget:"erdstudio-acc",
 extras:'<label class="f" for="erdIn">Schema — DBML, SQL DDL or Prisma</label><textarea id="erdIn" spellcheck="false" style="min-height:170px">Table customers {\n  id bigint [pk]\n  name varchar(120) [not null]\n  email varchar(160) [unique]\n  region varchar(40)\n}\n\nTable orders {\n  id bigint [pk]\n  customer_id bigint [not null, ref: > customers.id]\n  total decimal(10,2) [not null]\n  status varchar(20)\n  placed_on date\n}\n\nTable order_items {\n  order_id bigint [ref: > orders.id]\n  product_id bigint [ref: > products.id]\n  qty int [not null]\n}\n\nTable products {\n  id bigint [pk]\n  sku varchar(40) [not null, unique]\n  title varchar(200)\n  price decimal(10,2)\n}</textarea>'
 +'<p class="msg">DBML refs (&gt; &lt; - &lt;&gt;), indexes, notes and enums; SQL composite keys, quoted names and checks; Prisma relations, @id/@unique/@default and @@id/@@unique are all modelled — anything unsupported is reported with its line instead of dropped.</p>'
 +'<div class="sf-row"><div><label class="f" for="erdFmt">Input format</label><select id="erdFmt"><option value="auto">Auto-detect</option><option value="dbml">DBML</option><option value="sql">SQL CREATE TABLE</option><option value="prisma">Prisma</option></select></div><div><label class="f" for="erdDialect">DDL / migration dialect</label><select id="erdDialect"><option value="postgres">PostgreSQL</option><option value="snowflake">Snowflake</option><option value="bigquery">BigQuery</option><option value="mysql">MySQL</option><option value="sqlite">SQLite</option></select></div></div>'
 +'<div class="actions"><button type="button" class="act" id="erdRender">Draw diagram</button><button type="button" class="act2" id="erdSvg">Download SVG</button><button type="button" class="act2" id="erdPng">Download PNG</button></div>'
 +'<div class="wbox" id="erdCanvas" style="overflow:auto;max-height:560px"></div>'
 +'<div class="st-bar"><span style="font-weight:700;font-size:.85rem">Export:</span><button type="button" class="act2" data-erd-exp="dictionary">Data dictionary (Markdown)</button><button type="button" class="act2" data-erd-exp="mermaid">Mermaid</button><button type="button" class="act2" data-erd-exp="dbml">DBML</button><button type="button" class="act2" data-erd-exp="ddl">DDL</button></div>'
 +'<label class="f" for="erdIn2">Newer schema (optional — for the migration diff)</label><textarea id="erdIn2" spellcheck="false" style="min-height:110px" placeholder="Paste the target schema here, then use Export → Migration diff."></textarea>'
 +'<div class="st-bar"><button type="button" class="act2" data-erd-exp="diff">Migration diff (up / down + lock warnings)</button></div>'
 +'<label class="f" for="erdOut">Export output</label><textarea id="erdOut" class="out" readonly spellcheck="false" style="min-height:170px" placeholder="Exports and the migration diff land here."></textarea>'
 +'<p class="msg" id="erdMsg"></p>'});
