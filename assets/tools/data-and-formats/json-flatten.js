/* Stackpile tool: json-flatten (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("json-flatten",{id:"json-flatten",cat:"Data & Formats",name:"JSON Flatten / Unflatten",desc:"Flatten nested JSON to dot-path keys (a.b.c) for CSV and warehouse landing — or unflatten it back.",
 sample:'{"order":{"id":1024,"customer":{"name":"Asha","city":"Hyderabad"}}}',
 extras:'<label class="check"><input type="checkbox" id="jfUnflat"> Unflatten instead (dot-path JSON → nested)</label>',
 run:function(inp){
   var o=JSON.parse(inp);
   if($("jfUnflat")&&$("jfUnflat").checked){var root={};Object.keys(o).forEach(function(k){var parts=k.split("."),cur=root;parts.forEach(function(p,i){if(i===parts.length-1)cur[p]=o[k];else{if(!cur[p]||typeof cur[p]!=="object")cur[p]={};cur=cur[p];}});});return JSON.stringify(root,null,2);}
   var out={};function flat(v,p){if(v&&typeof v==="object"&&!Array.isArray(v)){Object.keys(v).forEach(function(k){flat(v[k],p?p+"."+k:k);});}else out[p]=v;}
   flat(o,"");return JSON.stringify(out,null,2);
 }});
