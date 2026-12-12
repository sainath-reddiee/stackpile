/* Stackpile tool: kokoro-tts (AI Tools). B5 parity: long text is chunked
   automatically (no 2,000-character cap), WAV or MP3 download (MP3 uses
   the browser's built-in encoder where available, honest error where
   not). Models download only when Run is pressed. */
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
 var cancelled=false;
 if(!window.__spKokoroB5){
  window.__spKokoroB5=1;
  document.addEventListener("change",function(e){
   if(e.target&&e.target.id==="kokLang"){
    var native={fr:"ff_siwis",es:"ef_dora",ja:"jf_alpha"}[e.target.value];
    var sel=document.getElementById("kokVoice");
    if(native&&sel)sel.value=native;
   }
  });
  document.addEventListener("click",function(e){
   if(e.target&&e.target.closest&&e.target.closest("#kokCancel")){
    cancelled=true;
    var s=document.getElementById("kokStatus");if(s)s.textContent="Cancelling after the current part…";
   }
  });
 }
 __lazyFill("kokoro-tts",{id:"kokoro-tts",cat:"AI Tools",name:"Kokoro Neural Text to Speech (on-device)",
 desc:"Real neural speech, generated entirely in your browser: Kokoro-82M (Apache-2.0) voiced through the GPL-free G2P-ONNX phonemizer (Apache-2.0) — no espeak-ng, no server, no API key, nothing uploaded. Long text is chunked automatically, so whole articles and chapters work, not just 2,000 characters. Download as WAV, or MP3 where your browser has a built-in MP3 encoder. First use downloads about 117 MB of models (cached afterwards), only when you press Run; English, French, Spanish and Japanese. Want a whole PDF read aloud? Use the PDF to Audio tool.",
 sample:"Hello, I am Kokoro, a neural voice running entirely on your device. I read the lead article about the bass guitarist, and not one byte of this text left your browser.",
 extras:'<div class="row"><div><label class="f" for="kokVoice">Voice</label><select id="kokVoice"><option value="af_heart" selected>Heart — US female (default)</option><option value="af_bella">Bella — US female</option><option value="af_sarah">Sarah — US female</option><option value="af_nova">Nova — US female</option><option value="am_michael">Michael — US male</option><option value="am_adam">Adam — US male</option><option value="am_eric">Eric — US male</option><option value="bf_emma">Emma — UK female</option><option value="bf_alice">Alice — UK female</option><option value="bm_george">George — UK male</option><option value="bm_daniel">Daniel — UK male</option><option value="bm_lewis">Lewis — UK male</option><optgroup label="French (native voice)"><option value="ff_siwis">Siwis — French female</option></optgroup><optgroup label="Spanish (native voices)"><option value="ef_dora">Dora — Spanish female</option><option value="em_alex">Alex — Spanish male</option><option value="em_santa">Santa — Spanish male</option></optgroup><optgroup label="Japanese (native voices)"><option value="jf_alpha">Alpha — Japanese female</option><option value="jf_gongitsune">Gongitsune — Japanese female</option><option value="jf_nezumi">Nezumi — Japanese female</option><option value="jf_tebukuro">Tebukuro — Japanese female</option><option value="jm_kumo">Kumo — Japanese male</option></optgroup></select></div><div><label class="f" for="kokLang">Language</label><select id="kokLang"><option value="en" selected>English (US) + homographs</option><option value="fr">French</option><option value="es">Spanish</option><option value="ja">Japanese</option></select></div><div><label class="f" for="kokSpeed">Speed</label><select id="kokSpeed"><option value="0.8">0.8×</option><option value="0.9">0.9×</option><option value="1" selected>1.0×</option><option value="1.1">1.1×</option><option value="1.25">1.25×</option></select></div><div><label class="f" for="kokFormat">Download format</label><select id="kokFormat"><option value="wav" selected>WAV (plays everywhere)</option><option value="mp3">MP3 (smaller, browser encoder)</option></select></div></div><div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:8px"><button type="button" class="act2" id="kokCancel" hidden>Cancel speech</button><span class="msg" id="kokStatus" role="status" aria-live="polite" style="margin:0"></span></div><div class="kok-audio" id="kokAudio"></div>',
 run:function(inp){
  if(!inp||!inp.trim())throw new Error("Type or paste something for Kokoro to read first.");
  if(!loadB5()){
   if(inp.length>2000)throw new Error("The long-text speech module could not load — check your connection and reload, or split the text into parts under 2,000 characters.");
   return runKokoroTts(inp);
  }
  cancelled=false;
  var cancelBtn=document.getElementById("kokCancel");if(cancelBtn)cancelBtn.hidden=false;
  var status=document.getElementById("kokStatus");
  var voice=(document.getElementById("kokVoice")||{}).value||"af_heart";
  var lang=(document.getElementById("kokLang")||{}).value||"en";
  var speed=parseFloat((document.getElementById("kokSpeed")||{}).value||"1")||1;
  var format=(document.getElementById("kokFormat")||{}).value||"wav";
  return window.StackpileB5Bridge.speakLong(inp,{
   voice:voice,lang:lang,speed:speed,
   shouldCancel:function(){return cancelled;},
   onProgress:function(t){if(status)status.textContent=t;if(typeof aiSetMsg==="function")aiSetMsg("toolMsg",t);}
  }).then(function(res){
   return window.StackpileB5Bridge.speechBlob(res.samples,res.rate,format).then(function(out){
    if(cancelBtn)cancelBtn.hidden=true;
    var url=URL.createObjectURL(out.blob);
    var mount=document.getElementById("kokAudio");
    if(mount)mount.innerHTML='<audio controls src="'+url+'" style="width:100%"></audio><div class="actions"><a class="act" style="text-decoration:none" href="'+url+'" download="kokoro-speech.'+out.ext+'">Download '+out.ext.toUpperCase()+'</a></div>';
    if(status)status.textContent="Done — "+res.seconds.toFixed(1)+" seconds of speech in "+res.parts+" part(s).";
    return "Kokoro-82M spoke "+inp.trim().split(/\s+/).length+" word(s) in "+res.seconds.toFixed(1)+" seconds of 24 kHz audio ("+res.parts+" chunk(s), stitched with short pauses) — generated entirely on your device.\n\nModels: Kokoro-82M q8 (about 92 MB) + G2P INT8 (about 24 MB) + voice "+voice+" — downloaded once, cached by your browser. No server, no API key, nothing uploaded.";
   });
  }).catch(function(e){
   if(cancelBtn)cancelBtn.hidden=true;
   if(status)status.textContent=(e&&e.message)||String(e);
   throw e;
  });
 }});
})();
