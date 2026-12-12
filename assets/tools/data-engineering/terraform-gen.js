/* Stackpile tool: terraform-gen (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("terraform-gen",{id:"terraform-gen",cat:"Data Engineering",name:"Terraform — Snowflake Generator",desc:"Generate Terraform for a Snowflake database, warehouse and role — infrastructure as code for the platform, in-house.",
 sample:"ANALYTICS | COMPUTE_WH | MEDIUM | DATA_ENGINEER",
 run:function(inp){
   var p=inp.split("|").map(function(x){return x.trim();});
   if(p.length<4)throw new Error("Use: DATABASE | WAREHOUSE | SIZE | ROLE");
   var SIZES={XSMALL:"X-SMALL","X-SMALL":"X-SMALL",SMALL:"SMALL",MEDIUM:"MEDIUM",LARGE:"LARGE",XLARGE:"X-LARGE","X-LARGE":"X-LARGE","2X-LARGE":"2X-LARGE","3X-LARGE":"3X-LARGE","4X-LARGE":"4X-LARGE","5X-LARGE":"5X-LARGE","6X-LARGE":"6X-LARGE"};
   var size=SIZES[p[2].toUpperCase().replace(/\s+/g,"")];
   if(!size)throw new Error("Warehouse size '"+p[2]+"' is not a Snowflake size — use X-SMALL, SMALL, MEDIUM, LARGE, X-LARGE … 6X-LARGE.");
   [p[0],p[1],p[3]].forEach(function(id){if(!/^[A-Za-z_][\w$]*$/.test(id))throw new Error("'"+id+"' is not a plain Snowflake identifier.");});
   p[2]=size;
   return 'resource "snowflake_database" "this" {\n  name = "'+p[0]+'"\n}\n\nresource "snowflake_warehouse" "this" {\n  name            = "'+p[1]+'"\n  warehouse_size  = "'+p[2]+'"\n  auto_suspend    = 60\n  auto_resume     = true\n  initially_suspended = true\n}\n\nresource "snowflake_account_role" "this" {\n  name = "'+p[3]+'"\n}';
 }});
