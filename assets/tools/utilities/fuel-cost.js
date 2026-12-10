/* Stackpile tool: fuel-cost (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("fuel-cost",{id:"fuel-cost",cat:"Utilities",name:"Fuel Cost Calculator",desc:"Trip fuel cost from distance, vehicle mileage and fuel price — plus the per-kilometre running cost.",sample:"",
 extras:'<div class="row"><div><label class="f" for="fcD">Distance (km)</label><input type="number" id="fcD" value="450"></div><div><label class="f" for="fcM">Mileage (km/l)</label><input type="number" id="fcM" value="16" step="0.1"></div><div><label class="f" for="fcP">Fuel price (₹/l)</label><input type="number" id="fcP" value="107" step="0.01"></div></div>',
 noInput:true,
 run:function(){var d=parseFloat($("fcD").value)||0,m=parseFloat($("fcM").value)||0,p=parseFloat($("fcP").value)||0;if(!(d>0&&m>0&&p>0))throw new Error("Fill distance, mileage and price.");var litres=d/m,cost=litres*p;function inr(x){return "₹"+x.toLocaleString("en-IN",{maximumFractionDigits:2});}return ["Fuel needed: "+litres.toFixed(2)+" litres","Trip cost: "+inr(cost),"Running cost: "+inr(cost/d)+" per km","Round trip ("+(d*2)+" km): "+inr(cost*2)].join("\n");}});
