/* Stackpile tool: civil-excavation (Civil & Construction). Loaded on demand by assets/js/tool-lazy.js.
   Civil Wave 1 (13 Dec 2026): preliminary estimation, user-entered rates only. */
"use strict";
__lazyFill("civil-excavation",{id:"civil-excavation",cat:"Civil & Construction",name:"Excavation & Earthwork Calculator (Volume, Loose Soil, Truck Loads)",desc:"Bank volume, loose volume after bulking and truck loads for a pit, trench or footing excavation.",
 sample:"",
 extras:"<div class=\"row\"><div><label class=\"f\" for=\"exL\">Length (m)</label><input type=\"number\" id=\"exL\" value=\"10\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"exW\">Width (m)</label><input type=\"number\" id=\"exW\" value=\"5\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"exD\">Depth (m)</label><input type=\"number\" id=\"exD\" value=\"1.5\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"exCount\">Number of pits/trenches</label><input type=\"number\" id=\"exCount\" value=\"1\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"exBulk\">Bulking when dug (%)</label><input type=\"number\" id=\"exBulk\" value=\"25\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"exTruck\">Truck capacity (m3 loose, 0 = skip)</label><input type=\"number\" id=\"exTruck\" value=\"6\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"exRate\">Your rate (Rs/m3 bank, 0 = skip)</label><input type=\"number\" id=\"exRate\" value=\"0\" step=\"any\" min=\"0\"></div></div><p class=\"hint\">Preliminary estimation only - not structural design. Verify quantities, mix design and rates with a licensed civil/structural engineer and current IS codes / your contract before ordering or building. Rates are yours: Stackpile does not supply market rates.</p>",
 noInput:true,
 run:function(){
function v(id){var e=$(id);var n=e?parseFloat(e.value):NaN;return isNaN(n)?0:n;}
function f(n,d){return Number(n).toLocaleString("en-IN",{minimumFractionDigits:d,maximumFractionDigits:d});}
function inr(n){return "Rs "+Math.round(n).toLocaleString("en-IN");}
function costLine(items){var lines=[],total=0,any=false;
 items.forEach(function(it){if(it[3]>0){any=true;var amt=it[1]*it[3];total+=amt;lines.push("  "+it[0]+": "+f(it[1],2)+" "+it[2]+" x "+inr(it[3])+" = "+inr(amt));}});
 if(!any)return "";
 return "Cost at YOUR entered rates (Stackpile supplies no market rates):\n"+lines.join("\n")+"\n  TOTAL (these items only): "+inr(total);}
var DISC="Preliminary estimation only - not structural design. Verify quantities, mix design and rates with a licensed civil/structural engineer and current IS codes / your contract before ordering or building. Rates are yours: Stackpile does not supply market rates.";

 var bank=v("exL")*v("exW")*v("exD")*v("exCount"),bulk=v("exBulk");
 if(bank<=0)throw new Error("Enter length, width, depth and count above zero.");
 if(bulk<0||bulk>100)throw new Error("Bulking must be between 0 and 100%.");
 var loose=bank*(1+bulk/100);
 var out=["Formula: bank (in-situ) volume = L x W x D x count; loose volume = bank x (1 + bulking).",
 "  BANK VOLUME: "+f(bank,2)+" m3 ("+f(bank*35.3147,1)+" cu ft)",
 "  LOOSE VOLUME to cart/stack: "+f(loose,2)+" m3 at "+f(bulk,0)+"% bulking"];
 if(v("exTruck")>0)out.push("  TRUCK LOADS: "+Math.ceil(loose/v("exTruck"))+" load(s) at "+f(v("exTruck"),1)+" m3 loose per load");
 var cost=costLine([["Excavation",bank,"m3 bank",v("exRate")]]);
 if(cost)out.push("",cost);
 out.push("","Notes: bulking depends on soil (sand bulks less than clay/rock) - adjust the %. Sloped/stepped sides, shoring, dewatering, backfill compaction and disposal fees are not included; deep excavations need a competent-person safety plan.",DISC);
 return out.join("\n");

 }
});
