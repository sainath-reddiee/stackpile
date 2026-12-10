/* Stackpile tool: srt-vtt (Media). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("srt-vtt",{id:"srt-vtt",cat:"Media",name:"Subtitle Converter (SRT ⇄ VTT)",desc:"Convert subtitles between SRT and WebVTT — commas become dots, the WEBVTT header is handled for you.",
 sample:"1\n00:00:01,000 --> 00:00:03,500\nHello and welcome.",
 extras:'<label class="check"><input type="checkbox" id="svRev"> Input is VTT — convert to SRT instead</label>',
 run:function(inp){if($("svRev")&&$("svRev").checked){return inp.replace(/^WEBVTT[^\n]*\n/,"").replace(/(\d{2}:\d{2}:\d{2})\.(\d{3})/g,"$1,$2").trim();}var body=inp.replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g,"$1.$2");return "WEBVTT\n\n"+body;}});
