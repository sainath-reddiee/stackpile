/* Stackpile tool: vertical-text (Text). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("vertical-text",{id:"vertical-text",cat:"Text",name:"Vertical Text Generator",desc:"Stack text vertically, one character per line — for narrow banners, spine labels, social posts and the classic acrostic look. Each input line becomes its own column block, separated by a blank line.",
 sample:"STACK",
 extras:'<label class="check"><input type="checkbox" id="vtSpaces"> Keep spaces as blank lines</label>',
 run:function(inp){
   if(!inp.trim())throw new Error("Type some text first.");
   var keepSpaces=$("vtSpaces")&&$("vtSpaces").checked;
   return inp.split("\n").map(function(line){
     return Array.from(line).map(function(ch){
       if(ch===" ")return keepSpaces?"":"·";
       return ch;
     }).join("\n");
   }).join("\n\n");
 }});
