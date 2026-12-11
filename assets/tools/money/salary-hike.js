/* Stackpile tool: salary-hike (Money). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("salary-hike",{id:"salary-hike",cat:"Money",name:"Salary Hike Calculator",desc:"What a percentage hike really means: new monthly pay, the extra per month and per year, and the new annual figure — before tax, so you can judge the offer as stated.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="shS">Current monthly salary (₹)</label><input type="number" id="shS" value="100000" step="1000"></div><div><label class="f" for="shH">Hike (%)</label><input type="number" id="shH" value="10" step="0.5"></div></div>',
 noInput:true,
 run:function(){
   var S=parseFloat($("shS").value),H=parseFloat($("shH").value);
   if(!(S>0))throw new Error("Enter a current monthly salary above ₹0.");
   if(isNaN(H)||H<0)throw new Error("Hike cannot be negative.");
   function fmt(x){return "₹"+Math.round(x).toLocaleString("en-IN");}
   var inc=S*H/100,ns=S+inc;
   return ["Formula: new salary = current x (1 + hike/100).",
   "Current monthly salary: "+fmt(S)+" ("+fmt(S*12)+" a year)",
   "Hike: "+H+"%",
   "Increase per month: "+fmt(inc),
   "New monthly salary: "+fmt(ns),
   "Increase per year: "+fmt(inc*12),
   "New annual salary: "+fmt(ns*12),
   "Note: these are gross figures before tax. A hike that pushes taxable income past ₹12 lakh starts attracting tax under the new regime, so the take-home rise is smaller than the gross rise: check it with the Take-Home Salary Calculator."].join("\n");
 }});
