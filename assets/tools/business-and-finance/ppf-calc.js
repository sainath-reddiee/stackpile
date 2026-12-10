/* Stackpile tool: ppf-calc (Business & Finance). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("ppf-calc",{id:"ppf-calc",cat:"Business & Finance",name:"PPF Calculator",desc:"Public Provident Fund projection for a yearly deposit — 15-year term, government-set rate. Deposits assumed at the start of each financial year, which is how you maximise PPF interest in real life too.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="ppfA">Yearly deposit (₹)</label><input type="number" id="ppfA" value="150000"></div><div><label class="f" for="ppfY">Years</label><input type="number" id="ppfY" value="15"></div><div><label class="f" for="ppfR">Rate (% p.a.)</label><input type="number" id="ppfR" value="7.1" step="0.1"></div></div>',
 noInput:true,
 run:function(){
   var A=parseFloat($("ppfA").value)||0,y=Math.max(1,Math.round(parseFloat($("ppfY").value)||15)),i=(parseFloat($("ppfR").value)||0)/100;
   if(!A)throw new Error("Enter a yearly deposit.");
   if(A>150000)throw new Error("PPF caps deposits at ₹1,50,000 per financial year — amounts above that earn no interest and must be withdrawn.");
   var fv=A*((Math.pow(1+i,y)-1)/i)*(1+i),inv=A*y;
   function inr(x){return "₹"+Math.round(x).toLocaleString("en-IN");}
   return ["Invested:       "+inr(inv),"Interest:       "+inr(fv-inv),"Maturity value: "+inr(fv),"","Rate used: "+(i*100).toFixed(1)+"% — PPF's rate is set by the government every quarter (it has been 7.1% since April 2020); edit the field if it changes. Projection assumes the deposit lands before 5 April each year; real PPF interest is calculated monthly on the minimum balance between the 5th and month-end, so mid-year deposits earn slightly less."].join("\n");
 }});
