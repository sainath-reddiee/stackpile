/* Stackpile tool: wind-chill (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("wind-chill",{id:"wind-chill",cat:"Utilities",name:"Wind Chill Calculator",desc:"How cold moving air makes it feel — the NWS / Environment Canada wind-chill formula used in official forecasts. Type “temperature, wind speed” and pick the units.",
 sample:"-5, 30",
 extras:'<label class="f" for="wcUnit">Units</label><select id="wcUnit"><option value="m" selected>°C and km/h</option><option value="i">°F and mph</option></select>',
 run:function(inp){
  var p=(inp||"").split(/[,\s]+/).filter(Boolean).map(Number);
  if(p.length<2||isNaN(p[0])||isNaN(p[1]))throw new Error("Type temperature and wind speed, e.g. -5, 30.");
  var imp=($("wcUnit")&&$("wcUnit").value)==="i";
  var T=imp?p[0]:p[0]*9/5+32,V=imp?p[1]:p[1]*0.621371;
  var wcF=35.74+0.6215*T-35.75*Math.pow(V,0.16)+0.4275*T*Math.pow(V,0.16);
  var wcC=(wcF-32)*5/9;
  var frost=wcC<=-55?"Frostbite on exposed skin within 2 minutes":wcC<=-47?"Frostbite within 5 minutes":wcC<=-40?"Frostbite within 10 minutes":wcC<=-28?"Frostbite possible within 10–30 minutes":wcC<=-10?"Frostbite possible with prolonged exposure":"";
  return "Wind chill: "+wcF.toFixed(1)+" °F ("+wcC.toFixed(1)+" °C)\nAir temperature: "+T.toFixed(1)+" °F · Wind: "+V.toFixed(1)+" mph"+(frost?"\n⚠ "+frost:"")+"\n\nThe formula applies at or below 50 °F (10 °C) with wind above 3 mph; outside that range, wind chill equals the air temperature.";
 }});
