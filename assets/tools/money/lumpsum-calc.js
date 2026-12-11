/* Stackpile tool: lumpsum-calc (Money). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("lumpsum-calc",{id:"lumpsum-calc",cat:"Money",name:"Lumpsum Investment Calculator",desc:"What a one-time investment grows to at a steady yearly return — invested amount, maturity value and the gain, with the assumption stated plainly.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="lsP">Amount invested (₹)</label><input type="number" id="lsP" value="100000" step="1000"></div><div><label class="f" for="lsR">Expected return per year (%)</label><input type="number" id="lsR" value="12" step="0.5"></div><div><label class="f" for="lsY">Years invested</label><input type="number" id="lsY" value="10" step="1"></div></div>',
 noInput:true,
 run:function(){
   var P=parseFloat($("lsP").value),R=parseFloat($("lsR").value),Y=parseFloat($("lsY").value);
   if(!(P>0))throw new Error("Enter an amount invested above ₹0.");
   if(isNaN(R)||R<0)throw new Error("Expected return cannot be negative.");
   if(!(Y>0))throw new Error("Enter a period above 0 years.");
   function fmt(x){return "₹"+Math.round(x).toLocaleString("en-IN");}
   var fv=P*Math.pow(1+R/100,Y),half=P*Math.pow(1+R/100,Y/2),mult=fv/P,dbl=R>0?72/R:0;
   var lines=["Formula: maturity = amount x (1 + return/100)^years.",
   "Amount invested: "+fmt(P),
   "Expected return: "+R+"% a year for "+Y+" years",
   "Value halfway ("+(Y/2)+" years): "+fmt(half),
   "Maturity value: "+fmt(fv),
   "Gain: "+fmt(fv-P)+" — your money grows "+(Math.round(mult*100)/100)+"x"];
   if(R>0)lines.push("Doubling time at "+R+"%: about "+(Math.round(dbl*10)/10)+" years (Rule of 72).");
   lines.push("Assumption: a steady "+R+"% every year, no tax, no fees, no withdrawals. Real returns vary year to year: this is an illustration, not a promise.");
   return lines.join("\n");
 }});
