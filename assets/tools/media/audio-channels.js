/* Stackpile tool: audio-channels (Media). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("audio-channels",{id:"audio-channels",cat:"Media",name:"Stereo ↔ Mono Converter",desc:"Channel surgery on an audio file: mix stereo down to mono, duplicate mono to stereo, swap left and right, or keep only one channel. Exported as WAV, processed locally.",
 special:"audiotool",audioMode:"channels",fileAccept:"audio/*",
 fileOpts:'<label class="f" for="acOp">Operation</label><select id="acOp"><option value="mono">Stereo → mono (average L+R)</option><option value="stereo">Mono → stereo (duplicate)</option><option value="swap">Swap left ↔ right</option><option value="left">Left channel only</option><option value="right">Right channel only</option></select>',sample:""});
