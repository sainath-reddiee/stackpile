/* Stackpile tool: civil-tiles-flooring (Civil & Construction). Loaded on demand by assets/js/tool-lazy.js.
   Civil Wave 1 (13 Dec 2026): preliminary estimation, user-entered rates only. */
"use strict";
__lazyFill("civil-tiles-flooring",{id:"civil-tiles-flooring",cat:"Civil & Construction",name:"Tiles & Flooring Calculator (Tiles and Boxes)",desc:"Floor/wall tiles and boxes to order from room size, tile size, wastage and tiles per box, with your own box rate.",
 sample:"",
 extras:"<div class=\"row\"><div><label class=\"f\" for=\"tiL\">Room length (m)</label><input type=\"number\" id=\"tiL\" value=\"5\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"tiW\">Room width (m)</label><input type=\"number\" id=\"tiW\" value=\"4\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"tiTL\">Tile length (mm)</label><input type=\"number\" id=\"tiTL\" value=\"600\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"tiTW\">Tile width (mm)</label><input type=\"number\" id=\"tiTW\" value=\"600\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"tiWaste\">Wastage / cutting (%)</label><input type=\"number\" id=\"tiWaste\" value=\"10\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"tiBox\">Tiles per box</label><input type=\"number\" id=\"tiBox\" value=\"4\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"tiRate\">Your rate (Rs/box, 0 = skip)</label><input type=\"number\" id=\"tiRate\" value=\"0\" step=\"any\" min=\"0\"></div></div><p class=\"hint\">Preliminary estimation only - not structural design. Verify quantities, mix design and rates with a licensed civil/structural engineer and current IS codes / your contract before ordering or building. Rates are yours: Stackpile does not supply market rates.</p>",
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

 var area=v("tiL")*v("tiW"),tile=v("tiTL")/1000*(v("tiTW")/1000),waste=v("tiWaste"),perBox=v("tiBox");
 if(area<=0||tile<=0)throw new Error("Enter room and tile sizes above zero.");
 if(perBox<1)throw new Error("Tiles per box must be at least 1.");
 var exact=area/tile,withWaste=exact*(1+waste/100),tiles=Math.ceil(withWaste),boxes=Math.ceil(tiles/perBox);
 var out=["Formula: tiles = room area / tile area x (1 + wastage), rounded up; boxes = tiles / tiles per box, rounded up.",
 "  Room area: "+f(area,2)+" m2 ("+f(area*10.7639,1)+" sq ft); tile: "+f(v("tiTL"),0)+"x"+f(v("tiTW"),0)+" mm = "+f(tile,3)+" m2",
 "  Exact tiles: "+f(exact,1)+"; with "+f(waste,1)+"% wastage: "+f(withWaste,1),
 "  TILES TO ORDER: "+tiles+" nos = "+boxes+" box(es) of "+f(perBox,0)];
 var cost=costLine([["Tiles",boxes,"boxes",v("tiRate")]]);
 if(cost)out.push("",cost);
 out.push("","Notes: diagonal laying, borders and skirting need extra - raise wastage. Keep one spare box from the same batch/shade for future repairs. Adhesive/mortar, grout and labour are not included.",DISC);
 return out.join("\n");

 }
});
