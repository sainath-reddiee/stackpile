/* Stackpile tool: simple-interest (Business & Finance). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("simple-interest",{id:"simple-interest",cat:"Business & Finance",name:"Simple Interest Calculator",desc:"Interest = P × R × T — chits, informal loans and textbook problems.",sample:"",
 extras:'<div class="row"><div><label class="f" for="siP">Principal (₹)</label><input type="number" id="siP" value="50000"></div><div><label class="f" for="siR">Rate (% / year)</label><input type="number" id="siR" value="10" step="0.1"></div><div><label class="f" for="siT">Time (years)</label><input type="number" id="siT" value="3" step="0.1"></div></div>',
 noInput:true,
 run:function(){var P=parseFloat($("siP").value)||0,R=parseFloat($("siR").value)||0,T=parseFloat($("siT").value)||0;var I=P*R*T/100;function inr(x){return "₹"+Math.round(x).toLocaleString("en-IN");}return ["Interest: "+inr(I),"Total amount: "+inr(P+I),"Interest per year: "+inr(T?I/T:0),"Interest per month: "+inr(T?I/(T*12):0)].join("\n");}});
