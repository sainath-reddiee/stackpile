/* Stackpile tool: ge-generator (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("ge-generator",{id:"ge-generator",cat:"Data Engineering",name:"Great Expectations Snippet Generator",desc:"Generate Great Expectations Python expectations for a table — row count, nulls, uniqueness, value ranges.",
 sample:"orders[rowcount=1..1000000]: order_id[unique,notnull], total[range=0..100000,notnull], status[values=paid|pending|refunded], placed_on[notnull]",
 run:function(inp){
  /* Input:  table[rowcount=min..max]: col[tag,tag], col2[range=0..100], ...
     Tags: unique, notnull, nullable, range=min..max, values=a|b|c, regex=pattern
     A plain untagged column gets only an existence check — uniqueness and
     not-null are never assumed from column position or name. */
  var text=String(inp==null?"":inp).trim();
  if(!text)throw new Error("Use: table: col[unique,notnull], total[range=0..100000], status[values=paid|pending]");
  var colon=text.indexOf(":");
  if(colon<0)throw new Error("Use: table: col1[unique,notnull], col2[range=0..100] — the table name goes before the first ':'.");
  var head=text.slice(0,colon).trim(), body=text.slice(colon+1).trim();
  var rowMin=1,rowMax=null;
  var hm=head.match(/^([A-Za-z_][\w.]*)(?:\[rowcount=([\d]+)(?:\.\.([\d]+))?\])?$/i);
  if(!hm)throw new Error("Table part '"+head+"' must be a plain identifier, optionally with [rowcount=1..1000000].");
  var table=hm[1];
  if(hm[2]!=null){rowMin=parseInt(hm[2],10);rowMax=hm[3]!=null?parseInt(hm[3],10):null;
    if(rowMax!=null&&rowMax<rowMin)throw new Error("rowcount="+rowMin+".."+rowMax+" is inverted (min > max).");}
  if(!body)throw new Error("List at least one column after the colon, e.g. orders: order_id[unique,notnull].");
  /* split columns on commas that are not inside [...] */
  var parts=[],depth=0,cur="";
  for(var i=0;i<body.length;i++){
    var ch=body[i];
    if(ch==="[")depth++;
    if(ch==="]"){depth--;if(depth<0)throw new Error("Unbalanced ']' in the column list.");}
    if(ch===","&&depth===0){parts.push(cur);cur="";}else cur+=ch;
  }
  if(depth!==0)throw new Error("Unbalanced '[' in the column list — close every tag bracket.");
  if(cur.trim())parts.push(cur);
  function pyQ(v){return '"'+String(v).replace(/\\/g,"\\\\").replace(/"/g,'\\"').replace(/\n/g,"\\n")+'"';}
  function pyNum(v){return String(v);}
  var seen={},cols=[];
  parts.forEach(function(part){
    var m=part.trim().match(/^([A-Za-z_][\w]*)\s*(?:\[([\s\S]*)\])?$/);
    if(!m)throw new Error("Column '"+part.trim()+"' is not a plain identifier with optional [tags].");
    var name=m[1],key=name.toLowerCase();
    if(seen[key])throw new Error("Column '"+name+"' is listed twice (case-insensitive) — keep one entry per column.");
    seen[key]=1;
    var col={name:name,tags:{},range:null,values:null,regex:null};
    if(m[2]!=null&&m[2].trim()!==""){
      /* regex= swallows the rest of the bracket (commas are data there) */
      var rest=m[2];
      var rm=rest.match(/(?:^|,)\s*regex\s*=\s*([\s\S]+)$/i);
      if(rm){col.regex=rm[1].trim();rest=rest.slice(0,rm.index);}
      rest.split(",").map(function(x){return x.trim();}).filter(Boolean).forEach(function(tag){
        var low=tag.toLowerCase();
        var gm=low.match(/^range\s*=\s*(-?[\d.]+)\s*\.\.\s*(-?[\d.]+)$/);
        var vm=tag.match(/^values\s*=\s*(.+)$/i);
        if(gm){
          var lo=Number(gm[1]),hi=Number(gm[2]);
          if(!isFinite(lo)||!isFinite(hi))throw new Error("Column '"+name+"': range bounds must be numbers, e.g. range=0..100000.");
          if(lo>hi)throw new Error("Column '"+name+"': range "+lo+".."+hi+" is inverted (min > max).");
          col.range=[lo,hi];return;
        }
        if(vm){
          col.values=vm[1].split("|").map(function(v){return v.trim();});
          if(col.values.some(function(v){return v==="";}))throw new Error("Column '"+name+"': values= has an empty entry — separate accepted values with '|'.");
          var vs={},dd=[];col.values.forEach(function(v){if(!vs[v]){vs[v]=1;dd.push(v);}});col.values=dd;
          return;
        }
        if(["unique","notnull","not-null","nullable"].indexOf(low)<0)
          throw new Error("Column '"+name+"': unknown tag '"+tag+"' — tags: unique, notnull, nullable, range=0..100, values=a|b, regex=pattern.");
        col.tags[low]=1;
      });
      if(col.regex!=null){
        if(!col.regex)throw new Error("Column '"+name+"': regex= is empty.");
        try{new RegExp(col.regex);}catch(e){throw new Error("Column '"+name+"': regex '"+col.regex+"' does not compile — "+e.message);}
      }
      if(col.tags.nullable&&(col.tags.notnull||col.tags["not-null"]))
        throw new Error("Column '"+name+"': nullable and notnull contradict each other — pick one.");
    }
    cols.push(col);
  });
  if(!cols.length)throw new Error("List at least one column after the colon.");
  var suite=table.split(".").pop().toLowerCase()+"_suite";
  var lines=["import great_expectations as gx","",
    "# Expectations for table: "+table,
    "expectation_suite_name = "+pyQ(suite),
    "validator = batch.get_validator()  # your batch / datasource here",
    "validator.expect_table_row_count_to_be_between(min_value="+rowMin+(rowMax!=null?", max_value="+rowMax:"")+")",
    "validator.expect_table_columns_to_match_ordered_list(["+cols.map(function(c){return pyQ(c.name);}).join(", ")+"])"];
  var untagged=[];
  cols.forEach(function(c){
    var q=pyQ(c.name),any=false;
    if(c.tags.notnull||c.tags["not-null"]){lines.push("validator.expect_column_values_to_not_be_null("+q+")");any=true;}
    if(c.tags.unique){lines.push("validator.expect_column_values_to_be_unique("+q+")");any=true;}
    if(c.range){lines.push("validator.expect_column_values_to_be_between("+q+", min_value="+pyNum(c.range[0])+", max_value="+pyNum(c.range[1])+")");any=true;}
    if(c.values){lines.push("validator.expect_column_values_to_be_in_set("+q+", ["+c.values.map(pyQ).join(", ")+"])");any=true;}
    if(c.regex){lines.push("validator.expect_column_values_to_match_regex("+q+", "+pyQ(c.regex)+")");any=true;}
    if(!any&&!c.tags.nullable)untagged.push(c.name);
  });
  if(untagged.length)lines.push("# Untagged (existence only — add [unique], [notnull], [range=..], [values=..] to check values): "+untagged.join(", "));
  lines.push("validator.save_expectation_suite(discard_failed_expectations=False)");
  return lines.join("\n");
 }});
