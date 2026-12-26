/* Stackpile tool: iceberg-maint (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("iceberg-maint",{id:"iceberg-maint",cat:"Data Engineering",name:"Iceberg & Delta Maintenance Generator",desc:"The table-maintenance routine for lakehouse tables, in the engine's own syntax: Iceberg on Spark (rewrite_data_files / expire_snapshots / rewrite_manifests / remove_orphan_files), Iceberg on Trino (ALTER TABLE … EXECUTE), or Delta Lake (OPTIMIZE + ZORDER, VACUUM, DESCRIBE HISTORY) — plus the run schedule (cron + an Airflow task) and the ordering rules that keep maintenance from deleting files a long query still needs. Input: table | snapshot/retention days | target file size MB | optional ZORDER columns for Delta.",
 sample:"catalog.db.events | 7 | 200",
 extras:'<label class="f" for="imEngine">Engine</label><select id="imEngine"><option value="iceberg-spark">Apache Iceberg — Spark SQL</option><option value="iceberg-trino">Apache Iceberg — Trino SQL</option><option value="delta">Delta Lake — Spark SQL</option><option value="iceberg-flink">Apache Iceberg — Flink (TableMaintenance)</option></select>',
 run:function(inp){
   var eng=($("imEngine")&&$("imEngine").value)||"iceberg-spark";
   if(["iceberg-spark","iceberg-trino","iceberg-flink","delta"].indexOf(eng)<0)throw new Error("Unknown engine \""+eng+"\" — pick Iceberg (Spark), Iceberg (Trino), Iceberg (Flink) or Delta Lake.");
   var __raw=String(inp||"").trim(),__note="";
   if(__raw&&__raw.indexOf("|")<0){var __em=__raw.match(/(?:maintain(?:ance)?(?:\s+for)?\s+)?([A-Za-z_][\w]*(?:\.[A-Za-z_][\w]*){0,2})\b[^|]*?(?:keep|retain|retention)\D{0,20}?(\d+)\s*days?[^|]*?(?:target|file size)\D{0,20}?(\d+)\s*MB/i);
     if(__em){__raw=__em[1]+" | "+__em[2]+" | "+__em[3];__note="Detected: plain-English maintenance request (table="+__em[1]+", retention="+__em[2]+" days, target file="+__em[3]+" MB).\n";}
     else if(/create\s+table/i.test(__raw)){var __dm=__raw.match(/create\s+table\s+(?:if\s+not\s+exists\s+)?([`\"\w.]+)/i);throw new Error("Detected: CREATE TABLE DDL"+(__dm?" for "+__dm[1].replace(/[`\"]/g,""):"")+" — maintenance also needs retention and target file size, which DDL does not carry. Use: "+(__dm?__dm[1].replace(/[`\"]/g,""):"catalog.db.table")+" | 7 | 200");}}
   var p=__raw.split("|").map(function(x){return x.trim();});
   if(p.length<3||p.length>5)throw new Error("Use: catalog.db.table | keep snapshots / retention (days) | target file size (MB) | optional ZORDER columns (Delta) | options: retain=10, strategy=binpack|sort, sort=col1+col2, orphanDays=3, minFiles=5, liquid=col1+col2");
   var parts=p[0].split(".").map(function(x){x=x.trim();var q=x.match(/^[`\"]([A-Za-z_][\w]*)[`\"]$/);return q?q[1]:x;});
   if(parts.length>3||parts.some(function(x){return !/^[A-Za-z_][\w]*$/.test(x);}))
     throw new Error("Table name \""+p[0]+"\" is not a valid qualified identifier — use catalog.db.table with letters, digits and underscores only. Nothing unvalidated goes into generated SQL.");
   if((eng==="iceberg-spark"||eng==="iceberg-flink")&&parts.length!==3)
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
   var zorder=(p[3]&&p[3].indexOf("=")>=0?"":(p[3]||"")).split(",").map(function(x){return x.trim();}).filter(Boolean),zseen={};
   zorder.forEach(function(c){
     if(!/^[A-Za-z_][\w]*$/.test(c))throw new Error("ZORDER column \""+c+"\" is not a valid identifier (letters, digits, underscores). Nothing unvalidated goes into generated SQL.");
     var k=c.toLowerCase(); if(zseen[k])throw new Error("ZORDER column \""+c+"\" is listed twice.");
     zseen[k]=1;
   });
   if(zorder.length&&eng!=="delta")throw new Error("ZORDER columns only apply to Delta Lake — for Iceberg, sort order is a table property set at creation; remove the fourth section or switch the engine to Delta.");
   // Options may sit in section 4 (when it contains '=') or section 5.
   var optRaw="", zorderCols=zorder;
   if(p[4]!==undefined)optRaw=p[4];
   else if(p[3]!==undefined&&p[3].indexOf("=")>=0){optRaw=p[3];zorderCols=[];}
   else if(p[3]!==undefined&&eng!=="delta"&&p[3].indexOf("=")<0&&zorderCols.length){/* handled below */}
   var opts={};
   if(optRaw)optRaw.split(",").map(function(x){return x.trim();}).filter(Boolean).forEach(function(kv){
     var m=kv.match(/^([a-zA-Z]+)=(.+)$/);
     if(!m)throw new Error("Option '"+kv+"' should be key=value — retain=10, strategy=sort, sort=event_date+region, orphanDays=3, minFiles=5, liquid=event_date+region.");
     var k=m[1]; if(["retain","strategy","sort","orphanDays","minFiles","liquid"].indexOf(k)<0)throw new Error("Unknown option '"+k+"' — retain, strategy, sort, orphanDays, minFiles or liquid.");
     if(opts[k]!==undefined)throw new Error("Option '"+k+"' given twice.");
     opts[k]=m[2].trim();
   });
   function optWhole(k,def,min,max){if(opts[k]===undefined)return def;
     if(!/^\d+$/.test(opts[k]))throw new Error(k+" must be a whole number — got '"+opts[k]+"'.");
     var v=parseInt(opts[k],10); if(v<min||v>max)throw new Error(k+" must be between "+min+" and "+max+" — got "+v+"."); return v;}
   function optCols(k){if(opts[k]===undefined)return[];
     var cs=opts[k].split("+").map(function(x){return x.trim();});
     cs.forEach(function(c){if(!/^[A-Za-z_][\w]*$/.test(c))throw new Error(k+" column '"+c+"' is not a valid identifier.");});
     var seen={},dup=cs.filter(function(c){var l=c.toLowerCase();if(seen[l])return true;seen[l]=1;return false;});
     if(dup.length)throw new Error(k+" column '"+dup[0]+"' listed twice.");
     return cs;}
   var retain=optWhole("retain",10,1,100000), orphanDays=optWhole("orphanDays",days,1,3650), minFiles=optWhole("minFiles",null,1,10000);
   var strategy=(opts.strategy||"binpack").toLowerCase();
   if(["binpack","sort"].indexOf(strategy)<0)throw new Error("strategy must be binpack or sort — got '"+opts.strategy+"'.");
   var sortCols=optCols("sort"), liquidCols=optCols("liquid");
   if(strategy==="sort"&&!sortCols.length)throw new Error("strategy=sort needs sort=col1+col2 — sorting by nothing is binpack with extra steps.");
   if(sortCols.length&&strategy!=="sort")throw new Error("sort= given but strategy is binpack — set strategy=sort or drop sort=.");
   if(liquidCols.length&&eng!=="delta")throw new Error("liquid= (Delta liquid clustering) only applies to Delta Lake.");
   if(liquidCols.length&&zorderCols.length)throw new Error("Pick liquid clustering OR ZORDER, not both — liquid replaces ZORDER on Delta.");
   if(liquidCols.length>4)throw new Error("Liquid clustering supports at most 4 keys — got "+liquidCols.length+".");
   if(zorderCols.length>4)throw new Error("ZORDER on "+zorderCols.length+" columns dilutes clustering to noise — keep it to the ≤4 columns queries actually filter by.");
   var __irr=[];if(eng==="delta"){["retain","strategy","sort","orphanDays","minFiles"].forEach(function(k){if(opts[k]!==undefined)__irr.push(k);});}
   if(eng==="iceberg-trino"){["retain","strategy","sort","minFiles"].forEach(function(k){if(opts[k]!==undefined)__irr.push(k);});}
   if(eng==="iceberg-flink"){["strategy","sort"].forEach(function(k){if(opts[k]!==undefined)__irr.push(k);});}
   if(__irr.length)throw new Error("Option(s) "+__irr.join(", ")+" do not apply to "+eng+" and would be silently ignored — remove them or switch engine. (Delta: retention days + ZORDER/liquid only; Trino: retention + orphanDays only; Flink: retain/orphanDays/minFiles.)");
   if(orphanDays<3)throw new Error("orphanDays="+orphanDays+" is unsafe: files from in-flight writes look like orphans until committed. Keep at least 3 days.");
   var cutoff=new Date(Date.now()-days*86400000).toISOString().slice(0,10);
   var orphanCutoff=new Date(Date.now()-orphanDays*86400000).toISOString().slice(0,10);
   var out=[];
   if(eng==="delta"){
     out.push("-- Delta Lake maintenance for "+p[0]+" — run weekly, in this order.");
     out.push("");
     if(liquidCols.length){
       out.push("-- 1) Liquid clustering on ("+liquidCols.join(", ")+") — replaces partitioning + ZORDER; keys can evolve later");
       out.push("ALTER TABLE "+p[0]+" CLUSTER BY ("+liquidCols.join(", ")+");");
       out.push("OPTIMIZE "+p[0]+";  -- incremental: only unclustered data is rewritten");
     }else{
       out.push("-- 1) Compact small files toward ~"+mb+" MB"+(zorderCols.length?" and co-locate rows by the ZORDER columns":""));
       out.push("OPTIMIZE "+p[0]+(zorderCols.length?" ZORDER BY ("+zorderCols.join(", ")+")":"")+";");
     }
     out.push("SET spark.databricks.delta.optimize.maxFileSize = "+(mb*1048576)+";  -- ~"+mb+" MB target (Databricks/Delta OPTIMIZE knob; open-source Delta ignores it — file size then follows table properties)");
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
     out.push("-- 2) Expire snapshots older than "+days+" days (Trino keeps no retain_last knob — retention_threshold is the only guard, so keep it ≥ your time-travel SLA)");
     out.push("ALTER TABLE "+p[0]+" EXECUTE expire_snapshots(retention_threshold => '"+days+"d');");
     out.push("");
     out.push("-- 3) Remove orphan files — last, and never files younger than the expiry window");
     out.push("ALTER TABLE "+p[0]+" EXECUTE remove_orphan_files(retention_threshold => '"+orphanDays+"d');");
     out.push("");
     out.push("-- Manifest rewrites are automatic in Trino's optimizer path; watch snapshot count + file count weekly.");
   }else if(eng==="iceberg-flink"){
     out.push("// Iceberg maintenance for "+p[0]+" (Flink TableMaintenance — streaming maintenance job, Java API;");
     out.push("// exact builder names vary by Iceberg/Flink version — check your version's docs before deploying).");
     out.push("");
     out.push("TableMaintenance.forTable(env, tableLoader)");
     out.push("    .uidSuffix(\"maintain_"+tbl.replace(/\W/g,"_")+"\")");
     out.push("    .rateLimit(Duration.ofMinutes(10))");
     out.push("    .add(RewriteDataFiles.builder()");
     out.push("        .scheduleOnDataFileCount("+(minFiles!==null?minFiles:10)+")");
     out.push("        .targetFileSizeBytes("+(mb*1048576)+"L)  // ~"+mb+" MB");
     out.push("        .partialProgressEnabled(true).partialProgressMaxCommits(10))");
     out.push("    .add(ExpireSnapshots.builder()");
     out.push("        .scheduleOnCommitCount(10)");
     out.push("        .maxSnapshotAge(Duration.ofDays("+days+"))");
     out.push("        .retainLast("+retain+"))");
     out.push("    .add(DeleteOrphanFiles.builder()");
     out.push("        .minAge(Duration.ofDays("+orphanDays+")))  // ≥ longest in-flight write, never < 3d");
     out.push("    .execute();");
     out.push("");
     out.push("// Manifest rewrites have no Flink maintenance task — schedule rewrite_manifests from");
     out.push("// Spark/Trino weekly, or accept manifest growth on streaming tables and watch planning time.");
     out.push("// Retention rule is the same as every engine: expiry ends time travel at "+days+"d; orphan");
     out.push("// cleanup must never touch files younger than an in-flight commit ("+orphanDays+"d here).");
   }else{
     out.push("-- Iceberg maintenance for "+p[0]+" (Spark SQL) — run weekly, in this order: compact, expire, rewrite, clean.");
     out.push("");
     out.push("-- 1) Compact small files toward ~"+mb+" MB");
     out.push("CALL "+catName+".system.rewrite_data_files(table => '"+tbl+"'"
       +(strategy==="sort"?", strategy => 'sort', sort_order => 'zorder("+sortCols.join(", ")+")'":"")
       +", options => map('target-file-size-bytes', '"+(mb*1048576)+"'"+(minFiles!==null?", 'min-input-files', '"+minFiles+"'":"")+", 'partial-progress.enabled', 'true'));");
     out.push("--    partial-progress commits in batches, so a huge compaction is resumable instead of all-or-nothing.");
     out.push("--    Merge-on-read tables: also CALL "+catName+".system.rewrite_position_delete_files(table => '"+tbl+"'); when delete files pile up.");
     out.push("");
     out.push("-- 2) Expire snapshots older than "+days+" days (always keep the last "+retain+")");
     out.push("CALL "+catName+".system.expire_snapshots(table => '"+tbl+"', older_than => TIMESTAMP '"+cutoff+" 00:00:00', retain_last => "+retain+");");
     out.push("");
     out.push("-- 3) Rewrite manifests so metadata scans stay fast");
     out.push("CALL "+catName+".system.rewrite_manifests(table => '"+tbl+"');");
     out.push("");
     out.push("-- 4) Remove orphan files — run last, and only files older than the expiry window");
     out.push("CALL "+catName+".system.remove_orphan_files(table => '"+tbl+"', older_than => TIMESTAMP '"+orphanCutoff+" 00:00:00', dry_run => true);");
     out.push("--    dry_run first, eyeball the list, then re-run with dry_run => false. Orphan window "+orphanDays+"d ≥ longest in-flight write.");
     out.push("");
     out.push("-- Watch two numbers per table, week over week: snapshot count and file count.");
     out.push("-- Both should stay roughly flat; growth in either is tomorrow's slow query.");
   }
   out.push("");
   out.push("-- ═══ Schedule it (weekly, Sunday 02:00 — cron: 0 2 * * 0) ═══");
   out.push("# Airflow — one task per table, retries on, alerting on failure:");
   if(eng==="delta")out.push("DatabricksSubmitRunOperator(task_id='maintain_"+tbl.replace(/\W/g,"_")+"', json={'existing_cluster_id': '...', 'spark_jar_task': {'jar_uri': '...'}})  # or a SQL task on a jobs cluster running the statements above");
   else if(eng==="iceberg-trino")out.push("TrinoOperator(task_id='maintain_"+tbl.replace(/\W/g,"_")+"', sql=[...statements above...], trino_conn_id='trino_default')  # ALTER TABLE ... EXECUTE, in order");
   else if(eng==="iceberg-flink")out.push("# Flink maintenance is a long-running streaming job, not a weekly batch task — deploy it once and monitor it; do not cron it.");
   else out.push("SparkSubmitOperator(task_id='maintain_"+tbl.replace(/\W/g,"_")+"', application='maintain.py', conn_id='spark_default')  # the statements above, in order, in one session");
   out.push("");
   out.push("-- The one rule that prevents data loss: never run orphan cleanup against files younger");
   out.push("-- than the longest query or stream that might still reference them — retention above is that window.");
   return __note+out.join("\n");
 }});
