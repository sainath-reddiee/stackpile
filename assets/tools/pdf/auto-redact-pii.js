/* Stackpile tool: auto-redact-pii (PDF). Loaded on demand by assets/js/tool-lazy.js.
   Finds personal-data patterns in a PDF's text layer (PDF.js, on this device),
   lets the person review every find with a checkbox and a page preview, then
   redacts the ticked ones for real: any page that contains a ticked item is
   rebuilt as a 200 DPI picture with black boxes burned in (the same approach
   as pdf-secure-redact), so the redacted text is not in the output file at
   all — not covered, removed. Pages with nothing ticked are copied unchanged
   (annotations stripped), so their text stays selectable. The honest cost:
   on a rebuilt page ALL text is gone (nothing selectable/searchable) and the
   file usually gets bigger. Pattern matching only: names, addresses and
   context-only personal data are NOT found. Nothing is uploaded or stored. */
"use strict";
__lazyFill("auto-redact-pii",{id:"auto-redact-pii",cat:"PDF",name:"Auto-Redact Personal Data (PII)",
 desc:"Scan a PDF for personal data — emails, phone numbers, Aadhaar (Verhoeff-checked), PAN, Luhn-checked cards, IFSC, UPI ids, IBANs (mod-97 checked), US SSNs, dates of birth, passport-like numbers, IP addresses, links carrying tokens and your own custom pattern — review every find with a privacy score plus metadata and hidden-content sections, then redact the ticked ones for real: pages with redactions are rebuilt as pictures with black boxes burned in, so the text is removed from the file, not just covered (those pages lose all selectable text; untouched pages are copied as-is). Patterns miss names, addresses and context-only details, so always review the result yourself. Scanned PDFs have no text layer to scan — run OCR first. Everything runs in this tab; nothing is uploaded.",
 noInput:true,widget:"autoredactpii",
 extras:
  '<style>'
 +'#wPiiRoot{box-sizing:border-box;max-width:100%}'
 +'#wPiiRoot *{box-sizing:border-box}'
 +'#wPiiRoot .pii-note{background:var(--panel-2);color:var(--ink);border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin:10px 0;font-size:.92rem}'
 +'#wPiiRoot .pii-warn{background:var(--panel);color:var(--ink);border:2px solid var(--accent);border-radius:12px;padding:10px 12px;margin:10px 0;font-size:.92rem}'
 +'#wPiiRoot .pii-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:10px 0}'
 +'#wPiiRoot .pii-group{border:1px solid var(--line);border-radius:12px;padding:8px 12px;margin:10px 0;background:var(--panel);color:var(--ink)}'
 +'#wPiiRoot .pii-group h4{margin:4px 0 8px;font-size:1rem;display:flex;flex-wrap:wrap;gap:8px;align-items:center}'
 +'#wPiiRoot .pii-count{background:var(--panel-2);color:var(--ink);border:1px solid var(--line);border-radius:999px;padding:1px 10px;font-size:.82rem;font-weight:700}'
 +'#wPiiRoot .pii-item{display:flex;gap:8px;align-items:flex-start;padding:6px 0;border-top:1px solid var(--line);min-width:0}'
 +'#wPiiRoot .pii-item input{flex:0 0 auto;width:20px;height:20px;margin-top:2px}'
 +'#wPiiRoot .pii-val{flex:1 1 auto;min-width:0;word-break:break-all;font-weight:600}'
 +'#wPiiRoot .pii-page{flex:0 0 auto;color:var(--ink-2);font-size:.85rem}'
 +'#wPiiRoot .pii-prevwrap{position:relative;max-width:100%;margin:10px auto;border:1px solid var(--line);border-radius:8px;overflow:hidden;background:#fff}'
 +'#wPiiRoot .pii-prevwrap canvas{display:block;width:100%;height:auto}'
 +'#wPiiRoot .pii-hl{position:absolute;border:2px solid var(--accent);background:rgba(242,81,124,.28);border-radius:2px;pointer-events:none}'
 +'#wPiiRoot .pii-hl.off{border-color:var(--ink-2);background:transparent;border-style:dashed}'
 +'#wPiiRoot a.pii-dl{display:inline-block;text-decoration:none}'
 +'</style>'
 +'<div id="wPiiRoot">'
 +'<p class="msg" style="margin-top:0">Your PDF never leaves this device. The scan, the review and the redaction all happen in this tab.</p>'
 +'<div class="pii-row">'
 +'<label class="act" for="wPiiFile" id="wPiiFileLbl" style="cursor:pointer;display:inline-flex;align-items:center;min-height:48px">Choose a PDF to scan</label>'
 +'<input type="file" id="wPiiFile" accept="application/pdf,.pdf" hidden>'
 +'<span id="wPiiFileName" style="min-width:0;word-break:break-all"></span>'
 +'</div>'
 +'<p class="msg" id="wPiiMsg" role="status" aria-live="polite">Choose a PDF and it will be scanned here for emails, phone numbers, Aadhaar, PAN, cards, IFSC, UPI ids, IBANs, US SSNs, dates of birth, passport-like numbers, IP addresses and token-carrying links. Add a custom pattern below if you have one, or paste text instead of a PDF.</p>'
 +'<div id="wPiiNoText" class="pii-warn" hidden><strong>This PDF has no readable text layer</strong> — it is probably a scan or photos of pages, so there is nothing for pattern matching to read. Run it through <a href="/tool/ocr-search-pdf" data-goto-tool="ocr-search-pdf">OCR → Searchable PDF</a> first, then bring the OCR copy back here. Nothing was changed.</div>'
 +'<div class="pii-row"><label for="wPiiCustom" style="font-weight:600">Custom pattern (optional)</label>'
 +'<input type="text" id="wPiiCustom" placeholder="e.g. EMP-\\d{5} for employee IDs" style="flex:1;min-width:180px" autocomplete="off" spellcheck="false"></div>'
 +'<div class="pii-group"><h4>Or redact pasted text</h4>'
 +'<label for="wPiiText">Paste text — the same patterns (plus your custom one) are found, reviewed and masked here, no PDF needed.</label>'
 +'<textarea id="wPiiText" rows="4" style="width:100%;box-sizing:border-box" placeholder="Paste text to scan"></textarea>'
 +'<div class="pii-row"><button type="button" class="act2" id="wPiiTextGo">Find personal data in text</button><span id="wPiiTextMsg" role="status" aria-live="polite"></span></div>'
 +'<div id="wPiiTextReview"></div></div>'
 +'<div id="wPiiReview" hidden>'
 +'<div class="pii-row">'
 +'<button type="button" class="act2" id="wPiiAll">Tick all</button>'
 +'<button type="button" class="act2" id="wPiiNone">Untick all</button>'
 +'<span id="wPiiSelCount" role="status" aria-live="polite"></span>'
 +'</div>'
 +'<div id="wPiiSections"></div>'
 +'<div id="wPiiGroups"></div>'
 +'<div class="pii-row" id="wPiiPrevNav">'
 +'<button type="button" class="act2" id="wPiiPrevPage">← Page</button>'
 +'<span id="wPiiPrevLabel" role="status" aria-live="polite"></span>'
 +'<button type="button" class="act2" id="wPiiNextPage">Page →</button>'
 +'</div>'
 +'<div class="pii-prevwrap" id="wPiiPrevWrap" hidden><canvas id="wPiiPrevCanvas" aria-label="Preview of the current page with found items highlighted"></canvas><div id="wPiiPrevHl"></div></div>'
 +'<p class="msg">Pink highlights are ticked and will be blacked out. Dashed outlines are unticked and will stay visible.</p>'
 +'<div class="pii-row">'
 +'<button type="button" class="act" id="wPiiGo" style="min-height:48px">Redact ticked items &amp; download</button>'
 +'<span id="wPiiDl"></span>'
 +'</div>'
 +'</div>'
 +'<div class="pii-note"><strong>What this cannot see:</strong> pattern matching finds things that <em>look like</em> the listed formats. It does not find names, postal addresses, account numbers with no known format, or anything said in words (“call me on the usual number”). A date is only flagged when labelled as a date of birth. Document metadata is scanned and named in its own section, with a privacy score and a hidden-content section (attachments, scripts, layers, annotations, form fields, XMP); images are not scanned. Always read the redacted copy yourself before sharing it. Pages with redactions are rebuilt as pictures, so all text on those pages stops being selectable; untouched pages are copied unchanged.</div>'
 +'</div>',
 run:function(){return "Use the panel above: choose a PDF, review the personal data found (untick anything that should stay), check the page preview, then press “Redact ticked items & download”. Pages with redactions are rebuilt as pictures with the boxes burned in, so the redacted text is removed from the file, not covered. Pattern matching misses names and addresses — always review the copy yourself. Nothing is uploaded.";}});

