/* Stackpile tool: star-schema (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("star-schema",{id:"star-schema",cat:"Data Engineering",name:"Star Schema Generator",desc:"Generate a dimensional model — dimension tables with surrogate keys and a fact table wired to them — from 'fact: measures | dimension: attributes | …'.",
 sample:"fct_orders: total, quantity | customer: name, city, tier | product: name, category",
 run:function(inp){
  /* Syntax: fact(grain=order_line): measure[:type[:additive|semi-additive|non-additive|degenerate]], …
             dim[scd1|scd2]: attr[:type], …   Types optional; defaults varchar / decimal(18,2). */
  var segs=String(inp||"").split("|").map(function(x){return x.trim();}).filter(Boolean);
  if(segs.length<2)throw new Error("Use: fact: measures | dimension: attributes | dimension: attributes");
  var TYPES=/^(varchar(\(\d{1,5}\))?|text|int|bigint|smallint|decimal\(\d{1,2},\d{1,2}\)|numeric\(\d{1,2},\d{1,2}\)|boolean|date|timestamp|double)$/i;
  function ident(s,what){if(!/^[A-Za-z_][\w]*$/.test(s))throw new Error(what+" '"+s+"' is not a plain identifier.");return s;}
  function parseCols(text,isFact,owner){
    var seen={},cols=[],parts=[],depth=0,cur="";
    for(var i=0;i<text.length;i++){var ch=text[i];
      if(ch==="(")depth++;else if(ch===")")depth--;
      if(ch===","&&depth===0){parts.push(cur);cur="";}else cur+=ch;}
    if(depth!==0)throw new Error("Unbalanced parentheses in "+owner+" column list: '"+text+"'");
    parts.push(cur);
    parts.map(function(c){return c.trim();}).filter(Boolean).forEach(function(raw){
      var parts=raw.split(":").map(function(x){return x.trim();});
      if(parts.length>3)throw new Error("Column '"+raw+"' in "+owner+": use name[:type"+(isFact?"[:additive|semi-additive|non-additive|degenerate]":"")+"]");
      var name=ident(parts[0],"Column");
      if(seen[name.toLowerCase()])throw new Error("Duplicate column '"+name+"' in "+owner+" — remove the repeat.");
      seen[name.toLowerCase()]=1;
      var type=parts[1]?parts[1].toLowerCase().replace(/\s+/g,""):(isFact?"decimal(18,2)":"varchar");
      if(!TYPES.test(type))throw new Error("Type '"+parts[1]+"' for "+owner+"."+name+" is not supported — use varchar(n), text, int, bigint, decimal(p,s), boolean, date, timestamp or double.");
      var kind=parts[2]?parts[2].toLowerCase():"";
      if(kind&&!isFact)throw new Error("Attribute '"+raw+"' in "+owner+": additivity/degenerate tags belong on fact measures, not dimension attributes.");
      if(kind&&["additive","semi-additive","non-additive","degenerate"].indexOf(kind)<0)throw new Error("Measure tag '"+parts[2]+"' on "+name+" — use additive, semi-additive, non-additive or degenerate.");
      if(kind==="degenerate"&&/^(decimal|numeric|int|bigint|smallint|double)/.test(type)&&!parts[1])type="varchar";
      cols.push({name:name,type:type,kind:kind||(isFact?"additive":"")});
    });
    if(!cols.length)throw new Error(owner+" has no columns — list at least one after the colon.");
    return cols;
  }
  function parse(seg,isFact){
    var m=seg.match(/^([^:]+):\s*(.+)$/);
    if(!m)throw new Error("Each segment needs 'name: col, col' — got '"+seg+"'");
    var head=m[1].trim(),scd="scd1",grain="";
    var sm=head.match(/^(.+?)\[\s*(scd1|scd2)\s*\]$/i);
    if(sm){if(isFact)throw new Error("SCD type belongs on a dimension, not the fact '"+head+"'.");head=sm[1].trim();scd=sm[2].toLowerCase();}
    else if(/\[/.test(head))throw new Error("Segment '"+head+"': dimension variant is [scd1] or [scd2], e.g. customer[scd2]: name, city");
    var gm=head.match(/^(.+?)\(\s*grain\s*=\s*([A-Za-z_][\w ]*?)\)$/i);
    if(gm){if(!isFact)throw new Error("Grain belongs on the fact, not dimension '"+head+"'.");head=gm[1].trim();grain=gm[2].trim();}
    else if(/\(/.test(head))throw new Error("Segment '"+head+"': fact variant is (grain=order_line), e.g. fct_orders(grain=order_line): total");
    var name=ident(head,isFact?"Fact":"Dimension");
    if(!isFact&&/^dim_/i.test(name))name=name.slice(4); /* dim_customer -> customer, never dim_dim_customer */
    return {name:name,scd:scd,grain:grain,cols:parseCols(m[2],isFact,(isFact?"fact ":"dim_")+name)};
  }
  var fact=parse(segs[0],true),dims=segs.slice(1).map(function(s){return parse(s,false);});
  var dimNames={};
  dims.forEach(function(d){
    if(dimNames[d.name.toLowerCase()])throw new Error("Duplicate dimension '"+d.name+"' — conform it once and reuse.");
    dimNames[d.name.toLowerCase()]=1;
    if(d.name.toLowerCase()===fact.name.toLowerCase()||("dim_"+d.name).toLowerCase()===fact.name.toLowerCase())
      throw new Error("Dimension '"+d.name+"' collides with the fact table name '"+fact.name+"'.");
    d.cols.forEach(function(c){
      if(c.name.toLowerCase()===d.name.toLowerCase()+"_key")throw new Error("Attribute '"+c.name+"' collides with the generated surrogate key in dim_"+d.name+" — rename it.");
    });
  });
  fact.cols.forEach(function(c){
    dims.forEach(function(d){
      if(c.name.toLowerCase()===d.name.toLowerCase()+"_key")throw new Error("Measure '"+c.name+"' collides with the generated foreign key to dim_"+d.name+" — rename it.");
    });
  });
  var out=[];
  dims.forEach(function(d){
    var natKey=d.name+"_id";
    var hasNat=d.cols.some(function(c){return c.name.toLowerCase()===natKey;});
    out.push("-- dim_"+d.name+": "+(d.scd==="scd2"?"SCD Type 2 (history rows, effective dating)":"SCD Type 1 (overwrite in place)"));
    out.push("create table dim_"+d.name+" (");
    var lines=["  "+d.name+"_key bigint generated always as identity primary key"];
    if(!hasNat)lines.push("  "+natKey+" varchar not null  -- natural/business key from source");
    d.cols.forEach(function(c){lines.push("  "+c.name+" "+c.type+(c.name.toLowerCase()===natKey?" not null  -- natural/business key from source":""));});
    if(d.scd==="scd2"){
      lines.push("  effective_from date not null",
                 "  effective_to date  -- null = current row",
                 "  is_current boolean not null default true",
                 "  row_hash varchar  -- hash of tracked attributes, for change detection");
    }
    out.push(lines.join(",\n"));
    out.push(");");
    var unknownCols=[d.name+"_key"].concat(hasNat?[]:[natKey]).concat(d.cols.map(function(c){return c.name;})).concat(d.scd==="scd2"?["effective_from","is_current"]:[]);
    var unknownVals=["-1"].concat(unknownCols.slice(1).map(function(cn){
      var col=d.cols.filter(function(c){return c.name===cn;})[0];
      if(cn==="effective_from")return "'1900-01-01'";
      if(cn==="is_current")return "true";
      return col&&/^(int|bigint|smallint|decimal|numeric|double)/.test(col.type)?"null":(col&&col.type==="boolean"?"null":"'Unknown'");
    }));
    out.push("insert into dim_"+d.name+" ("+unknownCols.join(", ")+") values ("+unknownVals.join(", ")+") overriding system value;  -- unknown member, facts never drop on a missing dim");
    out.push("");
  });
  out.push("create table "+fact.name+" (");
  var flines=[];
  dims.forEach(function(d){flines.push("  "+d.name+"_key bigint not null references dim_"+d.name+"("+d.name+"_key)");});
  var hasDate=dims.some(function(d){return d.name.toLowerCase()==="date";});
  if(!hasDate)flines.push("  date_key int not null  -- yyyymmdd, joins your dim_date");
  fact.cols.forEach(function(c){
    var note=c.kind==="degenerate"?"  -- degenerate dimension (stays on the fact, no dim table)":
             c.kind==="semi-additive"?"  -- semi-additive: sum across dims, never across time (use last/first)":
             c.kind==="non-additive"?"  -- NON-additive: do not sum; recompute from components":"";
    flines.push("  "+c.name+" "+c.type+note);
  });
  out.push(flines.join(",\n"));
  out.push(");","");
  out.push("-- Grain: "+(fact.grain?"one row per "+fact.grain:"one row per fact event (declare it: "+fact.name+"(grain=…) — grain is the contract every measure obeys)")+".");
  var nonAdd=fact.cols.filter(function(c){return c.kind!=="additive"&&c.kind!=="degenerate";});
  if(nonAdd.length)out.push("-- Careful: "+nonAdd.map(function(c){return c.name+" ("+c.kind+")";}).join(", ")+" must not be blindly summed in dashboards.");
  out.push("-- Conformed dimensions (one shared dim_"+dims[0].name+") beat one-off copies per mart.");
  return out.join("\n");
}});
