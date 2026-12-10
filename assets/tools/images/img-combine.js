/* Stackpile tool: img-combine (Images). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("img-combine",{id:"img-combine",cat:"Images",name:"Image Combiner & Stitcher",desc:"Join images into one: side by side, stacked vertically (the long-screenshot stitch), or in a grid — with a gap and background colour of your choice. Product comparisons, before/afters and chat-screenshot stitches, drawn locally and exported as one PNG.",
 special:"file",fileMultiple:true,fileAccept:"image/*",
 fileOpts:'<div class="row"><div><label class="f" for="cbLayout">Layout</label><select id="cbLayout"><option value="side">Side by side</option><option value="stack">Stacked vertically (stitch)</option><option value="grid">Grid</option></select></div><div><label class="f" for="cbGap">Gap (px)</label><input type="number" id="cbGap" value="12" min="0" max="120"></div><div><label class="f" for="cbBg">Background</label><input type="color" id="cbBg" value="#ffffff"></div></div>',sample:""});
