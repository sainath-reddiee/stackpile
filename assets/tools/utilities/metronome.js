/* Stackpile tool: metronome (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("metronome",{id:"metronome",cat:"Utilities",name:"Metronome",desc:"A WebAudio metronome — 40 to 208 BPM with an accented downbeat every 4 beats. Timing is scheduled on the audio clock, so it does not drift.",noInput:true,widget:"metronome",
 extras:'<label class="f" for="wBpm">Tempo — <span id="wBpmVal">90 BPM</span></label><input type="range" id="wBpm" min="40" max="208" value="90"><div class="w-display" id="wDisp">90<small>beats per minute · accent every 4</small></div><div class="w-row"><button type="button" class="act" id="wMain">Start</button></div>',
 run:function(){return "The metronome is above. 60 BPM = one beat per second; most pop sits between 90 and 130.";}});
