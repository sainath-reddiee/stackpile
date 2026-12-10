/* Stackpile tool: gif-maker (Images). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("gif-maker",{id:"gif-maker",cat:"Images",name:"GIF Maker (Images → GIF)",desc:"Turn a sequence of images into an animated GIF: pick the frames in play order, set the width and frame delay, and the hub's own GIF encoder assembles it locally — no upload, no watermark.",
 special:"file",fileMultiple:true,fileAccept:"image/*",
 fileOpts:'<div class="row"><div><label class="f" for="gmWidth">Width (px)</label><input type="number" id="gmWidth" value="480" min="40" max="1600"></div><div><label class="f" for="gmDelay">Frame delay</label><select id="gmDelay"><option value="10">100 ms — snappy</option><option value="20" selected>200 ms</option><option value="30">300 ms</option><option value="50">500 ms — slideshow</option><option value="100">1 s — slideshow</option></select></div></div>',sample:""});
