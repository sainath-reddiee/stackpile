/* Stackpile tool: incremental-gen (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
/* Input flexibility: existing dbt incremental model SQL / raw SELECT -> native DSL.
   Native pipe input returns null (byte-identical output). */
function __flexIncremental(inp){
  var s=String(inp==null?"":inp);
  if(!/\bselect\b/i.test(s)&&!/config\s*\(/i.test(s)&&!/is_incremental/i.test(s))return null;
  if(s.indexOf("|")>=0&&!/config\s*\(/i.test(s)&&!/\bselect\b[\s\S]*\bfrom\b/i.test(s))return null;
  var sql=s.replace(/--.*$/gm," ").replace(/\/\*[\s\S]*?\*\//g," ");
  function cfgVal(key){
    var m=sql.match(new RegExp(key+"\\s*=\\s*(\\[[^\\]]*\\]|'[^']*'|\"[^\"]*\")","i"));
    return m?m[1]:null;
  }
  var keys=[];
  var uk=cfgVal("unique_key");
  if(uk)keys=(uk.match(/[A-Za-z_][\w]*/g)||[]).filter(function(x){return x.toLowerCase()!=="unique_key";});
  var strategy=(cfgVal("incremental_strategy")||"").replace(/['"]/g,"").toLowerCase();
  var wm=null,wmM;
  if((wmM=sql.match(/([A-Za-z_][\w]*)\s*>=?\s*\(\s*select\s+max\(\s*\1\s*\)/i)))wm=wmM[1];
  else if((wmM=sql.match(/([A-Za-z_][\w]*)\s*>=?\s*(?:dateadd|date_add|timestampadd|now|current_timestamp|current_date)/i)))wm=wmM[1];
  else if((wmM=sql.match(/is_incremental\(\)[\s\S]{0,200}?([A-Za-z_][\w]*)\s*>=?/i)))wm=wmM[1];
  var src=null,sm;
  if((sm=sql.match(/\bref\(\s*'([\w]+)'\s*\)/i)))src="ref('"+sm[1]+"')";
  else if((sm=sql.match(/\bsource\(\s*'([\w]+)'\s*,\s*'([\w]+)'\s*\)/i)))src="source('"+sm[1]+"','"+sm[2]+"')";
  else if((sm=sql.match(/\bfrom\s+("?[\w]+"?(?:\s*\.\s*"?[\w]+"?){0,2})/i))){
    var t=sm[1].replace(/["\s]/g,"");
    if(!/^(select|unnest)$/i.test(t))src=t;
  }
  if(!src)
    throw new Error("Detected dbt/SQL paste but no upstream found — include the FROM, e.g. select ... from {{ source('raw','orders') }}, or use: fct_orders | order_id | updated_at | raw.orders");
  // select-list columns for key/watermark fallback
  var cols=[],selIdx=-1,selRe=/\bselect\b/gi;
  while((sm=selRe.exec(sql))){if(selIdx<0)selIdx=sm.index;}
  if(selIdx>=0){
    var rest=sql.slice(selIdx+6),cut=rest.search(/\bfrom\b/i);
    var list=cut>=0?rest.slice(0,cut):rest;
    list.split(",").forEach(function(part){
      var p=part.trim();
      var alias=p.match(/\bas\s+"?([A-Za-z_][\w]*)"?\s*$/i);
      var name=alias?alias[1]:(/^[A-Za-z_][\w]*(\.[A-Za-z_][\w]*)?$/.test(p)?p.split(".").pop():null);
      if(name&&cols.indexOf(name)<0)cols.push(name);
    });
  }
  if(!keys.length){
    var idCol=cols.filter(function(c){return /_id$/i.test(c)||/^id$/i.test(c);})[0];
    if(idCol)keys=[idCol];
  }
  if(!wm)wm=cols.filter(function(c){return /(_at|_on|_date|_ts)$/i.test(c);})[0]||null;
  if(!keys.length&&strategy!=="append")
    throw new Error("Detected dbt/SQL paste but no unique_key in config and no *_id column in the SELECT — add unique_key='order_id' to config(...) or list the key column, e.g. fct_orders | order_id | updated_at | raw.orders");
  if(!wm&&strategy!=="append")
    throw new Error("Detected dbt/SQL paste but no watermark found — add an is_incremental() filter like updated_at > (select max(updated_at) from {{ this }}) or use: fct_orders | order_id | updated_at | raw.orders");
  var base=src.replace(/.*'([\w]+)'.*/,"$1").split(".").pop();
  var model=/^(fct|dim|stg|int|mart)_/i.test(base)?base.replace(/^stg_/i,"fct_"):"fct_"+base;
  var alias=cfgVal("alias");
  if(alias)model=alias.replace(/['"]/g,"");
  var native=model+" | "+(keys.length?keys.join(", "):"-")+" | "+(wm||"-")+" | "+src;
  if(strategy&&["merge","delete+insert","append","insert_overwrite","microbatch","snapshot"].indexOf(strategy)>=0)
    native+=" | strategy="+strategy;
  return {native:native,
    note:"-- Detected: "+(/config\s*\(/i.test(s)?"existing dbt incremental model":"raw SQL SELECT")+" (unique_key="+(keys.join(", ")||"none/append")+", watermark="+(wm||"none")+", source="+src+") — regenerated as "+model+"; rename the model if that guess is wrong."};
}
__lazyFill("incremental-gen",{id:"incremental-gen",cat:"Data Engineering",name:"dbt Incremental Model Generator",desc:"Generate a dbt incremental model with a proper unique_key and watermark filter — no more full refreshes on big tables.",
 sample:"fct_orders | order_id | updated_at | raw.orders",
 extras:'<div class="row"><div><label class="f" for="igAdapter">Adapter</label><select id="igAdapter"><option value="snowflake">Snowflake</option><option value="bigquery">BigQuery</option><option value="postgres">Postgres</option><option value="duckdb">DuckDB</option><option value="databricks">Databricks</option><option value="spark">Spark</option></select></div></div>',
 run:function(inp){var __flex=__flexIncremental(inp);var __out=(function(inp){
  /* Input: model | unique_key(s) | watermark_col | source [| options...]
       unique_key: one column, comma list for composite grain, or '-' (append)
       options: adapter=snowflake|bigquery|postgres|duckdb|databricks|spark
                strategy=merge|delete+insert|append|insert_overwrite|microbatch|snapshot
                lookback=3            late-data window in days (>= watermark);
                                      for microbatch: N batches of lookback
                wm_type=date|timestamp
                on_schema_change=ignore|fail|append_new_columns|sync_all_columns
                partition_by=event_date   cluster_by=customer_id,status
                begin=2024-01-01 batch_size=hour|day|month|year   (microbatch)
                contract=on|off  grants=role1,role2  post_hook=macro_name
                merge_update_columns=a,b  full_refresh_guard=on|off */
  function elVal(id){try{var e=(typeof $==="function")?$(id):null;return e&&e.value?String(e.value):"";}catch(err){return "";}}
  var p=String(inp==null?"":inp).split("|").map(function(x){return x.trim();});
  if(p.length<4||p.slice(0,4).some(function(x){return !x;}))
    throw new Error("Use: model | unique_key | watermark_col | source_table — e.g. fct_orders | order_id, line_no | updated_at | ref('stg_orders') | adapter=snowflake | strategy=merge | lookback=3");
  var model=p[0];
  if(!/^[A-Za-z_][\w]*$/.test(model))throw new Error("Model name '"+model+"' is not a plain identifier.");
  var keys=p[1]==="-"?[]:p[1].split(",").map(function(x){return x.trim();}).filter(Boolean);
  keys.forEach(function(k){if(!/^[A-Za-z_][\w]*$/.test(k))throw new Error("unique_key part '"+k+"' is not a plain column name — composite keys are comma-separated, e.g. order_id, line_no.");});
  var kSeen={};keys.forEach(function(k){var l=k.toLowerCase();if(kSeen[l])throw new Error("unique_key lists '"+k+"' twice.");kSeen[l]=1;});
  var wm=p[2];
  if(wm!=="-"&&!/^[A-Za-z_][\w]*$/.test(wm))throw new Error("Watermark column '"+wm+"' must be one plain column name (or '-' for a full-scan append).");
  var src=p[3];
  var refM=src.match(/^ref\(\s*'([A-Za-z_][\w]*)'\s*\)$/i),
      srcM=src.match(/^source\(\s*'([A-Za-z_][\w]*)'\s*,\s*'([A-Za-z_][\w]*)'\s*\)$/i);
  var from;
  if(refM)from="{{ ref('"+refM[1]+"') }}";
  else if(srcM)from="{{ source('"+srcM[1]+"', '"+srcM[2]+"') }}";
  else if(/^[A-Za-z_][\w]*(\.[A-Za-z_][\w]*){0,2}$/.test(src))
    from=src+"  -- TODO: prefer {{ ref('"+src.split(".").pop()+"') }} or {{ source('raw', '"+src.split(".").pop()+"') }} so dbt knows the dependency";
  else throw new Error("Source '"+src+"' must be a plain table name, ref('model') or source('raw','table') with plain identifiers inside the quotes.");
  var opts={adapter:null,strategy:"merge",lookback:null,on_schema_change:null,partition_by:null,cluster_by:null,
    wm_type:"timestamp",begin:null,batch_size:"day",contract:false,grants:null,post_hook:null,
    merge_update_columns:null,full_refresh_guard:null};
  var explicit={};
  function identList(k,v,max){
    var cols=v.split(",").map(function(x){return x.trim();}).filter(Boolean),seen={};
    if(!cols.length||(max&&cols.length>max))throw new Error(k+" takes 1"+(max?"-"+max:" or more")+" columns, e.g. "+k+"=customer_id,status.");
    cols.forEach(function(c){
      if(!/^[A-Za-z_][\w]*$/.test(c))throw new Error(k+" part '"+c+"' is not a plain column/role name.");
      if(seen[c.toLowerCase()])throw new Error(k+" lists '"+c+"' twice.");
      seen[c.toLowerCase()]=1;});
    return cols;
  }
  function onOff(k,v){
    if(/^(on|true|yes)$/i.test(v))return true;
    if(/^(off|false|no)$/i.test(v))return false;
    throw new Error(k+"='"+v+"' must be on or off.");
  }
  p.slice(4).forEach(function(field){
    if(!field)return;
    var m=field.match(/^([A-Za-z_]+)\s*=\s*(.+)$/);
    if(!m)throw new Error("Option '"+field+"' must be key=value — adapter=snowflake, strategy=merge, lookback=3, on_schema_change=append_new_columns, partition_by=event_date, cluster_by=a,b, contract=on, grants=analytics.");
    var k=m[1].toLowerCase(),v=m[2].trim();explicit[k]=1;
    if(k==="adapter"){
      var a=v.toLowerCase().replace(/[-_]/g,"");
      if(a==="postgresql")a="postgres";
      if(["none","generic",""].indexOf(a)>=0)opts.adapter=null;
      else if(["snowflake","bigquery","postgres","duckdb","databricks","spark"].indexOf(a)<0)
        throw new Error("adapter='"+v+"' is not supported — use snowflake, bigquery, postgres, duckdb, databricks or spark (strategy validity differs per adapter).");
      else opts.adapter=a;
    }else if(k==="strategy"){
      var s=v.toLowerCase().replace(/-/g,"_");
      if(s==="delete_insert"||s==="delete+insert")s="delete+insert";
      else if(s==="micro_batch")s="microbatch";
      if(["merge","delete+insert","append","insert_overwrite","microbatch","snapshot"].indexOf(s)<0)
        throw new Error("strategy='"+v+"' is not supported — use merge, delete+insert, append, insert_overwrite, microbatch or snapshot.");
      opts.strategy=s;
    }else if(k==="lookback"){
      if(!/^\d+$/.test(v))throw new Error("lookback must be a whole number, e.g. lookback=3 (got '"+v+"').");
      opts.lookback=parseInt(v,10);
      if(opts.lookback>365)throw new Error("lookback="+opts.lookback+" reprocesses over a year every run — cap it at 365 or use a full refresh / microbatch backfill.");
    }else if(k==="wm_type"){
      v=v.toLowerCase();
      if(["date","timestamp"].indexOf(v)<0)throw new Error("wm_type='"+v+"' must be date or timestamp — it drives the watermark cast and BigQuery partition type.");
      opts.wm_type=v;
    }else if(k==="on_schema_change"){
      v=v.toLowerCase();
      if(["ignore","fail","append_new_columns","sync_all_columns"].indexOf(v)<0)
        throw new Error("on_schema_change='"+v+"' is not a dbt value — use ignore, fail, append_new_columns or sync_all_columns.");
      opts.on_schema_change=v;
    }else if(k==="partition_by"){
      if(!/^[A-Za-z_][\w]*$/.test(v))throw new Error("partition_by '"+v+"' must be one plain column name.");
      opts.partition_by=v;
    }else if(k==="cluster_by"){
      opts.cluster_by=identList(k,v,4);
    }else if(k==="begin"){
      var bm=v.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if(!bm)throw new Error("begin='"+v+"' must be YYYY-MM-DD (microbatch start date), e.g. begin=2024-01-01.");
      var d=new Date(Date.UTC(+bm[1],+bm[2]-1,+bm[3]));
      if(d.getUTCFullYear()!==+bm[1]||d.getUTCMonth()!==+bm[2]-1||d.getUTCDate()!==+bm[3])
        throw new Error("begin='"+v+"' is not a real calendar date.");
      if(d.getTime()>Date.now())throw new Error("begin='"+v+"' is in the future — microbatch would process zero batches. Use the first event date in the source.");
      opts.begin=v;
    }else if(k==="batch_size"){
      v=v.toLowerCase();
      if(["hour","day","month","year"].indexOf(v)<0)throw new Error("batch_size='"+v+"' must be hour, day, month or year (microbatch).");
      opts.batch_size=v;
    }else if(k==="contract"){
      opts.contract=onOff(k,v);
    }else if(k==="grants"){
      opts.grants=identList(k,v,10);
    }else if(k==="post_hook"){
      if(!/^[A-Za-z_][\w]*$/.test(v))
        throw new Error("post_hook='"+v+"' must be one macro name, e.g. post_hook=grant_select_on_this (define the macro in macros/; raw SQL is not interpolated).");
      opts.post_hook=v;
    }else if(k==="merge_update_columns"){
      opts.merge_update_columns=identList(k,v,50);
    }else if(k==="full_refresh_guard"){
      opts.full_refresh_guard=onOff(k,v);
    }else throw new Error("Unknown option '"+k+"' — options: adapter, strategy, lookback, wm_type, on_schema_change, partition_by, cluster_by, begin, batch_size, contract, grants, post_hook, merge_update_columns, full_refresh_guard.");
  });
  if(!explicit.adapter){
    var exAdapter=elVal("igAdapter").toLowerCase().replace(/[-_]/g,"");
    if(exAdapter){
      if(["snowflake","bigquery","postgres","duckdb","databricks","spark"].indexOf(exAdapter)<0)
        throw new Error("Adapter select value '"+exAdapter+"' is not snowflake, bigquery, postgres, duckdb, databricks or spark.");
      opts.adapter=exAdapter;
    }
  }
  var adapter=opts.adapter,strategy=opts.strategy;
  /* Adapter × strategy validity (dbt docs, supported incremental strategies):
     postgres:   append merge delete+insert microbatch
     bigquery:   merge insert_overwrite microbatch        (no append, no delete+insert)
     spark:      append merge insert_overwrite microbatch (no delete+insert)
     databricks: all five
     snowflake:  all five (insert_overwrite = whole-table replace)
     duckdb:     append merge delete+insert microbatch    (no insert_overwrite) */
  var MATRIX={
    snowflake:["merge","delete+insert","append","insert_overwrite","microbatch"],
    bigquery:["merge","insert_overwrite","microbatch"],
    postgres:["merge","delete+insert","append","microbatch"],
    duckdb:["merge","delete+insert","append","microbatch"],
    databricks:["merge","delete+insert","append","insert_overwrite","microbatch"],
    spark:["merge","append","insert_overwrite","microbatch"]};
  var SUGGEST={
    "bigquery:delete+insert":"BigQuery has no delete+insert — use strategy=merge (row upsert) or strategy=insert_overwrite with partition_by=<date col> (partition replace).",
    "bigquery:append":"dbt-bigquery has no append strategy — use strategy=merge with a unique_key, or strategy=insert_overwrite with partition_by=<date col>. (An incremental model with no unique_key still inserts new rows via merge.)",
    "spark:delete+insert":"dbt-spark has no delete+insert — use strategy=merge on Delta, or strategy=insert_overwrite with partition_by=<col>.",
    "postgres:insert_overwrite":"dbt-postgres has no insert_overwrite — use strategy=delete+insert or merge with a unique_key.",
    "duckdb:insert_overwrite":"dbt-duckdb has no insert_overwrite — use strategy=delete+insert or merge with a unique_key."};
  if(adapter&&strategy!=="snapshot"&&MATRIX[adapter].indexOf(strategy)<0)
    throw new Error("strategy="+strategy+" is not supported on adapter="+adapter+" (supported: "+MATRIX[adapter].join(", ")+", snapshot). "+
      (SUGGEST[adapter+":"+strategy]||"Pick a supported strategy."));
  /* partition_by / cluster_by are adapter configs, not portable */
  if(adapter==="snowflake"&&opts.partition_by)
    throw new Error("partition_by is not a dbt-snowflake config (micro-partitions are automatic) — use cluster_by="+opts.partition_by+" for clustering, or drop partition_by.");
  if((adapter==="postgres"||adapter==="duckdb")&&opts.partition_by)
    throw new Error("partition_by is not a dbt-"+adapter+" model config — "+(adapter==="postgres"?"declarative partitioning is DDL on the table, not a dbt config":"DuckDB has no table partitioning config")+". Drop partition_by.");
  if(adapter==="spark"&&opts.cluster_by)
    throw new Error("cluster_by is not a dbt-spark config — use partition_by for partitioning (Databricks liquid clustering is adapter=databricks).");
  if((adapter==="postgres"||adapter==="duckdb")&&opts.cluster_by)
    throw new Error("cluster_by is not a dbt-"+adapter+" config — it exists on snowflake, bigquery and databricks. Drop cluster_by.");
  if((strategy==="merge"||strategy==="delete+insert"||strategy==="snapshot")&&!keys.length)
    throw new Error("strategy="+strategy+" needs a unique_key — pass the grain column(s), or use strategy=append/insert_overwrite with '-' as the key.");
  if(strategy==="snapshot"&&wm==="-")
    throw new Error("strategy=snapshot (timestamp) needs an updated_at watermark column, not '-'.");
  if(opts.lookback!=null&&wm==="-"&&strategy!=="microbatch")
    throw new Error("lookback needs a watermark column to look back on — '-' means full scan every run.");
  if(opts.merge_update_columns&&strategy!=="merge")
    throw new Error("merge_update_columns only applies to strategy=merge (current strategy="+strategy+").");
  if(opts.contract&&strategy==="snapshot")
    throw new Error("contract=on does not apply to snapshots — dbt manages snapshot columns (dbt_valid_from/to, dbt_scd_id). Drop contract, or use an incremental model.");
  if(opts.contract&&(opts.on_schema_change==="append_new_columns"||opts.on_schema_change==="sync_all_columns"))
    throw new Error("contract=on conflicts with on_schema_change="+opts.on_schema_change+" — an enforced contract fixes the column set; use on_schema_change=fail (or ignore) and change the contract in schema.yml deliberately.");
  if(strategy!=="microbatch"&&(explicit.begin||explicit.batch_size))
    throw new Error("begin/batch_size only apply to strategy=microbatch (current strategy="+strategy+") — drop them or switch strategy.");
  if(strategy==="snapshot"&&(opts.partition_by||opts.cluster_by))
    throw new Error("partition_by/cluster_by are not emitted for snapshots here — snapshot table layout is adapter-managed; drop them or use an incremental model.");
  /* insert_overwrite requirements */
  var partitionReplace=["bigquery","spark","databricks"].indexOf(adapter)>=0||!adapter;
  if(strategy==="insert_overwrite"&&partitionReplace&&!opts.partition_by)
    throw new Error("strategy=insert_overwrite on "+(adapter||"an unspecified adapter")+" replaces whole partitions and needs partition_by=<date col> — without it dbt cannot know which partitions to overwrite. Add | partition_by=event_date (or use strategy=merge).");
  /* microbatch requirements */
  if(strategy==="microbatch"){
    if(wm==="-")throw new Error("strategy=microbatch needs an event-time watermark column (it becomes event_time), not '-'.");
    if(!opts.begin)throw new Error("strategy=microbatch needs begin=YYYY-MM-DD — the first event date to process, e.g. begin=2024-01-01. dbt splits begin..now into "+opts.batch_size+" batches.");
    if(adapter==="postgres"&&!keys.length)
      throw new Error("microbatch on postgres runs as merge and requires a unique_key — pass the grain column(s) instead of '-'.");
    if((adapter==="bigquery"||adapter==="spark")&&!opts.partition_by)
      throw new Error("microbatch on "+adapter+" runs as insert_overwrite and requires partition_by=<date col> (the partition the event_time falls in), e.g. partition_by=event_date.");
  }
  var keyCfg=keys.length===1?"'"+keys[0]+"'":"["+keys.map(function(k){return "'"+k+"'";}).join(", ")+"]";
  var guard=opts.full_refresh_guard!==null?opts.full_refresh_guard:(strategy!=="microbatch"&&strategy!=="snapshot");
  if(strategy==="snapshot"){
    var snapCfg=["    target_schema='snapshots',",
      "    unique_key="+keyCfg+",",
      "    strategy='timestamp',",
      "    updated_at='"+wm+"',",
      "    invalidate_hard_deletes=True"];
    if(opts.grants)snapCfg.push("    grants={'+select': ["+opts.grants.map(function(r){return "'"+r+"'";}).join(", ")+"]}");
    if(opts.post_hook)snapCfg.push("    post_hook=\"{{ "+opts.post_hook+"() }}\"");
    return ["{% snapshot "+model+" %}",
      "",
      "{{ config("].concat(snapCfg).concat([
      ") }}",
      "",
      "select *",
      "from "+from,
      "",
      "{% endsnapshot %}",
      "",
      "-- SCD2 history for "+model+(adapter?" on "+adapter:"")+" : dbt adds dbt_valid_from / dbt_valid_to / dbt_scd_id.",
      "-- Late-arriving rows: versioned by "+wm+" ("+opts.wm_type+"); a row arriving with an",
      "-- older "+wm+" than the current version does not rewrite history — backfill deliberately.",
      "-- Hard deletes: invalidate_hard_deletes=True closes the current row (dbt_valid_to set)",
      "-- when a key vanishes from the source. Rows whose "+wm+" does not advance are not",
      "-- re-versioned — a source that updates in place without touching "+wm+" needs",
      "-- strategy='check' instead.",
      "-- Full-refresh guard: snapshots are history — never --full-refresh this in prod;",
      "-- it rebuilds from the current source and destroys the version chain."]).join("\n");
  }
  var cfg=["materialized='incremental'"];
  if(keys.length)cfg.push("unique_key="+keyCfg);
  cfg.push("incremental_strategy='"+strategy+"'");
  if(strategy==="microbatch"){
    cfg.push("event_time='"+wm+"'");
    cfg.push("begin='"+opts.begin+"'");
    cfg.push("batch_size='"+opts.batch_size+"'");
    if(opts.lookback!=null)cfg.push("lookback="+opts.lookback);
  }
  if(opts.partition_by){
    if(adapter==="bigquery"||!adapter){
      var pType=opts.partition_by===wm?opts.wm_type:"date";
      cfg.push("partition_by={'field': '"+opts.partition_by+"', 'data_type': '"+pType+"'}");
    }else cfg.push("partition_by=['"+opts.partition_by+"']");
  }
  if(opts.cluster_by)cfg.push("cluster_by=["+opts.cluster_by.map(function(c){return "'"+c+"'";}).join(", ")+"]");
  if(opts.on_schema_change)cfg.push("on_schema_change='"+opts.on_schema_change+"'");
  if(opts.contract)cfg.push("contract={'enforced': True}");
  if(opts.grants)cfg.push("grants={'+select': ["+opts.grants.map(function(r){return "'"+r+"'";}).join(", ")+"]}");
  if(opts.post_hook)cfg.push("post_hook=\"{{ "+opts.post_hook+"() }}\"");
  if(opts.merge_update_columns)cfg.push("merge_update_columns=["+opts.merge_update_columns.map(function(c){return "'"+c+"'";}).join(", ")+"]");
  if(guard)cfg.push("full_refresh=False");
  var lines=["-- Model: "+model+" · adapter="+(adapter||"UNSPECIFIED")+" · strategy="+strategy+
               (keys.length?" · grain ("+keys.join(", ")+")":" · no unique_key")+
               (wm!=="-"?" · watermark "+wm+" ("+opts.wm_type+")":" · no watermark"),
             "{{ config("+cfg.join(", ")+") }}","","select *","from "+from];
  if(!adapter)
    lines.push("-- WARNING: adapter not specified, so strategy validity is UNCHECKED (e.g. delete+insert",
               "-- and append do not exist on BigQuery; partition_by above is BigQuery syntax).",
               "-- Add | adapter=snowflake|bigquery|postgres|duckdb|databricks|spark to validate.");
  if(strategy==="microbatch"){
    lines.push("",
      "-- Microbatch: dbt splits "+opts.begin+"..now into "+opts.batch_size+" batches on event_time="+wm+" and",
      "-- injects the batch window filter itself — do NOT add your own "+wm+" filter above.",
      "-- Re-running a batch replaces that window, so backfills are: dbt run --full-refresh",
      "-- (reprocesses from begin, batch by batch) or --event-time-start/--event-time-end.",
      "-- Late data: only inside lookback="+(opts.lookback!=null?opts.lookback+" batch(es)":"0 batches (add | lookback=2)")+" is reprocessed; later arrivals are missed.",
      "-- Hard deletes: NOT propagated — a deleted source row stays unless its whole batch",
      "-- window is reprocessed and the adapter replaces the window ("+
        (adapter==="postgres"?"postgres merges by unique_key, so deletes survive even then":
         adapter==="bigquery"||adapter==="spark"?"insert_overwrite window replace drops it":
         adapter==="databricks"?"replace_where window replace drops it":"delete+insert window replace drops it")+").");
    if(opts.partition_by&&opts.partition_by!==wm)
      lines.push("-- partition_by="+opts.partition_by+" must be derived from "+wm+" (e.g. date("+wm+")) or window replaces will miss partitions.");
  }else if(strategy==="insert_overwrite"&&adapter==="snowflake"){
    lines.push("",
      "-- WARNING: insert_overwrite on Snowflake replaces the WHOLE table with the query",
      "-- result — there is no partition replace and no watermark filter above, on purpose:",
      "-- the source must return full history every run. For incremental row upserts on",
      "-- Snowflake use strategy=merge; for partition-style replaces use delete+insert",
      "-- on a date key. Late data / deletes: whatever the source returns is the table.");
  }else if(wm!=="-"){
    var castType=opts.wm_type==="date"?"date":"timestamp";
    var maxExpr="(select coalesce(max("+wm+"), cast('1900-01-01' as "+castType+")) from {{ this }})";
    lines.push("","{% if is_incremental() %}");
    if(opts.lookback!=null&&opts.lookback>0)
      lines.push("  -- lookback "+opts.lookback+"d: late rows and equal-timestamp arrivals are reprocessed;",
                 "  -- "+(strategy==="append"?"append cannot dedupe them — downstream must handle repeats":
                           strategy==="insert_overwrite"?"partitions inside the lookback window are replaced wholesale":
                           "the "+strategy+" on ("+keys.join(", ")+") makes reprocessing idempotent"),
                 "  where "+wm+" >= {{ dbt.dateadd('day', -"+opts.lookback+", "+maxExpr+") }}");
    else if(opts.lookback===0)
      lines.push("  where "+wm+" >= "+maxExpr+"  -- >= not >: rows stamped exactly at the watermark are not lost; "+strategy+" dedupes them");
    else
      lines.push("  where "+wm+" > "+maxExpr+"  -- strict watermark: late data is missed — add | lookback=3 if the source delivers late");
    lines.push("{% endif %}");
    if(opts.wm_type==="timestamp")
      lines.push("-- Watermark is a timestamp: keep it in UTC end-to-end; a local-time "+wm+" compared",
                 "-- against a UTC max() silently drops or reprocesses hours of data at DST edges.");
  }else{
    lines.push("","-- No watermark: every run processes the full source. Add a watermark column",
               "-- (and lookback=N for late data) before this table gets big.");
  }
  /* late-arriving + deletes, per strategy */
  if(strategy==="merge")
    lines.push("-- Late-arriving: rows inside the lookback window update in place; older than that, missed.",
               "-- Hard deletes: NOT propagated — merge only upserts rows present in the batch. Use a",
               "-- soft-delete flag in the source, or strategy=snapshot for delete-aware history.");
  else if(strategy==="delete+insert")
    lines.push("-- Late-arriving: rows inside the lookback window replace their key; older than that, missed.",
               "-- Hard deletes: NOT propagated. Duplicate keys inside one batch are kept as duplicates —",
               "-- dedupe the source to the ("+keys.join(", ")+") grain before this model.");
  else if(strategy==="append")
    lines.push("-- Late-arriving: appended whenever they show up; re-runs and lookback reprocessing",
               "-- duplicate rows (append never dedupes). Hard deletes: never propagated.");
  else if(strategy==="insert_overwrite"&&adapter!=="snowflake")
    lines.push("-- Late-arriving: only if its partition is inside the reprocessed window — size lookback",
               "-- to cover your latest realistic arrival. Hard deletes: propagated inside replaced",
               "-- partitions, invisible outside them.");
  if(strategy==="append"&&keys.length)
    lines.push("-- NOTE: append ignores unique_key — duplicates are kept. Use strategy=merge or delete+insert to dedupe on ("+keys.join(", ")+").");
  if(strategy==="insert_overwrite"&&keys.length&&adapter!=="snowflake")
    lines.push("-- NOTE: insert_overwrite ignores unique_key — the partition is the grain, not ("+keys.join(", ")+").");
  if(opts.contract)
    lines.push("-- Contract enforced: every column + data_type must be declared in schema.yml for",
               "-- "+model+"; a renamed/retyped source column fails the build instead of drifting silently.");
  if(opts.grants)
    lines.push("-- Grants are re-applied by dbt on each run (grants config), so they survive table rebuilds.");
  if(opts.post_hook)
    lines.push("-- post_hook runs {{ "+opts.post_hook+"() }} after each build — define it in macros/ (it must be idempotent).");
  if(guard)
    lines.push("-- Full-refresh guard: full_refresh=False makes dbt REFUSE --full-refresh on this model,",
               "-- so an accidental full refresh cannot drop accumulated history / grants. To rebuild",
               "-- deliberately, remove full_refresh=False (or set full_refresh_guard=off) for that run.");
  else if(strategy!=="microbatch")
    lines.push("-- Full-refresh guard OFF: --full-refresh drops and rebuilds this table from the source;",
               "-- history not present in the source is lost. Add full_refresh_guard=on to lock it.");
  if(!opts.on_schema_change&&!opts.contract)
    lines.push("-- Schema drift: dbt default ignores new source columns — add | on_schema_change=append_new_columns to pick them up, or contract=on to fail loudly.");
  return lines.join("\n");
 })(__flex?__flex.native:inp);return __flex?__flex.note+"\n"+__out:__out;}});
