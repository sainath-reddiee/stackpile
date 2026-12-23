/* Stackpile tool: ai-chatpdf-key (AI Tools). Loaded on demand by assets/js/tool-lazy.js.
   BYOK (bring your own key) chat with PDF/text documents. The document is
   loaded and its text extracted locally (PDF.js) BEFORE any key is needed;
   nothing is sent anywhere until the user asks a question, and then only
   from this browser directly to the provider they chose, with their own key
   (assets/js/ai-byok.js via the shared UI in assets/js/ai-byok-ui.js).
   Stackpile never sees the key, the document or the answers. */
"use strict";
(function(){
var DESC="Chat with up to 10 PDFs (or text/Markdown files) using your own API key: the text is extracted on your device first, then your question and the relevant pages go from your browser directly to the provider you choose, with page citations [p.N]. Stackpile never sees your key or document. Prefer no key? The on-device Chat with PDF tool runs entirely on your device.";
var ALT={id:"ai-chatpdf",label:"on-device Chat with PDF"};
var MAX_DOCS=10, CONFIRM_TOKENS=20000, MAX_MAP_CHUNKS=12;

function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");}
function fmt(n){return Number(n||0).toLocaleString("en-IN");}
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
    s.onerror=function(){uiPromise=null;reject(new Error("Could not load the AI options module. Check your connection and reload — your document stays loaded."));};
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
    if(e&&e.name==="PasswordException")throw new Error("“"+file.name+"” is password protected. Unlock it first, then add the unlocked copy.");
    throw new Error("“"+file.name+"” could not be read as a PDF. It may be damaged — try Repair PDF first.");
  }
  try{
    var pages=[];
    for(var i=1;i<=pdf.numPages;i++){
      var tc=await (await pdf.getPage(i)).getTextContent();
      pages.push(pageText(tc.items));
    }
    return pages;
  }finally{try{pdf.destroy();}catch(e){}}
}
async function extractTextFile(file){
  var text=await file.text();
  /* Split long text into section-sized "pages" so citations still point
     somewhere useful; the stats call these sections, not PDF pages. */
  var paras=String(text||"").replace(/\r\n?/g,"\n").split(/\n{2,}/),pages=[],cur="";
  paras.forEach(function(p){
    if(cur&&cur.length+p.length>4000){pages.push(cur);cur="";}
    cur=cur?cur+"\n\n"+p:p;
    while(cur.length>8000){pages.push(cur.slice(0,8000));cur=cur.slice(8000);}
  });
  if(cur.trim()||!pages.length)pages.push(cur);
  return pages;
}

var CSS=
".bkcp{box-sizing:border-box;max-width:100%}"+
".bkcp *{box-sizing:border-box}"+
".bkcp .bkcp-card{background:var(--panel);border:var(--border);border-radius:18px;box-shadow:var(--shadow);padding:16px 18px;margin-top:14px;max-width:100%}"+
".bkcp .bkcp-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}"+
".bkcp .bkcp-row>*{min-width:0}"+
".bkcp input[type=file]{max-width:100%}"+
".bkcp .bkcp-q{flex:1 1 220px}"+
".bkcp .bkcp-q input{width:100%}"+
".bkcp .bkcp-suggest{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}"+
".bkcp .bkcp-doc{border:2px solid var(--ink);border-radius:12px;padding:8px 12px;margin-top:8px;background:var(--panel-2);overflow-wrap:anywhere}"+
".bkcp .bkcp-bubble{border:2px solid var(--ink);border-radius:14px;padding:10px 14px;margin-top:10px;overflow-wrap:anywhere;line-height:1.55}"+
".bkcp .bkcp-bubble.bkcp-user{background:var(--yellow-soft)}"+
".bkcp .bkcp-bubble.bkcp-ai{background:var(--panel)}"+
".bkcp .bkcp-who{font-weight:900;font-size:.82rem;margin:0 0 4px}"+
".bkcp .bkcp-note{font-size:.88rem;color:var(--ink-2);margin-top:8px;overflow-wrap:anywhere}"+
"@media (max-width:480px){.bkcp .bkcp-card{padding:14px}.bkcp .bkcp-q{flex:1 1 100%}}";

