/* Stackpile tool: inflation-calc (Business & Finance). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("inflation-calc",{id:"inflation-calc",cat:"Business & Finance",name:"Inflation Calculator",desc:"What today's money becomes — and what a future amount is really worth — at a steady inflation rate.",sample:"",
 extras:'<div class="row"><div><label class="f" for="ifA">Amount today (₹)</label><input type="number" id="ifA" value="100000"></div><div><label class="f" for="ifR">Inflation (% / year)</label><input type="number" id="ifR" value="6" step="0.1"></div><div><label class="f" for="ifY">Years</label><input type="number" id="ifY" value="10"></div></div>',
 noInput:true,
 run:function(){var A=parseFloat($("ifA").value)||0,R=(parseFloat($("ifR").value)||0)/100,Y=parseFloat($("ifY").value)||0;var f=Math.pow(1+R,Y);function inr(x){return "₹"+Math.round(x).toLocaleString("en-IN");}return ["In "+Y+" years you will need "+inr(A*f)+" to buy what "+inr(A)+" buys today.","And "+inr(A)+" received in "+Y+" years will feel like "+inr(A/f)+" today.","Purchasing power lost: "+((1-1/f)*100).toFixed(1)+"%"].join("\n");}});
