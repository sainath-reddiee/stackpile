/* Stackpile tool: schema-converter (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("schema-converter",{id:"schema-converter",cat:"Data Engineering",name:"Schema Converter (JSON → DDL, Avro, Glue, JSON Schema)",desc:"Paste a JSON sample (one object, or an array of objects to merge) and get the schema in the target you actually need: Postgres, Snowflake, BigQuery or SQL Server DDL, Avro, JSON Schema, or an AWS Glue table. Types merged across samples, with the money-as-float and null warnings a hand conversion misses.",
 sample:'[{"order_id": 1024, "customer": "Asha Rao", "total": 499.5, "paid": true, "placed_on": "2026-12-01", "tags": ["priority", "gift"], "address": {"city": "Hyderabad", "pin": "500081"}}, {"order_id": 1025, "customer": "Ravi", "total": 120.0, "paid": false, "placed_on": "2026-12-02", "tags": [], "address": {"city": "Pune", "pin": "411001"}, "coupon": "DIWALI10"}]',
 extras:'<div class="row"><div><label class="f" for="scTarget">Target</label><select id="scTarget"><option value="postgres">PostgreSQL DDL</option><option value="snowflake">Snowflake DDL</option><option value="bigquery">BigQuery DDL</option><option value="sqlserver">SQL Server DDL</option><option value="avro">Avro schema (.avsc)</option><option value="jsonschema">JSON Schema</option><option value="glue">AWS Glue table (JSON)</option></select></div><div><label class="f" for="scTable">Table / record name</label><input type="text" id="scTable" value="my_table"></div></div>',
 run:function(inp){
   var data;try{data=JSON.parse(inp);}catch(e){throw new Error("Input must be valid JSON: "+e.message);}
   var samples=Array.isArray(data)?data:[data];
   samples=samples.filter(function(s){return s&&typeof s==="object"&&!Array.isArray(s);});
   if(!samples.length)throw new Error("Paste a JSON object, or an array of JSON objects.");
   var target=($("scTarget")&&$("scTarget").value)||"postgres",tname=(($("scTable")&&$("scTable").value)||"my_table").trim()||"my_table";
   var warnings=[];
   var bw=typeof bigIntWarn==="function"?bigIntWarn(inp):"";if(bw)warnings.push(bw);
   function qi(name,dialect){
     if(/^[A-Za-z_][\w]*$/.test(name)&&!/^(select|from|where|table|order|group|user|check|primary|key|index|values|column)$/i.test(name))return name;
     if(dialect==="bigquery")return "`"+String(name).replace(/`/g,"")+"`";
     if(dialect==="sqlserver")return "["+String(name).replace(/\]/g,"]]")+"]";
     return '"'+String(name).replace(/"/g,'""')+'"';
   }
   function kindOf(v){if(v===null)return "null";if(Array.isArray(v))return "array";var t=typeof v;if(t==="number")return v%1===0?"int":"float";if(t==="boolean")return "bool";if(t==="string"){if(/^\d{4}-\d{2}-\d{2}$/.test(v))return "date";if(/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2})?(\.\d+)?(Z|[+-]\d{2}:?\d{2})$/.test(v))return "timestamptz";if(/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(v))return "timestamp";return "string";}return "object";}
   function mergeKind(a,b){if(!a)return b;if(a===b)return a;if((a==="int"&&b==="float")||(a==="float"&&b==="int"))return "float";if(a==="null")return b;if(b==="null")return a;return "mixed";}
   function warn(w){if(warnings.indexOf(w)<0)warnings.push(w);}
   function collect(objs){
     var fields={},order=[];
     objs.forEach(function(o){Object.keys(o).forEach(function(k){if(!fields[k]){fields[k]={kind:null,cnt:0,sample:o[k],values:[]};order.push(k);}fields[k].kind=mergeKind(fields[k].kind,kindOf(o[k]));fields[k].cnt++;fields[k].values.push(o[k]);if(fields[k].sample===null&&o[k]!==null)fields[k].sample=o[k];});});
     order.forEach(function(k){var f=fields[k];if(f.kind==="null"){warn(k+": null in every sample — type unknown, emitted as string/text; verify against the source.");f.kind="string";}if(f.cnt<objs.length)f.optional=true;if(/price|amount|total|cost|balance|fee/i.test(k)&&f.kind==="float"){warn(k+": looks like money but arrived as a float — emitted as decimal(18,2), not float/double.");f.kind="money";}if(f.kind==="string"&&typeof f.sample==="string"&&/^0\d+$/.test(f.sample))warn(k+": numeric-looking string with a leading zero — kept as a string type on purpose (codes and PINs are not numbers).");if(f.kind==="mixed")warn(k+": mixed types across samples ("+f.values.map(kindOf).filter(function(x,i,a){return a.indexOf(x)===i;}).join("/")+") — emitted as a schemaless/string type; fix the source or split the column.");});
     return {fields:fields,order:order,n:objs.length};
   }
   function subObjects(v){return (Array.isArray(v)?v:[v]).filter(function(x){return x&&typeof x==="object"&&!Array.isArray(x);});}
   function allValues(f,sampleVal){return f&&f.values&&f.values.length?f.values:[sampleVal];}
   // Element kinds merged across EVERY array in every sample — [1,"x"] is mixed, not bigint.
   function elemInfo(f,sampleVal,name){
     var kinds=[],objs=[];
     allValues(f,sampleVal).forEach(function(v){if(Array.isArray(v))v.forEach(function(e){var k=kindOf(e);if(k!=="null"&&kinds.indexOf(k)<0)kinds.push(k);if(e&&typeof e==="object"&&!Array.isArray(e))objs.push(e);});});
     if(!kinds.length){warn((name||"array")+": empty in every sample — element type unknown, emitted as string; verify against the source.");return {kind:"string",kinds:["string"],objs:objs};}
     var merged=kinds.reduce(mergeKind,null);
     if(merged==="mixed")warn((name||"array")+": mixed element types ("+kinds.join("/")+") — emitted as a schemaless/union type, not silently as the first element's type.");
     return {kind:merged,kinds:kinds,objs:objs};
   }
   var root=collect(samples);
   function ddlType(f,sampleVal,dialect){
     var k=f.kind;
     if(k==="array"){var ei=elemInfo(f,sampleVal);var ek=ei.kind;
       if(ek==="mixed")return dialect==="postgres"?"jsonb":dialect==="snowflake"?"variant":dialect==="bigquery"?"json":"nvarchar(max)";
       if(ek==="object"){var sub=collect(ei.objs);return dialect==="bigquery"?"array<struct<"+sub.order.map(function(sk){return qi(sk,"bigquery")+" "+ddlType(sub.fields[sk],sub.fields[sk].sample,"bigquery");}).join(", ")+">>":dialect==="postgres"?"jsonb":dialect==="snowflake"?"array":"nvarchar(max)";}
       var inner={int:"bigint",float:"double precision",bool:"boolean",string:"text",date:"date",timestamp:"timestamptz",timestamptz:"timestamptz"}[ek]||"text";
       if(dialect==="postgres")return inner+"[]";if(dialect==="snowflake")return "array";if(dialect==="bigquery")return "array<"+({bigint:"int64","double precision":"float64",boolean:"bool",text:"string",date:"date",timestamptz:"timestamp"})[inner]+">";return "nvarchar(max)";}
     if(k==="object"){if(dialect==="bigquery"){var s2=collect(subObjects(allValues(f,sampleVal).reduce(function(a,v){return a.concat(subObjects(v));},[])));return "struct<"+s2.order.map(function(sk){return qi(sk,"bigquery")+" "+ddlType(s2.fields[sk],s2.fields[sk].sample,"bigquery");}).join(", ")+">";}return dialect==="postgres"?"jsonb":dialect==="snowflake"?"variant":"nvarchar(max)";}
     var maps={postgres:{int:"bigint",float:"double precision",money:"decimal(18,2)",bool:"boolean",string:"text",date:"date",timestamp:"timestamp",timestamptz:"timestamptz",mixed:"jsonb"},snowflake:{int:"number(38,0)",float:"float",money:"number(18,2)",bool:"boolean",string:"varchar",date:"date",timestamp:"timestamp_ntz",timestamptz:"timestamp_tz",mixed:"variant"},bigquery:{int:"int64",float:"float64",money:"numeric",bool:"bool",string:"string",date:"date",timestamp:"datetime",timestamptz:"timestamp",mixed:"json"},sqlserver:{int:"bigint",float:"float",money:"decimal(18,2)",bool:"bit",string:"nvarchar(max)",date:"date",timestamp:"datetime2",timestamptz:"datetimeoffset",mixed:"nvarchar(max)"}};
     return maps[dialect][k]||maps[dialect].string;
   }
   if(["postgres","snowflake","bigquery","sqlserver","avro","jsonschema","glue"].indexOf(target)<0)throw new Error("Unknown target '"+target+"' — choose postgres, snowflake, bigquery, sqlserver, avro, jsonschema or glue.");
   var out=[];
   if(target==="postgres"||target==="snowflake"||target==="bigquery"||target==="sqlserver"){
     var open="create table "+qi(tname,target)+" (";
     out.push(open);
     root.order.forEach(function(k,i){var f=root.fields[k];out.push("  "+qi(k,target)+" "+ddlType(f,f.sample,target)+(target==="bigquery"?(f.optional?"":""):"")+(i<root.order.length-1?",":""));});
     out.push(");");
     if(target==="bigquery")out.push("","-- BigQuery: add partition by the date/timestamp column and cluster by the","-- most-filtered key at CREATE time — retrofitting either means a table rebuild.");
   }else if(target==="avro"){
     var avroNestedN=0;
     function avroBase(kind){
       if(kind==="money")return {type:"bytes",logicalType:"decimal",precision:18,scale:2};
       return {int:"long",float:"double",bool:"boolean",string:"string",date:"string",timestamp:"string",timestamptz:"string",mixed:"string"}[kind]||"string";}
     function avroType(f,sampleVal){
       var base;
       if(f.kind==="array"){var ei=elemInfo(f,sampleVal);
         if(ei.kind==="object"){var sub=collect(ei.objs);base={type:"array",items:{type:"record",name:"Nested_"+(++avroNestedN),fields:sub.order.map(function(sk){var sf=sub.fields[sk];var fld={name:sk,type:avroType(sf,sf.sample)};if(sf.optional)fld.default=null;return fld;})}};}
         else if(ei.kind==="mixed")base={type:"array",items:ei.kinds.map(avroBase)};
         else base={type:"array",items:avroBase(ei.kind)};}
       else if(f.kind==="object"){var s3=collect(allValues(f,sampleVal).reduce(function(a,v){return a.concat(subObjects(v));},[]));base={type:"record",name:"Nested_"+(++avroNestedN),fields:s3.order.map(function(sk){var sf=s3.fields[sk];var fld={name:sk,type:avroType(sf,sf.sample)};if(sf.optional)fld.default=null;return fld;})};}
       else base=avroBase(f.kind);
       return f.optional?["null",base]:base;
     }
     var rec={type:"record",name:tname.replace(/\W/g,"_"),fields:root.order.map(function(k){var f=root.fields[k];var fld={name:k,type:avroType(f,f.sample)};if(f.optional)fld.default=null;return fld;})};
     rec.doc="Inferred from "+samples.length+" sample(s). Date/timestamp columns are plain strings — add logicalType (date / timestamp-millis) in the registry once you confirm the source format."+(warnings.length?" Warnings: "+warnings.join(" "):"");out.push(JSON.stringify(rec,null,2));
   }else if(target==="jsonschema"){
     function jsBase(kind){if(kind==="money")return {type:"number",multipleOf:0.01,description:"Money: decimal(18,2) in the warehouse — JSON has no decimal type, so validate scale at ingest."};
       if(kind==="mixed")return {};
       var r={type:{int:"integer",float:"number",bool:"boolean",string:"string",date:"string",timestamp:"string",timestamptz:"string"}[kind]||"string"};
       if(kind==="date")r.format="date";if(kind==="timestamp"||kind==="timestamptz")r.format="date-time";return r;}
     function jsType(f,sampleVal){
       if(f.kind==="array"){var ei=elemInfo(f,sampleVal);
         if(ei.kind==="object"){var sub=collect(ei.objs);var sp={};sub.order.forEach(function(sk){sp[sk]=jsType(sub.fields[sk],sub.fields[sk].sample);});return {type:"array",items:{type:"object",properties:sp}};}
         if(ei.kind==="mixed")return {type:"array",items:{anyOf:ei.kinds.map(jsBase)}};
         return {type:"array",items:jsBase(ei.kind)};}
       if(f.kind==="object"){var s4=collect(allValues(f,sampleVal).reduce(function(a,v){return a.concat(subObjects(v));},[]));var props={};s4.order.forEach(function(sk){props[sk]=jsType(s4.fields[sk],s4.fields[sk].sample);});return {type:"object",properties:props};}
       return jsBase(f.kind);
     }
     var props2={},req=[];root.order.forEach(function(k){props2[k]=jsType(root.fields[k],root.fields[k].sample);if(!root.fields[k].optional)req.push(k);});
     out.push(JSON.stringify({"$schema":"https://json-schema.org/draft/2020-12/schema",title:tname,description:"Inferred from "+samples.length+" sample(s)."+(warnings.length?" Warnings: "+warnings.join(" "):""),type:"object",properties:props2,required:req},null,2));
   }else if(target==="glue"){
     function glueBase(kind){return {int:"bigint",float:"double",money:"decimal(18,2)",bool:"boolean",string:"string",date:"date",timestamp:"timestamp",timestamptz:"timestamp",mixed:"string"}[kind]||"string";}
     function glueType(f,sampleVal){
       if(f.kind==="array"){var ei=elemInfo(f,sampleVal);
         if(ei.kind==="object"){var sub=collect(ei.objs);return "array<struct<"+sub.order.map(function(sk){return sk+":"+glueType(sub.fields[sk],sub.fields[sk].sample);}).join(",")+">>";}
         if(ei.kind==="mixed")return "array<uniontype<"+ei.kinds.map(glueBase).join(",")+">>";
         return "array<"+glueBase(ei.kind)+">";}
       if(f.kind==="object"){var s5=collect(allValues(f,sampleVal).reduce(function(a,v){return a.concat(subObjects(v));},[]));return "struct<"+s5.order.map(function(sk){return sk+":"+glueType(s5.fields[sk],s5.fields[sk].sample);}).join(",")+">";}
       return glueBase(f.kind);
     }
     var tableDef={Name:tname,StorageDescriptor:{Columns:root.order.map(function(k){return {Name:k,Type:glueType(root.fields[k],root.fields[k].sample)};}),Location:"s3://TODO-bucket/"+tname+"/",InputFormat:"org.apache.hadoop.mapred.TextInputFormat",OutputFormat:"org.apache.hadoop.hive.ql.io.HiveIgnoreKeyTextOutputFormat",SerdeInfo:{SerializationLibrary:"org.openx.data.jsonserde.JsonSerDe"}},PartitionKeys:[{Name:"dt",Type:"date"}]};
     tableDef.Description="CreateTable input for the Glue Data Catalog (aws glue create-table), inferred from "+samples.length+" sample(s). SerDe is JSON; for Parquet swap in the Parquet SerDe + InputFormat."+(warnings.length?" Warnings: "+warnings.join(" "):"");out.push(JSON.stringify(tableDef,null,2));
   }
   if(target==="postgres"||target==="snowflake"||target==="bigquery"||target==="sqlserver"){
     out.push("","-- Inferred from "+samples.length+" sample(s). Columns seen in every sample are the","-- reliable ones; anything optional above appeared in only some samples.");
     warnings.forEach(function(w){out.push("-- ⚠ "+w);});
   }
   return out.join("\n");
 }});
