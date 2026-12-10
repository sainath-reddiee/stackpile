/* Stackpile tool: radius-gen (Design). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("radius-gen",{id:"radius-gen",cat:"Design",name:"Border Radius Generator",desc:"Per-corner border-radius CSS — cards, avatars, blob-ish panels.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="brTL">Top-left</label><input type="number" id="brTL" value="16"></div><div><label class="f" for="brTR">Top-right</label><input type="number" id="brTR" value="16"></div><div><label class="f" for="brBR">Bottom-right</label><input type="number" id="brBR" value="16"></div><div><label class="f" for="brBL">Bottom-left</label><input type="number" id="brBL" value="16"></div></div>',
 noInput:true,
 run:function(){return "border-radius: "+$("brTL").value+"px "+$("brTR").value+"px "+$("brBR").value+"px "+$("brBL").value+"px;\n\n/* Tailwind: */\nrounded-["+$("brTL").value+"px_"+$("brTR").value+"px_"+$("brBR").value+"px_"+$("brBL").value+"px]";}});
