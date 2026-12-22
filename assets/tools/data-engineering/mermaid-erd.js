/* Stackpile tool: mermaid-erd (Data Engineering). Loaded on demand by assets/js/tool-lazy.js.
   Accelerator rebuild (22 Dec 2026): explicit key/FK syntax on top of the old
   naming inference, valid-Mermaid output guaranteed by construction.
   Input, one table per line:
     customers: id bigint [pk], email varchar(160) [unique, "login email"]
     orders: id bigint [pk], customer_id bigint [fk->customers.id, not null]
   Column markers (bracketed, comma-separated, or bare PK/FK/UK after the type):
     [pk]  [unique|uk]  [fk]  [fk->table.column]  [fk->schema.table.column]
     [not null]  [null]  ["a comment"]   — several [pk] columns = composite PK.
   Explicit relationships (optional, after the tables):
     rel: orders.customer_id > customers.id "places"
     rel: profiles.user_id - users.id          (one-to-one)
     rel: users.id < orders.customer_id        (one-to-many, FK on the right)
     rel: posts.id <> tags.id                  (many-to-many)
     rel: order_items.(order_id, line_no) > orders.(id, line_no)  (composite)
   Quoted/schema-qualified names are supported ("Order Items": ..., sales.orders: ...)
   and sanitised to valid Mermaid entity names with a %% mapping comment;
   two names sanitising to the same entity fail loudly. Whole-line comments
   start with # or //. A junction table (exactly two FK columns forming its
   composite PK, or its only columns, plus optional created_at/updated_at)
   also emits the many-to-many relationship between its parents.
   Inference (unchanged in spirit): id / <singular>_id is PK, other *_id
   columns are FKs to the matching table, self-references included — but an
   explicit [pk]/[fk->...] always wins, and a table with any explicit [pk]
   gets no inferred PK. Pure engine exposed as globalThis.__mermaidErdAcc. */
