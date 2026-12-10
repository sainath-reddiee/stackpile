/* Stackpile tool: json-sql-insert (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("json-sql-insert",{id:"json-sql-insert",cat:"Data & Formats",name:"JSON → SQL INSERT",desc:"Turn JSON records into INSERT statements with the same accurate rules as JSON → SQL: flattened nested objects, quoted identifiers, NULL for missing fields, escaped quotes, and multi-row batches. CREATE TABLE is off unless you tick it.",
 sample:'[{"id":1,"customer":{"name":"Asha"},"active":true},{"id":2,"customer":{"name":"Ravi"},"active":false}]',
 extras:'<div class="sf-row"><div><label class="f" for="jsqlTable">Table name</label><input type="text" id="jsqlTable" value="orders"></div><div><label class="f" for="jsqlDialect">Dialect</label><select id="jsqlDialect"><option value="postgres" selected>PostgreSQL</option><option value="mysql">MySQL</option><option value="sqlite">SQLite</option><option value="sqlserver">SQL Server</option><option value="snowflake">Snowflake</option></select></div></div><label class="check"><input type="checkbox" id="jsqlFlat" checked> Flatten nested objects</label><label class="check"><input type="checkbox" id="jsqlCreate"> CREATE TABLE</label><label class="check"><input type="checkbox" id="jsqlInsert" checked> INSERT rows</label><label class="check"><input type="checkbox" id="jsqlMulti" checked> Multi-row INSERT (100 per statement)</label><label class="check"><input type="checkbox" id="jsqlDrop"> DROP TABLE IF EXISTS first</label>',
 run:function(inp){
   return jsonRecordsToSql(inp,{
     table:($("jsqlTable")&&$("jsqlTable").value)||"orders",
     dialect:($("jsqlDialect")&&$("jsqlDialect").value)||"postgres",
     flatten:!($("jsqlFlat")&&!$("jsqlFlat").checked),
     create:!!($("jsqlCreate")&&$("jsqlCreate").checked),
     insert:!($("jsqlInsert")&&!$("jsqlInsert").checked),
     drop:!!($("jsqlDrop")&&$("jsqlDrop").checked),
     multi:!($("jsqlMulti")&&!$("jsqlMulti").checked)
   });
 }});
