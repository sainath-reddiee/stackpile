/* Stackpile tool: pyspark-template (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("pyspark-template",{id:"pyspark-template",cat:"Data Engineering",name:"PySpark Job Template",desc:"Generate a PySpark batch job skeleton — SparkSession, read, dedupe on a key, partition and write — from a source and target.",
 sample:"s3://lake/raw/orders | s3://lake/gold/orders | order_id | placed_on",
 extras:'<div class="row"><div><label class="f" for="psFormat">Format</label><select id="psFormat"><option value="parquet">Parquet</option><option value="delta">Delta Lake</option><option value="csv">CSV</option><option value="json">JSON</option><option value="avro">Avro</option><option value="orc">ORC</option></select></div><div><label class="f" for="psMode">Write mode</label><select id="psMode"><option value="overwrite">Overwrite (full reload)</option><option value="append">Append (incremental batch)</option><option value="errorifexists">Error if exists</option><option value="ignore">Ignore if exists</option></select></div><div><label class="f" for="psUpdated">Updated-at column (dedupe tiebreak, optional)</label><input type="text" id="psUpdated" placeholder="updated_at"></div></div>',
 run:function(inp){
   var p=String(inp||"").split("|").map(function(x){return x.trim();});
   // Optional trailing fields override the extras: | format | mode | updated_at_col
   if(p.length<4||p.length>7||!p[0]||!p[1]||!p[2]||!p[3])
     throw new Error("Use: source_path | target_path | dedupe_key (comma list) | partition_col [| format | write_mode | updated_at_col]");
   var src=p[0],tgt=p[1];
   [src,tgt].forEach(function(v){if(/[\n\r\0]/.test(v))throw new Error("Path '"+v+"' contains a newline/control character — refusing to interpolate it into Python.");});
   if(src===tgt)throw new Error("Source and target are the same path — reading and overwriting one location destroys the input mid-job.");
   var keys=[],seen={};
   p[2].split(",").map(function(c){return c.trim();}).forEach(function(c){
     if(!c)throw new Error("Empty dedupe key — check for a trailing or doubled comma.");
     if(seen[c.toLowerCase()])throw new Error("Duplicate dedupe key '"+c+"'.");
     seen[c.toLowerCase()]=1;keys.push(c);});
   var part=p[3];
   var fmt=(p[4]||($("psFormat")&&$("psFormat").value)||"parquet").toLowerCase();
   var mode=(p[5]||($("psMode")&&$("psMode").value)||"overwrite").toLowerCase();
   var updated=(p[6]||($("psUpdated")&&$("psUpdated").value)||"").trim();
   var FORMATS={parquet:1,delta:1,csv:1,json:1,avro:1,orc:1};
   if(!FORMATS[fmt])throw new Error("Unknown format '"+fmt+"' — choose parquet, delta, csv, json, avro or orc (a typo here would generate a job that fails on first read).");
   var MODES={overwrite:1,append:1,errorifexists:1,ignore:1};
   if(!MODES[mode])throw new Error("Unknown write mode '"+mode+"' — choose overwrite, append, errorifexists or ignore.");
   keys.concat([part]).concat(updated?[updated]:[]).forEach(function(c){
     if(!/^[A-Za-z_][\w]*$/.test(c))throw new Error("Column '"+c+"' is not a plain identifier.");});
   function pyStr(v){return "'"+String(v).replace(/\\/g,"\\\\").replace(/'/g,"\\'")+"'";}
   var app=(tgt.replace(/\/+$/,"").split("/").pop()||"spark").replace(/[^\w]+/g,"_").replace(/^(\d)/,"_$1")+"_job";
   var keyList=keys.map(pyStr).join(", ");
   var lines=["from pyspark.sql import SparkSession, Window",
     "from pyspark.sql import functions as F",""];
   if(fmt==="delta")lines.push("# Delta needs the delta-spark package + SQL extension on the cluster, e.g.:",
     "#   spark-submit --packages io.delta:delta-spark_2.12:3.2.0 ...","");
   lines.push("spark = (SparkSession.builder.appName("+pyStr(app)+")");
   if(mode==="overwrite")lines.push("         # Dynamic partition overwrite: only partitions present in this batch",
     "         # are replaced — without it, overwrite wipes every partition in the target.",
     "         .config('spark.sql.sources.partitionOverwriteMode', 'dynamic')");
   lines.push("         .getOrCreate())","");
   if(fmt==="csv")lines.push("# inferSchema is fine for a skeleton; pin an explicit schema before production —",
     "# inference scans the data twice and silently widens types when a file drifts.",
     "df = (spark.read.format('csv')",
     "      .option('header', 'true').option('inferSchema', 'true')",
     "      .load("+pyStr(src)+"))");
   else lines.push("df = spark.read.format("+pyStr(fmt)+").load("+pyStr(src)+")");
   lines.push("");
   if(updated)lines.push("# Dedupe on the business key, keeping the most recently updated row.",
     "w = Window.partitionBy("+keyList+").orderBy(F.col("+pyStr(updated)+").desc_nulls_last())");
   else lines.push("# WARNING: no updated-at column given, so among duplicates in the same",
     "# "+part+" the surviving row is arbitrary. Pass an updated-at column",
     "# (7th field) to keep the latest version deterministically.",
     "w = Window.partitionBy("+keyList+").orderBy(F.col("+pyStr(part)+").desc())");
   lines.push("deduped = (df.withColumn('_rn', F.row_number().over(w))",
     "             .filter('_rn = 1').drop('_rn'))","");
   if(mode==="append")lines.push("# Incremental append: re-running this batch appends it twice — make the",
     "# source batch idempotent (or merge on the key with Delta) before scheduling.");
   lines.push("(deduped.write.mode("+pyStr(mode)+")",
     "        .partitionBy("+pyStr(part)+")",
     "        .format("+pyStr(fmt)+")");
   if(fmt==="csv")lines.push("        .option('header', 'true')");
   lines.push("        .save("+pyStr(tgt)+"))","","spark.stop()");
   return lines.join("\n");
 }});
