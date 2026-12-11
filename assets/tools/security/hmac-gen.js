/* Stackpile tool: hmac-gen (Security). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("hmac-gen",{id:"hmac-gen",cat:"Security",name:"HMAC Signature Generator",desc:"Compute HMAC-SHA256 of a message with a secret key — webhook signature verification, done locally.",
 sample:"order_id=1024&status=paid",
 extras:'<label class="f" for="hmKey">Secret key</label><input type="password" id="hmKey" value="" placeholder="Enter a secret key" autocomplete="off">',
 run:function(inp){var key=($("hmKey")&&$("hmKey").value)||"";if(!key)throw new Error("Enter a secret key.");var enc=new TextEncoder();return crypto.subtle.importKey("raw",enc.encode(key),{name:"HMAC",hash:"SHA-256"},false,["sign"]).then(function(k){return crypto.subtle.sign("HMAC",k,enc.encode(inp));}).then(function(sig){var hex=Array.from(new Uint8Array(sig)).map(function(b){return b.toString(16).padStart(2,"0");}).join("");return "HMAC-SHA256 (hex):\n"+hex+"\n\nCompare with a constant-time comparison server-side — never with == on secrets in timing-sensitive code paths.";});}});
