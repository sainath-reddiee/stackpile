/* Stackpile tool: video-trim (Media). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("video-trim",{id:"video-trim",cat:"Media",name:"Video Trimmer",desc:"Partial — cut a segment out of a video by re-encoding just that range through MediaRecorder. Exact limit: it is a re-encode, not a frame-accurate cut — boundaries land within about half a second, and the output is WebM (or MP4 where the browser offers it), one generation down in quality.",
 special:"videotool",videoMode:"trim",fileAccept:"video/*",sample:"",
 fileOpts:'<div class="row"><div><label class="f" for="vtStart">Start (seconds)</label><input type="number" id="vtStart" value="0" min="0" step="0.1"></div><div><label class="f" for="vtEnd">End (seconds — blank = to the end)</label><input type="number" id="vtEnd" step="0.1" placeholder="end"></div></div>'});