"use strict";
(function(){
var IRREG={people:"person",children:"child",men:"man",women:"woman",indices:"index",
  matrices:"matrix",vertices:"vertex",statuses:"status",buses:"bus",aliases:"alias",
  data:"datum",news:"news",series:"series",species:"species"};
function singular(t){
  var l=String(t).toLowerCase();
  if(IRREG[l])return IRREG[l];
  if(/ies$/.test(l)&&l.length>3)return l.slice(0,-3)+"y";
  if(/(ses|xes|zes|ches|shes)$/.test(l))return l.slice(0,-2);
  if(/s$/.test(l)&&!/ss$/.test(l))return l.slice(0,-1);
  return l;
}
function plural(s){
  for(var k in IRREG)if(IRREG[k]===s)return k;
  if(/[^aeiou]y$/.test(s))return s.slice(0,-1)+"ies";
  if(/(s|x|z|ch|sh)$/.test(s))return s+"es";
  return s+"s";
}
function trim(s){return String(s==null?"":s).trim();}
function splitTop(s,lineNo){
  var parts=[],depth=0,angle=0,cur="";
  for(var i=0;i<s.length;i++){
    var ch=s[i];
    if(ch==='"'||ch==="`"){
      var j=i+1;while(j<s.length&&s[j]!==ch)j++;
      cur+=s.slice(i,Math.min(j+1,s.length));i=j;continue;
    }
    if(ch==="("||ch==="[")depth++;
    else if(ch==="<"&&depth===0&&/[\w>]/.test(s[i-1]||""))angle++;
    else if(ch===")"||ch==="]"||ch==="}"){depth--;if(depth<0)throw new Error("Unbalanced \""+ch+"\" (line "+lineNo+"): "+trim(s).slice(0,100));}
    else if(ch===">"){if(angle>0)angle--;}
    if(ch===","&&depth===0&&angle===0){parts.push(cur);cur="";}else cur+=ch;
  }
  if(depth!==0||angle!==0)throw new Error("Unbalanced brackets (line "+lineNo+"): "+trim(s).slice(0,100)+" — check decimal(10,2), struct<...> and [markers] are closed.");
  if(trim(cur))parts.push(cur);
  return parts;
}
function unquote(tok){
  tok=trim(tok);
  if(/^".*"$/.test(tok))return tok.slice(1,-1).replace(/""/g,'"');
  if(/^`.*`$/.test(tok))return tok.slice(1,-1).replace(/``/g,"`");
  return tok;
}
var IDENT='(?:"(?:[^"]|"")+"|`(?:[^`]|``)+`|[A-Za-z_][\\w]*)';
function splitQualified(name){
  var parts=[],cur="",i=0,s=trim(name);
  while(i<s.length){
    var ch=s[i];
    if(ch==='"'||ch==="`"){
      var j=i+1;while(j<s.length&&s[j]!==ch)j++;
      cur+=s.slice(i,Math.min(j+1,s.length));i=j+1;continue;
    }
    if(ch==="."){parts.push(unquote(cur));cur="";i++;continue;}
    cur+=ch;i++;
  }
  if(cur)parts.push(unquote(cur));
  return parts.filter(function(p){return p!=="";});
}
function mermaidEntityName(display){
  var base=splitQualified(display).join("_").replace(/[^\w]/g,"_");
  if(/^\d/.test(base))base="T_"+base;
  if(!base)base="entity";
  if(/^(erdiagram|direction)$/i.test(base))base=base+"_entity";
  return base;
}
function mermaidAttrName(name){
  var s=String(name).replace(/[^\w]/g,"_");
  if(/^\d/.test(s))s="c_"+s;
  return s||"col";
}
function mermaidType(raw,colName,lineNo){
  var t=trim(raw).toLowerCase().replace(/\s+/g," ");
  if(!t)t="string";
  var arr=false;
  while(/\[\]$/.test(t)){arr=true;t=t.slice(0,-2).trim();}
  if(/^array<(.+)>$/.test(t)){arr=true;t=t.match(/^array<(.+)>$/)[1].trim();}
  t=t.replace(/\s+(not null|null|primary key|unique|default\b.*)$/,"");
  if(t==="double precision")t="double";
  if(/^timestamp (with|without) time zone$/.test(t))t="timestamp";
  if(/^time (with|without) time zone$/.test(t))t="time";
  if(/^character varying(\(.*\))?$/.test(t))t="varchar";
  var m=t.match(/^([a-z][a-z0-9_ ]*?)(?:\s*\(\s*\d+(?:\s*,\s*\d+)?\s*\))?(<.*>)?$/);
  if(!m)throw new Error("Column \""+colName+"\" has a type Mermaid cannot render: \""+raw+"\" (line "+lineNo+") — use a plain type like bigint, varchar(100), decimal(10,2), text[] or struct<a int, b string>.");
  var base=m[1].trim().replace(/\s+/g,"_");
  if(m[2])base+="_of_"+m[2].replace(/[<>]/g,"").replace(/[^\w]+/g,"_").replace(/^_+|_+$/g,"");
  if(arr)base+="_array";
  return base;
}
/* Parse one column segment: name [type] [markers] ["comment"] [PK|FK|UK] */
function parseColumn(seg,tableName,lineNo){
  var s=trim(seg);
  var m=s.match(new RegExp("^("+IDENT+")\\s*([\\s\\S]*)$"));
  if(!m)throw new Error("Cannot parse column \""+s+"\" in table "+tableName+" (line "+lineNo+") — use: column_name type [pk], e.g. qty decimal(10,2).");
  var col={name:unquote(m[1]),type:null,pk:false,fk:false,fkTarget:null,unique:false,
    notNull:false,comment:null,explicitPk:false,explicitFk:false};
  var rest=trim(m[2]);
  /* trailing "comment" */
  var cm=rest.match(/"((?:[^"]|"")*)"\s*$/);
  if(cm&&!/^"/.test(rest)){col.comment=cm[1].replace(/""/g,'"');rest=trim(rest.slice(0,cm.index));}
  /* bracketed markers: last [...] group (type text[] is handled before) */
  var bm=rest.match(/\[([^\]]*)\]\s*$/);
  if(bm&&trim(bm[1])!==""){
    var markerText=bm[1];
    rest=trim(rest.slice(0,bm.index));
    splitTop(markerText,lineNo).forEach(function(p){
      var a=trim(p),am;
      if(!a)return;
      if(/^(pk|primary key)$/i.test(a)){col.pk=true;col.explicitPk=true;}
      else if(/^(unique|uk)$/i.test(a))col.unique=true;
      else if(/^not null$/i.test(a))col.notNull=true;
      else if(/^null$/i.test(a))col.notNull=false;
      else if(/^fk$/i.test(a)){col.fk=true;col.explicitFk=true;}
      else if((am=a.match(new RegExp("^fk\\s*->\\s*("+IDENT+"(?:\\s*\\.\\s*"+IDENT+")*)\\s*\\.\\s*("+IDENT+")$","i")))){
        col.fk=true;col.explicitFk=true;
        col.fkTarget={table:splitQualified(am[1]).join("."),col:unquote(am[2])};
      }
      else if(/^"[^"]*"$/.test(a))col.comment=a.slice(1,-1).replace(/""/g,'"');
      else if((am=a.match(/^comment\s*:\s*"([^"]*)"$/i)))col.comment=am[1];
      else throw new Error("Unknown marker ["+a+"] on column "+tableName+"."+col.name+" (line "+lineNo+") — supported: [pk], [unique], [fk], [fk->table.column], [not null], [null], [\"comment\"].");
    });
  }
  /* bare trailing markers: id bigint PK, customer_id bigint FK, email string UK */
  var bare;
  while((bare=rest.match(/\s+(PK|FK|UK)\s*$/))){
    if(bare[1]==="PK"){col.pk=true;col.explicitPk=true;}
    if(bare[1]==="FK"){col.fk=true;col.explicitFk=true;}
    if(bare[1]==="UK")col.unique=true;
    rest=trim(rest.slice(0,bare.index));
  }
  col.type=mermaidType(rest||"string",col.name,lineNo);
  col.rawType=rest||"string";
  return col;
}
function parseEndpoint(s,lineNo){
  var m=trim(s).match(new RegExp("^("+IDENT+"(?:\\s*\\.\\s*"+IDENT+")*)\\s*\\.\\s*(?:\\(([^)]*)\\)|("+IDENT+"))$"));
  if(!m)throw new Error("Cannot parse relationship endpoint \""+trim(s)+"\" (line "+lineNo+") — expected table.column or table.(col_a, col_b).");
  return{table:splitQualified(m[1]).join("."),
    cols:m[2]?splitTop(m[2],lineNo).map(function(c){return unquote(c);}):[unquote(m[3])]};
}
function parse(input){
  var tables=[],byKey={},relLines=[];
  String(input||"").split("\n").forEach(function(rawLine,li){
    var lineNo=li+1,line=trim(rawLine);
    if(!line||/^#/.test(line)||/^\/\//.test(line))return;
    if(/^rel\s*:/i.test(line)){relLines.push({text:trim(line.replace(/^rel\s*:/i,"")),lineNo:lineNo});return;}
    var m=line.match(new RegExp("^("+IDENT+"(?:\\s*\\.\\s*"+IDENT+")*)\\s*:\\s*([\\s\\S]+)$"));
    if(!m)throw new Error("Cannot parse line "+lineNo+": \""+line+"\" — use one line per table: table_name: col type [pk], col type [fk->other.id]. Quoted names (\"Order Items\": ...) and schema.table are supported; relationships go on rel: lines.");
    var display=splitQualified(m[1]).join(".");
    if(byKey[display])throw new Error("Table \""+display+"\" is defined twice (line "+lineNo+") — merge its columns into one line so nothing is silently overwritten.");
    var cols=splitTop(m[2],lineNo).map(function(c){return parseColumn(c,display,lineNo);});
    if(!cols.length)throw new Error("Table \""+display+"\" has no columns (line "+lineNo+") — list at least one: "+display+": id bigint [pk]");
    var seen={};
    cols.forEach(function(c){
      var k=c.name.toLowerCase();
      if(seen[k])throw new Error("Column \""+c.name+"\" appears twice in table "+display+" (line "+lineNo+").");
      seen[k]=1;
    });
    var t={name:display,entity:mermaidEntityName(display),cols:cols,lineNo:lineNo};
    tables.push(t);byKey[display]=t;
  });
  if(!tables.length)throw new Error("Use one line per table: table_name: col type, col type — e.g. orders: id bigint [pk], customer_id bigint [fk->customers.id]");
  /* entity-name collisions after sanitising are ambiguous: fail loudly */
  var entityOwner={};
  tables.forEach(function(t){
    if(entityOwner[t.entity]&&entityOwner[t.entity]!==t.name)
      throw new Error("Tables \""+entityOwner[t.entity]+"\" and \""+t.name+"\" both become the Mermaid entity \""+t.entity+"\" — rename one so the diagram stays unambiguous.");
    entityOwner[t.entity]=t.name;
  });
  function findTable(name){
    if(byKey[name])return byKey[name];
    var last=splitQualified(name).pop();
    var hits=tables.filter(function(t){return splitQualified(t.name).pop()===last;});
    return hits.length===1?hits[0]:null;
  }
  function colOf(t,name){return t.cols.filter(function(c){return c.name===name;})[0]||null;}
  /* PK inference: only when the table has no explicit [pk] */
  tables.forEach(function(t){
    if(t.cols.some(function(c){return c.explicitPk;}))return;
    var sing=singular(splitQualified(t.name).pop());
    t.cols.forEach(function(c){
      var ln=c.name.toLowerCase();
      if(ln==="id"||ln===sing+"_id")c.pk=true;
    });
  });
  var rels=[],relSeen={};
  function addRel(fromT,fromCols,toT,toCols,card,label){
    var key=[fromT.name,fromCols.join(","),toT.name,toCols.join(","),card].join("|");
    if(relSeen[key])return;
    relSeen[key]=1;
    rels.push({from:fromT,fromCols:fromCols,to:toT,toCols:toCols,card:card,label:label||fromCols.join("+")});
    fromCols.forEach(function(cn){var c=colOf(fromT,cn);if(c)c.fk=true;});
  }
  function resolveTarget(fromT,col,targetTable,targetCol,lineNo){
    var toT=findTable(targetTable);
    if(!toT)throw new Error("Column "+fromT.name+"."+col.name+" points at table \""+targetTable+"\" (line "+lineNo+"), which is not defined — add its line or fix the [fk->...] target.");
    if(targetCol&&!colOf(toT,targetCol))
      throw new Error("Column "+fromT.name+"."+col.name+" points at "+toT.name+"."+targetCol+" (line "+lineNo+"), but "+toT.name+" has no column \""+targetCol+"\".");
    return toT;
  }
  /* explicit [fk->...] first */
  tables.forEach(function(t){
    t.cols.forEach(function(c){
      if(!c.fkTarget)return;
      var toT=resolveTarget(t,c,c.fkTarget.table,c.fkTarget.col,t.lineNo);
      var card=(c.unique||(c.pk&&t.cols.filter(function(x){return x.pk;}).length===1))?"one-to-one":"many-to-one";
      addRel(t,[c.name],toT,[c.fkTarget.col],card,c.name);
    });
  });
  /* rel: lines */
  relLines.forEach(function(rl){
    var s=rl.text,label=null;
    var lm=s.match(/"((?:[^"]|"")*)"\s*$/);
    if(lm){label=lm[1].replace(/""/g,'"');s=trim(s.slice(0,lm.index));}
    var rm=s.match(/^([\s\S]+?)\s*(<>|>|<|-)\s*([\s\S]+)$/);
    if(!rm)throw new Error("Cannot parse relationship (line "+rl.lineNo+"): \""+rl.text+"\" — use rel: orders.customer_id > customers.id, - for one-to-one, < for one-to-many, <> for many-to-many.");
    var left=parseEndpoint(rm[1],rl.lineNo),right=parseEndpoint(rm[3],rl.lineNo),op=rm[2];
    var lt=findTable(left.table),rt=findTable(right.table);
    if(!lt)throw new Error("Relationship names table \""+left.table+"\" (line "+rl.lineNo+"), which is not defined.");
    if(!rt)throw new Error("Relationship names table \""+right.table+"\" (line "+rl.lineNo+"), which is not defined.");
    left.cols.forEach(function(cn){if(!colOf(lt,cn))throw new Error("Relationship uses column \""+cn+"\" (line "+rl.lineNo+"), which does not exist on "+lt.name+".");});
    right.cols.forEach(function(cn){if(!colOf(rt,cn))throw new Error("Relationship uses column \""+cn+"\" (line "+rl.lineNo+"), which does not exist on "+rt.name+".");});
    if(left.cols.length!==right.cols.length)
      throw new Error("Relationship column counts differ (line "+rl.lineNo+"): "+left.cols.length+" vs "+right.cols.length+".");
    if(op==="<>")addRel(lt,left.cols,rt,right.cols,"many-to-many",label);
    else if(op===">")addRel(lt,left.cols,rt,right.cols,"many-to-one",label);
    else if(op==="<")addRel(rt,right.cols,lt,left.cols,"many-to-one",label);
    else{ /* one-to-one: FK (and unique) on the left */
      left.cols.forEach(function(cn){var c=colOf(lt,cn);if(c)c.unique=true;});
      addRel(lt,left.cols,rt,right.cols,"one-to-one",label);
    }
  });
  /* inferred FKs from *_id naming (explicit markers already handled) */
  tables.forEach(function(t){
    var sing=singular(splitQualified(t.name).pop());
    t.cols.forEach(function(c){
      if(c.pk&&!c.explicitFk)return;
      if(c.explicitFk||c.fkTarget)return;
      if(!/_id$/i.test(c.name))return;
      if(c.name.toLowerCase()===sing+"_id"||c.name.toLowerCase()==="id")return;
      var base=c.name.slice(0,-3).toLowerCase(),target=null;
      if(base===sing||new RegExp("^(parent|manager|supervisor|approver|owner)_"+sing+"$").test(base)||
         (/^(parent|manager|supervisor|approver)$/.test(base)&&/^(person|employee|user|staff|member|category|node|account)$/.test(sing)))
        target=t;
      else{
        var cand=[base,plural(base),singular(base)];
        for(var i=0;i<cand.length&&!target;i++)
          for(var j=0;j<tables.length;j++)
            if(splitQualified(tables[j].name).pop().toLowerCase()===cand[i]&&tables[j]!==t){target=tables[j];break;}
      }
      if(target){
        var pkCols=target.cols.filter(function(x){return x.pk;});
        var targetCol=pkCols.length===1?pkCols[0].name:c.name;
        if(!colOf(target,targetCol))targetCol=(colOf(target,"id")?"id":target.cols[0].name);
        var card=(c.unique||(c.pk&&t.cols.filter(function(x){return x.pk;}).length===1))?"one-to-one":"many-to-one";
        addRel(t,[c.name],target,[targetCol],card,c.name);
      }else if(c.fk){
        /* bare [fk] with no inferable target: keep the FK tag, no relationship line */
      }
    });
  });
  /* junction detection -> many-to-many between the two parents */
  var junctionNotes=[];
  tables.forEach(function(t){
    var fkCols=t.cols.filter(function(c){return c.fk;});
    if(fkCols.length!==2)return;
    var pkCols=t.cols.filter(function(c){return c.pk;});
    var audit={created_at:1,updated_at:1,created_on:1,updated_on:1};
    var others=t.cols.filter(function(c){return !c.fk&&!audit[c.name.toLowerCase()];});
    var compositePk=pkCols.length===2&&pkCols.every(function(c){return c.fk;});
    if(!compositePk&&others.length)return;
    if(others.length)return;
    var parents=[];
    rels.forEach(function(r){if(r.from===t&&r.card!=="many-to-many")parents.push(r);});
    if(parents.length!==2||parents[0].to===parents[1].to)return;
    addRel(parents[0].to,parents[0].toCols,parents[1].to,parents[1].toCols,"many-to-many",
      "via "+splitQualified(t.name).pop());
    junctionNotes.push(t.name+" is a junction table — the many-to-many between "+
      parents[0].to.name+" and "+parents[1].to.name+" runs through it.");
  });
  return{tables:tables,rels:rels,junctionNotes:junctionNotes};
}
function generate(input){
  var model=parse(input);
  var out=["erDiagram"];
  model.tables.forEach(function(t){
    if(t.entity!==t.name)out.push("  %% "+t.name+" is drawn as "+t.entity+" (Mermaid entity names are letters/digits/underscores)");
  });
  model.junctionNotes.forEach(function(n){out.push("  %% "+n);});
  model.rels.forEach(function(r){
    var label=String(r.label).replace(/"/g,"'");
    if(r.card==="many-to-many")
      out.push("  "+r.from.entity+" }|--|{ "+r.to.entity+" : \""+label+"\"");
    else if(r.card==="one-to-one"){
      var fkCol=r.from.cols.filter(function(c){return c.name===r.fromCols[0];})[0];
      out.push("  "+r.to.entity+" ||--"+(fkCol&&!fkCol.notNull?"o|":"||")+" "+r.from.entity+" : \""+label+"\"");
    }else{
      var fkNullable=r.fromCols.some(function(cn){
        var c=r.from.cols.filter(function(x){return x.name===cn;})[0];return c&&!c.notNull;});
      out.push("  "+r.to.entity+" ||--"+(fkNullable?"o{":"|{")+" "+r.from.entity+" : \""+label+"\"");
    }
  });
  model.tables.forEach(function(t){
    out.push("  "+t.entity+" {");
    t.cols.forEach(function(c){
      var keys=[];
      if(c.pk)keys.push("PK");
      if(c.fk)keys.push("FK");
      if(c.unique&&!c.pk)keys.push("UK");
      var comment=c.comment?String(c.comment).replace(/"/g,"'").replace(/\s+/g," "):null;
      out.push("    "+c.type+" "+mermaidAttrName(c.name)+
        (keys.length?" "+keys.join(", "):"")+(comment?" \""+comment+"\"":""));
    });
    out.push("  }");
  });
  out.push("","%% Paste into any Mermaid live editor or a Markdown file on GitHub. PK/FK tags and relationships marked [pk]/[fk->...]/rel: are yours; the rest are inferred from naming — verify against real constraints before publishing.");
  return out.join("\n");
}
function summary(input){
  var model=parse(input);
  return{
    tables:model.tables.map(function(t){return{name:t.name,entity:t.entity,
      cols:t.cols.map(function(c){return{name:c.name,type:c.type,pk:!!c.pk,fk:!!c.fk,
        unique:!!c.unique,notNull:!!c.notNull,comment:c.comment||null};}),
      pk:t.cols.filter(function(c){return c.pk;}).map(function(c){return c.name;})};}),
    rels:model.rels.map(function(r){return{from:r.from.name,fromCols:r.fromCols.slice(),
      to:r.to.name,toCols:r.toCols.slice(),cardinality:r.card,label:r.label};}),
    junctionNotes:model.junctionNotes.slice()
  };
}
var api={run:generate,generate:generate,parse:parse,summary:summary};
if(typeof globalThis!=="undefined")globalThis.__mermaidErdAcc=api;
})();

if(typeof __lazyFill==="function")__lazyFill("mermaid-erd",{id:"mermaid-erd",cat:"Data Engineering",name:"Mermaid ERD Generator",desc:"Turn table definitions (table: col type, col type) into a Mermaid erDiagram — relationships are inferred from *_id columns, ready to paste into GitHub, Notion or dbt docs.",
 sample:"customers: customer_id bigint, name string, email string\norders: order_id bigint, customer_id bigint, total numeric, placed_on date\norder_items: order_item_id bigint, order_id bigint, sku string, qty int",
 run:function(inp){return globalThis.__mermaidErdAcc.run(inp);}});
