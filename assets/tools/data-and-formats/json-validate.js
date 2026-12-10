/* Stackpile tool: json-validate (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("json-validate",{id:"json-validate",cat:"Data & Formats",name:"JSON Validator",desc:"Check JSON validity and report type, key count and depth — or the exact parse error.",
 sample:'{"warehouse":"COMPUTE_WH","credits":[1,2,3]}',
 run:function(inp){try{var o=JSON.parse(inp),keys=0,depth=0;function walk(v,d){if(d>depth)depth=d;if(v&&typeof v==="object"){Object.keys(v).forEach(function(k){keys++;walk(v[k],d+1);});}}walk(o,1);return "Valid JSON ✓\n\nTop-level type: "+(Array.isArray(o)?"array":"object")+"\nKeys / items counted: "+keys+"\nMax depth: "+depth+"\nCharacters: "+inp.length;}catch(e){return "Invalid JSON ✗\n\n"+e.message;}}});
