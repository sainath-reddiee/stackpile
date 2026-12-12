/* Stackpile tool: avro-schema (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("avro-schema",{id:"avro-schema",cat:"Data Engineering",name:"Avro Schema Generator",desc:"Infer an Apache Avro record schema from a JSON sample — Kafka payloads and schema-registry work.",
 sample:'{"order_id":1024,"customer":"Asha","total":249.5,"paid":true,"tags":["etl"]}',
 run:function(inp){
   var data=JSON.parse(inp);if(Array.isArray(data))data=data[0]||{};
   if(!data||typeof data!=="object")throw new Error("Paste a JSON object (or an array of objects) to infer the schema from.");
   var recSeq=0;
   function field(name,v){
     var t=avro(v,name);
     var f={name:name,type:t};
     if(Array.isArray(t)&&t[0]==="null")f.default=null;
     return f;
   }
   function avro(v,hint){
     if(v===null)return ["null","string"];
     if(Array.isArray(v))return {type:"array",items:v.length?avro(v[0],hint):"string"};
     if(typeof v==="object"){
       recSeq++;
       var base=String(hint||"Nested").replace(/[^A-Za-z0-9_]/g,"_");
       if(!/^[A-Za-z_]/.test(base))base="N_"+base;
       var nm=base.charAt(0).toUpperCase()+base.slice(1)+"Record"+(recSeq>1?recSeq:"");
       return {type:"record",name:nm,fields:Object.keys(v).map(function(k){return field(k,v[k]);})};
     }
     if(typeof v==="boolean")return "boolean";
     if(typeof v==="number")return (v%1===0)?"long":"double";
     return "string";
   }
   var fields=Object.keys(data).map(function(k){return field(k,data[k]);});
   return JSON.stringify({type:"record",name:"GeneratedRecord",namespace:"com.example",fields:fields},null,2);
 }});
