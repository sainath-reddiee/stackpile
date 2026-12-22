/* Stackpile tool: scd2-merge (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("scd2-merge",{id:"scd2-merge",cat:"Data Engineering",name:"SCD Type 2 MERGE Generator",desc:"Generate a slowly changing dimension (SCD2) load — hash-diff change detection, expire-on-change, insert-new-version — from 'target | key | tracked columns | source', as a generic two-step load or as Snowflake / Postgres / BigQuery / Databricks MERGE.",
 sample:"dim_customer | customer_id | name, city, tier | src_customer",
 extras:'<label class="f" for="scdDialect">Dialect</label><select id="scdDialect"><option value="generic">Generic two-step (any warehouse)</option><option value="snowflake">Snowflake MERGE</option><option value="postgres">Postgres MERGE</option><option value="bigquery">BigQuery MERGE</option><option value="databricks">Databricks MERGE</option></select><label class="f" for="scdDeletes">Source shape / deletes</label><select id="scdDeletes"><option value="snapshot">Full snapshot — expire keys missing from source</option><option value="incremental">Incremental batch — never expire absent keys</option></select><label class="f" for="scdEff">Effective dating</label><select id="scdEff"><option value="date">Date (effective_from/to are dates)</option><option value="timestamp">Timestamp (effective_from/to are timestamps)</option></select>',
 run:function(inp){
 var p=String(inp||"").split("|").map(function(x){return x.trim();});
 if(p.length!==4||p.some(function(x){return !x;}))throw new Error("Use: target | business_key (comma list for composite) | tracked columns (comma list) | source_table");
 var IDENT=/^[A-Za-z_][\w]*$/, RESERVED=/^(select|from|where|table|order|group|user|check|primary|key|index|values|column)$/i;
 function qi(n){return IDENT.test(n)&&!RESERVED.test(n)?n:'"'+n.replace(/"/g,'""')+'"';}
 function tableName(v,what){var parts=v.split(".").map(function(x){return x.trim();});
   if(parts.length>3||parts.some(function(x){return !IDENT.test(x);}))
     throw new Error(what+" '"+v+"' is not a plain table name (table, schema.table or db.schema.table, identifiers only) — refusing to interpolate it into SQL.");
   return parts.map(qi).join(".");}
 function colList(v,what){var out=[],seen={};
   v.split(",").map(function(c){return c.trim();}).forEach(function(c){
     if(!c)throw new Error("Empty entry in "+what+" — check for a trailing or doubled comma.");
     if(!IDENT.test(c))throw new Error(what+" entry '"+c+"' is not a plain column name — refusing to interpolate it into SQL.");
     if(seen[c.toLowerCase()])throw new Error("Duplicate "+what+" entry '"+c+"'.");
     seen[c.toLowerCase()]=1;out.push(c);});
   return out;}
 var t=tableName(p[0],"Target"),s=tableName(p[3],"Source");
 var keys=colList(p[1],"business key"),cols=colList(p[2],"tracked columns");
 if(!keys.length)throw new Error("List at least one business key column.");
 if(!cols.length)throw new Error("List at least one tracked column — with none, change detection has nothing to hash.");
 var keySet={};keys.forEach(function(k){keySet[k.toLowerCase()]=1;});
 cols.forEach(function(c){if(keySet[c.toLowerCase()])throw new Error("Tracked column '"+c+"' is also a business key — keys identify the row, tracked columns are what changes; remove it from one list.");
   if(/^(row_hash|effective_from|effective_to|is_current)$/i.test(c))throw new Error("Tracked column '"+c+"' collides with the SCD2 bookkeeping column of the same name — rename the source column.");});
 var dialect=(($("scdDialect")&&$("scdDialect").value)||"generic").toLowerCase();
 if(["generic","snowflake","postgres","bigquery","databricks"].indexOf(dialect)<0)throw new Error("Unknown dialect '"+dialect+"'.");
 var deletes=(($("scdDeletes")&&$("scdDeletes").value)||"snapshot").toLowerCase();
 if(deletes!=="snapshot"&&deletes!=="incremental")throw new Error("Unknown source shape '"+deletes+"' — snapshot or incremental.");
 var eff=(($("scdEff")&&$("scdEff").value)||"date").toLowerCase();
 if(eff!=="date"&&eff!=="timestamp")throw new Error("Unknown effective dating '"+eff+"' — date or timestamp.");
 var bq=dialect==="bigquery";
 var now=eff==="timestamp"?(bq?"current_timestamp()":dialect==="postgres"?"now()":"current_timestamp"):(bq?"current_date()":"current_date");
 var openEnd=eff==="timestamp"?"timestamp '9999-12-31 00:00:00'":"date '9999-12-31'";
 // Expiring: date mode closes yesterday (same-day guard); timestamp mode closes at load time.
 var closeAt=eff==="timestamp"?now:"greatest(t.effective_from, "+now+" - 1)";
 var closeAtBare=eff==="timestamp"?now:"greatest(effective_from, current_date - 1)";
 function hashExpr(pre){
   var castT=bq||dialect==="databricks"?"string":"varchar";
   var parts=cols.map(function(c){return "coalesce(cast("+pre+qi(c)+" as "+castT+"),'~')";});
   if(bq)return "to_hex(sha256(concat("+parts.join(", '|', ")+")))";
   if(dialect==="snowflake"||dialect==="databricks")return "sha2(concat_ws('|', "+parts.join(", ")+"), 256)";
   return "md5(concat_ws('|', "+parts.join(", ")+"))";}
 function joinOn(a,b){return keys.map(function(k){return a+"."+qi(k)+" = "+b+"."+qi(k);}).join(" and ");}
 var keyCols=keys.map(qi).join(", "),colCols=cols.map(qi).join(", ");
 var selKeys=keys.map(function(k){return "s."+qi(k);}).join(", "),selCols=cols.map(function(c){return "s."+qi(c);}).join(", ");
 var head=["-- SCD Type 2 load: "+t+"  (source: "+s+(dialect==="generic"?"":", dialect: "+dialect)+")",
   "-- Business key: "+keys.join(", ")+(keys.length>1?" (composite)":"")+" · tracked: "+cols.join(", "),
   "-- Run both steps in one transaction. Source must have one row per business key —",
   "-- dedupe "+s+" first, or the insert step creates duplicate current versions.",
   "-- NULL keys never match in the joins below and would re-insert every load: filter or coalesce them in the source."];
 if(deletes==="snapshot")head.push("-- FULL SNAPSHOT source assumed: keys missing from "+s+" are expired as deletes.",
   "-- If "+s+" is really an incremental batch, that expires every absent key — switch the source-shape option.");
 else head.push("-- INCREMENTAL source: absent keys are left untouched (no delete expiry).",
   "-- Hard deletes in the source system will NOT close rows here — handle them with a delete feed or a periodic snapshot reconcile.");
 head.push("-- Source prep: the source needs a row_hash column:",
   "--   "+hashExpr("s.")+" as row_hash","");
 var insertStep=["-- 2) Insert new + changed versions",
   "insert into "+t+" ("+keyCols+", "+colCols+", row_hash, effective_from, effective_to, is_current)",
   "select "+selKeys+", "+selCols+", s.row_hash, "+now+", "+openEnd+", true",
   "from "+s+" s",
   "left join "+t+" t on "+joinOn("t","s")+" and t.is_current",
   "where t."+qi(keys[0])+" is null;","",
   "-- Facts join on "+keys.join(" + ")+" and the event "+(eff==="timestamp"?"timestamp":"date")+" between effective_from and effective_to."];
 if(dialect!=="generic"){
   var lines=head.concat([
     "-- A single MERGE cannot expire a row AND insert its replacement in one pass on",
     "-- any of these dialects, so the honest shape stays two steps: MERGE to expire,",
     "-- INSERT to add new versions.",
     eff==="date"?"-- Same-day guard: a row that became current today expires with effective_to = today, never yesterday.":"-- Timestamp dating: the old version closes at load time and the new one opens at the same instant.",
     "",
     "-- 1) Expire rows that changed (MERGE)",
     "merge into "+t+" t",
     "using "+s+" s on "+joinOn("s","t"),
     "when matched and t.is_current and s.row_hash <> t.row_hash",
     "  then update set effective_to = "+closeAt+", is_current = false;"]);
   if(deletes==="snapshot")lines=lines.concat(["",
     "-- Deletes cannot ride the MERGE above (its USING side is the source), so expire",
     "-- keys gone from the snapshot with the companion update:",
     "update "+t+" t set effective_to = "+closeAt+", is_current = false",
     "where t.is_current and not exists (select 1 from "+s+" s where "+joinOn("s","t")+");"]);
   return lines.concat([""]).concat(insertStep).join("\n");
 }
 var expire=["-- 1) Expire rows that changed"+(deletes==="snapshot"?" or disappeared":""),
   "update "+t+" t",
   "set effective_to = "+closeAtBare+", is_current = false",
   "where t.is_current",
   "  and (exists (select 1 from "+s+" s where "+joinOn("s","t")+" and s.row_hash <> t.row_hash)"+(deletes==="snapshot"?"":") ;")];
 if(deletes==="snapshot")expire=expire.concat([
   "       or not exists (select 1 from "+s+" s where "+joinOn("s","t")+"));"]);
 return head.concat(expire).concat([""]).concat(insertStep).join("\n");
 }});
