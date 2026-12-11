/* Stackpile tool: income-tax (Money). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("income-tax",{id:"income-tax",cat:"Money",name:"Income Tax Calculator - Old vs New Regime",desc:"Compare income tax under the old and new regimes for FY 2026-27, with rebate, marginal relief and 4% cess.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="itSalary">Gross annual salary (Rs)</label><input type="number" id="itSalary" value="1500000"></div><div><label class="f" for="itDed">Deductions under old regime (Rs)</label><input type="number" id="itDed" value="150000"></div><div><label class="f" for="itAge">Age group</label><select id="itAge"><option value="u60">Below 60 years</option><option value="s60">60 to 80 years</option><option value="s80">Above 80 years</option></select></div></div>',
 noInput:true,
 run:function(){
   var sal=parseFloat($("itSalary").value),ded=parseFloat($("itDed").value)||0,age=$("itAge").value;
   if(!sal||sal<=0)throw new Error("Enter your gross annual salary.");
   if(ded<0)throw new Error("Deductions cannot be negative.");
   function inr(x){return "Rs "+Math.round(x).toLocaleString("en-IN");}
   function slabNew(t){var b=[[400000,0],[800000,0.05],[1200000,0.10],[1600000,0.15],[2000000,0.20],[2400000,0.25],[Infinity,0.30]],tax=0,prev=0,i;for(i=0;i<b.length;i++){if(t>prev){tax+=(Math.min(t,b[i][0])-prev)*b[i][1];prev=b[i][0];}else break;}return tax;}
   function slabOld(t){var b=age==="s80"?[[500000,0],[1000000,0.20],[Infinity,0.30]]:age==="s60"?[[300000,0],[500000,0.05],[1000000,0.20],[Infinity,0.30]]:[[250000,0],[500000,0.05],[1000000,0.20],[Infinity,0.30]],tax=0,prev=0,i;for(i=0;i<b.length;i++){if(t>prev){tax+=(Math.min(t,b[i][0])-prev)*b[i][1];prev=b[i][0];}else break;}return tax;}
   var tN=Math.max(0,sal-75000),tO=Math.max(0,sal-50000-ded);
   var sN=slabNew(tN),rebN=0;
   if(tN<=1200000)rebN=Math.min(sN,60000);
   else if(sN>tN-1200000)rebN=sN-(tN-1200000);
   var taxN=Math.max(0,sN-rebN),totN=taxN*1.04;
   var sO=slabOld(tO),rebO=tO<=500000?Math.min(sO,12500):0;
   var taxO=Math.max(0,sO-rebO),totO=taxO*1.04;
   var better=totN<totO?"New regime":"Old regime",diff=Math.abs(totN-totO);
   return ["FY 2026-27 (Tax Year 2026-27), Income-tax Act 2025. New regime slabs: nil to Rs 4 lakh, then 5%, 10%, 15%, 20%, 25%, 30% above Rs 24 lakh. Old regime: nil to Rs 2.5 lakh (Rs 3 lakh at 60-80, Rs 5 lakh above 80), then 5%, 20%, 30% above Rs 10 lakh.",
   "",
   "NEW REGIME","  Taxable income: "+inr(tN)+"  (salary "+inr(sal)+" less standard deduction Rs 75,000)",
   "  Slab tax:         "+inr(sN),
   "  Rebate (up to Rs 60,000 if taxable income is Rs 12 lakh or less, with marginal relief just above): -"+inr(rebN),
   "  Tax after rebate: "+inr(taxN),
   "  Plus 4% cess:    "+inr(taxN*0.04),
   "  TOTAL TAX:        "+inr(totN)+"  (about "+inr(totN/12)+"/month)",
   "",
   "OLD REGIME","  Taxable income: "+inr(tO)+"  (salary "+inr(sal)+" less standard deduction Rs 50,000 less deductions "+inr(ded)+")",
   "  Slab tax:         "+inr(sO),
   "  Rebate (up to Rs 12,500 if taxable income is Rs 5 lakh or less): -"+inr(rebO),
   "  Tax after rebate: "+inr(taxO),
   "  Plus 4% cess:    "+inr(taxO*0.04),
   "  TOTAL TAX:        "+inr(totO)+"  (about "+inr(totO/12)+"/month)",
   "",
   "VERDICT: "+better+" saves "+inr(diff)+" a year on these figures.",
   "",
   "Notes: resident individuals only for the rebates. Surcharge (above Rs 50 lakh income) is not included. Capital gains and other special-rate income are not covered. HRA, 80C, 80D and similar deductions exist only under the old regime.",
   "Rates change - verify the current rate with the official source before acting on any figure here."].join("\n");
 }});
