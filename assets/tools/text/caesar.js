/* Stackpile tool: caesar (Text). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("caesar",{id:"caesar",cat:"Text",name:"Caesar / ROT Cipher",desc:"Caesar-shift text by any amount (ROT13 included) — puzzles, obfuscation demos, encoding exercises.",
 sample:"Hello Data",
 extras:'<div class="row"><div><label class="f" for="czShift">Shift</label><input type="number" id="czShift" value="13" min="1" max="25"></div><div><label class="check" style="margin-top:34px"><input type="checkbox" id="czDec"> Decode (shift back)</label></div></div>',
 run:function(inp){var shift=parseInt(($("czShift")&&$("czShift").value)||"13",10)%26;if($("czDec")&&$("czDec").checked)shift=(26-shift)%26;return inp.replace(/[A-Za-z]/g,function(c){var b=c<="Z"?65:97;return String.fromCharCode((c.charCodeAt(0)-b+shift)%26+b);});}});
