/* Stackpile tool: civil-rebar-weight (Civil & Construction). Loaded on demand by assets/js/tool-lazy.js.
   Civil Wave 1 (13 Dec 2026): preliminary estimation, user-entered rates only. */
"use strict";
__lazyFill("civil-rebar-weight",{id:"civil-rebar-weight",cat:"Civil & Construction",name:"Steel Rebar Weight Calculator (D2/162)",desc:"Weight per metre, per bar and total steel quantity from bar diameter, length and count, with your rate per kg.",
 sample:"",
 extras:"<div class=\"row\"><div><label class=\"f\" for=\"rwD\">Bar diameter (mm)</label><input type=\"number\" id=\"rwD\" value=\"12\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"rwL\">Bar length (m)</label><input type=\"number\" id=\"rwL\" value=\"12\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"rwN\">Number of bars</label><input type=\"number\" id=\"rwN\" value=\"10\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"rwWaste\">Wastage / laps allowance (%)</label><input type=\"number\" id=\"rwWaste\" value=\"3\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"rwRate\">Your steel rate (Rs/kg, 0 = skip)</label><input type=\"number\" id=\"rwRate\" value=\"0\" step=\"any\" min=\"0\"></div></div><p class=\"hint\">Preliminary estimation only - not structural design. Verify quantities, mix design and rates with a licensed civil/structural engineer and current IS codes / your contract before ordering or building. Rates are yours: Stackpile does not supply market rates.</p>",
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

 var D=v("rwD"),L=v("rwL"),N=v("rwN"),waste=v("rwWaste");
 if(D<=0||L<=0||N<1)throw new Error("Enter diameter, length and bar count above zero.");
 var perM=D*D/162.2,perBar=perM*L,total=perBar*N*(1+waste/100);
 var out=["Formula: kg per metre = D x D / 162.2 (D in mm; from steel density 7850 kg/m3, IS 1786 bars). The site shortcut D2/162 gives the same answer to ~0.1%.",
 "  "+f(D,0)+" mm bar: "+f(perM,3)+" kg/m; one "+f(L,2)+" m bar = "+f(perBar,2)+" kg",
 "  "+f(N,0)+" bar(s): "+f(perBar*N,2)+" kg; with "+f(waste,1)+"% allowance: "+f(total,2)+" kg ("+f(total/1000,3)+" tonne)"];
 var cost=costLine([["Steel",total,"kg",v("rwRate")]]);
 if(cost)out.push("",cost);
 out.push("","Notes: actual bar weight varies within IS 1786 tolerances - weighbridge/bundle tags decide payment. Laps, hooks, stirrups and cutting waste must be in your BBS; the allowance % here is yours to set.",DISC);
 return out.join("\n");

 }
});