function init(){
  var root=document.getElementById("byokChatPdf");
  if(!root||root.dataset.bkcpInit)return;
  root.dataset.bkcpInit="1";
  if(!document.getElementById("bkcp-style")){
    var st=document.createElement("style");st.id="bkcp-style";st.textContent=CSS;
    document.head.appendChild(st);
  }
  root.innerHTML=
  '<div class="bkcp">'+
    '<div id="bkcp-badge"></div>'+
    '<div class="bkcp-card">'+
      '<h3 style="margin:0 0 6px;font-size:1.15rem;font-weight:900">1. Add your document</h3>'+
      '<p class="st-note" style="margin:0 0 10px">PDF, TXT or Markdown, up to '+MAX_DOCS+' files. The text is extracted on this device — you can load and inspect the document before adding any API key, and nothing is sent anywhere until you ask a question.</p>'+
      '<label class="f" for="bkcp-file">Document files</label>'+
      '<input type="file" id="bkcp-file" multiple accept="application/pdf,.pdf,text/plain,.txt,text/markdown,.md,.markdown">'+
      '<p class="msg" id="bkcp-doc-status" aria-live="polite"></p>'+
      '<div id="bkcp-docs"></div>'+
      '<div class="bkcp-row" style="margin-top:10px"><button type="button" class="act2" id="bkcp-clear-docs" hidden>Remove all documents</button></div>'+
    '</div>'+
    '<div class="bkcp-card">'+
      '<h3 style="margin:0 0 6px;font-size:1.15rem;font-weight:900">2. Choose provider and model</h3>'+
      '<div id="bkcp-bar"><p class="msg" aria-live="polite">Loading AI options…</p></div>'+
      '<div id="bkcp-nokey"></div>'+
      '<label class="check" for="bkcp-pdf-direct"><input type="checkbox" id="bkcp-pdf-direct" disabled> Send the PDF file itself instead of extracted text (only when the chosen model accepts PDFs)</label>'+
      '<p class="bkcp-note" id="bkcp-pdf-note">Default: extracted text with [p.N] page markers is sent. Sending the PDF itself can help with tables and layout, but the whole file goes to the provider and token use is not estimated here.</p>'+
    '</div>'+
    '<div class="bkcp-card">'+
      '<h3 style="margin:0 0 6px;font-size:1.15rem;font-weight:900">3. Ask about the document</h3>'+
      '<div class="bkcp-suggest" id="bkcp-suggest" aria-label="Suggested questions"></div>'+
      '<label class="f" for="bkcp-question">Your question</label>'+
      '<div class="bkcp-row"><div class="bkcp-q"><input type="text" id="bkcp-question" autocomplete="off" placeholder="e.g. What are the key numbers, and on which pages?"></div>'+
      '<button type="button" class="act" id="bkcp-ask">Ask</button>'+
      '<button type="button" class="act2" id="bkcp-stop" hidden>Stop</button>'+
      '<button type="button" class="act2" id="bkcp-clear-chat">Clear chat</button></div>'+
      '<p class="bkcp-note" id="bkcp-estimate" aria-live="polite"></p>'+
      '<p class="msg" id="bkcp-status" aria-live="polite"></p>'+
      '<div id="bkcp-chat" aria-live="polite" aria-label="Chat history"></div>'+
    '</div>'+
  '</div>';

  function el(id){return document.getElementById(id);}
  var docs=[],history=[],busy=false,bar=null,noKey=null;
  /* docs: {name,isPdf,file,pages:[text],startPage} — page numbers are made
     unique across documents (startPage offset) so [p.N] citations are
     unambiguous; the mapping is shown in the stats and sent to the model. */

  var SUGGESTED=[
    "What is this document about?",
    "Summarise the main points.",
    "What are the key numbers and dates?",
    "What decisions or actions does it ask for?"
  ];
  el("bkcp-suggest").innerHTML=SUGGESTED.map(function(q){
    return '<button type="button" class="act2" data-q="'+esc(q)+'">'+esc(q)+"</button>";
  }).join("");
  Array.prototype.forEach.call(el("bkcp-suggest").querySelectorAll("[data-q]"),function(b){
    b.addEventListener("click",function(){el("bkcp-question").value=b.getAttribute("data-q");updateEstimate();el("bkcp-question").focus();});
  });

  function setDocStatus(text,ok){
    var s=el("bkcp-doc-status");s.textContent=text;s.className="msg "+(ok?"ok":"err");
  }
  function totals(){
    var pages=0,chars=0;
    docs.forEach(function(d){pages+=d.pages.length;d.pages.forEach(function(p){chars+=p.length;});});
    return {pages:pages,chars:chars,tokens:Math.ceil(chars/4)};
  }
  function renumber(){
    var next=1;
    docs.forEach(function(d){d.startPage=next;next+=d.pages.length;});
  }
  function renderDocs(){
    renumber();
    var t=totals(),box=el("bkcp-docs");
    el("bkcp-clear-docs").hidden=!docs.length;
    if(!docs.length){box.innerHTML="";updateEstimate();return;}
    var h='<p class="bkcp-note" style="margin-top:10px"><strong>'+docs.length+" document"+(docs.length===1?"":"s")+" · "+
      fmt(t.pages)+" pages/sections · "+fmt(t.chars)+" characters · roughly "+fmt(t.tokens)+" tokens</strong> (rough estimate). "+
      "Page numbers below are the [p.N] citation numbers.</p>";
    docs.forEach(function(d,i){
      var chars=d.pages.reduce(function(a,p){return a+p.length;},0);
      var empty=d.pages.filter(function(p){return !p.trim();}).length;
      h+='<div class="bkcp-doc"><strong>'+esc(d.name)+"</strong> — "+
        (d.isPdf?d.pages.length+" pages":"text, "+d.pages.length+" section"+(d.pages.length===1?"":"s"))+
        " · [p."+d.startPage+"]–[p."+(d.startPage+d.pages.length-1)+"] · "+fmt(chars)+" characters"+
        (empty?' · <strong>'+empty+" page"+(empty===1?"":"s")+" with no text layer</strong> (scanned image? run OCR first)":"")+
        ' <button type="button" class="act2" data-remove="'+i+'">Remove</button></div>';
    });
    box.innerHTML=h;
    Array.prototype.forEach.call(box.querySelectorAll("[data-remove]"),function(b){
      b.addEventListener("click",function(){
        docs.splice(Number(b.getAttribute("data-remove")),1);
        setDocStatus(docs.length?"Document removed. The rest stay loaded.":"All documents removed.",true);
        renderDocs();updatePdfToggle();
      });
    });
    updateEstimate();
  }

  el("bkcp-file").addEventListener("change",async function(){
    var files=Array.prototype.slice.call(this.files||[]);
    this.value="";
    if(!files.length)return;
    var room=MAX_DOCS-docs.length;
    if(room<=0){setDocStatus("You already have "+MAX_DOCS+" documents loaded. Remove one before adding another.",false);return;}
    var skipped=files.length>room?files.length-room:0;
    files=files.slice(0,room);
    setDocStatus("Extracting text on this device…",true);
    var added=0,errors=[];
    for(var i=0;i<files.length;i++){
      var f=files[i];
      try{
        var pdf=isPdfFile(f);
        if(!pdf&&!/\.(txt|md|markdown)$/i.test(f.name||"")&&!/^text\//.test(f.type||"")){
          throw new Error("“"+f.name+"” is not a PDF, TXT or Markdown file.");
        }
        var pages=pdf?await extractPdf(f):await extractTextFile(f);
        if(!pages.some(function(p){return p.trim();})){
          throw new Error("No readable text was found in “"+f.name+"”"+(pdf?" — it may be a scanned PDF with no text layer. Run OCR first, or tick “Send the PDF file itself” with a model that accepts PDFs.":"."));
        }
        docs.push({name:f.name,isPdf:pdf,file:f,pages:pages,startPage:1});
        added++;
      }catch(e){errors.push(e.message||String(e));}
    }
    renderDocs();updatePdfToggle();
    var msg=[];
    if(added)msg.push(added+" document"+(added===1?"":"s")+" loaded locally. Nothing has been sent anywhere.");
    if(skipped)msg.push(skipped+" file"+(skipped===1?" was":"s were")+" skipped — the limit is "+MAX_DOCS+" documents.");
    if(errors.length)msg.push(errors.join(" "));
    setDocStatus(msg.join(" "),added>0&&!errors.length);
  });
  el("bkcp-clear-docs").addEventListener("click",function(){
    docs=[];renderDocs();updatePdfToggle();
    setDocStatus("All documents removed from this page.",true);
  });

  /* ---- provider bar / no-key card (document above never gated) ---- */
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
  function updatePdfToggle(){
    var box=el("bkcp-pdf-direct"),note=el("bkcp-pdf-note"),m=modelEntry();
    var hasPdf=docs.some(function(d){return d.isPdf;});
    var supported=!!(m&&m.pdf);
    box.disabled=!(hasPdf&&supported);
    if(box.disabled)box.checked=false;
    note.textContent=!hasPdf
      ?"Default: extracted text with [p.N] page markers is sent. Load a PDF to enable sending the PDF file itself."
      :supported
        ?"Default: extracted text with [p.N] page markers is sent. Ticking the box sends the whole PDF file to the provider instead, which can help with tables and layout; token use for the file is not estimated here."
        :"The chosen model does not accept PDF files directly (or its capability is unknown), so extracted text with [p.N] page markers will be sent.";
    updateEstimate();
  }
  loadUi().then(function(UI){
    return UI.loadCore().then(function(){
      el("bkcp-badge").innerHTML=UI.badgeHtml(null,{onDeviceAlternative:ALT});
      bar=UI.mountProviderBar(el("bkcp-bar"),{showBadge:false,
        onDeviceAlternative:ALT,
        onChange:function(sel){if(noKey)noKey.update(sel.provider);updatePdfToggle();}
      });
      noKey=UI.mountNoKeyCard(el("bkcp-nokey"),{
        provider:bar.getSelection().provider,onDeviceAlternative:ALT
      });
      updatePdfToggle();
    });
  }).catch(function(e){
    el("bkcp-bar").innerHTML='<p class="msg err" aria-live="polite">'+esc(e.message||"AI options could not load.")+"</p>";
  });

  /* ---- context building: whole doc, retrieval, or map-reduce ---- */
  function budgetChars(){
    var m=modelEntry();
    if(m&&m.contextK)return Math.max(24000,Math.min(120000,Math.floor(m.contextK*1000*4*0.5)));
    return 60000;
  }
  function allPages(){
    var out=[];
    docs.forEach(function(d){
      d.pages.forEach(function(text,i){out.push({page:d.startPage+i,text:text});});
    });
    return out;
  }
  function docMap(){
    return docs.map(function(d){
      return "[p."+d.startPage+"]–[p."+(d.startPage+d.pages.length-1)+"]: "+d.name;
    }).join("; ");
  }
  function chunkDoc(maxChars){
    if(window.AiByok&&window.AiByok.chunkPages)return window.AiByok.chunkPages(allPages(),{maxChars:maxChars,overlap:400});
    /* Fallback if the core failed to load: runChat will surface that error. */
    return allPages().map(function(p){return "[p."+p.page+"]\n"+p.text;});
  }
  function keywords(q){
    var stop={what:1,which:1,where:1,when:1,does:1,this:1,that:1,with:1,from:1,about:1,document:1,please:1,tell:1,give:1,list:1,main:1};
    var seen={},out=[];
    /* Unicode letters/numbers, not just a-z: Hindi, Telugu, accented
       French/Spanish and CJK questions must produce keywords too.
       Combining marks (\p{M}) stay attached to their base letter. */
    String(q||"").toLowerCase().replace(/[^\p{L}\p{M}\p{N} ]+/gu," ").split(/\s+/).forEach(function(w){
      if([...w].length>2&&!stop[w]&&!seen[w]){seen[w]=1;out.push(w);}
    });
    return out;
  }
  function scoreChunk(chunk,words){
    var low=chunk.toLowerCase(),score=0;
    words.forEach(function(w){
      var idx=0,count=0;
      while(count<20&&(idx=low.indexOf(w,idx))!==-1){count++;idx+=w.length;}
      score+=count;
    });
    return score;
  }
  function pagesIn(chunk){
    var seen={},out=[],m,re=/\[p\.(\d+)\]/g;
    while((m=re.exec(chunk))){if(!seen[m[1]]){seen[m[1]]=1;out.push(Number(m[1]));}}
    return out;
  }
  function isBroad(q){
    return /\b(summar|overview|whole|entire|main points|key points|about this|what is this)\b/i.test(q);
  }
  /* Returns {context, disclosure} or {mapChunks, disclosure} for broad
     questions over a document too large for one send. */
  function buildContext(question){
    var budget=budgetChars(),t=totals();
    if(t.chars<=budget){
      return {context:chunkDoc(Math.max(budget,12000)).join("\n\n"),
        disclosure:"Sending the whole document ("+fmt(t.pages)+" pages/sections, roughly "+fmt(t.tokens)+" tokens)."};
    }
    var chunks=chunkDoc(12000),words=keywords(question);
    if(isBroad(question)){
      var picked=chunks;
      if(chunks.length>MAX_MAP_CHUNKS){
        picked=[];
        for(var i=0;i<MAX_MAP_CHUNKS;i++)picked.push(chunks[Math.floor(i*chunks.length/MAX_MAP_CHUNKS)]);
      }
      return {mapChunks:picked,
        disclosure:"This document is too large for one send, so it will be read in "+picked.length+
          " part"+(picked.length===1?"":"s")+" (map-reduce)"+
          (chunks.length>picked.length?", sampled evenly across the document":"")+
          ", then combined into one answer. Each part is a separate provider call on your key."};
    }
    var scored=chunks.map(function(c,i){return {c:c,i:i,s:scoreChunk(c,words)};})
      .sort(function(a,b){return b.s-a.s||a.i-b.i;});
    var chosen=[],used=0;
    scored.forEach(function(x){
      if(used+x.c.length<=budget&&(x.s>0||chosen.length<2)){chosen.push(x);used+=x.c.length;}
    });
    if(!chosen.length)chosen=[scored[0]];
    chosen.sort(function(a,b){return a.i-b.i;});
    var pages=[];
    chosen.forEach(function(x){pagesIn(x.c).forEach(function(p){if(pages.indexOf(p)===-1)pages.push(p);});});
    pages.sort(function(a,b){return a-b;});
    return {context:chosen.map(function(x){return x.c;}).join("\n\n"),
      disclosure:"Document too large to send whole, so the most relevant parts were picked on this device by keyword match. "+
        "Sending pages "+pages.map(function(p){return "[p."+p+"]";}).join(", ")+
        " ("+chosen.length+" of "+chunks.length+" parts, roughly "+fmt(estTokens(chosen.map(function(x){return x.c;}).join("")))+" tokens). "+
        "Answers can only use those pages — ask a narrower question or name a topic to change which pages are sent."};
  }

  function updateEstimate(){
    var e=el("bkcp-estimate");
    if(!docs.length){e.textContent="Load a document above to see its size. No key is needed for that step.";return;}
    var t=totals(),direct=el("bkcp-pdf-direct").checked;
    e.textContent="Document: roughly "+fmt(t.tokens)+" tokens of extracted text. "+
      (direct?"The PDF file itself will be sent; its token use is set by the provider and is not estimated here."
        :t.chars<=budgetChars()?"The whole document fits one send; you will be asked to confirm before any send over "+fmt(CONFIRM_TOKENS)+" tokens."
        :"Too large for one send — relevant pages will be picked on this device (or read in parts for summary questions), and you will be told which pages are sent. Sends over "+fmt(CONFIRM_TOKENS)+" tokens ask for confirmation first.");
  }

  var SYSTEM=
    "You answer questions about the document the user provides. Rules: "+
    "use only the document content given to you; cite the page for every factual claim using the [p.N] markers in the text, like [p.3]; "+
    "if the answer is not in the provided document content, say plainly that it is not in the document (or not in the pages provided) instead of guessing; "+
    "never invent numbers, names or quotes; keep answers clear and as short as the question allows.";

  function addBubble(who,text){
    var d=document.createElement("div");
    d.className="bkcp-bubble "+(who==="You"?"bkcp-user":"bkcp-ai");
    d.innerHTML='<p class="bkcp-who">'+esc(who)+'</p><div data-body></div>';
    d.querySelector("[data-body]").textContent=text||"";
    el("bkcp-chat").appendChild(d);
    return d.querySelector("[data-body]");
  }
  el("bkcp-clear-chat").addEventListener("click",function(){
    if(busy)return;
    history=[];el("bkcp-chat").innerHTML="";
    el("bkcp-status").textContent="Chat cleared. The document stays loaded.";
    el("bkcp-status").className="msg ok";
  });

  async function ask(){
    if(busy)return;
    var status=el("bkcp-status"),q=el("bkcp-question").value.trim();
    function fail(msg){status.textContent=msg;status.className="msg err";}
    if(!docs.length){fail("Add a document first — that step needs no API key.");el("bkcp-file").focus();return;}
    if(!q){fail("Type a question about the document first.");el("bkcp-question").focus();return;}
    var UI=window.AiByokUI,sel=selection();
    if(!UI||!sel.provider){fail("AI options are still loading, or could not load. Wait a moment or reload — your document stays loaded.");return;}

    busy=true;
    el("bkcp-ask").disabled=true;
    var stopBtn=el("bkcp-stop");stopBtn.hidden=false;stopBtn.disabled=false;
    addBubble("You",q);
    var answerEl=addBubble("Answer","");
    el("bkcp-question").value="";
    try{
      var messages,disclosure;
      if(el("bkcp-pdf-direct").checked){
        var parts=[];
        for(var i=0;i<docs.length;i++){
          if(docs[i].isPdf)parts.push(await UI.fileToParts(docs[i].file));
          else parts.push({type:"text",text:docs[i].pages.map(function(p,j){
            return "[p."+(docs[i].startPage+j)+"]\n"+p;}).join("\n\n")});
        }
        parts.push({type:"text",text:"Document map: "+docMap()+".\nQuestion: "+q});
        messages=[{role:"user",parts:parts}];
        disclosure="Sending the PDF file itself to the provider, as you chose.";
        status.textContent=disclosure;status.className="msg";
        var direct=await UI.runChat({selection:sel,messages:messages,system:SYSTEM,
          outputEl:answerEl,statusEl:status,stopBtn:stopBtn,
          confirmThresholdTokens:CONFIRM_TOKENS,filename:"chat-with-pdf-answer.txt"});
        if(direct.ok)history.push({q:q,a:direct.text});
        return;
      }

      var built=buildContext(q);
      disclosure=built.disclosure;
      status.textContent=disclosure;status.className="msg";

      if(built.mapChunks){
        var notes=[];
        for(var c=0;c<built.mapChunks.length;c++){
          status.textContent=disclosure+" Reading part "+(c+1)+" of "+built.mapChunks.length+"…";
          status.className="msg";
          var part=await UI.runChat({selection:sel,system:SYSTEM,stopBtn:stopBtn,
            confirmThresholdTokens:CONFIRM_TOKENS,statusEl:status,
            messages:[{role:"user",parts:[{type:"text",
              text:"Document map: "+docMap()+".\nThis is part "+(c+1)+" of "+built.mapChunks.length+
              " of the document. Extract everything in this part that helps answer the question, keeping [p.N] citations. "+
              "If this part has nothing relevant, reply exactly: Nothing relevant in this part.\n\nQuestion: "+q+
              "\n\nDocument part:\n"+built.mapChunks[c]}]}]});
          if(!part.ok){
            answerEl.textContent=part.partialText||"";
            if(notes.length)answerEl.textContent+="\n\n(Stopped part-way: "+notes.length+" of "+built.mapChunks.length+" parts were read.)";
            return;
          }
          if(!/^\s*nothing relevant/i.test(part.text))notes.push(part.text);
        }
        if(!notes.length){
          answerEl.textContent="That is not in the document — none of the parts read contained anything relevant to the question.";
          history.push({q:q,a:answerEl.textContent});
          status.textContent="Done · read "+built.mapChunks.length+" parts, nothing relevant found.";
          status.className="msg ok";
          return;
        }
        status.textContent=disclosure+" Combining "+notes.length+" part-notes into the final answer…";
        var reduced=await UI.runChat({selection:sel,system:SYSTEM,stopBtn:stopBtn,
          confirmThresholdTokens:CONFIRM_TOKENS,outputEl:answerEl,statusEl:status,
          filename:"chat-with-pdf-answer.txt",
          messages:[{role:"user",parts:[{type:"text",
            text:"Below are notes extracted part by part from the document ("+docMap()+"). "+
            "Answer the question from these notes only, keeping the [p.N] citations. "+
            "If the notes do not answer it, say it is not in the document.\n\nQuestion: "+q+
            "\n\nNotes:\n"+notes.join("\n\n---\n\n")}]}]});
        if(reduced.ok)history.push({q:q,a:reduced.text});
        return;
      }

      messages=[{role:"user",parts:[{type:"text",
        text:"Document map: "+docMap()+".\nDocument content:\n"+built.context}]}];
      history.slice(-6).forEach(function(h){
        messages.push({role:"user",parts:[{type:"text",text:h.q}]});
        messages.push({role:"assistant",parts:[{type:"text",text:String(h.a||"").slice(0,4000)}]});
      });
      messages.push({role:"user",parts:[{type:"text",text:q}]});
      var res=await UI.runChat({selection:sel,messages:messages,system:SYSTEM,
        outputEl:answerEl,statusEl:status,stopBtn:stopBtn,
        confirmThresholdTokens:CONFIRM_TOKENS,filename:"chat-with-pdf-answer.txt"});
      if(res.ok){
        history.push({q:q,a:res.text});
        status.textContent=disclosure+" "+status.textContent;
      }
    }catch(e){
      status.textContent=(e&&e.message)||"Something went wrong. Your document and chat stay on this page.";
      status.className="msg err";
    }finally{
      busy=false;
      el("bkcp-ask").disabled=false;
      stopBtn.hidden=true;
      updateEstimate();
    }
  }
  el("bkcp-ask").addEventListener("click",ask);
  el("bkcp-question").addEventListener("keydown",function(ev){
    if(ev.key==="Enter"){ev.preventDefault();ask();}
  });
  renderDocs();
}

