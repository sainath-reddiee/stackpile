/* Stackpile tool: ideal-weight (Health). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("ideal-weight",{id:"ideal-weight",cat:"Health",name:"Ideal Weight Calculator",desc:"Ideal weight by the Devine formula plus the healthy BMI weight range for your height. Reference ranges only, not medical advice.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="iwSex">Sex</label><select id="iwSex"><option value="m" selected>Male</option><option value="f">Female</option></select></div><div><label class="f" for="iwH">Height (cm)</label><input type="number" id="iwH" value="172" step="0.1"></div></div>',
 noInput:true,
 run:function(){
   var sex=$("iwSex").value,h=parseFloat($("iwH").value);
   if(!(h>0))throw new Error("Enter a height.");
   if(h<100||h>230)throw new Error("Check the height in cm - it should be between 100 and 230.");
   var inch=h/2.54,over=Math.max(0,inch-60),devine=(sex==="m"?50:45.5)+2.3*over;
   var m=h/100,lo=18.5*m*m,hi=24.9*m*m;
   return ["Formula (Devine): "+(sex==="m"?"50 kg":"45.5 kg")+" + 2.3 kg for each inch over 5 feet",
    "Working: "+h+" cm = "+inch.toFixed(1)+" inches, so "+over.toFixed(1)+" inches over 5 feet x 2.3 = "+(2.3*over).toFixed(1)+" kg",
    "",
    "Ideal weight (Devine): "+devine.toFixed(1)+" kg",
    "Healthy weight range (WHO BMI 18.5 - 24.9): "+lo.toFixed(1)+" - "+hi.toFixed(1)+" kg",
    "",
    "Devine gives one number from height alone; the BMI range is usually the more useful guide, because build and muscle change what is healthy for you. Neither is a diagnosis - a clinician reads weight together with waist, blood pressure and blood tests."].join("\n");
 }});
