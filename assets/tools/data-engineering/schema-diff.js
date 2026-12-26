/* Stackpile tool: schema-diff (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("schema-diff",{id:"schema-diff",cat:"Data Engineering",name:"Schema Diff & Migration Generator",desc:"Diff two schemas and get the deployable migration, not just a list of differences: ALTER statements UP, the DOWN migration that reverses them, and the lock and rewrite warnings a reviewer would raise for your dialect (Postgres table rewrites and ACCESS EXCLUSIVE locks, BigQuery's recreate-only type changes, MySQL online-DDL traps, Snowflake's widening-only rule). Paste CREATE TABLE DDL for both sides — or keep the quick 'column: type' line format for a single table.",
 sample:"CREATE TABLE orders (\n  order_id BIGINT PRIMARY KEY,\n  customer_id BIGINT NOT NULL,\n  total DECIMAL(10,2),\n  placed_on DATE\n);",
 extras:'<div class="row"><div><label class="f" for="sdDialect">Dialect</label><select id="sdDialect"><option value="postgres">PostgreSQL</option><option value="snowflake">Snowflake</option><option value="bigquery">BigQuery</option><option value="mysql">MySQL</option><option value="sqlserver">SQL Server</option></select></div><div><label class="f" for="sdTable">Table name (line-format only)</label><input type="text" id="sdTable" value="orders"></div></div><label class="f" for="optB">New schema (compare against)</label><textarea id="optB">CREATE TABLE orders (\n  order_id BIGINT PRIMARY KEY,\n  customer_id BIGINT NOT NULL,\n  total NUMERIC(12,2),\n  placed_on DATE,\n  status VARCHAR(20) NOT NULL DEFAULT \'pending\'\n);</textarea>',
 run:function(inp){
  var dialect=(($("sdDialect")||{}).value||"postgres").toLowerCase();
  if(["postgres","snowflake","bigquery","mysql","sqlserver"].indexOf(dialect)<0)
    throw new Error("Unknown dialect '"+dialect+"' — pick postgres, snowflake, bigquery, mysql or sqlserver.");
  var newText=(($("optB")||{}).value||"");
  if(!String(inp||"").trim())throw new Error("The old schema is empty — paste CREATE TABLE DDL (or 'column: type' lines).");
  if(!newText.trim())throw new Error("The new schema is empty — paste the target CREATE TABLE DDL in the 'New schema' box.");

  /* ---------- self-contained DDL parser (no app-02 globals needed) ---------- */
  function stripComments(s){
    var out="",i=0,q=null;
    while(i<s.length){var c=s[i],n=s[i+1];
      if(q){out+=c;if(c===q){if(n===q){out+=n;i+=2;continue;}q=null;}i++;continue;}
      if(c==="'"||c==='"'||c==="`"){q=c;out+=c;i++;continue;}
      if(c==="-"&&n==="-"){while(i<s.length&&s[i]!=="\n")i++;continue;}
      if(c==="/"&&n==="*"){i+=2;while(i<s.length&&!(s[i]==="*"&&s[i+1]==="/"))i++;i+=2;out+=" ";continue;}
      out+=c;i++;}
    return out;
  }
  function splitTop(s,sep){
    var parts=[],depth=0,angle=0,q=null,cur="";
    for(var i=0;i<s.length;i++){var c=s[i];
      if(q){cur+=c;if(c===q){if(s[i+1]===q){cur+=s[++i];}else q=null;}continue;}
      if(c==="'"||c==='"'||c==="`"){q=c;cur+=c;continue;}
      if(c==="("||c==="[")depth++;
      else if(c==="<"&&depth===0&&/[\w>]/.test(s[i-1]||""))angle++;
      else if(c===">"){if(angle>0)angle--;}
      if(c===")"||c==="]")depth--;
      if(c===sep&&depth===0&&angle===0){parts.push(cur);cur="";continue;}
      cur+=c;}
    if(cur.trim())parts.push(cur);
    return parts;
  }
  function balanced(s,start){ /* s[start]==='(' */
    var depth=0,q=null;
    for(var i=start;i<s.length;i++){var c=s[i];
      if(q){if(c===q){if(s[i+1]===q)i++;else q=null;}continue;}
      if(c==="'"||c==='"'||c==="`"){q=c;continue;}
      if(c==="(")depth++;
      if(c===")"&&--depth===0)return{body:s.slice(start+1,i),end:i};}
    throw new Error("Unbalanced parentheses in DDL near: "+s.slice(start,start+60)+"…");
  }
  function cleanName(raw){
    return String(raw||"").trim().replace(/["`[\]]/g,"").split(".").pop().trim();
  }
  function cleanQualified(raw){
    var parts=[],cur="",str=String(raw||"").trim();
    for(var i=0;i<str.length;i++){var ch=str[i];
      if(ch==='"'||ch==="`"||ch==="["){var close=ch==="["?"]":ch,j=i+1;
        while(j<str.length&&str[j]!==close)j++;
        cur+=str.slice(i+1,j);i=j;continue;}
      if(ch==="."){parts.push(cur.trim());cur="";continue;}
      cur+=ch;}
    if(cur.trim())parts.push(cur.trim());
    return parts.filter(Boolean).join(".");
  }
  var TYPE_WORDS=/^(double\s+precision|timestamp\s+(?:with|without)\s+time\s+zone|time\s+(?:with|without)\s+time\s+zone|character\s+varying|bit\s+varying|national\s+character\s+varying|national\s+character|timestamp_ntz|timestamp_ltz|timestamp_tz|datetime2|datetimeoffset|smalldatetime|varchar|nvarchar|char|nchar|text|ntext|string|clob|blob|bytea|binary|varbinary|tinyint|smallint|mediumint|int|integer|bigint|int64|int32|serial|bigserial|smallserial|decimal|numeric|number|money|smallmoney|float|float64|real|double|bool|boolean|bit|date|time|timestamp|datetime|interval|uuid|uniqueidentifier|json|jsonb|variant|object|array|struct|xml|enum|set|year|geometry|geography)\b/i;
  function parseColumnDef(def,table){
    var m=/^\s*(?:"([^"]+)"|`([^`]+)`|\[([^\]]+)\]|([A-Za-z_][\w$]*))\s+([\s\S]+)$/.exec(def);
    if(!m)throw new Error("Cannot parse column definition in table "+table.name+": '"+def.trim().slice(0,80)+"'. Expected: name TYPE [constraints].");
    var col={name:m[1]||m[2]||m[3]||m[4],type:"",pk:false,notNull:false,unique:false,def:null,fk:null,checks:[],pos:table.cols.length};
    var rest=m[5].trim();
    var tm=TYPE_WORDS.exec(rest);
    if(!tm)throw new Error("Unknown or missing type for column "+table.name+"."+col.name+" in: '"+def.trim().slice(0,80)+"'.");
    var type=tm[1].replace(/\s+/g," ").toUpperCase();
    rest=rest.slice(tm[0].length).trim();
    /* type parameters / enum values / array markers */
    if(rest[0]==="("){var b=balanced(rest,0);type+="("+b.body.replace(/\s+/g," ").trim()+")";rest=rest.slice(b.end+1).trim();}
    if(rest[0]==="<"){
      var adepth=0,gt=-1;
      for(var ai=0;ai<rest.length;ai++){if(rest[ai]==="<")adepth++;else if(rest[ai]===">"&&--adepth===0){gt=ai;break;}}
      if(gt<0)throw new Error("Unbalanced "+type+"<...> for "+table.name+"."+col.name+".");
      type=type+"<"+rest.slice(1,gt).trim().toUpperCase()+">";rest=rest.slice(gt+1).trim();
    }
    while(/^\[\s*\]/.test(rest)){type+="[]";rest=rest.replace(/^\[\s*\]/,"").trim();}
    if(/^array\b/i.test(rest)&&!/^array\s*</i.test(type)){type+="[]";rest=rest.replace(/^array\b/i,"").trim();}
    col.type=type;
    /* column attributes, scanned left to right */
    var guard=0;
    while(rest&&guard++<40){
      var am;
      if(am=/^not\s+null\b/i.exec(rest)){col.notNull=true;rest=rest.slice(am[0].length).trim();}
      else if(am=/^null\b/i.exec(rest)){col.notNull=false;rest=rest.slice(am[0].length).trim();}
      else if(am=/^primary\s+key\b/i.exec(rest)){col.pk=true;col.notNull=true;rest=rest.slice(am[0].length).trim();}
      else if(am=/^unique\b/i.exec(rest)){col.unique=true;rest=rest.slice(am[0].length).trim();}
      else if(am=/^default\b\s*/i.exec(rest)){
        rest=rest.slice(am[0].length).trim();
        var dm=/^('(?:[^']|'')*'|-?\d+(?:\.\d+)?|\([^)]*\)|[A-Za-z_][\w]*(?:\s*\([^)]*\))?)/.exec(rest);
        if(!dm)throw new Error("Cannot parse DEFAULT for "+table.name+"."+col.name+".");
        col.def=dm[1].trim();rest=rest.slice(dm[0].length).trim();
      }
      else if(am=/^check\s*\(/i.exec(rest)){var cb=balanced(rest,rest.indexOf("("));col.checks.push(cb.body.trim());rest=rest.slice(cb.end+1).trim();}
      else if(am=/^references\s+((?:"[^"]+"|`[^`]+`|\[[^\]]+\]|[\w.]+)+)\s*\(\s*"?`?\[?([\w]+)"?`?\]?\s*\)/i.exec(rest)){
        col.fk={table:cleanQualified(am[1]),col:am[2]};rest=rest.slice(am[0].length).trim();
        var actM;
        while((actM=/^on\s+(delete|update)\s+(cascade|restrict|set\s+null|set\s+default|no\s+action)\s*/i.exec(rest))){
          col.fk[actM[1].toLowerCase()==="delete"?"onDelete":"onUpdate"]=actM[2].toUpperCase().replace(/\s+/g," ");
          rest=rest.slice(actM[0].length).trim();}
      }
      else if(am=/^(unsigned|zerofill)\b/i.exec(rest)){if(/^unsigned$/i.test(am[1])&&!/ UNSIGNED$/.test(col.type))col.type+=" UNSIGNED";rest=rest.slice(am[0].length).trim();}
      else if(am=/^(auto_increment|autoincrement|identity(?:\s*\([^)]*\))?|generated\s+(?:always|by\s+default)\s+as\s+identity(?:\s*\([^)]*\))?|collate\s+\S+|comment\s+'(?:[^']|'')*'|on\s+update\s+\S+(?:\([^)]*\))?)\b/i.exec(rest)){rest=rest.slice(am[0].length).trim();}
      else if(am=/^constraint\s+\S+\s+/i.exec(rest)){rest=rest.slice(am[0].length).trim();}
      else throw new Error("Cannot parse '"+rest.slice(0,60)+"' on column "+table.name+"."+col.name+" — unsupported column attribute. Supported: NOT NULL, PRIMARY KEY, UNIQUE, DEFAULT, CHECK, REFERENCES.");
    }
    return col;
  }
  function parseSchema(text,label){
    var src=stripComments(String(text));
    var tables=[],indexes=[],byName=Object.create(null);
    var re=/create\s+(or\s+replace\s+)?table\s+(?:if\s+not\s+exists\s+)?((?:"[^"]+"|`[^`]+`|\[[^\]]+\]|[\w]+)(?:\s*\.\s*(?:"[^"]+"|`[^`]+`|\[[^\]]+\]|[\w]+))*)\s*\(/gi,m,found=false;
    while((m=re.exec(src))!==null){
      found=true;
      var tname=cleanQualified(m[2]);
      if(byName[tname.toLowerCase()])throw new Error(label+": table '"+tname+"' is defined twice.");
      var bal=balanced(src,re.lastIndex-1);
      var table={name:tname,cols:[],checks:[],uniques:[],fks:[]};
      var pendingPk=null;
      splitTop(bal.body,",").forEach(function(part){
        var p=part.trim();if(!p)return;
        var cm;
        if(cm=/^(?:constraint\s+(\S+)\s+)?primary\s+key\s*\(([^)]*)\)/i.exec(p)){pendingPk=splitTop(cm[2],",").map(cleanName);}
        else if(cm=/^(?:constraint\s+(\S+)\s+)?unique\s*(?:key|index)?\s*(?:\S+\s*)?\(([^)]*)\)/i.exec(p)){table.uniques.push({name:cm[1]?cleanName(cm[1]):null,cols:splitTop(cm[2],",").map(cleanName)});}
        else if(cm=/^(?:constraint\s+(\S+)\s+)?check\s*\(/i.exec(p)){var cb=balanced(p,p.indexOf("("));table.checks.push({name:cm[1]?cleanName(cm[1]):null,expr:cb.body.trim()});}
        else if(cm=/^(?:constraint\s+(\S+)\s+)?foreign\s+key\s*\(([^)]*)\)\s*references\s+((?:"[^"]+"|`[^`]+`|\[[^\]]+\]|[\w.]+)+)\s*\(([^)]*)\)([\s\S]*)$/i.exec(p)){
          var fkObj={name:cm[1]?cleanName(cm[1]):null,cols:splitTop(cm[2],",").map(cleanName),refTable:cleanQualified(cm[3]),refCols:splitTop(cm[4],",").map(cleanName),onDelete:null,onUpdate:null};
          var actRe=/on\s+(delete|update)\s+(cascade|restrict|set\s+null|set\s+default|no\s+action)/gi,actM2;
          while((actM2=actRe.exec(cm[5]||"")))fkObj[actM2[1].toLowerCase()==="delete"?"onDelete":"onUpdate"]=actM2[2].toUpperCase().replace(/\s+/g," ");
          table.fks.push(fkObj);
        }
        else if(/^(key|index)\s+/i.test(p)){var im=/^(?:key|index)\s+(\S+)\s*\(([^)]*)\)/i.exec(p);if(im)indexes.push({name:cleanName(im[1]),table:tname,cols:splitTop(im[2],",").map(cleanName),unique:false});}
        else{
          var col=parseColumnDef(p,table);
          if(table.cols.some(function(c){return c.name.toLowerCase()===col.name.toLowerCase();}))
            throw new Error(label+": column '"+col.name+"' appears twice in table "+tname+".");
          table.cols.push(col);
        }
      });
      if(!table.cols.length)throw new Error(label+": table "+tname+" has no columns.");
      if(pendingPk)pendingPk.forEach(function(n){
        var c=table.cols.filter(function(x){return x.name.toLowerCase()===n.toLowerCase();})[0];
        if(!c)throw new Error(label+": PRIMARY KEY of "+tname+" names unknown column '"+n+"'.");
        c.pk=true;c.notNull=true;
      });
      /* fold inline uniques/checks/fks into table-level lists for diffing */
      table.cols.forEach(function(c){
        if(c.unique)table.uniques.push({name:null,cols:[c.name]});
        c.checks.forEach(function(e){table.checks.push({name:null,expr:e});});
        if(c.fk)table.fks.push({name:null,cols:[c.name],refTable:c.fk.table,refCols:[c.fk.col],onDelete:c.fk.onDelete||null,onUpdate:c.fk.onUpdate||null});
      });
      tables.push(table);byName[tname.toLowerCase()]=table;
    }
    var ire=/create\s+(unique\s+)?index\s+(?:if\s+not\s+exists\s+)?((?:"[^"]+"|`[^`]+`|\[[^\]]+\]|[\w]+))\s+on\s+((?:"[^"]+"|`[^`]+`|\[[^\]]+\]|[\w.]+)+)\s*\(([^)]*)\)/gi;
    while((m=ire.exec(src))!==null)
      indexes.push({name:cleanName(m[2]),table:cleanQualified(m[3]),cols:splitTop(m[4],",").map(function(s){return cleanName(s.replace(/\s+(asc|desc)$/i,""));}),unique:!!m[1]});
    if(!found)throw new Error(label+" contains no CREATE TABLE statement.");
    return{tables:tables,indexes:indexes};
  }
  function toModel(text,label){
    if(/create\s+(?:or\s+replace\s+)?table/i.test(text))return parseSchema(text,label);
    var cols=[];
    String(text).split("\n").forEach(function(l){
      if(!l.trim())return;
      var mm=/^\s*([\w]+)\s*:\s*(.+?)\s*$/.exec(l);
      if(!mm)throw new Error(label+" line '"+l.trim().slice(0,80)+"' is neither CREATE TABLE DDL nor 'column: type' — every line must be a column, e.g. order_id: BIGINT. Nothing is silently dropped.");
      if(cols.some(function(c){return c.name.toLowerCase()===mm[1].toLowerCase();}))
        throw new Error(label+": column '"+mm[1]+"' appears twice.");
      cols.push({name:mm[1],type:mm[2].toUpperCase(),pk:false,notNull:/not\s+null/i.test(mm[2]),unique:false,def:null,fk:null,checks:[]});
    });
    if(cols.length){
      cols.forEach(function(c,i){c.type=c.type.replace(/\s*not\s+null\s*/i,"").trim();c.pos=i;
        if(/\bprimary\s+key\b/i.test(c.type)){c.pk=true;c.notNull=true;c.type=c.type.replace(/\s*primary\s+key\s*/i,"").trim();}});
      var nm=(($("sdTable")||{}).value||"").trim()||"my_table";
      return{tables:[{name:nm,cols:cols,checks:[],uniques:[],fks:[]}],indexes:[]};
    }
    throw new Error(label+" is neither CREATE TABLE DDL nor 'column: type' lines.");
  }

  /* ---------- type semantics ---------- */
  function typeInfo(raw){
    var t=String(raw).trim().toUpperCase().replace(/\s+/g," ");
    var arr=false,elem=null;
    if(/\[\]$/.test(t)){arr=true;elem=t.replace(/\[\]$/,"");}
    var am=/^ARRAY<(.+)>$/.exec(t);if(am){arr=true;elem=am[1];}
    if(arr){var ei=typeInfo(elem);ei.array=true;ei.raw=t;return ei;}
    var pm=/^([A-Z_ ]+?)(?:\(([^)]*)\))?$/.exec(t);
    var base=pm?pm[1].trim():t,params=pm&&pm[2]?pm[2].split(",").map(function(s){return s.trim();}):[];
    var syn={INTEGER:"INT",INT32:"INT",INT64:"BIGINT",BOOL:"BOOLEAN",NUMERIC:"DECIMAL",NUMBER:"DECIMAL",
      "CHARACTER VARYING":"VARCHAR","NATIONAL CHARACTER VARYING":"NVARCHAR",
      "NATIONAL CHARACTER":"CHAR",NCHAR:"CHAR",STRING:"TEXT",NTEXT:"TEXT",CLOB:"TEXT",
      TIMESTAMP_NTZ:"TIMESTAMP_NTZ",TIMESTAMP_LTZ:"TIMESTAMP_LTZ",TIMESTAMP_TZ:"TIMESTAMP_TZ",
      "TIMESTAMP WITH TIME ZONE":"TIMESTAMP_TZ","TIMESTAMP WITHOUT TIME ZONE":"TIMESTAMP_NTZ",
      DATETIME2:"DATETIME",SMALLDATETIME:"DATETIME",FLOAT64:"DOUBLE",
      "DOUBLE PRECISION":"DOUBLE",SERIAL:"INT",SMALLSERIAL:"SMALLINT",BIGSERIAL:"BIGINT",
      UNIQUEIDENTIFIER:"UUID",VARIANT:"JSON",OBJECT:"JSON",MONEY:"DECIMAL",SMALLMONEY:"DECIMAL"};
    if(Object.prototype.hasOwnProperty.call(syn,base))base=syn[base];
    var info={raw:t,base:base,params:params,array:false};
    if(base==="VARCHAR"||base==="NVARCHAR"||base==="CHAR"||base==="BINARY"||base==="VARBINARY")
      info.len=params.length?(/max/i.test(params[0])?Infinity:parseInt(params[0],10)):(base==="CHAR"?1:null);
    if(base==="DECIMAL"){info.prec=params.length?parseInt(params[0],10):(t.indexOf("MONEY")===0?19:38);info.scale=params.length>1?parseInt(params[1],10):0;}
    if(base==="ENUM"||base==="SET"){var em=/\((.*)\)/.exec(String(raw));info.values=(em?splitTop(em[1],","):params).map(function(s){return s.trim().replace(/^'|'$/g,"").replace(/''/g,"'");});}
    return info;
  }
  function normType(raw){var i=typeInfo(raw);
    if(i.array)return normType(i.raw.replace(/\[\]$/,"").replace(/^ARRAY<(.+)>$/,"$1"))+"[]";
    if(i.base==="DECIMAL")return "DECIMAL("+i.prec+","+i.scale+")";
    if(i.len!=null&&(i.base==="VARCHAR"||i.base==="NVARCHAR"||i.base==="CHAR"))return i.base+"("+(i.len===Infinity?"MAX":i.len)+")";
    if((i.base==="FLOAT"||i.base==="TIMESTAMP"||i.base==="TIMESTAMP_TZ"||i.base==="TIMESTAMP_NTZ"||i.base==="DATETIME"||i.base==="TIME")&&i.params.length)
      return i.base+"("+i.params[0]+")";
    if(i.values)return i.base+"("+i.values.map(function(v){return "'"+v+"'";}).join(",")+")";
    return i.base;
  }
  var INT_RANK={TINYINT:1,SMALLINT:2,INT:3,BIGINT:4},INT_DIGITS={TINYINT:3,SMALLINT:5,INT:10,BIGINT:19};
  /* returns {kind:'same'|'widening'|'narrowing'|'incompatible', why} */
  function compareTypes(oldRaw,newRaw){
    var a=typeInfo(oldRaw),b=typeInfo(newRaw);
    if(normType(oldRaw)===normType(newRaw))return{kind:"same",why:"equivalent type"};
    if(a.array||b.array){
      if(!(a.array&&b.array))return{kind:"incompatible",why:"array ↔ scalar"};
      var inner=compareTypes(a.raw.replace(/\[\]$/,"").replace(/^ARRAY<(.+)>$/,"$1"),b.raw.replace(/\[\]$/,"").replace(/^ARRAY<(.+)>$/,"$1"));
      return{kind:inner.kind,why:"array element: "+inner.why};
    }
    var aUns=/ UNSIGNED$/.test(a.base),bUns=/ UNSIGNED$/.test(b.base);
    var aInt=a.base.replace(/ UNSIGNED$/,""),bInt=b.base.replace(/ UNSIGNED$/,"");
    if(INT_RANK[aInt]&&INT_RANK[bInt]){
      if(aUns!==bUns)return{kind:"narrowing",why:(aUns?"unsigned → signed: large values overflow":"signed → unsigned: negative values are rejected")};
      return INT_RANK[bInt]>INT_RANK[aInt]?{kind:"widening",why:"integer rank up"}:{kind:"narrowing",why:"integer rank down — values above the new max overflow"};
    }
    var aStr=["VARCHAR","NVARCHAR","CHAR"].indexOf(a.base)>=0,bStr=["VARCHAR","NVARCHAR","CHAR"].indexOf(b.base)>=0;
    if(aStr&&bStr){
      if(a.base==="NVARCHAR"&&b.base!=="NVARCHAR")return{kind:"narrowing",why:"NVARCHAR → "+b.base+" loses Unicode characters outside the database code page"};
      if(a.len!=null&&b.len!=null){
        if(b.len>a.len)return{kind:"widening",why:"length "+a.len+" → "+b.len};
        if(b.len<a.len)return{kind:"narrowing",why:"length "+a.len+" → "+b.len+" truncates/rejects longer values"};
        return{kind:"narrowing",why:a.base+" → "+b.base+" at the same length changes padding/Unicode semantics — verify stored values"};
      }
      if(a.len==null&&b.len!=null)return{kind:"narrowing",why:"unbounded string → "+normType(newRaw)+" rejects values longer than "+b.len};
      return{kind:"widening",why:"bounded → unbounded string"};
    }
    if(aStr&&b.base==="TEXT")return{kind:"widening",why:"bounded string → TEXT"};
    if(a.base==="TEXT"&&bStr)return{kind:"narrowing",why:"TEXT → "+normType(newRaw)+(b.len!=null?" rejects values longer than "+b.len:"")};
    if(a.base==="DECIMAL"&&b.base==="DECIMAL"){
      var ai=a.prec-a.scale,bi=b.prec-b.scale;
      if(bi>=ai&&b.scale>=a.scale)return{kind:"widening",why:"integer digits "+ai+" → "+bi+", scale "+a.scale+" → "+b.scale};
      return{kind:"narrowing",why:"integer digits "+ai+" → "+bi+", scale "+a.scale+" → "+b.scale+" — values outside the new precision/scale overflow or round"};
    }
    if(INT_RANK[aInt]&&b.base==="DECIMAL"){
      return (b.prec-b.scale)>=INT_DIGITS[aInt]&&b.scale>=0?{kind:"widening",why:aInt+" fits in DECIMAL("+b.prec+","+b.scale+")"}:{kind:"narrowing",why:"DECIMAL("+b.prec+","+b.scale+") cannot hold every "+aInt};
    }
    if(a.base==="DECIMAL"&&INT_RANK[bInt])return{kind:"narrowing",why:"fractional part is lost"};
    if((a.base==="REAL"||a.base==="FLOAT")&&b.base==="DOUBLE")return{kind:"widening",why:"float → double"};
    if(a.base==="DOUBLE"&&(b.base==="REAL"||b.base==="FLOAT"))return{kind:"narrowing",why:"double → float loses precision/range"};
    if(INT_RANK[aInt]&&(b.base==="DOUBLE"||b.base==="FLOAT"||b.base==="REAL"))
      return{kind:"narrowing",why:"integer → floating point is lossy for large values"};
    if((a.base==="DOUBLE"||a.base==="FLOAT"||a.base==="REAL")&&(INT_RANK[bInt]||b.base==="DECIMAL"))
      return{kind:"narrowing",why:"floating point → exact numeric rounds/rejects values"};
    if(a.base==="DATE"&&/^(TIMESTAMP|DATETIME)/.test(b.base))return{kind:"widening",why:"date → timestamp (midnight)"};
    if(/^(TIMESTAMP|DATETIME)/.test(a.base)&&b.base==="DATE")return{kind:"narrowing",why:"time-of-day is discarded"};
    if(/^(TIMESTAMP|DATETIME)/.test(a.base)&&/^(TIMESTAMP|DATETIME)/.test(b.base)&&a.base!==b.base)
      return{kind:"incompatible",why:a.base+" → "+b.base+" changes timezone semantics — stored instants/wall-clock values are reinterpreted"};
    if((a.base==="FLOAT"&&b.base==="FLOAT")||(a.base==="TIMESTAMP"&&b.base==="TIMESTAMP"))
      return (+(b.params[0]||0)>+(a.params[0]||0))?{kind:"widening",why:"precision "+(a.params[0]||"default")+" → "+(b.params[0]||"default")}
        :{kind:"narrowing",why:"precision "+(a.params[0]||"default")+" → "+(b.params[0]||"default")+" rounds stored values"};
    if((a.base==="ENUM"||a.base==="SET")&&(b.base==="ENUM"||b.base==="SET")){
      var removed=(a.values||[]).filter(function(v){return (b.values||[]).indexOf(v)<0;});
      if(removed.length)return{kind:"narrowing",why:"enum value(s) removed: "+removed.join(", ")};
      var aOrder=(a.values||[]).join("\u0001"),bPrefix=(b.values||[]).slice(0,(a.values||[]).length).join("\u0001");
      if(aOrder!==bPrefix)return{kind:"narrowing",why:"enum values reordered — ordinal storage/index order changes in MySQL"};
      return{kind:"widening",why:"enum values only added"};
    }
    if(a.base==="UUID"&&(b.base==="VARCHAR"||b.base==="TEXT")&&(b.len==null||b.len>=36))return{kind:"widening",why:"uuid stored as text"};
    return{kind:"incompatible",why:a.base+" → "+b.base+" is a different type family — casts can fail on existing data"};
  }

  /* ---------- dialect SQL helpers ---------- */
  function q(n){
    n=String(n);
    if(dialect==="bigquery")return "`"+n.replace(/\\/g,"\\\\").replace(/`/g,"\\`")+"`";
    if(dialect==="mysql")return "`"+n.replace(/`/g,"``")+"`";
    if(dialect==="sqlserver")return "["+n.replace(/\]/g,"]]")+"]";
    return '"'+n.replace(/"/g,'""')+'"';
  }
  function qq(n){return cleanQualified(n).split(".").map(q).join(".");}
  function constraintName(prefix,t,cols){return prefix+"_"+String(t).replace(/[^A-Za-z0-9_]+/g,"_")+(cols?"_"+cols.join("_"):"");}
  function colDef(c,opts){
    opts=opts||{};
    var s=q(c.name)+" "+c.type;
    if(c.notNull&&!opts.omitNotNull)s+=" NOT NULL";
    if(c.def!=null&&!opts.omitDefault)s+=" DEFAULT "+c.def;
    return s;
  }
  function createTableSQL(t){
    var lines=t.cols.map(function(c){return "  "+colDef(c);});
    var pks=t.cols.filter(function(c){return c.pk;}).map(function(c){return q(c.name);});
    if(pks.length)lines.push("  PRIMARY KEY ("+pks.join(", ")+")");
    t.uniques.forEach(function(u){lines.push("  UNIQUE ("+u.cols.map(q).join(", ")+")");});
    t.checks.forEach(function(ck){lines.push("  CHECK ("+ck.expr+")");});
    t.fks.forEach(function(f){lines.push("  FOREIGN KEY ("+f.cols.map(q).join(", ")+") REFERENCES "+qq(f.refTable)+" ("+f.refCols.map(q).join(", ")+")");});
    return "CREATE TABLE "+qq(t.name)+" (\n"+lines.join(",\n")+"\n);";
  }
  function setNotNullSQL(t,c,notNull){
    if(dialect==="postgres"||dialect==="snowflake")
      return "ALTER TABLE "+qq(t)+" ALTER COLUMN "+q(c.name)+(notNull?" SET NOT NULL;":" DROP NOT NULL;");
    if(dialect==="mysql")
      return "ALTER TABLE "+qq(t)+" MODIFY COLUMN "+colDef(Object.assign({},c,{notNull:notNull}))+";";
    if(dialect==="sqlserver")
      return "ALTER TABLE "+qq(t)+" ALTER COLUMN "+q(c.name)+" "+c.type+(notNull?" NOT NULL;":" NULL;");
    return null; /* bigquery: recreate only */
  }
  function typeChangeSQL(t,fromCol,toCol){
    if(dialect==="postgres")return "ALTER TABLE "+qq(t)+" ALTER COLUMN "+q(toCol.name)+" TYPE "+toCol.type+";";
    if(dialect==="snowflake")return "ALTER TABLE "+qq(t)+" ALTER COLUMN "+q(toCol.name)+" SET DATA TYPE "+toCol.type+";";
    if(dialect==="mysql")return "ALTER TABLE "+qq(t)+" MODIFY COLUMN "+colDef(toCol)+";";
    if(dialect==="sqlserver")return "ALTER TABLE "+qq(t)+" ALTER COLUMN "+q(toCol.name)+" "+toCol.type+(toCol.notNull?" NOT NULL;":" NULL;");
    return null; /* bigquery */
  }
  function defaultSQL(t,c){
    if(dialect==="postgres"||dialect==="snowflake")
      return "ALTER TABLE "+qq(t)+" ALTER COLUMN "+q(c.name)+(c.def!=null?" SET DEFAULT "+c.def+";":" DROP DEFAULT;");
    if(dialect==="mysql")
      return c.def!=null?"ALTER TABLE "+qq(t)+" ALTER COLUMN "+q(c.name)+" SET DEFAULT "+c.def+";"
                        :"ALTER TABLE "+qq(t)+" ALTER COLUMN "+q(c.name)+" DROP DEFAULT;";
    if(dialect==="bigquery")
      return "ALTER TABLE "+qq(t)+" ALTER COLUMN "+q(c.name)+(c.def!=null?" SET DEFAULT "+c.def+";":" DROP DEFAULT;");
    return "-- SQL Server defaults are named constraints: drop the existing DF constraint on "+t+"."+c.name+
      (c.def!=null?", then: ALTER TABLE "+q(t)+" ADD CONSTRAINT [DF_"+t+"_"+c.name+"] DEFAULT "+c.def+" FOR "+q(c.name)+";":".");
  }
  function renameSQL(t,from,to){
    if(dialect==="sqlserver")return "EXEC sp_rename '"+String(t+"."+from).replace(/'/g,"''")+"', '"+String(to).replace(/'/g,"''")+"', 'COLUMN';";
    return "ALTER TABLE "+qq(t)+" RENAME COLUMN "+q(from)+" TO "+q(to)+";";
  }

  /* ---------- diff ---------- */
  var oldM=toModel(inp,"The old schema"),newM=toModel(newText,"The new schema");
  var changes=[],up=[],down=[],warn=[];
  function addChange(level,text){changes.push({level:level,text:text});}
  function emit(upSql,downSql){if(upSql)up.push(upSql);if(downSql)down.unshift(downSql);}
  var oldBy=Object.create(null),newBy=Object.create(null);
  oldM.tables.forEach(function(t){oldBy[t.name.toLowerCase()]=t;});
  newM.tables.forEach(function(t){newBy[t.name.toLowerCase()]=t;});

  /* new tables first (parents before children where FKs say so) */
  var newTables=newM.tables.filter(function(t){return !oldBy[t.name.toLowerCase()];});
  (function orderNew(){
    var names=Object.create(null),done=[],rest=newTables.slice(),guard=0;
    newTables.forEach(function(t){names[t.name.toLowerCase()]=1;});
    while(rest.length&&guard++<100){
      var progressed=false;
      for(var i=0;i<rest.length;i++){
        var deps=rest[i].fks.map(function(f){return f.refTable.toLowerCase();})
          .filter(function(n){return names[n]&&n!==rest[i].name.toLowerCase();});
        if(deps.every(function(d){return done.some(function(x){return x.name.toLowerCase()===d;});})){
          done.push(rest[i]);rest.splice(i,1);i--;progressed=true;
        }
      }
      if(!progressed){done=done.concat(rest);break;}
    }
    newTables=done;
  })();
  newTables.forEach(function(t){
    addChange("COMPATIBLE","table "+t.name+" added ("+t.cols.length+" columns)");
    emit(createTableSQL(t),"DROP TABLE "+qq(t.name)+";");
  });

  oldM.tables.forEach(function(oldT){
    var newT=newBy[oldT.name.toLowerCase()];
    if(!newT){
      addChange("BREAKING","table "+oldT.name+" dropped — all its data and every reader of it break");
      emit("DROP TABLE "+qq(oldT.name)+";",
           "-- Recreate "+oldT.name+" (structure only — dropped data is NOT restored):\n"+createTableSQL(oldT));
      warn.push("Dropping table "+oldT.name+" destroys its data; DOWN recreates an EMPTY table.");
      return;
    }
    var t=newT.name;
    var oldCols=Object.create(null),newCols=Object.create(null);
    oldT.cols.forEach(function(c){oldCols[c.name.toLowerCase()]=c;});
    newT.cols.forEach(function(c){newCols[c.name.toLowerCase()]=c;});
    var dropped=oldT.cols.filter(function(c){return !newCols[c.name.toLowerCase()];});
    var added=newT.cols.filter(function(c){return !oldCols[c.name.toLowerCase()];});

    /* rename detection: dropped+added, same type, same position or similar name.
       Never silent: always surfaced with a confidence note. */
    function nameSim(a,b){
      a=a.toLowerCase();b=b.toLowerCase();
      if(a===b)return 1;
      var ta=a.split("_"),tb=b.split("_");
      var shared=ta.filter(function(x){return tb.indexOf(x)>=0;}).length;
      var prefix=0;while(prefix<Math.min(a.length,b.length)&&a[prefix]===b[prefix])prefix++;
      return Math.max(shared/Math.max(ta.length,tb.length),prefix/Math.max(a.length,b.length));
    }
    var renames=[];
    dropped.slice().forEach(function(d){
      var best=null,bestScore=-1;
      added.forEach(function(a){
        if(normType(d.type)!==normType(a.type))return;
        var samePos=d.pos===a.pos,sim=nameSim(d.name,a.name);
        if(!samePos&&sim<0.5)return;
        var score=(samePos?2:0)+sim+(d.notNull===a.notNull?0.5:0);
        if(score>bestScore){bestScore=score;best=a;}
      });
      if(best){
        renames.push({from:d,to:best,confidence:(d.pos===best.pos&&d.notNull===best.notNull)?"high":"medium"});
        dropped.splice(dropped.indexOf(d),1);
        added.splice(added.indexOf(best),1);
      }
    });
    renames.forEach(function(r){
      addChange("BREAKING","probable rename "+t+"."+r.from.name+" → "+r.to.name+" (same type "+normType(r.to.type)+
        (r.from.pos===r.to.pos?", same position":"")+", confidence: "+r.confidence+") — data is preserved by RENAME, but every query/view referencing "+r.from.name+" breaks until updated. Verify this is a rename, not a drop+add, before running.");
      emit(renameSQL(t,r.from.name,r.to.name),renameSQL(t,r.to.name,r.from.name));
      /* treat renamed column as the same column for further attribute diffs */
      oldCols[r.to.name.toLowerCase()]=Object.assign({},r.from,{name:r.to.name});
    });

    /* added columns */
    added.forEach(function(c){
      if(c.notNull&&c.def==null){
        addChange("BREAKING","column "+t+"."+c.name+" "+c.type+" added NOT NULL with no DEFAULT — existing rows have no value; writers that don't supply it break");
        if(dialect==="bigquery"){
          emit("-- BigQuery cannot add a REQUIRED column to an existing table. Add nullable, backfill, enforce in the load (or recreate):\n"+
               "ALTER TABLE "+qq(t)+" ADD COLUMN "+q(c.name)+" "+c.type+";\n"+
               "-- backfill: UPDATE "+q(t)+" SET "+q(c.name)+" = <value for existing rows> WHERE TRUE;",
               "ALTER TABLE "+qq(t)+" DROP COLUMN "+q(c.name)+";");
        }else{
          var nullable=Object.assign({},c,{notNull:false});
          emit("-- Backfill plan for NOT NULL column "+t+"."+c.name+" (add nullable → backfill → enforce):\n"+
               "ALTER TABLE "+qq(t)+" ADD COLUMN "+colDef(nullable)+";",
               "ALTER TABLE "+qq(t)+" DROP COLUMN "+q(c.name)+";");
          emit("UPDATE "+q(t)+" SET "+q(c.name)+" = <value for existing rows> WHERE "+q(c.name)+" IS NULL;  -- TODO: replace placeholder, run in batches on large tables",null);
          emit(setNotNullSQL(t,c,true),null);
        }
        warn.push("NOT NULL addition "+t+"."+c.name+": the placeholder backfill value must be chosen deliberately — a wrong constant silently corrupts history.");
      }else if(c.notNull){
        addChange("COMPATIBLE","column "+t+"."+c.name+" "+c.type+" added NOT NULL DEFAULT "+c.def+" — existing rows take the default");
        if(dialect==="bigquery"){
          emit("ALTER TABLE "+qq(t)+" ADD COLUMN "+q(c.name)+" "+c.type+" DEFAULT "+c.def+";  -- BigQuery adds it nullable; NOT NULL is enforced in the load, not the schema",
               "ALTER TABLE "+qq(t)+" DROP COLUMN "+q(c.name)+";");
          warn.push("BigQuery cannot add REQUIRED column "+t+"."+c.name+"; it lands nullable with the default.");
        }else emit("ALTER TABLE "+qq(t)+" ADD COLUMN "+colDef(c)+";","ALTER TABLE "+qq(t)+" DROP COLUMN "+q(c.name)+";");
      }else{
        addChange("COMPATIBLE","column "+t+"."+c.name+" "+c.type+" added (nullable)");
        emit("ALTER TABLE "+qq(t)+" ADD COLUMN "+colDef(c)+";","ALTER TABLE "+qq(t)+" DROP COLUMN "+q(c.name)+";");
      }
    });

    /* existing columns: type / nullability / default */
    newT.cols.forEach(function(c){
      var o=oldCols[c.name.toLowerCase()];
      if(!o)return;
      var cmp=compareTypes(o.type,c.type);
      if(cmp.kind!=="same"){
        var lvl=cmp.kind==="widening"?"COMPATIBLE":"BREAKING";
        addChange(lvl,"column "+t+"."+c.name+" type "+normType(o.type)+" → "+normType(c.type)+" ("+cmp.kind+": "+cmp.why+")");
        if(dialect==="bigquery"){
          emit("-- BigQuery cannot change a column type in place ("+t+"."+c.name+" "+o.type+" → "+c.type+"). Recreate path:\n"+
               "--   CREATE OR REPLACE TABLE "+q(t+"_new")+" AS SELECT * EXCEPT("+q(c.name)+"), CAST("+q(c.name)+" AS "+c.type+") AS "+q(c.name)+" FROM "+q(t)+";\n"+
               "--   then swap names in a low-traffic window and re-point consumers/grants.",
               "-- Reverse recreate: rebuild "+t+" casting "+c.name+" back to "+o.type+".");
          warn.push("BigQuery type change on "+t+"."+c.name+" = table recreate: consumers, grants and scheduled queries must be re-pointed; the copy is billed as full scan + write.");
        }else{
          emit(typeChangeSQL(t,o,c),typeChangeSQL(t,c,Object.assign({},o,{name:c.name,notNull:o.notNull})));
          if(dialect==="postgres")warn.push("Postgres type change on "+t+"."+c.name+" rewrites the table under an ACCESS EXCLUSIVE lock (some widenings like VARCHAR length increases are metadata-only); incompatible casts fail mid-rewrite — add USING <expr> if the cast is not implicit.");
          if(dialect==="snowflake"&&cmp.kind!=="widening")warn.push("Snowflake only allows widening type changes in place — "+o.type+" → "+c.type+" will be rejected; use a shadow column, backfill, swap.");
          if(dialect==="mysql")warn.push("MySQL MODIFY COLUMN on "+t+"."+c.name+" typically copies the table and blocks writes — use pt-online-schema-change/gh-ost on large tables, and note MODIFY restates nullability/default.");
          if(dialect==="sqlserver")warn.push("SQL Server ALTER COLUMN on "+t+"."+c.name+" takes a schema-modification (Sch-M) lock; shrinking size/precision can force a full data copy and dependent indexes/views must be dropped first.");
        }
      }
      if(o.notNull!==c.notNull){
        if(c.notNull){
          addChange("BREAKING","column "+t+"."+c.name+" nullability tightened (nullable → NOT NULL) — existing NULLs and writers omitting it break");
          if(dialect==="bigquery"){
            emit("-- BigQuery cannot tighten nullability in place ("+t+"."+c.name+") — recreate the table, or enforce in the load.",
                 "-- Reverse: recreate with "+c.name+" nullable.");
          }else{
            emit("UPDATE "+q(t)+" SET "+q(c.name)+" = <value replacing NULLs> WHERE "+q(c.name)+" IS NULL;  -- backfill step: TODO choose the replacement value (or delete those rows deliberately)",null);
            emit(setNotNullSQL(t,c,true),setNotNullSQL(t,Object.assign({},c,{notNull:false}),false));
          }
          if(dialect==="postgres")warn.push("SET NOT NULL on "+t+"."+c.name+" scans under lock — add CHECK ("+c.name+" IS NOT NULL) NOT VALID, validate, then SET NOT NULL to keep the lock short.");
        }else{
          addChange("COMPATIBLE","column "+t+"."+c.name+" nullability loosened (NOT NULL → nullable)");
          if(dialect==="bigquery")emit("-- BigQuery cannot loosen nullability in place ("+t+"."+c.name+") — recreate the table.","-- Reverse: recreate with "+c.name+" REQUIRED.");
          else emit(setNotNullSQL(t,c,false),setNotNullSQL(t,Object.assign({},c,{notNull:true}),true));
        }
      }
      var od=o.def==null?null:String(o.def).trim(),nd=c.def==null?null:String(c.def).trim();
      if(od!==nd){
        addChange("COMPATIBLE","column "+t+"."+c.name+" default "+(od==null?"(none)":od)+" → "+(nd==null?"(none)":nd)+" — affects future inserts only, existing rows untouched");
        emit(defaultSQL(t,c),defaultSQL(t,Object.assign({},c,{def:o.def})));
      }
    });

    /* primary key change */
    var oldPk=oldT.cols.filter(function(c){return c.pk;}).map(function(c){
      var r=renames.filter(function(x){return x.from.name.toLowerCase()===c.name.toLowerCase();})[0];
      return (r?r.to.name:c.name).toLowerCase();}).sort().join(",");
    var newPk=newT.cols.filter(function(c){return c.pk;}).map(function(c){return c.name.toLowerCase();}).sort().join(",");
    if(oldPk!==newPk){
      addChange("BREAKING","primary key of "+t+" changed ("+(oldPk||"none")+" → "+(newPk||"none")+") — upserts/merges keyed on the old PK break; duplicates or NULLs in the new key fail the migration");
      var dropPk=dialect==="mysql"?"ALTER TABLE "+qq(t)+" DROP PRIMARY KEY;"
        :dialect==="snowflake"||dialect==="bigquery"?"ALTER TABLE "+qq(t)+" DROP PRIMARY KEY;"
        :dialect==="sqlserver"?"-- SQL Server: find the PK constraint name (sys.key_constraints), then: ALTER TABLE "+q(t)+" DROP CONSTRAINT [<pk_name>];"
        :"ALTER TABLE "+qq(t)+" DROP CONSTRAINT "+q(constraintName("",t,["pkey"]).replace(/^_/,""))+";  -- adjust if the PK constraint has a custom name";
      var addPk=newPk?"ALTER TABLE "+qq(t)+" ADD PRIMARY KEY ("+newT.cols.filter(function(c){return c.pk;}).map(function(c){return q(c.name);}).join(", ")+");":null;
      var reAddPk=oldPk?"ALTER TABLE "+qq(t)+" ADD PRIMARY KEY ("+oldPk.split(",").map(q).join(", ")+");":null;
      if(oldPk)emit(dropPk,reAddPk);
      if(addPk)emit(addPk,dropPk);
      warn.push("PK change on "+t+": validate uniqueness/non-null of the new key before running; dependent FKs referencing the old PK must be dropped and recreated.");
    }

    /* unique / check / FK constraints */
    function keyOfU(u){return u.cols.map(function(s){return s.toLowerCase();}).sort().join(",");}
    function keyOfCk(ck){return ck.expr.replace(/\s+/g," ").toLowerCase();}
    function keyOfFk(f){return f.cols.join(",").toLowerCase()+"->"+f.refTable.toLowerCase()+"("+f.refCols.join(",").toLowerCase()+")|del:"+(f.onDelete||"")+"|upd:"+(f.onUpdate||"");}
    var oldU=Object.create(null),newU=Object.create(null),oldCk=Object.create(null),newCk=Object.create(null),oldFk=Object.create(null),newFk=Object.create(null);
    oldT.uniques.forEach(function(u){oldU[keyOfU(u)]=u;});newT.uniques.forEach(function(u){newU[keyOfU(u)]=u;});
    oldT.checks.forEach(function(ck){oldCk[keyOfCk(ck)]=ck;});newT.checks.forEach(function(ck){newCk[keyOfCk(ck)]=ck;});
    oldT.fks.forEach(function(f){oldFk[keyOfFk(f)]=f;});newT.fks.forEach(function(f){newFk[keyOfFk(f)]=f;});
    Object.keys(newU).forEach(function(k){if(oldU[k])return;var u=newU[k];
      if(u.cols.length===1&&newT.cols.some(function(c){return c.pk&&c.name.toLowerCase()===u.cols[0].toLowerCase();}))return;
      addChange("CAUTION","unique constraint added on "+t+"("+u.cols.join(", ")+") — fails if duplicates exist; writers inserting duplicates now break");
      var nm=u.name||constraintName("uq",t,u.cols);
      emit(dialect==="bigquery"?"-- BigQuery does not enforce UNIQUE — enforce "+t+"("+u.cols.join(", ")+") in the load / with a scheduled validation query."
           :"ALTER TABLE "+qq(t)+" ADD CONSTRAINT "+q(nm)+" UNIQUE ("+u.cols.map(q).join(", ")+");",
           dialect==="mysql"?"ALTER TABLE "+qq(t)+" DROP INDEX "+q(nm)+";":"ALTER TABLE "+qq(t)+" DROP CONSTRAINT "+q(nm)+";");
    });
    Object.keys(oldU).forEach(function(k){if(newU[k])return;var u=oldU[k];
      addChange("CAUTION","unique constraint dropped on "+t+"("+u.cols.join(", ")+") — duplicates become possible; anything assuming uniqueness must be re-checked");
      var nm=u.name||constraintName("uq",t,u.cols);
      emit(dialect==="bigquery"?"-- BigQuery UNIQUE was never enforced; nothing to drop for "+t+"("+u.cols.join(", ")+")."
           :dialect==="mysql"?"ALTER TABLE "+qq(t)+" DROP INDEX "+q(nm)+";  -- adjust name if it differs"
           :"ALTER TABLE "+qq(t)+" DROP CONSTRAINT "+q(nm)+";  -- adjust name if it differs",
           "ALTER TABLE "+qq(t)+" ADD CONSTRAINT "+q(nm)+" UNIQUE ("+u.cols.map(q).join(", ")+");");
    });
    Object.keys(newCk).forEach(function(k){if(oldCk[k])return;var ck=newCk[k];
      addChange("CAUTION","CHECK constraint added on "+t+": ("+ck.expr+") — existing rows violating it fail validation; writers producing them now break");
      var nm=ck.name||(constraintName("ck",t,null)+"_"+Math.abs(k.split("").reduce(function(a,ch){return a*31+ch.charCodeAt(0)|0;},7)%100000));
      emit(dialect==="bigquery"?"-- BigQuery does not support CHECK constraints — enforce ("+ck.expr+") on "+t+" in the load."
           :"ALTER TABLE "+qq(t)+" ADD CONSTRAINT "+q(nm)+" CHECK ("+ck.expr+");",
           "ALTER TABLE "+qq(t)+" DROP CONSTRAINT "+q(nm)+";");
    });
    Object.keys(oldCk).forEach(function(k){if(newCk[k])return;var ck=oldCk[k];
      addChange("CAUTION","CHECK constraint dropped on "+t+": ("+ck.expr+") — previously-rejected values become storable");
      var nm=ck.name||constraintName("ck",t,["check"]);
      emit(dialect==="bigquery"?"-- BigQuery CHECK was never enforced; nothing to drop on "+t+"."
           :"ALTER TABLE "+qq(t)+" DROP CONSTRAINT "+q(nm)+";  -- adjust name if it differs",
           "ALTER TABLE "+qq(t)+" ADD CONSTRAINT "+q(nm)+" CHECK ("+ck.expr+");");
    });
    Object.keys(newFk).forEach(function(k){if(oldFk[k])return;var f=newFk[k];
      addChange("CAUTION","foreign key added: "+t+"("+f.cols.join(", ")+") → "+f.refTable+"("+f.refCols.join(", ")+") — orphan rows fail validation; load order now matters");
      var nm=f.name||constraintName("fk",t,f.cols);
      emit(dialect==="bigquery"?"ALTER TABLE "+qq(t)+" ADD CONSTRAINT "+q(nm)+" FOREIGN KEY ("+f.cols.map(q).join(", ")+") REFERENCES "+qq(f.refTable)+" ("+f.refCols.map(q).join(", ")+") NOT ENFORCED;"
           :"ALTER TABLE "+qq(t)+" ADD CONSTRAINT "+q(nm)+" FOREIGN KEY ("+f.cols.map(q).join(", ")+") REFERENCES "+qq(f.refTable)+" ("+f.refCols.map(q).join(", ")+");",
           dialect==="mysql"?"ALTER TABLE "+qq(t)+" DROP FOREIGN KEY "+q(nm)+";":"ALTER TABLE "+qq(t)+" DROP CONSTRAINT "+q(nm)+";");
    });
    Object.keys(oldFk).forEach(function(k){if(newFk[k])return;var f=oldFk[k];
      addChange("CAUTION","foreign key dropped: "+t+"("+f.cols.join(", ")+") → "+f.refTable+"("+f.refCols.join(", ")+") — orphans become possible");
      var nm=f.name||constraintName("fk",t,f.cols);
      emit(dialect==="mysql"?"ALTER TABLE "+qq(t)+" DROP FOREIGN KEY "+q(nm)+";  -- adjust name if it differs"
           :"ALTER TABLE "+qq(t)+" DROP CONSTRAINT "+q(nm)+";  -- adjust name if it differs",
           "ALTER TABLE "+qq(t)+" ADD CONSTRAINT "+q(nm)+" FOREIGN KEY ("+f.cols.map(q).join(", ")+") REFERENCES "+qq(f.refTable)+" ("+f.refCols.map(q).join(", ")+");");
    });

    /* dropped columns last */
    dropped.forEach(function(c){
      addChange("BREAKING","column "+t+"."+c.name+" "+normType(c.type)+" dropped — its data is destroyed and every reader of it breaks");
      emit("ALTER TABLE "+qq(t)+" DROP COLUMN "+q(c.name)+";",
           "ALTER TABLE "+qq(t)+" ADD COLUMN "+colDef(Object.assign({},c,{notNull:false}))+";  -- structure restored; dropped data is NOT");
      warn.push("Dropping "+t+"."+c.name+" is irreversible for its data — export it first if anything downstream might still read it; consider a deprecation window (stop writing, then drop).");
    });
  });

  /* indexes */
  function idxKey(ix){return ix.table.toLowerCase()+"|"+ix.cols.map(function(s){return s.toLowerCase();}).join(",")+"|"+(ix.unique?"u":"");}
  var oldIx=Object.create(null),newIx=Object.create(null);
  oldM.indexes.forEach(function(ix){oldIx[idxKey(ix)]=ix;});
  newM.indexes.forEach(function(ix){newIx[idxKey(ix)]=ix;});
  Object.keys(newIx).forEach(function(k){if(oldIx[k])return;var ix=newIx[k];
    if(!oldBy[ix.table.toLowerCase()]){
      addChange(ix.unique?"CAUTION":"COMPATIBLE",(ix.unique?"unique ":"")+"index "+ix.name+" added on "+ix.table+"("+ix.cols.join(", ")+") with its new table");
      emit(dialect==="bigquery"?"-- BigQuery has no secondary indexes; consider clustering "+ix.table+" on ("+ix.cols.join(", ")+") instead."
           :"CREATE "+(ix.unique?"UNIQUE ":"")+"INDEX "+q(ix.name)+" ON "+qq(ix.table)+" ("+ix.cols.map(q).join(", ")+");",
           dialect==="mysql"||dialect==="sqlserver"?"DROP INDEX "+q(ix.name)+" ON "+qq(ix.table)+";":"DROP INDEX "+q(ix.name)+";");
      return;
    }
    addChange(ix.unique?"CAUTION":"COMPATIBLE",(ix.unique?"unique ":"")+"index "+ix.name+" added on "+ix.table+"("+ix.cols.join(", ")+")"+(ix.unique?" — fails if duplicates exist":""));
    emit(dialect==="bigquery"?"-- BigQuery has no secondary indexes; consider clustering "+ix.table+" on ("+ix.cols.join(", ")+") instead."
         :"CREATE "+(ix.unique?"UNIQUE ":"")+"INDEX "+q(ix.name)+" ON "+qq(ix.table)+" ("+ix.cols.map(q).join(", ")+");"+(dialect==="postgres"?"  -- use CREATE INDEX CONCURRENTLY in production to avoid write locks":""),
         dialect==="mysql"?"DROP INDEX "+q(ix.name)+" ON "+qq(ix.table)+";"
         :dialect==="sqlserver"?"DROP INDEX "+q(ix.name)+" ON "+qq(ix.table)+";"
         :"DROP INDEX "+q(ix.name)+";");
  });
  Object.keys(oldIx).forEach(function(k){if(newIx[k])return;var ix=oldIx[k];
    if(!newBy[ix.table.toLowerCase()])return; /* dropped with its table */
    addChange("CAUTION","index "+ix.name+" dropped from "+ix.table+"("+ix.cols.join(", ")+") — queries relying on it get slower"+(ix.unique?"; uniqueness it enforced is gone":""));
    emit(dialect==="bigquery"?"-- BigQuery has no secondary index "+ix.name+" to drop."
         :dialect==="mysql"||dialect==="sqlserver"?"DROP INDEX "+q(ix.name)+" ON "+qq(ix.table)+";"
         :"DROP INDEX "+q(ix.name)+";",
         "CREATE "+(ix.unique?"UNIQUE ":"")+"INDEX "+q(ix.name)+" ON "+qq(ix.table)+" ("+ix.cols.map(q).join(", ")+");");
  });

  var nBreak=changes.filter(function(c){return c.level==="BREAKING";}).length;
  var nCompat=changes.filter(function(c){return c.level==="COMPATIBLE";}).length;
  var nCaution=changes.filter(function(c){return c.level==="CAUTION";}).length;
  var verdict=nBreak>0?"BREAKING":"SAFE";
  var out=[];
  out.push("VERDICT: "+verdict+" — "+nBreak+" breaking, "+nCaution+" caution, "+nCompat+" compatible change(s) · dialect: "+dialect);
  if(!changes.length){
    out.push("","Schemas are structurally identical — same tables, columns, types, nullability, defaults, keys, constraints and indexes. No migration needed.");
    return out.join("\n");
  }
  out.push("","CHANGES (classified):");
  changes.forEach(function(c){out.push("  ["+c.level+"] "+c.text);});
  out.push("","-- ═══ MIGRATION UP ("+dialect+") ═══","");
  out=out.concat(up.length?up:["-- (nothing to run)"]);
  out.push("","-- ═══ MIGRATION DOWN (run in this order to reverse UP) ═══","");
  out=out.concat(down.length?down:["-- (nothing to reverse)"]);
  if(warn.length){out.push("","-- ═══ ⚠ LOCK & SAFETY WARNINGS ═══");warn.forEach(function(w){out.push("-- • "+w);});}
  out.push("","-- Review notes: run UP in a transaction where the dialect allows DDL transactions",
           "-- (Postgres yes, MySQL/BigQuery effectively no), and rehearse DOWN before you need it —",
           "-- a down migration that has never run is a hope, not a plan. DOWN restores structure,",
           "-- never dropped data.");
  return out.join("\n");
 }});
