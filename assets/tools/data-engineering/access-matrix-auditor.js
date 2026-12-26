/* Stackpile tool: access-matrix-auditor (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("access-matrix-auditor",{id:"access-matrix-auditor",cat:"Data Engineering",name:"Access Matrix Auditor",desc:"Audit a user/role/resource/permission matrix for prod write access, wildcards, separation-of-duties clashes and orphans — with revoke SQL.",
 sample:"user,role,resource,permission\nalice,ANALYST,PROD.SALES.ORDERS,SELECT\nbob,DATA_ENGINEER,PROD.SALES.ORDERS,INSERT\ncarol,ACCOUNTADMIN,*,ALL\ndave,FINANCE,PROD.FINANCE.PAYMENTS,CREATE_PAYMENT\ndave,FINANCE,PROD.FINANCE.PAYMENTS,APPROVE_PAYMENT\nerin,,PROD.HR.EMPLOYEES,SELECT\nfrank,PUBLIC,PROD.HR.EMPLOYEES,SELECT",
 run:function(inp){
  var text=String(inp==null?"":inp).trim();
  if(!text)throw new Error("Paste an access matrix: CSV with header user,role,resource,permission — or one grant per line like 'alice is admin on PROD.SALES.ORDERS'.");
  function splitCsvLine(line,delim){
    var out=[],cur="",q=false;
    for(var i=0;i<line.length;i++){var c=line[i];
      if(q){if(c==='"'){if(line[i+1]==='"'){cur+='"';i++;}else q=false;}else cur+=c;}
      else if(c==='"'&&cur.trim()==="")q=true;
      else if(c===delim){out.push(cur.trim());cur="";}
      else cur+=c;}
    if(q)throw new Error("Unclosed quote in line: "+line.slice(0,80)+" — fix the quoting or paste plain CSV.");
    out.push(cur.trim());return out;
  }
  var rows=[],detected="";
  if(/^\[/.test(text)){
    var arr;try{arr=JSON.parse(text);}catch(e){throw new Error("That looks like JSON but does not parse ("+e.message+") — paste a JSON array of {user,role,resource,permission} objects, or CSV.");}
    if(!Array.isArray(arr)||!arr.length)throw new Error("JSON input must be a non-empty array of grant objects like [{\"user\":\"alice\",\"role\":\"ANALYST\",\"resource\":\"PROD.SALES.ORDERS\",\"permission\":\"SELECT\"}].");
    arr.forEach(function(o,i){
      if(!o||typeof o!=="object"||Array.isArray(o))throw new Error("JSON entry "+(i+1)+" is not an object — expected {user,role,resource,permission}.");
      var g={};Object.keys(o).forEach(function(k){g[k.toLowerCase().replace(/[^a-z]/g,"")]=String(o[k]==null?"":o[k]).trim();});
      rows.push({user:g.user||g.principal||g.grantee||g.username||"",role:g.role||g.group||"",resource:g.resource||g.object||g.table||g.name||"",permission:g.permission||g.privilege||g.action||g.access||"",line:i+1});
    });
    detected="Detected: JSON array of "+rows.length+" grant object(s) — keys matched case-insensitively (user/principal, resource/object/table, permission/privilege/action).";
  }else{
    var lines=text.split(/\r?\n/).map(function(s){return s.trim();}).filter(function(s){return s&&!/^--/.test(s);});
    var first=lines[0];
    var delim=[",",";","\t","|"].sort(function(a,b){return first.split(b).length-first.split(a).length;})[0];
    var head=splitCsvLine(first,delim).map(function(h){return h.toLowerCase().replace(/[^a-z]/g,"");});
    var ALIAS={user:["user","username","principal","grantee","granteename","login","account","person"],
      role:["role","group","rolename","grantedto","team"],
      resource:["resource","object","objectname","table","tablename","name","asset","database","schema","target"],
      permission:["permission","privilege","action","access","grant","right","operation"]};
    var col={};
    Object.keys(ALIAS).forEach(function(k){col[k]=-1;head.forEach(function(h,i){if(col[k]<0&&ALIAS[k].indexOf(h)>=0)col[k]=i;});});
    var hasHeader=col.permission>=0&&(col.resource>=0||col.user>=0||col.role>=0);
    if(hasHeader){
      if(col.resource<0)throw new Error("Header row found ("+first+") but no resource/object/table column — the audit needs to know what each grant is ON. Rename a column to 'resource'.");
      if(col.user<0&&col.role<0)throw new Error("Header row found ("+first+") but no user or role column — add who holds each grant.");
      lines.slice(1).forEach(function(line,i){
        var f=splitCsvLine(line,delim);
        function get(k){return col[k]>=0&&f[col[k]]!=null?f[col[k]]:"";}
        rows.push({user:get("user"),role:get("role"),resource:get("resource"),permission:get("permission"),line:i+2});
      });
      detected="Detected: delimited matrix with header ("+first+") — mapped columns: "+Object.keys(col).filter(function(k){return col[k]>=0;}).map(function(k){return k+"='"+splitCsvLine(first,delim)[col[k]]+"'";}).join(", ")+(col.user<0?"; no user column, auditing by role":"")+(col.role<0?"; no role column, auditing by user":"")+".";
    }else if(!/^(?:grant|revoke)\b/i.test(first)&&(first.split(delim).length>=3&&delim!==","||/^\S+(?:\s*[,;|\t]\s*\S+){2,}/.test(first)&&!/^(?:allow|grant|give|revoke)\b/i.test(first)&&first.split(delim).length>=3&&lines.every(function(l){return splitCsvLine(l,delim).length>=3;}))){
      lines.forEach(function(line,i){
        var f=splitCsvLine(line,delim);
        if(f.length===3)rows.push({user:f[0],role:"",resource:f[1],permission:f[2],line:i+1});
        else rows.push({user:f[0],role:f[1],resource:f[2],permission:f.slice(3).join(" "),line:i+1});
      });
      detected="Detected: headerless delimited rows — assumed column order "+(splitCsvLine(first,delim).length===3?"user, resource, permission (no role)":"user, role, resource, permission")+". Add a header row if that order is wrong.";
    }else{
      /* English lines: "alice is admin on PROD.X", "bob can write to prod.sales",
         "grant SELECT on PROD.T to role ANALYST (user carol)" */
      lines.forEach(function(line,i){
        var gm=line.match(/^grant\s+(.+?)\s+on\s+(?:table|view|database|schema|warehouse|function|procedure|sequence|stage|stream|task)?\s*("[^"]+"|[\w.*$-]+)\s+to\s+(role|user)?\s*("[^"]+"|[\w.$-]+)(\s+with\s+grant\s+option)?\s*;?\s*$/i);
        if(gm){var privs=gm[1].split(",").map(function(x){return x.trim().replace(/\s+privileges?$/i,"");}).filter(Boolean);
          if(!privs.length||privs.some(function(x){return !/^[A-Za-z_][\w ]*$/.test(x);}))throw new Error("Line "+(i+1)+" grant privileges '"+gm[1]+"' are not readable — e.g. GRANT SELECT, INSERT ON TABLE prod.t TO ROLE analyst;");
          privs.forEach(function(pr){rows.push({user:/^user$/i.test(gm[3]||"")?gm[4].replace(/^"|"$/g,""):"",role:/^user$/i.test(gm[3]||"")?"":gm[4].replace(/^"|"$/g,""),resource:gm[2].replace(/^"|"$/g,""),permission:pr+(gm[5]?" (WITH GRANT OPTION)":""),line:i+1});});return;}
        var m=line.match(/^grant\s+(\S+(?:\s+\S+)?)\s+on\s+(\S+)\s+to\s+(?:role\s+)?(\S+)(?:\s*\(user\s+([^)]+)\))?\.?$/i);
        if(m){rows.push({user:(m[4]||"").trim(),role:m[3],resource:m[2],permission:m[1],line:i+1});return;}
        m=line.match(/^(\S+)\s+(?:is|has|gets?|holds?)\s+(?:an?\s+)?([A-Za-z_][\w -]*?)\s+(?:access\s+)?(?:on|to|over)\s+(\S+)\.?$/i)||
          line.match(/^(\S+)\s+can\s+(read|write|select|insert|update|delete|admin|approve|create)\s+(?:on\s+|to\s+|in\s+|from\s+)?(\S+)\.?$/i)||
          line.match(/^(\S+)\s+can\s+([A-Za-z_][\w -]*?)\s+(?:on|to|in|from)\s+(\S+)\.?$/i);
        if(m){rows.push({user:m[1],role:"",resource:m[3],permission:m[2].trim(),line:i+1});return;}
        throw new Error("Line "+(i+1)+" is not a grant I can read: '"+line.slice(0,80)+"'. Use CSV (user,role,resource,permission) or lines like 'alice is admin on PROD.SALES.ORDERS' / 'bob can write to PROD.SALES'.");
      });
      detected=/^grant\b/im.test(text)?"Detected: GRANT statement(s) — each privilege audited as its own grant; role grants show no user (inheritance not visible).":"Detected: plain-English grant lines — read as user + permission + resource, no roles. Paste CSV with a header for a full matrix audit.";
    }
  }
  if(!rows.length)throw new Error("No grant rows found — paste at least one row under the header, e.g. alice,ANALYST,PROD.SALES.ORDERS,SELECT");
  rows.forEach(function(r){
    r.perm=r.permission.toUpperCase().replace(/[\s-]+/g,"_");
    r.res=r.resource.toUpperCase();
    r.prod=/(^|[._\/-])(PROD|PRODUCTION|PRD|LIVE)([._\/-]|$)/.test(r.res);
    r.who=r.user||("role "+r.role)||"(nobody)";
  });
  var ADMIN=/^(ALL|ALL_PRIVILEGES|ADMIN|ADMINISTRATOR|ACCOUNTADMIN|SYSADMIN|SECURITYADMIN|SUPERUSER|OWNER|OWNERSHIP|ROOT|\*)$/;
  var WRITE=/^(WRITE|INSERT|UPDATE|DELETE|MERGE|UPSERT|TRUNCATE|DROP|ALTER|CREATE|REPLACE|COPY|LOAD|PUT|REMOVE)$/;
  var DESTRUCTIVE=/^(DELETE|DROP|TRUNCATE)$/;
  var findings=[]; /* [severity, text, row|null] */
  function add(sev,text,row){findings.push({sev:sev,text:text,row:row||null});}
  var seen={};
  rows.forEach(function(r){
    var key=[r.user,r.role,r.res,r.perm].join("|").toLowerCase();
    if(seen[key])add("LOW","Duplicate grant (line "+r.line+"): "+r.who+" / "+(r.role||"-")+" / "+r.resource+" / "+r.permission+" already listed on line "+seen[key]+" — harmless but noise in an audit.",r);
    else seen[key]=r.line;
    var missing=[];
    if(!r.user&&!r.role)missing.push("user and role");
    if(!r.resource)missing.push("resource");
    if(!r.permission)missing.push("permission");
    if(missing.length)add("MEDIUM","Orphan/incomplete grant (line "+r.line+"): missing "+missing.join(" + ")+" — row reads user='"+r.user+"' role='"+r.role+"' resource='"+r.resource+"' permission='"+r.permission+"'. An unowned or unscoped grant cannot be reviewed; fill it in or revoke it.",r);
    if(!r.user&&r.role&&!/^(PUBLIC|ALL_USERS|EVERYONE)$/i.test(r.role))add("LOW","Role-only grant (line "+r.line+"): role "+r.role+" holds "+r.permission+" on "+r.resource+" but no user is listed — confirm someone actually assumes this role, or it is an orphan role.",r);
    if(/^(PUBLIC|ALL_USERS|EVERYONE|ANONYMOUS)$/i.test(r.role)||/^(PUBLIC|ALL_USERS|EVERYONE|ANONYMOUS)$/i.test(r.user))
      add(r.prod?"CRITICAL":"HIGH","Public grant (line "+r.line+"): "+r.permission+" on "+r.resource+" is open to PUBLIC/everyone"+(r.prod?" on a production resource":"")+" — every current and future user inherits this.",r);
    var broadRes=/^(\*|\*\.\*|\*\.\*\.\*|ALL|ALL_DATABASES|ALL_SCHEMAS|ALL_TABLES)$/.test(r.res)||/\.\*$/.test(r.res);
    if(r.perm==="*"||broadRes)
      add(r.prod||r.res==="*"?"CRITICAL":"HIGH","Wildcard scope (line "+r.line+"): "+r.who+" has "+(r.permission||"?")+" on "+(r.resource||"?")+" — a * grant silently covers every future table too, including ones not yet classified.",r);
    if(ADMIN.test(r.perm)||ADMIN.test(r.role.toUpperCase()))
      add(r.prod||broadRes?"CRITICAL":"HIGH","Admin-level access (line "+r.line+"): "+r.who+(r.role?" via role "+r.role:"")+" holds "+r.permission+" on "+r.resource+(r.prod?" (production)":"")+" — admin should be break-glass, named, and time-boxed, not a standing grant.",r);
    else if(WRITE.test(r.perm)&&r.prod)
      add(DESTRUCTIVE.test(r.perm)?"HIGH":"MEDIUM","Write access on production (line "+r.line+"): "+r.who+(r.role?" via role "+r.role:"")+" can "+r.permission+" on "+r.resource+" — prod writes should go through a pipeline/service role, not a person.",r);
    else if(DESTRUCTIVE.test(r.perm))
      add("MEDIUM","Destructive permission (line "+r.line+"): "+r.who+" can "+r.permission+" on "+r.resource+" — check this is intentional outside prod too.",r);
    if(/GRANT_OPTION/.test(r.perm)||/^(GRANT|MANAGE_GRANTS|CREATE_USER|CREATE_ROLE)$/.test(r.perm))
      add("HIGH","Privilege-escalation grant (line "+r.line+"): "+r.who+" can "+r.permission+" ("+r.resource+") — whoever can grant can grant themselves anything; restrict to security admins.",r);
  });
  /* Separation of duties: same person both creates and approves. */
  var byUser={};
  rows.forEach(function(r){if(r.user)(byUser[r.user.toLowerCase()]=byUser[r.user.toLowerCase()]||[]).push(r);});
  Object.keys(byUser).forEach(function(u){
    var mine=byUser[u];
    var creates=mine.filter(function(r){return /CREATE|INSERT|REQUEST|SUBMIT|MAKER|INITIATE/.test(r.perm);});
    var approves=mine.filter(function(r){return /APPROVE|AUTHORI[sz]E|CHECKER|RELEASE|SIGN_OFF|SIGNOFF/.test(r.perm);});
    creates.forEach(function(c){approves.forEach(function(a){
      if(c===a)return;
      var sameRes=c.res===a.res;
      add(sameRes?"CRITICAL":"HIGH","Separation-of-duties clash: "+c.user+" can both "+c.permission+" (line "+c.line+", "+c.resource+") and "+a.permission+" (line "+a.line+", "+a.resource+")"+(sameRes?" on the SAME resource":"")+" — one person can create and approve their own work; split maker and checker across people/roles.",a);
    });});
    var resCount={};mine.forEach(function(r){if(r.prod)resCount[r.res]=1;});
    if(Object.keys(resCount).length>=5)add("LOW","Broad production footprint: "+mine[0].user+" touches "+Object.keys(resCount).length+" distinct prod resources — review whether one person needs all of them (least privilege).",null);
  });
  var sevRank={CRITICAL:0,HIGH:1,MEDIUM:2,LOW:3};
  findings.sort(function(a,b){return sevRank[a.sev]-sevRank[b.sev];});
  var counts={CRITICAL:0,HIGH:0,MEDIUM:0,LOW:0};
  findings.forEach(function(f){counts[f.sev]++;});
  var users={},roles={},resources={};
  rows.forEach(function(r){if(r.user)users[r.user]=1;if(r.role)roles[r.role]=1;if(r.resource)resources[r.resource]=1;});
  function ident(s){return /^[A-Za-z_][A-Za-z0-9_$]*(\.[A-Za-z_][A-Za-z0-9_$]*){0,2}$/.test(s)?s:'"'+s.replace(/"/g,'""')+'"';}
  var out=[detected,"",
    "Audited "+rows.length+" grant(s): "+Object.keys(users).length+" user(s), "+Object.keys(roles).length+" role(s), "+Object.keys(resources).length+" resource(s).",
    "Findings: "+counts.CRITICAL+" critical · "+counts.HIGH+" high · "+counts.MEDIUM+" medium · "+counts.LOW+" low.",""];
  if(!findings.length)out.push("No findings: no admin/wildcard/public grants, no prod writes by named users, no maker-checker clashes, no orphan rows. (This checks the matrix you pasted — it cannot see grants you did not include, e.g. inherited role hierarchies.)");
  else findings.forEach(function(f){out.push("["+f.sev+"] "+f.text);});
  var revoke=findings.filter(function(f){return f.row&&(f.sev==="CRITICAL"||f.sev==="HIGH")&&f.row.resource&&f.row.permission;});
  var seenRev={};revoke=revoke.filter(function(f){var k=f.row.line;if(seenRev[k])return false;seenRev[k]=1;return true;});
  if(revoke.length){
    out.push("","Suggested revokes for the critical/high rows (review each before running — Snowflake-style syntax; adapt object type for your platform):");
    revoke.forEach(function(f){var r=f.row;
      if(r.resource.indexOf("*")>=0)out.push("-- line "+r.line+": wildcard grant "+r.permission+" on "+r.resource+" to "+(r.role||r.user)+" — revoke the underlying role grant in your platform; there is no single-table REVOKE for a * scope.");
      else out.push("REVOKE "+r.perm.replace(/_\(WITH_GRANT_OPTION\)/,"").replace(/_/g," ")+" ON "+ident(r.resource)+" FROM "+(r.role?"ROLE "+ident(r.role):"USER "+ident(r.user))+";  -- line "+r.line+(r.user&&r.role?", held by "+r.user:""));
    });
    out.push("Safer pattern: read-only analyst roles on prod, writes only via a pipeline service role, admin as break-glass with expiry, maker ≠ checker on payments/finance.");
  }
  return out.join("\n");
 }});
