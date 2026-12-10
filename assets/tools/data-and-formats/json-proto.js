/* Stackpile tool: json-proto (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("json-proto",{id:"json-proto",cat:"Data & Formats",name:"JSON → Protobuf Schema",desc:"Infer a proto3 message from a JSON example: strings, int64 / double by shape, bools, nested messages named after their keys, and repeated fields for arrays. Field numbers follow the key order of your example — re-order before you ship it, because in protobuf the numbers are the contract.",
 sample:'{"order_id":1024,"customer":"Asha","total":249.5,"paid":true,"tags":["etl"],"address":{"city":"Hyd","pin":500081}}',
 extras:'<label class="f" for="jpName">Message name</label><input type="text" id="jpName" value="Root">',
 run:function(inp){
   var obj;
   try{obj=JSON.parse(inp);}catch(e){throw new Error("Invalid JSON: "+e.message);}
   if(Array.isArray(obj))obj=obj[0];
   if(!obj||typeof obj!=="object")throw new Error("The top level needs to be a JSON object (or an array of objects).");
   var rootName=SPX.pascal((($("jpName")&&$("jpName").value)||"Root").trim()||"Root");
   var messages=[],seen={};
   function typeOfVal(v,key){
     if(Array.isArray(v)){
       var inner=v.length?v[0]:null;
       return "repeated "+typeOfVal(inner,key).replace(/^repeated /,"");
     }
     if(v===null)return "string";
     if(typeof v==="object"){
       var nm=SPX.pascal(key);
       build(v,nm);
       return nm;
     }
     if(typeof v==="number")return v%1===0?"int64":"double";
     if(typeof v==="boolean")return "bool";
     return "string";
   }
   function build(o,name){
     if(seen[name])return;
     seen[name]=1;
     var fields=Object.keys(o).map(function(k,idx){return "  "+typeOfVal(o[k],k)+" "+k+" = "+(idx+1)+";";});
     messages.push({name:name,fields:fields});
   }
   build(obj,rootName);
   var ordered=messages.filter(function(m){return m.name===rootName;}).concat(messages.filter(function(m){return m.name!==rootName;}));
   return 'syntax = "proto3";\n\n'+ordered.map(function(m){return "message "+m.name+" {\n"+m.fields.join("\n")+"\n}";}).join("\n\n");
 }});
