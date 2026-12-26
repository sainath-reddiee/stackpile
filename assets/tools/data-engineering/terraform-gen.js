/* Stackpile tool: terraform-gen (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("terraform-gen",{id:"terraform-gen",cat:"Data Engineering",name:"Terraform — Snowflake Generator",desc:"Generate Terraform for a Snowflake database, warehouse and role — infrastructure as code for the platform, in-house.",
 sample:"ANALYTICS | COMPUTE_WH | MEDIUM | DATA_ENGINEER",
 extras:'<div class="row"><div><label class="f" for="tfBackend">State backend</label><select id="tfBackend"><option value="none">None (local state — guidance only)</option><option value="s3">S3 + lockfile</option><option value="gcs">GCS</option><option value="azurerm">AzureRM</option><option value="remote">HCP Terraform (remote)</option></select></div><div><label class="f" for="tfLayout">Layout</label><select id="tfLayout"><option value="flat">Flat (single root module)</option><option value="module">Module (root call + module files)</option></select></div></div><p class="hint">Snowflake: DATABASE | WAREHOUSE | SIZE | ROLE. BigQuery: bigquery | project | dataset | location. AWS: aws | bucket | glue_database | region.</p>',
 run:function(inp){
   /* Snowflake: DATABASE | WAREHOUSE | SIZE | ROLE [| SCHEMA [| options]]
      BigQuery:  bigquery | project-id | dataset_id | LOCATION [| options]
      AWS:       aws | bucket-name | glue_database | region [| options]
      Common options: backend=none|s3|gcs|azurerm|remote, layout=flat|module,
      grants=read|write|none, provider_version=~> 1.0
      Snowflake: auto_suspend, statement_timeout, multi_cluster, resource_monitor
      BigQuery: partition_expiration_days, table_expiration_days, kms_key
      AWS: lifecycle_days, storage_class=STANDARD_IA|GLACIER, athena=true|false */
   function ctl(id){try{var e=$(id);return e&&e.value?String(e.value):"";}catch(x){return "";}}
   var detectedNote=null;
   (function(){
     var raw=String(inp||"");
     if(raw.indexOf("|")>=0)return;
     var kv={},hasKv=false;
     raw.split(/\r?\n/).forEach(function(line){
       var m=line.match(/^\s*([a-z_]+)\s*[:=]\s*(\S+)\s*$/i);
       if(m){kv[m[1].toLowerCase()]=m[2];hasKv=true;}
     });
     if(hasKv&&(kv.database||kv.warehouse||kv.role||kv.project||kv.bucket)){
       if(kv.project||kv.dataset){inp="bigquery | "+(kv.project||"")+" | "+(kv.dataset||"")+" | "+(kv.location||"US");
         detectedNote="# Detected: key=value lines (BigQuery) — converted to bigquery | project | dataset | location.";}
       else if(kv.bucket||kv.glue_database){inp="aws | "+(kv.bucket||"")+" | "+(kv.glue_database||kv.glue||"")+" | "+(kv.region||"us-east-1");
         detectedNote="# Detected: key=value lines (AWS) — converted to aws | bucket | glue_database | region.";}
       else{inp=[kv.database||"",kv.warehouse||"",kv.size||kv.warehouse_size||"",kv.role||""].join(" | ")+(kv.schema?" | "+kv.schema:"");
         detectedNote="# Detected: key=value lines — converted to DATABASE | WAREHOUSE | SIZE | ROLE"+(kv.schema?" | SCHEMA":"")+".";}
       return;
     }
     if(/create\s+(database|warehouse|role|schema)\b/i.test(raw)){
       function grab(re){var m=raw.match(re);return m?m[1]:null;}
       var db=grab(/create\s+(?:or\s+replace\s+)?database\s+(?:if\s+not\s+exists\s+)?([A-Za-z_][\w$]*)/i);
       var wh=grab(/create\s+(?:or\s+replace\s+)?warehouse\s+(?:if\s+not\s+exists\s+)?([A-Za-z_][\w$]*)/i);
       var size=grab(/warehouse_size\s*=\s*'?([A-Za-z0-9-]+)'?/i);
       var role=grab(/create\s+(?:or\s+replace\s+)?(?:account\s+)?role\s+(?:if\s+not\s+exists\s+)?([A-Za-z_][\w$]*)/i);
       var sch=grab(/create\s+(?:or\s+replace\s+)?schema\s+(?:if\s+not\s+exists\s+)?(?:[A-Za-z_][\w$]*\.)?([A-Za-z_][\w$]*)/i);
       var missing=[];if(!db)missing.push("CREATE DATABASE <name>");if(!wh)missing.push("CREATE WAREHOUSE <name>");
       if(!size)missing.push("WAREHOUSE_SIZE = <size>");if(!role)missing.push("CREATE ROLE <name>");
       if(missing.length)throw new Error("Detected Snowflake DDL but missing: "+missing.join(", ")+". Add those statements, or use: DATABASE | WAREHOUSE | SIZE | ROLE.");
       inp=[db,wh,size,role].join(" | ")+(sch?" | "+sch:"");
       detectedNote="# Detected: CREATE DATABASE/WAREHOUSE/ROLE DDL — converted to DATABASE | WAREHOUSE | SIZE | ROLE"+(sch?" | SCHEMA":"")+".";
       return;
     }
     if(/\bdatabase\b/i.test(raw)&&/\bwarehouse\b/i.test(raw)){
       function lab(name){var m=raw.match(new RegExp(name+"\\s*[:=]?\\s*([A-Za-z_][\\w$-]*)","i"));return m?m[1]:null;}
       var d2=lab("database"),w2=lab("warehouse"),s2=lab("size"),r2=lab("role"),sc2=lab("schema");
       if(d2&&w2&&s2&&r2){inp=[d2,w2,s2,r2].join(" | ")+(sc2?" | "+sc2:"");
         detectedNote="# Detected: labelled plain English — converted to DATABASE | WAREHOUSE | SIZE | ROLE"+(sc2?" | SCHEMA":"")+".";}
     }
   })();
   var p=String(inp||"").split("|").map(function(x){return x.trim();});
   var platform="snowflake";
   if(/^(bigquery|aws)$/i.test(p[0]||"")){platform=p[0].toLowerCase();p=p.slice(1);}
   function parseOpts(str,allowed,defaults){
     var opt={},seen={};for(var k in defaults)opt[k]=defaults[k];
     if(str){str.split(",").map(function(x){return x.trim();}).filter(Boolean).forEach(function(kv){
       var m=kv.match(/^([a-z_]+)\s*=\s*(.+)$/);
       if(!m)throw new Error("Option '"+kv+"' — use key=value, e.g. grants=read, backend=s3");
       if(allowed.indexOf(m[1])<0)throw new Error("Unknown option '"+m[1]+"' for "+platform+" — supported: "+allowed.join(", ")+".");
       if(seen[m[1]])throw new Error("Option '"+m[1]+"' given twice — keep one value; the later one was not silently kept.");
       seen[m[1]]=1;
       opt[m[1]]=m[2].trim();});}
     return opt;
   }
   function common(opt){
     opt.backend=opt.backend||ctl("tfBackend")||"none";
     opt.layout=opt.layout||ctl("tfLayout")||"flat";
     if(["none","s3","gcs","azurerm","remote"].indexOf(opt.backend)<0)throw new Error("backend must be none, s3, gcs, azurerm or remote — got '"+opt.backend+"'.");
     if(["flat","module"].indexOf(opt.layout)<0)throw new Error("layout must be flat or module — got '"+opt.layout+"'.");
     if(opt.grants!==undefined&&["read","write","none"].indexOf(opt.grants)<0)throw new Error("grants must be read, write or none — got '"+opt.grants+"'.");
     if(opt.provider_version!==undefined&&!/^(~>|>=|<=|=)?\s*\d+\.\d+(\.\d+)?$/.test(opt.provider_version))
       throw new Error("provider_version '"+opt.provider_version+"' — use a constraint like ~> 1.0 or >= 0.100.0.");
     return opt;
   }
   function backendBlock(opt,bucketHint){
     bucketHint=String(bucketHint).toLowerCase().replace(/[^a-z0-9-]/g,"-").replace(/-+/g,"-").slice(0,63).replace(/^-+|-+$/g,"");
     if(opt.backend==="none")return ["","# State: local terraform.tfstate for now. Before a team touches this, move state",
       "# to a remote backend with locking (backend=s3|gcs|azurerm|remote) and never commit tfstate."];
     var L=["","  # Create the state store FIRST (outside this config), then terraform init -migrate-state."];
     if(opt.backend==="s3")L.push('  backend "s3" {','    bucket       = "'+bucketHint+'"  # TODO: your existing state bucket','    key          = "data-platform/terraform.tfstate"','    region       = "us-east-1"  # TODO','    encrypt      = true','    use_lockfile = true  # S3 native locking (Terraform >= 1.10); older: dynamodb_table','  }');
     else if(opt.backend==="gcs")L.push('  backend "gcs" {','    bucket = "'+bucketHint+'"  # TODO: your existing state bucket','    prefix = "data-platform"','  }');
     else if(opt.backend==="azurerm")L.push('  backend "azurerm" {','    resource_group_name  = "rg-terraform-state"  # TODO','    storage_account_name = "'+bucketHint.replace(/-/g,"").slice(0,24)+'"  # TODO: 3-24 lowercase letters/digits, globally unique','    container_name       = "tfstate"','    key                  = "data-platform.tfstate"','  }');
     else L.push('  cloud {','    organization = "your-org"  # TODO','    workspaces { name = "data-platform" }','  }');
     return L;
   }
   function finish(L,opt,vars,outs,moduleName,moduleArgs){
     if(detectedNote)L.unshift(detectedNote,"");
     L.push("","# --- variables.tf ---");
     vars.forEach(function(v){L.push('variable "'+v[0]+'" {','  type    = string','  default = "'+v[1]+'"',"}" ,"");});
     L.push("# --- outputs.tf ---");
     outs.forEach(function(o){L.push('output "'+o[0]+'" {','  value = '+o[1],"}" ,"");});
     if(opt.layout==="module"){
       L.push("# --- root main.tf (module layout: resources above live in modules/"+moduleName+"/) ---",
         'module "'+moduleName.replace(/-/g,"_")+'" {','  source = "./modules/'+moduleName+'"');
       moduleArgs.forEach(function(a){L.push("  "+a);});
       L.push("}","# Move the resource blocks into modules/"+moduleName+"/main.tf, variables into its",
         "# variables.tf (drop defaults there), outputs into its outputs.tf; keep backend + provider in root.");
     }
     return L.join("\n");
   }
   function intOpt(opt,k,min,max){
     if(!/^\d+$/.test(opt[k]))throw new Error("Option "+k+" must be a whole number — got '"+opt[k]+"'.");
     var v=parseInt(opt[k],10);
     if(v<min||v>max)throw new Error("Option "+k+" must be between "+min+" and "+max+" — got "+v+".");
     return v;
   }

   if(platform==="bigquery"){
     if(p.length<3||p.slice(0,3).some(function(x){return !x;}))
       throw new Error("Use: bigquery | project-id | dataset_id | LOCATION  (optionally | grants=write, backend=gcs)");
     if(p.length>4)throw new Error("Too many fields ("+p.length+") — format is bigquery | project | dataset | location | options.");
     var project=p[0],dataset=p[1],loc=/^(us|eu)$/i.test(p[2]||"US")?(p[2]||"US").toUpperCase():(p[2]||"US");
     if(!/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(project))throw new Error("Project '"+project+"' is not a GCP project id (lowercase letters/digits/hyphens, 6-30 chars).");
     if(!/^[A-Za-z_][A-Za-z0-9_]{0,1023}$/.test(dataset))throw new Error("Dataset '"+dataset+"' — BigQuery dataset ids are letters/digits/underscores only (no hyphens).");
     if(!/^(US|EU)$/.test(loc)&&!/^[a-z]+-[a-z]+\d$/.test(loc))throw new Error("Location '"+p[2]+"' — use US, EU or a region like asia-south1.");
     var bo=common(parseOpts(p[3],["backend","layout","grants","provider_version","partition_expiration_days","table_expiration_days","kms_key"],
       {grants:"write",provider_version:"~> 6.0"}));
     var L=["terraform {","  required_providers {","    google = {",'      source  = "hashicorp/google"','      version = "'+bo.provider_version+'"',"    }","  }"]
       .concat(backendBlock(bo,project+"-tfstate")).concat(["}","",
       "# Auth via ADC (gcloud auth application-default login / GOOGLE_APPLICATION_CREDENTIALS) — never hardcode keys.",
       'provider "google" {','  project = "'+project+'"','  region  = "'+(loc==="US"?"us-central1":loc==="EU"?"europe-west1":p[2])+'"'," }".trim(),"",
       'resource "google_bigquery_dataset" "this" {','  dataset_id                 = "'+dataset+'"','  location                   = "'+loc+'"',
       "  delete_contents_on_destroy = false  # guardrail: empty the dataset deliberately, not by accident"]);
     if(bo.partition_expiration_days!==undefined)L.push("  default_partition_expiration_ms = "+(intOpt(bo,"partition_expiration_days",1,36500)*86400000));
     if(bo.table_expiration_days!==undefined)L.push("  default_table_expiration_ms     = "+(intOpt(bo,"table_expiration_days",1,36500)*86400000));
     if(bo.kms_key){if(!/^projects\/[A-Za-z0-9._-]+\/locations\/[A-Za-z0-9._-]+\/keyRings\/[A-Za-z0-9._-]+\/cryptoKeys\/[A-Za-z0-9._-]+$/.test(bo.kms_key))throw new Error("kms_key must be projects/<p>/locations/<l>/keyRings/<r>/cryptoKeys/<k>.");
       L.push("  default_encryption_configuration {",'    kms_key_name = "'+bo.kms_key+'"',"  }");}
     L.push("  labels = { managed_by = \"terraform\" }","}");
     if(bo.grants!=="none"){
       var role=bo.grants==="write"?"roles/bigquery.dataEditor":"roles/bigquery.dataViewer";
       L.push("",'resource "google_service_account" "pipeline" {','  account_id   = "data-pipeline"','  display_name = "Data pipeline ('+dataset+')"'," }".trim(),"",
         'resource "google_bigquery_dataset_iam_member" "pipeline" {','  dataset_id = google_bigquery_dataset.this.dataset_id',
         '  role       = "'+role+'"','  member     = "serviceAccount:${google_service_account.pipeline.email}"'," }".trim(),"",
         "# dataEditor/viewer alone cannot run queries — job creation is project-level:",
         'resource "google_project_iam_member" "pipeline_job_user" {','  project = "'+project+'"',
         '  role    = "roles/bigquery.jobUser"','  member  = "serviceAccount:${google_service_account.pipeline.email}"'," }".trim());
     }else L.push("","# grants=none: dataset only — grant dataEditor/dataViewer + jobUser explicitly before pipelines run.");
     return finish(L,bo,[["project_id",project],["dataset_id",dataset],["location",loc]],
       [["dataset_id","google_bigquery_dataset.this.dataset_id"],["dataset_location","google_bigquery_dataset.this.location"]],
       "bigquery-dataset",['project_id = "'+project+'"','dataset_id = "'+dataset+'"','location   = "'+loc+'"']);
   }

   if(platform==="aws"){
     if(p.length<3||p.slice(0,3).some(function(x){return !x;}))
       throw new Error("Use: aws | bucket-name | glue_database | region  (optionally | grants=write, backend=s3, athena=true)");
     if(p.length>4)throw new Error("Too many fields ("+p.length+") — format is aws | bucket | glue_database | region | options.");
     var bucket=p[0],glue=p[1],region=p[2]||"us-east-1";
     if(!/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/.test(bucket)||/\.\./.test(bucket)||/^\d+\.\d+\.\d+\.\d+$/.test(bucket))
       throw new Error("Bucket '"+bucket+"' breaks S3 naming rules (3-63 chars, lowercase/digits/hyphens/dots, not an IP, no consecutive dots).");
     if(!/^[a-z_][a-z0-9_]{0,254}$/.test(glue))throw new Error("Glue database '"+glue+"' — lowercase letters/digits/underscores only.");
     if(!/^[a-z]{2}(-gov)?-[a-z]+-\d$/.test(region))throw new Error("Region '"+region+"' — use an AWS region like ap-south-1 or us-east-1.");
     var ao=common(parseOpts(p[3],["backend","layout","grants","provider_version","lifecycle_days","storage_class","athena","kms_key"],
       {grants:"write",provider_version:"~> 5.0",lifecycle_days:"90",storage_class:"STANDARD_IA",athena:"false"}));
     if(["STANDARD_IA","GLACIER","GLACIER_IR","DEEP_ARCHIVE"].indexOf(ao.storage_class)<0)throw new Error("storage_class must be STANDARD_IA, GLACIER, GLACIER_IR or DEEP_ARCHIVE — got '"+ao.storage_class+"'.");
     if(["true","false"].indexOf(ao.athena)<0)throw new Error("athena must be true or false — got '"+ao.athena+"'.");
     var lifeDays=intOpt(ao,"lifecycle_days",1,36500);
     if(ao.storage_class.indexOf("IA")>=0&&lifeDays<30)throw new Error("lifecycle_days="+lifeDays+" with "+ao.storage_class+": S3-IA has a 30-day minimum storage duration — transitioning earlier still bills 30 days. Use >= 30.");
     var A=["terraform {","  required_providers {","    aws = {",'      source  = "hashicorp/aws"','      version = "'+ao.provider_version+'"',"    }","  }"]
       .concat(backendBlock(ao,bucket+"-tfstate")).concat(["}","",
       "# Auth via AWS profile / OIDC role assumption — never hardcode access keys.",
       'provider "aws" {','  region = "'+region+'"'," }".trim(),"",
       'resource "aws_s3_bucket" "data" {','  bucket = "'+bucket+'"'," }".trim(),"",
       'resource "aws_s3_bucket_versioning" "data" {','  bucket = aws_s3_bucket.data.id',
       "  versioning_configuration { status = \"Enabled\" }"," }".trim(),"",
       'resource "aws_s3_bucket_server_side_encryption_configuration" "data" {','  bucket = aws_s3_bucket.data.id',
       "  rule {","    apply_server_side_encryption_by_default {",
       '      sse_algorithm = "'+(ao.kms_key?"aws:kms":"AES256")+'"']);
     if(ao.kms_key){if(!/^[A-Za-z0-9:/_+=,.@-]+$/.test(ao.kms_key))throw new Error("kms_key '"+ao.kms_key+"' is not a KMS key id/ARN — quotes and spaces are refused, not stripped.");
       A.push('      kms_master_key_id = "'+ao.kms_key+'"');}
     A.push("    }","    bucket_key_enabled = true","  }"," }".trim(),"",
       'resource "aws_s3_bucket_public_access_block" "data" {','  bucket                  = aws_s3_bucket.data.id',
       "  block_public_acls       = true","  block_public_policy     = true","  ignore_public_acls      = true","  restrict_public_buckets = true"," }".trim(),"",
       'resource "aws_s3_bucket_lifecycle_configuration" "data" {','  bucket = aws_s3_bucket.data.id',
       "  rule {",'    id     = "tier-cold-data"','    status = "Enabled"',"    filter {}",
       "    transition {","      days          = "+lifeDays,'      storage_class = "'+ao.storage_class+'"',"    }",
       "    abort_incomplete_multipart_upload { days_after_initiation = 7 }","  }"," }".trim(),"",
       'resource "aws_glue_catalog_database" "this" {','  name = "'+glue+'"'," }".trim());
     if(ao.grants!=="none"){
       var acts=ao.grants==="write"?'["s3:GetObject", "s3:PutObject", "s3:DeleteObject", "s3:ListBucket"]':'["s3:GetObject", "s3:ListBucket"]';
       A.push("",'resource "aws_iam_role" "pipeline" {','  name = "data-pipeline-'+glue+'"',
         "  assume_role_policy = jsonencode({",'    Version = "2012-10-17"',
         '    Statement = [{ Effect = "Allow", Principal = { Service = "glue.amazonaws.com" }, Action = "sts:AssumeRole" }]',
         "  })"," }".trim(),"",
         'resource "aws_iam_role_policy" "pipeline_s3" {','  role = aws_iam_role.pipeline.id',
         "  policy = jsonencode({",'    Version = "2012-10-17"',
         "    Statement = [{ Effect = \"Allow\", Action = "+acts+",",
         "      Resource = [aws_s3_bucket.data.arn, \"${aws_s3_bucket.data.arn}/*\"] }]",
         "  })"," }".trim());
     }else A.push("","# grants=none: bucket + Glue database only — attach a scoped IAM policy before pipelines run.");
     if(ao.athena==="true")A.push("",'resource "aws_athena_workgroup" "this" {','  name = "'+glue+'"',
       "  configuration {","    enforce_workgroup_configuration    = true",
       "    publish_cloudwatch_metrics_enabled = true","    result_configuration {",
       '      output_location = "s3://${aws_s3_bucket.data.bucket}/athena-results/"',
       "      encryption_configuration { encryption_option = \"SSE_S3\" }","    }","  }"," }".trim());
     return finish(A,ao,[["bucket_name",bucket],["glue_database",glue],["region",region]],
       [["bucket_arn","aws_s3_bucket.data.arn"],["glue_database","aws_glue_catalog_database.this.name"]],
       "aws-data-lake",['bucket_name   = "'+bucket+'"','glue_database = "'+glue+'"','region        = "'+region+'"']);
   }

   /* Snowflake (default, original format) */
   if(p.length<4||p.slice(0,4).some(function(x){return !x;}))
     throw new Error("Use: DATABASE | WAREHOUSE | SIZE | ROLE  (optionally | SCHEMA | auto_suspend=60, grants=write, multi_cluster=1-3) — or prefix bigquery | … / aws | …");
   if(p.length>6)throw new Error("Too many fields ("+p.length+") — format is DATABASE | WAREHOUSE | SIZE | ROLE | SCHEMA | options. Extra fields are never silently ignored.");
   var SIZES={XSMALL:"X-SMALL","X-SMALL":"X-SMALL",SMALL:"SMALL",MEDIUM:"MEDIUM",LARGE:"LARGE",XLARGE:"X-LARGE","X-LARGE":"X-LARGE","2X-LARGE":"2X-LARGE","3X-LARGE":"3X-LARGE","4X-LARGE":"4X-LARGE","5X-LARGE":"5X-LARGE","6X-LARGE":"6X-LARGE","2XLARGE":"2X-LARGE","3XLARGE":"3X-LARGE","4XLARGE":"4X-LARGE","5XLARGE":"5X-LARGE","6XLARGE":"6X-LARGE","EXTRA-LARGE":"X-LARGE","EXTRALARGE":"X-LARGE"};
   var size=SIZES[p[2].toUpperCase().replace(/\s+/g,"")];
   if(!size)throw new Error("Warehouse size '"+p[2]+"' is not a Snowflake size — use X-SMALL, SMALL, MEDIUM, LARGE, X-LARGE … 6X-LARGE.");
   function ident(id,what){
     if(!/^[A-Za-z_][\w$]*$/.test(id))throw new Error(what+" '"+id+"' is not a plain Snowflake identifier.");
     if(id.length>255)throw new Error(what+" '"+id.slice(0,30)+"…' exceeds Snowflake's 255-char identifier limit.");
     return id;
   }
   var db=ident(p[0],"Database"),wh=ident(p[1],"Warehouse"),role=ident(p[3],"Role");
   var schema=p[4]?ident(p[4],"Schema"):"PUBLIC";
   var opt=common(parseOpts(p[5],["auto_suspend","statement_timeout","multi_cluster","resource_monitor","provider_version","grants","backend","layout"],
     {auto_suspend:"60",grants:"write",provider_version:"~> 1.0"}));
   var autoSuspend=intOpt(opt,"auto_suspend",0,86400);
   var timeout=opt.statement_timeout!==undefined?intOpt(opt,"statement_timeout",0,604800):null;
   var mcMin=null,mcMax=null;
   if(opt.multi_cluster!==undefined){
     var mm=opt.multi_cluster.match(/^(\d+)\s*-\s*(\d+)$/);
     if(!mm)throw new Error("Option multi_cluster must look like multi_cluster=1-3 — got '"+opt.multi_cluster+"'.");
     mcMin=parseInt(mm[1],10);mcMax=parseInt(mm[2],10);
     if(mcMin<1||mcMax>10||mcMax<mcMin)throw new Error("multi_cluster range "+mcMin+"-"+mcMax+" is invalid — Snowflake allows min 1, max 10, max >= min.");
   }
   if(opt.resource_monitor!==undefined)ident(opt.resource_monitor,"Resource monitor");
   var L=["terraform {","  required_providers {","    snowflake = {",
          '      source  = "snowflakedb/snowflake"','      version = "'+opt.provider_version+'"',"    }","  }"]
     .concat(backendBlock(opt,db.toLowerCase().replace(/_/g,"-")+"-tfstate")).concat(["}","",
          "# Auth via environment (SNOWFLAKE_ACCOUNT / SNOWFLAKE_USER / key-pair) — never hardcode credentials.",
          'provider "snowflake" {}',"",
          'resource "snowflake_database" "this" {','  name = "'+db+'"'," }".trim(),"",
          (schema.toUpperCase()==="PUBLIC"
            ?"# Schema PUBLIC is auto-created with the database — no snowflake_schema resource (creating it would fail as already-existing); grants below reference it by name."
            :'resource "snowflake_schema" "this" {\n  database = snowflake_database.this.name\n  name     = "'+schema+'"\n}'),
          "",
          'resource "snowflake_warehouse" "this" {','  name                = "'+wh+'"','  warehouse_size      = "'+size+'"',
          "  auto_suspend        = "+autoSuspend,"  auto_resume         = true","  initially_suspended = true"]);
   if(mcMin!==null)L.push("  min_cluster_count   = "+mcMin,"  max_cluster_count   = "+mcMax,'  scaling_policy      = "STANDARD"');
   if(timeout!==null)L.push("  statement_timeout_in_seconds = "+timeout);
   if(opt.resource_monitor)L.push('  resource_monitor    = "'+opt.resource_monitor+'"  # must already exist (created by ACCOUNTADMIN)');
   L.push(" }".trim());
   if(autoSuspend===0)L.push("# auto_suspend = 0: warehouse never suspends — it bills until manually suspended.");
   if(mcMin!==null)L.push("# Multi-cluster warehouses require Enterprise edition or higher.");
   L.push("",'resource "snowflake_account_role" "this" {','  name = "'+role+'"'," }".trim());
   if(opt.grants!=="none"){
     var write=opt.grants==="write";
     L.push("","# Grants so "+role+" can actually use what was created beside it ("+opt.grants+" access).",
       'resource "snowflake_grant_privileges_to_account_role" "db_usage" {',
       "  account_role_name = snowflake_account_role.this.name",'  privileges        = ["USAGE"]',
       "  on_account_object {",'    object_type = "DATABASE"',"    object_name = snowflake_database.this.name","  }"," }".trim(),"",
       'resource "snowflake_grant_privileges_to_account_role" "schema" {',
       "  account_role_name = snowflake_account_role.this.name",
       '  privileges        = ['+(write?'"USAGE", "CREATE TABLE", "CREATE VIEW"':'"USAGE"')+"]",
       "  on_schema {",'    schema_name = "${snowflake_database.this.name}.'+schema+'"',"  }"," }".trim(),"",
       'resource "snowflake_grant_privileges_to_account_role" "future_tables" {',
       "  account_role_name = snowflake_account_role.this.name",
       '  privileges        = ['+(write?'"SELECT", "INSERT", "UPDATE", "DELETE"':'"SELECT"')+"]",
       "  on_schema_object {","    future {",'      object_type_plural = "TABLES"',
       '      in_schema          = "${snowflake_database.this.name}.'+schema+'"',"    }","  }"," }".trim(),"",
       'resource "snowflake_grant_privileges_to_account_role" "future_views" {',
       "  account_role_name = snowflake_account_role.this.name",'  privileges        = ["SELECT"]',
       "  on_schema_object {","    future {",'      object_type_plural = "VIEWS"',
       '      in_schema          = "${snowflake_database.this.name}.'+schema+'"',"    }","  }"," }".trim(),"",
       'resource "snowflake_grant_privileges_to_account_role" "warehouse_usage" {',
       "  account_role_name = snowflake_account_role.this.name",'  privileges        = ["USAGE"]',
       "  on_account_object {",'    object_type = "WAREHOUSE"',"    object_name = snowflake_warehouse.this.name","  }"," }".trim());
   }else L.push("","# grants=none: "+role+" is created with no privileges — grant explicitly before anyone uses it.");
   return finish(L,opt,[["database_name",db],["warehouse_name",wh],["role_name",role],["schema_name",schema]],
     [["database_name","snowflake_database.this.name"],["warehouse_name","snowflake_warehouse.this.name"],["role_name","snowflake_account_role.this.name"]],
     "snowflake-platform",['database_name  = "'+db+'"','warehouse_name = "'+wh+'"','role_name      = "'+role+'"']);
 }});
