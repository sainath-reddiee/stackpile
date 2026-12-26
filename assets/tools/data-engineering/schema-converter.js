/* Stackpile tool: schema-converter (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("schema-converter",{id:"schema-converter",cat:"Data Engineering",name:"Schema Converter (JSON → DDL, Avro, Glue, JSON Schema)",desc:"Paste a JSON sample (one object, or an array of objects to merge) and get the schema in the target you actually need: Postgres, Snowflake, BigQuery or SQL Server DDL, Avro, JSON Schema, or an AWS Glue table. Types merged across samples, with the money-as-float and null warnings a hand conversion misses.",
 sample:'[{"order_id": 1024, "customer": "Asha Rao", "total": 499.5, "paid": true, "placed_on": "2026-12-01", "tags": ["priority", "gift"], "address": {"city": "Hyderabad", "pin": "500081"}}, {"order_id": 1025, "customer": "Ravi", "total": 120.0, "paid": false, "placed_on": "2026-12-02", "tags": [], "address": {"city": "Pune", "pin": "411001"}, "coupon": "DIWALI10"}]',
 extras:'<div class="row"><div><label class="f" for="scTarget">Target</label><select id="scTarget"><option value="postgres">PostgreSQL DDL</option><option value="snowflake">Snowflake DDL</option><option value="bigquery">BigQuery DDL</option><option value="sqlserver">SQL Server DDL</option><option value="mysql">MySQL DDL</option><option value="duckdb">DuckDB DDL</option><option value="protobuf">Protobuf (.proto)</option><option value="avro">Avro schema (.avsc)</option><option value="jsonschema">JSON Schema</option><option value="glue">AWS Glue table (JSON)</option></select></div><div><label class="f" for="scTable">Table / record name</label><input type="text" id="scTable" value="my_table"></div><div><label class="f" for="scNested">Nested objects</label><select id="scNested"><option value="native" selected>Native typed (STRUCT / OBJECT / message)</option><option value="flatten">Flatten to path columns (address_city)</option><option value="json">JSON / variant column</option></select></div></div>',
 run:function(inp){
  var data;try{data=JSON.parse(inp);}catch(e){
    var ls=String(inp||"").trim().split(/\r?\n/).map(function(x){return x.trim();}).filter(Boolean);
    if(ls.length>1){data=ls.map(function(l,i){try{return JSON.parse(l);}catch(e2){
      throw new Error("Line "+(i+1)+" is not valid JSON ("+e2.message+") — paste one JSON object, an array of objects, or NDJSON (one object per line), e.g. {\"order_id\":1}\n{\"order_id\":2}.");}});}
    else throw new Error("Input must be valid JSON: "+e.message+" — paste one JSON object, an array of objects, or NDJSON (one object per line).");}
  var samples=Array.isArray(data)?data:[data];
  if(!samples.length||samples.some(function(s){return !s||typeof s!=="object"||Array.isArray(s);}))
    throw new Error("Paste a JSON object, or an array of JSON objects (every sample must be an object — primitives/arrays have no columns).");
  function elVal(id){try{var e=(typeof $==="function")?$(id):null;return e?String(e.value==null?"":e.value).trim():"";}catch(err){return "";}}
  var target=(elVal("scTarget")||"postgres").toLowerCase(),tname=elVal("scTable")||"my_table";
  var nested=(elVal("scNested")||"native").toLowerCase();
  var TARGETS=["postgres","snowflake","bigquery","sqlserver","mysql","duckdb","protobuf","avro","jsonschema","glue"];
  if(TARGETS.indexOf(target)<0)throw new Error("Unknown target '"+target+"' — choose "+TARGETS.join(", ")+".");
  if(["native","flatten","json"].indexOf(nested)<0)throw new Error("Unknown nested strategy '"+nested+"' — choose native, flatten or json.");
  var warnings=[];function warn(w){if(warnings.indexOf(w)<0)warnings.push(w);}
  var bw=typeof bigIntWarn==="function"?bigIntWarn(inp):"";if(bw)warn(bw);
  var RESERVED={select:1,from:1,where:1,table:1,order:1,group:1,user:1,check:1,primary:1,key:1,index:1,values:1,column:1,left:1,right:1,join:1,on:1,as:1,by:1,limit:1,offset:1,union:1,all:1,distinct:1,having:1,window:1,partition:1,over:1,case:1,when:1,then:1,else:1,end:1,and:1,or:1,not:1,null:1,true:1,false:1,default:1,unique:1,references:1,foreign:1,current_date:1,current_timestamp:1,session_user:1,current_user:1,value:1,level:1,role:1,session:1,authorization:1,current_role:1,current_user:1,current_schema:1,current_catalog:1,system_user:1,descriptor:1,localtime:1,localtimestamp:1,symmetric:1,trailing:1,leading:1,both:1,collate:1,returning:1,fetch:1,for:1,grant:1,into:1,create:1,drop:1,insert:1,update:1,delete:1,alter:1,constraint:1};
  function qi(name,dialect){
    name=String(name);
    if(/^[a-z_][a-z0-9_]*$/.test(name)&&!Object.prototype.hasOwnProperty.call(RESERVED,name))return name;
    if(dialect==="bigquery")return "`"+name.replace(/\\/g,"\\\\").replace(/`/g,"\\`")+"`";
    if(dialect==="mysql")return "`"+name.replace(/`/g,"``")+"`";
    if(dialect==="sqlserver")return "["+name.replace(/\]/g,"]]")+"]";
    return '"'+name.replace(/"/g,'""')+'"';
  }
  function qTable(dialect){
    if(/^[A-Za-z_][\w]*(\.[A-Za-z_][\w]*){0,2}$/.test(tname))return tname.split(".").map(function(p){return qi(p,dialect);}).join(".");
    return qi(tname,dialect);
  }
  function validDate(y,m,d){if(m<1||m>12||d<1||d>31)return false;var dt=new Date(Date.UTC(y,m-1,d));return dt.getUTCFullYear()===y&&dt.getUTCMonth()===m-1&&dt.getUTCDate()===d;}
  function kindOf(v){
    if(v===null)return "null";if(Array.isArray(v))return "array";
    var t=typeof v;
    if(t==="number")return Number.isInteger(v)?"int":"float";
    if(t==="boolean")return "bool";
    if(t==="string"){
      var dm=v.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if(dm)return validDate(+dm[1],+dm[2],+dm[3])?"date":"string";
      var tm=v.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?$/);
      if(tm)return (validDate(+tm[1],+tm[2],+tm[3])&&+tm[4]<=23&&+tm[5]<=59&&(+tm[6]||0)<=59&&(!tm[7]||tm[7]==="Z"||(+tm[7].slice(1,3)<=14&&+tm[7].slice(-2)<=59)))?(tm[7]?"timestamptz":"timestamp"):"string";
      var tt=v.match(/^(\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?$/);
      if(tt)return (+tt[1]<=23&&+tt[2]<=59&&(+tt[3]||0)<=59)?"time":"string";
      if(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v))return "uuid";
      return "string";
    }
    return "object";
  }
  var MONEY=/price|amount|total|cost|balance|fee|revenue|subtotal|discount|salary|wage/i;
  function decStats(vals){
    var scale=0,intDigits=1;
    vals.forEach(function(v){if(typeof v!=="number"||!isFinite(v))return;
      var s=String(Math.abs(v));
      if(/[eE]/.test(s)){var ep=s.split(/[eE]/),exp=parseInt(ep[1],10),mant=ep[0].split(".");
        scale=Math.max(scale,Math.max(0,(mant[1]||"").replace(/0+$/,"").length-exp));
        intDigits=Math.max(intDigits,Math.max(1,(mant[0]==="0"?0:mant[0].length)+exp));return;}
      var p=s.split(".");intDigits=Math.max(intDigits,p[0].replace(/^0+(?=\d)/,"").length);
      if(p[1])scale=Math.max(scale,p[1].replace(/0+$/,"").length);
    });
    return {scale:scale,intDigits:intDigits};
  }
  /* Infer one node from every observed value. present/total drive
     optional (key absent) vs nullable (explicit null) — they differ. */
  function infer(values,present,total,path,name){
    var nonNull=values.filter(function(v){return v!==null;});
    var node={path:path,name:name,optional:present<total,nullable:nonNull.length<values.length,present:present,total:total};
    if(!nonNull.length){node.kind="string";warn(path+": null in every sample — type unknown, emitted as string/text; verify against the source.");return node;}
    var kinds=[];nonNull.forEach(function(v){var k=kindOf(v);if(kinds.indexOf(k)<0)kinds.push(k);});
    node.kinds=kinds;
    var numeric=kinds.every(function(k){return k==="int"||k==="float";});
    if(numeric){
      var ds=decStats(nonNull);node.scale=ds.scale;node.intDigits=ds.intDigits;
      node.min=nonNull.reduce(function(a,v){return Math.min(a,v);},Infinity);node.max=nonNull.reduce(function(a,v){return Math.max(a,v);},-Infinity);
      node.int32=nonNull.every(function(v){return Number.isInteger(v)&&v>=-2147483648&&v<=2147483647;});
      if(kinds.indexOf("float")>=0){
        if(MONEY.test(name)){node.kind="money";node.decScale=Math.max(2,ds.scale);node.decPrecision=Math.max(18,ds.intDigits+node.decScale);
          warn(path+": looks like money but arrived as a float — emitted as decimal("+node.decPrecision+","+node.decScale+"), not float/double. Precision/scale are sample-derived floors; confirm the currency scale.");}
        else{node.kind="float";warn(path+": JSON float emitted as double — binary floating point is approximate; if this is an exact quantity (money, measurement), send it as a decimal string.");}
      }else{
        node.kind="int";
        if(MONEY.test(name))warn(path+": money-shaped name but integer in every sample — kept integer; if cents can appear, widen to decimal(18,2) before loading.");
        if(nonNull.some(function(v){return Math.abs(v)>9007199254740991;}))warn(path+": integer beyond 2^53 — JSON.parse already rounded it; send ids this large as strings.");
      }
      return node;
    }
    if(kinds.length===1){
      var k=kinds[0];node.kind=k;
      if(k==="string"){
        node.maxLen=nonNull.reduce(function(a,v){return Math.max(a,v.length);},0);
        if(nonNull.some(function(v){return /^0\d+$/.test(v);}))warn(path+": numeric-looking string with a leading zero — kept as a string type on purpose (codes and PINs are not numbers).");
        if(nonNull.some(function(v){return /^\d{4}-\d{2}-\d{2}/.test(v);}))warn(path+": date/timestamp-shaped string that is not a real calendar date/time — kept as string; fix the source values.");
      }
      if(k==="timestamp")warn(path+": timestamp with no timezone offset — emitted as naive/local type; confirm the source zone before joining across systems.");
      if(k==="object"){
        var objs=nonNull,keys=[],counts=Object.create(null),valsByKey=Object.create(null);
        objs.forEach(function(o){Object.keys(o).forEach(function(key){
          if(!counts[key]){counts[key]=0;valsByKey[key]=[];keys.push(key);}
          counts[key]++;valsByKey[key].push(o[key]);
        });});
        if(!keys.length){node.fields=[];warn(path+": empty object in every sample — no nested fields to type; emitted as JSON/map.");return node;}
        /* Map heuristic: dynamic keys, no key in every object, homogeneous scalar values. */
        var allVals=[];keys.forEach(function(key){allVals=allVals.concat(valsByKey[key]);});
        var valKinds=[];allVals.forEach(function(v){if(v!==null){var vk=kindOf(v);if(valKinds.indexOf(vk)<0)valKinds.push(vk);}});
        var numericKeys=keys.every(function(key){return /^\d+$/.test(key);});
        var homogeneous=valKinds.length===1&&["object","array"].indexOf(valKinds[0])<0;
        if(homogeneous&&(numericKeys||(objs.length>=2&&keys.length>=3&&keys.every(function(key){return counts[key]<objs.length;})))){
          node.kind="map";node.elem=infer(allVals,allVals.length,allVals.length,path+".*",name);
          warn(path+": keys vary across samples with homogeneous "+valKinds[0]+" values — inferred as a map (string keys, "+valKinds[0]+" values), not a fixed struct. If these are really fixed fields, add samples covering every key.");
          return node;
        }
        node.fields=keys.map(function(key){return infer(valsByKey[key],counts[key],objs.length,path+"."+key,key);});
        return node;
      }
      if(k==="array"){
        var elems=[];nonNull.forEach(function(a){elems=elems.concat(a);});
        if(!elems.length){node.elem={kind:"string",kinds:["string"],path:path+"[]",name:name,optional:false,nullable:false};
          warn(path+": empty in every sample — element type unknown, emitted as string; verify against the source.");return node;}
        node.elem=infer(elems,elems.length,elems.length,path+"[]",name);
        if(node.elem.nullable)warn(path+": array contains null elements — most warehouse ARRAY types cannot enforce non-null elements.");
        return node;
      }
      return node;
    }
    /* Compatible widenings before declaring a union. */
    var set=kinds.slice().sort().join("+");
    if(set==="date+timestamp"||set==="date+timestamptz"||set==="timestamp+timestamptz"){
      node.kind=kinds.indexOf("timestamptz")>=0?"timestamptz":"timestamp";
      warn(path+": mixed "+kinds.join("/")+" — widened to "+node.kind+"; date-only values land at midnight.");
      return node;
    }
    if(set==="string+uuid"){node.kind="string";warn(path+": uuid-shaped and plain strings mixed — widened to string; validate uuid format at ingest if it matters.");return node;}
    if(set==="date+string"||set==="time+string"||set==="timestamp+string"||set==="timestamptz+string"){
      node.kind="string";warn(path+": "+kinds.join("/")+" mixed — widened to string; the non-conforming values need fixing at source.");return node;
    }
    node.kind="mixed";
    node.variants=kinds.map(function(vk){
      return infer(nonNull.filter(function(v){return kindOf(v)===vk;}),1,1,path,name);
    });
    warn(path+": mixed "+(/\[\]$/.test(path)?"element types":"types across samples")+" ("+kinds.join("/")+") — emitted as a union/schemaless type, not silently as the first type seen; fix the source or split the column.");
    return node;
  }
  var rootFields=[];
  (function(){
    var keys=[],counts=Object.create(null),vals=Object.create(null);
    samples.forEach(function(o){Object.keys(o).forEach(function(k){
      if(!counts[k]){counts[k]=0;vals[k]=[];keys.push(k);}counts[k]++;vals[k].push(o[k]);
    });});
    if(!keys.length)throw new Error("The sample object(s) have no keys — there are no columns to convert. Paste a payload with fields.");
    rootFields=keys.map(function(k){return infer(vals[k],counts[k],samples.length,k,k);});
  })();
  function required(n){return !n.optional&&!n.nullable;}
  function decType(n,dialect){
    var p=n.decPrecision||18,s=n.decScale==null?2:n.decScale;
    if(dialect==="bigquery"){if(s>9||p>38){warn(n.path+": decimal("+p+","+s+") exceeds BigQuery NUMERIC(38,9) — emitted as BIGNUMERIC.");return "bignumeric";}return "numeric";}
    if(dialect==="snowflake"){if(p>38||s>38)warn(n.path+": decimal("+p+","+s+") exceeds Snowflake NUMBER(38,38) — capped; values beyond it will overflow/round, send exact decimal strings.");return "number("+Math.min(p,38)+","+Math.min(s,38)+")";}
    if(dialect==="mysql"){if(p>65||s>30)warn(n.path+": decimal("+p+","+s+") exceeds MySQL DECIMAL(65,30) — capped; values beyond it will overflow/round.");return "decimal("+Math.min(p,65)+","+Math.min(s,30)+")";}
    if(dialect==="sqlserver"&&p>38){warn(n.path+": decimal("+p+","+s+") exceeds SQL Server DECIMAL(38) precision — capped at 38.");return "decimal(38,"+Math.min(s,38)+")";}
    if(dialect==="glue"&&(p>38||s>38)){warn(n.path+": decimal("+p+","+s+") exceeds Glue/Hive DECIMAL(38,38) — capped.");return "decimal("+Math.min(p,38)+","+Math.min(s,38)+")";}
    return "decimal("+p+","+s+")"; /* postgres / duckdb */
  }
  function jsonType(dialect){return {postgres:"jsonb",snowflake:"variant",bigquery:"json",sqlserver:"nvarchar(max)",mysql:"json",duckdb:"json"}[dialect];}
  function scalarType(n,dialect){
    var m={
      postgres:{int:"bigint",float:"double precision",bool:"boolean",string:"text",date:"date",time:"time",timestamp:"timestamp",timestamptz:"timestamptz",uuid:"uuid"},
      snowflake:{int:"number(38,0)",float:"float",bool:"boolean",string:"varchar",date:"date",time:"time",timestamp:"timestamp_ntz",timestamptz:"timestamp_tz",uuid:"varchar"},
      bigquery:{int:"int64",float:"float64",bool:"bool",string:"string",date:"date",time:"time",timestamp:"datetime",timestamptz:"timestamp",uuid:"string"},
      sqlserver:{int:"bigint",float:"float",bool:"bit",string:"nvarchar(max)",date:"date",time:"time",timestamp:"datetime2",timestamptz:"datetimeoffset",uuid:"uniqueidentifier"},
      mysql:{int:"bigint",float:"double",bool:"boolean",string:null,date:"date",time:"time",timestamp:"datetime",timestamptz:"timestamp",uuid:"char(36)"},
      duckdb:{int:"bigint",float:"double",bool:"boolean",string:"varchar",date:"date",time:"time",timestamp:"timestamp",timestamptz:"timestamptz",uuid:"uuid"}
    }[dialect];
    if(n.kind==="money")return decType(n,dialect);
    if(dialect==="mysql"&&n.kind==="string"){
      if((n.maxLen||0)>255){warn(n.path+": longest sample string is "+n.maxLen+" chars — MySQL TEXT (no default, no plain index); varchar would truncate.");return "text";}
      warn(n.path+": MySQL varchar(255) is a guess from samples (longest seen "+(n.maxLen||0)+") — size it from the source spec, not the sample.");
      return "varchar(255)";
    }
    if(n.kind==="uuid"&&(dialect==="snowflake"||dialect==="bigquery"))warn(n.path+": uuid has no native type in "+dialect+" — stored as string; validate format at ingest.");
    if(n.kind==="timestamptz"&&dialect==="mysql")warn(n.path+": MySQL TIMESTAMP converts via session timezone and caps at 2038-01-19 — use DATETIME + offset column if that bites.");
    return m[n.kind]||m.string;
  }
  function ddlType(n,dialect){
    if(n.kind==="object"){
      if(nested==="json"||!n.fields||!n.fields.length){
        if(nested!=="json"&&n.fields&&n.fields.length)warn(n.path+": nested object collapsed to "+jsonType(dialect)+" — inner fields are untyped; use flatten/native where supported for typed columns.");
        return jsonType(dialect);
      }
      if(dialect==="bigquery")return "struct<"+n.fields.map(function(f){return qi(f.name,dialect)+" "+ddlType(f,dialect)+(required(f)?" not null":"");}).join(", ")+">";
      if(dialect==="snowflake")return "object("+n.fields.map(function(f){return qi(f.name,dialect)+" "+ddlType(f,dialect)+(required(f)?" not null":"");}).join(", ")+")";
      if(dialect==="duckdb")return "struct("+n.fields.map(function(f){return qi(f.name,dialect)+" "+ddlType(f,dialect);}).join(", ")+")";
      warn(n.path+": "+dialect+" has no typed struct column — nested object collapsed to "+jsonType(dialect)+" (inner fields untyped); choose Flatten for typed path columns.");
      return jsonType(dialect);
    }
    if(n.kind==="map"){
      if(dialect==="duckdb")return "map(varchar, "+ddlType(n.elem,dialect)+")";
      if(dialect==="bigquery"){warn(n.path+": BigQuery has no MAP type — emitted as ARRAY<STRUCT<key, value>>; queries must UNNEST it.");return "array<struct<key string, value "+ddlType(n.elem,dialect)+">>";}
      warn(n.path+": "+dialect+" has no map column type here — collapsed to "+jsonType(dialect)+"; keys/values untyped.");
      return jsonType(dialect);
    }
    if(n.kind==="array"){
      var e=n.elem;
      if(nested==="json"&&(e.kind==="object"||e.kind==="array"||e.kind==="mixed")){
        warn(n.path+": array of "+e.kind+" collapsed to "+jsonType(dialect)+" by the JSON nested strategy — elements untyped.");
        return jsonType(dialect);
      }
      if(e.kind==="mixed"||e.kind==="map"){
        warn(n.path+": array elements are "+e.kind+" — collapsed to "+jsonType(dialect)+"; no typed array can hold them in "+dialect+".");
        return jsonType(dialect);
      }
      if(e.kind==="object"){
        if(dialect==="bigquery")return "array<"+ddlType(e,dialect)+">";
        if(dialect==="snowflake")return "array("+ddlType(e,dialect)+")";
        if(dialect==="duckdb")return ddlType(e,dialect)+"[]";
        warn(n.path+": array of objects collapsed to "+jsonType(dialect)+" in "+dialect+" — element fields untyped; a child table is usually the right model.");
        return jsonType(dialect);
      }
      if(e.kind==="array"){
        if(dialect==="bigquery"){warn(n.path+": BigQuery ARRAY cannot nest ARRAY — collapsed to JSON.");return "json";}
        if(dialect==="postgres"||dialect==="duckdb")return ddlType(e,dialect)+"[]";
        if(dialect==="snowflake")return "array("+ddlType(e,dialect)+")";
        warn(n.path+": nested arrays collapsed to "+jsonType(dialect)+" in "+dialect+".");
        return jsonType(dialect);
      }
      var inner=scalarType(e,dialect);
      if(dialect==="postgres"||dialect==="duckdb")return inner+"[]";
      if(dialect==="bigquery")return "array<"+inner+">";
      if(dialect==="snowflake")return "array("+inner+")";
      warn(n.path+": "+dialect+" has no array column — collapsed to "+jsonType(dialect)+"; element type ("+inner+") is not enforced.");
      return jsonType(dialect);
    }
    if(n.kind==="mixed"){
      warn(n.path+": mixed types collapsed to "+jsonType(dialect)+" in "+dialect+" DDL — the union is not enforced by the column.");
      return jsonType(dialect);
    }
    return scalarType(n,dialect);
  }
  /* Flatten: object fields become path columns; arrays/maps stay columns. */
  function flattenFields(fields,prefix,parentRequired){
    var out=[];
    fields.forEach(function(f){
      var colName=prefix?prefix+"_"+f.name:f.name;
      var req=parentRequired&&required(f);
      if(nested==="flatten"&&f.kind==="object"&&f.fields&&f.fields.length){
        out=out.concat(flattenFields(f.fields,colName,req));
      }else{
        var copy=Object.create(f);copy.colName=colName;copy.flatRequired=req;out.push(copy);
      }
    });
    return out;
  }
  function topFields(){
    var cols=flattenFields(rootFields,"",true);
    var seen=Object.create(null);
    cols.forEach(function(c){
      if(seen[c.colName])throw new Error("Flattening collides: two fields both become column '"+c.colName+"' — rename one in the source or use the native/json nested strategy.");
      seen[c.colName]=1;
    });
    return cols;
  }
  var out=[];
  if(["postgres","snowflake","bigquery","sqlserver","mysql","duckdb"].indexOf(target)>=0){
    var cols=topFields();
    out.push("create table "+qTable(target)+" (");
    cols.forEach(function(c,i){
      out.push("  "+qi(c.colName,target)+" "+ddlType(c,target)+(c.flatRequired?" not null":"")+(i<cols.length-1?",":""));
    });
    out.push(");");
    if(target==="bigquery")out.push("","-- BigQuery: add partition by the date/timestamp column and cluster by the","-- most-filtered key at CREATE time — retrofitting either means a table rebuild.");
    if(target==="snowflake"&&nested==="native")out.push("","-- Snowflake structured OBJECT/ARRAY types enforce inner types but need","-- structured-type-aware loading (COPY ... with matching file format / SELECT casts);","-- if your loader writes plain VARIANT, drop the inner type list.");
    out.push("","-- Inferred from "+samples.length+" sample(s). NOT NULL means present and non-null in","-- every sample — a sample property, not a source guarantee; drop it where the","-- real feed can omit the field.");
    if(warnings.length){out.push("-- Warnings (lossy conversions / verify):");warnings.forEach(function(w){out.push("-- ⚠ "+w);});}
    return out.join("\n");
  }
  function pascal(s){
    var p=String(s).split(/[^A-Za-z0-9]+/).filter(Boolean).map(function(w){return w.charAt(0).toUpperCase()+w.slice(1);}).join("");
    if(!p)p="Record";if(/^\d/.test(p))p="M"+p;return p;
  }
  function snake(s){
    var r=String(s).replace(/([a-z0-9])([A-Z])/g,"$1_$2").replace(/[^A-Za-z0-9_]+/g,"_").replace(/^_+|_+$/g,"").toLowerCase();
    if(!r)r="field";if(/^\d/.test(r))r="f_"+r;return r;
  }
  if(target==="protobuf"){
    var PROTO_RESERVED={syntax:1,package:1,import:1,option:1,message:1,enum:1,service:1,rpc:1,returns:1,stream:1,oneof:1,extend:1,extensions:1,reserved:1,optional:1,required:1,repeated:1,map:1,group:1,default:1,max:1,to:1,weak:1,public:1,bool:1,string:1,bytes:1,double:1,float:1,int32:1,int64:1,uint32:1,uint64:1,sint32:1,sint64:1,fixed32:1,fixed64:1,sfixed32:1,sfixed64:1};
    var needTs=false,needStruct=false;
    function protoFieldName(f,used){
      var n=snake(f.name);
      if(n!==f.name)warn(f.path+": field renamed to '"+n+"' for protobuf (snake_case identifier).");
      if(Object.prototype.hasOwnProperty.call(PROTO_RESERVED,n)){warn(f.path+": '"+n+"' is a protobuf keyword/type — renamed to '"+n+"_field'.");n=n+"_field";}
      var base=n,i=2;while(used[n]){n=base+"_"+i;i++;}
      if(n!==base)warn(f.path+": protobuf field name collided — renamed to '"+n+"'.");
      used[n]=1;return n;
    }
    function protoScalar(n){
      switch(n.kind){
        case "int":return n.int32?"int32":"int64";
        case "float":return "double";
        case "bool":return "bool";
        case "money":warn(n.path+": protobuf has no decimal type — emitted as string holding decimal("+(n.decPrecision||18)+","+(n.decScale==null?2:n.decScale)+") exactly; parse with a decimal library, never float. (bytes+scale was rejected: opaque to JSON transcoding.)");return "string";
        case "date":warn(n.path+": protobuf has no date type in the well-known set — string in YYYY-MM-DD form; validate on receipt.");return "string";
        case "time":warn(n.path+": protobuf has no time-of-day type in the well-known set — string in HH:MM:SS form.");return "string";
        case "uuid":warn(n.path+": uuid emitted as string — validate format on receipt.");return "string";
        case "timestamp":case "timestamptz":needTs=true;
          if(n.kind==="timestamp")warn(n.path+": naive timestamp mapped to google.protobuf.Timestamp (UTC instant) — the source zone must be applied by the producer.");
          return "google.protobuf.Timestamp";
        default:return "string";
      }
    }
    function protoComment(n){
      if(n.kind==="money")return " // decimal("+(n.decPrecision||18)+","+(n.decScale==null?2:n.decScale)+") as string — exact, do not parse as float";
      if(n.kind==="date")return " // date YYYY-MM-DD";
      if(n.kind==="time")return " // time HH:MM:SS";
      if(n.kind==="uuid")return " // uuid";
      if(n.kind==="int")return n.int32?" // fits int32 in samples":" // exceeds int32 in samples";
      return "";
    }
    /* Returns {lines:[...]} for a message body at indent; nested messages inline. */
    function protoMessage(fields,indent){
      var lines=[],used=Object.create(null),msgUsed=Object.create(null),num=0;
      var flat=nested==="flatten"?flattenFields(fields,"",true):null;
      var list=flat||fields.map(function(f){var c=Object.create(f);c.colName=f.name;c.flatRequired=required(f);return c;});
      list.forEach(function(f){
        num++;if(num>=19000&&num<=19999)num=20000; /* protobuf reserved field-number range */
        var fname=protoFieldName({name:f.colName,path:f.path},used);
        var opt=!f.flatRequired;
        if(f.kind==="object"&&nested==="native"&&f.fields&&f.fields.length){
          var msgName=pascal(f.colName);var mb=msgName,mi=2;
          while(msgUsed[msgName])msgName=mb+(mi++);
          if(msgName!==mb)warn(f.path+": nested message name '"+mb+"' collided — renamed to '"+msgName+"'.");
          msgUsed[msgName]=1;
          lines.push(indent+"message "+msgName+" {");
          lines=lines.concat(protoMessage(f.fields,indent+"  "));
          lines.push(indent+"}");
          lines.push(indent+msgName+" "+fname+" = "+num+";"+(opt?" // optional: absent/null in some samples (message fields track presence)":""));
        }else if(f.kind==="array"&&f.elem.kind==="object"&&nested==="native"&&f.elem.fields&&f.elem.fields.length){
          var m2=pascal(f.colName.replace(/s$/,""));if(!/Item$/.test(m2))m2+="Item";
          var m2b=m2,m2i=2;while(msgUsed[m2])m2=m2b+(m2i++);
          if(m2!==m2b)warn(f.path+": nested message name '"+m2b+"' collided — renamed to '"+m2+"'.");
          msgUsed[m2]=1;
          lines.push(indent+"message "+m2+" {");
          lines=lines.concat(protoMessage(f.elem.fields,indent+"  "));
          lines.push(indent+"}");
          lines.push(indent+"repeated "+m2+" "+fname+" = "+num+";");
        }else if(f.kind==="map"){
          var vt=f.elem.kind==="object"||f.elem.kind==="array"||f.elem.kind==="mixed"?"google.protobuf.Value":protoScalar(f.elem);
          if(vt==="google.protobuf.Value")needStruct=true;
          lines.push(indent+"map<string, "+vt+"> "+fname+" = "+num+";");
        }else if(f.kind==="array"){
          var e=f.elem,et;
          if(e.kind==="mixed"||e.kind==="array"||e.kind==="object"||e.kind==="map"){et="google.protobuf.Value";needStruct=true;
            warn(f.path+": array elements ("+e.kind+") emitted as repeated google.protobuf.Value — element type is not enforced.");}
          else et=protoScalar(e);
          lines.push(indent+"repeated "+et+" "+fname+" = "+num+";"+protoComment(e));
        }else if(f.kind==="object"||f.kind==="mixed"){
          needStruct=true;
          var t=f.kind==="object"?"google.protobuf.Struct":"google.protobuf.Value";
          warn(f.path+": "+(f.kind==="object"?"object collapsed to google.protobuf.Struct by the JSON nested strategy":"mixed types emitted as google.protobuf.Value")+" — inner types are not enforced.");
          lines.push(indent+t+" "+fname+" = "+num+";"+(opt?" // optional: absent/null in some samples":""));
        }else{
          lines.push(indent+(opt?"optional ":"")+protoScalar(f)+" "+fname+" = "+num+";"+protoComment(f));
        }
      });
      return lines;
    }
    var body=protoMessage(rootFields,"  ");
    out.push('syntax = "proto3";',"");
    if(needTs)out.push('import "google/protobuf/timestamp.proto";');
    if(needStruct)out.push('import "google/protobuf/struct.proto";');
    if(needTs||needStruct)out.push("");
    out.push("// Inferred from "+samples.length+" sample(s). Field numbers follow sample field order —",
      "// once published they are permanent: never renumber, reserve numbers of removed fields.",
      "// Add your package line (and go_package etc.) before committing this file.",
      "message "+pascal(tname)+" {");
    out=out.concat(body);
    out.push("}");
    if(warnings.length){out.push("","// Warnings (lossy conversions / verify):");warnings.forEach(function(w){out.push("// ⚠ "+w);});}
    return out.join("\n");
  }
  if(target==="avro"){
    var avroRecNames=Object.create(null);
    function claimAvroRecord(base,path){var nm=base,i=2;
      while(avroRecNames[nm]&&avroRecNames[nm]!==path)nm=base+(i++);
      if(nm!==base)warn(path+": Avro record name '"+base+"' collided — renamed to '"+nm+"'.");
      avroRecNames[nm]=path;return nm;}
    function avroName(n){var r=String(n).replace(/\W/g,"_");if(/^\d/.test(r))r="_"+r;if(r!==String(n))warn(n+": renamed to '"+r+"' — Avro names must match [A-Za-z_][A-Za-z0-9_]*.");return r;}
    function avroBase(n){
      switch(n.kind){
        case "money":return {type:"bytes",logicalType:"decimal",precision:n.decPrecision||18,scale:n.decScale==null?2:n.decScale};
        case "int":return "long"; /* always long: int32 overflows on the first bigger id */
        case "float":return "double";
        case "bool":return "boolean";
        case "date":return {type:"int",logicalType:"date"};
        case "time":return {type:"int",logicalType:"time-millis"};
        case "timestamp":case "timestamptz":
          if(n.kind==="timestamp")warn(n.path+": naive timestamp mapped to Avro timestamp-millis (UTC instant) — producer must apply the source zone.");
          return {type:"long",logicalType:"timestamp-millis"};
        case "uuid":return {type:"string",logicalType:"uuid"};
        default:return "string";
      }
    }
    function avroType(n){
      var base;
      if(n.kind==="object"){
        if(nested==="json"||!n.fields||!n.fields.length){
          warn(n.path+": object collapsed to a JSON-encoded string in Avro (no schemaless object type) — inner fields untyped.");
          base="string";
        }else base={type:"record",name:claimAvroRecord(pascal(n.path.replace(/\[\]/g,"")),n.path),fields:avroFields(n.fields)};
      }else if(n.kind==="map"){
        base={type:"map",values:avroType(n.elem)};
      }else if(n.kind==="array"){
        base={type:"array",items:avroType(n.elem)};
      }else if(n.kind==="mixed"){
        var parts=n.variants.map(avroType),seenB=Object.create(null),dedup=[];
        parts.forEach(function(b){var bt=typeof b==="string"?b:b.type;
          var bk=(bt==="record"||bt==="enum"||bt==="fixed")?bt+":"+(b.name||""):bt;
          if(seenB[bk]){warn(n.path+": Avro union cannot hold two '"+bt+"' branches — widened to plain "+bt+" (logical type dropped); split the column to keep it.");
            dedup[seenB[bk]-1]=bt;return;}
          seenB[bk]=dedup.length+1;dedup.push(b);});
        base=dedup.length===1?dedup[0]:dedup;
        warn(n.path+": Avro union of "+n.kinds.join("/")+" — readers must handle every branch; branch order is significant for defaults.");
      }else base=avroBase(n);
      if(n.optional||n.nullable){
        var union=Array.isArray(base)?base.slice():[base];
        if(union.indexOf("null")<0)union.unshift("null");
        return union;
      }
      return base;
    }
    function avroFields(fields){
      var list=nested==="flatten"?flattenFields(fields,"",true):fields.map(function(f){var c=Object.create(f);c.colName=f.name;c.flatRequired=required(f);return c;});
      var renamed=Object.create(null);
      list.forEach(function(f){var rn=avroName(f.colName);
        if(renamed[rn])throw new Error("Avro field name collision: '"+renamed[rn]+"' and '"+f.colName+"' both become '"+rn+"' — rename one in the source payload, e.g. order-id -> order_id_external.");
        renamed[rn]=f.colName;});
      return list.map(function(f){
        var at=avroType(f);
        if(!f.flatRequired){if(Array.isArray(at)){if(at.indexOf("null")<0)at.unshift("null");else{at=at.filter(function(x){return x!=="null";});at.unshift("null");}}else at=["null",at];}
        var fld={name:avroName(f.colName),type:at};
        if(!f.flatRequired)fld.default=null;
        if(f.kind==="object"&&nested==="json")fld.doc="JSON-encoded object (nested strategy: json).";
        return fld;
      });
    }
    var rec={type:"record",name:pascal(tname),fields:avroFields(rootFields)};
    rec.doc="Inferred from "+samples.length+" sample(s). Date/time/timestamp/uuid use Avro logical types; money is bytes+decimal. Optional/nullable fields are [\"null\", T] with default null."+(warnings.length?" Warnings: "+warnings.join(" "):"");
    return JSON.stringify(rec,null,2);
  }
  if(target==="jsonschema"){
    function jsType(n){
      var r;
      if(n.kind==="object"){
        if(nested==="json"||!n.fields||!n.fields.length){r={type:"string",description:"JSON-encoded object (nested strategy: json) — inner fields unvalidated."};
          warn(n.path+": object collapsed to a JSON-encoded string in JSON Schema — inner fields unvalidated.");}
        else{
          var props=Object.create(null),req=[];
          n.fields.forEach(function(f){props[f.name]=jsType(f);if(required(f))req.push(f.name);});
          r={type:"object",properties:props};if(req.length)r.required=req;
        }
      }else if(n.kind==="map"){
        r={type:"object",additionalProperties:jsType(n.elem)};
      }else if(n.kind==="array"){
        r={type:"array",items:jsType(n.elem)};
      }else if(n.kind==="mixed"){
        r={anyOf:n.variants.map(jsType)};
      }else if(n.kind==="money"){
        var s=n.decScale==null?2:n.decScale;
        r={type:"number",multipleOf:Math.pow(10,-s),description:"Money: decimal("+(n.decPrecision||18)+","+s+") in the warehouse — JSON has no decimal type, so validate scale at ingest (or send as string)."};
      }else if(n.kind==="int"){
        r={type:"integer",format:n.int32?"int32":"int64"};
      }else if(n.kind==="float"){r={type:"number"};}
      else if(n.kind==="bool"){r={type:"boolean"};}
      else if(n.kind==="date"){r={type:"string",format:"date"};}
      else if(n.kind==="time"){r={type:"string",format:"time"};}
      else if(n.kind==="timestamp"||n.kind==="timestamptz"){r={type:"string",format:"date-time"};}
      else if(n.kind==="uuid"){r={type:"string",format:"uuid"};}
      else{r={type:"string"};}
      if(n.nullable&&r.type&&typeof r.type==="string")r.type=[r.type,"null"];
      else if(n.nullable&&r.anyOf)r.anyOf=r.anyOf.concat([{type:"null"}]);
      return r;
    }
    var cols2=topFields(),props2=Object.create(null),req2=[];
    cols2.forEach(function(c){props2[c.colName]=jsType(c);if(c.flatRequired)req2.push(c.colName);});
    var schema={"$schema":"https://json-schema.org/draft/2020-12/schema",title:tname,
      description:"Inferred from "+samples.length+" sample(s). Required = present and non-null in every sample; additionalProperties is left open because samples cannot prove the object is closed."+(warnings.length?" Warnings: "+warnings.join(" "):""),
      type:"object",properties:props2,required:req2};
    return JSON.stringify(schema,null,2);
  }
  /* glue */
  function glueName(n){
    var r=String(n).toLowerCase().replace(/[^a-z0-9_]+/g,"_").replace(/^_+|_+$/g,"");
    if(!r)r="col";if(/^\d/.test(r))r="c_"+r;
    if(r!==String(n))warn(n+": renamed to '"+r+"' — Glue/Hive column names are lowercase [a-z0-9_].");
    return r;
  }
  function glueType(n){
    switch(n.kind){
      case "money":return decType(n,"glue");
      case "int":return "bigint";
      case "float":return "double";
      case "bool":return "boolean";
      case "date":return "date";
      case "timestamp":case "timestamptz":return "timestamp";
      case "time":warn(n.path+": Glue/Hive has no TIME type — emitted as string.");return "string";
      case "uuid":warn(n.path+": uuid emitted as string in Glue.");return "string";
      case "object":
        if(nested==="json"||!n.fields||!n.fields.length){warn(n.path+": object collapsed to string (JSON) in Glue — inner fields untyped.");return "string";}
        var gseen=Object.create(null);
        n.fields.forEach(function(f){var gn=glueName(f.name);
          if(gseen[gn])throw new Error("Glue column name collision in "+n.path+": '"+gseen[gn]+"' and '"+f.name+"' both become '"+gn+"' — rename one in the source payload.");
          gseen[gn]=f.name;});
        return "struct<"+n.fields.map(function(f){return glueName(f.name)+":"+glueType(f);}).join(",")+">";
      case "map":return "map<string,"+glueType(n.elem)+">";
      case "array":return "array<"+glueType(n.elem)+">";
      case "mixed":
        var parts=n.variants.map(glueType);
        warn(n.path+": Glue uniontype<"+parts.join(",")+"> — Athena/Presto support for uniontype is limited; splitting the column is safer.");
        return "uniontype<"+parts.join(",")+">";
      default:return "string";
    }
  }
  var gcols=topFields(),gTopSeen=Object.create(null);
  gcols.forEach(function(c){var gn=glueName(c.colName);
    if(gTopSeen[gn])throw new Error("Glue column name collision: '"+gTopSeen[gn]+"' and '"+c.colName+"' both become '"+gn+"' — rename one in the source payload, e.g. order-id -> order_id_external.");
    gTopSeen[gn]=c.colName;});
  var hasDt=gcols.some(function(c){return glueName(c.colName)==="dt";});
  if(hasDt)warn("dt: sample already has a dt column — partition key renamed to dt_partition to avoid colliding with it.");
  var tableDef={Name:glueName(tname),StorageDescriptor:{Columns:gcols.map(function(c){return {Name:glueName(c.colName),Type:glueType(c)};}),
    Location:"s3://TODO-bucket/"+glueName(tname)+"/",InputFormat:"org.apache.hadoop.mapred.TextInputFormat",
    OutputFormat:"org.apache.hadoop.hive.ql.io.HiveIgnoreKeyTextOutputFormat",
    SerdeInfo:{SerializationLibrary:"org.openx.data.jsonserde.JsonSerDe"}},
    PartitionKeys:[{Name:hasDt?"dt_partition":"dt",Type:"date"}]};
  tableDef.Description="CreateTable input for the Glue Data Catalog (aws glue create-table), inferred from "+samples.length+" sample(s). SerDe is JSON; for Parquet swap in the Parquet SerDe + InputFormat. Glue columns are all nullable — NOT NULL is not enforceable here."+(warnings.length?" Warnings: "+warnings.join(" "):"");
  return JSON.stringify(tableDef,null,2);
 }});
