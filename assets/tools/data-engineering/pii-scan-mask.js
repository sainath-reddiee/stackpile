/* Stackpile tool: pii-scan-mask (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("pii-scan-mask",{id:"pii-scan-mask",cat:"Data Engineering",name:"PII Detector & Masking Studio",desc:"Scan pasted text for emails, credit cards (Luhn-validated), IBANs (mod-97 validated), SSNs, phone numbers, IPs, JWTs and AWS keys — get a findings report plus the masked text. Detection and masking both happen locally; nothing leaves the tab.",
 sample:"User asha@example.com paid with card 4111111111111111 from 103.27.9.14, IBAN DE89370400440532013000, ref 123456789012 (an order id), call +91 98765 43210",
 extras:'<label class="f" for="piiStyle">Masking style</label><select id="piiStyle"><option value="partial">Partial — keep last digits (debugging)</option><option value="redact">Redact — [REDACTED:TYPE]</option><option value="token">Tokenise — consistent [TYPE_n] per value</option><option value="hash">Hash — consistent SHA-256 prefix per value</option><option value="generalize">Generalize — domain / year / subnet / rounded geo</option></select>',
 run:function(inp){
   var text=String(inp==null?"":inp);
   if(!text.trim())throw new Error("Paste text to scan — logs, a support ticket, a sample extract. Detection is local; nothing leaves the tab.");
   var style=($("piiStyle")&&$("piiStyle").value)||"partial";
   if(["partial","redact","token","hash","generalize"].indexOf(style)<0)
     throw new Error("Masking style '"+style+"' unknown — use partial, redact, token, hash or generalize.");
   /* ---- validators ---- */
   function luhn(d){var s=0,a=false;for(var i=d.length-1;i>=0;i--){var n=+d[i];if(a){n*=2;if(n>9)n-=9;}s+=n;a=!a;}return d.length>=12&&s%10===0;}
   function ibanOk(s){var r=s.slice(4)+s.slice(0,4),digits="";for(var i=0;i<r.length;i++){var c=r[i];digits+=/[0-9]/.test(c)?c:String(c.charCodeAt(0)-55);}var rem=0;for(var j=0;j<digits.length;j+=7)rem=parseInt(String(rem)+digits.slice(j,j+7),10)%97;return rem===1;}
   var VD=[[0,1,2,3,4,5,6,7,8,9],[1,2,3,4,0,6,7,8,9,5],[2,3,4,0,1,7,8,9,5,6],[3,4,0,1,2,8,9,5,6,7],[4,0,1,2,3,9,5,6,7,8],[5,9,8,7,6,0,4,3,2,1],[6,5,9,8,7,1,0,4,3,2],[7,6,5,9,8,2,1,0,4,3],[8,7,6,5,9,3,2,1,0,4],[9,8,7,6,5,4,3,2,1,0]];
   var VP=[[0,1,2,3,4,5,6,7,8,9],[1,5,7,6,2,8,3,0,9,4],[5,8,0,3,7,9,6,1,4,2],[8,9,1,6,0,4,3,5,2,7],[9,4,5,3,1,2,6,8,7,0],[4,2,8,6,5,7,3,9,0,1],[2,7,9,3,8,0,6,4,1,5],[7,0,4,6,9,1,3,2,5,8]];
   function verhoeff(s){var c=0,r=s.split("").reverse();for(var i=0;i<r.length;i++)c=VD[c][VP[i%8][+r[i]]];return c===0;}
   function cardIin(d){return /^4/.test(d)||/^(5[1-5]|2[2-7])/.test(d)||/^3[47]/.test(d)||/^6(011|5|4[4-9])/.test(d)||/^62/.test(d)||/^35/.test(d)||/^3(0[0-5]|[68])/.test(d);}
   function sha256(ascii){function rr(v,a){return(v>>>a)|(v<<(32-a));}var maxWord=Math.pow(2,32),result="",words=[],bitLen=ascii.length*8;
     var hash=sha256.h=sha256.h||[],k=sha256.k=sha256.k||[],pc=k.length,comp={};
     for(var cand=2;pc<64;cand++){if(!comp[cand]){for(var i=0;i<313;i+=cand)comp[i]=cand;hash[pc]=(Math.pow(cand,.5)*maxWord)|0;k[pc++]=(Math.pow(cand,1/3)*maxWord)|0;}}
     ascii+="\x80";while(ascii.length%64-56)ascii+="\x00";
     for(var i2=0;i2<ascii.length;i2++){var j2=ascii.charCodeAt(i2);if(j2>>8)return null;words[i2>>2]|=j2<<((3-i2)%4)*8;}
     words[words.length]=(bitLen/maxWord)|0;words[words.length]=bitLen;
     for(var j3=0;j3<words.length;){var w=words.slice(j3,j3+=16),old=hash;hash=hash.slice(0,8);
       for(var i3=0;i3<64;i3++){var w15=w[i3-15],w2=w[i3-2],a=hash[0],e=hash[4];
         var t1=hash[7]+(rr(e,6)^rr(e,11)^rr(e,25))+((e&hash[5])^((~e)&hash[6]))+k[i3]+(w[i3]=(i3<16)?w[i3]:(w[i3-16]+(rr(w15,7)^rr(w15,18)^(w15>>>3))+w[i3-7]+(rr(w2,17)^rr(w2,19)^(w2>>>10)))|0);
         var t2=(rr(a,2)^rr(a,13)^rr(a,22))+((a&hash[1])^(a&hash[2])^(hash[1]&hash[2]));
         hash=[(t1+t2)|0].concat(hash);hash[4]=(hash[4]+t1)|0;}
       for(var i4=0;i4<8;i4++)hash[i4]=(hash[i4]+old[i4])|0;}
     for(var i5=0;i5<8;i5++)for(var j5=3;j5+1;j5--){var b=(hash[i5]>>(j5*8))&255;result+=((b<16)?0:"")+b.toString(16);}
     return result;}
   function sha(s){return sha256(unescape(encodeURIComponent(s)));}
   /* ---- span collection: detect on the ORIGINAL text, resolve overlaps by
      priority then length, so a masked replacement is never re-scanned and a
      card inside a longer token is claimed once, by the strongest detector. ---- */
   var hits=[],notes=[];
   function add(kind,label,start,end,value,partial,general,extra){
     hits.push({kind:kind,label:label,start:start,end:end,value:value,partial:partial,general:general,extra:extra||""});}
   function scan(re,fn){var m;re.lastIndex=0;while((m=re.exec(text))!==null){fn(m);if(m.index===re.lastIndex)re.lastIndex++;}}
   // JWT — header must base64url-decode to JSON with an alg, not just look dotted.
   scan(/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g,function(m){
     var ok=false;try{var h=m[0].split(".")[0].replace(/-/g,"+").replace(/_/g,"/");
       while(h.length%4)h+="=";ok=/"alg"\s*:/.test(atob(h));}catch(e){}
     if(ok)add("JWT","JWT (header decodes, alg present)",m.index,m.index+m[0].length,m[0],"eyJ…(JWT, "+m[0].length+" chars)","[JWT]");
     else notes.push("JWT-shaped token left unmasked (header does not decode to an alg JSON — likely not a JWT)");});
   scan(/\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g,function(m){
     add("AWS_KEY","AWS access key",m.index,m.index+m[0].length,m[0],m[0].slice(0,4)+"************","[AWS_KEY]","rotate it — a key in text is a leaked key");});
   // URL credentials: scheme://user:pass@host — mask user:pass, keep host for debugging.
   scan(/\b[a-z][a-z0-9+.-]*:\/\/([^\s\/:@]+):([^\s\/@]+)@/gi,function(m){
     var cred=m[1]+":"+m[2],cs=m.index+m[0].indexOf(cred);
     add("URL_CRED","URL credentials (user:password in URL)",cs,cs+cred.length,cred.toLowerCase(),"***:***","***:***");});
   // Labelled secrets: password=..., api_key: ..., bearer <token>
   scan(/\b(password|passwd|pwd|api[_-]?key|secret|access[_-]?token|auth[_-]?token|private[_-]?key)\s*[:=]\s*"?([^\s"',;]{4,})/gi,function(m){
     var vs=m.index+m[0].indexOf(m[2]);
     add("SECRET","Labelled secret ("+m[1].toLowerCase()+")",vs,vs+m[2].length,m[2],"********","[SECRET]","rotate it — a secret in text is a leaked secret");});
   scan(/\bbearer\s+([A-Za-z0-9._~+\/-]{16,}={0,2})/gi,function(m){
     var vs=m.index+m[0].indexOf(m[1]);
     add("SECRET","Bearer token",vs,vs+m[1].length,m[1],"********","[SECRET]","rotate it — a token in text is a leaked token");});
   // UPI VPA: name@okhdfcbank / @paytm / @ybl ... (no dot-TLD, so email scan misses it)
   scan(/\b[A-Za-z0-9][A-Za-z0-9._-]{1,}@(?:ok[a-z]+|paytm|ybl|upi|apl|ibl|axl|freecharge|airtel|jio|kotak|hdfcbank|icici|sbi|axisbank)\b/gi,function(m){
     var h=m[0].split("@")[1].toLowerCase();
     add("UPI","UPI id (VPA)",m.index,m.index+m[0].length,m[0].toLowerCase(),"***@"+h,"***@"+h);});
   // Passport, label-anchored (bare [A-Z]\d{7} is too SKU-like to guess)
   scan(/\bpassport\s*(?:no\.?|number|#)?\s*[:=]?\s*([A-Z]\d{7}|[A-Z]{2}\d{6,7})\b/gi,function(m){
     var vs=m.index+m[0].indexOf(m[1]);
     add("PASSPORT","Passport number (labelled)",vs,vs+m[1].length,m[1].toUpperCase(),m[1].charAt(0)+"******"+m[1].slice(-1),"passport…"+m[1].slice(-1));});
   scan(/[A-Za-z0-9](?:[A-Za-z0-9._%+-]*[A-Za-z0-9])?@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)*\.[A-Za-z]{2,24}\b/g,function(m){
     var p=m[0].split("@");
     add("EMAIL","Email",m.index,m.index+m[0].length,m[0].toLowerCase(),p[0].charAt(0)+"***@"+p[1],"*@"+p[1].toLowerCase());});
   var IBAN_CC="DE GB FR ES IT NL BE CH AT PL SE NO DK FI IE PT CZ HU RO GR TR AE SA QA KW IL EG PK IN BR MX ZA AU NZ JP SG HK KR CN".split(" ");
   scan(/\b[A-Z]{2}\d{2}(?:[ ]?[A-Z0-9]{4}){2,7}(?:[ ]?[A-Z0-9]{1,3})?\b/g,function(m){
     var clean=m[0].replace(/ /g,"");
     if(IBAN_CC.indexOf(clean.slice(0,2))<0||clean.length<15||clean.length>34)return;
     if(!ibanOk(clean)){notes.push("IBAN-shaped '"+clean.slice(0,4)+"…' left unmasked (fails mod-97)");return;}
     add("IBAN","IBAN (mod-97 valid)",m.index,m.index+m[0].length,clean,clean.slice(0,4)+" **** **** "+clean.slice(-4),clean.slice(0,2)+"…"+clean.slice(-2));});
   // India PAN — 4th char is the holder-type code; that is what separates PAN from a SKU.
   scan(/\b[A-Z]{3}[PCHFATBLJG][A-Z]\d{4}[A-Z]\b/g,function(m){
     add("PAN","India PAN (holder-type char valid)",m.index,m.index+m[0].length,m[0],"******"+m[0].slice(-3),m[0].slice(0,3)+"…"+m[0].slice(-1));});
   // Aadhaar — 12 digits, starts 2-9, Verhoeff check digit. Grouped or contiguous.
   scan(/\b[2-9]\d{3}[ -]\d{4}[ -]\d{4}\b|\b[2-9]\d{11}\b/g,function(m){
     var d=m[0].replace(/\D/g,"");
     if(!verhoeff(d)){notes.push("12-digit number ending "+d.slice(-4)+" left unmasked (fails Aadhaar Verhoeff — likely an order/reference id)");return;}
     add("AADHAAR","Aadhaar (Verhoeff valid)",m.index,m.index+m[0].length,d,"XXXX XXXX "+d.slice(-4),"Aadhaar…"+d.slice(-2));});
   // Cards: 4-4-4-4, Amex 4-6-5, Diners 4-6-4, or contiguous 13-19. Luhn + IIN.
   scan(/\b\d{4}[ -]\d{4}[ -]\d{4}[ -]\d{1,4}\b|\b\d{4}[ -]\d{6}[ -]\d{5}\b|\b\d{4}[ -]\d{6}[ -]\d{4}\b|\b\d{13,19}\b/g,function(m){
     var d=m[0].replace(/\D/g,"");
     if(d.length<13||d.length>19)return;
     if(!luhn(d)){notes.push("long number ending "+d.slice(-4)+" left unmasked (fails Luhn — likely an ID)");return;}
     if(!cardIin(d)){
       if(d.length===15)add("IMEI","IMEI/device id (15-digit, Luhn-valid, non-card IIN)",m.index,m.index+m[0].length,d,"*************"+d.slice(-2),"IMEI…"+d.slice(-2));
       else notes.push("Luhn-valid "+d.length+"-digit number ending "+d.slice(-4)+" left unmasked (no known card IIN — check manually)");
       return;}
     add("CARD","Credit card (Luhn + IIN valid)",m.index,m.index+m[0].length,d,"************"+d.slice(-4),"card…"+d.slice(-4));});
   scan(/\b(\d{3})-(\d{2})-(\d{4})\b/g,function(m){
     var area=+m[1],grp=+m[2],ser=+m[3];
     if(area===0||area===666||area>=900||grp===0||ser===0){
       notes.push("SSN-shaped '"+m[1]+"-**-****' left unmasked (invalid area/group/serial — likely not an SSN)");return;}
     add("SSN","SSN (area/group/serial valid)",m.index,m.index+m[0].length,m[0],"***-**-"+m[3],"SSN…"+m[3].slice(-2));});
   scan(/\b[0-9A-Fa-f]{2}(?:[:-][0-9A-Fa-f]{2}){5}\b/g,function(m){
     add("MAC","MAC address (device id)",m.index,m.index+m[0].length,m[0].toUpperCase(),m[0].slice(0,8)+":**:**:**","MAC…"+m[0].slice(-2).toUpperCase());});
   scan(/\b[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}\b/g,function(m){
     add("UUID","UUID (session/device/user id — may be non-personal, masked anyway)",m.index,m.index+m[0].length,m[0].toLowerCase(),m[0].slice(0,8)+"-****-****-****-************","UUID…"+m[0].slice(-4));});
   // IPv6: full 8-group or ::-compressed; a lone time/hex string never qualifies.
   scan(/\b(?:[0-9A-Fa-f]{1,4}:){7}[0-9A-Fa-f]{1,4}\b|\b(?:[0-9A-Fa-f]{1,4}:){1,7}:[0-9A-Fa-f]{1,4}\b|\b[0-9A-Fa-f]{1,4}::[0-9A-Fa-f]{1,4}\b/g,function(m){
     add("IPV6","IPv6 address",m.index,m.index+m[0].length,m[0].toLowerCase(),m[0].split(":")[0]+":…","IPv6 /48…");});
   scan(/\b(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\b/g,function(m){
     var oct=[m[1],m[2],m[3],m[4]];
     if(oct.some(function(o){return +o>255||(o.length>1&&o.charAt(0)==="0");}))return;
     var before=text.slice(Math.max(0,m.index-24),m.index).toLowerCase();
     var ipCtx=/\b(ip|ipv4|from|host|addr|address|client|remote)\b/.test(before);
     if(oct.every(function(o){return +o<10;})&&!ipCtx){
       notes.push("'"+m[0]+"' left unmasked (all-single-digit octets, no IP context — reads as a version number, not an address)");return;}
     add("IP","IPv4 address",m.index,m.index+m[0].length,m[0],oct[0]+".***.***.***",oct[0]+"."+oct[1]+".0.0/16");});
   // Geo pair: >=4dp both sides is precise-location territory (~11m).
   scan(/(-?\d{1,2}\.\d{4,})\s*,\s*(-?\d{1,3}\.\d{4,})/g,function(m){
     var lat=parseFloat(m[1]),lon=parseFloat(m[2]);
     if(Math.abs(lat)>90||Math.abs(lon)>180)return;
     add("GEO","Geo coordinates (precise pair)",m.index,m.index+m[0].length,m[1]+","+m[2],
       lat.toFixed(2)+", "+lon.toFixed(2)+" (coarsened)",lat.toFixed(1)+", "+lon.toFixed(1)+" (~11km cell)");});
   // DOB only with a birth context — a bare date is usually an event/order date.
   scan(/\b(?:date of birth|dob|born(?: on)?|birth ?date)\s*[:=]?\s*(\d{4}-\d{2}-\d{2}|\d{1,2}[/-]\d{1,2}[/-]\d{4}|\d{1,2} [A-Za-z]{3,9} \d{4})/gi,function(m){
     var date=m[1],ds=m.index+m[0].indexOf(date),yr=(date.match(/\d{4}/)||[""])[0];
     add("DOB","Date of birth (birth-labelled)",ds,ds+date.length,date,"**-**-"+yr,yr+" (year only)");});
   // Context-labelled person name — free-text names without a label are not guessed.
   scan(/\b(?:full name|customer name|patient name|name)\s*[:=]\s*([A-Z][a-z]+(?: [A-Z][a-z]+){1,3})/g,function(m){
     var before=text.slice(Math.max(0,m.index-16),m.index).toLowerCase();
     if(/\b(file|host|table|product|company|domain|service|bucket|schema|column|job|task)\s*$/.test(before))return;
     var nm=m[1],ns=m.index+m[0].indexOf(nm);
     var initials=nm.split(" ").map(function(w){return w.charAt(0)+".";}).join(" ");
     add("NAME","Person name (labelled)",ns,ns+nm.length,nm.toLowerCase(),initials,initials);});
   // Phones: international grouped/contiguous, US formatted, bare Indian mobile.
   scan(/\+\d{1,3}(?:[ -]\d{2,5}){2,4}\b|\+\d{10,15}\b/g,function(m){
     var d=m[0].replace(/\D/g,"");
     if(d.length<8||d.length>15||d.charAt(0)==="0")return;
     add("PHONE","Phone (international)",m.index,m.index+m[0].length,"+"+d,"+•• ••• "+d.slice(-3),"+…"+d.slice(-2));});
   scan(/\(\d{3}\)\s?[2-9]\d{2}-\d{4}\b|\b[2-9]\d{2}-[2-9]\d{2}-\d{4}\b/g,function(m){
     var d=m[0].replace(/\D/g,"");
     add("PHONE","Phone (US formatted)",m.index,m.index+m[0].length,d,"•••-•••-"+d.slice(-4),"phone…"+d.slice(-2));});
   scan(/\b[6-9]\d{9}\b/g,function(m){
     add("PHONE","Phone (Indian mobile, bare 10-digit)",m.index,m.index+m[0].length,m[0],"•••••••"+m[0].slice(-3),"phone…"+m[0].slice(-2));});
   scan(/\b0[6-9]\d{9}\b/g,function(m){
     add("PHONE","Phone (Indian mobile, 0-prefixed)",m.index,m.index+m[0].length,m[0].slice(1),"0•••••••"+m[0].slice(-3),"phone…"+m[0].slice(-2));});
   scan(/\b0\d{2,4}[- ](?:\d{6,8}|\d{3,4}[- ]\d{4})\b/g,function(m){
     var d=m[0].replace(/\D/g,"");
     if(d.length>=10&&d.length<=12)add("PHONE","Phone (Indian landline, STD code)",m.index,m.index+m[0].length,d,"0•••-••••"+d.slice(-3),"phone…"+d.slice(-2));});
   /* ---- overlap resolution: earlier detector = stronger claim; longer wins ties ---- */
   hits.sort(function(a,b){return a.start-b.start||(b.end-b.start)-(a.end-a.start);});
   var kept=[],lastEnd=-1;
   hits.forEach(function(h){if(h.start>=lastEnd){kept.push(h);lastEnd=h.end;}});
   /* ---- masking ---- */
   var counters={},maps={},counts={},examples={},extras2={};
   function mask(h){
     counts[h.label]=(counts[h.label]||0)+1;
     if(h.extra)extras2[h.label]=h.extra;
     var r;
     if(style==="partial")r=h.partial;
     else if(style==="generalize")r=h.general;
     else if(style==="redact")r="[REDACTED:"+h.kind+"]";
     else{
       if(!maps[h.kind])maps[h.kind]={};
       if(!maps[h.kind][h.value]){
         counters[h.kind]=(counters[h.kind]||0)+1;
         maps[h.kind][h.value]=style==="token"?"["+h.kind+"_"+counters[h.kind]+"]"
           :"["+h.kind+":sha256:"+sha(h.value).slice(0,12)+"]";
       }
       r=maps[h.kind][h.value];
     }
     if(!examples[h.label])examples[h.label]=r;
     return r;
   }
   var out="",pos=0;
   kept.forEach(function(h){out+=text.slice(pos,h.start)+mask(h);pos=h.end;});
   out+=text.slice(pos);
   var lines=["PII FINDINGS — validators applied where the format has one (Luhn cards/IMEI, mod-97 IBAN, Verhoeff Aadhaar, SSN area/group/serial, PAN holder-type):"];
   var labels=Object.keys(counts);
   if(labels.length)labels.forEach(function(l){
     lines.push("- "+l+": "+counts[l]+" found — e.g. "+examples[l]+(extras2[l]?"  ("+extras2[l]+")":""));});
   else lines.push("- Nothing detected by the built-in patterns. Absence of findings is not proof of absence — unlabelled names, free-text addresses and formats from other countries need a human pass.");
   lines.push("- Total: "+kept.length+" value(s) masked, style: "+style+".");
   // De-dupe validator notes (same shape repeated in a log = one line).
   var seen={};notes.forEach(function(n){if(!seen[n]){seen[n]=1;lines.push("- Not masked: "+n);}});
   lines.push("","MASKED TEXT ("+style+"):","",""+out,"",
     "Consistent within this run: the same value always masks to the same replacement,",
     "so counts and joins in a shared sample still line up."+
     (style==="hash"?" Hash is unsalted SHA-256 — fine for joining, weak against guessing low-entropy values (phones, SSNs); salt it before sharing widely.":""),
     "The original text never left this tab — and neither did the masked copy; saving it is your call.");
   return lines.join("\n");
 }});
