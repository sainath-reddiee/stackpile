/* Stackpile tool: partition-advisor (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("partition-advisor",{id:"partition-advisor",cat:"Data Engineering",name:"Table Partitioning Advisor",desc:"Rule-based partitioning / clustering advice from a table's size and query pattern — the questions a reviewer asks before approving a warehouse table design.",
 sample:"events | 2400000000 | event_date, region | daily append",
 run:function(inp){
   var p=inp.split("|").map(function(x){return x.trim();});
   if(p.length<3)throw new Error("Use: table | approx rows | filter columns (comma list) | write pattern");
   var table=p[0],rows=parseFloat(p[1].replace(/[,_ ]/g,""))||0,filters=p[2].split(",").map(function(x){return x.trim();}).filter(Boolean),writes=(p[3]||"").toLowerCase();
   var out=["Table: "+table+" · ~"+rows.toLocaleString()+" rows","Filters seen in queries: "+filters.join(", ")||"Filters: (none given)",""];
   var dateCol=filters.filter(function(c){return /(date|_at|_ts|day|month)$/.test(c);})[0];
   if(rows<10000000)out.push("VERDICT: Don't partition yet. Under ~10M rows, a full scan is cheap on every major warehouse; partitioning adds maintenance and small-file risk for no measurable win. Revisit at 50M+ rows or when scan cost shows up in the bill.");
   else{
     out.push("VERDICT: Partitioning is worth it at this size.");
     if(dateCol)out.push("• Partition by "+dateCol+" (date/time) — it is in the filter list, roughly monotonic with ingestion, and prunes the most data per query. Daily granularity for append-heavy tables; monthly if daily partitions would drop below ~100 MB each.");
     else out.push("• No date column in the filters — partition by the lowest-cardinality, most-filtered column, or add an ingestion date column and partition on that instead.");
     var rest=filters.filter(function(c){return c!==dateCol;});
     if(rest.length)out.push("• Cluster / sort by "+rest.join(", ")+" inside partitions — secondary filters benefit from clustering without exploding partition counts.");
     out.push("• Never partition on a high-cardinality column (user_id, order_id) or a boolean — partition counts explode and metadata becomes the bottleneck.");
   }
   if(/update|merge|upsert/.test(writes))out.push("• Write pattern includes updates/merges: partitioning still helps pruning, but expect merge cost on touched partitions — keep partitions coarse (monthly) if merges are frequent.");
   if(/append/.test(writes))out.push("• Append-only writes: partitioning is low-risk. Watch file sizes — target 100-500 MB files (Parquet/Iceberg) or the table fragments into small-file hell.");
   out.push("","Rules of thumb, not gospel: validate with your warehouse's query history (bytes scanned per query) before and after.");
   return out.join("\n");
 }});
