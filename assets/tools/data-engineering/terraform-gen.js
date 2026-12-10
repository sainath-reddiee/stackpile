/* Stackpile tool: terraform-gen (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("terraform-gen",{id:"terraform-gen",cat:"Data Engineering",name:"Terraform — Snowflake Generator",desc:"Generate Terraform for a Snowflake database, warehouse and role — infrastructure as code for the platform, in-house.",
 sample:"ANALYTICS | COMPUTE_WH | MEDIUM | DATA_ENGINEER",
 run:function(inp){
   var p=inp.split("|").map(function(x){return x.trim();});
   if(p.length<4)throw new Error("Use: DATABASE | WAREHOUSE | SIZE | ROLE");
   return 'resource "snowflake_database" "this" {\n  name = "'+p[0]+'"\n}\n\nresource "snowflake_warehouse" "this" {\n  name            = "'+p[1]+'"\n  warehouse_size  = "'+p[2]+'"\n  auto_suspend    = 60\n  auto_resume     = true\n  initially_suspended = true\n}\n\nresource "snowflake_account_role" "this" {\n  name = "'+p[3]+'"\n}';
 }});
