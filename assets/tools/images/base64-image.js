/* Stackpile tool: base64-image (Images). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("base64-image",{id:"base64-image",cat:"Images",name:"Base64 → Image",desc:"Turn a Base64 string (or a full data: URL) back into an image file and download it — the reverse of Image to Base64, for payloads pulled out of JSON, CSS and logs. You see the decoded picture before you download it.",
 extras:'<div class="spb4-note" style="font-size:.88rem;line-height:1.45;background:var(--panel-2);border:1.5px solid var(--line);border-radius:10px;padding:9px 12px;margin:10px 0">Paste a Base64 string or a full <span class="mono">data:</span> URL below, then press Run — the decoded image is previewed here before you download it. Nothing is pre-filled or pre-run; “Load sample” inserts a tiny example only when you ask. Need the reverse? <a href="/tool/image-base64">Image to Base64</a> · <a href="/tool/image-convert">Convert an image</a> · <a href="/tool/image-compress">Compress an image</a>. Everything runs on this device.</div><div id="spB64Prev" style="margin:10px 0"></div>',
 sample:"iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
 run:function(inp){
  var prev=document.getElementById("spB64Prev");
  if(prev)prev.innerHTML="";
  var s=(inp||"").trim();if(!s)throw new Error("Paste a Base64 string or data: URL first — or tap Load sample for a tiny example.");
  var mime="";var dm=s.match(/^data:([^;,]+)?(;base64)?,([\s\S]*)$/);if(dm){mime=dm[1]||"";s=dm[3];}
  s=s.replace(/\s+/g,"");
  var bin;try{bin=atob(s);}catch(e){throw new Error("That is not valid Base64 — check for a truncated paste.");}
  var bytes=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
  function is(off,arr){for(var j=0;j<arr.length;j++)if(bytes[off+j]!==arr[j])return false;return true;}
  var ext="",sniffed="";
  if(is(0,[0x89,0x50,0x4E,0x47])){sniffed="image/png";ext="png";}
  else if(is(0,[0xFF,0xD8,0xFF])){sniffed="image/jpeg";ext="jpg";}
  else if(is(0,[0x47,0x49,0x46])){sniffed="image/gif";ext="gif";}
  else if(is(0,[0x52,0x49,0x46,0x46])&&is(8,[0x57,0x45,0x42,0x50])){sniffed="image/webp";ext="webp";}
  else if(is(0,[0x42,0x4D])){sniffed="image/bmp";ext="bmp";}
  else if(bin.replace(/^\s+/,"").charAt(0)==="<"&&/<svg[\s>]/i.test(bin.slice(0,512))){sniffed="image/svg+xml";ext="svg";}
  if(!sniffed){
    throw new Error("That Base64 is valid, but the decoded bytes ("+bytes.length.toLocaleString()+" bytes) are not a recognised image (PNG, JPG, GIF, WebP, BMP and SVG are detected from their first bytes) — so nothing was downloaded. If it came from JSON or a log, check you copied the image field, not a neighbouring value. For arbitrary files, use the Base64 to File tool instead.");
  }
  if(mime&&mime!==sniffed&&mime.indexOf("image/")===0){
    /* Trust the bytes over the label. */
  }
  mime=sniffed;
  var blob=new Blob([bytes],{type:mime});
  dlBlob(blob,"decoded-image."+ext);
  if(prev){
    var url=URL.createObjectURL(blob);
    prev.innerHTML='<p class="mono" style="font-size:.85rem;margin:4px 0">Decoded preview:</p><img src="'+url+'" alt="Decoded image preview" style="max-width:100%;border-radius:12px;border:2px solid var(--ink)">';
  }
  return "Decoded "+bytes.length.toLocaleString()+" bytes as "+mime+" — preview above, and decoded-image."+ext+" is ready: tap the Download button below to save it.";
 }});
