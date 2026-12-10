/* Stackpile tool: case (Text). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("case",{id:"case",cat:"Text",name:"Case Converter",desc:"Convert identifiers between snake_case, camelCase, PascalCase, kebab-case and more — one paste, every style, including aLtErNaTiNg mocking case.",
 sample:"monthly warehouse credits report",
 run:function(inp){
   var words=inp.trim().replace(/([a-z])([A-Z])/g,"$1 $2").split(/[\s_\-]+/).filter(Boolean).map(function(w){return w.toLowerCase();});
   if(!words.length) throw new Error("Enter some text first.");
   var cap=function(w){return w.charAt(0).toUpperCase()+w.slice(1);};
   var altI=0,alt=inp.replace(/[A-Za-z]/g,function(ch){var up=(altI++%2===1);return up?ch.toUpperCase():ch.toLowerCase();});
   var sentence=words.join(" ");sentence=sentence.charAt(0).toUpperCase()+sentence.slice(1);
   return ["snake_case:    "+words.join("_"),"kebab-case:    "+words.join("-"),"camelCase:     "+words[0]+words.slice(1).map(cap).join(""),"PascalCase:    "+words.map(cap).join(""),"CONSTANT_CASE: "+words.join("_").toUpperCase(),"dot.case:      "+words.join("."),"path/case:     "+words.join("/"),"Title Case:    "+words.map(cap).join(" "),"Sentence case: "+sentence,"UPPERCASE:     "+inp.trim().toUpperCase(),"lowercase:     "+inp.trim().toLowerCase(),"aLtErNaTiNg:   "+alt].join("\n");
 }});
