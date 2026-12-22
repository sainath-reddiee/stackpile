/* Stackpile tool: json-ddl (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("json-ddl",{id:"json-ddl",cat:"Data Engineering",name:"JSON → SQL DDL Generator",desc:"Paste one JSON object and get a CREATE TABLE with inferred column types — the API-payload-to-warehouse first step, in-house.",
 sample:'{"order_id": 1024, "customer": "Asha Rao", "total": 499.5, "paid": true, "placed_on": "2026-12-01", "tags": ["priority", "gift"]}',
 extras:'<div class="row"><div><label class="f" for="jdTable">Table</label><input type="text" id="jdTable" value="my_table"></div><div><label class="f" for="jdDialect">Dialect</label><select id="jdDialect"><option value="snowflake" selected>Snowflake</option><option value="postgres">Postgres</option><option value="bigquery">BigQuery</option><option value="duckdb">DuckDB</option></select></div></div>',
 run:function(inp){
  function elVal(id){try{var e=(typeof $==="function")?$(id):null;return e?String(e.value==null?"":e.value).trim():"";}catch(err){return "";}}
  var dialect=(elVal("jdDialect")||"snowflake").toLowerCase();
  if(["snowflake","postgres","bigquery","duckdb"].indexOf(dialect)<0)
    throw new Error("Unknown dialect '"+dialect+"' — pick snowflake, postgres, bigquery or duckdb.");
  var table=elVal("jdTable")||"my_table";
  var text=String(inp==null?"":inp).trim();
  if(!text)throw new Error("Paste a JSON object, an array of objects, or NDJSON (one object per line).");
  var rows=null;
  try{
    var parsed=JSON.parse(text);
    if(Array.isArray(parsed))rows=parsed;
    else if(parsed&&typeof parsed==="object")rows=[parsed];
    else throw new Error("not-object");
  }catch(e){
    /* NDJSON fallback: every non-empty line must be a JSON object */
    var ls=text.split(/\r?\n/).map(function(x){return x.trim();}).filter(Boolean);
    if(ls.length>1){
      rows=[];
      for(var li=0;li<ls.length;li++){
        var o;
        try{o=JSON.parse(ls[li]);}catch(e2){throw new Error("Line "+(li+1)+" is not valid JSON ("+e2.message+") — paste one object, an array of objects, or NDJSON.");}
        if(!o||typeof o!=="object"||Array.isArray(o))throw new Error("Line "+(li+1)+" is not a JSON object — NDJSON rows must be objects.");
        rows.push(o);
      }
    }else{
      throw new Error("Invalid JSON: "+e.message+" — paste one object, an array of objects, or NDJSON (one object per line).");
    }
  }
  if(!rows.length)throw new Error("Empty array — paste at least one JSON object so types can be inferred.");
  rows.forEach(function(r,i){
    if(!r||typeof r!=="object"||Array.isArray(r))
      throw new Error("Row "+(i+1)+" is not a JSON object — an array of primitives has no columns; wrap values as {\"value\": ...}.");
  });
  var RESERVED={order:1,group:1,user:1,select:1,from:1,where:1,table:1,column:1,index:1,key:1,value:1,check:1,primary:1,foreign:1,references:1,unique:1,default:1,case:1,when:1,then:1,else:1,end:1,and:1,or:1,not:1,null:1,true:1,false:1,left:1,right:1,join:1,on:1,as:1,by:1,limit:1,offset:1,union:1,all:1,distinct:1,having:1,window:1,partition:1,over:1,current_date:1,current_timestamp:1,session_user:1,current_user:1};
  function quoteIdent(name){
    if(/^[a-z_][a-z0-9_]*$/.test(name)&&!RESERVED[name])return name;
    if(dialect==="bigquery")return "`"+name.replace(/`/g,"\\`")+"`";
    return '"'+name.replace(/"/g,'""')+'"';
  }
  if(!/^[A-Za-z_][\w]*(\.[A-Za-z_][\w]*){0,2}$/.test(table))
    throw new Error("Table name '"+table+"' is not a plain (optionally qualified) identifier.");
  var tableSql=table.split(".").map(quoteIdent).join(".");
  function validDate(y,m,d){
    if(m<1||m>12||d<1||d>31)return false;
    var dt=new Date(Date.UTC(y,m-1,d));
    return dt.getUTCFullYear()===y&&dt.getUTCMonth()===m-1&&dt.getUTCDate()===d;
  }
  /* infer a type descriptor; merging descriptors widens across rows */
  function infer(v){
    if(v===null)return {k:"null"};
    if(Array.isArray(v)){
      if(!v.length)return {k:"array",of:{k:"null"},empty:true};
      var of=infer(v[0]);
      for(var i=1;i<v.length;i++)of=merge(of,infer(v[i]));
      return {k:"array",of:of};
    }
    if(typeof v==="object"){
      var fields={};
      Object.keys(v).forEach(function(k){fields[k]={t:infer(v[k]),seen:1};});
      return {k:"object",fields:fields,n:1};
    }
    if(typeof v==="boolean")return {k:"boolean"};
    if(typeof v==="number"){
      if(!isFinite(v))return {k:"string"};
      return Number.isInteger(v)?{k:"int",big:Math.abs(v)>9007199254740991}:{k:"float"};
    }
    var s=v;
    var dm=s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if(dm)return validDate(+dm[1],+dm[2],+dm[3])?{k:"date"}:{k:"string",note:"looks like a date but is not a real calendar date"};
    var tm=s.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?$/);
    if(tm){
      var ok=validDate(+tm[1],+tm[2],+tm[3])&&+tm[4]<=23&&+tm[5]<=59&&(+tm[6]||0)<=60;
      return ok?{k:"timestamp",tz:!!tm[7]}:{k:"string",note:"looks like a timestamp but is not a real date/time"};
    }
    if(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s))return {k:"uuid"};
    return {k:"string",len:s.length};
  }
  function merge(a,b){
    if(a.k==="null")return b;
    if(b.k==="null")return a;
    if(a.k===b.k){
      if(a.k==="int")return {k:"int",big:a.big||b.big};
      if(a.k==="string")return {k:"string",len:Math.max(a.len||0,b.len||0),note:a.note||b.note};
      if(a.k==="timestamp")return {k:"timestamp",tz:a.tz||b.tz};
      if(a.k==="array")return {k:"array",of:merge(a.of,b.of),empty:a.empty&&b.empty};
      if(a.k==="object"){
        var fields={};
        Object.keys(a.fields).forEach(function(k){fields[k]={t:a.fields[k].t,seen:a.fields[k].seen};});
        Object.keys(b.fields).forEach(function(k){
          if(fields[k]){fields[k].t=merge(fields[k].t,b.fields[k].t);fields[k].seen+=b.fields[k].seen;}
          else fields[k]={t:b.fields[k].t,seen:b.fields[k].seen};
        });
        return {k:"object",fields:fields,n:a.n+b.n};
      }
      return a;
    }
    var pair=[a.k,b.k].sort().join("+");
    if(pair==="float+int")return {k:"float"};
    if(pair==="date+timestamp")return {k:"timestamp",tz:a.tz||b.tz};
    if(pair==="string+uuid")return {k:"string"};
    /* int+string, boolean+int, object+array, date+string...: widen honestly */
    return {k:"string",widened:a.k+"+"+b.k};
  }
  var MONEY=/(^|_)(total|amount|price|cost|revenue|balance|fee|tax|discount|subtotal)(_|$)/i;
  function typeSql(t,colName){
    switch(t.k){
      case "null":return {sql:dialect==="postgres"||dialect==="duckdb"?"text":dialect==="bigquery"?"STRING":"varchar",note:"null in every sample row: verify the real type"};
      case "boolean":return {sql:dialect==="bigquery"?"BOOL":"boolean"};
      case "int":return {sql:dialect==="bigquery"?"INT64":"bigint",note:t.big?"value beyond 2^53: JSON numbers lose precision — send ids as strings":null};
      case "float":
        if(colName&&MONEY.test(colName))
          return {sql:dialect==="bigquery"?"NUMERIC":dialect==="duckdb"?"decimal(18,2)":"decimal(18,2)",note:"money-shaped name: exact decimal, not float"};
        return {sql:dialect==="bigquery"?"FLOAT64":dialect==="postgres"?"double precision":"double"};
      case "date":return {sql:dialect==="bigquery"?"DATE":"date"};
      case "timestamp":
        if(dialect==="bigquery")return {sql:t.tz?"TIMESTAMP":"DATETIME"};
        if(dialect==="postgres")return {sql:t.tz?"timestamptz":"timestamp"};
        if(dialect==="snowflake")return {sql:t.tz?"timestamp_tz":"timestamp_ntz"};
        return {sql:t.tz?"timestamptz":"timestamp"};
      case "uuid":
        if(dialect==="postgres"||dialect==="duckdb")return {sql:"uuid"};
        return {sql:dialect==="bigquery"?"STRING":"varchar",note:"uuid-shaped string"};
      case "array":{
        var inner=typeSql(t.of,null);
        if(dialect==="bigquery")return {sql:"ARRAY<"+inner.sql+">",note:t.empty?"empty array in sample: element type guessed":inner.note};
        if(dialect==="postgres")return {sql:(t.of.k==="object"||t.of.k==="array")?"jsonb":inner.sql+"[]",note:t.empty?"empty array in sample: element type guessed":null};
        if(dialect==="duckdb")return {sql:inner.sql+"[]",note:t.empty?"empty array in sample: element type guessed":inner.note};
        return {sql:"array",note:"Snowflake ARRAY of "+inner.sql+(t.empty?" (empty in sample: element type guessed)":"")};
      }
      case "object":{
        if(dialect==="bigquery"){
          var fk=Object.keys(t.fields);
          if(!fk.length)return {sql:"JSON",note:"empty nested object"};
          return {sql:"STRUCT<"+fk.map(function(k){return quoteIdent(k)+" "+typeSql(t.fields[k].t,k).sql;}).join(", ")+">"};
        }
        if(dialect==="postgres")return {sql:"jsonb",note:"nested object: flatten it, or keep jsonb on purpose"};
        if(dialect==="duckdb"){
          var dk=Object.keys(t.fields);
          if(!dk.length)return {sql:"JSON",note:"empty nested object"};
          return {sql:"STRUCT("+dk.map(function(k){return quoteIdent(k)+" "+typeSql(t.fields[k].t,k).sql;}).join(", ")+")"};
        }
        return {sql:"variant",note:"nested object: flatten it, or keep semi-structured on purpose"};
      }
      default:
        return {sql:dialect==="bigquery"?"STRING":dialect==="postgres"||dialect==="duckdb"?"text":"varchar",
                note:t.widened?"mixed types across rows ("+t.widened+") widened to string — clean the source if that is wrong":t.note||null};
    }
  }
  var order=[],cols={};
  rows.forEach(function(r){
    Object.keys(r).forEach(function(k){
      if(!cols[k]){cols[k]={t:infer(r[k]),seen:0};order.push(k);}
      else cols[k].t=merge(cols[k].t,infer(r[k]));
      cols[k].seen++;
    });
  });
  if(!order.length)throw new Error("The object(s) have no keys — there are no columns to create. Paste a payload with fields.");
  var lines=["create table "+tableSql+" ("];
  order.forEach(function(k,i){
    var c=cols[k],ts=typeSql(c.t,k),notes=[];
    if(ts.note)notes.push(ts.note);
    if(c.seen<rows.length)notes.push("present in "+c.seen+"/"+rows.length+" rows: nullable / schema drift");
    lines.push("  "+quoteIdent(k)+" "+ts.sql+(i<order.length-1?",":"")+(notes.length?"  -- "+notes.join("; "):""));
  });
  lines.push(");","",
    "-- "+dialect+" DDL inferred from "+rows.length+" row"+(rows.length===1?"":"s")+" — types widen across rows (int+float, missing keys, nulls).",
    "-- Check long strings and ids near bigint limits before loading real data.");
  return lines.join("\n");
 }});
