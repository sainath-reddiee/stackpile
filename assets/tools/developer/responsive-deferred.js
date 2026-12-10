/* Stackpile tool: responsive-deferred (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("responsive-deferred",{id:"responsive-deferred",cat:"Developer",name:"Responsive Website Tester",desc:"Honestly deferred — not a working tool. Testing how an arbitrary website looks at phone / tablet / desktop widths means loading that site inside frames at several sizes and screenshotting it. Most real sites refuse to be framed (X-Frame-Options / CSP frame-ancestors), and a static page cannot screenshot cross-origin content at all — so an in-page version would show blank boxes for exactly the sites you would test. Your browser's own device toolbar (DevTools → Toggle device toolbar) does this job properly, locally, today.",
 sample:"",noInput:true,
 run:function(){
   return "Deferred, on purpose:\n\nA responsive tester needs (1) the target site framed at several widths — most sites block framing — and (2) screenshots of cross-origin frames — browsers forbid that to pages.\n\nUse instead: your browser DevTools device toolbar (Ctrl+Shift+M in Chrome / Firefox) — real rendering, every width, no upload. This entry stays in the list so the gap is visible rather than silently missing.";
 }});
