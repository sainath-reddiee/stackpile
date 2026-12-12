/* Stackpile tool: json-schema (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("json-schema",{id:"json-schema",cat:"Data & Formats",name:"JSON Schema Generator",desc:"Infer a JSON Schema (types, required fields, nested objects) from any JSON payload — for API contracts and landing validation.",
 sample:'{"order_id":1024,"customer":"Asha","total":249.5,"paid":true,"tags":["etl"]}',
 run:function(inp){
   var data;try{data=JSON.parse(inp);}catch(e){throw new Error("Input must be valid JSON: "+e.message);}
   function merge(a,b){
     if(!a)return b;if(!b)return a;
     if(a.type!==b.type){
       if((a.type==="integer"&&b.type==="number")||(a.type==="number"&&b.type==="integer"))return {type:"number"};
       var types=[];
       [a,b].forEach(function(s){(Array.isArray(s.type)?s.type:[s.type]).forEach(function(t){if(types.indexOf(t)<0)types.push(t);});});
       return {type:types};
     }
     if(a.type==="object"){
       var p={},req=(a.required||[]).filter(function(k){return (b.required||[]).indexOf(k)>=0;});
       Object.keys(a.properties||{}).forEach(function(k){p[k]=a.properties[k];});
       Object.keys(b.properties||{}).forEach(function(k){p[k]=p[k]?merge(p[k],b.properties[k]):b.properties[k];});
       return {type:"object",properties:p,required:req};
     }
     if(a.type==="array")return {type:"array",items:merge(a.items||{},b.items||{})};
     return a;
   }
   function schema(v){
     if(v===null)return {type:"null"};
     if(Array.isArray(v)){
       var items=null;
       v.forEach(function(el){items=merge(items,schema(el));});
       return {type:"array",items:items||{}};
     }
     if(typeof v==="object"){var p={},req=[];Object.keys(v).forEach(function(k){p[k]=schema(v[k]);req.push(k);});return {type:"object",properties:p,required:req};}
     if(typeof v==="number")return {type:(v%1===0)?"integer":"number"};
     return {type:typeof v};
   }
   var top;
   if(Array.isArray(data)){
     top=null;
     data.forEach(function(el){top=merge(top,schema(el));});
     top=top||{type:"object",properties:{},required:[]};
   }else top=schema(data);
   if(top.type!=="object")return JSON.stringify(Object.assign({"$schema":"https://json-schema.org/draft/2020-12/schema",title:"GeneratedSchema"},top),null,2);
   return JSON.stringify({"$schema":"https://json-schema.org/draft/2020-12/schema",title:"GeneratedSchema",type:"object",properties:top.properties||{},required:top.required||[]},null,2);
 }});
