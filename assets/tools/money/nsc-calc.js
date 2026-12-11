/* Stackpile tool: nsc-calc (Money). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("nsc-calc",{id:"nsc-calc",cat:"Money",name:"NSC Calculator",desc:"National Savings Certificate maturity: a 5-year lump sum compounding annually at the notified rate.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="nsP">Investment (Rs)</label><input type="number" id="nsP" value="100000"></div><div><label class="f" for="nsR">Rate (% p.a.)</label><input type="number" id="nsR" value="7.7" step="0.1"></div></div>',
 noInput:true,
 run:function(){
   var P=parseFloat($("nsP").value),r=(parseFloat($("nsR").value)||0)/100;
   if(!P||P<=0)throw new Error("Enter an investment amount above zero.");
   if(r<=0)throw new Error("Enter an interest rate above zero.");
   var A=P*Math.pow(1+r,5);
   function inr(x){return "Rs "+Math.round(x).toLocaleString("en-IN");}
   return ["Formula: maturity = principal x (1 + rate)^5, interest compounded annually and paid at maturity. NSC tenure is 5 years.",
   "  Investment:      "+inr(P),
   "  Rate:            "+(r*100).toFixed(1)+"% p.a., compounded annually",
   "  Interest earned: "+inr(A-P),
   "  MATURITY VALUE:  "+inr(A),
   "  Cross-check: Rs 10,000 grows to about Rs 14,490 in 5 years at this rate.",
   "",
   "Rate used: "+(r*100).toFixed(1)+"% - the NSC (VIII Issue) rate notified for 1 Apr to 30 Jun 2026 (Finance Ministry OM dated 30 Mar 2026). NSC interest is deemed reinvested each year (except the last) and qualifies under 80C; the interest itself is taxable.",
   "Rates change - verify the current rate with the official source before acting on any figure here."].join("\n");
 }});
