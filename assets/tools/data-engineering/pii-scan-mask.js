/* Stackpile tool: pii-scan-mask (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("pii-scan-mask",{id:"pii-scan-mask",cat:"Data Engineering",name:"PII Detector & Masking Studio",desc:"Scan pasted text for emails, credit cards (Luhn-validated), IBANs (mod-97 validated), SSNs, phone numbers, IPs, JWTs and AWS keys — get a findings report plus the masked text. Detection and masking both happen locally; nothing leaves the tab.",
 sample:"User asha@example.com paid with card 4111111111111111 from 103.27.9.14, IBAN DE89370400440532013000, ref 123456789012 (an order id), call +91 98765 43210",
 extras:'<label class="f" for="piiStyle">Masking style</label><select id="piiStyle"><option value="partial">Partial — keep last digits (debugging)</option><option value="redact">Redact — [REDACTED:TYPE]</option><option value="token">Tokenise — consistent [TYPE_n] per value</option><option value="hash">Hash — consistent short hash per value</option></select>',
 run:function(inp){
   var style=($("piiStyle")&&$("piiStyle").value)||"partial";
   function fnv(s){var h=0x811c9dc5;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=(h*0x01000193)>>>0;}return ("0000000"+h.toString(16)).slice(-8);}
   function luhn(d){var sum=0,alt=false;for(var i=d.length-1;i>=0;i--){var n=+d[i];if(alt){n*=2;if(n>9)n-=9;}sum+=n;alt=!alt;}return d.length>=13&&sum%10===0;}
   function ibanOk(s){var r=s.slice(4)+s.slice(0,4),digits="";for(var i=0;i<r.length;i++){var c=r[i];digits+=/[0-9]/.test(c)?c:String(c.charCodeAt(0)-55);}var rem=0;for(var j=0;j<digits.length;j+=7){rem=parseInt(String(rem)+digits.slice(j,j+7),10)%97;}return rem===1;}
   var findings=[],counters={},maps={};
   function mask(kind,value,partial){
     if(style==="partial")return partial;
     if(style==="redact")return "[REDACTED:"+kind+"]";
     if(!maps[kind])maps[kind]={};
     if(!maps[kind][value]){counters[kind]=(counters[kind]||0)+1;maps[kind][value]=style==="token"?"["+kind+"_"+counters[kind]+"]":"["+kind+":"+fnv(value)+"]";}
     return maps[kind][value];
   }
   function note(kind,example,extra){var f=null;findings.forEach(function(x){if(x.kind===kind)f=x;});if(!f){f={kind:kind,count:0,example:example,extra:extra||""};findings.push(f);}f.count++;}
   var out=inp;
   out=out.replace(/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g,function(m){var r=mask("JWT",m,"eyJ…(JWT, "+m.length+" chars)");note("JWT",r);return r;});
   out=out.replace(/\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g,function(m){var r=mask("AWS_KEY",m,m.slice(0,4)+"************");note("AWS access key",r,"rotate it — a key in text is a leaked key");return r;});
   out=out.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g,function(m){var p=m.split("@");var r=mask("EMAIL",m,p[0].charAt(0)+"***@"+p[1]);note("Email",r);return r;});
   var unvalidated=[];
   out=out.replace(/\b[A-Z]{2}\d{2}(?:[ ]?[A-Z0-9]{4}){2,7}(?:[ ]?[A-Z0-9]{1,3})?\b/g,function(m){var clean=m.replace(/ /g,"");if(clean.length<15||clean.length>34||!ibanOk(clean))return m;var r=mask("IBAN",clean,clean.slice(0,4)+" **** **** "+clean.slice(-4));note("IBAN (mod-97 valid)",r);return r;});
   out=out.replace(/\b\d{3}-\d{2}-\d{4}\b/g,function(m){var area=+m.slice(0,3);if(area===0||area===666||area>=900){unvalidated.push("SSN-shaped '"+m.slice(0,3)+"-**-****' (invalid area number — likely not an SSN)");return m;}var r=mask("SSN",m,"***-**-"+m.slice(-4));note("SSN (area-valid)",r);return r;});
   out=out.replace(/\b(?:\d{4}[ -]){3}\d{4}\b|\b\d{13,19}\b/g,function(m){var d=m.replace(/[ -]/g,"");if(!luhn(d)){if(d.length>=13)unvalidated.push("long number ending "+d.slice(-4)+" (fails Luhn — likely an ID, left unmasked)");return m;}var r=mask("CARD",d,"************"+d.slice(-4));note("Credit card (Luhn-valid)",r);return r;});
   out=out.replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g,function(m){var ok=m.split(".").every(function(o){return +o<=255;});if(!ok)return m;var r=mask("IP",m,m.split(".")[0]+".***.***.***");note("IPv4 address",r);return r;});
   out=out.replace(/\+\d{1,3}[ -]\d{3,5}[ -]\d{3,5}(?:[ -]\d{2,5})?/g,function(m){var r=mask("PHONE",m,"+•• ••• "+m.replace(/\D/g,"").slice(-3));note("Phone (international)",r);return r;});
   out=out.replace(/\b[6-9]\d{9}\b/g,function(m){var r=mask("PHONE",m,"•••••••"+m.slice(-3));note("Phone (Indian mobile)",r);return r;});
   var lines=["PII FINDINGS — checksums applied where the format has one (Luhn for cards, mod-97 for IBANs):"];
   if(findings.length)findings.forEach(function(f){lines.push("- "+f.kind+": "+f.count+" found — e.g. "+f.example+(f.extra?"  ("+f.extra+")":""));});
   else lines.push("- Nothing detected by the built-in patterns. Absence of findings is not proof of absence — names, addresses in free text and formats from other countries need a human pass.");
   unvalidated.forEach(function(u){lines.push("- Not masked: "+u);});
   lines.push("","MASKED TEXT ("+style+"):","",""+out,"","Consistent within this run: the same value always masks to the same replacement,","so counts and joins in a shared sample still line up. The original text never","left this tab — and neither did the masked copy; saving it is your call.");
   return lines.join("\n");
 }});
