/* Stackpile tool: video-convert (Media). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("video-convert",{id:"video-convert",cat:"Media",name:"Video Converter (WebM / MP4)",desc:"Partial — convert a video between container formats by re-encoding through MediaRecorder. Exact limit: output depends on the browser's own encoders — WebM (VP9/VP8) almost everywhere, MP4 only where the browser offers an MP4 MediaRecorder (Safari, newer Chrome); the tool reports the codec it actually used and never pretends otherwise.",
 special:"videotool",videoMode:"convert",fileAccept:"video/*",sample:"",
 fileOpts:'<label class="f" for="vcvFormat">Target format</label><select id="vcvFormat"><option value="webm">WebM (VP9/VP8)</option><option value="mp4">MP4 (only if this browser can encode it)</option></select>'});
