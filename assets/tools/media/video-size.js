/* Stackpile tool: video-size (Media). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("video-size",{id:"video-size",cat:"Media",name:"Video File Size Calculator",desc:"Estimate video file size from duration and total bitrate (video + audio) — exports, uploads, storage planning.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="vdMin">Duration (minutes)</label><input type="number" id="vdMin" value="10"></div><div><label class="f" for="vdMbps">Total bitrate (Mbps)</label><input type="number" id="vdMbps" value="8" step="0.5"></div></div>',
 noInput:true,run:function(){var min=parseFloat($("vdMin").value)||0,mbps=parseFloat($("vdMbps").value)||0;var gb=mbps*1e6/8*min*60/1e9;return ["Estimated size: "+(gb<1?(gb*1000).toFixed(0)+" MB":gb.toFixed(2)+" GB"),"","Reference (YouTube uploads): 1080p ≈ 8–12 Mbps · 4K ≈ 35–45 Mbps · 720p ≈ 5 Mbps"].join("\n");}});
