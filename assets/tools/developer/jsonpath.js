/* Stackpile tool: jsonpath (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("jsonpath",{id:"jsonpath",cat:"Developer",name:"JSONPath Tester (subset)",desc:"Walk a JSON document with a simple path — $.users[0].name — and see the value, with a helpful error when the path breaks. Subset only: dot keys and [index], no filters or wildcards.",
 sample:'{"users":[{"name":"Asha","role":"Data Engineer"},{"name":"Ravi","role":"Architect"}],"meta":{"count":2}}',
 extras:'<label class="f" for="jpPath">Path</label><input type="text" id="jpPath" value="$.users[0].name">',
 run:function(inp){
   var obj=JSON.parse(inp);
   var path=(($("jpPath")&&$("jpPath").value)||"$").trim();
   var tokens=path.replace(/^\$\.?/,"").replace(/\[(\d+)\]/g,".$1").replace(/\['([^']+)'\]/g,".$1").replace(/\["([^"]+)"\]/g,".$1").split(".").filter(function(t){return t!=="";});
   var cur=obj,walked="$";
   for(var i=0;i<tokens.length;i++){
     if(cur===null||cur===undefined||typeof cur!=="object")throw new Error("Path breaks at "+walked+" — that value is not an object/array.");
     if(!(tokens[i] in cur))throw new Error("Key \""+tokens[i]+"\" not found at "+walked+". Available: "+Object.keys(cur).slice(0,12).join(", "));
     cur=cur[tokens[i]]; walked+="."+tokens[i];
   }
   return (typeof cur==="object"?JSON.stringify(cur,null,2):String(cur))+"\n\n-- value at "+walked;
 }});
