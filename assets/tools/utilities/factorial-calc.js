/* Stackpile tool: factorial-calc (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("factorial-calc",{id:"factorial-calc",cat:"Utilities",name:"Factorial Calculator (Exact)",desc:"Exact n! for large n — computed with big integers, so 100! comes out with every one of its 158 digits, plus the digit count and trailing zeros. Ordinary calculators quietly round these; this one cannot.",
 sample:"100",
 run:function(inp){
   var n=parseInt(inp.trim(),10);
   if(isNaN(n)||n<0)throw new Error("Enter a non-negative whole number.");
   if(n>5000)throw new Error("Up to 5000! — beyond that the output stops being readable (5000! already has 20,009 digits).");
   var r=1n;for(var i=2n;i<=BigInt(n);i++)r*=i;
   var s=r.toString();
   var zeros=0;for(var z=5;z<=n;z*=5)zeros+=Math.floor(n/z);
   return [n+"! = "+s,"","Digits: "+s.length.toLocaleString(),"Trailing zeros: "+zeros].join("\n");
 }});
