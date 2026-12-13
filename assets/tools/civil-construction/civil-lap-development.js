/* Stackpile tool: civil-lap-development (Civil & Construction). Loaded on demand by assets/js/tool-lazy.js.
   Civil Wave 1 (13 Dec 2026): preliminary estimation, user-entered rates only. */
"use strict";
__lazyFill("civil-lap-development",{id:"civil-lap-development",cat:"Civil & Construction",name:"Lap & Development Length Calculator (IS 456)",desc:"Development length Ld and lap length from bar diameter, steel grade, concrete grade and lap condition, per IS 456 clause 26.2.",
 sample:"",
 extras:"<div class=\"row\"><div><label class=\"f\" for=\"ldD\">Bar diameter (mm)</label><input type=\"number\" id=\"ldD\" value=\"12\" step=\"any\" min=\"0\"></div><div><label class=\"f\" for=\"ldFy\">Steel grade</label><select id=\"ldFy\"><option value=\"415\">Fe415</option><option value=\"500\" selected>Fe500</option><option value=\"550\">Fe550</option></select></div><div><label class=\"f\" for=\"ldGrade\">Concrete grade</label><select id=\"ldGrade\"><option value=\"M20\" selected>M20</option><option value=\"M25\">M25</option><option value=\"M30\">M30</option><option value=\"M35\">M35</option><option value=\"M40\">M40</option></select></div><div><label class=\"f\" for=\"ldType\">What you need</label><select id=\"ldType\"><option value=\"dev\" selected>Development length Ld</option><option value=\"flex\">Lap - flexural tension</option><option value=\"direct\">Lap - direct tension</option><option value=\"comp\">Lap - compression</option></select></div></div><p class=\"hint\">Preliminary estimation only - not structural design. Verify quantities, mix design and rates with a licensed civil/structural engineer and current IS codes / your contract before ordering or building. Rates are yours: Stackpile does not supply market rates.</p>",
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

 var D=v("ldD"),fy=parseFloat($("ldFy").value),tau={"M20":1.2,"M25":1.4,"M30":1.5,"M35":1.7,"M40":1.9}[$("ldGrade").value]*1.6;
 if(D<=0)throw new Error("Enter bar diameter above zero.");
 var Ld=D*0.87*fy/(4*tau),type=$("ldType").value,lap=null,label="";
 if(type==="flex"){lap=Math.max(Ld,30*D);label="Lap (flexural tension) = max(Ld, 30D)";}
 if(type==="direct"){lap=Math.max(2*Ld,30*D);label="Lap (direct tension) = max(2Ld, 30D)";}
 if(type==="comp"){lap=Math.max(Ld,24*D);label="Lap (compression) = max(Ld, 24D)";}
 var out=["Formula (IS 456 cl. 26.2.1): Ld = phi x 0.87fy / (4 x tau_bd); tau_bd for "+$("ldGrade").value+" deformed bars = "+f(tau,2)+" N/mm2 (plain-bar value + 60%).",
 "  Bar: "+f(D,0)+" mm Fe"+f(fy,0)+" in "+$("ldGrade").value,
 "  DEVELOPMENT LENGTH Ld: "+f(Ld,0)+" mm ("+f(Ld/D,1)+"D)"];
 if(lap!==null)out.push("  "+label+": "+f(lap,0)+" mm ("+f(lap/D,1)+"D)");
 out.push("","Notes: lap position, staggering, confinement links and whether a lap is allowed at that location are structural-design decisions (IS 456 cl. 26.2.5). Never place laps from this calculator alone.",DISC);
 return out.join("\n");

 }
});
