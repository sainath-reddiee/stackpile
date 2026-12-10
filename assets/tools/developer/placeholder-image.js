/* Stackpile tool: placeholder-image (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("placeholder-image",{id:"placeholder-image",cat:"Developer",name:"Placeholder Image Generator",desc:"Generate a placeholder PNG at any size with your own colours and label — for wireframes, layout tests and 'image goes here' slots, without hotlinking a placeholder service.",
 noInput:true,widget:"phimg",
 extras:'<div class="sf-row"><div><label class="f" for="phW">Width</label><input type="number" id="phW" value="800" min="16" max="4000"></div><div><label class="f" for="phH">Height</label><input type="number" id="phH" value="450" min="16" max="4000"></div><div><label class="f" for="phBg">Background</label><input type="color" id="phBg" value="#fdebd5"></div><div><label class="f" for="phFg">Text colour</label><input type="color" id="phFg" value="#26190e"></div><div style="flex:1;min-width:160px"><label class="f" for="phText">Label (blank = dimensions)</label><input type="text" id="phText" placeholder="800 × 450"></div></div>'
 +'<div class="actions"><button type="button" class="act" id="phRender">Render PNG</button></div>'
 +'<div class="wbox"><canvas id="phCanvas" width="800" height="450"></canvas></div>'});
