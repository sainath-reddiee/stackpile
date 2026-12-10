/* Stackpile tool: aspect (Design). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("aspect",{id:"aspect",cat:"Design",name:"Aspect Ratio Calculator",desc:"Reduce a resolution to its ratio and scale it to common widths — video, dashboards, social creatives.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="arW">Width</label><input type="number" id="arW" value="1920" min="1"></div><div><label class="f" for="arH">Height</label><input type="number" id="arH" value="1080" min="1"></div></div>',
 noInput:true,
 run:function(){
   var w=parseFloat($("arW").value)||0,h=parseFloat($("arH").value)||0;
   if(!w||!h)throw new Error("Enter both width and height.");
   function gcd(a,b){return b?gcd(b,a%b):a;} var g=gcd(Math.round(w),Math.round(h));
   var out=["Ratio: "+(w/g)+":"+(h/g),"Decimal: "+(w/h).toFixed(3),""];
   [1920,1280,1080,800,640].forEach(function(tw){out.push("Width "+tw+" → height "+Math.round(tw*h/w));});
   [1080,720,480].forEach(function(th){out.push("Height "+th+" → width "+Math.round(th*w/h));});
   return out.join("\n");
 }});
