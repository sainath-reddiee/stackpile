/* Stackpile tool: schema-diff (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("schema-diff",{id:"schema-diff",cat:"Data Engineering",name:"Schema Diff & Migration Generator",desc:"Diff two schemas and get the deployable migration, not just a list of differences: ALTER statements UP, the DOWN migration that reverses them, and the lock and rewrite warnings a reviewer would raise for your dialect (Postgres table rewrites and ACCESS EXCLUSIVE locks, BigQuery's recreate-only type changes, MySQL online-DDL traps, Snowflake's widening-only rule). Paste CREATE TABLE DDL for both sides — or keep the quick 'column: type' line format for a single table.",
 sample:"CREATE TABLE orders (\n  order_id BIGINT PRIMARY KEY,\n  customer_id BIGINT NOT NULL,\n  total DECIMAL(10,2),\n  placed_on DATE\n);",
 extras:'<div class="row"><div><label class="f" for="sdDialect">Dialect</label><select id="sdDialect"><option value="postgres">PostgreSQL</option><option value="snowflake">Snowflake</option><option value="bigquery">BigQuery</option><option value="mysql">MySQL</option><option value="sqlserver">SQL Server</option></select></div><div><label class="f" for="sdTable">Table name (line-format only)</label><input type="text" id="sdTable" value="orders"></div></div><label class="f" for="optB">New schema (compare against)</label><textarea id="optB">CREATE TABLE orders (\n  order_id BIGINT PRIMARY KEY,\n  customer_id BIGINT NOT NULL,\n  total NUMERIC(12,2),\n  placed_on DATE,\n  status VARCHAR(20) NOT NULL DEFAULT \'pending\'\n);</textarea>',
 run:function(inp){
   var dialect=($("sdDialect")&&$("sdDialect").value)||"postgres";
   var newText=($("optB")&&$("optB").value)||"";
   function toModel(text,label){
     if(/create\s+(?:or\s+replace\s+)?table/i.test(text))return p1ParseSchemaText(text,"sql");
     var cols=text.split("\n").map(function(l){var m=/^\s*([\w]+)\s*:\s*(.+?)\s*$/.exec(l);return m?{name:m[1],type:m[2],pk:false,notNull:false,unique:false,def:null,fk:null}:null;}).filter(Boolean);
     if(!cols.length)throw new Error(label+" is neither CREATE TABLE DDL nor 'column: type' lines.");
     return {tables:[{name:($("sdTable")&&$("sdTable").value.trim())||"my_table",cols:cols}],refs:[]};
   }
   var oldM=toModel(inp,"The old schema"),newM=toModel(newText,"The new schema");
   var oldBy={},newBy={};
   oldM.tables.forEach(function(t){oldBy[t.name]=t;});newM.tables.forEach(function(t){newBy[t.name]=t;});
   var up=[],down=[],warn=[],summary=[];
   Object.keys(newBy).forEach(function(nm){
     if(!oldBy[nm]){summary.push("+ table "+nm+" (new)");up.push(p1ModelToDDL({tables:[newBy[nm]],refs:[]},dialect==="sqlserver"?"postgres":dialect));down.unshift("DROP TABLE "+nm+";");}
   });
   Object.keys(oldBy).forEach(function(nm){
     if(!newBy[nm]){summary.push("- table "+nm+" (dropped)");var dd=p1TableDiff(oldBy[nm],null,dialect);up=up.concat(dd.up);down=dd.down.concat(down);warn=warn.concat(dd.warnings);return;}
     var a=oldBy[nm],b=newBy[nm];
     var added=b.cols.filter(function(c){return !a.cols.some(function(x){return x.name.toLowerCase()===c.name.toLowerCase();});}).length;
     var dropped=a.cols.filter(function(c){return !b.cols.some(function(x){return x.name.toLowerCase()===c.name.toLowerCase();});}).length;
     var changed=b.cols.filter(function(c){var o=a.cols.filter(function(x){return x.name.toLowerCase()===c.name.toLowerCase();})[0];return o&&(o.type.replace(/\s+/g," ").toLowerCase()!==c.type.replace(/\s+/g," ").toLowerCase()||o.notNull!==c.notNull);}).length;
     if(added||dropped||changed)summary.push("~ table "+nm+": "+added+" added, "+dropped+" dropped, "+changed+" changed");
     var dd2=p1TableDiff(a,b,dialect);
     up=up.concat(dd2.up);down=dd2.down.concat(down);warn=warn.concat(dd2.warnings);
   });
   if(!summary.length)return "Schemas are structurally identical — same tables, columns, types and nullability. (Indexes, defaults on existing columns, and constraints beyond PK/FK are outside this diff.)";
   var out=["SCHEMA DIFF — "+summary.join(" · "),"","-- ═══ MIGRATION UP ("+dialect+") ═══",""].concat(up.length?up:["-- (nothing to run)"]);
   out.push("","-- ═══ MIGRATION DOWN (run in this order to reverse UP) ═══","");out=out.concat(down.length?down:["-- (nothing to reverse)"]);
   if(warn.length){out.push("","-- ═══ ⚠ LOCK & SAFETY WARNINGS ═══");warn.forEach(function(w){out.push("-- • "+w);});}
   out.push("","-- Review notes: run UP in a transaction where the dialect allows DDL transactions","-- (Postgres yes, MySQL/BigQuery effectively no), and rehearse DOWN before you need it —","-- a down migration that has never run is a hope, not a plan.");
   return out.join("\n");
 }});
