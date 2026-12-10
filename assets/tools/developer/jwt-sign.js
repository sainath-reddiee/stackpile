/* Stackpile tool: jwt-sign (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("jwt-sign",{id:"jwt-sign",cat:"Developer",name:"JWT Generator / Signer",desc:"Create and sign a real JWT (HS256 / HS384 / HS512) from a JSON payload and a shared secret, using Web Crypto — the token is signed in this tab and the secret never leaves it. Pair with the JWT Decoder to inspect the result.",
 sample:'{"sub":"user-42","name":"Asha Rao","role":"data-engineer","exp":1893456000}',
 extras:'<div class="sf-row"><div style="flex:1;min-width:200px"><label class="f" for="jsSecret">HMAC secret</label><input type="text" id="jsSecret" value="dev-only-secret"></div><div><label class="f" for="jsAlg">Algorithm</label><select id="jsAlg"><option>HS256</option><option>HS384</option><option>HS512</option></select></div></div>',
 run:function(inp){
   var payload;try{payload=JSON.parse(inp);}catch(e){throw new Error("The payload must be valid JSON: "+e.message);}
   var secret=($("jsSecret")&&$("jsSecret").value)||"";
   if(!secret)throw new Error("Enter the HMAC secret to sign with.");
   var alg=($("jsAlg")&&$("jsAlg").value)||"HS256";
   var hashName={"HS256":"SHA-256","HS384":"SHA-384","HS512":"SHA-512"}[alg];
   function b64u(bytes){var s="";var b=new Uint8Array(bytes);for(var i=0;i<b.length;i++)s+=String.fromCharCode(b[i]);return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");}
   function b64uStr(str){return b64u(new TextEncoder().encode(str));}
   var head=b64uStr(JSON.stringify({alg:alg,typ:"JWT"}));
   var body=b64uStr(JSON.stringify(payload));
   var data=head+"."+body;
   return crypto.subtle.importKey("raw",new TextEncoder().encode(secret),{name:"HMAC",hash:hashName},false,["sign"]).then(function(key){
     return crypto.subtle.sign("HMAC",key,new TextEncoder().encode(data));
   }).then(function(sig){
     var token=data+"."+b64u(sig);
     return token+"\n\nHeader:    "+JSON.stringify({alg:alg,typ:"JWT"})+"\nPayload:   "+JSON.stringify(payload)+"\nSignature: HMAC-"+hashName.replace("SHA-","")+" over header.payload, base64url-encoded.\n\nVerify it in the JWT Verifier, or decode it in the JWT Decoder.";
   });
 }});
