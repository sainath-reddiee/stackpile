/* Stackpile tool: dead-pixel (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("dead-pixel",{id:"dead-pixel",cat:"Utilities",name:"Dead Pixel Test",desc:"Fill the panel with flat colours — black, white, red, green, blue and more — so a dead or stuck pixel stands out as the one dot that does not change. Click the panel (or Next) to step through; Full screen gives the cleanest look.",
 sample:"",
 noInput:true,widget:"deadpixel",
 extras:'<div id="dpPanel" style="height:280px;border-radius:10px;background:#000;cursor:pointer;border:1px solid var(--line)"></div><div class="w-row"><button type="button" class="act" id="dpNext">Next colour</button><button type="button" class="act2" id="dpFull">Full screen</button></div><p id="dpName" style="margin-top:8px">Black — look for a pixel that is not black.</p>',
 run:function(){var d=WIDGET.data.dp;if(!d)return "The colour panel is above — click it to step through the colours.";return "Now showing: "+d.cols[d.i][1]+". A dead pixel stays black on the bright colours; a stuck pixel keeps one colour on all of them. Clean the screen first — dust impersonates dead pixels perfectly.";}});
