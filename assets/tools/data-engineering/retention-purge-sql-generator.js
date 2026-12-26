/* Stackpile tool: retention-purge-sql-generator (Data Engineering). */
"use strict";
__lazyFill("retention-purge-sql-generator",{id:"retention-purge-sql-generator",cat:"Data Engineering",name:"Retention Purge SQL Generator",desc:"Generate batched retention purge SQL with dry-run counts and archive option — from plain English or DDL.",
 sample:"purge orders older than 730 days on placed_at, batch 10000, snowflake",
 extras:'<div class="row"><div><label class="f" for="rpArchive">Archive first</label><select id="rpArchive"><option value="">From input</option><option value="yes">Yes</option><option value="no">No</option></select></div></div>',
 run:function(inp){
  function el(id){try{var e=(typeof $==="function")?$(id):null;return e?String(e.value||"").trim():"";}catch(x){return "";}}
  var text=String(inp==null?"":inp).trim();
  if(!text)throw new Error("Use: purge orders older than 730 days on placed_at, batch 10000, snowflake — or paste CREATE TABLE DDL plus retention days.");
  var detected="plain English",table=null,col=null;
  var ddl=text.match(/create\s+table\s+(?:if\s+not\s+exists\s+)?([a-z_][\w.]*)\s*\(([\s\S]*?)\)/i);
  if(ddl){detected="CREATE TABLE DDL + retention note";table=ddl[1];
    var cols=ddl[2].split(",").map(function(c){return c.trim().split(/\s+/)[0].replace(/["`]/g,"");});
    col=cols.filter(function(c){return /(_at|_on|date|time)$/i.test(c);})[0]||null;}
  var m=text.match(/(?:purge|delete(?:\s+from)?|retain(?:\s+in)?)\s+("[^"]+"|[a-z_][\w.]*)/i);
  if(!table&&m)table=m[1];
  var csv=text.match(/^\s*("[^"]+"|[a-z_][\w.]*)\s*,\s*("[^"]+"|[a-z_]\w*)\s*,\s*(\d+\s*(?:days?|months?|years?))/i);
  if(csv&&!table){table=csv[1];col=csv[2];detected="comma list (table, date column, retention)";}
  var on=text.match(/\bon\s+("[^"]+"|[a-z_]\w*)/i)||text.match(/\bwhere\s+("[^"]+"|[a-z_]\w*)\s+(?:older|before|<)/i);if(on)col=on[1];
  if(/-\s*\d+\s*(?:days?|months?|years?)\b/i.test(text))throw new Error("Retention period cannot be negative — e.g. 'purge orders older than 730 days on placed_at'.");
  if(/\bbatch\s+(?!\d)/i.test(text))throw new Error("'batch' must be followed by a number 100-1000000, e.g. 'batch 10000' — or drop it for the 10000 default.");
  var days=text.match(/(\d+)\s*(day|days|month|months|year|years)/i);
  if(!days)throw new Error("Retention period missing — e.g. 'older than 730 days' or 'keep 2 years'.");
  var n=+days[1],unit=days[2].toLowerCase();
  var retainDays=unit.indexOf("year")===0?n*365:unit.indexOf("month")===0?n*30:n;
  if(!(retainDays>0&&retainDays<=36500))throw new Error("Retention must be 1 day to 100 years — got "+retainDays+" days.");
  if(!table)throw new Error("Table missing — e.g. 'purge orders older than 730 days on placed_at'.");
  if(!col){col="created_at";}
  var batch=text.match(/batch\s*(\d+)/i);batch=batch?+batch[1]:10000;
  if(!(batch>=100&&batch<=1000000))throw new Error("Batch size must be 100–1,000,000.");
  var dialect=/bigquery/i.test(text)?"bigquery":/postgres/i.test(text)?"postgres":/duckdb/i.test(text)?"duckdb":/mysql/i.test(text)?"mysql":/sqlite/i.test(text)?"sqlite":"snowflake";
  if(/\b(oracle|sqlserver|redshift|spark|databricks)\b/i.test(text))throw new Error("Dialect not supported here — use snowflake, bigquery, postgres, duckdb, mysql or sqlite (delete-batching syntax differs; emitting Snowflake SQL for another engine would be wrong).");
  var archive=el("rpArchive")==="yes"||(el("rpArchive")!=="no"&&/archive/i.test(text));
  var cutoff=dialect==="bigquery"?"DATE_SUB(CURRENT_DATE(), INTERVAL "+retainDays+" DAY)":
    dialect==="postgres"||dialect==="duckdb"?"CURRENT_DATE - INTERVAL '"+retainDays+" days'":
    dialect==="mysql"?"DATE_SUB(CURDATE(), INTERVAL "+retainDays+" DAY)":
    dialect==="sqlite"?"date('now', '-"+retainDays+" days')":"DATEADD(day, -"+retainDays+", CURRENT_DATE())";
  var out=["-- Detected: "+detected+" — purge "+table+" where "+col+" < cutoff ("+retainDays+" days), batch "+batch+", "+dialect+(archive?", archive first":"")+".",
   "-- Assumptions: "+(unit!=="day"&&unit!=="days"?"months counted as 30 days, years as 365 days (calendar-exact retention needs a date-interval cutoff); ":"")+col+" is the retention clock (verify — event time vs load time matters legally); legal hold / downstream copies NOT handled here.",
   "-- 1) Dry run first:",
   "SELECT COUNT(*) AS rows_to_purge, MIN("+col+") AS oldest FROM "+table+" WHERE "+col+" < "+cutoff+";"];
  if(archive)out.push("","-- 2) Archive (create once, then insert before each delete):",
    "CREATE TABLE IF NOT EXISTS "+(table[0]==='"'?table.slice(0,-1)+'_archive"':table+"_archive")+" LIKE "+table+";",
    "INSERT INTO "+(table[0]==='"'?table.slice(0,-1)+'_archive"':table+"_archive")+" SELECT * FROM "+table+" WHERE "+col+" < "+cutoff+";");
  out.push("","-- "+(archive?"3":"2")+") Batched delete — repeat until 0 rows affected (avoids long locks / huge transactions):");
  if(dialect==="postgres")out.push("DELETE FROM "+table+" WHERE ctid IN (SELECT ctid FROM "+table+" WHERE "+col+" < "+cutoff+" LIMIT "+batch+");");
  else if(dialect==="mysql")out.push("DELETE FROM "+table+" WHERE "+col+" < "+cutoff+" LIMIT "+batch+";");
  else if(dialect==="duckdb"||dialect==="sqlite")out.push("DELETE FROM "+table+" WHERE rowid IN (SELECT rowid FROM "+table+" WHERE "+col+" < "+cutoff+" LIMIT "+batch+");");
  else if(dialect==="bigquery")out.push("-- BigQuery: no row LIMIT on DELETE — partition by DATE("+col+") and drop/expire partitions instead, or:",
    "DELETE FROM "+table+" WHERE "+col+" < "+cutoff+";  -- run in a maintenance window; check partition expiration first");
  else out.push("-- Snowflake DELETE has no LIMIT/ROWID batching — delete in date windows (repeat, advancing the window, until the dry-run count is 0), e.g. one month per run:",
    "DELETE FROM "+table+" WHERE "+col+" < "+cutoff+" AND "+col+" < DATEADD(month, 1, (SELECT MIN("+col+") FROM "+table+" WHERE "+col+" < "+cutoff+"));",
    "-- Or, if clustered by "+col+" and the purge is most of the table, clone-and-swap the survivors instead. Batch size "+batch+" does not apply on Snowflake.");
  out.push("","-- 4) Verify: SELECT COUNT(*) FROM "+table+" WHERE "+col+" < "+cutoff+";  -- expect 0");
  return out.join("\n");
 }});
