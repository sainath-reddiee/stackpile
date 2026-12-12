/* Stackpile tool: pyspark-template (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("pyspark-template",{id:"pyspark-template",cat:"Data Engineering",name:"PySpark Job Template",desc:"Generate a PySpark batch job skeleton — SparkSession, read, dedupe on a key, partition and write — from a source and target.",
 sample:"s3://lake/raw/orders | s3://lake/gold/orders | order_id | placed_on",
 run:function(inp){
   var p=inp.split("|").map(function(x){return x.trim();});
   if(p.length<4)throw new Error("Use: source_path | target_path | dedupe_key | partition_col");
   var keys=p[2].split(",").map(function(c){return c.trim();}).filter(Boolean);
   if(!keys.length)throw new Error("List at least one dedupe key column.");
   keys.concat([p[3]]).forEach(function(c){if(!/^[A-Za-z_][\w]*$/.test(c))throw new Error("Column '"+c+"' is not a plain identifier.");});
   function pyStr(v){return "'"+String(v).replace(/\\/g,"\\\\").replace(/'/g,"\\'")+"'";}
   p[0]=pyStr(p[0]);p[1]=pyStr(p[1]);
   var keyList=keys.map(pyStr).join(", ");
   return "from pyspark.sql import SparkSession, Window\nfrom pyspark.sql import functions as F\n\nspark = SparkSession.builder.appName('orders_job').getOrCreate()\n\ndf = spark.read.parquet("+p[0]+")\n\nw = Window.partitionBy("+keyList+").orderBy(F.col('"+p[3]+"').desc())\ndeduped = (df.withColumn('_rn', F.row_number().over(w))\n             .filter('_rn = 1').drop('_rn'))\n\n(deduped.write.mode('overwrite')\n        .partitionBy('"+p[3]+"')\n        .parquet("+p[1]+"))\n\nspark.stop()";
 }});
