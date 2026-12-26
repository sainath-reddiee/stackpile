/* Stackpile tool: partition-advisor (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
/* Input flexibility: plain-English table description -> native DSL.
   Native pipe input returns null (byte-identical output), except the
   documented "engine: snowflake" segment is now accepted as written. */
function __flexPartition(inp){
  var s=String(inp==null?"":inp),t=s.trim();
  if(t.indexOf("|")>=0){
    // Accept the error message's own notation: "| engine: snowflake"
    if(/\|\s*engine\s*[:=]\s*[a-z]+\s*$/i.test(t))
      return {native:t.replace(/\|\s*engine\s*[:=]\s*([a-z]+)\s*$/i,"| $1"),
        note:"Detected: engine segment written as 'engine: <name>' — accepted as documented."};
    return null;
  }
  if(!/[a-z]/i.test(t))return null;
  function scaled(re){
    var m=t.match(re);if(!m)return null;
    var mult={k:1e3,m:1e6,b:1e9,t:1e12,thousand:1e3,million:1e6,billion:1e9,trillion:1e12}[(m[2]||"").toLowerCase()]||1;
    return parseFloat(m[1].replace(/,/g,""))*mult;
  }
  var __ddl=t.match(/create\s+table\s+(?:if\s+not\s+exists\s+)?([`"\w.]+)\s*\(([\s\S]*?)\)\s*(?:;|--|\/\*|$)/i);
  if(__ddl){
    var __cols=__ddl[2].split(",").map(function(x){return x.trim().split(/\s+/)[0].replace(/[`"]/g,"");}).filter(function(c){return /^[A-Za-z_]\w*$/.test(c);});
    var __rowsM=t.match(/([\d,.]+)\s*(k|m|b|t|thousand|million|billion|trillion)?\s*(?:rows?|records?)\b/i);
    var __gbM=t.match(/([\d,.]+)\s*(gb|tb)\b/i);
    if(!__rowsM&&!__gbM)throw new Error("Detected: CREATE TABLE DDL for "+__ddl[1].replace(/[`"]/g,"")+" (columns: "+__cols.join(", ")+") — partitioning advice also needs size. Use: "+__ddl[1].replace(/[`"]/g,"")+" | 2.4B | "+(__cols.filter(function(c){return /date|_at$|region|status|country/i.test(c);}).join(", ")||__cols[0]||"event_date")+" | daily append");
    var __mult={k:1e3,m:1e6,b:1e9,t:1e12,thousand:1e3,million:1e6,billion:1e9,trillion:1e12}[((__rowsM&&__rowsM[2])||"").toLowerCase()]||1;
    var __rows=__rowsM?Math.round(parseFloat(__rowsM[1].replace(/,/g,""))*__mult):Math.round(parseFloat(__gbM[1].replace(/,/g,""))*(/tb/i.test(__gbM[2])?1024:1)*1e9/200);
    var __filt=__cols.filter(function(c){return /date|_at$|_on$|region|status|country|type/i.test(c);});
    if(!__filt.length)__filt=[__cols[0]];
    var __writes=/stream/i.test(t)?"streaming":/merge|upsert/i.test(t)?"merge":"daily append";
    return {native:__ddl[1].replace(/[`"]/g,"")+" | "+__rows+" | "+__filt.join(", ")+" | "+__writes,
      note:"Detected: CREATE TABLE DDL (table="+__ddl[1].replace(/[`"]/g,"")+", columns="+__cols.join(", ")+") — assumptions: filters="+__filt.join(", ")+" (date/low-cardinality columns; edit if queries filter differently), write="+__writes+(__rowsM?"":", rows estimated from size at ~200 bytes/row")+"."};
  }
  var rows=scaled(/([\d,.]+)\s*(k|m|b|t|thousand|million|billion|trillion)?\s*(?:rows?|records?)\b/i);
  var gbDay=null,gm;
  if((gm=t.match(/([\d,.]+)\s*(gb|tb|mb)\s*(?:\/|per)\s*day/i))){
    var gv=parseFloat(gm[1].replace(/,/g,""));
    gbDay=/tb/i.test(gm[2])?gv*1024:/mb/i.test(gm[2])?gv/1024:gv;
  }
  var totalGB=null;
  if((gm=t.match(/([\d,.]+)\s*(gb|tb)\s*(?:total|in total|table|of data)?\b/i))&&!/per|\//.test(t.slice(gm.index,gm.index+gm[0].length+6))){
    var tv=parseFloat(gm[1].replace(/,/g,""));
    totalGB=/tb/i.test(gm[2])?tv*1024:tv;
  }
  var retentionDays=null,rm;
  if((rm=t.match(/(?:keep|retention|retain|span|history)[^0-9]{0,25}(\d+(?:\.\d+)?)\s*(days?|months?|years?)/i))){
    var rv=parseFloat(rm[1]);
    retentionDays=Math.round(/year/i.test(rm[2])?rv*365:/month/i.test(rm[2])?rv*30:rv);
  }
  var engine=null,em=t.match(/\b(snowflake|iceberg|delta|bigquery|postgres|postgresql|spark|databricks)\b/i);
  if(em)engine=/postgres/i.test(em[1])?"postgres":/databricks/i.test(em[1])?"delta":em[1].toLowerCase();
  var table=null,tm;
  if((tm=t.match(/\btable\s+(?:called\s+|named\s+)?([A-Za-z_][\w.]*)/i)))table=tm[1];
  else if((tm=t.match(/\b([A-Za-z_][\w.]*)\s+table\b/i)))table=tm[1];
  var filters=[],fm;
  if((fm=t.match(/(?:queries\s+filter(?:ed|s|ing)?\s+(?:by|on)|filter(?:ed|s|ing)?\s+(?:by|on)|where\s+clauses?\s+on|partition\s+by|cluster\s+by)\s+([^.;]+)/i))){
    fm[1].split(/\s*(?:,| and )\s*/).forEach(function(f){
      var name=f.trim().replace(/^(the|a)\s+/i,"").split(/\s+/)[0];
      if(/^[A-Za-z_][\w]*$/.test(name)&&!/^(by|on|and|snowflake|iceberg|delta|bigquery|postgres|spark|databricks|daily|append|merge|upsert|streaming|table)$/i.test(name)&&filters.indexOf(name)<0)filters.push(name);
    });
  }
  if(rows==null&&gbDay==null&&totalGB==null)return null;
  if(!table)
    throw new Error("Detected plain-English table description but no table name — e.g. \"events table, 2.4 billion rows, 40 GB/day, queries filter by event_date and region, Snowflake, daily append\", or use: events | 2400000000 | event_date, region | daily append");
  var rowBytes=200,assumed=[];
  if(rows==null){
    var gb=totalGB!=null?totalGB:gbDay*(retentionDays||365);
    rows=Math.round(gb*1e9/rowBytes);
    assumed.push("rows ~"+rows.toLocaleString("en-US")+" estimated from "+(totalGB!=null?totalGB+" GB total":gbDay+" GB/day × "+(retentionDays||365)+" days")+" at ~"+rowBytes+" bytes/row");
  }
  if(!filters.length){filters=["event_date"];assumed.push("no filter columns named — assumed event_date");}
  var writes=/stream/i.test(t)?"streaming":/merge|upsert/i.test(t)?"merge":"daily append";
  var native=table+" | "+Math.round(rows)+" | "+filters.join(", ")+" | "+writes+(engine?" | "+engine:"");
  return {native:native,
    note:"Detected: plain-English description (table="+table+", rows="+Math.round(rows).toLocaleString("en-US")+(gbDay!=null?", "+gbDay+" GB/day":"")+(retentionDays?", retention "+retentionDays+" days":"")+", filters="+filters.join(", ")+(engine?", engine="+engine:"")+", write="+writes+")"+(assumed.length?" — assumptions: "+assumed.join("; "):"")+"."};
}
__lazyFill("partition-advisor",{id:"partition-advisor",cat:"Data Engineering",name:"Table Partitioning Advisor",desc:"Rule-based partitioning / clustering advice from a table's size and query pattern — the questions a reviewer asks before approving a warehouse table design.",
 sample:"events | 2400000000 | event_date, region | daily append",
 extras:'<div class="row"><div><label class="f" for="paRowBytes">Avg stored row size (bytes)</label><input type="number" id="paRowBytes" value="200"></div><div><label class="f" for="paSpanDays">Date span in table (days)</label><input type="number" id="paSpanDays" value="365"></div></div>',
 run:function(inp){var __flex=__flexPartition(inp);var __out=(function(inp){
   var p=String(inp==null?"":inp).split("|").map(function(x){return x.trim();});
   if(p.length<3||p.length>5)throw new Error("Use: table | approx rows (2400000000, 2.4B, 500M, 10k) | filter columns (comma list, optional cardinality like region(50)) | write pattern [| snowflake|iceberg|delta|bigquery|postgres|spark]");
   var table=p[0];
   if(!table||!/^[A-Za-z_][A-Za-z0-9_]*(\.[A-Za-z_][A-Za-z0-9_]*){0,2}$/.test(table))
     throw new Error("Table name '"+table+"' is not a valid (optionally schema-qualified) identifier.");
   var __rb=(typeof $!=="undefined"&&$("paRowBytes")&&parseFloat($("paRowBytes").value))||200;
   var __szm=p[1].replace(/,/g,"").match(/^(\d+(?:\.\d+)?)\s*(KiB|MiB|GiB|TiB|KB|MB|GB|TB)$/i);
   var rm=p[1].replace(/[,_]/g,"").match(/^(\d+(?:\.\d+)?)(?:\s*(k|m|b|t|thousand|million|billion|trillion))?\s*(?:rows?|records?)?$/i)
     ||p[1].replace(/,/g,"").match(/^(\d+(?:\.\d+)?)e(\d+)$/i);
   if(!__szm&&!rm)throw new Error("Row count '"+p[1]+"' is not a number — use plain digits or a suffix: 5000000, 5M, 2.4B, 2.4 billion rows, or a size like 480 GB. Guessing here would flip the verdict.");
   var rows;
   if(__szm){var __gm={KB:1/1048576,KIB:1/1048576,MB:1/1024,MIB:1/1024,GB:1,GIB:1,TB:1024,TIB:1024}[__szm[2].toUpperCase()];
     rows=Math.round(parseFloat(__szm[1])*__gm*1e9/__rb);
     p[1]=p[1]+" (≈"+rows.toLocaleString("en-US")+" rows at "+__rb+" bytes/row)";}
   else if(/e\d+$/i.test(p[1].replace(/,/g,"").trim()))rows=Math.round(parseFloat(p[1].replace(/,/g,"")));
   else{var mult={k:1e3,m:1e6,b:1e9,t:1e12,thousand:1e3,million:1e6,billion:1e9,trillion:1e12}[(rm[2]||"").toLowerCase()]||1;
     rows=Math.round(parseFloat(rm[1])*mult);}
   if(!(rows>0))throw new Error("Row count must be positive (got '"+p[1]+"').");
   // Filters, with optional cardinality annotation: region(50), user_id(high)
   var filters=[],seen={},dupFilters=[];
   p[2].split(",").map(function(x){return x.trim();}).filter(Boolean).forEach(function(f){
     var m=f.match(/^([A-Za-z_][A-Za-z0-9_]*)(?:\((\d+|low|medium|high)\))?$/i);
     if(!m)throw new Error("Filter column '"+f+"' is not a valid column name (optional cardinality: region(50) or user_id(high)).");
     if(seen[m[1].toLowerCase()]){dupFilters.push(m[1]);return;} seen[m[1].toLowerCase()]=1;
     var card=m[2]?(/^\d+$/.test(m[2])?parseInt(m[2],10):m[2].toLowerCase()):null;
     filters.push({name:m[1],card:card});
   });
   var writes=(p[3]||"").toLowerCase();
   var engine=(p[4]||"").toLowerCase();
   var engines=["snowflake","iceberg","bigquery","postgres","spark","delta"];
   if(engine&&engines.indexOf(engine)<0)throw new Error("Engine '"+p[4]+"' unknown — use one of: "+engines.join(", ")+" (or leave it out for generic advice).");
   function extraNum(id,def,label,min,max){var e=$(id),raw=e?String(e.value).trim():"";if(raw==="")return def;
     if(!/^\d+(\.\d+)?$/.test(raw))throw new Error(label+" must be a positive number — got '"+raw+"'.");
     var v=parseFloat(raw); if(v<min||v>max)throw new Error(label+" must be between "+min+" and "+max+" — got "+v+"."); return v;}
   var rowBytes=extraNum("paRowBytes",200,"Avg stored row size (bytes)",1,10000000);
   var spanDays=extraNum("paSpanDays",365,"Date span (days)",1,36500);
   var estGB=rows*rowBytes/1e9;
   var out=["Table: "+table+" · ~"+rows.toLocaleString("en-US")+" rows · ~"+(estGB>=100?Math.round(estGB):estGB.toFixed(1))+" GB at ~"+rowBytes+" bytes/row"+(engine?" · engine: "+engine:""),
     "Filters seen in queries: "+(filters.length?filters.map(function(f){return f.name+(f.card?" ("+f.card+")":"");}).join(", "):"(none given)")+(dupFilters.length?"  (duplicate filter(s) ignored: "+dupFilters.join(", ")+")":""),""];
   function isDate(c){return /(date|_at|_ts|day|month|timestamp)$/i.test(c);}
   function isHighCard(f){return f.card==="high"||(typeof f.card==="number"&&f.card>1000)||(!f.card&&/_id$|^id$/i.test(f.name)&&!isDate(f.name));}
   var dateF=filters.filter(function(f){return isDate(f.name);})[0];
   var highCard=filters.filter(isHighCard);
   var rest=filters.filter(function(f){return f!==dateF&&!isHighCard(f);});
   if(rows<10000000&&estGB<50){
     out.push("VERDICT: Don't partition yet. Under ~10M rows and ~50 GB (~"+(estGB>=1?estGB.toFixed(1)+" GB":Math.round(estGB*1000)+" MB")+" here), a full scan is cheap on every major warehouse; partitioning adds maintenance and small-file risk for no measurable win. Revisit at 50M+ rows / 50 GB+ or when scan cost shows up in the bill.");
     if(engine==="postgres")out.push("• Postgres: a plain index on "+(filters.length?filters.map(function(f){return f.name;}).join(", "):"your filter columns")+" beats partitioning at this size.");
     if(engine==="snowflake")out.push("• Snowflake: no clustering key needed yet either — micro-partition pruning handles this size.");
   }else{
     out.push("VERDICT: Partitioning/clustering is worth it at this size (~"+rows.toLocaleString("en-US")+" rows).");
     if(dateF){
       // Granularity from size: target ~0.5-5 GB per partition at 200B/row.
       var gbPerDay=estGB/spanDays,gran,partsEst;
       if(gbPerDay>=20){gran="hourly";partsEst=Math.round(spanDays*24);}
       else if(gbPerDay>=0.5){gran="daily";partsEst=Math.round(spanDays);}
       else if(gbPerDay*30>=0.5){gran="monthly";partsEst=Math.max(1,Math.round(spanDays/30));}
       else{gran="yearly";partsEst=Math.max(1,Math.round(spanDays/365));}
       if(/hourly|stream/.test(writes)&&gbPerDay>=5&&gran==="daily"){gran="hourly";partsEst=Math.round(spanDays*24);}
       var gbPerPart=estGB/Math.max(1,partsEst);
       out.push("• Partition by "+dateF.name+" (date/time), "+gran+" granularity — ~"+gbPerDay.toFixed(2)+" GB/day over "+spanDays+" days → ~"+partsEst.toLocaleString("en-US")+" partitions at ~"+gbPerPart.toFixed(2)+" GB each. Aim ~0.5-5 GB/partition; coarsen if partitions drop below ~100 MB, refine if a day exceeds ~20 GB.");
       if(engine==="bigquery"&&partsEst>4000)out.push("⚠ BigQuery caps a table at 4,000 partitions — "+gran+" over "+spanDays+" days is ~"+partsEst.toLocaleString("en-US")+". Coarsen granularity or set partition expiration so old partitions drop.");
       if(partsEst>10000)out.push("⚠ ~"+partsEst.toLocaleString("en-US")+" partitions: metadata/planning cost becomes the bottleneck on most engines. Coarsen or add retention.");
     }else if(rest.length){
       out.push("• No date column in the filters — partition by "+rest[0].name+" (lowest-risk filtered column), or better, add an ingestion date column and partition on that: date pruning is the most predictable win.");
     }else{
       out.push("• No usable partition column in the filters given — add an ingestion/event date column and partition on that. Partitioning on an unfiltered column buys nothing.");
     }
     var clusterCols=rest.filter(function(f){return !dateF||f.name!==dateF.name;});
     if(dateF&&clusterCols.length)out.push("• Cluster / sort by "+clusterCols.map(function(f){return f.name;}).join(", ")+" inside partitions — secondary filters benefit from clustering without exploding partition counts.");
     var cardCols=filters.filter(function(f){return typeof f.card==="number";});
     if(cardCols.length){
       var combos=cardCols.reduce(function(a,f){return a*f.card;},1);
       out.push("• Cardinality math: "+cardCols.map(function(f){return f.name+"="+f.card.toLocaleString("en-US");}).join(" × ")+" = "+combos.toLocaleString("en-US")+" distinct combinations → ~"+Math.round(rows/combos).toLocaleString("en-US")+" rows / ~"+(estGB/combos*1024).toFixed(1)+" MB per combination. Partitioning on all of them only works if that stays ≥~100 MB; otherwise cluster/sort on the extra columns instead.");
     }
     highCard.forEach(function(f){
       out.push("• Do NOT partition on "+f.name+" — high cardinality"+(typeof f.card==="number"?" (~"+f.card.toLocaleString("en-US")+" distinct)":"")+" means partition counts explode and metadata becomes the bottleneck. Cluster/index it instead.");
     });
     if(engine==="snowflake"){
       var mpEst=Math.max(1,Math.round(estGB*1024/16));
       out.push("• Snowflake: there is no user partitioning — data lands in ~16 MB compressed micro-partitions (~"+mpEst.toLocaleString("en-US")+" of them at this size). CLUSTER BY ("+[dateF?dateF.name:null].concat(clusterCols.map(function(f){return f.name;})).filter(Boolean).slice(0,3).join(", ")+") only pays when filters prune most micro-partitions; check SYSTEM$CLUSTERING_INFORMATION('"+table+"') — average_depth near 1-2 is healthy, >4 means overlap is eating pruning.");
       out.push("• Automatic clustering bills credits in the background — on a merge-heavy table it can cost more than the scans it saves. Cluster the 1-3 columns in most WHERE clauses, in selectivity order, and re-measure depth monthly.");
     }
     if(engine==="iceberg")out.push("• Iceberg: use hidden partitioning (days("+(dateF?dateF.name:"event_date")+")) so queries prune without users filtering on the partition column; partition evolution lets you change granularity later without rewriting old files. Run compaction to keep files 100-500 MB.");
     if(engine==="delta")out.push("• Delta: prefer liquid clustering (CLUSTER BY "+[dateF?dateF.name:null].concat(clusterCols.map(function(f){return f.name;})).filter(Boolean).slice(0,4).join(", ")+") over Hive-style partitioning + ZORDER on new tables — keys can evolve, OPTIMIZE is incremental, and there is no partition-count explosion. Partitioning still wins when retention drops whole date ranges or many engines read the raw layout.");
     if(engine==="bigquery")out.push("• BigQuery: partition by day on "+(dateF?dateF.name:"the date column")+" (4,000-partition cap; set partition_expiration_days for retention) and cluster on up to 4 columns ("+clusterCols.slice(0,4).map(function(f){return f.name;}).join(", ")+", most-filtered first — order matters); require partition filters on big tables to stop accidental full scans.");
     if(engine==="postgres")out.push("• Postgres: declarative RANGE partitioning on "+(dateF?dateF.name:"the date column")+"; every unique index must include the partition key, and plan partition detach/drop for retention instead of DELETE, and automate partition creation (pg_partman) — hundreds of partitions slow planning, thousands break it.");
     if(engine==="spark")out.push("• Spark/Hive layout: partition directories by "+(dateF?dateF.name:"date")+" only — each extra partition column multiplies small files; bucket ("+(highCard.length?"bucket(64, "+highCard[0].name+") for join co-location":"bucket by the join key")+") or sort within partitions for joins, and compact to 128-512 MB files.");
   }
   if(/update|merge|upsert|delete/.test(writes))out.push("• Write pattern includes updates/merges: partitioning still helps pruning, but expect merge cost on touched partitions — keep partitions coarse (monthly) if merges are frequent, and make sure merge keys include the partition column so merges prune.");
   if(/append/.test(writes))out.push("• Append-only writes: partitioning is low-risk. Watch file sizes — target 100-500 MB files (Parquet/Iceberg) or the table fragments into small-file hell.");
   if(writes&&!/update|merge|upsert|delete|append|stream|hourly|daily|batch|load/.test(writes))out.push("• Write pattern '"+p[3]+"' not recognised (append / merge / upsert / streaming) — advice above assumes append-mostly; merges change the granularity answer.");
   out.push("","Rules of thumb, not gospel: validate with your warehouse's query history (bytes scanned per query) before and after.");
   return out.join("\n");
 })(__flex?__flex.native:inp);return __flex?__flex.note+"\n"+__out:__out;}});
