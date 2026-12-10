/* Stackpile tool: resistor-code (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("resistor-code",{id:"resistor-code",cat:"Utilities",name:"Resistor Colour Code Calculator",desc:"Read a resistor from its colour bands: type the band colours in order (4 or 5 bands) and get the resistance and tolerance. The through-hole resistor's label, decoded.",
 sample:"red violet brown gold",
 run:function(inp){
  var dig={black:0,brown:1,red:2,orange:3,yellow:4,green:5,blue:6,violet:7,purple:7,grey:8,gray:8,white:9};
  var tol={brown:"±1%",red:"±2%",green:"±0.5%",blue:"±0.25%",violet:"±0.1%",grey:"±0.05%",gold:"±5%",silver:"±10%",none:"±20%"};
  var bands=inp.toLowerCase().split(/[\s,]+/).filter(Boolean);
  if(bands.length!==4&&bands.length!==5)throw new Error("Give 4 or 5 band colours in order, e.g. \"red violet brown gold\" (4-band) or \"yellow violet black brown gold\" (5-band).");
  bands.forEach(function(b){if(dig[b]===undefined&&tol[b]===undefined)throw new Error("Unknown colour: "+b);});
  var nDig=bands.length-2;
  var val=0;for(var i=0;i<nDig;i++){if(dig[bands[i]]===undefined)throw new Error("Band "+(i+1)+" ("+bands[i]+") is not a digit colour.");val=val*10+dig[bands[i]];}
  var mult=bands[nDig];if(dig[mult]===undefined&&mult!=="gold"&&mult!=="silver")throw new Error("Multiplier band ("+mult+") is not a valid colour.");
  var power=mult==="gold"?-1:mult==="silver"?-2:dig[mult];
  var ohms=val*Math.pow(10,power);
  var t=tol[bands[bands.length-1]]||"±20%";
  function fmtR(x){if(x>=1e6)return (x/1e6)+" MΩ";if(x>=1e3)return (x/1e3)+" kΩ";return x+" Ω";}
  return ["Resistance: "+fmtR(ohms)+"  ("+ohms.toLocaleString("en-US")+" Ω) "+t,"","Bands: "+bands.join(" · "),"Digits: "+String(val)+" · multiplier ×10^"+power+" · tolerance "+t,"","Read with the tolerance band (gold/silver, or the one set apart) on the right. Resistors are also marked with the value printed on larger bodies — the bands are for the small ones."].join("\n");
 }});
