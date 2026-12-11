/* Stackpile tool: water-intake (Health). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("water-intake",{id:"water-intake",cat:"Health",name:"Water Intake Calculator",desc:"Daily water target from body weight, exercise and heat, with the maths shown. A general guide, not medical advice.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="wiW">Body weight (kg)</label><input type="number" id="wiW" value="70" step="0.1"></div><div><label class="f" for="wiAct">Exercise today</label><select id="wiAct"><option value="0">None / rest day</option><option value="250">Light (under 30 min)</option><option value="500" selected>Moderate (30-60 min)</option><option value="1000">Long or intense (over 60 min)</option></select></div><div><label class="f" for="wiHot">Weather</label><select id="wiHot"><option value="0" selected>Normal</option><option value="500">Hot or humid</option></select></div></div>',
 noInput:true,
 run:function(){
   var w=parseFloat($("wiW").value),ex=parseFloat($("wiAct").value),hot=parseFloat($("wiHot").value);
   if(!(w>0))throw new Error("Enter a body weight above 0.");
   if(w>400)throw new Error("Check the weight: it looks too high in kg.");
   var base=35*w,total=base+ex+hot,low=30*w,high=40*w;
   return ["Formula: daily water = body weight (kg) x 35 ml, plus extra for exercise and heat",
    "Working: "+w+" kg x 35 ml = "+Math.round(base).toLocaleString("en-IN")+" ml, plus "+Math.round(ex+hot)+" ml extra = "+Math.round(total).toLocaleString("en-IN")+" ml",
    "",
    "Daily water target: "+(total/1000).toFixed(2)+" litres ("+Math.round(total)+" ml)",
    "About "+(total/250).toFixed(1)+" glasses of 250 ml  ·  About "+(total/500).toFixed(1)+" bottles of 500 ml",
    "Usual range for your weight: "+(low/1000).toFixed(2)+" - "+(high/1000).toFixed(2)+" litres (30 - 40 ml per kg)",
    "",
    "Food, tea and coffee all add water, so this is total fluid, not just plain water. Thirst, urine colour and how you feel matter more than hitting a number exactly - and some conditions limit fluids, so ask a clinician if a doctor has ever restricted yours."].join("\n");
 }});
