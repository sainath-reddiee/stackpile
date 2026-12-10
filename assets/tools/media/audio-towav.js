/* Stackpile tool: audio-towav (Media). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("audio-towav",{id:"audio-towav",cat:"Media",name:"Audio to WAV Converter",desc:"Convert MP3, M4A, Ogg, FLAC — anything this browser can decode — to a WAV file, optionally resampled to 48 kHz, 44.1 kHz, 22.05 kHz or 16 kHz (the speech rate). WAV is uncompressed PCM: bigger files, zero further quality loss.",
 special:"audiotool",audioMode:"towav",fileAccept:"audio/*,video/*",
 fileOpts:'<label class="f" for="awRate">Sample rate</label><select id="awRate"><option value="0">Keep the source rate</option><option value="48000">48,000 Hz — video standard</option><option value="44100">44,100 Hz — CD</option><option value="22050">22,050 Hz</option><option value="16000">16,000 Hz — speech / ML</option></select>',sample:""});
