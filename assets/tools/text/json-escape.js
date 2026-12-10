/* Stackpile tool: json-escape (Text). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("json-escape",{id:"json-escape",cat:"Text",name:"JSON String Escape / Unescape",desc:"Escape text into a JSON string literal (quotes, newlines, tabs) for embedding in payloads and configs — or unescape one back to raw text.",
 sample:"He said \"ship it\"\nand the pipeline\tran",
 extras:'<label class="check"><input type="checkbox" id="jeUn"> Unescape instead (JSON string → raw text)</label>',
 run:function(inp){
   if($("jeUn")&&$("jeUn").checked){
     var t=inp.trim();
     if(t.charAt(0)==='"'){try{return JSON.parse(t);}catch(e){throw new Error("Not a valid JSON string literal: "+e.message);}}
     return t.replace(/\\n/g,"\n").replace(/\\t/g,"\t").replace(/\\r/g,"\r").replace(/\\"/g,'"').replace(/\\\\/g,"\\");
   }
   return JSON.stringify(inp);
 }});
