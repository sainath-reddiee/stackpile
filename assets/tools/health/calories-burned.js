/* Stackpile tool: calories-burned (Health). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("calories-burned",{id:"calories-burned",cat:"Health",name:"Calories Burned Calculator",desc:"Calories burned from activity, body weight and duration, using standard MET values, with the maths shown.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="cbAct">Activity</label><select id="cbAct"><option value="3.5">Walking, brisk (MET 3.5)</option><option value="9.8" selected>Running (MET 9.8)</option><option value="7.5">Cycling, moderate (MET 7.5)</option><option value="6.0">Swimming, moderate (MET 6.0)</option><option value="6.0">Strength training (MET 6.0)</option><option value="3.0">Yoga (MET 3.0)</option><option value="4.3">Dancing (MET 4.3)</option><option value="8.0">Football (MET 8.0)</option></select></div><div><label class="f" for="cbW">Body weight (kg)</label><input type="number" id="cbW" value="70" step="0.1"></div><div><label class="f" for="cbMin">Duration (minutes)</label><input type="number" id="cbMin" value="30"></div></div>',
 noInput:true,
 run:function(){
   var met=parseFloat($("cbAct").value),w=parseFloat($("cbW").value),min=parseFloat($("cbMin").value);
   if(!(w>0)||!(min>0))throw new Error("Enter a body weight and a duration.");
   if(w>400)throw new Error("Check the weight: it looks too high in kg.");
   if(min>1440)throw new Error("Duration should be under a day (1440 minutes).");
   var kcal=met*w*(min/60),perHour=met*w;
   return ["Formula: calories = MET x body weight (kg) x hours",
    "Working: "+met+" MET x "+w+" kg x "+(min/60).toFixed(2)+" hours = "+kcal.toFixed(0)+" kcal",
    "",
    "Calories burned: "+Math.round(kcal)+" kcal in "+Math.round(min)+" minutes",
    "Rate: about "+Math.round(perHour)+" kcal per hour at this pace",
    "",
    "MET values are averages from the Compendium of Physical Activities - your real burn moves with speed, hills, fitness and body composition. Treat the number as a guide for comparing activities, not an exact energy bill."].join("\n");
 }});
