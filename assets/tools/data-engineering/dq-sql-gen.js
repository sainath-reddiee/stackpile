/* Stackpile tool: dq-sql-gen (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("dq-sql-gen",{id:"dq-sql-gen",cat:"Data Engineering",name:"Data Quality SQL Generator",desc:"Generate a runnable SQL data-quality check suite for a table — not-null, uniqueness, non-negative amounts and freshness — as one UNION ALL query that returns failure counts.",
 sample:"order_id\ncustomer_id\nemail\ntotal\ncreated_at",
 extras:'<div class="row"><div><label class="f" for="dqTable">Table</label><input type="text" id="dqTable" value="orders"></div><div><label class="f" for="dqDialect">Dialect</label><select id="dqDialect"><option value="snowflake" selected>Snowflake</option><option value="postgres">Postgres</option><option value="bigquery">BigQuery</option><option value="sqlserver">SQL Server</option><option value="duckdb">DuckDB</option></select></div><div><label class="f" for="dqFreshHours">Freshness (hours)</label><input type="number" id="dqFreshHours" value="26" min="1" step="any"></div></div>',
 run:function(inp){
   function elVal(id){try{var e=(typeof $==="function")?$(id):null;return e?String(e.value==null?"":e.value).trim():"";}catch(err){return "";}}
   var t=elVal("dqTable")||"my_table";
   if(!/^[A-Za-z_][\w]*(\.[A-Za-z_][\w]*){0,2}$/.test(t))throw new Error("Table name '"+t+"' is not a plain (optionally schema-qualified) identifier.");
   var dialect=(elVal("dqDialect")||"snowflake").toLowerCase();
   if(["snowflake","postgres","bigquery","sqlserver","duckdb"].indexOf(dialect)<0)throw new Error("Unknown dialect '"+dialect+"' — pick snowflake, postgres, bigquery, sqlserver or duckdb.");
   var freshRaw=elVal("dqFreshHours");
   var freshH=freshRaw===""?26:Number(freshRaw);
   if(!isFinite(freshH)||freshH<=0)throw new Error("Freshness hours must be a positive number (got '"+freshRaw+"').");
   var freshLit=(Math.round(freshH*100)/100).toString();
   function sqlStr(v){return "'"+String(v).replace(/'/g,"''")+"'";}
   /* Column lines: plain name (heuristics), or tagged:
        status; values=paid,pending,refunded
        total; range=0..100000        email; regex=^[^@]+@[^@]+$
        customer_id; unique           note; nullable   created_at; fresh
      Tags: unique/id, amount/nonneg, date/fresh, nullable, notnull. */
   var lines=String(inp==null?"":inp).split(/\r?\n/).map(function(c){return c.trim();}).filter(Boolean);
   if(!lines.length)throw new Error("Add one column per line, e.g. order_id — optionally tagged: status; values=paid,pending");
   var seen={},cols=[];
   lines.forEach(function(line){
     var semi=line.indexOf(";");
     var name=(semi<0?line:line.slice(0,semi)).trim();
     var tagStr=semi<0?"":line.slice(semi+1).trim();
     if(!/^[A-Za-z_][\w]*$/.test(name))throw new Error("Column '"+name+"' is not a plain identifier — one real column name per line, tags after ';'.");
     var key=name.toLowerCase();
     if(seen[key])throw new Error("Column '"+name+"' is listed twice (case-insensitive) — keep one line per column.");
     seen[key]=1;
     var col={name:name,tags:{},values:null,range:null,regex:null};
     if(tagStr){
       /* values=/regex= swallow the rest of the line (commas are data there) */
       var rest=tagStr;
       var vm=rest.match(/(?:^|,)\s*values\s*=\s*(.+)$/i);
       var rm=rest.match(/(?:^|,)\s*regex\s*=\s*(.+)$/i);
       if(vm&&rm)throw new Error("Column '"+name+"': use values= or regex= on separate lines/tags, not both at once.");
       if(vm){col.values=vm[1].split(",").map(function(v){return v.trim();});rest=rest.slice(0,vm.index);}
       if(rm){col.regex=rm[1].trim();rest=rest.slice(0,rm.index);}
       rest.split(",").map(function(x){return x.trim().toLowerCase();}).filter(Boolean).forEach(function(tag){
         var gm=tag.match(/^range\s*=\s*(-?[\d.]+)\s*\.\.\s*(-?[\d.]+)$/);
         if(gm){
           var lo=Number(gm[1]),hi=Number(gm[2]);
           if(!isFinite(lo)||!isFinite(hi))throw new Error("Column '"+name+"': range bounds must be numbers, e.g. range=0..100000.");
           if(lo>hi)throw new Error("Column '"+name+"': range "+lo+".."+hi+" is inverted (min > max).");
           col.range=[lo,hi];return;
         }
         if(["unique","id","amount","nonneg","non-negative","date","fresh","freshness","nullable","notnull","not-null"].indexOf(tag)<0)
           throw new Error("Column '"+name+"': unknown tag '"+tag+"' — tags: unique, amount, fresh, nullable, notnull, values=a,b, range=0..100, regex=pattern.");
         col.tags[tag]=1;
       });
       if(col.values){
         if(col.values.some(function(v){return v==="";}))throw new Error("Column '"+name+"': values= has an empty entry — list every accepted value.");
         var vSeen={},dedup=[];
         col.values.forEach(function(v){if(!vSeen[v]){vSeen[v]=1;dedup.push(v);}});
         col.values=dedup;
       }
       if(col.regex!=null){
         if(!col.regex)throw new Error("Column '"+name+"': regex= is empty.");
         try{new RegExp(col.regex);}catch(e){throw new Error("Column '"+name+"': regex '"+col.regex+"' does not compile — "+e.message);}
       }
       if(col.tags.nullable&&(col.tags.notnull||col.tags["not-null"]))
         throw new Error("Column '"+name+"': nullable and notnull contradict each other — pick one.");
     }
     cols.push(col);
   });
   var tableBase=t.split(".").pop().toLowerCase();
   var singular=tableBase.replace(/ies$/,"y").replace(/s$/,"");
   function freshnessExpr(col){
     if(dialect==="postgres"||dialect==="duckdb")return "MAX("+col+") < now() - interval '"+freshLit+" hours'";
     if(dialect==="bigquery")return "MAX("+col+") < TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL "+Math.round(freshH)+" HOUR)";
     return "MAX("+col+") < DATEADD(hour, -"+freshLit+", CURRENT_TIMESTAMP())"; /* snowflake, sqlserver */
   }
   function regexExpr(col,pat){
     if(dialect==="postgres"||dialect==="duckdb")return col+" !~ "+sqlStr(pat);
     if(dialect==="bigquery")return "NOT REGEXP_CONTAINS(CAST("+col+" AS STRING), "+sqlStr(pat)+")";
     if(dialect==="sqlserver")throw new Error("SQL Server has no native regex — use values= or range= for '"+col+"', or pick another dialect.");
     return "NOT REGEXP_LIKE(CAST("+col+" AS VARCHAR), "+sqlStr(pat)+")"; /* snowflake */
   }
   var checks=[];
   cols.forEach(function(c){
     var col=c.name,low=col.toLowerCase(),tags=c.tags;
     var hasTags=Object.keys(tags).length||c.values||c.range||c.regex;
     if(!tags.nullable)checks.push({n:"not_null_"+low,s:"SELECT COUNT(*) FROM "+t+" WHERE "+col+" IS NULL"});
     /* Uniqueness is NOT guessed from any _id suffix (candidate_id, customer_id
        on orders are not unique): only id / <table>_id, or an explicit tag. */
     var unique=tags.unique||tags.id||(!hasTags&&(low==="id"||low===singular+"_id"||low===tableBase+"_id"));
     if(unique)checks.push({n:"unique_"+low,s:"SELECT COUNT(*) FROM (SELECT "+col+" FROM "+t+" WHERE "+col+" IS NOT NULL GROUP BY "+col+" HAVING COUNT(*) > 1) d"});
     var amount=tags.amount||tags.nonneg||tags["non-negative"]||(!hasTags&&/(^|_)(total|amount|price|cost|revenue|balance|qty|quantity)(_|$)/.test(low));
     if(amount&&!c.range)checks.push({n:"non_negative_"+low,s:"SELECT COUNT(*) FROM "+t+" WHERE "+col+" < 0"});
     if(c.range)checks.push({n:"range_"+low,s:"SELECT COUNT(*) FROM "+t+" WHERE "+col+" < "+c.range[0]+" OR "+col+" > "+c.range[1]});
     if(c.values)checks.push({n:"accepted_values_"+low,s:"SELECT COUNT(*) FROM "+t+" WHERE "+col+" IS NOT NULL AND CAST("+col+" AS "+(dialect==="bigquery"?"STRING":"VARCHAR")+") NOT IN ("+c.values.map(sqlStr).join(", ")+")"});
     if(c.regex)checks.push({n:"regex_"+low,s:"SELECT COUNT(*) FROM "+t+" WHERE "+col+" IS NOT NULL AND ("+regexExpr(col,c.regex)+")"});
     var fresh=tags.date||tags.fresh||tags.freshness||(!hasTags&&/(^|_)(created_at|updated_at|loaded_at|event_ts|placed_on|event_date)(_|$)|(_at|_ts|_date|_on)$/.test(low));
     if(fresh)checks.push({n:"freshness_"+low,s:"SELECT CASE WHEN MAX("+col+") IS NULL OR "+freshnessExpr(col)+" THEN 1 ELSE 0 END FROM "+t});
   });
   if(!checks.length)throw new Error("No checks generated — every column is tagged nullable with no other rule. Add unique/amount/fresh/values=/range=.");
   var out=["-- Data-quality checks for "+t+" ("+dialect+") — every row returns a failure count; 0 = pass",
            "-- Tag columns to control checks: status; values=paid,pending · total; range=0..100000 · customer_id; unique · note; nullable",
            "WITH checks AS ("];
   out.push(checks.map(function(c,i){return "  SELECT "+sqlStr(c.n)+" AS check_name, ("+c.s+") AS failures"+(i<checks.length-1?" UNION ALL":"");}).join("\n"));
   out.push(")","SELECT check_name, failures,","  CASE WHEN failures = 0 THEN 'PASS' ELSE 'FAIL' END AS status","FROM checks","ORDER BY failures DESC;","","-- Freshness threshold: "+freshLit+" hours ("+dialect+" syntax). Untagged *_id columns are not assumed unique — tag '; unique' where the grain really is that column.","-- Wire this into Soda / dbt tests / Great Expectations for scheduling and alerting; this SQL is the portable core every framework ends up running.");
   return out.join("\n");
 }});
