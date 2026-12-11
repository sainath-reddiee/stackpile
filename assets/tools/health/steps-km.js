/* Stackpile tool: steps-km (Health). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("steps-km",{id:"steps-km",cat:"Health",name:"Steps to km Calculator",desc:"Turn a step count into kilometres from your height, with the stride maths shown.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="skSteps">Steps</label><input type="number" id="skSteps" value="10000"></div><div><label class="f" for="skH">Height (cm)</label><input type="number" id="skH" value="172"></div></div>',
 noInput:true,
 run:function(){
   var steps=parseFloat($("skSteps").value),h=parseFloat($("skH").value);
   if(!(steps>0)||!(h>0))throw new Error("Enter a step count and a height.");
   if(h<100||h>230)throw new Error("Check the height in cm - it should be between 100 and 230.");
   var stride=h*0.413,km=steps*stride/100000,mins=km/5*60;
   var hh=Math.floor(mins/60),mm=Math.round(mins%60);
   return ["Formula: stride length = height x 0.413, then distance = steps x stride length",
    "Working: stride = "+h+" cm x 0.413 = "+stride.toFixed(1)+" cm",
    "Distance = "+Math.round(steps).toLocaleString("en-IN")+" steps x "+stride.toFixed(1)+" cm = "+(steps*stride/100).toFixed(0)+" m",
    "",
    "Distance: "+km.toFixed(2)+" km ("+(km*0.621371).toFixed(2)+" miles)",
    "Walking time at 5 km/h: about "+(hh>0?hh+" h "+mm+" min":mm+" min"),
    "",
    "Stride length varies with pace and leg length, so 0.413 x height is an average, not a measurement. For an exact distance, use a mapped walk or a GPS watch."].join("\n");
 }});
