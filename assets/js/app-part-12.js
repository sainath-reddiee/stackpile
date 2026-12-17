"use strict";
/* ===== Parity Batch 4: privacy/security =====
Privacy Risk Scanner, Redaction Checker, Auto-Redact PII
(detect -> review -> apply), Remove Restrictions diagnosis.
Own design/copy. Detection is honest about its limits: raw-marker
scans cannot see inside compressed object streams, and no checker
can prove pixel-level removal. */
function sp4BytesText(u8){var s="";for(var i=0;i<u8.length;i+=65536)s+=String.fromCharCode.apply(null,u8.subarray(i,Math.min(u8.length,i+65536)));return s;}
function sp4Mask(v){v=String(v||"");if(v.length<=4)return "••••";return v.slice(0,2)+"••••"+v.slice(-2);}
function sp4SevRank(s){return {critical:0,high:1,medium:2,low:3,info:4}[s];}
function sp4FindingsHtml(findings){
if(!findings.length)return '<p class="mono" style="font-size:.9rem">No findings.</p>';
var icon={critical:"⛔",high:"🔴",medium:"🟠",low:"🟡",info:"ℹ️"};
return '<div style="display:grid;gap:8px;margin:10px 0">'+findings.map(function(f){
return '<div style="border:1px solid var(--line);border-radius:10px;padding:10px 12px;background:var(--surface,transparent)">'+
'<strong>'+(icon[f.sev]||"•")+" "+esc(f.sev.toUpperCase())+" — "+esc(f.title)+"</strong>"+
(f.detail?'<div style="font-size:.9rem;margin-top:4px">'+esc(f.detail)+"</div>":"")+
(f.fix?'<div style="font-size:.85rem;margin-top:4px;opacity:.85">Fix: '+esc(f.fix)+"</div>":"")+"</div>";
}).join("")+"</div>";
}
/* ---- PII patterns with checksum validators (pure; unit-tested) ---- */
function sp4Luhn(d){var s=0,alt=false;for(var i=d.length-1;i>=0;i--){var n=+d[i];if(alt){n*=2;if(n>9)n-=9;}s+=n;alt=!alt;}return d.length>=13&&s%10===0;}
var SP4_VERHOEFF_D=[[0,1,2,3,4,5,6,7,8,9],[1,2,3,4,0,6,7,8,9,5],[2,3,4,0,1,7,8,9,5,6],[3,4,0,1,2,8,9,5,6,7],[4,0,1,2,3,9,5,6,7,8],[5,9,8,7,6,0,4,3,2,1],[6,5,9,8,7,1,0,4,3,2],[7,6,5,9,8,2,1,0,4,3],[8,7,6,5,9,3,2,1,0,4],[9,8,7,6,5,4,3,2,1,0]];
var SP4_VERHOEFF_P=[[0,1,2,3,4,5,6,7,8,9],[1,5,7,6,2,8,3,0,9,4],[5,8,0,3,7,9,6,1,4,2],[8,9,1,6,0,4,3,5,2,7],[9,4,5,3,1,2,6,8,7,0],[4,2,8,6,5,7,3,9,0,1],[2,7,9,3,8,0,6,4,1,5],[7,0,4,6,9,1,3,2,5,8]];
function sp4Verhoeff(d){var c=0,rev=d.split("").reverse();for(var i=0;i<rev.length;i++)c=SP4_VERHOEFF_D[c][SP4_VERHOEFF_P[i%8][+rev[i]]];return c===0;}
function sp4IbanOk(v){var s=v.replace(/[\s-]/g,"").toUpperCase();if(!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(s))return false;
var rearr=s.slice(4)+s.slice(0,4),rem=0;
for(var i=0;i<rearr.length;i++){var ch=rearr[i],num=(ch>="A"&&ch<="Z")?String(ch.charCodeAt(0)-55):ch;
for(var j=0;j<num.length;j++)rem=(rem*10+(+num[j]))%97;}
return rem===1;}
function sp4SsnOk(v){var p=v.split("-");var a=+p[0],g=+p[1],s=+p[2];
return a>=1&&a!==666&&a<900&&g>=1&&s>=1;}
/* GSTIN check character: base-36 Luhn-style over the first 14 chars
   (factors 1,2,1,2... from the left; quotient+remainder summed). */
function sp4GstinOk(v){var g=String(v||"").toUpperCase();
if(!/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(g))return false;
var chars="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ",sum=0;
for(var i=0;i<14;i++){var prod=chars.indexOf(g[i])*(i%2?2:1);sum+=Math.floor(prod/36)+(prod%36);}
return chars[(36-(sum%36))%36]===g[14];}
var SP4_PII_TYPES=[
{type:"email",label:"Email address",re:/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g},
{type:"card",label:"Payment card (Luhn-checked)",re:/\b(?:\d[ .-]?){12,18}\d\b/g,check:function(v){var d=v.replace(/\D/g,"");return d.length>=13&&d.length<=19&&sp4Luhn(d);}},
{type:"iban",label:"IBAN (mod-97 checked)",re:/\b[A-Z]{2}\d{2}(?:\s?[A-Z0-9]{4}){2,7}(?:\s?[A-Z0-9]{1,3})?\b/g,check:sp4IbanOk},
{type:"aadhaar",label:"Aadhaar (Verhoeff-checked)",re:/\b[2-9]\d{3}[ .-]?\d{4}[ .-]?\d{4}\b/g,check:function(v){return sp4Verhoeff(v.replace(/\D/g,""));}},
{type:"gstin",label:"GSTIN (checksum-checked)",re:/\b\d{2}[A-Za-z]{5}\d{4}[A-Za-z][1-9A-Za-z][Zz][0-9A-Za-z]\b/g,check:sp4GstinOk},
{type:"pan",label:"PAN (Indian tax ID)",re:/\b[A-Za-z]{3}[PCHFATBLJGpchfatbljg][A-Za-z]\d{4}[A-Za-z]\b/g},
{type:"ifsc",label:"IFSC code",re:/(?<![A-Z0-9])[A-Z]{4}0[A-Z0-9]{6}(?![A-Z0-9])/g},
{type:"upi",label:"UPI id",re:/(?<![A-Za-z0-9._%+\-])[A-Za-z0-9._\-]{2,}@[A-Za-z][A-Za-z0-9]{1,30}(?![A-Za-z0-9.\-])/g},
{type:"ssn",label:"US SSN",re:/\b\d{3}-\d{2}-\d{4}\b/g,check:sp4SsnOk},
{type:"phone",label:"Phone number",re:/(?:\+?\d{1,3}[ -]?)?(?:\(\d{3,5}\)[ -]?)?\d{5}[ -]?\d{5}\b|\+\d{1,3}[ -]?\d{4,5}[ -]?\d{4,6}\b/g,
check:function(v){var d=v.replace(/\D/g,"");return d.length>=10&&d.length<=15;}}
];
function sp4DetectPii(text,enabled,customRe){
var hits=[];
SP4_PII_TYPES.forEach(function(t){
if(enabled&&enabled[t.type]===false)return;
var re=new RegExp(t.re.source,"g"),m;
while((m=re.exec(text))!==null){
if(m[0].length===0){re.lastIndex++;continue;}
if(t.check&&!t.check(m[0]))continue;
hits.push({type:t.type,label:t.label,value:m[0],start:m.index,end:m.index+m[0].length});
}
});
if(customRe){
var m2,guard=0;
while((m2=customRe.exec(text))!==null&&guard++<500){
if(m2[0].length===0){customRe.lastIndex++;continue;}
hits.push({type:"custom",label:"Custom pattern",value:m2[0],start:m2.index,end:m2.index+m2[0].length});
}
}
/* Drop overlaps: keep the longest / earliest (card beats phone etc.). */
hits.sort(function(a,b){return a.start-b.start||(b.end-b.start)-(a.end-a.start);});
var kept=[],lastEnd=-1;
hits.forEach(function(h){if(h.start>=lastEnd){kept.push(h);lastEnd=h.end;}});
return kept;
}
/* Names/addresses have no checksum; the checker only counts the
   high-confidence context anchors Auto-Redact uses (labelled fields,
   honorifics, S/o-D/o, labelled address, keyword+PIN) so remaining
   prose does not fail a properly redacted copy, while a name or
   address left readable does. */
