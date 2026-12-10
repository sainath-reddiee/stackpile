/* Stackpile tool: ulid (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("ulid",{id:"ulid",cat:"Developer",name:"ULID Generator",desc:"Universally Unique Lexicographically Sortable IDs — like UUIDs, but they sort by creation time, so they're friendlier surrogate keys for append-only tables and event streams.",
 sample:"",
 extras:'<label class="f" for="ulidN">How many</label><input type="number" id="ulidN" value="5" min="1" max="50">',
 noInput:true,
 run:function(){
   var n=Math.min(50,Math.max(1,parseInt(($("ulidN")&&$("ulidN").value)||"5",10)||5));
   var ALPH="0123456789ABCDEFGHJKMNPQRSTVWXYZ";
   function one(){
     var t=Date.now(),time="";
     for(var i=0;i<10;i++){time=ALPH[t%32]+time;t=Math.floor(t/32);}
     var buf=new Uint8Array(10); crypto.getRandomValues(buf);
     var bi=0n; for(var j=0;j<10;j++)bi=(bi<<8n)|BigInt(buf[j]);
     var r=""; for(var k=0;k<16;k++){r=ALPH[Number(bi&31n)]+r;bi>>=5n;}
     return time+r;
   }
   var out=[]; for(var m=0;m<n;m++)out.push(one());
   return out.join("\n")+"\n\n-- 26 chars: 10 timestamp + 16 random (Crockford base32). Sortable as plain strings — no index gymnastics.";
 }});
