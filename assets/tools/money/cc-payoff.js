/* Stackpile tool: cc-payoff (Money). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("cc-payoff",{id:"cc-payoff",cat:"Money",name:"Credit Card Payoff Calculator",desc:"How long a card balance takes to clear at a fixed monthly payment — and how much interest the wait costs. The minimum payment is the slowest way out.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="ccB">Card balance (₹)</label><input type="number" id="ccB" value="50000" step="100"></div><div><label class="f" for="ccA">APR — annual interest (%)</label><input type="number" id="ccA" value="36" step="0.1"></div><div><label class="f" for="ccP">Monthly payment (₹)</label><input type="number" id="ccP" value="5000" step="100"></div></div>',
 noInput:true,
 run:function(){
   var B=parseFloat($("ccB").value),A=parseFloat($("ccA").value),P=parseFloat($("ccP").value);
   if(!(B>0))throw new Error("Enter a card balance above ₹0.");
   if(isNaN(A)||A<0)throw new Error("APR cannot be negative.");
   if(!(P>0))throw new Error("Enter a monthly payment above ₹0.");
   function fmt(x){return "₹"+Math.round(x).toLocaleString("en-IN");}
   var r=A/1200,firstInt=B*r;
   if(A>0&&P<=firstInt)throw new Error("Monthly payment "+fmt(P)+" does not cover the first month's interest of "+fmt(firstInt)+" — the balance would never fall. Raise the payment above "+fmt(Math.ceil(firstInt))+".");
   var bal=B,tot=0,m=0;
   while(bal>0.005&&m<1200){var intr=bal*r,pay=Math.min(P,bal+intr);bal=bal+intr-pay;tot+=pay;m++;}
   if(m>=1200)throw new Error("At this payment the balance takes over 100 years to clear. Raise the monthly payment.");
   var yrs=Math.floor(m/12),mo=m%12;
   return ["Formula: months = -ln(1 - balance x r / payment) / ln(1 + r), with r = APR / 1200. Simulated month by month below.",
   "Balance: "+fmt(B)+" at "+A+"% APR (monthly rate "+(r*100).toFixed(2)+"%)",
   "First month's interest: "+fmt(firstInt),
   "Time to clear: "+m+" months"+(yrs>0?" ("+yrs+" year"+(yrs>1?"s":"")+(mo>0?" "+mo+" month"+(mo>1?"s":""):"")+")":""),
   "Total paid: "+fmt(tot),
   "Total interest: "+fmt(tot-B)+" — "+Math.round((tot-B)/B*100)+"% of the balance",
   "Note: this assumes no new spending on the card and a fixed rate. New purchases restart the clock, and paying only the minimum stretches the same balance to years."].join("\n");
 }});
