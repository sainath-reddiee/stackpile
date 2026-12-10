/* Stackpile tool: base64-to-file (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("base64-to-file",{id:"base64-to-file",cat:"Developer",name:"Base64 → File",desc:"Decode a Base64 string back into a real file — the reverse of File → Base64 tools everywhere: paste the Base64 (a data: prefix is fine), name the file, pick its type, and the decoded bytes are staged on the Download bar. Image, PDF, audio, zip: if it was Base64, it comes back.",
 sample:"aGVsbG8sIHdvcmxkIQ==",
 extras:'<div class="row"><div><label class="f" for="bfName">File name</label><input type="text" id="bfName" value="decoded.txt"></div><div><label class="f" for="bfMime">File type</label><select id="bfMime"><option value="text/plain">Text (.txt)</option><option value="application/json">JSON (.json)</option><option value="image/png">PNG image</option><option value="image/jpeg">JPEG image</option><option value="application/pdf">PDF</option><option value="audio/mpeg">MP3 audio</option><option value="application/zip">ZIP archive</option><option value="application/octet-stream">Binary (any)</option></select></div></div>',
 run:function(inp){
   var s=inp.trim();
   if(!s)throw new Error("Paste a Base64 string first.");
   var comma=s.indexOf(",");
   if(s.indexOf("data:")===0&&comma>0)s=s.slice(comma+1);
   s=s.replace(/\s+/g,"").replace(/-/g,"+").replace(/_/g,"/");
   if(!/^[A-Za-z0-9+/]*={0,2}$/.test(s))throw new Error("That is not valid Base64 — it contains characters outside the Base64 alphabet.");
   while(s.length%4)s+="=";
   var bin;
   try{bin=atob(s);}catch(e){throw new Error("That is not valid Base64 — check for stray characters or a truncated paste.");}
   var bytes=new Uint8Array(bin.length);
   for(var i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
   var name=(($("bfName")&&$("bfName").value)||"decoded.bin").trim()||"decoded.bin";
   var mime=($("bfMime")&&$("bfMime").value)||"application/octet-stream";
   dlBlob(new Blob([bytes],{type:mime}),name);
   return "Decoded "+bytes.length.toLocaleString()+" byte(s) from "+s.length.toLocaleString()+" Base64 characters.\n\n"+name+" is staged on the green Download bar below — tap it to save the file.";
 }});
