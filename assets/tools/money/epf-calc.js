/* Stackpile tool: epf-calc (Money). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("epf-calc",{id:"epf-calc",cat:"Money",name:"EPF Calculator",desc:"EPF corpus projection: monthly contributions on basic plus DA, compounding monthly at the EPFO rate.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="epB">Monthly basic + DA (Rs)</label><input type="number" id="epB" value="50000"></div><div><label class="f" for="epY">Years to retirement</label><input type="number" id="epY" value="20"></div><div><label class="f" for="epC">Current EPF balance (Rs)</label><input type="number" id="epC" value="500000"></div><div><label class="f" for="epR">EPF rate (% p.a.)</label><input type="number" id="epR" value="8.25" step="0.05"></div></div>',
 noInput:true,
 run:function(){
   var B=parseFloat($("epB").value),y=parseFloat($("epY").value),bal=parseFloat($("epC").value)||0,r=(parseFloat($("epR").value)||0)/100;
   if(!B||B<=0)throw new Error("Enter your monthly basic plus DA.");
   if(!y||y<=0||y>45)throw new Error("Enter years to retirement between 1 and 45.");
   if(bal<0)throw new Error("Current balance cannot be negative.");
   if(r<=0)throw new Error("Enter an interest rate above zero.");
   var i=r/12,n=Math.round(y*12),c=B*0.1567,fv=c*((Math.pow(1+i,n)-1)/i)*(1+i)+bal*Math.pow(1+i,n),contrib=c*n+bal;
   function inr(x){return "Rs "+Math.round(x).toLocaleString("en-IN");}
   return ["Formula: monthly EPF deposit = 15.67% of basic + DA (your 12% plus the employer's 3.67% EPF share). Corpus = deposit x (((1 + r/12)^n - 1) / (r/12)) x (1 + r/12), plus the current balance grown the same way.",
   "  Monthly basic + DA: "+inr(B),
   "  Monthly EPF deposit: "+inr(c)+" (12% employee + 3.67% employer)",
   "  Years:               "+y+" ("+n+" months)",
   "  Rate:                "+(r*100).toFixed(2)+"% p.a., compounded monthly",
   "  Total contributed:   "+inr(contrib),
   "  Interest earned:     "+inr(fv-contrib),
   "  EPF CORPUS:          "+inr(fv),
   "",
   "Rate used: "+(r*100).toFixed(2)+"% - the EPF rate for FY 2025-26, recommended by the EPFO Central Board of Trustees on 2 Mar 2026. The employer's other 8.33% goes to EPS (pension), not into your EPF balance, and is capped at a Rs 15,000 wage ceiling. EPF withdrawal is tax-free after 5 years of continuous service.",
   "Rates change - verify the current rate with the official source before acting on any figure here."].join("\n");
 }});
