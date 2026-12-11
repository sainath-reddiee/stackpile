/* Stackpile tool: bp-checker (Health). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("bp-checker",{id:"bp-checker",cat:"Health",name:"Blood Pressure Checker",desc:"Check a blood pressure reading against the AHA categories, with mean arterial pressure and pulse pressure. Reference ranges only, never a diagnosis.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="bpS">Systolic (top number, mmHg)</label><input type="number" id="bpS" value="120"></div><div><label class="f" for="bpD">Diastolic (bottom number, mmHg)</label><input type="number" id="bpD" value="80"></div></div>',
 noInput:true,
 run:function(){
   var s=parseFloat($("bpS").value),d=parseFloat($("bpD").value);
   if(!(s>0)||!(d>0))throw new Error("Enter both blood pressure numbers.");
   if(s<50||s>260||d<30||d>180)throw new Error("Those numbers look out of range - check the reading and re-enter it.");
   if(d>=s)throw new Error("The bottom number (diastolic) should be lower than the top number (systolic).");
   var cat;
   if(s>180||d>120)cat="Hypertensive crisis";
   else if(s>=140||d>=90)cat="Stage 2 hypertension";
   else if(s>=130||d>=80)cat="Stage 1 hypertension";
   else if(s>=120)cat="Elevated";
   else cat="Normal";
   var map=(s+2*d)/3,pp=s-d;
   var out=["Reading: "+Math.round(s)+" / "+Math.round(d)+" mmHg",
    "Category (AHA): "+cat,
    "Working: mean arterial pressure = ("+Math.round(s)+" + 2 x "+Math.round(d)+") / 3 = "+map.toFixed(1)+" mmHg",
    "Pulse pressure = "+Math.round(s)+" - "+Math.round(d)+" = "+Math.round(pp)+" mmHg",
    "",
    "AHA bands: Normal below 120 and below 80 · Elevated 120-129 and below 80 · Stage 1 130-139 or 80-89 · Stage 2 140 or higher, or 90 or higher · Crisis above 180 or above 120.",
    "A single reading is not a diagnosis - blood pressure moves through the day, and the category is the higher of the two numbers."];
   if(cat==="Hypertensive crisis")out.push("","This reading is in the crisis range. Seek urgent medical care now, especially with chest pain, breathlessness or vision changes.");
   else if(cat==="Stage 2 hypertension"||cat==="Stage 1 hypertension")out.push("","This reading is above the healthy range. Recheck it, and ask a clinician about it - do not start or stop any medicine on the basis of this tool.");
   else if(cat==="Elevated")out.push("","This reading is slightly above normal. Recheck it over a few days, and ask a clinician if it stays up.");
   return out.join("\n");
 }});
