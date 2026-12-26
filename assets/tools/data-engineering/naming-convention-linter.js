/* Stackpile tool: naming-convention-linter (Data Engineering). */
"use strict";
__lazyFill("naming-convention-linter",{id:"naming-convention-linter",cat:"Data Engineering",name:"Naming Convention Linter",desc:"Lint table/column names against warehouse conventions — snake_case, prefixes, booleans, dates, reserved words — with fixes.",
 sample:"CREATE TABLE CustomerOrders (OrderID NUMBER, cust_nm VARCHAR, isActive BOOLEAN, createdDate TIMESTAMP, amt NUMBER, tbl_status VARCHAR)",
 run:function(inp){
  var text=String(inp==null?"":inp).trim();
  if(!text)throw new Error("Paste CREATE TABLE DDL, schema.yml, or one name per line to lint.");
  var names=[],detected="name list";
  var IDENT='(?:"(?:[^"]|"")+"|`(?:[^`]|``)+`|\\[[^\\]]+\\]|[A-Za-z_][\\w$]*)';
  function unq(t){t=String(t).trim();
    if(/^".*"$/.test(t))return t.slice(1,-1).replace(/""/g,'"');
    if(/^`.*`$/.test(t))return t.slice(1,-1).replace(/``/g,"`");
    if(/^\[.*\]$/.test(t))return t.slice(1,-1).replace(/\]\]/g,"]");
    return t;}
  function splitQualified(name){var parts=[],cur="",i=0;
    while(i<name.length){var ch=name[i];
      if(ch==='"'||ch==="`"||ch==="["){var close=ch==="["?"]":ch,j=i+1;
        while(j<name.length){if(name[j]===close){if(name[j+1]===close){j+=2;continue;}break;}j++;}
        cur+=name.slice(i,Math.min(j+1,name.length));i=j+1;continue;}
      if(ch==="."){parts.push(unq(cur));cur="";i++;continue;}
      cur+=ch;i++;}
    if(cur)parts.push(unq(cur));return parts.filter(Boolean);}
  function splitTop(s){var parts=[],depth=0,angle=0,cur="";
    for(var i=0;i<s.length;i++){var ch=s[i];
      if(ch==="'"||ch==='"'||ch==="`"){var j=i+1;
        while(j<s.length){if(s[j]===ch){if(s[j+1]===ch){j+=2;continue;}break;}j++;}
        cur+=s.slice(i,Math.min(j+1,s.length));i=j;continue;}
      if(ch==="("||ch==="[")depth++;
      else if(ch==="<"&&depth===0&&/[\w>]/.test(s[i-1]||""))angle++;
      else if(ch===")"||ch==="]"){depth--;if(depth<0)throw new Error("Unbalanced '"+ch+"' in DDL — check the column list parentheses.");}
      else if(ch===">"){if(angle>0)angle--;}
      if(ch===","&&depth===0&&angle===0){parts.push(cur);cur="";}else cur+=ch;}
    if(depth!==0||angle!==0)throw new Error("Unbalanced brackets in DDL — check DECIMAL(10,2), ARRAY<STRUCT<...>> and CHECK (...) are closed, e.g. CREATE TABLE orders (id BIGINT, total DECIMAL(10,2)).");
    if(cur.trim())parts.push(cur);return parts;}
  function balanced(s,start){var depth=0;
    for(var i=start;i<s.length;i++){var ch=s[i];
      if(ch==="'"||ch==='"'||ch==="`"){var j=i+1;
        while(j<s.length){if(s[j]===ch){if(s[j+1]===ch){j+=2;continue;}break;}j++;}
        i=j;continue;}
      if(ch==="(")depth++;else if(ch===")"&&--depth===0)return i;}
    throw new Error("Unbalanced parentheses in CREATE TABLE — close the column list, e.g. CREATE TABLE orders (id BIGINT, total DECIMAL(10,2)).");}
  if(/create\s+(?:or\s+replace\s+)?(?:temp(?:orary)?\s+|unlogged\s+)?table\b/i.test(text)){
    detected="CREATE TABLE DDL";
    var re=new RegExp("create\\s+(?:or\\s+replace\\s+)?(?:temp(?:orary)?\\s+|unlogged\\s+)?table\\s+(?:if\\s+not\\s+exists\\s+)?((?:"+IDENT+")(?:\\s*\\.\\s*(?:"+IDENT+"))*)\\s*\\(","gi"),m,tables=0;
    while((m=re.exec(text))!==null){
      tables++;
      var parts=splitQualified(m[1]);
      names.push({n:parts[parts.length-1],kind:"table"});
      var open=re.lastIndex-1,close=balanced(text,open);
      splitTop(text.slice(open+1,close)).forEach(function(c){
        var t=c.trim();if(!t)return;
        if(/^(primary|foreign|unique|check|exclude|key|index|fulltext|spatial|like|period)\b/i.test(t))return;
        var cm=t.match(new RegExp("^constraint\\s+(?:"+IDENT+")\\s+([\\s\\S]+)$","i"));
        if(cm){if(/^(primary|foreign|unique|check|exclude)\b/i.test(cm[1].trim()))return;t=cm[1].trim();}
        var nm=t.match(new RegExp("^("+IDENT+")\\s+[\\s\\S]+$"));
        if(!nm)throw new Error("Cannot parse column definition '"+t.slice(0,80)+"' — expected: column_name TYPE, e.g. total DECIMAL(10,2).");
        names.push({n:unq(nm[1]),kind:"column"});
      });
      re.lastIndex=close+1;
    }
    if(!tables)throw new Error("CREATE TABLE found but no 'CREATE TABLE name (column TYPE, ...)' column list could be parsed — paste explicit column definitions, e.g. CREATE TABLE orders (order_id BIGINT, total DECIMAL(10,2)).");
  }else if(/models\s*:/.test(text)){detected="dbt schema.yml";
    text.split(/\r?\n/).forEach(function(l){var mm=l.match(/-\s*name\s*:\s*(?:"([^"]+)"|'([^']+)'|([\w.-]+))/);if(mm)names.push({n:mm[1]||mm[2]||mm[3],kind:"model/column"});});
    if(!names.length)throw new Error("schema.yml found but no '- name:' entries — paste models:/columns: with - name: entries, DDL, or one name per line.");
  }else text.split(/[\r\n,]+/).map(function(s){return unq(s.trim());}).filter(Boolean).forEach(function(n){names.push({n:n,kind:"name"});});
  if(!names.length)throw new Error("No names found to lint.");
  var RESERVED={order:1,group:1,user:1,select:1,table:1,date:1,timestamp:1,value:1,key:1,index:1,check:1,primary:1};
  var ABBR={cust:"customer",amt:"amount",qty:"quantity",nm:"name",desc:"description",addr:"address",tbl:"(drop tbl_)",tmp:"temp",dt:"date",ts:"timestamp",flg:"flag",ind:"indicator"};
  function snake(n){return n.replace(/([A-Z]+)([A-Z][a-z])/g,"$1_$2").replace(/([a-z0-9])([A-Z])/g,"$1_$2").replace(/[^A-Za-z0-9]+/g,"_").replace(/^_+|_+$/g,"").toLowerCase();}
  var F=[];
  names.forEach(function(x){
    var n=x.n,s=snake(n);
    if(n!==s)F.push([n,"not snake_case","rename to "+s]);
    if(Object.prototype.hasOwnProperty.call(RESERVED,n.toLowerCase()))F.push([n,"reserved word","rename, e.g. "+s+"_value / orders — quoting forever is worse"]);
    if(n.length>63)F.push([n,"longer than 63 chars (Postgres identifier limit)","shorten to <=63"]);
    if(/^(tbl_|vw_|sp_|fn_)/i.test(n))F.push([n,"type prefix tbl_/vw_/sp_","drop prefix; use dbt layer prefixes stg_/int_/fct_/dim_ for models"]);
    s.split("_").forEach(function(p){if(Object.prototype.hasOwnProperty.call(ABBR,p))F.push([n,"abbreviation '"+p+"'","spell out: "+ABBR[p]]);});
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
