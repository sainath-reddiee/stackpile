/* Stackpile tool: json-python (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("json-python",{id:"json-python",cat:"Developer",name:"JSON → Python Dataclass",desc:"Infer a Python @dataclass from a JSON sample — typed ingestion models in seconds.",
 sample:'{"order_id":1024,"customer":"Asha","total":249.5,"paid":true}',
 run:function(inp){var data=JSON.parse(inp);if(Array.isArray(data))data=data[0]||{};function t(v){if(v===null)return "Optional[Any]";if(Array.isArray(v))return "list";if(typeof v==="boolean")return "bool";if(typeof v==="number")return (v%1===0)?"int":"float";if(typeof v==="object")return "dict";return "str";}return "from dataclasses import dataclass\nfrom typing import Any, Optional\n\n@dataclass\nclass Record:\n"+Object.keys(data).map(function(k){return "    "+k+": "+t(data[k]);}).join("\n");}});
