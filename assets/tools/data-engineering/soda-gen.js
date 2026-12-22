/* Stackpile tool: soda-gen (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("soda-gen",{id:"soda-gen",cat:"Data Engineering",name:"SodaCL Checks Generator",desc:"Generate SodaCL data-quality checks (row count, missing, duplicate, freshness) for a table — the DQ Store pattern, in-house.",
 sample:"orders: order_id, customer_id, total, placed_on",
 extras:'<div class="row"><div><label class="f" for="sodaTier">SLA tier</label><select id="sodaTier"><option value="standard" selected>Standard</option><option value="critical">Critical</option><option value="relaxed">Relaxed</option></select></div><div><label class="f" for="sodaEnv">Environment</label><select id="sodaEnv"><option value="" selected>None</option><option value="prod">prod</option><option value="staging">staging</option><option value="dev">dev</option></select></div><div><label class="f" for="sodaFilter">Check filter (optional SQL)</label><input type="text" id="sodaFilter" placeholder="placed_on >= current_date - 7"></div></div>',
 run:function(inp){
  /* Accelerator grammar (ge-generator / dq-sql-gen tag conventions):
       orders[rowcount=100..1000000, filter=country = 'US']:
         order_id:bigint[unique,notnull],
         status[values=paid|pending|refunded],
         total:decimal[range=0..100000,notnull],
         email[format=email, missing<=1%],
         customer_id[references=customers.id],
         updated_at:timestamp[fresh=12h..26h]
       customers: id[unique,notnull], email[format=email]
         sql: No orphan orders | SELECT o.id FROM orders o LEFT JOIN customers c ON c.id=o.customer_id WHERE c.id IS NULL
     One table per line; indented "sql: name | SELECT..." lines add custom
     failed-rows checks to the table above. Column: name[:type][tags].
     Tags: unique, notnull, nullable, values=a|b, range=lo..hi, regex=pat,
     format=email|uuid|date|timestamp, missing<=N% , fresh[=warn..fail],
     references=table.column. Untagged column: missing_count = 0 (documented
     default); duplicate_count only for unique-tagged or id-like columns.
     fresh with no value uses the SLA tier (critical 6h/12h, standard
     12h/26h, relaxed 2d/4d warn/fail). */
  function elVal(id){try{var e=(typeof $==="function")?$(id):null;return e?String(e.value==null?"":e.value).trim():"";}catch(err){return "";}}
  var tier=(elVal("sodaTier")||"standard").toLowerCase();
  if(["standard","critical","relaxed"].indexOf(tier)<0)throw new Error("Unknown SLA tier '"+tier+"' — pick standard, critical or relaxed.");
  var env=elVal("sodaEnv").toLowerCase();
  if(env&&["prod","staging","dev"].indexOf(env)<0)throw new Error("Unknown environment '"+env+"' — pick prod, staging or dev.");
  var globalFilter=elVal("sodaFilter");
  if(globalFilter&&/[;\n]/.test(globalFilter))throw new Error("Check filter must be a single SQL predicate without ';' — e.g. placed_on >= current_date - 7.");
  var FRESH={critical:["6h","12h"],standard:["12h","26h"],relaxed:["2d","4d"]};
  var TYPES={string:1,varchar:1,text:1,char:1,int:1,integer:1,bigint:1,smallint:1,decimal:1,numeric:1,float:1,double:1,boolean:1,bool:1,date:1,timestamp:1,uuid:1};
  function yamlQ(v){
    v=String(v);
    if(/^[A-Za-z0-9_][A-Za-z0-9_ .\/-]*$/.test(v)&&!/^(true|false|null|yes|no|on|off)$/i.test(v)&&!/^-?[\d.]+$/.test(v))return v;
    return "'"+v.replace(/'/g,"''")+"'";
  }
  function dur(v,colName){
    var m=String(v).trim().match(/^(\d+(?:\.\d+)?)(m|h|d)$/i);
    if(!m||Number(m[1])<=0)throw new Error("Column '"+colName+"': freshness '"+v+"' must be a positive duration like 30m, 12h or 2d.");
    return m[1]+m[2].toLowerCase();
  }
  function durHours(d){var m=d.match(/^([\d.]+)(m|h|d)$/);return Number(m[1])*(m[2]==="m"?1/60:m[2]==="h"?1:24);}
  var text=String(inp==null?"":inp);
  if(!text.trim())throw new Error("Use: orders: order_id[unique,notnull], status[values=paid|pending], total[range=0..100000], updated_at[fresh] — one table per line.");
  var tables=[],cur=null,seenTables={};
  text.split(/\r?\n/).forEach(function(raw){
    if(!raw.trim())return;
    var sqlM=raw.match(/^\s+sql:\s*(.+?)\s*\|\s*(.+)$/i);
    if(sqlM){
      if(!cur)throw new Error("Custom SQL line '"+raw.trim()+"' has no table above it — put it indented under a table line.");
      var q=sqlM[2].trim().replace(/;$/,"");
      if(!/^select\b/i.test(q))throw new Error("Custom check '"+sqlM[1].trim()+"': fail query must be a SELECT returning the failing rows.");
      if(/;/.test(q))throw new Error("Custom check '"+sqlM[1].trim()+"': one SELECT only, no ';' inside.");
      cur.custom.push({name:sqlM[1].trim(),query:q});return;
    }
    if(/^\s/.test(raw))throw new Error("Line '"+raw.trim()+"' is indented but is not a custom check — use: sql: Check name | SELECT ...");
    var colon=raw.indexOf(":");
    if(colon<0)throw new Error("Use: table_name: col1[tags], col2 — got '"+raw.trim()+"'.");
    var head=raw.slice(0,colon).trim(),body=raw.slice(colon+1).trim();
    var hm=head.match(/^([A-Za-z_][\w]*(?:\.[A-Za-z_][\w]*){0,2})\s*(?:\[([\s\S]*)\])?$/);
    if(!hm)throw new Error("Table part '"+head+"' is not a plain (optionally schema-qualified) identifier with optional [rowcount=.., filter=..].");
    var tname=hm[1],tkey=tname.toLowerCase();
    if(seenTables[tkey])throw new Error("Table '"+tname+"' is listed twice — merge its columns into one line.");
    seenTables[tkey]=1;
    var tbl={name:tname,rowMin:null,rowMax:null,filter:globalFilter||null,cols:[],custom:[]};
    if(hm[2]!=null&&hm[2].trim()!==""){
      var rest=hm[2];
      var fm=rest.match(/(?:^|,)\s*filter\s*=\s*([\s\S]+)$/i);
      if(fm){tbl.filter=fm[1].trim();rest=rest.slice(0,fm.index);
        if(!tbl.filter||/;/.test(tbl.filter))throw new Error("Table '"+tname+"': filter= must be a single SQL predicate without ';'.");}
      rest.split(",").map(function(x){return x.trim();}).filter(Boolean).forEach(function(opt){
        var rm=opt.match(/^rowcount\s*=\s*(\d+)(?:\.\.(\d+))?$/i);
        if(!rm)throw new Error("Table '"+tname+"': unknown option '"+opt+"' — options: rowcount=min..max, filter=<sql predicate>.");
        tbl.rowMin=parseInt(rm[1],10);tbl.rowMax=rm[2]!=null?parseInt(rm[2],10):null;
        if(tbl.rowMax!=null&&tbl.rowMax<tbl.rowMin)throw new Error("Table '"+tname+"': rowcount="+tbl.rowMin+".."+tbl.rowMax+" is inverted (min > max).");
      });
    }
    if(!body)throw new Error("List at least one column after the colon for '"+tname+"'.");
    var parts=[],depth=0,paren=0,curPart="";
    for(var i=0;i<body.length;i++){var ch=body[i];
      if(ch==="[")depth++; if(ch==="]"){depth--;if(depth<0)throw new Error("Table '"+tname+"': unbalanced ']' in the column list.");}
      if(ch==="(")paren++; if(ch===")")paren--;
      if(ch===","&&depth===0&&paren===0){parts.push(curPart);curPart="";}else curPart+=ch;}
    if(depth!==0)throw new Error("Table '"+tname+"': unbalanced '[' in the column list — close every tag bracket.");
    if(curPart.trim())parts.push(curPart);
    var seenCols={};
    parts.forEach(function(part){
      var m=part.trim().match(/^([A-Za-z_][\w]*)(?:\s*:\s*([A-Za-z]+(?:\(\d+(?:,\d+)?\))?))?\s*(?:\[([\s\S]*)\])?$/);
      if(!m)throw new Error("Column '"+part.trim()+"' in '"+tname+"' is not name[:type][tags] — e.g. total:decimal[range=0..100000,notnull].");
      var name=m[1],key=name.toLowerCase();
      if(seenCols[key])throw new Error("Column '"+name+"' is listed twice in '"+tname+"' (case-insensitive) — keep one entry per column.");
      seenCols[key]=1;
      var col={name:name,type:null,tags:{},values:null,range:null,regex:null,format:null,missingPct:null,fresh:null,ref:null};
      if(m[2]){var base=m[2].toLowerCase().replace(/\(.*\)$/,"");
        if(!TYPES[base])throw new Error("Column '"+name+"': unknown type '"+m[2]+"' — types: string, int, bigint, decimal, float, boolean, date, timestamp, uuid.");
        col.type=m[2].toLowerCase();}
      if(m[3]!=null&&m[3].trim()!==""){
        var rest2=m[3];
        var rxm=rest2.match(/(?:^|,)\s*regex\s*=\s*([\s\S]+)$/i);
        if(rxm){col.regex=rxm[1].trim();rest2=rest2.slice(0,rxm.index);}
        rest2.split(",").map(function(x){return x.trim();}).filter(Boolean).forEach(function(tag){
          var low=tag.toLowerCase(),gm,vm;
          if(gm=low.match(/^range\s*=\s*(-?[\d.]+)\s*\.\.\s*(-?[\d.]+)$/)){
            var lo=Number(gm[1]),hi=Number(gm[2]);
            if(!isFinite(lo)||!isFinite(hi))throw new Error("Column '"+name+"': range bounds must be numbers, e.g. range=0..100000.");
            if(lo>hi)throw new Error("Column '"+name+"': range "+lo+".."+hi+" is inverted (min > max).");
            col.range=[lo,hi];return;}
          if(vm=tag.match(/^values\s*=\s*(.+)$/i)){
            col.values=vm[1].split("|").map(function(v){return v.trim();});
            if(col.values.some(function(v){return v==="";}))throw new Error("Column '"+name+"': values= has an empty entry — separate accepted values with '|'.");
            var vs={},dd=[];col.values.forEach(function(v){if(vs[v])throw new Error("Column '"+name+"': values= repeats '"+v+"'.");vs[v]=1;dd.push(v);});
            col.values=dd;return;}
          if(vm=low.match(/^format\s*=\s*(\w+)$/)){
            if(["email","uuid","date","timestamp"].indexOf(vm[1])<0)throw new Error("Column '"+name+"': unknown format '"+vm[1]+"' — formats: email, uuid, date, timestamp (or regex=pattern).");
            col.format=vm[1];return;}
          if(vm=low.match(/^missing\s*<=\s*([\d.]+)%$/)){
            var pct=Number(vm[1]);
            if(!isFinite(pct)||pct<0||pct>100)throw new Error("Column '"+name+"': missing<=N% needs N between 0 and 100, got '"+vm[1]+"'.");
            col.missingPct=pct;return;}
          if(vm=low.match(/^fresh(?:ness)?(?:\s*=\s*(\S+?)(?:\.\.(\S+))?)?$/)){
            if(vm[1]==null)col.fresh=FRESH[tier].slice();
            else if(vm[2]==null){var f=dur(vm[1],name);col.fresh=[null,f];}
            else{var w=dur(vm[1],name),fl=dur(vm[2],name);
              if(durHours(w)>=durHours(fl))throw new Error("Column '"+name+"': fresh="+w+".."+fl+" — warn threshold must be below fail threshold.");
              col.fresh=[w,fl];}
            return;}
          if(vm=tag.match(/^references\s*=\s*([A-Za-z_][\w]*(?:\.[A-Za-z_][\w]*){0,2})\.([A-Za-z_][\w]*)$/i)){
            col.ref={table:vm[1],column:vm[2]};return;}
          if(["unique","notnull","not-null","nullable"].indexOf(low)<0)
            throw new Error("Column '"+name+"': unknown tag '"+tag+"' — tags: unique, notnull, nullable, values=a|b, range=0..100, regex=pat, format=email, missing<=1%, fresh[=12h..26h], references=table.column.");
          col.tags[low]=1;
        });
        if(col.regex!=null){
          if(!col.regex)throw new Error("Column '"+name+"': regex= is empty.");
          try{new RegExp(col.regex);}catch(e){throw new Error("Column '"+name+"': regex '"+col.regex+"' does not compile — "+e.message);}
        }
        if(col.tags.nullable&&(col.tags.notnull||col.tags["not-null"]))
          throw new Error("Column '"+name+"': nullable and notnull contradict each other — pick one.");
        if(col.missingPct!=null&&(col.tags.notnull||col.tags["not-null"]))
          throw new Error("Column '"+name+"': missing<=N% and notnull contradict each other — pick one.");
        if(col.values&&col.format)throw new Error("Column '"+name+"': values= and format= both constrain validity — pick one.");
      }
      tbl.cols.push(col);
    });
    if(!tbl.cols.length)throw new Error("List at least one column after the colon for '"+tname+"'.");
    tables.push(tbl);cur=tbl;
  });
  if(!tables.length)throw new Error("Add at least one table line, e.g. orders: order_id[unique,notnull], total[range=0..100000].");
  function attrs(category){
    var a=["      attributes:","        category: "+category,"        sla_tier: "+tier];
    if(env)a.push("        environment: "+env);
    return a;
  }
  var out=[];
  tables.forEach(function(tbl,ti){
    if(ti>0)out.push("");
    out.push("checks for "+tbl.name+":");
    function check(head,name,category,extra){
      out.push("  - "+head+":");
      out.push("      name: "+yamlQ(name));
      if(tbl.filter)out.push("      filter: "+yamlQ(tbl.filter));
      (extra||[]).forEach(function(l){out.push(l);});
      attrs(category).forEach(function(l){out.push(l);});
    }
    if(tbl.rowMin!=null&&tbl.rowMax!=null)
      check("row_count between "+tbl.rowMin+" and "+tbl.rowMax,tbl.name+" row count in bounds","completeness");
    else if(tbl.rowMin!=null)
      check("row_count >= "+tbl.rowMin,tbl.name+" has at least "+tbl.rowMin+" rows","completeness");
    else
      check("row_count > 0",tbl.name+" is not empty","completeness");
    var typed=tbl.cols.filter(function(c){return c.type;});
    if(typed.length){
      var extra=["      fail:",
                 "        when required column missing: ["+tbl.cols.map(function(c){return c.name;}).join(", ")+"]",
                 "      warn:",
                 "        when wrong column type:"];
      typed.forEach(function(c){extra.push("          "+c.name+": "+c.type);});
      check("schema",tbl.name+" schema matches contract","schema",extra);
    }
    var anyFresh=tbl.cols.some(function(c){return c.fresh;});
    var firstDateish=tbl.cols.filter(function(c){return /date|_on$|_at$|timestamp/i.test(c.name);})[0];
    tbl.cols.forEach(function(col){
      var singular=tbl.name.split(".").pop().toLowerCase().replace(/ies$/,"y").replace(/s$/,"");
      var idLike=/^id$/i.test(col.name)||col.name.toLowerCase()===singular+"_id";
      if(col.tags.unique||idLike)
        check("duplicate_count("+col.name+") = 0","No duplicate "+col.name+" in "+tbl.name,"uniqueness");
      if(col.missingPct!=null){
        var warnPct=Math.round(col.missingPct/2*100)/100;
        check("missing_percent("+col.name+") <= "+col.missingPct+"%",
          col.name+" missing at most "+col.missingPct+"% in "+tbl.name,"completeness",
          col.missingPct>0?["      warn: when > "+warnPct+"%","      fail: when > "+col.missingPct+"%"]:[]);
      }else if(!col.tags.nullable)
        check("missing_count("+col.name+") = 0","No nulls in "+tbl.name+"."+col.name,"completeness");
      if(col.values)
        check("invalid_count("+col.name+") = 0",col.name+" only has accepted values in "+tbl.name,"validity",
          ["      valid values: ["+col.values.map(yamlQ).join(", ")+"]"]);
      if(col.format)
        check("invalid_count("+col.name+") = 0",col.name+" is a valid "+col.format+" in "+tbl.name,"validity",
          ["      valid format: "+col.format]);
      if(col.regex)
        check("invalid_count("+col.name+") = 0",col.name+" matches its pattern in "+tbl.name,"validity",
          ["      valid regex: "+yamlQ(col.regex)]);
      if(col.range)
        check("invalid_count("+col.name+") = 0",col.name+" within "+col.range[0]+".."+col.range[1]+" in "+tbl.name,"validity",
          ["      valid min: "+col.range[0],"      valid max: "+col.range[1]]);
      if(col.ref)
        check("values in ("+col.name+") must exist in "+col.ref.table+" ("+col.ref.column+")",
          tbl.name+"."+col.name+" references "+col.ref.table+"."+col.ref.column,"referential");
      var fresh=col.fresh;
      if(!fresh&&!anyFresh&&col===firstDateish)fresh=FRESH[tier].slice();
      if(fresh){
        var extra2=[];
        if(fresh[0])extra2.push("      warn: when > "+fresh[0]);
        extra2.push("      fail: when > "+fresh[1]);
        check("freshness("+col.name+") < "+fresh[1],
          tbl.name+" landed within "+fresh[1]+" ("+tier+" SLA)","freshness",extra2);
      }
    });
    tbl.custom.forEach(function(c){
      out.push("  - failed rows:");
      out.push("      name: "+yamlQ(c.name));
      if(tbl.filter)out.push("      filter: "+yamlQ(tbl.filter));
      out.push("      fail query: |");
      c.query.split(/\n/).forEach(function(l){out.push("        "+l.trim());});
      attrs("custom").forEach(function(l){out.push(l);});
    });
  });
  return out.join("\n");
 }});
