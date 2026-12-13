/* Stackpile tool: civil-paint-quantity (Civil & Construction). Loaded on demand by assets/js/tool-lazy.js.
   Civil Wave 1 (13 Dec 2026): preliminary estimation, user-entered rates only. */
"use strict";
__lazyFill("civil-paint-quantity",{id:"civil-paint-quantity",cat:"Civil & Construction",name:"Paint & Putty Quantity Calculator",desc:"Paint litres, primer and putty from wall area, coats and the coverage printed on your product, with your own rates.",
 sample:"",
 extras:"<div class=\"row\"><div><label class=\"f\" for=\"paArea\">Wall area (m2)</label><input type=\"number\" id=\"paArea\" value=\"100\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"paOpen\">Openings area (m2)</label><input type=\"number\" id=\"paOpen\" value=\"10\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"paCoats\">Paint coats</label><input type=\"number\" id=\"paCoats\" value=\"2\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"paCov\">Paint coverage (m2/litre/coat, from your tin)</label><input type=\"number\" id=\"paCov\" value=\"10\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"paPrimerCov\">Primer coverage (m2/litre, 0 = skip)</label><input type=\"number\" id=\"paPrimerCov\" value=\"0\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"paPutty\">Putty use (kg/m2, 0 = skip)</label><input type=\"number\" id=\"paPutty\" value=\"0\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"paRate\">Your paint rate (Rs/litre, 0 = skip)</label><input type=\"number\" id=\"paRate\" value=\"0\" step=\"any\" min=\"0\"></div></div><p class=\"hint\">Preliminary estimation only - not structural design. Verify quantities, mix design and rates with a licensed civil/structural engineer and current IS codes / your contract before ordering or building. Rates are yours: Stackpile does not supply market rates.</p>",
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

 var net=v("paArea")-v("paOpen"),coats=v("paCoats"),cov=v("paCov");
 if(net<=0)throw new Error("Net paint area is zero or negative - check area and openings.");
 if(coats<1||cov<=0)throw new Error("Enter at least 1 coat and the coverage from your paint tin (m2/litre/coat).");
 var litres=net*coats/cov;
 var out=["Formula: paint litres = net area x coats / coverage per coat (coverage is product-specific - use the figure on your tin, not a generic promise).",
 "  Net area: "+f(net,2)+" m2 ("+f(net*10.7639,1)+" sq ft); "+f(coats,0)+" coat(s) at "+f(cov,1)+" m2/L/coat",
 "  PAINT: "+f(litres,2)+" litres (buy pack sizes rounding up, same batch/shade)"];
 if(v("paPrimerCov")>0)out.push("  PRIMER (1 coat): "+f(net/v("paPrimerCov"),2)+" litres");
 if(v("paPutty")>0)out.push("  PUTTY: "+f(net*v("paPutty"),1)+" kg at your "+f(v("paPutty"),2)+" kg/m2");
 var cost=costLine([["Paint",litres,"litres",v("paRate")]]);
 if(cost)out.push("",cost);
 out.push("","Notes: rough, porous or dark surfaces cover less; texture and exterior systems differ. Thinner, brushes/rollers, scaffolding and labour are not included.",DISC);
 return out.join("\n");

 }
});
