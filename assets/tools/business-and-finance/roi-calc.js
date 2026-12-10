/* Stackpile tool: roi-calc (Business & Finance). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("roi-calc",{id:"roi-calc",cat:"Business & Finance",name:"ROI Calculator",desc:"Return on investment — gain, ROI % and annualised return over a holding period.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="roiIn">Invested (₹)</label><input type="number" id="roiIn" value="100000"></div><div><label class="f" for="roiOut">Final value (₹)</label><input type="number" id="roiOut" value="135000"></div><div><label class="f" for="roiY">Years held</label><input type="number" id="roiY" value="2" step="0.5"></div></div>',
 noInput:true,
 run:function(){var a=parseFloat($("roiIn").value)||0,b=parseFloat($("roiOut").value)||0,y=parseFloat($("roiY").value)||0;if(!a)throw new Error("Enter the amount invested.");var gain=b-a,roi=gain/a*100;var ann=y>0?(Math.pow(b/a,1/y)-1)*100:null;return ["Gain: ₹"+gain.toLocaleString("en-IN"),"ROI: "+roi.toFixed(2)+"%"+(ann!==null?"\nAnnualised (CAGR): "+ann.toFixed(2)+"% per year":"")].join("\n");}});
