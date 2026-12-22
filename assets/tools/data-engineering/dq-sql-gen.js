/* Stackpile tool: dq-sql-gen (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("dq-sql-gen",{id:"dq-sql-gen",cat:"Data Engineering",name:"Data Quality SQL Generator",desc:"Generate a runnable SQL data-quality check suite for a table — not-null, uniqueness, non-negative amounts and freshness — as one UNION ALL query that returns failure counts.",
 sample:"order_id\ncustomer_id\nemail\ntotal\ncreated_at",
 extras:'<div class="row"><div><label class="f" for="dqTable">Table</label><input type="text" id="dqTable" value="orders"></div><div><label class="f" for="dqDialect">Dialect</label><select id="dqDialect"><option value="snowflake" selected>Snowflake</option><option value="postgres">Postgres</option><option value="bigquery">BigQuery</option><option value="sqlserver">SQL Server</option><option value="duckdb">DuckDB</option></select></div><div><label class="f" for="dqFreshHours">Freshness (hours)</label><input type="number" id="dqFreshHours" value="26" min="1" step="any"></div><div><label class="f" for="dqMinRows">Min rows (0 = off)</label><input type="number" id="dqMinRows" value="1" min="0" step="1"></div><div><label class="f" for="dqMaxRows">Max rows (blank = none)</label><input type="number" id="dqMaxRows" value="" min="0" step="1"></div></div><p class="hint">One column per line, tags after <code>;</code> separated by commas: <code>unique</code> <code>notnull</code> <code>nullable</code> <code>amount</code> <code>range=0..100</code> <code>values=a|b|c</code> (or legacy <code>values=a,b,c</code> last) <code>regex=pattern</code> (last) <code>references=other_table.column</code> <code>fresh</code>/<code>fresh&lt;=12h</code> <code>gte=other_col</code> <code>lte=other_col</code> <code>eq=other_col</code> <code>unique_with=other_col</code> <code>severity=warn|fail</code> <code>threshold=N</code> (1..N failures = WARN, above = FAIL unless severity=warn). Untagged columns keep the heuristics (table key unique, amount non-negative, *_at fresh, everything not-null). Consistency targets must be listed as columns too.</p>',
 run:function(inp){
   function elVal(id){try{var e=(typeof $==="function")?$(id):null;return e?String(e.value==null?"":e.value).trim():"";}catch(err){return "";}}
   var t=elVal("dqTable")||"my_table";
   if(!/^[A-Za-z_][\w]*(\.[A-Za-z_][\w]*){0,2}$/.test(t))throw new Error("Table name '"+t+"' is not a plain (optionally schema-qualified) identifier.");
   var dialect=(elVal("dqDialect")||"snowflake").toLowerCase();
   if(["snowflake","postgres","bigquery","sqlserver","duckdb"].indexOf(dialect)<0)throw new Error("Unknown dialect '"+dialect+"' — pick snowflake, postgres, bigquery, sqlserver or duckdb.");
   var freshRaw=elVal("dqFreshHours");
   var freshH=freshRaw===""?26:Number(freshRaw);
   if(!isFinite(freshH)||freshH<=0)throw new Error("Freshness hours must be a positive number (got '"+freshRaw+"').");
   var minRaw=elVal("dqMinRows"),maxRaw=elVal("dqMaxRows");
   var minRows=minRaw===""?1:Number(minRaw),maxRows=maxRaw===""?null:Number(maxRaw);
   if(!isFinite(minRows)||minRows<0||Math.floor(minRows)!==minRows)throw new Error("Min rows must be a whole number >= 0 (got '"+minRaw+"'; 0 disables the row-count floor).");
   if(maxRows!=null&&(!isFinite(maxRows)||maxRows<0||Math.floor(maxRows)!==maxRows))throw new Error("Max rows must be a whole number >= 0 or blank (got '"+maxRaw+"').");
   if(maxRows!=null&&maxRows<minRows)throw new Error("Row-count range "+minRows+".."+maxRows+" is inverted (min > max).");
   function sqlStr(v){return "'"+String(v).replace(/'/g,"''")+"'";}
   function castStr(col){return "CAST("+col+" AS "+(dialect==="bigquery"?"STRING":dialect==="sqlserver"?"VARCHAR(MAX)":"VARCHAR")+")";}
   var NUM="-?(?:0|[1-9]\\d*)(?:\\.\\d+)?";
   var lines=String(inp==null?"":inp).split(/\r?\n/).map(function(c){return c.trim();}).filter(Boolean);
   if(!lines.length)throw new Error("Add one column per line, e.g. order_id — optionally tagged: status; values=paid|pending");
   var seen={},cols=[];
   lines.forEach(function(line){
     var semi=line.indexOf(";");
     var name=(semi<0?line:line.slice(0,semi)).trim();
     var tagStr=semi<0?"":line.slice(semi+1).trim();
     if(!/^[A-Za-z_][\w]*$/.test(name))throw new Error("Column '"+name+"' is not a plain identifier — one real column name per line, tags after ';'.");
     var key=name.toLowerCase();
     if(seen[key])throw new Error("Column '"+name+"' is listed twice (case-insensitive) — keep one line per column.");
     seen[key]=1;
     var col={name:name,tags:{},values:null,range:null,regex:null,severity:"fail",threshold:0,seenKind:{}};
     function mark(kind,tok){if(col.seenKind[kind])throw new Error("Column '"+name+"': duplicate '"+kind+"' tag ('"+tok+"') — keep one so the suite cannot contradict itself.");col.seenKind[kind]=1;}
     if(tagStr){
       var rest=tagStr;
       /* regex= swallows the rest of the line (commas/pipes are data there) */
       var rm=rest.match(/(?:^|,)\s*regex\s*=\s*([\s\S]+)$/i);
       if(rm){mark("regex","regex=");col.regex=rm[1].trim();rest=rest.slice(0,rm.index);}
       /* values=a|b may be followed by more tags; legacy values=a,b swallows the rest */
       var vm=rest.match(/(?:^|,)\s*values\s*=\s*/i);
       if(vm){
         mark("values","values=");
         var after=rest.slice(vm.index+vm[0].length),before=rest.slice(0,vm.index);
         if(after.indexOf("|")>=0){
           var comma=after.indexOf(",");
           var vpart=comma<0?after:after.slice(0,comma);
           col.values=vpart.split("|").map(function(v){return v.trim();});
           rest=before+(comma<0?"":","+after.slice(comma+1));
         }else{
           col.values=after.split(",").map(function(v){return v.trim();});
           rest=before;
         }
       }
       rest.split(",").map(function(x){return x.trim();}).filter(Boolean).forEach(function(tag){
         var low=tag.toLowerCase(),g;
         if((g=low.match(new RegExp("^range\\s*=\\s*("+NUM+")\\s*\\.\\.\\s*("+NUM+")$")))){
           mark("range",tag);
           if(parseFloat(g[1])>parseFloat(g[2]))throw new Error("Column '"+name+"': range "+g[1]+".."+g[2]+" is inverted (min > max).");
           col.range=[g[1],g[2]];return;
         }
         if((g=tag.match(/^references\s*=\s*([A-Za-z_][\w]*(?:\.[A-Za-z_][\w]*){1,2})$/i))){
           mark("references",tag);col.references=g[1];
           var rp=g[1].split(".");col.refTable=rp.slice(0,-1).join(".");col.refCol=rp[rp.length-1];return;
         }
         if((g=low.match(/^(?:fresh(?:ness)?\s*(?:<=\s*|=)?\s*)(\d+(?:\.\d+)?)\s*(h|d)$/))){
           mark("fresh",tag);
           col.freshH=parseFloat(g[1])*(g[2]==="d"?24:1);
           if(!(col.freshH>0))throw new Error("Column '"+name+"': freshness must be above zero — 'fresh<=0h' would fail forever.");
           return;
         }
         if((g=low.match(/^severity\s*=\s*(warn|fail)$/))){mark("severity",tag);col.severity=g[1];return;}
         if((g=low.match(/^threshold\s*=\s*(\d+)$/))){mark("threshold",tag);col.threshold=parseInt(g[1],10);return;}
         if((g=tag.match(/^(gte|lte|eq|unique_with)\s*=\s*([A-Za-z_][\w]*)$/i))){
           var kind=g[1].toLowerCase();mark(kind,tag);
           if(g[2].toLowerCase()===key)throw new Error("Column '"+name+"': "+kind+"="+g[2]+" compares the column to itself — name a different column.");
           col[kind==="unique_with"?"uniqueWith":kind]=g[2];return;
         }
         var alias={"unique":"unique","id":"unique","amount":"amount","nonneg":"amount","non-negative":"amount",
                    "date":"fresh","fresh":"fresh","freshness":"fresh","nullable":"nullable",
                    "notnull":"notnull","not-null":"notnull","not_null":"notnull"}[low];
         if(!alias)
           throw new Error("Column '"+name+"': unknown tag '"+tag+"' — tags: unique, notnull, nullable, amount, fresh, fresh<=12h, values=a|b, range=0..100, regex=pattern, references=other.id, gte=other_col, lte=other_col, eq=other_col, unique_with=other_col, severity=warn|fail, threshold=N.");
         mark(alias,tag);col.tags[alias]=1;
       });
       if(col.values){
         if(col.values.some(function(v){return v==="";}))throw new Error("Column '"+name+"': values= has an empty entry — list every accepted value.");
         var vSeen={};col.values.forEach(function(v){if(vSeen[v])throw new Error("Column '"+name+"': values= lists '"+v+"' twice — remove the duplicate.");vSeen[v]=1;});
       }
       if(col.regex!=null){
         if(!col.regex)throw new Error("Column '"+name+"': regex= is empty.");
         try{new RegExp(col.regex);}catch(e){throw new Error("Column '"+name+"': regex '"+col.regex+"' does not compile — "+e.message);}
       }
       if(col.tags.nullable&&col.tags.notnull)
         throw new Error("Column '"+name+"': nullable and notnull contradict each other — pick one.");
       if(col.tags.amount&&col.range)
         throw new Error("Column '"+name+"': amount (non-negative) and range="+col.range[0]+".."+col.range[1]+" overlap — keep range= only, it already states the floor.");
       if(col.tags.unique&&col.uniqueWith)
         throw new Error("Column '"+name+"': unique alone is stricter than unique_with="+col.uniqueWith+" — drop one.");
       if(col.eq&&((col.gte&&col.gte.toLowerCase()===col.eq.toLowerCase())||(col.lte&&col.lte.toLowerCase()===col.eq.toLowerCase())))
         throw new Error("Column '"+name+"': eq="+col.eq+" already implies the gte/lte tag on the same column — drop the redundant one.");
     }
     cols.push(col);
   });
   var pairSeen={};
   cols.forEach(function(c){
     ["gte","lte","eq","uniqueWith"].forEach(function(k){
       if(c[k]&&!seen[c[k].toLowerCase()])
         throw new Error("Column '"+c.name+"': "+k+"="+c[k]+" names a column that is not listed — add a '"+c[k]+"; nullable' line (or fix the typo).");
     });
     if(c.uniqueWith){
       var pk=[c.name.toLowerCase(),c.uniqueWith.toLowerCase()].sort().join("+");
       if(pairSeen[pk])throw new Error("Composite uniqueness on ("+c.name+", "+c.uniqueWith+") is declared twice — keep it on one column only.");
       pairSeen[pk]=1;
     }
   });
   var tableBase=t.split(".").pop().toLowerCase();
   var singular=tableBase.replace(/ies$/,"y").replace(/s$/,"");
   function cutoff(hours){
     var mins=Math.round(hours*60),wholeH=mins%60===0;
     if(dialect==="postgres"||dialect==="duckdb")return "now() - interval '"+(wholeH?(mins/60)+" hours":mins+" minutes")+"'";
     if(dialect==="bigquery")return wholeH?"TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL "+(mins/60)+" HOUR)":"TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL "+mins+" MINUTE)";
     var fn=dialect==="sqlserver"?"SYSDATETIME()":"CURRENT_TIMESTAMP()";
     return wholeH?"DATEADD(hour, -"+(mins/60)+", "+fn+")":"DATEADD(minute, -"+mins+", "+fn+")";
   }
   function regexExpr(col,pat){
     if(dialect==="postgres")return col+" !~ "+sqlStr(pat);
     if(dialect==="duckdb")return "NOT regexp_matches("+castStr(col)+", "+sqlStr(pat)+")";
     if(dialect==="bigquery")return "NOT REGEXP_CONTAINS("+castStr(col)+", "+sqlStr(pat)+")";
     if(dialect==="sqlserver")throw new Error("SQL Server has no native regex — use values= or range= for '"+col+"', or pick another dialect.");
     return "NOT REGEXP_LIKE("+castStr(col)+", "+sqlStr(pat)+")"; /* snowflake */
   }
   var checks=[];
   function add(n,dim,c,s){checks.push({n:n,dim:dim,sev:c?c.severity:"fail",thr:c?c.threshold:0,s:s});}
   if(minRows>0||maxRows!=null)
     add("row_count","completeness",null,"SELECT CASE WHEN COUNT(*) >= "+minRows+(maxRows!=null?" AND COUNT(*) <= "+maxRows:"")+" THEN 0 ELSE 1 END FROM "+t);
   cols.forEach(function(c){
     var col=c.name,low=col.toLowerCase(),tags=c.tags;
     /* severity/threshold alone do not switch off the untagged heuristics */
     var hasTags=Object.keys(tags).length||c.values||c.range||c.regex||c.references||c.freshH!=null||c.gte||c.lte||c.eq||c.uniqueWith;
     if(!tags.nullable)add("not_null_"+low,"completeness",c,"SELECT COUNT(*) FROM "+t+" WHERE "+col+" IS NULL");
     /* Uniqueness is NOT guessed from any _id suffix (candidate_id, customer_id
        on orders are not unique): only id / <table>_id, or an explicit tag. */
     var unique=tags.unique||(!hasTags&&(low==="id"||low===singular+"_id"||low===tableBase+"_id"));
     if(unique)add("unique_"+low,"uniqueness",c,"SELECT COUNT(*) FROM (SELECT "+col+" FROM "+t+" WHERE "+col+" IS NOT NULL GROUP BY "+col+" HAVING COUNT(*) > 1) d");
     if(c.uniqueWith)add("unique_"+low+"_"+c.uniqueWith.toLowerCase(),"uniqueness",c,
       "SELECT COUNT(*) FROM (SELECT "+col+", "+c.uniqueWith+" FROM "+t+" WHERE "+col+" IS NOT NULL AND "+c.uniqueWith+" IS NOT NULL GROUP BY "+col+", "+c.uniqueWith+" HAVING COUNT(*) > 1) d");
     var amount=tags.amount||(!hasTags&&/(^|_)(total|amount|price|cost|revenue|balance|qty|quantity)(_|$)/.test(low));
     if(amount&&!c.range)add("non_negative_"+low,"validity",c,"SELECT COUNT(*) FROM "+t+" WHERE "+col+" < 0");
     if(c.range)add("range_"+low,"validity",c,"SELECT COUNT(*) FROM "+t+" WHERE "+col+" < "+c.range[0]+" OR "+col+" > "+c.range[1]);
     if(c.values)add("accepted_values_"+low,"validity",c,"SELECT COUNT(*) FROM "+t+" WHERE "+col+" IS NOT NULL AND "+castStr(col)+" NOT IN ("+c.values.map(sqlStr).join(", ")+")");
     if(c.regex)add("regex_"+low,"validity",c,"SELECT COUNT(*) FROM "+t+" WHERE "+col+" IS NOT NULL AND ("+regexExpr(col,c.regex)+")");
     if(c.references)add("referential_"+low,"referential",c,
       "SELECT COUNT(*) FROM "+t+" t LEFT JOIN "+c.refTable+" r ON t."+col+" = r."+c.refCol+" WHERE t."+col+" IS NOT NULL AND r."+c.refCol+" IS NULL");
     ["gte","lte","eq"].forEach(function(k){
       if(!c[k])return;
       var bad=k==="gte"?"<":k==="lte"?">":"<>";
       add("consistency_"+low+"_"+k+"_"+c[k].toLowerCase(),"consistency",c,
         "SELECT COUNT(*) FROM "+t+" WHERE "+col+" IS NOT NULL AND "+c[k]+" IS NOT NULL AND "+col+" "+bad+" "+c[k]);
     });
     var fresh=tags.fresh||c.freshH!=null||(!hasTags&&/(^|_)(created_at|updated_at|loaded_at|event_ts|placed_on|event_date)(_|$)|(_at|_ts|_date|_on)$/.test(low));
     if(fresh){
       var fh=c.freshH!=null?c.freshH:freshH;
       add("freshness_"+low,"timeliness",c,"SELECT CASE WHEN MAX("+col+") IS NULL OR MAX("+col+") < "+cutoff(fh)+" THEN 1 ELSE 0 END FROM "+t);
     }
   });
   if(!checks.length)throw new Error("No checks generated — every column is tagged nullable with no other rule and min rows is 0. Add unique/amount/fresh/values=/range=/references=.");
   var out=["-- Data-quality checks for "+t+" ("+dialect+") — one row per check; status PASS/WARN/FAIL from failures vs threshold + severity",
            "-- Tag columns to control checks: status; values=paid|pending · total; range=0..100000 · customer_id; references=customers.id · note; nullable · severity=warn · threshold=5",
            "-- Nulls are completeness only: range/values/regex/references/consistency skip nulls (pair with notnull). Untagged *_id columns are not assumed unique.",
            "WITH checks AS ("];
   out.push(checks.map(function(c,i){
     return "  SELECT "+sqlStr(c.n)+" AS check_name, "+sqlStr(c.dim)+" AS dimension, "+sqlStr(c.sev)+" AS severity, "+c.thr+" AS threshold, ("+c.s+") AS failures"+(i<checks.length-1?" UNION ALL":"");
   }).join("\n"));
   out.push(")","SELECT check_name, dimension, severity, threshold, failures,",
     "  CASE WHEN failures = 0 THEN 'PASS' WHEN failures <= threshold THEN 'WARN' WHEN severity = 'warn' THEN 'WARN' ELSE 'FAIL' END AS status",
     "FROM checks","ORDER BY CASE WHEN failures = 0 THEN 2 WHEN failures <= threshold OR severity = 'warn' THEN 1 ELSE 0 END, failures DESC;","",
     "-- Freshness default: "+freshH+" hours ("+dialect+" syntax; override per column with fresh<=12h). Row-count floor: "+minRows+(maxRows!=null?", ceiling "+maxRows:"")+".",
     "-- Wire this into Soda / dbt tests / Great Expectations for scheduling and alerting; this SQL is the portable core every framework ends up running.");
   return out.join("\n");
 }});
