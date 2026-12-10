/* Stackpile tool: screen-recorder (Media). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("screen-recorder",{id:"screen-recorder",cat:"Media",name:"Screen Recorder",desc:"Record your screen (or one window / tab) and download the capture as a WebM video. Uses the browser's own screen-share picker — you choose exactly what is recorded, and the file is made locally.",noInput:true,widget:"screenrec",
 extras:'<div class="w-row"><button type="button" class="act" id="wScrStart">Start screen recording</button><button type="button" class="act2" id="wScrStop" disabled>Stop</button></div><p class="msg" id="wScrMsg"></p><div id="wScrOut"></div>',
 run:function(){return "Use the recorder above. Desktop Chrome / Edge / Firefox support screen capture; most phone browsers do not — the tool will say so if yours cannot.";}});
