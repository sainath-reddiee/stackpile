/* Stackpile tool: pyspark-template (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("pyspark-template",{id:"pyspark-template",cat:"Data Engineering",name:"PySpark Job Template",desc:"Generate a PySpark batch job skeleton — SparkSession, read, dedupe on a key, partition and write — from a source and target.",
 sample:"s3://lake/raw/orders | s3://lake/gold/orders | order_id | placed_on",
 extras:'<div class="row"><div><label class="f" for="psFormat">Format</label><select id="psFormat"><option value="parquet">Parquet</option><option value="delta">Delta Lake</option><option value="iceberg">Apache Iceberg</option><option value="csv">CSV</option><option value="json">JSON</option><option value="avro">Avro</option><option value="orc">ORC</option></select></div><div><label class="f" for="psMode">Write mode</label><select id="psMode"><option value="overwrite">Overwrite (full reload)</option><option value="append">Append (incremental batch)</option><option value="errorifexists">Error if exists</option><option value="ignore">Ignore if exists</option></select></div><div><label class="f" for="psSink">Sink</label><select id="psSink"><option value="batch">Batch</option><option value="streaming">Streaming (Structured Streaming)</option></select></div><div><label class="f" for="psMerge">Merge upsert</label><select id="psMerge"><option value="no_merge">No merge — plain write</option><option value="merge">MERGE INTO upsert (Delta/Iceberg)</option></select></div><div><label class="f" for="psUpdated">Updated-at column (dedupe tiebreak, optional)</label><input type="text" id="psUpdated" placeholder="updated_at"></div></div>',
 run:function(inp){
   /* Input: source | target | dedupe_key(s) | partition_col
             [| format | write_mode | updated_at_col]        (positional, legacy)
             [| key=value ...]  format= mode= updated= sink=batch|streaming
               merge=on|off merge_key=a,b delete_flag=is_deleted
               checkpoint=s3://bucket/chk trigger=1m|available_now|once
               watermark_col=event_ts watermark_delay=10m
               schema=id:long,amount:double  schema_evolution=on|off
               shuffle_partitions=400 aqe=on|off partition_size_mb=128 dq=on|off
               target_table=catalog.db.table */
   function elVal(id){try{var e=(typeof $==="function")?$(id):null;return e&&e.value?String(e.value):"";}catch(err){return "";}}
   var __raw=String(inp==null?"":inp).trim(),__note="";
   if(__raw&&__raw.indexOf("|")<0){
     var __paths=__raw.match(/([A-Za-z][\w+.-]*:\/\/[^\s,]+|[A-Za-z_][\w]*(?:\.[A-Za-z_][\w]*){1,2})/g)||[];
     var __dk=__raw.match(/dedupe(?:d)?\s+(?:on|by)\s+([A-Za-z_][\w]*(?:\s*,\s*[A-Za-z_][\w]*)*)/i);
     var __pb=__raw.match(/partition(?:ed)?\s+by\s+([A-Za-z_][\w]*(?:\s*,\s*[A-Za-z_][\w]*)*)/i);
     var __fm=__raw.match(/\b(parquet|delta|iceberg|csv|json|avro|orc)\b/i);
     if(__paths.length>=2&&__dk&&__pb){__raw=__paths[0]+" | "+__paths[__paths.length-1]+" | "+__dk[1].split(/,\s*(?:write|read|partition)/i)[0]+" | "+__pb[1]+(__fm?" | format="+__fm[1].toLowerCase():"");
       __note="# Detected: plain-English job description (source="+__paths[0]+", target="+__paths[__paths.length-1]+", dedupe="+__dk[1].split(/,\s*(?:write|read|partition)/i)[0]+", partition="+__pb[1]+").\n";}
     else if(/create\s+table/i.test(__raw)){var __dm=__raw.match(/create\s+table\s+(?:if\s+not\s+exists\s+)?([`"\w.]+)\s*\(([^)]*)\)/i);
       if(__dm){var __cols=__dm[2].split(",").map(function(x){return x.trim().split(/\s+/)[0].replace(/[`"]/g,"");});
         var __key=__cols.filter(function(c){return /_id$/i.test(c);})[0]||__cols[0];
         var __pc=__cols.filter(function(c){return /date|_on$|_at$/i.test(c);})[0]||"none";
         throw new Error("Detected: CREATE TABLE DDL for "+__dm[1].replace(/[`"]/g,"")+" — a job also needs source and target paths, which DDL does not carry. Use: s3://lake/raw/"+__dm[1].replace(/[`"]/g,"").split(".").pop()+" | s3://lake/gold/"+__dm[1].replace(/[`"]/g,"").split(".").pop()+" | "+__key+" | "+__pc);}}}
   var p=__raw.split("|").map(function(x){return x.trim();});
   if(p.length<4||!p[0]||!p[1]||!p[2]||!p[3])
     throw new Error("Use: source_path | target_path | dedupe_key (comma list) | partition_col [| format | write_mode | updated_at_col] [| sink=batch|streaming | merge=on | checkpoint=...]");
   var src=p[0],tgt=p[1];
   [src,tgt].forEach(function(v){if(/[\n\r\0]/.test(v))throw new Error("Path '"+v+"' contains a newline/control character — refusing to interpolate it into Python.");});
   if(src===tgt)throw new Error("Source and target are the same path — reading and overwriting one location destroys the input mid-job.");
   function identList(label,v){
     var out=[],seen={};
     String(v).split(",").map(function(c){return c.trim();}).forEach(function(c){
       if(!c)throw new Error("Empty "+label+" — check for a trailing or doubled comma.");
       if(!/^[A-Za-z_][\w]*$/.test(c))throw new Error(label+" '"+c+"' is not a plain identifier.");
       if(seen[c.toLowerCase()])throw new Error("Duplicate "+label+" '"+c+"'.");
       seen[c.toLowerCase()]=1;out.push(c);});
     return out;
   }
   var keys=/^none$/i.test(p[2])?[]:identList("dedupe key",p[2]);
   var parts=/^none$/i.test(p[3])?[]:identList("partition column",p[3]);
   if(parts.length>4)throw new Error("Partitioning by "+parts.length+" columns multiplies small files — keep ≤4, most-filtered first.");
   var part=parts[0]||keys[0]||"";
   var partArgs=parts.map(function(x){return JSON.stringify(x);}).join(", ");
   /* trailing fields: positional (format/mode/updated) or key=value */
   var positional=[],kv={};
   p.slice(4).forEach(function(f){
     if(!f)return;
     var m=f.match(/^([a-z_]+)\s*=\s*(.+)$/);
     if(m)kv[m[1]]=m[2].trim();else positional.push(f);
   });
   if(positional.length>3)
     throw new Error("Too many positional fields after partition_col (format | mode | updated_at) — use key=value options after that, e.g. | sink=streaming | merge=on | checkpoint=s3://bucket/chk.");
   function onOff(k,v){
     if(/^(on|true|yes|merge)$/i.test(v))return true;
     if(/^(off|false|no|no_merge|none)$/i.test(v))return false;
     throw new Error(k+"='"+v+"' must be on or off.");
   }
   var fmt=(kv.format||positional[0]||elVal("psFormat")||"parquet").toLowerCase();
   var modeExplicit=!!(kv.mode||positional[1]);
   var mode=(kv.mode||positional[1]||elVal("psMode")||"overwrite").toLowerCase();
   var updated=(kv.updated||kv.updated_at||positional[2]||elVal("psUpdated")||"").trim();
   var sink=(kv.sink||elVal("psSink")||"batch").toLowerCase();
   var merge=kv.merge!==undefined?onOff("merge",kv.merge)
             :(elVal("psMerge")?onOff("psMerge",elVal("psMerge")):false);
   var FORMATS={parquet:1,delta:1,iceberg:1,csv:1,json:1,avro:1,orc:1};
   if(!FORMATS[fmt])throw new Error("Unknown format '"+fmt+"' — choose parquet, delta, iceberg, csv, json, avro or orc (a typo here would generate a job that fails on first read).");
   var MODES={overwrite:1,append:1,errorifexists:1,ignore:1};
   if(!MODES[mode])throw new Error("Unknown write mode '"+mode+"' — choose overwrite, append, errorifexists or ignore.");
   if(["batch","streaming"].indexOf(sink)<0)throw new Error("sink='"+sink+"' must be batch or streaming.");
   var streaming=sink==="streaming";
   if(updated&&!/^[A-Za-z_][\w]*$/.test(updated))throw new Error("Column '"+updated+"' is not a plain identifier.");
   var mergeKeys=kv.merge_key?identList("merge key",kv.merge_key):keys.slice();
   if(merge&&!mergeKeys.length)throw new Error("merge=on needs a dedupe/merge key — 'none' cannot upsert. Give the business key, e.g. order_id.");
   var deleteFlag=(kv.delete_flag||"").trim();
   if(deleteFlag&&!/^[A-Za-z_][\w]*$/.test(deleteFlag))throw new Error("delete_flag '"+deleteFlag+"' is not a plain identifier.");
   if(deleteFlag&&!merge)throw new Error("delete_flag only applies with merge=on (it drives WHEN MATCHED THEN DELETE) — plain writes cannot delete.");
   if(merge&&fmt!=="delta"&&fmt!=="iceberg")
     throw new Error("merge=on needs format=delta or format=iceberg (current format="+fmt+") — "+fmt+" has no MERGE INTO; a plain append would duplicate updated rows. Switch format, or drop merge.");
   if(merge&&modeExplicit)
     throw new Error("merge=on replaces the write mode — drop mode="+mode+" (MERGE INTO upserts on ("+mergeKeys.join(", ")+"); overwrite/append would fight it).");
   if(streaming&&modeExplicit&&mode!=="append")
     throw new Error("sink=streaming writes append-style micro-batches — mode="+mode+" is a batch concept. Drop mode (merge=on gives upserts; plain streaming appends).");
   var checkpoint=(kv.checkpoint||"").trim();
   if(checkpoint&&/[\n\r\0]/.test(checkpoint))throw new Error("checkpoint contains a newline/control character — refusing to interpolate it into Python.");
   if(streaming&&!checkpoint)
     throw new Error("sink=streaming REQUIRES checkpoint=<path> (e.g. | checkpoint=s3://lake/chk/orders) — without checkpointLocation a restart re-reads from the beginning and duplicates everything. The checkpoint must live on durable storage, never local disk in prod.");
   if(!streaming&&checkpoint)
     throw new Error("checkpoint only applies to sink=streaming — batch jobs have no checkpointLocation. Drop it or set sink=streaming.");
   function duration(k,v,what){
     var m=String(v).trim().match(/^(\d+)\s*(ms|s|m|h)$/i);
     if(!m)throw new Error(k+"='"+v+"' must be a duration like 30s, 1m, 10m or 1h ("+what+").");
     var unit={ms:"milliseconds",s:"seconds",m:"minutes",h:"hours"}[m[2].toLowerCase()];
     return m[1]+" "+unit;
   }
   var trigger=null;
   if(kv.trigger!==undefined){
     if(!streaming)throw new Error("trigger only applies to sink=streaming — batch jobs run once. Drop it or set sink=streaming.");
     if(/^available_?now$/i.test(kv.trigger))trigger={py:".trigger(availableNow=True)",note:"drain everything available, then stop (scheduled micro-batch)"};
     else if(/^once$/i.test(kv.trigger))trigger={py:".trigger(once=True)",note:"DEPRECATED in Spark 3.3+ — prefer trigger=available_now"};
     else trigger={py:".trigger(processingTime='"+duration("trigger",kv.trigger,"micro-batch interval")+"')",note:"micro-batch every "+kv.trigger};
   }else if(streaming)trigger={py:"",note:"default trigger: as fast as possible — set trigger=1m to pace micro-batches"};
   var wmCol=(kv.watermark_col||"").trim(),wmDelay=null;
   if(wmCol&&!/^[A-Za-z_][\w]*$/.test(wmCol))throw new Error("watermark_col '"+wmCol+"' is not a plain identifier.");
   if(kv.watermark_delay!==undefined){
     if(!streaming)throw new Error("watermark_delay only applies to sink=streaming.");
     wmDelay=duration("watermark_delay",kv.watermark_delay,"how late data may arrive");
   }
   if(wmCol&&!streaming)throw new Error("watermark_col only applies to sink=streaming — batch dedupe needs no watermark.");
   var schema=null;
   if(kv.schema!==undefined){
     var TYPES={string:1,long:1,bigint:1,int:1,integer:1,double:1,float:1,boolean:1,date:1,timestamp:1,decimal:1};
     schema=kv.schema.split(",").map(function(x){return x.trim();}).filter(Boolean).map(function(pair){
       var sm=pair.match(/^([A-Za-z_][\w]*)\s*:\s*([A-Za-z]+)$/);
       if(!sm||!TYPES[sm[2].toLowerCase()])
         throw new Error("schema part '"+pair+"' must be column:type with type in string,long,int,double,float,boolean,date,timestamp,decimal.");
       return sm[1]+" "+sm[2].toUpperCase();
     }).join(", ");
     if(!schema)throw new Error("schema needs at least one column:type pair, e.g. schema=order_id:long,amount:double.");
   }
   if(streaming&&(fmt==="csv"||fmt==="json")&&!schema)
     throw new Error("sink=streaming with format="+fmt+" REQUIRES schema=col:type,... (e.g. schema=order_id:long,placed_on:date) — streaming cannot infer a schema, and guessing one silently corrupts types.");
   var schemaEvolution=kv.schema_evolution!==undefined?onOff("schema_evolution",kv.schema_evolution):false;
   if(schemaEvolution&&fmt!=="delta"&&fmt!=="iceberg")
     throw new Error("schema_evolution=on needs format=delta or iceberg (current format="+fmt+") — other formats have no table schema to evolve; a drifted file just breaks reads.");
   var shufflePartitions=null;
   if(kv.shuffle_partitions!==undefined){
     if(!/^\d+$/.test(kv.shuffle_partitions)||+kv.shuffle_partitions<1||+kv.shuffle_partitions>100000)
       throw new Error("shuffle_partitions='"+kv.shuffle_partitions+"' must be an integer 1-100000.");
     shufflePartitions=+kv.shuffle_partitions;
   }
   var aqe=kv.aqe!==undefined?onOff("aqe",kv.aqe):true;
   var partitionSizeMb=null;
   if(kv.partition_size_mb!==undefined){
     if(!/^\d+$/.test(kv.partition_size_mb)||+kv.partition_size_mb<1||+kv.partition_size_mb>4096)
       throw new Error("partition_size_mb='"+kv.partition_size_mb+"' must be an integer 1-4096 (target MB per shuffle partition).");
     partitionSizeMb=+kv.partition_size_mb;
   }
   var dq=kv.dq!==undefined?onOff("dq",kv.dq):true;
   var targetTable=(kv.target_table||"").trim();
   if(targetTable&&!/^[A-Za-z_][\w]*(\.[A-Za-z_][\w]*){1,3}$/.test(targetTable))
     throw new Error("target_table='"+targetTable+"' must be db.table or catalog.db.table with plain identifiers.");
   var tgtIsTable=/^[A-Za-z_][\w]*(\.[A-Za-z_][\w]*)+$/.test(tgt);
   var tableName=targetTable||(tgtIsTable?tgt:null);
   if(fmt==="iceberg"&&merge&&!tableName)
     throw new Error("Iceberg MERGE INTO needs a table, not a path — pass the target as catalog.db.table (or add target_table=catalog.db.table). Path-based Iceberg tables cannot be merged into by name.");
   if(targetTable&&fmt!=="iceberg"&&!(fmt==="delta"&&merge))
     throw new Error("target_table only applies to Iceberg (or Delta merge) — current format="+fmt+(merge?" with merge":"")+" writes to the target path. Drop target_table.");
   var known={format:1,mode:1,updated:1,updated_at:1,sink:1,merge:1,merge_key:1,delete_flag:1,
     checkpoint:1,trigger:1,watermark_col:1,watermark_delay:1,schema:1,schema_evolution:1,
     shuffle_partitions:1,aqe:1,partition_size_mb:1,dq:1,target_table:1};
   Object.keys(kv).forEach(function(k){
     if(!known[k])throw new Error("Unknown option '"+k+"' — options: format, mode, updated, sink, merge, merge_key, delete_flag, checkpoint, trigger, watermark_col, watermark_delay, schema, schema_evolution, shuffle_partitions, aqe, partition_size_mb, dq, target_table.");
   });
   function pyStr(v){return JSON.stringify(String(v));}
   var app=((tableName||tgt).replace(/\/+$/,"").split(/[/.]/).pop()||"spark").replace(/[^\w]+/g,"_").replace(/^(\d)/,"_$1")+"_job";
   var keyList=keys.map(pyStr).join(", ");
   var lines=[];
   lines.push("# "+(streaming?"Streaming":"Batch")+" job: "+src+" -> "+(tableName||tgt)+"  format="+fmt+
     (merge?"  MERGE INTO on ("+mergeKeys.join(", ")+")":"  mode="+(streaming?"append (micro-batch)":mode))+
     "  partition_by="+(parts.join(", ")||"none"));
   lines.push("from pyspark.sql import SparkSession, Window");
   lines.push("from pyspark.sql import functions as F");
   if(merge&&fmt==="delta")lines.push("from delta.tables import DeltaTable");
   lines.push("");
   if(fmt==="delta")lines.push("# Delta needs the delta-spark package + SQL extension on the cluster, e.g.:",
     "#   spark-submit --packages io.delta:delta-spark_2.12:3.2.0 ...",
     "# (match the version to your Spark; on Databricks it is preinstalled)","");
   if(fmt==="iceberg")lines.push("# Iceberg needs the iceberg-spark-runtime package AND a configured catalog, e.g.:",
     "#   --packages org.apache.iceberg:iceberg-spark-runtime-3.5_2.12:1.5.0",
     "#   spark.sql.catalog.<catalog> = org.apache.iceberg.spark.SparkCatalog",
     "#   spark.sql.catalog.<catalog>.type = hadoop|glue|rest|jdbc  (+ warehouse/uri)",
     "# The catalog in the table name below must match that config.","");
   lines.push("spark = (SparkSession.builder.appName("+pyStr(app)+")");
   if(!streaming&&!merge&&mode==="overwrite")lines.push("         # Dynamic partition overwrite: only partitions present in this batch",
     "         # are replaced — without it, overwrite wipes every partition in the target.",
     "         .config('spark.sql.sources.partitionOverwriteMode', 'dynamic')");
   if(aqe)lines.push("         # Adaptive Query Execution: coalesces tiny shuffle partitions and splits",
     "         # skewed ones at runtime — the single highest-value Spark config.",
     "         .config('spark.sql.adaptive.enabled', 'true')",
     "         .config('spark.sql.adaptive.coalescePartitions.enabled', 'true')",
     "         .config('spark.sql.adaptive.skewJoin.enabled', 'true')");
   else lines.push("         .config('spark.sql.adaptive.enabled', 'false')  # AQE off by request — shuffle sizing below is then entirely on you");
   if(shufflePartitions)lines.push("         .config('spark.sql.shuffle.partitions', '"+shufflePartitions+"')");
   else lines.push("         # shuffle.partitions left at the default (200): with AQE on it coalesces down;",
     "         # size it as shuffle_bytes / ~128MB if you turn AQE off (shuffle_partitions=N).");
   if(partitionSizeMb)lines.push("         .config('spark.sql.adaptive.advisoryPartitionSizeInBytes', '"+(partitionSizeMb*1024*1024)+"')  # ~"+partitionSizeMb+"MB per shuffle partition");
   if(fmt==="delta")lines.push("         .config('spark.sql.extensions', 'io.delta.sql.DeltaSparkSessionExtension')",
     "         .config('spark.sql.catalog.spark_catalog', 'org.apache.spark.sql.delta.catalog.DeltaCatalog')");
   lines.push("         .getOrCreate())","");
   /* ---- read ---- */
   var readVerb=streaming?"readStream":"read";
   if(fmt==="csv"){
     if(schema)lines.push("df = (spark."+readVerb+".format('csv')",
       "      .option('header', 'true').schema("+pyStr(schema)+")",
       "      .load("+pyStr(src)+"))");
     else lines.push("# inferSchema is fine for a skeleton; pin an explicit schema (schema=col:type,...)",
       "# before production — inference scans the data twice and silently widens types on drift.",
       "df = (spark."+readVerb+".format('csv')",
       "      .option('header', 'true').option('inferSchema', 'true')",
       "      .load("+pyStr(src)+"))");
   }else if(fmt==="json"&&schema){
     lines.push("df = spark."+readVerb+".format('json').schema("+pyStr(schema)+").load("+pyStr(src)+")");
   }else{
     lines.push("df = spark."+readVerb+".format("+pyStr(fmt)+").load("+pyStr(src)+")");
     if(streaming&&(fmt==="parquet"||fmt==="delta"||fmt==="iceberg"||fmt==="avro"||fmt==="orc"))
       lines.push("# Streaming file source: schema is read from the existing files/table at start;");
     if(streaming&&fmt==="parquet")lines.push("# new files must keep that schema or the stream fails — by design.");
   }
   lines.push("");
   /* ---- dedupe + DQ + write helpers ---- */
   lines.push("def dedupe(frame):");
   if(!keys.length)lines.push("    # No dedupe key given (none): rows pass through unchanged — duplicates, if any, reach the target.","    return frame","","def _unused_dedupe(frame):");
   if(updated)lines.push("    # Keep the most recently updated row per business key.");
   else lines.push("    # WARNING: no updated-at column given, so among duplicates in the same",
     "    # "+part+" the surviving row is arbitrary. Pass updated=<col> to keep the",
     "    # latest version deterministically.");
   lines.push("    w = Window.partitionBy("+keyList+").orderBy(F.col("+
     pyStr(updated||part)+")"+(updated?".desc_nulls_last()":".desc()")+")");
   lines.push("    return (frame.withColumn('_rn', F.row_number().over(w))",
     "                 .filter('_rn = 1').drop('_rn'))","");
   if(dq){
     lines.push("def check_quality(frame, label):");
     lines.push("    # Fail LOUD before writing: a null key or a surviving duplicate merged");
     lines.push("    # into the target is far more expensive than a failed job.");
     lines.push("    agg = frame.agg(");
     lines.push("        F.count('*').alias('rows'),");
     keys.forEach(function(kk,ix){
       lines.push("        F.sum(F.when(F.col("+pyStr(kk)+").isNull(), 1).otherwise(0)).alias('null_"+kk+"'),");
     });
     parts.forEach(function(pp){lines.push("        F.sum(F.when(F.col("+pyStr(pp)+").isNull(), 1).otherwise(0)).alias('null_"+pp+"'),");});
     lines.push("    ).collect()[0].asDict()");
     if(keys.length)lines.push("    dup_keys = (frame.groupBy("+keyList+").count()");
     else lines.push("    dup_keys = 0  # no dedupe key: duplicate check skipped");
     if(keys.length)lines.push("                .filter('count > 1').count())");
     lines.push("    print(f'DQ [{label}]: rows={agg[\"rows\"]} dup_keys={dup_keys} ' +");
     lines.push("          ' '.join(f'{k}={v}' for k, v in agg.items() if k != 'rows'))");
     lines.push("    problems = [f'{k}={v}' for k, v in agg.items()");
     lines.push("                if k.startswith('null_') and v]");
     lines.push("    if dup_keys:");
     lines.push("        problems.append(f'duplicate keys after dedupe={dup_keys}')");
     lines.push("    if problems:");
     lines.push("        raise RuntimeError('data quality check failed (' + label + '): '");
     lines.push("                           + ', '.join(problems) + ' — refusing to write')");
     lines.push("    if agg['rows'] == 0:");
     lines.push("        print(f'DQ [{label}]: WARNING empty batch — writing nothing is valid, silently is not')");
     lines.push("");
   }else{
     lines.push("# Data-quality checks OFF by request (dq=off): null keys / surviving duplicates");
     lines.push("# will reach the target unchecked. Re-enable with dq=on before scheduling.","");
   }
   var mergeCond=mergeKeys.map(function(kk){return "t."+kk+" = s."+kk;}).join(" AND ");
   function emitMerge(indent,frameVar){
     var I=indent;
     if(fmt==="delta"){
       var targetExpr=tableName?"DeltaTable.forName(spark, "+pyStr(tableName)+")":"DeltaTable.forPath(spark, "+pyStr(tgt)+")";
       var existsExpr=tableName?"spark.catalog.tableExists("+pyStr(tableName)+")":"DeltaTable.isDeltaTable(spark, "+pyStr(tgt)+")";
       lines.push(I+"if not "+existsExpr+":");
       lines.push(I+"    # First load: create the Delta table partitioned by "+part+".");
       if(tableName)lines.push(I+"    ("+frameVar+".write.format('delta')"+(parts.length?".partitionBy("+partArgs+")":""),
         I+"        .saveAsTable("+pyStr(tableName)+"))");
       else lines.push(I+"    ("+frameVar+".write.format('delta')"+(parts.length?".partitionBy("+partArgs+")":""),
         I+"        .save("+pyStr(tgt)+"))");
       lines.push(I+"else:");
       lines.push(I+"    target = "+targetExpr);
       lines.push(I+"    merge = (target.alias('t')");
       lines.push(I+"        .merge("+frameVar+".alias('s'), "+pyStr(mergeCond)+")");
       if(schemaEvolution)lines.push(I+"        .withSchemaEvolution()  # delta-spark >= 3.2; new source columns are added to the table");
       if(deleteFlag)lines.push(I+"        .whenMatchedDelete(condition='s."+deleteFlag+"')");
       if(updated)lines.push(I+"        .whenMatchedUpdateAll(condition='s."+updated+" > t."+updated+"')  # stale replays cannot overwrite newer rows");
       else lines.push(I+"        .whenMatchedUpdateAll()");
       lines.push(I+"        .whenNotMatchedInsertAll())");
       lines.push(I+"    merge.execute()");
       if(!schemaEvolution)lines.push(I+"    # Schema evolution OFF: a new source column fails the merge loudly.",
         I+"    # Enable with schema_evolution=on (delta-spark >= 3.2) if that is intended.");
     }else{ /* iceberg */
       lines.push(I+frameVar+".createOrReplaceTempView('staging_batch')");
       lines.push(I+"if not spark.catalog.tableExists("+pyStr(tableName)+"):");
       lines.push(I+"    # First load: create the Iceberg table partitioned by "+part+".");
       lines.push(I+"    ("+frameVar+".writeTo("+pyStr(tableName)+").using('iceberg')");
       lines.push(I+"        "+(parts.length?".partitionedBy("+partArgs+")":"")+".create())");
       lines.push(I+"else:");
       if(schemaEvolution)lines.push(I+"    # Schema evolution: add new columns BEFORE merging, deliberately:",
         I+"    #   ALTER TABLE "+tableName+" ADD COLUMNS (new_col TYPE)  -- then the MERGE below picks them up");
       lines.push(I+"    spark.sql('''");
       lines.push(I+"        MERGE INTO "+tableName+" AS t");
       lines.push(I+"        USING staging_batch AS s");
       lines.push(I+"        ON "+mergeCond);
       if(deleteFlag)lines.push(I+"        WHEN MATCHED AND s."+deleteFlag+" THEN DELETE");
       lines.push(I+"        WHEN MATCHED"+(updated?" AND s."+updated+" > t."+updated:"")+" THEN UPDATE SET *");
       lines.push(I+"        WHEN NOT MATCHED THEN INSERT *");
       lines.push(I+"    ''')");
       if(!schemaEvolution)lines.push(I+"    # Schema evolution OFF: a new source column fails the MERGE loudly;",
         I+"    # ALTER TABLE ... ADD COLUMNS first if the new column is intended.");
     }
   }
   function emitPlainWrite(indent,frameVar,streamAppend){
     var I=indent;
     if(fmt==="iceberg"&&tableName){
       if(streamAppend||mode==="append"){
         lines.push(I+"("+frameVar+".writeTo("+pyStr(tableName)+").using('iceberg')");
         if(schemaEvolution)lines.push(I+"    .option('mergeSchema', 'true')  # evolve table schema with new source columns");
         lines.push(I+"    "+(parts.length?".partitionedBy("+partArgs+")":"")+".append())");
       }else if(mode==="overwrite"){
         lines.push(I+"# overwritePartitions replaces only partitions present in this batch");
         lines.push(I+"# (dynamic partition overwrite, Iceberg style) — other partitions survive.");
         lines.push(I+"("+frameVar+".writeTo("+pyStr(tableName)+").using('iceberg')");
         if(schemaEvolution)lines.push(I+"    .option('mergeSchema', 'true')");
         lines.push(I+"    "+(parts.length?".partitionedBy("+partArgs+")":"")+".overwritePartitions())");
       }else if(mode==="errorifexists"){
         lines.push(I+"("+frameVar+".writeTo("+pyStr(tableName)+").using('iceberg')");
         lines.push(I+"    "+(parts.length?".partitionedBy("+partArgs+")":"")+".create())  # fails if the table exists");
       }else{ /* ignore */
         lines.push(I+"if spark.catalog.tableExists("+pyStr(tableName)+"):");
         lines.push(I+"    print('target exists and mode=ignore — writing nothing')");
         lines.push(I+"else:");
         lines.push(I+"    ("+frameVar+".writeTo("+pyStr(tableName)+").using('iceberg')");
         lines.push(I+"        "+(parts.length?".partitionedBy("+partArgs+")":"")+".create())");
       }
       return;
     }
     if(!streamAppend&&mode==="append")lines.push(I+"# Incremental append: re-running this batch appends it twice — make the",
       I+"# source batch idempotent (or merge on the key with Delta/Iceberg) before scheduling.");
     lines.push(I+"("+frameVar+".write.mode("+pyStr(streamAppend?"append":mode)+")");
     if(parts.length)lines.push(I+"        .partitionBy("+partArgs+")");
     lines.push(I+"        .format("+pyStr(fmt)+")");
     if(fmt==="csv")lines.push(I+"        .option('header', 'true')");
     if(schemaEvolution&&fmt==="delta")lines.push(I+"        .option('mergeSchema', 'true')  # evolve table schema with new source columns");
     if(schemaEvolution&&fmt==="iceberg")lines.push(I+"        .option('mergeSchema', 'true')  # evolve table schema with new source columns");
     lines.push(I+"        .save("+pyStr(tgt)+"))");
   }
   if(!streaming){
     lines.push("deduped = dedupe(df)");
     if(dq)lines.push("deduped.persist()  # DQ + write would otherwise recompute the dedupe shuffle twice");
     lines.push("try:");
     if(dq)lines.push("    check_quality(deduped, 'batch')");
     if(merge)emitMerge("    ","deduped");
     else emitPlainWrite("    ","deduped",false);
     lines.push("finally:");
     if(dq)lines.push("    deduped.unpersist()");
     else lines.push("    pass");
     lines.push("","spark.stop()");
   }else{
     var streamVar="df";
     if(!merge){
       var wCol=wmCol||updated||part;
       if(streaming&&!wCol)throw new Error("sink=streaming needs a watermark column — give watermark_col=<event_ts> (no dedupe key, partition column or updated column to infer it from).");
       lines.push("# Watermark bounds dedupe state: rows arriving later than the delay past");
       lines.push("# the max "+wCol+" seen are dropped as too-late. Size it to real lateness.");
       lines.push("stream = df.withWatermark("+pyStr(wCol)+", "+pyStr(wmDelay||"10 minutes")+")");
       lines.push("stream = stream.dropDuplicates("+keyList+")  # first row per key wins in streaming;");
       lines.push("# latest-wins upserts need merge=on (foreachBatch MERGE below).");
       streamVar="stream";
     }else{
       lines.push("# No watermark/dropDuplicates: foreachBatch MERGE is idempotent, so late and");
       lines.push("# replayed rows upsert safely instead of being dropped as too-late.");
       streamVar="df";
     }
     lines.push("");
     lines.push("def write_batch(batch_df, batch_id):");
     lines.push("    # Runs per micro-batch; checkpoint advances only after this returns,");
     lines.push("    # so a crash replays the batch — the write below must absorb replays.");
     lines.push("    deduped = dedupe(batch_df)");
     if(dq)lines.push("    deduped.persist()",
       "    try:",
       "        check_quality(deduped, f'micro-batch {batch_id}')");
     var ind=dq?"        ":"    ";
     if(merge)emitMerge(ind,"deduped");
     else{
       lines.push(ind+"# Plain append replay WARNING: a crash after this write but before the");
       lines.push(ind+"# checkpoint commits replays the micro-batch and duplicates rows.");
       lines.push(ind+"# Use format=delta|iceberg with merge=on for replay-safe streaming.");
       emitPlainWrite(ind,"deduped",true);
     }
     if(dq)lines.push("    finally:","        deduped.unpersist()");
     lines.push("    print(f'micro-batch {batch_id} committed')");
     lines.push("");
     lines.push("query = ("+streamVar+".writeStream");
     lines.push("         .foreachBatch(write_batch)");
     lines.push("         .option('checkpointLocation', "+pyStr(checkpoint)+")  # durable storage; deleting it restarts from scratch");
     if(trigger.py)lines.push("         "+trigger.py+"  # "+trigger.note);
     else lines.push("         # "+trigger.note);
     lines.push("         .start())");
     lines.push("query.awaitTermination()");
   }
   return __note+lines.join("\n");
 }});
