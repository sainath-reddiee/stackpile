/* Stackpile tool: gratuity-calc (Money). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("gratuity-calc",{id:"gratuity-calc",cat:"Money",name:"Gratuity Calculator",desc:"Gratuity under the Payment of Gratuity Act formula, with the Rs 20 lakh tax-free cap for private-sector staff.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="grB">Last drawn basic + DA per month (Rs)</label><input type="number" id="grB" value="80000"></div><div><label class="f" for="grY">Years of service</label><input type="number" id="grY" value="20"></div><div><label class="f" for="grS">Sector</label><select id="grS"><option value="pvt">Private sector</option><option value="govt">Government</option></select></div></div>',
 noInput:true,
 run:function(){
   var B=parseFloat($("grB").value),y=parseFloat($("grY").value),govt=$("grS").value==="govt";
   if(!B||B<=0)throw new Error("Enter your last drawn basic plus DA per month.");
   if(!y||y<=0||y>50)throw new Error("Enter years of service between 1 and 50.");
   var g=B*15*y/26,free=govt?g:Math.min(g,2000000),taxable=g-free;
   function inr(x){return "Rs "+Math.round(x).toLocaleString("en-IN");}
   return ["Formula: gratuity = last drawn basic + DA x 15 x years of service / 26 (15 days' wages per year, on a 26-day month). A part-year over 6 months counts as a full year.",
   "  Last basic + DA: "+inr(B)+" per month",
   "  Years of service: "+y,
   "  GRATUITY PAYABLE: "+inr(g),
   "  Tax-free:          "+inr(free)+(govt?" (government employees: fully exempt)":" (private sector: exempt up to the Rs 20 lakh lifetime cap)"),
   "  Taxable part:      "+inr(taxable)+(taxable>0?" (added to salary income and taxed at your slab rate)":""),
   "",
   "You qualify after 5 years of continuous service with one employer (waived on death or disablement). The Rs 20 lakh cap is a lifetime limit across all employers, not per job. Gratuity is payable within 30 days of it becoming due.",
   "Rates change - verify the current rate with the official source before acting on any figure here."].join("\n");
 }});
