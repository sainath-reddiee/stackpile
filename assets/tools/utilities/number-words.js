/* Stackpile tool: number-words (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("number-words",{id:"number-words",cat:"Utilities",name:"Number → Words (Indian & International)",desc:"Spell a number in words in both systems — lakh / crore for Indian documents and million / billion for international ones. Cheques, invoices and offer letters get this wrong embarrassingly often.",
 sample:"2714082",
 run:function(inp){
   var raw=inp.trim().replace(/[,\s]/g,"");
   if(!/^-?\d+$/.test(raw))throw new Error("Enter a whole number, e.g. 2714082");
   var neg=raw.charAt(0)==="-"; var n=Math.abs(parseInt(raw,10));
   if(n>999999999999)throw new Error("Up to 999,999,999,999 (one trillion / one lakh crore) is supported.");
   var ones=["","One","Two","Three","Four","Five","Six","Seven","Eight","Nine","Ten","Eleven","Twelve","Thirteen","Fourteen","Fifteen","Sixteen","Seventeen","Eighteen","Nineteen"];
   var tens=["","","Twenty","Thirty","Forty","Fifty","Sixty","Seventy","Eighty","Ninety"];
   function two(x){return x<20?ones[x]:tens[Math.floor(x/10)]+(x%10?" "+ones[x%10]:"");}
   function three(x){var h=Math.floor(x/100),r=x%100;return (h?ones[h]+" Hundred"+(r?" ":""):"")+(r?two(r):"");}
   function intl(x){
     if(x===0)return "Zero";
     var scales=[[1000000000,"Billion"],[1000000,"Million"],[1000,"Thousand"]];
     var parts=[];
     scales.forEach(function(s){var q=Math.floor(x/s[0]);if(q){parts.push(three(q)+" "+s[1]);x%=s[0];}});
     if(x)parts.push(three(x));
     return parts.join(" ");
   }
   function indian(x){
     if(x===0)return "Zero";
     var parts=[];
     var cr=Math.floor(x/10000000); if(cr){parts.push(indian(cr)+" Crore");x%=10000000;}
     var lk=Math.floor(x/100000); if(lk){parts.push(two(lk)+" Lakh");x%=100000;}
     var th=Math.floor(x/1000); if(th){parts.push(two(th)+" Thousand");x%=1000;}
     if(x)parts.push(three(x));
     return parts.join(" ");
   }
   return ["Number: "+(neg?"-":"")+n.toLocaleString("en-IN"),"","International: "+(neg?"Minus ":"")+intl(n),"Indian:        "+(neg?"Minus ":"")+indian(n),"","For cheques in India, write the Indian version and add \"only\" at the end."].join("\n");
 }});
