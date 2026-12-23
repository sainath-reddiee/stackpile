/* Stackpile tool: ai-summarize-key (AI Tools). Loaded on demand by assets/js/tool-lazy.js.
   BYOK (bring your own key) long-document summariser. Paste text or load a
   PDF/TXT/Markdown file (text extracted locally with PDF.js) BEFORE any key
   is needed; nothing is sent anywhere until the user presses Summarise, and
   then only from this browser directly to the provider they chose, with
   their own key (assets/js/ai-byok.js via assets/js/ai-byok-ui.js).
   Stackpile never sees the key, the document or the summary. */
"use strict";
(function(){
var DESC="Summarise a long document with your own API key: paste text or load a PDF, text or Markdown file (extracted on your device), pick Quick, Standard, Detailed or Bullets, and very long documents are read in parts and combined. Your content goes from your browser directly to the provider you choose; Stackpile never sees your key or document. Prefer no key? The on-device AI Summarisation tool runs entirely on your device.";
var ALT={id:"ai-summarize",label:"on-device AI Summarisation"};
var CONFIRM_TOKENS=20000, MAX_CHUNKS=24;
var STYLES={
  quick:{label:"Quick",instruction:"Write a quick summary: the gist only, no detail that does not change the meaning."},
  standard:{label:"Standard",instruction:"Write a standard summary covering the main points in order, with the important numbers, names and dates kept exact."},
  detailed:{label:"Detailed",instruction:"Write a detailed summary that preserves structure, arguments, evidence, numbers, names and dates. Do not drop caveats or conditions."},
  bullets:{label:"Bullets",instruction:"Write the summary itself as bullet points, one point per bullet, most important first. Keep numbers, names and dates exact."}
};
var LENGTHS={
  short:{label:"Short",words:"about 80–120 words",maxTokens:700},
  medium:{label:"Medium",words:"about 200–300 words",maxTokens:1400},
  long:{label:"Long",words:"about 450–650 words",maxTokens:2600}
};
var SAMPLE="The city council voted on Tuesday to approve the new data platform budget after a three-hour debate. Supporters said the platform would cut reporting time from days to minutes and save the equivalent of four full-time roles each year. Critics worried about the upfront cost of two million pounds and asked for a phased rollout with a review after six months. The chief data officer said the first phase would migrate the finance and operations dashboards by March, with the remaining departments following by the end of the year. The motion passed with nine votes in favour and three against. A public dashboard showing project spending will be published once the first phase goes live, and the council will review the savings figures again in September before releasing the second half of the budget.";

function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");}
function fmt(n){return Number(n||0).toLocaleString("en-IN");}
function wordsOf(text){var m=String(text||"").trim().match(/\S+/g);return m?m.length:0;}
function estTokens(text){
  if(window.AiByok&&window.AiByok.estimateTokens)return window.AiByok.estimateTokens(text);
  return Math.ceil(String(text||"").length/4);
}

var uiPromise=null;
function loadUi(){
  if(window.AiByokUI)return Promise.resolve(window.AiByokUI);
  if(uiPromise)return uiPromise;
  uiPromise=new Promise(function(resolve,reject){
    var s=document.createElement("script");
    s.src="assets/js/ai-byok-ui.js"+(window.__SPV?"?v="+window.__SPV:"");
    s.onload=function(){
      if(window.AiByokUI)resolve(window.AiByokUI);
      else{uiPromise=null;reject(new Error("AI options loaded but did not start. Reload the page and try again."));}
    };
    s.onerror=function(){uiPromise=null;reject(new Error("Could not load the AI options module. Check your connection and reload — your text stays loaded."));};
    document.head.appendChild(s);
  });
  return uiPromise;
}

/* ---- local document extraction (same PDF.js pattern as the PDF tools) ---- */
function isPdfFile(f){return !!f&&(f.type==="application/pdf"||/\.pdf$/i.test(f.name||""));}
function pageText(items){
  if(window.PDFX&&typeof window.PDFX.pageLines==="function"){
    return window.PDFX.pageLines(items).join("\n");
  }
  var out="";
  (items||[]).forEach(function(it){
    if(!it||typeof it.str!=="string")return;
    out+=it.str+(it.hasEOL?"\n":" ");
  });
  return out.replace(/[ \t]+\n/g,"\n").trim();
}
async function extractPdf(file){
  if(typeof pdfjsLib==="undefined")throw new Error("PDF.js didn't load. Check your connection and reload.");
  if(typeof ensurePdfJsWorker==="function")ensurePdfJsWorker();
  var bytes=new Uint8Array(await file.arrayBuffer());
  var pdf;
  try{pdf=await pdfjsLib.getDocument({data:bytes.slice()}).promise;}
  catch(e){
    if(e&&e.name==="PasswordException")throw new Error("This PDF is password protected. Unlock it first, then load the unlocked copy.");
    throw new Error("This PDF could not be read. It may be damaged — try Repair PDF first.");
  }
  try{
    var pages=[];
    for(var i=1;i<=pdf.numPages;i++){
      var tc=await (await pdf.getPage(i)).getTextContent();
      pages.push("[p."+i+"]\n"+pageText(tc.items));
    }
    return {text:pages.join("\n\n"),pages:pdf.numPages};
  }finally{try{pdf.destroy();}catch(e){}}
}

var CSS=
".bksm{box-sizing:border-box;max-width:100%}"+
".bksm *{box-sizing:border-box}"+
".bksm .bksm-card{background:var(--panel);border:var(--border);border-radius:18px;box-shadow:var(--shadow);padding:16px 18px;margin-top:14px;max-width:100%}"+
".bksm .bksm-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}"+
".bksm .bksm-row>*{min-width:0}"+
".bksm textarea{width:100%;max-width:100%;min-height:180px;resize:vertical}"+
".bksm input[type=file]{max-width:100%}"+
".bksm .bksm-field{flex:1 1 150px}"+
".bksm .bksm-field select{width:100%}"+
".bksm .bksm-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 0}"+
".bksm .bksm-tab[aria-selected=true]{background:var(--yellow-soft)}"+
".bksm .bksm-panel{border:2px solid var(--ink);border-radius:14px;padding:12px 16px;margin-top:10px;background:var(--panel);overflow-wrap:anywhere;line-height:1.6;min-height:80px}"+
".bksm .bksm-note{font-size:.88rem;color:var(--ink-2);margin-top:8px;overflow-wrap:anywhere}"+
".bksm .bksm-stats{margin:0;padding-left:20px}"+
"@media (max-width:480px){.bksm .bksm-card{padding:14px}.bksm .bksm-field{flex:1 1 100%}}";

function init(){
  var root=document.getElementById("byokSummarize");
  if(!root||root.dataset.bksmInit)return;
  root.dataset.bksmInit="1";
  if(!document.getElementById("bksm-style")){
    var st=document.createElement("style");st.id="bksm-style";st.textContent=CSS;
    document.head.appendChild(st);
  }
  root.innerHTML=
  '<div class="bksm">'+
    '<div id="bksm-badge"></div>'+
    '<div class="bksm-card">'+
      '<h3 style="margin:0 0 6px;font-size:1.15rem;font-weight:900">1. Paste or load the document</h3>'+
      '<p class="st-note" style="margin:0 0 10px">Paste text, or load a PDF, TXT or Markdown file — PDF text is extracted on this device. You can load and check the document before adding any API key, and nothing is sent anywhere until you press Summarise.</p>'+
      '<label class="f" for="bksm-file">Load a file (PDF, TXT or Markdown)</label>'+
      '<input type="file" id="bksm-file" accept="application/pdf,.pdf,text/plain,.txt,text/markdown,.md,.markdown">'+
      '<p class="msg" id="bksm-doc-status" aria-live="polite"></p>'+
      '<label class="f" for="bksm-text">Document text</label>'+
      '<textarea id="bksm-text" placeholder="Paste the document here, or load a file above…"></textarea>'+
      '<div class="bksm-row" style="margin-top:8px">'+
        '<button type="button" class="act2" id="bksm-sample">Try a sample</button>'+
        '<button type="button" class="act2" id="bksm-clear">Clear text</button>'+
      '</div>'+
      '<p class="bksm-note" id="bksm-input-stats" aria-live="polite"></p>'+
    '</div>'+
    '<div class="bksm-card">'+
      '<h3 style="margin:0 0 6px;font-size:1.15rem;font-weight:900">2. Style, length, provider</h3>'+
      '<div class="bksm-row">'+
        '<div class="bksm-field"><label class="f" for="bksm-style">Style</label>'+
        '<select id="bksm-style">'+
          '<option value="quick">Quick</option>'+
          '<option value="standard" selected>Standard</option>'+
          '<option value="detailed">Detailed</option>'+
          '<option value="bullets">Bullets</option>'+
        '</select></div>'+
        '<div class="bksm-field"><label class="f" for="bksm-length">Length</label>'+
        '<select id="bksm-length">'+
          '<option value="short">Short</option>'+
          '<option value="medium" selected>Medium</option>'+
          '<option value="long">Long</option>'+
        '</select></div>'+
      '</div>'+
      '<div id="bksm-bar" style="margin-top:12px"><p class="msg" aria-live="polite">Loading AI options…</p></div>'+
      '<div id="bksm-nokey"></div>'+
    '</div>'+
    '<div class="bksm-card">'+
      '<h3 style="margin:0 0 6px;font-size:1.15rem;font-weight:900">3. Summarise</h3>'+
      '<div class="bksm-row">'+
        '<button type="button" class="act" id="bksm-run">Summarise</button>'+
        '<button type="button" class="act2" id="bksm-stop" hidden>Stop</button>'+
        '<button type="button" class="act2" id="bksm-copy" disabled>Copy summary</button>'+
        '<button type="button" class="act2" id="bksm-download" disabled>Download .txt</button>'+
      '</div>'+
      '<p class="bksm-note" id="bksm-estimate" aria-live="polite"></p>'+
      '<p class="msg" id="bksm-status" aria-live="polite"></p>'+
      '<div class="bksm-tabs" role="tablist" aria-label="Summary result">'+
        '<button type="button" class="act2 bksm-tab" role="tab" id="bksm-tab-summary" aria-controls="bksm-panel-summary" aria-selected="true">Summary</button>'+
        '<button type="button" class="act2 bksm-tab" role="tab" id="bksm-tab-points" aria-controls="bksm-panel-points" aria-selected="false">Key points</button>'+
        '<button type="button" class="act2 bksm-tab" role="tab" id="bksm-tab-stats" aria-controls="bksm-panel-stats" aria-selected="false">Original stats</button>'+
      '</div>'+
      '<div class="bksm-panel" role="tabpanel" id="bksm-panel-summary" aria-labelledby="bksm-tab-summary" aria-live="polite"><p class="bksm-note" style="margin:0">Your summary will appear here.</p></div>'+
      '<div class="bksm-panel" role="tabpanel" id="bksm-panel-points" aria-labelledby="bksm-tab-points" hidden><p class="bksm-note" style="margin:0">Key points will appear here after summarising.</p></div>'+
      '<div class="bksm-panel" role="tabpanel" id="bksm-panel-stats" aria-labelledby="bksm-tab-stats" hidden></div>'+
    '</div>'+
  '</div>';

  function el(id){return document.getElementById(id);}
  var busy=false,bar=null,noKey=null,lastSummary="",lastPoints="",lastChunks=0,sourceName="";

  function selection(){return bar?bar.getSelection():{provider:null,model:null};}
  function modelEntry(){
    var sel=selection();
    if(!window.AiByok||!sel.provider)return null;
    var p=window.AiByok.provider(sel.provider);
    if(!p)return null;
    var found=null;
    (p.curatedModels||[]).forEach(function(m){if(m.id===sel.model)found=m;});
    return found;
  }
  function chunkChars(){
    var m=modelEntry();
    if(m&&m.contextK)return Math.max(16000,Math.min(60000,Math.floor(m.contextK*1000*4*0.4)));
    return 32000;
  }
  function planChunks(text){
    var max=chunkChars();
    if(text.length<=max)return [text];
    if(window.AiByok&&window.AiByok.chunkText){
      return window.AiByok.chunkText(text,{maxChars:max,overlap:600});
    }
    var out=[];
    for(var i=0;i<text.length;i+=max)out.push(text.slice(i,i+max));
    return out;
  }

  function inputStats(){
    var text=el("bksm-text").value,words=wordsOf(text);
    var mins=words/200;
    return {text:text,words:words,chars:text.length,tokens:estTokens(text),
      reading:words?(mins<1?"under a minute":"about "+Math.round(mins)+" minute"+(Math.round(mins)===1?"":"s")):"—"};
  }
  function updateStats(){
    var s=inputStats();
    el("bksm-input-stats").textContent=s.words
      ?fmt(s.words)+" words · "+fmt(s.chars)+" characters · roughly "+fmt(s.tokens)+" tokens · reading time "+s.reading+
       (sourceName?" · loaded from "+sourceName:"")
      :"No text yet. Paste something, load a file, or try the sample — no key is needed for this step.";
    var chunks=s.text.trim()?planChunks(s.text.trim()).length:0;
    el("bksm-estimate").textContent=!s.words?""
      :chunks<=1
        ?"This fits one send (roughly "+fmt(s.tokens)+" tokens). You will be asked to confirm before any send over "+fmt(CONFIRM_TOKENS)+" tokens."
        :"Long document: it will be read in "+chunks+" parts (chunk 1 of "+chunks+", and so on), each part summarised, then combined — "+(chunks+1)+" provider calls on your key. Sends over "+fmt(CONFIRM_TOKENS)+" tokens ask for confirmation first.";
    renderStatsTab();
  }
  function renderStatsTab(){
    var s=inputStats(),sumWords=wordsOf(lastSummary)+wordsOf(lastPoints);
    var compression=s.words&&sumWords?Math.round((1-sumWords/s.words)*100):null;
    el("bksm-panel-stats").innerHTML='<ul class="bksm-stats">'+
      "<li>Original: "+fmt(s.words)+" words, "+fmt(s.chars)+" characters"+(sourceName?" (from "+esc(sourceName)+")":"")+"</li>"+
      "<li>Reading time: "+esc(s.reading)+" (at about 200 words a minute)</li>"+
      "<li>Rough token size: "+fmt(s.tokens)+" tokens</li>"+
      (sumWords?"<li>Summary + key points: "+fmt(sumWords)+" words</li>":"")+
      (compression!==null?"<li>Compression: about "+compression+"% shorter than the original</li>":"")+
      (lastChunks>1?"<li>Read in "+lastChunks+" parts, then combined (map-reduce)</li>":"")+
      "</ul>";
  }

  el("bksm-text").addEventListener("input",function(){sourceName="";updateStats();});
  el("bksm-sample").addEventListener("click",function(){
    el("bksm-text").value=SAMPLE;sourceName="the sample text";
    el("bksm-doc-status").textContent="Sample loaded. Nothing has been sent anywhere.";
    el("bksm-doc-status").className="msg ok";updateStats();
  });
  el("bksm-clear").addEventListener("click",function(){
    el("bksm-text").value="";sourceName="";updateStats();
  });
  el("bksm-file").addEventListener("change",async function(){
    var f=this.files&&this.files[0];
    this.value="";
    if(!f)return;
    var status=el("bksm-doc-status");
    status.textContent="Extracting text on this device…";status.className="msg";
    try{
      var text,pages=null;
      if(isPdfFile(f)){var r=await extractPdf(f);text=r.text;pages=r.pages;}
      else if(/\.(txt|md|markdown)$/i.test(f.name||"")||/^text\//.test(f.type||""))text=await f.text();
      else throw new Error("“"+f.name+"” is not a PDF, TXT or Markdown file.");
      if(!String(text||"").trim()){
        throw new Error("No readable text was found in “"+f.name+"”"+(pages?" — it may be a scanned PDF with no text layer. Run OCR first.":"."));
      }
      el("bksm-text").value=text;
      sourceName=f.name;
      status.textContent="Loaded "+f.name+(pages?" ("+pages+" pages)":"")+" locally. Nothing has been sent anywhere — check the text below, then press Summarise when ready.";
      status.className="msg ok";
      updateStats();
    }catch(e){
      status.textContent=e.message||String(e);status.className="msg err";
    }
  });

  /* tabs */
  var TABS=["summary","points","stats"];
  function showTab(name){
    TABS.forEach(function(t){
      el("bksm-tab-"+t).setAttribute("aria-selected",t===name?"true":"false");
      el("bksm-panel-"+t).hidden=t!==name;
    });
  }
  TABS.forEach(function(t){
    el("bksm-tab-"+t).addEventListener("click",function(){showTab(t);});
  });

  /* provider bar / no-key card (document above never gated) */
  loadUi().then(function(UI){
    return UI.loadCore().then(function(){
      el("bksm-badge").innerHTML=UI.badgeHtml(null,{onDeviceAlternative:ALT});
      bar=UI.mountProviderBar(el("bksm-bar"),{showBadge:false,
        onDeviceAlternative:ALT,
        onChange:function(sel){if(noKey)noKey.update(sel.provider);updateStats();}
      });
      noKey=UI.mountNoKeyCard(el("bksm-nokey"),{
        provider:bar.getSelection().provider,onDeviceAlternative:ALT
      });
      updateStats();
    });
  }).catch(function(e){
    el("bksm-bar").innerHTML='<p class="msg err" aria-live="polite">'+esc(e.message||"AI options could not load.")+"</p>";
  });

  var SYSTEM=
    "You summarise documents faithfully. Use only the document given to you. "+
    "Keep numbers, names, dates and conditions exact; never invent detail; "+
    "if part of the document is unclear or contradictory, say so briefly instead of smoothing it over.";
  function finalPrompt(styleKey,lengthKey,body,isNotes){
    return STYLES[styleKey].instruction+" Target length for the summary: "+LENGTHS[lengthKey].words+".\n\n"+
      "Reply in exactly this shape:\n## Summary\n<the summary>\n## Key points\n- <3 to 7 short bullet points>\n\n"+
      (isNotes?"Below are part-summaries of one long document, in order. Combine them into one summary of the whole document; do not mention parts or chunks.\n\n":"Document:\n")+body;
  }
  function splitResult(text){
    var m=String(text||"").match(/^##\s*Key points\s*$/im);
    if(!m)return {summary:String(text||"").replace(/^##\s*Summary\s*$/im,"").trim(),points:""};
    return {
      summary:String(text).slice(0,m.index).replace(/^##\s*Summary\s*$/im,"").trim(),
      points:String(text).slice(m.index+m[0].length).trim()
    };
  }
  function renderResult(){
    var UI=window.AiByokUI;
    var md=UI&&UI.renderMarkdownLite?UI.renderMarkdownLite:function(t){return "<p>"+esc(t)+"</p>";};
    el("bksm-panel-summary").innerHTML=lastSummary?md(lastSummary)
      :'<p class="bksm-note" style="margin:0">Your summary will appear here.</p>';
    el("bksm-panel-points").innerHTML=lastPoints?md(lastPoints)
      :'<p class="bksm-note" style="margin:0">No separate key points were returned — see the Summary tab.</p>';
    el("bksm-copy").disabled=!(lastSummary||lastPoints);
    el("bksm-download").disabled=!(lastSummary||lastPoints);
    renderStatsTab();
  }
  function plainResult(){
    return "Summary\n"+lastSummary+(lastPoints?"\n\nKey points\n"+lastPoints:"")+"\n";
  }
  el("bksm-copy").addEventListener("click",function(){
    var btn=this;
    function done(ok){btn.textContent=ok?"Copied":"Copy failed — select the text";setTimeout(function(){btn.textContent="Copy summary";},1800);}
    if(navigator.clipboard&&navigator.clipboard.writeText){
      navigator.clipboard.writeText(plainResult()).then(function(){done(true);},function(){done(false);});
    }else done(false);
  });
  el("bksm-download").addEventListener("click",function(){
    var blob=new Blob([plainResult()],{type:"text/plain;charset=utf-8"});
    var url=URL.createObjectURL(blob),a=document.createElement("a");
    a.href=url;a.download="summary.txt";
    document.body.appendChild(a);a.click();document.body.removeChild(a);
    setTimeout(function(){URL.revokeObjectURL(url);},1000);
  });

  async function run(){
    if(busy)return;
    var status=el("bksm-status"),text=el("bksm-text").value.trim();
    function fail(msg){status.textContent=msg;status.className="msg err";}
    if(wordsOf(text)<40){fail("Add a longer document first — at least a few paragraphs (about 40 words) summarise well. Loading it needs no API key.");el("bksm-text").focus();return;}
    var UI=window.AiByokUI,sel=selection();
    if(!UI||!sel.provider){fail("AI options are still loading, or could not load. Wait a moment or reload — your text stays loaded.");return;}
    var chunks=planChunks(text);
    if(chunks.length>MAX_CHUNKS){
      fail("This document is very long ("+fmt(wordsOf(text))+" words, about "+chunks.length+" parts). Split it into sections and summarise each, or pick a model with a larger context. Nothing was sent.");
      return;
    }
    var styleKey=el("bksm-style").value,lengthKey=el("bksm-length").value;
    busy=true;
    el("bksm-run").disabled=true;
    var stopBtn=el("bksm-stop");stopBtn.hidden=false;stopBtn.disabled=false;
    lastSummary="";lastPoints="";lastChunks=chunks.length;
    showTab("summary");
    try{
      var body=text,isNotes=false;
      if(chunks.length>1){
        var notes=[];
        for(var i=0;i<chunks.length;i++){
          status.textContent="Reading chunk "+(i+1)+" of "+chunks.length+"… (each chunk is one provider call on your key)";
          status.className="msg";
          el("bksm-panel-summary").innerHTML='<p class="bksm-note" style="margin:0">Summarising chunk '+(i+1)+" of "+chunks.length+"…</p>";
          var part=await UI.runChat({selection:sel,system:SYSTEM,stopBtn:stopBtn,
            confirmThresholdTokens:CONFIRM_TOKENS,statusEl:status,maxTokens:1200,
            messages:[{role:"user",parts:[{type:"text",
              text:"This is chunk "+(i+1)+" of "+chunks.length+" of a long document. "+
              "Write a faithful part-summary of this chunk only, preserving numbers, names, dates, decisions and caveats. "+
              "Do not add an introduction or mention chunking.\n\n"+chunks[i]}]}]});
          if(!part.ok){
            el("bksm-panel-summary").innerHTML='<p class="bksm-note" style="margin:0">Stopped after '+notes.length+" of "+chunks.length+" chunks. Press Summarise to start again.</p>";
            return;
          }
          notes.push(part.text);
        }
        body=notes.join("\n\n---\n\n");isNotes=true;
        status.textContent="All "+chunks.length+" chunks read. Combining into the final summary…";
        status.className="msg";
      }
      var streamed="";
      var res=await UI.runChat({selection:sel,system:SYSTEM,stopBtn:stopBtn,
        confirmThresholdTokens:CONFIRM_TOKENS,statusEl:status,
        outputEl:el("bksm-panel-summary"),filename:"summary.txt",
        maxTokens:LENGTHS[lengthKey].maxTokens,
        onToken:function(t){streamed=t;},
        messages:[{role:"user",parts:[{type:"text",text:finalPrompt(styleKey,lengthKey,body,isNotes)}]}]});
      var finalText=res.ok?res.text:(res.partialText||streamed);
      if(finalText){
        var split=splitResult(finalText);
        lastSummary=split.summary;lastPoints=split.points;
        renderResult();
      }
      if(res.ok){
        if(chunks.length>1)status.textContent="Read in "+chunks.length+" chunks, then combined. "+status.textContent;
      }
    }catch(e){
      fail((e&&e.message)||"Something went wrong. Your text stays on this page.");
    }finally{
      busy=false;
      el("bksm-run").disabled=false;
      stopBtn.hidden=true;
      updateStats();
    }
  }
  el("bksm-run").addEventListener("click",run);
  updateStats();
}

window.__widgetInit=window.__widgetInit||{};
window.__widgetInit["byok-summarize"]=init;

__lazyFill("ai-summarize-key",{id:"ai-summarize-key",cat:"AI Tools",name:"Summarise Long Document — Your API Key",desc:DESC,
 widget:"byok-summarize",
 noInput:true,
 extras:'<div id="byokSummarize"><p class="msg" aria-live="polite">Loading Summarise Long Document…</p></div>',
 run:function(){
   return "Summarise a long document using your own API key.\n\n"+
   "1. Paste text or load a PDF, TXT or Markdown file — PDF text is extracted on this device, before any key is needed.\n"+
   "2. Pick a style (Quick, Standard, Detailed or Bullets), a length, and a provider/model. Add your key in AI Settings if you have not already (session-only by default).\n"+
   "3. Press Summarise. Very long documents are read chunk by chunk with progress, then combined into one summary with key points and original stats (words, reading time, compression).\n\n"+
   "Sends over roughly 20,000 tokens ask for confirmation first. Your content goes directly from your browser to the provider you choose; "+
   "Stackpile never sees your key or document. Prefer no key? The on-device AI Summarisation tool runs entirely on your device.";
 }});
})();
