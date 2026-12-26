/* Stackpile tool: parquet-designer (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("parquet-designer",{id:"parquet-designer",cat:"Data Engineering",name:"Parquet / Partition Designer",desc:"Recommend partition columns and file-size targets from table size and query pattern — fewer small files, faster scans.",
 sample:"orders | 500 GB | date, region",
 extras:'<div class="row"><div><label class="f" for="pqEngine">Writer / table format</label><select id="pqEngine"><option value="spark" selected>Spark (plain Parquet)</option><option value="iceberg">Apache Iceberg</option><option value="delta">Delta Lake</option><option value="duckdb">DuckDB</option></select></div><div><label class="f" for="pqRead">Read pattern</label><select id="pqRead"><option value="scan" selected>Analytical scans / aggregations</option><option value="point">Point lookups by key</option><option value="mixed">Mixed scan + lookup</option></select></div></div>',
 run:function(inp){
   function sel(id,def){var e=$(id);return e&&e.value?String(e.value):def;}
   var engine=sel("pqEngine","spark"), read=sel("pqRead","scan");
   if(["spark","iceberg","delta","duckdb"].indexOf(engine)<0)throw new Error("Unknown writer '"+engine+"' — spark, iceberg, delta or duckdb.");
   if(["scan","point","mixed"].indexOf(read)<0)throw new Error("Unknown read pattern '"+read+"' — scan, point or mixed.");
   var __raw=String(inp||"").trim(),__note="";
   if(__raw&&__raw.indexOf("|")<0){
     var __sz=__raw.match(/([\d,]+(?:\.\d+)?)\s*(KiB|MiB|GiB|TiB|PiB|KB|MB|GB|TB|PB)\b/i);
     var __ddl=__raw.match(/create\s+table\s+(?:if\s+not\s+exists\s+)?([`"\w.]+)\s*\(([^)]*)\)/i);
     if(__ddl&&__sz){var __cols=__ddl[2].split(",").map(function(x){return x.trim().split(/\s+/)[0].replace(/[`"]/g,"");}).filter(function(c){return /^[A-Za-z_]\w*$/.test(c)&&!/_id$/i.test(c);});
       __raw=__ddl[1].replace(/[`"]/g,"")+" | "+__sz[1]+" "+__sz[2]+" | "+(__cols.join(", ")||"date");
       __note="Detected: CREATE TABLE DDL + size "+__sz[0]+"; filter columns assumed = non-ID columns ("+__cols.join(", ")+") — edit if queries filter differently.\n";}
     else if(__ddl)throw new Error("Detected: CREATE TABLE DDL for "+__ddl[1].replace(/[`"]/g,"")+" — Parquet design also needs table size, which DDL does not carry. Use: "+__ddl[1].replace(/[`"]/g,"")+" | 500 GB | date, region");
     else{var __en=__raw.match(/([\d,]+(?:\.\d+)?)\s*(KiB|MiB|GiB|TiB|PiB|KB|MB|GB|TB|PB)\s+(?:of\s+)?([A-Za-z_][\w.]*)\b[^.]*?(?:partition(?:ed)?\s+by|filter(?:s|ed)?\s+(?:on|by))\s+([A-Za-z_][\w]*(?:\s*(?:,|and)\s*[A-Za-z_][\w]*)*)/i)
       ||__raw.match(/([A-Za-z_][\w.]*)\b[^.]*?([\d,]+(?:\.\d+)?)\s*(KiB|MiB|GiB|TiB|PiB|KB|MB|GB|TB|PB)\b[^.]*?(?:partition(?:ed)?\s+by|filter(?:s|ed)?\s+(?:on|by))\s+([A-Za-z_][\w]*(?:\s*(?:,|and)\s*[A-Za-z_][\w]*)*)/i);
       if(__en&&__en.length===5&&/^\d/.test(__en[1])){__raw=__en[3]+" | "+__en[1]+" "+__en[2]+" | "+__en[4].replace(/\s+and\s+/g,", ");}
       else if(__en){__raw=__en[1]+" | "+__en[2]+" "+__en[3]+" | "+__en[4].replace(/\s+and\s+/g,", ");}
       if(__en)__note="Detected: plain-English size + partition columns.\n";}}
   var p=__raw.split("|").map(function(x){return x.trim();});
   if(p.length<3||p.length>4)throw new Error("Use: table | size (e.g. 500 GB) | filter columns (name, name:type, name:type(cardinality)) [| options: ingest=2GB/day, row=1KB, days=365]");
   var table=p[0].split(".").map(function(x){return x.trim().replace(/^[`"]([A-Za-z_]\w*)[`"]$/,"$1");}).join(".");
   if(!/^[A-Za-z_][\w]*(\.[A-Za-z_][\w]*){0,2}$/.test(table))throw new Error("Table name \""+table+"\" is not a valid identifier (letters, digits, underscores; optionally db.table).");
   function parseSize(raw,label){
     var m=String(raw).replace(/,/g,"").match(/^(\d+(?:\.\d+)?)\s*(KiB|MiB|GiB|TiB|PiB|KB|MB|GB|TB|PB)$/i);
     if(!m)throw new Error(label+" \""+raw+"\" needs a number and a unit — e.g. 50 MB, 500 GB, 2 TB. The unit matters: it changes the file count by 1,000×.");
     var mult={KB:1/1048576,KIB:1/1048576,MB:1/1024,MIB:1/1024,GB:1,GIB:1,TB:1024,TIB:1024,PB:1048576,PIB:1048576}[m[2].toUpperCase()];
     return parseFloat(m[1])*mult; // GB
   }
   var gb=parseSize(p[1],"Size");
   if(!(gb>0))throw new Error("Table size must be greater than 0, got \""+p[1]+"\".");
   var opts={};
   if(p[3])p[3].split(",").map(function(x){return x.trim();}).filter(Boolean).forEach(function(kv){
     var m=kv.match(/^([a-z]+)=(.+)$/i);
     if(!m)throw new Error("Option '"+kv+"' should be key=value — ingest=2GB/day, row=1KB, days=365.");
     var k=m[1].toLowerCase();
     if(["ingest","row","days"].indexOf(k)<0)throw new Error("Unknown option '"+k+"' — ingest, row or days.");
     if(opts[k]!==undefined)throw new Error("Option '"+k+"' given twice.");
     opts[k]=m[2].trim();
   });
   var ingestGB=null;
   if(opts.ingest!==undefined){
     var im=opts.ingest.match(/^(.+?)\/(day|hour)$/i);
     if(!im)throw new Error("ingest should look like ingest=2GB/day or ingest=500MB/hour.");
     ingestGB=parseSize(im[1],"Ingest")*(im[2].toLowerCase()==="hour"?24:1);
     if(!(ingestGB>0))throw new Error("ingest must be greater than 0.");
   }
   var rowKB=1;
   if(opts.row!==undefined){rowKB=parseSize(opts.row,"Row size")*1048576;if(!(rowKB>0)||rowKB>1048576)throw new Error("row= average row size must be between 1 byte and 1 GB — got '"+opts.row+"'.");}
   var days=null;
   if(opts.days!==undefined){if(!/^\d+$/.test(opts.days))throw new Error("days must be a whole number — got '"+opts.days+"'.");days=parseInt(opts.days,10);if(days<1||days>36500)throw new Error("days must be 1–36500.");}
   var TYPES={string:1,varchar:1,text:1,int:1,integer:1,long:1,bigint:1,short:1,double:1,float:1,decimal:1,boolean:1,date:1,timestamp:1,binary:1,uuid:1};
   var cols=[],seen={};
   p[2].split(",").map(function(x){return x.trim();}).filter(Boolean).forEach(function(c){
     var m=c.match(/^[`"]?([A-Za-z_][\w]*)[`"]?(?::([a-z]+)(?:\((\d+)\))?)?(?:\((\d+|low|medium|high)\))?$/i);
     if(!m)throw new Error("Filter column \""+c+"\" is not valid — use name, name:type or name:type(cardinality), e.g. status:string(5), user_id:long(high).");
     var name=m[1],type=(m[2]||"").toLowerCase()||null,card=m[4]||m[3]||null;
     if(type&&!TYPES[type])throw new Error("Type '"+type+"' for column "+name+" not recognised — string, int, long, double, decimal, boolean, date, timestamp, binary or uuid.");
     if(card!==null&&/^\d+$/.test(card))card=parseInt(card,10);
     else if(card!==null)card=card.toLowerCase();
     var k=name.toLowerCase();
     if(seen[k])throw new Error("Filter column \""+name+"\" is listed twice — each partition column should appear once.");
     seen[k]=1;
     cols.push({name:name,type:type,card:card});
   });
   if(!cols.length)throw new Error("List at least one filter column, e.g. date, region — partitioning with no filter column is just folder decoration.");
   function isHigh(c){return c.card==="high"||(typeof c.card==="number"&&c.card>10000)||(!c.card&&(/(_id|_uuid|_guid|_key)$/i.test(c.name)||/^(id|uuid|guid|session|user|email)$/i.test(c.name)));}
   var highCard=cols.filter(isHigh), lowCard=cols.filter(function(c){return !isHigh(c);});
   var files=function(mb){return Math.max(1,Math.ceil(gb*1024/mb));};
   var out=["Table: "+table+" ("+p[1]+" = "+(gb>=1024?(gb/1024).toLocaleString(undefined,{maximumFractionDigits:2})+" TB":gb.toLocaleString(undefined,{maximumFractionDigits:2})+" GB")+")"];
   out.push("Assumption: sizes are binary (1 GB = 1024 MB, 1 TB = 1024 GB; GiB/TiB accepted as the same) — decimal-GB vendor figures differ by ~7% at TB scale.");
   if(files(256)>10000000)out.push("⚠ "+files(256).toLocaleString()+" files is beyond sane single-table scale — check the size unit (PB vs TB) before trusting this plan.");
   if(gb*1024<=256){
     out.push("This table fits in a single ~256 MB file — do not partition it. Partitioning a small table creates the small-files problem it is meant to solve; just write compacted files and revisit when it grows past a few GB.");
   }else if(!lowCard.length){
     out.push("⚠ Do NOT partition on "+cols.map(function(c){return c.name;}).join(", ")+" — "+(cols.length>1?"these look like":"this looks like")+" high-cardinality identifier"+(cols.length>1?"s":"")+", so you would get roughly one partition per value and a small-files explosion. Partition on a low-cardinality column queries actually filter by (a date, region, status), and use sorting/Z-order/clustering for the ID lookups instead.");
   }else{
     out.push("Partition on (in order): "+lowCard.map(function(c){return c.name;}).join(", ")+" — most selective / most filtered first");
     if(highCard.length)out.push("⚠ Leave "+highCard.map(function(c){return c.name;}).join(", ")+" out of the partition spec — high-cardinality ID columns explode partition count; sort or cluster by them inside each partition instead.");
   }
   out.push("Target file size: 128–512 MB (256 MB default) → ~"+files(256).toLocaleString()+" files at 256 MB (~"+files(128).toLocaleString()+" at 128 MB, ~"+files(512).toLocaleString()+" at 512 MB)");
   var rowsPerGroup=Math.round(128*1024/rowKB);
   out.push("Row group: ~128 MB ≈ "+rowsPerGroup.toLocaleString("en-US")+" rows at "+rowKB+" KB/row (writers flush on size or row count, whichever first — set both). Page size 1 MB default is right; smaller pages help point lookups, hurt scans.");
   if(ingestGB!==null){
     var perDay=ingestGB*1024/256;
     out.push("Ingest "+ingestGB.toFixed(2)+" GB/day → "+(perDay>=1?"~"+Math.ceil(perDay)+" files/day at 256 MB":"one 256 MB file every ~"+(1/perDay).toFixed(1)+" days — batch/compact, do not write per-micro-batch files"));
     if(days!==null)out.push("Retention "+days+" days → steady state ~"+(ingestGB*days>=1024?(ingestGB*days/1024).toFixed(2)+" TB":(ingestGB*days).toFixed(1)+" GB")+", ~"+Math.ceil(ingestGB*days*1024/256).toLocaleString("en-US")+" files at 256 MB.");
     if(perDay<1)out.push("⚠ Daily ingest under one target file: partition by day and compact weekly, or partition coarser (month) — daily folders of 10 MB files are the classic small-files trap.");
   }
   var typed=cols.filter(function(c){return c.type;});
   if(typed.length){
     out.push("","Column encoding plan:");
     typed.forEach(function(c){
       var advice;
       if(c.type==="boolean")advice="RLE/bit-packed — near-free, dictionary pointless";
       else if(c.type==="date"||c.type==="timestamp")advice="delta-binary-packed (sorted) + min/max statistics prune hard; sort by it inside files";
       else if(c.type==="int"||c.type==="integer"||c.type==="long"||c.type==="bigint"||c.type==="short")advice=isHigh(c)?"delta-binary-packed; dictionary will fall back (high cardinality) — disable dictionary to save the attempt":"dictionary or delta encoding; statistics prune range filters";
       else if(c.type==="double"||c.type==="float"||c.type==="decimal")advice="plain + byte-stream-split (Parquet v2) compresses floats far better; dictionary rarely pays";
       else if(c.type==="uuid"||c.type==="binary")advice="plain, no dictionary (unique values); bloom filter if point lookups filter on it";
       else advice=isHigh(c)?"dictionary falls back past ~1M distinct / page-size limit — expect plain encoding + zstd; bloom filter for equality lookups":"dictionary encoding (low cardinality) + zstd; statistics prune equality filters";
       out.push("- "+c.name+" ("+c.type+(c.card!==null?", cardinality "+c.card:"")+"): "+advice);
     });
   }
   out.push("",
     "Compression (typical ratios on analytics data, stated as estimates): zstd ~3–5× on strings/JSON-ish, snappy ~2–3× with ~2× faster decompress, gzip similar ratio to zstd at much higher CPU — avoid for hot data, uncompressed only for already-compressed payloads.",
     read==="point"?"Read pattern is point lookups: enable bloom filters on the lookup key(s) (parquet.bloom.filter.enabled=true, FPP 0.01 ≈ 1.25 bytes/row) and prefer smaller row groups (~32–64 MB) so a lookup reads less."
       :read==="mixed"?"Mixed reads: 128 MB row groups + bloom filters on lookup keys; scans still prune on statistics, lookups skip row groups via bloom."
       :"Scan reads: statistics (min/max per row group) are your pruning — sort/cluster by the main filter column so min/max ranges stay tight.",
     "");
   if(engine==="spark")out.push("# Spark write config",
     "spark.conf.set(\"spark.sql.parquet.compression.codec\", \"zstd\")",
     "spark.conf.set(\"parquet.block.size\", \""+(128*1048576)+"\")  # row group bytes",
     "spark.conf.set(\"parquet.page.size\", \"1048576\")",
     "df.repartition("+files(256)+").write.mode(\"overwrite\").parquet(path)  # ≈256 MB files");
   else if(engine==="iceberg")out.push("# Iceberg table properties",
     "'write.parquet.compression-codec' = 'zstd', 'write.target-file-size-bytes' = '268435456',",
     "'write.parquet.row-group-size-bytes' = '134217728', 'write.parquet.page-size-bytes' = '1048576'",
     "# Per-column bloom: 'write.parquet.bloom-filter-enabled.column.<col>' = 'true' for lookup keys.");
   else if(engine==="delta")out.push("# Delta: file size is governed by OPTIMIZE target + auto-compaction",
     "ALTER TABLE "+table+" SET TBLPROPERTIES ('delta.autoOptimize.optimizeWrite' = 'true', 'delta.autoOptimize.autoCompact' = 'true');",
     "-- OPTIMIZE "+table+(lowCard.length?" ZORDER BY ("+lowCard.slice(0,4).map(function(c){return c.name;}).join(", ")+")":"")+";  -- or liquid clustering on newer Delta");
   else out.push("# DuckDB COPY",
     "COPY (SELECT * FROM "+table+") TO 'out.parquet' (FORMAT PARQUET, COMPRESSION ZSTD, ROW_GROUP_SIZE "+rowsPerGroup+");");
   out.push("","Anti-patterns: partitioning on a high-cardinality ID, one file per hour for small tables, and sorting by a column nobody filters on.");
   return __note+out.join("\n");
 }});
