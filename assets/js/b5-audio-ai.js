/* Stackpile B5 parity module: audio bridges + AI depth helpers.
   Pure helpers are UMD-exported for tests; browser bridges use engines
   already on the page (Whisper/Kokoro cores, PDF.js, Tesseract, BYOK).
   Models download ONLY from explicit Run/Transcribe/Extract presses in
   the calling tools; nothing here runs on load. BYOK keys are handled by
   ai-byok.js (session-only by default) and never stored by this module. */
(function(root,factory){"use strict";var api=factory();
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
 if(root)root.StackpileB5=api;
})(typeof self!=="undefined"?self:(typeof globalThis!=="undefined"?globalThis:this),function(){
"use strict";
function clamp(v,lo,hi){return v<lo?lo:(v>hi?hi:v);}
/* ---- Whisper chunking: full length, 28s windows, 2s overlap ---- */
function chunkWave(wave,rate,chunkSec,overlapSec){
 rate=rate||16000;chunkSec=chunkSec||28;overlapSec=(overlapSec==null?2:overlapSec);
 var total=wave?wave.length:0,out=[];
 if(!total)return out;
 var step=Math.max(1,Math.round((chunkSec-overlapSec)*rate));
 var size=Math.round(chunkSec*rate);
 for(var start=0;start<total;start+=step){
  var end=Math.min(total,start+size);
  out.push({index:out.length,startSec:start/rate,endSec:end/rate,
   samples:wave.subarray?wave.subarray(start,end):wave.slice(start,end)});
  if(end>=total)break;
 }
 return out;
}
function fmtTs(sec){
 sec=Math.max(0,Math.floor(sec||0));
 var h=Math.floor(sec/3600),m=Math.floor(sec%3600/60),s=sec%60;
 function p(n){return (n<10?"0":"")+n;}
 return (h?h+":"+p(m):p(m))+":"+p(s);
}
function fmtSrt(sec){
 sec=Math.max(0,sec||0);var ms=Math.round((sec-Math.floor(sec))*1000);
 if(ms===1000){sec+=1;ms=0;}
 var t=fmtTs(sec);if(t.length===5)t="00:"+t;
 return t+","+(ms<10?"00":ms<100?"0":"")+ms;
}
/* Drop words repeated from the previous chunk's overlap tail. */
function dedupeOverlap(prevText,text){
 var prev=String(prevText||"").trim().split(/\s+/).filter(Boolean);
 var words=String(text||"").trim().split(/\s+/).filter(Boolean);
 if(!prev.length||!words.length)return words.join(" ");
 var norm=function(w){return w.toLowerCase().replace(/[^\p{L}\p{N}]/gu,"");};
 var max=Math.min(12,prev.length,words.length);
 for(var k=max;k>=3;k--){
  var a=prev.slice(-k).map(norm).join(" "),b=words.slice(0,k).map(norm).join(" ");
  if(a&&a===b)return words.slice(k).join(" ");
 }
 return words.join(" ");
}
function transcriptText(segments,opts){
 opts=opts||{};var lines=[];
 (segments||[]).forEach(function(s){
  var t=String(s.text||"").trim();if(!t)return;
  lines.push(opts.timestamps?"["+fmtTs(s.startSec)+"–"+fmtTs(s.endSec)+"] "+t:t);
 });
 return lines.join(opts.timestamps?"\n":" ");
}
function transcriptSrt(segments){
 var out=[],n=0;
 (segments||[]).forEach(function(s){
  var t=String(s.text||"").trim();if(!t)return;n++;
  out.push(n+"\n"+fmtSrt(s.startSec)+" --> "+fmtSrt(Math.max(s.endSec,s.startSec+0.5))+"\n"+t);
 });
 return out.join("\n\n")+(out.length?"\n":"");
}
var WHISPER_MODELS=[
 {id:"tiny-en",repo:"Xenova/whisper-tiny.en",label:"Whisper tiny (English only)",mb:39,multilingual:false},
 {id:"tiny",repo:"Xenova/whisper-tiny",label:"Whisper tiny (multilingual)",mb:39,multilingual:true},
 {id:"base-en",repo:"Xenova/whisper-base.en",label:"Whisper base (English only, better)",mb:74,multilingual:false},
 {id:"base",repo:"Xenova/whisper-base",label:"Whisper base (multilingual, better)",mb:74,multilingual:true},
 {id:"small-en",repo:"Xenova/whisper-small.en",label:"Whisper small (English only, best, slow)",mb:244,multilingual:false}
];
var WHISPER_LANGS=[["en","English"],["hi","Hindi"],["te","Telugu"],["ta","Tamil"],["kn","Kannada"],["ml","Malayalam"],["bn","Bengali"],["mr","Marathi"],["gu","Gujarati"],["pa","Punjabi"],["ur","Urdu"],["es","Spanish"],["fr","French"],["de","German"],["pt","Portuguese"],["it","Italian"],["ar","Arabic"],["ja","Japanese"],["ko","Korean"],["zh","Chinese"],["ru","Russian"]];
/* ---- Kokoro speech chunking ---- */
function splitSpeech(text,maxChars){
 maxChars=maxChars||400;
 var clean=String(text||"").replace(/\s+/g," ").trim();
 if(!clean)return [];
 var sentences=clean.match(/[^.!?…]+[.!?…]+["')\]]*\s*|[^.!?…]+$/g)||[clean];
 var out=[],cur="";
 function push(s){if(s.trim())out.push(s.trim());}
 sentences.forEach(function(s){
  s=s.trim();if(!s)return;
  while(s.length>maxChars){
   var cut=s.lastIndexOf(" ",maxChars);
   if(cut<maxChars*0.4)cut=maxChars;
   if(cur){push(cur);cur="";}
   push(s.slice(0,cut));s=s.slice(cut).trim();
  }
  if((cur+" "+s).trim().length>maxChars){push(cur);cur=s;}
  else cur=(cur+" "+s).trim();
 });
 push(cur);
 return out;
}
function concatSamples(parts){
 var total=0;parts.forEach(function(p){total+=p.length;});
 var out=new Float32Array(total),off=0;
 parts.forEach(function(p){out.set(p,off);off+=p.length;});
 return out;
}
function wavBytes(samples,rate){
 rate=rate||24000;var n=samples.length,buf=new ArrayBuffer(44+n*2),v=new DataView(buf);
 function str(o,s){for(var i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i));}
 str(0,"RIFF");v.setUint32(4,36+n*2,true);str(8,"WAVEfmt ");
 v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);
 v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);
 str(36,"data");v.setUint32(40,n*2,true);
 for(var i=0;i<n;i++){var x=clamp(samples[i],-1,1);v.setInt16(44+i*2,x<0?x*32768:x*32767,true);}
 return new Uint8Array(buf);
}
/* MP3 via WebCodecs where the browser offers an MP3 encoder; raw MP3
   frames concatenated are a valid .mp3 stream. Honest failure otherwise. */
function mp3Supported(){
 if(typeof AudioEncoder==="undefined"||typeof AudioData==="undefined")return Promise.resolve(false);
 return AudioEncoder.isConfigSupported({codec:"mp3",sampleRate:24000,numberOfChannels:1,bitrate:64000})
  .then(function(r){return !!(r&&r.supported);}).catch(function(){return false;});
}
function encodeMp3(samples,rate){
 rate=rate||24000;
 return mp3Supported().then(function(ok){
  if(!ok)throw new Error("This browser has no built-in MP3 encoder, so MP3 cannot be made on-device here. Download the WAV instead — it plays everywhere — or try a Chromium-based browser for MP3.");
  return new Promise(function(resolve,reject){
   var chunks=[],enc;
   try{
    enc=new AudioEncoder({output:function(c){var b=new Uint8Array(c.byteLength);c.copyTo(b);chunks.push(b);},
     error:function(e){reject(e);}});
    enc.configure({codec:"mp3",sampleRate:rate,numberOfChannels:1,bitrate:64000});
    var frame=1152;
    for(var off=0;off<samples.length;off+=frame){
     var part=samples.subarray(off,Math.min(samples.length,off+frame));
     var data=new AudioData({format:"f32-planar",sampleRate:rate,numberOfFrames:part.length,
      numberOfChannels:1,timestamp:Math.round(off/rate*1e6),data:part});
     enc.encode(data);data.close();
    }
    enc.flush().then(function(){enc.close();
     var total=0;chunks.forEach(function(c){total+=c.length;});
     var out=new Uint8Array(total),o=0;
     chunks.forEach(function(c){out.set(c,o);o+=c.length;});
     if(!out.length)reject(new Error("The MP3 encoder produced no audio. Download the WAV instead."));
     else resolve(out);
    }).catch(reject);
   }catch(e){reject(e);}
  });
 });
}
/* ---- word diff (LCS, capped) ---- */
function wordsOf(t){return String(t||"").trim().split(/\s+/).filter(Boolean);}
/* Compare normalisation: ignore case and/or punctuation so a
   capitalisation or comma change does not flag a page as different. */
function normalizeCompare(t,opts){
 opts=opts||{};
 var s=String(t||"");
 if(opts.ignorePunct)s=s.replace(/[^\p{L}\p{N}\s]/gu," ");
 if(opts.ignoreCase)s=s.toLowerCase();
 return s.replace(/\s+/g," ").trim();
}
function wordDiff(aText,bText,cap){
 var a=wordsOf(aText),b=wordsOf(bText);cap=cap||2500;
 if(a.length>cap||b.length>cap){
  return {capped:true,added:[],removed:[],common:0,aWords:a.length,bWords:b.length,
   note:"Page too long for a word-by-word diff here ("+a.length+" vs "+b.length+" words); counts only."};
 }
 var n=a.length,m=b.length,dp=[];
 for(var i=0;i<=n;i++){dp.push(new Uint32Array(m+1));}
 for(i=n-1;i>=0;i--)for(var j=m-1;j>=0;j--)
  dp[i][j]=(a[i]===b[j])?dp[i+1][j+1]+1:Math.max(dp[i+1][j],dp[i][j+1]);
 var added=[],removed=[],common=0,x=0,y=0;
 while(x<n&&y<m){
  if(a[x]===b[y]){common++;x++;y++;}
  else if(dp[x+1][y]>=dp[x][y+1]){removed.push(a[x]);x++;}
  else{added.push(b[y]);y++;}
 }
 while(x<n){removed.push(a[x]);x++;}
 while(y<m){added.push(b[y]);y++;}
 return {capped:false,added:added,removed:removed,common:common,aWords:n,bWords:m};
}
function pixelDiff(a,b,threshold){
 /* a,b: {data,width,height}, possibly different sizes. Compared over
    the full union area: a pixel present on only one page counts
    against blank white, so content below the shorter page's height
    (or beside the narrower page) is seen, not cropped away. */
 threshold=(threshold==null?24:threshold);
 var w=Math.max(a.width,b.width),h=Math.max(a.height,b.height),changed=0;
 function px(img,x,y){
  if(x>=img.width||y>=img.height)return [255,255,255];
  var k=(y*img.width+x)*4;
  return [img.data[k],img.data[k+1],img.data[k+2]];
 }
 for(var y=0;y<h;y++)for(var x=0;x<w;x++){
  var pa=px(a,x,y),pb=px(b,x,y);
  var d=Math.max(Math.abs(pa[0]-pb[0]),Math.abs(pa[1]-pb[1]),Math.abs(pa[2]-pb[2]));
  if(d>threshold)changed++;
 }
 var n=w*h;
 return {changed:changed,pixels:n,fraction:n?changed/n:0,
  sizeChanged:(a.width!==b.width||a.height!==b.height)};
}
function compareReport(nameA,nameB,pages){
 var lines=["PDF comparison report","A: "+nameA,"B: "+nameB,""];
 var same=0,diff=0;
 pages.forEach(function(p){
  if(p.identical)same++;else diff++;
  lines.push("Page "+p.page+": "+(p.identical?"identical":"DIFFERS")+(p.textSame!=null?" (text "+(p.textSame?"identical":"differs")+")":"")+(p.sizeChanged?" (page size changed)":"")+
   " · words "+p.aWords+" → "+p.bWords+
   (p.added!=null?" · +"+p.added+" added, −"+p.removed+" removed":"")+
   (p.visual!=null?" · visual change "+(p.visual*100).toFixed(2)+"% of pixels":""));
  if(p.addedSample&&p.addedSample.length)lines.push("  Added: "+p.addedSample.join(" "));
  if(p.removedSample&&p.removedSample.length)lines.push("  Removed: "+p.removedSample.join(" "));
 });
 lines.push("","Summary: "+same+" identical page(s), "+diff+" differing page(s), "+pages.length+" compared.");
 lines.push("Text diff uses each PDF's text layer; visual diff compares rendered pages pixel by pixel. Scanned pages with no text layer can still differ visually.");
 return lines.join("\n");
}
/* ---- PDF repair diagnosis (structural, no guessing) ---- */
function diagnosePdf(bytes){
 var findings=[];
 function has(s,from,to){
  var start=from||0,end=(to==null?bytes.length:Math.min(to,bytes.length));
  outer:for(var i=start;i<=end-s.length;i++){
   for(var j=0;j<s.length;j++)if(bytes[i+j]!==s.charCodeAt(j))continue outer;
   return i;
  }
  return -1;
 }
 if(!bytes||bytes.length<8){findings.push({level:"error",msg:"File is empty or far too small to be a PDF ("+(bytes?bytes.length:0)+" bytes)."});return findings;}
 var head=has("%PDF-",0,1024);
 if(head<0)findings.push({level:"error",msg:"No %PDF- header in the first 1 KB — this is not a PDF, or its start is damaged/overwritten."});
 else{
  var ver=String.fromCharCode(bytes[head+5],bytes[head+6],bytes[head+7]);
  findings.push({level:"ok",msg:"PDF header found"+(head?" at byte "+head+" (junk before it — some readers refuse this)":"")+", version "+ver+"."});
 }
 var tailStart=Math.max(0,bytes.length-2048);
 if(has("%%EOF",tailStart)<0)findings.push({level:"error",msg:"No %%EOF marker near the end — the file looks truncated (incomplete download/copy). Repair can only salvage complete objects."});
 else findings.push({level:"ok",msg:"%%EOF end marker present."});
 if(has("startxref",tailStart)<0)findings.push({level:"warn",msg:"No startxref pointer near the end — readers must rebuild the cross-reference table by scanning."});
 if(has("/XRef",0)>=0||has("trailer",0)>=0)findings.push({level:"ok",msg:"Cross-reference / trailer structures present."});
 else findings.push({level:"warn",msg:"No trailer or cross-reference stream found — the page tree may be unrecoverable."});
 if(has("/Encrypt",0)>=0)findings.push({level:"warn",msg:"An /Encrypt dictionary is present — the PDF is password-protected or restricted. Repair does not remove passwords; unlock it first with its password."});
 if(has("/ObjStm",0)>=0)findings.push({level:"info",msg:"Object streams present (modern compressed structure) — salvage copies pages into a fresh file."});
 if(has("/Linearized",0,2048)>=0)findings.push({level:"info",msg:"Linearized (fast-web-view) PDF."});
 /* Count /Type /Page objects only — the /Type /Pages page-tree root
    must not inflate the estimate (a 3-page file read "about 4"). */
 var pages=0;
 ["/Type/Page","/Type /Page"].forEach(function(pat){
  var idx=0;
  while((idx=has(pat,idx))>=0&&pages<10000){
   var next=bytes[idx+pat.length];
   var isLetter=next!=null&&((next>=65&&next<=90)||(next>=97&&next<=122));
   if(!isLetter)pages++;
   idx+=pat.length;
  }
 });
 findings.push({level:"info",msg:"Page objects visible in the raw file: about "+pages+" (compressed object streams can hide more, so this is a floor, not a count)."});
 return findings;
}
/* ---- scan Board / Photo filters (pure pixel ops) ---- */
function scanFilter(img,mode){
 var w=img.width,h=img.height,src=img.data,out=new Uint8ClampedArray(src.length);
 for(var i=0;i<w*h;i++){
  var k=i*4,r=src[k],g=src[k+1],b=src[k+2];
  var lum=0.299*r+0.587*g+0.114*b;
  if(mode==="board"){
   /* Whiteboard: push bright background to white, deepen marker colours. */
   var boost=function(v){var t=clamp((v-40)*1.45,0,255);return t>225?255:t;};
   r=boost(r);g=boost(g);b=boost(b);
   var l2=0.299*r+0.587*g+0.114*b,sat=1.35;
   r=clamp(l2+(r-l2)*sat,0,255);g=clamp(l2+(g-l2)*sat,0,255);b=clamp(l2+(b-l2)*sat,0,255);
  }else if(mode==="photo"){
   /* Photo: gentle contrast + saturation, no paper whitening. */
   var c=function(v){return clamp((v-128)*1.08+132,0,255);};
   r=c(r);g=c(g);b=c(b);
   var l3=0.299*r+0.587*g+0.114*b,s2=1.18;
   r=clamp(l3+(r-l3)*s2,0,255);g=clamp(l3+(g-l3)*s2,0,255);b=clamp(l3+(b-l3)*s2,0,255);
  }else throw new TypeError('unknown scan filter "'+mode+'"');
  out[k]=r;out[k+1]=g;out[k+2]=b;out[k+3]=255;
 }
 return {data:out,width:w,height:h};
}
/* ---- long-text chunk plan for summariser map-reduce ---- */
function chunkTextPlan(text,maxChars){
 maxChars=maxChars||5000;
 var t=String(text||"").trim();if(!t)return [];
 if(t.length<=maxChars)return [t];
 var paras=t.split(/\n\s*\n/),out=[],cur="";
 paras.forEach(function(p){
  p=p.trim();if(!p)return;
  while(p.length>maxChars){
   var cut=p.lastIndexOf(". ",maxChars);
   if(cut<maxChars*0.4)cut=p.lastIndexOf(" ",maxChars);
   if(cut<1)cut=maxChars;
   if(cur){out.push(cur);cur="";}
   out.push(p.slice(0,cut+1).trim());p=p.slice(cut+1).trim();
  }
  if((cur+"\n\n"+p).length>maxChars){if(cur)out.push(cur);cur=p;}
  else cur=cur?cur+"\n\n"+p:p;
 });
 if(cur)out.push(cur);
 return out;
}
function aiStepPrompt(kind,text,opts){
 opts=opts||{};
 if(kind==="translate")return "Translate the following text into "+(opts.target||"Spanish")+". Output only the translation, keeping paragraph breaks.\n\n"+text;
 if(kind==="summarise")return "Summarise the following text in "+(opts.style||"a clear paragraph")+". Keep names, numbers and dates exact. Output only the summary.\n\n"+text;
 if(kind==="custom")return String(opts.instruction||"Rewrite the following text clearly.")+"\n\n"+text;
 throw new Error("unknown AI step "+kind);
}
return {chunkWave:chunkWave,fmtTs:fmtTs,fmtSrt:fmtSrt,dedupeOverlap:dedupeOverlap,
 transcriptText:transcriptText,transcriptSrt:transcriptSrt,
 WHISPER_MODELS:WHISPER_MODELS,WHISPER_LANGS:WHISPER_LANGS,
 splitSpeech:splitSpeech,concatSamples:concatSamples,wavBytes:wavBytes,
 mp3Supported:mp3Supported,encodeMp3:encodeMp3,
 wordDiff:wordDiff,pixelDiff:pixelDiff,compareReport:compareReport,normalizeCompare:normalizeCompare,normalizeCompare:normalizeCompare,
 diagnosePdf:diagnosePdf,scanFilter:scanFilter,chunkTextPlan:chunkTextPlan,
 aiStepPrompt:aiStepPrompt,wordsOf:wordsOf};
});