/* ================= detection engine (pure, testable) ================= */
(function(){
"use strict";
var TYPES={
 email:{label:"Email addresses"},
 phone:{label:"Phone numbers"},
 aadhaar:{label:"Aadhaar numbers (Verhoeff-checked)"},
 pan:{label:"PAN numbers"},
 gstin:{label:"GSTINs (checksum-checked)"},
 card:{label:"Card numbers (Luhn-checked)"},
 ifsc:{label:"IFSC codes"},
 upi:{label:"UPI ids"},
 dob:{label:"Dates of birth (labelled)"},
 passport:{label:"Passport-like numbers"},
 ip:{label:"IP addresses"},
 urltoken:{label:"Links carrying tokens"},
 iban:{label:"IBANs (mod-97 checked)"},
 ssn:{label:"US Social Security numbers"},
 custom:{label:"Custom pattern"}
};
var ORDER=["gstin","aadhaar","pan","card","iban","ssn","ifsc","passport","email","upi","urltoken","phone","dob","ip","custom"];

/* Verhoeff checksum (Aadhaar's check digit). Standard d/p tables. */
var VD=[[0,1,2,3,4,5,6,7,8,9],[1,2,3,4,0,6,7,8,9,5],[2,3,4,0,1,7,8,9,5,6],
 [3,4,0,1,2,8,9,5,6,7],[4,0,1,2,3,9,5,6,7,8],[5,9,8,7,6,0,4,3,2,1],
 [6,5,9,8,7,1,0,4,3,2],[7,6,5,9,8,2,1,0,4,3],[8,7,6,5,9,3,2,1,0,4],
 [9,8,7,6,5,4,3,2,1,0]];
var VP=[[0,1,2,3,4,5,6,7,8,9],[1,5,7,6,2,8,3,0,9,4],[5,8,0,3,7,9,6,1,4,2],
 [8,9,1,6,0,4,3,5,2,7],[9,4,5,3,1,2,6,8,7,0],[4,2,8,6,5,7,3,9,0,1],
 [2,7,9,3,8,0,6,4,1,5],[7,0,4,6,9,1,3,2,5,8]];
function verhoeff(digits){
 var c=0,n=digits.length;
 for(var i=0;i<n;i++){var d=digits.charCodeAt(n-1-i)-48;if(d<0||d>9)return false;c=VD[c][VP[i%8][d]];}
 return c===0;
}
function luhn(digits){
 var sum=0,alt=false;
 for(var i=digits.length-1;i>=0;i--){var d=digits.charCodeAt(i)-48;if(d<0||d>9)return false;
  if(alt){d*=2;if(d>9)d-=9;}sum+=d;alt=!alt;}
 return digits.length>=13&&sum%10===0;
}
function digitsOf(s){return s.replace(/\D/g,"");}
function ibanOk(v){
 var t=v.replace(/[\s\-]/g,"").toUpperCase();
 if(!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(t))return false;
 var r=t.slice(4)+t.slice(0,4),rem=0;
 for(var i=0;i<r.length;i++){var ch=r[i],num=(ch>="A"&&ch<="Z")?String(ch.charCodeAt(0)-55):ch;
  for(var j=0;j<num.length;j++)rem=(rem*10+(+num[j]))%97;}
 return rem===1;
}
function ssnOk(v){var q=v.split("-"),a=+q[0],g=+q[1],n=+q[2];
 return a>=1&&a!==666&&a<900&&g>=1&&n>=1;}
function gstinOk(v){
 var g=String(v||"").toUpperCase();
 if(!/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(g))return false;
 var chars="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ",sum=0;
 for(var i=0;i<14;i++){var prod=chars.indexOf(g[i])*(i%2?2:1);sum+=Math.floor(prod/36)+(prod%36);}
 return chars[(36-(sum%36))%36]===g[14];
}

/* Each finder pushes {type,start,end,value} for one line of text.
   Overlaps are resolved afterwards: earlier in ORDER wins, then longer. */
function findAll(text,customRe){
 var out=[];
 function add(type,start,end){if(end>start)out.push({type:type,start:start,end:end,value:text.slice(start,end)});}
 function scan(re,fn){var m;re.lastIndex=0;while((m=re.exec(text))!==null){fn(m);if(m[0].length===0)re.lastIndex++;}}

 /* Links carrying a token/secret (plain links are left alone). */
 scan(/https?:\/\/[^\s<>"'()\[\]]+/gi,function(m){
  var url=m[0].replace(/[.,;:!?]+$/,""),q=url.split("?")[1]||"";
  var tokenish=/(^|[?&#])(token|access_token|auth|key|api_key|secret|password|passwd|signature|sig|session|otp|code)=/i.test(url)
   ||/[?&#][^=&#]{1,30}=[A-Za-z0-9_\-]{24,}/.test(url);
  if(tokenish)add("urltoken",m.index,m.index+url.length);
 });
 /* Email (domain must contain a dot, which is what separates it from UPI). */
 scan(/[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}/g,function(m){
  add("email",m.index,m.index+m[0].length);
 });
 /* UPI id: handle@bank with no dot in the bank part. */
 scan(/(?<![A-Za-z0-9._%+\-])[A-Za-z0-9._\-]{2,}@[A-Za-z][A-Za-z0-9]{1,30}(?![A-Za-z0-9.\-])/g,function(m){
  add("upi",m.index,m.index+m[0].length);
 });
 /* Card: 13-19 digits in groups, Luhn must pass, not all the same digit. */
 scan(/(?<!\d)(?:\d[ .\-]?){12,18}\d(?!\d)/g,function(m){
  var d=digitsOf(m[0]);
  if(d.length>=13&&d.length<=19&&!/^(\d)\1+$/.test(d)&&luhn(d))add("card",m.index,m.index+m[0].length);
 });
 /* Aadhaar: 12 digits (4-4-4 or plain), first digit 2-9, Verhoeff must pass.
    A random 12-digit number that fails the checksum is NOT flagged. */
 scan(/(?<!\d)[2-9]\d{3}[ .\-]?\d{4}[ .\-]?\d{4}(?!\d)/g,function(m){
  var d=digitsOf(m[0]);
  if(d.length===12&&verhoeff(d))add("aadhaar",m.index,m.index+m[0].length);
 });
 /* GSTIN: state + PAN + entity + Z + check char; checksum must pass,
    so a mistyped or invented GSTIN-shaped string is not flagged. */
 scan(/(?<![A-Za-z0-9])\d{2}[A-Za-z]{5}\d{4}[A-Za-z][1-9A-Za-z][Zz][0-9A-Za-z](?![A-Za-z0-9])/g,function(m){
  if(gstinOk(m[0]))add("gstin",m.index,m.index+m[0].length);
 });
 /* PAN: ABCDE1234F, 4th letter is the holder type. Case-insensitive:
    lowercase PANs in typed text are the same identifier. */
 scan(/(?<![A-Za-z0-9])[A-Za-z]{3}[PCHFATBLJGpchfatbljg][A-Za-z][0-9]{4}[A-Za-z](?![A-Za-z0-9])/g,function(m){
  add("pan",m.index,m.index+m[0].length);
 });
 /* IFSC: 4 bank letters, 0, 6 branch characters. */
 scan(/(?<![A-Z0-9])[A-Z]{4}0[A-Z0-9]{6}(?![A-Z0-9])/g,function(m){
  add("ifsc",m.index,m.index+m[0].length);
 });
 /* Passport-like (Indian format: 1 letter + 7 digits). Other ID numbers can
    look the same, hence "-like" — the review step decides. */
 scan(/(?<![A-Z0-9])[A-Z][0-9]{7}(?![0-9A-Z])/g,function(m){
  add("passport",m.index,m.index+m[0].length);
 });
 /* Phone: Indian mobile (+91/91/0 optional), Indian landline, and
    international +CC numbers. Digit-count checked. */
 scan(/(?<!\d)(?:\+91[\s\-]?|91[\s\-]|0)?[6-9]\d{4}[\s\-]?\d{5}(?!\d)/g,function(m){
  add("phone",m.index,m.index+m[0].length);
 });
 scan(/(?<!\d)0\d{2,4}[\- ]\d{6,8}(?!\d)/g,function(m){
  add("phone",m.index,m.index+m[0].length);
 });
 scan(/(?<!\d)\+\d{1,3}[\s\-]\(?\d{2,4}\)?[\s\-]\d{3,4}[\s\-]\d{3,4}(?!\d)/g,function(m){
  var d=digitsOf(m[0]);if(d.length>=8&&d.length<=15)add("phone",m.index,m.index+m[0].length);
 });
 /* Date of birth: only when labelled, so ordinary dates are not flagged.
    Only the date itself is marked for redaction, not the label. */
 scan(/(?:date\s+of\s+birth|d\.?\s?o\.?\s?b\.?|born(?:\s+on)?)\s*[:\-]?\s*(\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}|\d{1,2}(?:st|nd|rd|th)?\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{4}|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2}(?:st|nd|rd|th)?,?\s+\d{4})/gi,function(m){
  var date=m[1],start=m.index+m[0].length-date.length;
  var nums=date.match(/\d+/g)||[];
  var plausible=true;
  if(/^\d{1,2}[\/\-.]\d{1,2}[\/\-.]/.test(date)){
   var a=+nums[0],b=+nums[1];
   plausible=(a>=1&&a<=31&&b>=1&&b<=12)||(a>=1&&a<=12&&b>=1&&b<=31);
  }
  if(plausible)add("dob",start,start+date.length);
 });
 /* IP addresses: IPv4 with each octet 0-255; IPv6 with a hex letter or ::
    (so clock times like 12:30:45 are not flagged). */
 scan(/(?<!\d)(?:\d{1,3}\.){3}\d{1,3}(?!\d)/g,function(m){
  var ok=m[0].split(".").every(function(o){return +o<=255&&!(o.length>1&&o[0]==="0");});
  if(ok)add("ip",m.index,m.index+m[0].length);
 });
 scan(/(?<![0-9A-Za-z:])(?:[0-9A-Fa-f]{0,4}:){2,7}[0-9A-Fa-f]{1,4}(?![0-9A-Za-z:])/g,function(m){
  if(/[A-Fa-f]/.test(m[0])||m[0].indexOf("::")>=0)add("ip",m.index,m.index+m[0].length);
 });

 /* IBAN: country + check digits + BBAN, mod-97 must pass. */
 scan(/(?<![A-Z0-9])[A-Z]{2}\d{2}(?:\s?[A-Z0-9]{4}){2,7}(?:\s?[A-Z0-9]{1,3})?(?![A-Z0-9])/g,function(m){
  if(ibanOk(m[0]))add("iban",m.index,m.index+m[0].length);
 });
 /* US SSN: area/group/serial ranges must be plausible. */
 scan(/(?<!\d)\d{3}-\d{2}-\d{4}(?!\d)/g,function(m){
  if(ssnOk(m[0]))add("ssn",m.index,m.index+m[0].length);
 });
 /* Caller's own pattern (validated by the UI before it gets here). */
 if(customRe)scan(new RegExp(customRe.source,"g"),function(m){
  add("custom",m.index,m.index+m[0].length);
 });

 /* Resolve overlaps: priority order first, then longest, then earliest. */
 out.sort(function(a,b){
  var pa=ORDER.indexOf(a.type),pb=ORDER.indexOf(b.type);
  if(pa!==pb)return pa-pb;
  if((b.end-b.start)!==(a.end-a.start))return (b.end-b.start)-(a.end-a.start);
  return a.start-b.start;
 });
 var kept=[];
 out.forEach(function(c){
  var clash=kept.some(function(k){return c.start<k.end&&k.start<c.end;});
  if(!clash)kept.push(c);
 });
 kept.sort(function(a,b){return a.start-b.start;});
 return kept;
}
/* Privacy score 0-100 (100 = nothing found): weighted by severity,
   so one Aadhaar/card hurts more than one IP address. A guide for
   triage, not a guarantee — patterns miss names and addresses. */
var SEVERITY={aadhaar:25,card:25,ssn:25,pan:20,gstin:12,iban:20,passport:20,ifsc:12,
 email:8,upi:8,phone:8,dob:8,urltoken:10,ip:3,custom:10};
function privacyScore(items,metaHitCount,hiddenCount){
 var score=100,seen={};
 (items||[]).forEach(function(it){
  var w=SEVERITY[it.type]||8;
  seen[it.type]=(seen[it.type]||0)+1;
  score-=w/(1+(seen[it.type]-1)*0.7); /* repeats hurt less */
 });
 score-=Math.min(30,(metaHitCount||0)*10);
 score-=Math.min(20,(hiddenCount||0)*7);
 return Math.max(0,Math.round(score));
}
/* Hidden-content markers in raw bytes: attachments, scripts, layers,
   annotations. Raw scan — compressed object streams can hide these,
   so absence here is not proof of absence. */
function hiddenMarkers(text){
 var checks=[
  [/\/EmbeddedFiles?\b/,"embedded file attachment(s)"],
  [/\/JavaScript\b|\/JS\b/,"JavaScript action(s)"],
  [/\/OCProperties\b/,"optional-content layer(s)"],
  [/\/Annots\b/,"annotation(s)"],
  [/\/AcroForm\b/,"form field(s)"],
  [/\/Metadata\b/,"XMP metadata stream"]];
 var out=[];
 checks.forEach(function(c){if(c[0].test(text))out.push(c[1]);});
 return out;
}
window.__autoRedactPii={findAll:findAll,verhoeff:verhoeff,luhn:luhn,ibanOk:ibanOk,ssnOk:ssnOk,gstinOk:gstinOk,TYPES:TYPES,ORDER:ORDER,privacyScore:privacyScore,hiddenMarkers:hiddenMarkers};
})();

/* ================= widget UI ================= */
window.__widgetInit=window.__widgetInit||{};
window.__widgetInit.autoredactpii=function(){
"use strict";
var $id=function(id){return document.getElementById(id);};
var escH=(typeof esc==="function")?esc:function(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");};
var fmtB=(typeof fmtBytes==="function")?fmtBytes:function(n){return Math.round(n/1024)+" KB";};
var DET=window.__autoRedactPii;
var MAX_PAGES=100;
var d={file:null,bytes:null,pdf:null,pages:[],items:[],prevPage:1,busy:false,dead:false,seq:0};
if(typeof WIDGET!=="undefined"){WIDGET.data.autoredactpii=d;}
var msg=$id("wPiiMsg");
function say(t){if(msg)msg.textContent=t;}

/* ---- text extraction with positions ----
   PDF.js item.width/height are already in PDF points and transform[4]/[5]
   is the baseline origin (verified against a generated PDF); transform[0]
   is the font size. Items on one baseline are joined into a line, keeping a
   char-range map back to each item so a match can be boxed. The box inside
   an item is estimated by character fraction (proportional fonts make this
   approximate) and padded, so neighbouring characters may be clipped by
   the box edge — the safe direction for redaction. */
function pageLines(tc){
 var rows=[];
 tc.items.forEach(function(it){
  if(!it.str)return;
  var y=it.transform[5],fs=Math.abs(it.transform[3])||it.height||10;
  var row=null;
  for(var i=0;i<rows.length;i++){if(Math.abs(rows[i].y-y)<=Math.max(2,fs*0.35)){row=rows[i];break;}}
  if(!row){row={y:y,items:[]};rows.push(row);}
  row.items.push(it);
 });
 rows.sort(function(a,b){return b.y-a.y;});
 return rows.map(function(row){
  row.items.sort(function(a,b){return a.transform[4]-b.transform[4];});
  var text="",segs=[];
  row.items.forEach(function(it,idx){
   if(idx>0){
    var prev=row.items[idx-1];
    var gap=it.transform[4]-(prev.transform[4]+(prev.width||0));
    var fs=Math.abs(it.transform[3])||10;
    if(gap>fs*0.18&&text.slice(-1)!==" "&&it.str.slice(0,1)!==" "){
     segs.push({start:text.length,end:text.length+1,item:null});text+=" ";
    }
   }
   segs.push({start:text.length,end:text.length+it.str.length,item:it});
   text+=it.str;
  });
  return {text:text,segs:segs};
 });
}
function matchBoxes(line,m,pageH){
 var boxes=[];
 line.segs.forEach(function(sg){
  if(!sg.item||sg.end<=m.start||sg.start>=m.end)return;
  var it=sg.item,len=Math.max(1,it.str.length);
  var a=Math.max(m.start,sg.start)-sg.start,b=Math.min(m.end,sg.end)-sg.start;
  var w=it.width||len*5,h=it.height||Math.abs(it.transform[3])||10;
  var fs=Math.abs(it.transform[3])||h;
  var x=it.transform[4]+(a/len)*w,bw=((b-a)/len)*w;
  var pad=Math.max(1.5,fs*0.35);
  boxes.push({x:x-pad,yTop:pageH-(it.transform[5]+h*0.95)-pad*0.4,
              w:bw+pad*2,h:h*1.25+pad*0.8});
 });
 return boxes;
}

/* Compiled once per scan. An invalid or over-long pattern is returned
   as a named error so the final result message can surface it —
   never silently skipped while the scan reports success. */
function customPattern(){
 var el=$id("wPiiCustom"),txt=el?el.value.trim():"";
 if(!txt)return {re:null,error:""};
 if(txt.length>200)return {re:null,error:"Your custom pattern is too long (200 characters max) and did not run — shorten it and scan again."};
 try{return {re:new RegExp(txt,"g"),error:""};}
 catch(e){return {re:null,error:"Your custom pattern is not a valid regular expression ("+e.message+") and did not run — fix it and scan again. The built-in patterns still ran."};}
}
function customNote(cp){return cp&&cp.error?" ⚠ "+cp.error:"";}
async function scan(file){
 var seq=++d.seq;
 d.file=file;d.items=[];d.pages=[];d.pdf=null;
 $id("wPiiReview").hidden=true;$id("wPiiNoText").hidden=true;$id("wPiiDl").innerHTML="";
 $id("wPiiFileName").textContent=file.name+" ("+fmtB(file.size)+")";
 if(typeof pdfjsLib==="undefined"||typeof PDFLib==="undefined"){
  say("The PDF engine did not load — check your connection and reload the page. Nothing was uploaded.");return;
 }
 if(typeof ensurePdfJsWorker==="function")ensurePdfJsWorker();
 say("Scanning "+file.name+" on this device…");
 var bytes=new Uint8Array(await file.arrayBuffer());
 if(seq!==d.seq||d.dead)return;
 d.bytes=bytes;
 var pdf;
 try{pdf=await pdfjsLib.getDocument({data:bytes.slice()}).promise;}
 catch(e){
  if(e&&(e.name==="PasswordException"||/password/i.test(e.message||"")))
   say("This PDF is password-protected. Unlock it first (Unlock PDF), then scan the unlocked copy. Nothing was changed.");
  else say("Couldn't read this file as a PDF — it may be damaged. Try Repair PDF, or choose a different copy.");
  return;
 }
 if(pdf.numPages>MAX_PAGES){say("This PDF has "+pdf.numPages+" pages; this tool scans up to "+MAX_PAGES+" at a time. Split it first (Split PDF), then scan each part.");return;}
 d.pdf=pdf;
 var cp=customPattern();
 /* Metadata is scanned and named too: PII hiding in Title/Author
    must not get an all-clear just because the pages are clean. */
 var metaHits=[];
 try{
  var meta=await pdf.getMetadata(),info=(meta&&meta.info)||{};
  ["Title","Author","Subject","Keywords","Creator","Producer"].forEach(function(k){
   if(info[k]&&String(info[k]).trim())
    DET.findAll(String(info[k]),cp.re).forEach(function(m){
     metaHits.push(k+": "+DET.TYPES[m.type].label+" \""+m.value+"\"");});
  });
 }catch(eMeta){}
 d.metaHits=metaHits;
 var rawText="";try{for(var bi=0;bi<bytes.length;bi+=65536)rawText+=String.fromCharCode.apply(null,bytes.subarray(bi,Math.min(bytes.length,bi+65536)));}catch(eRaw){}
 d.hidden=DET.hiddenMarkers(rawText);
 var metaNote=metaHits.length?" ⚠ Personal data also found in the document metadata — "+metaHits.join("; ")
   +". The redacted copy resets metadata, but if you share the original, clear it first (PDF Metadata / Sanitize PDF).":"";
 var totalChars=0;
 for(var p=1;p<=pdf.numPages;p++){
  if(seq!==d.seq||d.dead)return;
  var page=await pdf.getPage(p);
  var vp=page.getViewport({scale:1});
  var tc=await page.getTextContent();
  var lines=pageLines(tc);
  lines.forEach(function(l){totalChars+=l.text.replace(/\s/g,"").length;});
  d.pages.push({num:p,w:vp.width,h:vp.height});
  lines.forEach(function(line){
   DET.findAll(line.text,cp.re).forEach(function(m){
    d.items.push({id:d.items.length,type:m.type,value:m.value,page:p,
                  boxes:matchBoxes(line,m,vp.height),checked:true});
   });
  });
  say("Scanning page "+p+" of "+pdf.numPages+"…");
 }
 if(totalChars<10){
  $id("wPiiNoText").hidden=false;
  say("No readable text layer found in "+file.name+" — see the note below. Nothing was changed."+metaNote+customNote(cp));
  return;
 }
 if(!d.items.length){
  renderSections();$id("wPiiReview").hidden=false;
  say("Scan complete: no personal-data patterns found in the text of "+pdf.numPages+" page(s). That is not a guarantee the document is clean — names, addresses, anything in words, annotations and images are not detected. Read it yourself before sharing."+metaNote+customNote(cp));
  return;
 }
 d.prevPage=d.items[0].page;
 renderSections();renderGroups();renderPreview();
 $id("wPiiReview").hidden=false;
 say("Found "+d.items.length+" item(s) in "+pdf.numPages+" page(s). Everything is ticked — untick anything that should stay, check the preview, then redact. Remember: names and addresses are not detected."+metaNote+customNote(cp));
}

function renderSections(){
 var host=$id("wPiiSections");if(!host)return;
 var score=DET.privacyScore(d.items,(d.metaHits||[]).length,(d.hidden||[]).length);
 var band=score>=90?"Low exposure":score>=65?"Some exposure":score>=35?"High exposure":"Very high exposure";
 var html='<div class="pii-group"><h4>Privacy score: '+score+'/100 — '+band+'</h4>'
  +'<p class="msg" style="margin:4px 0">Weighted by how sensitive each find is (Aadhaar/card/SSN hurt most). A triage guide, not a guarantee — names and addresses are not detected.</p></div>';
 html+='<div class="pii-group"><h4>Document metadata</h4>'
  +((d.metaHits&&d.metaHits.length)
    ?'<p class="msg" style="margin:4px 0">⚠ Personal data in metadata: '+escH(d.metaHits.join("; "))
      +'. The redacted copy resets metadata; clear the original too (PDF Metadata / Sanitize PDF) before sharing it.</p>'
    :'<p class="msg" style="margin:4px 0">No personal-data patterns found in title/author/subject/keywords/creator/producer. The redacted copy still resets metadata.</p>')
  +'</div>';
 html+='<div class="pii-group"><h4>Hidden content</h4>'
  +((d.hidden&&d.hidden.length)
    ?'<p class="msg" style="margin:4px 0">Found in the file structure: '+escH(d.hidden.join(", "))
      +'. Annotations are stripped from copied pages and rebuilt pages carry none; attachments/scripts/layers may survive on untouched pages — use Sanitize PDF to strip them.</p>'
    :'<p class="msg" style="margin:4px 0">No attachments, scripts, layers, annotations, form fields or XMP stream found in a raw scan (compressed object streams can hide these, so this is not proof of absence).</p>')
  +'</div>';
 host.innerHTML=html;
}
function renderGroups(){
 var host=$id("wPiiGroups");host.innerHTML="";
 DET.ORDER.forEach(function(type){
  var items=d.items.filter(function(i){return i.type===type;});
  if(!items.length)return;
  var g=document.createElement("div");g.className="pii-group";
  var head=document.createElement("h4");
  head.innerHTML=escH(DET.TYPES[type].label)+' <span class="pii-count">'+items.length+'</span>';
  var tgl=document.createElement("button");tgl.type="button";tgl.className="act2";
  tgl.textContent="Toggle group";tgl.setAttribute("aria-label","Toggle all "+DET.TYPES[type].label);
  tgl.addEventListener("click",function(){
   var anyOff=items.some(function(i){return !i.checked;});
   items.forEach(function(i){i.checked=anyOff;});
   renderGroups();renderHighlights();
  });
  head.appendChild(tgl);g.appendChild(head);
  items.forEach(function(it){
   var row=document.createElement("label");row.className="pii-item";
   var cb=document.createElement("input");cb.type="checkbox";cb.checked=it.checked;
   cb.setAttribute("aria-label","Redact "+DET.TYPES[it.type].label+" item "+it.value+" on page "+it.page);
   cb.addEventListener("change",function(){it.checked=cb.checked;updateSel();renderHighlights();});
   var val=document.createElement("span");val.className="pii-val";val.textContent=it.value;
   var pg=document.createElement("span");pg.className="pii-page";pg.textContent="page "+it.page;
   row.appendChild(cb);row.appendChild(val);row.appendChild(pg);g.appendChild(row);
  });
  host.appendChild(g);
 });
 updateSel();
}
function updateSel(){
 var n=d.items.filter(function(i){return i.checked;}).length;
 $id("wPiiSelCount").textContent=n+" of "+d.items.length+" ticked for redaction";
 $id("wPiiGo").disabled=n===0||d.busy;
}

async function renderPreview(){
 if(!d.pdf)return;
 var p=d.prevPage,meta=d.pages[p-1];
 $id("wPiiPrevLabel").textContent="Page "+p+" of "+d.pdf.numPages;
 var page=await d.pdf.getPage(p);
 var scale=Math.min(2,900/meta.w);
 var vp=page.getViewport({scale:scale});
 var cv=$id("wPiiPrevCanvas");cv.width=vp.width;cv.height=vp.height;
 var ctx=cv.getContext("2d");ctx.fillStyle="#ffffff";ctx.fillRect(0,0,cv.width,cv.height);
 await page.render({canvasContext:ctx,viewport:vp}).promise;
 $id("wPiiPrevWrap").hidden=false;
 renderHighlights();
}
function renderHighlights(){
 var host=$id("wPiiPrevHl");if(!host)return;host.innerHTML="";
 var meta=d.pages[d.prevPage-1];if(!meta)return;
 d.items.filter(function(i){return i.page===d.prevPage;}).forEach(function(it){
  it.boxes.forEach(function(b){
   var el=document.createElement("div");
   el.className="pii-hl"+(it.checked?"":" off");
   el.style.left=(b.x/meta.w*100)+"%";el.style.top=(b.yTop/meta.h*100)+"%";
   el.style.width=(b.w/meta.w*100)+"%";el.style.height=(b.h/meta.h*100)+"%";
   host.appendChild(el);
  });
 });
}

/* ---- secure output: rebuild pages that contain ticked items as 200 DPI
   pictures with the boxes burned in (pdf-secure-redact's approach); copy
   untouched pages unchanged with annotations stripped. ---- */
async function redact(){
 if(d.busy||!d.pdf)return;
 var chosen=d.items.filter(function(i){return i.checked;});
 if(!chosen.length){say("Nothing is ticked — tick at least one item to redact.");return;}
 d.busy=true;updateSel();
 try{
  var scale=200/72;
  var srcDoc=await PDFLib.PDFDocument.load(d.bytes.slice(),{ignoreEncryption:true});
  var out=await PDFLib.PDFDocument.create();
  out.setTitle("Redacted copy");out.setProducer("Stackpile");out.setCreator("Stackpile");
  var byPage={};
  chosen.forEach(function(i){(byPage[i.page]=byPage[i.page]||[]).push(i);});
  for(var p=1;p<=d.pdf.numPages;p++){
   say("Building page "+p+" of "+d.pdf.numPages+"…");
   var meta=d.pages[p-1];
   if(byPage[p]){
    var page=await d.pdf.getPage(p);
    var vp=page.getViewport({scale:scale});
    var cv=document.createElement("canvas");cv.width=vp.width;cv.height=vp.height;
    var ctx=cv.getContext("2d");ctx.fillStyle="#ffffff";ctx.fillRect(0,0,cv.width,cv.height);
    await page.render({canvasContext:ctx,viewport:vp}).promise;
    ctx.fillStyle="#000000";
    byPage[p].forEach(function(it){it.boxes.forEach(function(b){
     ctx.fillRect(b.x*scale,b.yTop*scale,b.w*scale,b.h*scale);
    });});
    var jpeg=await new Promise(function(res){cv.toBlob(res,"image/jpeg",0.92);});
    var img=await out.embedJpg(await jpeg.arrayBuffer());
    var np=out.addPage([meta.w,meta.h]);
    np.drawImage(img,{x:0,y:0,width:meta.w,height:meta.h});
   }else{
    var copied=await out.copyPages(srcDoc,[p-1]);
    try{copied[0].node.delete(PDFLib.PDFName.of("Annots"));}catch(e){}
    out.addPage(copied[0]);
   }
  }
  var outBytes=await out.save();
  /* Byte check, as in pdf-secure-redact: the ticked strings (and their
     digits-only form) must not appear anywhere in the output bytes. */
  var hay="";for(var hb=0;hb<outBytes.length;hb+=65536)
   hay+=String.fromCharCode.apply(null,outBytes.subarray(hb,Math.min(outBytes.length,hb+65536)));
  var hayLow=hay.toLowerCase(),leaked=[];
  chosen.forEach(function(it){
   var v=it.value.toLowerCase(),dig=it.value.replace(/\D/g,"");
   if(hayLow.indexOf(v)>=0||(dig.length>=7&&hay.indexOf(dig)>=0))leaked.push(it.value);
  });
  /* Re-extract verification: read the copy's text layer back and confirm
     none of the ticked values is still extractable. */
  var reLeaked=[];
  try{
   var rePdf=await pdfjsLib.getDocument({data:outBytes.slice()}).promise;
   var reText="";
   for(var rp=1;rp<=rePdf.numPages;rp++){
    var rpage=await rePdf.getPage(rp),rtc=await rpage.getTextContent();
    reText+=rtc.items.map(function(it){return it.str;}).join(" ")+" ";
   }
   try{rePdf.destroy();}catch(eRd){}
   var reLow=reText.toLowerCase();
   chosen.forEach(function(it){if(reLow.indexOf(it.value.toLowerCase())>=0)reLeaked.push(it.value);});
  }catch(eRe){/* byte check above still stands */}
  var name=(d.file.name.replace(/\.pdf$/i,"")||"document")+"-redacted.pdf";
  var blob=new Blob([outBytes],{type:"application/pdf"});
  var dlHost=$id("wPiiDl");dlHost.innerHTML="";
  if(typeof dlBlob==="function"){dlBlob(blob,name);}
  else{
   var a=document.createElement("a");a.className="act pii-dl";
   a.href=URL.createObjectURL(blob);a.download=name;a.textContent="Download "+name;
   dlHost.appendChild(a);
  }
  var rebuilt=Object.keys(byPage).length;
  if(leaked.length||reLeaked.length)
   say("Warning: "+Math.max(leaked.length,reLeaked.length)+" ticked item(s) still appear in the copy ("+(leaked.concat(reLeaked)).join(", ")+") — do not share it. They may also occur on a page you left untouched; tick every occurrence and try again.");
  else
   say("Done — "+chosen.length+" item(s) redacted across "+rebuilt+" rebuilt page(s); "+(d.pdf.numPages-rebuilt)+" page(s) copied unchanged. Verified here: none of the ticked text appears in the copy's bytes, and re-extracting its text layer finds none of it either. Rebuilt pages are pictures, so nothing on them is selectable. Read the copy yourself before sharing — names and addresses were never detected. Tap Download to save "+name+" ("+fmtB(blob.size)+").");
 }catch(e){
  say("Could not build the redacted copy: "+(e&&e.message?e.message:String(e))+" Nothing was uploaded; your original is unchanged.");
 }finally{d.busy=false;updateSel();}
}

$id("wPiiTextGo").addEventListener("click",function(){
 var text=$id("wPiiText").value,host=$id("wPiiTextReview"),msgEl=$id("wPiiTextMsg");
 host.innerHTML="";
 if(!text.trim()){msgEl.textContent="Paste some text first — then press Find personal data in text.";return;}
 var cpT=customPattern();
 var hits=DET.findAll(text,cpT.re);
 if(!hits.length){msgEl.textContent="No personal-data patterns found in that text. Names and addresses are not detected — read it yourself before sharing."+customNote(cpT);return;}
 var counts={};hits.forEach(function(h){counts[h.type]=(counts[h.type]||0)+1;});
 msgEl.textContent=hits.length+" hit(s): "+Object.keys(counts).map(function(k){return counts[k]+" \u00d7 "+DET.TYPES[k].label;}).join(" \u00b7 ")+". Untick false alarms, then apply."+customNote(cpT);
 hits.forEach(function(h,i){
  var row=document.createElement("label");row.className="pii-item";
  var cb=document.createElement("input");cb.type="checkbox";cb.checked=true;cb.className="wPiiTextHit";cb.setAttribute("data-i",i);
  var val=document.createElement("span");val.className="pii-val";
  val.textContent=DET.TYPES[h.type].label+": "+(h.value.length>4?h.value.slice(0,2)+"\u2022\u2022\u2022\u2022"+h.value.slice(-2):"\u2022\u2022\u2022\u2022");
  row.appendChild(cb);row.appendChild(val);host.appendChild(row);
 });
 var btn=document.createElement("button");btn.type="button";btn.className="act";btn.textContent="Apply redaction to ticked hits";
 btn.addEventListener("click",function(){
  var selected=[];
  Array.prototype.forEach.call(host.querySelectorAll(".wPiiTextHit"),function(c){if(c.checked)selected.push(hits[+c.getAttribute("data-i")]);});
  if(!selected.length){msgEl.textContent="Nothing is ticked — tick at least one hit. Nothing was removed.";return;}
  var out=text;
  selected.slice().sort(function(a,b){return b.start-a.start;}).forEach(function(h){
   out=out.slice(0,h.start)+"[REDACTED:"+h.type.toUpperCase()+"]"+out.slice(h.end);
  });
  var verify=DET.findAll(out,null).filter(function(h){
   return selected.some(function(x){return x.value===h.value;});});
  var blob=new Blob([out],{type:"text/plain"});
  if(typeof dlBlob==="function")dlBlob(blob,"redacted-text.txt");
  var ta=document.createElement("textarea");ta.readOnly=true;ta.rows=5;ta.style.width="100%";ta.value=out;
  host.appendChild(ta);
  msgEl.textContent=verify.length?
   "Warning: re-scanning still finds "+verify.length+" removed value(s) — check before sharing.":
   "Done — "+selected.length+" hit(s) removed and verified by re-scan (none of the removed values remain). redacted-text.txt is staged on the Download bar.";
 });
 host.appendChild(btn);
});
$id("wPiiFile").addEventListener("change",function(ev){
 var f=ev.target.files&&ev.target.files[0];
 if(f)scan(f).catch(function(e){say("Could not scan that file: "+(e&&e.message?e.message:String(e)));});
});
$id("wPiiAll").addEventListener("click",function(){d.items.forEach(function(i){i.checked=true;});renderGroups();renderHighlights();});
$id("wPiiNone").addEventListener("click",function(){d.items.forEach(function(i){i.checked=false;});renderGroups();renderHighlights();});
$id("wPiiPrevPage").addEventListener("click",function(){if(d.prevPage>1){d.prevPage--;renderPreview();}});
$id("wPiiNextPage").addEventListener("click",function(){if(d.pdf&&d.prevPage<d.pdf.numPages){d.prevPage++;renderPreview();}});
$id("wPiiGo").addEventListener("click",redact);
if(typeof WIDGET!=="undefined")WIDGET.stops.push(function(){
 d.dead=true;d.seq++;
 if(d.pdf&&d.pdf.destroy)try{d.pdf.destroy();}catch(e){}
});
};
