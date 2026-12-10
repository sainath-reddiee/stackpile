/* Stackpile tool: api-key-gen (Security). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("api-key-gen",{id:"api-key-gen",cat:"Security",name:"API Key Generator",desc:"Generate prefixed API keys (live / test) with crypto-grade randomness — the Stripe-style format.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="akPrefix">Prefix</label><input type="text" id="akPrefix" value="sk_live_"></div><div><label class="f" for="akN">How many</label><input type="number" id="akN" value="3" min="1" max="20"></div></div>',
 noInput:true,run:function(){var prefix=($("akPrefix")&&$("akPrefix").value)||"key_";var n=Math.min(20,Math.max(1,parseInt(($("akN")&&$("akN").value)||"3",10)||3));var alpha="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";var out=[];for(var i=0;i<n;i++){var arr=new Uint32Array(32);crypto.getRandomValues(arr);var s="";for(var j=0;j<32;j++)s+=alpha[arr[j]%alpha.length];out.push(prefix+s);}return out.join("\n")+"\n\nStore only a hash (SHA-256) of each key server-side; show the full key once.";}});
