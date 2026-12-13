/* Stackpile tool: civil-house-cost (Civil & Construction). Loaded on demand by assets/js/tool-lazy.js.
   Civil Wave 1 (13 Dec 2026): preliminary estimation, user-entered rates only. */
"use strict";
__lazyFill("civil-house-cost",{id:"civil-house-cost",cat:"Civil & Construction",name:"House Construction Cost Estimator (Your Rate per Sq Ft)",desc:"Budget estimate from built-up area and YOUR rate per sq ft, with contingency and GST you enter. No market rate is supplied or implied.",
 sample:"",
 extras:"<div class=\"row\"><div><label class=\"f\" for=\"hcArea\">Built-up area (sq ft)</label><input type=\"number\" id=\"hcArea\" value=\"1000\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"hcFloors\">Floors</label><input type=\"number\" id=\"hcFloors\" value=\"1\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"hcRate\">YOUR rate (Rs/sq ft) - from your contractor/quote</label><input type=\"number\" id=\"hcRate\" value=\"0\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"hcCont\">Contingency (%)</label><input type=\"number\" id=\"hcCont\" value=\"5\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"hcGst\">GST / taxes to add (%)</label><input type=\"number\" id=\"hcGst\" value=\"0\" step=\"any\" min=\"0\"></div></div><p class=\"hint\">Preliminary estimation only - not structural design. Verify quantities, mix design and rates with a licensed civil/structural engineer and current IS codes / your contract before ordering or building. Rates are yours: Stackpile does not supply market rates.</p>",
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

 var area=v("hcArea"),rate=v("hcRate"),cont=v("hcCont"),gst=v("hcGst"),floors=Math.max(1,Math.round(v("hcFloors")||1));
 if(area<=0)throw new Error("Enter built-up area above zero (sq ft).");
 if(rate<=0)return ["Enter YOUR rate per sq ft (from a contractor quote or your own budget) and press Run again.","Stackpile does not supply a market rate, so this estimator deliberately has no default rate and no total until you enter yours.","Built-up area entered: "+f(area,0)+" sq ft. Formula once your rate is in: total = area x your rate x (1 + contingency) x (1 + GST/taxes).",DISC].join("\n");
 var base=area*rate,total=base*(1+cont/100)*(1+gst/100);
 var out=["Formula: base = built-up area x your rate; total = base x (1 + contingency) x (1 + GST/taxes you entered).",
 "  Built-up area: "+f(area,0)+" sq ft over "+floors+" floor(s) ("+f(area/floors,0)+" sq ft/floor average)",
 "  Your rate: "+inr(rate)+" / sq ft",
 "  BASE ESTIMATE: "+inr(base),
 "  With "+f(cont,1)+"% contingency"+(gst>0?" and "+f(gst,1)+"% GST/taxes":"")+": "+inr(total),
 "  Effective: "+inr(total/area)+" / sq ft all-in on these inputs"];
 out.push("","What a per-sq-ft rate hides: soil/foundation type, structure vs finishing split, specifications, approvals, compound wall, sump/septic, EB/water connections, interiors and escalation. Get an itemised BOQ (try the BOQ pipeline) and a written agreement with stage payments before committing.",DISC);
 return out.join("\n");

 }
});
