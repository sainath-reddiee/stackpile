/* Stackpile tool: audio-tempo (Media). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("audio-tempo",{id:"audio-tempo",cat:"Media",name:"Pitch & Tempo Calculator",desc:"Music maths: original BPM and a semitone shift (comma-separated) → new BPM, speed ratio and percent change.",
 sample:"120, 2",
 run:function(inp){var n=inp.split(/[,\n]/).map(function(x){return parseFloat(x);}).filter(function(x){return !isNaN(x);});if(n.length<2)throw new Error("Enter BPM and semitones, e.g. 120, 2");var ratio=Math.pow(2,n[1]/12);return ["Original: "+n[0]+" BPM","Shift: "+n[1]+" semitones","Ratio: "+ratio.toFixed(4)+"× ("+((ratio-1)*100).toFixed(1)+"% speed)","New tempo (pitch-shifted with speed): "+(n[0]*ratio).toFixed(1)+" BPM","","Useful inverses: +12 semitones = 2× speed · −12 = 0.5× · a 6% speed-up ≈ +1 semitone."].join("\n");}});
