/* Stackpile tool: heat-index (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("heat-index",{id:"heat-index",cat:"Utilities",name:"Heat Index Calculator",desc:"How hot it actually feels: air temperature plus humidity through the NOAA Rothfusz regression — the number behind heat warnings. Type “temperature, humidity %” and pick the unit.",
 sample:"35, 60",
 extras:'<label class="f" for="hiUnit">Temperature unit</label><select id="hiUnit"><option value="c" selected>°C</option><option value="f">°F</option></select>',
 run:function(inp){
  var p=(inp||"").split(/[,\s]+/).filter(Boolean).map(Number);
  if(p.length<2||isNaN(p[0])||isNaN(p[1]))throw new Error("Type temperature and relative humidity, e.g. 35, 60.");
  var F=($("hiUnit")&&$("hiUnit").value)==="f"?p[0]:p[0]*9/5+32,R=Math.min(100,Math.max(0,p[1]));
  var hi=-42.379+2.04901523*F+10.14333127*R-0.22475541*F*R-0.00683783*F*F-0.05481717*R*R+0.00122874*F*F*R+0.00085282*F*R*R-0.00000199*F*F*R*R;
  if(R<13&&(F>=80&&F<=112))hi-=((13-R)/4)*Math.sqrt((17-Math.abs(F-95))/17);
  if(R>85&&(F>=80&&F<=87))hi+=((R-85)/10)*((87-F)/5);
  var cat=hi<80?"No heat stress expected":hi<90?"Caution — fatigue possible with prolonged exposure":hi<103?"Extreme caution — heat cramps and exhaustion likely":hi<125?"Danger — heat stroke probable with continued exposure":"Extreme danger — heat stroke imminent";
  return "Heat index: "+hi.toFixed(1)+" °F ("+( (hi-32)*5/9 ).toFixed(1)+" °C)\nAir temperature: "+F.toFixed(1)+" °F · Humidity: "+R+"%\nNOAA category: "+cat+"\n\nThe regression is defined for air temperatures of 80 °F and above; below that, the heat index is simply the air temperature.";
 }});
