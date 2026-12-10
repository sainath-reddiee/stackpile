/* Stackpile tool: hash (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("hash",{id:"hash",cat:"Developer",name:"Hash Generator",desc:"SHA-1 / SHA-256 / SHA-512 digests via the browser's crypto API — for checksums and dedupe keys.",
 sample:"data-engineer-hub",
 run:function(inp){
   function hex(buf){ return Array.from(new Uint8Array(buf)).map(function(b){return b.toString(16).padStart(2,"0");}).join(""); }
   var enc=new TextEncoder().encode(inp);
   return Promise.all(["SHA-1","SHA-256","SHA-512"].map(function(a){ return crypto.subtle.digest(a,enc).then(function(b){return a+":\n"+hex(b);}); }))
     .then(function(r){return r.join("\n\n");});
 }});
