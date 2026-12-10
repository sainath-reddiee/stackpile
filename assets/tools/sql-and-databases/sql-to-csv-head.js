/* Stackpile tool: sql-to-csv-head (SQL & Databases). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("sql-to-csv-head",{id:"sql-to-csv-head",cat:"SQL & Databases",name:"Connection String Builder",desc:"Build Postgres / Snowflake / JDBC connection strings from parts — no more hunting the format at 2am.",
 sample:"postgres | db.example.com | 5432 | analytics | data_user",
 run:function(inp){
   var p=inp.split("|").map(function(x){return x.trim();});
   if(p.length<5)throw new Error("Use: type (postgres|snowflake) | host/account | port/db | database | user");
   if(/^snow/i.test(p[0]))return "snowflake://"+p[4]+"@"+p[1]+"/"+p[3]+"?warehouse=COMPUTE_WH\n\nJDBC: jdbc:snowflake://"+p[1]+".snowflakecomputing.com/?db="+p[3]+"&user="+p[4];
   return "postgresql://"+p[4]+":<password>@"+p[1]+":"+p[2]+"/"+p[3]+"\n\nJDBC: jdbc:postgresql://"+p[1]+":"+p[2]+"/"+p[3]+"?user="+p[4];
 }});
