/* Stackpile tool: civil-brick-masonry (Civil & Construction). Loaded on demand by assets/js/tool-lazy.js.
   Civil Wave 1 (13 Dec 2026): preliminary estimation, user-entered rates only. */
"use strict";
__lazyFill("civil-brick-masonry",{id:"civil-brick-masonry",cat:"Civil & Construction",name:"Brick Masonry Calculator (Bricks, Cement, Sand)",desc:"Bricks, mortar cement and sand for a wall, with openings, mortar ratio, wastage and your own rates. Preliminary estimate only.",
 sample:"",
 extras:"<div class=\"row\"><div><label class=\"f\" for=\"bmL\">Wall length (m)</label><input type=\"number\" id=\"bmL\" value=\"10\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"bmH\">Wall height (m)</label><input type=\"number\" id=\"bmH\" value=\"3\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"bmT\">Wall thickness (m)</label><input type=\"number\" id=\"bmT\" value=\"0.23\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"bmOpen\">Openings area (m2, doors/windows)</label><input type=\"number\" id=\"bmOpen\" value=\"0\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"bmRatio\">Mortar ratio (cement:sand)</label><select id=\"bmRatio\"><option value=\"1:4\">1:4</option><option value=\"1:6\" selected>1:6</option><option value=\"1:8\">1:8</option></select></div><div><label class=\"f\" for=\"bmWaste\">Wastage (%)</label><input type=\"number\" id=\"bmWaste\" value=\"5\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"bmRateB\">Your brick rate (Rs/brick, 0 = skip)</label><input type=\"number\" id=\"bmRateB\" value=\"0\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"bmRateC\">Your cement rate (Rs/bag, 0 = skip)</label><input type=\"number\" id=\"bmRateC\" value=\"0\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"bmRateS\">Your sand rate (Rs/m3, 0 = skip)</label><input type=\"number\" id=\"bmRateS\" value=\"0\" step=\"any\" min=\"0\"></div></div><p class=\"hint\">Preliminary estimation only - not structural design. Verify quantities, mix design and rates with a licensed civil/structural engineer and current IS codes / your contract before ordering or building. Rates are yours: Stackpile does not supply market rates.</p>",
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

 var L=v("bmL"),H=v("bmH"),Th=v("bmT"),open=v("bmOpen"),waste=v("bmWaste");
 if(L<=0||H<=0||Th<=0)throw new Error("Enter wall length, height and thickness above zero (metres).");
 if(open<0||open>=L*H)throw new Error("Openings area must be smaller than the wall face area.");
 if(waste<0||waste>50)throw new Error("Wastage must be between 0 and 50%.");
 var vol=(L*H-open)*Th;
 var brickMortar=0.20*0.10*0.10,brickSolid=0.19*0.09*0.09;
 var count=vol/brickMortar,countW=count*(1+waste/100);
 var mortarWet=Math.max(0,vol-count*brickSolid),mortarDry=mortarWet*1.30*(1+waste/100);
 var ratio=parseFloat($("bmRatio").value.split(":")[1]),parts=1+ratio;
 var cem=mortarDry/parts,bags=cem*1440/50,sand=mortarDry*ratio/parts;
 var out=["Formula: wall volume = (L x H - openings) x thickness; bricks = volume / 0.002 m3 (190x90x90 mm brick + 10 mm mortar = 200x100x100 mm); mortar = wall volume - solid brick volume, dry factor 1.30.",
 "  Wall volume: "+f(vol,3)+" m3",
 "  BRICKS: "+f(count,0)+" nos; with "+f(waste,1)+"% wastage order "+Math.ceil(countW)+" nos",
 "  Mortar (wet): "+f(mortarWet,3)+" m3; dry: "+f(mortarDry,3)+" m3 at "+$("bmRatio").value,
 "  CEMENT: "+f(bags,2)+" bags (order "+Math.ceil(bags)+")",
 "  SAND: "+f(sand,3)+" m3 ("+f(sand*35.3147,1)+" cu ft)"];
 var cost=costLine([["Bricks",Math.ceil(countW),"nos",v("bmRateB")],["Cement",Math.ceil(bags),"bags",v("bmRateC")],["Sand",sand,"m3",v("bmRateS")]]);
 if(cost)out.push("",cost);
 out.push("","Assumptions: standard 190x90x90 mm brick (IS 1077 size) with 10 mm joints. Block masonry, lintels, plaster and labour are separate. Measure openings and deduct them; do not double-count columns/beams in the wall length.",DISC);
 return out.join("\n");

 }
});
