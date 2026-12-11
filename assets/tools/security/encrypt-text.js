/* Stackpile tool: encrypt-text (Security). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("encrypt-text",{id:"encrypt-text",cat:"Security",name:"Encrypt / Decrypt Text (AES-GCM)",desc:"Encrypt text with a password using AES-256-GCM (PBKDF2 key derivation) — real Web Crypto, entirely in your browser.",
 sample:"Meet at noon tomorrow",
 extras:'<div class="row"><div><label class="f" for="encPw">Password</label><input type="password" id="encPw" value="" placeholder="Enter a password" autocomplete="new-password"></div><div><label class="check" style="margin-top:34px"><input type="checkbox" id="encDec"> Decrypt instead</label></div></div>',
 run:function(inp){
   var pw=($("encPw")&&$("encPw").value)||"";if(!pw)throw new Error("Enter a password.");
   var enc=new TextEncoder(),dec=new TextDecoder();
   function b64(buf){var s="";new Uint8Array(buf).forEach(function(b){s+=String.fromCharCode(b);});return btoa(s);}
   function unb64(s){return Uint8Array.from(atob(s),function(c){return c.charCodeAt(0);});}
   function derive(salt,usage){return crypto.subtle.importKey("raw",enc.encode(pw),"PBKDF2",false,["deriveKey"]).then(function(km){return crypto.subtle.deriveKey({name:"PBKDF2",salt:salt,iterations:100000,hash:"SHA-256"},km,{name:"AES-GCM",length:256},false,usage);});}
   if($("encDec")&&$("encDec").checked){
     var raw=unb64(inp.trim()),salt=raw.slice(0,16),iv=raw.slice(16,28),ct=raw.slice(28);
     return derive(salt,["decrypt"]).then(function(key){return crypto.subtle.decrypt({name:"AES-GCM",iv:iv},key,ct);}).then(function(pt){return dec.decode(pt);}).catch(function(){throw new Error("Decryption failed — wrong password or corrupted ciphertext.");});
   }
   var salt2=crypto.getRandomValues(new Uint8Array(16)),iv2=crypto.getRandomValues(new Uint8Array(12));
   return derive(salt2,["encrypt"]).then(function(key){return crypto.subtle.encrypt({name:"AES-GCM",iv:iv2},key,enc.encode(inp));}).then(function(ct){var all=new Uint8Array(16+12+ct.byteLength);all.set(salt2,0);all.set(iv2,16);all.set(new Uint8Array(ct),28);return b64(all.buffer)+"\n\n-- AES-256-GCM, salt+iv prepended. Share the password separately from this ciphertext.";});
 }});
