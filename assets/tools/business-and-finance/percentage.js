/* Stackpile tool: percentage (Business & Finance). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("percentage",{id:"percentage",cat:"Business & Finance",name:"Percentage Calculator",desc:"The three percentage questions: what is X% of Y, X is what % of Y, and the % change from X to Y.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="pctA">First number (X)</label><input type="number" id="pctA" value="250"></div><div><label class="f" for="pctB">Second number (Y)</label><input type="number" id="pctB" value="1000"></div></div>',
 noInput:true,
 run:function(){
   var a=parseFloat($("pctA").value),b=parseFloat($("pctB").value);
   if(isNaN(a)||isNaN(b)||b===0)throw new Error("Enter two numbers; the second cannot be zero.");
   return [a+"% of "+b+" = "+(a/100*b).toLocaleString(),a+" is "+(a/b*100).toFixed(2)+"% of "+b,"Change from "+a+" to "+b+": "+(((b-a)/a)*100).toFixed(2)+"%"].join("\n");
 }});
