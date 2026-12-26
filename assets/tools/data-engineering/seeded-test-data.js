/* Stackpile tool: seeded-test-data (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("seeded-test-data",{id:"seeded-test-data",cat:"Data Engineering",name:"Seeded Test-Data Generator (from CREATE TABLE)",desc:"Paste a CREATE TABLE and get test rows that are reproducible — the same seed always makes the same data, so a failing test fails the same way tomorrow — with an edge-case mode that deliberately adds the rows that break pipelines: apostrophes, emoji and RTL text, maximum-length strings, NULLs in nullable columns, leap-day and year-boundary dates, and numeric extremes. Output as INSERT statements for your dialect or as CSV.",
 sample:"CREATE TABLE orders (\n  order_id BIGINT PRIMARY KEY,\n  customer_name VARCHAR(80) NOT NULL,\n  email VARCHAR(120),\n  total DECIMAL(10,2) NOT NULL,\n  quantity INT,\n  is_paid BOOLEAN,\n  placed_on DATE,\n  created_at TIMESTAMP\n);",
 extras:'<div class="row"><div><label class="f" for="tdRows">Rows</label><input type="number" id="tdRows" value="10" min="1" max="500"></div><div><label class="f" for="tdSeed">Seed</label><input type="text" id="tdSeed" value="stackpile-42"></div><div><label class="f" for="tdOut">Output</label><select id="tdOut"><option value="insert">INSERT statements</option><option value="csv">CSV</option></select></div><div><label class="f" for="tdDialect">Dialect (INSERT quoting)</label><select id="tdDialect"><option value="ansi">ANSI / Snowflake / Postgres</option><option value="mysql">MySQL (backticks)</option><option value="bigquery">BigQuery</option></select></div></div><label class="check"><input type="checkbox" id="tdEdge" checked> Include edge-case rows (apostrophes, emoji, extremes, NULLs, leap days)</label>',
 run:function(inp){
  /* ---------- controls: loud validation, never silent clamping ---------- */
  var rowsRaw=(($("tdRows")||{}).value==null?"10":String($("tdRows").value)).trim();
  if(!/^\d+$/.test(rowsRaw))throw new Error("Rows must be a whole number between 1 and 500 — got '"+rowsRaw+"'.");
  var n=parseInt(rowsRaw,10);
  if(n<1||n>500)throw new Error("Rows must be between 1 and 500 — got "+n+". Split larger fixtures into multiple seeds instead of silently clamping.");
  var seedStr=(($("tdSeed")||{}).value==null?"":String($("tdSeed").value));
  if(!seedStr.trim())throw new Error("Seed must not be empty — the seed is what makes the data reproducible.");
  var outFmt=(($("tdOut")||{}).value||"insert").toLowerCase();
  if(outFmt!=="insert"&&outFmt!=="csv")throw new Error("Unknown output format '"+outFmt+"' — pick INSERT statements or CSV.");
  var dialect=(($("tdDialect")||{}).value||"ansi").toLowerCase();
  if(["ansi","mysql","bigquery"].indexOf(dialect)<0)throw new Error("Unknown dialect '"+dialect+"' — pick ansi, mysql or bigquery.");
  var edge=!!($("tdEdge")&&$("tdEdge").checked);
  if(!String(inp||"").trim())throw new Error("Paste at least one CREATE TABLE statement.");

  /* ---------- self-contained DDL parser ---------- */
  function stripComments(s){
    var out="",i=0,q=null;
    while(i<s.length){var c=s[i],nx=s[i+1];
      if(q){out+=c;if(c===q){if(nx===q){out+=nx;i+=2;continue;}q=null;}i++;continue;}
      if(c==="'"||c==='"'||c==="`"){q=c;out+=c;i++;continue;}
      if(c==="-"&&nx==="-"){while(i<s.length&&s[i]!=="\n")i++;continue;}
      if(c==="/"&&nx==="*"){i+=2;while(i<s.length&&!(s[i]==="*"&&s[i+1]==="/"))i++;i+=2;out+=" ";continue;}
      out+=c;i++;}
    return out;
  }
  function splitTop(s,sep){
    var parts=[],depth=0,q=null,cur="";
    for(var i=0;i<s.length;i++){var c=s[i];
      if(q){cur+=c;if(c===q){if(s[i+1]===q){cur+=s[++i];}else q=null;}continue;}
      if(c==="'"||c==='"'||c==="`"){q=c;cur+=c;continue;}
      if(c==="("||c==="[")depth++;
      if(c===")"||c==="]")depth--;
      if(c===sep&&depth===0){parts.push(cur);cur="";continue;}
      cur+=c;}
    if(cur.trim())parts.push(cur);
    return parts;
  }
  function balanced(s,start){
    var depth=0,q=null;
    for(var i=start;i<s.length;i++){var c=s[i];
      if(q){if(c===q){if(s[i+1]===q)i++;else q=null;}continue;}
      if(c==="'"||c==='"'||c==="`"){q=c;continue;}
      if(c==="(")depth++;
      if(c===")"&&--depth===0)return{body:s.slice(start+1,i),end:i};}
    throw new Error("Unbalanced parentheses in DDL near: "+s.slice(start,start+60)+"…");
  }
  function cleanName(raw){return String(raw||"").trim().replace(/["`[\]]/g,"").split(".").pop().trim();}
  var TYPE_WORDS=/^(double\s+precision|timestamp\s+(?:with|without)\s+time\s+zone|time\s+(?:with|without)\s+time\s+zone|character\s+varying|bit\s+varying|national\s+character\s+varying|national\s+character|timestamp_ntz|timestamp_ltz|timestamp_tz|timestamptz|timetz|inet|cidr|macaddr|datetime2|datetimeoffset|smalldatetime|varchar|nvarchar|char|nchar|text|ntext|string|clob|blob|bytea|binary|varbinary|tinyint|smallint|mediumint|int|integer|bigint|int64|int32|serial|bigserial|smallserial|decimal|numeric|number|money|smallmoney|float|float64|real|double|bool|boolean|bit|date|time|timestamp|datetime|interval|uuid|uniqueidentifier|json|jsonb|variant|object|array|xml|enum|set|year|geometry|geography)\b/i;
  function parseColumnDef(def,table){
    var m=/^\s*(?:"([^"]+)"|`([^`]+)`|\[([^\]]+)\]|([A-Za-z_][\w$]*))\s+([\s\S]+)$/.exec(def);
    if(!m)throw new Error("Cannot parse column definition in table "+table.name+": '"+def.trim().slice(0,80)+"'. Expected: name TYPE [constraints].");
    var col={name:m[1]||m[2]||m[3]||m[4],type:"",pk:false,notNull:false,unique:false,def:null,fk:null,checks:[]};
    var rest=m[5].trim();
    var tm=TYPE_WORDS.exec(rest);
    if(!tm)throw new Error("Unknown or missing type for column "+table.name+"."+col.name+" in: '"+def.trim().slice(0,80)+"'.");
    var type=tm[1].replace(/\s+/g," ").toUpperCase();
    rest=rest.slice(tm[0].length).trim();
    if(rest[0]==="("){var b=balanced(rest,0);type+="("+b.body.replace(/\s+/g," ").trim()+")";rest=rest.slice(b.end+1).trim();}
    if(/^ARRAY\b/i.test(type)&&rest[0]==="<"){var gt=rest.indexOf(">");if(gt<0)throw new Error("Unbalanced ARRAY<...> for "+table.name+"."+col.name+".");type="ARRAY<"+rest.slice(1,gt).trim().toUpperCase()+">";rest=rest.slice(gt+1).trim();}
    while(/^\[\s*\]/.test(rest)){type+="[]";rest=rest.replace(/^\[\s*\]/,"").trim();}
    if(/^array\b/i.test(rest)&&!/^ARRAY</.test(type)){type+="[]";rest=rest.replace(/^array\b/i,"").trim();}
    col.type=type;
    var guard=0;
    while(rest&&guard++<40){
      var am;
      if(am=/^not\s+null\b/i.exec(rest)){col.notNull=true;rest=rest.slice(am[0].length).trim();}
      else if(am=/^null\b/i.exec(rest)){col.notNull=false;rest=rest.slice(am[0].length).trim();}
      else if(am=/^primary\s+key\b/i.exec(rest)){col.pk=true;col.notNull=true;col.unique=true;rest=rest.slice(am[0].length).trim();}
      else if(am=/^unique\b/i.exec(rest)){col.unique=true;rest=rest.slice(am[0].length).trim();}
      else if(am=/^default\b\s*/i.exec(rest)){
        rest=rest.slice(am[0].length).trim();
        var dm=/^('(?:[^']|'')*'|-?\d+(?:\.\d+)?|\([^)]*\)|[A-Za-z_][\w]*(?:\s*\([^)]*\))?)/.exec(rest);
        if(!dm)throw new Error("Cannot parse DEFAULT for "+table.name+"."+col.name+".");
        col.def=dm[1].trim();rest=rest.slice(dm[0].length).trim();
      }
      else if(am=/^check\s*\(/i.exec(rest)){var cb=balanced(rest,rest.indexOf("("));col.checks.push(cb.body.trim());rest=rest.slice(cb.end+1).trim();}
      else if(am=/^references\s+((?:"[^"]+"|`[^`]+`|\[[^\]]+\]|[\w.]+)+)\s*\(\s*"?`?\[?([\w]+)"?`?\]?\s*\)/i.exec(rest)){
        col.fk={table:cleanName(am[1]),col:am[2]};rest=rest.slice(am[0].length).trim();
        rest=rest.replace(/^on\s+(delete|update)\s+(cascade|restrict|set\s+null|set\s+default|no\s+action)\s*/i,"").trim();
        rest=rest.replace(/^on\s+(delete|update)\s+(cascade|restrict|set\s+null|set\s+default|no\s+action)\s*/i,"").trim();
      }
      else if(am=/^(auto_increment|autoincrement|identity(?:\s*\([^)]*\))?|generated\s+(?:always|by\s+default)\s+as\s+identity(?:\s*\([^)]*\))?|collate\s+\S+|comment\s+'(?:[^']|'')*'|on\s+update\s+\S+(?:\([^)]*\))?|unsigned|zerofill)\b/i.exec(rest)){rest=rest.slice(am[0].length).trim();}
      else if(am=/^constraint\s+\S+\s+/i.exec(rest)){rest=rest.slice(am[0].length).trim();}
      else throw new Error("Cannot parse '"+rest.slice(0,60)+"' on column "+table.name+"."+col.name+" — unsupported column attribute. Supported: NOT NULL, PRIMARY KEY, UNIQUE, DEFAULT, CHECK, REFERENCES.");
    }
    return col;
  }
  function parseSchema(text){
    var src=stripComments(String(text)),tables=[],byName={};
    var re=/create\s+(?:or\s+replace\s+)?table\s+(?:if\s+not\s+exists\s+)?((?:"[^"]+"|`[^`]+`|\[[^\]]+\]|[\w]+)(?:\s*\.\s*(?:"[^"]+"|`[^`]+`|\[[^\]]+\]|[\w]+))*)\s*\(/gi,m,found=false;
    while((m=re.exec(src))!==null){
      found=true;
      var tname=cleanName(m[1]);
      if(byName[tname.toLowerCase()])throw new Error("Table '"+tname+"' is defined twice.");
      var bal=balanced(src,re.lastIndex-1);
      var table={name:tname,cols:[],checks:[],uniques:[]};
      var pendingPk=null;
      splitTop(bal.body,",").forEach(function(part){
        var p=part.trim();if(!p)return;
        var cm;
        if(cm=/^(?:constraint\s+\S+\s+)?primary\s+key\s*\(([^)]*)\)/i.exec(p))pendingPk=splitTop(cm[1],",").map(cleanName);
        else if(cm=/^(?:constraint\s+\S+\s+)?unique\s*(?:key|index)?\s*(?:\S+\s*)?\(([^)]*)\)/i.exec(p))table.uniques.push(splitTop(cm[1],",").map(cleanName));
        else if(cm=/^(?:constraint\s+\S+\s+)?check\s*\(/i.exec(p)){var cb=balanced(p,p.indexOf("("));table.checks.push(cb.body.trim());}
        else if(cm=/^(?:constraint\s+\S+\s+)?foreign\s+key\s*\(([^)]*)\)\s*references\s+((?:"[^"]+"|`[^`]+`|\[[^\]]+\]|[\w.]+)+)\s*\(([^)]*)\)/i.exec(p)){
          var cols=splitTop(cm[1],",").map(cleanName),refCols=splitTop(cm[3],",").map(cleanName);
          if(cols.length!==refCols.length)throw new Error("FOREIGN KEY in "+tname+" lists "+cols.length+" column(s) but references "+refCols.length+".");
          cols.forEach(function(cn,i){
            var c=table.cols.filter(function(x){return x.name.toLowerCase()===cn.toLowerCase();})[0];
            if(!c)throw new Error("FOREIGN KEY in "+tname+" names unknown column '"+cn+"' (define columns before table constraints).");
            c.fk={table:cleanName(cm[2]),col:refCols[i]};
          });
        }
        else if(/^(key|index)\s+/i.test(p)){/* secondary index: irrelevant to row generation */}
        else{
          var col=parseColumnDef(p,table);
          if(table.cols.some(function(c){return c.name.toLowerCase()===col.name.toLowerCase();}))
            throw new Error("Column '"+col.name+"' appears twice in table "+tname+".");
          table.cols.push(col);
        }
      });
      if(!table.cols.length)throw new Error("Table "+tname+" has no columns.");
      if(pendingPk){
        pendingPk.forEach(function(nm){
          var c=table.cols.filter(function(x){return x.name.toLowerCase()===nm.toLowerCase();})[0];
          if(!c)throw new Error("PRIMARY KEY of "+tname+" names unknown column '"+nm+"'.");
          c.pk=true;c.notNull=true;
        });
        if(pendingPk.length===1)table.cols.forEach(function(c){if(c.pk)c.unique=true;});
        else table.uniques.push(pendingPk.slice());
      }
      table.cols.forEach(function(c){if(c.unique&&table.uniques.every(function(u){return !(u.length===1&&u[0].toLowerCase()===c.name.toLowerCase());}))table.uniques.push([c.name]);});
      tables.push(table);byName[tname.toLowerCase()]=table;
    }
    if(!found)throw new Error("No CREATE TABLE statement found — paste DDL like: CREATE TABLE orders (id BIGINT PRIMARY KEY, total DECIMAL(10,2) NOT NULL);");
    return{tables:tables,byName:byName};
  }

  /* ---------- type info ---------- */
  function typeInfo(raw){
    var t=String(raw).trim().toUpperCase().replace(/\s+/g," ");
    if(/\[\]$/.test(t)){var e1=typeInfo(t.replace(/\[\]$/,""));e1.array=true;e1.raw=t;return e1;}
    var am=/^ARRAY<(.+)>$/.exec(t);
    if(am){var e2=typeInfo(am[1]);e2.array=true;e2.raw=t;return e2;}
    var pm=/^([A-Z_ ]+?)(?:\(([\s\S]*)\))?$/.exec(t);
    var base=pm?pm[1].trim():t,params=pm&&pm[2]!=null?splitTop(pm[2],",").map(function(s){return s.trim();}):[];
    var syn={INTEGER:"INT",INT32:"INT",INT64:"BIGINT",BOOL:"BOOLEAN",NUMERIC:"DECIMAL",NUMBER:"DECIMAL",
      "CHARACTER VARYING":"VARCHAR","NATIONAL CHARACTER VARYING":"VARCHAR",NVARCHAR:"VARCHAR",
      "NATIONAL CHARACTER":"CHAR",NCHAR:"CHAR",STRING:"TEXT",NTEXT:"TEXT",CLOB:"TEXT",
      TIMESTAMP_NTZ:"TIMESTAMP",TIMESTAMP_LTZ:"TIMESTAMP",TIMESTAMP_TZ:"TIMESTAMP",TIMESTAMPTZ:"TIMESTAMP",TIMETZ:"TIME",
      "TIMESTAMP WITH TIME ZONE":"TIMESTAMP","TIMESTAMP WITHOUT TIME ZONE":"TIMESTAMP",
      DATETIME:"TIMESTAMP",DATETIME2:"TIMESTAMP",SMALLDATETIME:"TIMESTAMP",FLOAT64:"DOUBLE",
      "DOUBLE PRECISION":"DOUBLE",UNIQUEIDENTIFIER:"UUID",JSONB:"JSON",VARIANT:"JSON",OBJECT:"JSON",
      MONEY:"DECIMAL",SMALLMONEY:"DECIMAL",MEDIUMINT:"INT"};
    if(syn[base])base=syn[base];
    var info={raw:t,base:base,params:params,array:false};
    if(base==="VARCHAR"||base==="CHAR"||base==="BINARY"||base==="VARBINARY")
      info.len=params.length&&/^\d+$/.test(params[0])?parseInt(params[0],10):(base==="CHAR"?1:null);
    if(base==="DECIMAL"){info.prec=params.length?parseInt(params[0],10):38;info.scale=params.length>1?parseInt(params[1],10):0;}
    if(base==="ENUM"||base==="SET"){var em=/\((.*)\)/.exec(String(raw));info.values=(em?splitTop(em[1],","):params).map(function(s){return s.trim().replace(/^'|'$/g,"").replace(/''/g,"'");});}
    if(/SERIAL$/.test(base)){info.serial=true;info.base=base==="BIGSERIAL"?"BIGINT":base==="SMALLSERIAL"?"SMALLINT":"INT";}
    return info;
  }

  /* ---------- CHECK constraint model ----------
     Supported (anything else is a loud error, never silently violated):
       col <op> number | 'string' | TRUE/FALSE      (also reversed: 0 <= col)
       col BETWEEN a AND b
       col IN ('a','b',...) / col IN (1,2,3)
       LENGTH(col) <op> n   (CHAR_LENGTH / LEN too)
       col IS NOT NULL, combined with AND           */
  function parseLiteral(s){
    s=s.trim();
    if(/^'(?:[^']|'')*'$/.test(s))return{kind:"string",value:s.slice(1,-1).replace(/''/g,"'")};
    if(/^-?\d+(?:\.\d+)?$/.test(s))return{kind:"number",value:parseFloat(s)};
    if(/^(true|false)$/i.test(s))return{kind:"bool",value:/true/i.test(s)};
    return null;
  }
  function applyBound(c,op,lit,expr){
    /* constraint: c <op> lit */
    if(lit.kind==="number"){
      if(op===">")c.min=Math.max(c.min,lit.value); if(op===">=")c.min=Math.max(c.min,lit.value);
      if(op==="<")c.max=Math.min(c.max,lit.value); if(op==="<=")c.max=Math.min(c.max,lit.value);
      if(op==="="){c.min=Math.max(c.min,lit.value);c.max=Math.min(c.max,lit.value);}
      if(op===">"||op==="<")c.strict.push({op:op,value:lit.value});
      if(op==="<>"||op==="!=")c.exclude.push(lit.value);
    }else if(lit.kind==="string"){
      if(op==="=")c.inList=[lit.value];
      else if(op==="<>"||op==="!=")c.exclude.push(lit.value);
      else if(/^\d{4}-\d{2}-\d{2}/.test(lit.value)){
        if(op===">"||op===">=")c.dateMin=lit.value.slice(0,10);
        if(op==="<"||op==="<=")c.dateMax=lit.value.slice(0,10);
      }else throw new Error("Unsupported CHECK comparison '"+expr+"' — string range checks other than dates are not generated against. Simplify the CHECK or remove it.");
    }else if(lit.kind==="bool"){
      if(op==="=")c.boolValue=lit.value;
      else throw new Error("Unsupported CHECK '"+expr+"'.");
    }
  }
  function constraintsFor(table){
    var map={};
    table.cols.forEach(function(c){
      map[c.name.toLowerCase()]={col:c,min:-Infinity,max:Infinity,strict:[],exclude:[],inList:null,
        lenMin:0,lenMax:Infinity,dateMin:null,dateMax:null,boolValue:null};
    });
    var exprs=table.checks.slice();
    table.cols.forEach(function(c){c.checks.forEach(function(e){exprs.push(e);});});
    exprs.forEach(function(expr){
      if(/\bor\b/i.test(expr.replace(/'(?:[^']|'')*'/g,"''")))
        throw new Error("Unsupported CHECK with OR: '("+expr+")' — split it into AND-ed range/in-list checks so generated rows can be guaranteed to satisfy it.");
      var protectedExpr=expr.replace(/(\bbetween\s+-?\d+(?:\.\d+)?)\s+and\s+/gi,"$1 \u0002 ");
      splitTop(protectedExpr.replace(/\band\b/gi,"\u0001"),"\u0001").forEach(function(rawPart){
        var part=rawPart.replace(/\u0002/g,"AND").trim();
        while(part[0]==="("&&part[part.length-1]===")"){
          var inner=part.slice(1,-1),d=0,wraps=true;
          for(var ci=0;ci<inner.length;ci++){if(inner[ci]==="(")d++;if(inner[ci]===")")d--;if(d<0){wraps=false;break;}}
          if(!wraps||d!==0)break;
          part=inner.trim();
        }
        if(!part)return;
        var m;
        if(m=/^(?:length|char_length|character_length|len)\s*\(\s*"?`?\[?([\w]+)"?`?\]?\s*\)\s*(>=|<=|>|<|=)\s*(\d+)$/i.exec(part)){
          var lc=map[m[1].toLowerCase()];
          if(!lc)throw new Error("CHECK '("+expr+")' references unknown column '"+m[1]+"' in table "+table.name+".");
          var lv=parseInt(m[3],10);
          if(m[2]===">=")lc.lenMin=Math.max(lc.lenMin,lv);
          if(m[2]===">")lc.lenMin=Math.max(lc.lenMin,lv+1);
          if(m[2]==="<=")lc.lenMax=Math.min(lc.lenMax,lv);
          if(m[2]==="<")lc.lenMax=Math.min(lc.lenMax,lv-1);
          if(m[2]==="="){lc.lenMin=Math.max(lc.lenMin,lv);lc.lenMax=Math.min(lc.lenMax,lv);}
          return;
        }
        if(m=/^"?`?\[?([\w]+)"?`?\]?\s+between\s+(-?\d+(?:\.\d+)?)\s+and\s+(-?\d+(?:\.\d+)?)$/i.exec(part)){
          var bc=map[m[1].toLowerCase()];
          if(!bc)throw new Error("CHECK '("+expr+")' references unknown column '"+m[1]+"' in table "+table.name+".");
          bc.min=Math.max(bc.min,parseFloat(m[2]));bc.max=Math.min(bc.max,parseFloat(m[3]));
          return;
        }
        if(m=/^"?`?\[?([\w]+)"?`?\]?\s+in\s*\(([\s\S]*)\)$/i.exec(part)){
          var ic=map[m[1].toLowerCase()];
          if(!ic)throw new Error("CHECK '("+expr+")' references unknown column '"+m[1]+"' in table "+table.name+".");
          var vals=splitTop(m[2],",").map(function(s){var l=parseLiteral(s);if(!l)throw new Error("Unsupported value in CHECK IN-list: '("+expr+")'.");return l.value;});
          ic.inList=ic.inList?ic.inList.filter(function(v){return vals.indexOf(v)>=0;}):vals;
          if(!ic.inList.length)throw new Error("Contradictory CHECK IN-lists on "+table.name+"."+m[1]+" leave no allowed value.");
          return;
        }
        if(m=/^"?`?\[?([\w]+)"?`?\]?\s+is\s+not\s+null$/i.exec(part)){
          var nc=map[m[1].toLowerCase()];
          if(!nc)throw new Error("CHECK '("+expr+")' references unknown column '"+m[1]+"' in table "+table.name+".");
          nc.col.notNull=true;return;
        }
        if(m=/^"?`?\[?([\w]+)"?`?\]?\s*(>=|<=|<>|!=|>|<|=)\s*([\s\S]+)$/.exec(part)){
          var cc=map[m[1].toLowerCase()];
          if(!cc)throw new Error("CHECK '("+expr+")' references unknown column '"+m[1]+"' in table "+table.name+" (cross-column checks are not supported).");
          var lit=parseLiteral(m[3]);
          if(!lit)throw new Error("Unsupported CHECK '("+expr+")' — only literal comparisons, BETWEEN, IN-lists and LENGTH() bounds can be guaranteed. Simplify it or remove it.");
          applyBound(cc,m[2],lit,expr);return;
        }
        if(m=/^(-?\d+(?:\.\d+)?|'(?:[^']|'')*')\s*(>=|<=|<>|!=|>|<|=)\s*"?`?\[?([\w]+)"?`?\]?$/.exec(part)){
          var rc=map[m[3].toLowerCase()];
          if(!rc)throw new Error("CHECK '("+expr+")' references unknown column '"+m[3]+"' in table "+table.name+".");
          var flip={">":"<","<":">",">=":"<=","<=":">=","=":"=","<>":"<>","!=":"!="};
          applyBound(rc,flip[m[2]],parseLiteral(m[1]),expr);return;
        }
        throw new Error("Unsupported CHECK '("+expr+")' on table "+table.name+" — supported: col <op> literal, BETWEEN, IN (...), LENGTH(col) <op> n, IS NOT NULL, combined with AND. Refusing to generate rows that might violate it.");
      });
    });
    return map;
  }

  /* ---------- deterministic RNG ---------- */
  var h=2166136261;
  for(var si=0;si<seedStr.length;si++){h^=seedStr.charCodeAt(si);h=Math.imul(h,16777619);}
  var state=h>>>0;
  function rnd(){state|=0;state=state+0x6D2B79F5|0;var x=Math.imul(state^state>>>15,1|state);x=x+Math.imul(x^x>>>7,61|x)^x;return((x^x>>>14)>>>0)/4294967296;}
  function ri(a,b){return a+Math.floor(rnd()*(b-a+1));}
  function pick(arr){return arr[Math.floor(rnd()*arr.length)];}

  var firstNames=["Asha","Ravi","Meera","Kiran","Divya","Arjun","Priya","Vikram","Sneha","Rahul","Liam","Noah","Emma","Yuki","Fatima","Olga","Chen","Zara"];
  var lastNames=["Reddy","Sharma","Iyer","Khan","Patel","Nair","Gupta","Rao","Smith","Tanaka","Haddad","Novak","Wei","Ali"];
  var words=["orders","pipeline","warehouse","nightly","extract","transform","load","quality","report","billing","etl","mart","staging","delta","snapshot","audit"];
  var cities=["Hyderabad","Bengaluru","Chennai","Pune","Mumbai","Delhi","Austin","Berlin","Oslo","Toronto"];

  function charLen(s){return Array.from(String(s)).length;}
  function truncChars(s,max){return Array.from(String(s)).slice(0,max).join("");}
  function padTo(s,minLen,fill){
    s=String(s);
    while(charLen(s)<minLen)s+=fill||"x";
    return s;
  }


  /* Input flexibility: JSON/CSV sample or native 'table: col type, ...' -> DDL.
     Types inferred from sample; id-like sample-unique columns become PRIMARY KEY
     only when named id/<table>_id... actually never assumed: UNIQUE NOT NULL. */
  var __flexNote=null;
  (function(){
    var t=String(inp).trim();
    if(/create\s+table/i.test(t))return;
    function infer(vals){var v=vals.filter(function(x){return x!=null&&String(x).trim()!=="";});
      if(!v.length)return "VARCHAR(120)";
      function all(re){return v.every(function(x){return re.test(String(x).trim());});}
      if(all(/^(true|false)$/i))return "BOOLEAN";if(all(/^[+-]?\d+$/))return "BIGINT";
      if(all(/^[+-]?(\d+\.\d+|\d+)([eE][+-]?\d+)?$/))return "DECIMAL(18,2)";
      if(all(/^\d{4}-\d{2}-\d{2}$/))return "DATE";if(all(/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/))return "TIMESTAMP";
      return "VARCHAR(120)";}
    function build(table,names,rows,kind){
      var defs=names.map(function(name,i){
        var vals=rows.map(function(r){return r[i];});
        var present=vals.filter(function(x){return x!=null&&String(x).trim()!=="";});
        var uniq={};present.forEach(function(x){uniq[String(x)]=1;});
        var cons="";
        if(rows.length>1&&present.length===rows.length&&Object.keys(uniq).length===rows.length&&(/_id$/i.test(name)||/^id$/i.test(name)))cons=" UNIQUE NOT NULL";
        else if(rows.length&&present.length===rows.length)cons=" NOT NULL";
        return name+" "+infer(vals)+cons;});
      inp="CREATE TABLE "+table+" ("+defs.join(", ")+");";
      __flexNote="-- Detected: "+kind+" ("+names.length+" columns, "+rows.length+" sample rows) — types inferred from the sample; sample-unique id columns are UNIQUE NOT NULL, not assumed primary key; table '"+table+"' — rename if needed.\n";
    }
    if(/^[\[{]/.test(t)){
      var data=null;try{data=JSON.parse(t);}catch(e){}
      var rows=Array.isArray(data)?data:(data?[data]:[]);
      if(rows.length&&rows.every(function(r){return r&&typeof r==="object"&&!Array.isArray(r);})){
        var names=[],seen={};
        rows.forEach(function(r){Object.keys(r).forEach(function(k){if(!seen[k]&&/^[A-Za-z_]\w*$/.test(k)){seen[k]=1;names.push(k);}});});
        if(names.length){build("dataset",names,rows.map(function(r){return names.map(function(n){return r[n];});}),"JSON sample");return;}
      }
      throw new Error("Detected JSON but not an object/array of objects — or paste CREATE TABLE DDL.");
    }
    var nm=t.match(/^([a-z_][\w.]*)\s*:\s*([\s\S]+)$/i);
    if(nm&&!/^(version|models|sources)$/i.test(nm[1])&&/\b(bigint|int|varchar|decimal|timestamp|date|boolean|text)\b/i.test(nm[2])){
      inp="CREATE TABLE "+nm[1].split(".").pop()+" ("+nm[2].replace(/\bpk\b/gi,"PRIMARY KEY").replace(/\bnot_null\b/gi,"NOT NULL")+");";
      __flexNote="-- Detected: native 'table: col type, ...' schema — converted to CREATE TABLE "+nm[1].split(".").pop()+".\n";
      return;
    }
    if(/^(version\s*:|models\s*:)/m.test(t)&&/columns\s*:/.test(t)){
      var stable=null,scols=[],cur=null,inCols=false;
      t.split(/\r?\n/).forEach(function(line){var m;
        if(/^\s*columns:\s*$/.test(line)){inCols=true;return;}
        if((m=line.match(/^(\s*)-\s*name:\s*([\w]+)\s*$/))){
          if(inCols&&m[1].length>=4&&stable){cur={name:m[2],type:"VARCHAR(120)",cons:""};scols.push(cur);}
          else if(!stable){stable=m[2];inCols=false;}
          return;}
        if(!cur)return;
        if((m=line.match(/^\s*data_type:\s*([\w() ,]+)\s*$/i)))cur.type=m[1].trim();
        if(/^\s*(data_)?tests\s*:/.test(line)||/^\s*-\s/.test(line)){
          if(/\bunique\b/.test(line)&&cur.cons.indexOf("UNIQUE")<0)cur.cons+=" UNIQUE";
          if(/\bnot_null\b/.test(line)&&cur.cons.indexOf("NOT NULL")<0)cur.cons+=" NOT NULL";
        }});
      if(stable&&scols.length){
        inp="CREATE TABLE "+stable+" ("+scols.map(function(c){return c.name+" "+c.type+c.cons;}).join(", ")+");";
        __flexNote="-- Detected: dbt schema.yml ("+scols.length+" columns) — converted to CREATE TABLE "+stable+"; unique/not_null tests carried over.\n";
        return;
      }
      throw new Error("Detected dbt schema.yml but no model with columns found.");
    }
    var lines=t.split(/\r?\n/).filter(function(l){return l.trim();});
    if(lines.length>=2&&lines[0].indexOf(",")>=0){
      var hdr=lines[0].split(",").map(function(h){return h.trim().replace(/\s+/g,"_");});
      if(hdr.length>=2&&hdr.every(function(h){return /^[A-Za-z_]\w*$/.test(h);})){
        var crows=lines.slice(1).map(function(l){return l.split(",").map(function(v){return v.trim();});});
        if(crows.every(function(r){return r.length===hdr.length;})){build("dataset",hdr,crows,"CSV sample");return;}
      }
    }
  })();
  var model=parseSchema(inp);
  /* FK validation + parent-first order */
  model.tables.forEach(function(t){
    t.cols.forEach(function(c){
      if(!c.fk)return;
      var parent=model.byName[c.fk.table.toLowerCase()];
      if(!parent)throw new Error("Column "+t.name+"."+c.name+" references table '"+c.fk.table+"', which is not in the pasted DDL — include the parent CREATE TABLE so referential integrity can be honoured.");
      if(!parent.cols.some(function(x){return x.name.toLowerCase()===c.fk.col.toLowerCase();}))
        throw new Error("Column "+t.name+"."+c.name+" references "+c.fk.table+"."+c.fk.col+", but that column does not exist.");
    });
  });
  var order=[],remaining=model.tables.slice(),guard=0;
  while(remaining.length&&guard++<100){
    var progressed=false;
    for(var i=0;i<remaining.length;i++){
      var deps=remaining[i].cols.filter(function(c){return c.fk&&c.fk.table.toLowerCase()!==remaining[i].name.toLowerCase();})
        .map(function(c){return c.fk.table.toLowerCase();});
      if(deps.every(function(d){return order.some(function(t){return t.name.toLowerCase()===d;});})){
        order.push(remaining[i]);remaining.splice(i,1);i--;progressed=true;
      }
    }
    if(!progressed)throw new Error("Foreign keys form a cycle between tables: "+remaining.map(function(t){return t.name;}).join(", ")+" — break the cycle (make one FK nullable and load in two passes) before generating.");
  }

  var generated={}; /* table lower -> {table, rows:[{colLower:value}]} */

  function numericBounds(col,info,con){
    var lo,hi,step=1;
    if(info.base==="TINYINT"){lo=-128;hi=127;}
    else if(info.base==="SMALLINT"){lo=-32768;hi=32767;}
    else if(info.base==="INT"){lo=-2147483648;hi=2147483647;}
    else if(info.base==="BIGINT"){lo=-9007199254740991;hi=9007199254740991;}
    else if(info.base==="DECIMAL"){
      var intDigits=Math.max(info.prec-info.scale,0);
      hi=Math.pow(10,intDigits)-Math.pow(10,-info.scale);lo=-hi;step=Math.pow(10,-info.scale);
    }
    else if(info.base==="DOUBLE"||info.base==="FLOAT"||info.base==="REAL"){lo=-1e12;hi=1e12;step=0.01;}
    else if(info.base==="YEAR"){lo=1901;hi=2155;}
    else{lo=0;hi=1000;}
    if(con){
      if(con.min>-Infinity)lo=Math.max(lo,con.min);
      if(con.max<Infinity)hi=Math.min(hi,con.max);
      con.strict.forEach(function(s){
        if(s.op===">")lo=Math.max(lo,s.value+step);
        if(s.op==="<")hi=Math.min(hi,s.value-step);
      });
    }
    /* snap to step grid */
    lo=Math.ceil(lo/step-1e-9)*step;hi=Math.floor(hi/step+1e-9)*step;
    if(lo>hi)throw new Error("No value can satisfy the constraints on "+col.name+" ("+col.type+(con&&con.min>-Infinity?", CHECK min "+con.min:"")+(con&&con.max<Infinity?", CHECK max "+con.max:"")+"). Fix the DDL.");
    return{lo:lo,hi:hi,step:step};
  }
  function fmtDecimal(v,scale){
    var s=v.toFixed(scale);
    return s;
  }
  function genNumber(col,info,con,rowIdx,isEdge,edgeKind){
    if(con&&con.inList)return pick(con.inList);
    var b=numericBounds(col,info,con);
    var isInt=["TINYINT","SMALLINT","INT","BIGINT","YEAR"].indexOf(info.base)>=0;
    var v;
    if(isEdge){
      v=edgeKind===0?b.hi:b.lo;
      if(v===0&&b.lo<0)v=b.lo;
    }else if(info.serial||col.pk||/(^|_)id$/.test(col.name.toLowerCase())){
      v=Math.max(b.lo,1)+rowIdx;
      if(v>b.hi)v=b.lo+((rowIdx)%Math.max(1,Math.floor((b.hi-b.lo)/b.step)+1))*b.step;
    }else if(/quantity|qty|count|age|days|months|years/.test(col.name.toLowerCase())&&isInt){
      v=ri(Math.max(b.lo,0),Math.min(b.hi,Math.max(b.lo,100)));
    }else{
      /* keep everyday values modest, but always inside [lo,hi] */
      var capLo=Math.max(b.lo,isInt?-1000:-10000),capHi=Math.min(b.hi,isInt?10000:100000);
      if(capLo>capHi){capLo=b.lo;capHi=b.hi;}
      var steps=Math.floor((capHi-capLo)/b.step);
      v=capLo+Math.floor(rnd()*(steps+1))*b.step;
    }
    v=Math.min(b.hi,Math.max(b.lo,v));
    if(con&&con.exclude.indexOf(v)>=0)v=v+b.step<=b.hi?v+b.step:v-b.step;
    if(info.base==="DECIMAL")return{num:fmtDecimal(v,info.scale)};
    if(isInt)return{num:String(Math.round(v))};
    return{num:String(Math.round(v*100)/100)};
  }
  function stringCap(col,info,con){
    var cap=info.len!=null?info.len:60;
    if(con&&con.lenMax<Infinity)cap=Math.min(cap,con.lenMax);
    var minLen=con?con.lenMin:0;
    if(cap<minLen)throw new Error("No string can satisfy "+col.name+" "+col.type+" with LENGTH >= "+minLen+" — fix the DDL.");
    if(cap<1&&col.notNull)throw new Error("Column "+col.name+" "+col.type+" cannot hold any non-empty value.");
    return{cap:cap,minLen:minLen};
  }
  function fitString(s,cap,minLen){
    s=truncChars(s,cap);
    if(charLen(s)<minLen)s=padTo(s,minLen,"x");
    return truncChars(s,cap);
  }
  function genString(col,info,con,rowIdx,isEdge,edgeKind){
    if(info.values&&info.values.length){
      var allowed=info.values.filter(function(v){return !con||!con.inList||con.inList.indexOf(v)>=0;});
      if(!allowed.length)throw new Error("ENUM values of "+col.name+" and its CHECK IN-list do not overlap.");
      return isEdge?allowed[edgeKind===0?allowed.length-1:0]:pick(allowed);
    }
    if(con&&con.inList)return isEdge?con.inList[edgeKind===0?con.inList.length-1:0]:pick(con.inList);
    var sc=stringCap(col,info,con),cap=sc.cap,minLen=sc.minLen;
    var name=col.name.toLowerCase(),s;
    if(/email/.test(name)&&cap>=6){
      var local=(pick(firstNames)+"."+pick(lastNames)+rowIdx).toLowerCase().replace(/[^a-z0-9.]/g,"");
      var domain="@example.com";
      if(cap<local.length+domain.length){
        domain="@ex.co";
        local=truncChars(local,Math.max(1,cap-domain.length)).replace(/\.$/,"a");
      }
      s=local+domain;
      if(isEdge&&cap>=18)s="o'brien+"+rowIdx+"@example.com";
      return fitString(s,cap,Math.min(minLen,cap));
    }
    if(/uuid|guid/.test(name)&&cap>=36)
      return "00000000-0000-4000-8000-"+String(100000000000+rowIdx).slice(-12);
    if(/phone|mobile|tel/.test(name)){
      s="+91 98"+String(10000000+ri(0,89999999));
      return fitString(s,cap,minLen);
    }
    if(/city/.test(name))return fitString(pick(cities),cap,minLen);
    if(/country/.test(name))return fitString(pick(["IN","US","DE","JP","BR","GB"]),cap,minLen);
    if(/currency/.test(name))return fitString(pick(["INR","USD","EUR","GBP","JPY"]),cap,minLen);
    if(/status|state/.test(name))return fitString(pick(["paid","pending","shipped","failed","refunded"]),cap,minLen);
    if(/url|website|link/.test(name))return fitString("https://example.com/"+pick(words)+"/"+rowIdx,cap,minLen);
    if(/(^|_)code$|sku|ticker/.test(name)){
      s=pick(words).slice(0,3).toUpperCase()+"-"+ri(100,999);
      if(charLen(s)>cap)s=truncChars(s.replace("-",""),cap);
      return fitString(s,cap,minLen);
    }
    if(/name/.test(name)){
      if(isEdge){
        var edgeNames=["O'Brien","Zoë 🚀","naïve café","Москва","A".repeat(Math.max(minLen,Math.min(cap,60)))];
        s=edgeNames[edgeKind===0?edgeNames.length-1:ri(0,edgeNames.length-2)];
        return fitString(s,cap,minLen);
      }
      return fitString(pick(firstNames)+" "+pick(lastNames),cap,minLen);
    }
    if(isEdge){
      var edgeVals=["O'Brien's \"quoted\" value","emoji 🚀 test","ünïcödé","trailing space ","  leading space","%s %d {0}","A".repeat(Math.max(minLen,Math.min(cap,80)))];
      s=edgeVals[edgeKind===0?edgeVals.length-1:ri(0,edgeVals.length-2)];
      return fitString(s,cap,minLen);
    }
    s=pick(words)+" "+pick(words);
    return fitString(s,cap,minLen);
  }
  function dateBounds(con){
    return{lo:con&&con.dateMin?con.dateMin:"2024-01-01",hi:con&&con.dateMax?con.dateMax:"2026-12-31"};
  }
  function genDate(col,info,con,rowIdx,isEdge,edgeKind){
    if(con&&con.inList)return pick(con.inList);
    var b=dateBounds(con);
    var loD=Date.parse(b.lo+"T00:00:00Z"),hiD=Date.parse(b.hi+"T00:00:00Z");
    if(isNaN(loD)||isNaN(hiD)||loD>hiD)throw new Error("No date can satisfy the CHECK bounds on "+col.name+" ("+b.lo+" .. "+b.hi+").");
    var d;
    if(isEdge){
      var cands=["2024-02-29","2026-01-01","2026-12-31","2000-02-29"].filter(function(x){return x>=b.lo&&x<=b.hi;});
      d=cands.length?cands[edgeKind===0?0:cands.length-1]:b.hi;
    }else{
      var span=Math.floor((hiD-loD)/86400000);
      d=new Date(loD+ri(0,span)*86400000).toISOString().slice(0,10);
    }
    if(info.base==="DATE")return d;
    var time=isEdge?(edgeKind===0?"23:59:59":"00:00:00"):
      String(ri(0,23)).padStart(2,"0")+":"+String(ri(0,59)).padStart(2,"0")+":"+String(ri(0,59)).padStart(2,"0");
    return d+" "+time;
  }
  function genValue(table,col,info,con,rowIdx,isEdge,edgeKind){
    if(info.array){
      var elemInfo=Object.assign({},info,{array:false});
      var count=isEdge?(edgeKind===0?3:0):ri(1,3);
      var items=[];
      for(var k=0;k<count;k++){
        var v=genValue(table,col,elemInfo,con,rowIdx,false,0);
        items.push(v);
      }
      return{arr:items};
    }
    switch(info.base){
      case "BOOLEAN":
        if(con&&con.boolValue!=null)return con.boolValue;
        if(con&&con.inList)return pick(con.inList);
        return isEdge?edgeKind===0:rnd()<0.7;
      case "TINYINT":case "SMALLINT":case "INT":case "BIGINT":case "YEAR":
      case "DECIMAL":case "DOUBLE":case "FLOAT":case "REAL":
        return genNumber(col,info,con,rowIdx,isEdge,edgeKind);
      case "DATE":case "TIMESTAMP":
        return genDate(col,info,con,rowIdx,isEdge,edgeKind);
      case "TIME":
        return isEdge?(edgeKind===0?"23:59:59":"00:00:00"):
          String(ri(0,23)).padStart(2,"0")+":"+String(ri(0,59)).padStart(2,"0")+":"+String(ri(0,59)).padStart(2,"0");
      case "UUID":
        return "00000000-0000-4000-8000-"+String(100000000000+rowIdx).slice(-12);
      case "JSON":
        return JSON.stringify({seed:seedStr,row:rowIdx});
      case "VARCHAR":case "CHAR":case "TEXT":case "ENUM":case "SET":
        return genString(col,info,con,rowIdx,isEdge,edgeKind);
      case "BINARY":case "VARBINARY":case "BLOB":case "BYTEA":
        return fitString("deadbeef"+rowIdx,info.len!=null?info.len:16,con?con.lenMin:0);
      case "BIT":
        return ri(0,1)===1;
      case "INET":case "CIDR":
        return "192.0.2."+(1+(rowIdx%250))+(info.base==="CIDR"?"/32":""); // TEST-NET-1, never a real host
      case "MACADDR":
        return "00:00:5e:00:53:"+String(16+(rowIdx%200)).toString(16).padStart(2,"0");
      case "INTERVAL":
        return ri(1,30)+" days";
      default:
        throw new Error("Unsupported column type '"+col.type+"' on "+table.name+"."+col.name+" — supported: numeric, string/text, boolean, date/timestamp/time, uuid, json, arrays of those, enum.");
    }
  }
  function valueKey(v){
    if(v===null)return"␀null";
    if(v&&typeof v==="object")return JSON.stringify(v);
    return typeof v+":"+String(v);
  }
  /* Make a duplicate unique value distinct while staying inside constraints. */
  function uniquify(table,col,info,con,v,rowIdx,attempt){
    if(v&&typeof v==="object"&&v.num!=null){
      var b=numericBounds(col,info,con);
      var cur=parseFloat(v.num);
      var nv=cur+attempt*b.step;
      if(nv>b.hi)nv=b.lo+((attempt-1)%Math.max(1,Math.floor((b.hi-b.lo)/b.step)+1))*b.step;
      if(info.base==="DECIMAL")return{num:fmtDecimal(nv,info.scale)};
      if(["TINYINT","SMALLINT","INT","BIGINT","YEAR"].indexOf(info.base)>=0)return{num:String(Math.round(nv))};
      return{num:String(Math.round(nv*100)/100)};
    }
    if(typeof v==="string"){
      var sc=stringCap(col,info,con);
      var suffix=attempt.toString(36);
      var base=truncChars(v,Math.max(0,sc.cap-suffix.length));
      var cand=base+suffix;
      if(/email/.test(col.name.toLowerCase())&&sc.cap>=6){
        var at=v.indexOf("@");
        if(at>0){
          var local=truncChars(v.slice(0,at),Math.max(1,sc.cap-(v.length-at)-suffix.length));
          cand=local+suffix+v.slice(at);
        }
      }
      return fitString(cand,sc.cap,sc.minLen);
    }
    if(typeof v==="boolean")return !v;
    return v;
  }

  order.forEach(function(table){
    var cons=constraintsFor(table);
    var infos={};
    table.cols.forEach(function(c){infos[c.name.toLowerCase()]=typeInfo(c.type);});
    /* capacity pre-checks for unique columns: fail loud, not duplicate */
    table.uniques.forEach(function(u){
      if(u.length!==1)return;
      var c=table.cols.filter(function(x){return x.name.toLowerCase()===u[0].toLowerCase();})[0];
      if(!c||c.fk)return;
      var info=infos[c.name.toLowerCase()],con=cons[c.name.toLowerCase()];
      var capacity=null;
      if(con&&con.inList)capacity=con.inList.length;
      else if(info.values)capacity=info.values.length;
      else if(info.base==="BOOLEAN")capacity=2;
      else if(["TINYINT","SMALLINT","INT","BIGINT","DECIMAL"].indexOf(info.base)>=0&&!info.array){
        var b=numericBounds(c,info,con);
        capacity=Math.floor((b.hi-b.lo)/b.step)+1;
      }
      if(capacity!=null&&capacity<n)
        throw new Error("Cannot generate "+n+" rows: unique column "+table.name+"."+c.name+" ("+c.type+") has only "+capacity+" possible value(s) under its constraints. Reduce Rows to "+capacity+" or relax the constraint.");
    });

    var usedSingle={}; /* colLower -> Set of keys (non-null) */
    table.cols.forEach(function(c){usedSingle[c.name.toLowerCase()]=new Set();});
    var usedTuples=table.uniques.map(function(){return new Set();});
    var rows=[];

    for(var r=0;r<n;r++){
      var isEdge=edge&&n>=2&&(r===n-1||r===n-2);
      var edgeKind=r===n-1?0:1;
      var row={},attempts=0;
      while(true){
        attempts++;
        if(attempts>200)throw new Error("Could not generate a row for "+table.name+" satisfying all unique/composite constraints after 200 attempts — constraints are too tight for "+n+" rows.");
        row={};
        table.cols.forEach(function(col){
          var info=infos[col.name.toLowerCase()],con=cons[col.name.toLowerCase()];
          var v;
          if(col.fk){
            var parent=generated[col.fk.table.toLowerCase()];
            var selfRef=col.fk.table.toLowerCase()===table.name.toLowerCase();
            if(selfRef){
              if(r===0&&!col.notNull)v=null;
              else if(r===0){
                /* self-reference to own key: use this row's PK value if already generated */
                var pkCol=table.cols.filter(function(x){return x.pk;})[0];
                v=pkCol&&row[pkCol.name.toLowerCase()]!==undefined?row[pkCol.name.toLowerCase()]:{num:String(1)};
              }else{
                var prev=rows[ri(0,r-1)];
                v=prev[col.fk.col.toLowerCase()];
              }
            }else{
              if(!parent||!parent.rows.length)throw new Error("Parent table "+col.fk.table+" produced no rows for FK "+table.name+"."+col.name+".");
              if(col.unique||col.pk){
                if(n>parent.rows.length)
                  throw new Error("Cannot generate "+n+" rows: unique FK "+table.name+"."+col.name+" needs "+n+" distinct parents but "+col.fk.table+" has "+parent.rows.length+" generated rows.");
                v=parent.rows[r][col.fk.col.toLowerCase()];
              }else if(isEdge&&!col.notNull&&edgeKind===1){
                v=null;
              }else{
                v=parent.rows[ri(0,parent.rows.length-1)][col.fk.col.toLowerCase()];
              }
            }
            row[col.name.toLowerCase()]=v;
            return;
          }
          if(isEdge&&!col.notNull&&!col.pk&&edgeKind===1&&r%2===0){row[col.name.toLowerCase()]=null;return;}
          v=genValue(table,col,info,con,r,isEdge,edgeKind);
          /* single-column uniqueness */
          if(col.unique&&v!==null){
            var att=0;
            while(usedSingle[col.name.toLowerCase()].has(valueKey(v))){
              att++;
              if(att>1000)throw new Error("Cannot make "+table.name+"."+col.name+" unique for "+n+" rows within its type/CHECK limits.");
              v=uniquify(table,col,info,con,v,r,att);
            }
          }
          row[col.name.toLowerCase()]=v;
        });
        /* composite uniqueness: retry whole row with fresh randomness */
        var dup=false;
        table.uniques.forEach(function(u,ui){
          if(u.length<2)return;
          var key=u.map(function(cn){return valueKey(row[cn.toLowerCase()]);}).join("|");
          if(usedTuples[ui].has(key))dup=true;
        });
        if(!dup)break;
        if(attempts===1&&table.cols.every(function(c){return c.fk||c.pk;}))
          throw new Error("Composite unique constraint on "+table.name+" cannot be satisfied for "+n+" rows from FK/PK values alone.");
      }
      table.cols.forEach(function(c){
        var v=row[c.name.toLowerCase()];
        if(v!==null&&v!==undefined)usedSingle[c.name.toLowerCase()].add(valueKey(v));
      });
      table.uniques.forEach(function(u,ui){
        if(u.length<2)return;
        usedTuples[ui].add(u.map(function(cn){return valueKey(row[cn.toLowerCase()]);}).join("|"));
      });
      rows.push(row);
    }
    generated[table.name.toLowerCase()]={table:table,rows:rows,infos:infos};
  });

  /* ---------- output ---------- */
  function q(n){return dialect==="mysql"||dialect==="bigquery"?"`"+n+"`":'"'+n+'"';}
  function sqlString(s){
    s=String(s);
    if(dialect==="mysql")return "'"+s.replace(/\\/g,"\\\\").replace(/'/g,"''")+"'";
    return "'"+s.replace(/'/g,"''")+"'";
  }
  function lit(v,col,info){
    if(v===null||v===undefined)return "NULL";
    if(v&&typeof v==="object"&&v.arr){
      var items=v.arr.map(function(x){return lit(x,col,Object.assign({},info,{array:false}));});
      if(dialect==="bigquery")return "["+items.join(", ")+"]";
      if(dialect==="mysql")return sqlString(JSON.stringify(v.arr.map(function(x){return x&&typeof x==="object"&&x.num!=null?Number(x.num):x;})));
      return "ARRAY["+items.join(", ")+"]";
    }
    if(v&&typeof v==="object"&&v.num!=null)return v.num;
    if(typeof v==="boolean")return dialect==="mysql"?(v?"1":"0"):(v?"TRUE":"FALSE");
    if(typeof v==="number")return String(v);
    return sqlString(v);
  }
  function csvEscape(v){
    var s=String(v);
    return /[",\n\r]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;
  }
  function csvVal(v){
    if(v===null||v===undefined)return "";
    if(v&&typeof v==="object"&&v.arr)return csvEscape(JSON.stringify(v.arr.map(function(x){return x&&typeof x==="object"&&x.num!=null?Number(x.num):x;})));
    if(v&&typeof v==="object"&&v.num!=null)return v.num;
    if(typeof v==="boolean")return v?"true":"false";
    return csvEscape(v);
  }

  var chunks=[];
  order.forEach(function(table){
    var g=generated[table.name.toLowerCase()];
    if(outFmt==="csv"){
      var lines=[];
      if(order.length>1)lines.push("-- table: "+table.name);
      lines.push(table.cols.map(function(c){return csvEscape(c.name);}).join(","));
      g.rows.forEach(function(row){
        lines.push(table.cols.map(function(c){return csvVal(row[c.name.toLowerCase()]);}).join(","));
      });
      chunks.push(lines.join("\n"));
    }else{
      var colList=table.cols.map(function(c){return q(c.name);}).join(", ");
      var stmts=g.rows.map(function(row){
        return "INSERT INTO "+q(table.name)+" ("+colList+") VALUES ("+
          table.cols.map(function(c){return lit(row[c.name.toLowerCase()],c,g.infos[c.name.toLowerCase()]);}).join(", ")+");";
      });
      chunks.push(stmts.join("\n"));
    }
  });
  var tableNames=order.map(function(t){return t.name;}).join(", ");
  var footer=outFmt==="csv"
    ?"\n\n-- "+n+" rows per table · seed “"+seedStr+"” · tables (parents first): "+tableNames+(edge?" · last rows carry edge cases within all constraints":"")
    :"\n\n-- "+n+" rows per table · seed “"+seedStr+"” · tables (parents first): "+tableNames+" — rerun with the same seed for identical data."+(edge?"\n-- Final rows are edge cases kept inside every type/CHECK/FK constraint (extremes, unicode, NULLs where nullable, leap days).":"");
  return (__flexNote||"")+chunks.join("\n\n")+footer;
 }});
