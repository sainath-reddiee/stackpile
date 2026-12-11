/* Stackpile tool: protein-intake (Health). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("protein-intake",{id:"protein-intake",cat:"Health",name:"Protein Intake Calculator",desc:"Daily protein target from body weight and activity, with the working shown. Reference ranges only, not medical advice.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="piW">Body weight (kg)</label><input type="number" id="piW" value="70" step="0.1"></div><div><label class="f" for="piAct">Activity level</label><select id="piAct"><option value="0.8">Sedentary (desk job)</option><option value="1.0">Lightly active</option><option value="1.4" selected>Moderately active (3-5 days/week)</option><option value="1.6">Very active (6-7 days/week)</option><option value="2.0">Athlete / heavy training</option></select></div></div>',
 noInput:true,
 run:function(){
   var w=parseFloat($("piW").value),f=parseFloat($("piAct").value);
   if(!(w>0)||!(f>0))throw new Error("Enter a body weight above 0.");
   if(w>400)throw new Error("Check the weight: it looks too high in kg.");
   var target=w*f,low=w*0.8,high=w*2.0;
   return ["Formula: daily protein = body weight (kg) x factor for your activity level",
    "Working: "+w+" kg x "+f.toFixed(1)+" g/kg = "+target.toFixed(0)+" g/day",
    "",
    "Daily protein target: "+target.toFixed(0)+" g/day",
    "Typical range for most adults: "+low.toFixed(0)+" - "+high.toFixed(0)+" g/day (0.8 - 2.0 g/kg)",
    "Per meal (3 meals): about "+(target/3).toFixed(0)+" g  ·  Per meal (4 meals): about "+(target/4).toFixed(0)+" g",
    "",
    "The 0.8 g/kg floor is the standard RDA for adults; active people need more to repair muscle. This is a general reference range, not medical advice - kidney or liver conditions change the safe amount, so ask a clinician if that applies to you."].join("\n");
 }});
