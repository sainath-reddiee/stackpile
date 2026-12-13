/* Stackpile tool: civil-cutting-length (Civil & Construction). Loaded on demand by assets/js/tool-lazy.js.
   Civil Wave 1 (13 Dec 2026): preliminary estimation, user-entered rates only. */
"use strict";
__lazyFill("civil-cutting-length",{id:"civil-cutting-length",cat:"Civil & Construction",name:"Bar Cutting Length Calculator (Hooks & Bend Deductions)",desc:"Cutting length of a straight bar with end hooks and bend deductions, ready to check against your BBS.",
 sample:"",
 extras:"<div class=\"row\"><div><label class=\"f\" for=\"clL\">Member / bar length overall (mm)</label><input type=\"number\" id=\"clL\" value=\"5000\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"clCover\">Clear cover each end (mm)</label><input type=\"number\" id=\"clCover\" value=\"25\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"clD\">Bar diameter (mm)</label><input type=\"number\" id=\"clD\" value=\"12\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"clHooks\">180-degree hooks (count)</label><input type=\"number\" id=\"clHooks\" value=\"2\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"clB90\">90-degree bends (count)</label><input type=\"number\" id=\"clB90\" value=\"2\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"clB45\">45-degree bends (count)</label><input type=\"number\" id=\"clB45\" value=\"0\" step=\"any\" min=\"0\"></div></div><p class=\"hint\">Preliminary estimation only - not structural design. Verify quantities, mix design and rates with a licensed civil/structural engineer and current IS codes / your contract before ordering or building. Rates are yours: Stackpile does not supply market rates.</p>",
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

 var L=v("clL"),cover=v("clCover"),D=v("clD"),hooks=v("clHooks"),b90=v("clB90"),b45=v("clB45");
 if(L<=0||D<=0||cover<0)throw new Error("Enter member length and bar diameter above zero; cover cannot be negative.");
 var straight=L-2*cover,hookAllow=hooks*9*D,deduct=b90*2*D+b45*1*D,cut=straight+hookAllow-deduct;
 if(cut<=0)throw new Error("Cutting length came out zero or negative - check cover, hooks and bends.");
 var out=["Formula: cutting length = (overall length - 2 x cover) + 9D per 180-degree hook - bend deductions (90 deg = 2D, 45 deg = 1D). Detailing per IS 2502 / your drawing.",
 "  Straight portion: "+f(L,0)+" - 2 x "+f(cover,0)+" = "+f(straight,0)+" mm",
 "  Hook allowance: "+f(hooks,0)+" x 9 x "+f(D,0)+" = +"+f(hookAllow,0)+" mm",
 "  Bend deductions: "+f(b90,0)+" x 2D + "+f(b45,0)+" x 1D = -"+f(deduct,0)+" mm",
 "  CUTTING LENGTH: "+f(cut,0)+" mm ("+f(cut/1000,3)+" m); weight "+f(cut/1000*D*D/162.2,2)+" kg/bar"];
 out.push("","Notes: cranked/bent-up bars, lap positions and anchorage into supports are drawing-specific - this checks one straight bar shape only. Confirm hook/bend values your BBS standard uses.",DISC);
 return out.join("\n");

 }
});
