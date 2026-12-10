/* Stackpile tool: json-format (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("json-format",{id:"json-format",cat:"Data & Formats",name:"JSON Formatter",desc:"Format, validate or minify JSON. Invalid JSON reports the exact parse error.",
 sample:'{"warehouse":"COMPUTE_WH","credits":12.5,"tags":["etl","nightly"],"owner":{"team":"data","active":true}}',
 extras:'<label class="check"><input type="checkbox" id="optMinify"> Minify instead of formatting</label><label class="check"><input type="checkbox" id="optSort"> Sort keys alphabetically</label>',
 run:function(inp){
   var obj=JSON.parse(inp);
   if($("optMinify")&&$("optMinify").checked) return JSON.stringify(obj);
   if($("optSort")&&$("optSort").checked){ var sort=function(o){ if(Array.isArray(o))return o.map(sort); if(o&&typeof o==="object"){var r={};Object.keys(o).sort().forEach(function(k){r[k]=sort(o[k]);});return r;} return o;}; obj=sort(obj); }
   return JSON.stringify(obj,null,2);
 }});
