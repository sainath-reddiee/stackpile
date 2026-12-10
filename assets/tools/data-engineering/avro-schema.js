/* Stackpile tool: avro-schema (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("avro-schema",{id:"avro-schema",cat:"Data Engineering",name:"Avro Schema Generator",desc:"Infer an Apache Avro record schema from a JSON sample — Kafka payloads and schema-registry work.",
 sample:'{"order_id":1024,"customer":"Asha","total":249.5,"paid":true,"tags":["etl"]}',
 run:function(inp){
   var data=JSON.parse(inp);if(Array.isArray(data))data=data[0]||{};
   function avro(v){
     if(v===null)return ["null","string"];
     if(Array.isArray(v))return {type:"array",items:v.length?avro(v[0]):"string"};
     if(typeof v==="object"){return {type:"record",name:"Nested",fields:Object.keys(v).map(function(k){return {name:k,type:avro(v[k]),default:null};})};}
     if(typeof v==="boolean")return "boolean";
     if(typeof v==="number")return (v%1===0)?"long":"double";
     return "string";
   }
   var fields=Object.keys(data).map(function(k){var t=avro(data[k]);return {name:k,type:(t&&t.type==="record")?t:(Array.isArray(t)?t:t),default:null};});
   return JSON.stringify({type:"record",name:"GeneratedRecord",namespace:"com.example",fields:fields},null,2);
 }});
