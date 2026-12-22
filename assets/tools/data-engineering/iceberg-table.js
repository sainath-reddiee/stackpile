/* Stackpile tool: iceberg-table (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("iceberg-table",{id:"iceberg-table",cat:"Data Engineering",name:"Iceberg / Lakehouse DDL",desc:"Generate an Apache Iceberg CREATE TABLE with partitioning in Spark SQL syntax (USING iceberg, days() transform) — from “table: col type, …”. Snowflake managed Iceberg tables use different DDL (CATALOG / EXTERNAL_VOLUME), so treat this output as Spark.",
 sample:"gold_orders: order_id bigint, customer_id bigint, total decimal(10,2), placed_on date",
 extras:'<div class="row"><div><label class="f" for="iceCatalog">Catalog.namespace (if table unqualified)</label><input type="text" id="iceCatalog" value="lake.analytics"></div><div><label class="f" for="icePart">Partition transform</label><select id="icePart"><option value="auto">Auto: days() on first date/timestamp</option><option value="days">days(col)</option><option value="months">months(col)</option><option value="years">years(col)</option><option value="hours">hours(col)</option><option value="identity">identity (col)</option><option value="bucket">bucket(16, col)</option><option value="truncate">truncate(10, col)</option><option value="none">No partitioning</option></select></div><div><label class="f" for="icePartCol">Partition column (optional)</label><input type="text" id="icePartCol" placeholder="first date column"></div></div>',
 run:function(inp){
   var m=String(inp||"").trim().match(/^([^:]+):\s*(.+)$/s); if(!m)throw new Error("Use: table_name: col1 type, col2 type");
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
   var BASE={boolean:1,byte:1,tinyint:1,short:1,smallint:1,int:1,integer:1,long:1,bigint:1,float:1,double:1,string:1,binary:1,date:1,timestamp:1,timestamptz:1};
   function parseType(s,whole){
     s=s.trim();var low=s.toLowerCase();
     if(BASE[low])return low==="integer"?"int":low==="tinyint"?"byte":low==="smallint"?"short":low;
     var mm;
     if((mm=low.match(/^decimal\((\d+)\s*,\s*(\d+)\)$/))){var p=+mm[1],sc=+mm[2];
       if(p<1||p>38||sc>p)throw new Error("decimal("+p+","+sc+") in '"+whole+"' is invalid — precision 1-38 and scale must not exceed precision.");
       return "decimal("+p+","+sc+")";}
     if((mm=low.match(/^(varchar|char)\((\d+)\)$/))){if(+mm[2]<1)throw new Error(mm[1]+" length in '"+whole+"' must be positive.");return mm[1]+"("+mm[2]+")";}
     if((mm=s.match(/^array\s*<(.+)>$/is)))return "array<"+parseType(mm[1],whole)+">";
     if((mm=s.match(/^map\s*<(.+)>$/is))){var kv=splitTop(mm[1]);
       if(kv.length!==2)throw new Error("map type in '"+whole+"' needs exactly map<key_type, value_type>.");
       return "map<"+parseType(kv[0],whole)+", "+parseType(kv[1],whole)+">";}
     if((mm=s.match(/^struct\s*<(.+)>$/is))){var fs=splitTop(mm[1]),seen={};
       return "struct<"+fs.map(function(f){var fm=f.trim().match(/^([A-Za-z_][\w]*)\s*:\s*(.+)$/s);
         if(!fm)throw new Error("Struct field '"+f.trim()+"' in '"+whole+"' should be name:type, e.g. struct<city:string, pin:string>.");
         if(seen[fm[1].toLowerCase()])throw new Error("Duplicate struct field '"+fm[1]+"' in '"+whole+"'.");
         seen[fm[1].toLowerCase()]=1;
         return fm[1]+": "+parseType(fm[2],whole);}).join(", ")+">";}
     throw new Error("Type '"+s+"' in '"+whole+"' is not an Iceberg type I recognise — use boolean/byte/short/int/long/float/double/decimal(p,s)/string/binary/date/timestamp, or nested array<…>, map<k,v>, struct<name:type,…>.");
   }
   function splitTop(s){var out=[],d=0,c="";for(var j=0;j<s.length;j++){var ch=s[j];
     if(ch==="("||ch==="<")d++;else if(ch===")"||ch===">")d--;
     if(ch===","&&d===0){out.push(c);c="";}else c+=ch;}
     if(c.trim())out.push(c);return out;}
   var parsed=[],seenCol={};
   cols.forEach(function(c){
     var cm=c.match(/^([A-Za-z_][\w]*)\s+(.+)$/s);
     if(!cm)throw new Error("Column '"+c+"' should be: col_name type (e.g. total decimal(10,2), payload struct<a:int,b:string>).");
     var name=cm[1],rest=cm[2].trim(),suffix="";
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
   var part="";
   if(mode!=="none"){
     var col=null;
     if(partCol){validIdent(partCol,"Partition column");
       col=parsed.filter(function(x){return x.name.toLowerCase()===partCol.toLowerCase();})[0];
       if(!col)throw new Error("Partition column '"+partCol+"' is not one of the columns ("+parsed.map(function(x){return x.name;}).join(", ")+").");}
     else col=parsed.filter(function(x){return x.type==="date"||x.type==="timestamp"||x.type==="timestamptz";})[0]||null;
     if(mode==="auto"&&!col){/* no date column: unpartitioned, stated below */}
     else{
       if(!col)throw new Error("Transform "+mode+"() needs a partition column — name one, or add a date/timestamp column.");
       var temporal=col.type==="date"||col.type==="timestamp"||col.type==="timestamptz";
       if((mode==="days"||mode==="months"||mode==="years"||mode==="hours")&&!temporal)
         throw new Error(mode+"() only applies to date/timestamp columns — '"+col.name+"' is "+col.type+". Use bucket/truncate/identity for it.");
       if(mode==="hours"&&col.type==="date")throw new Error("hours() needs a timestamp column — '"+col.name+"' is a date; use days().");
       var fn=mode==="auto"?"days":mode;
       part=fn==="identity"?qi(col.name):fn==="bucket"?"bucket(16, "+qi(col.name)+")":fn==="truncate"?"truncate(10, "+qi(col.name)+")":fn+"("+qi(col.name)+")";
     }
   }
   var lines=["CREATE TABLE "+tparts.map(qi).join(".")+" (",
     parsed.map(function(x){return "    "+qi(x.name)+" "+x.type+x.suffix;}).join(",\n"),
     ") USING iceberg"];
   if(part)lines.push("PARTITIONED BY ("+part+")");
   else lines.push("-- No partition spec: add PARTITIONED BY (days(<date_col>)) or bucket(16, <key>) before this table grows — retrofitting partitioning later means a rewrite.");
   lines.push("TBLPROPERTIES ('format-version' = '2', 'write.parquet.compression-codec' = 'zstd');");
   return lines.join("\n");
 }});
