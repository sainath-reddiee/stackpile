/* Stackpile tool: cagr (Business & Finance). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("cagr",{id:"cagr",cat:"Business & Finance",name:"CAGR Calculator",desc:"Compound annual growth rate between a starting and ending value — revenue, portfolio, traffic.",sample:"",
 extras:'<div class="row"><div><label class="f" for="cgB">Beginning value</label><input type="number" id="cgB" value="100000"></div><div><label class="f" for="cgE">Ending value</label><input type="number" id="cgE" value="250000"></div><div><label class="f" for="cgY">Years</label><input type="number" id="cgY" value="5" step="0.1"></div></div>',
 noInput:true,
 run:function(){var b=parseFloat($("cgB").value),e=parseFloat($("cgE").value),y=parseFloat($("cgY").value);if(!(b>0&&e>0&&y>0))throw new Error("Beginning, ending and years must all be positive.");var cagr=(Math.pow(e/b,1/y)-1)*100;return ["CAGR: "+cagr.toFixed(2)+"% per year","Total growth: "+((e/b-1)*100).toFixed(1)+"% over "+y+" years","Multiple: "+(e/b).toFixed(2)+"×","At this rate, the value doubles every ~"+(cagr>0?(Math.log(2)/Math.log(1+cagr/100)).toFixed(1):"—")+" years."].join("\n");}});
