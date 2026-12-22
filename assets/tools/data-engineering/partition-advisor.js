/* Stackpile tool: partition-advisor (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("partition-advisor",{id:"partition-advisor",cat:"Data Engineering",name:"Table Partitioning Advisor",desc:"Rule-based partitioning / clustering advice from a table's size and query pattern — the questions a reviewer asks before approving a warehouse table design.",
 sample:"events | 2400000000 | event_date, region | daily append",
 run:function(inp){
   var p=String(inp==null?"":inp).split("|").map(function(x){return x.trim();});
   if(p.length<3||p.length>5)throw new Error("Use: table | approx rows (2400000000, 2.4B, 500M, 10k) | filter columns (comma list, optional cardinality like region(50)) | write pattern [| engine: snowflake|iceberg|bigquery|postgres]");
   var table=p[0];
   if(!table||!/^[A-Za-z_][A-Za-z0-9_]*(\.[A-Za-z_][A-Za-z0-9_]*){0,2}$/.test(table))
     throw new Error("Table name '"+table+"' is not a valid (optionally schema-qualified) identifier.");
   var rm=p[1].replace(/[,_ ]/g,"").match(/^(\d+(?:\.\d+)?)([kKmMbBtT])?$/);
   if(!rm)throw new Error("Row count '"+p[1]+"' is not a number — use plain digits or a suffix: 5000000, 5M, 2.4B. Guessing here would flip the verdict.");
   var mult={k:1e3,m:1e6,b:1e9,t:1e12}[(rm[2]||"").toLowerCase()]||1;
   var rows=Math.round(parseFloat(rm[1])*mult);
   if(!(rows>0))throw new Error("Row count must be positive (got '"+p[1]+"').");
   // Filters, with optional cardinality annotation: region(50), user_id(high)
   var filters=[],seen={};
   p[2].split(",").map(function(x){return x.trim();}).filter(Boolean).forEach(function(f){
     var m=f.match(/^([A-Za-z_][A-Za-z0-9_]*)(?:\((\d+|low|medium|high)\))?$/i);
     if(!m)throw new Error("Filter column '"+f+"' is not a valid column name (optional cardinality: region(50) or user_id(high)).");
     if(seen[m[1]])return; seen[m[1]]=1;
     var card=m[2]?(/^\d+$/.test(m[2])?parseInt(m[2],10):m[2].toLowerCase()):null;
     filters.push({name:m[1],card:card});
   });
   var writes=(p[3]||"").toLowerCase();
   var engine=(p[4]||"").toLowerCase();
   var engines=["snowflake","iceberg","bigquery","postgres","spark","delta"];
   if(engine&&engines.indexOf(engine)<0)throw new Error("Engine '"+p[4]+"' unknown — use one of: "+engines.join(", ")+" (or leave it out for generic advice).");
   var estGB=rows*200/1e9; // stated assumption: ~200 bytes/row stored
   var out=["Table: "+table+" · ~"+rows.toLocaleString("en-US")+" rows · ~"+(estGB>=100?Math.round(estGB):estGB.toFixed(1))+" GB at an assumed ~200 bytes/row"+(engine?" · engine: "+engine:""),
     "Filters seen in queries: "+(filters.length?filters.map(function(f){return f.name+(f.card?" ("+f.card+")":"");}).join(", "):"(none given)"),""];
   function isDate(c){return /(date|_at|_ts|day|month|timestamp)$/i.test(c);}
   function isHighCard(f){return f.card==="high"||(typeof f.card==="number"&&f.card>1000)||(!f.card&&/_id$|^id$/i.test(f.name)&&!isDate(f.name));}
   var dateF=filters.filter(function(f){return isDate(f.name);})[0];
   var highCard=filters.filter(isHighCard);
   var rest=filters.filter(function(f){return f!==dateF&&!isHighCard(f);});
   if(rows<10000000){
     out.push("VERDICT: Don't partition yet. Under ~10M rows (~"+(estGB>=1?estGB.toFixed(1)+" GB":Math.round(estGB*1000)+" MB")+" here), a full scan is cheap on every major warehouse; partitioning adds maintenance and small-file risk for no measurable win. Revisit at 50M+ rows or when scan cost shows up in the bill.");
     if(engine==="postgres")out.push("• Postgres: a plain index on "+(filters.length?filters.map(function(f){return f.name;}).join(", "):"your filter columns")+" beats partitioning at this size.");
     if(engine==="snowflake")out.push("• Snowflake: no clustering key needed yet either — micro-partition pruning handles this size.");
   }else{
     out.push("VERDICT: Partitioning/clustering is worth it at this size (~"+rows.toLocaleString("en-US")+" rows).");
     if(dateF){
       // Granularity from size: target ~0.5-5 GB per partition at 200B/row.
       var perDayGB=null,gran="daily";
       if(/hourly|stream/.test(writes)&&rows>=5e9)gran="hourly";
       else if(rows<2e8)gran="monthly";
       out.push("• Partition by "+dateF.name+" (date/time), "+gran+" granularity — it is in the filter list, roughly monotonic with ingestion, and prunes the most data per query. Aim for ~0.5-5 GB per partition; coarsen if partitions drop below ~100 MB.");
     }else if(rest.length){
       out.push("• No date column in the filters — partition by "+rest[0].name+" (lowest-risk filtered column), or better, add an ingestion date column and partition on that: date pruning is the most predictable win.");
     }else{
       out.push("• No usable partition column in the filters given — add an ingestion/event date column and partition on that. Partitioning on an unfiltered column buys nothing.");
     }
     var clusterCols=rest.filter(function(f){return !dateF||f.name!==dateF.name;});
     if(dateF&&clusterCols.length)out.push("• Cluster / sort by "+clusterCols.map(function(f){return f.name;}).join(", ")+" inside partitions — secondary filters benefit from clustering without exploding partition counts.");
     highCard.forEach(function(f){
       out.push("• Do NOT partition on "+f.name+" — high cardinality"+(typeof f.card==="number"?" (~"+f.card.toLocaleString("en-US")+" distinct)":"")+" means partition counts explode and metadata becomes the bottleneck. Cluster/index it instead.");
     });
     if(engine==="snowflake")out.push("• Snowflake: there is no user partitioning — use CLUSTER BY ("+[dateF?dateF.name:null].concat(clusterCols.map(function(f){return f.name;})).filter(Boolean).slice(0,3).join(", ")+") and watch clustering depth; recluster cost is real, so only cluster tables with repeated selective filters.");
     if(engine==="iceberg"||engine==="delta")out.push("• "+(engine==="iceberg"?"Iceberg":"Delta")+": use hidden partitioning (days("+(dateF?dateF.name:"event_date")+")) so queries prune without users filtering on the partition column; run compaction to keep files 100-500 MB.");
     if(engine==="bigquery")out.push("• BigQuery: partition by day on "+(dateF?dateF.name:"the date column")+" and cluster on up to 4 columns ("+clusterCols.slice(0,4).map(function(f){return f.name;}).join(", ")+"); require partition filters on big tables to stop accidental full scans.");
     if(engine==="postgres")out.push("• Postgres: declarative RANGE partitioning on "+(dateF?dateF.name:"the date column")+"; every unique index must include the partition key, and plan partition detach/drop for retention instead of DELETE.");
     if(engine==="spark")out.push("• Spark/Hive layout: partition directories by "+(dateF?dateF.name:"date")+" only — each extra partition column multiplies small files; bucket or sort within partitions for joins.");
   }
   if(/update|merge|upsert|delete/.test(writes))out.push("• Write pattern includes updates/merges: partitioning still helps pruning, but expect merge cost on touched partitions — keep partitions coarse (monthly) if merges are frequent, and make sure merge keys include the partition column so merges prune.");
   if(/append/.test(writes))out.push("• Append-only writes: partitioning is low-risk. Watch file sizes — target 100-500 MB files (Parquet/Iceberg) or the table fragments into small-file hell.");
   if(writes&&!/update|merge|upsert|delete|append|stream|hourly|daily|batch|load/.test(writes))out.push("• Write pattern '"+p[3]+"' not recognised (append / merge / upsert / streaming) — advice above assumes append-mostly; merges change the granularity answer.");
   out.push("","Rules of thumb, not gospel: validate with your warehouse's query history (bytes scanned per query) before and after.");
   return out.join("\n");
 }});
