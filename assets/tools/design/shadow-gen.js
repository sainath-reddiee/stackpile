/* Stackpile tool: shadow-gen (Design). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("shadow-gen",{id:"shadow-gen",cat:"Design",name:"CSS Shadow Generator",desc:"Build a box-shadow (and text-shadow) from offsets and blur — copy-paste CSS for cards and dashboards.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="shX">X offset (px)</label><input type="number" id="shX" value="0"></div><div><label class="f" for="shY">Y offset (px)</label><input type="number" id="shY" value="6"></div><div><label class="f" for="shBlur">Blur (px)</label><input type="number" id="shBlur" value="18"></div><div><label class="f" for="shColor">Colour</label><input type="text" id="shColor" value="rgba(22,22,22,0.12)"></div></div>',
 noInput:true,
 run:function(){var v="box-shadow: "+$("shX").value+"px "+$("shY").value+"px "+$("shBlur").value+"px "+$("shColor").value+";";return v+"\n\n/* Layered, softer version: */\nbox-shadow: 0 1px 2px rgba(22,22,22,.06), "+$("shX").value+"px "+$("shY").value+"px "+$("shBlur").value+"px "+$("shColor").value+";";}});
