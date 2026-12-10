/* Stackpile tool: commission-calc (Business & Finance). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("commission-calc",{id:"commission-calc",cat:"Business & Finance",name:"Commission Calculator",desc:"Commission on a sale at a flat rate, with the seller's net and the effective split.",sample:"",
 extras:'<div class="row"><div><label class="f" for="cmAmt">Sale amount (₹)</label><input type="number" id="cmAmt" value="250000"></div><div><label class="f" for="cmRate">Commission (%)</label><input type="number" id="cmRate" value="8" step="0.1"></div></div>',
 noInput:true,
 run:function(){var A=parseFloat($("cmAmt").value)||0,R=(parseFloat($("cmRate").value)||0)/100;function inr(x){return "₹"+Math.round(x).toLocaleString("en-IN");}return ["Commission ("+(R*100)+"%): "+inr(A*R),"House / seller keeps: "+inr(A*(1-R)),"Split: "+(R*100)+"% / "+(100-R*100)+"%"].join("\n");}});
