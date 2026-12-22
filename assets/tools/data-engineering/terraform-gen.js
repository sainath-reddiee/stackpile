/* Stackpile tool: terraform-gen (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("terraform-gen",{id:"terraform-gen",cat:"Data Engineering",name:"Terraform — Snowflake Generator",desc:"Generate Terraform for a Snowflake database, warehouse and role — infrastructure as code for the platform, in-house.",
 sample:"ANALYTICS | COMPUTE_WH | MEDIUM | DATA_ENGINEER",
 run:function(inp){
   /* DATABASE | WAREHOUSE | SIZE | ROLE [| SCHEMA [| key=value, …]]
      Options: auto_suspend=60, statement_timeout=3600, multi_cluster=1-3,
               resource_monitor=NAME, provider_version=~> 1.0, grants=read|write|none */
   var p=String(inp||"").split("|").map(function(x){return x.trim();});
   if(p.length<4||p.slice(0,4).some(function(x){return !x;}))
     throw new Error("Use: DATABASE | WAREHOUSE | SIZE | ROLE  (optionally | SCHEMA | auto_suspend=60, grants=write, multi_cluster=1-3)");
   if(p.length>6)throw new Error("Too many fields ("+p.length+") — format is DATABASE | WAREHOUSE | SIZE | ROLE | SCHEMA | options. Extra fields are never silently ignored.");
   var SIZES={XSMALL:"X-SMALL","X-SMALL":"X-SMALL",SMALL:"SMALL",MEDIUM:"MEDIUM",LARGE:"LARGE",XLARGE:"X-LARGE","X-LARGE":"X-LARGE","2X-LARGE":"2X-LARGE","3X-LARGE":"3X-LARGE","4X-LARGE":"4X-LARGE","5X-LARGE":"5X-LARGE","6X-LARGE":"6X-LARGE"};
   var size=SIZES[p[2].toUpperCase().replace(/\s+/g,"")];
   if(!size)throw new Error("Warehouse size '"+p[2]+"' is not a Snowflake size — use X-SMALL, SMALL, MEDIUM, LARGE, X-LARGE … 6X-LARGE.");
   function ident(id,what){
     if(!/^[A-Za-z_][\w$]*$/.test(id))throw new Error(what+" '"+id+"' is not a plain Snowflake identifier.");
     if(id.length>255)throw new Error(what+" '"+id.slice(0,30)+"…' exceeds Snowflake's 255-char identifier limit.");
     return id;
   }
   var db=ident(p[0],"Database"),wh=ident(p[1],"Warehouse"),role=ident(p[3],"Role");
   var schema=p[4]?ident(p[4],"Schema"):"PUBLIC";
   var opt={auto_suspend:"60",grants:"write",provider_version:"~> 1.0"};
   if(p[5]){
     p[5].split(",").map(function(x){return x.trim();}).filter(Boolean).forEach(function(kv){
       var m=kv.match(/^([a-z_]+)\s*=\s*(.+)$/);
       if(!m)throw new Error("Option '"+kv+"' — use key=value, e.g. auto_suspend=120, grants=read");
       var k=m[1],v=m[2].trim();
       if(["auto_suspend","statement_timeout","multi_cluster","resource_monitor","provider_version","grants"].indexOf(k)<0)
         throw new Error("Unknown option '"+k+"' — supported: auto_suspend, statement_timeout, multi_cluster, resource_monitor, provider_version, grants.");
       if(k in opt&&opt[k]!==v&&k!=="auto_suspend"&&k!=="grants"&&k!=="provider_version")throw new Error("Option '"+k+"' given twice.");
       opt[k]=v;
     });
   }
   function intOpt(k,min,max){
     if(!/^\d+$/.test(opt[k]))throw new Error("Option "+k+" must be a whole number — got '"+opt[k]+"'.");
     var v=parseInt(opt[k],10);
     if(v<min||v>max)throw new Error("Option "+k+" must be between "+min+" and "+max+" — got "+v+".");
     return v;
   }
   var autoSuspend=intOpt("auto_suspend",0,86400);
   var timeout=opt.statement_timeout!==undefined?intOpt("statement_timeout",0,604800):null;
   var mcMin=null,mcMax=null;
   if(opt.multi_cluster!==undefined){
     var mm=opt.multi_cluster.match(/^(\d+)\s*-\s*(\d+)$/);
     if(!mm)throw new Error("Option multi_cluster must look like multi_cluster=1-3 — got '"+opt.multi_cluster+"'.");
     mcMin=parseInt(mm[1],10);mcMax=parseInt(mm[2],10);
     if(mcMin<1||mcMax>10||mcMax<mcMin)throw new Error("multi_cluster range "+mcMin+"-"+mcMax+" is invalid — Snowflake allows min 1, max 10, max >= min.");
   }
   if(opt.resource_monitor!==undefined)ident(opt.resource_monitor,"Resource monitor");
   if(!/^(~>|>=|<=|=)?\s*\d+\.\d+(\.\d+)?$/.test(opt.provider_version))
     throw new Error("provider_version '"+opt.provider_version+"' — use a constraint like ~> 1.0 or >= 0.100.0.");
   if(["read","write","none"].indexOf(opt.grants)<0)
     throw new Error("grants must be read, write or none — got '"+opt.grants+"'.");
   var L=[];
   L.push("terraform {",
          "  required_providers {",
          "    snowflake = {",
          '      source  = "snowflakedb/snowflake"',
          '      version = "'+opt.provider_version+'"',
          "    }",
          "  }",
          "}",
          "",
          "# Auth via environment (SNOWFLAKE_ACCOUNT / SNOWFLAKE_USER / key-pair) — never hardcode credentials.",
          'provider "snowflake" {}',
          "",
          'resource "snowflake_database" "this" {',
          '  name = "'+db+'"',
          "}",
          "",
          'resource "snowflake_schema" "this" {',
          "  database = snowflake_database.this.name",
          '  name     = "'+schema+'"',
          "}",
          "",
          'resource "snowflake_warehouse" "this" {',
          '  name                = "'+wh+'"',
          '  warehouse_size      = "'+size+'"',
          "  auto_suspend        = "+autoSuspend,
          "  auto_resume         = true",
          "  initially_suspended = true");
   if(mcMin!==null)L.push("  min_cluster_count   = "+mcMin,
                           "  max_cluster_count   = "+mcMax,
                           '  scaling_policy      = "STANDARD"');
   if(timeout!==null)L.push("  statement_timeout_in_seconds = "+timeout);
   if(opt.resource_monitor)L.push('  resource_monitor    = "'+opt.resource_monitor+'"  # must already exist (created by ACCOUNTADMIN)');
   L.push("}",
          "",
          'resource "snowflake_account_role" "this" {',
          '  name = "'+role+'"',
          "}");
   if(opt.grants!=="none"){
     var write=opt.grants==="write";
     L.push("",
       "# Grants so "+role+" can actually use what was created beside it ("+opt.grants+" access).",
       'resource "snowflake_grant_privileges_to_account_role" "db_usage" {',
       "  account_role_name = snowflake_account_role.this.name",
       '  privileges        = ["USAGE"]',
       "  on_account_object {",
       '    object_type = "DATABASE"',
       "    object_name = snowflake_database.this.name",
       "  }",
       "}",
       "",
       'resource "snowflake_grant_privileges_to_account_role" "schema" {',
       "  account_role_name = snowflake_account_role.this.name",
       '  privileges        = ['+(write?'"USAGE", "CREATE TABLE", "CREATE VIEW"':'"USAGE"')+"]",
       "  on_schema {",
       "    schema_name = \"${snowflake_database.this.name}.${snowflake_schema.this.name}\"",
       "  }",
       "}",
       "",
       'resource "snowflake_grant_privileges_to_account_role" "future_tables" {',
       "  account_role_name = snowflake_account_role.this.name",
       '  privileges        = ['+(write?'"SELECT", "INSERT", "UPDATE", "DELETE"':'"SELECT"')+"]",
       "  on_schema_object {",
       '    future {',
       '      object_type_plural = "TABLES"',
       "      in_schema          = \"${snowflake_database.this.name}.${snowflake_schema.this.name}\"",
       "    }",
       "  }",
       "}",
       "",
       'resource "snowflake_grant_privileges_to_account_role" "warehouse_usage" {',
       "  account_role_name = snowflake_account_role.this.name",
       '  privileges        = ["USAGE"]',
       "  on_account_object {",
       '    object_type = "WAREHOUSE"',
       "    object_name = snowflake_warehouse.this.name",
       "  }",
       "}");
   }else{
     L.push("","# grants=none: "+role+" is created with no privileges — grant explicitly before anyone uses it.");
   }
   return L.join("\n");
 }});
