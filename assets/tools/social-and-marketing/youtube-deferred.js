/* Stackpile tool: youtube-deferred (Social & Marketing). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("youtube-deferred",{id:"youtube-deferred",cat:"Social & Marketing",name:"YouTube Thumbnail Grabber & Looper",desc:"Honestly deferred — not working tools. A thumbnail grabber hotlinks images from YouTube's CDN (i.ytimg.com) — URLs this page would have to guess per video, on a third-party host whose terms govern that artwork; and a looper needs the YouTube IFrame player API, an external Google script with its own tracking, inside a hub whose promise is that your activity stays on your device. The honest route: a video's thumbnail lives at the video page itself (right-click → copy image on the watch page), and YouTube's own player has a native Loop toggle (right-click the player).",
 sample:"",noInput:true,
 run:function(){
   return "Deferred, on purpose:\n\n• Thumbnail Grabber — the images live on YouTube's CDN under YouTube's terms; this hub does not hotlink third-party artwork.\n• YouTube Looper — needs Google's IFrame API script (external, tracking-capable) in a hub that runs fully on-device.\n\nBoth jobs have first-party routes: the watch page itself (right-click → Loop; right-click the video → copy the thumbnail from the page).";
 }});
