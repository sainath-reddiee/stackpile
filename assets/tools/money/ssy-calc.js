/* Stackpile tool: ssy-calc (Money). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("ssy-calc",{id:"ssy-calc",cat:"Money",name:"Sukanya Samriddhi Calculator",desc:"Sukanya Samriddhi Yojana: maturity value for yearly deposits over 15 years, with interest running to year 21.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="ssA">Yearly deposit (Rs)</label><input type="number" id="ssA" value="150000"></div><div><label class="f" for="ssR">Rate (% p.a.)</label><input type="number" id="ssR" value="8.2" step="0.1"></div></div>',
 noInput:true,
 run:function(){
   var A=parseFloat($("ssA").value),r=(parseFloat($("ssR").value)||0)/100;
   if(!A||A<=0)throw new Error("Enter a yearly deposit above zero.");
   if(A>150000)throw new Error("SSY caps deposits at Rs 1,50,000 per financial year - enter Rs 1,50,000 or less.");
   if(r<=0)throw new Error("Enter an interest rate above zero.");
   var i=r,fv15=A*((Math.pow(1+i,15)-1)/i)*(1+i),mat=fv15*Math.pow(1+i,6),inv=A*15;
   function inr(x){return "Rs "+Math.round(x).toLocaleString("en-IN");}
   return ["Formula: deposits run for 15 years (assumed at the start of each year), then the balance keeps compounding for 6 more years to maturity at 21 years. Maturity = yearly deposit x (((1 + r)^15 - 1) / r) x (1 + r) x (1 + r)^6.",
   "  Yearly deposit: "+inr(A),
   "  Rate:            "+(r*100).toFixed(1)+"% p.a., compounded annually",
   "  Total deposited (15 years): "+inr(inv),
   "  Value after 15 years:       "+inr(fv15),
   "  Interest earned:            "+inr(mat-inv),
   "  MATURITY VALUE (21 years):  "+inr(mat),
   "",
   "Rate used: "+(r*100).toFixed(1)+"% - the SSY rate notified for 1 Apr to 30 Jun 2026 (Finance Ministry OM dated 30 Mar 2026). SSY is for a girl child under 10, one account per girl, minimum deposit Rs 250 a year. Deposits, interest and maturity are all tax-free.",
   "Rates change - verify the current rate with the official source before acting on any figure here."].join("\n");
 }});
