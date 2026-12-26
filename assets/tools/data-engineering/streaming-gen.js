/* Stackpile tool: streaming-gen (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("streaming-gen",{id:"streaming-gen",cat:"Data Engineering",name:"Streaming Skeleton Generator (Flink SQL · Spark Structured Streaming)",desc:"A streaming job skeleton that is honest about the parts tutorials skip: watermark, checkpointing, state backend, and a sink that is not the console (unless you ask for the console). Give it the event schema once and pick Flink SQL or Spark Structured Streaming (PySpark or Scala) — the skeleton wires the Kafka source to your schema, applies the watermark, and leaves business logic in one clearly-marked place.",
 sample:"event_id: string\ncustomer_id: bigint\ntotal: decimal(10,2)\nevent_ts: timestamp",
 extras:'<div class="row"><div><label class="f" for="stEngine">Engine</label><select id="stEngine"><option value="flink">Flink SQL</option><option value="pyspark">Spark Structured Streaming (PySpark)</option><option value="scala">Spark Structured Streaming (Scala)</option><option value="kstreams">Kafka Streams (Java)</option></select></div><div><label class="f" for="stTopic">Kafka topic</label><input type="text" id="stTopic" value="orders.events"></div><div><label class="f" for="stFormat">Payload format</label><select id="stFormat"><option value="json">JSON</option><option value="csv">CSV</option><option value="avro">Avro (schema registry)</option></select></div><div><label class="f" for="stSink">Sink</label><select id="stSink"><option value="console">Console (debugging)</option><option value="kafka">Kafka topic</option><option value="iceberg">Iceberg table</option><option value="files">Parquet files</option></select></div><div><label class="f" for="stWmCol">Watermark column</label><input type="text" id="stWmCol" value="event_ts"></div><div><label class="f" for="stWmDelay">Watermark delay</label><input type="text" id="stWmDelay" value="10 minutes"></div></div><div class="row"><div><label class="f" for="stWindow">Window</label><select id="stWindow"><option value="none">None — row stream</option><option value="tumbling">Tumbling</option><option value="hopping">Hopping</option><option value="session">Session</option></select></div><div><label class="f" for="stWindowSize">Window size / session gap</label><input type="text" id="stWindowSize" value="5 minutes"></div><div><label class="f" for="stGroupKey">Group key column</label><input type="text" id="stGroupKey" value=""></div><div><label class="f" for="stJoinTopic">Join topic (optional)</label><input type="text" id="stJoinTopic" value=""></div><div><label class="f" for="stTtl">State TTL (optional)</label><input type="text" id="stTtl" value=""></div></div>',
 run:function(inp){
   var cols=[],seen={},detected=null;
   function addCol(name,type){
     if(seen[name.toLowerCase()])throw new Error("Column '"+name+"' is listed twice — duplicate columns produce invalid DDL/code.");
     seen[name.toLowerCase()]=1;cols.push({name:name,type:String(type).toLowerCase().trim()});
   }
   var rawInp=String(inp==null?"":inp).trim();
   if(/^\{/.test(rawInp)){
     var obj;try{obj=JSON.parse(rawInp);}catch(e){throw new Error("Input starts with '{' so it looks like a JSON event sample, but it does not parse: "+e.message);}
     if(!obj||typeof obj!=="object"||Array.isArray(obj))throw new Error("JSON sample must be one event object, e.g. {\"event_id\":\"e1\",\"event_ts\":\"2026-01-01T10:00:00Z\"} — or list 'column: type' lines.");
     Object.keys(obj).forEach(function(k){
       if(!/^[A-Za-z_]\w*$/.test(k))throw new Error("JSON key '"+k+"' is not a plain column name — rename it or list the schema as 'column: type' lines.");
       var v=obj[k],ty;
       if(v===null)ty="string";
       else if(typeof v==="boolean")ty="boolean";
       else if(typeof v==="number")ty=Number.isInteger(v)?"bigint":"double";
       else if(typeof v==="string")ty=/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(v)||/(_ts|_time|timestamp)$/i.test(k)?"timestamp":"string";
       else throw new Error("JSON field '"+k+"' is nested ("+(Array.isArray(v)?"array":"object")+") — flatten it or list the schema as 'column: type' lines; nested types are not guessed.");
       addCol(k,ty);
     });
     detected="JSON event sample — types inferred from one event (integers→bigint, decimals→double, ISO strings/*_ts→timestamp, null→string); check money fields, they may want decimal(p,s) instead of double";
   }else if(/^create\s+table/i.test(rawInp)){
     var body=rawInp.slice(rawInp.indexOf("(")+1,rawInp.lastIndexOf(")"));
     if(rawInp.indexOf("(")<0||!body.trim())throw new Error("CREATE TABLE paste has no column list in parentheses — or list 'column: type' lines.");
     var depth=0,cur="",parts=[];
     body.split("").forEach(function(ch){if(ch==="(")depth++;if(ch===")")depth--;if(ch===","&&depth===0){parts.push(cur);cur="";}else cur+=ch;});
     if(cur.trim())parts.push(cur);
     parts.forEach(function(part){
       var m=part.trim().match(/^[`\"\[]?([A-Za-z_]\w*)[`\"\]]?\s+([A-Za-z]+(?:\s*\(\s*\d+\s*(?:,\s*\d+\s*)?\))?)/);
       if(!m){if(/^(primary|unique|constraint|key|index|foreign)\b/i.test(part.trim()))return;
         throw new Error("DDL column is not 'name TYPE': "+part.trim());}
       addCol(m[1],m[2].replace(/\s+/g,""));
     });
     detected="CREATE TABLE DDL — column names/types taken from the DDL (constraints ignored)";
   }else{
     // Native 'column: type' lines; also 'column type' lines and one-line comma lists.
     var lines=rawInp.split("\n").map(function(l){return l.trim();}).filter(Boolean);
     if(lines.length===1&&lines[0].indexOf(",")>=0&&!/:/.test(lines[0].split(",")[0])){
       var segs=[],d2=0,c2="";
       lines[0].split("").forEach(function(ch){if(ch==="(")d2++;if(ch===")")d2--;if(ch===","&&d2===0){segs.push(c2);c2="";}else c2+=ch;});
       if(c2.trim())segs.push(c2);lines=segs.map(function(x){return x.trim();}).filter(Boolean);
       detected="comma-separated 'column type' list";
     }
     lines.forEach(function(l){
       var m=/^\s*([A-Za-z_][\w]*)\s*:\s*(.+?)\s*$/.exec(l)||/^\s*([A-Za-z_][\w]*)\s+([A-Za-z]+(?:\(\d+(?:,\d+)?\))?)\s*$/.exec(l);
       if(!m)throw new Error("Schema line is not 'column: type': "+l+" — accepted: 'column: type' lines, 'column type' lines, a comma list, CREATE TABLE DDL, or one JSON event sample.");
       addCol(m[1],m[2]);
     });
   }
   if(!cols.length)throw new Error("List the event schema, one 'column: type' per line — or paste CREATE TABLE DDL or one JSON event sample.");
   function val(id,def){var el=$(id);var v=el?String(el.value==null?"":el.value).trim():"";return v||def;}
   var eng=val("stEngine","flink"),topic=val("stTopic","orders.events"),fmt=val("stFormat","json"),
       sink=val("stSink","console"),wm=val("stWmCol","event_ts"),delayRaw=val("stWmDelay","10 minutes"),
       win=val("stWindow","none"),winSizeRaw=val("stWindowSize","5 minutes"),groupKey=val("stGroupKey",""),
       joinTopic=val("stJoinTopic",""),ttlRaw=val("stTtl","");
   if(["flink","pyspark","scala","kstreams"].indexOf(eng)<0)throw new Error("Unknown engine '"+eng+"'.");
   if(["json","csv","avro"].indexOf(fmt)<0)throw new Error("Unknown format '"+fmt+"'.");
   if(["console","kafka","iceberg","files"].indexOf(sink)<0)throw new Error("Unknown sink '"+sink+"'.");
   if(["none","tumbling","hopping","session"].indexOf(win)<0)throw new Error("Unknown window '"+win+"'.");
   function validTopic(t,label){if(t==="."||t===".."||t.length>249||!/^[A-Za-z0-9._-]+$/.test(t))throw new Error(label+" '"+t+"' is invalid: Kafka topics allow letters, digits, . _ - only (this also keeps generated code injection-safe).");}
   validTopic(topic,"Kafka topic"); if(joinTopic)validTopic(joinTopic,"Join topic");
   if(joinTopic===topic)throw new Error("Join topic equals source topic — a self-join needs distinct topics/aliases; rename one side.");
   function duration(raw,label){
     var m=String(raw).trim().toLowerCase().match(/^(\d+(?:\.\d+)?)\s*(ms|s|sec|secs|second|seconds|m|min|mins|minute|minutes|h|hr|hour|hours|d|day|days)$/);
     if(!m)throw new Error(label+" '"+raw+"' is not a duration — use e.g. '30 seconds', '10 minutes', '1 hour'. Refusing to emit INTERVAL '"+raw+"'.");
     var n=parseFloat(m[1]);if(n<=0)throw new Error(label+" must be positive, got '"+raw+"'.");
     var unit=m[2][0]==="m"&&m[2]!=="ms"?"MINUTE":m[2]==="ms"?"MILLISECOND":m[2][0]==="h"?"HOUR":m[2][0]==="d"?"DAY":"SECOND";
     var secs=n*({MILLISECOND:0.001,SECOND:1,MINUTE:60,HOUR:3600,DAY:86400}[unit]);
     return {n:n,unit:unit,secs:secs,flink:n+" "+unit,spark:n+" "+unit.toLowerCase()+(n===1?"":"s"),java:secs>=3600?"Duration.ofHours("+Math.round(secs/3600)+")":secs>=60?"Duration.ofMinutes("+Math.round(secs/60)+")":"Duration.ofSeconds("+Math.round(secs)+")"};
   }
   var delay=duration(delayRaw,"Watermark delay");
   var winSize=win!=="none"?duration(winSizeRaw,"Window size"):null;
   var ttl=ttlRaw?duration(ttlRaw,"State TTL"):null;
   var wmCol=cols.filter(function(c){return c.name===wm;})[0];
   if(!wmCol&&detected&&wm==="event_ts"){var tsCols=cols.filter(function(c){return /timestamp|datetime/.test(c.type);});
     if(tsCols.length===1){wm=tsCols[0].name;wmCol=tsCols[0];detected=(detected?detected+"; ":"")+"watermark column assumed '"+wm+"' (the only timestamp column)";}}
   if(!wmCol)throw new Error("Watermark column '"+wm+"' is not in the schema ("+cols.map(function(c){return c.name;}).join(", ")+") — generated watermark would reference a non-existent column.");
   if(!/timestamp|datetime/.test(wmCol.type))throw new Error("Watermark column '"+wm+"' has type '"+wmCol.type+"' — event-time watermarks need a timestamp column.");
   if(win!=="none"&&!groupKey)throw new Error("Window '"+win+"' needs a group key column — windowed aggregation without a key is a single global window (state + parallelism trap). Set Group key.");
   if(groupKey&&!cols.some(function(c){return c.name===groupKey;}))throw new Error("Group key '"+groupKey+"' is not in the schema.");
   var typeMap=[
     [/^(string|varchar|text|char)(\(\d+\))?$/,"STRING","StringType()","String"],
     [/^(bigint|long)$/,"BIGINT","LongType()","Long"],
     [/^(int|integer|smallint|tinyint)$/,"INT","IntegerType()","Integer"],
     [/^(decimal|numeric)\((\d+),(\d+)\)$/,"DECIMAL","DecimalType","java.math.BigDecimal"],
     [/^(double|float|real)$/,"DOUBLE","DoubleType()","Double"],
     [/^(bool|boolean)$/,"BOOLEAN","BooleanType()","Boolean"],
     [/^(timestamp|datetime)(\(\d+\))?$/,"TIMESTAMP(3)","TimestampType()","java.time.Instant"],
     [/^date$/,"DATE","DateType()","java.time.LocalDate"],
     [/^(bytes|binary|blob)$/,"BYTES","BinaryType()","byte[]"]];
   cols.forEach(function(c){
     var dm=c.type.match(/^(?:decimal|numeric)\((\d+),(\d+)\)$/);
     if(dm&&( +dm[1]<1||+dm[1]>38||+dm[2]>+dm[1]))throw new Error("Column '"+c.name+"' type '"+c.type+"' is invalid: decimal precision must be 1-38 and scale cannot exceed precision (decimal(10,2), not decimal(2,10)).");
     for(var i=0;i<typeMap.length;i++){var m=c.type.match(typeMap[i][0]);if(m){c.flink=typeMap[i][1]==="DECIMAL"?"DECIMAL("+m[2]+","+m[3]+")":(m[2]&&/varchar|char/.test(c.type)?"VARCHAR"+m[2]:typeMap[i][1]);
       c.spark=typeMap[i][2]==="DecimalType"?"DecimalType("+m[2]+","+m[3]+")":typeMap[i][2];c.java=typeMap[i][3];return;}}
     throw new Error("Column '"+c.name+"' type '"+c.type+"' is not recognised — use string, bigint, int, decimal(p,s), double, boolean, timestamp, date, bytes. Refusing to silently map it to STRING.");
   });
   var aggCol=cols.filter(function(c){return /^(BIGINT|INT|DOUBLE|DECIMAL)/.test(c.flink)&&c.name!==groupKey;})[0];
   var out=[],safe=topic.replace(/\W/g,"_");
   if(eng==="flink"){
     out.push("-- Flink SQL — "+topic+" ("+fmt+") → "+sink+(win!=="none"?" · "+win+" window "+winSize.flink+" by "+groupKey:"")+(joinTopic?" · interval join "+joinTopic:""));
     out.push("SET 'execution.checkpointing.interval' = '60 s';");
     out.push("SET 'execution.checkpointing.mode' = 'EXACTLY_ONCE';");
     out.push("SET 'state.backend' = 'rocksdb';  -- embedded state that can outgrow heap; hashmap is the small-state alternative");
     if(ttl)out.push("SET 'table.exec.state.ttl' = '"+ttl.secs+" s';  -- state rows idle longer than this are dropped; joins/windows older than TTL silently lose matches");
     out.push("","CREATE TABLE source_events (");
     cols.forEach(function(c,i){out.push("  "+c.name+" "+c.flink+(i<cols.length-1?",":""));});
     out.push("  , WATERMARK FOR "+wm+" AS "+wm+" - INTERVAL '"+delay.flink+"' ");
     out.push(") WITH (","  'connector' = 'kafka',","  'topic' = '"+topic+"',",
       "  'properties.bootstrap.servers' = 'kafka:9092',",
       "  'properties.group.id' = '"+safe+"_flink',",
       "  'scan.startup.mode' = 'earliest-offset',  -- latest-offset for a fresh deploy that must not replay history");
     if(fmt==="avro")out.push("  'format' = 'avro-confluent',","  'avro-confluent.url' = 'http://schema-registry:8081'");
     else if(fmt==="csv")out.push("  'format' = 'csv',","  'csv.field-delimiter' = ',',","  'csv.ignore-parse-errors' = 'true'  -- malformed rows become nulls; monitor them, do not trust silently");
     else out.push("  'format' = 'json',","  'json.ignore-parse-errors' = 'true'");
     out.push(");","");
     if(joinTopic){
       out.push("CREATE TABLE join_events LIKE source_events (EXCLUDING ALL) WITH (",
         "  'connector' = 'kafka', 'topic' = '"+joinTopic+"',",
         "  'properties.bootstrap.servers' = 'kafka:9092',",
         "  'properties.group.id' = '"+safe+"_join_flink',",
         "  'format' = '"+(fmt==="avro"?"avro-confluent":fmt)+"'"+(fmt==="avro"?", 'avro-confluent.url' = 'http://schema-registry:8081'":"")+" );","");
     }
     out.push("-- ============ YOUR BUSINESS LOGIC LIVES HERE ============");
     if(win!=="none"){
       var winFn=win==="tumbling"?"TUMBLE(TABLE source_events, DESCRIPTOR("+wm+"), INTERVAL '"+winSize.flink+"')"
         :win==="hopping"?"HOP(TABLE source_events, DESCRIPTOR("+wm+"), INTERVAL '"+Math.max(1,Math.round(winSize.secs/5))+" SECOND', INTERVAL '"+winSize.flink+"')  -- slide = size/5, tune it"
         :"SESSION(TABLE source_events, DESCRIPTOR("+wm+"), INTERVAL '"+winSize.flink+"')  -- gap = inactivity that closes a session";
       out.push("CREATE VIEW enriched AS",
         "SELECT window_start, window_end, "+groupKey+", COUNT(*) AS event_count"+(aggCol?", SUM("+aggCol.name+") AS total_"+aggCol.name:""),
         "FROM TABLE("+winFn+")",
         "GROUP BY window_start, window_end, "+groupKey+";",
         "-- Late data: events arriving after watermark ("+delay.flink+" behind max event time) are dropped from windows.");
     }else if(joinTopic){
       out.push("CREATE VIEW enriched AS",
         "SELECT s.*, j."+groupKey+" AS join_"+groupKey,
         "FROM source_events s JOIN join_events j",
         "  ON s."+(groupKey||cols[0].name)+" = j."+(groupKey||cols[0].name),
         "  AND j."+wm+" BETWEEN s."+wm+" - INTERVAL '"+delay.flink+"' AND s."+wm+" + INTERVAL '"+delay.flink+"';",
         "-- Interval join state is bounded by the interval; widen it and state grows linearly.");
     }else{
       out.push("CREATE VIEW enriched AS","SELECT * FROM source_events",
         "WHERE "+cols[0].name+" IS NOT NULL;  -- replace with the real transformation");
     }
     out.push("");
     var likeCols=win!=="none";
     if(sink==="console")out.push("CREATE TABLE print_sink "+(likeCols?"(window_start TIMESTAMP(3), window_end TIMESTAMP(3), "+groupKey+" STRING, event_count BIGINT"+(aggCol?", total_"+aggCol.name+" DECIMAL(18,2)":"")+")":"LIKE source_events (EXCLUDING ALL)")+" WITH ('connector' = 'print');","INSERT INTO print_sink SELECT * FROM enriched;");
     else if(sink==="kafka")out.push("CREATE TABLE sink_events "+(likeCols?"(window_start TIMESTAMP(3), window_end TIMESTAMP(3), "+groupKey+" STRING, event_count BIGINT"+(aggCol?", total_"+aggCol.name+" DECIMAL(18,2)":"")+")":"LIKE source_events (EXCLUDING ALL)")+" WITH (","  'connector' = 'kafka',","  'topic' = '"+topic+".enriched',","  'properties.bootstrap.servers' = 'kafka:9092',","  'format' = '"+(fmt==="avro"?"avro-confluent":"json")+"'"+(fmt==="avro"?", 'avro-confluent.url' = 'http://schema-registry:8081'":"")+" );","INSERT INTO sink_events SELECT * FROM enriched;");
     else if(sink==="iceberg")out.push("CREATE CATALOG lake WITH ('type' = 'iceberg', 'catalog-type' = 'hadoop', 'warehouse' = 's3://warehouse');","CREATE TABLE lake.db."+safe+" "+(likeCols?"(window_start TIMESTAMP(3), window_end TIMESTAMP(3), "+groupKey+" STRING, event_count BIGINT"+(aggCol?", total_"+aggCol.name+" DECIMAL(18,2)":"")+")":"LIKE source_events (EXCLUDING ALL)")+";","INSERT INTO lake.db."+safe+" SELECT * FROM enriched;");
     else out.push("CREATE TABLE file_sink "+(likeCols?"(window_start TIMESTAMP(3), window_end TIMESTAMP(3), "+groupKey+" STRING, event_count BIGINT"+(aggCol?", total_"+aggCol.name+" DECIMAL(18,2)":"")+")":"LIKE source_events (EXCLUDING ALL)")+" WITH (","  'connector' = 'filesystem',","  'path' = 's3://lake/"+topic+"',","  'format' = 'parquet',","  'sink.partition-commit.policy.kind' = 'success-file' );","INSERT INTO file_sink SELECT * FROM enriched;");
     out.push("","-- Exactly-once is a property of source + checkpointing + sink together: Kafka and Iceberg",
       "-- sinks above can honour it; the print and file sinks are debugging aids, not guarantees.");
   }else if(eng==="kstreams"){
     out.push("// Kafka Streams (Java) — "+topic+" ("+fmt+") → "+sink+(win!=="none"?" · "+win+" window by "+groupKey:""));
     out.push("// Exactly-once v2 + state stores; run 2+ instances for fault tolerance (standby replicas).");
     out.push("import org.apache.kafka.common.serialization.Serdes;");
     out.push("import org.apache.kafka.streams.*;");
     out.push("import org.apache.kafka.streams.kstream.*;");
     out.push("import java.time.Duration;","");
     out.push("Properties props = new Properties();");
     out.push("props.put(StreamsConfig.APPLICATION_ID_CONFIG, \""+safe+"_kstreams\");");
     out.push("props.put(StreamsConfig.BOOTSTRAP_SERVERS_CONFIG, \"kafka:9092\");");
     out.push("props.put(StreamsConfig.PROCESSING_GUARANTEE_CONFIG, StreamsConfig.EXACTLY_ONCE_V2);");
     out.push("props.put(StreamsConfig.NUM_STANDBY_REPLICAS_CONFIG, 1);");
     out.push("props.put(StreamsConfig.STATESTORE_CACHE_MAX_BYTES_CONFIG, 10 * 1024 * 1024);","");
     out.push("// Event schema: "+cols.map(function(c){return c.name+": "+c.java;}).join(", "));
     out.push("// Watermark = grace period "+delay.flink+": records later than window end + grace are dropped.");
     out.push("StreamsBuilder builder = new StreamsBuilder();");
     out.push("KStream<String, String> source = builder.stream(\""+topic+"\",");
     out.push("    Consumed.with(Serdes.String(), Serdes.String())");
     out.push("        .withTimestampExtractor((record, partitionTime) -> extractEventTime(record))); // parse "+wm+" from payload; -1 drops the record");
     if(joinTopic){
       out.push("KStream<String, String> joinSide = builder.stream(\""+joinTopic+"\", Consumed.with(Serdes.String(), Serdes.String()));");
       out.push("KStream<String, String> enriched = source.join(joinSide,");
       out.push("    (left, right) -> left + \"|\" + right,  // replace with real merge of parsed events");
       out.push("    JoinWindows.ofTimeDifferenceWithNoGrace("+delay.java+"),");
       out.push("    StreamJoined.with(Serdes.String(), Serdes.String(), Serdes.String()));");
     }else if(win!=="none"){
       var winExpr=win==="tumbling"?"TimeWindows.ofSizeAndGrace("+winSize.java+", "+delay.java+")"
         :win==="hopping"?"TimeWindows.ofSizeAndGrace("+winSize.java+", "+delay.java+").advanceBy(Duration.ofSeconds("+Math.max(1,Math.round(winSize.secs/5))+"))"
         :"SessionWindows.ofInactivityGapWithNoGrace("+winSize.java+")";
       out.push("KTable<Windowed<String>, Long> enriched = source");
       out.push("    .groupBy((key, value) -> extractKey(value, \""+groupKey+"\"), Grouped.with(Serdes.String(), Serdes.String()))");
       out.push("    .windowedBy("+winExpr+")");
       out.push("    .count(Materialized.as(\""+safe+"_counts\""+(ttl?").withRetention("+ttl.java+")":"")+")");
       out.push("    .suppress(Suppressed.untilWindowCloses(Suppressed.BufferConfig.unbounded())); // emit final window only; remove for early/continuous results");
     }else{
       out.push("KStream<String, String> enriched = source.filter((key, value) -> value != null); // YOUR BUSINESS LOGIC HERE");
     }
     if(sink==="kafka")out.push(win!=="none"?"enriched.toStream().map((wk, v) -> KeyValue.pair(wk.key(), String.valueOf(v))).to(\""+topic+".enriched\", Produced.with(Serdes.String(), Serdes.String()));":"enriched.to(\""+topic+".enriched\", Produced.with(Serdes.String(), Serdes.String()));");
     else if(sink==="console")out.push(win!=="none"?"enriched.toStream().foreach((wk, v) -> System.out.println(wk.key() + \" \" + wk.window() + \" -> \" + v));":"enriched.foreach((k, v) -> System.out.println(k + \" -> \" + v));");
     else out.push("// Sink '"+sink+"' is not a Kafka Streams sink: write to Kafka topic '"+topic+".enriched' and land it with Kafka Connect / Iceberg sink connector.","enriched"+(win!=="none"?".toStream().map((wk, v) -> KeyValue.pair(wk.key(), String.valueOf(v)))":"")+".to(\""+topic+".enriched\", Produced.with(Serdes.String(), Serdes.String()));");
     out.push("","KafkaStreams streams = new KafkaStreams(builder.build(), props);");
     out.push("streams.setUncaughtExceptionHandler(ex -> StreamsUncaughtExceptionHandler.StreamThreadExceptionResponse.REPLACE_THREAD);");
     out.push("streams.start();");
     out.push("Runtime.getRuntime().addShutdownHook(new Thread(streams::close));");
   }else{
     var py=eng==="pyspark",cm=py?"#":"//";
     out.push((py?"# PySpark":"// Spark (Scala)")+" Structured Streaming — "+topic+" ("+fmt+") → "+sink+(win!=="none"?" · "+win+" window by "+groupKey:""));
     out.push(cm+" Checkpoint location is the job's memory: never delete it casually, never share it between jobs.","");
     if(py){
       out.push("from pyspark.sql import SparkSession, functions as F");
       out.push("from pyspark.sql.types import StructType, StructField, "+cols.map(function(c){return c.spark.replace(/\(.*\)$/,"");}).filter(function(v,i,a){return a.indexOf(v)===i;}).join(", "),"");
       out.push("spark = (SparkSession.builder.appName(\""+safe+"\")");
       out.push("         .config(\"spark.sql.shuffle.partitions\", \"200\")  # size to real parallelism");
       if(ttl)out.push("         .config(\"spark.sql.streaming.stateStore.maintenanceInterval\", \"60s\")  # state TTL ~"+ttl.flink+" enforced via watermark + window, see below");
       out.push("         .getOrCreate())","","schema = StructType([");
       cols.forEach(function(c,i){out.push("    StructField(\""+c.name+"\", "+c.spark+", True)"+(i<cols.length-1?",":""));});
       out.push("])","","raw = (spark.readStream.format(\"kafka\")",
         "       .option(\"kafka.bootstrap.servers\", \"kafka:9092\")",
         "       .option(\"subscribe\", \""+topic+"\")",
         "       .option(\"startingOffsets\", \"earliest\")  # 'latest' for a fresh deploy that must not replay",
         "       .option(\"failOnDataLoss\", \"true\")",
         "       .load())");
       if(fmt==="json")out.push("events = raw.select(F.from_json(F.col(\"value\").cast(\"string\"), schema).alias(\"e\")).select(\"e.*\")");
       else if(fmt==="csv")out.push("events = raw.select(F.from_csv(F.col(\"value\").cast(\"string\"), schema).alias(\"e\")).select(\"e.*\")  # from_csv needs headerless rows in schema order");
       else out.push("from pyspark.sql.avro.functions import from_avro",
         "events = raw.select(from_avro(F.col(\"value\"), schema_registry_subject=\""+topic+"-value\").alias(\"e\")).select(\"e.*\")  # Confluent wire format needs the registry-aware deserializer in production");
       out.push("events = events.withWatermark(\""+wm+"\", \""+delay.spark+"\")");
       if(joinTopic){
         out.push("join_raw = (spark.readStream.format(\"kafka\").option(\"kafka.bootstrap.servers\", \"kafka:9092\")",
           "            .option(\"subscribe\", \""+joinTopic+"\").option(\"startingOffsets\", \"earliest\").load())",
           "join_events = join_raw.select(F.from_json(F.col(\"value\").cast(\"string\"), schema).alias(\"j\")).select(\"j.*\")",
           "join_events = join_events.withWatermark(\""+wm+"\", \""+delay.spark+"\")",
           "enriched = events.alias(\"s\").join(join_events.alias(\"j\"), F.expr(\"s."+(groupKey||cols[0].name)+" = j."+(groupKey||cols[0].name)+" AND j."+wm+" BETWEEN s."+wm+" - interval "+delay.spark+" AND s."+wm+" + interval "+delay.spark+"\"))");
       }else if(win!=="none"){
         var winExprPy=win==="tumbling"?"F.window(\""+wm+"\", \""+winSize.spark+"\")"
           :win==="hopping"?"F.window(\""+wm+"\", \""+winSize.spark+"\", \""+Math.max(1,Math.round(winSize.secs/5))+" seconds\")"
           :"F.session_window(\""+wm+"\", \""+winSize.spark+"\")";
         out.push("enriched = (events.groupBy("+winExprPy+", \""+groupKey+"\")",
           "            .agg(F.count(\"*\").alias(\"event_count\")"+(aggCol?", F.sum(\""+aggCol.name+"\").alias(\"total_"+aggCol.name+"\")":"")+")",
           "            .select(F.col(\"window.start\").alias(\"window_start\"), F.col(\"window.end\").alias(\"window_end\"), \""+groupKey+"\", \"event_count\""+(aggCol?", \"total_"+aggCol.name+"\"":"")+"))",
           "# outputMode append + watermark: a window row is emitted once the watermark passes its end; later data is dropped");
       }else out.push("enriched = events  # YOUR BUSINESS LOGIC HERE");
       out.push("");
       var sinkPy={console:"query = (enriched.writeStream.format(\"console\").option(\"truncate\", \"false\")",
         kafka:"query = (enriched.select(F.to_json(F.struct(\"*\")).alias(\"value\")).writeStream.format(\"kafka\").option(\"kafka.bootstrap.servers\", \"kafka:9092\").option(\"topic\", \""+topic+".enriched\")",
         iceberg:"query = (enriched.writeStream.format(\"iceberg\").outputMode(\"append\").option(\"fanout-enabled\", \"true\")",
         files:"query = (enriched.writeStream.format(\"parquet\").outputMode(\"append\").option(\"path\", \"s3://lake/"+topic+"\")"}[sink];
       out.push(sinkPy,
         "         .option(\"checkpointLocation\", \"s3://checkpoints/"+safe+"\")",
         "         .trigger(processingTime=\"1 minute\")",
         "         .start())","query.awaitTermination()");
     }else{
       out.push("import org.apache.spark.sql.SparkSession","import org.apache.spark.sql.functions._","import org.apache.spark.sql.types._","",
         "val spark = SparkSession.builder.appName(\""+safe+"\").getOrCreate()","import spark.implicits._","",
         "val schema = StructType(Seq(");
       cols.forEach(function(c,i){out.push("  StructField(\""+c.name+"\", "+c.spark+", nullable = true)"+(i<cols.length-1?",":""));});
       out.push("))","","val raw = spark.readStream.format(\"kafka\")",
         "  .option(\"kafka.bootstrap.servers\", \"kafka:9092\")",
         "  .option(\"subscribe\", \""+topic+"\")",
         "  .option(\"startingOffsets\", \"earliest\")",
         "  .option(\"failOnDataLoss\", \"true\")","  .load()");
       if(fmt==="json")out.push("val parsed = raw.select(from_json($\"value\".cast(\"string\"), schema).as(\"e\")).select(\"e.*\")");
       else if(fmt==="csv")out.push("val parsed = raw.select(from_csv($\"value\".cast(\"string\"), schema).as(\"e\")).select(\"e.*\")");
       else out.push("import org.apache.spark.sql.avro.functions.from_avro",
         "val parsed = raw.select(from_avro($\"value\", schema_registry_subject = \""+topic+"-value\").as(\"e\")).select(\"e.*\")");
       out.push("val events = parsed.withWatermark(\""+wm+"\", \""+delay.spark+"\")");
       if(joinTopic)out.push("val joinRaw = spark.readStream.format(\"kafka\").option(\"kafka.bootstrap.servers\", \"kafka:9092\").option(\"subscribe\", \""+joinTopic+"\").option(\"startingOffsets\", \"earliest\").load()",
         "val joinEvents = joinRaw.select(from_json($\"value\".cast(\"string\"), schema).as(\"j\")).select(\"j.*\").withWatermark(\""+wm+"\", \""+delay.spark+"\")",
         "val enriched = events.as(\"s\").join(joinEvents.as(\"j\"), expr(\"s."+(groupKey||cols[0].name)+" = j."+(groupKey||cols[0].name)+" AND j."+wm+" BETWEEN s."+wm+" - interval "+delay.spark+" AND s."+wm+" + interval "+delay.spark+"\"))");
       else if(win!=="none"){
         var winExprSc=win==="tumbling"?"window($\""+wm+"\", \""+winSize.spark+"\")"
           :win==="hopping"?"window($\""+wm+"\", \""+winSize.spark+"\", \""+Math.max(1,Math.round(winSize.secs/5))+" seconds\")"
           :"session_window($\""+wm+"\", \""+winSize.spark+"\")";
         out.push("val enriched = events.groupBy("+winExprSc+", $\""+groupKey+"\")",
           "  .agg(count(\"*\").as(\"event_count\")"+(aggCol?", sum(\""+aggCol.name+"\").as(\"total_"+aggCol.name+"\")":"")+")",
           "  .select($\"window.start\".as(\"window_start\"), $\"window.end\".as(\"window_end\"), $\""+groupKey+"\", $\"event_count\""+(aggCol?", $\"total_"+aggCol.name+"\"":"")+")");
       }else out.push("val enriched = events // YOUR BUSINESS LOGIC HERE");
       out.push("");
       var sinkSc={console:"val query = enriched.writeStream.format(\"console\").option(\"truncate\", \"false\")",
         kafka:"val query = enriched.select(to_json(struct($\"*\")).as(\"value\")).writeStream.format(\"kafka\").option(\"kafka.bootstrap.servers\", \"kafka:9092\").option(\"topic\", \""+topic+".enriched\")",
         iceberg:"val query = enriched.writeStream.format(\"iceberg\").outputMode(\"append\").option(\"fanout-enabled\", \"true\")",
         files:"val query = enriched.writeStream.format(\"parquet\").outputMode(\"append\").option(\"path\", \"s3://lake/"+topic+"\")"}[sink];
       out.push(sinkSc,
         "  .option(\"checkpointLocation\", \"s3://checkpoints/"+safe+"\")",
         "  .trigger(org.apache.spark.sql.streaming.Trigger.ProcessingTime(\"1 minute\"))",
         "  .start()","query.awaitTermination()");
     }
     out.push("",cm+" Watermark honesty: events later than the watermark ("+delay.flink+" behind max event time) are dropped",
       cm+" from windows/joins — the delay is a data-quality decision, not a default.");
   }
   var joined=out.join("\n");
   if(detected)joined=(eng==="flink"?"--":eng==="pyspark"?"#":"//")+" Detected: "+detected+".\n"+joined;
   return joined;
 }});
