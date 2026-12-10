/* Stackpile tool: discount-calc (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("discount-calc",{id:"discount-calc",cat:"Utilities",name:"Discount Calculator",desc:"Sale price after a discount, what you save, and stacked-discount reality (20% + 10% is not 30%).",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="dcPrice">Price (₹)</label><input type="number" id="dcPrice" value="2000"></div><div><label class="f" for="dcOff">Discount (%)</label><input type="number" id="dcOff" value="25"></div><div><label class="f" for="dcOff2">Extra discount (%) — optional</label><input type="number" id="dcOff2" value="0"></div></div>',
 noInput:true,
 run:function(){var p=parseFloat($("dcPrice").value)||0,d=parseFloat($("dcOff").value)||0,d2=parseFloat($("dcOff2").value)||0;var after=p*(1-d/100),final2=after*(1-d2/100);function inr(x){return "₹"+x.toLocaleString("en-IN",{minimumFractionDigits:2,maximumFractionDigits:2});}var out=["After "+d+"% off: "+inr(after)+"  (you save "+inr(p-after)+")"];if(d2)out.push("After extra "+d2+"% off: "+inr(final2)+"  (total effective discount: "+((1-final2/p)*100).toFixed(1)+"%, not "+(d+d2)+"%)");return out.join("\n");}});
