/* Stackpile tool: text-binary (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("text-binary",{id:"text-binary",cat:"Developer",name:"Text ⇄ Binary / Octal",desc:"Encode text as binary or octal byte values, or decode them back — protocol and encoding debugging.",
 sample:"data",
 extras:'<div class="row"><div><label class="f" for="tbMode">Mode</label><select id="tbMode"><option value="enc-bin">Encode → Binary</option><option value="dec-bin">Decode Binary → Text</option><option value="enc-oct">Encode → Octal</option><option value="dec-oct">Decode Octal → Text</option></select></div></div>',
 run:function(inp){
   var mode=($("tbMode")&&$("tbMode").value)||"enc-bin",bytes=Array.from(new TextEncoder().encode(inp));
   if(mode==="enc-bin")return bytes.map(function(b){return b.toString(2).padStart(8,"0");}).join(" ");
   if(mode==="enc-oct")return bytes.map(function(b){return b.toString(8).padStart(3,"0");}).join(" ");
   var parts=inp.trim().split(/\s+/).filter(Boolean),base=mode==="dec-bin"?2:8;
   var arr=parts.map(function(p){return parseInt(p,base);});
   return new TextDecoder().decode(new Uint8Array(arr));
 }});
