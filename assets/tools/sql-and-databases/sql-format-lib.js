/* Stackpile tool: sql-format-lib (SQL & Databases). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("sql-format-lib",{id:"sql-format-lib",cat:"SQL & Databases",name:"SQL Formatter — sql-formatter Library (16 Dialects)",desc:"The widely-used sql-formatter JavaScript library itself (v12.2.0, MIT), loaded from the jsDelivr CDN on first Run — a second, independent SQL formatter alongside the hub's in-house one, with the dialect breadth the library is known for: Standard SQL, BigQuery, PostgreSQL, MySQL, MariaDB, Snowflake, Trino, Spark, Hive, SQLite, PL/SQL (Oracle), Transact-SQL, Db2, Redshift, N1QL (Couchbase) and SingleStoreDB. Keyword casing, indent width and standard/tabular indent styles are the library's own options. Parse errors are the library's own messages.",
 sample:"select c.id, c.name, count(o.id) as orders, sum(o.total) as revenue from customers c left join orders o on o.customer_id = c.id where c.active = 1 group by c.id, c.name having count(o.id) > 0 order by revenue desc limit 10",
 engineDl:"sql-formatter library (~230 KB)",
 extras:'<div class="row"><div><label class="f" for="sqDialect">Dialect</label><select id="sqDialect"><option value="sql">Standard SQL</option><option value="bigquery">BigQuery</option><option value="postgresql">PostgreSQL</option><option value="mysql">MySQL</option><option value="mariadb">MariaDB</option><option value="snowflake" selected>Snowflake</option><option value="trino">Trino / Presto</option><option value="spark">Spark SQL</option><option value="hive">Hive</option><option value="sqlite">SQLite</option><option value="plsql">PL/SQL (Oracle)</option><option value="transactsql">Transact-SQL (SQL Server)</option><option value="db2">Db2</option><option value="redshift">Redshift</option><option value="n1ql">N1QL (Couchbase)</option><option value="singlestoredb">SingleStoreDB</option></select></div><div><label class="f" for="sqKwCase">Keyword case</label><select id="sqKwCase"><option value="upper">UPPERCASE</option><option value="lower">lowercase</option><option value="preserve">Preserve</option></select></div><div><label class="f" for="sqIndentStyle">Indent style</label><select id="sqIndentStyle"><option value="standard">Standard</option><option value="tabular">Tabular</option></select></div><div><label class="f" for="sqIndent">Indent</label><select id="sqIndent"><option value="2">2 spaces</option><option value="4">4 spaces</option><option value="tab">Tabs</option></select></div></div>',
 run:function(inp){
   if(!inp.trim())throw new Error("Paste some SQL first.");
   var dialect=($("sqDialect")&&$("sqDialect").value)||"sql";
   var kw=($("sqKwCase")&&$("sqKwCase").value)||"upper";
   var style=($("sqIndentStyle")&&$("sqIndentStyle").value)||"standard";
   var ind=($("sqIndent")&&$("sqIndent").value)||"2";
   return fmtSqlLib().then(function(sf){
     var opts={language:dialect,keywordCase:kw,indentStyle:style};
     if(ind==="tab")opts.useTabs=true;else opts.tabWidth=parseInt(ind,10);
     try{return sf.format(inp,opts);}
     catch(e){throw new Error("sql-formatter — "+(e&&e.message?e.message:e));}
   });
 }});
