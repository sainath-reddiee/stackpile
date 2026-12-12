/* Stackpile tool: ai-whisper (AI Tools). B5 parity: full-length chunked
   transcription (28s windows, 2s overlap), model + language pickers,
   chunk timestamps, transcript PDF/TXT/SRT. Model downloads only when
   the transcribe button is pressed; audio never leaves the device. */
"use strict";
(function(){
 function loadB5(){
  if(window.StackpileB5Bridge)return true;
  try{
   ["b5-audio-ai","b5-bridges"].forEach(function(n){
    var x=new XMLHttpRequest();
    x.open("GET","assets/js/"+n+".js"+(window.__SPV?"?v="+window.__SPV:""),false);
    x.send(null);
    if(!((x.status>=200&&x.status<300)||(x.status===0&&x.responseText)))throw new Error("HTTP "+x.status);
    (0,eval)(x.responseText+"\n//# sourceURL=assets/js/"+n+".js");
   });
   return !!window.StackpileB5Bridge;
  }catch(e){return false;}
 }
 var MODELS=[
  ["tiny-en","Whisper tiny — English only (~39 MB, fastest)"],
  ["tiny","Whisper tiny — multilingual (~39 MB)"],
  ["base-en","Whisper base — English only (~74 MB, better)"],
  ["base","Whisper base — multilingual (~74 MB, better)"],
  ["small-en","Whisper small — English only (~244 MB, best, slow)"]];
 var LANGS=[["en","English"],["hi","Hindi"],["te","Telugu"],["ta","Tamil"],["kn","Kannada"],["ml","Malayalam"],["bn","Bengali"],["mr","Marathi"],["gu","Gujarati"],["pa","Punjabi"],["ur","Urdu"],["es","Spanish"],["fr","French"],["de","German"],["pt","Portuguese"],["it","Italian"],["ar","Arabic"],["ja","Japanese"],["ko","Korean"],["zh","Chinese"],["ru","Russian"]];
 var fileOptsHtml=
  '<div style="box-sizing:border-box;max-width:100%">'
 +'<p class="msg" style="margin:8px 0">Full-length transcription on this device: long audio is split into 28-second chunks with overlap and stitched back together, so a one-hour recording transcribes end to end (it just takes a while). Nothing downloads when this page opens or when you choose a file — the model download starts only when you press the transcribe button, and your audio is never uploaded.</p>'
 +'<div style="display:flex;flex-wrap:wrap;gap:10px;box-sizing:border-box">'
 +'<div style="flex:1 1 220px;min-width:0"><label class="f" for="whModel">Model</label><select id="whModel" style="width:100%">'
 +MODELS.map(function(m){return '<option value="'+m[0]+'">'+m[1]+'</option>';}).join("")+'</select></div>'
 +'<div style="flex:1 1 160px;min-width:0"><label class="f" for="whLang">Spoken language</label><select id="whLang" style="width:100%">'
 +LANGS.map(function(l){return '<option value="'+l[0]+'">'+l[1]+'</option>';}).join("")+'</select></div>'
 +'</div>'
 +'<p class="msg" id="whLangHint" style="margin:6px 0">English-only models ignore the language picker. Pick a multilingual model for Hindi, Telugu, Tamil and other languages.</p>'
 +'<label class="check" style="display:inline-flex;gap:8px;align-items:center;min-height:44px"><input type="checkbox" id="whTimestamps" checked> Include timestamps (per chunk, e.g. [04:12–04:40])</label>'
 +'<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center"><button type="button" class="act2" id="whCancel" hidden>Cancel transcription</button>'
 +'<span class="msg" id="whStatus" role="status" aria-live="polite" style="margin:0"></span></div>'
 +'<div id="whExports"></div>'
 +'</div>';
 var cancelled=false,lastSegments=null,lastModel=null;
 function el(id){return document.getElementById(id);}
 function setStatus(t){var e=el("whStatus");if(e)e.textContent=t||"";}
 function withTs(){var c=el("whTimestamps");return !c||c.checked;}
 function plainText(){
  if(!lastSegments||!window.StackpileB5)return "";
  return window.StackpileB5.transcriptText(lastSegments,{timestamps:withTs()});
 }
 function renderExports(){
  var host=el("whExports");if(!host||!lastSegments)return;
  host.innerHTML='<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px">'
   +'<button type="button" class="act" id="whPdf">Download transcript as PDF</button>'
   +'<button type="button" class="act2" id="whTxt">Download transcript (.txt)</button>'
   +'<button type="button" class="act2" id="whSrt">Download subtitles (.srt)</button>'
   +'<button type="button" class="act2" id="whCopy">Copy transcript</button></div>';
 }
 if(!window.__spWhisperB5){
  window.__spWhisperB5=1;
  document.addEventListener("click",function(e){
   var t=e.target;if(!t||!t.closest)return;
   if(t.closest("#whCancel")){cancelled=true;setStatus("Cancelling after the current chunk…");return;}
   if(t.closest("#whCopy")){
    var text=plainText();
    if(!text){setStatus("No transcript yet — transcribe audio first.");return;}
    if(navigator.clipboard&&navigator.clipboard.writeText)
     navigator.clipboard.writeText(text).then(function(){setStatus("Transcript copied.");},
      function(){setStatus("Copy was blocked — select the transcript text and copy it manually.");});
    else setStatus("Copy is not available in this browser — select the transcript and copy it manually.");
    return;
   }
   if(t.closest("#whTxt")||t.closest("#whSrt")){
    var srt=!!t.closest("#whSrt");
    if(!lastSegments){setStatus("No transcript yet — transcribe audio first.");return;}
    var body=srt?window.StackpileB5.transcriptSrt(lastSegments):plainText()+"\n";
    if(typeof dlBlob==="function")dlBlob(new Blob([body],{type:"text/plain"}),srt?"transcript.srt":"transcript.txt");
    setStatus("Your transcript."+(srt?"srt":"txt")+" is ready in the Download bar below.");
    return;
   }
   var pdfBtn=t.closest("#whPdf");
   if(pdfBtn){
    if(!lastSegments){setStatus("No transcript yet — transcribe audio first.");return;}
    if(typeof textLinesToPdf!=="function"||typeof dlBlob!=="function"){
     setStatus("The PDF library did not load — reload the page and try again.");return;}
    pdfBtn.disabled=true;
    var lines=["Audio transcript"+(lastModel?" — "+lastModel.label:""),""]
     .concat(plainText().split("\n"));
    textLinesToPdf(lines,"Audio transcript").then(function(bytes){
     dlBlob(new Blob([bytes],{type:"application/pdf"}),"transcript.pdf");
     pdfBtn.disabled=false;
     setStatus("Your transcript.pdf is ready in the Download bar below.");
    }).catch(function(err){pdfBtn.disabled=false;setStatus((err&&err.message)||String(err));});
   }
  });
  document.addEventListener("change",function(e){
   if(e.target&&e.target.id==="whTimestamps"&&lastSegments)renderExports();
   if(e.target&&e.target.id==="whModel"){
    var multi=/^(tiny|base)$/.test(e.target.value);
    var hint=el("whLangHint");
    if(hint)hint.textContent=multi
     ?"Multilingual model: pick the spoken language above. Accuracy varies by language; English is strongest."
     :"English-only model: the language picker is ignored. Pick a multilingual model for other languages.";
   }
  });
 }
 /* Replace the 30-second core runner with the chunked bridge. */
 window.runAiWhisper=function(f){
  cancelled=false;lastSegments=null;
  var cancelBtn=el("whCancel");if(cancelBtn)cancelBtn.hidden=false;
  var host=el("whExports");if(host)host.innerHTML="";
  if(!loadB5()){
   if(cancelBtn)cancelBtn.hidden=true;
   if(typeof fileMsg==="function")fileMsg("The transcription module could not load — check your connection and reload.",false);
   return Promise.resolve();
  }
  var modelId=(el("whModel")&&el("whModel").value)||"tiny-en";
  var lang=(el("whLang")&&el("whLang").value)||"en";
  return window.StackpileB5Bridge.transcribeAudio(f,{
   modelId:modelId,lang:lang,
   shouldCancel:function(){return cancelled;},
   onProgress:function(t){setStatus(t);if(typeof aiSetMsg==="function")aiSetMsg("fileMsg",t);}
  }).then(function(res){
   lastSegments=res.segments;lastModel=res.model;
   if(cancelBtn)cancelBtn.hidden=true;
   var text=window.StackpileB5.transcriptText(res.segments,{timestamps:withTs()});
   if(typeof aiShowResult==="function"&&typeof aiPre==="function")
    aiShowResult(aiPre(esc("Transcript:\n\n"+text+"\n\nTranscribed on your device by "+res.model.label+" (MIT) via ONNX Runtime Web in "+res.chunks+" chunk(s) — the audio was never uploaded, and the Web Speech API (which sends audio to Google) is deliberately not used. Timestamps mark each 28-second chunk, not individual words. Mumbling, music and heavy accents will produce errors.")),null);
   renderExports();
   setStatus("Done — "+res.segments.length+" segment(s) from "+window.StackpileB5.fmtTs(res.totalSec)+" of audio. Download the transcript as PDF, TXT or SRT above.");
   if(typeof fileMsg==="function")fileMsg("Done — transcription ran on your device.",true);
  }).catch(function(e){
   if(cancelBtn)cancelBtn.hidden=true;
   setStatus((e&&e.message)||String(e));
   if(typeof fileMsg==="function")fileMsg((e&&e.message)||String(e),false);
  });
 };
 __lazyFill("ai-whisper",{id:"ai-whisper",cat:"AI Tools",name:"AI Speech to Text (Whisper, full-length)",
  desc:"Transcribe a full recording to text and PDF on your device: long audio is chunked automatically (28-second windows with overlap), with a model picker (tiny/base/small, English-only or multilingual for Hindi, Telugu, Tamil and more), a spoken-language picker, per-chunk timestamps, and transcript downloads as PDF, TXT or SRT subtitles. First use downloads the model you pick (about 39–244 MB) — only when you press transcribe, never on page open; your audio is never uploaded and the Web Speech API is deliberately not used.",
  special:"aiaudio",aiMode:"whisper",fileAccept:"audio/*",fileOpts:fileOptsHtml,sample:""});
})();
