/* Stackpile tool: xml-codegen (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("xml-codegen",{id:"xml-codegen",cat:"Data & Formats",name:"XML → Code — 9 Languages",desc:"Generate model classes from an XML example — Java, C#, Dart, Objective-C, JavaScript, Python, Go, TypeScript or a JSON Schema. Attributes become @-prefixed fields, repeated elements become lists, and text content lands in #text. Types are inferred from the example's values, so feed it a representative document.",
 sample:"<order><id>1024</id><customer>Asha</customer><total>249.5</total><paid>true</paid><item><sku>A-1</sku><qty>2</qty></item><item><sku>B-2</sku><qty>1</qty></item></order>",
 extras:'<div class="row"><div><label class="f" for="xcLang">Language</label><select id="xcLang"><option value="java">Java</option><option value="csharp">C#</option><option value="dart">Dart</option><option value="objc">Objective-C</option><option value="javascript">JavaScript (JSDoc)</option><option value="python">Python</option><option value="go">Go</option><option value="typescript">TypeScript</option><option value="jsonschema">JSON Schema</option></select></div><div><label class="f" for="xcRoot">Root class name (blank = root element)</label><input type="text" id="xcRoot" value=""></div></div>',
 run:function(inp){
   var obj=SPX.xmlToObj(inp);
   var rootKey=Object.keys(obj)[0];
   var lang=($("xcLang")&&$("xcLang").value)||"java";
   var root=(($("xcRoot")&&$("xcRoot").value)||"").trim()||SPX.pascal(rootKey);
   var val=obj[rootKey];
   if(!val||typeof val!=="object"||Array.isArray(val))throw new Error("The root element needs child elements or attributes to generate classes from.");
   return SPX.codegen(val,lang,root);
 }});
