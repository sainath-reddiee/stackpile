/* Stackpile tool: secret-key-gen (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("secret-key-gen",{id:"secret-key-gen",cat:"Developer",name:"Secret Key Generator",desc:"Generate API keys, tokens and shared secrets from the browser's cryptographic random source — pick the encoding and length, get a batch of unique keys. Generated in this tab; nothing is stored or sent anywhere.",
 noInput:true,
 extras:'<div class="sf-row"><div><label class="f" for="skFormat">Format</label><select id="skFormat"><option value="hex">Hex</option><option value="base64">Base64</option><option value="base64url" selected>Base64 URL-safe</option><option value="alnum">Alphanumeric</option></select></div><div><label class="f" for="skBytes">Bytes of entropy</label><select id="skBytes"><option>16</option><option selected>32</option><option>48</option><option>64</option></select></div><div><label class="f" for="skCount">How many</label><input type="number" id="skCount" value="5" min="1" max="50"></div></div>',
 run:function(){
   var fmt=($("skFormat")&&$("skFormat").value)||"base64url";
   var nBytes=parseInt(($("skBytes")&&$("skBytes").value)||"32",10)||32;
   var count=Math.min(50,Math.max(1,parseInt(($("skCount")&&$("skCount").value)||"5",10)||5));
   function one(){
     var b=new Uint8Array(nBytes);crypto.getRandomValues(b);
     if(fmt==="hex")return Array.prototype.map.call(b,function(x){return x.toString(16).padStart(2,"0");}).join("");
     var s="";b.forEach(function(x){s+=String.fromCharCode(x);});
     var b64=btoa(s);
     if(fmt==="base64")return b64;
     if(fmt==="base64url")return b64.replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
     var alpha="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789",out="";
     b.forEach(function(x){out+=alpha[x%alpha.length];});
     return out;
   }
   var keys=[];for(var i=0;i<count;i++)keys.push(one());
   return keys.join("\n")+"\n\n"+count+" key(s) · "+nBytes+" bytes ("+(nBytes*8)+" bits) of entropy each · format: "+fmt+".\nStore them in a secrets manager or environment variables — never in source code.";
 }});
