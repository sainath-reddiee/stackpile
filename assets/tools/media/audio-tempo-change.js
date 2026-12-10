/* Stackpile tool: audio-tempo-change (Media). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("audio-tempo-change",{id:"audio-tempo-change",cat:"Media",name:"Change Tempo (Keep Pitch)",desc:"Make audio faster or slower WITHOUT the chipmunk effect: an overlap-add time-stretch (the same engine as the Pitch Shifter, run the other way) changes duration while pitch stays put. Exported as WAV, processed locally.",
 special:"audiotool",audioMode:"tempo",fileAccept:"audio/*",
 fileOpts:'<label class="f" for="atRate">Tempo</label><select id="atRate"><option value="0.5">0.5× — half speed</option><option value="0.75">0.75×</option><option value="1.25" selected>1.25×</option><option value="1.5">1.5×</option><option value="2">2× — double speed</option></select>',sample:""});
