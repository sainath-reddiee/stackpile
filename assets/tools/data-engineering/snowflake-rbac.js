/* Stackpile tool: snowflake-rbac (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("snowflake-rbac",{id:"snowflake-rbac",cat:"Data Engineering",name:"Snowflake RBAC Grants Generator",desc:"Generate least-privilege Snowflake GRANT statements for a role — schema usage, table privileges, future grants and warehouse usage.",
 sample:"analyst | analytics.marts | select | compute_wh",
 run:function(inp){var p=inp.split("|").map(function(x){return x.trim();});if(p.length<3)throw new Error("Use: role | database.schema | privileges (comma list) | warehouse (optional)");var role=p[0].toUpperCase(),parts=p[1].split("."),db=(parts[0]||"").toUpperCase(),sch=(parts[1]||"PUBLIC").toUpperCase(),privs=p[2].split(",").map(function(x){return x.trim().toUpperCase();}).filter(Boolean),wh=(p[3]||"").toUpperCase();
if(parts.length>2)throw new Error("Use database.schema (two parts) — got '"+p[1]+"'. Grants here are schema-scoped; a table name would be silently dropped.");
[role,db,sch,wh].forEach(function(id){if(id&&!/^[A-Z_][A-Z0-9_$]*$/.test(id))throw new Error("'"+id+"' is not a plain Snowflake identifier.");});
if(!privs.length)throw new Error("List at least one privilege, e.g. select.");
var KNOWN={SELECT:1,INSERT:1,UPDATE:1,DELETE:1,TRUNCATE:1,REFERENCES:1,"ALL PRIVILEGES":1,OWNERSHIP:1};
privs.forEach(function(pr){if(!KNOWN[pr])throw new Error("Unknown privilege '"+pr+"' — use select, insert, update, delete, truncate or references.");});
privs=privs.filter(function(pr,i){return privs.indexOf(pr)===i;});var out=["-- Least-privilege grants for role "+role+" on "+db+"."+sch,"create role if not exists "+role+";","grant usage on database "+db+" to role "+role+";","grant usage on schema "+db+"."+sch+" to role "+role+";"];privs.forEach(function(pr){
  if(pr==="ALL PRIVILEGES"||pr==="OWNERSHIP")out.push("-- ⚠ "+pr+" is not least-privilege — it is emitted because you asked for it; prefer named privileges (select/insert/…) for analyst roles.");
  out.push("grant "+pr+" on all tables in schema "+db+"."+sch+" to role "+role+";");
  out.push("grant "+pr+" on future tables in schema "+db+"."+sch+" to role "+role+";");
  if(pr==="SELECT"||pr==="ALL PRIVILEGES"||pr==="REFERENCES"){
    out.push("grant "+pr+" on all views in schema "+db+"."+sch+" to role "+role+";");
    out.push("grant "+pr+" on future views in schema "+db+"."+sch+" to role "+role+";");
  }
});if(wh)out.push("grant usage on warehouse "+wh+" to role "+role+";");out.push("","-- Role hierarchy — the pattern that scales past one schema:","-- ACCESS roles (like "+role+" above) hold the object grants and nothing else.","-- FUNCTIONAL roles (e.g. ANALYST, DATA_ENGINEER) hold no object grants at all;","-- they inherit access roles, and people are granted functional roles only:","--   create role if not exists ANALYST;","--   grant role "+role+" to role ANALYST;","--   grant role ANALYST to user <name>;","-- SYSADMIN owns the functional roles; SECURITYADMIN owns grants. New access =","-- one new access role + one grant to a functional role — never grants to users.","","-- Then assign people, never the other way round:","-- grant role "+role+" to user <name>;","-- Keep ACCOUNTADMIN out of day-to-day work; audit usage with ACCESS_HISTORY monthly.");return out.join("\n");}});
