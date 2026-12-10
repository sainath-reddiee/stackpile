/* Stackpile tool: gzip-tool (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("gzip-tool",{id:"gzip-tool",cat:"Developer",name:"Gzip / Zlib — Compress & Decompress",desc:"Compress text to Gzip or Zlib (deflate) and get it back as Base64 — or paste Base64 of a .gz / zlib payload and read the text inside. Uses the browser's own compression streams, so it is the real formats, not a lookalike. Handy for Lambda payloads, CloudWatch log exports and gzipped API bodies.",
 sample:"Nightly ETL finished: 42 tables loaded, 0 failed.",
 extras:'<label class="f" for="gzMode">Action</label><select id="gzMode"><option value="gz-enc">Compress to Gzip → Base64</option><option value="gz-dec">Decompress Gzip (Base64 in)</option><option value="zl-enc">Compress to Zlib → Base64</option><option value="zl-dec">Decompress Zlib (Base64 in)</option></select>',
 run:function(inp){
   if(typeof CompressionStream==="undefined"||typeof DecompressionStream==="undefined")throw new Error("This browser does not expose the Compression Streams API — try a current Chrome, Edge, Firefox or Safari.");
   var mode=($("gzMode")&&$("gzMode").value)||"gz-enc";
   var fmt=mode.indexOf("gz")===0?"gzip":"deflate";
   function b64encode(buf){
     var bytes=new Uint8Array(buf),s="";
     for(var i=0;i<bytes.length;i+=8192)s+=String.fromCharCode.apply(null,bytes.subarray(i,i+8192));
     return btoa(s);
   }
   function b64decode(text){
     var bin=atob(text.replace(/\s+/g,""));
     var bytes=new Uint8Array(bin.length);
     for(var i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
     return bytes;
   }
   async function pipe(bytes,stream){
     var resp=new Response(new Blob([bytes]).stream().pipeThrough(stream));
     return new Uint8Array(await resp.arrayBuffer());
   }
   return (async function(){
     if(mode.slice(3)==="enc"){
       var out=await pipe(new TextEncoder().encode(inp),new CompressionStream(fmt));
       return (fmt==="gzip"?"Gzip":"Zlib")+" compressed: "+inp.length+" chars → "+out.length+" bytes\n\n"+b64encode(out.buffer);
     }
     var raw;
     try{raw=b64decode(inp);}catch(e){throw new Error("The input is not valid Base64 — for decompression, paste the Base64 form of a "+fmt+" payload.");}
     var back;
     try{back=await pipe(raw,new DecompressionStream(fmt));}
     catch(e2){throw new Error("That payload would not decompress as "+fmt+" — check the format matches (Gzip vs Zlib) and the Base64 is complete.");}
     return new TextDecoder().decode(back);
   })();
 }});
