/* Stackpile tool: iam-least-privilege-analyser (IT & Workplace). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("iam-least-privilege-analyser",{id:"iam-least-privilege-analyser",cat:"IT & Workplace",name:"IAM Policy Builder & Least-Privilege Analyser",desc:"Paste an AWS IAM policy for wildcard, sensitive-action and missing-condition findings with a tightened draft — or build a scoped policy from service, access level and resource.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="iamPolicy">IAM policy JSON to analyse</label><textarea id="iamPolicy" rows="11">{\n  "Version": "2012-10-17",\n  "Statement": [\n    { "Sid": "TooBroad", "Effect": "Allow", "Action": ["s3:*", "iam:PassRole"], "Resource": "*" },\n    { "Sid": "ReadReports", "Effect": "Allow", "Action": ["s3:GetObject", "s3:ListBucket"], "Resource": ["arn:aws:s3:::reports-prod", "arn:aws:s3:::reports-prod/*"] }\n  ]\n}</textarea></div></div><div class="row"><div><label class="f" for="iamService">Builder: service</label><select id="iamService"><option value="s3">Amazon S3</option><option value="dynamodb">DynamoDB</option><option value="sqs">SQS</option><option value="lambda">Lambda</option><option value="logs">CloudWatch Logs</option></select></div><div><label class="f" for="iamAccess">Builder: access level</label><select id="iamAccess"><option value="read">Read only</option><option value="write">Read + write (no delete)</option><option value="admin">Full service access (scoped resource)</option></select></div><div><label class="f" for="iamResource">Builder: resource ARN</label><input type="text" id="iamResource" value="arn:aws:s3:::reports-prod"></div></div><p class="mono">Account IDs in ARNs are masked in the findings. Guidance only — validate with IAM Access Analyzer and the policy simulator before applying; this is not a security certification.</p>',
 noInput:true,
 run:function(){
  var raw=($("iamPolicy").value||"").trim();
  if(!raw)throw new Error("Paste an IAM policy JSON document with Version and Statement.");
  var pol;try{pol=JSON.parse(raw);}catch(e){throw new Error("Policy is not valid JSON ("+e.message+"). Paste the raw policy document, not a console screenshot or YAML.");}
  if(!pol||typeof pol!=="object"||!pol.Statement)throw new Error("Policy JSON has no Statement. Expected { \"Version\": \"2012-10-17\", \"Statement\": [ ... ] }.");
  var stmts=Array.isArray(pol.Statement)?pol.Statement:[pol.Statement];
  if(!stmts.length)throw new Error("Statement array is empty — there is nothing to analyse.");
  function arr(v){return v==null?[]:Array.isArray(v)?v:[v];}
  function mask(s){return String(s).replace(/\b\d{12}\b/g,"************");}
  var SENSITIVE={"iam:passrole":"can hand powerful roles to services (privilege escalation)","iam:createpolicyversion":"can rewrite policies (privilege escalation)","iam:attachuserpolicy":"can grant any policy to a user","iam:attachrolepolicy":"can grant any policy to a role","sts:assumerole":"can assume other roles","kms:decrypt":"can decrypt protected data","secretsmanager:getsecretvalue":"can read secrets","ssm:getparameter":"can read parameters (often secrets)","ec2:terminateinstances":"can terminate instances","rds:deletedbinstance":"can delete databases","s3:deletebucket":"can delete buckets","organizations:leaveorganization":"can leave the AWS Organization","account:closeaccount":"can close the account"};
  var findings=[],score=100;
  function add(sev,pts,stmt,title,fix){findings.push({sev:sev,pts:pts,stmt:stmt,title:title,fix:fix});score-=pts;}
  if(pol.Version&&pol.Version!=="2012-10-17")add("LOW",3,"-","Policy Version is "+pol.Version,"Use 2012-10-17; older versions change variable and condition behaviour.");
  if(!pol.Version)add("LOW",3,"-","No Version element","Add \"Version\": \"2012-10-17\" so policy grammar is unambiguous.");
  var tightened=[];
  stmts.forEach(function(st,i){
    var label="Statement "+(i+1)+(st.Sid?" ("+st.Sid+")":"");
    var effect=st.Effect||"(missing)";
    if(effect!=="Allow"&&effect!=="Deny")add("HIGH",10,label,"Effect is '"+effect+"'","Effect must be exactly Allow or Deny; anything else is rejected by AWS.");
    var actions=arr(st.Action).map(String),notActions=arr(st.NotAction).map(String);
    var resources=arr(st.Resource).map(String),notResources=arr(st.NotResource).map(String);
    var principals=st.Principal?JSON.stringify(st.Principal):"";
    if(!actions.length&&!notActions.length)add("HIGH",10,label,"No Action or NotAction","Every statement needs Action (preferred) or NotAction.");
    if(effect==="Allow"&&notActions.length)add("HIGH",12,label,"Allow with NotAction grants everything except: "+notActions.join(", "),"NotAction in an Allow is almost always broader than intended — it includes future AWS actions. List the actions you mean instead.");
    if(effect==="Allow"&&notResources.length)add("MEDIUM",8,label,"Allow with NotResource","Prefer explicit Resource ARNs; NotResource silently covers new resources.");
    if(principals.indexOf('"*"')>=0||principals==="\"*\"")add("CRITICAL",20,label,"Principal is * (anyone)","A wildcard principal on a resource policy can make it public. Name the account/role, and add aws:PrincipalOrgID or SourceArn conditions.");
    actions.forEach(function(a){
      var low=a.toLowerCase();
      if(a==="*"||a==="*:*")add("CRITICAL",25,label,"Action * grants every AWS action","Replace with the specific actions the workload calls. Start from CloudTrail / Access Analyzer generated policy, then trim.");
      else if(/:\*$/.test(a))add("HIGH",14,label,"Service wildcard action "+a,"Grants current and future actions of the service, including delete/admin. Enumerate read/write actions explicitly.");
      else if(a.indexOf("*")>=0)add("MEDIUM",6,label,"Wildcard inside action "+a,"Check the expansion — e.g. s3:Get* is read-ish, s3:Delete* is destructive. Enumerate if the set is small.");
      if(SENSITIVE[low])add("HIGH",10,label,"Sensitive action "+a+" — "+SENSITIVE[low],"Keep only if truly required, scope Resource to exact ARNs, and add conditions (source, org, MFA, tags) plus alerting on its use.");
      if(!/^[a-z0-9-]+:[A-Za-z0-9*]+$/.test(a)&&a!=="*")add("LOW",3,label,"Action '"+a+"' does not look like service:Action","Check spelling — a typo action silently grants nothing (or fails validation in some tools).");
    });
    if(effect==="Allow"){
      if(!resources.length&&!notResources.length)add("MEDIUM",8,label,"No Resource element","Identity policies should scope Resource; omission is only valid in some resource/trust policies.");
      if(resources.indexOf("*")>=0){
        var writey=actions.some(function(a){return /\*|Delete|Put|Create|Update|Terminate|PassRole/i.test(a);});
        add(writey?"CRITICAL":"HIGH",writey?20:12,label,"Resource * with "+(writey?"write/admin":"read")+" actions","Scope to exact ARNs (bucket/table/queue/function). For S3 remember bucket-level and object-level ARNs are different statements.");
      }
      if(!st.Condition&&(actions.some(function(a){return a.indexOf("*")>=0||SENSITIVE[a.toLowerCase()];})||resources.indexOf("*")>=0))
        add("MEDIUM",6,label,"Broad grant with no Condition","Add guardrails that fit: aws:PrincipalOrgID, aws:SourceArn/aws:SourceAccount, aws:MultiFactorAuthPresent for humans, or resource-tag conditions.");
      if(st.Condition&&/aws:SourceIp/i.test(JSON.stringify(st.Condition))&&/0\.0\.0\.0\/0/.test(JSON.stringify(st.Condition)))
        add("HIGH",10,label,"Condition allows source IP 0.0.0.0/0","That condition restricts nothing. Use your office/VPN egress ranges.");
    }
    // Tightened draft: keep explicit actions, drop wildcards to TODO placeholders, scope * resources.
    var kept=actions.filter(function(a){return a.indexOf("*")<0;});
    var dropped=actions.filter(function(a){return a.indexOf("*")>=0;});
    var draft={Sid:(st.Sid||("Statement"+(i+1)))+"Tightened",Effect:effect==="Deny"?"Deny":"Allow",
      Action:kept.length?kept:["TODO:replace-wildcard-with-explicit-actions"],
      Resource:resources.length&&resources.indexOf("*")<0?resources.map(mask):["arn:aws:TODO:region:************:TODO-resource"]};
    if(st.Condition)draft.Condition=st.Condition;
    if(dropped.length)draft._review="Wildcard action(s) removed pending your explicit list: "+dropped.join(", ");
    tightened.push(draft);
  });
  score=Math.max(0,score);
  var band=score>=85?"Tight":score>=65?"Reasonable, with gaps":score>=40?"Broad — fix before production":"Dangerously broad";
  var order={CRITICAL:0,HIGH:1,MEDIUM:2,LOW:3};
  findings.sort(function(a,b){return order[a.sev]-order[b.sev]||b.pts-a.pts;});
  // Builder
  var svc=($("iamService")&&$("iamService").value)||"s3",access=($("iamAccess")&&$("iamAccess").value)||"read",res=($("iamResource").value||"").trim();
  if(!/^arn:aws[a-z-]*:[a-z0-9-]+:[a-z0-9-]*:\d{0,12}:.+/.test(res))throw new Error("Builder resource must be an ARN like arn:aws:s3:::reports-prod or arn:aws:dynamodb:ap-south-1:123456789012:table/Orders.");
  var CATALOG={
    s3:{read:["s3:GetObject","s3:ListBucket","s3:GetBucketLocation"],write:["s3:GetObject","s3:PutObject","s3:ListBucket","s3:AbortMultipartUpload"],admin:["s3:*"],note:"Bucket-level actions (ListBucket) need the bucket ARN; object actions need bucket/* — the draft includes both forms."},
    dynamodb:{read:["dynamodb:GetItem","dynamodb:Query","dynamodb:Scan","dynamodb:DescribeTable"],write:["dynamodb:GetItem","dynamodb:PutItem","dynamodb:UpdateItem","dynamodb:Query"],admin:["dynamodb:*"],note:"Add dynamodb:LeadingKeys conditions if a role should only touch its own partition keys."},
    sqs:{read:["sqs:ReceiveMessage","sqs:GetQueueAttributes","sqs:GetQueueUrl"],write:["sqs:SendMessage","sqs:ReceiveMessage","sqs:DeleteMessage","sqs:GetQueueAttributes"],admin:["sqs:*"],note:"DeleteMessage is part of normal consume flow; it is not queue deletion (sqs:DeleteQueue stays out)."},
    lambda:{read:["lambda:GetFunction","lambda:ListFunctions"],write:["lambda:InvokeFunction"],admin:["lambda:*"],note:"Invoke is the usual grant. UpdateFunctionCode is deploy power — keep it in CI roles only."},
    logs:{read:["logs:GetLogEvents","logs:FilterLogEvents","logs:DescribeLogGroups"],write:["logs:CreateLogStream","logs:PutLogEvents"],admin:["logs:*"],note:"Scope to the log-group ARN with :* suffix for streams."}};
  var cat=CATALOG[svc];if(!cat)throw new Error("Pick a builder service: S3, DynamoDB, SQS, Lambda or CloudWatch Logs.");
  var builtRes=[mask(res)];if(svc==="s3"&&!/\/\*$/.test(res))builtRes.push(mask(res)+"/*");
  var built={Version:"2012-10-17",Statement:[{Sid:"Scoped"+svc+access,Effect:"Allow",Action:cat[access],Resource:builtRes}]};
  var out=["=== IAM least-privilege analysis ===","Statements: "+stmts.length+"   Score: "+score+"/100   Verdict: "+band,
    "Score is a transparent checklist deduction, not an AWS or auditor rating.","","--- Findings ---"];
  if(!findings.length)out.push("No findings — explicit actions, scoped resources, conditions where broad. Still run Access Analyzer external-access and unused-access checks; this tool cannot see who assumes the role.");
  findings.forEach(function(f,i){out.push((i+1)+". ["+f.sev+" -"+f.pts+"] "+f.stmt+": "+f.title);out.push("   Fix: "+f.fix);});
  out.push("","--- Tightened draft (review every TODO before use) ---",JSON.stringify({Version:"2012-10-17",Statement:tightened},null,2));
  out.push("","--- Builder: "+svc+" / "+access+" on "+mask(res)+" ---",JSON.stringify(built,null,2),cat.note);
  if(access==="admin")out.push("WARNING: admin level uses a service wildcard on purpose here — acceptable only on a tightly scoped resource in a sandbox; enumerate actions for production.");
  out.push("","Next steps: 1) Generate a starting policy from real usage (Access Analyzer policy generation from CloudTrail). 2) Test in the IAM policy simulator with your real calls. 3) Add a permissions boundary / SCP guardrail for admin-ish roles. 4) Alert on sensitive actions actually used.");
  out.push("Limits: static text analysis on-device. It does not evaluate SCPs, boundaries, session policies, resource policies or condition context, and it is guidance, not a security certification.");
  return out.join("\n");
 }});