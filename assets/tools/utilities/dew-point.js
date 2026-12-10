/* Stackpile tool: dew-point (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("dew-point",{id:"dew-point",cat:"Utilities",name:"Dew Point Calculator",desc:"The temperature at which air saturates and condensation forms — from temperature and relative humidity, via the Magnus formula. The number that decides fog, dew, and whether a cold pipe sweats.",
 sample:"25, 60",
 extras:'<label class="f" for="dpUnit">Temperature unit</label><select id="dpUnit"><option value="c" selected>°C</option><option value="f">°F</option></select>',
 run:function(inp){
  var p=(inp||"").split(/[,\s]+/).filter(Boolean).map(Number);
  if(p.length<2||isNaN(p[0])||isNaN(p[1]))throw new Error("Type temperature and relative humidity, e.g. 25, 60.");
  var T=($("dpUnit")&&$("dpUnit").value)==="f"?(p[0]-32)*5/9:p[0],RH=Math.min(100,Math.max(1,p[1]));
  var a=17.27,b=237.7,alpha=(a*T)/(b+T)+Math.log(RH/100),dp=(b*alpha)/(a-alpha);
  var comfort=dp<10?"Dry and comfortable":dp<16?"Comfortable for most people":dp<18?"Slightly humid — some feel it":dp<21?"Muggy — uncomfortable for many":dp<24?"Very muggy, oppressive": "Extremely humid — miserable, near tropical saturation";
  return "Dew point: "+dp.toFixed(1)+" °C ("+(dp*9/5+32).toFixed(1)+" °F)\nAir: "+T.toFixed(1)+" °C at "+RH+"% RH · Spread (T − dew point): "+(T-dp).toFixed(1)+" °C\nFeel: "+comfort+"\n\nA small spread means fog or dew is close: when the spread reaches ~0 at the ground, expect condensation on any surface at or below the dew point.";
 }});
