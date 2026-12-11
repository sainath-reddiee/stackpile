/* Stackpile tool: hra-calc (Money). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("hra-calc",{id:"hra-calc",cat:"Money",name:"HRA Exemption Calculator",desc:"HRA exemption under section 10(13A): the least of HRA received, rent minus 10% of salary, and 50% or 40% of salary.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="hrB">Basic + DA per year (Rs)</label><input type="number" id="hrB" value="600000"></div><div><label class="f" for="hrH">HRA received per year (Rs)</label><input type="number" id="hrH" value="240000"></div><div><label class="f" for="hrR">Rent paid per year (Rs)</label><input type="number" id="hrR" value="180000"></div><div><label class="f" for="hrC">City</label><select id="hrC"><option value="metro">Metro (Delhi, Mumbai, Chennai, Kolkata)</option><option value="nonmetro">Non-metro (all other cities)</option></select></div></div>',
 noInput:true,
 run:function(){
   var sal=parseFloat($("hrB").value),hra=parseFloat($("hrH").value),rent=parseFloat($("hrR").value),metro=$("hrC").value==="metro";
   if(!sal||sal<=0)throw new Error("Enter your basic plus DA for the year.");
   if(hra<0||rent<0)throw new Error("HRA and rent cannot be negative.");
   if(!hra)throw new Error("Enter the HRA you receive for the year.");
   var pct=metro?0.5:0.4,a=hra,b=Math.max(0,rent-sal*0.10),c=sal*pct,ex=Math.min(a,b,c),taxable=hra-ex;
   function inr(x){return "Rs "+Math.round(x).toLocaleString("en-IN");}
   return ["Formula: exemption = least of (1) actual HRA received, (2) rent paid less 10% of salary (basic + DA), (3) "+(metro?"50":"40")+"% of salary. Salary here means basic + DA only.",
   "  (1) HRA received:        "+inr(a),
   "  (2) Rent less 10% of salary: "+inr(b)+"  (rent "+inr(rent)+" less "+inr(sal*0.10)+")",
   "  (3) "+(metro?"50":"40")+"% of salary ("+(metro?"metro":"non-metro")+"):   "+inr(c),
   "  EXEMPT HRA:             "+inr(ex),
   "  TAXABLE HRA:            "+inr(taxable),
   "",
   "Metro cities for HRA are Delhi, Mumbai, Chennai and Kolkata only - Bengaluru, Hyderabad, Pune and Gurugram count as non-metro at 40%. This exemption exists only under the old tax regime; under the new regime the full HRA is taxable. You must actually pay rent and live in rented accommodation to claim it.",
   "Rates change - verify the current rate with the official source before acting on any figure here."].join("\n");
 }});
