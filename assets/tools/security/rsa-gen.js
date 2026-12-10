/* Stackpile tool: rsa-gen (Security). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("rsa-gen",{id:"rsa-gen",cat:"Security",name:"RSA Key Pair Generator",desc:"Generate a real 2048-bit RSA key pair on this device (Web Crypto) and get both keys as PEM and JWK. The private key is created in this tab and shown only to you — for development and testing; production keys deserve an HSM or a vault.",sample:"",
 noInput:true,
 run:function(){
   function ab2b64(buf){var bytes=new Uint8Array(buf),s="";for(var i=0;i<bytes.length;i+=8192)s+=String.fromCharCode.apply(null,bytes.subarray(i,i+8192));return btoa(s);}
   function pem(label,buf){return "-----BEGIN "+label+"-----\n"+ab2b64(buf).match(/.{1,64}/g).join("\n")+"\n-----END "+label+"-----";}
   return crypto.subtle.generateKey({name:"RSASSA-PKCS1-v1_5",modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:"SHA-256"},true,["sign","verify"]).then(function(kp){
     return Promise.all([crypto.subtle.exportKey("pkcs8",kp.privateKey),crypto.subtle.exportKey("spki",kp.publicKey),crypto.subtle.exportKey("jwk",kp.publicKey),crypto.subtle.exportKey("jwk",kp.privateKey)]).then(function(ex){
       return "RSA 2048-bit key pair (RSASSA-PKCS1-v1_5 / SHA-256), generated on this device just now.\n\nPRIVATE KEY (PEM) — keep secret, never share:\n"+pem("PRIVATE KEY",ex[0])+"\n\nPUBLIC KEY (PEM):\n"+pem("PUBLIC KEY",ex[1])+"\n\nPUBLIC KEY (JWK):\n"+JSON.stringify(ex[2],null,2)+"\n\nPRIVATE KEY (JWK) — keep secret, test use only:\n"+JSON.stringify(ex[3],null,2);
     });
   });
 }});
