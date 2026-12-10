/* Stackpile tool: bmi (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("bmi",{id:"bmi",cat:"Utilities",name:"BMI Calculator",desc:"Body Mass Index from height and weight, with the standard WHO bands.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="bmiW">Weight (kg)</label><input type="number" id="bmiW" value="70"></div><div><label class="f" for="bmiH">Height (cm)</label><input type="number" id="bmiH" value="172"></div></div>',
 noInput:true,
 run:function(){var w=parseFloat($("bmiW").value)||0,h=(parseFloat($("bmiH").value)||0)/100;if(!w||!h)throw new Error("Enter weight and height.");var bmi=w/(h*h);var band=bmi<18.5?"Underweight":bmi<25?"Normal":bmi<30?"Overweight":"Obese";return ["BMI: "+bmi.toFixed(1),"Band: "+band+" (WHO: <18.5 under · 18.5–24.9 normal · 25–29.9 over · 30+ obese)","","BMI is a rough screen, not a diagnosis — muscle mass and build change the picture."].join("\n");}});
