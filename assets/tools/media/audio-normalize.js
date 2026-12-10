/* Stackpile tool: audio-normalize (Media). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("audio-normalize",{id:"audio-normalize",cat:"Media",name:"Audio Normaliser",desc:"Normalise an audio file to a target loudness: peak mode scales so the loudest sample hits the ceiling you pick; RMS mode matches average power. Reports before/after peak and RMS in dB — WebAudio, fully local, exported as WAV.",
 special:"audiotool",audioMode:"normalize",fileAccept:"audio/*",sample:"",
 fileOpts:'<label class="f" for="anTarget">Target</label><select id="anTarget"><option value="peak:-0.3">Peak −0.3 dB (loud, safe)</option><option value="peak:-1" selected>Peak −1 dB</option><option value="peak:-3">Peak −3 dB (gentle)</option><option value="rms:-14">RMS −14 dB (podcast-ish)</option><option value="rms:-16">RMS −16 dB</option></select>'});
