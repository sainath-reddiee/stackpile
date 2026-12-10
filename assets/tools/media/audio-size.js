/* Stackpile tool: audio-size (Media). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("audio-size",{id:"audio-size",cat:"Media",name:"Audio File Size Calculator",desc:"Estimate audio file size from duration, bitrate and channels — podcasts, voice notes, call recordings.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="auMin">Duration (minutes)</label><input type="number" id="auMin" value="30"></div><div><label class="f" for="auKbps">Bitrate (kbps)</label><input type="number" id="auKbps" value="128"></div></div>',
 noInput:true,run:function(){var min=parseFloat($("auMin").value)||0,kb=parseFloat($("auKbps").value)||0;var mb=kb*1000/8*min*60/1e6;return ["Estimated size: "+mb.toFixed(1)+" MB ("+(mb/1024).toFixed(2)+" GB)","","Reference: 64 kbps = voice · 128 kbps = good music · 192–320 kbps = high quality · WAV 44.1kHz/16-bit stereo ≈ 1411 kbps ≈ 10.6 MB/min"].join("\n");}});
