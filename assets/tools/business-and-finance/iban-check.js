/* Stackpile tool: iban-check (Business & Finance). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("iban-check",{id:"iban-check",cat:"Business & Finance",name:"IBAN Validator",desc:"Check an IBAN's structure and mod-97 checksum, and read its country, bank and account parts. Catches the transposed digit before a payment bounces — the maths runs locally, and you should never paste a live IBAN into any website you do not trust, including this one: use a test IBAN.",
 sample:"GB29 NWBK 6016 1331 9268 19",
 run:function(inp){
  var LEN={GB:22,DE:22,FR:27,ES:24,IT:27,NL:18,BE:16,CH:21,AE:23,IN:0,US:0,AT:20,AU:0,PL:28,SE:24,NO:15,DK:18,FI:18,IE:22,PT:25,SA:24,QA:29,KW:30,EG:29,TR:26,GR:27,CZ:24,SK:24,HU:28,RO:24,BG:22,HR:21,LU:20,MU:30,PK:24,BD:13};
  var s=(inp||"").toUpperCase().replace(/[^A-Z0-9]/g,"");
  if(s.length<5)throw new Error("Paste an IBAN (spaces are fine).");
  var cc=s.slice(0,2);
  if(LEN[cc]===0)return cc+" does not use IBAN (the US, India and Australia route by domestic numbers instead) — there is nothing to validate here.";
  if(LEN[cc]&&s.length!==LEN[cc])return "✗ Length: a "+cc+" IBAN is exactly "+LEN[cc]+" characters; this one is "+s.length+". Check for a missing or extra digit.";
  var rearr=s.slice(4)+s.slice(0,4),num="";
  for(var i=0;i<rearr.length;i++){var ch=rearr[i];num+=/[0-9]/.test(ch)?ch:String(ch.charCodeAt(0)-55);}
  var rem=0;for(var j=0;j<num.length;j+=7){rem=parseInt(String(rem)+num.slice(j,j+7),10)%97;}
  var ok=rem===1;
  var pretty=s.replace(/(.{4})/g,"$1 ").trim();
  return (ok?"✓ Valid IBAN — structure and mod-97 checksum both pass.":"✗ Invalid — the mod-97 checksum fails (remainder "+rem+", must be 1). A digit is wrong or transposed.")+"\n\nIBAN: "+pretty+"\nCountry: "+cc+(LEN[cc]?"":" (length table has no entry — checksum only)")+"\nCheck digits: "+s.slice(2,4)+"\nBank/branch + account (BBAN): "+s.slice(4)+"\n\nA passing checksum proves the number is well-formed, not that the account exists or belongs to the person you intend to pay.";
 }});
