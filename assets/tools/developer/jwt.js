/* Stackpile tool: jwt (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("jwt",{id:"jwt",cat:"Developer",name:"JWT Decoder & Verifier",desc:"Decode a JSON Web Token's header and payload, read every claim in plain words (issued, expires, not-before — with expired/not-yet-valid warnings), and, if you have the secret, actually verify HS256 / HS384 / HS512 signatures via WebCrypto. The token and the secret never leave this tab.",
 sample:"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c",
 extras:'<label class="f" for="jwtSecret">Secret (optional — fill in to verify the signature)</label><input type="text" id="jwtSecret" class="mono" placeholder="e.g. your-256-bit-secret for the sample token" autocomplete="off">',
 run:function(inp){
   var parts=inp.trim().split(".");
   if(parts.length!==3) throw new Error("That doesn't look like a JWT — expected header.payload.signature (3 parts).");
   function dec(s){ s=s.replace(/-/g,"+").replace(/_/g,"/"); while(s.length%4)s+="="; return JSON.parse(decodeURIComponent(escape(atob(s)))); }
   var header,payload;
   try{header=dec(parts[0]);payload=dec(parts[1]);}catch(e){throw new Error("Could not decode the token: "+e.message);}
   var out=["HEADER  (algorithm: "+(header.alg||"?")+", type: "+(header.typ||"?")+")",JSON.stringify(header,null,2),"","PAYLOAD",JSON.stringify(payload,null,2),""];
   var now=Math.floor(Date.now()/1000);
   function claim(k,label){if(payload[k]!==undefined){out.push(label+": "+payload[k]+" → "+new Date(payload[k]*1000).toLocaleString());}}
   claim("iat","Issued at (iat)");claim("nbf","Not before (nbf)");claim("exp","Expires (exp)");
   if(payload.exp!==undefined)out.push(payload.exp<=now?"⚠ This token is EXPIRED (by "+Math.round((now-payload.exp)/3600)+" hours).":"✓ Not expired — valid for another "+Math.round((payload.exp-now)/60)+" minutes.");
   if(payload.nbf!==undefined&&payload.nbf>now)out.push("⚠ Not valid yet — nbf is in the future.");
   if(payload.iss)out.push("Issuer (iss): "+payload.iss);
   if(payload.sub)out.push("Subject (sub): "+payload.sub);
   if(payload.aud)out.push("Audience (aud): "+(Array.isArray(payload.aud)?payload.aud.join(", "):payload.aud));
   if(payload.jti)out.push("Token ID (jti): "+payload.jti);
   var secret=($("jwtSecret")&&$("jwtSecret").value)||"";
   if(!secret){out.push("","Add the secret above and run again to verify the signature.");return out.join("\n");}
   var alg=String(header.alg||"");
   if(["HS256","HS384","HS512"].indexOf(alg)<0){out.push("","Signature: algorithm "+alg+" is not HMAC — this tool verifies HS256/HS384/HS512 only (asymmetric RS/ES tokens need the public key, which is a different tool).");return out.join("\n");}
   var hash="SHA-"+alg.slice(2);
   return crypto.subtle.importKey("raw",new TextEncoder().encode(secret),{name:"HMAC",hash:hash},false,["verify"]).then(function(key){
     function b64u(s){s=s.replace(/-/g,"+").replace(/_/g,"/");while(s.length%4)s+="=";var bin=atob(s);var b=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)b[i]=bin.charCodeAt(i);return b;}
     return crypto.subtle.verify("HMAC",key,b64u(parts[2]),new TextEncoder().encode(parts[0]+"."+parts[1]));
   }).then(function(ok){
     out.push("","Signature ("+alg+"): "+(ok?"✓ VALID — the signature matches this secret.":"✗ INVALID — wrong secret, or the token was tampered with."));
     return out.join("\n");
   }).catch(function(e){out.push("","Signature check failed: "+e.message);return out.join("\n");});
 }});
