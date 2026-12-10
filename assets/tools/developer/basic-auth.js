/* Stackpile tool: basic-auth (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("basic-auth",{id:"basic-auth",cat:"Developer",name:"Basic Auth Header Generator",desc:"Turn a username and password into the HTTP Basic Authorization header — Base64 of user:password — with ready-to-paste curl and fetch snippets. Runs locally; nothing is sent anywhere. Handy for API tests, webhook setups and warehouse REST endpoints.",
 sample:"deploy_bot:s3cr3t-pass",
 run:function(inp){
   var v=inp.trim();var ci=v.indexOf(":");
   if(ci<1)throw new Error("Enter credentials as username:password (the first colon separates them; the password may itself contain colons).");
   var user=v.slice(0,ci),pass=v.slice(ci+1);
   var bytes=new TextEncoder().encode(user+":"+pass),bin="";
   bytes.forEach(function(b){bin+=String.fromCharCode(b);});
   var b64=btoa(bin);
   return ["Authorization: Basic "+b64,"","Base64 payload: "+b64,"Decodes back to: "+user+":•••••• ("+pass.length+" password chars, not shown in full here — the header itself contains it, treat it like the password)","", "curl:","  curl -u \""+user+":"+pass+"\" https://api.example.com/endpoint","  curl -H \"Authorization: Basic "+b64+"\" https://api.example.com/endpoint","","fetch:","  fetch(url, { headers: { Authorization: \"Basic "+b64+"\" } })","","Note: Basic auth is only as safe as the HTTPS connection under it — never use it over plain http."].join("\n");
 }});
