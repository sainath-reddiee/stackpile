/* Stackpile tool: breakeven (Business & Finance). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("breakeven",{id:"breakeven",cat:"Business & Finance",name:"Break-even Calculator",desc:"Units and revenue needed to cover fixed costs — pricing and product decisions.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="beFixed">Fixed costs (₹)</label><input type="number" id="beFixed" value="100000"></div><div><label class="f" for="bePrice">Price per unit (₹)</label><input type="number" id="bePrice" value="500"></div><div><label class="f" for="beVar">Variable cost per unit (₹)</label><input type="number" id="beVar" value="300"></div></div>',
 noInput:true,
 run:function(){var f=parseFloat($("beFixed").value)||0,p=parseFloat($("bePrice").value)||0,v=parseFloat($("beVar").value)||0;var margin=p-v;if(margin<=0)throw new Error("Price must exceed variable cost per unit.");var units=Math.ceil(f/margin);return ["Contribution margin per unit: ₹"+margin.toLocaleString("en-IN"),"Break-even units: "+units.toLocaleString("en-IN"),"Break-even revenue: ₹"+(units*p).toLocaleString("en-IN")].join("\n");}});
