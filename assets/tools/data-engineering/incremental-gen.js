/* Stackpile tool: incremental-gen (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("incremental-gen",{id:"incremental-gen",cat:"Data Engineering",name:"dbt Incremental Model Generator",desc:"Generate a dbt incremental model with a proper unique_key and watermark filter — no more full refreshes on big tables.",
 sample:"fct_orders | order_id | updated_at | raw.orders",
 run:function(inp){
  /* Input: model | unique_key(s) | watermark_col | source [| options...]
       unique_key: one column, comma list for composite grain, or '-' (append)
       options: strategy=merge|delete+insert|append|snapshot
                lookback=3            late-data window in days (>= watermark)
                on_schema_change=ignore|fail|append_new_columns|sync_all_columns
                partition_by=event_date   cluster_by=customer_id,status */
  var p=String(inp==null?"":inp).split("|").map(function(x){return x.trim();});
  if(p.length<4||p.slice(0,4).some(function(x){return !x;}))
    throw new Error("Use: model | unique_key | watermark_col | source_table — e.g. fct_orders | order_id, line_no | updated_at | ref('stg_orders') | strategy=merge | lookback=3");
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
  var opts={strategy:"merge",lookback:null,on_schema_change:null,partition_by:null,cluster_by:null};
  p.slice(4).forEach(function(field){
    if(!field)return;
    var m=field.match(/^([A-Za-z_]+)\s*=\s*(.+)$/);
    if(!m)throw new Error("Option '"+field+"' must be key=value — strategy=merge, lookback=3, on_schema_change=append_new_columns, partition_by=event_date, cluster_by=a,b.");
    var k=m[1].toLowerCase(),v=m[2].trim();
    if(k==="strategy"){
      v=v.toLowerCase().replace(/_/g,"+").replace("deleteinsert","delete+insert");
      if(["merge","delete+insert","append","snapshot"].indexOf(v)<0)
        throw new Error("strategy='"+v+"' is not supported — use merge, delete+insert, append or snapshot.");
      opts.strategy=v;
    }else if(k==="lookback"){
      if(!/^\d+$/.test(v))throw new Error("lookback must be a whole number of days, e.g. lookback=3 (got '"+v+"').");
      opts.lookback=parseInt(v,10);
      if(opts.lookback>365)throw new Error("lookback="+opts.lookback+" days reprocesses over a year every run — cap it at 365 or use a full refresh.");
    }else if(k==="on_schema_change"){
      v=v.toLowerCase();
      if(["ignore","fail","append_new_columns","sync_all_columns"].indexOf(v)<0)
        throw new Error("on_schema_change='"+v+"' is not a dbt value — use ignore, fail, append_new_columns or sync_all_columns.");
      opts.on_schema_change=v;
    }else if(k==="partition_by"){
      if(!/^[A-Za-z_][\w]*$/.test(v))throw new Error("partition_by '"+v+"' must be one plain column name.");
      opts.partition_by=v;
    }else if(k==="cluster_by"){
      var cols=v.split(",").map(function(x){return x.trim();}).filter(Boolean);
      if(!cols.length||cols.length>4)throw new Error("cluster_by takes 1-4 columns, e.g. cluster_by=customer_id,status.");
      cols.forEach(function(c){if(!/^[A-Za-z_][\w]*$/.test(c))throw new Error("cluster_by part '"+c+"' is not a plain column name.");});
      opts.cluster_by=cols;
    }else throw new Error("Unknown option '"+k+"' — options: strategy, lookback, on_schema_change, partition_by, cluster_by.");
  });
  var strategy=opts.strategy;
  if((strategy==="merge"||strategy==="delete+insert"||strategy==="snapshot")&&!keys.length)
    throw new Error("strategy="+strategy+" needs a unique_key — pass the grain column(s), or use strategy=append with '-' as the key.");
  if(strategy==="snapshot"&&wm==="-")
    throw new Error("strategy=snapshot (timestamp) needs an updated_at watermark column, not '-'.");
  if(opts.lookback!=null&&wm==="-")
    throw new Error("lookback needs a watermark column to look back on — '-' means full scan every run.");
  var keyCfg=keys.length===1?"'"+keys[0]+"'":"["+keys.map(function(k){return "'"+k+"'";}).join(", ")+"]";
  if(strategy==="snapshot"){
    return ["{% snapshot "+model+" %}",
      "",
      "{{ config(",
      "    target_schema='snapshots',",
      "    unique_key="+keyCfg+",",
      "    strategy='timestamp',",
      "    updated_at='"+wm+"',",
      "    invalidate_hard_deletes=True",
      ") }}",
      "",
      "select *",
      "from "+from,
      "",
      "{% endsnapshot %}",
      "",
      "-- SCD2 history for "+model+": dbt adds dbt_valid_from / dbt_valid_to / dbt_scd_id.",
      "-- Rows whose "+wm+" does not advance are not re-versioned — a source that",
      "-- updates in place without touching "+wm+" needs strategy='check' instead."].join("\n");
  }
  var cfg=["materialized='incremental'"];
  if(keys.length)cfg.push("unique_key="+keyCfg);
  cfg.push("incremental_strategy='"+strategy+"'");
  if(opts.on_schema_change)cfg.push("on_schema_change='"+opts.on_schema_change+"'");
  if(opts.partition_by)cfg.push("partition_by={'field': '"+opts.partition_by+"', 'data_type': 'date'}");
  if(opts.cluster_by)cfg.push("cluster_by=["+opts.cluster_by.map(function(c){return "'"+c+"'";}).join(", ")+"]");
  var lines=["-- Model: "+model+" · strategy="+strategy+(keys.length?" · grain ("+keys.join(", ")+")":" · no unique_key (append-only)"),
             "{{ config("+cfg.join(", ")+") }}","","select *","from "+from];
  if(wm!=="-"){
    var maxExpr="(select coalesce(max("+wm+"), '1900-01-01') from {{ this }})";
    lines.push("","{% if is_incremental() %}");
    if(opts.lookback!=null&&opts.lookback>0)
      lines.push("  -- lookback "+opts.lookback+"d: late rows and equal-timestamp arrivals are reprocessed;",
                 "  -- "+(strategy==="append"?"append cannot dedupe them — downstream must handle repeats":"the "+strategy+" on ("+keys.join(", ")+") makes reprocessing idempotent"),
                 "  where "+wm+" >= {{ dbt.dateadd('day', -"+opts.lookback+", "+maxExpr+") }}");
    else if(opts.lookback===0)
      lines.push("  where "+wm+" >= "+maxExpr+"  -- >= not >: rows stamped exactly at the watermark are not lost; merge dedupes them");
    else
      lines.push("  where "+wm+" > "+maxExpr+"  -- strict watermark: late data is missed — add | lookback=3 if the source delivers late");
    lines.push("{% endif %}");
  }else{
    lines.push("","-- No watermark: every run appends the full source. Add a watermark column",
               "-- (and lookback=N for late data) before this table gets big.");
  }
  if(strategy==="append"&&keys.length)
    lines.push("","-- NOTE: append ignores unique_key — duplicates are kept. Use strategy=merge or delete+insert to dedupe on ("+keys.join(", ")+").");
  if(!opts.on_schema_change)
    lines.push("-- Schema drift: dbt default ignores new source columns — add | on_schema_change=append_new_columns to pick them up.");
  return lines.join("\n");
 }});
