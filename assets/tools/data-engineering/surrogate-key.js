/* Stackpile tool: surrogate-key (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("surrogate-key",{id:"surrogate-key",cat:"Data Engineering",name:"Surrogate Key SQL Generator",desc:"Generate surrogate keys for a dimensional model — deterministic hash-key SQL (SHA-256 / MD5) from business keys for Snowflake, BigQuery, Spark SQL and Postgres, plus the unknown-member row every dimension needs.",
 sample:"snowflake | customer_id, region_code",
 run:function(inp){
  /* Syntax: dialect | col[:type], col[:type] | option=value | option=value …
       dialect: snowflake | bigquery | spark (databricks) | postgres (postgresql) | duckdb
       hash=sha256|md5            (default sha256; style=dbt_utils forces md5)
       nulls=distinct|coalesce    (default distinct: NULL and '' hash differently;
                                   coalesce is the legacy behaviour where they hash alike)
       style=length-prefix|dbt_utils
                                  (default length-prefix; dbt_utils replicates
                                   dbt_utils.generate_surrogate_key exactly)
       dim=name                   (also emit dim_<name> DDL + unknown-member insert)
     Types are optional: varchar(n), text, string, int, bigint, smallint, decimal(p,s),
     boolean, date, timestamp, timestamptz. Typed date/boolean/decimal columns are
     formatted canonically before hashing; double/float columns are refused. */
  var sections=String(inp||"").split("|").map(function(x){return x.trim();});
  if(/create\s+table/i.test(String(inp||"")))
    throw new Error("That is CREATE TABLE DDL — list just the natural-key columns instead: snowflake | customer_id:int, region_code");
  if(sections.length<2||!sections[0]||!sections[1])
    throw new Error("Use: dialect (snowflake / bigquery / spark / postgres / duckdb) | business key columns (comma list) | option=value … — working example: snowflake | customer_id:int, region_code");
  var dialect=sections[0].toLowerCase();
  if(dialect==="postgresql")dialect="postgres";
  if(dialect==="databricks")dialect="spark";
  if(["snowflake","bigquery","spark","postgres","duckdb"].indexOf(dialect)<0)
    throw new Error("Dialect must be snowflake, bigquery, spark, postgres or duckdb — got '"+sections[0]+"'.");

  var RESERVED={select:1,from:1,where:1,table:1,user:1,order:1,group:1,join:1,on:1,as:1,and:1,or:1,not:1,null:1,primary:1,key:1,create:1,insert:1,into:1,values:1,case:1,when:1,then:1,else:1,end:1,union:1,all:1,distinct:1,surrogate_key:1};
  function ident(s,what){
    if(!/^[A-Za-z_][A-Za-z0-9_]*$/.test(s||""))
      throw new Error(what+" '"+s+"' is not a plain identifier (letters, digits, underscore; must not start with a digit). Nothing is interpolated into SQL unchecked.");
    if(dialect==="postgres"&&s.length>63)
      throw new Error(what+" '"+s+"' is "+s.length+" characters — over PostgreSQL's 63-character identifier limit, where it would be truncated and could collide.");
    return s;
  }
  function splitTop(text){
    var parts=[],depth=0,cur="";
    for(var i=0;i<text.length;i++){var ch=text[i];
      if(ch==="(")depth++;else if(ch===")")depth--;
      if(depth<0)throw new Error("Unbalanced parentheses in: '"+text+"'");
      if(ch===","&&depth===0){parts.push(cur);cur="";}else cur+=ch;}
    if(depth!==0)throw new Error("Unbalanced parentheses in: '"+text+"'");
    parts.push(cur);
    return parts.map(function(x){return x.trim();}).filter(Boolean);
  }
  function parseType(raw,colName){
    if(!raw)return{base:"string",typed:false};
    var m=/^([a-z]+)(?:\((\d+)(?:\s*,\s*(\d+))?\))?$/.exec(raw.toLowerCase().replace(/\s+/g,""));
    if(!m)throw new Error("Type '"+raw+"' for column "+colName+" is not understood — use varchar(n), text, string, int, bigint, smallint, decimal(p,s), boolean, date, timestamp or timestamptz.");
    var base=m[1],a=m[2]?parseInt(m[2],10):null,b=m[3]?parseInt(m[3],10):null;
    if(base==="integer")base="int"; if(base==="numeric")base="decimal"; if(base==="bool")base="boolean";
    if(base==="double"||base==="float")
      throw new Error("Column "+colName+" is "+base+": floats have no stable text form (1.0 vs 1, exponent notation, engine rounding), so hashing one is silently wrong. Cast it to decimal(p,s) in staging and declare that type here.");
    if(base==="timestamp_tz")base="timestamptz";
    if(base==="timestamp_ntz"||base==="datetime")base="timestamp";
    var known=["varchar","text","string","int","bigint","smallint","decimal","boolean","date","timestamp","timestamptz"];
    if(known.indexOf(base)<0)throw new Error("Type '"+raw+"' for column "+colName+" is not supported — use varchar(n), text, string, int, bigint, smallint, decimal(p,s), boolean, date, timestamp or timestamptz.");
    if(base==="varchar"){
      if(b!==null)throw new Error("varchar for column "+colName+" takes one length, e.g. varchar(20).");
      if(a!==null&&(a<1||a>65535))throw new Error("varchar("+a+") for column "+colName+" is outside the portable range 1..65535.");
      return{base:base,n:a,typed:true};
    }
    if(base==="decimal"){
      if(a===null||b===null)
        throw new Error("Column "+colName+": declare decimal(p,s) with explicit precision and scale — a bare decimal would guess the scale and could round the key.");
      if(a<1||a>38||b<0||b>a)throw new Error("decimal("+a+","+b+") for column "+colName+" is invalid — precision 1..38 and scale 0..precision.");
      if(dialect==="bigquery"&&b>9)throw new Error("decimal("+a+","+b+") for column "+colName+": BigQuery NUMERIC scale is at most 9.");
      return{base:base,p:a,s:b,typed:true};
    }
    if(a!==null)throw new Error("Type '"+raw+"' for column "+colName+" takes no (n) parameter here.");
    return{base:base,typed:true};
  }
  var seen=Object.create(null),cols=splitTop(sections[1]).map(function(raw){
    var bits=raw.split(":");
    if(bits.length>2)throw new Error("Column '"+raw+"': use name or name:type.");
    var name=ident(bits[0].trim(),"Column");
    if(Object.prototype.hasOwnProperty.call(RESERVED,name.toLowerCase()))
      throw new Error("Column '"+name+"' is a reserved word or the generated surrogate_key column — rename it.");
    if(seen[name.toLowerCase()])throw new Error("Duplicate column '"+name+"' — a business key lists each column once.");
    seen[name.toLowerCase()]=1;
    var t=parseType(bits[1]?bits[1].trim():"",name);t.name=name;return t;
  });
  if(!cols.length)throw new Error("List at least one business key column.");

  var opts={},optSeen={};
  sections.slice(2).forEach(function(sec){
    if(!sec)throw new Error("Empty option section after '|' — remove the stray '|' or write option=value.");
    sec.split(/[\s,]+/).filter(Boolean).forEach(function(pair){
      var m=/^([A-Za-z_]+)=(.+)$/.exec(pair);
      if(!m)throw new Error("Option section '"+sec+"' is not understood — options look like hash=md5, nulls=distinct, style=dbt_utils, dim=customer. Extra sections are never ignored.");
      var key=m[1].toLowerCase(),val=m[2].toLowerCase();
      if(["hash","nulls","style","dim"].indexOf(key)<0)
        throw new Error("Unknown option '"+key+"' — use hash, nulls, style or dim.");
      if(optSeen[key])throw new Error("Option '"+key+"' is set twice — keep one value.");
      optSeen[key]=1;opts[key]=val;
    });
  });
  var style=(opts.style||"length-prefix").replace(/_/g,"-");
  if(style==="dbt-utils")style="dbt_utils";
  if(style!=="length-prefix"&&style!=="dbt_utils")
    throw new Error("style must be length-prefix or dbt_utils — got '"+opts.style+"'.");
  var nulls=opts.nulls||"distinct";
  if(nulls!=="distinct"&&nulls!=="coalesce")
    throw new Error("nulls must be distinct or coalesce — got '"+opts.nulls+"'.");
  var hashFn=opts.hash||(style==="dbt_utils"?"md5":"sha256");
  if(hashFn!=="sha256"&&hashFn!=="md5")
    throw new Error("hash must be sha256 or md5 — got '"+opts.hash+"'.");
  if(style==="dbt_utils"&&hashFn!=="md5")
    throw new Error("style=dbt_utils with hash="+hashFn+" cannot be dbt_utils-compatible: generate_surrogate_key hashes with dbt.hash, which is MD5 on every adapter here. Drop hash=, or use style=length-prefix for SHA-256.");
  if(style==="dbt_utils"&&cols.some(function(c){return c.typed;}))
    throw new Error("style=dbt_utils takes untyped columns only: the macro casts each column straight to string, so typed canonical formatting would no longer match dbt_utils output. Format the columns in staging, or use style=length-prefix.");
  var dimName=null;
  if(opts.dim!==undefined){
    dimName=ident(opts.dim,"Dimension name").toLowerCase();
    if(dimName.indexOf("dim_")===0)dimName=dimName.slice(4);
    if(!dimName)throw new Error("dim= needs a name, e.g. dim=customer.");
  }

  var STR=dialect==="bigquery"||dialect==="spark"?"STRING":dialect==="postgres"?"TEXT":"VARCHAR";
  function sqlType(c){
    switch(c.base){
      case "varchar": return dialect==="bigquery"?(c.n?"STRING("+c.n+")":"STRING"):dialect==="spark"?(c.n?"VARCHAR("+c.n+")":"STRING"):dialect==="postgres"?(c.n?"VARCHAR("+c.n+")":"TEXT"):(c.n?"VARCHAR("+c.n+")":"VARCHAR");
      case "text": case "string": return STR;
      case "int": return dialect==="bigquery"?"INT64":dialect==="spark"?"INT":"INTEGER";
      case "bigint": return dialect==="bigquery"?"INT64":"BIGINT";
      case "smallint": return dialect==="bigquery"?"INT64":"SMALLINT";
      case "decimal": return (dialect==="snowflake"?"NUMBER":dialect==="spark"?"DECIMAL":"NUMERIC")+"("+c.p+","+c.s+")";
      case "boolean": return "BOOLEAN";
      case "date": return "DATE";
      case "timestamp": return dialect==="snowflake"?"TIMESTAMP_NTZ":"TIMESTAMP";
      case "timestamptz": return dialect==="snowflake"?"TIMESTAMP_TZ":dialect==="postgres"?"TIMESTAMPTZ":"TIMESTAMP";
    }
  }
  /* Canonical text form per declared type, so the same value hashes the same way
     instead of inheriting each engine's cast quirks. NULL stays NULL throughout. */
  function canonical(c){
    var n=c.name;
    switch(c.base){
      case "date":
        if(dialect==="bigquery")return "format_date('%Y-%m-%d', "+n+")";
        if(dialect==="spark")return "date_format("+n+", 'yyyy-MM-dd')";
        if(dialect==="duckdb")return "strftime("+n+", '%Y-%m-%d')";
        return "to_char("+n+", 'YYYY-MM-DD')";
      case "timestamp": case "timestamptz":
        if(dialect==="bigquery")return "format_timestamp('%Y-%m-%d %H:%M:%S.%f', "+n+")";
        if(dialect==="spark")return "date_format("+n+", 'yyyy-MM-dd HH:mm:ss.SSSSSS')";
        if(dialect==="duckdb")return "strftime("+n+", '%Y-%m-%d %H:%M:%S.%f')";
        if(dialect==="postgres")return "to_char("+n+", 'YYYY-MM-DD HH24:MI:SS.US')";
        return "to_char("+n+", 'YYYY-MM-DD HH24:MI:SS.FF6')";
      case "boolean":
        return "case when "+n+" then 'true' when not "+n+" then 'false' end";
      case "decimal":
        return "cast(cast("+n+" as "+sqlType(c)+") as "+STR+")";
      default:
        return "cast("+n+" as "+STR+")";
    }
  }
  function hashWrap(joined){
    if(dialect==="snowflake"||dialect==="spark")return hashFn==="md5"?"md5("+joined+")":"sha2("+joined+", 256)";
    if(dialect==="postgres")return hashFn==="md5"?"md5("+joined+")":"encode(sha256(convert_to("+joined+", 'UTF8')), 'hex')";
    if(dialect==="duckdb")return hashFn==="md5"?"md5("+joined+")":"sha256("+joined+")";
    return hashFn==="md5"?"to_hex(md5("+joined+"))":"to_hex(sha256("+joined+"))";
  }

  var expr;
  if(style==="dbt_utils"){
    /* dbt_utils.generate_surrogate_key: coalesce(cast(col as <string type>), marker)
       joined with '-', then dbt.hash = md5(cast(joined as <string type>)), wrapped in
       to_hex(...) on BigQuery. Marker is '_dbt_utils_surrogate_key_null_' unless the
       project var surrogate_key_treat_nulls_as_empty_strings is true (nulls=coalesce). */
    var marker=nulls==="coalesce"?"":"_dbt_utils_surrogate_key_null_";
    var fields=cols.map(function(c){
      return "coalesce(cast("+c.name+" as "+STR+"), '"+marker+"')";});
    var joined=fields.join(" || '-' || ");
    expr=dialect==="bigquery"?"to_hex(md5(cast("+joined+" as "+STR+")))":"md5(cast("+joined+" as "+STR+"))";
  }else{
    var segments=cols.map(function(c){
      var v=canonical(c);
      if(nulls==="distinct")
        return "case when "+c.name+" is null then '-1:' else concat(cast(length("+v+") as "+STR+"), ':', "+v+") end";
      var cv="coalesce("+v+", '')";
      return "concat(cast(length("+cv+") as "+STR+"), ':', "+cv+")";
    });
    expr=hashWrap("concat("+segments.join(", '|', ")+")");
  }

  function unknownLiteral(c){
    if(c.base==="int"||c.base==="bigint"||c.base==="smallint"||c.base==="decimal")return "-1";
    if(c.base==="boolean")return "false";
    if(c.base==="date")return "DATE '1900-01-01'";
    if(c.base==="timestamp"||c.base==="timestamptz")return "TIMESTAMP '1900-01-01 00:00:00'";
    return "'Unknown'";
  }

  var out=[];
  out.push("-- Surrogate key for business key ("+cols.map(function(c){return c.name;}).join(", ")+") on "+dialect);
  out.push("-- Config: dialect="+dialect+" hash="+hashFn+" nulls="+nulls+" style="+style+(dimName?" dim="+dimName:""));
  out.push("-- Syntax: dialect | col[:type], … | hash=sha256|md5 | nulls=distinct|coalesce | style=length-prefix|dbt_utils | dim=name");
  out.push("-- Deterministic: the same business key always hashes to the same surrogate,");
  out.push("-- so facts and dimensions agree without a lookup table.");
  out.push("");
  out.push(expr+" as surrogate_key");
  out.push("");
  if(style==="dbt_utils"){
    out.push("-- dbt_utils-compatible: this is exactly what");
    out.push("--   {{ dbt_utils.generate_surrogate_key(["+cols.map(function(c){return "'"+c.name+"'";}).join(", ")+"]) }}");
    out.push("-- compiles to on "+dialect+" (adapter hash: MD5"+(dialect==="bigquery"?" via to_hex(md5(...))":"")+
      "; null marker: "+(nulls==="coalesce"?"'' — requires var surrogate_key_treat_nulls_as_empty_strings=true":"'_dbt_utils_surrogate_key_null_'")+").");
    out.push("-- Compatibility costs: the '-' join is NOT injective — ('a-b','c') and ('a','b-c')");
    out.push("-- hash alike"+(nulls==="distinct"?", and a literal '_dbt_utils_surrogate_key_null_' value collides with NULL":"")+".");
    out.push("-- Use style=length-prefix when you do not need to match existing dbt_utils keys.");
  }else{
    out.push("-- Each segment is length-prefixed (len:value), which is injective before hashing:");
    out.push("-- ('a|b','c') -> '3:a|b|1:c' vs ('a','b|c') -> '1:a|3:b|c', so delimiter tricks");
    out.push("-- cannot collide. The only remaining collisions are the hash function's own"+
      (hashFn==="md5"?" — MD5's birthday bound is ~2^64 rows; prefer hash=sha256 for new keys.":"."));
    if(nulls==="distinct")
      out.push("-- NULL is the segment '-1:' and '' is '0:', so NULL and empty string are different keys.");
    else
      out.push("-- nulls=coalesce (legacy): NULL and '' both become the segment '0:' and hash alike.");
  }
  var typed=cols.filter(function(c){return c.typed;});
  if(typed.length&&style!=="dbt_utils"){
    out.push("-- Typed columns are formatted canonically before hashing ("+
      typed.map(function(c){return c.name+":"+c.base;}).join(", ")+").");
    if(cols.some(function(c){return c.base==="timestamp"||c.base==="timestamptz";}))
      out.push("-- Timestamps: formatting does not convert timezones — normalize to UTC in staging first, or the same instant hashes differently per session.");
    if(cols.some(function(c){return c.base==="int"||c.base==="bigint"||c.base==="smallint";}))
      out.push("-- Integer keys lose leading zeros ('0042' = 42); declare varchar if the zeros are part of the code.");
  }
  if(!typed.length&&style!=="dbt_utils")
    out.push("-- Untyped columns are cast to string as-is: declare types (col:date, col:decimal(18,2)) for canonical formatting, and never hash floats or raw timestamps.");
  out.push("-- Keys are not portable across dialects unless every column's text form matches;");
  out.push("-- pick one dialect's expression as the contract and generate keys in one place.");
  out.push("");
  if(dimName){
    var table="dim_"+dimName;
    out.push("-- Dimension DDL + unknown member (facts that arrive before their dimension row");
    out.push("-- land on '-1', a sentinel that is deliberately not hash-shaped):");
    out.push("CREATE TABLE "+table+" (");
    var lines=["  surrogate_key "+STR+" NOT NULL"];
    cols.forEach(function(c){lines.push("  "+c.name+" "+sqlType(c));});
    lines.push("  PRIMARY KEY (surrogate_key)"+(dialect==="bigquery"?" NOT ENFORCED":""));
    out.push(lines.join(",\n"));
    out.push(dialect==="spark"?") USING DELTA;":");");
    out.push("INSERT INTO "+table+" (surrogate_key, "+cols.map(function(c){return c.name;}).join(", ")+")");
    out.push("SELECT '-1', "+cols.map(unknownLiteral).join(", "));
    out.push("WHERE NOT EXISTS (SELECT 1 FROM "+table+" WHERE surrogate_key = '-1');");
  }else{
    out.push("-- The unknown member: facts that arrive before their dimension row land here, never NULL.");
    out.push("-- '-1' is a sentinel, deliberately not hash-shaped, so it can never collide with a real key.");
    out.push("-- Add dim=<name> to the input to emit the dimension DDL and this insert for real:");
    out.push("-- insert into dim_<name> (surrogate_key, "+cols.map(function(c){return c.name;}).join(", ")+", ...)");
    out.push("-- values ('-1', "+cols.map(unknownLiteral).join(", ")+", ...);");
  }
  return out.join("\n");
 }});
