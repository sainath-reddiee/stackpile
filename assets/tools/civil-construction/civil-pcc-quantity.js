/* Stackpile tool: civil-pcc-quantity (Civil & Construction). Loaded on demand by assets/js/tool-lazy.js.
   Civil Wave 1 (13 Dec 2026): preliminary estimation, user-entered rates only. */
"use strict";
__lazyFill("civil-pcc-quantity",{id:"civil-pcc-quantity",cat:"Civil & Construction",name:"PCC Quantity Calculator (Plain Cement Concrete)",desc:"Cement, sand and aggregate for PCC bedding/levelling concrete (M7.5/M10/M15 nominal mixes), with wastage and your rates.",
 sample:"",
 extras:"<div class=\"row\"><div><label class=\"f\" for=\"pcL\">Length (m)</label><input type=\"number\" id=\"pcL\" value=\"10\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"pcW\">Width (m)</label><input type=\"number\" id=\"pcW\" value=\"10\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"pcT\">PCC thickness (m)</label><input type=\"number\" id=\"pcT\" value=\"0.1\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"pcG\">Grade (nominal mix)</label><select id=\"pcG\"><option value=\"M7.5\">M7.5 (1:4:8)</option><option value=\"M10\" selected>M10 (1:3:6)</option><option value=\"M15\">M15 (1:2:4)</option></select></div><div><label class=\"f\" for=\"pcWaste\">Wastage (%)</label><input type=\"number\" id=\"pcWaste\" value=\"5\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"pcRateC\">Your cement rate (Rs/bag, 0 = skip)</label><input type=\"number\" id=\"pcRateC\" value=\"0\" step=\"any\" min=\"0\"></div></div><p class=\"hint\">Preliminary estimation only - not structural design. Verify quantities, mix design and rates with a licensed civil/structural engineer and current IS codes / your contract before ordering or building. Rates are yours: Stackpile does not supply market rates.</p>",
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

 var wet=v("pcL")*v("pcW")*v("pcT"),waste=v("pcWaste"),g=$("pcG").value;
 if(wet<=0)throw new Error("Enter length, width and thickness above zero (metres).");
 var mix={"M7.5":[1,4,8],M10:[1,3,6],M15:[1,2,4]}[g],parts=mix[0]+mix[1]+mix[2];
 var dry=wet*1.54*(1+waste/100),bags=dry*mix[0]/parts*1440/50,sand=dry*mix[1]/parts,agg=dry*mix[2]/parts;
 var out=["Formula: same nominal-mix method as the concrete calculator - dry volume = wet x 1.54 x (1 + wastage), split "+mix.join(":")+" ("+g+").",
 "  PCC wet volume: "+f(wet,3)+" m3; dry: "+f(dry,3)+" m3",
 "  CEMENT: "+f(bags,2)+" bags (order "+Math.ceil(bags)+")",
 "  SAND: "+f(sand,3)+" m3 ("+f(sand*35.3147,1)+" cu ft)",
 "  AGGREGATE: "+f(agg,3)+" m3 ("+f(agg*35.3147,1)+" cu ft)"];
 var cost=costLine([["Cement",Math.ceil(bags),"bags",v("pcRateC")]]);
 if(cost)out.push("",cost);
 out.push("","Notes: PCC is levelling/bedding concrete, not a substitute for RCC design. Confirm grade and thickness from your drawing; sub-base compaction and curing are separate.",DISC);
 return out.join("\n");

 }
});
