/* Stackpile tool: sql-to-csv-head (SQL & Databases). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("sql-to-csv-head",{id:"sql-to-csv-head",cat:"SQL & Databases",name:"Connection String Builder",desc:"Build Postgres / Snowflake / JDBC connection strings from parts — no more hunting the format at 2am.",
 sample:"postgres | db.example.com | 5432 | analytics | data_user",
 run:function(inp){
   var p=inp.split("|").map(function(x){return x.trim();});
   if(p.length<5)throw new Error("Use: type (postgres|snowflake) | host/account | port/db | database | user | warehouse (snowflake, optional) | schema (optional)");
   var user=encodeURIComponent(p[4]);
   if(/^snow/i.test(p[0])){
     var wh=p[5]||"COMPUTE_WH",sch=p[6]||"";
     var qs="warehouse="+encodeURIComponent(wh)+(sch?"&schema="+encodeURIComponent(sch):"");
     return "snowflake://"+user+"@"+p[1]+"/"+p[3]+"?"+qs+"\n\nJDBC: jdbc:snowflake://"+p[1]+".snowflakecomputing.com/?db="+encodeURIComponent(p[3])+"&user="+user+"&"+qs+"\n\n-- Warehouse defaults to COMPUTE_WH only because none was given — add it as the 6th field (and schema as the 7th) if yours differs. Passwords belong in a secret store / key-pair auth, not in this string.";
   }
   return "postgresql://"+user+":<password>@"+p[1]+":"+p[2]+"/"+p[3]+"\n\nJDBC: jdbc:postgresql://"+p[1]+":"+p[2]+"/"+p[3]+"?user="+user;
 }});
