/* Stackpile tool: ph-calc (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("ph-calc",{id:"ph-calc",cat:"Utilities",name:"pH Calculator",desc:"Convert between pH, pOH and hydrogen-ion concentration at 25 °C, where pH + pOH = 14.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="phMode">I know</label><select id="phMode"><option value="h">[H⁺] concentration (mol/L)</option><option value="poh">pOH</option><option value="ph">pH</option></select></div><div><label class="f" for="phVal">Value</label><input type="number" id="phVal" value="0.001" step="any"></div></div>',
 noInput:true,
 run:function(){
  var mode=($("phMode")&&$("phMode").value)||"h",val=parseFloat(($("phVal")&&$("phVal").value)||"");
  if(isNaN(val))throw new Error("Enter a numeric value.");
  var ph;
  if(mode==="h"){if(!(val>0))throw new Error("[H⁺] must be positive.");ph=-Math.log10(val);}
  else if(mode==="poh")ph=14-val;
  else ph=val;
  var poh=14-ph,hc=Math.pow(10,-ph),oh=Math.pow(10,-poh);
  function sci(x){return x.toExponential(3)+" mol/L";}
  return ["At 25 °C (pH + pOH = 14):","",
  "pH:   "+ph.toFixed(3),"pOH:  "+poh.toFixed(3),"",
  "[H⁺]  = "+sci(hc),"[OH⁻] = "+sci(oh),"",
  ph<6.5?"Acidic (below 7).":(ph>7.5?"Alkaline / basic (above 7).":"Essentially neutral (around 7)."),
  "The pH + pOH = 14 relation holds at 25 °C; at other temperatures the neutral point shifts slightly."].join("\n");
 }});
