/* Stackpile tool: civil-slope-gradient (Civil & Construction). Loaded on demand by assets/js/tool-lazy.js.
   Civil Wave 1 (13 Dec 2026): preliminary estimation, user-entered rates only. */
"use strict";
__lazyFill("civil-slope-gradient",{id:"civil-slope-gradient",cat:"Civil & Construction",name:"Slope & Gradient Calculator (Rise, Run, Ratio, Degrees)",desc:"Gradient percent, 1-in-x ratio, angle and slope length from rise and run - for ramps, roads, drains and roofs.",
 sample:"",
 extras:"<div class=\"row\"><div><label class=\"f\" for=\"sgRise\">Rise (vertical, any unit)</label><input type=\"number\" id=\"sgRise\" value=\"1\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"sgRun\">Run (horizontal, same unit)</label><input type=\"number\" id=\"sgRun\" value=\"20\" step=\"any\" min=\"0\"></div></div><p class=\"hint\">Preliminary estimation only - not structural design. Verify quantities, mix design and rates with a licensed civil/structural engineer and current IS codes / your contract before ordering or building. Rates are yours: Stackpile does not supply market rates.</p>",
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

 var rise=v("sgRise"),run=v("sgRun");
 if(run<=0)throw new Error("Run (horizontal distance) must be above zero.");
 if(rise<0)throw new Error("Rise cannot be negative - swap start/end points for a fall.");
 var ratio=rise/run,deg=Math.atan(ratio)*180/Math.PI,slopeLen=Math.sqrt(rise*rise+run*run);
 var out=["Formula: gradient = rise / run; percent = gradient x 100; ratio = 1 in (run/rise); angle = atan(rise/run).",
 "  Rise "+f(rise,3)+" over run "+f(run,3)+" (same unit)",
 "  GRADIENT: "+f(ratio*100,2)+"%"+(rise>0?" = 1 in "+f(run/rise,2):" (level)"),
 "  ANGLE: "+f(deg,2)+" degrees",
 "  Slope (hypotenuse) length: "+f(slopeLen,3)+" in your unit; fall per 1 unit run: "+f(ratio,4)];
 out.push("","Notes: ramp/drain/road gradient limits come from your applicable code/drawing (accessibility, drainage self-cleansing, vehicle ramps differ) - this calculator only converts the geometry.",DISC);
 return out.join("\n");

 }
});
