/* Stackpile tool: json-diff (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("json-diff",{id:"json-diff",cat:"Data & Formats",name:"JSON Diff",desc:"Compare two JSON documents leaf-by-leaf: added, removed and changed paths — config and payload reviews.",
 sample:'{"name":"etl","retries":2,"owner":"data"}',
 extras:'<label class="f" for="optB">Second JSON (compare against)</label><textarea id="optB">{"name":"etl","retries":3,"schedule":"0 2 * * *"}</textarea>',
 run:function(inp){
   var a=JSON.parse(inp),b=JSON.parse(($("optB")&&$("optB").value)||"{}"),fa={},fb={};
   function flat(o,p,out){if(o&&typeof o==="object"&&!Array.isArray(o)){Object.keys(o).forEach(function(k){flat(o[k],p?p+"."+k:k,out);});}else if(Array.isArray(o)){o.forEach(function(v,i){flat(v,p+"["+i+"]",out);});}else out[p]=o;}
   flat(a,"",fa);flat(b,"",fb);var out=[];
   Object.keys(fb).forEach(function(k){if(!(k in fa))out.push("+ ADDED   "+k+" = "+JSON.stringify(fb[k]));});
   Object.keys(fa).forEach(function(k){if(!(k in fb))out.push("- REMOVED "+k+" = "+JSON.stringify(fa[k]));else if(JSON.stringify(fa[k])!==JSON.stringify(fb[k]))out.push("~ CHANGED "+k+": "+JSON.stringify(fa[k])+" → "+JSON.stringify(fb[k]));});
   return out.length?out.join("\n"):"No differences — the two documents are identical at every leaf.";
 }});
