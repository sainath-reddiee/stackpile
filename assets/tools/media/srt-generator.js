/* Stackpile tool: srt-generator (Media). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("srt-generator",{id:"srt-generator",cat:"Media",name:"SRT Subtitle Generator (from timed lines)",desc:"Turn timed lines into an SRT file: each line as seconds + text, e.g. '0 Hello' — each caption shows for 3 seconds.",
 sample:"0 Welcome to the demo\n4 This tool builds subtitles locally\n9 Nothing is uploaded",
 run:function(inp){function ts(sec){var h=Math.floor(sec/3600),m=Math.floor(sec%3600/60),s=Math.floor(sec%60),ms=Math.round((sec-Math.floor(sec))*1000);function p(x,n){return String(x).padStart(n,"0");}return p(h,2)+":"+p(m,2)+":"+p(s,2)+","+p(ms,3);}return inp.split(/\n/).filter(function(l){return l.trim();}).map(function(l,i){var m=l.trim().match(/^([\d:.]+)\s+(.*)$/);if(!m)return "";var start=parseFloat(m[1])||0;return (i+1)+"\n"+ts(start)+" --> "+ts(start+3)+"\n"+m[2];}).filter(Boolean).join("\n\n");}});
