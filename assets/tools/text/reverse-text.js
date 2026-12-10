/* Stackpile tool: reverse-text (Text). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("reverse-text",{id:"reverse-text",cat:"Text",name:"Reverse Text & Lines",desc:"Reverse the characters, the line order, and each line — log tails, palindromes and quick flips.",
 sample:"pipelines\nwarehouse\ndbt",
 run:function(inp){
   var lines=inp.split("\n");
   return ["CHARACTERS REVERSED:",inp.split("").reverse().join(""),"","LINE ORDER REVERSED:",lines.slice().reverse().join("\n"),"","EACH LINE REVERSED:",lines.map(function(l){return l.split("").reverse().join("");}).join("\n")].join("\n");
 }});
