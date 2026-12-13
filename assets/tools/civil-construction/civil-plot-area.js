/* Stackpile tool: civil-plot-area (Civil & Construction). Loaded on demand by assets/js/tool-lazy.js.
   Civil Wave 1 (13 Dec 2026): preliminary estimation, user-entered rates only. */
"use strict";
__lazyFill("civil-plot-area",{id:"civil-plot-area",cat:"Civil & Construction",name:"Plot Area Calculator (Rectangle & Four Sides)",desc:"Plot area in sq ft, sq m, cents, gunthas and acres - rectangle, or an irregular four-sided plot split by a diagonal.",
 sample:"",
 extras:"<div class=\"row\"><div><label class=\"f\" for=\"paShape\">Plot shape</label><select id=\"paShape\"><option value=\"rect\" selected>Rectangle (length x width)</option><option value=\"quad\">Four sides + diagonal</option></select></div><div><label class=\"f\" for=\"paUnit\">Input unit</label><select id=\"paUnit\"><option value=\"ft\" selected>Feet</option><option value=\"m\">Metres</option></select></div><div><label class=\"f\" for=\"paL\">Length / side A</label><input type=\"number\" id=\"paL\" value=\"30\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"paW\">Width / side B</label><input type=\"number\" id=\"paW\" value=\"40\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"paC\">Side C (four-side mode)</label><input type=\"number\" id=\"paC\" value=\"30\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"paD\">Side D (four-side mode)</label><input type=\"number\" id=\"paD\" value=\"40\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"paDiag\">Diagonal (four-side mode)</label><input type=\"number\" id=\"paDiag\" value=\"50\" step=\"any\" min=\"0\"></div></div><p class=\"hint\">Preliminary estimation only - not structural design. Verify quantities, mix design and rates with a licensed civil/structural engineer and current IS codes / your contract before ordering or building. Rates are yours: Stackpile does not supply market rates.</p>",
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

 var unit=$("paUnit").value,toSqft=unit==="ft"?1:10.7639,area=null,how="";
 function tri(a,b,c){var s=(a+b+c)/2,inside=s*(s-a)*(s-b)*(s-c);if(inside<=0)throw new Error("Those sides and diagonal cannot form a triangle - re-measure.");return Math.sqrt(inside);}
 if($("paShape").value==="rect"){
   if(v("paL")<=0||v("paW")<=0)throw new Error("Enter length and width above zero.");
   area=v("paL")*v("paW")*toSqft;how=f(v("paL"),2)+" x "+f(v("paW"),2)+" "+unit;
 }else{
   var a=v("paL"),b=v("paW"),c=v("paC"),d=v("paD"),diag=v("paDiag");
   if(Math.min(a,b,c,d,diag)<=0)throw new Error("Enter all four sides and the diagonal above zero.");
   area=(tri(a,b,diag)+tri(c,d,diag))*toSqft;how="two triangles on the diagonal (Heron)";
 }
 var out=["Formula: rectangle = L x W; four-sided plot = Heron area of the two triangles formed by one diagonal. 1 cent = 435.6 sq ft, 1 guntha = 1089 sq ft, 1 acre = 43560 sq ft.",
 "  Plot: "+how,
 "  AREA: "+f(area,1)+" sq ft = "+f(area/10.7639,2)+" sq m = "+f(area/9,1)+" sq yd",
 "  = "+f(area/435.6,3)+" cent = "+f(area/1089,3)+" guntha = "+f(area/43560,4)+" acre = "+f(area/107639,4)+" hectare"];
 out.push("","Notes: for a legal/sale area use a licensed surveyor and the registered document; road widening, setbacks and FSI/FAR are separate from plot area.",DISC);
 return out.join("\n");

 }
});
