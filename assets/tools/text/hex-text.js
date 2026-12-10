/* Stackpile tool: hex-text (Text). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("hex-text",{id:"hex-text",cat:"Text",name:"Text ⇄ Hex",desc:"Convert text to hex bytes or decode hex back — payloads, hashes and protocol debugging.",
 sample:"data",
 extras:'<label class="check"><input type="checkbox" id="hxDecode"> Decode hex instead</label>',
 run:function(inp){if($("hxDecode")&&$("hxDecode").checked){var h=inp.replace(/\s+/g,"");var out="";for(var i=0;i<h.length;i+=2)out+=String.fromCharCode(parseInt(h.substr(i,2),16));return out;}return Array.from(new TextEncoder().encode(inp)).map(function(b){return b.toString(16).padStart(2,"0");}).join(" ");}});
