/* Stackpile tool: pdf-to-audio (PDF). B5 parity bridge: PDF text (with
   optional OCR pre-step for scanned pages) read aloud by Kokoro on this
   device, chunked automatically, WAV/MP3 download. Models and OCR data
   download only from the explicit buttons below. */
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
 var DESC="Turn a PDF into spoken audio on this device: pick the pages, preview the extracted text, then Kokoro neural speech reads it aloud in chunks and you download WAV or MP3. Scanned PDFs with no text layer can use the OCR pre-step first (on-device, explicit button). First speech use downloads about 117 MB of Kokoro models, only when you press the speak button; your PDF and its text are never uploaded. English, French, Spanish and Japanese voices.";
 var state={bytes:null,name:"",text:"",cancelled:false,busy:false};
 function el(id){return document.getElementById(id);}
 function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
 function say(t){var m=el("p2aStatus");if(m)m.textContent=t;}
 function init(){
  var root=el("p2aRoot");if(!root)return;
  state={bytes:null,name:"",text:"",cancelled:false,busy:false};
  root.innerHTML=
   '<div style="box-sizing:border-box;max-width:100%">'
  +'<p class="msg" style="margin-top:0">Your PDF never leaves this device. Kokoro models (about 117 MB) download once, only when you press “Speak this PDF”.</p>'
  +'<label class="f" for="p2aFile">PDF file</label>'
  +'<input type="file" id="p2aFile" accept="application/pdf,.pdf" style="width:100%">'
  +'<div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:10px">'
  +'<div style="flex:1 1 150px;min-width:0"><label class="f" for="p2aRange">Pages (blank = all)</label><input type="text" id="p2aRange" placeholder="e.g. 1,3-5" autocomplete="off" style="width:100%"></div>'
  +'<div style="flex:1 1 180px;min-width:0"><label class="f" for="p2aVoice">Voice</label><select id="p2aVoice" style="width:100%"><option value="af_heart" selected>Heart — US female</option><option value="af_bella">Bella — US female</option><option value="am_michael">Michael — US male</option><option value="am_adam">Adam — US male</option><option value="bf_emma">Emma — UK female</option><option value="bm_george">George — UK male</option><optgroup label="French (native voice)"><option value="ff_siwis">Siwis — French female</option></optgroup><optgroup label="Spanish (native voices)"><option value="ef_dora">Dora — Spanish female</option><option value="em_alex">Alex — Spanish male</option><option value="em_santa">Santa — Spanish male</option></optgroup><optgroup label="Japanese (native voices)"><option value="jf_alpha">Alpha — Japanese female</option><option value="jf_gongitsune">Gongitsune — Japanese female</option><option value="jf_nezumi">Nezumi — Japanese female</option><option value="jf_tebukuro">Tebukuro — Japanese female</option><option value="jm_kumo">Kumo — Japanese male</option></optgroup></select></div>'
  +'<div style="flex:1 1 150px;min-width:0"><label class="f" for="p2aLang">Language</label><select id="p2aLang" style="width:100%"><option value="en" selected>English (US)</option><option value="fr">French</option><option value="es">Spanish</option><option value="ja">Japanese</option></select></div>'
  +'<div style="flex:1 1 120px;min-width:0"><label class="f" for="p2aSpeed">Speed</label><select id="p2aSpeed" style="width:100%"><option value="0.9">0.9×</option><option value="1" selected>1.0×</option><option value="1.1">1.1×</option><option value="1.25">1.25×</option></select></div>'
  +'<div style="flex:1 1 170px;min-width:0"><label class="f" for="p2aFormat">Download format</label><select id="p2aFormat" style="width:100%"><option value="wav" selected>WAV (plays everywhere)</option><option value="mp3">MP3 (smaller, browser encoder)</option></select></div>'
  +'</div>'
  +'<label class="check" style="display:inline-flex;gap:8px;align-items:center;min-height:44px"><input type="checkbox" id="p2aOcr"> Scanned PDF? Run OCR first if there is no text layer (on-device, up to 20 pages)</label>'
  +'<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:6px">'
  +'<button type="button" class="act2" id="p2aExtract">Extract text preview</button>'
  +'<button type="button" class="act" id="p2aSpeak">Speak this PDF</button>'
  +'<button type="button" class="act2" id="p2aCancel" hidden>Cancel</button></div>'
  +'<p class="msg" id="p2aStatus" role="status" aria-live="polite">Choose a PDF to start. Extract a preview first if you want to check what will be read.</p>'
  +'<label class="f" for="p2aText">Text that will be read (editable)</label>'
  +'<textarea id="p2aText" rows="8" style="width:100%;box-sizing:border-box" placeholder="Extracted text appears here. You can trim headers, footers and page numbers before speaking."></textarea>'
  +'<div id="p2aAudio" style="margin-top:10px"></div>'
  +'</div>';
  el("p2aFile").addEventListener("change",async function(){
   var f=this.files&&this.files[0];if(!f)return;
   state.bytes=new Uint8Array(await f.arrayBuffer());state.name=f.name;state.text="";
   el("p2aText").value="";
   say("“"+f.name+"” ready ("+Math.max(1,Math.round(f.size/1024))+" KB). Extract a preview or press Speak this PDF.");
  });
  el("p2aCancel").addEventListener("click",function(){state.cancelled=true;say("Cancelling after the current part…");});
  el("p2aExtract").addEventListener("click",function(){extract().catch(function(e){say(e.message||String(e));});});
  el("p2aSpeak").addEventListener("click",function(){speak().catch(function(e){say(e.message||String(e));});});
  if(typeof WIDGET!=="undefined"&&WIDGET.stops)WIDGET.stops.push(function(){state.cancelled=true;state.bytes=null;});
 }
 async function extract(){
  if(state.busy)return "";
  if(!state.bytes)throw new Error("Choose a PDF file first.");
  if(!loadB5())throw new Error("The PDF-to-audio module could not load — check your connection and reload.");
  state.busy=true;state.cancelled=false;
  try{
   var range=el("p2aRange").value;
   var res=await window.StackpileB5Bridge.extractPdfPages(state.bytes,{range:range,maxPages:200,
    onProgress:function(i,n,t){say(t);}});
   var text=res.text;
   if(text.trim().length<20){
    if(el("p2aOcr").checked){
     say("No usable text layer — running OCR on this device (first use downloads the OCR engine and English data, then cached)…");
     var ocr=await window.StackpileB5Bridge.ocrPdfPages(state.bytes,{range:range,lang:"eng",maxPages:20,
      shouldCancel:function(){return state.cancelled;},
      onProgress:function(i,n,t){say(t);}});
     text=ocr.text;
     if(ocr.truncated)say("OCR read the first 20 pages. Narrow the page range to read later pages.");
    }
   }
   if(!text.trim())throw new Error("No text was found in those pages. If this is a scanned PDF, tick “Run OCR first” and extract again — or run the OCR tool to make a searchable PDF first.");
   state.text=text;el("p2aText").value=text;
   say("Extracted "+text.trim().split(/\s+/).length+" word(s) from "+res.numPages+"-page PDF. Edit the text if needed, then press Speak this PDF."+(res.truncated?" Only the first 200 pages were read — use the page range for the rest.":""));
   return text;
  }finally{state.busy=false;}
 }
 async function speak(){
  if(state.busy)return;
  var text=(el("p2aText").value||"").trim();
  if(!text)text=await extract();
  if(!text||!text.trim())return;
  if(!loadB5())throw new Error("The PDF-to-audio module could not load — check your connection and reload.");
  state.busy=true;state.cancelled=false;
  var cancelBtn=el("p2aCancel");cancelBtn.hidden=false;
  try{
   var res=await window.StackpileB5Bridge.speakLong(text,{
    voice:el("p2aVoice").value,lang:el("p2aLang").value,
    speed:parseFloat(el("p2aSpeed").value)||1,
    shouldCancel:function(){return state.cancelled;},
    onProgress:function(t){say(t);}});
   var out=await window.StackpileB5Bridge.speechBlob(res.samples,res.rate,el("p2aFormat").value);
   var url=URL.createObjectURL(out.blob);
   var base=(state.name||"document").replace(/\.pdf$/i,"")||"document";
   el("p2aAudio").innerHTML='<audio controls src="'+url+'" style="width:100%"></audio>'
    +'<div class="actions"><a class="act" style="text-decoration:none" href="'+url+'" download="'+esc(base)+'-audio.'+out.ext+'">Download '+out.ext.toUpperCase()+'</a></div>';
   say("Done — "+res.seconds.toFixed(1)+" seconds of speech in "+res.parts+" part(s), generated on this device. Nothing was uploaded.");
  }finally{state.busy=false;cancelBtn.hidden=true;}
 }
 if(typeof SELF_CONTAINED_WIDGETS!=="undefined")SELF_CONTAINED_WIDGETS["pdf-to-audio"]=1;
 window.__widgetInit=window.__widgetInit||{};
 window.__widgetInit["pdf-to-audio"]=init;
 __lazyFill("pdf-to-audio",{id:"pdf-to-audio",cat:"PDF",name:"PDF to Audio (Kokoro, on-device)",desc:DESC,
  widget:"pdf-to-audio",noInput:true,
  extras:'<div id="p2aRoot"><p class="msg" aria-live="polite">Loading PDF to Audio…</p></div>',
  run:function(){return "Use the panel above: choose a PDF, optionally extract and edit the text preview (tick OCR first for scanned PDFs), pick a voice and format, then press Speak this PDF. Speech is generated on this device; models download once, only on that press.";}});
})();
