/* Stackpile tool: iceberg-maint (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("iceberg-maint",{id:"iceberg-maint",cat:"Data Engineering",name:"Iceberg & Delta Maintenance Generator",desc:"The table-maintenance routine for lakehouse tables, in the engine's own syntax: Iceberg on Spark (rewrite_data_files / expire_snapshots / rewrite_manifests / remove_orphan_files), Iceberg on Trino (ALTER TABLE … EXECUTE), or Delta Lake (OPTIMIZE + ZORDER, VACUUM, DESCRIBE HISTORY) — plus the run schedule (cron + an Airflow task) and the ordering rules that keep maintenance from deleting files a long query still needs. Input: table | snapshot/retention days | target file size MB | optional ZORDER columns for Delta.",
 sample:"catalog.db.events | 7 | 200",
 extras:'<label class="f" for="imEngine">Engine</label><select id="imEngine"><option value="iceberg-spark">Apache Iceberg — Spark SQL</option><option value="iceberg-trino">Apache Iceberg — Trino SQL</option><option value="delta">Delta Lake — Spark SQL</option></select>',
 run:function(inp){
   var eng=($("imEngine")&&$("imEngine").value)||"iceberg-spark";
   if(["iceberg-spark","iceberg-trino","delta"].indexOf(eng)<0)throw new Error("Unknown engine \""+eng+"\" — pick Iceberg (Spark), Iceberg (Trino) or Delta Lake.");
   var p=String(inp||"").split("|").map(function(x){return x.trim();});
   if(p.length<3||p.length>4)throw new Error("Use: catalog.db.table | keep snapshots / retention (days) | target file size (MB) | optional ZORDER columns");
   var parts=p[0].split(".").map(function(x){return x.trim();});
   if(parts.length>3||parts.some(function(x){return !/^[A-Za-z_][\w]*$/.test(x);}))
     throw new Error("Table name \""+p[0]+"\" is not a valid qualified identifier — use catalog.db.table with letters, digits and underscores only. Nothing unvalidated goes into generated SQL.");
   if(eng==="iceberg-spark"&&parts.length!==3)
     throw new Error("Iceberg on Spark needs the full catalog.db.table (got \""+p[0]+"\") — the maintenance procedures are called on the catalog and take db.table as an argument, so a shorter name would generate calls against the wrong (or an empty) table.");
   p[0]=parts.join(".");
   var catName=parts[0],tbl=parts.slice(1).join(".")||parts[0];
   function whole(raw,label,min,max){
     if(!/^\d+$/.test(raw))throw new Error(label+" must be a whole number, got \""+raw+"\" — fractional or non-numeric values are not silently truncated.");
     var v=parseInt(raw,10);
     if(v<min||v>max)throw new Error(label+" must be between "+min+" and "+max+", got "+v+".");
     return v;
   }
   var days=whole(p[1],"Retention days",1,3650),mb=whole(p[2],"Target file size (MB)",16,4096);
   if(eng==="delta"&&days<7)
     throw new Error("Delta VACUUM retention of "+days+" day(s) is below Delta's 168-hour (7-day) safety floor — refusing to generate it. Files younger than that may still be referenced by running queries or streams; use at least 7 days.");
   var zorder=(p[3]||"").split(",").map(function(x){return x.trim();}).filter(Boolean),zseen={};
   zorder.forEach(function(c){
     if(!/^[A-Za-z_][\w]*$/.test(c))throw new Error("ZORDER column \""+c+"\" is not a valid identifier (letters, digits, underscores). Nothing unvalidated goes into generated SQL.");
     var k=c.toLowerCase(); if(zseen[k])throw new Error("ZORDER column \""+c+"\" is listed twice.");
     zseen[k]=1;
   });
   if(zorder.length&&eng!=="delta")throw new Error("ZORDER columns only apply to Delta Lake — for Iceberg, sort order is a table property set at creation; remove the fourth section or switch the engine to Delta.");
   var cutoff=new Date(Date.now()-days*86400000).toISOString().slice(0,10);
   var out=[];
   if(eng==="delta"){
     out.push("-- Delta Lake maintenance for "+p[0]+" — run weekly, in this order.");
     out.push("");
     out.push("-- 1) Compact small files toward ~"+mb+" MB"+(zorder.length?" and co-locate rows by the ZORDER columns":""));
     out.push("OPTIMIZE "+p[0]+(zorder.length?" ZORDER BY ("+zorder.join(", ")+")":"")+";");
     out.push("--    ZORDER pays off only on columns real queries filter by — more than ~4 columns dilutes it.");
     out.push("");
     out.push("-- 2) Vacuum files no longer referenced, older than "+days+" days");
     out.push("--    Delta's own safety floor is 168 hours (7 days); going lower needs the check disabled AND a good reason.");
     out.push("VACUUM "+p[0]+" RETAIN "+(days*24)+" HOURS;");
     out.push("");
     out.push("-- 3) Watch the table's vital signs");
     out.push("DESCRIBE HISTORY "+p[0]+";");
     out.push("--    And in your monitoring: file count and average file size per partition, week over week.");
     out.push("--    Growth in file count at flat data volume = compaction is losing to the writers.");
   }else if(eng==="iceberg-trino"){
     out.push("-- Iceberg maintenance for "+p[0]+" (Trino) — run weekly, in this order: compact, expire, clean.");
     out.push("");
     out.push("-- 1) Compact small files toward ~"+mb+" MB");
     out.push("ALTER TABLE "+p[0]+" EXECUTE optimize(file_size_threshold => '"+mb+"MB');");
     out.push("");
     out.push("-- 2) Expire snapshots older than "+days+" days (keep at least the last 10 for time travel headroom)");
     out.push("ALTER TABLE "+p[0]+" EXECUTE expire_snapshots(retention_threshold => '"+days+"d');");
     out.push("");
     out.push("-- 3) Remove orphan files — last, and never files younger than the expiry window");
     out.push("ALTER TABLE "+p[0]+" EXECUTE remove_orphan_files(retention_threshold => '"+days+"d');");
     out.push("");
     out.push("-- Manifest rewrites are automatic in Trino's optimizer path; watch snapshot count + file count weekly.");
   }else{
     out.push("-- Iceberg maintenance for "+p[0]+" (Spark SQL) — run weekly, in this order: compact, expire, rewrite, clean.");
     out.push("");
     out.push("-- 1) Compact small files toward ~"+mb+" MB");
     out.push("CALL "+catName+".system.rewrite_data_files(table => '"+tbl+"', options => map('target-file-size-bytes', '"+(mb*1048576)+"'));");
     out.push("");
     out.push("-- 2) Expire snapshots older than "+days+" days (always keep the last 10)");
     out.push("CALL "+catName+".system.expire_snapshots(table => '"+tbl+"', older_than => TIMESTAMP '"+cutoff+" 00:00:00', retain_last => 10);");
     out.push("");
     out.push("-- 3) Rewrite manifests so metadata scans stay fast");
     out.push("CALL "+catName+".system.rewrite_manifests(table => '"+tbl+"');");
     out.push("");
     out.push("-- 4) Remove orphan files — run last, and only files older than the expiry window");
     out.push("CALL "+catName+".system.remove_orphan_files(table => '"+tbl+"', older_than => TIMESTAMP '"+cutoff+" 00:00:00');");
     out.push("");
     out.push("-- Watch two numbers per table, week over week: snapshot count and file count.");
     out.push("-- Both should stay roughly flat; growth in either is tomorrow's slow query.");
   }
   out.push("");
   out.push("-- ═══ Schedule it (weekly, Sunday 02:00 — cron: 0 2 * * 0) ═══");
   out.push("# Airflow — one task per table, retries on, alerting on failure:");
   if(eng==="delta")out.push("DatabricksSubmitRunOperator(task_id='maintain_"+tbl.replace(/\W/g,"_")+"', json={'existing_cluster_id': '...', 'spark_jar_task': {'jar_uri': '...'}})  # or a SQL task on a jobs cluster running the statements above");
   else out.push("SparkSubmitOperator(task_id='maintain_"+tbl.replace(/\W/g,"_")+"', application='maintain.py', conn_id='spark_default')  # the statements above, in order, in one session");
   out.push("");
   out.push("-- The one rule that prevents data loss: never run orphan cleanup against files younger");
   out.push("-- than the longest query or stream that might still reference them — retention above is that window.");
   return out.join("\n");
 }});
