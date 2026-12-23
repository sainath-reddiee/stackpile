/* Stackpile tool: naming-convention-linter (Data Engineering). */
"use strict";
__lazyFill("naming-convention-linter",{id:"naming-convention-linter",cat:"Data Engineering",name:"Naming Convention Linter",desc:"Lint table/column names against warehouse conventions — snake_case, prefixes, booleans, dates, reserved words — with fixes.",
 sample:"CREATE TABLE CustomerOrders (OrderID NUMBER, cust_nm VARCHAR, isActive BOOLEAN, createdDate TIMESTAMP, amt NUMBER, tbl_status VARCHAR)",
 run:function(inp){
  var text=String(inp==null?"":inp).trim();
  if(!text)throw new Error("Paste CREATE TABLE DDL, schema.yml, or one name per line to lint.");
  var names=[],detected="name list";
  var ddl=text.match(/create\s+table\s+(?:if\s+not\s+exists\s+)?([a-z_][\w.]*)\s*\(([\s\S]*)\)/i);
  if(ddl){detected="CREATE TABLE DDL";names.push({n:ddl[1].split(".").pop(),kind:"table"});
    ddl[2].split(",").forEach(function(c){var t=c.trim().split(/\s+/)[0].replace(/["`]/g,"");
      if(t&&!/^(primary|foreign|unique|check|constraint)$/i.test(t))names.push({n:t,kind:"column"});});
  }else if(/models\s*:/.test(text)){detected="dbt schema.yml";
    text.split(/\r?\n/).forEach(function(l){var m=l.match(/-\s*name\s*:\s*['"]?([\w.-]+)/);if(m)names.push({n:m[1],kind:"model/column"});});
  }else text.split(/[\r\n,]+/).map(function(s){return s.trim();}).filter(Boolean).forEach(function(n){names.push({n:n,kind:"name"});});
  if(!names.length)throw new Error("No names found to lint.");
  var RESERVED={order:1,group:1,user:1,select:1,table:1,date:1,timestamp:1,value:1,key:1,index:1,check:1,primary:1};
  var ABBR={cust:"customer",amt:"amount",qty:"quantity",nm:"name",desc:"description",addr:"address",tbl:"(drop tbl_)",tmp:"temp",dt:"date",ts:"timestamp",flg:"flag",ind:"indicator"};
  function snake(n){return n.replace(/([a-z0-9])([A-Z])/g,"$1_$2").replace(/[\s-]+/g,"_").toLowerCase();}
  var F=[];
  names.forEach(function(x){
    var n=x.n,s=snake(n);
    if(n!==s)F.push([n,"not snake_case","rename to "+s]);
    if(RESERVED[n.toLowerCase()])F.push([n,"reserved word","rename, e.g. "+s+"_value / orders — quoting forever is worse"]);
    if(n.length>63)F.push([n,"longer than 63 chars (Postgres identifier limit)","shorten to <=63"]);
    if(/^(tbl_|vw_|sp_|fn_)/i.test(n))F.push([n,"type prefix tbl_/vw_/sp_","drop prefix; use dbt layer prefixes stg_/int_/fct_/dim_ for models"]);
    s.split("_").forEach(function(p){if(ABBR[p])F.push([n,"abbreviation '"+p+"'","spell out: "+ABBR[p]]);});
    if(x.kind==="column"&&/^(active|deleted|valid|enabled|paid|shipped)$/i.test(s))F.push([n,"boolean without is_/has_ prefix","rename is_"+s]);
    if(x.kind==="column"&&/date$/.test(s)&&!/_date$|_on$/.test(s))F.push([n,"date column suffix","prefer "+s.replace(/date$/,"")+"_on (date) or _at (timestamp)"]);
    if(x.kind==="column"&&/(^|_)id$/.test(s)&&s==="id")F.push([n,"bare 'id' column","qualify: <entity>_id so joins/lineage stay readable"]);
    if(/\d$/.test(n))F.push([n,"trailing digit (versioning in name)","use a real column/version table, not "+n]);
    if(/__/.test(n))F.push([n,"double underscore","single underscore"]);
  });
  var out=["Detected: "+detected+" — "+names.length+" name(s) linted against snake_case + dbt layer conventions.",
   "Findings: "+F.length];
  if(!F.length)out.push("","All names pass. Conventions checked: snake_case, reserved words, abbreviations, boolean/date/id suffixes, length.");
  F.forEach(function(f){out.push("  - "+f[0]+": "+f[1]+" → "+f[2]);});
  return out.join("\n");
 }});
