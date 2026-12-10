/* Stackpile tool: modulo-calc (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("modulo-calc",{id:"modulo-calc",cat:"Utilities",name:"Modulo Calculator",desc:"Modulo done carefully: the mathematical mod (always the divisor's sign — what clock arithmetic and hashing want), the programming remainder (truncated, what % gives in JS/C), and both quotients, side by side so the negative-number surprise stops being one.",
 sample:"",noInput:true,
 extras:'<div class="row"><div><label class="f" for="mdA">Dividend (a)</label><input type="number" id="mdA" value="-17" step="any"></div><div><label class="f" for="mdB">Divisor (b)</label><input type="number" id="mdB" value="5" step="any"></div></div>',
 run:function(){
   var a=parseFloat(($("mdA")&&$("mdA").value)||"0"),b=parseFloat(($("mdB")&&$("mdB").value)||"0");
   if(!b)throw new Error("The divisor cannot be zero.");
   var mod=((a%b)+b)%b,qFloor=Math.floor(a/b),rem=a-Math.trunc(a/b)*b,qTrunc=Math.trunc(a/b);
   return ["a = "+a+" · b = "+b,"","Mathematical modulo:  a mod b = "+mod+"   (quotient ⌊a/b⌋ = "+qFloor+")","Programming remainder: a % b = "+rem+"   (quotient trunc(a/b) = "+qTrunc+")","","They agree until a goes negative: -17 mod 5 is 3 (you land inside the cycle), while -17 % 5 is -2 in JS, C and Java. Python's % is the mathematical one."].join("\n");
 }});
