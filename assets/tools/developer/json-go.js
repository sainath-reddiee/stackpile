/* Stackpile tool: json-go (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("json-go",{id:"json-go",cat:"Developer",name:"JSON → Go Struct",desc:"Infer a Go struct with json tags from a JSON sample.",
 sample:'{"order_id":1024,"customer":"Asha","total":249.5}',
 run:function(inp){var data=JSON.parse(inp);if(Array.isArray(data))data=data[0]||{};function cap(s){return s.split("_").map(function(w){return w.charAt(0).toUpperCase()+w.slice(1);}).join("");}function t(v){if(v===null)return "interface{}";if(Array.isArray(v))return "[]"+(v.length?t(v[0]):"interface{}");if(typeof v==="boolean")return "bool";if(typeof v==="number")return (v%1===0)?"int64":"float64";if(typeof v==="object")return "map[string]interface{}";return "string";}return "type Record struct {\n"+Object.keys(data).map(function(k){return "\t"+cap(k)+" "+t(data[k])+" `json:\""+k+"\"`";}).join("\n")+"\n}";}});
