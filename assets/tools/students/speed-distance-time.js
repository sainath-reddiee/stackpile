/* Stackpile tool: speed-distance-time (Students). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("speed-distance-time",{id:"speed-distance-time",cat:"Students",name:"Speed, Distance & Time Calculator",desc:"Find the missing one of speed, distance and time, with the formula and the substitution shown step by step.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="sdtMode">Find</label><select id="sdtMode"><option value="speed">Speed</option><option value="distance">Distance</option><option value="time">Time</option></select></div><div><label class="f" for="sdtA">Value A</label><input type="number" id="sdtA" value="120" step="any"></div><div><label class="f" for="sdtB">Value B</label><input type="number" id="sdtB" value="2" step="any"></div></div><p class="mono">Speed: A = distance (km), B = time (h). Distance: A = speed (km/h), B = time (h). Time: A = distance (km), B = speed (km/h).</p>',
 noInput:true,
 run:function(){
   var mode=($("sdtMode")&&$("sdtMode").value)||"speed";
   var a=parseFloat($("sdtA").value),b=parseFloat($("sdtB").value);
   if(!(a>0)||!(b>0))throw new Error("Enter two values above zero. Speed mode needs distance and time; distance mode needs speed and time; time mode needs distance and speed.");
   function r(x){return Math.round(x*10000)/10000;}
   function fmt(x){var y=r(x);return String(y);}
   if(mode==="speed"){
     var s=a/b;
     return ["Formula: speed = distance / time","Working: "+fmt(a)+" km / "+fmt(b)+" h = "+fmt(s)+" km/h","Answer: "+fmt(s)+" km/h"].join("\n");
   }
   if(mode==="distance"){
     var d=a*b;
     return ["Formula: distance = speed x time","Working: "+fmt(a)+" km/h x "+fmt(b)+" h = "+fmt(d)+" km","Answer: "+fmt(d)+" km"].join("\n");
   }
   var t=a/b,h=Math.floor(t),m=Math.round((t-h)*60);
   if(m===60){h+=1;m=0;}
   return ["Formula: time = distance / speed","Working: "+fmt(a)+" km / "+fmt(b)+" km/h = "+fmt(t)+" h","Answer: "+fmt(t)+" hours ("+h+" h "+m+" min)"].join("\n");
 }});
