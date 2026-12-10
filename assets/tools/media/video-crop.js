/* Stackpile tool: video-crop (Media). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("video-crop",{id:"video-crop",cat:"Media",name:"Crop Video",desc:"Crop a video to 1:1, 9:16, 4:5 or 16:9 (centred) and re-encode it in real time — the clip plays once while it is captured, exactly like the hub's other video tools. Output is WebM or MP4, whichever this browser can encode.",
 special:"videotool",videoMode:"crop",fileAccept:"video/*",
 fileOpts:'<label class="f" for="vcrRatio">Crop to</label><select id="vcrRatio"><option value="1">1:1 — square</option><option value="0.5625">9:16 — reels / shorts</option><option value="0.8">4:5 — feed portrait</option><option value="1.7778">16:9 — widescreen</option></select>',sample:""});
