/* Stackpile B5 browser bridges. Loaded lazily (sync XHR eval, same pattern
   as tool-lazy) by the audio/AI tools that need them. Uses engines already
   on the page: aiSeq2Seq/aiAudio16k/aiWhisperMel (app-part-11), Kokoro
   kokLoad/kokVoice/kokPhonemize/kokSynth (app-part-13), PDF.js, Tesseract.
   Nothing downloads on load: every bridge runs only from an explicit
   Run/Transcribe/Extract press in its tool, with size disclosed there. */
"use strict";
(function(){
if(window.StackpileB5Bridge)return;
var B=window.StackpileB5;
function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
function sleep(ms){return new Promise(function(r){setTimeout(r,ms);});}

/* ---------- PDF text + OCR extraction ---------- */
async function openPdf(bytes){
 if(typeof pdfjsLib==="undefined")throw new Error("PDF.js did not load — check your connection and reload.");
 if(typeof ensurePdfJsWorker==="function")ensurePdfJsWorker();
 try{return await pdfjsLib.getDocument({data:bytes.slice()}).promise;}
 catch(e){
  if(e&&e.name==="PasswordException")throw new Error("That PDF is password protected. Unlock it first (Unlock PDF tool), then use the unlocked copy.");
  throw new Error("That file could not be read as a PDF. It may be damaged — try Repair PDF, which now diagnoses what is wrong first.");
 }
}
function parsePageRange(spec,count){
 spec=String(spec||"").trim();if(!spec||/^all$/i.test(spec))return null;
 var out=[],seen={};
 spec.split(",").forEach(function(part){
  var m=/^\s*(\d+)\s*(?:-\s*(\d+))?\s*$/.exec(part);
  if(!m)throw new Error("Page range \""+spec+"\" is not understood — use forms like 1,3-5.");
  var a=+m[1],b=m[2]?+m[2]:a;if(b<a){var t=a;a=b;b=t;}
  for(var p=a;p<=b;p++){if(p<1||p>count)throw new Error("Page "+p+" is outside this PDF's "+count+" pages.");if(!seen[p]){seen[p]=1;out.push(p);}}
 });
 return out.sort(function(x,y){return x-y;});
}
async function extractPdfPages(bytes,opts){
 opts=opts||{};
 var pdf=await openPdf(bytes);
 try{
  var wanted=parsePageRange(opts.range,pdf.numPages);
  var list=wanted||Array.from({length:pdf.numPages},function(_,i){return i+1;});
  var cap=opts.maxPages||200;
  var truncated=list.length>cap;list=list.slice(0,cap);
  var pages=[];
  for(var i=0;i<list.length;i++){
   var page=await pdf.getPage(list[i]);
   var tc=await page.getTextContent();
   var text="";
   if(window.PDFX&&typeof window.PDFX.pageLines==="function")text=window.PDFX.pageLines(tc.items).join("\n");
   else{text=tc.items.map(function(it){return it.str+(it.hasEOL?"\n":" ");}).join("").replace(/[ \t]+\n/g,"\n");}
   pages.push({page:list[i],text:text.trim()});
   if(opts.onProgress)opts.onProgress(i+1,list.length,"Reading page "+list[i]+"…");
  }
  return {pages:pages,numPages:pdf.numPages,truncated:truncated,
   text:pages.map(function(p){return p.text;}).filter(Boolean).join("\n\n")};
 }finally{try{pdf.destroy();}catch(e){}}
}
async function renderPageCanvas(pdf,pageNo,scale){
 var page=await pdf.getPage(pageNo);
 var vp=page.getViewport({scale:scale||2});
 var c=document.createElement("canvas");c.width=Math.round(vp.width);c.height=Math.round(vp.height);
 await page.render({canvasContext:c.getContext("2d"),viewport:vp}).promise;
 return c;
}
async function ocrPdfPages(bytes,opts){
 opts=opts||{};
 if(typeof Tesseract==="undefined"||!Tesseract.recognize)
  throw new Error("The OCR engine (Tesseract.js) did not load — check your connection and reload. Nothing was uploaded.");
 var pdf=await openPdf(bytes);
 try{
  var wanted=parsePageRange(opts.range,pdf.numPages);
  var list=wanted||Array.from({length:pdf.numPages},function(_,i){return i+1;});
  var cap=opts.maxPages||20,truncated=list.length>cap;list=list.slice(0,cap);
  var pages=[];
  for(var i=0;i<list.length;i++){
   if(opts.shouldCancel&&opts.shouldCancel())throw new Error("OCR cancelled — no text was produced. Press Extract again to restart.");
   if(opts.onProgress)opts.onProgress(i,list.length,"OCR page "+list[i]+" of "+list.length+" on this device (first use downloads the OCR engine + language data, then cached)…");
   var canvas=await renderPageCanvas(pdf,list[i],2);
   var res=await Tesseract.recognize(canvas,opts.lang||"eng");
   pages.push({page:list[i],text:String(res&&res.data&&res.data.text||"").trim()});
  }
  return {pages:pages,numPages:pdf.numPages,truncated:truncated,
   text:pages.map(function(p){return p.text;}).filter(Boolean).join("\n\n")};
 }finally{try{pdf.destroy();}catch(e){}}
}
async function ocrImageFile(file,lang,onProgress){
 if(typeof Tesseract==="undefined"||!Tesseract.recognize)
  throw new Error("The OCR engine (Tesseract.js) did not load — check your connection and reload. Nothing was uploaded.");
 if(onProgress)onProgress(0,1,"OCR on this device (first use downloads the OCR engine + language data, then cached)…");
 var res=await Tesseract.recognize(file,lang||"eng");
 return String(res&&res.data&&res.data.text||"").trim();
}

/* ---------- Whisper full-length chunked transcription ---------- */
function whisperPrefix(m,model,lang){
 /* Forced decoder prefix from the model's own generation config, so no
    token ids are invented here. Language token resolved via tokenizer. */
 var gen=m.gen||{},cfg=m.cfg||{};
 var start=(gen.decoder_start_token_id!=null?gen.decoder_start_token_id:
   (cfg.decoder_start_token_id!=null?cfg.decoder_start_token_id:50257));
 var forced=(gen.forced_decoder_ids||[]).slice().sort(function(a,b){return a[0]-b[0];});
 var prefix=[start];
 forced.forEach(function(pair){prefix.push(pair[1]);});
 if(model.multilingual&&lang&&lang!=="en"&&forced.length){
  try{
   var ids=m.tok.encode("<|"+lang+"|>");
   if(ids&&ids.length===1&&ids[0]>50000)prefix[1]=ids[0];
  }catch(e){}
 }
 var eos=(gen.eos_token_id!=null?gen.eos_token_id:50256);
 if(Array.isArray(eos))eos=eos[0];
 return {prefix:prefix,eos:eos};
}
async function whisperDecode(m,enc,prefix,eos,suppress){
 var seq=prefix.slice(),generated=[],names=m.decS.inputNames;
 for(var step=0;step<440;step++){
  var feeds={};
  if(names.indexOf("input_ids")>=0)feeds.input_ids=aiI64(m.ort,seq,[1,seq.length]);
  if(names.indexOf("encoder_hidden_states")>=0)feeds.encoder_hidden_states=enc.hidden;
  if(names.indexOf("encoder_attention_mask")>=0&&enc.mask)feeds.encoder_attention_mask=enc.mask;
  if(names.indexOf("attention_mask")>=0)feeds.attention_mask=aiI64(m.ort,seq.map(function(){return 1;}),[1,seq.length]);
  var out=await m.decS.run(feeds);
  var t=out.logits||out[m.decS.outputNames[0]];
  var V=t.dims[2],data=t.data,base=(seq.length-1)*V,best=-Infinity,bi=-1;
  for(var i=0;i<V;i++){
   if(suppress&&suppress[i])continue;
   var v=data[base+i];if(v>best){best=v;bi=i;}
  }
  if(bi<0||bi===eos)break;
  generated.push(bi);seq.push(bi);
 }
 return generated;
}
async function transcribeAudio(file,opts){
 opts=opts||{};
 var model=B.WHISPER_MODELS.filter(function(m){return m.id===opts.modelId;})[0]||B.WHISPER_MODELS[0];
 var say=opts.onProgress||function(){};
 say("Downloading "+model.label+" (one-time, about "+model.mb+" MB) — this starts only because you pressed Transcribe…");
 var parts=await Promise.all([aiSeq2Seq(model.repo,"fileMsg"),aiAudio16k(file)]);
 var m=parts[0],wave=parts[1];
 if(!wave||!wave.length)throw new Error("No audio could be decoded from that file. Try WAV, MP3, M4A or WebM audio.");
 var chunks=B.chunkWave(wave,16000,28,2);
 var totalSec=wave.length/16000;
 say("Transcribing "+B.fmtTs(totalSec)+" of audio in "+chunks.length+" chunk(s) on this device…");
 var pre=whisperPrefix(m,model,opts.lang||"en");
 var suppress={};((m.gen&&m.gen.suppress_tokens)||[]).forEach(function(id){suppress[id]=1;});
 var segments=[],prev="";
 for(var i=0;i<chunks.length;i++){
  if(opts.shouldCancel&&opts.shouldCancel())
   throw new Error("Transcription cancelled after "+segments.length+" of "+chunks.length+" chunks. Press Transcribe to start again — the model stays cached.");
  say("Transcribing chunk "+(i+1)+" of "+chunks.length+" ("+B.fmtTs(chunks[i].startSec)+"–"+B.fmtTs(chunks[i].endSec)+")…");
  await sleep(10);
  var mel=aiWhisperMel(chunks[i].samples);
  var feeds={};feeds[m.encS.inputNames[0]]=new m.ort.Tensor("float32",mel,[1,80,3000]);
  var out=await m.encS.run(feeds);
  var enc={hidden:out[m.encS.outputNames[0]],mask:null,srcLen:1500};
  var ids=await whisperDecode(m,enc,pre.prefix,pre.eos,suppress);
  var text=m.tok.decode(ids,true).trim();
  text=B.dedupeOverlap(prev,text);
  if(text){segments.push({startSec:chunks[i].startSec,endSec:chunks[i].endSec,text:text});prev=text;}
 }
 return {segments:segments,model:model,totalSec:totalSec,chunks:chunks.length};
}

/* ---------- Kokoro long-form speech ---------- */
async function speakLong(text,opts){
 opts=opts||{};
 var chunks=B.splitSpeech(text,400);
 if(!chunks.length)throw new Error("There is no speakable text yet — add text first.");
 var say=opts.onProgress||function(){};
 say("Downloading Kokoro models (one-time, about 117 MB) — this starts only because you pressed the speak button…");
 var m=await kokLoad();
 var vd=await kokVoice(m,opts.voice||"af_heart");
 var parts=[];
 for(var i=0;i<chunks.length;i++){
  if(opts.shouldCancel&&opts.shouldCancel())
   throw new Error("Speech generation cancelled after "+parts.length+" of "+chunks.length+" parts. Press speak again to restart — models stay cached.");
  say("Speaking part "+(i+1)+" of "+chunks.length+" on this device…");
  var ph=await kokPhonemize(m,kokNormalize(chunks[i]),opts.lang||"en");
  if(!ph.ps.trim())continue;
  parts.push(await kokSynth(m,ph.ps,vd,opts.speed||1));
  /* short pause between parts */
  parts.push(new Float32Array(Math.round(24000*0.18)));
 }
 if(parts.length&&parts[parts.length-1].every(function(v){return v===0;}))parts.pop();
 var samples=B.concatSamples(parts);
 if(!samples.length)throw new Error("Nothing speakable was found in that text after phonemizing.");
 return {samples:samples,rate:24000,parts:chunks.length,seconds:samples.length/24000};
}
async function speechBlob(samples,rate,format){
 if(format==="mp3"){
  var bytes=await B.encodeMp3(samples,rate);
  return {blob:new Blob([bytes],{type:"audio/mpeg"}),ext:"mp3"};
 }
 return {blob:new Blob([B.wavBytes(samples,rate)],{type:"audio/wav"}),ext:"wav"};
}

window.StackpileB5Bridge={esc:esc,openPdf:openPdf,parsePageRange:parsePageRange,
 extractPdfPages:extractPdfPages,ocrPdfPages:ocrPdfPages,ocrImageFile:ocrImageFile,
 renderPageCanvas:renderPageCanvas,transcribeAudio:transcribeAudio,
 speakLong:speakLong,speechBlob:speechBlob};
})();
