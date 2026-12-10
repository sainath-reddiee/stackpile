/* Stackpile tool: voice-recorder (Media). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("voice-recorder",{id:"voice-recorder",cat:"Media",name:"Voice Recorder",desc:"Record from your microphone right here and download the take as a file. The recording never leaves your device — the browser's recorder runs locally and stops the mic the moment you finish.",noInput:true,widget:"voicerec",
 extras:'<div class="w-row"><button type="button" class="act" id="wRecStart">Start recording</button><button type="button" class="act2" id="wRecStop" disabled>Stop</button></div><p class="msg" id="wRecMsg"></p><div id="wRecOut"></div>',
 run:function(){return "Use the recorder above: Start, speak, Stop — then play the take back or download it. Nothing is uploaded; the microphone is released as soon as you stop.";}});
