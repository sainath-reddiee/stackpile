/* Stackpile tool: body-fat (Health). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("body-fat",{id:"body-fat",cat:"Health",name:"Body Fat Calculator",desc:"Body fat percentage by the US Navy tape method, from waist, neck, hip and height. Reference ranges only, not medical advice.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="bfSex">Sex</label><select id="bfSex"><option value="m" selected>Male</option><option value="f">Female</option></select></div><div><label class="f" for="bfW">Waist (cm, at navel)</label><input type="number" id="bfW" value="85" step="0.1"></div><div><label class="f" for="bfN">Neck (cm)</label><input type="number" id="bfN" value="38" step="0.1"></div><div><label class="f" for="bfHip">Hip (cm, women only)</label><input type="number" id="bfHip" value="95" step="0.1"></div><div><label class="f" for="bfH">Height (cm)</label><input type="number" id="bfH" value="172" step="0.1"></div></div>',
 noInput:true,
 run:function(){
   var sex=$("bfSex").value,w=parseFloat($("bfW").value),n=parseFloat($("bfN").value),hip=parseFloat($("bfHip").value),h=parseFloat($("bfH").value);
   if(!(w>0)||!(n>0)||!(h>0))throw new Error("Enter waist, neck and height.");
   if(w<=n)throw new Error("Waist must be larger than neck - check the measurements.");
   if(sex==="f"&&!(hip>0))throw new Error("Enter the hip measurement for the female formula.");
   function lg(x){return Math.log(x)/Math.LN10;}
   var wi=w/2.54,ni=n/2.54,hi=hip/2.54,hin=h/2.54,bf,formula;
   if(sex==="m"){bf=86.010*lg(wi-ni)-70.041*lg(hin)+36.76;formula="86.010 x log10(waist - neck) - 70.041 x log10(height) + 36.76";}
   else{bf=163.205*lg(wi+hi-ni)-97.684*lg(hin)-78.387;formula="163.205 x log10(waist + hip - neck) - 97.684 x log10(height) - 78.387";}
   var band;
   if(sex==="m")band=bf<6?"Essential fat":bf<14?"Athletes":bf<18?"Fitness":bf<25?"Average":"Above average";
   else band=bf<14?"Essential fat":bf<21?"Athletes":bf<25?"Fitness":bf<32?"Average":"Above average";
   return ["Method: US Navy tape method (measurements in inches - your cm values are divided by 2.54 first)",
    "Formula: "+formula,
    "Working: waist "+wi.toFixed(1)+" in, neck "+ni.toFixed(1)+" in, height "+hin.toFixed(1)+" in"+(sex==="f"?", hip "+hi.toFixed(1)+" in":""),
    "",
    "Body fat: "+bf.toFixed(1)+"%",
    "Band: "+band+(sex==="m"?" (men: essential 2-5% · athletes 6-13% · fitness 14-17% · average 18-24% · above 25%)":" (women: essential 10-13% · athletes 14-20% · fitness 21-24% · average 25-31% · above 32%)"),
    "",
    "A tape measure is an estimate - it is usually within 3-4 points of a lab scan. Measure waist at the navel without sucking in, and take each measurement twice. This is a reference range, not a diagnosis."].join("\n");
 }});
