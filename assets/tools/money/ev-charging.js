/* Stackpile tool: ev-charging (Money). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("ev-charging",{id:"ev-charging",cat:"Money",name:"EV Charging Cost Calculator",desc:"What a charge actually costs: units drawn from the wall (with charging loss), the bill at your tariff, and the cost per 100 km — home and public charging side by side.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="evB">Battery capacity (kWh)</label><input type="number" id="evB" value="40" step="1"></div><div><label class="f" for="evF">Charge from (%)</label><input type="number" id="evF" value="20" step="1"></div><div><label class="f" for="evT">Charge to (%)</label><input type="number" id="evT" value="80" step="1"></div><div><label class="f" for="evR">Tariff (₹ per unit/kWh)</label><input type="number" id="evR" value="7" step="0.1"></div></div><div class="row"><div><label class="f" for="evL">Charging loss (%)</label><input type="number" id="evL" value="10" step="1"></div><div><label class="f" for="evKm">Full-charge range (km)</label><input type="number" id="evKm" value="400" step="10"></div></div>',
 noInput:true,
 run:function(){
   var B=parseFloat($("evB").value),F=parseFloat($("evF").value),T=parseFloat($("evT").value),R=parseFloat($("evR").value),L=parseFloat($("evL").value),Km=parseFloat($("evKm").value);
   if(!(B>0))throw new Error("Enter a battery capacity above 0 kWh.");
   if(isNaN(F)||isNaN(T)||F<0||T>100||F>=T)throw new Error("Enter a charge range like 20% to 80%: the 'to' level must be above the 'from' level.");
   if(!(R>0))throw new Error("Enter a tariff above ₹0 per unit.");
   if(isNaN(L)||L<0||L>=50)throw new Error("Charging loss must be between 0% and 50%.");
   if(!(Km>0))throw new Error("Enter a full-charge range above 0 km.");
   function fmt(x){return "₹"+Math.round(x).toLocaleString("en-IN");}
   function n2(x){return (Math.round(x*100)/100).toLocaleString("en-IN");}
   var usable=B*(T-F)/100,drawn=usable/(1-L/100),cost=drawn*R,kmAdded=(T-F)/100*Km,per100=cost/kmAdded*100,full=B/(1-L/100)*R;
   return ["Formula: units drawn = battery x (to% - from%) / (1 - loss%); cost = units drawn x tariff.",
   "Energy into the battery: "+n2(usable)+" kWh ("+(T-F)+"% of "+B+" kWh)",
   "Units drawn from the wall (with "+L+"% loss): "+n2(drawn)+" kWh",
   "Cost of this charge: "+fmt(cost)+" at "+fmt(R)+" per unit",
   "Distance added: about "+Math.round(kmAdded)+" km",
   "Running cost: "+fmt(per100)+" per 100 km",
   "Full 0-100% charge at this tariff: "+fmt(full),
   "Note: the ₹7 tariff is an indicative home-charging figure, not a verified rate. Check your DISCOM slab: public fast charging is often ₹12-18 per unit, which roughly doubles or triples the bill for the same charge."].join("\n");
 }});
