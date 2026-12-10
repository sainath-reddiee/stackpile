/* Stackpile tool: bytes-text (Text). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("bytes-text",{id:"bytes-text",cat:"Text",name:"Bytes ⇄ Text (Decimal Bytes)",desc:"Text as a list of decimal byte values (its UTF-8 bytes: 72 101 108 108 111) and back again — the form byte arrays take in packet dumps, firmware strings and C arrays. Commas or spaces both work on the way back.",
 sample:"Hello",
 extras:'<label class="check"><input type="checkbox" id="btDecode"> Decode (bytes → text) instead of encode</label>',
 run:function(inp){
   if($("btDecode")&&$("btDecode").checked){
     var parts=inp.split(/[\s,]+/).filter(Boolean);
     if(!parts.length)throw new Error("Enter byte values like 72 101 108 108 111.");
     var bs=parts.map(function(p){
       var v=/^0x/i.test(p)?parseInt(p,16):parseInt(p,10);
       if(isNaN(v)||v<0||v>255)throw new Error("'"+p+"' is not a byte value (0–255).");
       return v;
     });
     try{return new TextDecoder("utf-8",{fatal:true}).decode(new Uint8Array(bs));}
     catch(e){throw new Error("Those bytes are not valid UTF-8 text: "+e.message);}
   }
   var data=new TextEncoder().encode(inp);
   return Array.prototype.join.call(data," ")+"\n\n("+data.length+" byte(s) — the UTF-8 encoding of your text)";
 }});
