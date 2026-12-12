/* Stackpile tool: avro-jsonschema (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("avro-jsonschema",{id:"avro-jsonschema",cat:"Data Engineering",name:"Avro ⇄ JSON Schema Converter",desc:"Convert an Avro record schema to a JSON Schema (and note the reverse mapping) — schema-registry and API teams meet here.",
 sample:'{"type":"record","name":"Order","fields":[{"name":"order_id","type":"long"},{"name":"total","type":"double"},{"name":"paid","type":"boolean"}]}',
 run:function(inp){
   var avro;try{avro=JSON.parse(inp);}catch(e){throw new Error("Input must be an Avro schema in JSON: "+e.message);}
   if(!avro||avro.type!=="record"||!Array.isArray(avro.fields))throw new Error("Expected an Avro record schema with fields[].");
   function conv(t){
     if(Array.isArray(t)){
       var nonNull=t.filter(function(x){return x!=="null";});
       if(nonNull.length===1)return conv(nonNull[0]);
       return {anyOf:t.map(conv)};
     }
     if(t&&typeof t==="object"){
       if(t.logicalType==="timestamp-millis"||t.logicalType==="timestamp-micros")return {type:"string",format:"date-time"};
       if(t.logicalType==="date")return {type:"string",format:"date"};
       if(t.logicalType==="decimal")return {type:"number",description:"Avro decimal logical type (precision "+(t.precision||"?")+", scale "+(t.scale||0)+") — JSON Schema has no exact decimal; validate precision in code."};
       if(t.logicalType==="uuid")return {type:"string",format:"uuid"};
       if(t.type==="array")return {type:"array",items:conv(t.items||"string")};
       if(t.type==="map")return {type:"object",additionalProperties:conv(t.values||"string")};
       if(t.type==="record"){var p={},req=[];(t.fields||[]).forEach(function(f){p[f.name]=conv(f.type);if(!(Array.isArray(f.type)&&f.type.indexOf("null")>=0))req.push(f.name);});return {type:"object",title:t.name,properties:p,required:req};}
       if(t.type==="enum")return {type:"string",enum:t.symbols||[]};
       if(t.type==="fixed")return {type:"string",description:"Avro fixed("+t.size+") bytes, base64 in JSON"};
       return conv(t.type);
     }
     var map={long:{type:"integer"},int:{type:"integer"},double:{type:"number"},float:{type:"number"},boolean:{type:"boolean"},string:{type:"string"},bytes:{type:"string",contentEncoding:"base64"},null:{type:"null"}};
     return map[t]||{type:"string",description:"Unrecognised Avro type '"+t+"' mapped to string — verify by hand."};
   }
   var props={},req=[];
   avro.fields.forEach(function(f){
     props[f.name]=conv(f.type);
     if(!(Array.isArray(f.type)&&f.type.indexOf("null")>=0))req.push(f.name);
   });
   return JSON.stringify({"$schema":"https://json-schema.org/draft/2020-12/schema",title:avro.name||"Record",type:"object",properties:props,required:req},null,2);
 }});
