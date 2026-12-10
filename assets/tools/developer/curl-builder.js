/* Stackpile tool: curl-builder (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("curl-builder",{id:"curl-builder",cat:"Developer",name:"cURL Generator",desc:"Build a ready-to-paste cURL command. Line 1 is the URL, then any Header: value lines, a blank line, then the request body. Method and auth are options — the everyday reverse of the cURL converters.",
 sample:"https://api.example.com/v1/orders\nAccept: application/json\nX-Team: data-platform\n\n{\"status\":\"open\",\"limit\":25}",
 extras:'<div class="sf-row"><div><label class="f" for="cbMethod">Method</label><select id="cbMethod"><option>GET</option><option selected>POST</option><option>PUT</option><option>PATCH</option><option>DELETE</option></select></div><div><label class="f" for="cbAuth">Auth</label><select id="cbAuth"><option value="none">None</option><option value="bearer">Bearer token</option><option value="basic">Basic (user:pass)</option></select></div><div style="flex:1;min-width:180px"><label class="f" for="cbCred">Token or user:pass</label><input type="text" id="cbCred" placeholder="paste token / user:pass"></div></div>',
 run:function(inp){
   var lines=inp.split("\n"),url=(lines.shift()||"").trim();
   if(!/^https?:\/\//i.test(url))throw new Error("Line 1 must be the full URL, including https://.");
   var headers=[],body=[],inBody=false;
   lines.forEach(function(l){
     if(inBody){body.push(l);return;}
     if(!l.trim()){inBody=true;return;}
     if(/^[A-Za-z0-9-]+:\s/.test(l)||/^[A-Za-z0-9-]+:$/.test(l))headers.push(l.trim());
     else body.push(l);
   });
   var method=($("cbMethod")&&$("cbMethod").value)||"GET";
   var auth=($("cbAuth")&&$("cbAuth").value)||"none";
   var cred=($("cbCred")&&$("cbCred").value)||"";
   var out=["curl --request "+method+" \\","  --url '"+url.replace(/'/g,"'\\''")+"' \\"];
   headers.forEach(function(h){out.push("  --header '"+h.replace(/'/g,"'\\''")+"' \\");});
   if(auth==="bearer"&&cred)out.push("  --header 'Authorization: Bearer "+cred.replace(/'/g,"'\\''")+"' \\");
   if(auth==="basic"&&cred)out.push("  --user '"+cred.replace(/'/g,"'\\''")+"' \\");
   var b=body.join("\n").trim();
   if(b)out.push("  --data '"+b.replace(/'/g,"'\\''")+"'");
   var last=out[out.length-1];if(last.slice(-2)===" \\")out[out.length-1]=last.slice(0,-2);
   return out.join("\n");
 }});
