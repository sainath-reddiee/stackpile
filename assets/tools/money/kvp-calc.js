/* Stackpile tool: kvp-calc (Money). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("kvp-calc",{id:"kvp-calc",cat:"Money",name:"KVP Calculator",desc:"Kisan Vikas Patra: how a lump sum grows and how long it takes to double at the notified rate.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="kvP">Investment (Rs)</label><input type="number" id="kvP" value="100000"></div><div><label class="f" for="kvM">Months held</label><input type="number" id="kvM" value="115"></div><div><label class="f" for="kvR">Rate (% p.a.)</label><input type="number" id="kvR" value="7.5" step="0.1"></div></div>',
 noInput:true,
 run:function(){
   var P=parseFloat($("kvP").value),m=parseFloat($("kvM").value),r=(parseFloat($("kvR").value)||0)/100;
   if(!P||P<=0)throw new Error("Enter an investment amount above zero.");
   if(!m||m<=0||m>240)throw new Error("Enter the months held, between 1 and 240.");
   if(r<=0)throw new Error("Enter an interest rate above zero.");
   var A=P*Math.pow(1+r,m/12),dbl=12*Math.log(2)/Math.log(1+r);
   function inr(x){return "Rs "+Math.round(x).toLocaleString("en-IN");}
   return ["Formula: value = principal x (1 + rate)^(months / 12), interest compounded annually. Doubling time = ln(2) / ln(1 + rate) years.",
   "  Investment:   "+inr(P),
   "  Rate:         "+(r*100).toFixed(1)+"% p.a., compounded annually",
   "  Months held:  "+m+" ("+(m/12).toFixed(1)+" years)",
   "  Interest earned: "+inr(A-P),
   "  VALUE:        "+inr(A),
   "  Doubling time at this rate: "+dbl.toFixed(1)+" months (about "+(dbl/12).toFixed(1)+" years) - the notified maturity is 115 months.",
   "",
   "Rate used: "+(r*100).toFixed(1)+"% - the KVP rate notified for 1 Apr to 30 Jun 2026 (Finance Ministry OM dated 30 Mar 2026), with maturity in 115 months. KVP interest is fully taxable; there is no 80C benefit.",
   "Rates change - verify the current rate with the official source before acting on any figure here."].join("\n");
 }});
