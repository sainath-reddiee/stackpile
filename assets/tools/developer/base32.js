/* Stackpile tool: base32 (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("base32",{id:"base32",cat:"Developer",name:"Base32 Encode / Decode",desc:"RFC 4648 Base32 — TOTP secrets, recovery codes and case-insensitive identifiers.",
 sample:"data engineer",
 extras:'<label class="check"><input type="checkbox" id="b32Dec"> Decode instead of encode</label>',
 run:function(inp){var A="ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";if($("b32Dec")&&$("b32Dec").checked){var s=inp.trim().toUpperCase().replace(/=+$/,""),bits="";s.split("").forEach(function(ch){var v=A.indexOf(ch);if(v<0)throw new Error("Invalid Base32 character: "+ch);bits+=v.toString(2).padStart(5,"0");});var bytes=[];for(var i=0;i+8<=bits.length;i+=8)bytes.push(parseInt(bits.substr(i,8),2));return new TextDecoder().decode(new Uint8Array(bytes));}var bytes2=Array.from(new TextEncoder().encode(inp)),bits2="";bytes2.forEach(function(b){bits2+=b.toString(2).padStart(8,"0");});while(bits2.length%5)bits2+="0";var out="";for(var j=0;j<bits2.length;j+=5)out+=A[parseInt(bits2.substr(j,5),2)];while(out.length%8)out+="=";return out;}});
