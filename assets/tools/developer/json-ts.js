/* Stackpile tool: json-ts (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("json-ts",{id:"json-ts",cat:"Developer",name:"JSON → TypeScript Interface",desc:"Infer a TypeScript interface from a JSON sample — API contracts without hand-typing every field.",
 sample:'{"order_id":1024,"customer":"Asha","total":249.5,"paid":true,"tags":["etl"],"address":{"city":"Hyderabad"}}',
 run:function(inp){var data=JSON.parse(inp);if(Array.isArray(data))data=data[0]||{};function t(v){if(v===null)return "unknown";if(Array.isArray(v))return (v.length?t(v[0]):"unknown")+"[]";if(typeof v==="object")return "{\n"+Object.keys(v).map(function(k){return "  "+k+": "+t(v[k])+";";}).join("\n")+"\n}";return typeof v;}return "interface Root {\n"+Object.keys(data).map(function(k){return "  "+k+": "+t(data[k])+";";}).join("\n")+"\n}";}});
