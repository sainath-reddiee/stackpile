/* Stackpile tool: emi (Business & Finance). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("emi",{id:"emi",cat:"Business & Finance",name:"Loan EMI Calculator",desc:"Monthly EMI, total interest and total payable for a loan — home, car or personal.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="emiP">Loan amount (₹)</label><input type="number" id="emiP" value="1000000"></div><div><label class="f" for="emiR">Annual interest (%)</label><input type="number" id="emiR" value="9" step="0.1"></div><div><label class="f" for="emiN">Tenure (months)</label><input type="number" id="emiN" value="60"></div></div>',
 noInput:true,
 run:function(){
   var P=parseFloat($("emiP").value),r=(parseFloat($("emiR").value)||0)/1200,n=parseInt($("emiN").value,10);
   if(!P||!n)throw new Error("Enter a loan amount and tenure.");
   var emi=r>0?P*r*Math.pow(1+r,n)/(Math.pow(1+r,n)-1):P/n,total=emi*n;
   function fmt(x){return "₹"+Math.round(x).toLocaleString("en-IN");}
   return ["Monthly EMI:    "+fmt(emi),"Total payable:  "+fmt(total),"Total interest: "+fmt(total-P)].join("\n");
 }});
