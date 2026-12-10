/* Stackpile tool: pyspark-template (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("pyspark-template",{id:"pyspark-template",cat:"Data Engineering",name:"PySpark Job Template",desc:"Generate a PySpark batch job skeleton — SparkSession, read, dedupe on a key, partition and write — from a source and target.",
 sample:"s3://lake/raw/orders | s3://lake/gold/orders | order_id | placed_on",
 run:function(inp){
   var p=inp.split("|").map(function(x){return x.trim();});
   if(p.length<4)throw new Error("Use: source_path | target_path | dedupe_key | partition_col");
   return "from pyspark.sql import SparkSession, Window\nfrom pyspark.sql import functions as F\n\nspark = SparkSession.builder.appName('orders_job').getOrCreate()\n\ndf = spark.read.parquet('"+p[0]+"')\n\nw = Window.partitionBy('"+p[2]+"').orderBy(F.col('"+p[3]+"').desc())\ndeduped = (df.withColumn('_rn', F.row_number().over(w))\n             .filter('_rn = 1').drop('_rn'))\n\n(deduped.write.mode('overwrite')\n        .partitionBy('"+p[3]+"')\n        .parquet('"+p[1]+"'))\n\nspark.stop()";
 }});
