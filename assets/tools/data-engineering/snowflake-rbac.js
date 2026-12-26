/* Stackpile tool: snowflake-rbac (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("snowflake-rbac",{id:"snowflake-rbac",cat:"Data Engineering",name:"Snowflake RBAC Grants Generator",desc:"Generate least-privilege Snowflake GRANT statements for a role — schema usage, table privileges, future grants and warehouse usage.",
 sample:"analyst | analytics.marts | select | compute_wh",
 extras:'<div class="row"><div><label class="f" for="rbTier">Privilege tier</label><select id="rbTier"><option value="custom" selected>Custom (from input)</option><option value="read">Read</option><option value="write">Write</option><option value="admin">Admin (no ownership)</option></select></div><div><label class="f" for="rbFuture">Object grants</label><select id="rbFuture"><option value="both" selected>All + future</option><option value="future">Future only</option><option value="existing">Existing (all) only</option></select></div><div><label class="f" for="rbGrantOption">Grant option</label><select id="rbGrantOption"><option value="no" selected>No</option><option value="yes">With grant option</option></select></div><div><label class="f" for="rbOwner">Role ownership</label><select id="rbOwner"><option value="sysadmin" selected>SYSADMIN owns roles</option><option value="none">Leave as-is</option></select></div></div><div class="row"><div><label class="f" for="rbFunctional">Functional role (inherits access role)</label><input type="text" id="rbFunctional" placeholder="ANALYST"></div><div><label class="f" for="rbUsers">Users granted the functional role</label><input type="text" id="rbUsers" placeholder="alice, bob"></div></div><div class="hint">Lines: <code>role | db.schema[, db2.schema2] | privileges | warehouse[:usage+operate]</code> — privileges are bare table privileges, a tier word (read/write/admin), or scoped groups like <code>table:select,insert; view:select; schema:create table; stage:read,write; file-format:usage</code>. Directives: <code>functional: ANALYST inherits ACCESS_R ; users=alice</code>, <code>grant: stage db.sch.stg : read,write to ROLE</code>, <code>transfer: table db.sch.tbl to ROLE copy grants</code>, <code>masking: db.sch.pol on db.sch.tbl.email type=string exempt=ANALYST</code>, <code>row-access: db.sch.pol on db.sch.tbl.region allowed=US|EU exempt=DATA_ADMIN</code>.</div>',
 run:function(inp){
  /* Accelerator grammar (see extras hint). Access roles hold object grants;
     functional roles inherit access roles; users get functional roles only.
     SYSADMIN owns the roles, SECURITYADMIN runs the grants. Quoted
     identifiers ("My Schema") keep their case and are re-escaped; plain
     identifiers are upper-cased. Anything unrecognised throws — a grant
     script that silently drops a privilege or a schema is worse than none. */
  function elVal(id){try{var e=(typeof $==="function")?$(id):null;return e?String(e.value==null?"":e.value).trim():"";}catch(err){return "";}}
  function pick(id,allowed,def,label){
    var v=(elVal(id)||def).toLowerCase();
    if(allowed.indexOf(v)<0)throw new Error("Unknown "+label+" '"+v+"' — pick one of: "+allowed.join(", ")+".");
    return v;
  }
  var tierExtra=pick("rbTier",["custom","read","write","admin"],"custom","privilege tier");
  var futureMode=pick("rbFuture",["both","future","existing"],"both","object-grants mode");
  var grantOption=pick("rbGrantOption",["no","yes"],"no","grant-option setting")==="yes";
  var ownerPattern=pick("rbOwner",["sysadmin","none"],"sysadmin","role-ownership pattern");
  var detectedEnglish=null;
  (function(){
    var raw=String(inp||"").trim();
    if(!raw||raw.indexOf("|")>=0||raw.indexOf("\n")>=0)return;
    var m=raw.match(/^(?:give|grant)\s+([A-Za-z_][\w$]*)\s+([a-z][a-z, ]*?)\s+on\s+([A-Za-z_][\w$.]*)(?:\s+and\s+usage\s+on\s+(?:warehouse\s+)?([A-Za-z_][\w$]*))?\.?$/i)
      ||raw.match(/^grant\s+([a-z][a-z, ]*?)\s+on\s+(?:schema\s+)?([A-Za-z_][\w$.]*)\s+to\s+(?:role\s+)?([A-Za-z_][\w$]*)(?:\s+with\s+usage\s+on\s+(?:warehouse\s+)?([A-Za-z_][\w$]*))?\.?$/i);
    if(!m)return;
    var role,privs,schema,wh;
    if(/^(give|grant)\s+[A-Za-z_][\w$]*\s+[a-z]/i.test(raw)&&m[2]&&/\./.test(m[3]||"")){role=m[1];privs=m[2];schema=m[3];wh=m[4];}
    else{privs=m[1];schema=m[2];role=m[3];wh=m[4];}
    if(!schema||schema.indexOf(".")<0)return;
    inp=role+" | "+schema+" | "+privs.trim().replace(/\s+/g," ")+(wh?" | "+wh:"");
    detectedEnglish="-- Detected: plain English — converted to role | database.schema | privileges"+(wh?" | warehouse":"")+". Edit input to use native syntax.";
  })();
  var functionalExtra=elVal("rbFunctional");
  var usersExtra=elVal("rbUsers");
  if(usersExtra&&!functionalExtra)throw new Error("Users are granted a functional role, never an access role directly — set the functional role first, or use a 'functional:' line with users=...");

  function ident(raw,label){
    var s=String(raw==null?"":raw).trim();
    if(!s)throw new Error(label+" is empty — give a plain identifier or a \"quoted identifier\".");
    if(s.charAt(0)==='"'){
      var m=s.match(/^"((?:[^"]|"")+)"$/);
      if(!m)throw new Error(label+" '"+s+"' is not a plain identifier or a well-formed \"quoted identifier\" (double an embedded quote to escape it).");
      var v=m[1].replace(/""/g,'"');
      if(!v.trim()||/[\u0000-\u001f\u007f]/.test(v))throw new Error(label+" '"+s+"' is not a plain identifier — quoted identifiers here may not be blank or contain control characters.");
      if(v.length>255)throw new Error(label+" is longer than Snowflake's 255-character identifier limit.");
      return {sql:'"'+v.replace(/"/g,'""')+'"',key:"Q:"+v,plain:null};
    }
    if(!/^[A-Za-z_][A-Za-z0-9_$]*$/.test(s))throw new Error(label+" '"+s+"' is not a plain Snowflake identifier — use letters/digits/_/$ starting with a letter or _, or a \"quoted identifier\".");
    if(s.length>255)throw new Error(label+" '"+s+"' is longer than Snowflake's 255-character identifier limit.");
    return {sql:s.toUpperCase(),key:"U:"+s.toUpperCase(),plain:s.toUpperCase()};
  }
  function splitTop(s,sep){
    var out=[],cur="",inQ=false,depth=0;
    for(var i=0;i<s.length;i++){
      var ch=s.charAt(i);
      if(inQ){cur+=ch;if(ch==='"'){if(s.charAt(i+1)==='"'){cur+='"';i++;}else inQ=false;}continue;}
      if(ch==='"'){inQ=true;cur+=ch;continue;}
      if(ch==="(")depth++; if(ch===")")depth--;
      if(ch===sep&&depth===0){out.push(cur);cur="";continue;}
      cur+=ch;
    }
    if(inQ)throw new Error("Unbalanced double quote in '"+s.trim()+"' — close the quoted identifier (double an embedded quote to escape it).");
    out.push(cur);return out;
  }
  function qual(raw,label,minParts,maxParts){
    var parts=splitTop(String(raw),".").map(function(p){return p.trim();});
    if(parts.length<minParts||parts.length>maxParts)
      throw new Error(label+" '"+String(raw).trim()+"' must be "+(maxParts===2?"database.schema (two parts)":minParts+" to "+maxParts+" dot-separated parts")+" — got "+parts.length+" part(s). Nothing is silently dropped; fix the name.");
    var ids=parts.map(function(p,i){return ident(p,label+" part "+(i+1));});
    return {parts:ids,sql:ids.map(function(x){return x.sql;}).join("."),key:ids.map(function(x){return x.key;}).join(".")};
  }
  function lit(s){return "'"+String(s).replace(/'/g,"''")+"'";}
  var SYSTEM_ROLES={PUBLIC:1,ACCOUNTADMIN:1,SECURITYADMIN:1,USERADMIN:1,SYSADMIN:1,ORGADMIN:1};
  function roleIdent(raw,label,allowSystem){
    var id=ident(raw,label||"Role");
    var name=id.plain||id.key.slice(2);
    if(!allowSystem&&SYSTEM_ROLES[name])
      throw new Error("'"+name+"' is a Snowflake system role — this generator will not create it or grant object privileges to it (PUBLIC would give the grants to every user). Name your own access/functional role.");
    return id;
  }

  var SCOPES={
    "table":{future:"tables",privs:["SELECT","INSERT","UPDATE","DELETE","TRUNCATE","REFERENCES","OWNERSHIP","ALL PRIVILEGES"]},
    "view":{future:"views",privs:["SELECT","REFERENCES","OWNERSHIP","ALL PRIVILEGES"]},
    "stage":{future:"stages",privs:["READ","WRITE","OWNERSHIP","ALL PRIVILEGES"]},
    "file-format":{future:"file formats",privs:["USAGE","OWNERSHIP","ALL PRIVILEGES"]},
    "sequence":{future:"sequences",privs:["USAGE","OWNERSHIP","ALL PRIVILEGES"]},
    "function":{future:"functions",privs:["USAGE","OWNERSHIP","ALL PRIVILEGES"]},
    "procedure":{future:"procedures",privs:["USAGE","OWNERSHIP","ALL PRIVILEGES"]},
    "masking-policy":{future:"masking policies",privs:["APPLY","OWNERSHIP","ALL PRIVILEGES"]},
    "row-access-policy":{future:"row access policies",privs:["APPLY","OWNERSHIP","ALL PRIVILEGES"]},
    "schema":{future:null,privs:["USAGE","CREATE TABLE","CREATE TEMPORARY TABLE","CREATE VIEW","CREATE STAGE","CREATE FILE FORMAT","CREATE SEQUENCE","CREATE FUNCTION","CREATE PROCEDURE","CREATE TASK","CREATE STREAM","CREATE PIPE","CREATE MASKING POLICY","CREATE ROW ACCESS POLICY","CREATE TAG","MODIFY","MONITOR","OWNERSHIP","ALL PRIVILEGES"]},
    "database":{future:null,privs:["USAGE","CREATE SCHEMA","MODIFY","MONITOR","REFERENCE_USAGE","IMPORTED PRIVILEGES","OWNERSHIP","ALL PRIVILEGES"]},
    "warehouse":{future:null,privs:["USAGE","OPERATE","MONITOR","MODIFY","APPLY","OWNERSHIP","ALL PRIVILEGES"]}
  };
  var SCOPE_ALIAS={tables:"table",views:"view",stages:"stage","file format":"file-format",fileformat:"file-format",ff:"file-format",sequences:"sequence",functions:"function",procedures:"procedure","masking policy":"masking-policy",masking:"masking-policy","row access policy":"row-access-policy","row-access":"row-access-policy",db:"database",wh:"warehouse"};
  function normScope(raw){
    var s=String(raw).trim().toLowerCase().replace(/_/g," ");
    if(SCOPES[s])return s;
    if(SCOPE_ALIAS[s])return SCOPE_ALIAS[s];
    var hyph=s.replace(/ /g,"-");
    if(SCOPES[hyph])return hyph;
    return null;
  }
  function normPriv(raw,scope){
    var p=String(raw).trim().toUpperCase().replace(/[_-]+/g," ").replace(/\s+/g," ");
    if(p==="ALL")p="ALL PRIVILEGES";
    if(p==="REFERENCE USAGE")p="REFERENCE_USAGE";
    if(p==="CREATE TEMP TABLE")p="CREATE TEMPORARY TABLE";
    if(SCOPES[scope].privs.indexOf(p)<0){
      var hint="";
      if(scope==="stage"&&p==="USAGE")hint=" — stages take READ/WRITE, not USAGE";
      if(scope==="view"&&(p==="INSERT"||p==="UPDATE"||p==="DELETE"||p==="TRUNCATE"))hint=" — views are read-only here; put write privileges under table:";
      throw new Error("Unknown privilege '"+String(raw).trim()+"' for "+scope+hint+" — valid "+scope+" privileges: "+SCOPES[scope].privs.join(", ").toLowerCase()+".");
    }
    return p;
  }
  function checkPrivSet(scope,list){
    if(list.indexOf("ALL PRIVILEGES")>=0&&list.length>1)
      throw new Error(scope+": 'all privileges' already includes "+list.filter(function(p){return p!=="ALL PRIVILEGES";}).join(", ")+" — list either all privileges or the named privileges, not both.");
    if(list.indexOf("OWNERSHIP")>=0&&grantOption)
      throw new Error(scope+": OWNERSHIP cannot be granted WITH GRANT OPTION — turn the grant-option setting off, or drop ownership (use a transfer: line for an ownership handover).");
  }
  var TIERS={
    read:{"table":["SELECT"],"view":["SELECT"],"sequence":["USAGE"],"file-format":["USAGE"],"stage":["READ"],"warehouse":["USAGE"]},
    write:{"table":["SELECT","INSERT","UPDATE","DELETE"],"view":["SELECT"],"sequence":["USAGE"],"file-format":["USAGE"],"stage":["READ","WRITE"],
      "schema":["CREATE TABLE","CREATE TEMPORARY TABLE","CREATE VIEW","CREATE STAGE","CREATE FILE FORMAT","CREATE SEQUENCE"],"warehouse":["USAGE"]},
    admin:{"table":["SELECT","INSERT","UPDATE","DELETE","TRUNCATE","REFERENCES"],"view":["SELECT","REFERENCES"],"sequence":["USAGE"],"file-format":["USAGE"],
      "function":["USAGE"],"procedure":["USAGE"],"masking-policy":["APPLY"],"row-access-policy":["APPLY"],"stage":["READ","WRITE"],
      "schema":["CREATE TABLE","CREATE TEMPORARY TABLE","CREATE VIEW","CREATE STAGE","CREATE FILE FORMAT","CREATE SEQUENCE","CREATE FUNCTION","CREATE PROCEDURE","CREATE TASK","CREATE STREAM","CREATE PIPE","CREATE MASKING POLICY","CREATE ROW ACCESS POLICY","CREATE TAG","MODIFY","MONITOR"],
      "database":["CREATE SCHEMA","MODIFY","MONITOR"],"warehouse":["USAGE","OPERATE","MONITOR","MODIFY"]}
  };
  function cloneSpec(spec){var o={};for(var k in spec)o[k]=spec[k].slice();return o;}
  function parsePrivSpec(specRaw){
    var spec=String(specRaw).trim();
    var tierWord=spec.toLowerCase().replace(/[\s_]+/g,"-");
    if(tierWord==="read-only")tierWord="read";
    if(TIERS[tierWord]){
      if(tierExtra!=="custom"&&tierExtra!==tierWord)
        throw new Error("Privilege tier is set to '"+tierExtra+"' in the controls but the input says '"+tierWord+"' — pick one place to set the tier.");
      return {spec:cloneSpec(TIERS[tierWord]),tier:tierWord};
    }
    if(!spec)throw new Error("List at least one privilege (e.g. select), a tier word (read/write/admin), or scoped groups (table:select; view:select).");
    if(tierExtra!=="custom")
      throw new Error("Privilege tier '"+tierExtra+"' is selected in the controls, so the privilege field must say '"+tierExtra+"' (or set the tier control back to Custom to use '"+spec+"'). Tier and custom list are not merged silently.");
    var out={};
    spec.split(";").forEach(function(group){
      group=group.trim();
      if(!group)throw new Error("Empty privilege group in '"+spec+"' — remove the stray ';'.");
      var scope="table",listRaw=group,bare=true;
      var ci=group.indexOf(":");
      if(ci>=0){bare=false;scope=normScope(group.slice(0,ci));listRaw=group.slice(ci+1);
        if(!scope)throw new Error("Unknown privilege scope '"+group.slice(0,ci).trim()+"' — scopes: "+Object.keys(SCOPES).join(", ")+".");}
      if(!listRaw.trim())throw new Error("Scope '"+scope+":' lists no privileges — e.g. "+scope+":"+(scope==="table"?"select":SCOPES[scope].privs[0].toLowerCase())+".");
      var list=out[scope]||(out[scope]=[]);
      listRaw.split(",").forEach(function(p){
        if(!p.trim())throw new Error("Empty privilege in '"+group+"' — remove the stray comma.");
        var np=normPriv(p,scope);
        if(list.indexOf(np)<0)list.push(np);
        /* legacy bare privileges also covered views for read-side privs */
        if(bare&&["SELECT","REFERENCES","ALL PRIVILEGES"].indexOf(np)>=0){
          var vl=out.view||(out.view=[]);
          if(vl.indexOf(np)<0)vl.push(np);
        }
      });
    });
    for(var s in out)checkPrivSet(s,out[s]);
    return {spec:out,tier:null};
  }

  var out=["-- Snowflake RBAC — run as SECURITYADMIN (grants) with SYSADMIN owning roles/objects.",
           "-- Access roles hold object grants; functional roles inherit access roles; users get functional roles only.",
           "-- Keep ACCOUNTADMIN out of day-to-day work."];
  if(detectedEnglish)out.push(detectedEnglish);
  var createdRoles={},accessRoles={},functionalRoles={},inheritEdges=[],schemaKeys=[],auditRoles=[],functionalApplied={};
  function ensureRole(id,kind){
    if(kind==="access")accessRoles[id.key]=id;
    if(kind==="functional")functionalRoles[id.key]=id;
    if(createdRoles[id.key])return;
    createdRoles[id.key]=1;auditRoles.push(id);
    out.push("create role if not exists "+id.sql+";");
    if(ownerPattern==="sysadmin")
      out.push("grant ownership on role "+id.sql+" to role SYSADMIN;  -- SYSADMIN owns roles; SECURITYADMIN only manages grants");
  }
  function grantSuffix(withOption){return withOption&&grantOption?" with grant option":"";}
  function emitObjectGrants(scope,privs,schemaQ,role){
    var plural=SCOPES[scope].future;
    privs.forEach(function(pr){
      if(pr==="OWNERSHIP"||pr==="ALL PRIVILEGES")
        out.push("-- ⚠ "+pr+" on "+plural+" is not least-privilege — emitted because you asked for it; prefer named privileges, and note ownership transfer also moves the right to grant/revoke.");
      if(pr==="OWNERSHIP"){
        if(futureMode==="future")
          throw new Error(scope+": OWNERSHIP cannot be granted on future "+plural+" — use All + future / Existing only, or a transfer: line for named objects.");
        out.push("grant ownership on all "+plural+" in schema "+schemaQ.sql+" to role "+role.sql+" copy current grants;");
        if(futureMode==="both")out.push("-- note: OWNERSHIP cannot be granted on future "+plural+" — new objects stay owned by their creator; re-run this script or use a managed-access schema.");
        return;
      }
      if(futureMode!=="future")
        out.push("grant "+pr+" on all "+plural+" in schema "+schemaQ.sql+" to role "+role.sql+grantSuffix(true)+";");
      if(futureMode!=="existing")
        out.push("grant "+pr+" on future "+plural+" in schema "+schemaQ.sql+" to role "+role.sql+";"+(grantOption?"  -- future grants carry no grant option; re-run after new objects land if delegation is needed":""));
    });
  }
  function emitDirectGrants(scope,privs,targetSql,role){
    privs.forEach(function(pr){
      if(pr==="OWNERSHIP"||pr==="ALL PRIVILEGES")
        out.push("-- ⚠ "+pr+" on "+scope+" "+targetSql+" is not least-privilege — emitted because you asked for it.");
      if(pr==="OWNERSHIP")
        out.push("grant ownership on "+scope+" "+targetSql+" to role "+role.sql+" copy current grants;");
      else
        out.push("grant "+pr+" on "+scope+" "+targetSql+" to role "+role.sql+grantSuffix(true)+";");
    });
  }

  var text=String(inp==null?"":inp);
  if(!text.trim())throw new Error("Use: role | database.schema | privileges (comma list, tier word, or scoped groups) | warehouse (optional) — one grant line per access role, plus optional functional:/grant:/transfer:/masking:/row-access: directive lines.");
  var grantLineCount=0,directiveCount=0;
  var preAccess={},preFunctional={};
  text.split(/\r?\n/).forEach(function(l){
    l=l.trim();if(!l)return;
    var fm=l.match(/^(?:functional|hierarchy)\s*:\s*("[^"]+"|[A-Za-z_][\w$]*)/i);
    if(fm){try{preFunctional[roleIdent(fm[1],"Role").key]=1;}catch(e){}return;}
    var gm=l.match(/^(?:grant|transfer)\s*:[\s\S]*\bto\s+("[^"]+"|[A-Za-z_][\w$]*)/i);
    if(gm){try{preAccess[roleIdent(gm[1],"Role").key]=1;}catch(e){}return;}
    if(l.indexOf("|")>=0){try{preAccess[roleIdent(splitTop(l,"|")[0],"Role").key]=1;}catch(e){}}
  });
  text.split(/\r?\n/).forEach(function(rawLine){
    var line=rawLine.trim();
    if(!line||line.indexOf("--")===0||line.charAt(0)==="#")return;
    var dm=line.match(/^([a-z][a-z-]*)\s*:\s*([\s\S]+)$/i);
    var directive=dm?dm[1].toLowerCase():null;
    if(directive&&["functional","hierarchy","user","grant","transfer","masking","row-access"].indexOf(directive)>=0){
      directiveCount++;handleDirective(directive,dm[2].trim(),line);return;
    }
    if(directive&&line.indexOf("|")<0)
      throw new Error("Unknown directive '"+directive+":' — directives: functional:, hierarchy:, user:, grant:, transfer:, masking:, row-access:. A grant line looks like: role | database.schema | select | warehouse.");
    var p=splitTop(line,"|").map(function(x){return x.trim();});
    if(p.length<3||p.length>4)
      throw new Error("Use: role | database.schema[, db2.schema2] | privileges | warehouse (optional) — got "+p.length+" field(s) in '"+line+"'. Extra fields are not silently dropped.");
    var role=roleIdent(p[0],"Role");
    var schemas=splitTop(p[1],",").map(function(s){
      if(!s.trim())throw new Error("Empty schema entry in '"+p[1]+"' — remove the stray comma.");
      var q=qual(s,"Schema",1,2);
      if(q.parts.length===1)throw new Error("Schema '"+s.trim()+"' is a single name — give database.schema (e.g. analytics.marts, or analytics.PUBLIC if you mean the PUBLIC schema). One name was not guessed as a database with a PUBLIC schema.");
      return q;
    });
    var seenSchema={};
    schemas.forEach(function(q){
      if(seenSchema[q.key])throw new Error("Schema "+q.sql+" is listed twice for role "+role.sql+" — keep one entry.");
      seenSchema[q.key]=1;
      if(schemaKeys.indexOf(q.sql)<0)schemaKeys.push(q.sql);
    });
    if(schemas.length>20)throw new Error("At most 20 schemas per grant line — split '"+role.sql+"' across lines so the script stays reviewable.");
    var parsed=parsePrivSpec(p[2]),spec=parsed.spec;
    var warehouses=[];
    if(p[3]){
      warehouses=splitTop(p[3],",").map(function(w){
        w=w.trim();
        if(!w)throw new Error("Empty warehouse entry in '"+p[3]+"' — remove the stray comma.");
        var wm=w.match(/^("[^"]+"|[A-Za-z_][A-Za-z0-9_$]*)\s*(?:[:\(]\s*([A-Za-z+ ]+?)\s*\)?)?$/);
        if(!wm)throw new Error("Warehouse '"+w+"' is not a plain identifier with optional :priv+priv — e.g. compute_wh or compute_wh:usage+operate.");
        var wid=ident(wm[1],"Warehouse");
        var wprivs=null;
        if(wm[2]!=null){
          wprivs=[];
          wm[2].split("+").forEach(function(x){
            if(!x.trim())throw new Error("Empty warehouse privilege in '"+w+"' — separate privileges with '+', e.g. usage+operate.");
            var np=normPriv(x,"warehouse");
            if(wprivs.indexOf(np)<0)wprivs.push(np);
          });
          checkPrivSet("warehouse",wprivs);
        }
        return {id:wid,privs:wprivs};
      });
      var seenWh={};
      warehouses.forEach(function(w){
        if(seenWh[w.id.key])throw new Error("Warehouse "+w.id.sql+" is listed twice — merge its privileges into one entry.");
        seenWh[w.id.key]=1;
      });
    }
    if(spec.warehouse&&!warehouses.length){
      if(parsed.tier)delete spec.warehouse; /* tier warehouse privs apply only when a warehouse is named */
      else throw new Error("warehouse: privileges are listed but no warehouse is named — add it as the 4th field, e.g. | compute_wh.");
    }
    if(spec.warehouse&&warehouses.some(function(w){return w.privs;}))
      throw new Error("Warehouse privileges are set both in the privilege field (warehouse:...) and per-warehouse (name:usage+operate) — pick one place.");
    grantLineCount++;
    out.push("","-- Access role "+role.sql+(parsed.tier?" ("+parsed.tier+" tier)":"")+" on "+schemas.map(function(q){return q.sql;}).join(", "));
    ensureRole(role,"access");
    var dbUsageDone={};
    schemas.forEach(function(q){
      var db=q.parts[0];
      var dbPrivs=(spec.database||[]).slice();
      if(dbPrivs.indexOf("USAGE")<0&&dbPrivs.indexOf("ALL PRIVILEGES")<0&&dbPrivs.indexOf("OWNERSHIP")<0)dbPrivs.unshift("USAGE");
      if(!dbUsageDone[db.key]){dbUsageDone[db.key]=1;emitDirectGrants("database",dbPrivs,db.sql,role);}
      var schPrivs=(spec.schema||[]).slice();
      if(schPrivs.indexOf("USAGE")<0&&schPrivs.indexOf("ALL PRIVILEGES")<0&&schPrivs.indexOf("OWNERSHIP")<0)schPrivs.unshift("USAGE");
      emitDirectGrants("schema",schPrivs,q.sql,role);
      ["table","view","stage","file-format","sequence","function","procedure","masking-policy","row-access-policy"].forEach(function(scope){
        if(spec[scope])emitObjectGrants(scope,spec[scope],q,role);
      });
    });
    warehouses.forEach(function(w){
      emitDirectGrants("warehouse",w.privs||spec.warehouse||["USAGE"],w.id.sql,role);
    });
    if(functionalExtra&&!functionalApplied[functionalExtra.toUpperCase()+"|"+role.key]){
      functionalApplied[functionalExtra.toUpperCase()+"|"+role.key]=1;
      var fn=roleIdent(functionalExtra,"Functional role");
      out.push("","-- Functional role "+fn.sql+" inherits access role "+role.sql+" (people get "+fn.sql+", never "+role.sql+" directly)");
      ensureRole(fn,"functional");
      inheritEdges.push([fn,role]);
      out.push("grant role "+role.sql+" to role "+fn.sql+";");
      if(usersExtra){
        splitTop(usersExtra,",").forEach(function(u){
          if(!u.trim())throw new Error("Empty user entry in the users field — remove the stray comma.");
          out.push("grant role "+fn.sql+" to user "+ident(u,"User").sql+";");
        });
      }
    }
  });
  if(!grantLineCount&&!directiveCount)
    throw new Error("Add at least one grant line, e.g. analyst | analytics.marts | select | compute_wh.");

  function handleDirective(kind,rest,line){
    var m;
    if(kind==="functional"||kind==="hierarchy"){
      m=rest.match(/^("[^"]+"|[A-Za-z_][A-Za-z0-9_$]*)\s+inherits\s+([\s\S]+)$/i);
      if(!m)throw new Error("Use: "+kind+": ROLE inherits ACCESS_ROLE[, ACCESS_ROLE2]"+(kind==="functional"?" ; users=alice,bob":"")+" — got '"+line+"'.");
      var parent=roleIdent(m[1],kind==="functional"?"Functional role":"Parent role");
      var tail=m[2],users=null;
      var um=tail.match(/^([\s\S]*?)\s*;\s*users\s*=\s*([\s\S]+)$/i);
      if(um){tail=um[1];users=um[2];}
      else if(tail.indexOf(";")>=0)throw new Error(kind+" line '"+line+"': after ';' only users=alice,bob is understood.");
      if(users&&kind==="hierarchy")throw new Error("hierarchy: lines take no users= — use functional: for a role people are granted.");
      var children=splitTop(tail,",").map(function(c){
        if(!c.trim())throw new Error("Empty inherited-role entry in '"+line+"' — remove the stray comma.");
        return roleIdent(c,"Inherited role");
      });
      var seenChild={};
      children.forEach(function(c){
        if(c.key===parent.key)throw new Error("Role "+parent.sql+" cannot inherit itself.");
        if(seenChild[c.key])throw new Error("Role "+c.sql+" is inherited twice by "+parent.sql+" — keep one entry.");
        seenChild[c.key]=1;
      });
      out.push("","-- "+(kind==="functional"?"Functional role ":"Hierarchy: ")+parent.sql+" inherits "+children.map(function(c){return c.sql;}).join(", "));
      ensureRole(parent,kind==="functional"?"functional":"access");
      children.forEach(function(c){
        ensureRole(c,"access");
        inheritEdges.push([parent,c]);
        out.push("grant role "+c.sql+" to role "+parent.sql+";");
      });
      if(users)splitTop(users,",").forEach(function(u){
        if(!u.trim())throw new Error("Empty user entry in '"+line+"' — remove the stray comma.");
        out.push("grant role "+parent.sql+" to user "+ident(u,"User").sql+";");
      });
      return;
    }
    if(kind==="user"){
      m=rest.match(/^("[^"]+"|[A-Za-z_][A-Za-z0-9_$]*)\s*=\s*([\s\S]+)$/);
      if(!m)throw new Error("Use: user: alice = ANALYST[, DATA_ENGINEER] — got '"+line+"'.");
      var user=ident(m[1],"User");
      out.push("");
      splitTop(m[2],",").forEach(function(r){
        if(!r.trim())throw new Error("Empty role entry in '"+line+"' — remove the stray comma.");
        var rid=roleIdent(r,"Role");
        if((accessRoles[rid.key]||preAccess[rid.key])&&!functionalRoles[rid.key]&&!preFunctional[rid.key])
          out.push("-- ⚠ "+rid.sql+" is an access role in this script — granting it straight to a user bypasses the functional-role layer; prefer a functional role that inherits it.");
        out.push("grant role "+rid.sql+" to user "+user.sql+";");
      });
      return;
    }
    if(kind==="grant"){
      m=rest.match(/^(\S+)\s+([\s\S]+?)\s*:\s*([\s\S]+?)\s+to\s+("[^"]+"|[A-Za-z_][A-Za-z0-9_$]*)$/i);
      if(!m)throw new Error("Use: grant: stage db.schema.stage_name : read,write to ROLE — got '"+line+"'.");
      var scope=normScope(m[1]);
      if(!scope)throw new Error("Unknown object type '"+m[1]+"' in grant: line — types: "+Object.keys(SCOPES).join(", ")+".");
      var objRaw=m[2].trim(),sig="";
      var sigM=objRaw.match(/^([\s\S]+?)\s*\(([^()]*)\)$/);
      if(scope==="function"||scope==="procedure"){
        if(!sigM)throw new Error("grant: "+scope+" needs its argument signature, e.g. grant: "+scope+" db.schema.name(number, varchar) : usage to ROLE.");
        objRaw=sigM[1].trim();
        var types=sigM[2].split(",").map(function(t){return t.trim().toLowerCase();}).filter(Boolean);
        var TYPE_OK=/^(number|numeric|decimal|int|integer|bigint|smallint|float|double|boolean|string|varchar|char|text|date|time|timestamp|timestamp_ntz|timestamp_ltz|timestamp_tz|variant|array|object|binary)(\(\d+(,\d+)?\))?$/;
        types.forEach(function(t){
          if(!TYPE_OK.test(t))throw new Error("grant: "+scope+" signature type '"+t+"' is not a recognised Snowflake type — e.g. (number, varchar).");
        });
        sig="("+types.join(", ")+")";
      }else if(sigM)throw new Error("grant: "+scope+" takes no (signature) — only function/procedure do.");
      var maxP=(scope==="database"||scope==="warehouse")?1:scope==="schema"?2:3;
      var obj=qual(objRaw,scope+" name",1,maxP);
      if(scope==="schema"&&obj.parts.length===1)throw new Error("grant: schema '"+objRaw+"' is a single name — give database.schema (e.g. analytics.marts).");
      var privs=[];
      m[3].split(",").forEach(function(p){
        if(!p.trim())throw new Error("Empty privilege in '"+line+"' — remove the stray comma.");
        var np=normPriv(p,scope);
        if(privs.indexOf(np)<0)privs.push(np);
      });
      checkPrivSet(scope,privs);
      var target=roleIdent(m[4],"Role");
      out.push("","-- Named-object grant: "+scope+" "+obj.sql+sig);
      ensureRole(target,"access");
      emitDirectGrants(scope,privs,obj.sql+sig,target);
      return;
    }
    if(kind==="transfer"){
      m=rest.match(/^(\S+)\s+([\s\S]+?)\s+to\s+("[^"]+"|[A-Za-z_][A-Za-z0-9_$]*)(?:\s+(copy|revoke)\s+grants)?(?:\s+with\s+objects)?$/i);
      if(!m)throw new Error("Use: transfer: table db.schema.tbl to NEW_OWNER copy grants — got '"+line+"' (copy|revoke grants; add 'with objects' for a schema and everything in it).");
      var tScope=m[1].toLowerCase()==="role"?"role":normScope(m[1]);
      if(!tScope)throw new Error("Unknown object type '"+m[1]+"' in transfer: line — types: role, "+Object.keys(SCOPES).join(", ")+".");
      var withObjects=/\swith\s+objects$/i.test(rest);
      if(withObjects&&tScope!=="schema")throw new Error("transfer: 'with objects' only applies to a schema transfer — got "+tScope+".");
      var tObjRaw=m[2].trim(),tSig="";
      var tSigM=tObjRaw.match(/^([\s\S]+?)\s*\(([^()]*)\)$/);
      if(tScope==="function"||tScope==="procedure"){
        if(!tSigM)throw new Error("transfer: "+tScope+" needs its argument signature, e.g. transfer: "+tScope+" db.schema.name(number) to ROLE copy grants.");
        tObjRaw=tSigM[1].trim();
        var tTypes=tSigM[2].split(",").map(function(t){return t.trim().toLowerCase();}).filter(Boolean);
        var T_TYPE_OK=/^(number|numeric|decimal|int|integer|bigint|smallint|float|double|boolean|string|varchar|char|text|date|time|timestamp|timestamp_ntz|timestamp_ltz|timestamp_tz|variant|array|object|binary)(\(\d+(,\d+)?\))?$/;
        tTypes.forEach(function(t){
          if(!T_TYPE_OK.test(t))throw new Error("transfer: "+tScope+" signature type '"+t+"' is not a recognised Snowflake type — e.g. (number, varchar).");
        });
        tSig="("+tTypes.join(", ")+")";
      }else if(tSigM)throw new Error("transfer: "+tScope+" takes no (signature) — only function/procedure do.");
      var tMax=(tScope==="database"||tScope==="warehouse"||tScope==="role")?1:tScope==="schema"?2:3;
      var tObj=tScope==="role"?{sql:roleIdent(tObjRaw,"Role").sql}:qual(tObjRaw,tScope+" name",1,tMax);
      if(tScope==="schema"&&tObj.parts.length===1)throw new Error("transfer: schema '"+tObjRaw+"' is a single name — give database.schema (e.g. analytics.marts).");
      var newOwner=roleIdent(m[3],"New owner role");
      var mode=(m[4]||"copy").toLowerCase();
      out.push("","-- Ownership transfer: "+tScope+" "+tObj.sql+tSig+" -> "+newOwner.sql+" ("+mode+" current grants)");
      ensureRole(newOwner,"access");
      if(tScope==="role"){
        if(m[4])out.push("-- note: role ownership has no copy/revoke-grants clause; existing role grants are unaffected.");
        out.push("grant ownership on role "+tObj.sql+" to role "+newOwner.sql+";");
      }else{
        out.push("grant ownership on "+tScope+" "+tObj.sql+tSig+" to role "+newOwner.sql+" "+mode+" current grants;");
        if(tScope==="schema"){
          if(withObjects){
            ["tables","views","stages","file formats","sequences","functions","procedures"].forEach(function(plural){
              out.push("grant ownership on all "+plural+" in schema "+tObj.sql+" to role "+newOwner.sql+" "+mode+" current grants;");
            });
            out.push("-- future objects in "+tObj.sql+" are owned by their creator role — pair this with future grants or a managed-access schema.");
          }else out.push("-- note: schema ownership alone does not move the objects inside it — add 'with objects' to transfer those too.");
        }
        if(mode==="revoke")out.push("-- ⚠ revoke current grants strips every existing grant on the object — re-issue the grants the new owner still needs.");
      }
      return;
    }
    if(kind==="masking"||kind==="row-access"){
      var isMask=kind==="masking";
      m=rest.match(/^(\S+)\s+on\s+(\S+)\s*([\s\S]*)$/i);
      if(!m)throw new Error("Use: "+kind+": db.schema.policy on db.schema.table.column "+(isMask?"type=string exempt=ANALYST":"allowed=US|EU exempt=DATA_ADMIN")+" — got '"+line+"'.");
      var pol=qual(m[1],"Policy name",1,3);
      var colParts=splitTop(m[2],".").map(function(x){return x.trim();});
      if(colParts.length<2||colParts.length>4)
        throw new Error(kind+" target '"+m[2]+"' must be table.column up to database.schema.table.column — got "+colParts.length+" part(s).");
      var colId=ident(colParts[colParts.length-1],"Column");
      var tbl=qual(colParts.slice(0,-1).join("."),"Table",1,3);
      var opts={};
      m[3].trim().split(/\s+/).filter(Boolean).forEach(function(tok){
        var om=tok.match(/^([a-z-]+)=([\s\S]+)$/i);
        if(!om)throw new Error(kind+" option '"+tok+"' is not key=value — options: "+(isMask?"type=, mask=, exempt=, applier=":"allowed=, type=, exempt=, applier=")+".");
        var k=om[1].toLowerCase();
        if(opts[k]!=null)throw new Error(kind+" option '"+k+"=' is given twice — keep one.");
        opts[k]=om[2];
      });
      var allowedOpts=isMask?["type","mask","exempt","applier"]:["allowed","type","exempt","applier"];
      for(var ok in opts)if(allowedOpts.indexOf(ok)<0)
        throw new Error("Unknown "+kind+" option '"+ok+"=' — options: "+allowedOpts.map(function(x){return x+"=";}).join(", ")+".");
      if(!opts.exempt)throw new Error(kind+" policy "+pol.sql+" needs exempt=ROLE[,ROLE2] — the roles that see unmasked/unfiltered data. Without it nobody could read the column, owner included.");
      var exempt=opts.exempt.split(",").map(function(r){
        if(!r.trim())throw new Error("Empty exempt role in '"+line+"' — remove the stray comma.");
        return roleIdent(r,"Exempt role",true);
      });
      var exemptTest=exempt.map(function(r){return "is_role_in_session("+lit(r.plain||r.sql.replace(/^"|"$/g,"").replace(/""/g,'"'))+")";}).join(" or ");
      var typeName=(opts.type||"string").toLowerCase();
      var SQL_TYPE={string:"STRING",number:"NUMBER",date:"DATE",timestamp:"TIMESTAMP_NTZ",boolean:"BOOLEAN"};
      if(!SQL_TYPE[typeName])throw new Error(kind+" type '"+opts.type+"' is unknown — types: string, number, date, timestamp, boolean.");
      out.push("");
      if(isMask){
        var MASKS={string:{redact:"'***MASKED***'",sha2:"sha2(val)",null:"null"},
                   number:{zero:"0",null:"null"},
                   date:{null:"null"},timestamp:{null:"null"},
                   boolean:{false:"false",null:"null"}};
        var maskName=(opts.mask||(typeName==="string"?"redact":typeName==="number"?"zero":"null")).toLowerCase();
        if(!MASKS[typeName][maskName])
          throw new Error("mask="+maskName+" does not fit a "+typeName+" column — masks for "+typeName+": "+Object.keys(MASKS[typeName]).join(", ")+".");
        out.push("-- Masking policy "+pol.sql+" on "+tbl.sql+"."+colId.sql+" ("+typeName+", "+maskName+"; exempt: "+exempt.map(function(r){return r.sql;}).join(", ")+")");
        out.push("create masking policy if not exists "+pol.sql+" as (val "+SQL_TYPE[typeName]+") returns "+SQL_TYPE[typeName]+" ->");
        out.push("  case when "+exemptTest+" then val else "+MASKS[typeName][maskName]+" end;");
        out.push("alter table "+tbl.sql+" modify column "+colId.sql+" set masking policy "+pol.sql+";");
        out.push("-- undo: alter table "+tbl.sql+" modify column "+colId.sql+" unset masking policy;");
        out.push("-- note: the policy owner and ACCOUNTADMIN still see raw values; is_role_in_session honours inherited (functional) roles. Exempt roles are referenced, not created — they must already exist.");
      }else{
        if(typeName!=="string"&&typeName!=="number")
          throw new Error("row-access type must be string or number (the filtered column's type) — got '"+opts.type+"'.");
        if(!opts.allowed)throw new Error("row-access policy "+pol.sql+" needs allowed=value1|value2 — the "+colId.sql+" values non-exempt roles may see.");
        var vals=opts.allowed.split("|").map(function(v){return v.trim();});
        if(vals.some(function(v){return v==="";}))throw new Error("allowed= has an empty entry in '"+line+"' — separate values with '|'.");
        var seenVal={};
        vals.forEach(function(v){
          if(seenVal[v])throw new Error("allowed= repeats '"+v+"' — keep one entry.");
          seenVal[v]=1;
          if(typeName==="number"&&!/^-?\d+(\.\d+)?$/.test(v))throw new Error("allowed value '"+v+"' is not a number but type=number — fix the value or the type.");
          if(/[\u0000-\u001f\u007f]/.test(v))throw new Error("allowed value '"+v+"' contains control characters.");
        });
        var valList=vals.map(function(v){return typeName==="number"?v:lit(v);}).join(", ");
        out.push("-- Row access policy "+pol.sql+" on "+tbl.sql+"("+colId.sql+") — allowed: "+vals.join(", ")+"; exempt: "+exempt.map(function(r){return r.sql;}).join(", "));
        out.push("create row access policy if not exists "+pol.sql+" as (val "+SQL_TYPE[typeName]+") returns boolean ->");
        out.push("  "+exemptTest+" or val in ("+valList+");");
        out.push("alter table "+tbl.sql+" add row access policy "+pol.sql+" on ("+colId.sql+");");
        out.push("-- undo: alter table "+tbl.sql+" drop row access policy "+pol.sql+";");
        out.push("-- note: one row access policy per table; the policy owner and ACCOUNTADMIN bypass it. Exempt roles are referenced, not created — they must already exist.");
      }
      if(opts.applier){
        var applier=roleIdent(opts.applier,"Applier role");
        ensureRole(applier,"access");
        out.push("grant apply on "+(isMask?"masking policy":"row access policy")+" "+pol.sql+" to role "+applier.sql+grantSuffix(true)+";");
      }
      return;
    }
  }

  var graph={};
  inheritEdges.forEach(function(e){(graph[e[0].key]=graph[e[0].key]||[]).push(e);});
  var state={};
  function visit(key,path){
    if(state[key]===2)return;
    if(state[key]===1)throw new Error("Role hierarchy cycle: "+path.join(" -> ")+" — Snowflake rejects cyclic role grants; break the loop.");
    state[key]=1;
    (graph[key]||[]).forEach(function(e){visit(e[1].key,path.concat([e[1].sql]));});
    state[key]=2;
  }
  Object.keys(graph).forEach(function(k){
    var start=inheritEdges.filter(function(e){return e[0].key===k;})[0][0];
    visit(k,[start.sql]);
  });

  out.push("","-- Verify (read-only):");
  auditRoles.forEach(function(r){out.push("show grants to role "+r.sql+";");});
  schemaKeys.forEach(function(s){out.push("show future grants in schema "+s+";");});
  out.push("-- Audit who actually used these grants (ACCOUNTADMIN / SNOWFLAKE.ACCOUNT_USAGE access):");
  out.push("-- select query_start_time, user_name, role_name, object_name, object_domain");
  out.push("-- from snowflake.account_usage.access_history where query_start_time >= dateadd(day, -30, current_timestamp());");
  return out.join("\n");
 }});
