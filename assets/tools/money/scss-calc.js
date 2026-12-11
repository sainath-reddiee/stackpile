/* Stackpile tool: scss-calc (Money). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("scss-calc",{id:"scss-calc",cat:"Money",name:"SCSS Calculator",desc:"Senior Citizen Savings Scheme: quarterly interest payout and total return on a 5-year deposit.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="scP">Deposit (Rs)</label><input type="number" id="scP" value="1500000"></div><div><label class="f" for="scR">Rate (% p.a.)</label><input type="number" id="scR" value="8.2" step="0.1"></div></div>',
 noInput:true,
 run:function(){
   var P=parseFloat($("scP").value),r=(parseFloat($("scR").value)||0)/100;
   if(!P||P<=0)throw new Error("Enter a deposit amount above zero.");
   if(P>3000000)throw new Error("SCSS caps deposits at Rs 30 lakh per person - enter Rs 30,00,000 or less.");
   if(r<=0)throw new Error("Enter an interest rate above zero.");
   var q=P*r/4,annual=P*r,total=P*r*5;
   function inr(x){return "Rs "+Math.round(x).toLocaleString("en-IN");}
   return ["Formula: quarterly interest = deposit x rate / 4. Interest is paid out every quarter; the deposit comes back at maturity after 5 years.",
   "  Deposit:           "+inr(P),
   "  Rate:              "+(r*100).toFixed(1)+"% p.a.",
   "  Interest per quarter: "+inr(q),
   "  Interest per year:    "+inr(annual),
   "  Total interest (5 years): "+inr(total),
   "  Amount back at maturity:  "+inr(P+total)+" (deposit "+inr(P)+" + interest "+inr(total)+")",
   "",
   "Rate used: "+(r*100).toFixed(1)+"% - the SCSS rate notified for 1 Apr to 30 Jun 2026 (Finance Ministry OM dated 30 Mar 2026). SCSS is for investors aged 60 and above (55+ on retirement in some cases); tenure 5 years, extendable by 3 more.",
   "Rates change - verify the current rate with the official source before acting on any figure here."].join("\n");
 }});
