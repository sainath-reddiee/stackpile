/* Stackpile tool: jwt-verify (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("jwt-verify",{id:"jwt-verify",cat:"Developer",name:"JWT Verifier (HS256)",desc:"Actually verify an HS256 JWT's signature against a secret and check exp / nbf — the JWT Decoder only reads; this one validates, locally via WebCrypto. The sample is the classic jwt.io token (secret: your-256-bit-secret).",
 sample:"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c",
 extras:'<label class="f" for="jvSecret">HMAC secret</label><input type="text" id="jvSecret" value="your-256-bit-secret">',
 run:function(inp){
   var parts=inp.trim().split("."); if(parts.length!==3)throw new Error("A JWT has 3 dot-separated parts.");
   var secret=($("jvSecret")&&$("jvSecret").value)||"";
   function b64d(s){s=s.replace(/-/g,"+").replace(/_/g,"/");while(s.length%4)s+="=";return atob(s);}
   var head,pay;
   try{head=JSON.parse(decodeURIComponent(escape(b64d(parts[0]))));pay=JSON.parse(decodeURIComponent(escape(b64d(parts[1]))));}catch(e){throw new Error("Header / payload are not valid Base64url JSON.");}
   if(head.alg!=="HS256")throw new Error("This verifier handles HS256 only — the token's alg is "+(head.alg||"missing")+".");
   var enc=new TextEncoder();
   return crypto.subtle.importKey("raw",enc.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["verify"]).then(function(k){
     var sig; try{sig=Uint8Array.from(b64d(parts[2]),function(c){return c.charCodeAt(0);});}catch(e){throw new Error("The signature is not valid Base64url.");}
     return crypto.subtle.verify("HMAC",k,sig,enc.encode(parts[0]+"."+parts[1]));
   }).then(function(ok){
     var now=Math.floor(Date.now()/1000),lines=["Signature: "+(ok?"VALID — signed with this secret":"INVALID — wrong secret or a tampered token")];
     if(pay.exp)lines.push("exp: "+new Date(pay.exp*1000).toLocaleString()+" — "+(pay.exp>now?"not yet expired":"EXPIRED"));
     if(pay.nbf)lines.push("nbf: "+new Date(pay.nbf*1000).toLocaleString()+" — "+(pay.nbf<=now?"active now":"not yet active"));
     if(pay.iat)lines.push("iat: "+new Date(pay.iat*1000).toLocaleString());
     lines.push("","Payload: "+JSON.stringify(pay));
     if(!ok)lines.push("","An invalid signature means: trust NONE of the claims in this token.");
     return lines.join("\n");
   });
 }});
