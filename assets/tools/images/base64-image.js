/* Stackpile tool: base64-image (Images). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("base64-image",{id:"base64-image",cat:"Images",name:"Base64 → Image",desc:"Turn a Base64 string (or a full data: URL) back into an image file and download it — the reverse of Image to Base64, for payloads pulled out of JSON, CSS and logs.",
 sample:"iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
 run:function(inp){
  var s=(inp||"").trim();if(!s)throw new Error("Paste a Base64 string or data: URL first.");
  var mime="";var dm=s.match(/^data:([^;,]+)?(;base64)?,([\s\S]*)$/);if(dm){mime=dm[1]||"";s=dm[3];}
  s=s.replace(/\s+/g,"");
  var bin;try{bin=atob(s);}catch(e){throw new Error("That is not valid Base64 — check for a truncated paste.");}
  var bytes=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
  function is(off,arr){for(var j=0;j<arr.length;j++)if(bytes[off+j]!==arr[j])return false;return true;}
  var ext="png";
  if(!mime){
   if(is(0,[0x89,0x50,0x4E,0x47])){mime="image/png";ext="png";}
   else if(is(0,[0xFF,0xD8,0xFF])){mime="image/jpeg";ext="jpg";}
   else if(is(0,[0x47,0x49,0x46])){mime="image/gif";ext="gif";}
   else if(is(0,[0x52,0x49,0x46,0x46])&&is(8,[0x57,0x45,0x42,0x50])){mime="image/webp";ext="webp";}
   else if(bin.charCodeAt(0)===60){mime="image/svg+xml";ext="svg";}
   else{mime="application/octet-stream";ext="bin";}
  }else ext=(mime.split("/")[1]||"png").replace("jpeg","jpg").replace("+xml","");
  dlBlob(new Blob([bytes],{type:mime}),"decoded-image."+ext);
  return "Decoded "+bytes.length.toLocaleString()+" bytes as "+mime+" — decoded-image."+ext+" is ready: tap the green Download button below to save it.\n\nIf the download is a .bin, the Base64 was valid but the bytes are not a recognised image format (PNG, JPG, GIF, WebP and SVG are detected from their first bytes).";
 }});
