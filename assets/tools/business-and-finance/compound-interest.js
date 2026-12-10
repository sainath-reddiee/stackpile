/* Stackpile tool: compound-interest (Business & Finance). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("compound-interest",{id:"compound-interest",cat:"Business & Finance",name:"Compound Interest Calculator",desc:"Future value with yearly compounding — savings, chits and long-term goals.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="ciP">Principal (₹)</label><input type="number" id="ciP" value="100000"></div><div><label class="f" for="ciR">Rate (% / year)</label><input type="number" id="ciR" value="8" step="0.1"></div><div><label class="f" for="ciY">Years</label><input type="number" id="ciY" value="10"></div></div>',
 noInput:true,
 run:function(){var P=parseFloat($("ciP").value)||0,r=(parseFloat($("ciR").value)||0)/100,y=parseFloat($("ciY").value)||0;var A=P*Math.pow(1+r,y);function inr(x){return "₹"+Math.round(x).toLocaleString("en-IN");}return ["Future value: "+inr(A),"Interest earned: "+inr(A-P),"Growth: "+(P?((A/P-1)*100).toFixed(1):"0")+"% over "+y+" years","","Rule of 72: money doubles in ~"+(r>0?(72/(r*100)).toFixed(1):"—")+" years at this rate."].join("\n");}});
