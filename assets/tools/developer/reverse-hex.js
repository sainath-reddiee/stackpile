/* Stackpile tool: reverse-hex (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("reverse-hex",{id:"reverse-hex",cat:"Developer",name:"Reverse Hex (Endian Swap)",desc:"Reverse the byte order of a hex string — the endianness swap you need when a little-endian dump meets a big-endian spec: 01020304 becomes 04030201. Odd nibbles and 0x prefixes are handled; anything that is not hex is reported, not guessed.",
 sample:"0x01020304A0B0",
 run:function(inp){
   var s=inp.trim().replace(/^0x/i,"").replace(/[\s:]/g,"");
   if(!s)throw new Error("Enter a hex string first.");
   if(!/^[0-9a-fA-F]+$/.test(s))throw new Error("That contains characters that are not hex digits.");
   if(s.length%2)s="0"+s;
   var bytes=[];
   for(var i=0;i<s.length;i+=2)bytes.push(s.slice(i,i+2).toUpperCase());
   return "Original: "+bytes.join(" ")+"\nReversed: "+bytes.slice().reverse().join(" ")+"\n\nAs one string: "+bytes.slice().reverse().join("")+"\nBytes: "+bytes.length;
 }});
