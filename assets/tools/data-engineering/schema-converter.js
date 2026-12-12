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
   function collect(objs){
     var fields={},order=[];
     objs.forEach(function(o){Object.keys(o).forEach(function(k){if(!fields[k]){fields[k]={kind:null,cnt:0,sample:o[k]};order.push(k);}fields[k].kind=mergeKind(fields[k].kind,kindOf(o[k]));fields[k].cnt++;if(fields[k].sample===null&&o[k]!==null)fields[k].sample=o[k];});});
     order.forEach(function(k){var f=fields[k];if(f.kind==="null"){warnings.push(k+": null in every sample — type unknown, emitted as string/text; verify against the source.");f.kind="string";}if(f.cnt<objs.length)f.optional=true;if(/price|amount|total|cost|balance|fee/i.test(k)&&f.kind==="float"){warnings.push(k+": looks like money but arrived as a float — emitted as decimal(18,2), not float/double.");f.kind="money";}if(f.kind==="string"&&typeof f.sample==="string"&&/^0\d+$/.test(f.sample))warnings.push(k+": numeric-looking string with a leading zero — kept as a string type on purpose (codes and PINs are not numbers).");});
     return {fields:fields,order:order,n:objs.length};
   }
   function subObjects(v){return (Array.isArray(v)?v:[v]).filter(function(x){return x&&typeof x==="object"&&!Array.isArray(x);});}
   var root=collect(samples);
   function ddlType(f,sampleVal,dialect){
     var k=f.kind;
     if(k==="array"){var elems=(Array.isArray(sampleVal)?sampleVal:[]);var ek=elems.length?kindOf(elems[0]):"string";if(ek==="object"){var sub=collect(subObjects(sampleVal));return dialect==="bigquery"?"array<struct<"+sub.order.map(function(sk){return qi(sk,"bigquery")+" "+ddlType(sub.fields[sk],sub.fields[sk].sample,"bigquery");}).join(", ")+">>":dialect==="postgres"?"jsonb":dialect==="snowflake"?"array":"nvarchar(max)";}
       var inner={int:"bigint",float:"double precision",bool:"boolean",string:"text",date:"date",timestamp:"timestamptz"}[ek]||"text";
       if(dialect==="postgres")return inner+"[]";if(dialect==="snowflake")return "array";if(dialect==="bigquery")return "array<"+({bigint:"int64","double precision":"float64",boolean:"bool",text:"string",date:"date",timestamptz:"timestamp"})[inner]+">";return "nvarchar(max)";}
     if(k==="object"){if(dialect==="bigquery"){var s2=collect(subObjects(sampleVal));return "struct<"+s2.order.map(function(sk){return qi(sk,"bigquery")+" "+ddlType(s2.fields[sk],s2.fields[sk].sample,"bigquery");}).join(", ")+">";}return dialect==="postgres"?"jsonb":dialect==="snowflake"?"variant":"nvarchar(max)";}
     var maps={postgres:{int:"bigint",float:"double precision",money:"decimal(18,2)",bool:"boolean",string:"text",date:"date",timestamp:"timestamp",timestamptz:"timestamptz",mixed:"jsonb"},snowflake:{int:"number(38,0)",float:"float",money:"number(18,2)",bool:"boolean",string:"varchar",date:"date",timestamp:"timestamp_ntz",timestamptz:"timestamp_tz",mixed:"variant"},bigquery:{int:"int64",float:"float64",money:"numeric",bool:"bool",string:"string",date:"date",timestamp:"datetime",timestamptz:"timestamp",mixed:"json"},sqlserver:{int:"bigint",float:"float",money:"decimal(18,2)",bool:"bit",string:"nvarchar(max)",date:"date",timestamp:"datetime2",timestamptz:"datetimeoffset",mixed:"nvarchar(max)"}};
     return maps[dialect][k]||maps[dialect].string;
   }
   var out=[];
   if(target==="postgres"||target==="snowflake"||target==="bigquery"||target==="sqlserver"){
     var open="create table "+qi(tname,target)+" (";
     out.push(open);
     root.order.forEach(function(k,i){var f=root.fields[k];out.push("  "+qi(k,target)+" "+ddlType(f,f.sample,target)+(target==="bigquery"?(f.optional?"":""):"")+(i<root.order.length-1?",":""));});
     out.push(");");
     if(target==="bigquery")out.push("","-- BigQuery: add partition by the date/timestamp column and cluster by the","-- most-filtered key at CREATE time — retrofitting either means a table rebuild.");
   }else if(target==="avro"){
     var avroNestedN=0;
     function avroType(f,sampleVal){
       if(f.kind==="array"){var elems=Array.isArray(sampleVal)?sampleVal:[];return {type:"array",items:elems.length?avroType({kind:kindOf(elems[0])},elems[0]):"string"};}
       if(f.kind==="object"){var s3=collect(subObjects(sampleVal));return {type:"record",name:"Nested_"+(++avroNestedN),fields:s3.order.map(function(sk){var sf=s3.fields[sk];var fld={name:sk,type:avroType(sf,sf.sample)};if(sf.optional)fld.default=null;return fld;})};}
       var base={int:"long",float:"double",bool:"boolean",string:"string",date:"string",timestamp:"string",mixed:"string"}[f.kind]||"string";
       return f.optional?["null",base]:base;
     }
     var rec={type:"record",name:tname.replace(/\W/g,"_"),fields:root.order.map(function(k){var f=root.fields[k];var fld={name:k,type:avroType(f,f.sample)};if(f.optional)fld.default=null;return fld;})};
     rec.doc="Inferred from "+samples.length+" sample(s). Date/timestamp columns are plain strings — add logicalType (date / timestamp-millis) in the registry once you confirm the source format."+(warnings.length?" Warnings: "+warnings.join(" "):"");out.push(JSON.stringify(rec,null,2));
   }else if(target==="jsonschema"){
     function jsType(f,sampleVal){
       if(f.kind==="array"){var elems=Array.isArray(sampleVal)?sampleVal:[];return {type:"array",items:elems.length?jsType({kind:kindOf(elems[0])},elems[0]):{}};}
       if(f.kind==="object"){var s4=collect(subObjects(sampleVal));var props={};s4.order.forEach(function(sk){props[sk]=jsType(s4.fields[sk],s4.fields[sk].sample);});return {type:"object",properties:props};}
       var base={int:"integer",float:"number",bool:"boolean",string:"string",mixed:"string"}[f.kind]||"string";var r={type:base};if(f.kind==="date")r.format="date";if(f.kind==="timestamp")r.format="date-time";return r;
     }
     var props2={},req=[];root.order.forEach(function(k){props2[k]=jsType(root.fields[k],root.fields[k].sample);if(!root.fields[k].optional)req.push(k);});
     out.push(JSON.stringify({"$schema":"https://json-schema.org/draft/2020-12/schema",title:tname,description:"Inferred from "+samples.length+" sample(s)."+(warnings.length?" Warnings: "+warnings.join(" "):""),type:"object",properties:props2,required:req},null,2));
   }else if(target==="glue"){
     function glueType(f,sampleVal){
       if(f.kind==="array"){var elems=Array.isArray(sampleVal)?sampleVal:[];return "array<"+(elems.length?glueType({kind:kindOf(elems[0])},elems[0]):"string")+">";}
       if(f.kind==="object"){var s5=collect(subObjects(sampleVal));return "struct<"+s5.order.map(function(sk){return sk+":"+glueType(s5.fields[sk],s5.fields[sk].sample);}).join(",")+">";}
       return {int:"bigint",float:"double",bool:"boolean",string:"string",date:"date",timestamp:"timestamp",mixed:"string"}[f.kind]||"string";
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
