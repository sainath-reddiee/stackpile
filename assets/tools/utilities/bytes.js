/* Stackpile tool: bytes (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("bytes",{id:"bytes",cat:"Utilities",name:"File Size Converter",desc:"Convert between bytes, KB, MB, GB and TB — decimal and binary (KiB, MiB, GiB) both shown.",
 sample:"1073741824",
 run:function(inp){
   var v=parseFloat(inp.replace(/,/g,""));
   if(isNaN(v))throw new Error("Enter a size in bytes, e.g. 1073741824.");
   function f(x){return x.toLocaleString(undefined,{maximumFractionDigits:3});}
   return ["Bytes: "+f(v),"KB (1000):  "+f(v/1e3)+"   KiB (1024): "+f(v/1024),"MB:  "+f(v/1e6)+"   MiB: "+f(v/1048576),"GB:  "+f(v/1e9)+"   GiB: "+f(v/1073741824),"TB:  "+f(v/1e12)+"   TiB: "+f(v/1099511627776)].join("\n");
 }});