var SP4_NAME_STOP={};
("manager director officer bank branch india limited ltd private company department ministry government office road street nagar colony date birth number account address signature total amount page invoice certificate form details sir madam team support service hospital school university district state city phone email mobile gender age father mother guardian nominee name holder customer applicant employee student patient doctor professor chairman president secretary minister collector inspector engineer advocate justice judge principal teacher clerk executive assistant senior junior general head chief please thank thanks regards faithfully sincerely yours dear respected the and of for to in on at by with from not available none nil unknown same above")
.split(" ").forEach(function(w){SP4_NAME_STOP[w]=1;});
function sp4TrimName(raw){
var words=String(raw||"").replace(/\s+/g," ").trim().split(" ").filter(Boolean),kept=[];
for(var i=0;i<words.length&&kept.length<4;i++){
var w=words[i].replace(/[,;:]+$/,"");
if(!w||SP4_NAME_STOP[w.toLowerCase().replace(/\.$/,"")])break;
if(!(/^[A-Z]\.?$/.test(w)||/^[A-Z][a-z]+(?:['-][A-Za-z]+)?$/.test(w)||/^[A-Z]{2,}$/.test(w)||/^[a-z]{2,}$/.test(w)))break;
kept.push(w);
}
var real=kept.filter(function(w){return !/^[A-Z]\.?$/.test(w);}).length;
if(!real||(kept.length<2&&kept[0].replace(/\.$/,"").length<3))return null;
return kept.join(" ");
}
function sp4DetectContext(text){
var hits=[],NAMECAP="((?:[A-Z]\\. ?){0,2}[A-Z][a-z]+(?: (?:[A-Z][a-z]+|[A-Z]{2,}|[A-Z]\\.)){0,3}|[A-Z]{3,}(?: [A-Z]{2,}){0,3})";
function scan(re,fn){var m;re.lastIndex=0;while((m=re.exec(text))!==null){fn(m);if(m[0].length===0)re.lastIndex++;}}
function nameHit(m,raw,label){
var t=sp4TrimName(raw);if(!t)return;
var start=m.index+m[0].length-raw.length;
hits.push({type:"name",label:label,value:t,start:start,end:start+t.length});
}
scan(/\b(?:full name|name of (?:the )?(?:applicant|customer|account holder|holder|nominee|beneficiary|employee|student|patient|father|mother|guardian)|applicant(?:'s)? name|customer name|account holder(?:'s)?(?: name)?|father(?:'s)? name|mother(?:'s)? name|guardian(?:'s)? name|nominee(?:'s)? name|beneficiary name|payee name|name)\s*[:\-=]\s*([^\n,;|]{2,60})/gi,
function(m){nameHit(m,m[1],"Name (labelled field)");});
scan(new RegExp("\\b(?:Mr|Mrs|Ms|Miss|Dr|Shri|Smt|Kumari|Sri|Shree)\\.?[ \\t]+"+NAMECAP,"g"),
function(m){nameHit(m,m[1],"Name (honorific)");});
scan(new RegExp("\\b(?:S/o|D/o|W/o|C/o|son of|daughter of|wife of|husband of)[ \\t]*:?[ \\t]*"+NAMECAP,"gi"),
function(m){nameHit(m,m[1],"Name (relation)");});
scan(/\b(?:permanent address|residential address|correspondence address|present address|postal address|address)\s*[:\-=]\s*([^\n]{8,140})/gi,function(m){
var raw=m[1].replace(/\s+$/,"");
if(/^(same|not|none|n\/?a|unknown)\b/i.test(raw)||!/[A-Za-z]/.test(raw))return;
var start=m.index+m[0].length-m[1].length;
hits.push({type:"address",label:"Postal address (labelled field)",value:raw,start:start,end:start+raw.length});
});
scan(/([^\n]{6,110}?)[ ,]+([1-9]\d{5})(?!\d)/g,function(m){
var seg=m[1],colon=seg.lastIndexOf(": "),segStart=m.index;
if(colon>=0){segStart+=colon+2;seg=seg.slice(colon+2);}
if(seg.trim().split(/\s+/).filter(Boolean).length<2)return;
if(!/\b(?:street|road|nagar|colony|layout|extension|enclave|apartment|apartments|residency|towers|sector|phase|marg|chowk|village|taluk|mandal|district|flat|plot|house|door)\b/i.test(seg))return;
var lead=seg.length-seg.replace(/^\s+/,"").length;
hits.push({type:"address",label:"Postal address (keywords + PIN)",value:text.slice(segStart+lead,m.index+m[0].length),start:segStart+lead,end:m.index+m[0].length});
});
hits.sort(function(a,b){return a.start-b.start||(b.end-b.start)-(a.end-a.start);});
var kept=[],lastEnd=-1;
hits.forEach(function(h){if(h.start>=lastEnd){kept.push(h);lastEnd=h.end;}});
return kept;
}
if(typeof window!=="undefined")window.SP_PII={detect:sp4DetectPii,detectContext:sp4DetectContext,luhn:sp4Luhn,verhoeff:sp4Verhoeff,iban:sp4IbanOk,ssn:sp4SsnOk,gstin:sp4GstinOk,types:SP4_PII_TYPES};
/* ---- shared PDF inspection helpers ---- */
function sp4ItemBox(it,pageH){
var tr=it.transform||[1,0,0,1,0,0];
var w=it.width||0;if(!w)w=(it.str||"").length*(Math.abs(tr[0])||10)*0.5;
var h=it.height||0;if(!h)h=Math.abs(tr[3])*1.2||10;
return {x:tr[4],yTop:pageH-(tr[5]+h*0.93),w:w,h:h*1.15,size:Math.abs(tr[3])||h};
}
async function sp4PageData(pdf,p){
var page=await pdf.getPage(p);
var vp=page.getViewport({scale:1});
var tc=null;try{tc=await page.getTextContent();}catch(e){}
var anns=[];try{anns=await page.getAnnotations({intent:"display"});}catch(e2){}
return {page:page,vp:vp,items:(tc&&tc.items)||[],anns:anns||[]};
}
function sp4RawMarkers(bytes){
var raw=sp4BytesText(bytes);
function count(re){var m=raw.match(re);return m?m.length:0;}
return {
js:count(/\/JavaScript\b|\/JS\s*\(|\/JS\s*</g),
openAction:count(/\/OpenAction\b/g),
aa:count(/\/AA\s*<</g),
launch:count(/\/Launch\b/g),
embedded:count(/\/EmbeddedFiles\b|\/EF\s*<</g),
acroForm:count(/\/AcroForm\b/g),
xfa:count(/\/XFA\b/g),
ocProps:count(/\/OCProperties\b/g),
uri:count(/\/URI\s*\(/g),
gpsXmp:count(/GPSLatitude|GPSLongitude|exif:GPS/g),
exif:count(/Exif\x00\x00/g),
encrypt:count(/\/Encrypt\b/g)
};
}
async function sp4HiddenText(pdf){
/* White / invisible-render-mode / tiny / off-page text via operator list
(colour + rendering mode) joined with text-item geometry. */
var OPS=pdfjsLib.OPS,out={white:0,invisible:0,tiny:0,offPage:0,examples:[]};
for(var p=1;p<=pdf.numPages;p++){
var d=await sp4PageData(pdf,p);
d.items.forEach(function(it){
if(!it.str||!it.str.trim())return;
var b=sp4ItemBox(it,d.vp.height);
if(b.size>0&&b.size<3){out.tiny++;if(out.examples.length<5)out.examples.push("p."+p+" tiny "+b.size.toFixed(1)+"pt: “"+it.str.slice(0,40)+"”");}
if(b.x+b.w<0||b.x>d.vp.width||b.yTop+b.h<0||b.yTop>d.vp.height){out.offPage++;if(out.examples.length<5)out.examples.push("p."+p+" off-page: “"+it.str.slice(0,40)+"”");}
});
try{
var opl=await d.page.getOperatorList();
var fillWhite=false,renderMode=0;
for(var i=0;i<opl.fnArray.length;i++){
var fn=opl.fnArray[i],args=opl.argsArray[i]||[];
if(fn===OPS.setFillRGBColor)fillWhite=(args[0]>=250&&args[1]>=250&&args[2]>=250);
else if(fn===OPS.setFillGray)fillWhite=(args[0]>=0.98);
else if(fn===OPS.setFillCMYKColor)fillWhite=(args[0]<=0.02&&args[1]<=0.02&&args[2]<=0.02&&args[3]<=0.02);
else if(fn===OPS.setTextRenderingMode)renderMode=args[0];
else if(fn===OPS.showText||fn===OPS.showSpacedText){
if(renderMode===3)out.invisible++;
else if(fillWhite)out.white++;
}
}
}catch(e){}
}
return out;
}
async function sp4PrivacyScan(ctx){
var pdf=ctx.pdf,file=ctx.files[0],findings=[];
function add(sev,title,detail,fix,pts){findings.push({sev:sev,title:title,detail:detail,fix:fix,pts:pts});}
var meta=null;try{meta=await pdf.getMetadata();}catch(e){}
var info=(meta&&meta.info)||{};
var metaFields=["Title","Author","Subject","Keywords","Creator","Producer"].filter(function(k){return info[k]&&String(info[k]).trim();});
if(metaFields.length)add("medium","Document metadata present",
metaFields.map(function(k){return k+": "+String(info[k]).slice(0,80);}).join(" · "),
"Clear it in PDF Metadata, or rebuild clean with Sanitize PDF.",10);
if(meta&&meta.metadata)add("low","XMP metadata stream present","An XMP packet travels with the file and can carry author, tool and history details.","Sanitize PDF or PDF Metadata (clear all) removes it.",5);
var atts=null;try{atts=await pdf.getAttachments();}catch(e2){}
var attNames=atts?Object.keys(atts):[];
var raw=sp4RawMarkers(ctx.fileBytes);
if(attNames.length)add("high","Embedded file(s) inside the PDF",
attNames.length+" attachment(s): "+attNames.slice(0,6).join(", ")+(attNames.length>6?"…":"")+". Anyone receiving the PDF receives these too.",
"Sanitize PDF rebuilds without attachments.",20);
else if(raw.embedded)add("medium","Embedded-file markers found","The file structure references embedded files, though none could be listed — they may be hidden in compressed object streams.","Sanitize PDF, then re-scan the copy.",12);
var jsActions=null;try{if(pdf.getJSActions)jsActions=await pdf.getJSActions();}catch(e3){}
var jsCount=jsActions?Object.keys(jsActions).length:0;
if(jsCount||raw.js)add("critical","JavaScript / script actions",
(jsCount?jsCount+" document script action(s) reported by the reader. ":"")+(raw.js?raw.js+" script marker(s) in the file structure. ":"")+"Scripts run when the file is opened in a full PDF reader.",
"Sanitize PDF strips document scripts and open actions. Do not open the original in a desktop reader if you do not trust the sender.",30);
if(raw.openAction||raw.aa)add("high","Automatic actions on open",
(raw.openAction?"An open action runs when the file opens. ":"")+(raw.aa?raw.aa+" additional-action trigger(s) found. ":""),
"Sanitize PDF removes open actions.",18);
if(raw.launch)add("critical","Launch action present","A launch action can try to start another program from inside the PDF.","Sanitize PDF; treat the original as untrusted.",30);
var links=[],forms=[],annots=0,formValues=0;
for(var p=1;p<=pdf.numPages;p++){
var d=await sp4PageData(pdf,p);
d.anns.forEach(function(a){
annots++;
if(a.subtype==="Link"&&(a.url||a.unsafeUrl))links.push({page:p,url:a.url||a.unsafeUrl});
if(a.subtype==="Widget"){forms.push({page:p,name:a.fieldName||"(unnamed)",value:a.fieldValue});
if(a.fieldValue!==null&&a.fieldValue!==undefined&&String(a.fieldValue).trim())formValues++;}
});
}
if(links.length){
var hosts={};links.forEach(function(l){try{hosts[new URL(l.url).hostname]=1;}catch(e4){hosts["(unparsed)"]=1;}});
add("low","Clickable links ("+links.length+")","Destinations: "+Object.keys(hosts).slice(0,8).join(", ")+". Links can carry tracking codes in the address.",
"Remove PDF Annotations deletes link annotations; Sanitize PDF does too.",5);
}
if(forms.length)add(formValues?"high":"medium","Fillable form fields ("+forms.length+")",
forms.slice(0,8).map(function(f){return "p."+f.page+" "+f.name+(f.value?" = “"+String(f.value).slice(0,40)+"”":"");}).join(" · ")+(formValues?". Filled values travel with the file.":"."),
"Flatten PDF bakes fields into the page; Sanitize PDF drops the form catalogue.",formValues?18:8);
if(raw.xfa)add("medium","XFA form present","An XML form layer is embedded; it can hold data the visible page does not show.","Flatten or sanitize, then re-scan.",10);
var layers=null;try{if(pdf.getOptionalContentConfig)layers=await pdf.getOptionalContentConfig();}catch(e5){}
var layerNames=[];
try{if(layers&&layers.getGroups){var g=layers.getGroups();layerNames=Object.keys(g||{}).map(function(k){return (g[k]&&g[k].name)||k;});}}catch(e6){}
if(layerNames.length||raw.ocProps)add("medium","Layers / optional content",
(layerNames.length?layerNames.length+" layer(s): "+layerNames.slice(0,8).join(", ")+". ":"")+"Hidden layers can contain content that is not visible on screen but still in the file.",
"Flatten PDF, or rebuild with Sanitize PDF and re-scan.",12);
var hidden=await sp4HiddenText(pdf);
if(hidden.white||hidden.invisible)add("high","Hidden text (white or invisible)",
hidden.white+" white-text run(s), "+hidden.invisible+" invisible-render-mode run(s). This text is extractable even though you cannot see it.",
"Secure PDF Redaction or Auto-Redact PII rebuilds pages as pictures, dropping hidden text.",20);
if(hidden.tiny||hidden.offPage)add("medium","Tiny or off-page text",
hidden.tiny+" run(s) under 3pt, "+hidden.offPage+" run(s) outside the page box."+(hidden.examples.length?" Examples: "+hidden.examples.join(" · "):""),
"Rebuild as pictures (Secure PDF Redaction) or crop/rebuild, then re-scan.",10);
if(raw.gpsXmp)add("high","GPS location markers","Location fields (GPS latitude/longitude) were found in the file's metadata — typical of phone photos placed in a PDF.",
"Sanitize PDF, then re-scan. For source photos, strip EXIF before placing them.",20);
else if(raw.exif)add("low","Photo EXIF blocks inside the PDF","Embedded images carry EXIF blocks. GPS could not be confirmed from the raw markers alone — check the source photos if location matters.",
"Strip EXIF from source images, or rebuild pages as pictures.",6);
if(raw.encrypt||(typeof pdfBytesHasEncrypt==="function"&&pdfBytesHasEncrypt(ctx.fileBytes)))
add("info","Encryption / restrictions marker","The file carries an encryption dictionary (it opened here, so any open password is empty or already supplied). Restrictions are not real protection — see Remove PDF Restrictions.",
"Protect PDF adds a real open password if the file itself must be locked.",0);
if(annots&&!links.length&&!forms.length)add("low","Annotations ("+annots+")","Comments, highlights or notes are attached to pages and travel with the file.","Remove PDF Annotations or Sanitize PDF.",6);
findings.sort(function(a,b){return sp4SevRank(a.sev)-sp4SevRank(b.sev);});
var score=Math.min(100,findings.reduce(function(s,f){return s+(f.pts||0);},0));
var band=score===0?"No risks found":score<15?"Low risk":score<40?"Medium risk":score<70?"High risk":"Critical risk";
$("fileResult").innerHTML='<p class="mono" style="font-size:.95rem"><strong>Privacy risk score: '+score+" / 100 — "+esc(band)+"</strong> · "+
esc(file.name)+" · "+spPageWord(pdf.numPages)+" · "+fmtBytes(file.size)+"</p>"+sp4FindingsHtml(findings)+
'<p style="font-size:.85rem;opacity:.85">Honest limits: this scan reads metadata, annotations, form fields, layers and the text layer, and looks for script/attachment/GPS markers in the file structure. Markers inside compressed object streams can be missed, white-text detection follows the page drawing commands (a white background image can hide text this scan calls visible), and GPS is only reported where markers are detectable. A clean score means “nothing found by these checks”, not a guarantee.</p>';
var next=[["pdf-sanitize","Fix it: Sanitize PDF",file,file.name],
["pdf-metadata","Clear metadata only",file,file.name],
["pdf-flatten","Flatten forms & layers",file,file.name],
["auto-redact-pii","Auto-redact personal data",file,file.name]];
spResultShow({warn:score>=40,title:"Privacy scan — "+score+"/100 ("+band+")",
lines:[findings.length?findings.length+" finding(s) listed below, worst first. One-click fixes carry this same file into the tool named — nothing is uploaded.":"Nothing was found by these checks: no metadata, scripts, attachments, form values, layers or hidden text detected.",
"After fixing, run this scanner on the cleaned copy to confirm the score drops."],
next:next,againLabel:"Scan another PDF",keep:true});
fileMsg("Done — privacy scan complete: "+score+"/100 ("+band+"). Findings and one-click fixes are above.",true);
}
/* Overlap-area test (pure): fraction of the text run's box covered by
   a redaction box. Centre-point tests miss runs whose centre sits
   outside a box that still covers (and visually hides) part of them —
   the whole run stays extractable either way. */
function sp4OverlapFraction(textBox,box){
var iw=Math.min(textBox.x+textBox.w,box.x+box.w)-Math.max(textBox.x,box.x);
var ih=Math.min(textBox.yTop+textBox.h,box.yTop+box.h)-Math.max(textBox.yTop,box.yTop);
if(iw<=0||ih<=0)return 0;
var area=textBox.w*textBox.h;
return area>0?(iw*ih)/area:0;
}
function sp4RedactionVerdict(s){
var fail=s.under>0||s.piiHits>0||s.attachments>0||s.scripts;
if(fail)return "FAIL";
if(s.boxes===0&&s.textChars>=10)return "INCONCLUSIVE";
/* Scanned/image-only pages: PII can sit in the pixels where no text
   scan can see it. With no boxes there is nothing to call redacted. */
if(s.boxes===0&&s.imageOnlyPages>0)return "INCONCLUSIVE";
return "PASS";
}
async function sp4RedactionCheck(ctx){
var pdf=ctx.pdf,file=ctx.files[0],findings=[],perPage=[];
var OPS=pdfjsLib.OPS,totalBoxes=0,totalUnder=0,totalTextChars=0,remainingText=[],annotText=[],imageOnlyPages=0;
for(var p=1;p<=pdf.numPages;p++){
var d=await sp4PageData(pdf,p),boxes=[];
d.anns.forEach(function(a){
if((a.subtype==="Square"||a.subtype==="Redact"||a.subtype==="FreeText")&&a.rect)
boxes.push({x:a.rect[0],yTop:d.vp.height-a.rect[3],w:a.rect[2]-a.rect[0],h:a.rect[3]-a.rect[1],src:a.subtype+" annotation"});
});
var pageImages=0;
try{
var opl=await d.page.getOperatorList(),fillSet=false,fillAlpha=1,pathRects=[],alphaStack=[];
var ctm=[1,0,0,1,0,0],ctmStack=[];
var xform=function(x,y){return [ctm[0]*x+ctm[2]*y+ctm[4],ctm[1]*x+ctm[3]*y+ctm[5]];};
for(var i=0;i<opl.fnArray.length;i++){
var fn=opl.fnArray[i],args=opl.argsArray[i]||[];
if(fn===OPS.save){ctmStack.push(ctm.slice());alphaStack.push([fillSet,fillAlpha]);}
else if(fn===OPS.restore){if(ctmStack.length)ctm=ctmStack.pop();if(alphaStack.length){var sv=alphaStack.pop();fillSet=sv[0];fillAlpha=sv[1];}}
else if(fn===OPS.transform){var m=args;ctm=[ctm[0]*m[0]+ctm[2]*m[1],ctm[1]*m[0]+ctm[3]*m[1],ctm[0]*m[2]+ctm[2]*m[3],ctm[1]*m[2]+ctm[3]*m[3],ctm[0]*m[4]+ctm[2]*m[5]+ctm[4],ctm[1]*m[4]+ctm[3]*m[5]+ctm[5]];}
else if(fn===OPS.setFillRGBColor||fn===OPS.setFillGray||fn===OPS.setFillCMYKColor||fn===OPS.setFillColor||fn===OPS.setFillColorN)fillSet=true;
else if(fn===OPS.setFillAlpha)fillAlpha=(typeof args[0]==="number"?args[0]:1);
else if(fn===OPS.constructPath){
pathRects=[];
var ops=args[0]||[],coords=args[1]||[],ci=0,pts=[];
for(var oi=0;oi<ops.length;oi++){
if(ops[oi]===OPS.rectangle){var rx=coords[ci],ry=coords[ci+1],rw=coords[ci+2],rh=coords[ci+3];ci+=4;pts.push(xform(rx,ry),xform(rx+rw,ry),xform(rx,ry+rh),xform(rx+rw,ry+rh));}
else if(ops[oi]===OPS.moveTo||ops[oi]===OPS.lineTo){pts.push(xform(coords[ci],coords[ci+1]));ci+=2;}
else if(ops[oi]===OPS.curveTo){pts.push(xform(coords[ci+4],coords[ci+5]));ci+=6;}
else if(ops[oi]===OPS.curveTo2||ops[oi]===OPS.curveTo3){pts.push(xform(coords[ci+2],coords[ci+3]));ci+=4;}
}
if(pts.length){var xs=pts.map(function(q){return q[0];}),ys=pts.map(function(q){return q[1];});var bx=Math.min.apply(null,xs),by=Math.min.apply(null,ys);pathRects.push({x:bx,y:by,w:Math.max.apply(null,xs)-bx,h:Math.max.apply(null,ys)-by});}
}
else if(fn===OPS.paintImageXObject||fn===OPS.paintInlineImageXObject||fn===OPS.paintImageMaskXObject)pageImages++;
else if(fn===OPS.fill||fn===OPS.eoFill||fn===OPS.fillStroke||fn===OPS.eoFillStroke){
/* Any opaque filled rect can be a redaction box (black, white or
   coloured) — except a near-full-page rect, which is a page
   background, not a box over part of the page. */
if(fillSet&&fillAlpha>=0.95)pathRects.forEach(function(r){
if(r.w>8&&r.h>5&&r.w*r.h<0.9*d.vp.width*d.vp.height)
boxes.push({x:r.x,yTop:d.vp.height-(r.y+r.h),w:r.w,h:r.h,src:"opaque filled box"});
});
pathRects=[];
}
}
}catch(e){}
var under=[],chars=0;
d.items.forEach(function(it){
if(!it.str)return;chars+=it.str.replace(/\s/g,"").length;
remainingText.push(it.str);
if(!it.str.trim())return;
var b=sp4ItemBox(it,d.vp.height);
boxes.forEach(function(box){
if(sp4OverlapFraction(b,box)>=0.05)
under.push({text:it.str.slice(0,60),src:box.src});
});
});
d.anns.forEach(function(a){
[a.contents,a.title,a.fieldValue,a.url,a.unsafeUrl].forEach(function(v){
if(v&&String(v).trim())annotText.push(String(v));
});
});
totalBoxes+=boxes.length;totalUnder+=under.length;totalTextChars+=chars;
if(chars<10&&pageImages>0)imageOnlyPages++;
perPage.push({page:p,boxes:boxes.length,under:under,chars:chars,anns:d.anns.length});
if(under.length)findings.push({sev:"critical",title:"Page "+p+": extractable text under redaction box(es)",
detail:under.length+" text run(s) can still be copied out from under a box, e.g. “"+under[0].text+"”. This redaction is visual only.",
fix:"Re-redact with Secure PDF Redaction or Auto-Redact PII, which remove the text itself."});
}
var meta=null;try{meta=await pdf.getMetadata();}catch(e2){}
var info=(meta&&meta.info)||{};
var metaFields=["Title","Author","Subject","Keywords","Creator","Producer"].filter(function(k){return info[k]&&String(info[k]).trim();});
if(metaFields.length)findings.push({sev:"medium",title:"Metadata leftovers",
detail:metaFields.map(function(k){return k+": "+String(info[k]).slice(0,60);}).join(" · "),
fix:"Clear metadata (PDF Metadata) or sanitize before sharing."});
var attNames=[];try{var atts=await pdf.getAttachments();attNames=atts?Object.keys(atts):[];}catch(e3){}
if(attNames.length)findings.push({sev:"high",title:"Embedded file(s) still attached",
detail:attNames.join(", ")+" — attachments are not touched by drawing boxes on pages.",fix:"Sanitize PDF removes attachments."});
var raw=sp4RawMarkers(ctx.fileBytes);
if(raw.js||raw.openAction)findings.push({sev:"high",title:"Script / open-action leftovers",
detail:"Script or automatic-action markers remain in the file structure.",fix:"Sanitize PDF."});
/* PII still readable anywhere — page text, metadata, annotations —
   means the copy is not safe to share as redacted, boxes or not. */
var metaText=metaFields.map(function(k){return String(info[k]);}).join("\n");
var xmpText="",hasXmp=false;
try{
if(meta&&meta.metadata){hasXmp=true;
var all=meta.metadata.getAll?meta.metadata.getAll():{};
xmpText=Object.keys(all||{}).map(function(k){return String(all[k]);}).join("\n");}
}catch(eXmp){}
var piiSources=[["remaining page text",remainingText.join(" ")],
["metadata",metaText],["XMP metadata",xmpText],["annotations",annotText.join("\n")]];
var piiHits=[];
piiSources.forEach(function(src){
var structured=sp4DetectPii(src[1]);
structured.forEach(function(h){piiHits.push({source:src[0],label:h.label,value:h.value});});
sp4DetectContext(src[1]).forEach(function(h){
var clash=structured.some(function(k){return h.start<k.end&&k.start<h.end;});
if(!clash)piiHits.push({source:src[0],label:h.label,value:h.value});
});
});
if(hasXmp)findings.push({sev:"medium",title:"XMP metadata stream remains",
detail:"An XMP packet travels with the file and can carry author, tool and history details"+(xmpText?" (its values were PII-scanned above)":"")+".",
fix:"Sanitize PDF or Auto-Redact PII strips XMP from the copy."});
if(piiHits.length){
var bySrc={};
piiHits.forEach(function(h){bySrc[h.source]=(bySrc[h.source]||0)+1;});
findings.push({sev:"critical",title:"Personal data still readable ("+piiHits.length+" hit(s))",
detail:Object.keys(bySrc).map(function(k){return bySrc[k]+" in "+k;}).join(", ")+
". Examples (masked): "+piiHits.slice(0,5).map(function(h){return h.label+" "+sp4Mask(h.value)+" ("+h.source+")";}).join(" · ")+
". A redacted copy must be PII-clean, not just boxed.",
fix:"Re-redact with Auto-Redact PII or Secure PDF Redaction, clear metadata, and remove annotations, then check the new copy."});
}
var annTotal=perPage.reduce(function(s,x){return s+x.anns;},0);
if(annTotal)findings.push({sev:"low",title:"Annotations remain ("+annTotal+")",
detail:"Comments/highlights/links/form widgets can carry text the boxes do not cover.",fix:"Remove PDF Annotations or Sanitize PDF."});
var verdict=sp4RedactionVerdict({under:totalUnder,piiHits:piiHits.length,
attachments:attNames.length,scripts:!!(raw.js||raw.openAction),
boxes:totalBoxes,textChars:totalTextChars,imageOnlyPages:imageOnlyPages});
if(imageOnlyPages)findings.push({sev:"medium",title:"Scanned / image-only page(s): "+imageOnlyPages,
detail:"These pages carry no text layer, so personal data inside the page picture cannot be seen by a text scan"+(totalBoxes?" — boxes were detected, but pixel-level removal is beyond any checker":" and no redaction boxes were detected on them")+".",
fix:"Run Auto-Redact PII and use its OCR scan on the scanned pages, then check that copy; eyeball the pages too."});
var inconclusive=verdict==="INCONCLUSIVE";
if(inconclusive)findings.push({sev:"medium",title:"No redaction boxes detected, but a text layer remains",
detail:totalTextChars.toLocaleString()+" extractable characters and no black box or redaction annotation was found, so there is nothing here this checker can call redacted. If boxes were drawn as images or paths it cannot recognise, it cannot prove removal either.",
fix:"If this file was meant to be redacted, re-do it with Secure PDF Redaction and check that copy."});
if(verdict==="PASS"&&totalBoxes===0&&totalTextChars<10)
findings.push({sev:"info",title:"No text layer found",
detail:"Pages carry no extractable text (typical of a picture rebuild)."+(metaFields.length?" Metadata leftovers above still need clearing before sharing.":" No metadata/attachment/script leftovers were found."),
fix:"Still eyeball every page: this checker cannot prove what the pixels show."});
findings.sort(function(a,b){return sp4SevRank(a.sev)-sp4SevRank(b.sev);});
$("fileResult").innerHTML='<p class="mono" style="font-size:.95rem"><strong>Redaction verdict: '+verdict+"</strong> · "+esc(file.name)+" · "+
spPageWord(pdf.numPages)+" · "+totalBoxes+" box(es) detected · "+totalUnder+" extractable run(s) under boxes</p>"+
'<div style="overflow-x:auto"><table style="border-collapse:collapse;font-size:.88rem;min-width:320px"><tr><th style="text-align:left;padding:4px 8px">Page</th><th style="text-align:left;padding:4px 8px">Boxes</th><th style="text-align:left;padding:4px 8px">Text under boxes</th><th style="text-align:left;padding:4px 8px">Extractable chars</th></tr>'+
perPage.map(function(x){return "<tr><td style=\"padding:4px 8px\">"+x.page+"</td><td style=\"padding:4px 8px\">"+x.boxes+"</td><td style=\"padding:4px 8px\">"+(x.under.length?"⛔ "+x.under.length:"0")+"</td><td style=\"padding:4px 8px\">"+x.chars.toLocaleString()+"</td></tr>";}).join("")+"</table></div>"+
sp4FindingsHtml(findings)+
'<p style="font-size:.85rem;opacity:.85">Honest limits: this checker proves extractable text under detected boxes, leftover metadata/XMP, attachments and scripts, and scans the remaining text, metadata, XMP and annotations for personal data including labelled/honorific names and PIN-code addresses. It cannot prove pixel-level removal — text burned into a scanned page image (use Auto-Redact PII\u2019s OCR scan for those), boxes drawn in ways it does not recognise, and content in compressed object streams are beyond it. Always eyeball the final pages too.</p>';
var passLeftovers=[];
if(metaFields.length)passLeftovers.push("metadata ("+metaFields.join(", ")+")");
if(hasXmp)passLeftovers.push("an XMP metadata stream");
if(annTotal)passLeftovers.push(annTotal+" annotation(s)");
spResultShow({warn:verdict!=="PASS"||passLeftovers.length>0,title:"Redaction check — "+verdict+(verdict==="PASS"&&passLeftovers.length?" (with warnings)":""),
lines:[verdict==="PASS"?(passLeftovers.length
  ?"No extractable text was found under the detected boxes and the remaining text, metadata and annotations are PII-clean, so the redaction itself passes — but leftovers remain: "+passLeftovers.join(" and ")+". Clear those before sharing (findings below). Pixel-level proof is beyond any checker — eyeball the pages too."
  :"No extractable text was found under the detected boxes, the remaining text, metadata and annotations are PII-clean, and no attachment or script leftovers were found. Pixel-level proof is beyond any checker — eyeball the pages before sharing."):
verdict==="FAIL"?"Do not share this copy as redacted. The findings below name exactly what is still extractable, page by page.":
"Nothing here could be confirmed as redacted. See the findings below before sharing."],
next:[["pdf-secure-redact","Redact for real instead",file,file.name],
["auto-redact-pii","Auto-redact personal data",file,file.name],
["pdf-sanitize","Sanitize leftovers",file,file.name]],
againLabel:"Check another PDF",keep:true});
fileMsg("Done — redaction verdict: "+verdict+". Per-page findings are above.",true);
}
async function sp4RemoveRestrictions(ctx){
var file=ctx.files[0],bytes=ctx.fileBytes;
var pw=(($("fpText")&&$("fpText").value)||"");
var encrypted=typeof pdfBytesHasEncrypt==="function"&&pdfBytesHasEncrypt(bytes);
if(!encrypted){
spResultShow({warn:true,title:"Nothing to remove — this PDF has no restrictions",
lines:["Checked "+esc(file.name)+" ("+fmtBytes(file.size)+"): there is no encryption dictionary, so no owner-password restrictions (printing/copying/editing blocks) are set on it. No copy was made.",
"Want to add restrictions or a real open password instead? Protect PDF does both."],
next:[["pdf-protect","Protect / restrict it instead",file,file.name],
["pdf-privacy-scan","Privacy-scan it",file,file.name]],
againLabel:"Check another PDF",keep:true});
fileMsg("Nothing to remove — no restrictions on this PDF. See the card above.",true);return;
}
var name=spOutName(file,"restrictions-removed");
try{
var out=await qpdfRun(["--password="+pw,"/in.pdf","--decrypt","/out.pdf"],bytes.slice(),[pw]);
var blob=ctx.stagePdf(out,name);
var pages=0;try{var doc=await PDFLib.PDFDocument.load(out.slice(),{updateMetadata:false});pages=doc.getPageCount();}catch(e){}
var still=typeof pdfBytesHasEncrypt==="function"&&pdfBytesHasEncrypt(out);
spResultShow({warn:still,title:(pw?"Restrictions removed with your password":"Restrictions-only — removed without a password")+" — "+name+" is ready",
lines:[(pages?spPageWord(pages)+" · ":"")+fmtBytes(file.size)+" → "+fmtBytes(blob.size)+". "+
(pw?"The password you supplied opened the file, so the copy carries no encryption and no permission blocks.":
"Diagnosis: this file had owner-password restrictions (printing/copying/editing blocks) but an empty open password — it opened for anyone, the blocks were only honoured by polite readers. The copy has no encryption and no permission blocks, losslessly: text stays selectable."),
still?"Note: an encryption marker is still present in the copy — test it before relying on it.":
"Checked here: no encryption is left on the copy. Only remove restrictions from files you own or are authorised to change — this tool cannot tell whose file it is."],
carryBlob:blob,carryName:name,againLabel:"Process another PDF",keep:true});
fileMsg("Done — "+name+" is ready: tap the Download button below. No restrictions on the copy.",true);
}catch(qe){
if(qe&&qe.qpdfExit!==undefined){
if(!pw)throw new Error("Diagnosis: this PDF needs a password — it has a real open (user) password, not just restrictions, so there is nothing to remove without it. Type the open or owner password above and run again, or use Unlock PDF. Nothing was changed, and this tool cannot guess or crack passwords.");
throw new Error(sp4QpdfMessage(qe,"unlock")+" If that was the owner password, check it again — either password works here when it is correct.");
}
throw new Error("The password engine (a one-time ~1.3 MB download) couldn't load — check your connection and try again. Nothing was changed.");
}
}
function ensurePdfJsWorker(){
  if(typeof pdfjsLib==="undefined")return;
  if(!pdfjsLib.GlobalWorkerOptions.workerSrc)pdfjsLib.GlobalWorkerOptions.workerSrc="/assets/vendor/pdf.worker.min.js"+(window.__SPV?"?v="+window.__SPV:"");
}
/* No boot-time call: reading pdfjsLib here forced a synchronous 313 KB
   XHR + eval of PDF.js on every page load (Lighthouse "deprecated API:
   synchronous XMLHttpRequest"), PDF tool or not. vendor-lazy.js now sets
   workerSrc the moment PDF.js actually loads. */
async function runPdfTool(mode,files){
  window.__SPB1_CANCEL=false;
  if(mode==="jpg"||mode==="png"||mode==="webp"){var fmtEl=$("fpText");if(fmtEl&&fmtEl.tagName==="SELECT")mode=fmtEl.value;}
  var PD=PDFLib.PDFDocument;
  async function loadFirst(){return await loadPdfForEdit(files[0]);}
  function stagePdf(bytes,name,opts){var blob=new Blob([verifyPdfBytes(bytes)],{type:"application/pdf"});dlBlob(blob,name,opts);return blob;}
  async function saveDoc(doc,name,opts){return stagePdf(await doc.save(),name,opts);}
  /* Stamp family helpers (Batch 1 parity): shared option readers so
     Page Numbers, Watermark, Bates, Headers & Footers and Flip read
     their controls the same way and fail with named, plain errors. */
  function stVal(id){var e=$(id);return e?String(e.value==null?"":e.value):"";}
  function stCheck(id){var e=$(id);return !!(e&&e.checked);}
  function stNum(id,def,min,max){var n=parseFloat(stVal(id));if(isNaN(n))n=def;return Math.min(max,Math.max(min,n));}
  function stColor(id,def){var v=stVal(id).trim();var m=v.match(/^#([0-9a-fA-F]{6})$/);if(!m)v=def;m=v.match(/^#([0-9a-fA-F]{6})$/);var n=parseInt(m[1],16);return PDFLib.rgb(((n>>16)&255)/255,((n>>8)&255)/255,(n&255)/255);}
  async function stFont(doc,id,def){var k=stVal(id)||def;var map={"helvetica":PDFLib.StandardFonts.Helvetica,"helvetica-bold":PDFLib.StandardFonts.HelveticaBold,"times":PDFLib.StandardFonts.TimesRoman,"times-bold":PDFLib.StandardFonts.TimesRomanBold,"courier":PDFLib.StandardFonts.Courier,"courier-bold":PDFLib.StandardFonts.CourierBold};return await doc.embedFont(map[k]||map[def]);}
  function stRoman(n){if(!(n>=1&&n<=3999))return String(n);var t=[[1000,"m"],[900,"cm"],[500,"d"],[400,"cd"],[100,"c"],[90,"xc"],[50,"l"],[40,"xl"],[10,"x"],[9,"ix"],[5,"v"],[4,"iv"],[1,"i"]],out="";t.forEach(function(p){while(n>=p[0]){out+=p[1];n-=p[0];}});return out;}
  /* Anchor point for a position name on a page of size s, for a mark
     w wide and h tall whose drawing origin is its bottom-left corner.
     margin is the distance from the nearest edge. */
  function stXY(pos,s,w,h,margin){
    var x=pos.indexOf("left")>=0?margin:pos.indexOf("right")>=0?s.width-w-margin:(s.width-w)/2;
    var y=pos.indexOf("top")>=0?s.height-h-margin:pos.indexOf("middle")>=0||pos==="center"?(s.height-h)/2:margin;
    return {x:Math.max(0,Math.min(Math.max(0,s.width-w),x)),y:Math.max(0,Math.min(Math.max(0,s.height-h),y))};
  }
  function stMirrorPos(pos){return pos.indexOf("left")>=0?pos.replace("left","right"):pos.indexOf("right")>=0?pos.replace("right","left"):pos;}
  /* Page range text -> Set-like map of 1-based pages, or null for all.
     Bad input throws naming the token (spParsePages already does). */
  function stRange(spec,total,label){
    spec=String(spec||"").trim();if(!spec)return null;
    var parsed=spParsePages(spec,total);
    if(parsed.error)throw new Error((label||"Pages")+": "+parsed.error);
    if(!parsed.pages.length)throw new Error((label||"Pages")+": type page numbers like 1,3-5, or leave it blank for all pages.");
    var set={};parsed.pages.forEach(function(n){set[n]=1;});return set;
  }
  function stIsPdf(f){return !!f&&(f.type==="application/pdf"||/\.pdf$/i.test(f.name||""));}
  /* ===== Batch B1 shared split engines (dedicated tools + unified
     Split PDF variant modes call the same code) ===== */
  function b1CancelUI(label){
    window.__SPB1_CANCEL=false;
    var fr=$("fileResult");
    if(fr)fr.innerHTML='<p class="mono" style="font-size:.9rem">'+esc(label)+' <button type="button" class="act2" id="spB1Cancel">Cancel</button></p>';
    var b=$("spB1Cancel");
    if(b)b.addEventListener("click",function(){window.__SPB1_CANCEL=true;b.disabled=true;b.textContent="Cancelling…";});
  }
  function b1CheckCancel(){
    if(window.__SPB1_CANCEL)throw new Error("Cancelled — no file was made and your original is unchanged. Press the button again when you are ready.");
  }
  async function b1StageParts(parts,zipName,title,extraLines){
    /* parts: [{name,pages,bytes}] — each part gets its own Download
       button (up to 12) and all of them ship together in a ZIP. */
    if(parts.length===1){
      var one=stagePdf(parts[0].bytes,parts[0].name);
      spResultShow({title:title,lines:[parts[0].name+" — "+spPageWord(parts[0].pages.length)+" ("+spCompactPages(parts[0].pages)+") · "+fmtBytes(one.size)+"."].concat(extraLines||[]),
        carryBlob:one,carryName:parts[0].name});
      return one;
    }
    if(typeof JSZip==="undefined")throw new Error("The ZIP engine didn't load — reload the page.");
    var zip=new JSZip();
    parts.forEach(function(p){zip.file(p.name,p.bytes);});
    var zb=await zip.generateAsync({type:"blob"});
    if(parts.length<=12)parts.forEach(function(p){stagePdf(p.bytes,p.name);});
    dlBlob(zb,zipName,{label:"⬇ Download all "+parts.length+" files ("+zipName+", "+fmtBytes(zb.size)+")"});
    var lines=parts.slice(0,12).map(function(p){
      return "<strong>"+esc(p.name)+"</strong> — "+spPageWord(p.pages.length)+" ("+esc(spCompactPages(p.pages))+") · "+fmtBytes(p.bytes.length);
    });
    if(parts.length>12)lines.push("…and "+(parts.length-12)+" more files in the ZIP.");
    lines.push(parts.length<=12?"Download each file on its own, or all together as "+esc(zipName)+".":"All "+parts.length+" files are inside "+esc(zipName)+".");
    spResultShow({title:title,lines:lines.concat(extraLines||[])});
    return zb;
  }
  async function b1BuildParts(srcDoc,partSpecs){
    var out=[];
    for(var i=0;i<partSpecs.length;i++){
      b1CheckCancel();
      var nd=await PDFLib.PDFDocument.create();
      var cps=await nd.copyPages(srcDoc,partSpecs[i].pages.map(function(n){return n-1;}));
      cps.forEach(function(pg){nd.addPage(pg);});
      out.push({name:partSpecs[i].name,pages:partSpecs[i].pages,bytes:await nd.save()});
    }
    return out;
  }
  async function b1SplitBySize(file,srcDoc,target){
    if(!target)throw new Error("Type a target size per part (or pick a preset), like 2 MB or 500 KB.");
    b1CancelUI("Packing pages into parts under "+SPB1.sizeLabel(target)+"…");
    async function buildPart(idxs){
      var nd=await PDFLib.PDFDocument.create();
      var cps=await nd.copyPages(srcDoc,idxs);cps.forEach(function(pg){nd.addPage(pg);});
      return await nd.save();
    }
    var groups=[],cur=[],over=[];
    for(var i=0;i<srcDoc.getPageCount();i++){
      b1CheckCancel();
      var trial=cur.concat([i]),tb=await buildPart(trial);
      if(tb.length<=target||!cur.length){cur=trial;if(tb.length>target)over.push(i+1);}
      else{groups.push(cur);cur=[i];if((await buildPart(cur)).length>target)over.push(i+1);}
    }
    if(cur.length)groups.push(cur);
    var base=spBaseName(file.name);
    var specs=groups.map(function(g,i){
      return {name:base+"-part-"+(i+1)+"-pages-"+(g[0]+1)+"-"+(g[g.length-1]+1)+".pdf",
              pages:g.map(function(n){return n+1;})};
    });
    var parts=await b1BuildParts(srcDoc,specs);
    var extra=over.length?["⚠ Page(s) "+over.join(", ")+" alone exceed "+SPB1.sizeLabel(target)+" — each ships as its own part, because a page cannot be split further without re-rendering it. Try Compress PDF on that page's part."]:[];
    await b1StageParts(parts,base+"-split-by-size.zip",
      "Split "+spPageWord(srcDoc.getPageCount())+" into "+parts.length+" part(s) under "+SPB1.sizeLabel(target),extra);
    fileMsg("Done — your "+parts.length+" part(s) are ready: tap a Download button below to save them.",true);
  }
  async function b1PdfJsDoc(file){
    if(typeof pdfjsLib==="undefined")throw new Error("PDF.js didn't load — check your connection and reload.");
    ensurePdfJsWorker();
    var bytes=await pdfReadBytes(file);
    try{return await pdfjsLib.getDocument({data:bytes.slice()}).promise;}
    catch(e){
      if(e&&(e.name==="PasswordException"||/password/i.test(e.message||"")))
        throw new Error("This PDF is password-protected. Unlock it first (Unlock PDF, with its password), then use this tool on the unlocked copy.");
      throw new Error("Couldn't read this file as a PDF — it may be damaged. Try Repair PDF, or choose a different copy.");
    }
  }
  async function b1SplitByText(file,opts){
    var terms=SPB1.parseTerms(opts.termsRaw);
    if(!terms.length)throw new Error("Type the text to search for first — comma-separated for several terms, like invoice, receipt.");
    b1CancelUI("Searching pages for "+terms.map(function(x){return "“"+x+"”";}).join(", ")+"…");
    var pdf=await b1PdfJsDoc(file);
    try{
      var texts=[],chars=0,empty=[];
      for(var p=1;p<=pdf.numPages;p++){
        b1CheckCancel();
        var pg=await pdf.getPage(p),tc=await pg.getTextContent();
        var text=tc.items.map(function(it){return it.str;}).join(" ");
        texts.push(text);
        var pc=text.replace(/\s/g,"").length;chars+=pc;if(pc===0)empty.push(p);
      }
      if(chars<10){spScannedShow(file,pdf.numPages);return;}
      var matched=SPB1.matchPages(texts,terms,{regex:opts.regex,caseSensitive:opts.caseSensitive});
      if(matched.error)throw new Error(matched.error);
      if(!matched.hits.length)throw new Error("No page contains "+terms.map(function(x){return "“"+x+"”";}).join(" or ")+" — checked all "+spPageWord(pdf.numPages)+" of "+file.name+". "+(opts.regex?"The pattern is a regular expression; check it matches plain page text.":"Search is exact text; try a shorter term, or turn on Regular expression for patterns."));
      var srcDoc=await loadPdfForEdit(file),base=spBaseName(file.name);
      var emptyNote=spEmptyPagesNote(empty,pdf.numPages);
      if(opts.mode==="atmatch"){
        var sections=SPB1.textSections(matched.hits,pdf.numPages,opts.pre||"keep");
        var specs=sections.map(function(s,i){
          return {name:base+"-section-"+(i+1)+"-pages-"+spCompactPages(s.pages)+".pdf",pages:s.pages};
        });
        var parts=await b1BuildParts(srcDoc,specs);
        var extra=["A new file starts on every matching page ("+matched.hits.join(", ")+") and runs until the next match. Pages were copied untouched — text stays selectable."];
        if(emptyNote)extra.push(emptyNote);
        await b1StageParts(parts,base+"-split-by-text.zip",
          "Split at "+matched.hits.length+" match(es) into "+parts.length+" file(s)",extra);
        fileMsg("Done — your "+parts.length+" file(s) are ready: tap a Download button below to save them.",true);
        return;
      }
      if(opts.out==="each"){
        var specs2=matched.hits.map(function(pg){
          return {name:base+"-page-"+pg+".pdf",pages:[pg]};
        });
        var parts2=await b1BuildParts(srcDoc,specs2);
        var extra2=[matched.hits.length+" of "+spPageWord(pdf.numPages)+" contain the search text: pages "+matched.hits.join(", ")+"."];
        if(emptyNote)extra2.push(emptyNote);
        await b1StageParts(parts2,base+"-matching-pages.zip",
          "Kept "+spPageWord(matched.hits.length)+" as separate files",extra2);
        fileMsg("Done — your "+parts2.length+" file(s) are ready: tap a Download button below to save them.",true);
        return;
      }
      var nd=await PDFLib.PDFDocument.create();
      var cps=await nd.copyPages(srcDoc,matched.hits.map(function(n){return n-1;}));
      cps.forEach(function(pg){nd.addPage(pg);});
      var name=spOutName(file,"matching-pages"),blob=await saveDoc(nd,name);
      var lines=[matched.hits.length+" of "+spPageWord(pdf.numPages)+" contain "+terms.map(function(x){return "“"+esc(x)+"”";}).join(" or ")+": pages "+matched.hits.join(", ")+" · "+fmtBytes(file.size)+" → "+fmtBytes(blob.size)+". Pages were copied untouched — text stays selectable."];
      if(emptyNote)lines.push(emptyNote);
      spResultShow({title:"Kept "+spPageWord(matched.hits.length)+" — "+name+" is ready",lines:lines,carryBlob:blob,carryName:name});
      fileMsg("Done — "+name+" is ready: tap the Download button below to save it.",true);
    }finally{try{pdf.destroy();}catch(e){}}
  }
  async function b1SplitByBookmark(file,opts){
    b1CancelUI("Reading bookmarks…");
    var pdf=await b1PdfJsDoc(file);
    try{
      var outline=null;
      try{outline=await pdf.getOutline();}catch(eO){}
      if(!outline||!outline.length)throw new Error("This PDF has no bookmarks (outline) to split on. Bookmarks are the entries in a PDF reader's sidebar — if this file never had any, split by text search or into page-range chunks instead.");
      async function resolve(items){
        var out=[];
        for(var i=0;i<(items||[]).length;i++){
          var it=items[i],dest=it.dest,pIdx=-1;
          try{
            if(typeof dest==="string")dest=await pdf.getDestination(dest);
            if(Array.isArray(dest)&&dest[0])pIdx=await pdf.getPageIndex(dest[0]);
          }catch(eD){}
          out.push({title:String(it.title||"Section").trim()||"Section",page:pIdx,
                    children:await resolve(it.items)});
        }
        return out;
      }
      var tree=await resolve(outline);
      var maxLevel=opts.level==="all"?99:parseInt(opts.level,10)||1;
      var marks=SPB1.flattenOutline(tree,maxLevel);
      if(!marks.length)throw new Error("The bookmarks in this PDF could not be resolved to pages — its outline points somewhere PDF.js cannot follow.");
      var partSpecs0=SPB1.bookmarkParts(marks,pdf.numPages,opts.pre||"keep");
      if(!partSpecs0.length)throw new Error("No bookmark lands on a page in this PDF, so there is nothing to split.");
      var usedNames={};
      var specs=partSpecs0.map(function(s,i){
        var clean=(s.title.replace(/[\\/:*?"<>|]/g," ").replace(/\s+/g," ").trim().slice(0,60))||("section-"+(i+1));
        var name=clean+".pdf",n=2;
        while(usedNames[name]){name=clean+" ("+(n++)+").pdf";}
        usedNames[name]=1;
        return {name:name,pages:s.pages,title:s.title};
      });
      var srcDoc=await loadPdfForEdit(file);
      var parts=await b1BuildParts(srcDoc,specs);
      var lvlText=maxLevel===1?"top-level bookmarks":maxLevel===2?"bookmarks down to level 2":"bookmarks at every level";
      await b1StageParts(parts,"split-by-bookmarks.zip",
        "Split into "+parts.length+" section(s) at the "+lvlText,
        ["Parts are named from their bookmark titles. Pages before the first bookmark: "+(opts.pre==="attach"?"attached to the first section.":opts.pre==="drop"?"left out of every file, as chosen.":"kept as a first part.")]);
      fileMsg("Done — split at "+parts.length+" bookmark section(s): tap a Download button below to save them.",true);
    }finally{try{pdf.destroy();}catch(e){}}
  }

  if(mode==="fontinspect"||mode==="screenshot"){
    if(typeof pdfjsLib==="undefined")throw new Error("PDF.js didn't load — check your connection and reload.");
    ensurePdfJsWorker();
    var pdata42=(await pdfReadBytes(files[0])).slice();
    var rawFonts=sp4RawFonts(pdata42); /* before pdf.js detaches the buffer */
    var pdoc42;
    try{pdoc42=await pdfjsLib.getDocument({data:pdata42}).promise;}
    catch(e42){
      if(e42&&(e42.name==="PasswordException"||/password/i.test(e42.message||"")))throw new Error("This PDF is password-protected. Unlock it first, then use this tool on the unlocked copy.");
      throw new Error("Couldn't read this file as a PDF — it may be damaged. Try Repair PDF, or choose a different copy.");
    }
    try{
      if(mode==="fontinspect"){
        var fonts42={},textChars=0;
        for(var fp=1;fp<=pdoc42.numPages;fp++){
          var pg42=await pdoc42.getPage(fp);
          var tc42=await pg42.getTextContent();
          tc42.items.forEach(function(it){textChars+=(it.str||"").replace(/\s/g,"").length;});
          try{await pg42.getOperatorList();}catch(eOp){}
          var objs42=(pg42.commonObjs&&pg42.commonObjs._objs)||{};
          Object.keys(objs42).forEach(function(k){
            var o=objs42[k];
            if(o&&o.name&&typeof o.name==="string"){var nm=String(o.name);fonts42[nm]=fonts42[nm]||{pages:{}};fonts42[nm].pages[fp]=1;}
          });
        }
        var fnames=rawFonts.length?rawFonts:Object.keys(fonts42).sort();
        var flines=[];
        if(fnames.length){
          flines.push("Fonts used: "+fnames.length+" across "+spPageWord(pdoc42.numPages)+".","");
          fnames.forEach(function(nm){
            var pages42=fonts42[nm]?Object.keys(fonts42[nm].pages):[];
            flines.push("• "+nm+" — "+sp4FontNote(nm)+(pages42.length?" · seen on page(s) "+pages42.join(", "):""));
          });
          flines.push("","A name like ABCDEF+Helvetica is an embedded subset: only the characters actually used are stored in the file. Standard fonts (Helvetica, Times, Courier…) are built into PDF readers, so they are not embedded — the file stays small and every reader can show them.");
        }else if(textChars>0){
          flines.push("Couldn't list the fonts in this PDF.","",
            "The file has readable text ("+textChars+" characters), so it does use fonts — but they are stored in a compressed part of the file this inspector cannot read. That is a limit of the check, not a fault in your file. The PDF Inspector gives the structural view.");
        }else{
          flines.push("No fonts to list — and no readable text either.","",
            "This looks like a scanned or image-only PDF: pages are pictures, so there are no font programs to inspect. Run OCR first if you need the words as text.");
        }
        $("fileResult").innerHTML='<pre class="mono" style="white-space:pre-wrap;font-size:.88rem;background:var(--code-bg);border-radius:10px;padding:14px">'+esc(flines.join("\n"))+"</pre>";
        spResultShow({warn:!fnames.length,title:fnames.length?("Fonts in "+files[0].name+": "+fnames.length):"Font check finished",
          lines:[fnames.length?(fnames.join(", ")+" · "+spPageWord(pdoc42.numPages)+" · "+fmtBytes(files[0].size)+". Details below."):
                 (textChars>0?"The file has text but its font list is stored compressed, so it couldn't be read here. Details below.":"No readable text and no fonts — this looks like a scanned, image-only PDF.")],
          carryBlob:files[0],carryName:files[0].name});
        fileMsg("Done — fonts inspected locally.",true); return;
      }
      var spage=parseInt(($("fpText")&&$("fpText").value)||"1",10);
      if(!(spage>=1&&spage<=pdoc42.numPages))throw new Error("Page "+(isNaN(spage)?"?":spage)+" isn't in this PDF — it has "+spPageWord(pdoc42.numPages)+". Choose a page from the strip above.");
      var spageObj=await pdoc42.getPage(spage);
      var svp=spageObj.getViewport({scale:2});
      var scanvas=document.createElement("canvas");scanvas.width=Math.max(1,Math.round(svp.width));scanvas.height=Math.max(1,Math.round(svp.height));
      var sctx42=scanvas.getContext("2d");sctx42.fillStyle="#ffffff";sctx42.fillRect(0,0,scanvas.width,scanvas.height);
      await spageObj.render({canvasContext:sctx42,viewport:svp}).promise;
      var rx=parseFloat(($("fpRx")&&$("fpRx").value)||"0")||0,ry=parseFloat(($("fpRy")&&$("fpRy").value)||"0")||0;
      var rw=parseFloat(($("fpRw")&&$("fpRw").value)||"100")||100,rh=parseFloat(($("fpRh")&&$("fpRh").value)||"100")||100;
      rx=Math.max(0,Math.min(99,rx));ry=Math.max(0,Math.min(99,ry));rw=Math.max(1,Math.min(100-rx,rw));rh=Math.max(1,Math.min(100-ry,rh));
      var cropC=document.createElement("canvas");
      cropC.width=Math.max(1,Math.round(scanvas.width*rw/100));cropC.height=Math.max(1,Math.round(scanvas.height*rh/100));
      cropC.getContext("2d").drawImage(scanvas,scanvas.width*rx/100,scanvas.height*ry/100,scanvas.width*rw/100,scanvas.height*rh/100,0,0,cropC.width,cropC.height);
      var sblob=await new Promise(function(res){cropC.toBlob(res,"image/png");});
      if(!sblob)throw new Error("This browser could not produce the screenshot PNG.");
      var shotName=spBaseName(files[0].name)+"-page-"+spage+".png";
      dlBlob(sblob,shotName);
      var surl=URL.createObjectURL(sblob);
      $("fileResult").innerHTML='<p class="mono" style="font-size:.9rem">Page '+spage+' of '+pdoc42.numPages+' · region ('+rx+'%, '+ry+') · '+rw+'% × '+rh+'% of the page at 2× render · '+cropC.width+'×'+cropC.height+' px</p><img src="'+surl+'" alt="Captured region of PDF page '+spage+'" style="max-width:100%;border-radius:12px;border:2px solid var(--ink)">';
      spResultShow({title:"Captured page "+spage+" — "+shotName+" is ready",
        lines:["Region "+rw+"% × "+rh+"% of the page, starting at "+rx+"% from the left and "+ry+"% from the top · "+cropC.width+"×"+cropC.height+" px · "+fmtBytes(sblob.size)+". The capture is shown below so you can check it before downloading."],
        carryBlob:files[0],carryName:files[0].name});
      fileMsg("Done — "+shotName+" is ready: tap the Download button below to save it.",true); return;
    }finally{try{pdoc42.destroy();}catch(e){}}
  }
  if(mode==="merge"){
    var out=await PDFLib.PDFDocument.create();
    var inPages=0,inBytes=0,mergeLines=[],mergeMeta=null;
    var unifyName=(($("fpMergeSize")&&$("fpMergeSize").value)||"keep");
    var unifyPt=unifyName==="keep"?null:SPB2.pageSizePt(unifyName,
      ($("fpMergeCustomW")&&$("fpMergeCustomW").value),($("fpMergeCustomH")&&$("fpMergeCustomH").value),
      ($("fpMergeUnit")&&$("fpMergeUnit").value)||"mm");
    if(unifyName!=="keep"&&!unifyPt)throw new Error("That custom page size is not usable — width and height must each be between about 25 mm and 1.5 m. Check the custom size boxes.");
    var unifyFit=(($("fpMergeFit")&&$("fpMergeFit").value)||"fit");
    var unifyMargin=Math.max(0,Math.min(50,parseFloat(($("fpMergeMargin")&&$("fpMergeMargin").value)||"0")||0))*72/25.4;
    var keepOrient=!($("fpMergeKeepOrient")&&!$("fpMergeKeepOrient").checked);
    for(var i=0;i<files.length;i++){
      var d=await loadPdfForEdit(files[i]),totalI=d.getPageCount();
      inBytes+=files[i].size;
      var rangeSpec=String(files[i].__spRange||"").trim(),idxs=null;
      if(rangeSpec){
        var parsedM=SPB1.parsePagesOrdered(rangeSpec,totalI);
        if(parsedM.error)throw new Error(files[i].name+": "+parsedM.error);
        if(!parsedM.pages.length)throw new Error(files[i].name+": the page range is empty — type pages like 1-3,5 or leave it blank for all pages.");
        idxs=parsedM.pages.map(function(n){return n-1;});
      }else idxs=d.getPageIndices();
      inPages+=idxs.length;
      if(i===0){try{mergeMeta={title:d.getTitle()||"",author:d.getAuthor()||"",subject:d.getSubject()||"",
        keywords:d.getKeywords()||"",creator:d.getCreator()||""};}catch(eMeta){mergeMeta=null;}}
      var fileRot=((parseInt(files[i].__spRot,10)||0)%360+360)%360;
      /* Per-side crop from the card editor (legacy uniform inset
         still counts). Sides are viewer sides after Rotate; the
         helpers map them into page coordinates per page. */
      var fileCrop=SPB2.mergeCropForFile(files[i]);
      if(unifyPt){
        /* Crop first, then unify: fit/fill/stretch place the cropped
           region (vector text preserved), shifted so the cropped
           area — not the whole original page — fills the fit rect. */
        var ups=await out.copyPages(d,idxs);
        ups.forEach(function(p,k){
          var place=SPB2.mergeUnifyPlacement({base:SPB2.mergeCropBase(p),
            crop:fileCrop,fileRot:fileRot,pageRot:p.getRotation().angle,
            sourceIndex:idxs[k],unifyPt:unifyPt,fit:unifyFit,
            margin:unifyMargin,keepOrient:keepOrient});
          p.setSize(place.boxW,place.boxH);
          p.setCropBox(0,0,place.boxW,place.boxH);
          if(p.setMediaBox)p.setMediaBox(0,0,place.boxW,place.boxH);
          var sx=place.sx,sy=place.sy;
          p.scaleContent(sx,sy);
          p.translateContent(place.tx,place.ty);
          if(fileRot)p.setRotation(PDFLib.degrees(((p.getRotation().angle+fileRot)%360+360)%360));
          out.addPage(p);
        });
      }else{
        var ps=await out.copyPages(d,idxs);
        ps.forEach(function(p,k){
          SPB2.mergeCropApply(p,fileCrop,fileRot,idxs[k]);
          if(fileRot)p.setRotation(PDFLib.degrees(((p.getRotation().angle+fileRot)%360+360)%360));
          out.addPage(p);});
      }
      mergeLines.push((i+1)+". "+esc(files[i].name)+" — "+(rangeSpec?("pages "+esc(idxs.map(function(n){return n+1;}).join(", "))+" of "+totalI):("all "+spPageWord(totalI)))+(files[i].__spPageSize?" · page "+esc(files[i].__spPageSize):"")+(SPB2.mergeCropActive(fileCrop)?" · "+esc(SPB2.mergeCropSummary(fileCrop)):"")+(fileRot?" · rotated "+fileRot+"°":""));
    }
    var mergeMetaKept=[];
    if(mergeMeta){
      try{
        if(mergeMeta.title){out.setTitle(mergeMeta.title);mergeMetaKept.push("title");}
        if(mergeMeta.author){out.setAuthor(mergeMeta.author);mergeMetaKept.push("author");}
        if(mergeMeta.subject){out.setSubject(mergeMeta.subject);mergeMetaKept.push("subject");}
        if(mergeMeta.keywords){out.setKeywords(String(mergeMeta.keywords).split(/[,;]/).map(function(k){return k.trim();}).filter(Boolean));mergeMetaKept.push("keywords");}
        if(mergeMeta.creator){out.setCreator(mergeMeta.creator);mergeMetaKept.push("creator");}
      }catch(eMeta2){}
    }
    var mergeName=spOutName(files[0],"merged");
    var mergeBlob=await saveDoc(out,mergeName);
    spResultShow({title:"Merged into "+mergeName,
      lines:[files.length+(files.length===1?" file":" files")+" · "+spPageWord(inPages)+" · "+fmtBytes(inBytes)+" → "+fmtBytes(mergeBlob.size)+".",
             "Honest limits: bookmarks/outlines from the source files are not carried into the merged copy. "+(unifyPt?("Every page was unified to "+Math.round(unifyPt[0]*25.4/72)+"×"+Math.round(unifyPt[1]*25.4/72)+" mm ("+unifyFit+(keepOrient?", orientation kept":"")+") — text stays selectable."):"Page sizes were kept as they were (use Page-size unify below the queue to make them all one size).")+(mergeMetaKept.length?" Document "+mergeMetaKept.join(", ")+" copied from the first file.":" No title/author metadata was found on the first file to carry over."),
             "Pages are in the order shown in the queue above:"].concat(mergeLines),
      carryBlob:mergeBlob,carryName:mergeName});
    fileMsg("Done — "+mergeName+" is ready: tap the Download button below to save it.",true);
    return;
  }
  if(mode==="img2pdf"){
    var doc2=await PDFLib.PDFDocument.create();
    var pageMode=(($("pdfPageSize")&&$("pdfPageSize").value)||"fit");
    var orient=(($("pdfOrient")&&$("pdfOrient").value)||"portrait");
    var marginPt=Math.max(0,parseFloat(($("pdfMargin")&&$("pdfMargin").value)||"0")||0)*72/25.4;
    var fitMode=(($("pdfFitMode")&&$("pdfFitMode").value)||"fit");
    var sortMode=(($("pdfSort")&&$("pdfSort").value)||"queue");
    var rotateAll=parseInt(($("pdfRotateAll")&&$("pdfRotateAll").value)||"0",10)||0;
    var qualityTier=(($("pdfQuality")&&$("pdfQuality").value)||"original");
    var ordered=files.slice();
    if(sortMode==="name")ordered.sort(function(a,b){return a.name.localeCompare(b.name);});
    else if(sortMode==="size")ordered.sort(function(a,b){return a.size-b.size;});
    for(var j=0;j<ordered.length;j++){
      var bf=ordered[j];
      var rot=((rotateAll+(parseInt(bf.__spRot,10)||0))%360+360)%360;
      var needCanvas=rot!==0||qualityTier!=="original";
      var img;
      if(needCanvas){
        var bmp=await createImageBitmap(bf);
        var swap=rot===90||rot===270;
        var cv2=document.createElement("canvas");
        cv2.width=swap?bmp.height:bmp.width;cv2.height=swap?bmp.width:bmp.height;
        var cx2=cv2.getContext("2d");
        cx2.fillStyle="#ffffff";cx2.fillRect(0,0,cv2.width,cv2.height);
        cx2.translate(cv2.width/2,cv2.height/2);cx2.rotate(rot*Math.PI/180);
        cx2.drawImage(bmp,-bmp.width/2,-bmp.height/2);
        var qv=qualityTier==="small"?0.68:qualityTier==="balanced"?0.82:0.92;
        var jb=await new Promise(function(res){cv2.toBlob(res,"image/jpeg",qv);});
        if(!jb)throw new Error("Could not re-encode "+bf.name+" — try Original quality.");
        img=await doc2.embedJpg(await jb.arrayBuffer());
      }else{
        var isPng=bf.type==="image/png"||/\.png$/i.test(bf.name);
        var isJpg=bf.type==="image/jpeg"||/\.jpe?g$/i.test(bf.name);
        var buf=(!isPng&&!isJpg)?await rasterImageFileToPng(bf):await bf.arrayBuffer();
        if(!isPng&&!isJpg)isPng=true;
        img=isPng?await doc2.embedPng(buf):await doc2.embedJpg(buf);
      }
      if(pageMode==="fit"){
        var maxSide=842, scF=Math.min(1, maxSide/Math.max(img.width,img.height));
        var wF=img.width*scF, hF=img.height*scF;
        var pgF=doc2.addPage([wF,hF]); pgF.drawImage(img,{x:0,y:0,width:wF,height:hF});
      }else{
        var base=SPB2.pageSizePt(pageMode)||[595.28,841.89];
        var landscape=orient==="landscape"||(orient==="auto"&&img.width>img.height);
        if(landscape)base=[base[1],base[0]];
        var aw=base[0]-2*marginPt, ah=base[1]-2*marginPt;
        if(aw<24||ah<24)throw new Error("That margin is larger than the page.");
        var wP,hP;
        if(fitMode==="actual"){wP=img.width*72/96;hP=img.height*72/96;}
        else{
          var rect2=SPB2.fitRect(img.width,img.height,base[0],base[1],fitMode,marginPt);
          wP=rect2.w;hP=rect2.h;
        }
        var pgP=doc2.addPage(base);
        pgP.drawImage(img,{x:(base[0]-wP)/2,y:(base[1]-hP)/2,width:wP,height:hP});
      }
    }
    var imgPdfName=spBaseName(files[0].name)+(files.length>1?"-images":"")+".pdf";
    var imgPdfBlob=await saveDoc(doc2,imgPdfName);
    spResultShow({title:"Created "+imgPdfName,
      lines:[files.length+(files.length===1?" image":" images")+" · "+spPageWord(files.length)+" · "+fmtBytes(imgPdfBlob.size)+".",
             pageMode==="fit"?"Each page fits its image.":"Pages are "+pageMode.toUpperCase()+" "+orient+", "+fitMode+" placement with a "+Math.round(marginPt*25.4/72)+" mm margin.",
             (sortMode!=="queue"?"Order: sorted by "+sortMode+". ":"")+(qualityTier!=="original"?"Re-encoded at "+qualityTier+" JPEG quality.":"Original image bytes kept.")],
      carryBlob:imgPdfBlob,carryName:imgPdfName});
    fileMsg("Done — "+imgPdfName+" is ready: tap the Download button below to save it.",true); return;
  }
  if(mode==="text"||mode==="jpg"||mode==="png"||mode==="webp"||mode==="word"||mode==="splittext"||mode==="extractimg"||mode==="wordcount"||mode==="html"||mode==="markdown"||mode==="attachments"||mode==="compare"||mode==="viewer"||mode==="redact"||mode==="unlock"||mode==="secureredact"||mode==="privacyscan"||mode==="redactcheck"||mode==="removerestrictions"||mode==="splitbookmark"||mode==="pdfacheck"||mode==="pptx"||mode==="json"||mode==="toxml"||mode==="grayscale"||mode==="blankpages"||mode==="invert"||mode==="rasterize"||mode==="bmp"||mode==="tables"||mode==="todocx"){
    if(typeof pdfjsLib==="undefined")throw new Error("PDF.js didn't load — check your connection and reload.");
    ensurePdfJsWorker();
    var fileBytes=await pdfReadBytes(files[0]);
    if(mode==="removerestrictions"){await sp4RemoveRestrictions({files:files,fileBytes:fileBytes,stagePdf:stagePdf,saveDoc:saveDoc});return;}
    if(mode==="unlock"){
      var pwU=(($("fpText")&&$("fpText").value)||"");
      var unlockName=spOutName(files[0],"unlocked");
      var wasEncrypted=typeof pdfBytesHasEncrypt==="function"&&pdfBytesHasEncrypt(fileBytes);
      if(!wasEncrypted){
        spResultShow({warn:true,title:"This PDF has no password — nothing to remove",
          lines:["Checked "+esc(files[0].name)+" ("+fmtBytes(files[0].size)+"): there is no encryption on it, so it already opens for anyone. No copy was made, because there was nothing to unlock.",
                 "Want to lock it instead? Protect PDF adds an open password. Or choose another file to check."],
          next:[["pdf-protect","Protect it with a password",files[0],files[0].name]],
          againLabel:"Process another file",keep:true});
        fileMsg("This PDF has no password — nothing to remove. See the card above.",true); return;
      }
      /* qpdf first: a lossless decrypt. The raster rebuild is only a
         fallback for when the password engine itself cannot load. */
      try{
        var qpdfOut=await qpdfRun(["--password="+pwU,"/in.pdf","--decrypt","/out.pdf"],fileBytes.slice(),[pwU]);
        var unlockBlob=stagePdf(qpdfOut,unlockName);
        var unlockPages=0;
        try{var udoc=await PDFLib.PDFDocument.load(qpdfOut.slice(),{updateMetadata:false});unlockPages=udoc.getPageCount();}catch(eU2){}
        var stillEnc=typeof pdfBytesHasEncrypt==="function"&&pdfBytesHasEncrypt(qpdfOut);
        spResultShow({title:"Unlocked — "+unlockName+" is ready",
          lines:[(unlockPages?spPageWord(unlockPages)+" · ":"")+fmtBytes(files[0].size)+" → "+fmtBytes(unlockBlob.size)+". The password was removed losslessly on this device: text stays selectable, layout and metadata are preserved.",
                 stillEnc?"Note: an encryption marker is still present in the copy — test it before relying on it.":"Checked here: no encryption is left on the copy"+(unlockPages?", and all "+spPageWord(unlockPages)+" open without a password":"")+". Test it: download and open the file — it should not ask for a password."],
          carryBlob:unlockBlob,carryName:unlockName});
        fileMsg("Done — "+unlockName+" is ready: tap the Download button below. No password on the copy.",true); return;
      }catch(qe){
        if(qe&&qe.qpdfExit!==undefined){
          if(!pwU)throw new Error("This PDF needs its open password — type it above, then press Unlock PDF. Nothing was changed.");
          throw new Error(sp4QpdfMessage(qe,"unlock"));
        }
        /* Password engine unavailable (offline / CDN blocked): raster fallback below. */
      }
      var pdfU;
      try{ pdfU=await pdfjsLib.getDocument({data:fileBytes.slice(),password:pwU||undefined}).promise; }
      catch(eU){
        if(eU&&(eU.name==="PasswordException"||/password/i.test(eU.message||"")))
          throw new Error(pwU?"That password didn't open this file — check caps lock and try again. Nothing was changed.":"This PDF needs its open password — type it above, then press Unlock PDF. Nothing was changed.");
        throw new Error("Couldn't read this file as a PDF — it may be damaged. Try Repair PDF, or choose a different copy.");
      }
      var rasterBlob,rasterPages=pdfU.numPages;
      try{
        var ndU=await PDFLib.PDFDocument.create();
        for(var up=1;up<=pdfU.numPages;up++){
          var upage=await pdfU.getPage(up);
          var uvp1=upage.getViewport({scale:1});
          var uvp2=upage.getViewport({scale:2});
          var ucv=document.createElement("canvas"); ucv.width=uvp2.width; ucv.height=uvp2.height;
          var uctx=ucv.getContext("2d"); uctx.fillStyle="#ffffff"; uctx.fillRect(0,0,ucv.width,ucv.height);
          await upage.render({canvasContext:uctx,viewport:uvp2}).promise;
          var ujpeg=await new Promise(function(res){ucv.toBlob(res,"image/jpeg",0.92);});
          var uimg=await ndU.embedJpg(await ujpeg.arrayBuffer());
          var upg=ndU.addPage([uvp1.width,uvp1.height]);
          upg.drawImage(uimg,{x:0,y:0,width:uvp1.width,height:uvp1.height});
        }
        rasterBlob=await saveDoc(ndU,unlockName);
      }finally{try{pdfU.destroy();}catch(e){}}
      spResultShow({warn:true,title:"Unlocked — "+unlockName+" is ready (picture rebuild)",
        lines:[spPageWord(rasterPages)+" · "+fmtBytes(files[0].size)+" → "+fmtBytes(rasterBlob.size)+". The password engine couldn't load (check your connection), so the pages were rebuilt as high-resolution pictures instead.",
               "Honest cost: text in the copy is no longer selectable or searchable. If that matters, reconnect and run Unlock again for the lossless copy. Either way, the copy has no password."],
        carryBlob:rasterBlob,carryName:unlockName});
      fileMsg("Done — "+unlockName+" is ready: tap the Download button below. No password on the copy (picture rebuild — see the card).",true); return;
    }
    if(mode==="viewer"){await sp4ViewerOpen(files[0],fileBytes);return;}
    var pdf;
    try{pdf=await pdfjsLib.getDocument({data:fileBytes.slice()}).promise;}
    catch(ePdf){
      if(ePdf&&(ePdf.name==="PasswordException"||/password/i.test(ePdf.message||"")))
        throw new Error("This PDF is password-protected. Unlock it first (Unlock PDF, with its password), then use this tool on the unlocked copy.");
      throw new Error("Couldn't read this file as a PDF — it may be damaged. Try Repair PDF, or choose a different copy.");
    }
    if(mode==="privacyscan"){await sp4PrivacyScan({files:files,fileBytes:fileBytes,pdf:pdf,stagePdf:stagePdf,saveDoc:saveDoc});return;}
    if(mode==="redactcheck"){await sp4RedactionCheck({files:files,fileBytes:fileBytes,pdf:pdf,stagePdf:stagePdf,saveDoc:saveDoc});return;}
    var keepPdfAlive=false;
    try{
    if(mode==="splittext"){
      await b1SplitByText(files[0],{
        termsRaw:(($("fpText")&&$("fpText").value)||""),
        mode:(($("fpTextMode")&&$("fpTextMode").value)||"extract"),
        out:(($("fpTextOut")&&$("fpTextOut").value)||"one"),
        pre:(($("fpTextPre")&&$("fpTextPre").value)||"keep"),
        regex:!!($("fpTextRegex")&&$("fpTextRegex").checked),
        caseSensitive:!!($("fpTextCase")&&$("fpTextCase").checked)});
      return;
    }
    if(mode==="splitbookmark"){
      await b1SplitByBookmark(files[0],{
        level:(($("fpLevel")&&$("fpLevel").value)||"1"),
        pre:(($("fpPreBookmark")&&$("fpPreBookmark").value)||"keep")});
      return;
    }
    if(mode==="pdfacheck"){
      var metaA=null;try{metaA=await pdf.getMetadata();}catch(eMA){}
      var infoA=(metaA&&metaA.info)||{};
      var bytesA=fileBytes,rawA="";
      for(var ra=0;ra<bytesA.length;ra+=65536)rawA+=String.fromCharCode.apply(null,bytesA.subarray(ra,ra+65536));
      var hasXmpA=/\/Type\s*\/Metadata/.test(rawA)||!!(metaA&&metaA.metadata);
      var encryptedA=/\/Encrypt(?![a-zA-Z])/.test(rawA);
      var hasJsA=/\/JavaScript(?![a-zA-Z])/.test(rawA);
      var embeddedFilesA=(rawA.match(/\/EmbeddedFile(?![a-zA-Z])/g)||[]).length;
      var fontFilesA=(rawA.match(/\/FontFile[23]?(?![a-zA-Z0-9])/g)||[]).length;
      var baseFontsA=(rawA.match(/\/BaseFont(?![a-zA-Z])/g)||[]).length;
      var verA=infoA.PDFFormatVersion||"unknown";
      var rowsA=[
        ["PDF version "+verA+" (PDF/A-2 needs 1.7-based files)",verA==="unknown"?"warn":(parseFloat(verA)>=1.4?"ok":"warn")],
        [hasXmpA?"XMP metadata stream present":"No XMP metadata stream — PDF/A requires one (the prep copy below adds it)",""+(hasXmpA?"ok":"fix")],
        [encryptedA?"File is encrypted — PDF/A forbids encryption":"Not encrypted",""+(encryptedA?"fix":"ok")],
        [hasJsA?"Contains JavaScript — PDF/A forbids it":"No JavaScript found",""+(hasJsA?"fix":"ok")],
        [embeddedFilesA?embeddedFilesA+" embedded file attachment(s) — only PDF/A-3 allows these":"No embedded file attachments",""+(embeddedFilesA?"warn":"ok")],
        [baseFontsA?("Font check (structural heuristic): "+baseFontsA+" font(s) referenced, "+fontFilesA+" embedded font program(s) found in the raw file — if those numbers do not cover every font, text may not be embedded, which PDF/A forbids. Only a validator can be sure."):"No font references found in the raw scan (fonts may live in compressed object streams this quick scan cannot see)","warn"],
        ["OutputIntent / ICC colour profile: cannot be added honestly in a browser — a real sRGB ICC profile must be embedded by the conversion engine","warn"]
      ];
      var prepOkA=false;
      try{
        var pdocA=await loadPdfForEdit(files[0]);
        if(infoA.Title)pdocA.setTitle(String(infoA.Title));
        if(infoA.Author)pdocA.setAuthor(String(infoA.Author));
        pdocA.setProducer("Stackpile PDF/A prep (not a certified conversion)");
        var xmpA='<?xpacket begin="\ufeff" id="W5M0MpCehiHzreSzNTczkc9d"?>\n<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:pdfaid="http://www.aiim.org/pdfa/ns/id/"><pdfaid:part>2</pdfaid:part><pdfaid:conformance>B</pdfaid:conformance></rdf:Description></rdf:RDF></x:xmpmeta>\n<?xpacket end="w"?>';
        var xsA=pdocA.context.flateStream(xmpA,{Type:PDFLib.PDFName.of("Metadata"),Subtype:PDFLib.PDFName.of("XML")});
        pdocA.catalog.set(PDFLib.PDFName.of("Metadata"),pdocA.context.register(xsA));
        await saveDoc(pdocA,"pdfa-prep.pdf");
        prepOkA=true;
      }catch(ePA){}
      $("fileResult").innerHTML='<p class="mono" style="font-size:.9rem">PDF/A readiness — structural check only (this is not a certified PDF/A conversion, and no browser tool can make one: true conversion needs a Ghostscript-class engine that re-distils the file, embeds an ICC OutputIntent and verifies every font).<br><br>'+rowsA.map(function(r){return (r[1]==="ok"?"✓ ":r[1]==="fix"?"✗ ":"⚠ ")+esc(r[0]);}).join("<br>")+'<br><br>'+(prepOkA?"A prep copy (pdfa-prep.pdf) is ready in the Download bar below with an XMP metadata stream declaring PDF/A-2B intent and cleaned document info — a head start for a real converter, not a compliant file.":"The prep copy could not be built for this file (it may be encrypted or damaged).")+'</p>';
      fileMsg("Done — readiness check complete. Read the limits in the result: this does not certify PDF/A.",true); return;
    }
    if(mode==="extractimg"){
      var resE=$("fileResult"); resE.innerHTML='<p class="mono" style="font-size:.9rem">Scanning pages for embedded images…</p>';
      var OPSE=pdfjsLib.OPS,foundE=[];
      for(var pe=1;pe<=pdf.numPages&&foundE.length<24;pe++){
        var pge=await pdf.getPage(pe); var opl=await pge.getOperatorList();
        for(var oe=0;oe<opl.fnArray.length&&foundE.length<24;oe++){
          if(opl.fnArray[oe]===OPSE.paintImageXObject){
            var nmE=opl.argsArray[oe][0];
            var imgObjE=await new Promise(function(res){try{pge.objs.get(nmE,function(o){res(o);});}catch(e){res(null);}});
            if(imgObjE&&(imgObjE.bitmap||(imgObjE.data&&imgObjE.width)))foundE.push({page:pe,obj:imgObjE});
          }
        }
      }
      if(!foundE.length){resE.innerHTML='<p class="mono" style="font-size:.9rem">No embedded raster images found — this PDF may use vector graphics, or image formats (JPEG2000 / JBIG2) that PDF.js cannot hand back as pixels.</p>'; fileMsg("Done — no extractable images in this PDF.",true); return;}
      resE.innerHTML='<p class="mono" style="font-size:.9rem">'+foundE.length+' embedded image(s) extracted:</p>';
      var zipEx=(foundE.length>1&&typeof JSZip!=="undefined")?new JSZip():null;
      for(var ix=0;ix<foundE.length;ix++){
        var fi=foundE[ix];
        var cvE=document.createElement("canvas");cvE.width=fi.obj.width;cvE.height=fi.obj.height;
        var ctxE=cvE.getContext("2d");
        if(fi.obj.bitmap){ctxE.drawImage(fi.obj.bitmap,0,0);}
        else{var idataE=ctxE.createImageData(fi.obj.width,fi.obj.height);var srcE=fi.obj.data;var compsE=Math.max(1,Math.round(srcE.length/(fi.obj.width*fi.obj.height)));
          for(var pxE=0;pxE<fi.obj.width*fi.obj.height;pxE++){idataE.data[pxE*4]=srcE[pxE*compsE];idataE.data[pxE*4+1]=compsE>1?srcE[pxE*compsE+1]:srcE[pxE*compsE];idataE.data[pxE*4+2]=compsE>2?srcE[pxE*compsE+2]:srcE[pxE*compsE];idataE.data[pxE*4+3]=255;}
          ctxE.putImageData(idataE,0,0);}
        var wrapE=document.createElement("div");
        wrapE.innerHTML='<p class="mono" style="font-size:.85rem">Image '+(ix+1)+' · from page '+fi.page+' · '+cvE.width+'×'+cvE.height+'</p>';
        cvE.style.maxWidth="100%";cvE.style.border="1px solid var(--line)";cvE.style.borderRadius="10px";
        wrapE.appendChild(cvE);
        var blobE=await new Promise(function(res){cvE.toBlob(res,"image/png");});
        var lkE=document.createElement("a");lkE.className="act2";lkE.textContent="Download image "+(ix+1)+" (PNG)";lkE.style.display="inline-block";lkE.style.margin="8px 0 16px";lkE.style.textDecoration="none";
        if(blobE){
          var fnameE="image-"+(ix+1)+".png";
          lkE.href=URL.createObjectURL(blobE);lkE.download=fnameE;
          if(zipEx)zipEx.file(fnameE,blobE);else dlBlob(blobE,fnameE);
        }
        wrapE.appendChild(lkE); resE.appendChild(wrapE);
      }
      if(zipEx){var zbEx=await zipEx.generateAsync({type:"blob"});dlBlob(zbEx,"extracted-images.zip");}
      fileMsg("Done — images extracted locally.",true); return;
    }
    if(mode==="wordcount"||mode==="html"||mode==="markdown"){
      var pageTexts=[],pageLines=[];
      for(var wp=1;wp<=pdf.numPages;wp++){
        var wpage=await pdf.getPage(wp);var wtc=await wpage.getTextContent();
        pageTexts.push(wtc.items.map(function(it){return it.str;}).join(" "));
        var lines=[],curLine=null,curY=null;
        wtc.items.forEach(function(it){
          var y=it.transform[5];
          var fs=Math.abs(it.transform[3])||Math.abs(it.transform[0])||10;
          if(curLine===null||Math.abs(y-curY)>2){curLine={text:it.str,fs:fs};lines.push(curLine);curY=y;}
          else curLine.text+=" "+it.str;
          if(fs>curLine.fs)curLine.fs=fs;
        });
        pageLines.push(lines);
      }
      if(mode==="wordcount"){
        var totW=0,totC=0,rows=[];
        pageTexts.forEach(function(t,ix){var wds=t.split(/\s+/).filter(Boolean).length;totW+=wds;totC+=t.length;rows.push("  Page "+(ix+1)+": "+wds.toLocaleString()+" words · "+t.length.toLocaleString()+" characters");});
        $("fileResult").innerHTML='<pre class="mono" style="white-space:pre-wrap;font-size:.88rem;background:var(--code-bg);border-radius:10px;padding:14px">'+esc(["Total: "+totW.toLocaleString()+" words · "+totC.toLocaleString()+" characters · "+pdf.numPages+" pages","Reading time: ~"+Math.max(1,Math.ceil(totW/200))+" min (at 200 words/minute)","","Per page:"].concat(rows).join("\n"))+"</pre>";
        fileMsg("Done — counted locally from the PDF's text layer (scanned-image PDFs have none — run OCR first).",true); return;
      }
      var totalCharsHM=pageTexts.join("").replace(/\s/g,"").length;
      var emptyHM=pageTexts.map(function(t,ix){return t.replace(/\s/g,"").length<10?ix+1:0;}).filter(Boolean);
      if(totalCharsHM<10){spScannedShow(files[0],pdf.numPages);return;}
      if(mode==="html"){
        var hdoc=["<!DOCTYPE html>","<html><head><meta charset=\"utf-8\"><title>"+esc(files[0].name)+"</title></head><body>"];
        pageLines.forEach(function(lines,ix){
          hdoc.push("<h2>Page "+(ix+1)+"</h2>");
          lines.forEach(function(l){if(l.text.trim())hdoc.push("<p>"+esc(l.text)+"</p>");});
        });
        hdoc.push("</body></html>");
        var htmlName=spConvName(files[0],"html");
        var htmlBlob=new Blob([hdoc.join("\n")],{type:"text/html"});
        dlBlob(htmlBlob,htmlName);
        $("fileResult").innerHTML='<label class="f">HTML source</label><textarea class="out" readonly style="min-height:220px">'+esc(hdoc.join("\n"))+"</textarea>";
        var htmlLines=[spPageWord(pdf.numPages)+" · "+totalCharsHM.toLocaleString()+" characters of text · "+fmtBytes(htmlBlob.size)+". Built from the text layer only: no images, columns or styling survive. The source is shown below."];
        var htmlEmpty=spEmptyPagesNote(emptyHM,pdf.numPages);if(htmlEmpty)htmlLines.push(htmlEmpty);
        spResultShow({warn:!!emptyHM.length,title:"Converted to "+htmlName,lines:htmlLines,carryBlob:files[0],carryName:files[0].name});
        fileMsg("Done — "+htmlName+" is ready: tap the Download button below to save it.",true); return;
      }
      var allFs=[];pageLines.forEach(function(lines){lines.forEach(function(l){allFs.push(l.fs);});});
      allFs.sort(function(a,b){return a-b;});
      var medFs=allFs.length?allFs[Math.floor(allFs.length/2)]:10;
      var mdArr=[];
      pageLines.forEach(function(lines){
        lines.forEach(function(l){
          var t=l.text.trim(); if(!t)return;
          if(l.fs>=medFs*1.7)mdArr.push("","# "+t,"");
          else if(l.fs>=medFs*1.3)mdArr.push("","## "+t,"");
          else mdArr.push(t);
        });
        mdArr.push("");
      });
      var mdText=mdArr.join("\n").replace(/\n{3,}/g,"\n\n");
      var mdName=spConvName(files[0],"md");
      var mdBlob=new Blob([mdText],{type:"text/markdown"});
      dlBlob(mdBlob,mdName);
      $("fileResult").innerHTML='<label class="f">Markdown</label><textarea class="out" readonly style="min-height:220px">'+esc(mdText)+"</textarea>";
      var mdWords=mdText.split(/\s+/).filter(Boolean).length;
      var mdLines=[spPageWord(pdf.numPages)+" · about "+mdWords.toLocaleString()+" words · "+fmtBytes(mdBlob.size)+". Headings are guessed from font sizes; tables and columns will not survive. The Markdown is shown below."];
      var mdEmpty=spEmptyPagesNote(emptyHM,pdf.numPages);if(mdEmpty)mdLines.push(mdEmpty);
      spResultShow({warn:!!emptyHM.length,title:"Converted to "+mdName,lines:mdLines,carryBlob:files[0],carryName:files[0].name});
      fileMsg("Done — "+mdName+" is ready: tap the Download button below to save it.",true); return;
    }
    if(mode==="json"){
      var metaJ=null;try{metaJ=await pdf.getMetadata();}catch(eMJ){}
      var infoJ=(metaJ&&metaJ.info)||{};
      var pagesJ=[];
      for(var jp=1;jp<=pdf.numPages;jp++){
        var jpage=await pdf.getPage(jp);var jtc=await jpage.getTextContent();
        var jtext=jtc.items.map(function(it){return it.str;}).join(" ").replace(/\s+/g," ").trim();
        pagesJ.push({page:jp,characters:jtext.length,words:jtext.split(/\s+/).filter(Boolean).length,text:jtext});
      }
      var charsJ=pagesJ.reduce(function(a,p){return a+p.text.replace(/\s/g,"").length;},0);
      var emptyJ=pagesJ.filter(function(p){return p.text.replace(/\s/g,"").length<10;}).map(function(p){return p.page;});
      if(charsJ<10){spScannedShow(files[0],pdf.numPages);return;}
      var objJ={file:files[0].name,bytes:files[0].size,pages:pdf.numPages,metadata:{title:infoJ.Title||null,author:infoJ.Author||null,creator:infoJ.Creator||null,producer:infoJ.Producer||null,pdfVersion:infoJ.PDFFormatVersion||null},content:pagesJ};
      var jsonJ=JSON.stringify(objJ,null,2);
      var jsonName=spConvName(files[0],"json");
      var jsonBlob=new Blob([jsonJ],{type:"application/json"});
      dlBlob(jsonBlob,jsonName);
      $("fileResult").innerHTML='<label class="f">JSON ('+pdf.numPages+' pages)</label><textarea class="out" readonly style="min-height:260px">'+esc(jsonJ)+'</textarea>';
      var jsonLines=[spPageWord(pdf.numPages)+" · "+charsJ.toLocaleString()+" characters of text · "+fmtBytes(jsonBlob.size)+". File info, metadata and per-page text — shown below."];
      var jsonEmpty=spEmptyPagesNote(emptyJ,pdf.numPages);if(jsonEmpty)jsonLines.push(jsonEmpty);
      spResultShow({warn:!!emptyJ.length,title:"Exported "+jsonName,lines:jsonLines,carryBlob:files[0],carryName:files[0].name});
      fileMsg("Done — "+jsonName+" is ready: tap the Download button below to save it.",true); return;
    }
    if(mode==="toxml"){
      function xesc(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
      var metaX=null;try{metaX=await pdf.getMetadata();}catch(eMX){}
      var infoX=(metaX&&metaX.info)||{};
      var xout=['<?xml version="1.0" encoding="UTF-8"?>',"<document>","  <file>"+xesc(files[0].name)+"</file>","  <pages>"+pdf.numPages+"</pages>","  <metadata>"];
      if(infoX.Title)xout.push("    <title>"+xesc(infoX.Title)+"</title>");
      if(infoX.Author)xout.push("    <author>"+xesc(infoX.Author)+"</author>");
      if(infoX.Creator)xout.push("    <creator>"+xesc(infoX.Creator)+"</creator>");
      if(infoX.Producer)xout.push("    <producer>"+xesc(infoX.Producer)+"</producer>");
      xout.push("  </metadata>");
      for(var xp=1;xp<=pdf.numPages;xp++){
        var xpage=await pdf.getPage(xp);var xtc=await xpage.getTextContent();
        var xlines={},xorder=[];
        xtc.items.forEach(function(it){
          var yKey=Math.round(it.transform[5]);
          if(!xlines[yKey]){xlines[yKey]=[];xorder.push(yKey);}
          xlines[yKey].push(it.str);
        });
        xorder.sort(function(a,b){return b-a;});
        xout.push('  <page number="'+xp+'">');
        xorder.forEach(function(yk){
          var lt=xlines[yk].join(" ").replace(/\s+/g," ").trim();
          if(lt)xout.push("    <line>"+xesc(lt)+"</line>");
        });
        xout.push("  </page>");
      }
      xout.push("</document>");
      var xmlX=xout.join("\n");
      if(xmlX.replace(/<[^>]+>/g,"").replace(/\s/g,"").length<40){spScannedShow(files[0],pdf.numPages);return;}
      var xmlName=spConvName(files[0],"xml");
      var xmlBlob=new Blob([xmlX],{type:"text/xml"});
      dlBlob(xmlBlob,xmlName);
      $("fileResult").innerHTML='<label class="f">XML ('+pdf.numPages+' pages)</label><textarea class="out" readonly style="min-height:260px">'+esc(xmlX)+'</textarea>';
      spResultShow({title:"Exported "+xmlName,
        lines:[spPageWord(pdf.numPages)+" · "+fmtBytes(xmlBlob.size)+". Built from the text layer, one line element per text line — shown below."],
        carryBlob:files[0],carryName:files[0].name});
      fileMsg("Done — "+xmlName+" is ready: tap the Download button below to save it.",true); return;
    }
    if(mode==="grayscale"){
      var ndG=await PDFLib.PDFDocument.create();
      for(var gp=1;gp<=pdf.numPages;gp++){
        var gpage=await pdf.getPage(gp);
        var gvp1=gpage.getViewport({scale:1});
        var gvp2=gpage.getViewport({scale:2});
        var gcv=document.createElement("canvas"); gcv.width=Math.floor(gvp2.width); gcv.height=Math.floor(gvp2.height);
        var gctx=gcv.getContext("2d");
        await gpage.render({canvasContext:gctx,viewport:gvp2}).promise;
        var gimg=gctx.getImageData(0,0,gcv.width,gcv.height),gd=gimg.data;
        for(var gi=0;gi<gd.length;gi+=4){var gy=Math.round(0.299*gd[gi]+0.587*gd[gi+1]+0.114*gd[gi+2]);gd[gi]=gy;gd[gi+1]=gy;gd[gi+2]=gy;}
        gctx.putImageData(gimg,0,0);
        var gjpeg=await new Promise(function(res){gcv.toBlob(res,"image/jpeg",0.92);});
        var gemb=await ndG.embedJpg(await gjpeg.arrayBuffer());
        var gpg=ndG.addPage([gvp1.width,gvp1.height]);
        gpg.drawImage(gemb,{x:0,y:0,width:gvp1.width,height:gvp1.height});
      }
      await saveDoc(ndG,"grayscale.pdf");
      $("fileResult").innerHTML='<p class="mono" style="font-size:.9rem">Every page was rendered, converted to greyscale and rebuilt as grayscale.pdf. Honest cost of the browser approach: pages become high-resolution images, so text is no longer selectable or searchable in the copy — the file also often shrinks, since colour data is gone.</p>';
      fileMsg("Done — grayscale.pdf is ready — tap the Download button below to save it.",true); return;
    }
    if(mode==="blankpages"){
      var blankList=[],keepList=[];
      for(var bp2=1;bp2<=pdf.numPages;bp2++){
        var bpage=await pdf.getPage(bp2);
        var bvp=bpage.getViewport({scale:0.5});
        var bcv=document.createElement("canvas"); bcv.width=Math.max(2,Math.floor(bvp.width)); bcv.height=Math.max(2,Math.floor(bvp.height));
        var bctx=bcv.getContext("2d"); bctx.fillStyle="#ffffff"; bctx.fillRect(0,0,bcv.width,bcv.height);
        await bpage.render({canvasContext:bctx,viewport:bvp}).promise;
        var bdata=bctx.getImageData(0,0,bcv.width,bcv.height).data,nonWhite=0,totalPx=bdata.length/4;
        for(var bi2=0;bi2<bdata.length;bi2+=16){if(bdata[bi2]<245||bdata[bi2+1]<245||bdata[bi2+2]<245)nonWhite++;}
        var fracB=nonWhite/Math.ceil(totalPx/4);
        if(fracB<0.0002)blankList.push(bp2-1);else keepList.push(bp2-1);
      }
      if(!blankList.length){
        $("fileResult").innerHTML="";
        spResultShow({warn:true,title:"No blank pages found — no new file was made",
          lines:["Checked all "+spPageWord(pdf.numPages)+" of "+esc(files[0].name)+": every page has visible content, so there was nothing to remove and no download was created. Your original is unchanged."],
          againLabel:"Choose another file",keep:true});
        fileMsg("No blank pages in this PDF — no new file was made. See the card above.",true); return;
      }
      if(!keepList.length)throw new Error("Every page in this PDF looks blank — removing them all would leave an empty file, so nothing was changed. If the pages are faint scans, they may be below the detection threshold.");
      var sdocK=await loadPdfForEdit(files[0]);
      var ndK=await PDFLib.PDFDocument.create(),cpsK=await ndK.copyPages(sdocK,keepList);cpsK.forEach(function(p){ndK.addPage(p);});
      var nbName=spOutName(files[0],"no-blank-pages");
      var nbBlob=await saveDoc(ndK,nbName);
      $("fileResult").innerHTML="";
      spResultShow({title:"Removed "+spPageWord(blankList.length)+" — "+nbName+" is ready",
        lines:["Blank pages removed: "+blankList.map(function(n){return n+1;}).join(", ")+". "+spPageWord(pdf.numPages)+" → "+spPageWord(keepList.length)+" · "+fmtBytes(files[0].size)+" → "+fmtBytes(nbBlob.size)+". Surviving pages were copied across untouched — text stays selectable, nothing was re-rendered."],
        carryBlob:nbBlob,carryName:nbName});
      fileMsg("Done — "+nbName+" is ready: tap the Download button below to save it.",true); return;
    }
    if(mode==="attachments"){
      var atts=await pdf.getAttachments();
      var resA=$("fileResult");
      if(!atts||!Object.keys(atts).length){resA.innerHTML='<p class="mono" style="font-size:.9rem">No embedded file attachments in this PDF.</p>';fileMsg("Done — no attachments found.",true);return;}
      resA.innerHTML='<p class="mono" style="font-size:.9rem">'+Object.keys(atts).length+' attachment(s) found:</p>';
      Object.keys(atts).forEach(function(k){
        var a=atts[k];
        var linkA=document.createElement("a");linkA.className="act2";linkA.textContent="Download "+a.filename+" ("+(a.content.length/1024).toFixed(1)+" KB)";linkA.style.display="inline-block";linkA.style.margin="6px 0";linkA.style.textDecoration="none";
        linkA.href=URL.createObjectURL(new Blob([a.content],{type:"application/octet-stream"}));linkA.download=a.filename;
        resA.appendChild(linkA);resA.appendChild(document.createElement("br"));
      });
      fileMsg("Done — attachments listed locally, nothing uploaded.",true); return;
    }
    if(mode==="compare"){
      if(!files[1])throw new Error("Choose TWO PDFs to compare — add a second file above.");
      var pdf2;
      try{pdf2=await pdfjsLib.getDocument({data:(await pdfReadBytes(files[1])).slice()}).promise;}
      catch(eC2){
        if(eC2&&(eC2.name==="PasswordException"||/password/i.test(eC2.message||"")))throw new Error("The second PDF ("+files[1].name+") is password-protected. Unlock it first, then compare the unlocked copy.");
        throw new Error("Couldn't read the second file ("+files[1].name+") as a PDF — it may be damaged.");
      }
      var pagesA=pdf.numPages,pagesB=pdf2.numPages;
      async function pageTextOf(pdoc,p){var pg=await pdoc.getPage(p);var tc=await pg.getTextContent();return tc.items.map(function(it){return it.str;}).join(" ").replace(/\s+/g," ").trim();}
      var nMax=Math.max(pagesA,pagesB),same=[],diff=[],wordsA=0,wordsB=0,allA=[],allB=[];
      try{
        for(var cp=1;cp<=nMax;cp++){
          var ta=cp<=pagesA?await pageTextOf(pdf,cp):null;
          var tb=cp<=pagesB?await pageTextOf(pdf2,cp):null;
          if(ta!==null){var wa=ta.split(/\s+/).filter(Boolean);wordsA+=wa.length;allA=allA.concat(wa.map(function(w){return w.toLowerCase();}));}
          if(tb!==null){var wb=tb.split(/\s+/).filter(Boolean);wordsB+=wb.length;allB=allB.concat(wb.map(function(w){return w.toLowerCase();}));}
          if(ta!==null&&ta===tb)same.push(cp);else diff.push(cp);
        }
      }finally{try{pdf2.destroy();}catch(e){}}
      var pagePct=nMax?Math.round(same.length/nMax*100):0;
      var overlap=sp4WordOverlap(allA,allB);
      var noText=!wordsA&&!wordsB;
      var clines=[
        "Pages with identical text: "+same.length+" of "+nMax+" ("+pagePct+"%)",
        "Word overlap: "+overlap+"% — share of words the two files have in common, counting repeats and ignoring order. This is the gentler number: changing a few words barely moves it, while the page count above drops a whole page.",
        "",
        "First PDF ("+files[0].name+"): "+spPageWord(pagesA)+" · "+wordsA.toLocaleString()+" words",
        "Second PDF ("+files[1].name+"): "+spPageWord(pagesB)+" · "+wordsB.toLocaleString()+" words",
        "",
        "Pages that differ (or exist in only one file): "+(diff.length?diff.join(", "):"none"),
        "",
        noText?"Neither file has a text layer (scanned images?), so there were no words to compare — the page match above only says both are empty of text.":
        "Compared by extracted text, page by page — layout, images and formatting changes are not detected. Scanned-image PDFs have no text layer to compare."];
      $("fileResult").innerHTML='<pre class="mono" style="white-space:pre-wrap;font-size:.88rem;background:var(--code-bg);border-radius:10px;padding:14px">'+esc(clines.join("\n"))+"</pre>";
      spResultShow({warn:noText,title:noText?"No text to compare":"Compared "+files[0].name+" with "+files[1].name,
        lines:[same.length+" of "+nMax+" pages have identical text ("+pagePct+"%) · word overlap "+overlap+"% · "+wordsA.toLocaleString()+" vs "+wordsB.toLocaleString()+" words."+(diff.length?" Differing page(s): "+diff.join(", ")+".":" Every page matches.")],
        carryBlob:files[0],carryName:files[0].name});
      fileMsg("Done — compared locally by text layer. Details below.",true); return;
    }
    if(mode==="viewer"){
      keepPdfAlive=true;
      await sp4ViewerOpen(files[0],fileBytes);
      return;
    }
    if(mode==="redact"){
      var phrasesR=SPB2.parsePhrases(($("fpText")&&$("fpText").value)||"");
      if(!phrasesR.length)throw new Error("Enter the text to black out first — one phrase per line.");
      var termR=phrasesR.join("”, “");
      var hitsR=[],foundR={};
      for(var rp=1;rp<=pdf.numPages;rp++){
        var rpage=await pdf.getPage(rp);var rtc=await rpage.getTextContent();
        SPB2.redactLineHits(rtc.items,phrasesR).forEach(function(hit){
          if(hit.term)foundR[hit.term]=1;
          hit.segments.forEach(function(sg){
            hitsR.push({page:rp-1,x:sg.x-1,y:sg.y-sg.h*0.22,w:sg.w+2,h:sg.h*1.15});
          });
        });
      }
      if(!hitsR.length)throw new Error("None of those phrases was found in the text layer — check the spelling, and note scanned-image PDFs have no text layer to search. Nothing was changed.");
      var missingR=phrasesR.filter(function(t){return !foundR[t];});
      var rdoc=await loadPdfForEdit(files[0]);
      var rpages=rdoc.getPages();
      hitsR.forEach(function(h){var pgR=rpages[h.page];if(pgR)pgR.drawRectangle({x:h.x,y:h.y,width:h.w,height:h.h,color:PDFLib.rgb(0,0,0)});});
      var rbytes=await rdoc.save();
      var redactName=spOutName(files[0],"blacked-out");
      var redactBlob=stagePdf(rbytes,redactName);
      $("fileResult").innerHTML="";
      spResultShow({warn:true,title:"Blacked out visually — "+redactName+" is ready",
        lines:[hitsR.length+" black box(es) drawn over "+phrasesR.length+" phrase(s) (“"+esc(termR)+"”) · "+spPageWord(pdf.numPages)+" · "+fmtBytes(redactBlob.size)+"."+(missingR.length?" Not found, so not covered: “"+esc(missingR.join("”, “"))+"”.":""),
               "WARNING: the words are still inside the file under the boxes and can be copied out by anyone. Do not use this copy for legal or sensitive redaction — use Secure PDF Redaction, which removes the text for real."],
        next:[["pdf-secure-redact","Redact it for real instead",files[0],files[0].name],["auto-redact-pii","Auto-detect personal data instead",files[0],files[0].name]],
        carryBlob:redactBlob,carryName:redactName});
      fileMsg("Done — "+redactName+" is ready: tap the Download button below. Read the warning first — the text is covered, not removed.",true); return;
    }
    if(mode==="secureredact"){
      var termsS=SPB2.parseRedactTerms(($("fpText")&&$("fpText").value)||"");
      if(!termsS.length)throw new Error("Enter the text to permanently redact first - several terms can be separated with commas.");
      var boxColourS=SPB2.redactColour(($("fpRedactColour")&&$("fpRedactColour").value)||"black");
      var perTermS={};termsS.forEach(function(t){perTermS[t]=0;});
      var scaleS=200/72,ndS=await PDFLib.PDFDocument.create(),totalHits=0;
      ndS.setTitle("Redacted copy");ndS.setAuthor("");ndS.setSubject("");ndS.setKeywords([]);ndS.setCreator("Stackpile");ndS.setProducer("Stackpile");
      for(var sp2=1;sp2<=pdf.numPages;sp2++){
        var spage2=await pdf.getPage(sp2);
        var svp1=spage2.getViewport({scale:1});
        var stc2=await spage2.getTextContent();
        var boxes=[];
        SPB2.redactLineHits(stc2.items,termsS).forEach(function(hit){
          perTermS[hit.term]=(perTermS[hit.term]||0)+1;
          hit.segments.forEach(function(sg){
            boxes.push({x:sg.x-1,yTop:svp1.height-(sg.y+sg.h*0.93),w:sg.w+2,h:sg.h*1.15});
          });
        });
        totalHits+=boxes.length;
        var svp2=spage2.getViewport({scale:scaleS});
        var scv=document.createElement("canvas"); scv.width=svp2.width; scv.height=svp2.height;
        var sctx2=scv.getContext("2d");
        sctx2.fillStyle="#ffffff"; sctx2.fillRect(0,0,scv.width,scv.height);
        await spage2.render({canvasContext:sctx2,viewport:svp2}).promise;
        sctx2.fillStyle=boxColourS;
        boxes.forEach(function(b){sctx2.fillRect(b.x*scaleS,b.yTop*scaleS,b.w*scaleS,b.h*scaleS);});
        var sjpeg=await new Promise(function(res){scv.toBlob(res,"image/jpeg",0.92);});
        var simg=await ndS.embedJpg(await sjpeg.arrayBuffer());
        var spg=ndS.addPage([svp1.width,svp1.height]);
        spg.drawImage(simg,{x:0,y:0,width:svp1.width,height:svp1.height});
      }
      if(!totalHits)throw new Error("None of "+termsS.map(function(t){return "“"+t+"”";}).join(", ")+" was found in the text layer - nothing was redacted and the pages were NOT rebuilt. Check the spelling; scanned-image PDFs have no text layer to search - draw boxes by hand in PDF Studio instead.");
      var secureName=spOutName(files[0],"securely-redacted");
      var secureBlob=await saveDoc(ndS,secureName);
      var secureBytes=new Uint8Array(await secureBlob.arrayBuffer());
      var stillThereS=[];
      try{
        var hay="";for(var hb=0;hb<secureBytes.length;hb+=65536)hay+=String.fromCharCode.apply(null,secureBytes.subarray(hb,Math.min(secureBytes.length,hb+65536)));
        var hayLow=hay.toLowerCase();
        stillThereS=termsS.filter(function(t){return hayLow.indexOf(t.toLowerCase())>=0;});
      }catch(eHay){}
      var termStillThere=stillThereS.length>0;
      var missingS=termsS.filter(function(t){return !perTermS[t];});
      var detailS=termsS.map(function(t){return "“"+esc(t)+"”: "+perTermS[t];}).join(", ");
      $("fileResult").innerHTML="";
      spResultShow({warn:termStillThere||missingS.length>0,title:"Redacted for real — "+secureName+" is ready",
        lines:[totalHits+" box(es) burned in ("+detailS+") · "+spPageWord(pdf.numPages)+" rebuilt as 200 DPI pictures · "+fmtBytes(files[0].size)+" → "+fmtBytes(secureBlob.size)+".",
               termStillThere?"Checked the file bytes: "+stillThereS.map(function(t){return "“"+esc(t)+"”";}).join(", ")+" still appears somewhere in the copy - do not share it; try again or use a different tool.":
               "Checked here: none of the named terms appears anywhere in the copy's bytes - removed, not covered. The honest cost: ALL text is gone from the copy (nothing selectable or searchable), because every page is now a picture."]
               .concat(missingS.length?["Not found in the text layer, so nothing was boxed for: "+missingS.map(function(t){return "“"+esc(t)+"”";}).join(", ")+". If that text is inside a scanned image, draw boxes by hand in PDF Studio."]:[]),
        carryBlob:secureBlob,carryName:secureName});
      fileMsg("Done — "+secureName+" is ready: tap the Download button below (image-only, 200 DPI).",true); return;
    }
    if(mode==="pptx"){
      var slides=[],pptxEmpty=[],pptxChars=0,pptxTrunc=0;
      for(var pp=1;pp<=pdf.numPages;pp++){
        var ppage=await pdf.getPage(pp);var ptc=await ppage.getTextContent();
        var linesP=[],curP=null,curYP=null;
        ptc.items.forEach(function(it){
          var yP=it.transform[5];
          if(curP===null||Math.abs(yP-curYP)>2){curP=it.str;linesP.push(curP);curYP=yP;}
          else {curP+=" "+it.str;linesP[linesP.length-1]=curP;}
        });
        linesP=linesP.map(function(l){return l.trim();}).filter(Boolean);
        var pageCharsP=linesP.join(" ").replace(/\s/g,"").length;pptxChars+=pageCharsP;
        if(pageCharsP<10)pptxEmpty.push(pp);
        if(linesP.length>13)pptxTrunc++;
        var titleP=linesP.length?linesP[0].slice(0,90):("Page "+pp);
        var bulletsP=linesP.slice(1,13).map(function(l){return l.slice(0,220);});
        if(!bulletsP.length)bulletsP=["(no further text on this page)"];
        slides.push({title:titleP,bullets:bulletsP});
      }
      if(pptxChars<10){spScannedShow(files[0],pdf.numPages);return;}
      var blobP=await buildPptxBlob(slides);
      var pptxName=spConvName(files[0],"pptx");
      dlBlob(blobP,pptxName);
      var pptxLines=[slides.length+" slide(s) from "+spPageWord(pdf.numPages)+" · "+fmtBytes(blobP.size)+". One slide per page: title = first line, bullets = the rest (max 12 per slide). Layout, images and tables are NOT carried over."];
      if(pptxTrunc)pptxLines.push(pptxTrunc+(pptxTrunc===1?" page":" pages")+" had more than 12 lines of text — the extra lines were left off the slide.");
      var pptxWarn=spEmptyPagesNote(pptxEmpty,pdf.numPages);if(pptxWarn)pptxLines.push(pptxWarn);
      spResultShow({warn:!!pptxWarn,title:"Converted to "+pptxName,lines:pptxLines});
      fileMsg("Done — "+pptxName+" is ready — tap the Download button below to save it (text slides only).",true); return;
    }
    if(mode==="text"||mode==="word"){
      var selPages=null,rangeTxtW=(($("fpRange")&&$("fpRange").value)||"").trim();
      if(rangeTxtW){var parsedW=spParsePages(rangeTxtW,pdf.numPages);if(parsedW.error)throw new Error(parsedW.error);selPages=parsedW.pages;}
      var pageListW=selPages||Array.from({length:pdf.numPages},function(_,i){return i+1;});
      var texts=[],emptyW=[],charsW=0;
      for(var pi=0;pi<pageListW.length;pi++){var p=pageListW[pi];var page=await pdf.getPage(p);var tc=await page.getTextContent();var pageTextW=tc.items.map(function(it){return it.str;}).join(" ");var pcW=pageTextW.replace(/\s/g,"").length;charsW+=pcW;if(pcW<10)emptyW.push(p);texts.push("----- Page "+p+" -----\n"+pageTextW);}
      if(charsW<10){spScannedShow(files[0],pdf.numPages);return;}
      var warnW=spEmptyPagesNote(emptyW,pageListW.length);
      if(mode==="word"){
        var parasW=[];
        texts.forEach(function(block){
          block.split(/\n/).forEach(function(ln){
            var t=pdfSafeText(ln.replace(/^----- Page \d+ -----$/,"").trim());
            if(t)parasW.push(t);
          });
        });
        var docxBlobW=await buildDocxBlob(parasW);
        var wordName=spConvName(files[0],"docx");
        dlBlob(docxBlobW,wordName);
        var wordLines=[parasW.length+" paragraph(s) from "+spPageWord(pageListW.length)+(selPages?" (pages "+spCompactPages(pageListW)+" of "+pdf.numPages+")":"")+" · "+fmtBytes(docxBlobW.size)+". Editable text in reading order only — layout, tables and columns are not preserved."];
        if(warnW)wordLines.push(warnW);
        spResultShow({warn:!!warnW,title:"Converted to "+wordName,lines:wordLines,
          next:[["pdf-to-docx","Need paragraphs + page breaks instead?",files[0],files[0].name],["docx-pdf","Turn this Word file back into a PDF",docxBlobW,wordName]]});
        fileMsg("Done — "+wordName+" is ready — tap the Download button below to save it: text in reading order only, layout not preserved.",true); return;
      }
      var plainText=texts.join("\n\n");
      var txtName=spConvName(files[0],"txt");
      var txtBlob=new Blob([plainText],{type:"text/plain"});
      dlBlob(txtBlob,txtName);
      var wordCount=(plainText.match(/\S+/g)||[]).length;
      $("fileResult").innerHTML='<label class="f">Extracted text ('+spPageWord(pageListW.length)+')</label><textarea class="out" id="spTxtOut" readonly style="min-height:260px">'+esc(plainText)+'</textarea><div class="actions"><button type="button" class="act2" id="spTxtCopy">Copy text</button></div>';
      var copyBtn=$("spTxtCopy");
      if(copyBtn)copyBtn.addEventListener("click",function(){
        var ta=$("spTxtOut");
        function doneCopy(){copyBtn.textContent="Copied ✓";setTimeout(function(){copyBtn.textContent="Copy text";},1600);}
        if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(plainText).then(doneCopy,function(){if(ta){ta.select();try{document.execCommand("copy");}catch(e){}doneCopy();}});
        else if(ta){ta.select();try{document.execCommand("copy");}catch(e){}doneCopy();}
      });
      var txtLines=[wordCount.toLocaleString()+" words · "+plainText.length.toLocaleString()+" characters from "+spPageWord(pageListW.length)+(selPages?" (pages "+spCompactPages(pageListW)+" of "+pdf.numPages+")":"")+" · "+txtName+" ("+fmtBytes(txtBlob.size)+") is staged on the Download bar, or copy the text below."];
      if(warnW)txtLines.push(warnW);
      spResultShow({warn:!!warnW,title:"Extracted text from "+files[0].name,lines:txtLines});
      fileMsg("Done — text extracted locally. "+txtName+" is ready on the Download bar below.",true); return;
    }
    if(mode==="invert"){
      var scopeI=(($("fpScope")&&$("fpScope").value)||"all");
      var pickedI=SPB2.invertPages(scopeI,(($("fpRange")&&$("fpRange").value)||""),pdf.numPages,spParsePages);
      if(pickedI.error)throw new Error(pickedI.error);
      var invertSetI={};pickedI.pages.forEach(function(n){invertSetI[n]=1;});
      var dpiI=Math.max(72,Math.min(300,parseInt(($("fpDpi")&&$("fpDpi").value)||"150",10)||150));
      var invertModeI=(($("fpInvertMode")&&$("fpInvertMode").value)||"full");
      if(["full","dark","sepia","grayscale"].indexOf(invertModeI)<0)invertModeI="full";
      var preserveI=!!($("fpPreserveImages")&&$("fpPreserveImages").checked)&&(invertModeI==="full"||invertModeI==="dark");
      var ndI=await PDFLib.PDFDocument.create();
      var srcDocI=null,preservedI=0,preserveMissI=0;
      if(pickedI.pages.length<pdf.numPages)srcDocI=await loadPdfForEdit(files[0]);
      for(var rp=1;rp<=pdf.numPages;rp++){
        if(!invertSetI[rp]){
          var copiedI=await ndI.copyPages(srcDocI,[rp-1]);ndI.addPage(copiedI[0]);
          continue;
        }
        var rpage=await pdf.getPage(rp);
        var rvp1=rpage.getViewport({scale:1});
        var rvp2=rpage.getViewport({scale:dpiI/72});
        var rcv=document.createElement("canvas"); rcv.width=Math.round(rvp2.width); rcv.height=Math.round(rvp2.height);
        var rctx=rcv.getContext("2d");
        rctx.fillStyle="#000000";rctx.fillRect(0,0,rcv.width,rcv.height);
        await rpage.render({canvasContext:rctx,viewport:rvp2}).promise;
        var origCv=null;
        if(preserveI){
          origCv=document.createElement("canvas");origCv.width=rcv.width;origCv.height=rcv.height;
          origCv.getContext("2d").drawImage(rcv,0,0);
        }
        var rid=rctx.getImageData(0,0,rcv.width,rcv.height),rdd=rid.data;
        for(var ri2=0;ri2<rdd.length;ri2+=4){var pxI=SPB2.invertPixel(rdd[ri2],rdd[ri2+1],rdd[ri2+2],invertModeI);rdd[ri2]=pxI[0];rdd[ri2+1]=pxI[1];rdd[ri2+2]=pxI[2];}
        rctx.putImageData(rid,0,0);
        if(preserveI&&origCv){
          /* Restore photo regions from the pre-inversion render. Image
             placement comes from the operator list CTM at each paint. */
          try{
            var ops=await rpage.getOperatorList();
            var OPS=pdfjsLib.OPS,ctm=[1,0,0,1,0,0],stackI=[],rectsI=[];
            function mulI(m,n){return [m[0]*n[0]+m[1]*n[2],m[0]*n[1]+m[1]*n[3],m[2]*n[0]+m[3]*n[2],m[2]*n[1]+m[3]*n[3],m[4]*n[0]+m[5]*n[2]+n[4],m[4]*n[1]+m[5]*n[3]+n[5]];}
            for(var oi=0;oi<ops.fnArray.length;oi++){
              var fn=ops.fnArray[oi],args=ops.argsArray[oi];
              if(fn===OPS.save)stackI.push(ctm.slice());
              else if(fn===OPS.restore)ctm=stackI.pop()||[1,0,0,1,0,0];
              else if(fn===OPS.transform)ctm=mulI(args,ctm);
              else if(fn===OPS.paintImageXObject||fn===OPS.paintInlineImageXObject||fn===OPS.paintImageMaskXObject){
                var corners=[[0,0],[1,0],[0,1],[1,1]].map(function(pt){
                  return [ctm[0]*pt[0]+ctm[2]*pt[1]+ctm[4],ctm[1]*pt[0]+ctm[3]*pt[1]+ctm[5]];
                });
                var xsI=corners.map(function(c){return c[0];}),ysI=corners.map(function(c){return c[1];});
                rectsI.push({x:Math.min.apply(null,xsI),y:Math.min.apply(null,ysI),x2:Math.max.apply(null,xsI),y2:Math.max.apply(null,ysI)});
              }
            }
            var scI=dpiI/72;
            rectsI.forEach(function(rc){
              var dx=rc.x*scI,dy=rcv.height-rc.y2*scI,dw=(rc.x2-rc.x)*scI,dh=(rc.y2-rc.y)*scI;
              if(dw>2&&dh>2){rctx.drawImage(origCv,dx,dy,dw,dh,dx,dy,dw,dh);preservedI++;}
            });
            if(!rectsI.length)preserveMissI++;
          }catch(ePres){preserveMissI++;}
        }
        var rjpeg=await new Promise(function(res){rcv.toBlob(res,"image/jpeg",0.92);});
        var rimg=await ndI.embedJpg(await rjpeg.arrayBuffer());
        var rpg=ndI.addPage([rvp1.width,rvp1.height]);
        rpg.drawImage(rimg,{x:0,y:0,width:rvp1.width,height:rvp1.height});
      }
      var invName=spOutName(files[0],"inverted");
      var invBlob=await saveDoc(ndI,invName);
      var keptI=pdf.numPages-pickedI.pages.length;
      var invModeLabel={full:"Full invert",dark:"Dark (soft invert)",sepia:"Sepia (warm paper tone, not inverted)",grayscale:"Grayscale (not inverted)"}[invertModeI];
      var invLines=[spPageWord(pickedI.pages.length)+" converted — "+invModeLabel+" — at "+dpiI+" DPI ("+esc(spCompactPages(pickedI.pages))+")"+(keptI?" · "+spPageWord(keptI)+" copied untouched, text still selectable there":"")+" · "+fmtBytes(files[0].size)+" → "+fmtBytes(invBlob.size)+". Inverted pages are pictures in the copy, so their text is no longer selectable or searchable."];
      if(preserveI)invLines.push(preservedI?preservedI+" photo region(s) kept in their original colours.":"No photo regions were found to preserve, so every colour on the inverted pages was flipped.");
      if(preserveI&&preserveMissI&&preservedI)invLines.push("On "+preserveMissI+" inverted page(s) no separate photo region could be identified, so those pages were inverted whole.");
      $ ("fileResult").innerHTML="";
      spResultShow({title:"Inverted — "+invName+" is ready",lines:invLines,carryBlob:invBlob,carryName:invName});
      fileMsg("Done — "+invName+" is ready — tap the Download button below to save it.",true); return;
    }
    if(mode==="rasterize"){
      var ndR=await PDFLib.PDFDocument.create();
      for(var rp2=1;rp2<=pdf.numPages;rp2++){
        var rpage2=await pdf.getPage(rp2);
        var rvp12=rpage2.getViewport({scale:1});
        var rvp22=rpage2.getViewport({scale:2});
        var rcv2=document.createElement("canvas"); rcv2.width=rvp22.width; rcv2.height=rvp22.height;
        var rctx2=rcv2.getContext("2d");
        rctx2.fillStyle="#ffffff";rctx2.fillRect(0,0,rcv2.width,rcv2.height);
        await rpage2.render({canvasContext:rctx2,viewport:rvp22}).promise;
        var rjpeg2=await new Promise(function(res){rcv2.toBlob(res,"image/jpeg",0.92);});
        var rimg2=await ndR.embedJpg(await rjpeg2.arrayBuffer());
        var rpg2=ndR.addPage([rvp12.width,rvp12.height]);
        rpg2.drawImage(rimg2,{x:0,y:0,width:rvp12.width,height:rvp12.height});
      }
      await saveDoc(ndR,"rasterized.pdf");
      $("fileResult").innerHTML='<p class="mono" style="font-size:.9rem">Every page was rendered at 2x and rebuilt as rasterized.pdf - the document now looks identical but is made of pictures. As stated on the tool: pages are images in the copy, so text is no longer selectable or searchable there.</p>';
      fileMsg("Done — rasterized.pdf is ready — tap the Download button below to save it.",true); return;
    }
    if(mode==="bmp"){
      var bmpRange=(($("fpRange")&&$("fpRange").value)||"").trim(),bmpPages=null;
      if(bmpRange){var parsedB=spParsePages(bmpRange,pdf.numPages);if(parsedB.error)throw new Error(parsedB.error);bmpPages=parsedB.pages;}
      var bmpList=bmpPages||Array.from({length:pdf.numPages},function(_,i){return i+1;});
      var bmpScale=(($("fpQuality")&&$("fpQuality").value)==="print")?2:1;
      if(typeof JSZip==="undefined"&&bmpList.length>1)throw new Error("The ZIP library didn't load — check your connection and reload (it is only needed to bundle several pages).");
      var zipB=bmpList.length>1?new JSZip():null,bmpBytesTotal=0;
      for(var bpi=0;bpi<bmpList.length;bpi++){var bp=bmpList[bpi];
        var bpage2=await pdf.getPage(bp);
        var bvp2=bpage2.getViewport({scale:bmpScale});
        var bcv2=document.createElement("canvas"); bcv2.width=Math.floor(bvp2.width); bcv2.height=Math.floor(bvp2.height);
        var bctx2=bcv2.getContext("2d"); bctx2.fillStyle="#ffffff"; bctx2.fillRect(0,0,bcv2.width,bcv2.height);
        await bpage2.render({canvasContext:bctx2,viewport:bvp2}).promise;
        var bidata=bctx2.getImageData(0,0,bcv2.width,bcv2.height);
        var bmpArr=SPX.bmpBytes(bidata.data,bcv2.width,bcv2.height);
        bmpBytesTotal+=bmpArr.length;
        if(zipB)zipB.file(spBaseName(files[0].name)+"-page-"+bp+".bmp",bmpArr);
        else dlBlob(new Blob([bmpArr],{type:"image/bmp"}),spBaseName(files[0].name)+"-page-"+bp+".bmp");
      }
      var bmpZipName=spConvName(files[0],"zip","images"),bmpOutSize=bmpBytesTotal;
      if(zipB){var zb2=await zipB.generateAsync({type:"blob"});bmpOutSize=zb2.size;dlBlob(zb2,bmpZipName);}
      spResultShow({title:"Converted "+spPageWord(bmpList.length)+" to BMP",
        lines:[bmpList.length+" BMP image(s) at "+(bmpScale===2?"Print":"Screen")+" quality · "+fmtBytes(bmpOutSize)+(zipB?" in "+bmpZipName:"")+". BMP is uncompressed, so files are large — JPG or PNG from PDF to Image is far smaller."]});
      fileMsg("Done — your BMP file(s) are ready — tap the Download button below to save.",true); return;
    }
    if(mode==="tables"){
      var csvLines=[],tablesEmpty=[];
      for(var tp=1;tp<=pdf.numPages;tp++){
        var tpage=await pdf.getPage(tp);
        var ttc=await tpage.getTextContent();
        var rowMap={};
        ttc.items.forEach(function(it){
          if(!it.str||!it.str.trim())return;
          var yKey=Math.round(it.transform[5]/3)*3;
          if(!rowMap[yKey])rowMap[yKey]=[];
          rowMap[yKey].push({x:it.transform[4],str:it.str});
        });
        var yKeys=Object.keys(rowMap).map(Number).sort(function(a,b){return b-a;});
        if(!yKeys.length)tablesEmpty.push(tp);
        yKeys.forEach(function(yk){
          var cells=rowMap[yk].sort(function(a,b){return a.x-b.x;}).map(function(c){return c.str;});
          csvLines.push(cells.map(csvEscape).join(","));
        });
      }
      if(!csvLines.length){spScannedShow(files[0],pdf.numPages);return;}
      var csvText=csvLines.join("\n");
      var csvName=spConvName(files[0],"csv","tables");
      var csvBlob=new Blob([csvText],{type:"text/csv"});
      dlBlob(csvBlob,csvName);
      $("fileResult").innerHTML='<p class="mono" style="font-size:.9rem">Preview (first '+Math.min(30,csvLines.length)+' of '+csvLines.length+' rows):</p><textarea class="out" readonly style="min-height:180px">'+esc(csvLines.slice(0,30).join("\n"))+'</textarea>';
      var tablesWarn=spEmptyPagesNote(tablesEmpty,pdf.numPages);
      var tablesLines=[csvLines.length+" row(s) from "+spPageWord(pdf.numPages)+" · "+fmtBytes(csvBlob.size)+". Every text row is included, not only tables — headings and prose appear too. Check the CSV before trusting it: borderless tables and merged cells can scramble."];
      if(tablesWarn)tablesLines.push(tablesWarn);
      spResultShow({warn:!!tablesWarn,title:"Extracted rows into "+csvName,lines:tablesLines});
      fileMsg("Done — "+csvName+" is ready — tap the Download button below to save it.",true); return;
    }
    if(mode==="todocx"){
      var docxRange=(($("fpRange")&&$("fpRange").value)||"").trim(),docxPages=null;
      if(docxRange){var parsedD=spParsePages(docxRange,pdf.numPages);if(parsedD.error)throw new Error(parsedD.error);docxPages=parsedD.pages;}
      var docxList=docxPages||Array.from({length:pdf.numPages},function(_,i){return i+1;});
      var paras=[],docxEmpty=[],docxChars=0;
      for(var dpi=0;dpi<docxList.length;dpi++){var dp=docxList[dpi];
        var dpage=await pdf.getPage(dp);
        var dtc=await dpage.getTextContent();
        var dRows={};
        dtc.items.forEach(function(it){
          if(!it.str)return;
          var yk2=Math.round(it.transform[5]/3)*3;
          if(!dRows[yk2])dRows[yk2]=[];
          dRows[yk2].push({x:it.transform[4],str:it.str});
        });
        var dk=Object.keys(dRows).map(Number).sort(function(a,b){return b-a;});
        dk.forEach(function(k2){
          var lineT=dRows[k2].sort(function(a,b){return a.x-b.x;}).map(function(c){return c.str;}).join(" ").replace(/\s+/g," ").trim();
          if(lineT)paras.push(lineT);
        });
        var pageCharsD=paras.slice(paras._mark||0).join(" ").replace(/\s/g,"").length;
        docxChars+=pageCharsD;if(pageCharsD<10)docxEmpty.push(dp);
        paras.push(null); // page break marker
        paras._mark=paras.length;
      }
      if(docxChars<10){spScannedShow(files[0],pdf.numPages);return;}
      var docxBlob=await buildDocxBlob(paras);
      var docxName=spConvName(files[0],"docx");
      dlBlob(docxBlob,docxName);
      var docxWarn=spEmptyPagesNote(docxEmpty,docxList.length);
      var docxLines=[paras.filter(Boolean).length+" paragraph(s) from "+spPageWord(docxList.length)+(docxPages?" (pages "+spCompactPages(docxList)+" of "+pdf.numPages+")":"")+", page breaks kept · "+fmtBytes(docxBlob.size)+". Layout, tables and columns do not survive — PDF stores positioned glyphs, not paragraphs."];
      if(docxWarn)docxLines.push(docxWarn);
      spResultShow({warn:!!docxWarn,title:"Converted to "+docxName,lines:docxLines,
        next:[["pdf-word","Need plain reading-order text instead?",files[0],files[0].name],["docx-pdf","Turn this Word file back into a PDF",docxBlob,docxName]]});
      fileMsg("Done — "+docxName+" is ready — tap the Download button below to save it.",true); return;
    }
    var imgFmt=mode==="png"?"image/png":mode==="webp"?"image/webp":"image/jpeg";
    var imgExt=mode==="png"?"png":mode==="webp"?"webp":"jpg";
    var imgRange=(($("fpRange")&&$("fpRange").value)||"").trim(),imgPages=null;
    if(imgRange){var parsedI=spParsePages(imgRange,pdf.numPages);if(parsedI.error)throw new Error(parsedI.error);imgPages=parsedI.pages;}
    var imgList=imgPages||Array.from({length:pdf.numPages},function(_,i){return i+1;});
    var imgQual=(($("fpQuality")&&$("fpQuality").value)==="print")?"print":"screen";
    var dpiIn2=parseFloat(($("fpDpi")&&$("fpDpi").value)||"");
    var imgDpi=dpiIn2>0?Math.max(36,Math.min(600,dpiIn2)):(imgQual==="print"?180:108);
    var imgScale=imgDpi/72;
    var jqIn2=parseFloat(($("fpJpegQ")&&$("fpJpegQ").value)||"");
    var imgQ=jqIn2>0?Math.max(0.1,Math.min(1,jqIn2/100)):(imgQual==="print"?0.92:0.85);
    var imgPack=(($("fpPack")&&$("fpPack").value)||"zip");
    var useZip=imgList.length>1&&imgPack!=="separate";
    if(useZip&&typeof JSZip==="undefined")throw new Error("The ZIP library didn't load — needed to bundle multiple pages. Choose 'Separate image files' or reload.");
    var zipImg=useZip?new JSZip():null;
    var res=$("fileResult");res.innerHTML="<p class='mono' style='font-size:.9rem'>Rendering "+imgList.length+" page(s) as "+imgExt.toUpperCase()+" at "+Math.round(imgDpi)+" DPI"+(imgExt==="jpg"||imgExt==="webp"?", quality "+Math.round(imgQ*100):"")+":</p>";
    var previewCap=Math.min(5,imgList.length),imgTotalBytes=0;
    for(var qi=0;qi<imgList.length;qi++){var q=imgList[qi];
      var pg2=await pdf.getPage(q);var vp=pg2.getViewport({scale:imgScale});var cv=document.createElement("canvas");cv.width=vp.width;cv.height=vp.height;
      var ctxImg=cv.getContext("2d");ctxImg.fillStyle="#ffffff";ctxImg.fillRect(0,0,cv.width,cv.height);
      await pg2.render({canvasContext:ctxImg,viewport:vp}).promise;
      var rawBlob=await new Promise(function(resB){cv.toBlob(resB,imgFmt,imgQ);});
      if(!rawBlob)throw new Error("Failed to encode page "+q+" as image.");
      var pageBlob=rawBlob;
      if(imgExt==="jpg"||imgExt==="png"){
        var rawBytes=new Uint8Array(await rawBlob.arrayBuffer());
        var tagged=imgExt==="jpg"?SPB1.jpegSetDpi(rawBytes,imgDpi):SPB1.pngSetDpi(rawBytes,imgDpi);
        pageBlob=new Blob([tagged],{type:imgFmt});
      }
      imgTotalBytes+=pageBlob.size;
      var prefixRaw=(($("fpPrefix")&&$("fpPrefix").value)||"").trim().replace(/[\\/:*?"<>|]/g,"-");
      var withNum=!($("fpPageNum")&&!$("fpPageNum").checked);
      var pageName=(prefixRaw||spBaseName(files[0].name))+(withNum?"-page-"+q:(imgList.length>1?"-"+(qi+1):""))+"."+imgExt;
      if(zipImg)zipImg.file(pageName,await pageBlob.arrayBuffer());
      else dlBlob(pageBlob,pageName);
      if(qi<previewCap){
        var wrap=document.createElement("div");
        wrap.innerHTML='<p class="mono" style="font-size:.85rem">Page '+q+' · '+esc(pageName)+' · '+fmtBytes(pageBlob.size)+'</p>';
        cv.style.maxWidth="100%";cv.style.border="1px solid var(--line)";cv.style.borderRadius="10px";
        wrap.appendChild(cv);
        var link=document.createElement("a");link.className="act2";link.textContent="Download page "+q+" as "+imgExt.toUpperCase();link.style.display="inline-block";link.style.margin="8px 0 16px";link.style.textDecoration="none";
        link.href=URL.createObjectURL(pageBlob);link.download=pageName;
        wrap.appendChild(link); res.appendChild(wrap);
      }
    }
    var imgZipName=spConvName(files[0],"zip","images"),imgOutSize=imgTotalBytes;
    if(zipImg){var zbImg=await zipImg.generateAsync({type:"blob"});imgOutSize=zbImg.size;dlBlob(zbImg,imgZipName);}
    if(imgList.length>previewCap){var moreP=document.createElement("p");moreP.className="mono";moreP.style.fontSize=".85rem";moreP.textContent="Preview shows the first "+previewCap+" pages — all "+imgList.length+" pages were converted"+(zipImg?" and are in "+imgZipName:".");res.appendChild(moreP);}
    spResultShow({title:"Converted "+spPageWord(imgList.length)+" to "+imgExt.toUpperCase(),
      lines:[imgList.length+" image(s)"+(imgPages?" (pages "+spCompactPages(imgList)+" of "+pdf.numPages+")":"")+" at "+Math.round(imgDpi)+" DPI"+(imgExt==="jpg"||imgExt==="webp"?", quality "+Math.round(imgQ*100):"")+" · "+fmtBytes(imgOutSize)+(zipImg?" in "+imgZipName:imgList.length>1?" as separate downloads on the Download bar":"")+"."+(imgExt==="webp"?" WebP has no standard DPI tag; the pixel size carries the resolution.":" The DPI is written into each image header.")]});

    fileMsg("Done — your image file(s) are ready — tap the Download button below to save.",true); return;
    }finally{if(!keepPdfAlive){try{pdf.destroy();}catch(e){}}}
  }
  if(mode==="repair"){
    var rawRp=await pdfReadBytes(files[0]);
    var salvaged=null;
    try{
      if(typeof pdfBytesHasEncrypt==="function"&&pdfBytesHasEncrypt(rawRp))throw new Error("encrypted");
      salvaged=await PD.load(rawRp.slice(),{updateFieldAppearances:false});
    }catch(e0){
      try{
        var qRep=await qpdfRun(["--password=","/in.pdf","--decrypt","/out.pdf"],rawRp.slice(),[]);
        salvaged=await PD.load(qRep.slice(),{updateFieldAppearances:false});
      }catch(eQ){
        try{salvaged=await loadPdfDocSafe(rawRp.slice());}
        catch(e1){
          try{salvaged=await loadPdfForEdit(files[0]);}
          catch(e2){throw new Error("This PDF could not be opened cleanly in the browser. Browser repair only fixes mild structural damage (broken cross-reference tables, bad offsets); badly damaged files need a server-grade repair tool. If it is password-protected, try Unlock PDF first.");}
        }
      }
    }
    var ndRp=await PDFLib.PDFDocument.create();
    var cpsRp=await ndRp.copyPages(salvaged,salvaged.getPageIndices());
    cpsRp.forEach(function(p){ndRp.addPage(p);});
    await saveDoc(ndRp,"repaired.pdf");
    $("fileResult").innerHTML='<p class="mono" style="font-size:.9rem">Recovered '+cpsRp.length+' page(s) into a fresh, cleanly-written file. Browser repair handles mild corruption only — content already lost from the file cannot be recovered.</p>';
    fileMsg("Done — repaired.pdf is ready — tap the Download button below to save it.",true);
    return;
  }
  if(mode==="addimage"){
    var pdfFile=null,imgFile=null;
    for(var af=0;af<files.length;af++){var ff=files[af];if(ff.type==="application/pdf"||/\.pdf$/i.test(ff.name))pdfFile=ff;else if(ff.type.indexOf("image/")===0)imgFile=ff;}
    if(!pdfFile)throw new Error("Choose the Main PDF — this tool needs one PDF and one image (PNG or JPG).");
    if(!imgFile)throw new Error("Choose the Image to place too (PNG or JPG) — pick both files in the picker.");
    var docAI=await loadPdfForEdit(pdfFile);
    var imgBuf=await imgFile.arrayBuffer();
    var embAI;
    try{embAI=(imgFile.type==="image/png"||/\.png$/i.test(imgFile.name))?await docAI.embedPng(imgBuf):await docAI.embedJpg(imgBuf);}
    catch(eAI){throw new Error("Couldn't read "+imgFile.name+" as a PNG or JPG image. Convert it to PNG or JPG first, then try again.");}
    var whereAI=(($("fpText")&&$("fpText").value)||"last");
    var pagesAI=docAI.getPages();
    var chosenAI=(window.SP5&&SP5.toolId==="pdf-add-image"&&SP5.page>=1)?Math.min(SP5.page,pagesAI.length):pagesAI.length;
    var targetsAI=(whereAI==="all")?pagesAI:(whereAI==="first")?[pagesAI[0]]:(whereAI==="chosen")?[pagesAI[chosenAI-1]]:[pagesAI[pagesAI.length-1]];
    var wantWAI=parseFloat(($("fpSize")&&$("fpSize").value)||"180")||180;
    var iwAI=Math.min(wantWAI,embAI.width*2),ihAI=embAI.height*(iwAI/embAI.width);
    var placeAI=(window.SP5&&SP5.toolId==="pdf-add-image")?SP5:null;
    targetsAI.forEach(function(pg){
      var szAI=pg.getSize();
      var wAI=Math.min(iwAI,szAI.width-24),hAI=ihAI*(wAI/iwAI);
      if(hAI>szAI.height-24){hAI=szAI.height-24;wAI=iwAI*(hAI/ihAI);}
      var cxAI=placeAI?placeAI.x*szAI.width:szAI.width-wAI/2-36;
      var cyAI=placeAI?(1-placeAI.y)*szAI.height:hAI/2+36;
      var xAI=Math.max(6,Math.min(szAI.width-wAI-6,cxAI-wAI/2));
      var yAI=Math.max(6,Math.min(szAI.height-hAI-6,cyAI-hAI/2));
      pg.drawImage(embAI,{x:xAI,y:yAI,width:wAI,height:hAI});
    });
    var aiName=spOutName(pdfFile,"with-image");
    var aiBlob=await saveDoc(docAI,aiName);
    $("fileResult").innerHTML="";
    spResultShow({title:"Image added — "+aiName+" is ready",
      lines:["Placed "+esc(imgFile.name)+" on "+(whereAI==="all"?("all "+spPageWord(pagesAI.length)):(whereAI==="first"?"the first page":whereAI==="chosen"?("page "+chosenAI):"the last page"))+" of "+esc(pdfFile.name)+", "+Math.round(iwAI)+" pt wide · "+fmtBytes(pdfFile.size)+" → "+fmtBytes(aiBlob.size)+". The rest of the PDF is untouched — text stays selectable."],
      carryBlob:aiBlob,carryName:aiName});
    fileMsg("Done — "+aiName+" is ready: tap the Download button below to save it.",true); return;
  }
  if(mode==="anyimg2pdf"){
    var docA2=await PDFLib.PDFDocument.create();
    var addedA=0,failedA=[];
    async function imageToJpegBytes(file){
      var url=URL.createObjectURL(file);
      try{
        var im=await new Promise(function(res,rej){
          var el=new Image();
          el.onload=function(){res(el);};
          el.onerror=function(){rej(new Error("decode"));};
          el.src=url;
        });
        var w=im.naturalWidth||im.width,h=im.naturalHeight||im.height;
        if(!w||!h)throw new Error("no size");
        var scale=Math.min(1,1600/w);
        var cv=document.createElement("canvas");
        cv.width=Math.max(1,Math.round(w*scale));cv.height=Math.max(1,Math.round(h*scale));
        var cx=cv.getContext("2d");
        cx.fillStyle="#ffffff";cx.fillRect(0,0,cv.width,cv.height);
        cx.drawImage(im,0,0,cv.width,cv.height);
        var blob=await new Promise(function(res){cv.toBlob(res,"image/jpeg",0.92);});
        if(!blob)throw new Error("encode");
        return {bytes:await blob.arrayBuffer(),w:cv.width,h:cv.height};
      }finally{URL.revokeObjectURL(url);}
    }
    var anyPageMode=(($("pdfPageSize")&&$("pdfPageSize").value)||"fit");
    var anyOrient=(($("pdfOrient")&&$("pdfOrient").value)||"portrait");
    var anyMarginPt=Math.max(0,parseFloat(($("pdfMargin")&&$("pdfMargin").value)||"0")||0)*72/25.4;
    for(var ai=0;ai<files.length;ai++){
      try{
        var conv=await imageToJpegBytes(files[ai]);
        var embA2=await docA2.embedJpg(conv.bytes);
        if(anyPageMode==="fit"){
          var scA2=Math.min(1,595/conv.w,842/conv.h);
          var pgA2=docA2.addPage([Math.max(50,conv.w*scA2),Math.max(50,conv.h*scA2)]);
          pgA2.drawImage(embA2,{x:0,y:0,width:conv.w*scA2,height:conv.h*scA2});
        }else{
          var baseA=anyPageMode==="letter"?[612,792]:[595.28,841.89];
          if(anyOrient==="landscape")baseA=[baseA[1],baseA[0]];
          var awA=baseA[0]-2*anyMarginPt,ahA=baseA[1]-2*anyMarginPt;
          if(awA<24||ahA<24)throw new Error("margin");
          var scPA=Math.min(awA/conv.w,ahA/conv.h);
          var pgPA=docA2.addPage(baseA);
          pgPA.drawImage(embA2,{x:(baseA[0]-conv.w*scPA)/2,y:(baseA[1]-conv.h*scPA)/2,width:conv.w*scPA,height:conv.h*scPA});
        }
        addedA++;
      }catch(eA){if(eA&&eA.message==="margin")throw new Error("That margin is larger than the page.");failedA.push(files[ai].name);}
    }
    if(!addedA)throw new Error("None of those images could be decoded by this browser. TIFF and HEIC only work where the browser itself supports them (HEIC: Safari; TIFF: almost nowhere) — convert those to PNG or JPG first.");
    var anyName=spBaseName(files[0].name)+(files.length>1?"-images":"")+".pdf";
    var anyBlob=await saveDoc(docA2,anyName);
    var anyLines=[addedA+" image(s) · "+spPageWord(addedA)+" · "+fmtBytes(anyBlob.size)+". "+(anyPageMode==="fit"?"Each page fits its image.":"Pages are "+(anyPageMode==="letter"?"US Letter":"A4")+" "+anyOrient+", image centred with a "+Math.round(anyMarginPt*25.4/72)+" mm margin, never stretched.")];
    if(failedA.length)anyLines.push("Could not be decoded by this browser and were skipped: "+failedA.map(esc).join(", ")+".");
    spResultShow({warn:!!failedA.length,title:"Created "+anyName,lines:anyLines,carryBlob:anyBlob,carryName:anyName});
    fileMsg("Done — "+anyName+" is ready — tap the Download button below to save it.",true); return;
  }
  if(mode==="cbzpdf"){
    if(typeof JSZip==="undefined")throw new Error("The ZIP library didn't load — check your connection and reload.");
    var zipC;
    try{zipC=await JSZip.loadAsync(await files[0].arrayBuffer());}
    catch(eC){throw new Error("That file could not be opened as a CBZ (ZIP) archive — CBR files are RAR archives and are not supported.");}
    var namesC=Object.keys(zipC.files).filter(function(nm){return !zipC.files[nm].dir&&/\.(jpe?g|png|webp|gif|bmp|avif)$/i.test(nm);}).sort(function(a,b){return a.localeCompare(b,undefined,{numeric:true});});
    if(!namesC.length)throw new Error("No page images (JPG / PNG / WebP / GIF / BMP) found inside that archive.");
    var docC=await PDFLib.PDFDocument.create();
    var addedC=0,failedC=[];
    for(var ci2=0;ci2<namesC.length;ci2++){
      var blobC=await zipC.files[namesC[ci2]].async("blob");
      var urlC=URL.createObjectURL(blobC);
      try{
        var imC=await new Promise(function(res,rej){var el=new Image();el.onload=function(){res(el);};el.onerror=function(){rej(new Error("decode"));};el.src=urlC;});
        var wC=imC.naturalWidth||imC.width,hC=imC.naturalHeight||imC.height;
        if(!wC||!hC)throw new Error("no size");
        var scC=Math.min(1,1600/wC);
        var cvC=document.createElement("canvas");cvC.width=Math.max(1,Math.round(wC*scC));cvC.height=Math.max(1,Math.round(hC*scC));
        var cxC=cvC.getContext("2d");cxC.fillStyle="#ffffff";cxC.fillRect(0,0,cvC.width,cvC.height);cxC.drawImage(imC,0,0,cvC.width,cvC.height);
        var jpgC=await new Promise(function(res){cvC.toBlob(res,"image/jpeg",0.92);});
        var embC=await docC.embedJpg(await jpgC.arrayBuffer());
        var pgC=docC.addPage([cvC.width,cvC.height]);
        pgC.drawImage(embC,{x:0,y:0,width:cvC.width,height:cvC.height});
        addedC++;
      }catch(eC2){failedC.push(namesC[ci2]);}
      URL.revokeObjectURL(urlC);
    }
    if(!addedC)throw new Error("None of the archive's images could be decoded by this browser.");
    await saveDoc(docC,"comic.pdf");
    $("fileResult").innerHTML='<p class="mono" style="font-size:.9rem">'+addedC+' page(s) converted from '+esc(files[0].name)+' into comic.pdf, in filename order.'+(failedC.length?"<br><br>Skipped (undecodable): "+failedC.map(esc).join(", "):"")+'</p>';
    fileMsg("Done — comic.pdf is ready — tap the Download button below to save it.",true); return;
  }
  if(mode==="emlpdf"){
    var rawE=await files[0].text();
    var splitAt=rawE.search(/\r?\n\r?\n/);
    var headRaw=splitAt>=0?rawE.slice(0,splitAt):"";
    var bodyRaw=splitAt>=0?rawE.slice(splitAt).replace(/^\r?\n\r?\n/,""):"";
    var headers={};
    headRaw.replace(/\r\n[ \t]+/g," ").replace(/\n[ \t]+/g," ").split(/\r?\n/).forEach(function(line){
      var ci3=line.indexOf(":");
      if(ci3>0){var k=line.slice(0,ci3).trim().toLowerCase();if(!headers[k])headers[k]=line.slice(ci3+1).trim();}
    });
    function decodeWords(s){
      if(!s)return "";
      return s.replace(/=\?([^?]+)\?([BQbq])\?([^?]*)\?=/g,function(m,charset,enc,txt){
        try{
          if(enc.toUpperCase()==="B"){
            var bin=atob(txt),bytes=new Uint8Array(bin.length);
            for(var i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
            return new TextDecoder(charset||"utf-8").decode(bytes);
          }
          var q=txt.replace(/_/g," ").replace(/=([0-9A-Fa-f]{2})/g,function(mm,h){return String.fromCharCode(parseInt(h,16));});
          return q;
        }catch(e){return txt;}
      });
    }
    function decodeBody(text,cte){
      if(/base64/i.test(cte||"")){
        try{
          var bin=atob(text.replace(/\s+/g,"")),bytes=new Uint8Array(bin.length);
          for(var i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
          return new TextDecoder("utf-8").decode(bytes);
        }catch(e){return text;}
      }
      if(/quoted-printable/i.test(cte||"")){
        return text.replace(/=\r?\n/g,"").replace(/=([0-9A-Fa-f]{2})/g,function(mm,h){return String.fromCharCode(parseInt(h,16));});
      }
      return text;
    }
    var bodyText="";
    var ctype=headers["content-type"]||"text/plain";
    var boundaryMatch=ctype.match(/boundary="?([^";]+)"?/);
    var attachNames=[];
    if(boundaryMatch){
      var partsE=bodyRaw.split("--"+boundaryMatch[1]);
      var plainPart=null,htmlPart=null;
      partsE.forEach(function(part){
        var pSplit=part.search(/\r?\n\r?\n/);
        if(pSplit<0)return;
        var pHead=part.slice(0,pSplit),pBody=part.slice(pSplit).replace(/^\r?\n\r?\n/,"");
        var disp=(pHead.match(/content-disposition:\s*([^\r\n]+)/i)||[])[1]||"";
        var fnM=pHead.match(/filename="?([^";\r\n]+)"?/i);
        if(/attachment/i.test(disp)){if(fnM)attachNames.push(decodeWords(fnM[1]));return;}
        var pct=(pHead.match(/content-type:\s*([^\r\n;]+)/i)||[])[1]||"";
        var pcte=(pHead.match(/content-transfer-encoding:\s*([^\r\n]+)/i)||[])[1]||"";
        if(/text\/plain/i.test(pct))plainPart=decodeBody(pBody,pcte);
        else if(/text\/html/i.test(pct))htmlPart=decodeBody(pBody,pcte);
      });
      bodyText=plainPart||(htmlPart?htmlPart.replace(/<style[\s\S]*?<\/style>/gi," ").replace(/<script[\s\S]*?<\/script>/gi," ").replace(/<br\s*\/?>/gi,"\n").replace(/<\/p>/gi,"\n\n").replace(/<[^>]+>/g," ").replace(/&nbsp;/g," ").replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/[ \t]+/g," "):"");
    }else if(/text\/html/i.test(ctype)){
      bodyText=decodeBody(bodyRaw,headers["content-transfer-encoding"]).replace(/<style[\s\S]*?<\/style>/gi," ").replace(/<script[\s\S]*?<\/script>/gi," ").replace(/<br\s*\/?>/gi,"\n").replace(/<\/p>/gi,"\n\n").replace(/<[^>]+>/g," ").replace(/&nbsp;/g," ").replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/[ \t]+/g," ");
    }else{
      bodyText=decodeBody(bodyRaw,headers["content-transfer-encoding"]);
    }
    var linesML=[];
    linesML.push("From: "+decodeWords(headers["from"]||"(unknown)"));
    linesML.push("To: "+decodeWords(headers["to"]||""));
    if(headers["cc"])linesML.push("Cc: "+decodeWords(headers["cc"]));
    linesML.push("Date: "+(headers["date"]||""));
    linesML.push("Subject: "+decodeWords(headers["subject"]||"(no subject)"));
    linesML.push("");
    linesML.push("----------------------------------------------------------------");
    linesML.push("");
    bodyText.replace(/\r\n?/g,"\n").split("\n").forEach(function(l){linesML.push(l);});
    if(attachNames.length){
      linesML.push("","----------------------------------------------------------------","");
      linesML.push("Attachments (listed only, not embedded): "+attachNames.join(", "));
    }
    var bytesML=await SPX.textToPdfBytes(linesML,decodeWords(headers["subject"]||"Email"));
    stagePdf(bytesML,"email.pdf");
    $("fileResult").innerHTML='<p class="mono" style="font-size:.9rem">Converted '+esc(files[0].name)+' to email.pdf — header block plus the '+(boundaryMatch?"plain-text part":"body")+', '+linesML.length+' line(s) before wrapping.'+(attachNames.length?" Attachments listed on the last page: "+attachNames.map(esc).join(", ")+".":"")+'</p>';
    fileMsg("Done — email.pdf is ready — tap the Download button below to save it.",true); return;
  }
  if(mode==="epubpdf"){
    if(typeof JSZip==="undefined")throw new Error("The ZIP library didn't load — check your connection and reload.");
    var zipE;
    try{zipE=await JSZip.loadAsync(await files[0].arrayBuffer());}
    catch(eE){throw new Error("That file could not be opened as an EPUB (ZIP) archive.");}
    async function zipText(path){var f=zipE.files[path];if(!f)return null;return await f.async("text");}
    var spinePaths=[];
    var containerXml=await zipText("META-INF/container.xml");
    var opfPath=containerXml?(containerXml.match(/full-path="([^"]+)"/)||[])[1]:null;
    if(opfPath&&zipE.files[opfPath]){
      var opf=await zipText(opfPath);
      var opfDir=opfPath.indexOf("/")>=0?opfPath.slice(0,opfPath.lastIndexOf("/")+1):"";
      var manifest={};
      var itemRe=/<item\s[^>]*>/g,im;
      while((im=itemRe.exec(opf))){
        var tag=im[0];
        var idM=tag.match(/id="([^"]+)"/),hrefM=tag.match(/href="([^"]+)"/);
        if(idM&&hrefM)manifest[idM[1]]=hrefM[1];
      }
      var spineRe=/<itemref\s[^>]*idref="([^"]+)"/g,sm;
      while((sm=spineRe.exec(opf))){
        if(manifest[sm[1]])spinePaths.push(opfDir+decodeURIComponent(manifest[sm[1]]));
      }
    }
    if(!spinePaths.length){
      spinePaths=Object.keys(zipE.files).filter(function(nm){return /\.(x?html?)$/i.test(nm)&&!/^META-INF/.test(nm);}).sort();
    }
    if(!spinePaths.length)throw new Error("No readable chapters found in this EPUB — it may be DRM-protected or image-only (fixed-layout), neither of which a text converter can open.");
    var linesEP=[];
    var bookTitle=(files[0].name||"book").replace(/\.epub$/i,"");
    linesEP.push(bookTitle,"");
    for(var ei=0;ei<spinePaths.length;ei++){
      var xhtml=await zipText(spinePaths[ei]);
      if(!xhtml)continue;
      var chTitle=(xhtml.match(/<title[^>]*>([\s\S]*?)<\/title>/i)||[])[1]||"";
      var text=xhtml
        .replace(/<head[\s\S]*?<\/head>/gi," ")
        .replace(/<style[\s\S]*?<\/style>/gi," ")
        .replace(/<script[\s\S]*?<\/script>/gi," ")
        .replace(/<\/(p|div|h[1-6]|li|blockquote|section|article)>/gi,"\n\n")
        .replace(/<br\s*\/?>/gi,"\n")
        .replace(/<[^>]+>/g,"")
        .replace(/&nbsp;/g," ").replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&#(\d+);/g,function(m,d){return String.fromCharCode(parseInt(d,10));}).replace(/&[a-z]+;/g," ");
      var paras=text.split(/\n\s*\n/).map(function(p){return p.replace(/\s+/g," ").trim();}).filter(Boolean);
      if(!paras.length)continue;
      if(chTitle)linesEP.push("",chTitle.replace(/<[^>]+>/g,"").trim(),"");
      paras.forEach(function(p){linesEP.push(p,"");});
    }
    if(linesEP.length<3)throw new Error("The EPUB opened but no chapter text could be extracted — it may be a fixed-layout (image) book or DRM-protected.");
    var bytesEP=await SPX.textToPdfBytes(linesEP,bookTitle);
    var epubName=spConvName(files[0],"pdf");
    var epubBlob=stagePdf(bytesEP,epubName);
    spResultShow({title:"Converted EPUB to "+epubName,
      lines:[spinePaths.length+" chapter file(s) from "+esc(files[0].name)+" · "+fmtBytes(epubBlob.size)+". Text in the book's reading order — fonts, layout and images do not carry over. This tool turns an EPUB into a PDF; it does not make EPUBs."],
      carryBlob:epubBlob,carryName:epubName});
    fileMsg("Done — "+epubName+" is ready — tap the Download button below to save it.",true); return;
  }
  if(mode==="watermark"||mode==="bates"||mode==="flipmirror"||mode==="pagenum"||mode==="headerfooter"){
    /* Stamp family: PDFs first (watermark may arrive image-first),
       and non-PDFs named before the generic loader sees them. */
    var stampFiles=Array.prototype.slice.call(files);
    stampFiles.sort(function(a,b){return (stIsPdf(b)?1:0)-(stIsPdf(a)?1:0);});
    files=stampFiles;
    if(mode!=="watermark")files.forEach(function(f){if(!stIsPdf(f))throw new Error(f.name+" is not a PDF - this tool takes PDF files only. Remove it and try again.");});
    if(!files.some(stIsPdf))throw new Error("Choose a PDF first - "+(files[0]?files[0].name+" is not a PDF":"no PDF was chosen")+".");
  }
  var doc=await loadFirst();
  if(mode==="pagesizes"||mode==="sizeanalyze"||mode==="colorspace"){
    function report42(lines){$("fileResult").innerHTML='<pre class="mono" style="white-space:pre-wrap;font-size:.88rem;background:var(--code-bg);border-radius:10px;padding:14px">'+esc(lines.join("\n"))+"</pre>";fileMsg("Done.",true);}
    if(mode==="pagesizes"){
      var paper42=[[595.28,841.89,"A4"],[612,792,"US Letter"],[841.89,1190.55,"A3"],[419.53,595.28,"A5"],[612,1008,"US Legal"],[297.64,419.53,"A6"],[515.91,728.5,"B5"],[612,936,"US Legal (alt)"]];
      var plines=["Pages: "+doc.getPageCount(),""];
      doc.getPages().forEach(function(pg,ix){
        var sz=pg.getSize(),rot=pg.getRotation().angle;
        var wPt=sz.width,hPt=sz.height;
        var effW=rot%180===0?wPt:hPt,effH=rot%180===0?hPt:wPt;
        var orient=effW>effH?"landscape":effW<effH?"portrait":"square";
        var paper="—";
        paper42.forEach(function(pp){if(Math.abs(pp[0]-effW)<3&&Math.abs(pp[1]-effH)<3)paper=pp[2];});
        plines.push("Page "+(ix+1)+": "+effW.toFixed(0)+" × "+effH.toFixed(0)+" pt · "+(effW/72).toFixed(2)+" × "+(effH/72).toFixed(2)+" in · "+(effW*25.4/72).toFixed(0)+" × "+(effH*25.4/72).toFixed(0)+" mm · "+orient+" · rotation "+rot+"°"+(paper!=="—"?" · ≈ "+paper:""));
      });
      report42(plines); return;
    }
    if(mode==="sizeanalyze"){
      var sizeRes=await sp4SizeBreakdown(files[0]);
      $("fileResult").innerHTML='<pre class="mono" style="white-space:pre-wrap;font-size:.88rem;background:var(--code-bg);border-radius:10px;padding:14px">'+esc(sizeRes.lines.join("\n"))+"</pre>";
      spResultShow({title:"Size breakdown for "+files[0].name,
        lines:[fmtBytes(sizeRes.total)+" across "+spPageWord(sizeRes.pages)+(sizeRes.imgB>sizeRes.total*0.6?" — images are most of it, so downscaling them is where the win is.":" — no single culprit; the full split is below and adds up to 100%.")],
        carryBlob:files[0],carryName:files[0].name});
      fileMsg("Done — size analyzed locally. The split below adds up to 100%.",true); return;
    }
    var seenCS={},annotTypes={},imgCS=0;
    doc.getPages().forEach(function(pg){
      try{
        var res=pg.node.Resources();
        if(res){
          var xo=res.lookup(PDFLib.PDFName.of("XObject"));
          if(xo&&xo.entries){xo.entries().forEach(function(en){
            try{
              var o=xo.lookup(en[0]);
              if(o&&o.get&&o.get(PDFLib.PDFName.of("Subtype"))&&o.get(PDFLib.PDFName.of("Subtype")).toString().indexOf("Image")>=0){
                imgCS++;var cs=o.get(PDFLib.PDFName.of("ColorSpace"));
                var csName=cs?cs.toString():"(none declared)";seenCS[csName]=(seenCS[csName]||0)+1;
              }
            }catch(e){}
          });}
        }
        var annots=pg.node.Annots();
        if(annots){for(var ai=0;ai<annots.size();ai++){try{var an=annots.lookup(ai);if(an&&an.get){var ast=an.get(PDFLib.PDFName.of("Subtype"));if(ast)annotTypes[ast.toString()]=(annotTypes[ast.toString()]||0)+1;}}catch(e){}}}
      }catch(e){}
    });
    var clines=["Images found in page resources: "+imgCS,"","Image colour spaces:"];
    var csKeys=Object.keys(seenCS);
    if(!csKeys.length)clines.push("• None declared — the pages may be vector/text only, or images live in nested form XObjects this quick walk does not descend into.");
    csKeys.forEach(function(k){clines.push("• "+k+" — "+seenCS[k]+" image(s)");});
    clines.push("","Annotation types:");
    var anKeys=Object.keys(annotTypes);
    if(!anKeys.length)clines.push("• None");
    anKeys.forEach(function(k){clines.push("• "+k+" — "+annotTypes[k]);});
    clines.push("","CMYK or ICC-based spaces usually mean print intent; DeviceRGB is screen-native. This is a resource-level read, not a preflight proof.");
    report42(clines); return;
  }
  if(mode==="split"){
    var total=doc.getPageCount();
    var plan=(typeof sp2SplitPlan==="function"&&window.SP2&&SP2.file===files[0]&&SP2.pages===total)?sp2SplitPlan():null;
    if(!plan){
      /* No preview state (e.g. preview failed): plan from the controls
         with the same strict parsing, so errors stay plain. */
      var smode0=(($("fpSplitMode")&&$("fpSplitMode").value)||"range");
      if(smode0==="pick"||smode0==="bysize"||smode0==="bybookmark"||smode0==="bytext")
        throw new Error("The page preview did not load, so this split mode cannot run safely. Reload the page and choose the file again.");
      var spec0=(($("fpPages")&&$("fpPages").value)||"").trim();
      var base0=spBaseName(files[0].name),parts0=[];
      function part0(pages){parts0.push({pages:pages,name:base0+"-pages-"+spCompactPages(pages)+".pdf"});}
      if(smode0==="range"){
        var parsed0=spParsePages(spec0,total);
        if(parsed0.error)throw new Error(parsed0.error);
        if(!parsed0.pages.length)throw new Error("Type the pages to extract, like 1-3,5.");
        part0(parsed0.pages);
      }else if(smode0==="each"){
        for(var e0=1;e0<=total;e0++)part0([e0]);
      }else if(smode0==="halves"){
        if(total<2)throw new Error("This PDF has only one page — there is nothing to split.");
        var half0=Math.ceil(total/2),rest0=[];
        part0(sp2Identity(half0));
        for(var h0=half0+1;h0<=total;h0++)rest0.push(h0);
        part0(rest0);
      }else{
        if(!/^\d+$/.test(spec0))throw new Error("Type how many pages each part should hold, like 2.");
        var per0=parseInt(spec0,10);
        if(per0<1||per0>total)throw new Error("Pages per part must be between 1 and "+total+" for this PDF.");
        for(var s0=1;s0<=total;s0+=per0){
          var grp0=[];for(var q0=s0;q0<Math.min(total,s0+per0-1)+1;q0++)grp0.push(q0);
          part0(grp0);
        }
      }
      plan={mode:smode0,parts:parts0};
    }
    if(plan.error)throw new Error(plan.error);
    if(plan.variant){
      if(plan.mode==="bysize"){
        var tgtV=SPB1.sizeTargetBytes(($("fpSplitSize")&&$("fpSplitSize").value)||"",($("fpSplitUnit")&&$("fpSplitUnit").value)||"MB",($("fpSplitPreset")&&$("fpSplitPreset").value)||"custom");
        await b1SplitBySize(files[0],doc,tgtV);return;
      }
      if(plan.mode==="bybookmark"){
        await b1SplitByBookmark(files[0],{level:(($("fpSplitLevel")&&$("fpSplitLevel").value)||"1"),
          pre:(($("fpSplitPreBookmark")&&$("fpSplitPreBookmark").value)||"keep")});return;
      }
      await b1SplitByText(files[0],{
        termsRaw:(($("fpSplitText")&&$("fpSplitText").value)||""),
        mode:(($("fpSplitTextMode")&&$("fpSplitTextMode").value)||"extract"),
        out:(($("fpSplitTextOut")&&$("fpSplitTextOut").value)||"one"),
        pre:(($("fpSplitTextPre")&&$("fpSplitTextPre").value)||"keep"),
        regex:!!($("fpSplitTextRegex")&&$("fpSplitTextRegex").checked),
        caseSensitive:!!($("fpSplitTextCase")&&$("fpSplitTextCase").checked)});
      return;
    }
    var madeParts=[];
    for(var pi2=0;pi2<plan.parts.length;pi2++){
      var ndP=await PDFLib.PDFDocument.create();
      var cpsP=await ndP.copyPages(doc,plan.parts[pi2].pages.map(function(n){return n-1;}));
      cpsP.forEach(function(p){ndP.addPage(p);});
      madeParts.push({name:plan.parts[pi2].name,pages:plan.parts[pi2].pages,bytes:await ndP.save()});
    }
    var splitLines=madeParts.slice(0,12).map(function(p){
      return "<strong>"+esc(p.name)+"</strong> — "+spPageWord(p.pages.length)+" ("+esc(spCompactPages(p.pages))+") · "+fmtBytes(p.bytes.length);
    });
    if(madeParts.length>12)splitLines.push("…and "+(madeParts.length-12)+" more files in the ZIP.");
    if(madeParts.length===1){
      var oneBlob=stagePdf(madeParts[0].bytes,madeParts[0].name);
      spResultShow({title:"Extracted "+spPageWord(madeParts[0].pages.length)+" into "+madeParts[0].name,
        lines:splitLines,carryBlob:oneBlob,carryName:madeParts[0].name});
      fileMsg("Done — "+madeParts[0].name+" is ready: tap the Download button below to save it.",true);
    }else{
      if(typeof JSZip==="undefined")throw new Error("The ZIP engine didn't load — reload the page.");
      var zipS=new JSZip();
      madeParts.forEach(function(p){zipS.file(p.name,p.bytes);});
      var zipBlobS=await zipS.generateAsync({type:"blob"});
      var zipNameS=spBaseName(files[0].name)+"-split.zip";
      if(madeParts.length<=12)madeParts.forEach(function(p){stagePdf(p.bytes,p.name);});
      dlBlob(zipBlobS,zipNameS,{label:"⬇ Download all "+madeParts.length+" files ("+zipNameS+", "+fmtBytes(zipBlobS.size)+")"});
      spResultShow({title:"Split "+spPageWord(total)+" into "+madeParts.length+" files",
        lines:splitLines.concat([madeParts.length<=12?"Download each file on its own, or all together as "+esc(zipNameS)+".":"All "+madeParts.length+" files are inside "+esc(zipNameS)+"."])});
      fileMsg("Done — your "+madeParts.length+" files are ready: tap a Download button below to save them.",true);
    }
    return;
  }
  if(mode==="compress"){
    var beforeC=files[0].size,pagesC=doc.getPageCount();
    var compRadio=document.querySelector('input[name="fpCompMode"]:checked');
    var cmode=compRadio?compRadio.value:(($("fpCompMode")&&$("fpCompMode").value)||"ebook");
    var compName=spOutName(files[0],"compressed");
    var levelName={lossless:"Lossless",screen:"Screen",ebook:"Balanced",print:"Press quality",target:"Target size"}[cmode]||cmode;
    var targetC=0;
    if(cmode==="target"){
      var presetC=document.querySelector('input[name="fpCompPreset"]:checked');
      targetC=SPB1.sizeTargetBytes(($("fpCompTarget")&&$("fpCompTarget").value)||"",
        ($("fpCompUnit")&&$("fpCompUnit").value)||"MB",presetC?presetC.value:"custom");
      if(!targetC)throw new Error("Pick an Under-X-MB preset or type a target size, like 2 MB or 500 KB.");
    }
    b1CancelUI(cmode==="target"
      ?"Compressing toward under "+SPB1.sizeLabel(targetC)+" — levels are tried best-quality first…"
      :"Compressing at "+levelName+"…");
    /* The lossless re-save is cheap and never loses quality, so it is
       always tried alongside a re-encode: the smallest honest result
       wins, and an inflated file is never pushed as the download. */
    var bytesL=await doc.save({useObjectStreams:true});
    var best={bytes:bytesL,how:"lossless"};
    /* qpdf candidate(s): structure/stream recompression, plus image
       optimisation on lossy levels only. Unlike the raster re-encode
       this preserves selectable text, so a qpdf win is labelled
       text-preserved. Every candidate is validated (reopens, same
       page count) before it can win; if the engine cannot load or
       the file is encrypted, the existing candidates still run. */
    var origBytesC=null;
    async function tryQpdfC(level){
      try{
        b1CheckCancel();
        if(typeof qpdfRun!=="function"||typeof qpdfCompressArgs!=="function")return;
        if(!origBytesC)origBytesC=await pdfReadBytes(files[0]);
        var outQ=await qpdfRun(qpdfCompressArgs(level),origBytesC.slice(),[]);
        if(!outQ||!outQ.length||outQ.length>=best.bytes.length)return;
        var chkQ=await PDFLib.PDFDocument.load(outQ.slice(),{updateMetadata:false});
        if(chkQ.getPageCount()!==pagesC)return;
        best={bytes:outQ,how:"qpdf",qpdfLevel:level};
      }catch(eQ){if(eQ&&/cancel/i.test(eQ.message||""))throw eQ;}
    }
    await tryQpdfC("lossless");
    if(cmode==="screen"||cmode==="ebook"||cmode==="print")await tryQpdfC(cmode);
    if(cmode==="target"&&best.bytes.length>targetC){
      await tryQpdfC("ebook");
      if(best.bytes.length>targetC)await tryQpdfC("screen");
    }
    var attempts=[];
    if(cmode==="target"){
      if(best.bytes.length>targetC)attempts=SPB1.compressLadder();
    }else if(cmode!=="lossless"){
      attempts=[[cmode==="screen"?100:cmode==="print"?220:150,
                 cmode==="screen"?0.55:cmode==="print"?0.85:0.72]];
    }
    if(attempts.length){
      if(typeof pdfjsLib==="undefined")throw new Error("PDF.js didn't load — check your connection and reload.");
      ensurePdfJsWorker();
      var pdataC=(await pdfReadBytes(files[0])).slice();
      var pdocC;
      try{pdocC=await pdfjsLib.getDocument({data:pdataC}).promise;}
      catch(eC){
        if(eC&&(eC.name==="PasswordException"||/password/i.test(eC.message||"")))
          throw new Error("This PDF is password-protected. Unlock it first, then compress the unlocked copy.");
        throw new Error("Couldn't read this file as a PDF — it may be damaged. Try Repair PDF, or choose a different copy.");
      }
      try{
        for(var ai=0;ai<attempts.length;ai++){
          b1CheckCancel();
          var dpi=attempts[ai][0],jq=attempts[ai][1];
          var outC=await PDFLib.PDFDocument.create();
          for(var cp=1;cp<=pdocC.numPages;cp++){
            b1CheckCancel();
            var pgC=await pdocC.getPage(cp);
            var vp1=pgC.getViewport({scale:1});
            var vpS=pgC.getViewport({scale:dpi/72});
            var cvC=document.createElement("canvas");cvC.width=Math.round(vpS.width);cvC.height=Math.round(vpS.height);
            var cxC=cvC.getContext("2d");cxC.fillStyle="#ffffff";cxC.fillRect(0,0,cvC.width,cvC.height);
            await pgC.render({canvasContext:cxC,viewport:vpS}).promise;
            var blobC=await new Promise(function(res){cvC.toBlob(res,"image/jpeg",jq);});
            if(!blobC)throw new Error("This browser could not re-encode page "+cp+".");
            var imgC=await outC.embedJpg(await blobC.arrayBuffer());
            var pageC=outC.addPage([vp1.width,vp1.height]);
            pageC.drawImage(imgC,{x:0,y:0,width:vp1.width,height:vp1.height});
          }
          var bytesC=await outC.save({useObjectStreams:true});
          if(bytesC.length<best.bytes.length)best={bytes:bytesC,how:"raster",dpi:dpi,jq:jq};
          if(cmode==="target"&&best.bytes.length<=targetC)break;
        }
      }finally{try{pdocC.destroy();}catch(e){}}
    }
    b1CheckCancel();
    var pctC=Math.round((1-best.bytes.length/beforeC)*100);
    var pctTxt=pctC>0?pctC+"%":"<1%";
    if(cmode==="target"&&best.bytes.length>targetC&&best.bytes.length<beforeC){
      var missBlob=stagePdf(best.bytes,compName);
      spResultShow({warn:true,title:"Smallest honest result: "+fmtBytes(best.bytes.length)+" — still over "+SPB1.sizeLabel(targetC),
        lines:["<strong>"+esc(files[0].name)+"</strong> is "+fmtBytes(beforeC)+" ("+spPageWord(pagesC)+"). Every level down to 40 DPI was tried; "+fmtBytes(best.bytes.length)+" ("+pctTxt+" smaller) is the floor without making pages unreadable, so the target was not met and this card says so instead of pretending.",
               "Options that can still fit: split it by size into parts under the limit, remove pages first, or accept this smallest copy."],
        next:[["pdf-split-size","Split it under the limit instead",files[0],files[0].name]],
        carryBlob:missBlob,carryName:compName});
      fileMsg("Done — smallest result is "+fmtBytes(best.bytes.length)+", still over "+SPB1.sizeLabel(targetC)+". Details below.",true);
      return;
    }
    if(best.bytes.length>=beforeC){
      var bigBlob=stagePdf(best.bytes,compName,{secondary:true,
        label:"Download anyway — "+compName+" ("+fmtBytes(best.bytes.length)+", bigger than your original)"});
      spResultShow({warn:true,title:cmode==="target"&&beforeC<=targetC?"Already under "+SPB1.sizeLabel(targetC)+" — keep your original":cmode==="target"?"Target not met — keep your original":"Already optimised — keep your original",
        lines:["<strong>"+esc(files[0].name)+"</strong> is "+fmtBytes(beforeC)+" ("+spPageWord(pagesC)+"). The "+esc(levelName)+" result came out at "+fmtBytes(best.bytes.length)+" — no smaller, so there is nothing worth downloading.",
               cmode==="screen"||cmode==="lossless"?"This file is already about as small as it gets without losing quality.":cmode==="target"?(beforeC<=targetC?"It already fits your target at full quality.":"Even the smallest re-encode did not beat your original, so the target was not met \u2014 split it by size into parts under the limit instead."):"Try the Screen level, or a target size, for the smallest file — or keep this original, it is already well optimised."],
        carryBlob:files[0],carryName:files[0].name});
      fileMsg("Done checking — your original is already the smallest version. Details below.",true);
      return;
    }
    var compBlob=stagePdf(best.bytes,compName);
    spResultShow({title:fmtBytes(beforeC)+" → "+fmtBytes(best.bytes.length)+" · "+pctTxt+" smaller"+(cmode==="target"?" · under "+SPB1.sizeLabel(targetC)+" ✓":""),
      lines:["<strong>"+esc(compName)+"</strong> · "+spPageWord(pagesC)+" · saved "+fmtBytes(beforeC-best.bytes.length)+".",
             best.how==="qpdf"
               ?"Text-preserved: qpdf recompressed the file structure"+(best.qpdfLevel==="lossless"?" only — images untouched.":" and optimised embedded images ("+esc(best.qpdfLevel)+" level).")+" Selectable text, fonts and layout stay exactly as they were."
               :best.how==="lossless"
               ?(cmode==="lossless"?"Lossless: only the file structure shrank — text and images are untouched.":"The lossless re-save was smallest, so you keep full quality and selectable text.")
               :"Pages were re-rendered at "+best.dpi+" DPI ("+esc(levelName)+") — text is now part of the page image, so it is no longer selectable or searchable."],
      carryBlob:compBlob,carryName:compName});
    fileMsg("Done — "+compName+" is "+pctTxt+" smaller: tap the Download button below to save it.",true);
    return;
  }
  if(mode==="info"){
    var infoRes=await sp4Info(files[0]);
    var infoLines=sp4InfoLines(files[0],infoRes,false);
    $("fileResult").innerHTML='<pre class="mono" style="white-space:pre-wrap;font-size:.88rem;background:var(--code-bg);border-radius:10px;padding:14px">'+esc(infoLines.join("\n"))+"</pre>";
    spResultShow({title:"Info for "+files[0].name,
      lines:[spPageWord(infoRes.pages)+" · "+fmtBytes(files[0].size)+(infoRes.title?" · “"+esc(infoRes.title)+"”":" · no title set")+(infoRes.encrypted?" · password-protected":" · not password-protected")+". Producer and creator are read from the file itself, below."],
      carryBlob:files[0],carryName:files[0].name});
    fileMsg("Done — read locally from the file itself.",true); return;
  }
  if(mode==="rotate"){
    var totalR2=doc.getPageCount(),rotMap={},turnedR=0;
    if(window.SP2&&SP2.file===files[0]&&SP2.pages===totalR2){
      Object.keys(SP2.rot).forEach(function(k){if(SP2.rot[k]%360)rotMap[k]=SP2.rot[k]%360;});
    }else{
      var ang0=parseInt(($("fpAngle")&&$("fpAngle").value)||"0",10)||0;
      if(ang0)for(var ra=1;ra<=totalR2;ra++)rotMap[ra]=ang0;
    }
    if(!Object.keys(rotMap).length)throw new Error("Turn a page first — tap ↻ Turn on a page, or choose an angle for all pages.");
    doc.getPages().forEach(function(p,i){
      var add=rotMap[i+1]||0;
      if(add){turnedR++;p.setRotation(PDFLib.degrees((p.getRotation().angle+add)%360));}
    });
    var rotName=spOutName(files[0],"rotated");
    var rotBlob=await saveDoc(doc,rotName);
    var anglesUsed={};Object.keys(rotMap).forEach(function(k){anglesUsed[rotMap[k]]=1;});
    spResultShow({title:"Rotated "+spPageWord(turnedR)+" in "+rotName,
      lines:[spPageWord(totalR2)+" · "+fmtBytes(files[0].size)+" → "+fmtBytes(rotBlob.size)+" · turned by "+Object.keys(anglesUsed).map(function(a){return a+"°";}).join(", ")+"."],
      carryBlob:rotBlob,carryName:rotName});
    fileMsg("Done — "+rotName+" is ready: tap the Download button below to save it.",true);
    return;
  }
  if(mode==="watermark"){
    var wmKind=stVal("fpKind")||"text";
    var pdfFilesWM=[],imgFileWM=null,otherWM=[];
    Array.prototype.forEach.call(files,function(f){
      if(stIsPdf(f))pdfFilesWM.push(f);
      else if(f.type==="image/png"||f.type==="image/jpeg"||/\.(png|jpe?g)$/i.test(f.name))imgFileWM=imgFileWM||f;
      else otherWM.push(f);
    });
    if(otherWM.length)throw new Error(otherWM[0].name+" is not a PDF, PNG or JPG - remove it and pick the PDF"+(wmKind==="image"?" plus one PNG or JPG watermark image":"")+".");
    if(!pdfFilesWM.length)throw new Error("Choose the PDF to watermark first"+(wmKind==="image"?" - pick it together with the watermark image in the same picker":"")+".");
    if(pdfFilesWM.length>1)throw new Error("This tool watermarks one PDF at a time - "+pdfFilesWM[1].name+" is a second PDF. Remove it, or merge the PDFs first.");
    var wmFile=pdfFilesWM[0];
    var wmText=pdfSafeText(stVal("fpText").trim());
    if(wmKind==="text"&&!wmText)throw new Error("Type the watermark text first - for example DRAFT or CONFIDENTIAL.");
    if(wmKind==="image"&&!imgFileWM)throw new Error("Choose the watermark image too - pick one PNG or JPG together with "+wmFile.name+" in the same picker.");
    var wmDoc=wmFile===files[0]?doc:await loadPdfForEdit(wmFile);
    var wmPages=wmDoc.getPages(),wmTotal=wmPages.length;
    var wmSet=stRange(stVal("fpRange"),wmTotal,"Pages to watermark");
    var wmSize=stNum("fpSize",44,8,400);
    var wmOpacity=stNum("fpOpacity",28,3,100)/100;
    var wmRotate=stNum("fpRotate",35,-90,90);
    var wmPos=stVal("fpPos")||"center";
    var wmTile=stCheck("fpTile");
    var wmGapK=stVal("fpTileGap")||"normal";
    var wmLayer=stVal("fpLayer")||"front";
    var wmFont=wmKind==="text"?await stFont(wmDoc,"fpFont","helvetica-bold"):null;
    var wmColor=stColor("fpColor","#999999");
    var wmImg=null,wmImgW=0,wmImgH=0;
    if(wmKind==="image"){
      var wmBuf=await imgFileWM.arrayBuffer();
      try{wmImg=(imgFileWM.type==="image/png"||/\.png$/i.test(imgFileWM.name))?await wmDoc.embedPng(wmBuf):await wmDoc.embedJpg(wmBuf);}
      catch(eWM){throw new Error("Couldn't read "+imgFileWM.name+" as a PNG or JPG image. Convert it to PNG or JPG first, then try again.");}
      wmImgW=wmSize*4;wmImgH=wmImg.height*(wmImgW/wmImg.width);
    }
    var wmMarkW=wmKind==="text"?wmFont.widthOfTextAtSize(wmText,wmSize):wmImgW;
    var wmMarkH=wmKind==="text"?wmSize:wmImgH;
    function wmDrawOn(pg,s){
      var rad=wmRotate*Math.PI/180;
      function one(cx,cy){
        /* Origin so the mark's centre lands on (cx,cy) after rotation. */
        var ox=cx-(Math.cos(rad)*wmMarkW/2-Math.sin(rad)*wmMarkH/2);
        var oy=cy-(Math.sin(rad)*wmMarkW/2+Math.cos(rad)*wmMarkH/2);
        if(wmKind==="text")pg.drawText(wmText,{x:ox,y:oy,size:wmSize,font:wmFont,color:wmColor,opacity:wmOpacity,rotate:PDFLib.degrees(wmRotate)});
        else pg.drawImage(wmImg,{x:ox,y:oy,width:wmImgW,height:wmImgH,opacity:wmOpacity,rotate:PDFLib.degrees(wmRotate)});
      }
      if(wmTile){
        var gap=wmGapK==="compact"?0.55:wmGapK==="wide"?1.7:1.05;
        var stepX=Math.max(60,(wmMarkW+wmSize)*gap),stepY=Math.max(60,(wmMarkH+wmSize*1.6)*gap);
        var row=0;
        for(var ty=stepY/2;ty<s.height+stepY/2;ty+=stepY,row++){
          for(var tx=stepX/2+(row%2?stepX/2:0);tx<s.width+stepX/2;tx+=stepX)one(tx,ty);
        }
      }else{
        var a=stXY(wmPos,s,wmMarkW,wmMarkH,36);
        one(a.x+wmMarkW/2,a.y+wmMarkH/2);
      }
    }
    var wmStamped=0,outWM=wmDoc;
    if(wmLayer==="behind"){
      /* Behind: draw the mark on a fresh page, then lay the original
         page over it as an embedded page. Annotations, links and form
         fields do not carry into the copy, and a page with a solid
         background will hide the mark - both stated on the result. */
      outWM=await PDFLib.PDFDocument.create();
      var embWM=await outWM.embedPdf(await wmDoc.save(),wmDoc.getPageIndices());
      var fontB=wmKind==="text"?await stFont(outWM,"fpFont","helvetica-bold"):null;
      var imgB=null;
      if(wmKind==="image"){
        var bufB=await imgFileWM.arrayBuffer();
        imgB=(imgFileWM.type==="image/png"||/\.png$/i.test(imgFileWM.name))?await outWM.embedPng(bufB):await outWM.embedJpg(bufB);
      }
      var keepFont=wmFont,keepImg=wmImg;wmFont=fontB;wmImg=imgB;
      wmPages.forEach(function(p,i){
        var s=p.getSize();var pg=outWM.addPage([s.width,s.height]);
        if(!wmSet||wmSet[i+1]){wmDrawOn(pg,s);wmStamped++;}
        pg.drawPage(embWM[i],{x:0,y:0,width:s.width,height:s.height});
      });
      wmFont=keepFont;wmImg=keepImg;
    }else{
      wmPages.forEach(function(p,i){
        if(wmSet&&!wmSet[i+1])return;
        wmDrawOn(p,p.getSize());wmStamped++;
      });
    }
    var wmName=spOutName(wmFile,"watermarked");
    var wmBlob=await saveDoc(outWM,wmName);
    spResultShow({title:"Watermark added to "+wmName,
      lines:[(wmKind==="text"?("\u201c"+esc(wmText)+"\u201d"):("Image "+esc(imgFileWM.name)))+" stamped "+(wmTile?"tiled across":("at the "+wmPos.replace(/-/g," ")))+" "+spPageWord(wmStamped)+" of "+wmTotal+" · "+Math.round(wmOpacity*100)+"% opacity"+(wmRotate?(" · rotated "+wmRotate+"\u00b0"):"")+" · "+(wmLayer==="behind"?"behind the content":"in front of the content")+" · "+fmtBytes(wmFile.size)+" \u2192 "+fmtBytes(wmBlob.size)+".",
             wmLayer==="behind"?"Behind-content copies are rebuilt page by page: links, annotations and form fields do not carry over, and a page with a solid background can hide the mark. Text stays selectable.":"The original pages are untouched underneath - text stays selectable."],
      carryBlob:wmBlob,carryName:wmName});
    fileMsg("Done - "+wmName+" is ready: tap the Download button below to save it.",true);
    return;
  }
  if(mode==="sign"){
    var useSavedS=!!($("fpUseSaved")&&$("fpUseSaved").checked);
    var savedS=null;
    try{savedS=JSON.parse(localStorage.getItem("stackpile_saved_typed_sig_v1")||"null");}catch(eSaved){}
    var txtRaw=(($("fpText")&&$("fpText").value)||"").trim();
    if(!txtRaw&&useSavedS&&SPB2.savedSigValid(savedS)&&savedS.kind==="typed")txtRaw=savedS.text;
    var txt=pdfSafeText(txtRaw);
    if(!txt)throw new Error(useSavedS?"No remembered signature on this device yet - type your name, tick Remember, and run once to save it.":"Type your name first - that is what will be signed.");
    var styleS=(($("fpStyle")&&$("fpStyle").value)||(savedS&&savedS.style)||"script");
    var fontNameS={script:PDFLib.StandardFonts.TimesRomanItalic,serif:PDFLib.StandardFonts.TimesRoman,sans:PDFLib.StandardFonts.HelveticaBold,mono:PDFLib.StandardFonts.Courier}[styleS]||PDFLib.StandardFonts.TimesRomanItalic;
    var font=await doc.embedFont(fontNameS);
    var inkS=stColor("fpColor","#1a1a59");
    var pages=doc.getPages();
    var scopeS=(($("fpSignScope")&&$("fpSignScope").value)||"last");
    var pickedS=SPB2.signPages(scopeS==="last"?"single":scopeS,(($("fpPage")&&$("fpPage").value)||""),pages.length,spParsePages);
    if(pickedS.error)throw new Error(pickedS.error);
    var sizeS=Math.max(10,Math.min(36,parseFloat(($("fpSize")&&$("fpSize").value)||"20")||20));
    var twS=font.widthOfTextAtSize(txt,sizeS);
    var placeS=(window.SP5&&SP5.toolId==="pdf-sign")?SP5:null;
    var dateOnS=!$ ("fpDate")||$("fpDate").checked;
    pickedS.pages.forEach(function(pn){
      var targetS=pages[pn-1],sz=targetS.getSize();
      var xS=placeS?placeS.x*sz.width:sz.width-220;
      var yS=placeS?(1-placeS.y)*sz.height:52;
      xS=Math.max(18,Math.min(Math.max(18,sz.width-twS-18),xS));
      yS=Math.max(30,Math.min(sz.height-sizeS-12,yS));
      targetS.drawText(txt,{x:xS,y:yS,size:sizeS,font:font,color:inkS});
      if(dateOnS)targetS.drawText(pdfSafeText("Signed electronically - "+new Date().toLocaleDateString()),{x:xS,y:Math.max(14,yS-sizeS*0.85),size:9,font:font,color:PDFLib.rgb(0.35,0.35,0.35)});
    });
    var initialsS="";
    if($("fpInitials")&&$("fpInitials").checked){
      initialsS=SPB2.initials(txtRaw);
      if(initialsS){
        var iwS=font.widthOfTextAtSize(initialsS,13);
        pages.forEach(function(pgS){
          var szI=pgS.getSize();
          pgS.drawText(initialsS,{x:Math.max(18,szI.width-iwS-24),y:24,size:13,font:font,color:inkS});
        });
      }
    }
    if($("fpRemember")&&$("fpRemember").checked){
      try{localStorage.setItem("stackpile_saved_typed_sig_v1",JSON.stringify({kind:"typed",text:txtRaw,style:styleS}));}catch(eRem){}
    }
    var signName=spOutName(files[0],"signed");
    var signBlob=await saveDoc(doc,signName);
    $("fileResult").innerHTML="";
    spResultShow({title:"Signed "+spPageWord(pickedS.pages.length)+" — "+signName+" is ready",
      lines:["“"+esc(txt)+"” signed on page(s) "+esc(spCompactPages(pickedS.pages))+" of "+pages.length+(dateOnS?" with the date line under it":" (no date line)")+(initialsS?" · initials "+esc(initialsS)+" at the bottom-right of every page":"")+" · "+fmtBytes(files[0].size)+" → "+fmtBytes(signBlob.size)+". This is a typed signature for internal approvals, not a certificate-based e-signature."],
      carryBlob:signBlob,carryName:signName});
    fileMsg("Done — "+signName+" is ready: tap the Download button below to save it.",true);
    return;
  }
  if(mode==="pagenum"){
    var pnTotal=doc.getPageCount();
    var pnPos=stVal("fpPos")||"bottom-center";
    var pnTemplate=stVal("fpTemplate")||"page-of";
    var pnCustom=pdfSafeText(stVal("fpCustom").trim());
    if(pnTemplate==="custom"&&!pnCustom)throw new Error("Type your template first - use {n} for the number and {total} for the last number, for example - {n} -.");
    if(pnTemplate==="custom"&&pnCustom.indexOf("{n}")<0)throw new Error("Your template needs {n} in it - that is where each page number goes.");
    var pnStart=Math.round(stNum("fpStart",1,0,99999));
    var pnSkip=stCheck("fpSkipFirst"),pnMirror=stCheck("fpMirror");
    var pnSize=stNum("fpSize",10,6,36),pnMargin=stNum("fpMargin",24,6,144);
    var pnFont=await stFont(doc,"fpFont","helvetica");
    var pnColor=stColor("fpColor","#595959");
    var pnLast=pnStart+pnTotal-1;
    function pnLabel(n){
      if(pnTemplate==="plain")return String(n);
      if(pnTemplate==="x-of-y")return n+" of "+pnLast;
      if(pnTemplate==="page-x")return "Page "+n;
      if(pnTemplate==="roman")return stRoman(n);
      if(pnTemplate==="roman-upper")return stRoman(n).toUpperCase();
      if(pnTemplate==="custom")return pnCustom.replace(/\{n\}/g,String(n)).replace(/\{total\}/g,String(pnLast));
      return "Page "+n+" of "+pnLast;
    }
    var pnStamped=0,pnFirst="",pnLastLabel="";
    doc.getPages().forEach(function(p,i){
      if(pnSkip&&i===0)return;
      var n=pnStart+i,label=pnLabel(n),s=p.getSize();
      var w=pnFont.widthOfTextAtSize(label,pnSize);
      var pos=(pnMirror&&(i+1)%2===0)?stMirrorPos(pnPos):pnPos;
      var a=stXY(pos,s,w,pnSize,pnMargin);
      p.drawText(label,{x:a.x,y:a.y,size:pnSize,font:pnFont,color:pnColor});
      if(!pnFirst)pnFirst=label;pnLastLabel=label;pnStamped++;
    });
    if(!pnStamped)throw new Error("Nothing was stamped - this PDF has one page and Skip the first page is on. Turn that off to number it.");
    var pnName=spOutName(files[0],"numbered");
    var pnBlob=await saveDoc(doc,pnName);
    spResultShow({title:"Page numbers added to "+pnName,
      lines:["\u201c"+esc(pnFirst)+"\u201d \u2026 \u201c"+esc(pnLastLabel)+"\u201d at the "+pnPos.replace(/-/g," ")+" of "+spPageWord(pnStamped)+(pnSkip?" (first page left bare, still counted)":"")+(pnMirror?" · left/right mirrored on even pages":"")+" · "+fmtBytes(files[0].size)+" \u2192 "+fmtBytes(pnBlob.size)+"."],
      carryBlob:pnBlob,carryName:pnName});
    fileMsg("Done - "+pnName+" is ready: tap the Download button below to save it.",true);
    return;
  }
  if(mode==="delete"){
    var totalD=doc.getPageCount(),delPages=null;
    if(window.SP2&&SP2.file===files[0]&&SP2.pages===totalD&&!SP2.textErr){
      delPages=Object.keys(SP2.del).map(Number).sort(function(a,b){return a-b;});
    }else{
      var spec2=(($("fpPages")&&$("fpPages").value)||"").trim();
      if(!spec2)throw new Error("Tap the pages you want to remove, or type their numbers like 2,4-5.");
      var parsedD=spParsePages(spec2,totalD);
      if(parsedD.error)throw new Error(parsedD.error);
      delPages=parsedD.pages;
    }
    if(!delPages.length)throw new Error("Tap the pages you want to remove, or type their numbers like 2,4-5.");
    if(delPages.length>=totalD)throw new Error("That would delete every page — keep at least one.");
    var delSet={};delPages.forEach(function(n){delSet[n]=1;});
    var keep=[];for(var pi=1;pi<=totalD;pi++){if(!delSet[pi])keep.push(pi-1);}
    var nd2=await PDFLib.PDFDocument.create(),cps2=await nd2.copyPages(doc,keep);cps2.forEach(function(p){nd2.addPage(p);});
    var delName=spOutName(files[0],"pages-removed");
    var delBlob=await saveDoc(nd2,delName);
    spResultShow({title:"Deleted "+spPageWord(delPages.length)+" — "+delName,
      lines:[spPageWord(totalD)+" → "+spPageWord(keep.length)+" · removed page"+(delPages.length===1?" ":"s ")+esc(spCompactPages(delPages))+" · "+fmtBytes(files[0].size)+" → "+fmtBytes(delBlob.size)+"."],
      carryBlob:delBlob,carryName:delName});
    fileMsg("Done — "+delName+" is ready: tap the Download button below to save it.",true);
    return;
  }
  if(mode==="extractpages"){
    var totalE=doc.getPageCount(),pickPages=null;
    if(window.SP2&&SP2.file===files[0]&&SP2.pages===totalE&&!SP2.textErr){
      pickPages=Object.keys(SP2.del).map(Number).sort(function(a,b){return a-b;});
    }else{
      var specE=(($("fpPages")&&$("fpPages").value)||"").trim();
      if(!specE)throw new Error("Tap the pages you want to extract, or type their numbers like 2,4-5.");
      var parsedE=spParsePages(specE,totalE);
      if(parsedE.error)throw new Error(parsedE.error);
      pickPages=parsedE.pages;
    }
    if(!pickPages.length)throw new Error("Tap the pages you want to extract, or type their numbers like 2,4-5.");
    var outE=(($("fpExtractOut")&&$("fpExtractOut").value)||"one");
    if(outE==="each"){
      var specsE=pickPages.map(function(pg){
        return {name:spBaseName(files[0].name)+"-page-"+pg+".pdf",pages:[pg]};
      });
      b1CancelUI("Extracting "+pickPages.length+" page(s) as separate files…");
      var partsE=await b1BuildParts(doc,specsE);
      await b1StageParts(partsE,spBaseName(files[0].name)+"-extracted-pages.zip",
        "Extracted "+spPageWord(pickPages.length)+" as separate files",
        ["Pages "+esc(spCompactPages(pickPages))+" of "+totalE+", copied untouched — text stays selectable."]);
      fileMsg("Done — your "+partsE.length+" file(s) are ready: tap a Download button below to save them.",true);
      return;
    }
    var ndE=await PDFLib.PDFDocument.create();
    var cpsE=await ndE.copyPages(doc,pickPages.map(function(n){return n-1;}));
    cpsE.forEach(function(pg){ndE.addPage(pg);});
    var extName=spOutName(files[0],"extracted-pages");
    var extBlob=await saveDoc(ndE,extName);
    spResultShow({title:"Extracted "+spPageWord(pickPages.length)+" — "+extName,
      lines:["Pages "+esc(spCompactPages(pickPages))+" of "+totalE+" · "+fmtBytes(files[0].size)+" → "+fmtBytes(extBlob.size)+". Pages were copied untouched — text stays selectable."],
      carryBlob:extBlob,carryName:extName});
    fileMsg("Done — "+extName+" is ready: tap the Download button below to save it.",true);
    return;
  }
  if(mode==="bates"){
    var btPrefix=pdfSafeText(stVal("fpText").trim());
    var btSuffix=pdfSafeText(stVal("fpSuffix").trim());
    var btStart=Math.round(stNum("fpStart",1,0,999999999));
    var btPad=Math.round(stNum("fpPad",6,1,12));
    var btPos=stVal("fpPos")||"bottom-right";
    var btSize=stNum("fpSize",10,6,36);
    var btColor=stColor("fpColor","#4d4d4d");
    var btFiles=Array.prototype.slice.call(files);
    btFiles.forEach(function(f){if(!stIsPdf(f))throw new Error(f.name+" is not a PDF - Bates numbering takes PDF files only. Remove it and try again.");});
    var btNext=btStart,btTotalPages=0,btOuts=[];
    for(var bf=0;bf<btFiles.length;bf++){
      var btDoc=bf===0?doc:await loadPdfForEdit(btFiles[bf]);
      var btFont=await stFont(btDoc,"fpFont","helvetica");
      var btFirst=btNext;
      btDoc.getPages().forEach(function(p){
        var label=btPrefix+String(btNext).padStart(btPad,"0")+btSuffix;
        var s=p.getSize(),w=btFont.widthOfTextAtSize(label,btSize);
        var a=stXY(btPos,s,w,btSize,24);
        p.drawText(label,{x:a.x,y:a.y,size:btSize,font:btFont,color:btColor});
        btNext++;btTotalPages++;
      });
      var btName=spOutName(btFiles[bf],"bates");
      var btBlob=await saveDoc(btDoc,btName);
      btOuts.push({name:btName,blob:btBlob,first:btFirst,last:btNext-1,pages:btDoc.getPageCount(),src:btFiles[bf].name});
    }
    var btZipName=null;
    if(btOuts.length>1&&typeof JSZip!=="undefined"){
      var btZip=new JSZip();
      btOuts.forEach(function(o){btZip.file(o.name,o.blob);});
      var btZipBlob=await btZip.generateAsync({type:"blob"});
      btZipName="bates-numbered.zip";dlBlob(btZipBlob,btZipName);
    }
    function btLabel(n){return btPrefix+String(n).padStart(btPad,"0")+btSuffix;}
    spResultShow({title:"Bates numbering added - "+btLabel(btStart)+" to "+btLabel(btNext-1),
      lines:[spPageWord(btTotalPages)+" across "+btOuts.length+(btOuts.length===1?" file":" files")+" numbered "+esc(btLabel(btStart))+" \u2026 "+esc(btLabel(btNext-1))+" at the "+btPos.replace(/-/g," ")+" of each page."+(btOuts.length>1?(" Sequence continues across files in picker order: "+btOuts.map(function(o){return esc(o.src)+" "+esc(btLabel(o.first))+"-"+esc(btLabel(o.last));}).join(" · ")+"."):""),
             btZipName?("Download each numbered PDF below, or all of them together in "+btZipName+"."):"Tap the Download button below to save it."],
      carryBlob:btOuts[0].blob,carryName:btOuts[0].name});
    fileMsg("Done - "+(btZipName?btOuts.length+" numbered PDFs plus "+btZipName+" are":btOuts[0].name+" is")+" ready: tap the Download button below to save.",true);
    return;
  }
  if(mode==="headerfooter"){
    var hfZones={HL:pdfSafeText(stVal("fpHL").trim()),HC:pdfSafeText(stVal("fpHC").trim()),HR:pdfSafeText(stVal("fpHR").trim()),
                 FL:pdfSafeText(stVal("fpFL").trim()),FC:pdfSafeText(stVal("fpFC").trim()),FR:pdfSafeText(stVal("fpFR").trim())};
    /* Back-compat: older saved control ids fpText/fpFooter/fpPos. */
    if(!hfZones.HL&&!hfZones.HC&&!hfZones.HR&&!hfZones.FL&&!hfZones.FC&&!hfZones.FR){
      var oldAlign=stVal("fpPos")||"left",oldH=pdfSafeText(stVal("fpText").trim()),oldF=pdfSafeText(stVal("fpFooter").trim());
      hfZones[oldAlign==="center"?"HC":oldAlign==="right"?"HR":"HL"]=oldH;
      hfZones[oldAlign==="center"?"FC":oldAlign==="right"?"FR":"FL"]=oldF;
    }
    var hfAny=Object.keys(hfZones).some(function(k){return hfZones[k];});
    if(!hfAny)throw new Error("Type a header, a footer, or both first - any of the six zones will do.");
    var hfTotal=doc.getPageCount();
    var hfSkip=stCheck("fpSkipFirst"),hfMirror=stCheck("fpMirror");
    var hfSize=stNum("fpSize",10,6,36),hfMargin=stNum("fpMargin",28,6,144);
    var hfFont=await stFont(doc,"fpFont","helvetica");
    var hfColor=stColor("fpColor","#595959");
    var hfDate=pdfSafeText(new Date().toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"}));
    var hfFile=pdfSafeText(String(files[0].name||"").replace(/\.pdf$/i,""));
    function hfResolve(t,i){return t.replace(/\{page\}/g,String(i+1)).replace(/\{pages\}/g,String(hfTotal)).replace(/\{date\}/g,hfDate).replace(/\{filename\}/g,hfFile);}
    var hfStamped=0;
    doc.getPages().forEach(function(p,i){
      if(hfSkip&&i===0)return;
      hfStamped++;
      var s=p.getSize(),mirror=hfMirror&&(i+1)%2===0;
      [["HL","top-left"],["HC","top-center"],["HR","top-right"],["FL","bottom-left"],["FC","bottom-center"],["FR","bottom-right"]].forEach(function(z){
        var key=z[0];
        if(mirror){if(key==="HL")key="HR";else if(key==="HR")key="HL";else if(key==="FL")key="FR";else if(key==="FR")key="FL";}
        var raw=hfZones[key];if(!raw)return;
        var text=hfResolve(raw,i);
        var w=hfFont.widthOfTextAtSize(text,hfSize);
        var a=stXY(z[1],s,w,hfSize,hfMargin);
        p.drawText(text,{x:a.x,y:a.y,size:hfSize,font:hfFont,color:hfColor});
      });
    });
    if(!hfStamped)throw new Error("Nothing was stamped - this PDF has one page and Leave the first page bare is on. Turn that off to stamp it.");
    var hfName=spOutName(files[0],"header-footer");
    var hfBlob=await saveDoc(doc,hfName);
    var hfUsed=Object.keys(hfZones).filter(function(k){return hfZones[k];}).map(function(k){return (k[0]==="H"?"header ":"footer ")+(k[1]==="L"?"left":k[1]==="C"?"centre":"right")+" \u201c"+esc(hfZones[k])+"\u201d";});
    spResultShow({title:"Header & footer added - "+hfName+" is ready",
      lines:[hfUsed.join(" · ")+" on "+spPageWord(hfStamped)+(hfSkip?" (first page left bare)":"")+(hfMirror?" · left/right mirrored on even pages":"")+". {page}, {pages}, {date} and {filename} were filled in per page · "+fmtBytes(files[0].size)+" \u2192 "+fmtBytes(hfBlob.size)+"."],
      carryBlob:hfBlob,carryName:hfName});
    fileMsg("Done - "+hfName+" is ready: tap the Download button below to save it.",true);
    return;
  }
  if(mode==="flipmirror"){
    var fmKind=stVal("fpKind")||"horizontal";
    var fmScope=stVal("fpScope")||"all";
    var fmTotal=doc.getPageCount();
    var fmSet=null;
    if(fmScope==="range"){
      if(!stVal("fpRange").trim())throw new Error("Type the pages to flip, like 2,4-6 - or choose All pages.");
      fmSet=stRange(stVal("fpRange"),fmTotal,"Pages to flip");
    }
    function fmOn(i){return fmScope==="all"?true:fmScope==="odd"?(i+1)%2===1:fmScope==="even"?(i+1)%2===0:!!fmSet[i+1];}
    var fmCount=0;for(var fi2=0;fi2<fmTotal;fi2++)if(fmOn(fi2))fmCount++;
    if(!fmCount)throw new Error("No pages match that choice - this PDF has "+spPageWord(fmTotal)+".");
    /* Embed each page and redraw it with a negative scale, so the
       mirror is exact geometry and text stays selectable (backwards,
       as it will print). Annotations/links do not carry over. */
    var outFM=await PDFLib.PDFDocument.create();
    var embFM=await outFM.embedPdf(await doc.save(),doc.getPageIndices());
    doc.getPages().forEach(function(p,i){
      var s=p.getSize(),pg=outFM.addPage([s.width,s.height]);
      if(!fmOn(i)){pg.drawPage(embFM[i],{x:0,y:0,width:s.width,height:s.height});return;}
      var flipX=fmKind==="horizontal"||fmKind==="both";
      var flipY=fmKind==="vertical"||fmKind==="both";
      pg.drawPage(embFM[i],{x:flipX?s.width:0,y:flipY?s.height:0,width:flipX?-s.width:s.width,height:flipY?-s.height:s.height});
    });
    var fmName=spOutName(files[0],"flipped");
    var fmBlob=await saveDoc(outFM,fmName);
    spResultShow({title:"Flipped "+spPageWord(fmCount)+" - "+fmName+" is ready",
      lines:[(fmKind==="both"?"Mirrored both ways":fmKind==="vertical"?"Mirrored top to bottom":"Mirrored left to right")+" on "+spPageWord(fmCount)+" of "+fmTotal+" · "+fmtBytes(files[0].size)+" \u2192 "+fmtBytes(fmBlob.size)+".",
             "Text on flipped pages reads backwards, exactly as it will print - that is the point for transfer and iron-on work. It stays selectable. Links and annotations do not carry into the copy."],
      carryBlob:fmBlob,carryName:fmName});
    fileMsg("Done - "+fmName+" is ready: tap the Download button below to save it.",true);
    return;
  }
  if(mode==="metadata"){
    /* Reload without pdf-lib's metadata rewriting, so fields we do
       not touch (producer, creator…) stay exactly as they were. */
    try{doc=await PDFLib.PDFDocument.load(new Uint8Array(await files[0].arrayBuffer()).slice(),{updateMetadata:false,ignoreEncryption:true});}catch(eRM){}
    var beforeMeta=null;
    try{beforeMeta=await sp4Info(files[0]);}catch(eBM){}
    if(($("fpMetaMode")&&$("fpMetaMode").value)==="clear"){
      try{doc.setTitle("");doc.setAuthor("");doc.setSubject("");doc.setKeywords([]);doc.setCreator("");doc.setProducer("");}catch(e){}
      try{doc.catalog.delete(PDFLib.PDFName.of("Metadata"));}catch(e){}
      var clearName=spOutName(files[0],"metadata-cleared");
      var clearBlob=await saveDoc(doc,clearName);
      $("fileResult").innerHTML="";
      spResultShow({title:"Metadata cleared — "+clearName+" is ready",
        lines:[(beforeMeta?("Was: title “"+esc(beforeMeta.title||"(none)")+"” · author "+esc(beforeMeta.author||"(none)")+" · producer "+esc(beforeMeta.producer||"(none)")+". "):"")+"Now: title, author, subject, keywords, creator and producer are empty and the XMP stream is removed.",
               "Honest limits: save dates are re-stamped by the save itself, and attachments or form data are not metadata, so they are untouched. Verify with PDF Info on the copy."],
        carryBlob:clearBlob,carryName:clearName});
      fileMsg("Done — "+clearName+" is ready: tap the Download button below to save it.",true); return;
    }
    var title2=pdfSafeText((($("fpText")&&$("fpText").value)||"").trim()); if(!title2)throw new Error("Type the new title first.");
    doc.setTitle(title2); doc.setModificationDate(new Date());
    var metaName=spOutName(files[0],"metadata");
    var metaBlob=await saveDoc(doc,metaName);
    $("fileResult").innerHTML="";
    spResultShow({title:"Title updated — "+metaName+" is ready",
      lines:["Title: “"+esc(beforeMeta?(beforeMeta.title||"(none)"):"(unknown)")+"” → “"+esc(title2)+"”. Author, subject, keywords, creator and producer were left exactly as they were.",
             "Verify with PDF Info on the downloaded copy."],
      carryBlob:metaBlob,carryName:metaName});
    fileMsg("Done — "+metaName+" is ready: tap the Download button below to save it.",true); return;
  }
  if(mode==="editor"){
    var eTxt=pdfSafeText((($("fpText")&&$("fpText").value)||"").trim());
    var eSpec=(($("fpPages")&&$("fpPages").value)||"all").trim().toLowerCase();
    var ePos=(($("fpPos")&&$("fpPos").value)||"top");
    var eSize=Math.max(6,Math.min(72,parseInt(($("fpSize")&&$("fpSize").value)||"11",10)||11));
    var eDelSpec=(($("fpDel")&&$("fpDel").value)||"").trim();
    if(!eTxt&&!eDelSpec)throw new Error("Give the editor something to do: overlay text, pages to delete, or both.");
    var totalOrigE=doc.getPageCount(),delPagesE=[];
    if(eDelSpec){
      var parsedDelE=spParsePages(eDelSpec,totalOrigE);
      if(parsedDelE.error)throw new Error("Pages to delete: "+parsedDelE.error);
      delPagesE=parsedDelE.pages;
      if(delPagesE.length>=totalOrigE)throw new Error("That would delete every page — keep at least one.");
    }
    var workDoc=doc;
    if(delPagesE.length){
      var delSetE={};delPagesE.forEach(function(n){delSetE[n]=1;});
      var keepE=[];for(var piE=1;piE<=totalOrigE;piE++){if(!delSetE[piE])keepE.push(piE-1);}
      var ndE2=await PDFLib.PDFDocument.create(),cpsE=await ndE2.copyPages(doc,keepE);cpsE.forEach(function(p){ndE2.addPage(p);});workDoc=ndE2;
    }
    var overlayPagesE=[];
    if(eTxt){
      var totalE=workDoc.getPageCount();
      if(eSpec==="all"||eSpec===""){for(var tE=1;tE<=totalE;tE++)overlayPagesE.push(tE);}
      else{
        var parsedOvE=spParsePages(eSpec,totalE);
        if(parsedOvE.error)throw new Error("Overlay on pages: "+parsedOvE.error+(delPagesE.length?" (page numbers count after the deletions above)":""));
        overlayPagesE=parsedOvE.pages;
      }
      if(!overlayPagesE.length)throw new Error("Overlay on pages: list at least one page, or write all.");
      var fontE=await workDoc.embedFont(PDFLib.StandardFonts.HelveticaBold);
      var targetSetE={};overlayPagesE.forEach(function(n){targetSetE[n]=1;});
      var diagSizeE=Math.max(eSize,28);
      workDoc.getPages().forEach(function(p,ix){
        if(!targetSetE[ix+1])return;
        var s=p.getSize(),tw=fontE.widthOfTextAtSize(eTxt,ePos==="diag"?diagSizeE:eSize);
        if(ePos==="diag"){p.drawText(eTxt,{x:s.width/2-tw/2,y:s.height/2,size:diagSizeE,font:fontE,color:PDFLib.rgb(0.55,0.55,0.55),opacity:0.3,rotate:PDFLib.degrees(35)});}
        else if(ePos==="bottom"){p.drawText(eTxt,{x:Math.max(18,s.width/2-tw/2),y:24,size:eSize,font:fontE,color:PDFLib.rgb(0.3,0.3,0.3)});}
        else{p.drawText(eTxt,{x:Math.max(18,s.width/2-tw/2),y:s.height-30,size:eSize,font:fontE,color:PDFLib.rgb(0.3,0.3,0.3)});}
      });
    }
    var edName=spOutName(files[0],"edited");
    var edBlob=await saveDoc(workDoc,edName);
    $("fileResult").innerHTML="";
    var edLines=[(eTxt?("Overlay \u201c"+esc(eTxt)+"\u201d ("+(ePos==="diag"?"diagonal, "+Math.max(eSize,28)+" pt":ePos+", "+eSize+" pt")+") on page(s) "+esc(spCompactPages(overlayPagesE))):"No overlay text")
      +(delPagesE.length?(" · deleted page(s) "+esc(spCompactPages(delPagesE))):"")
      +" · "+spPageWord(totalOrigE)+" → "+spPageWord(workDoc.getPageCount())+" · "+fmtBytes(files[0].size)+" → "+fmtBytes(edBlob.size)+"."];
    if(eTxt&&ePos==="diag"&&eSize<28)edLines.push("Diagonal marks are drawn at least 28 pt so they stay readable — you set "+eSize+" pt, so 28 pt was used.");
    spResultShow({title:"Edited — "+edName+" is ready",lines:edLines,carryBlob:edBlob,carryName:edName});
    fileMsg("Done — "+edName+" is ready: tap the Download button below to save it.",true); return;
  }
  if(mode==="annotator"){
    var aKind=(($("fpKind")&&$("fpKind").value)||"highlight");
    var aPage=parseInt(($("fpPage")&&$("fpPage").value)||"1",10);
    var aX=parseFloat(($("fpX")&&$("fpX").value)||""),aY=parseFloat(($("fpY")&&$("fpY").value)||"");
    var aW=parseFloat(($("fpW")&&$("fpW").value)||""),aH=parseFloat(($("fpH")&&$("fpH").value)||"");
    var aTxt=pdfSafeText((($("fpText")&&$("fpText").value)||"").trim());
    var pagesA=doc.getPages();
    if(!(aPage>=1&&aPage<=pagesA.length))throw new Error("Page "+(isNaN(aPage)?"?":aPage)+" isn't in this PDF — it has "+spPageWord(pagesA.length)+". Choose a page from the strip above.");
    if(isNaN(aX)||isNaN(aY)||isNaN(aW)||isNaN(aH)||aW<4||aH<4)throw new Error("Position and size must be numbers, with width and height at least 4 pt — or click the page preview to place the mark.");
    var pgA=pagesA[aPage-1],szA=pgA.getSize();
    if(aX<0||aY<0||aX+aW>szA.width||aY+aH>szA.height)
      throw new Error("That box falls off page "+aPage+" (the page is about "+Math.round(szA.width)+" × "+Math.round(szA.height)+" pt, and the box would end at "+Math.round(aX+aW)+", "+Math.round(aY+aH)+"). Nothing was drawn — click the page preview to place it inside.");
    if(aKind==="highlight"){pgA.drawRectangle({x:aX,y:aY,width:aW,height:aH,color:PDFLib.rgb(1,0.85,0.25),opacity:0.45});}
    else if(aKind==="box"){pgA.drawRectangle({x:aX,y:aY,width:aW,height:aH,borderColor:PDFLib.rgb(0.85,0.15,0.3),borderWidth:2});}
    else{
      if(!aTxt)throw new Error("Type the note text first.");
      var fontA=await doc.embedFont(PDFLib.StandardFonts.HelveticaBold);
      var noteW=Math.max(aW,fontA.widthOfTextAtSize(aTxt,11)+16);
      if(aX+noteW>szA.width)throw new Error("That note is too wide to fit at this spot on page "+aPage+" — click further left, or shorten the note. Nothing was drawn.");
      pgA.drawRectangle({x:aX,y:aY,width:noteW,height:22,color:PDFLib.rgb(1,0.96,0.6),borderColor:PDFLib.rgb(0.6,0.5,0.1),borderWidth:1});
      pgA.drawText(aTxt,{x:aX+8,y:aY+7,size:11,font:fontA,color:PDFLib.rgb(0.25,0.2,0.05)});
    }
    var annName=spOutName(files[0],"annotated");
    var annBlob=await saveDoc(doc,annName);
    $("fileResult").innerHTML="";
    spResultShow({title:"Annotation added — "+annName+" is ready",
      lines:[(aKind==="note"?("Note \u201c"+esc(aTxt)+"\u201d"):aKind==="box"?"Outline box":"Highlight band")+" on page "+aPage+" of "+pagesA.length+" · "+fmtBytes(files[0].size)+" → "+fmtBytes(annBlob.size)+". The mark is drawn onto the page itself, so it shows in every reader — it is not a removable reader comment. Run the tool again on the result to add another."],
      carryBlob:annBlob,carryName:annName});
    fileMsg("Done — "+annName+" is ready: tap the Download button below to save it.",true); return;
  }
  if(mode==="studio"){
    var ndSt=await PDFLib.PDFDocument.create(),allSt=doc.getPageIndices(),cpsSt=await ndSt.copyPages(doc,allSt);cpsSt.forEach(function(p){ndSt.addPage(p);});
    ndSt.setTitle(doc.getTitle()||files[0].name.replace(/\.pdf$/i,""));
    ndSt.setCreator("Stackpile — PDF Studio"); ndSt.setProducer("Stackpile — PDF Studio"); ndSt.setModificationDate(new Date());
    var sizesSt=ndSt.getPages().map(function(p,i2){var s2=p.getSize();return "  Page "+(i2+1)+": "+Math.round(s2.width)+" × "+Math.round(s2.height)+" pts · rotation "+p.getRotation().angle+"°";});
    var bytesSt=await ndSt.save();
    var reportSt=["PDF Studio report — "+files[0].name,"Pages: "+ndSt.getPageCount(),"Original size: "+(files[0].size/1024).toFixed(1)+" KB · Studio copy: "+(bytesSt.length/1024).toFixed(1)+" KB","Title: "+(doc.getTitle()||"—")+" · Author: "+(doc.getAuthor()||"—"),"Creator: "+(doc.getCreator()||"—")+" · Producer: "+(doc.getProducer()||"—"),"Keywords: "+(doc.getKeywords()||"—"),"Encrypted (opened with ignoreEncryption): "+(doc.isEncrypted?"yes — the studio copy is a re-save; use Protect/Unlock for password work":"no"),"","Page sizes:"].concat(sizesSt).concat(["","Studio copy is ready as studio.pdf in the Download bar below — pages copied into a fresh document, metadata normalised."]);
    stagePdf(bytesSt,"studio.pdf");
    $("fileResult").innerHTML='<pre class="mono" style="white-space:pre-wrap;font-size:.88rem;background:var(--code-bg);border-radius:10px;padding:14px">'+esc(reportSt.join("\n"))+"</pre>";
    fileMsg("Done — studio.pdf is ready — tap the Download button below to save it; the report is above.",true); return;
  }
  if(mode==="inspect"){
    var inspRes=await sp4Info(files[0]);
    var inspLines=sp4InfoLines(files[0],inspRes,true);
    $("fileResult").innerHTML='<pre class="mono" style="white-space:pre-wrap;font-size:.88rem;background:var(--code-bg);border-radius:10px;padding:14px">'+esc(inspLines.join("\n"))+"</pre>";
    spResultShow({title:"Inspection of "+files[0].name,
      lines:["PDF "+(inspRes.version||"?")+" · "+spPageWord(inspRes.pages)+" · "+fmtBytes(files[0].size)+(inspRes.encrypted?" · encryption present":" · no encryption")+". Page sizes and the file's own producer/creator are below."],
      carryBlob:files[0],carryName:files[0].name});
    fileMsg("Done — inspected locally.",true); return;
  }
  if(mode==="flatten"){
    var ndF=await PDFLib.PDFDocument.create(); var allIdx=doc.getPageIndices(); var cpsF=await ndF.copyPages(doc,allIdx); cpsF.forEach(function(p){ndF.addPage(p);});
    try{var form=ndF.getForm(); form.flatten();}catch(e){}
    ndF.setTitle(doc.getTitle()||""); await saveDoc(ndF,"flattened.pdf"); return;
  }
  if(mode==="oddeven"){
    var keepParity=(($("fpText")&&$("fpText").value)||"odd");
    var idxOE=[]; for(var oi=0;oi<doc.getPageCount();oi++){var pageNo=oi+1; if(keepParity==="odd"&&pageNo%2===1)idxOE.push(oi); if(keepParity==="even"&&pageNo%2===0)idxOE.push(oi);}
    if(!idxOE.length)throw new Error("No "+keepParity+" pages in this PDF.");
    var ndOE=await PDFLib.PDFDocument.create(),cpsOE=await ndOE.copyPages(doc,idxOE); cpsOE.forEach(function(p){ndOE.addPage(p);});
    await saveDoc(ndOE,keepParity+"-pages.pdf"); return;
  }
  if(mode==="splithalf"){
    var totalH=doc.getPageCount(); if(totalH<2)throw new Error("This PDF has only one page — nothing to split.");
    var half=Math.ceil(totalH/2); var idxH=[],idxH2=[]; for(var hi=0;hi<half;hi++)idxH.push(hi); for(var hj=half;hj<totalH;hj++)idxH2.push(hj);
    var ndH=await PDFLib.PDFDocument.create(),cpsH=await ndH.copyPages(doc,idxH); cpsH.forEach(function(p){ndH.addPage(p);});
    await saveDoc(ndH,"first-half.pdf");
    var ndH2=await PDFLib.PDFDocument.create(),cpsH2=await ndH2.copyPages(doc,idxH2); cpsH2.forEach(function(p){ndH2.addPage(p);});
    var bytesH2=await ndH2.save();
    stagePdf(bytesH2,"second-half.pdf");
    $("fileResult").innerHTML='<p class="mono" style="font-size:.9rem">Split '+totalH+' pages into first-half.pdf (pages 1–'+half+') and second-half.pdf (pages '+(half+1)+'–'+totalH+') — both are ready in the Download bar below: tap each Download button to save it.</p>';
    return;
  }
  if(mode==="nup"){
    var perN=parseInt(($("fpText")&&$("fpText").value)||"2",10); if(perN!==4)perN=2;
    var ndN=await PDFLib.PDFDocument.create();
    var embN=await ndN.embedPdf(await doc.save(),doc.getPageIndices());
    var landN=perN===2,swN=landN?842:595,shN=landN?595:842,colsN=2,rowsN=perN===2?1:2,cwN=swN/colsN,chN=shN/rowsN;
    var sheetN=null;
    for(var sN=0;sN<embN.length;sN++){
      if(sN%perN===0)sheetN=ndN.addPage([swN,shN]);
      var slotN=sN%perN,colN=slotN%colsN,rowN=Math.floor(slotN/colsN),epN=embN[sN];
      var scN=Math.min(cwN/epN.width,chN/epN.height)*0.96,dwN=epN.width*scN,dhN=epN.height*scN;
      sheetN.drawPage(epN,{x:colN*cwN+(cwN-dwN)/2,y:shN-(rowN+1)*chN+(chN-dhN)/2,width:dwN,height:dhN});
    }
    await saveDoc(ndN,"n-up.pdf"); return;
  }
  if(mode==="crop"){
    /* Per-side margins (drag box fills these), scope, and auto
       white-space crop. The registry UI has offered these controls;
       the engine now honours each side separately instead of one
       uniform margin. */
    var cropModeC=(($("fpCropMode")&&$("fpCropMode").value)||"manual");
    var scopeC=(($("fpCropScope")&&$("fpCropScope").value)||"all");
    var totalC=doc.getPageCount();
    var inScopeC=function(n){ /* 1-based */
      if(scopeC==="odd")return n%2===1;
      if(scopeC==="even")return n%2===0;
      if(scopeC==="range"){
        var specC=(($("fpCropRange")&&$("fpCropRange").value)||"").trim();
        if(!specC)throw new Error("Type the pages to crop, like 2,4-6 — or choose All pages.");
        var setC={};
        specC.split(",").forEach(function(tok){
          tok=tok.trim(); if(!tok)return;
          var mC=tok.match(/^(\d+)(?:\s*-\s*(\d+))?$/);
          if(!mC)throw new Error("\u201c"+tok+"\u201d isn't a page or range — list pages like 2,4-6.");
          var aC=parseInt(mC[1],10),bC=mC[2]?parseInt(mC[2],10):aC;
          if(aC<1||bC>totalC||bC<aC)throw new Error("Pages "+tok+" aren't in this PDF — it has "+spPageWord(totalC)+".");
          for(var kC=aC;kC<=bC;kC++)setC[kC]=1;
        });
        inScopeC=function(n2){return !!setC[n2];};
        return !!setC[n];
      }
      return true;
    };
    var croppedN=0,skippedBlankC=0,detailC="";
    if(cropModeC==="auto"){
      var padC=parseFloat(($("fpCropPad")&&$("fpCropPad").value)||"12");
      if(isNaN(padC)||padC<0)padC=12; if(padC>72)padC=72;
      if(typeof pdfjsLib==="undefined")throw new Error("Auto-crop needs the PDF renderer, which didn't load — check your connection and reload, or use manual margins.");
      if(typeof ensurePdfJsWorker==="function")ensurePdfJsWorker();
      var bytesC=await files[0].arrayBuffer();
      var pdocC=await pdfjsLib.getDocument({data:bytesC.slice(0)}).promise;
      try{
        for(var piC=0;piC<totalC;piC++){
          if(!inScopeC(piC+1))continue;
          var pgC=await pdocC.getPage(piC+1);
          var vpC=pgC.getViewport({scale:1});
          var scaleC=Math.min(1,900/Math.max(vpC.width,vpC.height));
          var vp2C=pgC.getViewport({scale:scaleC});
          var cvC=document.createElement("canvas");
          cvC.width=Math.max(1,Math.round(vp2C.width)); cvC.height=Math.max(1,Math.round(vp2C.height));
          var ctxC=cvC.getContext("2d",{willReadFrequently:true});
          ctxC.fillStyle="#fff"; ctxC.fillRect(0,0,cvC.width,cvC.height);
          await pgC.render({canvasContext:ctxC,viewport:vp2C}).promise;
          var imgC=ctxC.getImageData(0,0,cvC.width,cvC.height).data;
          var minX=cvC.width,minY=cvC.height,maxX=-1,maxY=-1;
          for(var yyC=0;yyC<cvC.height;yyC++){
            for(var xxC=0;xxC<cvC.width;xxC++){
              var iiC=(yyC*cvC.width+xxC)*4;
              if(imgC[iiC]<245||imgC[iiC+1]<245||imgC[iiC+2]<245){
                if(xxC<minX)minX=xxC; if(xxC>maxX)maxX=xxC;
                if(yyC<minY)minY=yyC; if(yyC>maxY)maxY=yyC;
              }
            }
          }
          if(maxX<0){skippedBlankC++;continue;}
          var pageC=doc.getPage(piC),boxC=pageC.getCropBox();
          var lC=Math.max(0,minX/scaleC-padC),rC=Math.max(0,(cvC.width-1-maxX)/scaleC-padC);
          var tC=Math.max(0,minY/scaleC-padC),bC=Math.max(0,(cvC.height-1-maxY)/scaleC-padC);
          if(boxC.width-lC-rC<50||boxC.height-tC-bC<50)continue;
          pageC.setCropBox(boxC.x+lC,boxC.y+bC,boxC.width-lC-rC,boxC.height-tC-bC);
          croppedN++;
        }
      }finally{try{pdocC.destroy();}catch(eC){}}
      detailC="Auto-cropped white space (keeping "+padC+" points breathing room) on "+spPageWord(croppedN)+(skippedBlankC?"; "+spPageWord(skippedBlankC)+" blank, left as-is":"")+".";
      if(!croppedN)throw new Error("Auto-crop found no white space to trim on the chosen pages — the content already reaches the edges, or those pages are blank. No new file was made.");
    }else{
      var mLC=parseFloat(($("fpCropL")&&$("fpCropL").value)||""),mRC=parseFloat(($("fpCropR")&&$("fpCropR").value)||""),
          mTC=parseFloat(($("fpCropT")&&$("fpCropT").value)||""),mBC=parseFloat(($("fpCropB")&&$("fpCropB").value)||"");
      if([mLC,mRC,mTC,mBC].some(function(v){return isNaN(v)||v<0;}))
        throw new Error("Type a margin for each side in points (72 points = 1 inch), or drag on the page preview to draw the area to keep.");
      doc.getPages().forEach(function(p,idxC){
        if(!inScopeC(idxC+1))return;
        var bx=p.getCropBox();
        if(bx.width-mLC-mRC<50||bx.height-mTC-mBC<50)
          throw new Error("Those margins are too large for page "+(idxC+1)+" ("+Math.round(bx.width)+"×"+Math.round(bx.height)+" points) — they would leave under 50 points. Trim less on that side.");
        p.setCropBox(bx.x+mLC,bx.y+mBC,bx.width-mLC-mRC,bx.height-mTC-mBC);
        croppedN++;
      });
      detailC="Trimmed left "+mLC+", right "+mRC+", top "+mTC+", bottom "+mBC+" points on "+spPageWord(croppedN)+(scopeC!=="all"?" ("+scopeC+" pages)":"")+".";
    }
    var cropName=spOutName(files[0],"cropped");
    var cropBlob=await saveDoc(doc,cropName);
    spResultShow({title:"Cropped — "+cropName,
      lines:[detailC+" · "+fmtBytes(files[0].size)+" → "+fmtBytes(cropBlob.size)+". Cropping sets the visible page box; hidden content can still exist in the file — it is not redaction."],
      carryBlob:cropBlob,carryName:cropName});
    fileMsg("Done — "+cropName+" is ready: tap the Download button below to save it.",true);
    return;
  }
  if(mode==="chunks"){
    var perC=Math.max(1,parseInt(($("fpText")&&$("fpText").value)||"10",10)||10);
    var totC=doc.getPageCount(),partsC=Math.ceil(totC/perC);
    for(var cI=0;cI<partsC;cI++){
      var idxC=[]; for(var cJ=cI*perC;cJ<Math.min(totC,(cI+1)*perC);cJ++)idxC.push(cJ);
      var ndC=await PDFLib.PDFDocument.create(),cpsC=await ndC.copyPages(doc,idxC); cpsC.forEach(function(p){ndC.addPage(p);});
      var bC=await ndC.save();
      stagePdf(bC,"part-"+(cI+1)+".pdf");
    }
    $("fileResult").innerHTML='<p class="mono" style="font-size:.9rem">Split '+totC+' pages into '+partsC+' file(s) of up to '+perC+' pages each — part-1.pdf to part-'+partsC+'.pdf each get a Download button in the Download bar below: tap each one to save it.</p>';
    return;
  }
  if(mode==="splitsize"){
    var targetS=SPB1.sizeTargetBytes(($("fpText")&&$("fpText").value)||"",
      ($("fpUnit")&&$("fpUnit").value)||"MB",($("fpPreset")&&$("fpPreset").value)||"custom");
    await b1SplitBySize(files[0],doc,targetS);
    return;
  }
  if(mode==="reorder"){
    var totR=doc.getPageCount(),orderR=null;
    if(window.SP2&&SP2.file===files[0]&&SP2.pages===totR&&SP2.order&&!SP2.textErr){
      orderR=SP2.order.slice();
    }else{
      var specR=(($("fpPages")&&$("fpPages").value)||($("fpText")&&$("fpText").value)||"").trim();
      if(!specR){orderR=sp2Identity(totR);}
      else{
        var seenR={},badR=null;orderR=[];
        var toksR=specR.split(",");
        for(var ti=0;ti<toksR.length;ti++){
          var tokR=toksR[ti].trim();if(!tokR)continue;
          if(!/^\d+$/.test(tokR)){badR="“"+tokR+"” isn't a page number — list page numbers like 3,1,2.";break;}
          var nR=parseInt(tokR,10);
          if(nR<1||nR>totR){badR="Page "+nR+" isn't in this PDF — it has "+spPageWord(totR)+".";break;}
          seenR[nR]=1;orderR.push(nR); /* repeats duplicate the page in place */
        }
        if(badR)throw new Error(badR);
        for(var ri=1;ri<=totR;ri++)if(!seenR[ri])orderR.push(ri);
      }
    }
    var ndR=await PDFLib.PDFDocument.create(),cpsR=await ndR.copyPages(doc,orderR.map(function(n){return n-1;}));cpsR.forEach(function(p){ndR.addPage(p);});
    var reName=spOutName(files[0],"reordered");
    var reBlob=await saveDoc(ndR,reName);
    spResultShow({title:"Pages reordered in "+reName,
      lines:["New order: "+esc(orderR.join(", "))+" · "+spPageWord(totR)+" in → "+spPageWord(orderR.length)+" out"+(orderR.length>totR?" (repeated numbers duplicated those pages)":"")+" · "+fmtBytes(files[0].size)+" → "+fmtBytes(reBlob.size)+"."],
      carryBlob:reBlob,carryName:reName});
    fileMsg("Done — "+reName+" is ready: tap the Download button below to save it.",true);
    return;
  }
  if(mode==="reverse"){
    var totV=doc.getPageCount(),idxV=[];for(var vi=totV-1;vi>=0;vi--)idxV.push(vi);
    var ndV=await PDFLib.PDFDocument.create(),cpsV=await ndV.copyPages(doc,idxV);cpsV.forEach(function(p){ndV.addPage(p);});
    await saveDoc(ndV,"reversed.pdf"); return;
  }
  if(mode==="duplicate"){
    var copiesD=Math.min(5,Math.max(1,parseInt(($("fpText")&&$("fpText").value)||"2",10)||2));
    var idxD=[];doc.getPageIndices().forEach(function(ix){for(var dI=0;dI<copiesD;dI++)idxD.push(ix);});
    var ndD=await PDFLib.PDFDocument.create(),cpsD=await ndD.copyPages(doc,idxD);cpsD.forEach(function(p){ndD.addPage(p);});
    await saveDoc(ndD,"duplicated.pdf"); return;
  }
  if(mode==="margins"||mode==="resize"){
    var srcBytesM=await doc.save();
    var ndM=await PDFLib.PDFDocument.create();
    var embM=await ndM.embedPdf(srcBytesM,doc.getPageIndices());
    var marginM=mode==="margins"?Math.min(200,Math.max(0,parseInt(($("fpText")&&$("fpText").value)||"36",10)||36)):0;
    var targetM=null;
    if(mode==="resize"){var selM=(($("fpText")&&$("fpText").value)||"595x842").split("x");targetM={w:parseFloat(selM[0]),h:parseFloat(selM[1])};}
    embM.forEach(function(ep){
      var twM=targetM?targetM.w:ep.width+2*marginM, thM=targetM?targetM.h:ep.height+2*marginM;
      var pgM=ndM.addPage([twM,thM]);
      var scM=targetM?Math.min(twM/ep.width,thM/ep.height):1;
      var dwM=ep.width*scM,dhM=ep.height*scM;
      pgM.drawPage(ep,{x:(twM-dwM)/2,y:(thM-dhM)/2,width:dwM,height:dhM});
    });
    if(mode==="resize"){
      var rsName=spOutName(files[0],"resized");
      var rsBlob=await saveDoc(ndM,rsName);
      var rsSel=$("fpText"),rsTarget=rsSel?rsSel.options[rsSel.selectedIndex].text.replace(/\s*\(.*\)\s*/,""):"the chosen size";
      spResultShow({title:"Resized to "+rsTarget+" — "+rsName,
        lines:[spPageWord(doc.getPageCount())+" scaled to fit "+esc(rsTarget)+" (scaled, never cropped) · "+fmtBytes(files[0].size)+" → "+fmtBytes(rsBlob.size)+"."],
        carryBlob:rsBlob,carryName:rsName});
      fileMsg("Done — "+rsName+" is ready: tap the Download button below to save it.",true);
      return;
    }
    await saveDoc(ndM,"with-margins.pdf"); return;
  }
  if(mode==="datestamp"){
    var fmtD=(($("fpText")&&$("fpText").value)||"locale");
    var nowD=new Date();
    var dateStrD=pdfSafeText(fmtD==="iso"?localISO(nowD):nowD.toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"}));
    var fontD=await doc.embedFont(PDFLib.StandardFonts.Helvetica);
    doc.getPages().forEach(function(p){var s=p.getSize();var wD=fontD.widthOfTextAtSize(dateStrD,9);p.drawText(dateStrD,{x:(s.width-wD)/2,y:18,size:9,font:fontD,color:PDFLib.rgb(0.35,0.35,0.35)});});
    await saveDoc(doc,"date-stamped.pdf"); return;
  }
  if(mode==="removemeta"){
    try{doc.setTitle("");doc.setAuthor("");doc.setSubject("");doc.setKeywords([]);doc.setCreator("");doc.setProducer("");}catch(e){}
    try{doc.catalog.delete(PDFLib.PDFName.of("Metadata"));}catch(e){}
    await saveDoc(doc,"metadata-removed.pdf");
    $("fileResult").innerHTML='<p class="mono" style="font-size:.9rem">Standard fields (title, author, subject, keywords, creator, producer) cleared and the XMP metadata stream removed. Note: save dates are re-stamped by the save itself, and embedded attachments or form data are not metadata and are untouched.</p>';
    fileMsg("Done — metadata cleared — tap the Download button below to save the file.",true); return;
  }
  if(mode==="interleave"){
    if(!files[1])throw new Error("Choose TWO PDFs: the Fronts PDF first, then the Backs PDF.");
    var backsDoc=await loadPdfForEdit(files[1]);
    var revI=(($("fpText")&&$("fpText").value)||"asis")==="reversed";
    var fIdx=doc.getPageIndices(),bIdx=backsDoc.getPageIndices();
    if(revI)bIdx=bIdx.slice().reverse();
    var ndI=await PDFLib.PDFDocument.create();
    var maxI=Math.max(fIdx.length,bIdx.length);
    for(var ii=0;ii<maxI;ii++){
      if(ii<fIdx.length){var pf=await ndI.copyPages(doc,[fIdx[ii]]);ndI.addPage(pf[0]);}
      if(ii<bIdx.length){var pb=await ndI.copyPages(backsDoc,[bIdx[ii]]);ndI.addPage(pb[0]);}
    }
    var ilName=spOutName(files[0],"interleaved");
    var ilBlob=await saveDoc(ndI,ilName);
    $("fileResult").innerHTML="";
    spResultShow({title:"Interleaved — "+ilName+" is ready",
      lines:["Fronts: "+esc(files[0].name)+" ("+spPageWord(fIdx.length)+") · Backs: "+esc(files[1].name)+" ("+spPageWord(bIdx.length)+(revI?", reversed":"")+") → "+spPageWord(ndI.getPageCount())+" · "+fmtBytes(ilBlob.size)+". Order: fronts 1, backs 1, fronts 2, backs 2…"],
      carryBlob:ilBlob,carryName:ilName});
    fileMsg("Done — "+ilName+" is ready: tap the Download button below to save it.",true); return;
  }
  if(mode==="booklet"){
    var srcBytesB=await doc.save();
    var ndB=await PDFLib.PDFDocument.create();
    var embB=await ndB.embedPdf(srcBytesB,doc.getPageIndices());
    var nB=embB.length,paddedB=Math.ceil(nB/4)*4;
    function bookletPage(idx){return (idx>=1&&idx<=nB)?embB[idx-1]:null;}
    function drawHalf(pg,ep,x0){
      if(!ep)return;
      var scB=Math.min(421/ep.width,595/ep.height);
      var dwB=ep.width*scB,dhB=ep.height*scB;
      pg.drawPage(ep,{x:x0+(421-dwB)/2,y:(595-dhB)/2,width:dwB,height:dhB});
    }
    for(var sh=0;sh<paddedB/4;sh++){
      var front=ndB.addPage([842,595]);
      drawHalf(front,bookletPage(paddedB-2*sh),0);
      drawHalf(front,bookletPage(2*sh+1),421);
      var back=ndB.addPage([842,595]);
      drawHalf(back,bookletPage(2*sh+2),0);
      drawHalf(back,bookletPage(paddedB-2*sh-1),421);
    }
    await saveDoc(ndB,"booklet.pdf"); return;
  }
  if(mode==="formfill"){
    var formF=doc.getForm();
    var fieldsF=formF.getFields();
    /* Manual text mode: place text on any PDF (flat/scanned too),
       one line per entry: page | x% | y% | text, x/y from top-left. */
    var manualSpecF=(($("fpManual")&&$("fpManual").value)||"").trim();
    var manualSizeF=parseFloat(($("fpManualSize")&&$("fpManualSize").value)||"11");
    if(isNaN(manualSizeF))manualSizeF=11;
    manualSizeF=Math.min(72,Math.max(6,manualSizeF));
    var manualDoneF=0;
    async function applyManualF(){
      if(!manualSpecF)return 0;
      var fontMF=await doc.embedFont(PDFLib.StandardFonts.Helvetica);
      var totalMF=doc.getPageCount(),doneMF=0;
      var linesMF=manualSpecF.split("\n");
      for(var liMF=0;liMF<linesMF.length;liMF++){
        var rawMF=linesMF[liMF].trim(); if(!rawMF)continue;
        var partsMF=rawMF.split("|").map(function(x){return x.trim();});
        if(partsMF.length<4||!partsMF.slice(3).join("|"))
          throw new Error("Manual text line \u201c"+rawMF+"\u201d needs the form: page | x% | y% | text — for example 1 | 12 | 18 | Asha Verma.");
        var pgMF=parseInt(partsMF[0],10),xMF=parseFloat(partsMF[1]),yMF=parseFloat(partsMF[2]);
        var txtMF=partsMF.slice(3).join("|");
        if(isNaN(pgMF)||pgMF<1||pgMF>totalMF)
          throw new Error("Manual text page "+partsMF[0]+" isn't in this PDF — it has "+spPageWord(totalMF)+".");
        if(isNaN(xMF)||isNaN(yMF)||xMF<0||xMF>100||yMF<0||yMF>100)
          throw new Error("Manual text position \u201c"+partsMF[1]+" | "+partsMF[2]+"\u201d must be percentages from 0 to 100, measured from the top-left.");
        var pageMF=doc.getPage(pgMF-1),boxMF=pageMF.getCropBox();
        var safeMF=(typeof pdfSafeText==="function")?pdfSafeText(txtMF):txtMF.replace(/[^\x20-\x7E]/g,"?");
        pageMF.drawText(safeMF,{x:boxMF.x+boxMF.width*xMF/100,
          y:boxMF.y+boxMF.height*(1-yMF/100)-manualSizeF,
          size:manualSizeF,font:fontMF,color:PDFLib.rgb(0.08,0.08,0.08)});
        doneMF++;
      }
      manualDoneF=doneMF;
      return doneMF;
    }
    if(!fieldsF.length&&!manualSpecF)throw new Error("This PDF has no fillable form fields (AcroForm). It can still be filled with manual text: use the Manual text box (page | x% | y% | text) to place text on the page.");
    function fieldTypeF(fl){
      var nm=fl.getName();
      try{var tf=formF.getTextField(nm);return {kind:"text",label:tf.isMultiline()?"Text (multi-line)":"Text",field:tf};}catch(e){}
      try{return {kind:"checkbox",label:"Checkbox (yes / no)",field:formF.getCheckBox(nm)};}catch(e){}
      try{var dd=formF.getDropdown(nm);return {kind:"choice",label:"Choice (pick one)",field:dd,options:dd.getOptions()};}catch(e){}
      try{var ol=formF.getOptionList(nm);return {kind:"choice",label:"Choice list (pick one)",field:ol,options:ol.getOptions()};}catch(e){}
      try{var rg=formF.getRadioGroup(nm);return {kind:"radio",label:"Radio (pick one)",field:rg,options:rg.getOptions()};}catch(e){}
      try{formF.getButton(nm);return {kind:"button",label:"Button (cannot be filled)",field:null};}catch(e){}
      try{formF.getSignature(nm);return {kind:"signature",label:"Signature (cannot be filled here)",field:null};}catch(e){}
      return {kind:"other",label:"Other (cannot be filled here)",field:null};
    }
    var typedF=fieldsF.map(function(fl){
      var t=fieldTypeF(fl),valF="";
      try{if(t.kind==="text")valF=t.field.getText()||"";else if(t.kind==="checkbox")valF=t.field.isChecked()?"yes":"no";else if(t.options)valF=t.field.getSelected().join(", ");}catch(e){}
      return {name:fl.getName(),kind:t.kind,label:t.label,field:t.field,options:t.options||null,value:valF};
    });
    var listF=typedF.map(function(t){
      return "  "+t.name+" — "+t.label+(t.options&&t.options.length?" · options: "+t.options.join(", "):"")+(t.value?" · now: "+t.value:"");
    });
    var fillSpec=(($("fpText")&&$("fpText").value)||"").trim();
    if(fillSpec){
      var filledN=0,unknownF=[],badValueF=[],unreadableF=[];
      fillSpec.split("\n").forEach(function(line){
        if(!line.trim())return;
        var eq=line.indexOf("=");
        if(eq<0){unreadableF.push(line.trim());return;}
        var nm=line.slice(0,eq).trim(),vl=line.slice(eq+1).trim();
        var t=null;typedF.forEach(function(x){if(x.name===nm)t=x;});
        if(!t){unknownF.push(nm);return;}
        try{
          if(t.kind==="text"){t.field.setText(vl);filledN++;}
          else if(t.kind==="checkbox"){if(/^(true|yes|on|1)$/i.test(vl))t.field.check();else if(/^(false|no|off|0)$/i.test(vl))t.field.uncheck();else{badValueF.push(nm+" (checkbox needs yes or no, got \u201c"+vl+"\u201d)");return;}filledN++;}
          else if(t.kind==="choice"||t.kind==="radio"){
            if(t.options.indexOf(vl)<0){badValueF.push(nm+" (\u201c"+vl+"\u201d is not one of: "+t.options.join(", ")+")");return;}
            t.field.select(vl);filledN++;
          }
          else{badValueF.push(nm+" ("+t.label.toLowerCase()+")");return;}
        }catch(e){badValueF.push(nm);}
      });
      var problemsF=unknownF.length+badValueF.length+unreadableF.length;
      if(!filledN&&!manualSpecF){
        $("fileResult").innerHTML='<pre class="mono" style="white-space:pre-wrap;font-size:.88rem;background:var(--code-bg);border-radius:10px;padding:14px">'+esc("Nothing was filled — no new file was made.\n\nFields in this form:\n"+listF.join("\n"))+"</pre>";
        spResultShow({warn:true,title:"Nothing was filled — no new file was made",
          lines:[(unknownF.length?unknownF.length+" field(s) not found: "+unknownF.map(esc).join(", ")+". ":"")
            +(badValueF.length?"Could not use: "+badValueF.map(esc).join("; ")+". ":"")
            +(unreadableF.length?"Lines without = were ignored: "+unreadableF.map(esc).join(", ")+". ":"")
            +"Check the field names against the list below, then run again."],
          againLabel:"Choose another file",keep:true});
        fileMsg("Nothing was filled — see the card above. No new file was made.",true); return;
      }
      await applyManualF();
      try{formF.updateFieldAppearances(await doc.embedFont(PDFLib.StandardFonts.Helvetica));}catch(e){}
      var flattenF=!$ ("fpFlatten")||$("fpFlatten").checked;
      if(flattenF){try{formF.flatten();}catch(eFlat){flattenF=false;}}
      var ffName=spOutName(files[0],"filled");
      var ffBlob=await saveDoc(doc,ffName);
      $("fileResult").innerHTML='<pre class="mono" style="white-space:pre-wrap;font-size:.88rem;background:var(--code-bg);border-radius:10px;padding:14px">'+esc("Filled "+filledN+" field(s)."+(problemsF?"\nNot filled: "+problemsF+" — see the card above.":"")+"\n\nFields in this form:\n"+listF.join("\n"))+"</pre>";
      var ffLines=["Filled "+filledN+" of "+typedF.length+" field(s)"+(manualDoneF?" and placed "+manualDoneF+" manual text line(s)":"")+" in "+esc(files[0].name)+" · "+fmtBytes(ffBlob.size)+"."];
      if(unknownF.length)ffLines.push(unknownF.length+" field(s) not found: "+unknownF.map(esc).join(", ")+" — those lines matched nothing, so check for typos. This fill is partial.");
      if(badValueF.length)ffLines.push("Could not use: "+badValueF.map(esc).join("; ")+". This fill is partial.");
      if(unreadableF.length)ffLines.push("Lines without = were ignored: "+unreadableF.map(esc).join(", ")+".");
      if(!problemsF)ffLines.push("Every line you typed matched a field. Open the copy to check it before sending.");
      ffLines.push(flattenF?"Flattened on export: the filled values are fixed text now and the fields can no longer be edited.":"Not flattened: the fields stay fillable in the copy, so values can still be changed.");
      spResultShow({warn:!!problemsF,title:(problemsF?"Partially filled":"Filled")+" — "+ffName+" is ready",lines:ffLines,carryBlob:ffBlob,carryName:ffName});
      fileMsg("Done — "+ffName+" is ready: tap the Download button below to save it."+(problemsF?" Note: the fill is partial — see the card above.":""),true); return;
    }
    if(manualSpecF){
      await applyManualF();
      var mfName=spOutName(files[0],"filled");
      var mfBlob=await saveDoc(doc,mfName);
      $("fileResult").innerHTML="";
      spResultShow({title:"Manual text placed — "+mfName+" is ready",
        lines:["Placed "+manualDoneF+" manual text line(s) at "+manualSizeF+" pt on "+esc(files[0].name)+" · "+fmtBytes(mfBlob.size)+". The text is drawn onto the page, so it shows in every reader"+(typedF.length?"; the "+typedF.length+" fillable field(s) were left untouched — add name=value lines above to fill them too.":". This PDF has no fillable fields, which is exactly what manual text is for.")],
        carryBlob:mfBlob,carryName:mfName});
      fileMsg("Done — "+mfName+" is ready: tap the Download button below to save it.",true); return;
    }
    $("fileResult").innerHTML='<pre class="mono" style="white-space:pre-wrap;font-size:.88rem;background:var(--code-bg);border-radius:10px;padding:14px">'+esc("Form fields ("+typedF.length+"):\n"+listF.join("\n")+"\n\nTo fill: put lines of  field-name=value  in the box above and run again.\nText fields take any text, checkboxes take yes or no, choice fields take one of their listed options.")+"</pre>";
    spResultShow({title:typedF.length+" form field(s) in "+files[0].name,
      lines:["Field names and plain-words types are listed below. Type name=value lines in the box above and press the button again to fill them — anything that matches no field will be reported by name. No file was made yet."],
      againLabel:"Choose another file",keep:true});
    fileMsg("Done — "+typedF.length+" field(s) listed below. No file was made yet.",true); return;
  }
  if(mode==="sanitize"){
    /* Scrub the SOURCE before copying: deleting Annots from an
       already-copied page leaves annotation objects orphaned in the
       output bytes (pdf-lib does not garbage-collect), so comment and
       form-value text stayed readable in "sanitized" copies. */
    var annS=0;
    doc.getPages().forEach(function(p){
      try{
        var ann=p.node.get(PDFLib.PDFName.of("Annots"));
        var annArr=ann&&doc.context.lookup(ann);
        if(annArr&&typeof annArr.size==="function")annS+=annArr.size();
      }catch(eAnn){}
      ["Annots","AA","PieceInfo","Metadata"].forEach(function(k){
        try{p.node.delete(PDFLib.PDFName.of(k));}catch(eDel){}
      });
    });
    ["Metadata","AcroForm","Names","OpenAction","AA","PieceInfo","Perms","Legal","OCProperties"].forEach(function(k){
      try{doc.catalog.delete(PDFLib.PDFName.of(k));}catch(eCat){}
    });
    var ndS=await PDFLib.PDFDocument.create();
    var cpsS=await ndS.copyPages(doc,doc.getPageIndices());
    cpsS.forEach(function(p){ndS.addPage(p);});
    ndS.setTitle(""); ndS.setAuthor(""); ndS.setSubject(""); ndS.setKeywords([]); ndS.setCreator(""); ndS.setProducer("");
    var sanName=spOutName(files[0],"sanitized");
    var sanBlob=await saveDoc(ndS,sanName);
    $("fileResult").innerHTML="";
    spResultShow({title:"Sanitized — "+sanName+" is ready",
      lines:[spPageWord(cpsS.length)+" rebuilt into a fresh document · "+fmtBytes(files[0].size)+" → "+fmtBytes(sanBlob.size)+". Gone in the rebuild: all metadata (title, author, creator, producer), the form-field catalogue, embedded attachments, document-level JavaScript and open actions, plus "+annS+" page annotation(s) — comments, highlights and links.",
             "Page content, text and images are copied untouched. Honest limit: script hidden inside a form-field action is beyond a browser rebuild — for hostile files, use a server-grade sanitiser. Verify the copy with PDF Info."],
      carryBlob:sanBlob,carryName:sanName});
    fileMsg("Done — "+sanName+" is ready: tap the Download button below to save it.",true); return;
  }
  if(mode==="removeannots"){
    var annR=0;
    doc.getPages().forEach(function(p){
      var ann=p.node.get(PDFLib.PDFName.of("Annots"));
      if(ann&&typeof ann.size==="function")annR+=ann.size();
      p.node.delete(PDFLib.PDFName.of("Annots"));
    });
    await saveDoc(doc,"annotations-removed.pdf");
    $("fileResult").innerHTML='<p class="mono" style="font-size:.9rem">'+(annR?("Removed "+annR+" annotation(s) — comments, highlights, sticky notes and link annotations — from "+doc.getPageCount()+" page(s). Page content and text are untouched."):"This PDF has no annotations — comments, highlights or links — on any page. The file was re-saved unchanged as annotations-removed.pdf.")+'</p>';
    fileMsg("Done — annotations-removed.pdf is ready — tap the Download button below to save it.",true); return;
  }
  if(mode==="insertpages"){
    var posTxtI=(($("fpText")&&$("fpText").value)||"").trim();
    var totalI=doc.getPageCount();
    var afterI=posTxtI===""?totalI:parseInt(posTxtI,10);
    if(isNaN(afterI)||afterI<0||afterI>totalI)throw new Error("Enter a page number between 0 and "+totalI+" — the new page(s) go after it (0 = before page 1, blank = at the end).");
    var ndI2=await PDFLib.PDFDocument.create();
    var mineI=await ndI2.copyPages(doc,doc.getPageIndices());
    var extraI=[],extraWhat="";
    if(files[1]){
      var dDocI=await loadPdfForEdit(files[1]);
      extraI=await ndI2.copyPages(dDocI,dDocI.getPageIndices());
      extraWhat="the "+extraI.length+" page(s) of "+files[1].name;
    }else{
      var refPI=doc.getPages()[Math.max(0,Math.min(afterI,totalI-1))];
      var szIP=refPI?refPI.getSize():{width:595,height:842};
      var blankDocI=await PDFLib.PDFDocument.create(); blankDocI.addPage([szIP.width,szIP.height]);
      extraI=await ndI2.copyPages(blankDocI,[0]);
      extraWhat="one blank page";
    }
    var seqI2=mineI.slice(0,afterI).concat(extraI).concat(mineI.slice(afterI));
    seqI2.forEach(function(p){ndI2.addPage(p);});
    var insName=spOutName(files[0],"pages-inserted");
    var insBlob=await saveDoc(ndI2,insName);
    $("fileResult").innerHTML="";
    spResultShow({title:"Pages inserted — "+insName+" is ready",
      lines:["Main PDF: "+esc(files[0].name)+" ("+spPageWord(totalI)+") · inserted "+esc(extraWhat)+" after page "+afterI+" → "+spPageWord(seqI2.length)+" · "+fmtBytes(insBlob.size)+". Original pages were copied untouched."],
      carryBlob:insBlob,carryName:insName});
    fileMsg("Done — "+insName+" is ready: tap the Download button below to save it.",true); return;
  }
  if(mode==="rotatecustom"){
    var angTxt=(($("fpText")&&$("fpText").value)||"").trim();
    var angC=parseFloat(angTxt);
    if(isNaN(angC)||angC===0||Math.abs(angC)>=360)throw new Error("Enter an angle between -359 and 359 degrees (and not 0) — e.g. 30 or -15.");
    var outRC=await PDFLib.PDFDocument.create();
    var srcBytesRC=await doc.save();
    var embRC=await outRC.embedPdf(srcBytesRC,doc.getPageIndices());
    var pagesRC=doc.getPages();
    var radRC=angC*Math.PI/180,cosRC=Math.cos(radRC),sinRC=Math.sin(radRC);
    for(var rci=0;rci<pagesRC.length;rci++){
      var szRC=pagesRC[rci].getSize();
      var wRC=szRC.width,hRC=szRC.height;
      var w2RC=Math.abs(wRC*cosRC)+Math.abs(hRC*sinRC);
      var h2RC=Math.abs(wRC*sinRC)+Math.abs(hRC*cosRC);
      var pgRC=outRC.addPage([w2RC,h2RC]);
      var pxRC=w2RC/2-(cosRC*wRC/2-sinRC*hRC/2);
      var pyRC=h2RC/2-(sinRC*wRC/2+cosRC*hRC/2);
      pgRC.drawPage(embRC[rci],{x:pxRC,y:pyRC,rotate:PDFLib.degrees(angC)});
    }
    await saveDoc(outRC,"rotated.pdf");
    $("fileResult").innerHTML='<p class="mono" style="font-size:.9rem">Rotated '+pagesRC.length+' page(s) by '+angC+'° counterclockwise onto pages sized to fit — nothing clipped, text still selectable (pages were embedded, not rendered).</p>';
    fileMsg("Done — rotated.pdf is ready — tap the Download button below to save it.",true); return;
  }
  if(mode==="divide"){
    var dirD=(($("fpText")&&$("fpText").value)||"vertical");
    var outDV=await PDFLib.PDFDocument.create();
    var embDV=await outDV.embedPdf(await doc.save(),doc.getPageIndices());
    var pagesDV=doc.getPages();
    pagesDV.forEach(function(pgD,idxD){
      var szD=pgD.getSize(),wD=szD.width,hD=szD.height;
      if(dirD==="vertical"){
        var leftD=outDV.addPage([wD/2,hD]);leftD.drawPage(embDV[idxD],{x:0,y:0});
        var rightD=outDV.addPage([wD/2,hD]);rightD.drawPage(embDV[idxD],{x:-wD/2,y:0});
      }else{
        var topD=outDV.addPage([wD,hD/2]);topD.drawPage(embDV[idxD],{x:0,y:-hD/2});
        var botD=outDV.addPage([wD,hD/2]);botD.drawPage(embDV[idxD],{x:0,y:0});
      }
    });
    await saveDoc(outDV,"divided.pdf");
    $("fileResult").innerHTML='<p class="mono" style="font-size:.9rem">Divided '+pagesDV.length+' page(s) into '+(dirD==="vertical"?"left + right":"top + bottom")+' halves — divided.pdf has '+(pagesDV.length*2)+' pages. Content was embedded, not rendered, so text stays selectable.</p>';
    fileMsg("Done — divided.pdf is ready — tap the Download button below to save it.",true); return;
  }
  if(mode==="combine"){
    var outCB=await PDFLib.PDFDocument.create();
    var embCB=await outCB.embedPdf(await doc.save(),doc.getPageIndices());
    var pagesCB=doc.getPages();
    var totalHCB=0,maxWCB=0;
    pagesCB.forEach(function(p){var s=p.getSize();totalHCB+=s.height;maxWCB=Math.max(maxWCB,s.width);});
    var sheetCB=outCB.addPage([maxWCB,totalHCB]);
    var yCB=totalHCB;
    pagesCB.forEach(function(p2,idxCB){
      var s2=p2.getSize();yCB-=s2.height;
      sheetCB.drawPage(embCB[idxCB],{x:(maxWCB-s2.width)/2,y:yCB});
    });
    await saveDoc(outCB,"single-page.pdf");
    $("fileResult").innerHTML='<p class="mono" style="font-size:.9rem">Stacked '+pagesCB.length+' page(s) onto one continuous page ('+Math.round(maxWCB)+' × '+Math.round(totalHCB)+' pt). Content embedded, not rendered — text stays selectable.</p>';
    fileMsg("Done — single-page.pdf is ready — tap the Download button below to save it.",true); return;
  }
  if(mode==="altmerge"){
    if(!files[1])throw new Error("Choose TWO PDFs: the first PDF (A), then the second PDF (B).");
    var docAM2=await loadPdfForEdit(files[1]);
    var outAM=await PDFLib.PDFDocument.create();
    var nAM=Math.max(doc.getPageCount(),docAM2.getPageCount());
    for(var ami=0;ami<nAM;ami++){
      if(ami<doc.getPageCount()){var cpA=await outAM.copyPages(doc,[ami]);outAM.addPage(cpA[0]);}
      if(ami<docAM2.getPageCount()){var cpB=await outAM.copyPages(docAM2,[ami]);outAM.addPage(cpB[0]);}
    }
    var amName=spOutName(files[0],"alternated");
    var amBlob=await saveDoc(outAM,amName);
    $("fileResult").innerHTML="";
    spResultShow({title:"Alternate-merged — "+amName+" is ready",
      lines:["A: "+esc(files[0].name)+" ("+spPageWord(doc.getPageCount())+") · B: "+esc(files[1].name)+" ("+spPageWord(docAM2.getPageCount())+") → "+spPageWord(outAM.getPageCount())+" in A1, B1, A2, B2… order · "+fmtBytes(amBlob.size)+"."],
      carryBlob:amBlob,carryName:amName});
    fileMsg("Done — "+amName+" is ready: tap the Download button below to save it.",true); return;
  }
  if(mode==="tozip"){
    if(typeof JSZip==="undefined")throw new Error("The ZIP library didn't load — check your connection and reload.");
    var contents=(($("fpZipContents")&&$("fpZipContents").value)||"jpg");
    var rangeZ=(($("fpZipRange")&&$("fpZipRange").value)||"").trim();
    var totalZ=doc.getPageCount(),listZ=null;
    if(rangeZ){
      var parsedZ=spParsePages(rangeZ,totalZ);
      if(parsedZ.error)throw new Error(parsedZ.error);
      listZ=parsedZ.pages;
    }else listZ=Array.from({length:totalZ},function(_,i){return i+1;});
    var zipZ=new JSZip(),baseZ=spBaseName(files[0].name);
    if(contents==="pdfs"){
      b1CancelUI("Copying "+listZ.length+" page(s) as single-page PDFs…");
      for(var zi=0;zi<listZ.length;zi++){
        b1CheckCancel();
        var oneZ=await PDFLib.PDFDocument.create();
        var cpZ=await oneZ.copyPages(doc,[listZ[zi]-1]);
        oneZ.addPage(cpZ[0]);
        zipZ.file("page-"+String(listZ[zi]).padStart(3,"0")+".pdf",await oneZ.save());
      }
      var blobZ=await zipZ.generateAsync({type:"blob"});
      var zipName=spConvName(files[0],"zip","pages");
      dlBlob(blobZ,zipName);
      $("fileResult").innerHTML="";
      spResultShow({title:"Split into "+zipName,
        lines:[spPageWord(listZ.length)+(rangeZ?" (pages "+esc(spCompactPages(listZ))+" of "+totalZ+")":"")+" from "+esc(files[0].name)+" → "+listZ.length+" single-page PDFs in one ZIP · "+fmtBytes(blobZ.size)+". Pages were copied, not re-rendered, so text and quality are untouched."],
        carryBlob:files[0],carryName:files[0].name});
      fileMsg("Done — "+zipName+" is ready: tap the Download button below to save it.",true); return;
    }
    /* Page images in the ZIP (the ihatepdf PDF-to-ZIP semantics). */
    var dpiZ=Math.max(36,Math.min(600,parseFloat(($("fpZipDpi")&&$("fpZipDpi").value)||"150")||150));
    var jqZ=Math.max(0.1,Math.min(1,(parseFloat(($("fpZipQ")&&$("fpZipQ").value)||"85")||85)/100));
    b1CancelUI("Rendering "+listZ.length+" page(s) as "+contents.toUpperCase()+" at "+Math.round(dpiZ)+" DPI…");
    var pdfZ=await b1PdfJsDoc(files[0]);
    try{
      for(var zj=0;zj<listZ.length;zj++){
        b1CheckCancel();
        var pgZ=await pdfZ.getPage(listZ[zj]);
        var vpZ=pgZ.getViewport({scale:dpiZ/72});
        var cvZ=document.createElement("canvas");
        cvZ.width=Math.max(1,Math.round(vpZ.width));cvZ.height=Math.max(1,Math.round(vpZ.height));
        var ctxZ=cvZ.getContext("2d");ctxZ.fillStyle="#ffffff";ctxZ.fillRect(0,0,cvZ.width,cvZ.height);
        await pgZ.render({canvasContext:ctxZ,viewport:vpZ}).promise;
        var nameZ=baseZ+"-page-"+listZ[zj]+"."+(contents==="jpg"?"jpg":contents);
        if(contents==="bmp"){
          var idataZ=ctxZ.getImageData(0,0,cvZ.width,cvZ.height);
          zipZ.file(nameZ,SPX.bmpBytes(idataZ.data,cvZ.width,cvZ.height));
        }else if(contents==="tiff"){
          var idataT=ctxZ.getImageData(0,0,cvZ.width,cvZ.height);
          zipZ.file(nameZ,SPB1.tiffBytes(idataT.data,cvZ.width,cvZ.height,dpiZ));
        }else{
          var mimeZ=contents==="png"?"image/png":contents==="webp"?"image/webp":"image/jpeg";
          var blobImgZ=await new Promise(function(res){cvZ.toBlob(res,mimeZ,jqZ);});
          if(!blobImgZ)throw new Error("This browser could not encode page "+listZ[zj]+" as "+contents.toUpperCase()+".");
          var bytesZ=new Uint8Array(await blobImgZ.arrayBuffer());
          if(contents==="jpg")bytesZ=SPB1.jpegSetDpi(bytesZ,dpiZ);
          if(contents==="png")bytesZ=SPB1.pngSetDpi(bytesZ,dpiZ);
          zipZ.file(nameZ,bytesZ);
        }
      }
    }finally{try{pdfZ.destroy();}catch(e){}}
    var blobZZ=await zipZ.generateAsync({type:"blob"});
    var zipNameZ=spConvName(files[0],"zip","images");
    dlBlob(blobZZ,zipNameZ);
    $("fileResult").innerHTML="";
    spResultShow({title:"Page images in "+zipNameZ,
      lines:[listZ.length+" "+contents.toUpperCase()+" image(s)"+(rangeZ?" (pages "+esc(spCompactPages(listZ))+" of "+totalZ+")":"")+" at "+Math.round(dpiZ)+" DPI"+(contents==="jpg"||contents==="webp"?", quality "+Math.round(jqZ*100):"")+" · "+fmtBytes(blobZZ.size)+" in "+zipNameZ+".",
             contents==="webp"?"WebP has no standard DPI tag, so the pixel size carries the resolution; JPG, PNG and TIFF files state it in their headers.":"The DPI is written into each image header, so print tools report the intended size."],
      carryBlob:files[0],carryName:files[0].name});
    fileMsg("Done — "+zipNameZ+" is ready: tap the Download button below to save it.",true); return;
  }
  if(mode==="posterize"){
    var tilesP=parseInt((($("fpText")&&$("fpText").value)||"2"),10)||2;
    var outPO=await PDFLib.PDFDocument.create();
    var embPO=await outPO.embedPdf(await doc.save(),doc.getPageIndices());
    var pagesPO=doc.getPages();
    pagesPO.forEach(function(pgP,idxP){
      var szP=pgP.getSize(),wP=szP.width,hP=szP.height;
      for(var rowP=0;rowP<tilesP;rowP++){
        for(var colP=0;colP<tilesP;colP++){
          var tileP=outPO.addPage([wP,hP]);
          tileP.drawPage(embPO[idxP],{x:-colP*wP,y:-(tilesP-1-rowP)*hP,width:wP*tilesP,height:hP*tilesP});
        }
      }
    });
    await saveDoc(outPO,"poster.pdf");
    $("fileResult").innerHTML='<p class="mono" style="font-size:.9rem">Each of the '+pagesPO.length+' page(s) became a '+tilesP+' × '+tilesP+' grid — poster.pdf has '+(pagesPO.length*tilesP*tilesP)+' sheets, ordered row by row (top row first, left to right). Print at 100% scale and tape the grid together.</p>';
    fileMsg("Done — poster.pdf is ready — tap the Download button below to save it.",true); return;
  }
  if(mode==="bgcolor"){
    var hexBG=(($("fpText")&&$("fpText").value)||"fff6e9");
    var rgbBG=PDFLib.rgb(parseInt(hexBG.slice(0,2),16)/255,parseInt(hexBG.slice(2,4),16)/255,parseInt(hexBG.slice(4,6),16)/255);
    var outBG=await PDFLib.PDFDocument.create();
    var embBG=await outBG.embedPdf(await doc.save(),doc.getPageIndices());
    doc.getPages().forEach(function(pgBG,idxBG){
      var szBG=pgBG.getSize();
      var npBG=outBG.addPage([szBG.width,szBG.height]);
      npBG.drawRectangle({x:0,y:0,width:szBG.width,height:szBG.height,color:rgbBG});
      npBG.drawPage(embBG[idxBG],{x:0,y:0});
    });
    await saveDoc(outBG,"background.pdf");
    $("fileResult").innerHTML='<p class="mono" style="font-size:.9rem">Background #'+esc(hexBG.toUpperCase())+' placed behind all '+doc.getPageCount()+' page(s). Note: if a page looks unchanged, the source document painted its own opaque (usually white) background over the tint — that is a property of the source file, not a failed run.</p>';
    fileMsg("Done — background.pdf is ready — tap the Download button below to save it.",true); return;
  }
  if(mode==="stamp"){
    var stampRaw=(($("fpText")&&$("fpText").value)||"").trim();
    if(!stampRaw)throw new Error("Type the stamp text first (for example APPROVED) — the tool will not guess it for you.");
    var stampTxt=pdfSafeText(stampRaw.toUpperCase()).trim();
    if(!stampTxt)throw new Error("That stamp text has no characters the stamp font can draw — try plain letters or numbers.");
    var fontST=await doc.embedFont(PDFLib.StandardFonts.HelveticaBold);
    var redST=PDFLib.rgb(0.72,0.12,0.2);
    var posST=(($("fpPos")&&$("fpPos").value)||"diag");
    var pagesST=(($("fpPages")&&$("fpPages").value)||"all");
    var multST=Math.max(0.4,Math.min(2,parseFloat(($("fpSize")&&$("fpSize").value)||"1")||1));
    var chosenST=(window.SP5&&SP5.toolId==="pdf-stamp"&&SP5.page>=1)?Math.min(SP5.page,doc.getPageCount()):1;
    var targetsST=pagesST==="chosen"?[doc.getPages()[chosenST-1]]:doc.getPages();
    targetsST.forEach(function(pgST){
      var szST=pgST.getSize();
      var sizeST=Math.max(14,Math.min(96,(szST.width*0.62)/(stampTxt.length*0.68)*multST));
      var twST=fontST.widthOfTextAtSize(stampTxt,sizeST);
      var cxST,cyST,angleST;
      if(posST==="top-right"){cxST=szST.width*0.78;cyST=szST.height*0.9;angleST=8;}
      else if(posST==="bottom-right"){cxST=szST.width*0.78;cyST=szST.height*0.1;angleST=8;}
      else if(posST==="bottom-left"){cxST=szST.width*0.22;cyST=szST.height*0.1;angleST=8;}
      else if(posST==="top-left"){cxST=szST.width*0.22;cyST=szST.height*0.9;angleST=8;}
      else if(posST==="centre"){cxST=szST.width/2;cyST=szST.height/2;angleST=0;}
      else if(posST==="custom"&&window.SP5&&SP5.toolId==="pdf-stamp"){cxST=SP5.x*szST.width;cyST=(1-SP5.y)*szST.height;angleST=30;}
      else{cxST=szST.width/2;cyST=szST.height/2;angleST=30;}
      cxST=Math.max(twST/2+12,Math.min(szST.width-twST/2-12,cxST));
      cyST=Math.max(sizeST,Math.min(szST.height-sizeST,cyST));
      var thST=angleST*Math.PI/180,cosST=Math.cos(thST),sinST=Math.sin(thST);
      var otxST=cxST-twST/2,otyST=cyST-sizeST*0.36;
      var orxST=otxST+(cosST*(-18)-sinST*(-0.72*sizeST));
      var oryST=otyST+(sinST*(-18)+cosST*(-0.72*sizeST));
      pgST.drawRectangle({x:orxST,y:oryST,width:twST+36,height:sizeST*1.44,borderColor:redST,borderWidth:3,opacity:0.5,rotate:PDFLib.degrees(angleST)});
      pgST.drawText(stampTxt,{x:otxST,y:otyST,size:sizeST,font:fontST,color:redST,opacity:0.55,rotate:PDFLib.degrees(angleST)});
    });
    var stampName=spOutName(files[0],"stamped");
    var stampBlob=await saveDoc(doc,stampName);
    $("fileResult").innerHTML="";
    spResultShow({title:"Stamped — "+stampName+" is ready",
      lines:["\u201c"+esc(stampTxt)+"\u201d stamped "+(posST==="diag"?"diagonally across the middle":posST==="custom"?"where you clicked":"at the "+posST.replace("-"," "))+" of "+(pagesST==="chosen"?("page "+chosenST+" only"):("all "+spPageWord(doc.getPageCount())))+" · "+fmtBytes(files[0].size)+" → "+fmtBytes(stampBlob.size)+". A visible workflow mark — not a digital signature."],
      carryBlob:stampBlob,carryName:stampName});
    fileMsg("Done — "+stampName+" is ready: tap the Download button below to save it.",true); return;
  }
  if(mode==="tocpage"){
    var specTC=(($("fpText")&&$("fpText").value)||"").trim();
    if(!specTC)throw new Error("Type the contents entries first — one per line: Title — page.");
    var entriesTC=[];
    specTC.split("\n").forEach(function(line){
      var m=line.match(/^(.*?)[\s—–.\-]+(\d+)\s*$/);
      if(m&&m[1].trim())entriesTC.push({title:m[1].trim(),page:parseInt(m[2],10)});
      else if(line.trim())entriesTC.push({title:line.trim(),page:null});
    });
    if(!entriesTC.length)throw new Error("No entries could be read from that list.");
    var firstTC=doc.getPages()[0],szTC=firstTC?firstTC.getSize():{width:595,height:842};
    var outTC=await PDFLib.PDFDocument.create();
    var fontTC=await outTC.embedFont(PDFLib.StandardFonts.Helvetica);
    var fontTCB=await outTC.embedFont(PDFLib.StandardFonts.HelveticaBold);
    var perTC=Math.max(8,Math.floor((szTC.height-170)/22));
    for(var tci=0;tci<entriesTC.length;tci+=perTC){
      var pgTC=outTC.addPage([szTC.width,szTC.height]);
      var yTC=szTC.height-72;
      if(tci===0){pgTC.drawText("Contents",{x:56,y:yTC,size:22,font:fontTCB,color:PDFLib.rgb(0.15,0.1,0.06)});yTC-=20;
        pgTC.drawText("Page numbers refer to the original document, before this page was added.",{x:56,y:yTC,size:9,font:fontTC,color:PDFLib.rgb(0.4,0.35,0.3)});yTC-=28;}
      entriesTC.slice(tci,tci+perTC).forEach(function(en){
        var titleT=pdfSafeText(en.title);
        if(titleT.length>70)titleT=titleT.slice(0,69)+"...";
        pgTC.drawText(titleT,{x:56,y:yTC,size:12,font:fontTC,color:PDFLib.rgb(0.15,0.1,0.06)});
        if(en.page!==null){
          var numT=String(en.page),nwT=fontTC.widthOfTextAtSize(numT,12);
          pgTC.drawText(numT,{x:szTC.width-56-nwT,y:yTC,size:12,font:fontTC,color:PDFLib.rgb(0.15,0.1,0.06)});
        }
        yTC-=22;
      });
    }
    var copiedTC=await outTC.copyPages(doc,doc.getPageIndices());
    copiedTC.forEach(function(p){outTC.addPage(p);});
    var tocName=spOutName(files[0],"with-contents");
    var tocBlob=await saveDoc(outTC,tocName);
    var badTC=entriesTC.filter(function(en){return en.page!==null&&(en.page<1||en.page>doc.getPageCount());});
    $("fileResult").innerHTML="";
    var tocLines=["Added a contents page with "+entriesTC.length+" entr"+(entriesTC.length===1?"y":"ies")+" in front of "+esc(files[0].name)+" → "+spPageWord(outTC.getPageCount())+" · "+fmtBytes(tocBlob.size)+". Entry page numbers are printed as you gave them (they refer to the original document, before the contents page)."];
    if(badTC.length)tocLines.push("Check these entries: "+badTC.map(function(en){return esc(en.title)+" — page "+en.page;}).join("; ")+". This PDF has "+spPageWord(doc.getPageCount())+", so those numbers point past the end.");
    spResultShow({warn:!!badTC.length,title:"Contents page added — "+tocName+" is ready",lines:tocLines,carryBlob:tocBlob,carryName:tocName});
    fileMsg("Done — "+tocName+" is ready: tap the Download button below to save it.",true); return;
  }
  if(mode==="bookmarks"){
    var specBM=(($("fpText")&&$("fpText").value)||"").trim();
    var ctxBM=doc.context;
    if(!specBM){
      var linesBM=[];
      try{
        var olRef=doc.catalog.get(PDFLib.PDFName.of("Outlines"));
        var olDict=olRef?ctxBM.lookup(olRef):null;
        if(olDict){
          var pageIndexByRef={};
          doc.getPages().forEach(function(pgI,ixI){pageIndexByRef[String(pgI.ref)]=ixI+1;});
          var guardBM=0;
          function destPageBM(itemDict){
            try{
              var dest=itemDict.get(PDFLib.PDFName.of("Dest"))||itemDict.get(PDFLib.PDFName.of("A"));
              if(!dest)return null;
              var arr=ctxBM.lookup(dest);
              if(arr&&arr.get){
                var first=arr.get(0);
                var key=String(first);
                return pageIndexByRef[key]||null;
              }
              return null;
            }catch(e){return null;}
          }
          function walkBM(itemRef,depth){
            var cur=itemRef,hops=0;
            while(cur&&guardBM<500&&hops<200){
              guardBM++;hops++;
              var d=ctxBM.lookup(cur);
              if(!d||!d.get)break;
              var titleObj=d.get(PDFLib.PDFName.of("Title"));
              var titleBM="";
              if(titleObj){var lk=ctxBM.lookup(titleObj);titleBM=lk&&lk.decodeText?lk.decodeText():(lk&&lk.asString?lk.asString():"");}
              var pgBM=destPageBM(d);
              linesBM.push(new Array(depth+1).join("  ")+(titleBM||"(untitled)")+(pgBM?" — page "+pgBM:""));
              var firstChild=d.get(PDFLib.PDFName.of("First"));
              if(firstChild)walkBM(firstChild,depth+1);
              cur=d.get(PDFLib.PDFName.of("Next"));
            }
          }
          var firstBM=olDict.get(PDFLib.PDFName.of("First"));
          if(firstBM)walkBM(firstBM,0);
        }
      }catch(eBM){linesBM=["Could not read this file's outline: "+(eBM.message||eBM)];}
      if(!linesBM.length)linesBM=["This PDF has no bookmarks (no document outline).","", "To add some: type entries in the box as 'Title — page' (indent with two spaces per level) and press Run again."];
      $("fileResult").innerHTML='<p class="mono" style="font-size:.9rem">Current bookmarks:</p><textarea class="out" readonly style="min-height:180px">'+esc(linesBM.join("\n"))+'</textarea>';
      fileMsg("Done — bookmarks listed above (nothing was changed or downloaded).",true); return;
    }
    var itemsBM=[];
    specBM.split("\n").forEach(function(line){
      if(!line.trim())return;
      var indentBM=(line.match(/^ */)[0].length);
      var mBM=line.trim().match(/^(.*?)[\s—–.\-]+(\d+)\s*$/);
      if(!mBM)throw new Error("Each entry needs a page number: 'Title — page'. This line has none: '"+line.trim().slice(0,50)+"'");
      var pgN=parseInt(mBM[2],10);
      if(pgN<1||pgN>doc.getPageCount())throw new Error("Page "+pgN+" is outside this PDF (1–"+doc.getPageCount()+").");
      itemsBM.push({title:mBM[1].trim(),page:pgN,level:Math.min(4,Math.floor(indentBM/2))});
    });
    if(!itemsBM.length)throw new Error("No bookmark entries found.");
    // build tree
    var rootBM={children:[],level:-1};
    var stackBM=[rootBM];
    itemsBM.forEach(function(it){
      var node={title:it.title,page:it.page,children:[],level:it.level};
      while(stackBM.length>1&&stackBM[stackBM.length-1].level>=it.level)stackBM.pop();
      stackBM[stackBM.length-1].children.push(node);
      stackBM.push(node);
    });
    var pagesBM=doc.getPages();
    var outlineRefBM=ctxBM.nextRef();
    var totalVisibleBM=0;
    function countDescBM(node){var c=0;node.children.forEach(function(ch){c+=1+countDescBM(ch);});return c;}
    function writeNodeBM(node,parentRef){
      var myRef=ctxBM.nextRef();
      node._ref=myRef;
      var dict={Title:PDFLib.PDFHexString.fromText(node.title),Parent:parentRef,
        Dest:ctxBM.obj([pagesBM[node.page-1].ref,PDFLib.PDFName.of("XYZ"),PDFLib.PDFNumber.of(0),PDFLib.PDFNumber.of(pagesBM[node.page-1].getSize().height),PDFLib.PDFNumber.of(0)])};
      node.children.forEach(function(ch){writeNodeBM(ch,myRef);});
      if(node.children.length){
        dict.First=node.children[0]._ref;
        dict.Last=node.children[node.children.length-1]._ref;
        dict.Count=PDFLib.PDFNumber.of(countDescBM(node));
        node.children.forEach(function(ch,ix){
          // patch sibling links into child dicts by re-assigning below
        });
      }
      ctxBM.assign(myRef,ctxBM.obj(dict));
      node._dict=dict;
      return myRef;
    }
    rootBM.children.forEach(function(ch){writeNodeBM(ch,outlineRefBM);});
    // second pass: sibling Next/Prev links
    function linkSiblingsBM(node){
      node.children.forEach(function(ch,ix){
        if(ix>0)ch._dict.Prev=node.children[ix-1]._ref;
        if(ix<node.children.length-1)ch._dict.Next=node.children[ix+1]._ref;
        ctxBM.assign(ch._ref,ctxBM.obj(ch._dict));
        linkSiblingsBM(ch);
      });
    }
    linkSiblingsBM(rootBM);
    rootBM.children.forEach(function(ch){totalVisibleBM+=1+countDescBM(ch);});
    var outlineDictBM={Type:PDFLib.PDFName.of("Outlines"),First:rootBM.children[0]._ref,Last:rootBM.children[rootBM.children.length-1]._ref,Count:PDFLib.PDFNumber.of(totalVisibleBM)};
    ctxBM.assign(outlineRefBM,ctxBM.obj(outlineDictBM));
    doc.catalog.set(PDFLib.PDFName.of("Outlines"),outlineRefBM);
    doc.catalog.set(PDFLib.PDFName.of("PageMode"),PDFLib.PDFName.of("UseOutlines"));
    await saveDoc(doc,"bookmarked.pdf");
    $("fileResult").innerHTML='<p class="mono" style="font-size:.9rem">Wrote a new outline with '+itemsBM.length+' bookmark(s) into bookmarked.pdf (any previous outline was replaced). Open it and check the sidebar — then re-run this tool with an empty box on the new file to read the outline back.</p>';
    fileMsg("Done — bookmarked.pdf is ready — tap the Download button below to save it.",true); return;
  }
  throw new Error("Unknown PDF mode.");
}
//# sourceMappingURL=app-part-12.js.map
