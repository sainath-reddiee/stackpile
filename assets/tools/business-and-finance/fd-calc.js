/* Stackpile tool: fd-calc (Business & Finance). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("fd-calc",{id:"fd-calc",cat:"Business & Finance",name:"FD Calculator (Fixed Deposit)",desc:"Fixed-deposit maturity with compounding frequency — the quarterly-compounding default Indian banks actually use, plus the effective annual yield.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="fdP">Principal (₹)</label><input type="number" id="fdP" value="100000"></div><div><label class="f" for="fdR">Rate (% p.a.)</label><input type="number" id="fdR" value="7" step="0.05"></div><div><label class="f" for="fdY">Years</label><input type="number" id="fdY" value="5" step="0.5"></div><div><label class="f" for="fdN">Compounding</label><select id="fdN"><option value="4">Quarterly</option><option value="12">Monthly</option><option value="2">Half-yearly</option><option value="1">Yearly</option></select></div></div>',
 noInput:true,
 run:function(){
   var P=parseFloat($("fdP").value)||0,r=(parseFloat($("fdR").value)||0)/100,y=parseFloat($("fdY").value)||0,n=parseInt($("fdN").value,10)||4;
   if(!P||!y)throw new Error("Enter a principal and a term.");
   var A=P*Math.pow(1+r/n,n*y),eff=Math.pow(1+r/n,n)-1;
   function inr(x){return "₹"+Math.round(x).toLocaleString("en-IN");}
   return ["Maturity value: "+inr(A),"Interest earned: "+inr(A-P),"Effective annual yield: "+(eff*100).toFixed(2)+"% (nominal "+(r*100).toFixed(2)+"%)","","Before TDS and the senior-citizen / premature-withdrawal adjustments — banks deduct TDS when interest crosses the year's threshold."].join("\n");
 }});
