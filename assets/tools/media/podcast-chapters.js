/* Stackpile tool: podcast-chapters (Media). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("podcast-chapters",{id:"podcast-chapters",cat:"Media",name:"Podcast Chapter Formatter",desc:"Turn 'mm:ss Title' lines into clean show-notes chapters with HH:MM:SS timestamps.",
 sample:"0:00 Intro\n3:24 The cost problem\n12:40 dbt patterns\n25:10 Q and A",
 run:function(inp){var out=[];inp.split("\n").filter(function(l){return l.trim();}).forEach(function(l){var m=l.trim().match(/^(\d+):(\d{2})(?::(\d{2}))?\s+(.+)$/);if(!m){out.push(l);return;}var h=0,min,sec;if(m[3]!==undefined){h=+m[1];min=+m[2];sec=+m[3];}else{min=+m[1];sec=+m[2];}function p(n){return String(n).padStart(2,"0");}out.push(p(h)+":"+p(min)+":"+p(sec)+" — "+m[4]);});return out.join("\n");}});
