/* Stackpile tool: utf8-converter (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("utf8-converter",{id:"utf8-converter",cat:"Developer",name:"UTF-8 Converter & Decoder",desc:"Text to its UTF-8 bytes (hex, Base64 and code points), UTF-8 hex back to text, decimal byte lists back to text, and text to an ASCII-safe form with \\u escapes — the UTF-8 toolbox for debugging encodings, payloads and mojibake.",
 sample:"Snowflake ❄ dbt",
 extras:'<label class="f" for="u8Mode">Action</label><select id="u8Mode"><option value="enc">Text → UTF-8 bytes</option><option value="hex">UTF-8 hex → Text</option><option value="bytes">Decimal bytes → Text</option><option value="ascii">Text → ASCII-safe (\\u escapes)</option></select>',
 run:function(inp){
   var mode=($("u8Mode")&&$("u8Mode").value)||"enc";
   if(mode==="hex"){
     var hex=inp.replace(/0x/g,"").replace(/[\s,]/g,"");
     if(!/^[0-9a-fA-F]*$/.test(hex)||hex.length%2)throw new Error("Enter an even number of hex digits.");
     var bytes=new Uint8Array(hex.length/2);
     for(var i=0;i<bytes.length;i++)bytes[i]=parseInt(hex.substr(i*2,2),16);
     try{return new TextDecoder("utf-8",{fatal:true}).decode(bytes);}
     catch(e){throw new Error("Those bytes are not valid UTF-8: "+e.message);}
   }
   if(mode==="bytes"){
     var parts=inp.split(/[\s,]+/).filter(Boolean);
     var bs=parts.map(function(p){var v=parseInt(p,10);if(isNaN(v)||v<0||v>255)throw new Error("'"+p+"' is not a byte value (0-255).");return v;});
     try{return new TextDecoder("utf-8",{fatal:true}).decode(new Uint8Array(bs));}
     catch(e){throw new Error("Those bytes are not valid UTF-8: "+e.message);}
   }
   if(mode==="ascii"){
     return Array.from(inp).map(function(ch){
       var cp=ch.codePointAt(0);
       if(cp<0x20||cp>0x7e){
         if(cp>0xffff){var v=cp-0x10000;return "\\u"+(0xd800+(v>>10)).toString(16).padStart(4,"0")+"\\u"+(0xdc00+(v&0x3ff)).toString(16).padStart(4,"0");}
         return "\\u"+cp.toString(16).padStart(4,"0");
       }
       return ch;
     }).join("");
   }
   var data=new TextEncoder().encode(inp);
   var hexOut=Array.prototype.map.call(data,function(b){return b.toString(16).padStart(2,"0");}).join(" ");
   var bin="";data.forEach(function(b){bin+=String.fromCharCode(b);});
   var cps=Array.from(inp).map(function(ch){return "U+"+ch.codePointAt(0).toString(16).toUpperCase().padStart(4,"0");}).join(" ");
   return "UTF-8 bytes ("+data.length+"):\n"+hexOut+"\n\nBase64 of the bytes:\n"+btoa(bin)+"\n\nCode points:\n"+cps;
 }});
