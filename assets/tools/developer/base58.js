/* Stackpile tool: base58 (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("base58",{id:"base58",cat:"Developer",name:"Base58 Encode / Decode",desc:"Bitcoin-alphabet Base58 — the encoding behind crypto addresses and short human-safe IDs. No 0, O, I or l, so codes survive being read aloud or typed.",
 sample:"data engineer hub",
 extras:'<label class="check"><input type="checkbox" id="b58Dec"> Decode instead of encode</label>',
 run:function(inp){
   var ALPH="123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
   if(!inp) return "";
   if($("b58Dec")&&$("b58Dec").checked){
     var s=inp.trim(),bytes=[0];
     for(var ci=0;ci<s.length;ci++){
       var v=ALPH.indexOf(s[ci]); if(v<0)throw new Error("Invalid Base58 character: "+s[ci]);
       var carry=v;
       for(var i=0;i<bytes.length;i++){carry+=bytes[i]*58;bytes[i]=carry&255;carry>>=8;}
       while(carry){bytes.push(carry&255);carry>>=8;}
     }
     if(bytes.length===1&&bytes[0]===0)bytes=[];
     var zeros=0; while(s[zeros]==="1")zeros++;
     var out=[]; for(var z=0;z<zeros;z++)out.push(0);
     return new TextDecoder().decode(new Uint8Array(out.concat(bytes.reverse())));
   }
   var data=new TextEncoder().encode(inp),digits=[0];
   data.forEach(function(b){
     var carry=b;
     for(var i=0;i<digits.length;i++){carry+=digits[i]*256;digits[i]=carry%58;carry=Math.floor(carry/58);}
     while(carry){digits.push(carry%58);carry=Math.floor(carry/58);}
   });
   if(digits.length===1&&digits[0]===0)digits=[];
   var lead=0; while(data[lead]===0)lead++;
   return "1".repeat(lead)+digits.reverse().map(function(d){return ALPH[d];}).join("");
 }});
