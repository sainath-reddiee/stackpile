/* Stackpile tool: srt-shift (Media). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("srt-shift",{id:"srt-shift",cat:"Media",name:"Subtitle (SRT) Time Shifter",desc:"Shift every timestamp in an SRT subtitle file by N seconds — sync fixes for recordings and lectures.",
 sample:"1\n00:00:01,000 --> 00:00:03,500\nHello and welcome.\n\n2\n00:00:04,000 --> 00:00:06,000\nLet's begin.",
 extras:'<label class="f" for="srtSec">Shift by (seconds, negative allowed)</label><input type="number" id="srtSec" value="2" step="0.5">',
 run:function(inp){
   var shift=(parseFloat(($("srtSec")&&$("srtSec").value)||"0")||0)*1000;
   function shiftTs(ts){var m=ts.match(/(\d+):(\d+):(\d+),(\d+)/);if(!m)return ts;var ms=((+m[1])*3600+(+m[2])*60+(+m[3]))*1000+(+m[4])+shift;if(ms<0)ms=0;function p(n,l){return String(n).padStart(l||2,"0");}return p(Math.floor(ms/3600000))+":"+p(Math.floor(ms/60000)%60)+":"+p(Math.floor(ms/1000)%60)+","+p(ms%1000,3);}
   return inp.replace(/\d{2}:\d{2}:\d{2},\d{3}/g,shiftTs);
 }});
