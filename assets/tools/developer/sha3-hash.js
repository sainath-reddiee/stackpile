/* Stackpile tool: sha3-hash (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("sha3-hash",{id:"sha3-hash",cat:"Developer",name:"SHA-3 & SHAKE Hash Generator",desc:"SHA3-224 / 256 / 384 / 512 and the SHAKE128 / SHAKE256 extendable-output functions (FIPS 202), computed by a Keccak implementation written for this hub and checked against the standard test vectors. The Hash Generator covers SHA-1 / 256 / 512; this one covers the SHA-3 family your browser's crypto API does not expose.",
 sample:"data-engineer-hub",
 extras:'<div class="row"><div><label class="f" for="sh3Alg">Algorithm</label><select id="sh3Alg"><option value="sha3-256">SHA3-256</option><option value="sha3-224">SHA3-224</option><option value="sha3-384">SHA3-384</option><option value="sha3-512">SHA3-512</option><option value="shake128">SHAKE128</option><option value="shake256">SHAKE256</option></select></div><div><label class="f" for="sh3Bits">SHAKE output length (bits)</label><input type="number" id="sh3Bits" value="256" min="8" max="4096" step="8"></div></div>',
 run:function(inp){
   var alg=($("sh3Alg")&&$("sh3Alg").value)||"sha3-256";
   if(alg==="shake128"||alg==="shake256"){
     var bits=Math.min(4096,Math.max(8,parseInt(($("sh3Bits")&&$("sh3Bits").value)||"256",10)||256));
     return alg.toUpperCase()+" ("+bits+" bits):\n"+SPX.shake(inp,alg,bits);
   }
   return alg.toUpperCase()+":\n"+SPX.sha3(inp,alg);
 }});
