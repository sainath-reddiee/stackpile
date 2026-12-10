/* Stackpile tool: electricity-cost (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("electricity-cost",{id:"electricity-cost",cat:"Utilities",name:"Electricity Cost Calculator",desc:"What an appliance really costs to run: watts and hours per day in, daily/monthly/yearly cost out.",sample:"",
 extras:'<div class="row"><div><label class="f" for="ecW">Power (watts)</label><input type="number" id="ecW" value="1500"></div><div><label class="f" for="ecH">Hours per day</label><input type="number" id="ecH" value="6" step="0.1"></div><div><label class="f" for="ecR">Tariff (₹ per kWh / unit)</label><input type="number" id="ecR" value="7" step="0.1"></div></div>',
 noInput:true,
 run:function(){var w=parseFloat($("ecW").value)||0,h=parseFloat($("ecH").value)||0,r=parseFloat($("ecR").value)||0;var kwhDay=w/1000*h;function inr(x){return "₹"+x.toLocaleString("en-IN",{maximumFractionDigits:2});}return ["Energy per day: "+kwhDay.toFixed(2)+" kWh (units)","Cost per day: "+inr(kwhDay*r),"Cost per month (30 days): "+inr(kwhDay*r*30)+" · "+(kwhDay*30).toFixed(1)+" units","Cost per year: "+inr(kwhDay*r*365)].join("\n");}});
