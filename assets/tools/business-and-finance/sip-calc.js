/* Stackpile tool: sip-calc (Business & Finance). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("sip-calc",{id:"sip-calc",cat:"Business & Finance",name:"SIP Calculator",desc:"Monthly SIP maturity value — invested, gains and total — for mutual-fund planning.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="sipM">Monthly SIP (₹)</label><input type="number" id="sipM" value="10000"></div><div><label class="f" for="sipR">Expected return (% / year)</label><input type="number" id="sipR" value="12" step="0.1"></div><div><label class="f" for="sipY">Years</label><input type="number" id="sipY" value="10"></div></div>',
 noInput:true,
 run:function(){var m=parseFloat($("sipM").value)||0,annual=(parseFloat($("sipR").value)||0)/100,y=parseFloat($("sipY").value)||0;var r=annual/12,n=Math.round(y*12);var fv=r>0?m*((Math.pow(1+r,n)-1)/r)*(1+r):m*n;var inv=m*n;function inr(x){return "₹"+Math.round(x).toLocaleString("en-IN");}return ["Invested:      "+inr(inv),"Est. gains:    "+inr(fv-inv),"Maturity value: "+inr(fv),"","Illustration only — markets vary; this is not financial advice."].join("\n");}});
