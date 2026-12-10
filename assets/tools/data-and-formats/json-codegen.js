/* Stackpile tool: json-codegen (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("json-codegen",{id:"json-codegen",cat:"Data & Formats",name:"JSON → Code — Java · C# · Dart · Objective-C · JavaScript",desc:"Generate model classes from a JSON example in the five languages the dedicated generators do not cover: Java POJOs, C# classes, Dart classes, Objective-C interfaces and JavaScript classes with JSDoc typedefs. Nested objects become their own classes, named after their keys. (Python, Go, TypeScript and JSON Schema have their own generators in this hub.)",
 sample:'{"order_id":1024,"customer":"Asha","total":249.5,"paid":true,"tags":["etl"],"address":{"city":"Hyd","pin":500081}}',
 extras:'<div class="row"><div><label class="f" for="jcLang">Language</label><select id="jcLang"><option value="java">Java</option><option value="csharp">C#</option><option value="dart">Dart</option><option value="objc">Objective-C</option><option value="javascript">JavaScript (JSDoc)</option></select></div><div><label class="f" for="jcRoot">Root class name</label><input type="text" id="jcRoot" value="Root"></div></div>',
 run:function(inp){
   var obj;
   try{obj=JSON.parse(inp);}catch(e){throw new Error("Invalid JSON: "+e.message);}
   var lang=($("jcLang")&&$("jcLang").value)||"java";
   var root=SPX.pascal((($("jcRoot")&&$("jcRoot").value)||"Root").trim()||"Root");
   return SPX.codegen(obj,lang,root);
 }});
