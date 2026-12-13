/* Stackpile tool: civil-concrete-quantity (Civil & Construction). Loaded on demand by assets/js/tool-lazy.js.
   Civil Wave 1 (13 Dec 2026): preliminary estimation, user-entered rates only. */
"use strict";
__lazyFill("civil-concrete-quantity",{id:"civil-concrete-quantity",cat:"Civil & Construction",name:"Concrete Quantity Calculator (Cement, Sand, Aggregate)",desc:"Nominal-mix concrete quantity: cement bags, sand and aggregate for a slab, beam or footing volume, with wastage and your own rates. IS 456 nominal proportions; preliminary estimate only.",
 sample:"",
 extras:"<div class=\"row\"><div><label class=\"f\" for=\"ccL\">Length (m)</label><input type=\"number\" id=\"ccL\" value=\"10\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"ccW\">Width (m)</label><input type=\"number\" id=\"ccW\" value=\"10\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"ccT\">Thickness / depth (m)</label><input type=\"number\" id=\"ccT\" value=\"0.15\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"ccG\">Grade (nominal mix)</label><select id=\"ccG\"><option value=\"M10\">M10 (1:3:6)</option><option value=\"M15\">M15 (1:2:4)</option><option value=\"M20\" selected>M20 (1:1.5:3)</option><option value=\"M25\">M25 (1:1:2)</option></select></div><div><label class=\"f\" for=\"ccWaste\">Wastage (%)</label><input type=\"number\" id=\"ccWaste\" value=\"5\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"ccRateC\">Your cement rate (Rs/bag, 0 = skip)</label><input type=\"number\" id=\"ccRateC\" value=\"0\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"ccRateS\">Your sand rate (Rs/m3, 0 = skip)</label><input type=\"number\" id=\"ccRateS\" value=\"0\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"ccRateA\">Your aggregate rate (Rs/m3, 0 = skip)</label><input type=\"number\" id=\"ccRateA\" value=\"0\" step=\"any\" min=\"0\"></div></div><p class=\"hint\">Preliminary estimation only - not structural design. Verify quantities, mix design and rates with a licensed civil/structural engineer and current IS codes / your contract before ordering or building. Rates are yours: Stackpile does not supply market rates.</p>",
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

 var L=v("ccL"),W=v("ccW"),Th=v("ccT"),waste=v("ccWaste"),g=$("ccG").value;
 if(L<=0||W<=0||Th<=0)throw new Error("Enter length, width and thickness above zero (metres).");
 if(waste<0||waste>50)throw new Error("Wastage must be between 0 and 50%.");
 var mix={M10:[1,3,6],M15:[1,2,4],M20:[1,1.5,3],M25:[1,1,2]}[g],parts=mix[0]+mix[1]+mix[2];
 var wet=L*W*Th,dry=wet*1.54*(1+waste/100);
 var cem=dry*mix[0]/parts,bags=cem*1440/50,sand=dry*mix[1]/parts,agg=dry*mix[2]/parts;
 var out=["Formula: wet volume = L x W x T; dry volume = wet x 1.54 x (1 + wastage); split by nominal mix "+mix.join(":")+" ("+g+"). Cement bags = cement m3 x 1440 / 50.",
 "  Wet concrete: "+f(wet,3)+" m3 ("+f(wet*35.3147,1)+" cu ft)",
 "  Dry volume (with "+f(waste,1)+"% wastage): "+f(dry,3)+" m3",
 "  CEMENT: "+f(bags,2)+" bags (order "+Math.ceil(bags)+" bags) = "+f(cem,3)+" m3",
 "  SAND: "+f(sand,3)+" m3 ("+f(sand*35.3147,1)+" cu ft)",
 "  AGGREGATE: "+f(agg,3)+" m3 ("+f(agg*35.3147,1)+" cu ft)"];
 var cost=costLine([["Cement",Math.ceil(bags),"bags",v("ccRateC")],["Sand",sand,"m3",v("ccRateS")],["Aggregate",agg,"m3",v("ccRateA")]]);
 if(cost)out.push("",cost);
 out.push("","Assumptions: dry-volume factor 1.54, cement density 1440 kg/m3, 50 kg bags. Nominal mixes per IS 456 Table 9; IS 456 recommends design mix for M20 and above - this is a quantity estimate, not a mix design. Steel, shuttering, curing and labour are not included.",DISC);
 return out.join("\n");

 }
});
