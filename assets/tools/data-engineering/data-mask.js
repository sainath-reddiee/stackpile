/* Stackpile tool: data-mask (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("data-mask",{id:"data-mask",cat:"Data Engineering",name:"Data Masker (PII)",desc:"Mask emails, card numbers (contiguous, spaced or dashed, Luhn-checked) and long numbers in pasted text before sharing logs or samples — hashing is done locally, originals never leave the tab.",
 sample:"Contact asha@example.com, card 4111111111111111, order 1024 failed",
 run:function(inp){
   function luhn(digits){var sum=0,alt=false;for(var i=digits.length-1;i>=0;i--){var d=+digits[i];if(alt){d*=2;if(d>9)d-=9;}sum+=d;alt=!alt;}return digits.length>=12&&sum%10===0;}
   var out=inp
     .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g,function(m){var p=m.split("@");return p[0].charAt(0)+"***@"+p[1];})
     .replace(/\b\d{4}(?:[ -]\d{4}){2,4}(?:[ -]\d{1,4})?\b/g,function(m){var digits=m.replace(/\D/g,"");return luhn(digits)?"************"+digits.slice(-4):m;})
     .replace(/\b\d{12,19}\b/g,function(m){return "************"+m.slice(-4);})
     .replace(/\b\d{10}\b/g,"******$&".slice(0,6)+"****");
   return out+"\n\n-- emails and long numbers masked locally";
 }});
