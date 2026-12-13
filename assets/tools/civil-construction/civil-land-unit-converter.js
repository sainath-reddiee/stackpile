/* Stackpile tool: civil-land-unit-converter (Civil & Construction). Loaded on demand by assets/js/tool-lazy.js.
   Civil Wave 1 (13 Dec 2026): preliminary estimation, user-entered rates only. */
"use strict";
__lazyFill("civil-land-unit-converter",{id:"civil-land-unit-converter",cat:"Civil & Construction",name:"Land Unit Converter (Sq Ft, Cent, Guntha, Acre)",desc:"Convert land area between sq ft, sq m, sq yd, cent, guntha, acre and hectare. Bigha is excluded because it varies by state.",
 sample:"",
 extras:"<div class=\"row\"><div><label class=\"f\" for=\"luVal\">Area value</label><input type=\"number\" id=\"luVal\" value=\"1\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"luFrom\">From unit</label><select id=\"luFrom\"><option value=\"sqft\">Sq ft</option><option value=\"sqm\">Sq m</option><option value=\"sqyd\">Sq yd</option><option value=\"cent\">Cent</option><option value=\"guntha\">Guntha</option><option value=\"acre\" selected>Acre</option><option value=\"hectare\">Hectare</option></select></div></div><p class=\"hint\">Preliminary estimation only - not structural design. Verify quantities, mix design and rates with a licensed civil/structural engineer and current IS codes / your contract before ordering or building. Rates are yours: Stackpile does not supply market rates.</p>",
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

 var val=v("luVal"),from=$("luFrom").value;
 if(val<=0)throw new Error("Enter an area above zero.");
 var toSqft={sqft:1,sqm:10.7639,sqyd:9,cent:435.6,guntha:1089,acre:43560,hectare:107639.104};
 var sqft=val*toSqft[from];
 var rows=[["Sq ft",sqft],["Sq m",sqft/10.7639],["Sq yd (gaj)",sqft/9],["Cent",sqft/435.6],["Guntha",sqft/1089],["Acre",sqft/43560],["Hectare",sqft/107639.104]];
 var out=["Formula: everything converts through sq ft (1 cent = 435.6 sq ft, 1 guntha = 1089 sq ft, 1 acre = 43560 sq ft = 100 cent, 1 hectare = 10000 sq m).",
 "  "+f(val,4)+" "+from+" ="];
 rows.forEach(function(r){out.push("  "+r[0]+": "+f(r[1],4));});
 out.push("","Bigha/katha are deliberately not converted: their size varies by state and district, so a single factor would be wrong somewhere. Use your state revenue definition for those.",DISC);
 return out.join("\n");

 }
});
