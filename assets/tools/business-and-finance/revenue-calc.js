/* Stackpile tool: revenue-calc (Business & Finance). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("revenue-calc",{id:"revenue-calc",cat:"Business & Finance",name:"Revenue Calculator",desc:"Revenue now, and revenue projected month by month at a steady growth rate — the two-line model behind every forecast deck, with the cumulative total so the compounding is visible, not vibes.",
 sample:"",noInput:true,
 extras:'<div class="row"><div><label class="f" for="rvNow">Current monthly revenue (₹)</label><input type="number" id="rvNow" value="500000" min="0"></div><div><label class="f" for="rvGrowth">Monthly growth (%)</label><input type="number" id="rvGrowth" value="5" step="0.1"></div><div><label class="f" for="rvMonths">Months to project</label><input type="number" id="rvMonths" value="12" min="1" max="36"></div></div>',
 run:function(){
   var now=parseFloat(($("rvNow")&&$("rvNow").value)||"0")||0,g=(parseFloat(($("rvGrowth")&&$("rvGrowth").value)||"0")||0)/100,months=Math.max(1,Math.min(36,parseInt(($("rvMonths")&&$("rvMonths").value)||"12",10)||12));
   if(!now)throw new Error("Enter the current monthly revenue.");
   function inr(x){return "₹"+Math.round(x).toLocaleString("en-IN");}
   var lines=["Month 0 (now): "+inr(now),""],rev=now,total=0;
   for(var m=1;m<=months;m++){rev*=(1+g);total+=rev;lines.push("Month "+m+": "+inr(rev));}
   lines.push("","Projected revenue over "+months+" months: "+inr(total),"Final month: "+inr(rev)+" — "+(g?((rev/now-1)*100).toFixed(1)+"% above today":"no growth applied"),"","Steady-rate projections are a planning floor, not a promise — churn and seasonality bend the real curve.");
   return lines.join("\n");
 }});
