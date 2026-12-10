/* Stackpile tool: json-sql (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("json-sql",{id:"json-sql",cat:"Data & Formats",name:"JSON → SQL",desc:"Convert a JSON object or array of records into real SQL: nested objects flatten (customer.name → customer_name), types are inferred across every row, identifiers are quoted, and you get CREATE TABLE, INSERT, or both for PostgreSQL, MySQL, SQLite, SQL Server or Snowflake. Nothing is uploaded.",
 sample:'[{"id":1,"customer":{"name":"Asha","city":"Pune"},"total":249.5,"paid":true,"tags":["etl","night"],"placed_on":"2026-12-01","note":"it\'s fine"}]',
 extras:'<div class="sf-row"><div><label class="f" for="jsqlTable">Table name</label><input type="text" id="jsqlTable" value="orders"></div><div><label class="f" for="jsqlDialect">Dialect</label><select id="jsqlDialect"><option value="postgres" selected>PostgreSQL</option><option value="mysql">MySQL</option><option value="sqlite">SQLite</option><option value="sqlserver">SQL Server</option><option value="snowflake">Snowflake</option></select></div></div><label class="check"><input type="checkbox" id="jsqlFlat" checked> Flatten nested objects</label><label class="check"><input type="checkbox" id="jsqlCreate" checked> CREATE TABLE</label><label class="check"><input type="checkbox" id="jsqlInsert"> INSERT rows</label><label class="check"><input type="checkbox" id="jsqlMulti" checked> Multi-row INSERT (100 per statement)</label><label class="check"><input type="checkbox" id="jsqlDrop"> DROP TABLE IF EXISTS first</label>',
 run:function(inp){
   return jsonRecordsToSql(inp,{
     table:($("jsqlTable")&&$("jsqlTable").value)||"orders",
     dialect:($("jsqlDialect")&&$("jsqlDialect").value)||"postgres",
     flatten:!($("jsqlFlat")&&!$("jsqlFlat").checked),
     create:!($("jsqlCreate")&&!$("jsqlCreate").checked),
     insert:!!($("jsqlInsert")&&$("jsqlInsert").checked),
     drop:!!($("jsqlDrop")&&$("jsqlDrop").checked),
     multi:!($("jsqlMulti")&&!$("jsqlMulti").checked)
   });
 }});
