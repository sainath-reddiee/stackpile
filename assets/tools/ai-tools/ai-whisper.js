/* Stackpile tool: ai-whisper (AI Tools). Loaded on demand by assets/js/tool-lazy.js.
   Batch 4 parity: model name+size and limits upfront in fileOpts, and
   transcript exports (PDF / copy / .txt) next to the transcript.
   Verified against the shared core (assets/js/app-part-11.js runAiWhisper):
   the model does NOT download on page open or on file selection — only the
   explicit Run button starts it — and the core already appends a
   "Download transcript as PDF" button (textLinesToPdf + dlBlob) after a
   transcript. So this file adds Copy + Download .txt alongside that button
   and only adds its own PDF button if the core one is ever absent, rather
   than showing two identical PDF buttons.
   Timestamps: not available in this build. The core forces Whisper's
   <|notimestamps|> token and transcribes a single 30-second window, so
   there are no segments to timestamp; the UI says so instead of offering
   a dead toggle. Real timestamps need a core change (decode with
   timestamp tokens and parse segments).
   Stub note: index.html keys are ["special","aiMode","fileAccept","sample"]
   — fileOpts still renders on first open because reading .special loads
   this file before the core reads .fileOpts, but adding "fileOpts" to the
   stub keys is the clean fix. */
"use strict";
(function(){
 var fileOptsHtml=
  '<div style="box-sizing:border-box;max-width:100%">'
 +'<p class="msg" style="margin:8px 0">Model: <strong>Whisper-tiny.en</strong> (MIT), about <strong>39 MB</strong> to download once. Nothing downloads when this page opens or when you choose a file — the download starts only when you press the transcribe button, and your audio is never uploaded.</p>'
 +'<p class="msg" style="margin:8px 0">English only, and only the <strong>first 30 seconds</strong> are transcribed. Timestamps are not available in this build (the model runs without them), so the transcript is plain text. When it is ready you can download it as a <strong>PDF</strong> or <strong>.txt</strong>, or copy it.</p>'
 +'<p class="msg" id="whStatus" role="status" aria-live="polite" style="margin:8px 0"></p>'
 +'</div>';

 function setStatus(t){var el=document.getElementById("whStatus");if(el)el.textContent=t||"";}
 function transcriptText(){
   var res=document.getElementById("fileResult");
   var pre=res&&res.querySelector("pre");
   if(!pre)return "";
   var text=pre.textContent||"";
   var start=text.indexOf("Transcript:");
   if(start>=0)text=text.slice(start+"Transcript:".length);
   var end=text.indexOf("\n\nTranscribed on your device");
   if(end>=0)text=text.slice(0,end);
   return text.trim();
 }
 function corePdfButtonPresent(res){
   var btns=res?res.querySelectorAll("button"):[];
   for(var i=0;i<btns.length;i++){
     if(/download transcript as pdf/i.test(btns[i].textContent||"")&&btns[i].id!=="whPdf")return true;
   }
   return false;
 }
 function ensureExports(){
   try{
     if(typeof activeTool==="undefined"||!activeTool||activeTool.id!=="ai-whisper")return;
     var res=document.getElementById("fileResult");
     if(!res||document.getElementById("whExports"))return;
     if(!transcriptText())return;
     var wrap=document.createElement("div");
     wrap.id="whExports";
     wrap.style.cssText="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;box-sizing:border-box;max-width:100%";
     var html="";
     if(!corePdfButtonPresent(res))html+='<button type="button" class="act" id="whPdf">Download transcript as PDF</button>';
     html+='<button type="button" class="act2" id="whCopy">Copy transcript</button>'
          +'<button type="button" class="act2" id="whTxt">Download transcript (.txt)</button>';
     wrap.innerHTML=html;
     res.appendChild(wrap);
   }catch(e){}
 }

 if(!window.__spWhisperB4){
   window.__spWhisperB4=1;
   document.addEventListener("click",function(e){
     var t=e.target;
     if(!t||!t.closest)return;
     if(t.closest("#whCopy")){
       var text=transcriptText();
       if(!text){setStatus("No transcript yet — transcribe a clip first.");return;}
       if(navigator.clipboard&&navigator.clipboard.writeText){
         navigator.clipboard.writeText(text).then(
           function(){setStatus("Transcript copied.");},
           function(){setStatus("Copy was blocked by the browser — select the transcript text and copy it manually.");});
       }else setStatus("Copy is not available in this browser — select the transcript text and copy it manually.");
       return;
     }
     if(t.closest("#whTxt")){
       var txt=transcriptText();
       if(!txt){setStatus("No transcript yet — transcribe a clip first.");return;}
       if(typeof dlBlob==="function")dlBlob(new Blob([txt+"\n"],{type:"text/plain"}),"transcript.txt");
       setStatus("Your transcript.txt is ready in the Download bar below.");
       return;
     }
     var pdfBtn=t.closest("#whPdf");
     if(pdfBtn){
       var body=transcriptText();
       if(!body){setStatus("No transcript yet — transcribe a clip first.");return;}
       if(typeof textLinesToPdf!=="function"||typeof dlBlob!=="function"){
         setStatus("The PDF library did not load — reload the page and try again.");
         return;
       }
       pdfBtn.disabled=true;
       textLinesToPdf(body.split("\n"),"Audio transcript").then(function(bytes){
         dlBlob(new Blob([bytes],{type:"application/pdf"}),"transcript.pdf");
         pdfBtn.disabled=false;
         setStatus("Your transcript.pdf is ready in the Download bar below.");
       }).catch(function(err){
         pdfBtn.disabled=false;
         setStatus((err&&err.message)||String(err));
       });
     }
   });
   /* The transcript is rendered by the shared core; watch for it and add
      the export row once. Scoped by activeTool + idempotent marker. */
   if(typeof MutationObserver!=="undefined"){
     var observer=new MutationObserver(function(){ensureExports();});
     var start=function(){
       var res=document.getElementById("fileResult");
       if(res)observer.observe(res,{childList:true,subtree:true});
     };
     if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);
     else start();
   }
 }

 __lazyFill("ai-whisper",{id:"ai-whisper",cat:"AI Tools",name:"AI Speech to Text (Whisper-tiny)",
  desc:"First use downloads ~39 MB of models (Whisper-tiny.en, MIT) — only when you press the transcribe button, never on page open; transcription then runs fully on your device via ONNX Runtime Web and your audio is never uploaded. The Web Speech API (which streams audio to Google) is deliberately not used. English only in this build, first 30 seconds only, and no timestamps. Download the transcript as a PDF or .txt, or copy it.",
  special:"aiaudio",aiMode:"whisper",fileAccept:"audio/*",fileOpts:fileOptsHtml,sample:""});
})();
