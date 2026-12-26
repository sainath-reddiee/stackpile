/* Stackpile tool: json-ddl (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("json-ddl",{id:"json-ddl",cat:"Data Engineering",name:"JSON → SQL DDL Generator",desc:"Paste one JSON object and get a CREATE TABLE with inferred column types — the API-payload-to-warehouse first step, in-house.",
 sample:'{"order_id": 1024, "customer": "Asha Rao", "total": 499.5, "paid": true, "placed_on": "2026-12-01", "tags": ["priority", "gift"]}',
 extras:'<div class="row"><div><label class="f" for="jdTable">Table</label><input type="text" id="jdTable" value="my_table"></div><div><label class="f" for="jdDialect">Dialect</label><select id="jdDialect"><option value="snowflake" selected>Snowflake</option><option value="postgres">Postgres</option><option value="bigquery">BigQuery</option><option value="duckdb">DuckDB</option></select></div><div><label class="f" for="jdNested">Nested objects</label><select id="jdNested"><option value="native" selected>Native (STRUCT / variant / jsonb)</option><option value="flatten">Flatten to path columns (addr_city)</option><option value="variant-json">Variant / JSON column</option></select></div><div><label class="f" for="jdVarchar">String length hints</label><select id="jdVarchar"><option value="" selected>Plain text / varchar</option><option value="hint">varchar(n) from longest sample</option></select></div><div><label class="f" for="jdNotNull">NOT NULL</label><select id="jdNotNull"><option value="" selected>Off (samples cannot prove it)</option><option value="on">On where present + non-null in all rows</option></select></div></div>',
 run:function(inp){
  function elVal(id){try{var e=(typeof $==="function")?$(id):null;return e?String(e.value==null?"":e.value).trim():"";}catch(err){return "";}}
  function elOn(id){
    try{var e=(typeof $==="function")?$(id):null;if(!e)return false;
      if(e.checked===true)return true;
      return /^(on|true|1|hint|yes)$/i.test(String(e.value==null?"":e.value).trim());
    }catch(err){return false;}
  }
  var dialect=(elVal("jdDialect")||"snowflake").toLowerCase();
  if(["snowflake","postgres","bigquery","duckdb"].indexOf(dialect)<0)
    throw new Error("Unknown dialect '"+dialect+"' — pick snowflake, postgres, bigquery or duckdb.");
  var nested=(elVal("jdNested")||"native").toLowerCase();
  if(nested==="json")nested="variant-json";
  if(["native","flatten","variant-json"].indexOf(nested)<0)
    throw new Error("Unknown nested strategy '"+nested+"' — pick native, flatten or variant-json.");
  var varcharHint=elOn("jdVarchar"),notNullOpt=elOn("jdNotNull");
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
    if(e.message==="not-object")throw new Error("Input is a JSON primitive, not an object — wrap values as {\"value\": ...} so there is a column to create.");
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
  var warnings=[];function warn(w){if(warnings.indexOf(w)<0)warnings.push(w);}
  var RESERVED={order:1,group:1,user:1,select:1,from:1,where:1,table:1,column:1,index:1,key:1,value:1,check:1,primary:1,foreign:1,references:1,unique:1,default:1,case:1,when:1,then:1,else:1,end:1,and:1,or:1,not:1,null:1,true:1,false:1,left:1,right:1,join:1,on:1,as:1,by:1,limit:1,offset:1,union:1,all:1,distinct:1,having:1,window:1,partition:1,over:1,current_date:1,current_timestamp:1,session_user:1,current_user:1,level:1,role:1,session:1,authorization:1,current_role:1,current_schema:1,current_catalog:1,system_user:1,descriptor:1,localtime:1,localtimestamp:1,returning:1,fetch:1,for:1,into:1,create:1,drop:1,insert:1,update:1,delete:1,alter:1,constraint:1,collate:1};
  function quoteIdent(name){
    if(/^[a-z_][a-z0-9_]*$/.test(name)&&!Object.prototype.hasOwnProperty.call(RESERVED,name))return name;
    if(dialect==="bigquery")return "`"+name.replace(/\\/g,"\\\\").replace(/`/g,"\\`")+"`";
    return '"'+name.replace(/"/g,'""')+'"';
  }
  var tableOk=/^[A-Za-z_][\w]*(\.[A-Za-z_][\w]*){0,2}$/.test(table)||
    (dialect==="bigquery"&&/^[A-Za-z0-9][\w-]*(\.[A-Za-z_][\w]*){1,2}$/.test(table));
  if(!tableOk)
    throw new Error("Table name '"+table+"' is not a plain (optionally qualified) identifier"+(dialect==="bigquery"?" (BigQuery project ids may contain hyphens: my-project.my_dataset.my_table)":"")+".");
  var tableSql=table.split(".").map(quoteIdent).join(".");
  function validDate(y,m,d){
    if(m<1||m>12||d<1||d>31)return false;
    var dt=new Date(Date.UTC(y,m-1,d));
    return dt.getUTCFullYear()===y&&dt.getUTCDate()===d&&dt.getUTCMonth()===m-1;
  }
  function decStats(v){
    var s=String(Math.abs(v));
    if(/[eE]/.test(s)){var ep=s.split(/[eE]/),exp=parseInt(ep[1],10),mant=ep[0].split(".");
      var frac=(mant[1]||"").replace(/0+$/,"").length;
      return {scale:Math.max(0,frac-exp),intDigits:Math.max(1,(mant[0]==="0"?0:mant[0].length)+exp)};}
    var p=s.split(".");
    return {scale:p[1]?p[1].replace(/0+$/,"").length:0,intDigits:Math.max(1,p[0].replace(/^0+(?=\d)/,"").length)};
  }
  /* Type descriptor; merging descriptors widens across rows. nulls/seen are
     tracked separately so NOT NULL needs present AND non-null everywhere. */
  function infer(v){
    if(v===null)return {k:"null",nulls:1};
    if(Array.isArray(v)){
      if(!v.length)return {k:"array",of:{k:"null",nulls:0},empty:true,nulls:0};
      var of=infer(v[0]);
      for(var i=1;i<v.length;i++)of=merge(of,infer(v[i]));
      return {k:"array",of:of,nulls:0};
    }
    if(typeof v==="object"){
      var fields=Object.create(null);
      Object.keys(v).forEach(function(k){fields[k]={t:infer(v[k]),seen:1};});
      return {k:"object",fields:fields,n:1,nulls:0};
    }
    if(typeof v==="boolean")return {k:"boolean",nulls:0};
    if(typeof v==="number"){
      if(!isFinite(v))return {k:"string",len:String(v).length,nulls:0};
      var ds=decStats(v);
      return Number.isInteger(v)
        ?{k:"int",big:Math.abs(v)>9007199254740991,int32:v>=-2147483648&&v<=2147483647,intDigits:ds.intDigits,nulls:0}
        :{k:"float",scale:ds.scale,intDigits:ds.intDigits,nulls:0};
    }
    var s=v;
    var dm=s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if(dm)return validDate(+dm[1],+dm[2],+dm[3])?{k:"date",nulls:0}:{k:"string",len:s.length,note:"looks like a date but is not a real calendar date",nulls:0};
    var tm=s.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?$/);
    if(tm){
      var ok=validDate(+tm[1],+tm[2],+tm[3])&&+tm[4]<=23&&+tm[5]<=59&&(+tm[6]||0)<=59&&(!tm[7]||tm[7]==="Z"||(+tm[7].slice(1,3)<=14&&+tm[7].slice(-2)<=59));
      return ok?{k:"timestamp",tz:!!tm[7],nulls:0}:{k:"string",len:s.length,note:"looks like a timestamp but is not a real date/time",nulls:0};
    }
    var tt=s.match(/^(\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?$/);
    if(tt&&+tt[1]<=23&&+tt[2]<=59&&(+tt[3]||0)<=59)return {k:"time",nulls:0};
    if(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s))return {k:"uuid",nulls:0};
    return {k:"string",len:s.length,nulls:0};
  }
  function merge(a,b){
    var nulls=(a.nulls||0)+(b.nulls||0);
    if(a.k==="null"){var r=Object.assign({},b);r.nulls=nulls;return r;}
    if(b.k==="null"){var r2=Object.assign({},a);r2.nulls=nulls;return r2;}
    if(a.k===b.k){
      if(a.k==="int")return {k:"int",big:a.big||b.big,int32:a.int32&&b.int32,intDigits:Math.max(a.intDigits||1,b.intDigits||1),nulls:nulls};
      if(a.k==="float")return {k:"float",scale:Math.max(a.scale||0,b.scale||0),intDigits:Math.max(a.intDigits||1,b.intDigits||1),nulls:nulls};
      if(a.k==="string")return {k:"string",len:Math.max(a.len||0,b.len||0),note:a.note||b.note,widened:a.widened||b.widened,nulls:nulls};
      if(a.k==="timestamp")return {k:"timestamp",tz:a.tz||b.tz,nulls:nulls};
      if(a.k==="array")return {k:"array",of:merge(a.of,b.of),empty:a.empty&&b.empty,nulls:nulls};
      if(a.k==="object"){
        var fields=Object.create(null);
        Object.keys(a.fields).forEach(function(k){fields[k]={t:a.fields[k].t,seen:a.fields[k].seen};});
        Object.keys(b.fields).forEach(function(k){
          if(fields[k]){fields[k].t=merge(fields[k].t,b.fields[k].t);fields[k].seen+=b.fields[k].seen;}
          else fields[k]={t:b.fields[k].t,seen:b.fields[k].seen};
        });
        return {k:"object",fields:fields,n:a.n+b.n,nulls:nulls};
      }
      var same=Object.assign({},a);same.nulls=nulls;return same;
    }
    var pair=[a.k,b.k].sort().join("+");
    if(pair==="float+int"){
      var f=a.k==="float"?a:b,i2=a.k==="int"?a:b;
      return {k:"float",scale:f.scale||0,intDigits:Math.max(f.intDigits||1,i2.intDigits||1),widenedFromInt:true,nulls:nulls};
    }
    if(pair==="date+timestamp")return {k:"timestamp",tz:a.tz||b.tz,note:"date and timestamp values mixed: widened to timestamp (dates land at midnight)",nulls:nulls};
    if(pair==="string+uuid")return {k:"string",len:36,note:"uuid-shaped and plain strings mixed: widened to string",nulls:nulls};
    return {k:"string",len:Math.max(a.len||0,b.len||0),widened:a.k+"+"+b.k,nulls:nulls};
  }
  var MONEY=/(^|_)(total|amount|price|cost|revenue|balance|fee|tax|discount|subtotal|salary)(_|$)/i;
  function stringSql(t){
    if(dialect==="bigquery")return "STRING";
    if(varcharHint&&t.len){
      var buckets=[16,32,64,128,256,512,1024,2048,4096],n=buckets[buckets.length-1];
      for(var i=0;i<buckets.length;i++)if(t.len<=buckets[i]){n=buckets[i];break;}
      return "varchar("+n+")";
    }
    return dialect==="snowflake"?"varchar":"text";
  }
  function jsonSql(){return dialect==="bigquery"?"JSON":dialect==="snowflake"?"variant":"jsonb";}
  function typeSql(t,colName){
    switch(t.k){
      case "null":return {sql:dialect==="bigquery"?"STRING":dialect==="snowflake"?"varchar":"text",note:"null in every sample row: verify the real type"};
      case "boolean":return {sql:dialect==="bigquery"?"BOOL":"boolean"};
      case "int":
        if(colName&&MONEY.test(colName))return {sql:dialect==="bigquery"?"INT64":"bigint",note:"money-shaped name but integer in every row: kept integer — widen to decimal(18,2) if cents can appear"};
        return {sql:dialect==="bigquery"?"INT64":"bigint",note:t.big?"value beyond 2^53: JSON numbers lose precision — send ids as strings":null};
      case "float":
        if(colName&&MONEY.test(colName)){
          var scale=Math.max(2,t.scale||0),prec=Math.max(18,(t.intDigits||1)+scale);
          if(dialect==="bigquery"){
            if(scale>9||prec>38)return {sql:"BIGNUMERIC",note:"money-shaped name: exact decimal, not float; scale/precision exceed NUMERIC(38,9)"};
            return {sql:"NUMERIC",note:"money-shaped name: exact decimal, not float"};
          }
          if(scale>38||prec>38)return {sql:dialect==="postgres"?"decimal("+prec+","+scale+")":"double",note:"money-shaped name but sample needs decimal("+prec+","+scale+"), beyond "+dialect+" decimal limits — emitted as double; send exact decimal strings and size the column from the source spec"};
          return {sql:"decimal("+prec+","+scale+")",note:"money-shaped name: exact decimal, not float"+(t.widenedFromInt?" (int rows widened into it)":"")};
        }
        return {sql:dialect==="bigquery"?"FLOAT64":dialect==="postgres"?"double precision":"double",
                note:"binary float is approximate — exact quantities should arrive as decimal strings"};
      case "date":return {sql:dialect==="bigquery"?"DATE":"date"};
      case "time":return {sql:dialect==="bigquery"?"TIME":"time"};
      case "timestamp":
        if(dialect==="bigquery")return {sql:t.tz?"TIMESTAMP":"DATETIME",note:t.note||null};
        if(dialect==="postgres")return {sql:t.tz?"timestamptz":"timestamp",note:t.note||(t.tz?null:"no timezone offset in samples: naive timestamp")};
        if(dialect==="snowflake")return {sql:t.tz?"timestamp_tz":"timestamp_ntz",note:t.note||(t.tz?null:"no timezone offset in samples: timestamp_ntz")};
        return {sql:t.tz?"timestamptz":"timestamp",note:t.note||null};
      case "uuid":
        if(dialect==="postgres"||dialect==="duckdb")return {sql:"uuid"};
        return {sql:dialect==="bigquery"?"STRING":"varchar",note:"uuid-shaped string (no native uuid type here)"};
      case "array":{
        var inner=typeSql(t.of,null);
        var emptyNote=t.empty?"empty array in every row: element type guessed as string":null;
        if(nested==="variant-json"&&(t.of.k==="object"||t.of.k==="array"))
          return {sql:jsonSql(),note:"array of "+t.of.k+" kept as "+jsonSql()+" by the variant/json strategy: elements untyped"};
        if(dialect==="bigquery"){
          if(t.of.k==="array")return {sql:"JSON",note:"BigQuery ARRAY cannot nest ARRAY: kept as JSON"};
          return {sql:"ARRAY<"+inner.sql+">",note:emptyNote||inner.note};
        }
        if(dialect==="postgres"){
          if(t.of.k==="object"||t.of.k==="array")return {sql:"jsonb",note:"array of "+t.of.k+": jsonb (element fields untyped) — a child table is usually the right model"};
          return {sql:inner.sql+"[]",note:emptyNote};
        }
        if(dialect==="duckdb")return {sql:inner.sql+"[]",note:emptyNote||inner.note};
        /* snowflake: untyped ARRAY by default; name the structured form */
        var sfInner=inner.sql;
        if(t.of.k==="object"&&Object.keys(t.of.fields).length)
          sfInner="OBJECT("+Object.keys(t.of.fields).map(function(k){return quoteIdent(k)+" "+typeSql(t.of.fields[k].t,k).sql;}).join(", ")+")";
        return {sql:"array",note:"Snowflake ARRAY of "+sfInner+(t.of.k==="object"?" — structured form: ARRAY("+sfInner+") if your loader supports it":"")+(emptyNote?" ("+emptyNote+")":"")};
      }
      case "object":{
        var fk=Object.keys(t.fields);
        if(!fk.length)return {sql:jsonSql(),note:"empty nested object"};
        if(nested==="variant-json")
          return {sql:jsonSql(),note:"nested object kept as "+jsonSql()+" by the variant/json strategy: inner fields ("+fk.join(", ")+") untyped"};
        if(dialect==="bigquery")
          return {sql:"STRUCT<"+fk.map(function(k){return quoteIdent(k)+" "+typeSql(t.fields[k].t,k).sql;}).join(", ")+">"};
        if(dialect==="duckdb")
          return {sql:"STRUCT("+fk.map(function(k){return quoteIdent(k)+" "+typeSql(t.fields[k].t,k).sql;}).join(", ")+")"};
        if(dialect==="postgres")
          return {sql:"jsonb",note:"nested object: flatten it, or keep jsonb on purpose (inner fields untyped)"};
        var typed="OBJECT("+fk.map(function(k){return quoteIdent(k)+" "+typeSql(t.fields[k].t,k).sql;}).join(", ")+")";
        return {sql:"variant",note:"nested object: flatten it, or keep semi-structured on purpose — typed alternative: "+typed};
      }
      default:
        return {sql:stringSql(t),
                note:t.widened?"mixed types across rows ("+t.widened+") widened to string — clean the source if that is wrong":t.note||null};
    }
  }
  var order=[],cols=Object.create(null);
  rows.forEach(function(r){
    Object.keys(r).forEach(function(k){
      if(!cols[k]){cols[k]={t:infer(r[k]),seen:0};order.push(k);}
      else cols[k].t=merge(cols[k].t,infer(r[k]));
      cols[k].seen++;
    });
  });
  if(!order.length)throw new Error("The object(s) have no keys — there are no columns to create. Paste a payload with fields.");
  /* Flatten object columns into path columns; arrays stay columns. */
  function flattenCols(list,prefix,parentSeen,parentNulls){
    var out=[];
    list.forEach(function(c){
      var name=prefix?prefix+"_"+c.name:c.name;
      var seen=Math.min(parentSeen,c.seen),nulls=parentNulls+(c.t.nulls||0);
      if(nested==="flatten"&&c.t.k==="object"&&Object.keys(c.t.fields).length){
        var sub=Object.keys(c.t.fields).map(function(k){
          return {name:k,t:c.t.fields[k].t,seen:c.t.fields[k].seen};
        });
        /* sub-seen is relative to object occurrences; scale to rows via parent seen */
        out=out.concat(flattenCols(sub,name,seen,nulls));
      }else{
        out.push({name:name,t:c.t,seen:seen,nulls:nulls,path:c.path||name});
      }
    });
    return out;
  }
  var topList=order.map(function(k){return {name:k,t:cols[k].t,seen:cols[k].seen,path:k};});
  var finalCols=flattenCols(topList,"",rows.length,0);
  var seenNames=Object.create(null);
  finalCols.forEach(function(c){
    if(seenNames[c.name])throw new Error("Flattening collides: two fields both become column '"+c.name+"' — rename one in the source or use the native/variant-json nested strategy.");
    seenNames[c.name]=1;
  });
  if(dialect==="bigquery"){var lowerSeen=Object.create(null);
    finalCols.forEach(function(c){var lk=c.name.toLowerCase();
      if(lowerSeen[lk])throw new Error("Columns '"+lowerSeen[lk]+"' and '"+c.name+"' differ only by case — BigQuery column names are case-insensitive, so this DDL would be rejected. Rename one in the source.");
      lowerSeen[lk]=c.name;});}
  if(varcharHint&&dialect!=="bigquery")
    warn("varchar(n) sizes are buckets above the longest sampled string — a longer real value will truncate or fail; size from the source spec where one exists.");
  if(varcharHint&&dialect==="bigquery")
    warn("BigQuery STRING has no length parameter — varchar(n) hints do not apply; add a CHECK/length validation at load if you need one.");
  if(notNullOpt)
    warn("NOT NULL means present and non-null in all "+rows.length+" sampled row(s) — a sample property, not a source guarantee.");
  var lines=["create table "+tableSql+" ("];
  finalCols.forEach(function(c,i){
    var ts=typeSql(c.t,c.name),notes=[];
    if(ts.note)notes.push(ts.note);
    if(c.seen<rows.length)notes.push("present in "+c.seen+"/"+rows.length+" rows: nullable / schema drift");
    else if(c.nulls>0)notes.push("null in "+c.nulls+"/"+rows.length+" rows: nullable");
    var nn=notNullOpt&&c.seen>=rows.length&&!c.nulls;
    lines.push("  "+quoteIdent(c.name)+" "+ts.sql+(nn?" not null":"")+(i<finalCols.length-1?",":"")+(notes.length?"  -- "+notes.join("; "):""));
  });
  lines.push(");","");
  /* Primary-key candidates: id-shaped, present+non-null everywhere, unique in sample. */
  var pk=[];
  if(rows.length>1)order.forEach(function(k){
    if(!/(^id$|_id$|^uuid$|_uuid$)/i.test(k))return;
    var vals=rows.map(function(r){return r[k];});
    if(vals.some(function(v){return v===undefined||v===null||typeof v==="object";}))return;
    var uniq={};vals.forEach(function(v){uniq[typeof v+":"+v]=1;});
    if(Object.keys(uniq).length===rows.length)pk.push(k);
  });
  lines.push("-- "+dialect+" DDL inferred from "+rows.length+" row"+(rows.length===1?"":"s")+" — types widen across rows (int+float, missing keys, nulls).");
  if(pk.length)lines.push("-- Primary-key candidate"+(pk.length>1?"s":"")+": "+pk.join(", ")+" (unique, present and non-null in all "+rows.length+" rows) — verify against the source before adding a PRIMARY KEY; samples cannot prove uniqueness.");
  lines.push("-- Check long strings and ids near bigint limits before loading real data.");
  if(warnings.length){lines.push("-- Warnings:");warnings.forEach(function(w){lines.push("-- ⚠ "+w);});}
  return lines.join("\n");
 }});