window.__widgetInit=window.__widgetInit||{};
window.__widgetInit["byok-chatpdf"]=init;

__lazyFill("ai-chatpdf-key",{id:"ai-chatpdf-key",cat:"AI Tools",name:"Chat with PDF — Your API Key",desc:DESC,
 widget:"byok-chatpdf",
 noInput:true,
 extras:'<div id="byokChatPdf"><p class="msg" aria-live="polite">Loading Chat with PDF…</p></div>',
 run:function(){
   return "Chat with up to 10 PDFs (or TXT/Markdown files) using your own API key.\n\n"+
   "1. Add the document — its text is extracted on this device, before any key is needed, and nothing is sent until you ask a question.\n"+
   "2. Choose a provider and model. Add your key in AI Settings if you have not already (session-only by default).\n"+
   "3. Ask questions; answers cite pages like [p.3] and say so when something is not in the document. Follow-up questions keep the conversation.\n\n"+
   "Large documents: the most relevant pages are picked on this device by keyword match and disclosed before sending, or summary questions are read part by part and combined. "+
   "Sends over roughly 20,000 tokens ask for confirmation first. If the chosen model accepts PDFs, you can optionally send the PDF file itself instead of extracted text.\n\n"+
   "Your content goes directly from your browser to the provider you choose. Stackpile never sees your key or document. "+
   "Prefer no key? The on-device Chat with PDF tool runs entirely on your device.";
 }});
})();
