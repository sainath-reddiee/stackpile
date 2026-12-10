/* Stackpile tool: punycode-conv (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("punycode-conv",{id:"punycode-conv",cat:"Developer",name:"Punycode Converter",desc:"Convert internationalised domain names to and from their xn-- ASCII form (RFC 3492), label by label: bücher.de ⇄ xn--bcher-kva.de. ASCII labels pass through unchanged, exactly as DNS treats them. Paste a whole domain; each label is handled on its own.",
 sample:"bücher.example.de",
 extras:'<label class="check"><input type="checkbox" id="pcDecode"> Decode (xn-- → Unicode) instead of encode</label>',
 run:function(inp){
   var s=inp.trim().toLowerCase();
   if(!s)throw new Error("Enter a domain name first.");
   var labels=s.split(".");
   if($("pcDecode")&&$("pcDecode").checked){
     return labels.map(function(l){
       if(l.indexOf("xn--")===0)return SPX.punyDecode(l.slice(4));
       return l;
     }).join(".");
   }
   return labels.map(function(l){
     if(/^[\x00-\x7F]*$/.test(l))return l;
     return "xn--"+SPX.punyEncode(l);
   }).join(".");
 }});
