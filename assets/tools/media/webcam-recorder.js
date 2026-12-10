/* Stackpile tool: webcam-recorder (Media). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("webcam-recorder",{id:"webcam-recorder",cat:"Media",name:"Webcam Recorder",desc:"Record video from your camera and microphone and save it as a WebM clip — talking-head takes, quick demos and video notes, recorded entirely on this device. The browser will ask for camera and microphone permission.",
 sample:"",noInput:true,widget:"webcam",
 extras:'<video id="wCamVideo" playsinline muted style="width:100%;border-radius:14px;border:2px solid var(--ink);background:#171310" hidden></video><div class="w-row"><button type="button" class="act2" id="wCamOpen">Open camera</button><button type="button" class="act" id="wRecStart" disabled>Start recording</button><button type="button" class="act2" id="wRecStop" disabled>Stop &amp; save</button></div><p class="mono" id="wCamMsg" style="font-size:.88rem">Camera is off. Open it when you are ready — the recording never leaves this device.</p>',
 run:function(){return "The webcam recorder is above: open the camera, record, and stop to save the WebM clip — all on this device.";}});
