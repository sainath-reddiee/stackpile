/* Stackpile tool: ai-vision-key (AI Tools). Loaded on demand by assets/js/tool-lazy.js.
   BYOK vision: describe / alt text / vision OCR / chart-to-table / ask about
   image(s), using the user's own API key via assets/js/ai-byok-ui.js.
   Images are loaded BEFORE any key entry and re-encoded on this device by
   AiByokUI.fileToParts before sending, which strips EXIF/photo metadata.
   If the selected curated model has no vision flag the user is warned before
   sending (custom model IDs are allowed, with an honest "cannot verify"). */
"use strict";
(function(){
var DESC="Describe an image, write alt text, read its text (vision OCR), turn a chart or table into a markdown table, or ask a question about it — using your own AI API key, for up to 5 images at a time. Images are re-encoded on your device before sending, which removes photo metadata such as location (EXIF), then go from your browser directly to the provider you choose; Stackpile never sees your key or your images. Pick a model marked as supporting images. Prefer nothing leaves this device? The on-device AI Image Captioning and OCR tools need no key.";
var ALT={id:"ai-caption",label:"on-device image captioning"};
var MAX_IMAGES=5;
var MODES={
 describe:{label:"Describe image",
   prompt:"Describe this image in detail: the main subject, setting, colours, any people or objects, and any visible text. Be factual and do not guess at things you cannot see."},
 alt:{label:"Alt text",
   prompt:function(len){
     var target=len==="short"?"about 10-15 words":len==="long"?"about 60-90 words":"about 25-40 words";
     return "Write alt text for this image for a screen reader, "+target+". "+
       "Convey the content and purpose of the image. Do not start with \"image of\" or \"picture of\", "+
       "and reply with the alt text only, with no quotes or explanation.";
   }},
 ocr:{label:"Read text (vision OCR)",
   prompt:"Transcribe all text visible in this image exactly as written. Preserve the layout: keep line breaks, "+
     "paragraphs, headings, lists and table rows in the same order and grouping as far as plain text allows. "+
     "Do not summarise, correct spelling, or add commentary. If there is no text, reply exactly: No text found."},
 chart:{label:"Read chart / table",
   prompt:"Read the chart or table in this image and reproduce its data as a markdown table. "+
     "Use the axis labels, series names and units shown; include every data point you can read. "+
     "Below the table, add one short line noting anything you could not read clearly. "+
     "Do not invent values that are not visible."},
 ask:{label:"Ask about image",
   prompt:function(question){
     return "Answer this question about the image, using only what is visible in it. "+
       "If the image does not show the answer, say so plainly.\n\nQuestion: "+question;
   }}
};
var images=[];      /* {file,name,url} */
var results=[];     /* {name,ok,text,error} */
var bar=null,noKey=null,running=false,uiPromise=null,lastModeLabel="";

function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");}
function el(id){return document.getElementById(id);}

function loadUi(){
  if(window.AiByokUI)return Promise.resolve(window.AiByokUI);
  if(uiPromise)return uiPromise;
  uiPromise=new Promise(function(resolve,reject){
    var s=document.createElement("script");
    s.src="assets/js/ai-byok-ui.js"+(window.__SPV?"?v="+encodeURIComponent(String(window.__SPV)):"");
    s.onload=function(){if(window.AiByokUI)resolve(window.AiByokUI);else{uiPromise=null;reject(new Error("loaded but AiByokUI missing"));}};
    s.onerror=function(){uiPromise=null;reject(new Error("script blocked"));};
    document.head.appendChild(s);
  });
  return uiPromise;
}

var CSS=
".vi-wrap{box-sizing:border-box;max-width:100%;color:var(--ink,#26190e)}"+
".vi-wrap *{box-sizing:border-box}"+
".vi-card{background:var(--panel,#fffdf7);border:var(--border,2px solid #26190e);border-radius:18px;padding:16px 18px;margin-top:14px;max-width:100%}"+
".vi-card h3{margin:0 0 8px;font-size:1.08rem;font-weight:900}"+
".vi-note{font-size:.9rem;line-height:1.55;color:var(--ink-2,#6b5b48);margin:6px 0}"+
".vi-wrap textarea,.vi-wrap select{width:100%;background:var(--panel,#fffdf7);color:var(--ink,#26190e);border:2px solid var(--ink,#26190e);border-radius:12px;padding:9px 11px;font:inherit;font-size:.95rem;min-height:2.75rem}"+
".vi-wrap textarea{min-height:5rem;resize:vertical}"+
".vi-thumbs{display:flex;flex-wrap:wrap;gap:10px;margin-top:10px}"+
".vi-thumb{background:var(--panel-2,#f6ecda);border:1.5px solid var(--ink,#26190e);border-radius:14px;padding:8px;width:9.5rem;max-width:100%}"+
".vi-thumb img{display:block;width:100%;height:6.5rem;object-fit:cover;border-radius:9px;background:var(--panel,#fffdf7)}"+
".vi-thumb p{margin:6px 0;font-size:.82rem;overflow-wrap:anywhere;line-height:1.4}"+
".vi-warn{background:var(--yellow-soft,#fff6d9);border:var(--border,2px solid #26190e);border-radius:14px;padding:10px 13px;font-size:.9rem;font-weight:600;line-height:1.5;margin:10px 0}"+
".vi-result{border:var(--border,2px solid #26190e);border-radius:14px;padding:12px 14px;margin-top:12px;background:var(--panel,#fffdf7)}"+
".vi-result h4{margin:0 0 8px;font-size:1rem;font-weight:900;overflow-wrap:anywhere}"+
".vi-out{white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.6;font-size:.95rem;margin:0}"+
".vi-radio{display:inline-flex;gap:6px;align-items:center;font-weight:700;margin:0 14px 6px 0;min-height:2.75rem}"+
"@media (max-width:480px){.vi-card{padding:14px}.vi-thumb{width:calc(50% - 5px)}}";

function setStatus(text,cls){
  var s=el("viStatus");if(!s)return;
  s.textContent=text;s.className="msg"+(cls?" "+cls:"");
}
function currentMode(){
  var checked=document.querySelector('input[name="viMode"]:checked');
  return checked?checked.value:"describe";
}
function promptFor(mode){
  if(mode==="alt")return MODES.alt.prompt(el("viAltLen").value);
  if(mode==="ask")return MODES.ask.prompt((el("viQuestion").value||"").trim());
  return MODES[mode].prompt;
}
function syncModeUi(){
  var mode=currentMode();
  el("viAltWrap").hidden=mode!=="alt";
  el("viAskWrap").hidden=mode!=="ask";
}

/* Vision capability of the current selection, from the core registry.
   Returns "vision" | "no-vision" | "custom" | "unknown". */
function visionState(selection){
  if(!selection||!selection.provider||!selection.model)return "unknown";
  if(!window.AiByok||!window.AiByok.provider)return "unknown";
  var entry=window.AiByok.provider(selection.provider);
  if(!entry)return "unknown";
  var found=null;
  (entry.curatedModels||[]).forEach(function(m){if(m.id===selection.model)found=m;});
  if(!found)return "custom";
  return found.vision?"vision":"no-vision";
}
function renderVisionWarning(){
  var host=el("viVisionWarn");if(!host||!bar)return;
  var selection=bar.getSelection();
  var state=visionState(selection);
  if(state==="no-vision"){
    host.hidden=false;
    host.textContent="Warning: "+selection.model+" is not marked as supporting images, so the provider will probably reject the image or ignore it. "+
      "Pick a model marked \"images\" above, or run anyway if you know this model accepts images — nothing is sent until you press Run.";
  }else if(state==="custom"){
    host.hidden=false;
    host.textContent="Custom model ID: Stackpile cannot verify whether "+selection.model+" supports images. "+
      "If the provider rejects it, pick a model marked \"images\" above.";
  }else{
    host.hidden=true;host.textContent="";
  }
}

function renderImages(){
  var host=el("viImages");if(!host)return;
  if(!images.length){
    host.innerHTML='<p class="vi-note">No images loaded yet. Load up to '+MAX_IMAGES+" — each image is a separate request on your key, sent one at a time.</p>";
    return;
  }
  host.innerHTML=images.map(function(img,i){
    return '<div class="vi-thumb"><img src="'+esc(img.url)+'" alt="Preview of '+esc(img.name)+'">'+
      "<p><strong>"+esc(img.name)+"</strong><br>"+Math.max(1,Math.round(img.file.size/1024)).toLocaleString("en-IN")+" KB</p>"+
      '<button type="button" class="act2" data-remove-img="'+i+'">Remove</button></div>';
  }).join("");
  Array.prototype.forEach.call(host.querySelectorAll("[data-remove-img]"),function(btn){
    btn.onclick=function(){
      var removed=images.splice(Number(btn.getAttribute("data-remove-img")),1)[0];
      if(removed&&removed.url)URL.revokeObjectURL(removed.url);
      renderImages();
    };
  });
}
function loadFiles(fileList){
  var files=Array.prototype.slice.call(fileList||[]).filter(function(f){
    return /^image\//.test(f.type||"")||/\.(png|jpe?g|webp|gif|bmp|avif)$/i.test(f.name||"");
  });
  if(!files.length){setStatus("Those files do not look like images. Choose JPG, PNG, WebP or similar.","err");return;}
  if(images.length+files.length>MAX_IMAGES){
    setStatus("That would be more than "+MAX_IMAGES+" images. Remove some first — each image is one request on your key.","err");
    return;
  }
  files.forEach(function(file){
    images.push({file:file,name:file.name||"Image",url:URL.createObjectURL(file)});
  });
  renderImages();
  setStatus(images.length+" image(s) loaded on this device. Nothing has been sent anywhere yet. "+
    "Before sending, each image is re-encoded here, which removes photo metadata such as location (EXIF).","ok");
}

function copyText(text,btn){
  function done(ok){
    if(!btn)return;var old=btn.textContent;
    btn.textContent=ok?"Copied":"Copy failed — select the text manually";
    setTimeout(function(){btn.textContent=old;},1800);
  }
  if(navigator.clipboard&&navigator.clipboard.writeText)
    navigator.clipboard.writeText(text).then(function(){done(true);},function(){done(false);});
  else done(false);
}
function downloadText(text,filename){
  var blob=new Blob([text],{type:"text/plain;charset=utf-8"});
  var url=URL.createObjectURL(blob),a=document.createElement("a");
  a.href=url;a.download=filename;document.body.appendChild(a);a.click();
  document.body.removeChild(a);
  setTimeout(function(){URL.revokeObjectURL(url);},1000);
}
function allResultsText(){
  return results.map(function(r){
    return "## "+r.name+" — "+lastModeLabel+"\n\n"+(r.ok?r.text:"Failed: "+r.error);
  }).join("\n\n");
}
function renderResults(){
  var host=el("viResults");if(!host)return;
  if(!results.length){host.innerHTML="";return;}
  host.innerHTML=results.map(function(r,i){
    return '<div class="vi-result"><h4>'+esc(r.name)+" — "+esc(lastModeLabel)+"</h4>"+
      (r.ok?'<p class="vi-out">'+esc(r.text)+"</p>"
           :'<p class="vi-out">Failed: '+esc(r.error)+"</p>")+
      (r.ok?'<div class="w-row" style="justify-content:flex-start"><button type="button" class="act2" data-copy-result="'+i+'">Copy</button></div>':"")+
      "</div>";
  }).join("")+
  '<div class="w-row" style="justify-content:flex-start">'+
  '<button type="button" class="act" id="viCopyAll">Copy all results</button>'+
  '<button type="button" class="act2" id="viDlAll">Download all (.txt)</button></div>';
  Array.prototype.forEach.call(host.querySelectorAll("[data-copy-result]"),function(btn){
    btn.onclick=function(){copyText(results[Number(btn.getAttribute("data-copy-result"))].text,this);};
  });
  el("viCopyAll").onclick=function(){copyText(allResultsText(),this);};
  el("viDlAll").onclick=function(){downloadText(allResultsText(),"vision-results.txt");};
}

function run(){
  if(running)return;
  if(!images.length){setStatus("Load at least one image first. It stays on this device until you press Run.","err");return;}
  var mode=currentMode();
  if(mode==="ask"&&!(el("viQuestion").value||"").trim()){
    setStatus("Type your question about the image first.","err");el("viQuestion").focus();return;
  }
  if(!bar){setStatus("AI options are still loading. Wait a moment, then press Run again.","err");return;}
  var selection=bar.getSelection();
  if(!selection.provider||!selection.model){
    setStatus("Pick an AI provider and model below first (a custom model ID needs to be typed in full).","err");return;
  }
  renderVisionWarning(); /* warn before sending; running is still allowed */
  var state=visionState(selection);
  var prompt=promptFor(mode);
  lastModeLabel=MODES[mode].label;
  running=true;results=[];renderResults();
  var runBtn=el("viRun"),stopBtn=el("viStop");
  runBtn.disabled=true;stopBtn.hidden=false;stopBtn.disabled=false;
  var queue=images.slice(),index=0,cancelled=false;
  function finish(){
    running=false;runBtn.disabled=false;stopBtn.hidden=true;
    renderResults();
    var ok=results.filter(function(r){return r.ok;}).length;
    setStatus(cancelled?
      "Stopped. "+ok+" of "+queue.length+" image(s) done; the rest were not sent.":
      "Done: "+ok+" of "+queue.length+" image(s) processed."+
      (ok<queue.length?" Failures are shown per image.":""),
      ok===queue.length&&!cancelled?"ok":"err");
  }
  function next(){
    if(index>=queue.length){finish();return;}
    var img=queue[index];
    setStatus("Image "+(index+1)+" of "+queue.length+": "+img.name+
      " — re-encoding on this device (metadata removed), then sending to your provider with your key…"+
      (state==="no-vision"?" Note: the selected model is not marked as supporting images.":""),"");
    window.AiByokUI.fileToParts(img.file).then(function(part){
      return window.AiByokUI.runChat({
        selection:selection,temperature:0,
        messages:[{role:"user",parts:[part,{type:"text",text:prompt}]}],
        statusEl:el("viChatStatus"),stopBtn:stopBtn
      });
    }).then(function(res){
      if(res.ok)results.push({name:img.name,ok:true,text:res.text});
      else{
        results.push({name:img.name,ok:false,
          error:((res.error&&res.error.message)||"The request failed.")+
            (res.partialText?" Partial reply: "+res.partialText:"")});
        if(res.cancelled)cancelled=true;
      }
      index++;renderResults();
      if(cancelled){finish();return;}
      next();
    }).catch(function(err){
      results.push({name:img.name,ok:false,error:(err&&err.message)||"That image could not be prepared."});
      index++;renderResults();next();
    });
  }
  loadUi().then(function(){next();}).catch(function(){
    running=false;runBtn.disabled=false;stopBtn.hidden=true;
    setStatus("The AI module could not load, so nothing was sent. Reload the page and try again.","err");
  });
}

function init(){
  var root=el("byokVision");if(!root)return;
  var modeRadios=Object.keys(MODES).map(function(key){
    return '<label class="vi-radio"><input type="radio" name="viMode" value="'+key+'"'+
      (key==="describe"?" checked":"")+"> "+esc(MODES[key].label)+"</label>";
  }).join("");
  root.innerHTML="<style>"+CSS+"</style>"+
  '<div class="vi-wrap">'+
  '<div id="viBadge"></div>'+
  /* Input first: images + mode are usable before any key entry. */
  '<div class="vi-card"><h3>1. Your image(s)</h3>'+
  '<label class="f" for="viFiles">Load up to '+MAX_IMAGES+" images</label>"+
  '<input type="file" id="viFiles" multiple accept="image/*">'+
  '<p class="vi-note">Before anything is sent, each image is re-encoded in your browser, which removes photo metadata such as location, camera and timestamps (EXIF). '+
  "The re-encoded image then goes directly to the provider you choose. Prefer nothing leaves this device? "+
  'Try <a href="/tool/ai-caption" data-goto-tool="ai-caption">on-device AI Image Captioning</a> or '+
  '<a href="/tool/ocr" data-goto-tool="ocr">on-device OCR</a>, which need no key.</p>'+
  '<div id="viImages"></div></div>'+
  '<div class="vi-card"><h3>2. What should the model do?</h3>'+
  "<div>"+modeRadios+"</div>"+
  '<div id="viAltWrap" hidden><label class="f" for="viAltLen">Alt text length</label>'+
  '<select id="viAltLen"><option value="short">Short (about 10–15 words)</option>'+
  '<option value="medium" selected>Medium (about 25–40 words)</option>'+
  '<option value="long">Long (about 60–90 words)</option></select></div>'+
  '<div id="viAskWrap" hidden><label class="f" for="viQuestion">Your question about the image</label>'+
  '<textarea id="viQuestion" placeholder="e.g. What colour is the car, and what does its number plate say?"></textarea></div>'+
  "</div>"+
  '<div class="vi-card"><h3>3. Provider and run</h3>'+
  '<div id="viBar"></div>'+
  '<p class="vi-warn" id="viVisionWarn" aria-live="polite" hidden></p>'+
  '<div id="viNoKey"></div>'+
  '<div class="w-row" style="justify-content:flex-start">'+
  '<button type="button" class="act" id="viRun">Run</button>'+
  '<button type="button" class="act2" id="viStop" hidden>Stop</button></div>'+
  '<p class="msg" id="viStatus" aria-live="polite"></p>'+
  '<p class="msg" id="viChatStatus" aria-live="polite"></p>'+
  '<div id="viResults"></div></div>'+
  "</div>";
  renderImages();syncModeUi();
  el("viFiles").addEventListener("change",function(){loadFiles(this.files);this.value="";});
  Array.prototype.forEach.call(root.querySelectorAll('input[name="viMode"]'),function(radio){
    radio.addEventListener("change",syncModeUi);
  });
  el("viRun").onclick=run;
  loadUi().then(function(UI){
    el("viBadge").innerHTML=UI.badgeHtml(null,{onDeviceAlternative:ALT});
    bar=UI.mountProviderBar(el("viBar"),{showBadge:false,onDeviceAlternative:ALT,
      onChange:function(sel){if(noKey)noKey.update(sel.provider);renderVisionWarning();}});
    noKey=UI.mountNoKeyCard(el("viNoKey"),{
      provider:bar.getSelection().provider,onDeviceAlternative:ALT});
    return bar.ready.then(function(){
      if(noKey)noKey.update(bar.getSelection().provider);
      renderVisionWarning();
    });
  }).catch(function(){
    el("viBadge").innerHTML='<p class="msg err">The AI module could not load, so this tool cannot run. '+
      "Your images stay loaded above and nothing was sent. Reload the page, or use the "+
      '<a href="/tool/ai-caption" data-goto-tool="ai-caption">on-device image captioning</a> instead.</p>';
  });
}

window.__widgetInit=window.__widgetInit||{};
window.__widgetInit["byok-vision"]=init;
/* Exposed for the stubbed test harness only; not used by the page. */

__lazyFill("ai-vision-key",{id:"ai-vision-key",cat:"AI Tools",name:"Describe Image / Vision OCR — Your API Key",desc:DESC,
 widget:"byok-vision",
 noInput:true,
 extras:'<div id="byokVision"><p class="msg" aria-live="polite">Loading vision tool…</p></div>',
 run:function(){
   return "Load up to 5 images, choose Describe, Alt text, Read text (vision OCR), Read chart / table, or Ask about image, pick a provider and a model that supports images, and press Run.\n\n"+
   "Each image is re-encoded on your device before sending, which removes photo metadata such as location (EXIF). It then goes from your browser directly to the provider you choose, using your own API key — Stackpile never sees your key or your images. "+
   "If the selected model is not marked as supporting images, you are warned before anything is sent.\n\n"+
   "Check OCR and chart values against the original image. Prefer nothing leaves this device? Use on-device AI Image Captioning or OCR, which need no key.";
 }});
})();
