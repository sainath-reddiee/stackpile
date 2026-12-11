/* Stackpile tool: handwriting-pdf (PDF). Loaded on demand by assets/js/tool-lazy.js.
   Photo(s)/scan(s) of handwriting (or PDF pages rendered locally) -> OCR
   on this device with Tesseract.js, the same engine + CDN pattern as the
   scanner and OCR tools: the script is the global one from the page,
   re-requested once with the same URL + integrity if it failed; worker,
   core and the chosen language's traineddata download on first OCR use
   and are then cached by the browser. Recognised text is editable per
   page (handwriting OCR is imperfect and the user must check it), then
   re-typeset into a clean PDF with pdf-lib, plus a .txt download.
   Latin-script text is typeset as real, selectable PDF text. Scripts the
   standard PDF fonts cannot encode (Hindi, Tamil, Telugu and friends)
   are drawn onto page images with the browser's own fonts instead, so
   the letters show correctly; that PDF text is then not selectable and
   the tool says so — the .txt always carries the real characters.
   Images and text are never uploaded and never stored. */
"use strict";
(function(){
var DESC="Turn photos or scans of handwriting into a clean, typed PDF. Add page photos (or a PDF — its pages are rendered on this device), pick the writing language, and OCR reads the handwriting here in your browser: the OCR engine and language data download once on first use (English about 3 MB, other languages a few MB), then your browser caches them, but your photos and text are never uploaded. Handwriting OCR is imperfect — neat, well-lit writing reads far better than fast cursive — so every page's recognised text is shown in an editable box for you to check and fix before anything is typeset. Then add a title and date, pick a font size and A4 or Letter, and download the typed PDF or the plain .txt. Reads English, Hindi, Tamil, Telugu and 18 more languages; pick the language yourself, the engine cannot reliably auto-detect it.";
var LANGS=[["eng","English"],["hin","Hindi (हिन्दी)"],["tam","Tamil (தமிழ்)"],["tel","Telugu (తెలుగు)"],
 ["kan","Kannada (ಕನ್ನಡ)"],["mal","Malayalam (മലയാളം)"],["ben","Bengali (বাংলা)"],["mar","Marathi (मराठी)"],
 ["guj","Gujarati (ગુજરાતી)"],["pan","Punjabi (ਪੰਜਾਬੀ)"],["urd","Urdu (اردو)"],["ara","Arabic (العربية)"],
 ["spa","Spanish"],["fra","French"],["deu","German"],["por","Portuguese"],["ita","Italian"],
 ["nld","Dutch"],["rus","Russian (Русский)"],["jpn","Japanese (日本語)"],["kor","Korean (한국어)"],
 ["chi_sim","Chinese, Simplified (简体中文)"]];
var LANG_LABEL={};LANGS.forEach(function(p){LANG_LABEL[p[0]]=p[1].replace(/\s*\(.*\)$/,"");});
var MAX_PAGES=20,MAX_PDF_PAGES=10;

var pages=[]; /* {name,canvas,thumb,text,words,confidence,read} */
var busy=false,cancelled=false,worker=null,cancelResolve=null,lastPdf=null,lastTxt=null,dead=false;

function el(id){return document.getElementById(id);}
function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");}
function fmtB(n){return (typeof fmtBytes==="function")?fmtBytes(n):Math.max(1,Math.round(n/1024))+" KB";}
function say(t,cls){var m=el("hwStatus");if(m){m.textContent=t;m.className="msg"+(cls?" "+cls:"");}}
function wordCount(t){var m=String(t||"").trim().match(/\S+/g);return m?m.length:0;}

var CSS=
".hw-wrap{box-sizing:border-box;max-width:100%;color:var(--ink,#26190e)}"+
".hw-wrap *{box-sizing:border-box}"+
".hw-card{background:var(--panel,#fffdf7);border:var(--border,2px solid #26190e);border-radius:18px;padding:16px 18px;margin-top:14px;max-width:100%}"+
".hw-card h3{margin:0 0 8px;font-size:1.08rem;font-weight:900}"+
".hw-note{font-size:.9rem;line-height:1.55;color:var(--ink-2,#6b5b48);margin:6px 0}"+
".hw-warn{background:var(--yellow-soft,#fff6d9);border:var(--border,2px solid #26190e);border-radius:14px;padding:10px 13px;font-size:.9rem;font-weight:600;line-height:1.5;margin:10px 0;color:var(--ink,#26190e)}"+
".hw-wrap textarea,.hw-wrap select,.hw-wrap input[type=text],.hw-wrap input[type=date]{width:100%;background:var(--panel,#fffdf7);color:var(--ink,#26190e);border:2px solid var(--ink,#26190e);border-radius:12px;padding:9px 11px;font:inherit;font-size:.95rem;min-height:2.75rem}"+
".hw-wrap textarea{min-height:9rem;resize:vertical;line-height:1.55}"+
".hw-grid{display:flex;flex-wrap:wrap;gap:12px}"+
".hw-grid>div{flex:1 1 150px;min-width:0}"+
".hw-thumbs{display:flex;flex-wrap:wrap;gap:10px;margin-top:10px}"+
".hw-thumb{background:var(--panel-2,#f6ecda);border:1.5px solid var(--ink,#26190e);border-radius:14px;padding:8px;width:9.5rem;max-width:100%}"+
".hw-thumb img{display:block;width:100%;height:7rem;object-fit:cover;border-radius:9px;background:#fff}"+
".hw-thumb p{margin:6px 0;font-size:.82rem;overflow-wrap:anywhere;line-height:1.4}"+
".hw-page{margin-top:14px}"+
".hw-page label{font-weight:800;display:block;margin-bottom:6px;overflow-wrap:anywhere}"+
".hw-check{display:inline-flex;gap:8px;align-items:center;font-weight:700;min-height:2.75rem;margin-right:14px}"+
".hw-barwrap{height:16px;border:2px solid var(--ink,#26190e);border-radius:999px;overflow:hidden;background:var(--panel,#fffdf7)}"+
".hw-bar{height:100%;width:0%;background:var(--accent,#b45309);transition:width .25s}"+
".hw-result{border:var(--border,2px solid #26190e);border-radius:16px;background:var(--panel,#fffdf7);padding:14px;margin-top:14px;box-shadow:3px 3px 0 var(--ink,#26190e)}"+
".hw-result h4{margin:0 0 6px;overflow-wrap:anywhere}"+
"@media (max-width:480px){.hw-card{padding:14px}.hw-thumb{width:calc(50% - 5px)}}";

/* ---------- page intake ---------- */
function mkCanvas(w,h){var c=document.createElement("canvas");c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c;}
function thumbOf(canvas){
  var sc=Math.min(1,320/Math.max(canvas.width,canvas.height));
  var t=mkCanvas(canvas.width*sc,canvas.height*sc);
  t.getContext("2d").drawImage(canvas,0,0,t.width,t.height);
  try{return t.toDataURL("image/jpeg",0.72);}catch(e){return "";}
}
function addPage(name,canvas){
  pages.push({name:name,canvas:canvas,thumb:thumbOf(canvas),text:"",words:0,confidence:null,read:false});
}
function canvasFromImage(im){
  /* Cap the long side for memory; lift small photos so OCR has pixels
     to work with (upscaling cannot invent detail, it only helps the
     engine's line finding on small images). */
  var long=Math.max(im.width,im.height);
  var sc=long>2600?2600/long:(long<1400?Math.min(2,1600/long):1);
  var c=mkCanvas(im.width*sc,im.height*sc),x=c.getContext("2d");
  x.fillStyle="#ffffff";x.fillRect(0,0,c.width,c.height);
  x.drawImage(im,0,0,c.width,c.height);
  return c;
}
function loadImageFile(file){
  return new Promise(function(resolve,reject){
    var url=URL.createObjectURL(file),im=new Image();
    im.onload=function(){URL.revokeObjectURL(url);resolve(im);};
    im.onerror=function(){URL.revokeObjectURL(url);reject(new Error("could not be read as an image"));};
    im.src=url;
  });
}
async function addPdfPages(file){
  if(typeof pdfjsLib==="undefined")throw new Error("the PDF reader did not load — reload the page and try again");
  var pdf=await pdfjsLib.getDocument({data:(await file.arrayBuffer()).slice(0)}).promise;
  var total=pdf.numPages,room=MAX_PAGES-pages.length;
  var n=Math.min(total,MAX_PDF_PAGES,room),truncated=total>n;
  try{
    for(var p=1;p<=n;p++){
      say("Rendering page "+p+" of "+n+" from "+file.name+" on this device…");
      var pg=await pdf.getPage(p),vp1=pg.getViewport({scale:1});
      var scale=Math.min(3,Math.max(1.5,2000/Math.max(vp1.width,vp1.height)));
      var vp=pg.getViewport({scale:scale});
      var c=mkCanvas(vp.width,vp.height),x=c.getContext("2d");
      x.fillStyle="#ffffff";x.fillRect(0,0,c.width,c.height);
      await pg.render({canvasContext:x,viewport:vp}).promise;
      addPage(file.name+" — page "+p,c);
    }
  }finally{try{pdf.destroy();}catch(e){}}
  return {added:n,total:total,truncated:truncated};
}
async function addFiles(fileList){
  if(busy)return;
  var files=Array.prototype.slice.call(fileList||[]);
  if(!files.length)return;
  busy=true;syncUi();
  var notes=[],added=0;
  try{
    for(var i=0;i<files.length;i++){
      var f=files[i];
      if(pages.length>=MAX_PAGES){notes.push("Page limit reached ("+MAX_PAGES+" pages) — extra files were not added.");break;}
      var isPdf=f.type==="application/pdf"||/\.pdf$/i.test(f.name);
      try{
        if(isPdf){
          var r=await addPdfPages(f);added+=r.added;
          if(r.truncated)notes.push(f.name+" has "+r.total+" pages; the first "+r.added+" were added (limit "+MAX_PDF_PAGES+" pages per PDF, "+MAX_PAGES+" pages in all). Split the PDF to read the rest in batches.");
        }else if(/^image\//.test(f.type)||/\.(png|jpe?g|webp|gif|bmp|avif)$/i.test(f.name)){
          addPage(f.name,canvasFromImage(await loadImageFile(f)));added++;
        }else{
          notes.push(f.name+" is not an image or PDF, so it was skipped.");
        }
      }catch(e){
        notes.push(f.name+" could not be opened ("+String((e&&e.message)||e).slice(0,120)+").");
      }
      renderPages();
    }
  }finally{busy=false;renderPages();syncUi();}
  if(added&&!notes.length)say(pages.length+" page"+(pages.length===1?"":"s")+" ready. Pick the writing language, then press Read handwriting.");
  else if(added)say(added+" page"+(added===1?"":"s")+" added. "+notes.join(" "),"err");
  else say(notes.join(" ")||"No pages were added.","err");
}

/* ---------- rendering ---------- */
function renderPages(){
  var host=el("hwPages");if(!host)return;
  if(!pages.length){
    host.innerHTML='<p class="hw-note">No pages yet. Add a photo or scan of each handwritten page, or a PDF whose pages hold the writing.</p>';
  }else{
    host.innerHTML='<div class="hw-thumbs">'+pages.map(function(p,i){
      return '<div class="hw-thumb">'+(p.thumb?'<img src="'+p.thumb+'" alt="Preview of page '+(i+1)+'">':"")+
        "<p><strong>Page "+(i+1)+"</strong><br>"+esc(p.name)+
        (p.read?"<br>"+p.words+" word"+(p.words===1?"":"s")+" read"+
          (p.confidence!=null?" · "+Math.round(p.confidence)+"% confidence":""):"")+"</p>"+
        '<button type="button" class="act2" data-hw-remove="'+i+'"'+(busy?" disabled":"")+">Remove</button></div>";
    }).join("")+"</div>";
    Array.prototype.forEach.call(host.querySelectorAll("[data-hw-remove]"),function(b){
      b.onclick=function(){
        pages.splice(Number(b.getAttribute("data-hw-remove")),1);
        renderPages();renderTexts();syncUi();
        say(pages.length?pages.length+" page"+(pages.length===1?"":"s")+" left.":"No pages left — add a photo, scan or PDF to start again.");
      };
    });
  }
  renderTexts();
}
function renderTexts(){
  var host=el("hwTexts");if(!host)return;
  if(!pages.length){
    host.innerHTML='<p class="hw-note">Recognised text will appear here, one editable box per page, after you press Read handwriting.</p>';
    return;
  }
  host.innerHTML=pages.map(function(p,i){
    return '<div class="hw-page"><label for="hwText'+i+'">Page '+(i+1)+" — "+esc(p.name)+
      ' <span class="hw-note" id="hwCount'+i+'"></span></label>'+
      '<textarea id="hwText'+i+'" data-hw-page="'+i+'" placeholder="'+
      (p.read?"No words were recognised on this page. Type the text yourself, or try a clearer photo and read again.":
              "Not read yet — press Read handwriting above, or type the text yourself.")+'">'+esc(p.text)+"</textarea></div>";
  }).join("");
  Array.prototype.forEach.call(host.querySelectorAll("textarea[data-hw-page]"),function(t){
    t.addEventListener("input",function(){
      pages[Number(t.getAttribute("data-hw-page"))].text=t.value;
      updateCounts();syncUi();
    });
  });
  updateCounts();
}
function updateCounts(){
  pages.forEach(function(p,i){
    var c=el("hwCount"+i);
    if(c)c.textContent="· "+wordCount(p.text)+" word"+(wordCount(p.text)===1?"":"s");
  });
}
function anyText(){return pages.some(function(p){return p.text.trim().length>0;});}
function syncUi(){
  var read=el("hwRead"),cancel=el("hwCancel"),build=el("hwBuild"),txt=el("hwTxt"),clear=el("hwClear");
  if(read)read.disabled=busy||!pages.length;
  if(cancel)cancel.hidden=!busy;
  if(build)build.disabled=busy||!anyText();
  if(txt)txt.disabled=busy||!anyText();
  if(clear)clear.disabled=busy||!pages.length;
}
function setProgress(pct,stage){
  var wrap=el("hwProgress");if(!wrap)return;
  wrap.hidden=false;
  pct=Math.max(0,Math.min(100,Math.round(pct)));
  var bar=el("hwBar");if(bar)bar.style.width=pct+"%";
  var bw=el("hwBarWrap");if(bw)bw.setAttribute("aria-valuenow",String(pct));
  var st=el("hwStage");if(st&&stage)st.textContent=stage;
}
function hideProgress(){var w=el("hwProgress");if(w)w.hidden=true;}

/* ---------- OCR (same loader pattern as the scanner / OCR tools) ---------- */
function loadTesseract(){
  if(typeof Tesseract!=="undefined"&&Tesseract)return Promise.resolve(Tesseract);
  if(window.__scanTesseractPromise)return window.__scanTesseractPromise;
  window.__scanTesseractPromise=new Promise(function(resolve){
    var done=false;
    function finish(v){if(!done){done=true;resolve(v);}}
    var s=document.createElement("script");
    s.src="https://cdn.jsdelivr.net/npm/tesseract.js@5.0.5/dist/tesseract.min.js";
    s.integrity="sha384-sZlPHqJ8Pk1GMyFXfg9vOgDjyUZZe7wE2c0NoPg2z1vs2fmI4wOC0O1ONVyr73qa";
    s.crossOrigin="anonymous";
    s.onload=function(){finish((typeof Tesseract!=="undefined")?Tesseract:null);};
    s.onerror=function(){window.__scanTesseractPromise=null;finish(null);};
    document.head.appendChild(s);
    setTimeout(function(){finish((typeof Tesseract!=="undefined")?Tesseract:null);},45000);
  });
  return window.__scanTesseractPromise;
}
var CANCELLED={hwOcrCancelled:true};
function raceCancel(p){return Promise.race([p,new Promise(function(r){cancelResolve=r;}).then(function(){return CANCELLED;})]);}

async function runOcr(){
  if(busy||!pages.length)return;
  var lang=el("hwLang").value,label=LANG_LABEL[lang]||lang;
  busy=true;cancelled=false;worker=null;syncUi();renderPages();
  var ctx={page:0},total=pages.length;
  function logger(m){
    if(!m||cancelled)return;
    var status=String(m.status||""),prog=(typeof m.progress==="number")?m.progress:0;
    if(status.indexOf("recognizing")>=0||status.indexOf("recognising")>=0){
      setProgress(25+((Math.max(1,ctx.page)-1+prog)/total)*70,
        "Reading handwriting on page "+Math.max(1,ctx.page)+" of "+total+" ("+label+")…");
    }else if(status.indexOf("language")>=0){
      setProgress(14+prog*8,"Downloading "+label+" language data (once, then cached)…");
    }else if(status){
      setProgress(10+prog*4,"Loading the OCR engine…");
    }
  }
  setProgress(8,"Loading the OCR engine and "+label+" language data — first use downloads a few MB, then your browser caches them. Reading stays on this device.");
  say("Reading handwriting on this device — your photos are not uploaded.");
  try{
    var T=await raceCancel(loadTesseract());
    if(T===CANCELLED||cancelled){say("Reading cancelled. Your pages are still here — press Read handwriting to try again.");return;}
    if(!T){
      say("The OCR engine could not be downloaded — you may be offline, or the download was blocked. Your pages are kept and nothing was uploaded; check your connection and press Read handwriting again.","err");
      return;
    }
    if(typeof T.createWorker==="function"){
      try{
        var created=T.createWorker(lang,undefined,{logger:logger,errorHandler:function(){}});
        created.then(function(w){if(cancelled&&w&&w.terminate){try{w.terminate();}catch(e){}}},function(){});
        worker=await raceCancel(created);
      }catch(e){
        if(cancelled){say("Reading cancelled. Your pages are still here.");return;}
        say("The OCR engine or "+label+" language data could not be loaded"+(e&&e.message?" ("+String(e.message).slice(0,120)+")":"")+". Check your connection and press Read handwriting again — your pages are kept and nothing was uploaded.","err");
        return;
      }
      if(worker===CANCELLED||cancelled){
        if(worker&&worker!==CANCELLED&&worker.terminate){try{worker.terminate();}catch(e){}}
        worker=null;say("Reading cancelled. Your pages are still here.");return;
      }
    }
    var totalWords=0,failed=[];
    for(var i=0;i<total;i++){
      if(cancelled)break;
      ctx.page=i+1;
      setProgress(25+(i/total)*70,"Reading handwriting on page "+(i+1)+" of "+total+" ("+label+")…");
      var res;
      try{
        var job=worker?worker.recognize(pages[i].canvas,{},{text:true,blocks:true})
                      :T.recognize(pages[i].canvas,lang,{logger:logger});
        res=await raceCancel(job);
      }catch(e){
        if(cancelled)break;
        failed.push(i+1);continue;
      }
      if(res===CANCELLED||cancelled)break;
      var data=(res&&res.data)||{};
      var text=String(data.text||"").replace(/\n{3,}/g,"\n\n").trim();
      pages[i].text=text;
      pages[i].words=wordCount(text);
      pages[i].confidence=(typeof data.confidence==="number"&&data.confidence>=0)?data.confidence:null;
      pages[i].read=true;
      totalWords+=pages[i].words;
      renderPages();
    }
    if(cancelled){
      say("Reading cancelled — text from pages finished before the cancel is kept below for checking.");
    }else if(!totalWords){
      say("No words were recognised on "+(total===1?"this page":"these pages")+". Handwriting is hard for OCR: check the language matches the writing, use a sharper, straight-on, well-lit photo with dark ink on plain paper, and write in separated letters rather than joined cursive — then read again. You can also type the text into the boxes below yourself and still make the PDF.","err");
    }else{
      say("Read "+totalWords+" word"+(totalWords===1?"":"s")+" from "+total+" page"+(total===1?"":"s")+
        (failed.length?"; page"+(failed.length===1?" ":"s ")+failed.join(", ")+" could not be read":"")+
        ". Handwriting OCR makes mistakes — check every page's text below and fix it before making the PDF.");
    }
    setProgress(100,"Reading finished.");
  }finally{
    if(worker&&worker.terminate){try{var tp=worker.terminate();if(tp&&tp.catch)tp.catch(function(){});}catch(e){}}
    worker=null;busy=false;hideProgress();renderPages();syncUi();
  }
}

/* ---------- typesetting ---------- */
function safeText(s){
  if(typeof pdfSafeText==="function")return pdfSafeText(s);
  return String(s==null?"":s).replace(/[‘’]/g,"'").replace(/[“”]/g,'"')
    .replace(/[–—]/g,"-").replace(/…/g,"...").replace(/[^\x20-\x7E\xA0-\xFF]/g,"");
}
/* Characters the standard PDF fonts (WinAnsi) cannot show, beyond the
   punctuation safeText() maps. If any survive, the page is drawn as an
   image with the browser's fonts so the script renders correctly. */
function needsImagePages(text){
  return /[^\x20-\x7E\xA0-\xFF‘’‚‛“”„‟–—−…•·▪▫●○₹€£¥✓✔☑✗✘☒×÷±→←↔≤≥≠≈™©®\s]/.test(text);
}
function wrapByMeasure(lines,measure,maxW){
  var out=[];
  lines.forEach(function(line){
    if(!line.trim()){out.push("");return;}
    var words=line.split(/\s+/),cur="";
    words.forEach(function(w){
      var trial=cur?cur+" "+w:w;
      if(measure(trial)<=maxW||!cur){cur=trial;return;}
      out.push(cur);
      while(measure(w)>maxW&&w.length>1){
        var cut=w.length-1;
        while(cut>1&&measure(w.slice(0,cut))>maxW)cut--;
        out.push(w.slice(0,cut));w=w.slice(cut);
      }
      cur=w;
    });
    out.push(cur);
  });
  return out;
}
function docTitle(){return (el("hwTitle").value||"").trim();}
function docDate(){
  if(!el("hwDateOn").checked)return "";
  var v=el("hwDate").value;
  if(!v)return "";
  var d=new Date(v+"T12:00:00");
  if(isNaN(d.getTime()))return v;
  try{return d.toLocaleDateString(undefined,{day:"numeric",month:"long",year:"numeric"});}
  catch(e){return v;}
}
function baseName(){
  var t=docTitle().toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"");
  return t||"handwriting-notes";
}
function fullText(){
  var head=[];
  if(docTitle())head.push(docTitle());
  if(docDate())head.push(docDate());
  var body=pages.length>1
    ?pages.map(function(p,i){return "----- Page "+(i+1)+" -----\n"+(p.text.trim()||"[no text on this page]");}).join("\n\n")
    :(pages[0]?pages[0].text.trim():"");
  return (head.length?head.join("\n")+"\n\n":"")+body+"\n";
}
function downloadNow(blob,name){
  var url=URL.createObjectURL(blob),a=document.createElement("a");
  a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();
  setTimeout(function(){URL.revokeObjectURL(url);},4000);
}

async function buildPdf(){
  if(busy||!anyText())return;
  if(typeof PDFLib==="undefined"){say("The PDF engine failed to load — reload the page and try again. Your checked text stays in the boxes below.","err");return;}
  busy=true;syncUi();
  say("Typesetting your checked text into a PDF on this device…");
  try{
    var sizeKey=el("hwPageSize").value;
    var PW=sizeKey==="letter"?612:595.28,PH=sizeKey==="letter"?792:841.89;
    var fontSize=Number(el("hwFontSize").value)||12;
    var margin=54,leading=fontSize*1.5;
    var title=docTitle(),date=docDate();
    var allText=pages.map(function(p){return p.text;}).join("\n");
    var imageMode=needsImagePages(title+"\n"+date+"\n"+allText);
    var doc=await PDFLib.PDFDocument.create();
    var pageNo=0;
    function footerText(){return String(pageNo);}
    if(!imageMode){
      var font=await doc.embedFont(PDFLib.StandardFonts.Helvetica);
      var bold=await doc.embedFont(PDFLib.StandardFonts.HelveticaBold);
      var measure=function(s){return font.widthOfTextAtSize(safeText(s),fontSize);};
      pages.forEach(function(p,pi){
        var lines=wrapByMeasure(p.text.split("\n"),measure,PW-margin*2);
        var page=null,y=0;
        function newPage(){
          page=doc.addPage([PW,PH]);pageNo++;y=PH-margin;
          page.drawText(footerText(),{x:PW/2-4,y:30,size:9,font:font,color:PDFLib.rgb(0.45,0.4,0.35)});
          if(pi===0&&pageNo===1){
            if(title){
              wrapByMeasure([title],function(s){return bold.widthOfTextAtSize(safeText(s),fontSize+6);},PW-margin*2)
                .forEach(function(l){page.drawText(safeText(l),{x:margin,y:y,size:fontSize+6,font:bold,color:PDFLib.rgb(0.1,0.08,0.05)});y-=(fontSize+6)*1.35;});
            }
            if(date){page.drawText(safeText(date),{x:margin,y:y,size:fontSize-1,font:font,color:PDFLib.rgb(0.4,0.35,0.3)});y-=leading;}
            if(title||date)y-=leading*0.6;
          }
        }
        newPage();
        lines.forEach(function(l){
          if(y<margin+leading){newPage();}
          if(l)page.drawText(safeText(l),{x:margin,y:y,size:fontSize,font:font,color:PDFLib.rgb(0.1,0.08,0.05)});
          y-=leading;
        });
      });
    }else{
      /* Draw each typeset page with the browser's fonts (which know the
         script) and embed it as an image. Honest trade-off, stated in
         the result: letters show correctly, text is not selectable. */
      var S=2,cw=Math.round(PW*S),ch=Math.round(PH*S);
      var probe=mkCanvas(10,10).getContext("2d");
      var fontCss=fontSize*S+"px system-ui, sans-serif";
      probe.font=fontCss;
      var measure2=function(s){return probe.measureText(s).width/S;};
      for(var pi=0;pi<pages.length;pi++){
        var lines2=wrapByMeasure(pages[pi].text.split("\n"),measure2,PW-margin*2);
        var idx=0,first=true;
        while(first||idx<lines2.length){
          first=false;
          var c=mkCanvas(cw,ch),x=c.getContext("2d");
          x.fillStyle="#ffffff";x.fillRect(0,0,cw,ch);
          x.fillStyle="#1a140d";x.textBaseline="alphabetic";
          pageNo++;
          x.font=(9*S)+"px system-ui, sans-serif";x.fillStyle="#73665a";x.textAlign="center";
          x.fillText(footerText(),cw/2,ch-30*S);x.textAlign="left";x.fillStyle="#1a140d";
          var y=PH-margin;
          if(pi===0&&pageNo===1){
            if(title){
              x.font="700 "+((fontSize+6)*S)+"px system-ui, sans-serif";
              wrapByMeasure([title],function(s){x.font="700 "+((fontSize+6)*S)+"px system-ui, sans-serif";return x.measureText(s).width/S;},PW-margin*2)
                .forEach(function(l){x.fillText(l,margin*S,(y+fontSize+6)*S);y-=(fontSize+6)*1.35;});
            }
            if(date){
              x.font=((fontSize-1)*S)+"px system-ui, sans-serif";x.fillStyle="#66594d";
              x.fillText(date,margin*S,(y+fontSize-1)*S);y-=leading;x.fillStyle="#1a140d";
            }
            if(title||date)y-=leading*0.6;
          }
          x.font=fontCss;
          while(idx<lines2.length&&y>=margin+leading){
            if(lines2[idx])x.fillText(lines2[idx],margin*S,(y+fontSize)*S);
            y-=leading;idx++;
          }
          var png=await new Promise(function(res){c.toBlob(res,"image/png");});
          if(!png)throw new Error("a typeset page could not be rendered");
          var img=await doc.embedPng(await png.arrayBuffer());
          var page=doc.addPage([PW,PH]);
          page.drawImage(img,{x:0,y:0,width:PW,height:PH});
        }
      }
    }
    if(title){try{doc.setTitle(safeText(title)||title);}catch(e){}}
    var bytes=(typeof verifyPdfBytes==="function")?verifyPdfBytes(await doc.save()):await doc.save();
    var name=baseName()+".pdf";
    var blob=new Blob([bytes],{type:"application/pdf"});
    lastPdf={blob:blob,name:name};
    lastTxt={blob:new Blob([fullText()],{type:"text/plain;charset=utf-8"}),name:baseName()+".txt"};
    if(typeof dlBlob==="function")dlBlob(blob,name);else downloadNow(blob,name);
    var lines=[
      pageNo+" typeset page"+(pageNo===1?"":"s")+" · "+(sizeKey==="letter"?"Letter":"A4")+" · "+fontSize+" pt · "+fmtB(blob.size),
      imageMode
        ?"Your script needs letters the standard PDF fonts cannot show, so pages were drawn as images with this browser's fonts: the writing displays correctly, but the PDF text is not selectable or searchable. The .txt download carries the real, editable characters."
        :"The PDF text is real, selectable text, exactly as checked in the boxes above.",
      "Built on this device — photos and text were never uploaded."
    ];
    showResult(name,lines);
    if(typeof spResultShow==="function"){
      spResultShow({title:"Your typed PDF is ready — "+name,lines:lines,
        next:[["pdf-compress","Compress this PDF"],["pdf-protect","Protect with a password"]],
        carryBlob:blob,carryName:name,againLabel:"Add more pages",keep:true,
        onAgain:function(){var f=el("hwFiles");if(f)f.focus();}});
    }
    say("Done — "+name+" ("+pageNo+" page"+(pageNo===1?"":"s")+") was built on this device. Use the Download button to save it, or download the .txt below.");
  }catch(e){
    say("Could not build the PDF: "+String((e&&e.message)||e).slice(0,180)+" Your checked text is still in the boxes below.","err");
  }finally{busy=false;syncUi();}
}
function showResult(name,lines){
  var host=el("hwResult");if(!host)return;
  host.innerHTML='<div class="hw-result"><h4>Your typed PDF is ready — '+esc(name)+"</h4>"+
    lines.map(function(l){return '<p class="msg" style="margin-top:4px">'+esc(l)+"</p>";}).join("")+
    '<div class="w-row"><button type="button" class="act" id="hwDlPdf">Download PDF</button>'+
    '<button type="button" class="act2" id="hwDlTxt">Download .txt</button></div></div>';
  host.hidden=false;
  el("hwDlPdf").onclick=function(){if(lastPdf)downloadNow(lastPdf.blob,lastPdf.name);};
  el("hwDlTxt").onclick=function(){if(lastTxt)downloadNow(lastTxt.blob,lastTxt.name);};
  try{host.scrollIntoView({block:"nearest",behavior:"smooth"});}catch(e){}
}

/* ---------- init ---------- */
function init(){
  var root=el("handwritingPdfRoot");if(!root)return;
  dead=false;pages=[];busy=false;cancelled=false;worker=null;lastPdf=null;lastTxt=null;
  var today=new Date();
  function p2(n){return (n<10?"0":"")+n;}
  var todayStr=today.getFullYear()+"-"+p2(today.getMonth()+1)+"-"+p2(today.getDate());
  root.innerHTML="<style>"+CSS+"</style>"+
  '<div class="hw-wrap">'+
  '<div class="hw-card"><h3>1. Add the handwritten pages</h3>'+
  '<p class="hw-note">Photos or scans of handwriting, or a PDF whose pages hold the writing (first '+MAX_PDF_PAGES+' pages, rendered on this device; up to '+MAX_PAGES+' pages in all). Straight-on, well-lit photos with dark ink on plain paper read best.</p>'+
  '<label class="f" for="hwFiles">Page photos, scans or a PDF</label>'+
  '<input type="file" id="hwFiles" accept="image/*,application/pdf" multiple>'+
  '<div id="hwPages"></div>'+
  '<div class="w-row"><button type="button" class="act2" id="hwClear" disabled>Remove all pages</button></div>'+
  '<div class="hw-grid" style="margin-top:10px"><div><label class="f" for="hwLang">Writing language</label>'+
  '<select id="hwLang">'+LANGS.map(function(p){return '<option value="'+p[0]+'">'+esc(p[1])+"</option>";}).join("")+"</select></div></div>"+
  '<p class="hw-note">Reading runs on this device. The OCR engine and the chosen language data download once on first use (English about 3 MB, other languages a few MB) and are then cached by your browser; your photos and text are never uploaded. Pick the language yourself — the engine cannot reliably auto-detect it.</p>'+
  '<div class="w-row"><button type="button" class="act" id="hwRead" disabled>Read handwriting</button>'+
  '<button type="button" class="act2" id="hwCancel" hidden>Cancel reading</button></div>'+
  '<div id="hwProgress" hidden style="margin-top:12px"><p class="msg" id="hwStage" role="status" aria-live="polite" style="font-weight:700">Working…</p>'+
  '<div class="hw-barwrap" id="hwBarWrap" role="progressbar" aria-label="Handwriting reading progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><div class="hw-bar" id="hwBar"></div></div></div>'+
  '<p class="msg" id="hwStatus" role="status" aria-live="polite">No pages yet — add a photo, scan or PDF of the handwriting to start.</p></div>'+

  '<div class="hw-card"><h3>2. Check the recognised text</h3>'+
  '<p class="hw-warn">Handwriting OCR is imperfect — neat separated letters read far better than fast joined cursive, and names and numbers are misread most. Check every page against the original and fix the text here; the PDF is typeset from exactly what these boxes say.</p>'+
  '<div id="hwTexts"></div></div>'+

  '<div class="hw-card"><h3>3. Make the typed PDF</h3>'+
  '<div class="hw-grid">'+
  '<div style="flex:2 1 220px"><label class="f" for="hwTitle">Title (optional)</label><input type="text" id="hwTitle" placeholder="e.g. Lecture notes — thermodynamics" autocomplete="off"></div>'+
  '<div><label class="f" for="hwDate">Date</label><input type="date" id="hwDate" value="'+todayStr+'"></div>'+
  '<div><label class="f" for="hwFontSize">Font size</label><select id="hwFontSize"><option value="11">11 pt</option><option value="12" selected>12 pt</option><option value="14">14 pt</option><option value="16">16 pt</option></select></div>'+
  '<div><label class="f" for="hwPageSize">Page size</label><select id="hwPageSize"><option value="a4" selected>A4</option><option value="letter">Letter</option></select></div>'+
  "</div>"+
  '<label class="hw-check"><input type="checkbox" id="hwDateOn" checked> Show the date under the title</label>'+
  '<p class="hw-note">Each handwritten page starts a new typeset page. For scripts such as Hindi, Tamil or Telugu the pages are drawn as images so the letters show correctly (the PDF text is then not selectable — the .txt keeps the real characters).</p>'+
  '<div class="w-row"><button type="button" class="act" id="hwBuild" disabled>Build typed PDF</button>'+
  '<button type="button" class="act2" id="hwTxt" disabled>Download .txt</button></div>'+
  '<div id="hwResult" hidden></div></div>'+
  "</div>";

  el("hwFiles").addEventListener("change",function(){addFiles(this.files);this.value="";});
  el("hwClear").onclick=function(){
    pages=[];lastPdf=null;lastTxt=null;
    var r=el("hwResult");if(r){r.hidden=true;r.innerHTML="";}
    renderPages();syncUi();
    say("All pages removed. Add a photo, scan or PDF to start again.");
  };
  el("hwRead").onclick=runOcr;
  el("hwCancel").onclick=function(){
    if(!busy||cancelled)return;
    cancelled=true;
    setProgress(parseInt((el("hwBarWrap")||{}).getAttribute&&el("hwBarWrap").getAttribute("aria-valuenow"),10)||0,"Cancelling…");
    if(worker&&worker.terminate){try{var tp=worker.terminate();if(tp&&tp.catch)tp.catch(function(){});}catch(e){}}
    if(cancelResolve)cancelResolve();
  };
  el("hwBuild").onclick=buildPdf;
  el("hwTxt").onclick=function(){
    lastTxt={blob:new Blob([fullText()],{type:"text/plain;charset=utf-8"}),name:baseName()+".txt"};
    downloadNow(lastTxt.blob,lastTxt.name);
    say("Downloaded "+lastTxt.name+" — the checked text, exactly as in the boxes above.");
  };
  renderPages();syncUi();
  if(typeof WIDGET!=="undefined"&&WIDGET.stops){
    WIDGET.stops.push(function(){
      dead=true;cancelled=true;
      if(worker&&worker.terminate){try{worker.terminate();}catch(e){}}
      worker=null;pages=[];lastPdf=null;lastTxt=null;
      if(cancelResolve)cancelResolve();
    });
  }
}

if(typeof SELF_CONTAINED_WIDGETS!=="undefined")SELF_CONTAINED_WIDGETS["handwriting-pdf"]=1;
window.__widgetInit=window.__widgetInit||{};
window.__widgetInit["handwriting-pdf"]=init;
/* Exposed for the stubbed test harness only; not used by the page. */
window.__handwritingPdfTest={pages:function(){return pages;},needsImagePages:needsImagePages,
  lastPdf:function(){return lastPdf;},lastTxt:function(){return lastTxt;}};

__lazyFill("handwriting-pdf",{id:"handwriting-pdf",cat:"PDF",name:"Handwriting to PDF",desc:DESC,
 widget:"handwriting-pdf",
 noInput:true,
 extras:'<div id="handwritingPdfRoot"><p class="msg" aria-live="polite">Loading handwriting tool…</p></div>',
 run:function(){
   return "Use the panel above: add photos or scans of the handwritten pages (or a PDF), pick the writing language, and press Read handwriting. OCR runs on this device; only the engine and language data download, once, on first use — your photos and text are never uploaded.\n\n"+
   "Handwriting OCR is imperfect, so check and fix each page's recognised text in its editable box, then add a title and date, pick a font size and A4 or Letter, and build the typed PDF or download the .txt.";
 }});
})();
