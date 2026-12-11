/* Stackpile tool: leave-encashment (Money). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("leave-encashment",{id:"leave-encashment",cat:"Money",name:"Leave Encashment Calculator",desc:"Leave encashment at retirement: the exempt amount under section 10(10AA) and the taxable balance.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="leS">Average monthly salary, last 10 months (Rs)</label><input type="number" id="leS" value="100000"></div><div><label class="f" for="leD">Unused leave days</label><input type="number" id="leD" value="240"></div><div><label class="f" for="leY">Years of service</label><input type="number" id="leY" value="20"></div><div><label class="f" for="leA">Amount received (Rs)</label><input type="number" id="leA" value="800000"></div></div>',
 noInput:true,
 run:function(){
   var sal=parseFloat($("leS").value),days=parseFloat($("leD").value),y=parseFloat($("leY").value),amt=parseFloat($("leA").value);
   if(!sal||sal<=0)throw new Error("Enter your average monthly salary for the last 10 months.");
   if(!days||days<0)throw new Error("Enter your unused leave days (zero or more).");
   if(!y||y<=0)throw new Error("Enter your years of service.");
   if(!amt||amt<=0)throw new Error("Enter the leave encashment amount you received.");
   var capDays=Math.min(days,30*y),cashEq=capDays/30*sal,tenMo=10*sal,ex=Math.min(amt,2500000,tenMo,cashEq),taxable=amt-ex;
   function inr(x){return "Rs "+Math.round(x).toLocaleString("en-IN");}
   return ["Formula: exemption = least of (1) amount actually received, (2) Rs 25 lakh, (3) 10 months' average salary, (4) cash value of unused leave (at most 30 days per year of service). Salary means basic + DA averaged over the last 10 months.",
   "  (1) Amount received:   "+inr(amt),
   "  (2) Statutory cap:     "+inr(2500000),
   "  (3) 10 months' salary: "+inr(tenMo),
   "  (4) Cash value of leave: "+inr(cashEq)+"  ("+capDays+" days at "+inr(sal)+" a month)",
   "  EXEMPT AMOUNT:        "+inr(ex),
   "  TAXABLE AMOUNT:       "+inr(taxable)+(taxable>0?" (added to salary income and taxed at your slab rate)":""),
   "",
   "The Rs 25 lakh cap is a lifetime limit across all employers. This exemption applies only to encashment on retirement or resignation; leave encashed while still in service is fully taxable. Government employees are fully exempt with no cap.",
   "Rates change - verify the current rate with the official source before acting on any figure here."].join("\n");
 }});
