/* Stackpile tool: data-mask (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("data-mask",{id:"data-mask",cat:"Data Engineering",name:"Data Masker (PII)",desc:"Mask emails, card numbers (contiguous, spaced or dashed, Luhn-checked) and long numbers in pasted text before sharing logs or samples — hashing is done locally, originals never leave the tab.",
 sample:"Contact asha@example.com, card 4111111111111111, order 1024 failed",
 extras:'<label class="f" for="dmStrategy">Strategy</label><select id="dmStrategy"><option value="generalize">Generalize — email domain, phone last-2, date to month, number bucket</option><option value="redact">Redact — [REDACTED:TYPE]</option><option value="hash">Hash — salted SHA-256 (joinable, not reversible by eye)</option><option value="tokenize">Tokenize — deterministic format-preserving fakes</option></select>'
   +'<label class="f" for="dmDialect">Also generate masking SQL</label><select id="dmDialect"><option value="none">No SQL — masked text only</option><option value="snowflake">Snowflake</option><option value="postgres">Postgres</option><option value="bigquery">BigQuery</option></select>'
   +'<label class="f" for="dmColumn">Column name (for SQL)</label><input id="dmColumn" type="text" value="email" autocomplete="off">'
   +'<label class="f" for="dmSalt">Salt (hash/tokenize; keep it secret, reuse it to join)</label><input id="dmSalt" type="text" value="" placeholder="optional but recommended" autocomplete="off">',
 run:function(inp){
   var text=String(inp==null?"":inp);
   if(!text.trim())throw new Error("Paste text, one value per line, or column = value lines to mask. Everything is local; originals never leave the tab.");
   function extra(id,def){var el=$(id);return el&&el.value!=null&&String(el.value)!==""?String(el.value):def;}
   var strategy=extra("dmStrategy","generalize"),dialect=extra("dmDialect","none"),
       column=extra("dmColumn","email").trim(),salt=extra("dmSalt","");
   if(["generalize","redact","hash","tokenize"].indexOf(strategy)<0)
     throw new Error("Strategy '"+strategy+"' unknown — use generalize, redact, hash or tokenize.");
   if(["none","snowflake","postgres","bigquery"].indexOf(dialect)<0)
     throw new Error("Dialect '"+dialect+"' unknown — use none, snowflake, postgres or bigquery.");
   if(dialect!=="none"&&!/^[A-Za-z_][A-Za-z0-9_]*(\.[A-Za-z_][A-Za-z0-9_]*)?$/.test(column))
     throw new Error("Column name '"+column+"' is not a plain identifier — use letters/digits/underscore (table.column is fine) so the generated SQL is safe to paste.");
   /* ---- validators + sync SHA-256 (run() is synchronous, so no crypto.subtle) ---- */
   function luhn(d){var s=0,a=false;for(var i=d.length-1;i>=0;i--){var n=+d[i];if(a){n*=2;if(n>9)n-=9;}s+=n;a=!a;}return d.length>=12&&s%10===0;}
   function luhnDigit(d){for(var c=0;c<10;c++)if(luhn(d+c))return String(c);return "0";}
   function ibanOk(s){var r=s.slice(4)+s.slice(0,4),digits="";for(var i=0;i<r.length;i++){var c=r[i];digits+=/[0-9]/.test(c)?c:String(c.charCodeAt(0)-55);}var rem=0;for(var j=0;j<digits.length;j+=7)rem=parseInt(String(rem)+digits.slice(j,j+7),10)%97;return rem===1;}
   var VD=[[0,1,2,3,4,5,6,7,8,9],[1,2,3,4,0,6,7,8,9,5],[2,3,4,0,1,7,8,9,5,6],[3,4,0,1,2,8,9,5,6,7],[4,0,1,2,3,9,5,6,7,8],[5,9,8,7,6,0,4,3,2,1],[6,5,9,8,7,1,0,4,3,2],[7,6,5,9,8,2,1,0,4,3],[8,7,6,5,9,3,2,1,0,4],[9,8,7,6,5,4,3,2,1,0]];
   var VP=[[0,1,2,3,4,5,6,7,8,9],[1,5,7,6,2,8,3,0,9,4],[5,8,0,3,7,9,6,1,4,2],[8,9,1,6,0,4,3,5,2,7],[9,4,5,3,1,2,6,8,7,0],[4,2,8,6,5,7,3,9,0,1],[2,7,9,3,8,0,6,4,1,5],[7,0,4,6,9,1,3,2,5,8]];
   var VINV=[0,4,3,2,1,5,6,7,8,9];
   function verhoeff(s){var c=0,r=s.split("").reverse();for(var i=0;i<r.length;i++)c=VD[c][VP[i%8][+r[i]]];return c===0;}
   function verhoeffDigit(base){var c=0,r=base.split("").reverse();for(var i=0;i<r.length;i++)c=VD[c][VP[(i+1)%8][+r[i]]];return String(VINV[c]);}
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
   function digest(kind,value){return sha((salt?salt+"\x00":"")+kind+"\x00"+value);}
   function hashDigits(kind,value,n){var h=digest(kind,value),out="";
     for(var i=0;out.length<n;i++)out+=String(parseInt(h.slice((i*2)%60,(i*2)%60+2),16)%10);
     return out.slice(0,n);}
   /* ---- per-type masking under each strategy ---- */
   function bucket(num){
     var a=Math.abs(num);if(a===0)return "0";
     var mag=Math.pow(10,Math.floor(Math.log10(a))),lo=Math.floor(a/mag)*mag;
     function fmt(x){return x>=1e6?(x/1e6)+"M":x>=1e3?(x/1e3)+"k":String(x);}
     return (num<0?"-":"")+fmt(lo)+"-"+fmt(lo+mag)+" bucket";
   }
   function maskValue(kind,value,display){
     var d=display||value;
     if(strategy==="redact")return "[REDACTED:"+kind+"]";
     if(strategy==="hash")return "["+kind+":sha256:"+digest(kind,value).slice(0,16)+"]";
     if(strategy==="tokenize"){
       var h=digest(kind,value);
       switch(kind){
         case "EMAIL":return "user_"+h.slice(0,8)+"@masked.invalid";
         case "CARD":var cd="9"+hashDigits(kind,value,14);return cd+luhnDigit(cd); // 9-series: no real IIN, still Luhn-valid shape
         case "AADHAAR":var ab="2"+hashDigits(kind,value,10);return ab+verhoeffDigit(ab);
         case "PAN":return "AAAAA"+hashDigits(kind,value,4)+"A";
         case "SSN":return "900-"+hashDigits(kind,value,2)+"-"+hashDigits(kind,value+"x",4); // 900 area = never issued
         case "PHONE":return "+000"+hashDigits(kind,value,9);
         case "IP":return "192.0.2."+(parseInt(h.slice(0,2),16)%254+1); // TEST-NET-1, documentation range
         case "IPV6":return "2001:db8:"+h.slice(0,4)+"::"+h.slice(4,8); // documentation prefix
         case "MAC":return "02:"+h.slice(0,2)+":"+h.slice(2,4)+":"+h.slice(4,6)+":"+h.slice(6,8)+":"+h.slice(8,10); // locally administered
         case "UUID":return h.slice(0,8)+"-"+h.slice(8,12)+"-4"+h.slice(13,16)+"-a"+h.slice(17,20)+"-"+h.slice(20,32);
         case "IBAN":return value.slice(0,2)+"00"+h.slice(0,12).toUpperCase();
         case "DATE":case "DOB":return (value.match(/\d{4}/)||["0000"])[0]+"-01-01";
         case "NAME":return "Person "+h.slice(0,6).toUpperCase();
         default:return "["+kind+"_TOK:"+h.slice(0,12)+"]";
       }
     }
     /* generalize */
     switch(kind){
       case "EMAIL":return "*@"+d.split("@")[1].toLowerCase();
       case "PHONE":return "+…"+value.replace(/\D/g,"").slice(-2);
       case "CARD":return "card…"+value.slice(-4);
       case "AADHAAR":return "Aadhaar…"+value.slice(-2);
       case "PAN":return value.slice(0,3)+"…"+value.slice(-1);
       case "SSN":return "SSN…"+value.slice(-2);
       case "IBAN":return value.slice(0,2)+"…"+value.slice(-2);
       case "IP":var o=d.split(".");return o[0]+"."+o[1]+".0.0/16";
       case "IPV6":return "IPv6 /48…";
       case "MAC":return "MAC…"+value.slice(-2);
       case "UUID":return "UUID…"+value.slice(-4);
       case "GEO":var p=value.split(",");return parseFloat(p[0]).toFixed(1)+", "+parseFloat(p[1]).toFixed(1)+" (~11km cell)";
       case "DATE":var m=d.match(/(\d{4})-(\d{2})/);return m?m[1]+"-"+m[2]+" (month)":d.replace(/\d{1,2}([/-])\d{1,2}([/-])(\d{4})/,"$3 (year)");
       case "DOB":return (d.match(/\d{4}/)||[""])[0]+" (year only)";
       case "NUMBER":return bucket(parseFloat(value));
       case "NAME":return d.split(" ").map(function(w){return w.charAt(0)+".";}).join(" ");
       default:return "["+kind+"]";
     }
   }
   /* ---- detection on original spans (same validators as pii-scan-mask) ---- */
   function detect(src){
     var hits=[];
     function add(kind,start,end,value,display){hits.push({kind:kind,start:start,end:end,value:value,display:display||src.slice(start,end)});}
     function scan(re,fn){var m;re.lastIndex=0;while((m=re.exec(src))!==null){fn(m);if(m.index===re.lastIndex)re.lastIndex++;}}
     scan(/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g,function(m){
       var ok=false;try{var h=m[0].split(".")[0].replace(/-/g,"+").replace(/_/g,"/");
         while(h.length%4)h+="=";ok=/"alg"\s*:/.test(atob(h));}catch(e){}
       if(ok)add("JWT",m.index,m.index+m[0].length,m[0]);});
     scan(/\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g,function(m){add("AWS_KEY",m.index,m.index+m[0].length,m[0]);});
     scan(/\b[a-z][a-z0-9+.-]*:\/\/([^\s\/:@]+):([^\s\/@]+)@/gi,function(m){
      var cred=m[1]+":"+m[2],cs=m.index+m[0].indexOf(cred);
      add("URL_CRED",cs,cs+cred.length,cred.toLowerCase(),cred);});
    scan(/\b(password|passwd|pwd|api[_-]?key|secret|access[_-]?token|auth[_-]?token|private[_-]?key)\s*[:=]\s*"?([^\s"',;]{4,})/gi,function(m){
      var vs=m.index+m[0].indexOf(m[2]);add("SECRET",vs,vs+m[2].length,m[2],m[2]);});
    scan(/\bbearer\s+([A-Za-z0-9._~+\/-]{16,}={0,2})/gi,function(m){
      var vs=m.index+m[0].indexOf(m[1]);add("SECRET",vs,vs+m[1].length,m[1],m[1]);});
    scan(/\b[A-Za-z0-9][A-Za-z0-9._-]{1,}@(?:ok[a-z]+|paytm|ybl|upi|apl|ibl|axl|freecharge|airtel|jio|kotak|hdfcbank|icici|sbi|axisbank)\b/gi,function(m){
      add("UPI",m.index,m.index+m[0].length,m[0].toLowerCase(),m[0]);});
    scan(/\bpassport\s*(?:no\.?|number|#)?\s*[:=]?\s*([A-Z]\d{7}|[A-Z]{2}\d{6,7})\b/gi,function(m){
      var vs=m.index+m[0].indexOf(m[1]);add("PASSPORT",vs,vs+m[1].length,m[1].toUpperCase(),m[1]);});
    scan(/[A-Za-z0-9](?:[A-Za-z0-9._%+-]*[A-Za-z0-9])?@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)*\.[A-Za-z]{2,24}\b/g,function(m){
       add("EMAIL",m.index,m.index+m[0].length,m[0].toLowerCase(),m[0]);});
     scan(/\b[A-Z]{2}\d{2}(?:[ ]?[A-Z0-9]{4}){2,7}(?:[ ]?[A-Z0-9]{1,3})?\b/g,function(m){
       var clean=m[0].replace(/ /g,"");
       if(clean.length>=15&&clean.length<=34&&ibanOk(clean))add("IBAN",m.index,m.index+m[0].length,clean,m[0]);});
     scan(/\b[A-Z]{3}[PCHFATBLJG][A-Z]\d{4}[A-Z]\b/g,function(m){add("PAN",m.index,m.index+m[0].length,m[0]);});
     scan(/\b[2-9]\d{3}[ -]\d{4}[ -]\d{4}\b|\b[2-9]\d{11}\b/g,function(m){
       var d=m[0].replace(/\D/g,"");if(verhoeff(d))add("AADHAAR",m.index,m.index+m[0].length,d,m[0]);});
     scan(/\b\d{4}[ -]\d{4}[ -]\d{4}[ -]\d{1,4}\b|\b\d{4}[ -]\d{6}[ -]\d{5}\b|\b\d{4}[ -]\d{6}[ -]\d{4}\b|\b\d{13,19}\b/g,function(m){
       var d=m[0].replace(/\D/g,"");
       if(d.length<13||d.length>19||!luhn(d))return;
       if(/^(4|5[1-5]|2[2-7]|3[47]|6|35|3(0[0-5]|[68]))/.test(d))add("CARD",m.index,m.index+m[0].length,d,m[0]);
       else if(d.length===15)add("IMEI",m.index,m.index+m[0].length,d,m[0]);});
     scan(/\b(\d{3})-(\d{2})-(\d{4})\b/g,function(m){
       if(+m[1]>0&&+m[1]!==666&&+m[1]<900&&+m[2]>0&&+m[3]>0)add("SSN",m.index,m.index+m[0].length,m[0]);});
     scan(/\b[0-9A-Fa-f]{2}(?:[:-][0-9A-Fa-f]{2}){5}\b/g,function(m){add("MAC",m.index,m.index+m[0].length,m[0].toUpperCase(),m[0]);});
     scan(/\b[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}\b/g,function(m){
       add("UUID",m.index,m.index+m[0].length,m[0].toLowerCase(),m[0]);});
     scan(/\b(?:[0-9A-Fa-f]{1,4}:){7}[0-9A-Fa-f]{1,4}\b|\b(?:[0-9A-Fa-f]{1,4}:){1,7}:[0-9A-Fa-f]{1,4}\b|\b[0-9A-Fa-f]{1,4}::[0-9A-Fa-f]{1,4}\b/g,function(m){
       add("IPV6",m.index,m.index+m[0].length,m[0].toLowerCase(),m[0]);});
     scan(/\b(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\b/g,function(m){
       var oct=[m[1],m[2],m[3],m[4]];
       if(oct.some(function(o){return +o>255||(o.length>1&&o.charAt(0)==="0");}))return;
       var before=src.slice(Math.max(0,m.index-24),m.index).toLowerCase();
       if(oct.every(function(o){return +o<10;})&&!/\b(ip|ipv4|from|host|addr|address|client|remote)\b/.test(before))return;
       add("IP",m.index,m.index+m[0].length,m[0]);});
     scan(/(-?\d{1,2}\.\d{4,})\s*,\s*(-?\d{1,3}\.\d{4,})/g,function(m){
       if(Math.abs(+m[1])<=90&&Math.abs(+m[2])<=180)add("GEO",m.index,m.index+m[0].length,m[1]+","+m[2],m[0]);});
     scan(/\b(?:date of birth|dob|born(?: on)?|birth ?date)\s*[:=]?\s*(\d{4}-\d{2}-\d{2}|\d{1,2}[/-]\d{1,2}[/-]\d{4})/gi,function(m){
       var ds=m.index+m[0].indexOf(m[1]);add("DOB",ds,ds+m[1].length,m[1]);});
     scan(/\+\d{1,3}(?:[ -]\d{2,5}){2,4}\b|\+\d{10,15}\b/g,function(m){
       var d=m[0].replace(/\D/g,"");
       if(d.length>=8&&d.length<=15&&d.charAt(0)!=="0")add("PHONE",m.index,m.index+m[0].length,"+"+d,m[0]);});
     scan(/\(\d{3}\)\s?[2-9]\d{2}-\d{4}\b|\b[2-9]\d{2}-[2-9]\d{2}-\d{4}\b/g,function(m){
       add("PHONE",m.index,m.index+m[0].length,m[0].replace(/\D/g,""),m[0]);});
     scan(/\b[6-9]\d{9}\b/g,function(m){add("PHONE",m.index,m.index+m[0].length,m[0]);});
    scan(/\b0[6-9]\d{9}\b/g,function(m){add("PHONE",m.index,m.index+m[0].length,m[0].slice(1),m[0]);});
    scan(/\b0\d{2,4}[- ](?:\d{6,8}|\d{3,4}[- ]\d{4})\b/g,function(m){var d=m[0].replace(/\D/g,"");
      if(d.length>=10&&d.length<=12)add("PHONE",m.index,m.index+m[0].length,d,m[0]);});
     hits.sort(function(a,b){return a.start-b.start||(b.end-b.start)-(a.end-a.start);});
     var kept=[],lastEnd=-1;
     hits.forEach(function(h){if(h.start>=lastEnd){kept.push(h);lastEnd=h.end;}});
     return kept;
   }
   function maskText(src){
     var hits=detect(src),out="",pos=0;
     hits.forEach(function(h){out+=src.slice(pos,h.start)+maskValue(h.kind,h.value,h.display);pos=h.end;});
     return {text:out+src.slice(pos),count:hits.length,
       kinds:hits.reduce(function(a,h){a[h.kind]=(a[h.kind]||0)+1;return a;},{})};
   }
   /* ---- line modes: "column = value" uses column semantics for dates/numbers/
      names the free-text detector deliberately leaves alone; a lone value line
      is masked as a value; anything else is free text. ---- */
   var totalKinds={},total=0;
   function note(kinds){Object.keys(kinds).forEach(function(k){totalKinds[k]=(totalKinds[k]||0)+kinds[k];total+=kinds[k];});}
   function maskWholeValue(col,value){
     var v=value.trim();
     if(/^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2})?)?$/.test(v)||/^\d{1,2}[/-]\d{1,2}[/-]\d{4}$/.test(v)){
       var kind=/dob|birth/i.test(col||"")?"DOB":"DATE";note({});totalKinds[kind]=(totalKinds[kind]||0)+1;total++;
       return maskValue(kind,v,v);
     }
     if(/^-?\d+(\.\d+)?$/.test(v)&&strategy==="generalize"&&!/id|code|ref/i.test(col||"")){
       totalKinds.NUMBER=(totalKinds.NUMBER||0)+1;total++;return maskValue("NUMBER",v,v);
     }
     var r=maskText(v);
     if(r.count){note(r.kinds);return r.text;}
     if(col&&/name/i.test(col)&&!/file|host|table|product|company|domain/i.test(col)&&/^[A-Za-z][A-Za-z .'-]+$/.test(v)){
       totalKinds.NAME=(totalKinds.NAME||0)+1;total++;return maskValue("NAME",v.toLowerCase(),v);
     }
     if(strategy==="hash"||strategy==="tokenize"||strategy==="redact"){
       // A declared value under an explicit strategy is masked even if no
       // detector recognises its shape — that is the point of the column mode.
       totalKinds.VALUE=(totalKinds.VALUE||0)+1;total++;return maskValue("VALUE",v,v);
     }
     return v;
   }
   var outLines=text.split("\n").map(function(line){
     var m=line.match(/^(\s*[A-Za-z][A-Za-z0-9_ ]*?)\s*=\s*(.+)$/);
     if(m)return m[1]+" = "+maskWholeValue(m[1].trim(),m[2]);
     if(line.trim()&&!/ /.test(line.trim()))return maskWholeValue("",line.trim());
     var r=maskText(line);note(r.kinds);return r.text;
   });
   var lines=[outLines.join("\n"),"",
     "-- "+total+" value(s) masked locally, strategy: "+strategy+
     (Object.keys(totalKinds).length?" ("+Object.keys(totalKinds).sort().map(function(k){return k+" "+totalKinds[k];}).join(", ")+")":"")+
     ". Originals never left the tab."];
   if((strategy==="hash"||strategy==="tokenize")&&!salt)
     lines.push("-- WARNING: no salt set. Unsalted SHA-256 of low-entropy values (phone, SSN, DOB) can be reversed by dictionary attack — set a secret salt and reuse it wherever joins must match.");
   if(strategy==="tokenize")
     lines.push("-- Tokens are deterministic fakes in safe ranges (card 9-series, SSN 900-area, IP TEST-NET-1) — format-valid for downstream parsers, not real identifiers. Same value + same salt = same token.");
   /* ---- masking SQL ---- */
   if(dialect!=="none"){
     var c=column,saltLit=salt?"'"+salt.replace(/'/g,"''")+"' || ':' || ":"";
     var expr={
       snowflake:{
         generalize:"CASE WHEN "+c+" LIKE '%@%' THEN '*@' || SPLIT_PART("+c+", '@', 2) ELSE '***' END",
         redact:"'***REDACTED***'",
         hash:"SHA2("+saltLit+"LOWER(TRIM("+c+")), 256)",
         tokenize:"'TOK_' || LEFT(SHA2("+saltLit+"LOWER(TRIM("+c+")), 256), 16)"},
       postgres:{
         generalize:"CASE WHEN "+c+" LIKE '%@%' THEN '*@' || split_part("+c+", '@', 2) ELSE '***' END",
         redact:"'***REDACTED***'",
         hash:"encode(digest("+saltLit+"lower(trim("+c+")), 'sha256'), 'hex')  -- needs pgcrypto",
         tokenize:"'TOK_' || left(encode(digest("+saltLit+"lower(trim("+c+")), 'sha256'), 'hex'), 16)  -- needs pgcrypto"},
       bigquery:{
         generalize:"CASE WHEN "+c+" LIKE '%@%' THEN CONCAT('*@', SPLIT("+c+", '@')[OFFSET(1)]) ELSE '***' END",
         redact:"'***REDACTED***'",
         hash:"TO_HEX(SHA256("+saltLit+"LOWER(TRIM("+c+"))))",
         tokenize:"CONCAT('TOK_', SUBSTR(TO_HEX(SHA256("+saltLit+"LOWER(TRIM("+c+")))), 1, 16))"}
     }[dialect][strategy];
     lines.push("","-- Masking SQL ("+dialect+", "+strategy+", column "+c+"):");
     if(dialect==="snowflake"){
       lines.push("CREATE OR REPLACE MASKING POLICY mask_"+c.split(".").pop()+" AS (val STRING) RETURNS STRING ->",
         "  CASE WHEN CURRENT_ROLE() IN ('PII_ADMIN') THEN val ELSE "+expr.replace(new RegExp("\\b"+c.replace(".","\\.")+"\\b","g"),"val")+" END;",
         "-- then: ALTER TABLE <table> MODIFY COLUMN "+c+" SET MASKING POLICY mask_"+c.split(".").pop()+";",
         "-- or inline in a view: SELECT "+expr+" AS "+c+" FROM <table>;");
     }else if(dialect==="postgres"){
       lines.push("SELECT "+expr+" AS "+c+" FROM <table>;",
         "-- For enforcement use a view + column privileges (REVOKE SELECT on the base column);",
         "-- Postgres has no native dynamic masking policy. Dates: date_trunc('month', "+c+"); numbers: width_bucket(...).");
     }else{
       lines.push("SELECT "+expr+" AS "+c+" FROM <project>.<dataset>.<table>;",
         "-- For enforcement use BigQuery column-level security / data masking policies on policy tags;",
         "-- dates: DATE_TRUNC("+c+", MONTH); numbers: bucket with FLOOR to a round magnitude.");
     }
     if(strategy==="generalize")lines.push("-- generalize expression above is email-shaped; for phone use RIGHT("+c+", 2), for dates truncate to month/year, for numbers bucket — see notes.");
     if((strategy==="hash"||strategy==="tokenize")&&!salt)lines.push("-- WARNING: SQL above is unsalted. Add a secret salt literal (or a secret-managed value) before production use.");
   }
   return lines.join("\n");
 }});
