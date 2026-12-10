/* Stackpile tool: yaml-codegen (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("yaml-codegen",{id:"yaml-codegen",cat:"Data & Formats",name:"YAML → Code — 9 Languages",desc:"Generate model classes from a YAML example — Java, C#, Dart, Objective-C, JavaScript, Python, Go, TypeScript or a JSON Schema. The YAML is parsed by this hub's own everyday-YAML parser (maps, lists, scalars), so deeply exotic YAML (anchors, multi-line documents) may need simplifying first — the tool reports what it cannot parse instead of guessing.",
 sample:"order_id: 1024\ncustomer: Asha\ntotal: 249.5\npaid: true\ntags:\n  - etl\n  - dbt\naddress:\n  city: Hyd\n  pin: 500081",
 extras:'<div class="row"><div><label class="f" for="ycLang">Language</label><select id="ycLang"><option value="java">Java</option><option value="csharp">C#</option><option value="dart">Dart</option><option value="objc">Objective-C</option><option value="javascript">JavaScript (JSDoc)</option><option value="python">Python</option><option value="go">Go</option><option value="typescript">TypeScript</option><option value="jsonschema">JSON Schema</option></select></div><div><label class="f" for="ycRoot">Root class name</label><input type="text" id="ycRoot" value="Root"></div></div>',
 run:function(inp){
   var obj=SPX.parseYAML(inp);
   if(!obj||typeof obj!=="object")throw new Error("The YAML needs to be a map (or a list of maps) at the top level.");
   var lang=($("ycLang")&&$("ycLang").value)||"java";
   var root=SPX.pascal((($("ycRoot")&&$("ycRoot").value)||"Root").trim()||"Root");
   return SPX.codegen(obj,lang,root);
 }});
