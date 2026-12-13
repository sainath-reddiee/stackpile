/* Stackpile tool: civil-plaster-quantity (Civil & Construction). Loaded on demand by assets/js/tool-lazy.js.
   Civil Wave 1 (13 Dec 2026): preliminary estimation, user-entered rates only. */
"use strict";
__lazyFill("civil-plaster-quantity",{id:"civil-plaster-quantity",cat:"Civil & Construction",name:"Plaster Quantity Calculator (Cement & Sand)",desc:"Cement bags and sand for wall/ceiling plaster by area, thickness and mortar ratio, with wastage and your own rates.",
 sample:"",
 extras:"<div class=\"row\"><div><label class=\"f\" for=\"plL\">Length (m)</label><input type=\"number\" id=\"plL\" value=\"10\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"plH\">Height / width (m)</label><input type=\"number\" id=\"plH\" value=\"3\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"plOpen\">Openings area (m2)</label><input type=\"number\" id=\"plOpen\" value=\"0\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"plT\">Plaster thickness (mm)</label><input type=\"number\" id=\"plT\" value=\"12\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"plRatio\">Mortar ratio (cement:sand)</label><select id=\"plRatio\"><option value=\"1:4\">1:4</option><option value=\"1:6\" selected>1:6</option></select></div><div><label class=\"f\" for=\"plSides\">Sides to plaster (1 or 2)</label><input type=\"number\" id=\"plSides\" value=\"1\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"plWaste\">Wastage (%)</label><input type=\"number\" id=\"plWaste\" value=\"5\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"plRateC\">Your cement rate (Rs/bag, 0 = skip)</label><input type=\"number\" id=\"plRateC\" value=\"0\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"plRateS\">Your sand rate (Rs/m3, 0 = skip)</label><input type=\"number\" id=\"plRateS\" value=\"0\" step=\"any\" min=\"0\"></div></div><p class=\"hint\">Preliminary estimation only - not structural design. Verify quantities, mix design and rates with a licensed civil/structural engineer and current IS codes / your contract before ordering or building. Rates are yours: Stackpile does not supply market rates.</p>",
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

 var area=(v("plL")*v("plH")-v("plOpen"))*v("plSides"),t=v("plT"),waste=v("plWaste");
 if(v("plL")<=0||v("plH")<=0)throw new Error("Enter length and height above zero (metres).");
 if(area<=0)throw new Error("Net plaster area is zero or negative - check openings and sides.");
 if(t<=0||t>50)throw new Error("Plaster thickness must be between 1 and 50 mm.");
 var wet=area*t/1000,dry=wet*1.30*(1+waste/100);
 var ratio=parseFloat($("plRatio").value.split(":")[1]),parts=1+ratio;
 var bags=dry/parts*1440/50,sand=dry*ratio/parts;
 var out=["Formula: wet mortar = net area x thickness; dry mortar = wet x 1.30 x (1 + wastage); split by "+$("plRatio").value+".",
 "  Net plaster area: "+f(area,2)+" m2 ("+f(area*10.7639,1)+" sq ft) at "+f(t,0)+" mm",
 "  Wet mortar: "+f(wet,3)+" m3; dry mortar: "+f(dry,3)+" m3",
 "  CEMENT: "+f(bags,2)+" bags (order "+Math.ceil(bags)+")",
 "  SAND: "+f(sand,3)+" m3 ("+f(sand*35.3147,1)+" cu ft)"];
 var cost=costLine([["Cement",Math.ceil(bags),"bags",v("plRateC")],["Sand",sand,"m3",v("plRateS")]]);
 if(cost)out.push("",cost);
 out.push("","Assumptions: dry-mortar factor 1.30 covers bulking/shrinkage in this estimate; uneven walls need more. Hacking, curing, scaffolding and labour are not included. Measurement conventions: see IS 1200.",DISC);
 return out.join("\n");

 }
});
