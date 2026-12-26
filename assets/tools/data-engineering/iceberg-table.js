/* Stackpile tool: iceberg-table (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("iceberg-table",{id:"iceberg-table",cat:"Data Engineering",name:"Iceberg / Lakehouse DDL",desc:"Generate an Apache Iceberg CREATE TABLE with partitioning in Spark SQL syntax (USING iceberg, days() transform) — from “table: col type, …”. Snowflake managed Iceberg tables use different DDL (CATALOG / EXTERNAL_VOLUME), so treat this output as Spark.",
 sample:"gold_orders: order_id bigint, customer_id bigint, total decimal(10,2), placed_on date",
 extras:'<div class="row"><div><label class="f" for="iceCatalog">Catalog.namespace (if table unqualified)</label><input type="text" id="iceCatalog" value="lake.analytics"></div><div><label class="f" for="icePart">Partition transform</label><select id="icePart"><option value="auto">Auto: days() on first date/timestamp</option><option value="days">days(col)</option><option value="months">months(col)</option><option value="years">years(col)</option><option value="hours">hours(col)</option><option value="identity">identity (col)</option><option value="bucket">bucket(16, col)</option><option value="truncate">truncate(10, col)</option><option value="none">No partitioning</option></select></div><div><label class="f" for="icePartCol">Partition column / spec (optional)</label><input type="text" id="icePartCol" placeholder="placed_on or days(placed_on), bucket(32, customer_id)"></div></div><div class="row"><div><label class="f" for="iceFormat">Format version</label><select id="iceFormat"><option value="2" selected>v2 (row-level deletes)</option><option value="3">v3 (deletion vectors, row lineage)</option><option value="1">v1 (append-only legacy)</option></select></div><div><label class="f" for="iceSort">Sort order columns (optional)</label><input type="text" id="iceSort" placeholder="customer_id, placed_on"></div><div><label class="f" for="iceWriteMode">Write mode</label><select id="iceWriteMode"><option value="append" selected>Append-mostly</option><option value="merge">Merge / upsert heavy</option><option value="stream">Streaming ingest</option></select></div></div>',
 run:function(inp){
   var __raw=String(inp||"").trim(),__note="";
   var __ddl=__raw.match(/^create\s+table\s+(?:if\s+not\s+exists\s+)?([`"\w.]+)\s*\(/i);
   if(__ddl){var __st=__raw.indexOf("(",__ddl[0].length-1),__d=0,__en=-1;
     for(var __i=__st;__i<__raw.length;__i++){if(__raw[__i]==="(")__d++;else if(__raw[__i]===")"){__d--;if(!__d){__en=__i;break;}}}
     if(__en<0)throw new Error("Detected: CREATE TABLE DDL with unbalanced parentheses — paste the full statement, e.g. CREATE TABLE lake.analytics.orders (order_id BIGINT, placed_on DATE)");
     var __parts=[],__dd=0,__cur="";__raw.slice(__st+1,__en).split("").forEach(function(ch){if(ch==="("||ch==="<")__dd++;else if(ch===")"||ch===">")__dd--;if(ch===","&&__dd===0){__parts.push(__cur);__cur="";}else __cur+=ch;});if(__cur.trim())__parts.push(__cur);
     var __body=__parts.map(function(x){return x.trim();})
       .filter(function(x){return x&&!/^(primary\s+key|foreign\s+key|constraint|unique|check|key|index)\b/i.test(x);})
       .map(function(x){return x.replace(/\s+primary\s+key\b/i,"").replace(/[`"]/g,"");}).join(", ");
     __raw=__ddl[1].replace(/[`"]/g,"")+": "+__body;
     __note="-- Detected: CREATE TABLE DDL; converted to Iceberg DDL (constraints/indexes dropped — Iceberg has no PK/FK enforcement).\n";}
   else if(__raw&&__raw.indexOf(":")<0&&/^[A-Za-z_][\w]*(?:\s*,\s*[A-Za-z_][\w]*)+(\n|$)/.test(__raw)){
     var __hdr=__raw.split(/\n/)[0].split(",").map(function(x){return x.trim();});
     var __inf=__hdr.map(function(c){var l=c.toLowerCase();
       var t=/(^id$|_id$)/.test(l)?"bigint":/(_at$|timestamp|_ts$)/.test(l)?"timestamp":/(_on$|_date$|^date$)/.test(l)?"date":/(amount|total|price|cost|revenue)/.test(l)?"decimal(18,2)":/(qty|quantity|count|age|year|month|day)$/.test(l)?"int":"string";
       return c+" "+t;});
     throw new Error("Detected: CSV header ("+__hdr.join(", ")+") — a header carries no table name or types. Inferred guess, verify every type, then run: orders: "+__inf.join(", "));}
   else if(__raw&&__raw.indexOf(":")<0&&/\n/.test(__raw)&&__raw.split(/\n/).every(function(l){return !l.trim()||/^[A-Za-z_][\w]*\s+\S+/.test(l.trim());})){
     throw new Error("Detected: column/type list with no table name. Add one and run: orders: "+__raw.split(/\n/).map(function(x){return x.trim();}).filter(Boolean).join(", "));}
   var m=__raw.match(/^([^:]+):\s*(.+)$/s); if(!m)throw new Error("Use: table_name: col1 type, col2 type — or paste CREATE TABLE catalog.db.orders (order_id BIGINT, placed_on DATE)");
   var IDENT=/^[A-Za-z_][\w]*$/, RESERVED=/^(select|from|where|table|order|group|user|check|primary|key|index|values|column|partition|using)$/i;
   function qi(n){return IDENT.test(n)&&!RESERVED.test(n)?n:"`"+n.replace(/`/g,"``")+"`";}
   function validIdent(n,what){if(!IDENT.test(n))throw new Error(what+" '"+n+"' is not a plain identifier — letters, digits and underscores, starting with a letter or underscore.");return n;}
   // Table: bare, db.table or catalog.db.table; bare gets the catalog.namespace extra.
   var tparts=m[1].trim().split(".").map(function(x){return x.trim();});
   if(tparts.length>3||tparts.some(function(x){return !x;}))throw new Error("Table '"+m[1].trim()+"' should be table, db.table or catalog.db.table.");
   tparts.forEach(function(x){validIdent(x,"Table name part");});
   if(tparts.length===1){
     var cat=(($("iceCatalog")&&$("iceCatalog").value)||"lake.analytics").trim();
     if(cat){var cp=cat.split(".").map(function(x){return x.trim();});
       if(cp.length>2||cp.some(function(x){return !x;}))throw new Error("Catalog.namespace '"+cat+"' should be catalog or catalog.namespace.");
       cp.forEach(function(x){validIdent(x,"Catalog/namespace part");});
       tparts=cp.concat(tparts);}
   }
   // Split columns on top-level commas only: (), <> and '' all nest.
   var cols=[],depth=0,cur="",inQ=false,body=m[2];
   for(var i=0;i<body.length;i++){var ch=body[i];
     if(inQ){cur+=ch;if(ch==="'"){if(body[i+1]==="'"){cur+="'";i++;}else inQ=false;}continue;}
     if(ch==="'"){inQ=true;cur+=ch;continue;}
     if(ch==="("||ch==="<")depth++;
     else if(ch===")"||ch===">"){depth--;if(depth<0)throw new Error("Unbalanced '"+ch+"' in the column list — check nested types like struct<a:int,b:string>.");}
     if(ch===","&&depth===0){cols.push(cur.trim());cur="";}else cur+=ch;}
   if(inQ)throw new Error("Unterminated ' quote in the column list.");
   if(depth!==0)throw new Error("Unbalanced brackets in the column list — a nested type like struct<a:int,b:string> or decimal(10,2) is missing its closing bracket.");
   if(cur.trim())cols.push(cur.trim());
   if(!cols.length||cols.some(function(c){return !c;}))throw new Error("List at least one column as: col_name type (e.g. order_id bigint).");
   // Recursive Iceberg/Spark type validation; returns the normalised type.
   var BASE={boolean:1,byte:1,tinyint:1,short:1,smallint:1,int:1,integer:1,long:1,bigint:1,float:1,double:1,string:1,binary:1,date:1,timestamp:1,timestamptz:1,uuid:1,time:1,bool:1,bytea:1,timestamp_ntz:1,numeric:1,text:1};
   function parseType(s,whole){
     s=s.trim();var low=s.toLowerCase();
     if(low==="double precision")return "double";
     if(low==="timestamp with time zone"||low==="timestamp without time zone")return low.indexOf("with time")>=0&&low.indexOf("without")<0?"timestamptz":"timestamp";
     if(BASE[low])return low==="integer"?"int":low==="tinyint"?"byte":low==="smallint"?"short":low==="bool"?"boolean":low==="bytea"?"binary":low==="timestamp_ntz"?"timestamp":low==="text"?"string":low==="numeric"?"decimal(38,18)":low;
     var mm;
     if((mm=low.match(/^(?:decimal|numeric)\((\d+)(?:\s*,\s*(\d+))?\)$/))){mm[2]=mm[2]||"0";var p=+mm[1],sc=+mm[2];
       if(p<1||p>38||sc>p)throw new Error("decimal("+p+","+sc+") in '"+whole+"' is invalid — precision 1-38 and scale must not exceed precision.");
       return "decimal("+p+","+sc+")";}
     if((mm=low.match(/^(varchar|char)\((\d+)\)$/))){if(+mm[2]>1048576)throw new Error(mm[1]+"("+mm[2]+") in '"+whole+"' exceeds any sane length — Iceberg string has no length; use string.");if(+mm[2]<1)throw new Error(mm[1]+" length in '"+whole+"' must be positive.");return mm[1]+"("+mm[2]+")";}
     if((mm=s.match(/^array\s*<(.+)>$/is)))return "array<"+parseType(mm[1],whole)+">";
     if((mm=s.match(/^map\s*<(.+)>$/is))){var kv=splitTop(mm[1]);
       if(kv.length!==2)throw new Error("map type in '"+whole+"' needs exactly map<key_type, value_type>.");
       var __kt=parseType(kv[0],whole);
       if(/^(array|map|struct)</.test(__kt))throw new Error("map key type '"+kv[0].trim()+"' in '"+whole+"' must be a primitive Iceberg type — nested keys are not hashable/comparable in Iceberg.");
       return "map<"+__kt+", "+parseType(kv[1],whole)+">";}
     if((mm=s.match(/^struct\s*<(.+)>$/is))){var fs=splitTop(mm[1]),seen={};
       return "struct<"+fs.map(function(f){var fm=f.trim().match(/^([A-Za-z_][\w]*)\s*:\s*(.+)$/s);
         if(!fm)throw new Error("Struct field '"+f.trim()+"' in '"+whole+"' should be name:type, e.g. struct<city:string, pin:string>.");
         if(seen[fm[1].toLowerCase()])throw new Error("Duplicate struct field '"+fm[1]+"' in '"+whole+"'.");
         seen[fm[1].toLowerCase()]=1;
         return fm[1]+": "+parseType(fm[2],whole);}).join(", ")+">";}
     throw new Error("Type '"+s+"' in '"+whole+"' is not an Iceberg type I recognise — use boolean/byte/short/int/long/float/double/decimal(p,s)/string/binary/date/timestamp/uuid/time, or nested array<…>, map<k,v>, struct<name:type,…>.");
   }
   function splitTop(s){var out=[],d=0,c="";for(var j=0;j<s.length;j++){var ch=s[j];
     if(ch==="("||ch==="<")d++;else if(ch===")"||ch===">")d--;
     if(ch===","&&d===0){out.push(c);c="";}else c+=ch;}
     if(c.trim())out.push(c);return out;}
   var parsed=[],seenCol={};
   cols.forEach(function(c){
     var cm=c.match(/^[`"]?([A-Za-z_][\w]*)[`"]?\s+(.+)$/s);
     if(!cm)throw new Error("Column '"+c+"' should be: col_name type (e.g. total decimal(10,2), payload struct<a:int,b:string>).");
     var name=cm[1],rest=cm[2].trim(),suffix="";
     rest=rest.replace(/\s+primary\s+key\b/i,"");
     var sm=rest.match(/^(.+?)\s+(not\s+null)(\s+comment\s+'(?:[^']|'')*')?$/is)||rest.match(/^(.+?)\s+(comment\s+'(?:[^']|'')*')$/is);
     if(sm){rest=sm[1].trim();suffix=" "+sm.slice(2).filter(Boolean).join(" ").replace(/\s+/g," ");}
     if(seenCol[name.toLowerCase()])throw new Error("Duplicate column '"+name+"' — Iceberg column names are case-insensitive, so this DDL would fail.");
     seenCol[name.toLowerCase()]=1;
     parsed.push({name:name,type:parseType(rest,c),suffix:suffix});
   });
   // Partitioning: explicit transform/column, else days() on first date/timestamp.
   var mode=(($("icePart")&&$("icePart").value)||"auto").toLowerCase();
   var partCol=(($("icePartCol")&&$("icePartCol").value)||"").trim();
   if(["auto","days","months","years","hours","identity","bucket","truncate","none"].indexOf(mode)<0)
     throw new Error("Unknown partition transform '"+mode+"' — choose auto, days, months, years, hours, identity, bucket, truncate or none.");
   function findCol(n){return parsed.filter(function(x){return x.name.toLowerCase()===n.toLowerCase();})[0]||null;}
   function transform(fn,col,n){
     var temporal=col.type==="date"||col.type==="timestamp"||col.type==="timestamptz";
     if((fn==="days"||fn==="months"||fn==="years"||fn==="hours")&&!temporal)
       throw new Error(fn+"() only applies to date/timestamp columns — '"+col.name+"' is "+col.type+". Use bucket/truncate/identity for it.");
     if(fn==="hours"&&col.type==="date")throw new Error("hours() needs a timestamp column — '"+col.name+"' is a date; use days().");
     if(fn==="bucket"||fn==="truncate"){
       if(!Number.isInteger(n)||n<1||n>100000)throw new Error(fn+" width/buckets must be a whole number 1–100000 — got "+n+".");
       if(fn==="truncate"&&!(col.type==="string"||col.type==="binary"||/^(byte|short|int|long|bigint|decimal)/.test(col.type)))
         throw new Error("truncate() applies to string/binary/integer/decimal columns — '"+col.name+"' is "+col.type+".");
       return fn+"("+n+", "+qi(col.name)+")";
     }
     return fn==="identity"?qi(col.name):fn+"("+qi(col.name)+")";
   }
   var part="";
   if(mode!=="none"&&partCol&&/[(),]/.test(partCol)){
     // Full spec: days(placed_on), bucket(32, customer_id), region
     var specs=splitTop(partCol).map(function(x){return x.trim();}).filter(Boolean);
     if(specs.length>4)throw new Error("Partition spec has "+specs.length+" fields — past ~4, partition count multiplies faster than pruning helps. Keep the 2–3 columns queries actually filter by.");
     var seenSpec={};
     part=specs.map(function(sp){
       var mm=sp.match(/^(days|months|years|hours|identity)\(\s*([A-Za-z_][\w]*)\s*\)$/i)
             ||sp.match(/^(bucket|truncate)\(\s*(\d+)\s*,\s*([A-Za-z_][\w]*)\s*\)$/i);
       var fn,colName,n=null;
       if(mm&&mm.length===3){fn=mm[1].toLowerCase();colName=mm[2];}
       else if(mm){fn=mm[1].toLowerCase();n=parseInt(mm[2],10);colName=mm[3];}
       else if(/^[A-Za-z_][\w]*$/.test(sp)){fn="identity";colName=sp;}
       else throw new Error("Partition field '"+sp+"' is not understood — use days(col), months(col), hours(col), bucket(32, col), truncate(10, col) or a bare column for identity.");
       var col=findCol(colName);
       if(!col)throw new Error("Partition column '"+colName+"' is not one of the columns ("+parsed.map(function(x){return x.name;}).join(", ")+").");
       var rendered=transform(fn,col,n);
       if(seenSpec[rendered])throw new Error("Partition field '"+sp+"' is listed twice.");
       seenSpec[rendered]=1;
       return rendered;
     }).join(", ");
   }else if(mode!=="none"){
     var col=null;
     if(partCol){validIdent(partCol,"Partition column");
       col=findCol(partCol);
       if(!col)throw new Error("Partition column '"+partCol+"' is not one of the columns ("+parsed.map(function(x){return x.name;}).join(", ")+").");}
     else col=parsed.filter(function(x){return x.type==="date"||x.type==="timestamp"||x.type==="timestamptz";})[0]||null;
     if(mode==="auto"&&!col){/* no date column: unpartitioned, stated below */}
     else{
       if(!col)throw new Error("Transform "+mode+"() needs a partition column — name one, or add a date/timestamp column.");
       part=transform(mode==="auto"?"days":mode,col,mode==="bucket"?16:mode==="truncate"?10:null);
     }
   }
   var fmt=(($("iceFormat")&&$("iceFormat").value)||"2").trim();
   if(["1","2","3"].indexOf(fmt)<0)throw new Error("Format version must be 1, 2 or 3 — got '"+fmt+"'.");
   var writeMode=(($("iceWriteMode")&&$("iceWriteMode").value)||"append").trim().toLowerCase();
   if(["append","merge","stream"].indexOf(writeMode)<0)throw new Error("Write mode must be append, merge or stream — got '"+writeMode+"'.");
   if(fmt==="1"&&writeMode==="merge")throw new Error("Format v1 has no row-level deletes — merge/upsert needs format-version 2 (or 3).");
   var sortRaw=(($("iceSort")&&$("iceSort").value)||"").trim(),sortCols=[];
   if(sortRaw){
     sortCols=sortRaw.split(",").map(function(x){return x.trim();}).filter(Boolean);
     var seenSort={};
     sortCols=sortCols.map(function(n){validIdent(n,"Sort column");
       var c=findCol(n); if(!c)throw new Error("Sort column '"+n+"' is not one of the columns.");
       if(seenSort[c.name.toLowerCase()])throw new Error("Sort column '"+n+"' listed twice.");
       seenSort[c.name.toLowerCase()]=1; return c.name;});
     if(sortCols.length>4)throw new Error("Sort order on "+sortCols.length+" columns dilutes clustering — keep ≤4, most-filtered first.");
   }
   var props=["'format-version' = '"+fmt+"'","'write.parquet.compression-codec' = 'zstd'","'write.target-file-size-bytes' = '536870912'"];
   if(writeMode==="merge")props.push("'write.delete.mode' = 'merge-on-read'","'write.update.mode' = 'merge-on-read'","'write.merge.mode' = 'merge-on-read'");
   if(writeMode==="stream")props.push("'write.distribution-mode' = 'hash'","'commit.retry.num-retries' = '10'");
   props.push("'history.expire.max-snapshot-age-ms' = '604800000'","'history.expire.min-snapshots-to-keep' = '10'","'write.metadata.delete-after-commit.enabled' = 'true'","'write.metadata.previous-versions-max' = '20'");
   var lines=["CREATE TABLE "+tparts.map(qi).join(".")+" (",
     parsed.map(function(x){return "    "+qi(x.name)+" "+x.type+x.suffix;}).join(",\n"),
     ") USING iceberg"];
   if(part)lines.push("PARTITIONED BY ("+part+")");
   else lines.push("-- No partition spec: add PARTITIONED BY (days(<date_col>)) or bucket(16, <key>) before this table grows — retrofitting partitioning later means a rewrite (partition evolution exists, but old files keep the old spec).");
   lines.push("TBLPROPERTIES ("+props.join(", ")+");");
   if(sortCols.length)lines.push("","-- Sort order (clustering inside partitions; compaction honours it with strategy => 'sort'):",
     "ALTER TABLE "+tparts.map(qi).join(".")+" WRITE ORDERED BY "+sortCols.map(qi).join(", ")+";");
   if(fmt==="3")lines.push("-- Format v3: deletion vectors + row lineage; verify every engine that reads this table supports v3 before committing — older readers fail loudly, not gracefully.");
   if(fmt==="1")lines.push("-- Format v1: append-only legacy. No row-level deletes; plan the v2 upgrade before the first MERGE lands.");
   lines.push("-- Target file size 512 MB via write.target-file-size-bytes; maintenance (rewrite_data_files/expire_snapshots) keeps it there — see the Iceberg maintenance tool.");
   return __note+lines.join("\n");
 }});
