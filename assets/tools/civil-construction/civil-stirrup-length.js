/* Stackpile tool: civil-stirrup-length (Civil & Construction). Loaded on demand by assets/js/tool-lazy.js.
   Civil Wave 1 (13 Dec 2026): preliminary estimation, user-entered rates only. */
"use strict";
__lazyFill("civil-stirrup-length",{id:"civil-stirrup-length",cat:"Civil & Construction",name:"Stirrup Cutting Length Calculator (Rectangular Link)",desc:"Centreline cutting length and weight of a rectangular stirrup/link from beam size, cover and stirrup diameter.",
 sample:"",
 extras:"<div class=\"row\"><div><label class=\"f\" for=\"stB\">Beam / column width (mm)</label><input type=\"number\" id=\"stB\" value=\"230\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"stD\">Beam depth / column other side (mm)</label><input type=\"number\" id=\"stD\" value=\"450\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"stCover\">Clear cover (mm)</label><input type=\"number\" id=\"stCover\" value=\"25\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"stDia\">Stirrup bar diameter (mm)</label><input type=\"number\" id=\"stDia\" value=\"8\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"stN\">Number of stirrups</label><input type=\"number\" id=\"stN\" value=\"20\" step=\"any\" min=\"0\"></div></div><p class=\"hint\">Preliminary estimation only - not structural design. Verify quantities, mix design and rates with a licensed civil/structural engineer and current IS codes / your contract before ordering or building. Rates are yours: Stackpile does not supply market rates.</p>",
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

 var b=v("stB"),d=v("stD"),cover=v("stCover"),dia=v("stDia"),n=v("stN");
 if(b<=0||d<=0||dia<=0||cover<0)throw new Error("Enter member size and stirrup diameter above zero.");
 var w=b-2*cover-dia,h=d-2*cover-dia;
 if(w<=0||h<=0)throw new Error("Cover + stirrup diameter eats the whole section - check inputs.");
 var hook=Math.max(10*dia,75),cut=2*(w+h)+2*hook,kg=cut/1000*dia*dia/162.2;
 var out=["Formula (centreline estimate): stirrup centreline sides = (size - 2 x cover - stirrup dia); cutting length = 2 x (side1 + side2) + 2 x hook, hook = max(10D, 75 mm).",
 "  Centreline rectangle: "+f(w,0)+" x "+f(h,0)+" mm; hook each end: "+f(hook,0)+" mm",
 "  CUTTING LENGTH: "+f(cut,0)+" mm ("+f(cut/1000,3)+" m) per stirrup",
 "  Weight: "+f(kg,3)+" kg each; "+f(n,0)+" stirrup(s) = "+f(kg*n,2)+" kg"];
 out.push("","Notes: 135-degree hooks, bend deductions and exact centreline geometry follow IS 2502 and your drawing/BBS standard - treat this as a checking estimate, and confirm spacing/zones from the structural drawing, never from this calculator.",DISC);
 return out.join("\n");

 }
});
