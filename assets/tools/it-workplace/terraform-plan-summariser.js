/* Stackpile tool: terraform-plan-summariser (IT & Workplace). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("terraform-plan-summariser",{id:"terraform-plan-summariser",cat:"IT & Workplace",name:"Terraform Plan Summariser",desc:"Summarise a terraform plan (text or show -json) by risk: destroys and replacements first, sensitive resources flagged, with a PR-ready review summary.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="tfPlan">Terraform plan output (terraform plan text, or terraform show -json planfile)</label><textarea id="tfPlan" rows="14">Terraform used the selected providers to generate the following execution plan. Resource actions are indicated with the following symbols:\n  + create\n  ~ update in-place\n  - destroy\n-/+ destroy and then create replacement\n\n  # aws_db_instance.main must be replaced\n-/+ resource "aws_db_instance" "main" {\n      ~ engine_version = "14.9" -> "15.4" # forces replacement\n    }\n\n  # aws_s3_bucket.legacy will be destroyed\n  - resource "aws_s3_bucket" "legacy" {\n    }\n\n  # aws_security_group.web will be updated in-place\n  ~ resource "aws_security_group" "web" {\n    }\n\n  # aws_lambda_function.api will be created\n  + resource "aws_lambda_function" "api" {\n    }\n\nPlan: 2 to add, 1 to change, 2 to destroy.</textarea></div></div><p class="mono">Attribute values are not echoed; account IDs and secret-looking values are masked. Review aid only — always read the full plan before apply.</p>',
 noInput:true,
 run:function(){
  var raw=($("tfPlan").value||"").trim();
  if(!raw)throw new Error("Paste terraform plan output, or the JSON from terraform show -json <planfile>.");
  function mask(s){return String(s).replace(/\b\d{12}\b/g,"************")
    .replace(/((?:password|secret|token|api[_-]?key)\w*\s*[=:]\s*)\S+/gi,"$1***");}
  var actions=[]; // {address,type,action,detail}
  var summaryLine="";
  var SENSITIVE=/(_db_|database|rds|aurora|dynamodb|s3_bucket|kms|iam_|security_group|vpc|subnet|route|eks|gke|aks|key_vault|secret|certificate|dns|route53|cloudsql|bigquery|storage_bucket|redis|elasticache|kafka|msk|sqs|sns|cloudfront|load_balancer|_lb_|instance|volume|snapshot)/i;
  function classify(addr,action,detail){
    var type=(addr.match(/(?:^|\.)([a-z][a-z0-9_]*)\.[A-Za-z0-9_-]+/)||[])[1]||addr.split(".")[0];
    var risk="LOW",why="";
    if(action==="destroy"){risk="CRITICAL";why="Resource will be deleted. Data in it is gone unless backups/snapshots exist outside Terraform.";}
    else if(action==="replace"){risk="HIGH";why="Destroy + recreate: downtime window, new IDs/IPs/endpoints, possible data loss. Check create_before_destroy and whether a moved/import or targeted change avoids it.";}
    else if(action==="update"&&SENSITIVE.test(addr)){risk="MEDIUM";why="In-place change on a sensitive resource type — review the attribute diff for security/networking impact.";}
    else if(action==="update"){risk="LOW";why="In-place update.";}
    else if(action==="create"){risk=SENSITIVE.test(addr)?"MEDIUM":"LOW";why=risk==="MEDIUM"?"New sensitive resource — check encryption, public exposure and IAM attached to it.":"New resource.";}
    else if(action==="read"){risk="INFO";why="Data source read, no change.";}
    if((action==="destroy"||action==="replace")&&SENSITIVE.test(addr)){risk="CRITICAL";why+=" Sensitive type ("+type+"): confirm backups, deletion protection, final snapshots and dependent services first.";}
    if(/security_group|iam_|kms|secret|certificate/.test(addr)&&(action==="update"||action==="replace"))
      why+=" Security-relevant: diff every rule/policy line — a widened CIDR or policy is the classic silent exposure.";
    actions.push({address:mask(addr),type:type,action:action,risk:risk,why:why,detail:detail||""});
  }
  if(raw.charAt(0)==="{"){
    var plan;try{plan=JSON.parse(raw);}catch(e){throw new Error("Input starts with { but is not valid JSON ("+e.message+"). Paste full terraform show -json output or plain plan text.");}
    if(!Array.isArray(plan.resource_changes))throw new Error("JSON has no resource_changes array — this is not terraform show -json plan output. Run: terraform plan -out=tfplan && terraform show -json tfplan");
    plan.resource_changes.forEach(function(rc){
      var acts=(rc.change&&rc.change.actions)||[];
      var action=acts.indexOf("delete")>=0&&acts.indexOf("create")>=0?"replace"
        :acts.indexOf("delete")>=0?"destroy":acts.indexOf("create")>=0?"create"
        :acts.indexOf("update")>=0?"update":acts.indexOf("read")>=0?"read":"no-op";
      if(action==="no-op")return;
      var changed=[];
      if(rc.change&&rc.change.before&&rc.change.after){
        Object.keys(rc.change.after).forEach(function(k){
          if(JSON.stringify(rc.change.before[k])!==JSON.stringify(rc.change.after[k]))changed.push(k);});
      }
      classify(rc.address||rc.type||"(unknown)",action,changed.length?"Changed attributes: "+changed.slice(0,12).join(", ")+(changed.length>12?" (+more)":""):"");
    });
    summaryLine="Source: terraform show -json ("+plan.resource_changes.length+" resource change entries including no-ops).";
  }else{
    var lines=raw.split(/\n/),pending=null;
    lines.forEach(function(l){
      var m=l.match(/^\s*#\s+(\S+)\s+(will be created|will be destroyed|will be updated in-place|must be replaced|will be read during apply|will be replaced|has moved to \S+)/);
      if(m){pending={addr:m[1],verb:m[2]};return;}
      var rm=l.match(/^\s*(-\/\+|\+|-|~)\s+resource\s+"([^"]+)"\s+"([^"]+)"/);
      if(rm){
        var sym=rm[1],addr=pending?pending.addr:(rm[2]+"."+rm[3]);
        var action=sym==="-/+"?"replace":sym==="-"?"destroy":sym==="+"?"create":"update";
        // find forces-replacement hints in following lines handled below via detail scan
        classify(addr,action,"");pending=null;return;
      }
      var dm=l.match(/^\s*#\s+(\S+)\s+will be destroyed/);
      if(dm&&!pending){/* covered above */}
      if(/forces replacement/.test(l)&&actions.length){
        var last=actions[actions.length-1];
        var attr=(l.match(/([A-Za-z0-9_]+)\s*=/)||[])[1];
        if(attr)last.detail=(last.detail?last.detail+" ":"")+"Replacement forced by: "+attr+".";
      }
      var pm=l.match(/^Plan:\s+(.+)$/);if(pm)summaryLine="Plan line: "+pm[1];
      if(/^No changes\./.test(l))summaryLine="No changes. Infrastructure matches configuration.";
    });
    // Resources mentioned in comments but without a symbol line (truncated plans)
    if(pending){
      var a2=/destroyed/.test(pending.verb)?"destroy":/replaced/.test(pending.verb)?"replace":/created/.test(pending.verb)?"create":"update";
      classify(pending.addr,a2,"(from plan comment; attribute detail was not in the pasted text)");
    }
  }
  if(!actions.length){
    if(/No changes/.test(raw))return "=== Terraform plan summary ===\nNo changes — infrastructure matches the configuration. Nothing to review.\nStill confirm you planned against the right workspace/backend and variable files; a clean plan against the wrong environment is a classic false comfort.";
    throw new Error("No resource actions found. Paste the full plan including the '# aws_... will be created/destroyed' lines and the Plan: summary, or use terraform show -json output.");
  }
  var counts={create:0,update:0,destroy:0,replace:0,read:0};
  actions.forEach(function(a){counts[a.action]=(counts[a.action]||0)+1;});
  var order={CRITICAL:0,HIGH:1,MEDIUM:2,LOW:3,INFO:4};
  var sorted=actions.slice().sort(function(a,b){return order[a.risk]-order[b.risk]||a.address.localeCompare(b.address);});
  var verdict=counts.destroy+counts.replace>0?"REVIEW CAREFULLY — destructive actions present"
    :actions.some(function(a){return a.risk==="MEDIUM";})?"Review sensitive changes":"Low-risk plan";
  var out=["=== Terraform plan summary ===",verdict,
    "Actions: "+counts.create+" create, "+counts.update+" update, "+counts.replace+" replace, "+counts.destroy+" destroy"+(counts.read?", "+counts.read+" read":"")+"  ("+actions.length+" resources)",
    summaryLine||"(No Plan: summary line found in the pasted text — counts above come from the resource blocks.)","",
    "--- By risk (destructive first) ---"];
  sorted.forEach(function(a,i){
    out.push((i+1)+". ["+a.risk+"] "+a.action.toUpperCase()+"  "+a.address);
    out.push("   "+a.why+(a.detail?" "+a.detail:""));
  });
  out.push("","--- PR-ready summary (paste into the pull request) ---",
    "Terraform plan: "+counts.create+" to create, "+counts.update+" to update, "+counts.replace+" to replace, "+counts.destroy+" to destroy.");
  sorted.filter(function(a){return a.risk==="CRITICAL"||a.risk==="HIGH";}).forEach(function(a){
    out.push("- "+a.action.toUpperCase()+" "+a.address+" — "+a.why.split(".")[0]+".");});
  if(!sorted.some(function(a){return a.risk==="CRITICAL"||a.risk==="HIGH";}))out.push("- No destroys or replacements.");
  out.push("","--- Pre-apply checklist ---",
    "1. Destroys/replacements: backups or final snapshots taken? Deletion protection intentionally off? Dependents notified?",
    "2. Replacements: is create_before_destroy needed to avoid downtime? Will endpoints/IPs change for clients?",
    "3. Security diffs: security groups, IAM policies, bucket policies, KMS — read every changed line, not just the summary.",
    "4. State safety: right workspace/backend? Plan saved with -out and applied from that exact file (no re-plan drift)?",
    "5. Rollback: if apply fails halfway, what is the recovery path? Partial applies leave real infrastructure half-changed.",
    "6. Unexpected destroys usually mean a rename without a moved block, a count/for_each key change, or a provider major upgrade — investigate before accepting.");
  out.push("","Limits: summarises the plan you pasted on-device; attribute values are not echoed. It cannot see state, drift since the plan, or policy checks (OPA/Sentinel) — read the full plan and run your policy gate before apply.");
  return out.join("\n");
 }});