/* Stackpile tool: streaming-gen (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("streaming-gen",{id:"streaming-gen",cat:"Data Engineering",name:"Streaming Skeleton Generator (Flink SQL · Spark Structured Streaming)",desc:"A streaming job skeleton that is honest about the parts tutorials skip: watermark, checkpointing, state backend, and a sink that is not the console (unless you ask for the console). Give it the event schema once and pick Flink SQL or Spark Structured Streaming (PySpark or Scala) — the skeleton wires the Kafka source to your schema, applies the watermark, and leaves business logic in one clearly-marked place.",
 sample:"event_id: string\ncustomer_id: bigint\ntotal: decimal(10,2)\nevent_ts: timestamp",
 extras:'<div class="row"><div><label class="f" for="stEngine">Engine</label><select id="stEngine"><option value="flink">Flink SQL</option><option value="pyspark">Spark Structured Streaming (PySpark)</option><option value="scala">Spark Structured Streaming (Scala)</option></select></div><div><label class="f" for="stTopic">Kafka topic</label><input type="text" id="stTopic" value="orders.events"></div><div><label class="f" for="stFormat">Payload format</label><select id="stFormat"><option value="json">JSON</option><option value="csv">CSV</option><option value="avro">Avro (schema registry)</option></select></div><div><label class="f" for="stSink">Sink</label><select id="stSink"><option value="console">Console (debugging)</option><option value="kafka">Kafka topic</option><option value="iceberg">Iceberg table</option><option value="files">Parquet files</option></select></div><div><label class="f" for="stWmCol">Watermark column</label><input type="text" id="stWmCol" value="event_ts"></div><div><label class="f" for="stWmDelay">Watermark delay</label><input type="text" id="stWmDelay" value="10 minutes"></div></div>',
 run:function(inp){
   var cols=inp.split("\n").map(function(l){var m=/^\s*([\w]+)\s*:\s*(.+?)\s*$/.exec(l);return m?{name:m[1],type:m[2]}:null;}).filter(Boolean);
   if(!cols.length)throw new Error("List the event schema, one 'column: type' per line.");
   var eng=($("stEngine")&&$("stEngine").value)||"flink",topic=($("stTopic")&&$("stTopic").value.trim())||"orders.events",fmt=($("stFormat")&&$("stFormat").value)||"json",sink=($("stSink")&&$("stSink").value)||"console",wm=($("stWmCol")&&$("stWmCol").value.trim())||"event_ts",delay=($("stWmDelay")&&$("stWmDelay").value.trim())||"10 minutes";
   function flinkType(t){t=t.toLowerCase();if(/^(string|varchar|text)/.test(t))return "STRING";if(/bigint|long/.test(t))return "BIGINT";if(/^(int|integer|smallint)/.test(t))return "INT";if(/decimal|numeric/.test(t))return t.toUpperCase();if(/double|float/.test(t))return "DOUBLE";if(/bool/.test(t))return "BOOLEAN";if(/timestamp/.test(t))return "TIMESTAMP(3)";if(/date/.test(t))return "DATE";return "STRING";}
   function sparkType(t){t=t.toLowerCase();if(/^(string|varchar|text)/.test(t))return "StringType()";if(/bigint|long/.test(t))return "LongType()";if(/^(int|integer|smallint)/.test(t))return "IntegerType()";if(/decimal\((\d+),(\d+)\)/.test(t)){var m2=/decimal\((\d+),(\d+)\)/.exec(t);return "DecimalType("+m2[1]+","+m2[2]+")";}if(/decimal|numeric|double/.test(t))return "DoubleType()";if(/float/.test(t))return "FloatType()";if(/bool/.test(t))return "BooleanType()";if(/timestamp/.test(t))return "TimestampType()";if(/date/.test(t))return "DateType()";return "StringType()";}
   var out=[];
   if(eng==="flink"){
     out.push("-- Flink SQL — "+topic+" ("+fmt+") → "+sink);
     out.push("-- Run order matters: execution config first, source, view, sink, statement set.");
     out.push("SET 'execution.checkpointing.interval' = '60 s';");
     out.push("SET 'execution.checkpointing.mode' = 'EXACTLY_ONCE';");
     out.push("SET 'state.backend' = 'rocksdb';  -- embedded state that can outgrow heap; hashmap is the small-state alternative");
     out.push("");
     out.push("CREATE TABLE source_events (");
     cols.forEach(function(c,i){out.push("  "+c.name+" "+flinkType(c.type)+(i<cols.length-1?",":""));});
     out.push("  , WATERMARK FOR "+wm+" AS "+wm+" - INTERVAL '"+delay.replace(/s$/,"").replace(/minute/,"MINUTE").replace(/hour/,"HOUR").replace(/second/,"SECOND")+"' ");
     out.push(") WITH (");
     out.push("  'connector' = 'kafka',");
     out.push("  'topic' = '"+topic+"',");
     out.push("  'properties.bootstrap.servers' = 'kafka:9092',");
     out.push("  'properties.group.id' = '"+topic.replace(/\W/g,"_")+"_flink',");
     out.push("  'scan.startup.mode' = 'earliest-offset',  -- change to latest-offset for a fresh deploy that must not replay history");
     out.push(fmt==="avro"?"  'format' = 'avro-confluent',\n  'avro-confluent.url' = 'http://schema-registry:8081'":"  'format' = '"+fmt+"'");
     out.push(");");
     out.push("");
     out.push("-- ============ YOUR BUSINESS LOGIC LIVES HERE ============");
     out.push("CREATE VIEW enriched AS");
     out.push("SELECT * FROM source_events");
     out.push("WHERE "+cols[0].name+" IS NOT NULL;  -- replace with the real transformation");
     out.push("");
     if(sink==="console"){out.push("CREATE TABLE print_sink LIKE source_events (EXCLUDING ALL) WITH ('connector' = 'print');","INSERT INTO print_sink SELECT * FROM enriched;");}
     else if(sink==="kafka"){out.push("CREATE TABLE sink_events LIKE source_events (EXCLUDING ALL) WITH (","  'connector' = 'kafka',","  'topic' = '"+topic+".enriched',","  'properties.bootstrap.servers' = 'kafka:9092',","  'format' = '"+(fmt==="avro"?"avro-confluent":"json")+"' ",");","INSERT INTO sink_events SELECT * FROM enriched;");}
     else if(sink==="iceberg"){out.push("CREATE CATALOG lake WITH ('type' = 'iceberg', 'catalog-type' = 'hadoop', 'warehouse' = 's3://warehouse');","CREATE TABLE lake.db."+topic.replace(/\W/g,"_")+" LIKE source_events (EXCLUDING ALL);","INSERT INTO lake.db."+topic.replace(/\W/g,"_")+" SELECT * FROM enriched;");}
     else{out.push("CREATE TABLE file_sink LIKE source_events (EXCLUDING ALL) WITH (","  'connector' = 'filesystem',","  'path' = 's3://lake/"+topic+"',","  'format' = 'parquet',","  'sink.partition-commit.policy.kind' = 'success-file' ",");","INSERT INTO file_sink SELECT * FROM enriched;");}
     out.push("","-- Exactly-once is a property of source + checkpointing + sink together: Kafka and Iceberg");
     out.push("-- sinks above can honour it; the print and file sinks are debugging aids, not guarantees.");
   }else{
     var py=eng==="pyspark";
     out.push(py?"# PySpark Structured Streaming — "+topic+" ("+fmt+") → "+sink:"// Spark Structured Streaming (Scala) — "+topic+" ("+fmt+") → "+sink);
     out.push(py?"# Checkpoint location is the job's memory: never delete it casually, never share it between jobs.":"// Checkpoint location is the job's memory: never delete it casually, never share it between jobs.");
     out.push("");
     if(py){
       out.push("from pyspark.sql import SparkSession, functions as F");
       out.push("from pyspark.sql.types import StructType, StructField, "+cols.map(function(c){return sparkType(c.type).replace(/\(.*\)$/,"");}).filter(function(v,i,a){return a.indexOf(v)===i;}).join(", "));
       out.push("");
       out.push("spark = (SparkSession.builder.appName(\""+topic.replace(/\W/g,"_")+"\")");
       out.push("         .config(\"spark.sql.shuffle.partitions\", \"200\")  # size this to the stream's real parallelism");
       out.push("         .getOrCreate())");
       out.push("");
       out.push("schema = StructType([");
       cols.forEach(function(c,i){out.push("    StructField(\""+c.name+"\", "+sparkType(c.type)+", True)"+(i<cols.length-1?",":""));});
       out.push("])");
       out.push("");
       out.push("raw = (spark.readStream.format(\"kafka\")");
       out.push("       .option(\"kafka.bootstrap.servers\", \"kafka:9092\")");
       out.push("       .option(\"subscribe\", \""+topic+"\")");
       out.push("       .option(\"startingOffsets\", \"earliest\")  # a fresh deploy that must not replay history uses 'latest'");
       out.push("       .load())");
       out.push("");
       out.push(fmt==="json"?"events = raw.select(F.from_json(F.col(\"value\").cast(\"string\"), schema).alias(\"e\")).select(\"e.*\")":"events = raw.select(F.col(\"value\").cast(\"string\").alias(\"value\"))  # TODO: parse the "+fmt+" payload into the schema — from_json only covers JSON");
       out.push("events = events.withWatermark(\""+wm+"\", \""+delay+"\")");
       out.push("");
       out.push("# ============ YOUR BUSINESS LOGIC LIVES HERE ============");
       out.push("enriched = events  # replace with the real transformation");
       out.push("");
       var sinkPy={console:"query = (enriched.writeStream.format(\"console\").option(\"truncate\", \"false\")",kafka:"query = (enriched.select(F.to_json(F.struct(\"*\")).alias(\"value\")).writeStream.format(\"kafka\").option(\"kafka.bootstrap.servers\", \"kafka:9092\").option(\"topic\", \""+topic+".enriched\")",iceberg:"query = (enriched.writeStream.format(\"iceberg\").outputMode(\"append\").option(\"fanout-enabled\", \"true\")",files:"query = (enriched.writeStream.format(\"parquet\").outputMode(\"append\").option(\"path\", \"s3://lake/"+topic+"\")"}[sink];
       out.push(sinkPy);
       out.push("         .option(\"checkpointLocation\", \"s3://checkpoints/"+topic.replace(/\W/g,"_")+"\")");
       out.push("         .trigger(processingTime=\"1 minute\")");
       out.push("         .start())");
       out.push("query.awaitTermination()");
     }else{
       out.push("import org.apache.spark.sql.SparkSession");
       out.push("import org.apache.spark.sql.functions._");
       out.push("import org.apache.spark.sql.types._");
       out.push("");
       out.push("val spark = SparkSession.builder.appName(\""+topic.replace(/\W/g,"_")+"\").getOrCreate()");
       out.push("import spark.implicits._");
       out.push("");
       out.push("val schema = StructType(Seq(");
       cols.forEach(function(c,i){out.push("  StructField(\""+c.name+"\", "+sparkType(c.type)+", nullable = true)"+(i<cols.length-1?",":""));});
       out.push("))");
       out.push("");
       out.push("val raw = spark.readStream.format(\"kafka\")");
       out.push("  .option(\"kafka.bootstrap.servers\", \"kafka:9092\")");
       out.push("  .option(\"subscribe\", \""+topic+"\")");
       out.push("  .option(\"startingOffsets\", \"earliest\")");
       out.push("  .load()");
       out.push("");
       out.push(fmt==="json"?"val events = raw.select(from_json($\"value\".cast(\"string\"), schema).as(\"e\")).select(\"e.*\")":"val events = raw  // TODO: parse the "+fmt+" payload into the schema — from_json only covers JSON");
       out.push("  .withWatermark(\""+wm+"\", \""+delay+"\")");
       out.push("");
       out.push("// ============ YOUR BUSINESS LOGIC LIVES HERE ============");
       out.push("val enriched = events");
       out.push("");
       var sinkSc={console:"val query = enriched.writeStream.format(\"console\").option(\"truncate\", \"false\")",kafka:"val query = enriched.select(to_json(struct($\"*\")).as(\"value\")).writeStream.format(\"kafka\").option(\"kafka.bootstrap.servers\", \"kafka:9092\").option(\"topic\", \""+topic+".enriched\")",iceberg:"val query = enriched.writeStream.format(\"iceberg\").outputMode(\"append\").option(\"fanout-enabled\", \"true\")",files:"val query = enriched.writeStream.format(\"parquet\").outputMode(\"append\").option(\"path\", \"s3://lake/"+topic+"\")"}[sink];
       out.push(sinkSc);
       out.push("  .option(\"checkpointLocation\", \"s3://checkpoints/"+topic.replace(/\W/g,"_")+"\")");
       out.push("  .trigger(org.apache.spark.sql.streaming.Trigger.ProcessingTime(\"1 minute\"))");
       out.push("  .start()");
       out.push("query.awaitTermination()");
     }
     out.push("",(py?"#":"//")+" Watermark honesty: events later than the watermark are dropped (Flink) or handled per",(py?"#":"//")+" the engine's late-data rules (Spark) — the delay above is a data-quality decision, not a default.");
   }
   return out.join("\n");
 }});
