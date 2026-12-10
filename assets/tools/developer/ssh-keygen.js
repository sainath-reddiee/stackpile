/* Stackpile tool: ssh-keygen (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("ssh-keygen",{id:"ssh-keygen",cat:"Developer",name:"SSH Key Generator",desc:"Generate a real SSH key pair on this device with Web Crypto — RSA (2048 / 4096) or Ed25519. You get the OpenSSH public key line for authorized_keys and the private key as a PKCS#8 PEM. The pair is created in this tab and shown once: save the private key somewhere safe, it is not stored.",
 noInput:true,
 extras:'<div class="sf-row"><div><label class="f" for="sshType">Key type</label><select id="sshType"><option value="rsa2048">RSA 2048</option><option value="rsa4096">RSA 4096</option><option value="ed25519">Ed25519</option></select></div><div style="flex:1;min-width:160px"><label class="f" for="sshComment">Comment (usually your email)</label><input type="text" id="sshComment" value="stackpile-local"></div></div>',
 run:function(){
   var type=($("sshType")&&$("sshType").value)||"rsa2048";
   var comment=(($("sshComment")&&$("sshComment").value)||"").trim()||"stackpile-local";
   function b64(bytes){var s="";var b=new Uint8Array(bytes);for(var i=0;i<b.length;i+=8192)s+=String.fromCharCode.apply(null,b.subarray(i,i+8192));return btoa(s);}
   function sshStr(bytes){var b=new Uint8Array(bytes);var len=new Uint8Array(4);new DataView(len.buffer).setUint32(0,b.length);var out=new Uint8Array(4+b.length);out.set(len,0);out.set(b,4);return out;}
   function mpint(bytes){
     var b=new Uint8Array(bytes);
     var start=0;while(start<b.length-1&&b[start]===0)start++;
     b=b.slice(start);
     if(b[0]&0x80){var nb=new Uint8Array(b.length+1);nb.set(b,1);b=nb;}
     return sshStr(b);
   }
   function joinParts(parts){var n=0;parts.forEach(function(p){n+=p.length;});var out=new Uint8Array(n),o=0;parts.forEach(function(p){out.set(p,o);o+=p.length;});return out;}
   function pem(buf,label){
     var body=b64(buf).replace(/(.{64})/g,"$1\n");
     return "-----BEGIN "+label+"-----\n"+body+"\n-----END "+label+"-----";
   }
   function b64uToBytes(s){s=s.replace(/-/g,"+").replace(/_/g,"/");while(s.length%4)s+="=";var bin=atob(s);var b=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)b[i]=bin.charCodeAt(i);return b;}
   if(type==="ed25519"){
     if(!crypto.subtle||!crypto.subtle.generateKey)throw new Error("Web Crypto is not available in this browser context.");
     return crypto.subtle.generateKey({name:"Ed25519"},true,["sign","verify"]).then(function(pair){
       return Promise.all([crypto.subtle.exportKey("jwk",pair.publicKey),crypto.subtle.exportKey("pkcs8",pair.privateKey)]);
     }).then(function(res){
       var raw=b64uToBytes(res[0].x);
       var blob=joinParts([sshStr(new TextEncoder().encode("ssh-ed25519")),sshStr(raw)]);
       return "Public key (one line — goes into ~/.ssh/authorized_keys):\n\nssh-ed25519 "+b64(blob)+" "+comment+"\n\nPrivate key (PKCS#8 PEM — keep secret, chmod 600):\n\n"+pem(res[1],"PRIVATE KEY")+"\n\nNote: the private key is in standard PKCS#8 PEM form, which OpenSSH tools accept; convert with ssh-keygen -p -m if you ever need the legacy OpenSSH private format.";
     }).catch(function(e){throw new Error("Ed25519 is not supported by this browser's Web Crypto ("+(e.message||e)+") — use RSA instead.");});
   }
   var bits=type==="rsa4096"?4096:2048;
   return crypto.subtle.generateKey({name:"RSASSA-PKCS1-v1_5",modulusLength:bits,publicExponent:new Uint8Array([1,0,1]),hash:"SHA-256"},true,["sign","verify"]).then(function(pair){
     return Promise.all([crypto.subtle.exportKey("jwk",pair.publicKey),crypto.subtle.exportKey("pkcs8",pair.privateKey)]);
   }).then(function(res){
     var e=b64uToBytes(res[0].e),n=b64uToBytes(res[0].n);
     var blob=joinParts([sshStr(new TextEncoder().encode("ssh-rsa")),mpint(e),mpint(n)]);
     return "Public key (one line — goes into ~/.ssh/authorized_keys):\n\nssh-rsa "+b64(blob)+" "+comment+"\n\nPrivate key (PKCS#8 PEM — keep secret, chmod 600):\n\n"+pem(res[1],"PRIVATE KEY")+"\n\nRSA "+bits+" · generated locally with Web Crypto. The private key is in standard PKCS#8 PEM form, which OpenSSH tools accept.";
   });
 }});
