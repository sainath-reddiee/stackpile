/* Stackpile tool: sprite-sheet (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("sprite-sheet",{id:"sprite-sheet",cat:"Developer",name:"Image Sprite Sheet Generator",desc:"Combine several images into one sprite sheet PNG on a tidy grid, with the CSS background-position rules for each sprite written out — the classic web-performance trick, done locally.",
 special:"file",fileMultiple:true,fileAccept:"image/*",sample:"",
 fileOpts:'<div class="sf-row"><div><label class="f" for="ssCols">Columns</label><input type="number" id="ssCols" value="0" min="0" max="16"></div><div><label class="f" for="ssPad">Padding (px)</label><input type="number" id="ssPad" value="0" min="0" max="64"></div></div><p class="desc">Columns 0 = automatic (square-ish grid). Each image is centred in a cell sized to the largest image.</p>'});
