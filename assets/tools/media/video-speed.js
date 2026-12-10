/* Stackpile tool: video-speed (Media). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("video-speed",{id:"video-speed",cat:"Media",name:"Change Video Speed",desc:"Speed a video up or slow it down, re-encoded in real time. Where the browser supports it the audio keeps its pitch (the preservesPitch setting); otherwise the soundtrack shifts with the picture, like tape.",
 special:"videotool",videoMode:"vspeed",fileAccept:"video/*",
 fileOpts:'<label class="f" for="vsRate">Speed</label><select id="vsRate"><option value="0.5">0.5× — slow motion</option><option value="0.75">0.75×</option><option value="1.5">1.5×</option><option value="2">2× — timelapse feel</option></select>',sample:""});
