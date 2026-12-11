/* Stackpile tool: take-home-salary (Money). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("take-home-salary",{id:"take-home-salary",cat:"Money",name:"Take-Home Salary Calculator",desc:"Monthly take-home pay under the new income-tax regime for FY 2026-27: standard deduction, slabs, rebate, marginal relief, surcharge and cess — all shown line by line.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="thS">Annual gross salary (₹)</label><input type="number" id="thS" value="1500000" step="10000"></div></div>',
 noInput:true,
 run:function(){
   var S=parseFloat($("thS").value);
   if(!(S>0))throw new Error("Enter an annual gross salary above ₹0.");
   function fmt(x){return "₹"+Math.round(x).toLocaleString("en-IN");}
   var taxable=Math.max(0,S-75000);
   var slabs=[[400000,0,"Up to ₹4,00,000"],[400000,0.05,"₹4,00,001 - ₹8,00,000"],[400000,0.10,"₹8,00,001 - ₹12,00,000"],[400000,0.15,"₹12,00,001 - ₹16,00,000"],[400000,0.20,"₹16,00,001 - ₹20,00,000"],[400000,0.25,"₹20,00,001 - ₹24,00,000"],[Infinity,0.30,"Above ₹24,00,000"]];
   var tax=0,rem=taxable,slabLines=[];
   slabs.forEach(function(s){
     if(rem<=0)return;
     var take=Math.min(rem,s[0]),t=take*s[1];
     if(t>0)slabLines.push("  "+s[2]+" at "+(s[1]*100)+"%: "+fmt(t));
     tax+=t;rem-=take;
   });
   var rebate=0,reliefNote="";
   if(taxable<=1200000&&tax>0){rebate=Math.min(tax,60000);tax-=rebate;}
   else if(taxable>1200000&&tax>taxable-1200000){reliefNote="Marginal relief applied: tax capped at "+fmt(taxable-1200000)+" (the amount by which income exceeds ₹12 lakh).";tax=taxable-1200000;}
   var sur=0;
   if(taxable>20000000)sur=tax*0.25;
   else if(taxable>10000000)sur=tax*0.15;
   else if(taxable>5000000)sur=tax*0.10;
   var cess=(tax+sur)*0.04,total=tax+sur+cess,takeHome=S-total;
   var lines=["New regime, FY 2026-27 (Income-tax Act 2025, section 202). Standard deduction ₹75,000. Old-regime deductions (80C, HRA, home-loan interest) are NOT applied.",
   "Annual gross salary: "+fmt(S),
   "Less standard deduction: "+fmt(Math.min(S,75000)),
   "Taxable income: "+fmt(taxable),
   "Slab tax:"];
   if(slabLines.length)lines=lines.concat(slabLines);else lines.push("  Nil: taxable income is within the no-tax slab.");
   if(rebate>0)lines.push("Less rebate (taxable income up to ₹12 lakh): -"+fmt(rebate));
   if(reliefNote)lines.push(reliefNote);
   if(sur>0)lines.push("Surcharge: "+fmt(sur));
   lines.push("Health and education cess (4%): "+fmt(cess));
   lines.push("Total income tax: "+fmt(total));
   lines.push("Annual take-home pay: "+fmt(takeHome));
   lines.push("Monthly take-home pay: "+fmt(takeHome/12));
   lines.push("Note: EPF, professional tax and labour welfare fund are NOT deducted here — your payslip take-home will be lower by those amounts. Slabs verified against the Finance Act 2026 rates for Tax Year 2026-27; rates change with the Budget, so verify before acting.");
   return lines.join("\n");
 }});
