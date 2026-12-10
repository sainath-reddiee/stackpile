/* Stackpile tool: aadhaar-pan (Security). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("aadhaar-pan",{id:"aadhaar-pan",cat:"Security",name:"Aadhaar / PAN Privacy Scanner & Redact",desc:"Scan pasted text for Aadhaar numbers, PAN, Indian mobile numbers and emails, rate the privacy risk, and get a redacted copy safe to share.",
 sample:"Reach me at 9876543210, PAN ABCDE1234F, Aadhaar 1234 5678 9012, mail asha@example.com",
 run:function(inp){
   var found=[];
   function scan(label,re){var m=inp.match(re)||[];if(m.length)found.push(label+": "+m.length+" found");return m;}
   scan("Aadhaar",/\b\d{4}\s?\d{4}\s?\d{4}\b/g); scan("PAN",/\b[A-Z]{5}[0-9]{4}[A-Z]\b/g); scan("Mobile (IN)",/\b[6-9]\d{9}\b/g); scan("Email",/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g);
   var red=inp.replace(/\b(\d{4})\s?\d{4}\s?(\d{4})\b/g,"XXXX XXXX $2").replace(/\b[A-Z]{5}[0-9]{4}[A-Z]\b/g,"XXXXX0000X").replace(/\b([6-9]\d{5})\d{4}\b/g,"$1XXXX").replace(/([A-Za-z0-9._%+-])[A-Za-z0-9._%+-]*@/g,"$1***@");
   var risk=found.some(function(f){return f.indexOf("Aadhaar")===0||f.indexOf("PAN")===0;})?"HIGH — government ID present, do not share the original":(found.length?"MEDIUM — personal contact details present":"LOW — nothing sensitive detected");
   return ["Risk: "+risk,"",found.length?found.join("\n"):"No Aadhaar, PAN, mobile or email patterns found.","","REDACTED COPY","",red].join("\n");
 }});
