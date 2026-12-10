/* Stackpile tool: log-calc (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("log-calc",{id:"log-calc",cat:"Utilities",name:"Logarithm Calculator",desc:"Logarithms in any base, plus the three that have their own names — ln (base e), log₂ and log₁₀ — with the change-of-base shown so the number is never a black box.",
 sample:"",noInput:true,
 extras:'<div class="row"><div><label class="f" for="lgVal">Value (x)</label><input type="number" id="lgVal" value="1000" min="0" step="any"></div><div><label class="f" for="lgBase">Base (b)</label><input type="number" id="lgBase" value="10" min="0" step="any"></div></div>',
 run:function(){
   var x=parseFloat(($("lgVal")&&$("lgVal").value)||"0"),b=parseFloat(($("lgBase")&&$("lgBase").value)||"0");
   if(!(x>0))throw new Error("The value must be greater than 0 — logs of 0 and negatives are not real numbers.");
   if(!(b>0)||b===1)throw new Error("The base must be greater than 0 and not 1.");
   function f(v){return v.toLocaleString(undefined,{maximumFractionDigits:8});}
   return ["log_"+b+"("+x+") = "+f(Math.log(x)/Math.log(b)),"","ln("+x+") = "+f(Math.log(x))+"  (base e)","log₂("+x+") = "+f(Math.log2(x)),"log₁₀("+x+") = "+f(Math.log10(x)),"","Change of base: log_b(x) = ln(x) / ln(b) = "+f(Math.log(x))+" / "+f(Math.log(b))+"."].join("\n");
 }});
