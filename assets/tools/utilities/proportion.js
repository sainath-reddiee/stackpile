/* Stackpile tool: proportion (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("proportion",{id:"proportion",cat:"Utilities",name:"Proportion Calculator",desc:"Solve a : b = c : x — scaling recipes, maps, screen sizes and mixtures.",sample:"",
 extras:'<div class="row"><div><label class="f" for="prA">a</label><input type="number" id="prA" value="3"></div><div><label class="f" for="prB">b</label><input type="number" id="prB" value="4"></div><div><label class="f" for="prC">c</label><input type="number" id="prC" value="600"></div></div>',
 noInput:true,
 run:function(){var a=parseFloat($("prA").value),b=parseFloat($("prB").value),c=parseFloat($("prC").value);if(!a)throw new Error("a cannot be 0.");var x=b*c/a;return [a+" : "+b+" = "+c+" : x","x = "+(Math.round(x*10000)/10000).toLocaleString(),"Check: "+a+" × "+(Math.round(x*10000)/10000)+" = "+b+" × "+c+" = "+(b*c).toLocaleString()].join("\n");}});
