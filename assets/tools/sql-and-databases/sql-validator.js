/* Stackpile tool: sql-validator (SQL & Databases). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("sql-validator",{id:"sql-validator",cat:"SQL & Databases",name:"SQL Validator & Lint",desc:"Structural validation with positions: unbalanced parentheses, unterminated strings and comments, trailing commas and doubled commas are reported with line and column; SELECT *, UPDATE/DELETE without WHERE and DROP statements get warnings. Pick the dialect so dollar-quoted strings and quoted identifiers tokenise correctly.",
 sample:"SELECT customer_id, total, FROM orders WHERE note = 'unterminated AND (total > 0",
 extras:'<div class="sf-row"><div><label class="f" for="svDialect">Dialect</label><select id="svDialect"><option value="snowflake" selected>Snowflake</option><option value="tsql">T-SQL (SQL Server)</option><option value="postgresql">PostgreSQL</option><option value="mysql">MySQL</option><option value="sqlite">SQLite</option><option value="standard">Standard SQL</option></select></div></div>',
 run:function(inp){
   if(!inp.trim())throw new Error("Paste some SQL to validate first.");
   return sqlValidate(inp,($("svDialect")&&$("svDialect").value)||"snowflake");
 }});
