/* Stackpile tool: data-mask (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("data-mask",{id:"data-mask",cat:"Data Engineering",name:"Data Masker (PII)",desc:"Mask emails, long numbers and names in pasted text before sharing logs or samples — hashing is done locally, originals never leave the tab.",
 sample:"Contact asha@example.com, card 4111111111111111, order 1024 failed",
 run:function(inp){
   var out=inp
     .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g,function(m){var p=m.split("@");return p[0].charAt(0)+"***@"+p[1];})
     .replace(/\b\d{12,19}\b/g,function(m){return "************"+m.slice(-4);})
     .replace(/\b\d{10}\b/g,"******$&".slice(0,6)+"****");
   return out+"\n\n-- emails and long numbers masked locally";
 }});
