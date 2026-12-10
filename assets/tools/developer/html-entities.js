/* Stackpile tool: html-entities (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("html-entities",{id:"html-entities",cat:"Developer",name:"HTML Encode / Decode",desc:"Escape HTML special characters for safe embedding — or decode entities back to text.",
 sample:"<b>Tom & Jerry</b> \"quotes\"",
 extras:'<label class="check"><input type="checkbox" id="heDecode"> Decode instead of encode</label>',
 run:function(inp){if($("heDecode")&&$("heDecode").checked){var t=document.createElement("textarea");t.innerHTML=inp;return t.value;}return inp.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");}});
