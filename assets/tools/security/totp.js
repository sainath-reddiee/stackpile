/* Stackpile tool: totp (Security). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("totp",{id:"totp",cat:"Security",name:"2FA Code Generator (TOTP)",desc:"Generate the current 6-digit TOTP code for a base32 secret — the same algorithm authenticator apps use — plus the otpauth URL and a scannable QR for adding the secret to an authenticator app. The secret never leaves the tab.",
 sample:"JBSWY3DPEHPK3PXP",
 extras:'<div class="row"><div><label class="f" for="totpAcct">Account (for the QR code)</label><input type="text" id="totpAcct" value="you@example.com"></div><div><label class="f" for="totpIss">Issuer</label><input type="text" id="totpIss" value="Stackpile"></div></div>',
 run:function(inp){
   var secret=inp.trim().replace(/\s+/g,"").toUpperCase();if(!secret)throw new Error("Enter a base32 secret.");
   var alpha="ABCDEFGHIJKLMNOPQRSTUVWXYZ234567",bits="",bytes=[];
   secret.replace(/=+$/,"").split("").forEach(function(ch){var v=alpha.indexOf(ch);if(v<0)throw new Error("Invalid base32 character: "+ch);bits+=v.toString(2).padStart(5,"0");});
   for(var i=0;i+8<=bits.length;i+=8)bytes.push(parseInt(bits.substr(i,8),2));
   var counter=Math.floor(Date.now()/1000/30),cb=new Uint8Array(8);
   for(var j=7;j>=0;j--){cb[j]=counter&255;counter=Math.floor(counter/256);}
   return crypto.subtle.importKey("raw",new Uint8Array(bytes),{name:"HMAC",hash:"SHA-1"},false,["sign"])
     .then(function(key){return crypto.subtle.sign("HMAC",key,cb);})
     .then(function(sig){var h=new Uint8Array(sig),off=h[h.length-1]&15;var code=((h[off]&127)<<24)|((h[off+1]&255)<<16)|((h[off+2]&255)<<8)|(h[off+3]&255);var s=String(code%1000000).padStart(6,"0");var left=30-(Math.floor(Date.now()/1000)%30);
     var acct=(($("totpAcct")&&$("totpAcct").value)||"account").trim()||"account";var iss=(($("totpIss")&&$("totpIss").value)||"").trim();
     var uri="otpauth://totp/"+encodeURIComponent(iss?iss+":"+acct:acct)+"?secret="+secret+"&algorithm=SHA1&digits=6&period=30"+(iss?"&issuer="+encodeURIComponent(iss):"");
     var head="Current code: "+s+"\nValid for ~"+left+" more seconds (30-second window).\n\nAdd it to an authenticator app with this otpauth URL (or the QR below it):\n"+uri+"\n\nNever share TOTP secrets — this ran entirely in your browser.";
     if(typeof QRCode==="undefined")return head;
     return new Promise(function(resolve){QRCode.toString(uri,{type:"svg",margin:2,width:240},function(err,svg){resolve(err?head:head+"\n\n"+svg+"\n\n-- Save the markup above as totp-qr.svg, or paste the otpauth URL into your authenticator app.");});});});
 }});
