/* Stackpile tool: text-repeater (Text). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("text-repeater",{id:"text-repeater",cat:"Text",name:"Text Repeater",desc:"Repeat a word, line or emoji-free string N times with the separator you choose (type \\n for new lines).",sample:"data",
 extras:'<div class="row"><div><label class="f" for="trN">Repeat count</label><input type="number" id="trN" value="5"></div><div><label class="f" for="trSep">Separator</label><input type="text" id="trSep" value=" "></div></div>',
 run:function(inp){var n=Math.min(10000,Math.max(1,parseInt(($("trN")&&$("trN").value),10)||1));var sep=(($("trSep")&&$("trSep").value)||" ");if(sep==="\\n")sep="\n";if(sep==="\\t")sep="\t";var parts=[];for(var i=0;i<n;i++)parts.push(inp.trim());return parts.join(sep);}});
