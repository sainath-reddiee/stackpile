/* Stackpile tool: mis-calc (Money). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("mis-calc",{id:"mis-calc",cat:"Money",name:"Post Office MIS Calculator",desc:"Post Office Monthly Income Scheme: monthly payout and total return on a 5-year lump-sum deposit.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="miP">Deposit (Rs)</label><input type="number" id="miP" value="900000"></div><div><label class="f" for="miR">Rate (% p.a.)</label><input type="number" id="miR" value="7.4" step="0.1"></div></div>',
 noInput:true,
 run:function(){
   var P=parseFloat($("miP").value),r=(parseFloat($("miR").value)||0)/100;
   if(!P||P<=0)throw new Error("Enter a deposit amount above zero.");
   if(P>1500000)throw new Error("MIS caps deposits at Rs 15 lakh for a joint account (Rs 9 lakh for a single account) - enter Rs 15,00,000 or less.");
   if(r<=0)throw new Error("Enter an interest rate above zero.");
   var m=P*r/12,total=P*r*5;
   function inr(x){return "Rs "+Math.round(x).toLocaleString("en-IN");}
   return ["Formula: monthly payout = deposit x rate / 12. Interest is paid out every month; the deposit comes back at maturity after 5 years.",
   "  Deposit:          "+inr(P),
   "  Rate:             "+(r*100).toFixed(1)+"% p.a.",
   "  Monthly payout:   "+inr(m),
   "  Payout per year:  "+inr(m*12),
   "  Total payout (5 years): "+inr(total),
   "  Amount back at maturity: "+inr(P+total)+" (deposit "+inr(P)+" + payouts "+inr(total)+")",
   "",
   "Rate used: "+(r*100).toFixed(1)+"% - the Post Office Monthly Income Account rate notified for 1 Apr to 30 Jun 2026 (Finance Ministry OM dated 30 Mar 2026). MIS interest is taxable income; it is not reinvested.",
   "Rates change - verify the current rate with the official source before acting on any figure here."].join("\n");
 }});
