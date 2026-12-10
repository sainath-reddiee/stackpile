/* Stackpile tool: px-rem (Design). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("px-rem",{id:"px-rem",cat:"Design",name:"px → rem Converter",desc:"Convert pixel values to rem against a base font size — the conversion every design-system token file needs, for a whole list at once.",
 sample:"8, 12, 14, 16, 20, 24, 32, 48, 64",
 extras:'<label class="f" for="pxBase">Base font size (px)</label><input type="number" id="pxBase" value="16" min="8" max="24">',
 run:function(inp){
   var base=parseFloat(($("pxBase")&&$("pxBase").value)||"16")||16;
   var vals=inp.split(/[\s,]+/).map(function(v){return parseFloat(v);}).filter(function(v){return !isNaN(v);});
   if(!vals.length)throw new Error("Enter pixel values, separated by commas or spaces.");
   var rows=vals.map(function(v){var r=v/base;return "  "+v+"px → "+(Math.round(r*10000)/10000)+"rem";});
   return ["Base: "+base+"px",""].concat(rows).concat(["","rem scales with the user's root font-size setting — that's the accessibility point. Use rem for type and spacing, keep px for 1px borders and hairlines."]).join("\n");
 }});
