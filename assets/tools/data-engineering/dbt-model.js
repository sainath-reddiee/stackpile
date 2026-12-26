/* Stackpile tool: dbt-model (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
/* Input flexibility: raw SELECT / existing dbt model SQL -> native DSL.
   Native input and CREATE TABLE return null (byte-identical output). */
function __flexDbtModel(inp){
  var s=String(inp==null?"":inp);
  if(/^\s*create\s+table/i.test(s))return null;
  if(/^\s*(version\s*:\s*2\s*\n)?\s*(models|sources)\s*:/m.test(s)){
    var yname=null,ycols=[],ytypes={},inCols=false,curCol=null,modelCount=0;
    s.split("\n").forEach(function(l){
      var t=l.trim(),mm;
      if(mm=t.match(/^-\s*name\s*:\s*['"]?([\w ]+?)['"]?\s*$/)){
        if(!inCols){modelCount++;if(!yname)yname=mm[1].trim();}
        else{curCol=mm[1].trim();if(ycols.indexOf(curCol)<0)ycols.push(curCol);}
      }else if(/^columns\s*:/.test(t))inCols=true;
      else if(inCols&&curCol&&(mm=t.match(/^data_type\s*:\s*(\S+)/)))ytypes[curCol]=mm[1];
      else if(/^(models|sources|tables)\s*:/.test(t))inCols=false;
    });
    if(!yname||!ycols.length)throw new Error("Detected dbt schema.yml but found no model with columns — expected models: - name: orders / columns: - name: order_id, or use: orders: order_id, total");
    return {native:yname+": "+ycols.map(function(c){return c+(ytypes[c]?":"+ytypes[c]:"");}).join(", "),
      note:"-- Detected: dbt schema.yml ("+ycols.length+" columns"+(ytypes[ycols[0]]?", types kept":"")+") — generated model for "+yname+(modelCount>1?"; only the first of "+modelCount+" models was used, paste one model at a time for the rest":"")+"."};
  }
  var csvLines=s.trim().split("\n").filter(function(l){return l.trim();});
  if(csvLines.length&&csvLines[0].indexOf(",")>0&&csvLines[0].indexOf(":")<0&&
     csvLines[0].split(",").every(function(h){return /^\s*"?[A-Za-z_][\w ]*"?\s*$/.test(h);})){
    var headers=csvLines[0].split(",").map(function(h){return h.trim().replace(/^"|"$/g,"");});
    return {native:"my_table: "+headers.join(", "),
      note:"-- Detected: CSV header ("+headers.length+" columns) — table name assumed my_table (rename it); types unknown, so no contract types were invented."};
  }
  if(!/\bselect\b/i.test(s)&&!/config\s*\(/i.test(s))return null;
  if(/^\s*[\w.]+\s*:\s*[\w,\s:()]+$/.test(s.trim()))return null;
  var sql=s.replace(/\{\{\s*config\([\s\S]*?\)\s*\}\}/i," ")
           .replace(/--.*$/gm," ").replace(/\/\*[\s\S]*?\*\//g," ");
  var refs=[],rm;
  var refRe=/\bref\(\s*'([\w]+)'\s*\)/gi;
  while((rm=refRe.exec(sql)))refs.push("ref('"+rm[1]+"')");
  var srcRe=/\bsource\(\s*'([\w]+)'\s*,\s*'([\w]+)'\s*\)/gi;
  while((rm=srcRe.exec(sql)))refs.push("source('"+rm[1]+"','"+rm[2]+"')");
  var tables=[],tm;
  var tblRe=/\b(?:from|join)\s+("?[\w]+"?(?:\s*\.\s*"?[\w]+"?){0,2})/gi;
  while((tm=tblRe.exec(sql))){
    var t=tm[1].replace(/["\s]/g,"");
    if(/^(select|unnest|lateral)$/i.test(t))continue;
    if(tables.indexOf(t)<0)tables.push(t);
  }
  // Final SELECT list (last select wins — CTE bodies come first).
  var selIdx=-1,sm,selRe=/\bselect\b/gi;
  while((sm=selRe.exec(sql)))selIdx=sm.index;
  if(selIdx<0)throw new Error("Detected dbt/SQL paste but no SELECT found — paste the model SQL, e.g. select order_id, total, updated_at from {{ source('raw','orders') }}, or use: orders: order_id, total, updated_at");
  var rest=sql.slice(selIdx+6).replace(/^\s*(distinct|all)\b/i,"");
  // cut at top-level FROM
  var depth=0,cut=rest.length,q=null;
  for(var i=0;i<rest.length;i++){
    var ch=rest[i];
    if(q){if(ch===q)q=null;continue;}
    if(ch==="'"||ch==='"'||ch==="`"){q=ch;continue;}
    if(ch==="(")depth++;else if(ch===")")depth--;
    else if(depth===0&&/[fF]/.test(ch)&&/^from\b/i.test(rest.slice(i,i+5))&&/\s/.test(rest[i-1]||" ")){cut=i;break;}
  }
  var list=rest.slice(0,cut);
  if(/(^|,)\s*(\w+\.)?\*\s*(,|$)/.test(list))
    throw new Error("Detected raw SQL with SELECT * — column names can't be extracted. List the columns explicitly, e.g. select order_id, customer_id, total, updated_at from raw.orders, or use: orders: order_id, customer_id, total, updated_at");
  var cols=[],seen={};
  (function splitTop(str){
    var d=0,cur="",qq=null;
    for(var j=0;j<str.length;j++){var c=str[j];
      if(qq){cur+=c;if(c===qq)qq=null;continue;}
      if(c==="'"||c==='"'||c==="`"){qq=c;cur+=c;continue;}
      if(c==="(")d++;else if(c===")")d--;
      if(c===","&&d===0){push(cur);cur="";}else cur+=c;}
    push(cur);
    function push(part){
      var p=part.trim();if(!p)return;
      var alias=p.match(/\bas\s+"?([A-Za-z_][\w]*)"?\s*$/i);
      var name=null;
      if(alias)name=alias[1];
      else if(/^[A-Za-z_][\w]*(\.[A-Za-z_][\w]*)?$/.test(p))name=p.split(".").pop();
      else{
        var tail=p.match(/\s([A-Za-z_][\w]*)$/);
        if(tail&&/[)\d'"]/.test(p.slice(0,p.length-tail[0].length)))name=tail[1];
      }
      if(name&&!seen[name.toLowerCase()]){seen[name.toLowerCase()]=1;cols.push(name);}
    }
  })(list);
  if(!cols.length)
    throw new Error("Detected raw SQL but no output columns could be extracted — alias expressions, e.g. select order_id, sum(total) as total from raw.orders group by 1, or use: orders: order_id, total");
  var upstream=refs.concat(tables.filter(function(t){return refs.join(" ").indexOf(t)<0;}));
  var main=tables[0]||(refs[0]||"").replace(/.*'([\w]+)'.*/,"$1")||"model";
  var table=main.split(".").pop();
  return {native:table+": "+cols.join(", "),
    note:"-- Detected: "+(/config\s*\(/i.test(s)?"existing dbt model SQL":"raw SQL SELECT")+" ("+cols.length+" columns"+(upstream.length?"; upstream: "+upstream.join(", "):"")+") — generated model for "+table+"; joins/filters/expressions are not carried over, re-add them in the model body."};
}
__lazyFill("dbt-model",{id:"dbt-model",cat:"Data Engineering",name:"dbt Model Generator",desc:"Generate a dbt model SQL file with config, source CTE and column list from a table name and columns — or paste a CREATE TABLE and the columns are read from the DDL. In-house, no dbt Cloud needed.",
 sample:"orders: order_id, customer_id, total, placed_on",
 extras:'<div class="row"><div><label class="f" for="dbtMat">Materialization</label><select id="dbtMat"><option value="table">table</option><option value="view">view</option><option value="incremental">incremental</option><option value="ephemeral">ephemeral</option><option value="snapshot">snapshot (SCD2)</option></select></div>'
 +'<div><label class="f" for="dbtAdapter">Adapter</label><select id="dbtAdapter"><option value="snowflake">Snowflake</option><option value="bigquery">BigQuery</option><option value="postgres">Postgres</option><option value="duckdb">DuckDB</option><option value="databricks">Databricks / Spark</option></select></div>'
 +'<div><label class="f" for="dbtStrategy">Incremental strategy</label><select id="dbtStrategy"><option value="auto">auto (adapter default)</option><option value="merge">merge</option><option value="delete+insert">delete+insert</option><option value="append">append</option><option value="insert_overwrite">insert_overwrite (BigQuery)</option></select></div></div>'
 +'<div class="row"><div><label class="f" for="dbtKey">unique_key (comma = composite)</label><input type="text" id="dbtKey" placeholder="first column if blank"></div>'
 +'<div><label class="f" for="dbtWatermark">Watermark column</label><input type="text" id="dbtWatermark" placeholder="auto: …_at / …_on / …_date"></div>'
 +'<div><label class="f" for="dbtLookback">Lookback days</label><input type="number" id="dbtLookback" value="0" min="0"></div></div>'
 +'<div class="row"><div><label class="f" for="dbtPartition">partition_by column</label><input type="text" id="dbtPartition" placeholder="BigQuery / Databricks"></div>'
 +'<div><label class="f" for="dbtCluster">cluster_by (comma list)</label><input type="text" id="dbtCluster" placeholder="Snowflake / BigQuery"></div>'
 +'<div><label class="f" for="dbtSchemaChange">on_schema_change</label><select id="dbtSchemaChange"><option value="">default (ignore)</option><option value="append_new_columns">append_new_columns</option><option value="sync_all_columns">sync_all_columns</option><option value="fail">fail</option></select></div></div>'
 +'<div class="row"><div><label class="f" for="dbtSource">Source name / ref model</label><input type="text" id="dbtSource" value="raw"></div>'
 +'<div><label class="f" for="dbtFrom">Read from</label><select id="dbtFrom"><option value="source">source()</option><option value="ref">ref()</option></select></div>'
 +'<div><label class="f" for="dbtDedupe">Dedupe on key (latest watermark wins)</label><select id="dbtDedupe"><option value="no">no</option><option value="yes">yes</option></select></div></div>'
 +'<div class="row"><div><label class="f" for="dbtTags">Tags (comma list)</label><input type="text" id="dbtTags" placeholder="daily, finance"></div>'
 +'<div><label class="f" for="dbtOwner">meta owner</label><input type="text" id="dbtOwner" placeholder="data-eng"></div>'
 +'<div><label class="f" for="dbtContract">Enforce contract</label><select id="dbtContract"><option value="no">no</option><option value="yes">yes (needs column types)</option></select></div></div>'
 +'<label class="f" for="dbtHooks">pre_hook SQL (optional) · post_hook after a | </label><input type="text" id="dbtHooks" placeholder="grant select on {{ this }} to role reporter">',
 run:function(inp){var __flex=__flexDbtModel(inp);var __out=(function(inp){
   var table,cols=[],types={};
   function val(id){var e=$(id);return e&&e.value!=null?String(e.value).trim():"";}
   function splitTop(str){
     var depth=0,segs=[],cur="",q=null;
     for(var i=0;i<str.length;i++){var ch=str[i];
       if(q){cur+=ch;if(ch===q){if(str[i+1]===q){cur+=str[i+1];i++;}else q=null;}continue;}
       if(ch==="'"||ch==='"'||ch==="`"){q=ch;cur+=ch;continue;}
       if(ch==="(")depth++;if(ch===")")depth--;
       if(ch===","&&depth===0){segs.push(cur);cur="";}else cur+=ch;
     }
     if(cur.trim())segs.push(cur);
     return segs;
   }
   function addCol(name,type){
     var key=name.toLowerCase();
     if(cols.some(function(c){return c.toLowerCase()===key;}))throw new Error("Duplicate column '"+name+"' — column names must be unique (case-insensitive).");
     cols.push(name); if(type)types[name]=type;
   }
   if(/^\s*create\s+table/i.test(inp)){
     var dm=inp.match(/create\s+table\s+(?:if\s+not\s+exists\s+)?((?:"[^"]+"|`[^`]+`|\[[^\]]+\]|[\w]+)(?:\s*\.\s*(?:"[^"]+"|`[^`]+`|\[[^\]]+\]|[\w]+))*)\s*\(([\s\S]*)$/i);
     if(!dm)throw new Error("That DDL didn't parse — use CREATE TABLE name (col type, col type, …).");
     table=dm[1].split(".").pop().trim().replace(/^["`[]|["`\]]$/g,"");
     var body=dm[2],depth=0,cut=body.length;
     for(var bi=0;bi<body.length;bi++){var bc=body[bi];if(bc==="(")depth++;else if(bc===")"){if(depth===0){cut=bi;break;}depth--;}}
     splitTop(body.slice(0,cut)).forEach(function(sg){
       var t=sg.trim();if(!t)return;
       var qm=t.match(/^"([^"]+)"|^`([^`]+)`|^\[([^\]]+)\]/);
       var name,rest;
       if(qm){name=qm[1]||qm[2]||qm[3];rest=t.slice(qm[0].length).trim();}
       else{
         var first=t.split(/\s+/)[0];
         if(/^(primary|foreign|check|constraint)$/i.test(first))return;
         if(/^(unique|key|index)$/i.test(first)&&(/^\S+\s*\(/.test(t)||(t.split(/\s+/).length>2&&!/^(unique|key|index)\s+(varchar|char|text|int|bigint|smallint|decimal|numeric|date|timestamp|boolean|float|double)/i.test(t))))return;
         name=first.replace(/["`[\]]/g,"");rest=t.slice(first.length).trim();
       }
       var tm=rest.match(/^([A-Za-z][\w]*(?:\s+(?:precision|varying))?(?:\s*\([^)]*\))?)/);
       addCol(name,tm?tm[1].replace(/\s+/g," "):null);
     });
     if(!cols.length)throw new Error("No columns found in that DDL.");
   }else{
     var m=inp.trim().match(/^([^:]+):\s*(.+)$/); if(!m)throw new Error("Use: table_name: col1, col2, col3 — or paste a CREATE TABLE statement");
     table=m[1].trim().split(".").pop();
     splitTop(m[2]).forEach(function(part){
       var p=part.trim();if(!p)return;
       var cm=p.match(/^([A-Za-z_][\w]*|"[^"]+"|`[^`]+`|\[[^\]]+\])\s*(?::\s*|\s+)?([A-Za-z][\w]*(?:\s*\([^)]*\))?)?$/);
       if(!cm)throw new Error("Column '"+p+"' didn't parse — use name or name:type per column.");
       addCol(cm[1].replace(/^["`[]|["`\]]$/g,""),cm[2]||null);
     });
   }
   if(!cols.length)throw new Error("List at least one column.");
   if(!/^[\w][\w ]*$/.test(table))throw new Error("Table/model name '"+table+"' contains characters that don't belong in a source table name.");
   var mat=val("dbtMat")||"table";
   var adapter=val("dbtAdapter")||"snowflake";
   var strategy=val("dbtStrategy")||"auto";
   var schemaChange=val("dbtSchemaChange");
   var partition=val("dbtPartition"),cluster=val("dbtCluster");
   var contract=val("dbtContract")==="yes",dedupe=val("dbtDedupe")==="yes";
   var fromKind=val("dbtFrom")||"source",sourceName=val("dbtSource")||"raw";
   var lookbackRaw=val("dbtLookback")||"0";
   if(!/^\d+$/.test(lookbackRaw))throw new Error("Lookback days must be a whole number >= 0, got '"+lookbackRaw+"'.");
   var lookback=parseInt(lookbackRaw,10);
   function jinjaStr(v){return String(v).replace(/\\/g,"\\\\").replace(/'/g,"\\'");}
   function ident(c){return /^[A-Za-z_][\w]*$/.test(c)?c:'"'+String(c).replace(/"/g,'""')+'"';}
   function findCol(name,label){
     var hit=cols.filter(function(c){return c.toLowerCase()===String(name).toLowerCase();})[0];
     if(!hit)throw new Error(label+" '"+name+"' is not one of the columns ("+cols.join(", ")+").");
     return hit;
   }
   function colList(raw,label){
     if(!raw)return[];
     return raw.split(",").map(function(s){return findCol(s.trim(),label);});
   }
   var keyCols=colList(val("dbtKey"),"unique_key");
   if(!keyCols.length)keyCols=[cols[0]];
   var wm=val("dbtWatermark")?findCol(val("dbtWatermark"),"Watermark column")
     :cols.filter(function(c){return /(_at|_on|_date|_ts)$/i.test(c);})[0];
   var clusterCols=colList(cluster,"cluster_by");
   var partitionCol=partition?findCol(partition,"partition_by"):null;
   if(["table","view","incremental","ephemeral","snapshot"].indexOf(mat)<0)throw new Error("Unknown materialization '"+mat+"'.");
   if(mat!=="incremental"&&strategy!=="auto")throw new Error("incremental_strategy='"+strategy+"' only applies to materialized='incremental' — this model is '"+mat+"'.");
   if(mat!=="incremental"&&schemaChange)throw new Error("on_schema_change only applies to incremental models — this model is '"+mat+"'.");
   if(mat!=="incremental"&&lookback>0)throw new Error("Lookback only applies to incremental models.");
   if(dedupe&&!wm)throw new Error("Dedupe needs a watermark/tiebreak column (…_at / …_on / …_date) — add one or set Watermark column.");
   if(contract){
     var untyped=cols.filter(function(c){return !types[c];});
     if(untyped.length)throw new Error("Contract enforcement needs a data_type for every column — missing: "+untyped.join(", ")+". Paste CREATE TABLE DDL or use name:type per column.");
     if(mat==="ephemeral")throw new Error("dbt contracts cannot be enforced on ephemeral models.");
   }
   if(partitionCol&&adapter==="postgres")throw new Error("dbt-postgres has no partition_by config — partition the table in DDL (CREATE TABLE … PARTITION BY) or use Databricks/BigQuery partitioning.");
   if(partitionCol&&adapter==="snowflake")throw new Error("Snowflake has no partition_by in dbt — use cluster_by instead (micro-partitions are automatic).");
   if(clusterCols.length&&["snowflake","bigquery"].indexOf(adapter)<0)throw new Error("cluster_by is a Snowflake/BigQuery config — adapter '"+adapter+"' will ignore or reject it.");
   if(adapter==="bigquery"&&clusterCols.length>4)throw new Error("BigQuery allows at most 4 cluster_by columns, got "+clusterCols.length+".");
   if(mat==="incremental"){
     if(strategy==="auto")strategy=(adapter==="bigquery"&&partitionCol)?"insert_overwrite":"merge";
     if(strategy==="insert_overwrite"&&adapter!=="bigquery")throw new Error("insert_overwrite is a BigQuery (and Spark) strategy — adapter '"+adapter+"' should use merge or delete+insert.");
     if(strategy==="insert_overwrite"&&!partitionCol)throw new Error("insert_overwrite without partition_by on BigQuery overwrites the whole table every run — set partition_by to your date/timestamp column.");
     if(strategy==="delete+insert"&&adapter==="bigquery")throw new Error("BigQuery dbt adapter does not support delete+insert — use merge, or insert_overwrite with partition_by.");
     if(strategy==="append"&&val("dbtKey"))throw new Error("append strategy ignores unique_key (rows are never matched) — clear unique_key or pick merge/delete+insert.");
     if(!wm&&strategy!=="append")throw new Error("Incremental "+strategy+" needs a watermark column (…_at / …_on / …_date) for the is_incremental() filter — add one or set Watermark column. Without it every run re-merges the full source.");
   }
   if(mat==="snapshot"&&!wm)throw new Error("Timestamp-strategy snapshot needs an updated_at watermark column (…_at / …_on / …_date).");
   if(mat==="snapshot"&&!/^[A-Za-z_][\w]*$/.test(table))throw new Error("Snapshot name '"+table+"_snapshot' must be a plain identifier — rename the source table/model first.");
   var tags=val("dbtTags")?val("dbtTags").split(",").map(function(s){return s.trim();}).filter(Boolean):[];
   tags.forEach(function(t){if(!/^[A-Za-z0-9_][\w-]*$/.test(t))throw new Error("Tag '"+t+"' is not a valid dbt tag (letters, digits, _ and -).");});
   var owner=val("dbtOwner");
   if(owner&&!/^[\w .@-]+$/.test(owner))throw new Error("meta owner '"+owner+"' contains characters that don't belong in a config string.");
   var hooks=val("dbtHooks"),preHook="",postHook="";
   if(hooks){var hp=hooks.split("|");preHook=(hp[0]||"").trim();postHook=(hp[1]||"").trim();
     if(hp.length>2)throw new Error("Hooks: use 'pre_hook SQL | post_hook SQL' — at most one | separator.");}
   var cfgParts=["materialized='"+mat+"'"];
   if(mat==="incremental"){
     if(strategy!=="append")cfgParts.push("unique_key="+(keyCols.length===1?"'"+jinjaStr(keyCols[0])+"'":"["+keyCols.map(function(c){return "'"+jinjaStr(c)+"'";}).join(", ")+"]"));
     cfgParts.push("incremental_strategy='"+strategy+"'");
     if(schemaChange)cfgParts.push("on_schema_change='"+schemaChange+"'");
   }
   if(partitionCol&&adapter==="bigquery"){
     var ptype=(types[partitionCol]||"").toLowerCase();
     var dtype=/timestamp/.test(ptype)?"timestamp":/datetime/.test(ptype)?"datetime":"date";
     cfgParts.push("partition_by={'field': '"+jinjaStr(partitionCol)+"', 'data_type': '"+dtype+"', 'granularity': 'day'}");
   }
   if(partitionCol&&(adapter==="databricks"||adapter==="duckdb"))cfgParts.push("partition_by=['"+jinjaStr(partitionCol)+"']");
   if(clusterCols.length)cfgParts.push("cluster_by=["+clusterCols.map(function(c){return "'"+jinjaStr(c)+"'";}).join(", ")+"]");
   if(contract)cfgParts.push("contract={'enforced': true}");
   if(tags.length)cfgParts.push("tags=["+tags.map(function(t){return "'"+jinjaStr(t)+"'";}).join(", ")+"]");
   if(owner)cfgParts.push("meta={'owner': '"+jinjaStr(owner)+"'}");
   if(preHook)cfgParts.push("pre_hook=\""+preHook.replace(/"/g,'\\"')+"\"");
   if(postHook)cfgParts.push("post_hook=\""+postHook.replace(/"/g,'\\"')+"\"");
   var fromExpr=fromKind==="ref"?"{{ ref('"+jinjaStr(sourceName==="raw"?table:sourceName)+"') }}"
     :"{{ source('"+jinjaStr(sourceName)+"', '"+jinjaStr(table)+"') }}";
   var colLines=cols.map(ident).join(",\n        ");
   var lines=[];
   if(mat==="snapshot"){
     lines.push("{% snapshot "+table+"_snapshot %}","",
       "{{ config(",
       "    target_schema='snapshots',",
       "    strategy='timestamp',",
       "    unique_key="+(keyCols.length===1?"'"+jinjaStr(keyCols[0])+"'":"["+keyCols.map(function(c){return "'"+jinjaStr(c)+"'";}).join(", ")+"]")+",",
       "    updated_at='"+jinjaStr(wm)+"',",
       "    invalidate_hard_deletes=true",
       ") }}","",
       "select","        "+colLines,"from "+fromExpr,"",
       "{% endsnapshot %}","",
       "-- Save as snapshots/"+table+"_snapshot.sql and run: dbt snapshot",
       "-- dbt adds dbt_valid_from / dbt_valid_to / dbt_scd_id; hard deletes close rows (invalidate_hard_deletes).");
     return lines.join("\n");
   }
   lines.push("{{ config("+cfgParts.join(", ")+") }}","","with source as (","    select * from "+fromExpr,"),","");
   if(dedupe){
     var part=keyCols.map(ident).join(", ");
     if(adapter==="postgres"){
       lines.push("renamed as (","    select","        "+colLines,"    from (",
         "        select *, row_number() over (partition by "+part+" order by "+ident(wm)+" desc) as _rn",
         "        from source","    ) as ranked","    where _rn = 1",")","");
     }else{
       lines.push("renamed as (","    select","        "+colLines,"    from source",
         "    qualify row_number() over (partition by "+part+" order by "+ident(wm)+" desc) = 1",")","");
     }
   }else{
     lines.push("renamed as (","    select","        "+colLines,"    from source",")","");
   }
   lines.push("select * from renamed");
   if(mat==="incremental"&&wm){
     var maxExpr="(select coalesce(max("+ident(wm)+"), '1900-01-01') from {{ this }})";
     var bound=maxExpr;
     if(lookback>0){
       if(adapter==="snowflake")bound="dateadd(day, -"+lookback+", "+maxExpr+")";
       else if(adapter==="bigquery")bound="timestamp_sub("+maxExpr+", interval "+lookback+" day)";
       else if(adapter==="databricks")bound="date_add("+maxExpr+", -"+lookback+")";
       else bound=maxExpr+" - interval '"+lookback+" days'";
     }
     lines.push("","{% if is_incremental() %}","  where "+ident(wm)+" >= "+bound,"{% endif %}");
     lines.push("","-- >= (not >) + "+(strategy==="append"?"append: expect duplicates inside the lookback window, dedupe downstream":
       strategy+" on unique_key "+keyCols.join("+"))+" means same-timestamp late arrivals are reprocessed, not lost."+(lookback>0?" Lookback "+lookback+"d covers late data.":""));
   }
   if(mat==="ephemeral")lines.push("","-- Ephemeral: inlined as a CTE into downstream models, nothing is built in the warehouse.");
   if(contract)lines.push("","-- Contract enforced: schema.yml must declare every column with data_type ("+
     cols.map(function(c){return c+": "+types[c];}).join(", ")+") or dbt build fails before running.");
   return lines.join("\n");
 })(__flex?__flex.native:inp);return __flex?__flex.note+"\n"+__out:__out;}});
