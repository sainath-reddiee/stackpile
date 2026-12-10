/* Stackpile tool: json-schema (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("json-schema",{id:"json-schema",cat:"Data & Formats",name:"JSON Schema Generator",desc:"Infer a JSON Schema (types, required fields, nested objects) from any JSON payload — for API contracts and landing validation.",
 sample:'{"order_id":1024,"customer":"Asha","total":249.5,"paid":true,"tags":["etl"]}',
 run:function(inp){
   var data=JSON.parse(inp);
   function schema(v){
     if(v===null)return {type:"null"};
     if(Array.isArray(v))return {type:"array",items:v.length?schema(v[0]):{}};
     if(typeof v==="object"){var p={},req=[];Object.keys(v).forEach(function(k){p[k]=schema(v[k]);req.push(k);});return {type:"object",properties:p,required:req};}
     if(typeof v==="number")return {type:(v%1===0)?"integer":"number"};
     return {type:typeof v};
   }
   return JSON.stringify({"$schema":"https://json-schema.org/draft/2020-12/schema",title:"GeneratedSchema",type:"object",properties:(function(){var s=schema(Array.isArray(data)?(data[0]||{}):data);return s.properties||{};})(),required:(function(){var s=schema(Array.isArray(data)?(data[0]||{}):data);return s.required||[];})()},null,2);
 }});
