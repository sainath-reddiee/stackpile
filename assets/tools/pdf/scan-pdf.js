/* Stackpile tool: scan-pdf (PDF). Loaded on demand by assets/js/tool-lazy.js.
   Scanner UI: camera / phone-camera / photo import -> corner editor with
   auto edge detection (assets/js/scan-engine.js, loaded lazily) -> filters
   -> page queue -> PDF or JPG export. Searchable mode runs OCR in this tab
   (Tesseract.js, the same engine + CDN pattern as the OCR tools: the script
   is the global one from index.html, re-requested once if it failed; worker,
   core and per-language traineddata download on first OCR use and are then
   cached by the browser) and writes an invisible Unicode text layer over
   each page image. Everything runs in this tab; photos and recognised text
   are never uploaded and never stored. If the scan engine fails to load the
   UI degrades honestly: corners start at the full frame for hand placement,
   filters are skipped with a message, and pages are cropped (not warped).
   If OCR fails or is cancelled, the image-only PDF is still delivered. */
"use strict";
__lazyFill("scan-pdf",{id:"scan-pdf",cat:"PDF",name:"Scan to PDF",
 desc:"Scan paper pages into a PDF with your camera, your phone's camera app, or photos you already have. Page edges are detected on this device and you can drag the corners to fix them, straighten the page, and pick a Clean grey, Colour, Black & white, Board (whiteboard), Photo or Original look per page before building an A4, Letter or fit-to-scan PDF — or downloading the pages as JPGs. Searchable mode (the default) runs OCR on this device in 22 languages including Hindi, Tamil and Telugu, so the PDF text is selectable and searchable, and also gives you the extracted text as a .txt; the OCR engine and language data download once on first use (English about 3 MB, other languages a few MB) and are then cached by your browser, but your photos and text never leave this device. The camera runs only while this tool is open and nothing is stored after you leave. Edge detection can miss on busy backgrounds, so check the corners before confirming each page; OCR can misread poor scans, so proofread anything critical, and pick the page language yourself — the engine cannot reliably auto-detect it.",
 noInput:true,widget:"scanpdf",
 extras:
  '<div id="wScanRoot">'
 +'<p class="msg" style="margin-top:0">Photos never leave this device. The camera runs only while this tool is open.</p>'
 +'<div id="wScanCapture">'
 +'<div class="w-row" style="align-items:stretch">'
 +'<button type="button" class="act" id="wScanOpen" style="flex:1 1 150px;min-height:54px">Open camera</button>'
 +'<label class="act2" for="wScanCamFile" id="wScanCamFileLbl" style="background:var(--panel);color:var(--ink);border:var(--border);border-radius:999px;padding:10px 16px;font-weight:700;flex:1 1 150px;min-height:54px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;text-align:center">Take photo with phone camera</label>'
 +'<input type="file" id="wScanCamFile" accept="image/*" capture="environment" hidden>'
 +'<label class="act2" for="wScanFiles" id="wScanFilesLbl" style="background:var(--panel);color:var(--ink);border:var(--border);border-radius:999px;padding:10px 16px;font-weight:700;flex:1 1 150px;min-height:54px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;text-align:center">Add photos</label>'
 +'<input type="file" id="wScanFiles" accept="image/*" multiple hidden>'
 +'</div>'
 +'<p class="msg" id="wScanCapHint" style="font-weight:600">Open camera scans live in this page. Phone camera uses your camera app at full resolution. Add photos picks pictures you already have.</p>'
 +'<p class="msg" id="wScanFormats" style="margin-top:0">Add photos accepts JPG, PNG, WebP, GIF, BMP and AVIF — up to 50 pages, 60 MB per photo. HEIC/HEIF photos open only where your browser can read them (many cannot); if one is refused, convert it to JPG first. Nothing leaves this device.</p>'
 +'<div id="wScanCamWrap" hidden style="position:relative;max-width:640px;margin:12px auto 0">'
 +'<video id="wScanVideo" playsinline muted style="width:100%;display:block;border-radius:14px;border:2px solid var(--ink);background:#000"></video>'
 +'<canvas id="wScanOverlay" aria-hidden="true" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none"></canvas>'
 +'<span id="wScanEdgeLabel" role="status" style="position:absolute;left:10px;top:10px;background:var(--panel);color:var(--ink);border:2px solid var(--ink);border-radius:999px;padding:4px 12px;font-size:.82rem;font-weight:800">Looking for page edges…</span>'
 +'</div>'
 +'<div class="w-row" id="wScanCamBtns" hidden style="display:none">'
 +'<button type="button" class="act" id="wScanSnap" disabled title="Open the camera first">Take photo</button>'
 +'<button type="button" class="act2" id="wScanTorch" hidden aria-pressed="false">Torch off</button>'
 +'<button type="button" class="act2" id="wScanStop">Stop camera</button>'
 +'</div>'
 +'</div>'
 +'<div id="wScanEditor" hidden></div>'
 +'<p class="msg" id="wScanMsg" role="status" aria-live="polite">No pages yet — open the camera, take a photo, or add photos of the pages.</p>'
 +'<div id="wScanQueueWrap" hidden>'
 +'<p class="msg" id="wScanCount" role="status"></p>'
 +'<div class="dz-files" id="wScanPages" style="align-items:stretch"></div>'
 +'<div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:8px">'
 +'<div style="flex:1 1 150px"><label class="f" for="wScanPageSize">Page size</label>'
 +'<select id="wScanPageSize"><option value="a4" selected>A4</option><option value="letter">Letter</option><option value="fit">Fit to scan</option></select></div>'
 +'<div style="flex:1 1 150px"><label class="f" for="wScanQuality">Quality</label>'
 +'<select id="wScanQuality"><option value="high">High — sharpest, largest file</option><option value="balanced" selected>Balanced</option><option value="smaller">Smaller — easier to share</option></select></div>'
 +'<div style="flex:1 1 170px"><label class="f" for="wScanName">File name</label>'
 +'<input type="text" id="wScanName" autocomplete="off" spellcheck="false" style="width:100%"></div>'
 +'</div>'
 +'<fieldset style="border:2px solid var(--line);border-radius:14px;margin:14px 0 0;padding:10px 14px">'
 +'<legend style="font-weight:800;padding:0 6px">Text in the PDF</legend>'
 +'<label class="check" style="margin-right:14px"><input type="radio" name="wScanMode" value="searchable" checked> Searchable (OCR in this tool)</label>'
 +'<label class="check"><input type="radio" name="wScanMode" value="image"> Image only</label>'
 +'<div id="wScanLangWrap" style="margin-top:8px;max-width:340px"><label class="f" for="wScanLang">OCR language</label>'
 +'<select id="wScanLang" style="width:100%">'
 +'<option value="eng" selected>English</option><option value="hin">Hindi (हिन्दी)</option>'
 +'<option value="tam">Tamil (தமிழ்)</option><option value="tel">Telugu (తెలుగు)</option>'
 +'<option value="kan">Kannada (ಕನ್ನಡ)</option><option value="mal">Malayalam (മലയാളം)</option>'
 +'<option value="ben">Bengali (বাংলা)</option><option value="mar">Marathi (मराठी)</option>'
 +'<option value="guj">Gujarati (ગુજરાતી)</option><option value="pan">Punjabi (ਪੰਜਾਬੀ)</option>'
 +'<option value="urd">Urdu (اردو)</option><option value="ara">Arabic (العربية)</option>'
 +'<option value="spa">Spanish</option><option value="fra">French</option>'
 +'<option value="deu">German</option><option value="por">Portuguese</option>'
 +'<option value="ita">Italian</option><option value="nld">Dutch</option>'
 +'<option value="rus">Russian (Русский)</option><option value="jpn">Japanese (日本語)</option>'
 +'<option value="kor">Korean (한국어)</option><option value="chi_sim">Chinese, Simplified (简体中文)</option>'
 +'</select></div>'
 +'<p class="msg" id="wScanModeHint" style="margin-top:4px">Searchable runs OCR on this device while building, so the PDF text can be selected, searched and copied, and you also get the extracted text as a .txt. First OCR use downloads the engine and language data once (English about 3 MB, other languages a few MB), then your browser caches them; your photos and text are never uploaded. Pick the page language — the engine cannot reliably auto-detect it. Image only skips OCR and builds faster.</p>'
 +'<p class="msg" id="wScanManyWarn" hidden style="color:var(--err)"></p>'
 +'<p class="msg" id="wScanBwWarn" hidden style="color:var(--err)">Heads up: Black &amp; white pages can hurt OCR accuracy — Clean grey or Colour usually reads better. You can change a page filter with Edit corners.</p>'
 +'</fieldset>'
 +'<p class="msg" id="wScanEst" role="status"></p>'
 +'<div class="w-row">'
 +'<button type="button" class="act" id="wScanBuild" disabled>Build PDF</button>'
 +'<button type="button" class="act2" id="wScanJpgs" disabled>Download JPGs</button>'
 +'<button type="button" class="act2" id="wScanShare" hidden disabled title="Build the PDF first, then share it">Share PDF</button>'
 +'</div>'
 +'<p class="msg" id="wScanExportHint">Add at least one page first.</p>'
 +'<div id="wScanProgress" hidden style="border:2px solid var(--ink);border-radius:14px;background:var(--panel);padding:12px 14px;margin-top:12px;box-shadow:3px 3px 0 var(--ink)">'
 +'<p class="msg" id="wScanStage" role="status" aria-live="polite" style="margin-top:0;font-weight:700">Working…</p>'
 +'<div role="progressbar" id="wScanBarWrap" aria-label="Scan build progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" style="height:16px;border:2px solid var(--ink);border-radius:999px;overflow:hidden;background:var(--panel)">'
 +'<div id="wScanBar" style="height:100%;width:0%;background:var(--accent);transition:width .25s"></div></div>'
 +'<div class="w-row"><button type="button" class="act2" id="wScanCancelOcr" hidden>Cancel OCR — keep image-only PDF</button></div>'
 +'</div>'
 +'<div id="wScanResult" hidden></div>'
 +'</div>'
 +'</div>',
 run:function(){return "Use the panel above: open the camera, take a photo with your phone camera, or add photos. Check the corners on each page, pick a look, choose Searchable (OCR in this tool, pick the page language) or Image only, then build the PDF. OCR runs on this device; only the engine and language data download, once, on first use.";}});

/* ================= scanner UI ================= */
window.__scanPdfInit=function(){
  var $id=function(id){return document.getElementById(id);};
  var escH=(typeof esc==="function")?esc:function(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");};
  var fmtB=(typeof fmtBytes==="function")?fmtBytes:function(n){return Math.round(n/1024)+" KB";};
  var MAX_PAGES=50, SRC_CAP=3000;
  var QUALITY={high:{maxDim:2600,jpeg:0.9,est:1.9,label:"High"},
               balanced:{maxDim:2000,jpeg:0.82,est:1,label:"Balanced"},
               smaller:{maxDim:1400,jpeg:0.7,est:0.55,label:"Smaller"}};
  var FILTERS=[["clean","Clean grey"],["colour","Colour"],["bw","Black & white"],["board","Board"],["photo","Photo"],["original","Original"]];
  var FILTER_LABEL={clean:"Clean grey",colour:"Colour",bw:"Black & white",board:"Board",photo:"Photo",original:"Original"};
  /* Presets visibly map to slider values: picking a filter sets these. */
  var PRESET={clean:{b:6,c:14},colour:{b:0,c:6},bw:{b:4,c:20},board:{b:8,c:16},photo:{b:2,c:4},original:{b:0,c:0}};

  var d={pages:[],pending:[],editor:null,stream:null,track:null,torchOn:false,
         overlayTimer:null,engine:"loading",lastPdf:null,lastTxt:null,busy:false,dead:false,
         dragIdx:-1,menuEl:null,seq:0,
         ocrCancelled:false,ocrWorker:null,ocrCancelPromise:null,ocrCancelResolve:null};
  if(typeof WIDGET!=="undefined"){WIDGET.data.scan=d;}
  var msg=$id("wScanMsg");
  function say(t,cls){if(msg){msg.textContent=t;msg.className="msg"+(cls?" "+cls:"");}}
  function todayName(){var n=new Date();function p(x){return (x<10?"0":"")+x;}
    return "scan-"+n.getFullYear()+"-"+p(n.getMonth()+1)+"-"+p(n.getDate())+".pdf";}
  var nameIn=$id("wScanName");if(nameIn&&!nameIn.value)nameIn.value=todayName();

  /* ---------- engine loading (lazy, cached across re-opens) ---------- */
  function loadEngine(){
    if(window.ScanEngine){d.engine="ready";return Promise.resolve(true);}
    if(!window.__scanEnginePromise){
      window.__scanEnginePromise=new Promise(function(resolve){
        var s=document.createElement("script");
        s.src="assets/js/scan-engine.js"+(window.__SPV?"?v="+window.__SPV:"");
        s.onload=function(){resolve(!!window.ScanEngine);};
        s.onerror=function(){resolve(false);};
        document.head.appendChild(s);
      });
    }
    return window.__scanEnginePromise.then(function(ok){
      d.engine=(ok&&window.ScanEngine)?"ready":"failed";
      if(d.engine==="failed"&&!d.dead)
        say("Edge detection could not load — you can still place the corners by hand. Filters are off and pages will be cropped instead of straightened.");
      return d.engine==="ready";
    });
  }
  var engineReady=loadEngine();
  function engine(){return (d.engine==="ready"&&window.ScanEngine)?window.ScanEngine:null;}
  function engineWait(ms){
    return Promise.race([engineReady,new Promise(function(r){setTimeout(function(){r(false);},ms);})]);
  }

  /* ---------- canvas helpers ---------- */
  function mkCanvas(w,h){var c=document.createElement("canvas");c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c;}
  function canvasFromSource(src,w,h,cap){
    var sc=Math.min(1,cap/Math.max(w,h));
    var c=mkCanvas(w*sc,h*sc);
    c.getContext("2d").drawImage(src,0,0,c.width,c.height);
    return c;
  }
  function imgObjOf(canvas){
    var ctx=canvas.getContext("2d");
    var id=ctx.getImageData(0,0,canvas.width,canvas.height);
    return {data:id.data,width:canvas.width,height:canvas.height};
  }
  function canvasFromImgObj(img){
    if(!img||!img.width||!img.height||!img.data||img.data.length<img.width*img.height*4)
      throw new Error("bad image from engine");
    var c=mkCanvas(img.width,img.height);
    var ctx=c.getContext("2d");
    var id=ctx.createImageData(img.width,img.height);
    id.data.set(img.data.subarray?img.data.subarray(0,img.width*img.height*4):img.data);
    ctx.putImageData(id,0,0);
    return c;
  }
  function dist(a,b){var dx=a.x-b.x,dy=a.y-b.y;return Math.sqrt(dx*dx+dy*dy);}
  function quadValid(c){
    if(!c||c.length!==4)return false;
    for(var i=0;i<4;i++){if(!isFinite(c[i].x)||!isFinite(c[i].y))return false;}
    var E=engine();
    if(E&&typeof E.isConvexQuad==="function"){
      try{if(!E.isConvexQuad(c))return false;}catch(e){}
    }
    var sign=0;
    for(var j=0;j<4;j++){
      var a=c[j],b=c[(j+1)%4],e=c[(j+2)%4];
      var cross=(b.x-a.x)*(e.y-b.y)-(b.y-a.y)*(e.x-b.x);
      if(Math.abs(cross)<1e-6)return false;
      var s=cross>0?1:-1;
      if(sign&&s!==sign)return false;
      sign=s;
      if(dist(a,b)<8)return false;
    }
    return true;
  }
  function quadAreaFrac(c,w,h){
    var a=0;for(var i=0;i<4;i++){var p=c[i],q=c[(i+1)%4];a+=p.x*q.y-q.x*p.y;}
    return Math.abs(a/2)/(w*h);
  }
  function fullFrame(w,h,inset){
    var ix=w*inset,iy=h*inset;
    return [{x:ix,y:iy},{x:w-ix,y:iy},{x:w-ix,y:h-iy},{x:ix,y:h-iy}];
  }
  /* Warp (engine) or bounding-box crop (fallback) the quad to a canvas. */
  function warpCanvas(src,corners,maxDim){
    var outW=Math.max(dist(corners[0],corners[1]),dist(corners[3],corners[2]));
    var outH=Math.max(dist(corners[0],corners[3]),dist(corners[1],corners[2]));
    var sc=Math.min(1,maxDim/Math.max(outW,outH));
    outW=Math.max(50,Math.round(outW*sc));outH=Math.max(50,Math.round(outH*sc));
    var E=engine();
    if(E&&typeof E.warpPerspective==="function"){
      try{return canvasFromImgObj(E.warpPerspective(imgObjOf(src),corners,outW,outH));}
      catch(e){/* fall through to crop */}
    }
    var xs=corners.map(function(p){return p.x;}),ys=corners.map(function(p){return p.y;});
    var x0=Math.max(0,Math.min.apply(null,xs)),x1=Math.min(src.width,Math.max.apply(null,xs));
    var y0=Math.max(0,Math.min.apply(null,ys)),y1=Math.min(src.height,Math.max.apply(null,ys));
    var c=mkCanvas(outW,outH);
    c.getContext("2d").drawImage(src,x0,y0,Math.max(1,x1-x0),Math.max(1,y1-y0),0,0,outW,outH);
    return c;
  }
  function filterCanvas(canvas,filter){
    var E=engine();
    if(!E||typeof E.applyFilter!=="function")return canvas;
    try{
      var img=E.applyFilter(imgObjOf(canvas),filter);
      if((filter==="clean"||filter==="bw")&&typeof E.sharpen==="function"){
        try{img=E.sharpen(img);}catch(e){}
      }
      return canvasFromImgObj(img);
    }catch(e){return canvas;}
  }
  function adjustCanvas(canvas,b,c){
    if(!b&&!c)return canvas;
    var ctx=canvas.getContext("2d");
    var id=ctx.getImageData(0,0,canvas.width,canvas.height),px=id.data;
    var cf=1+c/100,add=b*2.55;
    for(var i=0;i<px.length;i+=4){
      for(var k=0;k<3;k++){
        var v=((px[i+k]/255-0.5)*cf+0.5)*255+add;
        px[i+k]=v<0?0:(v>255?255:v);
      }
    }
    ctx.putImageData(id,0,0);
    return canvas;
  }
  function rotateCanvas(canvas,deg){
    deg=((deg%360)+360)%360;
    if(!deg)return canvas;
    var swap=(deg===90||deg===270);
    var c=mkCanvas(swap?canvas.height:canvas.width,swap?canvas.width:canvas.height);
    var ctx=c.getContext("2d");
    ctx.translate(c.width/2,c.height/2);ctx.rotate(deg*Math.PI/180);
    ctx.drawImage(canvas,-canvas.width/2,-canvas.height/2);
    return c;
  }
  /* Full per-page pipeline at a given size cap. Returns a canvas. */
  function processCanvas(p,maxDim){
    var c=warpCanvas(p.srcCanvas,p.corners,maxDim);
    c=filterCanvas(c,p.filter);
    c=adjustCanvas(c,p.bright,p.contrast);
    c=rotateCanvas(c,p.rotation);
    return c;
  }
  function canvasBlob(canvas,quality){
    return new Promise(function(resolve){
      if(canvas.toBlob)canvas.toBlob(function(b){resolve(b);},"image/jpeg",quality);
      else{
        try{
          var bin=atob(canvas.toDataURL("image/jpeg",quality).split(",")[1]);
          var u8=new Uint8Array(bin.length);
          for(var i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);
          resolve(new Blob([u8],{type:"image/jpeg"}));
        }catch(e){resolve(null);}
      }
    });
  }
  function refreshThumb(p){
    var c=processCanvas(p,1000);
    return canvasBlob(c,0.82).then(function(blob){
      if(p.thumbUrl)URL.revokeObjectURL(p.thumbUrl);
      p.thumbBlob=blob;p.thumbSize=blob?blob.size:0;
      p.thumbUrl=blob?URL.createObjectURL(blob):"";
      p.outW=c.width;p.outH=c.height;
    });
  }

  /* ---------- edge detection ---------- */
  function detectOn(srcCanvas){
    var E=engine();
    if(!E||typeof E.detectQuad!=="function")return null;
    try{
      var small=canvasFromSource(srcCanvas,srcCanvas.width,srcCanvas.height,900);
      var res=E.detectQuad(imgObjOf(small));
      if(!res||!res.corners||res.corners.length!==4)return null;
      var sx=srcCanvas.width/small.width,sy=srcCanvas.height/small.height;
      var corners=res.corners.map(function(p){
        return {x:Math.max(0,Math.min(srcCanvas.width,p.x*sx)),
                y:Math.max(0,Math.min(srcCanvas.height,p.y*sy))};
      });
      if(!quadValid(corners)||quadAreaFrac(corners,srcCanvas.width,srcCanvas.height)<0.04)
        return {corners:null,flagged:true,reason:res.reason||""};
      return {corners:corners,flagged:!!res.flagged,confidence:res.confidence,reason:res.reason||""};
    }catch(e){return null;}
  }

  /* ---------- intake: files (EXIF-aware) ---------- */
  function decodeFile(file){
    function viaImage(){
      return new Promise(function(resolve,reject){
        var url=URL.createObjectURL(file),img=new Image();
        img.onload=function(){
          try{resolve(canvasFromSource(img,img.naturalWidth,img.naturalHeight,SRC_CAP));}
          catch(e){reject(e);}
          URL.revokeObjectURL(url);
        };
        img.onerror=function(){URL.revokeObjectURL(url);reject(new Error("decode"));};
        img.src=url;
      });
    }
    if(typeof createImageBitmap==="function"){
      return createImageBitmap(file,{imageOrientation:"from-image"})
        .catch(function(){return createImageBitmap(file);})
        .then(function(bmp){
          var c=canvasFromSource(bmp,bmp.width,bmp.height,SRC_CAP);
          if(bmp.close)bmp.close();
          return c;
        })
        .catch(function(){return viaImage();});
    }
    return viaImage();
  }
  function isImageFile(f){
    if(f.type&&f.type.indexOf("image/")===0)return true;
    return /\.(jpe?g|png|webp|gif|bmp|avif|heic|heif)$/i.test(f.name||"");
  }
  function totalCount(){return d.pages.length+d.pending.length+(d.editor&&d.editor.isNew?1:0);}
  function intakeFiles(files,source){
    files=Array.prototype.slice.call(files||[]);
    if(!files.length)return;
    var errors=[],accepted=[];
    files.forEach(function(f){
      if(!isImageFile(f))errors.push("“"+f.name+"” is not an image file");
      else if(f.size>60*1024*1024)errors.push("“"+f.name+"” is larger than 60 MB");
      else accepted.push(f);
    });
    if(errors.length)say("Skipped: "+errors.join("; ")+".","err");
    if(!accepted.length)return;
    if(totalCount()+accepted.length>MAX_PAGES){
      var room=Math.max(0,MAX_PAGES-totalCount());
      say("This scanner holds up to "+MAX_PAGES+" pages — only the first "+room+" of those photos were taken.","err");
      accepted=accepted.slice(0,room);
      if(!accepted.length)return;
    }
    say("Reading "+accepted.length+" photo"+(accepted.length>1?"s":"")+"…");
    var chain=Promise.resolve(),added=0;
    accepted.forEach(function(f){
      chain=chain.then(function(){
        return decodeFile(f).then(function(canvas){
          d.pending.push({srcCanvas:canvas,name:f.name,source:source});
          added++;
        }).catch(function(){
          var heic=/\.(heic|heif)$/i.test(f.name||"")||/heic|heif/.test(f.type||"");
          say("“"+f.name+"” could not be read as an image."+(heic?" This browser cannot open HEIC photos — convert it to JPG first, or use Add photos and pick the JPG copy.":""),"err");
        });
      });
    });
    chain.then(function(){
      if(added&&!d.editor)openNextDraft();
      else if(added)say(added+" photo"+(added>1?"s":"")+" waiting — finish this page first.");
    });
  }
  $id("wScanFiles").addEventListener("change",function(){intakeFiles(this.files,"file");this.value="";});
  $id("wScanCamFile").addEventListener("change",function(){intakeFiles(this.files,"phone");this.value="";});

  /* ---------- camera ---------- */
  var video=$id("wScanVideo"),overlay=$id("wScanOverlay"),edgeLabel=$id("wScanEdgeLabel");
  function emphasizeFallback(){
    ["wScanCamFileLbl","wScanFilesLbl"].forEach(function(id){
      var el=$id(id);if(el)el.style.boxShadow="3px 3px 0 var(--ink)";
    });
  }
  function camError(err){
    var name=(err&&err.name)||"";
    if(name==="NotAllowedError"||name==="SecurityError")
      say("Camera permission was denied. Allow the camera in your browser's site settings and try again — or use “Take photo with phone camera” or “Add photos” below, which work just as well.","err");
    else if(name==="NotReadableError"||name==="AbortError")
      say("The camera is busy — another app or tab may be using it. Close that, then try again, or use “Take photo with phone camera” or “Add photos” below.","err");
    else if(name==="NotFoundError"||name==="OverconstrainedError")
      say("No camera was found on this device. Use “Add photos” below to scan from pictures you already have.","err");
    else
      say("The camera could not be opened ("+(name||"unknown error")+"). Use “Take photo with phone camera” or “Add photos” below instead.","err");
    emphasizeFallback();
  }
  function stopCamera(){
    if(d.overlayTimer){clearInterval(d.overlayTimer);d.overlayTimer=null;}
    if(d.stream){d.stream.getTracks().forEach(function(t){try{t.stop();}catch(e){}});d.stream=null;d.track=null;}
    d.torchOn=false;
    if(video)video.srcObject=null;
    var wrap=$id("wScanCamWrap");if(wrap)wrap.hidden=true;
    var btns=$id("wScanCamBtns");if(btns){btns.hidden=true;btns.style.display="none";}
    var open=$id("wScanOpen");if(open)open.disabled=false;
    var snap=$id("wScanSnap");if(snap){snap.disabled=true;snap.title="Open the camera first";}
    var torch=$id("wScanTorch");if(torch){torch.hidden=true;torch.setAttribute("aria-pressed","false");torch.textContent="Torch off";}
    if(overlay){var ctx=overlay.getContext("2d");ctx.clearRect(0,0,overlay.width,overlay.height);}
  }
  function drawOverlay(res,smallW,smallH){
    if(!overlay||!video.videoWidth)return;
    if(overlay.width!==video.videoWidth){overlay.width=video.videoWidth;overlay.height=video.videoHeight;}
    var ctx=overlay.getContext("2d");
    ctx.clearRect(0,0,overlay.width,overlay.height);
    if(!res||!res.corners){
      edgeLabel.textContent="Adjust corners after capture";
      return;
    }
    var sx=overlay.width/smallW,sy=overlay.height/smallH;
    ctx.beginPath();
    res.corners.forEach(function(p,i){
      if(i===0)ctx.moveTo(p.x*sx,p.y*sy);else ctx.lineTo(p.x*sx,p.y*sy);
    });
    ctx.closePath();
    ctx.lineWidth=Math.max(3,overlay.width/320);
    ctx.strokeStyle=res.flagged?"#d98a00":"#2e9e5b";
    ctx.setLineDash(res.flagged?[14,10]:[]);
    ctx.stroke();ctx.setLineDash([]);
    edgeLabel.textContent=res.flagged?"Adjust corners after capture":"Edges found — frame the page, then take the photo";
  }
  function startOverlay(){
    if(d.overlayTimer)clearInterval(d.overlayTimer);
    var tick=function(){
      if(d.dead||!d.stream||d.editor||!video.videoWidth||video.readyState<2)return;
      if(!engine()){edgeLabel.textContent="Adjust corners after capture";return;}
      try{
        var small=canvasFromSource(video,video.videoWidth,video.videoHeight,480);
        var res=engine().detectQuad(imgObjOf(small));
        if(res&&res.corners&&res.corners.length===4&&quadValid(res.corners))
          drawOverlay(res,small.width,small.height);
        else drawOverlay(null,small.width,small.height);
      }catch(e){edgeLabel.textContent="Adjust corners after capture";}
    };
    d.overlayTimer=setInterval(tick,400);
    if(typeof WIDGET!=="undefined")WIDGET.timers.push(d.overlayTimer);
    tick();
  }
  function gotStream(st){
    d.stream=st;d.track=st.getVideoTracks()[0]||null;
    video.srcObject=st;
    $id("wScanCamWrap").hidden=false;
    var cb=$id("wScanCamBtns");cb.hidden=false;cb.style.display="flex";
    $id("wScanOpen").disabled=true;
    var snap=$id("wScanSnap");snap.disabled=false;snap.title="";
    var torch=$id("wScanTorch");
    var caps=(d.track&&d.track.getCapabilities)?d.track.getCapabilities():{};
    if(caps&&caps.torch){torch.hidden=false;}
    var p=video.play();if(p&&p.catch)p.catch(function(){});
    say("Camera on — frame the page, then Take photo. The camera stops when you leave this tool.");
    startOverlay();
  }
  $id("wScanOpen").addEventListener("click",function(){
    if(!window.isSecureContext){
      say("The live camera needs a secure (https) page, and this page is not one. Use “Take photo with phone camera” or “Add photos” below instead.","err");
      emphasizeFallback();return;
    }
    if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){
      say("This browser cannot open a live camera here. Use “Take photo with phone camera” or “Add photos” below instead.","err");
      emphasizeFallback();return;
    }
    var ladder=[
      {video:{facingMode:{ideal:"environment"},width:{ideal:2560},height:{ideal:1440}},audio:false},
      {video:{facingMode:{ideal:"environment"},width:{ideal:1920},height:{ideal:1080}},audio:false},
      {video:true,audio:false}
    ];
    say("Opening the camera…");
    (function attempt(i){
      navigator.mediaDevices.getUserMedia(ladder[i]).then(gotStream).catch(function(err){
        var name=(err&&err.name)||"";
        var fatal=(name==="NotAllowedError"||name==="SecurityError"||name==="NotReadableError"||name==="AbortError");
        if(!fatal&&i<ladder.length-1)attempt(i+1);
        else camError(err);
      });
    })(0);
  });
  $id("wScanStop").addEventListener("click",function(){stopCamera();say("Camera stopped.");});
  $id("wScanTorch").addEventListener("click",function(){
    if(!d.track)return;
    var btn=this,next=!d.torchOn;
    d.track.applyConstraints({advanced:[{torch:next}]}).then(function(){
      d.torchOn=next;
      btn.setAttribute("aria-pressed",next?"true":"false");
      btn.textContent=next?"Torch on":"Torch off";
    }).catch(function(){say("The torch could not be switched on this device.","err");});
  });
  $id("wScanSnap").addEventListener("click",function(){
    if(!d.stream||!video.videoWidth){say("The camera is not ready yet.");return;}
    if(totalCount()>=MAX_PAGES){say("This scanner holds up to "+MAX_PAGES+" pages — build this PDF first, then scan more.","err");return;}
    var canvas=canvasFromSource(video,video.videoWidth,video.videoHeight,SRC_CAP);
    d.pending.push({srcCanvas:canvas,name:"camera photo",source:"camera"});
    if(!d.editor)openNextDraft();
  });

  /* ---------- corner editor ---------- */
  var CORNER_NAMES=["Top-left","Top-right","Bottom-right","Bottom-left"];
  function openNextDraft(){
    if(d.editor||!d.pending.length)return;
    var item=d.pending.shift();
    say("Finding the page edges…");
    engineWait(4000).then(function(){
      if(d.dead)return;
      var det=detectOn(item.srcCanvas);
      var flagged,corners;
      if(det&&det.corners){corners=det.corners;flagged=det.flagged;}
      else{corners=fullFrame(item.srcCanvas.width,item.srcCanvas.height,0.04);flagged=true;}
      openEditor({
        isNew:true,pageIndex:-1,srcCanvas:item.srcCanvas,name:item.name,source:item.source,
        corners:corners,filter:"clean",bright:PRESET.clean.b,contrast:PRESET.clean.c,
        rotation:0,flagged:flagged,engineOff:!engine()
      });
    });
  }
  function openEditor(ed){
    d.editor=ed;
    var host=$id("wScanEditor");
    var remaining=d.pending.length;
    var title=ed.isNew
      ?("Check the corners"+(remaining?" — "+(remaining+1)+" photos to check":""))
      :("Edit page "+(ed.pageIndex+1)+" corners");
    var discardLabel=ed.isNew?(ed.source==="camera"?"Retake":"Discard photo"):"Cancel edit";
    var filterBtns=FILTERS.map(function(f){
      return '<button type="button" class="act2" data-scan-filter="'+f[0]+'" aria-pressed="'+(ed.filter===f[0])+'" '
        +'style="flex:1 1 0;min-width:0;padding:8px 4px;display:flex;flex-direction:column;align-items:center;gap:6px;min-height:44px;border-radius:16px;font-size:.85rem">'
        +'<img data-scan-filter-thumb="'+f[0]+'" alt="" style="width:100%;max-width:84px;height:64px;object-fit:cover;border-radius:8px;border:2px solid var(--ink);background:var(--panel)">'
        +'<span>'+f[1]+'</span></button>';
    }).join("");
    host.innerHTML=
      '<div style="border:2px solid var(--ink);border-radius:16px;background:var(--panel);padding:14px;margin-top:14px;box-shadow:3px 3px 0 var(--ink)">'
     +'<h3 tabindex="-1" id="wScanEdTitle" style="margin:0 0 6px;outline:none">'+escH(title)+'</h3>'
     +'<p class="msg" id="wScanEdMsg" role="status" aria-live="polite" style="margin-top:0"></p>'
     +'<p class="msg" style="margin-top:0">Drag the four corner handles to the page edges. Arrow keys nudge a focused handle (Shift = faster).</p>'
     +'<div id="wScanStage" style="position:relative;max-width:640px;margin:10px auto;touch-action:none">'
     +'<canvas id="wScanStageCv" style="width:100%;display:block;border-radius:12px;border:2px solid var(--ink)"></canvas>'
     +'<svg id="wScanStageSvg" aria-hidden="true" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none" preserveAspectRatio="none">'
     +'<path id="wScanMask" fill="rgba(20,12,4,0.45)" fill-rule="evenodd"></path>'
     +'<polygon id="wScanQuadLine" fill="none" stroke="var(--accent)" stroke-width="3" vector-effect="non-scaling-stroke"></polygon>'
     +'</svg>'
     +CORNER_NAMES.map(function(n,i){
        return '<button type="button" data-scan-handle="'+i+'" aria-label="'+n+' corner. Drag, or use arrow keys to nudge." '
          +'style="position:absolute;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;background:transparent;border:0;padding:0;cursor:grab;touch-action:none;z-index:3">'
          +'<span style="display:block;width:22px;height:22px;margin:11px;border-radius:50%;background:var(--accent);border:3px solid #fff;box-shadow:0 0 0 2px var(--ink)"></span></button>';
      }).join("")
     +'<div id="wScanLoupe" hidden aria-hidden="true" style="position:absolute;width:104px;height:104px;border-radius:50%;border:3px solid var(--ink);overflow:hidden;pointer-events:none;z-index:4;background:#000;box-shadow:3px 3px 0 var(--ink)">'
     +'<canvas id="wScanLoupeCv" width="104" height="104" style="display:block"></canvas>'
     +'<span style="position:absolute;left:50%;top:0;bottom:0;width:2px;margin-left:-1px;background:var(--accent)"></span>'
     +'<span style="position:absolute;top:50%;left:0;right:0;height:2px;margin-top:-1px;background:var(--accent)"></span>'
     +'</div>'
     +'</div>'
     +'<div class="w-row" style="margin-top:4px">'
     +'<button type="button" class="act2" id="wScanFull">Use full photo</button>'
     +'<button type="button" class="act2" id="wScanRotateEd">Rotate 90°</button>'
     +'</div>'
     +'<p class="msg" style="font-weight:800;margin-bottom:4px">Look</p>'
     +'<div class="w-row" id="wScanFilters" style="margin-top:4px;align-items:stretch">'+filterBtns+'</div>'
     +(ed.engineOff?'<p class="msg" id="wScanFilterOff">Filters are off because edge detection could not load — the page will be cropped as-is. Brightness and contrast below still work.</p>':"")
     +(((d.pages.length+(ed.isNew?1:0))>=2)
        ?'<div class="w-row"><button type="button" class="act2" id="wScanApplyAll">Apply this look to all pages</button></div>':"")
     +'<div style="max-width:640px;margin:10px auto 0">'
     +'<label class="f" for="wScanBright">Brightness <span id="wScanBrightVal"></span></label>'
     +'<input type="range" id="wScanBright" min="-50" max="50" step="1" style="width:100%;min-height:44px">'
     +'<label class="f" for="wScanContrast">Contrast <span id="wScanContrastVal"></span></label>'
     +'<input type="range" id="wScanContrast" min="-50" max="50" step="1" style="width:100%;min-height:44px">'
     +'</div>'
     +'<p class="msg" style="font-weight:800;margin-bottom:4px">Preview</p>'
     +'<div id="wScanPrevWrap" style="max-width:260px;margin:0 auto;overflow:hidden;border-radius:12px;border:2px solid var(--ink);background:var(--panel)">'
     +'<img id="wScanPrev" alt="Preview of this page after straightening and filtering. Double-tap or double-click to zoom." style="width:100%;display:block;transition:transform .2s">'
     +'</div>'
     +'<p class="msg" style="text-align:center">Double-tap the preview to zoom.</p>'
     +'<div class="w-row">'
     +'<button type="button" class="act" id="wScanConfirm">Confirm page</button>'
     +'<button type="button" class="act2" id="wScanDiscard">'+discardLabel+'</button>'
     +'</div>'
     +'</div>';
    host.hidden=false;
    $id("wScanCapture").hidden=true;
    /* stage image */
    var stageCv=$id("wScanStageCv");
    var disp=canvasFromSource(ed.srcCanvas,ed.srcCanvas.width,ed.srcCanvas.height,1000);
    stageCv.width=disp.width;stageCv.height=disp.height;
    stageCv.getContext("2d").drawImage(disp,0,0);
    var svg=$id("wScanStageSvg");
    svg.setAttribute("viewBox","0 0 "+ed.srcCanvas.width+" "+ed.srcCanvas.height);
    var edMsg=$id("wScanEdMsg");
    function edSay(t){edMsg.textContent=t;}
    if(ed.flagged)edSay("We couldn't find the edges confidently — drag the corners to the page edges.");
    else edSay("Edges found. Drag any corner that looks off, then confirm.");
    if(ed.engineOff)edSay("Edge detection could not load, so the corners start at the full photo — drag them to the page edges.");

    var handles=Array.prototype.slice.call(host.querySelectorAll("[data-scan-handle]"));
    function paintStage(){
      var w=ed.srcCanvas.width,h=ed.srcCanvas.height;
      var pts=ed.corners.map(function(p){return p.x+","+p.y;}).join(" ");
      $id("wScanQuadLine").setAttribute("points",pts);
      $id("wScanMask").setAttribute("d","M0,0 H"+w+" V"+h+" H0 Z M"+ed.corners.map(function(p){return p.x+","+p.y;}).join(" L")+" Z");
      handles.forEach(function(btn,i){
        btn.style.left=(ed.corners[i].x/w*100)+"%";
        btn.style.top=(ed.corners[i].y/h*100)+"%";
      });
      var ok=quadValid(ed.corners)&&quadAreaFrac(ed.corners,w,h)>=0.01;
      var confirm=$id("wScanConfirm");
      confirm.disabled=!ok;
      confirm.title=ok?"":"Fix the corners first — they cross over each other or the page area is too small";
      if(!ok)edSay("Those corners cross over each other, so the page cannot be straightened. Drag them back so each corner sits on its own page corner.");
      return ok;
    }
    var previewTimer=null;
    function paintPreview(){
      if(d.editor!==ed)return;
      if(!quadValid(ed.corners))return;
      try{
        var base=warpCanvas(ed.srcCanvas,ed.corners,420);
        FILTERS.forEach(function(f){
          var thumb=host.querySelector('[data-scan-filter-thumb="'+f[0]+'"]');
          if(!thumb)return;
          var c=mkCanvas(base.width,base.height);
          c.getContext("2d").drawImage(base,0,0);
          c=filterCanvas(c,f[0]);
          var preset=PRESET[f[0]];
          c=adjustCanvas(c,f[0]===ed.filter?ed.bright:preset.b,f[0]===ed.filter?ed.contrast:preset.c);
          thumb.src=c.toDataURL("image/jpeg",0.7);
        });
        var prev=processCanvas(ed,640);
        $id("wScanPrev").src=prev.toDataURL("image/jpeg",0.8);
      }catch(e){}
    }
    function schedulePreview(){
      if(previewTimer)clearTimeout(previewTimer);
      previewTimer=setTimeout(paintPreview,120);
    }
    function paintFilters(){
      Array.prototype.forEach.call(host.querySelectorAll("[data-scan-filter]"),function(b){
        var on=b.getAttribute("data-scan-filter")===ed.filter;
        b.setAttribute("aria-pressed",on?"true":"false");
        b.style.boxShadow=on?"3px 3px 0 var(--ink)":"none";
        b.style.background=on?"var(--yellow-soft)":"";
      });
      $id("wScanBright").value=ed.bright;
      $id("wScanContrast").value=ed.contrast;
      $id("wScanBrightVal").textContent="("+(ed.bright>0?"+":"")+ed.bright+")";
      $id("wScanContrastVal").textContent="("+(ed.contrast>0?"+":"")+ed.contrast+")";
    }
    /* dragging + loupe */
    var loupe=$id("wScanLoupe"),loupeCv=$id("wScanLoupeCv"),stage=$id("wScanStage");
    function paintLoupe(p){
      var r=stage.getBoundingClientRect();
      var cx=p.x/ed.srcCanvas.width*r.width,cy=p.y/ed.srcCanvas.height*r.height;
      var lx=Math.max(0,Math.min(r.width-104,cx-52));
      var ly=cy-128;if(ly<0)ly=cy+24;
      loupe.style.left=lx+"px";loupe.style.top=ly+"px";
      var span=Math.max(ed.srcCanvas.width,ed.srcCanvas.height)*0.16;
      var ctx=loupeCv.getContext("2d");
      ctx.fillStyle="#000";ctx.fillRect(0,0,104,104);
      ctx.drawImage(ed.srcCanvas,p.x-span/2,p.y-span/2,span,span,0,0,104,104);
    }
    handles.forEach(function(btn,i){
      btn.addEventListener("pointerdown",function(e){
        e.preventDefault();
        try{btn.setPointerCapture(e.pointerId);}catch(err){}
        loupe.hidden=false;paintLoupe(ed.corners[i]);
        function move(ev){
          var r=stage.getBoundingClientRect();
          if(!r.width||!r.height)return;
          var x=(ev.clientX-r.left)/r.width*ed.srcCanvas.width;
          var y=(ev.clientY-r.top)/r.height*ed.srcCanvas.height;
          ed.corners[i]={
            x:Math.max(0,Math.min(ed.srcCanvas.width,x)),
            y:Math.max(0,Math.min(ed.srcCanvas.height,y))
          };
          paintStage();paintLoupe(ed.corners[i]);
        }
        function up(){
          btn.removeEventListener("pointermove",move);
          btn.removeEventListener("pointerup",up);
          btn.removeEventListener("pointercancel",up);
          loupe.hidden=true;
          if(paintStage())schedulePreview();
        }
        btn.addEventListener("pointermove",move);
        btn.addEventListener("pointerup",up);
        btn.addEventListener("pointercancel",up);
      });
      btn.addEventListener("keydown",function(e){
        var step=(e.shiftKey?0.02:0.002)*Math.max(ed.srcCanvas.width,ed.srcCanvas.height);
        var dx=0,dy=0;
        if(e.key==="ArrowLeft")dx=-step;
        else if(e.key==="ArrowRight")dx=step;
        else if(e.key==="ArrowUp")dy=-step;
        else if(e.key==="ArrowDown")dy=step;
        else return;
        e.preventDefault();
        ed.corners[i]={
          x:Math.max(0,Math.min(ed.srcCanvas.width,ed.corners[i].x+dx)),
          y:Math.max(0,Math.min(ed.srcCanvas.height,ed.corners[i].y+dy))
        };
        if(paintStage())schedulePreview();
      });
    });
    $id("wScanFull").addEventListener("click",function(){
      ed.corners=fullFrame(ed.srcCanvas.width,ed.srcCanvas.height,0);
      edSay("Corners reset to the full photo.");
      if(paintStage())schedulePreview();
    });
    $id("wScanRotateEd").addEventListener("click",function(){
      ed.rotation=(ed.rotation+90)%360;
      edSay("Page will be rotated "+ed.rotation+"°.");
      schedulePreview();
    });
    Array.prototype.forEach.call(host.querySelectorAll("[data-scan-filter]"),function(b){
      b.addEventListener("click",function(){
        ed.filter=b.getAttribute("data-scan-filter");
        ed.bright=PRESET[ed.filter].b;ed.contrast=PRESET[ed.filter].c;
        paintFilters();schedulePreview();
        if(ed.engineOff)edSay("Filters are off because edge detection could not load — this choice is saved but will not change the page until the engine loads.");
      });
    });
    var applyAll=$id("wScanApplyAll");
    if(applyAll)applyAll.addEventListener("click",function(){
      var chain=Promise.resolve();
      d.pages.forEach(function(p){
        p.filter=ed.filter;p.bright=ed.bright;p.contrast=ed.contrast;p.cache={};
        chain=chain.then(function(){return refreshThumb(p);});
      });
      chain.then(function(){renderQueue();edSay("Applied "+FILTER_LABEL[ed.filter]+" to all "+d.pages.length+" pages.");});
    });
    $id("wScanBright").addEventListener("input",function(){
      ed.bright=parseInt(this.value,10)||0;paintFilters();schedulePreview();
    });
    $id("wScanContrast").addEventListener("input",function(){
      ed.contrast=parseInt(this.value,10)||0;paintFilters();schedulePreview();
    });
    var zoomed=false;
    $id("wScanPrevWrap").addEventListener("dblclick",function(e){
      var img=$id("wScanPrev"),r=this.getBoundingClientRect();
      zoomed=!zoomed;
      if(zoomed){
        img.style.transformOrigin=((e.clientX-r.left)/r.width*100)+"% "+((e.clientY-r.top)/r.height*100)+"%";
        img.style.transform="scale(2.5)";
      }else img.style.transform="";
    });
    $id("wScanDiscard").addEventListener("click",function(){
      closeEditor();
      if(ed.isNew)say(ed.source==="camera"?"Photo discarded — take another when ready.":"Photo discarded.");
      else say("Edit cancelled — page "+(ed.pageIndex+1)+" unchanged.");
      openNextDraft();
    });
    $id("wScanConfirm").addEventListener("click",function(){
      if(!quadValid(ed.corners))return;
      var btn=this;btn.disabled=true;
      var page;
      if(ed.isNew){
        page={id:++d.seq,srcCanvas:ed.srcCanvas,name:ed.name,cache:{}};
        d.pages.push(page);
      }else{
        page=d.pages[ed.pageIndex];
        page.srcCanvas=ed.srcCanvas;page.name=ed.name;
        page.cache={};
      }
      page.corners=ed.corners.map(function(p){return {x:p.x,y:p.y};});
      page.filter=ed.filter;page.bright=ed.bright;page.contrast=ed.contrast;
      page.rotation=ed.rotation;
      refreshThumb(page).then(function(){
        closeEditor();renderQueue();
        say(d.pages.length+" page"+(d.pages.length>1?"s":"")+" ready — add more, or build the PDF below.");
        openNextDraft();
      }).catch(function(){
        btn.disabled=false;
        edSay("That page could not be processed — try different corners.");
      });
    });
    paintStage();paintFilters();paintPreview();
    var titleEl=$id("wScanEdTitle");
    if(titleEl)titleEl.focus();
    try{host.scrollIntoView({block:"start",behavior:"smooth"});}catch(e){}
  }
  function closeEditor(){
    d.editor=null;
    var host=$id("wScanEditor");
    host.hidden=true;host.innerHTML="";
    $id("wScanCapture").hidden=false;
  }

  /* ---------- page queue ---------- */
  function mode(){var r=document.querySelector('input[name="wScanMode"]:checked');return r?r.value:"searchable";}
  function qualityKey(){var s=$id("wScanQuality");return s?s.value:"balanced";}
  function closeMenu(){
    if(d.menuEl){d.menuEl.remove();d.menuEl=null;}
    document.removeEventListener("click",menuOutside,true);
    document.removeEventListener("keydown",menuKeys,true);
  }
  function menuOutside(e){if(d.menuEl&&!d.menuEl.contains(e.target))closeMenu();}
  function menuKeys(e){if(e.key==="Escape")closeMenu();}
  function openMenu(card,i){
    closeMenu();
    var menu=document.createElement("div");
    menu.setAttribute("role","menu");
    menu.setAttribute("aria-label","Page "+(i+1)+" actions");
    menu.style.cssText="position:absolute;left:8px;top:8px;z-index:6;background:var(--panel);color:var(--ink);border:2px solid var(--ink);border-radius:12px;box-shadow:3px 3px 0 var(--ink);padding:6px;display:flex;flex-direction:column;gap:2px;min-width:170px";
    [["Edit corners","edit"],["Duplicate page","dup"],["Replace page…","replace"],["Rotate 90°","rotate"],["Move earlier","left"],["Move later","right"],["Delete page","del"]]
    .forEach(function(pair){
      var b=document.createElement("button");
      b.type="button";b.className="act2";b.textContent=pair[0];
      b.setAttribute("role","menuitem");
      b.style.cssText="text-align:left;min-height:44px;background:var(--panel);color:var(--ink);border:var(--border);border-radius:999px;font-weight:700;cursor:pointer;padding:6px 12px";
      b.addEventListener("click",function(){closeMenu();pageAction(pair[1],i);});
      menu.appendChild(b);
    });
    card.appendChild(menu);d.menuEl=menu;
    setTimeout(function(){
      document.addEventListener("click",menuOutside,true);
      document.addEventListener("keydown",menuKeys,true);
      var first=menu.querySelector("button");if(first)first.focus();
    },0);
  }
  function pageAction(action,i){
    var p=d.pages[i];if(!p)return;
    if(action==="del"){
      if(p.thumbUrl)URL.revokeObjectURL(p.thumbUrl);
      d.pages.splice(i,1);renderQueue();
      say(d.pages.length?d.pages.length+" page(s) left.":"No pages yet — open the camera, take a photo, or add photos.");
    }else if(action==="left"&&i>0){
      d.pages.splice(i,1);d.pages.splice(i-1,0,p);renderQueue();
      say("Page moved to position "+i+".");
    }else if(action==="right"&&i<d.pages.length-1){
      d.pages.splice(i,1);d.pages.splice(i+1,0,p);renderQueue();
      say("Page moved to position "+(i+2)+".");
    }else if(action==="rotate"){
      p.rotation=(p.rotation+90)%360;p.cache={};
      refreshThumb(p).then(renderQueue);
      say("Page "+(i+1)+" rotated to "+p.rotation+"°.");
    }else if(action==="dup"){
      if(d.pages.length>=MAX_PAGES){say("This scanner holds up to "+MAX_PAGES+" pages — delete one before duplicating.");return;}
      var copy={id:++d.seq,srcCanvas:p.srcCanvas,name:p.name,cache:{},
        corners:p.corners.map(function(c){return {x:c.x,y:c.y};}),
        filter:p.filter,bright:p.bright,contrast:p.contrast,rotation:p.rotation};
      d.pages.splice(i+1,0,copy);
      refreshThumb(copy).then(renderQueue);
      say("Page "+(i+1)+" duplicated — the copy is page "+(i+2)+". Edit its corners or filter independently.");
    }else if(action==="replace"){
      var inp=document.createElement("input");
      inp.type="file";inp.accept="image/*";inp.hidden=true;
      document.body.appendChild(inp);
      inp.addEventListener("change",function(){
        var f=inp.files&&inp.files[0];inp.remove();
        if(!f)return;
        if(!isImageFile(f)){say("\u201c"+f.name+"\u201d is not an image file — page "+(i+1)+" unchanged.","err");return;}
        if(f.size>60*1024*1024){say("\u201c"+f.name+"\u201d is larger than 60 MB — page "+(i+1)+" unchanged.","err");return;}
        decodeFile(f).then(function(canvas){
          openEditor({isNew:false,pageIndex:i,srcCanvas:canvas,name:f.name,source:"replace",
            corners:fullFrame(canvas.width,canvas.height,0.02),
            filter:p.filter,bright:p.bright,contrast:p.contrast,rotation:0,
            flagged:false,engineOff:!engine()});
          say("Replacing page "+(i+1)+" — check the corners, then confirm. Discard keeps the old page.");
        }).catch(function(){
          say("\u201c"+f.name+"\u201d could not be read as an image — page "+(i+1)+" unchanged.","err");
        });
      });
      inp.click();
    }else if(action==="edit"){
      openEditor({
        isNew:false,pageIndex:i,srcCanvas:p.srcCanvas,name:p.name,source:"edit",
        corners:p.corners.map(function(c){return {x:c.x,y:c.y};}),
        filter:p.filter,bright:p.bright,contrast:p.contrast,rotation:p.rotation,
        flagged:false,engineOff:!engine()
      });
    }
  }
  function renderQueue(){
    var wrap=$id("wScanQueueWrap"),list=$id("wScanPages");
    var n=d.pages.length;
    wrap.hidden=!n;
    var q=QUALITY[qualityKey()];
    var est=0;d.pages.forEach(function(p){est+=(p.thumbSize||0)*q.est;});
    $id("wScanCount").textContent=n
      ?(n+" page"+(n>1?"s":"")+" ready"+(n>=MAX_PAGES?" — that is the "+MAX_PAGES+"-page limit":"")
        +". Drag a page to reorder, or use its Move buttons. Long-press or right-click a page for more actions.")
      :"";
    $id("wScanEst").textContent=n
      ?("Estimated PDF size at "+q.label+" quality: about "+fmtB(est+4096)+". The real size depends on how busy each page is.")
      :"";
    var build=$id("wScanBuild"),jpgs=$id("wScanJpgs");
    build.disabled=!n||d.busy;
    build.textContent=n
      ?((mode()==="searchable"?"Build searchable PDF":"Build PDF")+" ("+n+" page"+(n>1?"s":"")+")")
      :"Build PDF";
    jpgs.disabled=!n||d.busy;
    jpgs.textContent=n===1?"Download JPG":"Download JPGs";
    $id("wScanExportHint").textContent=!n
      ?"Add at least one page first."
      :(d.lastPdf?"Your PDF is ready in the Download bar below. Building again replaces it with the current pages and settings."
                 :"Build the PDF, or download the pages as JPGs. Nothing is uploaded either way.");
    var bwWarn=$id("wScanBwWarn");
    bwWarn.hidden=!(mode()==="searchable"&&d.pages.some(function(p){return p.filter==="bw";}));
    var langWrap=$id("wScanLangWrap");
    if(langWrap)langWrap.hidden=mode()!=="searchable";
    var langSel=$id("wScanLang");if(langSel)langSel.disabled=d.busy;
    Array.prototype.forEach.call(document.querySelectorAll('input[name="wScanMode"]'),function(r){
      r.disabled=d.busy;
    });
    var manyWarn=$id("wScanManyWarn");
    if(manyWarn){
      var showMany=mode()==="searchable"&&n>10;
      manyWarn.hidden=!showMany;
      if(showMany)manyWarn.textContent="OCR runs page by page on this device and can take roughly 10–60 seconds per page, so "+n+" pages may take several minutes. You can cancel OCR while it runs and still keep the image-only PDF.";
    }
    list.innerHTML="";
    d.pages.forEach(function(p,i){
      var card=document.createElement("div");
      card.className="dchip";
      card.draggable=true;
      card.setAttribute("aria-label","Page "+(i+1)+" of "+n+", "+FILTER_LABEL[p.filter]);
      card.style.cssText="position:relative;flex:1 1 118px;max-width:176px;flex-direction:column;align-items:stretch;border-radius:14px;padding:8px;gap:6px";
      card.innerHTML=
        '<img alt="Page '+(i+1)+' preview" src="'+p.thumbUrl+'" draggable="false" '
       +'style="width:100%;height:150px;object-fit:contain;border-radius:10px;border:2px solid var(--ink);background:var(--panel)">'
       +'<span>Page '+(i+1)+' <span class="dsize">'+escH(FILTER_LABEL[p.filter])+" · about "+fmtB((p.thumbSize||0)*q.est)+'</span></span>'
       +'<span style="display:flex;flex-wrap:wrap;gap:4px">'
       +'<button type="button" class="act2" data-act="edit" style="background:var(--panel);color:var(--ink);border:var(--border);border-radius:999px;font-weight:700;cursor:pointer;flex:1 1 60px;min-height:44px;padding:6px 4px" aria-label="Edit corners of page '+(i+1)+'">Edit corners</button>'
       +'<button type="button" class="act2" data-act="rotate" style="background:var(--panel);color:var(--ink);border:var(--border);border-radius:999px;font-weight:700;cursor:pointer;flex:1 1 60px;min-height:44px;padding:6px 4px" aria-label="Rotate page '+(i+1)+' by 90 degrees">Rotate</button>'
       +'<button type="button" class="act2" data-act="left" style="background:var(--panel);color:var(--ink);border:var(--border);border-radius:999px;font-weight:700;cursor:pointer;flex:1 1 44px;min-height:44px;padding:6px 4px" aria-label="Move page '+(i+1)+' earlier" '+(i===0?'disabled title="Already the first page"':"")+'>Move ←</button>'
       +'<button type="button" class="act2" data-act="right" style="background:var(--panel);color:var(--ink);border:var(--border);border-radius:999px;font-weight:700;cursor:pointer;flex:1 1 44px;min-height:44px;padding:6px 4px" aria-label="Move page '+(i+1)+' later" '+(i===n-1?'disabled title="Already the last page"':"")+'>Move →</button>'
       +'<button type="button" class="act2" data-act="dup" style="background:var(--panel);color:var(--ink);border:var(--border);border-radius:999px;font-weight:700;cursor:pointer;flex:1 1 70px;min-height:44px;padding:6px 4px" aria-label="Duplicate page '+(i+1)+'">Duplicate</button>'
       +'<button type="button" class="act2" data-act="replace" style="background:var(--panel);color:var(--ink);border:var(--border);border-radius:999px;font-weight:700;cursor:pointer;flex:1 1 70px;min-height:44px;padding:6px 4px" aria-label="Replace page '+(i+1)+' with a new photo">Replace</button>'
       +'<button type="button" class="act2" data-act="del" style="background:var(--panel);color:var(--ink);border:var(--border);border-radius:999px;font-weight:700;cursor:pointer;flex:1 1 60px;min-height:44px;padding:6px 4px" aria-label="Delete page '+(i+1)+'">Delete</button>'
       +'</span>';
      Array.prototype.forEach.call(card.querySelectorAll("[data-act]"),function(b){
        b.addEventListener("click",function(){pageAction(b.getAttribute("data-act"),i);});
      });
      card.addEventListener("dragstart",function(e){
        d.dragIdx=i;
        if(e.dataTransfer){e.dataTransfer.effectAllowed="move";try{e.dataTransfer.setData("text/plain",String(i));}catch(err){}}
      });
      card.addEventListener("dragover",function(e){if(d.dragIdx>=0)e.preventDefault();});
      card.addEventListener("drop",function(e){
        e.preventDefault();
        var from=d.dragIdx;d.dragIdx=-1;
        if(from<0||from===i)return;
        var moved=d.pages.splice(from,1)[0];
        d.pages.splice(i,0,moved);
        renderQueue();
        say("Page moved to position "+(i+1)+".");
      });
      card.addEventListener("dragend",function(){d.dragIdx=-1;});
      card.addEventListener("contextmenu",function(e){e.preventDefault();openMenu(card,i);});
      var pressTimer=null;
      card.addEventListener("pointerdown",function(e){
        if(e.pointerType==="mouse")return;
        pressTimer=setTimeout(function(){openMenu(card,i);},550);
      });
      ["pointerup","pointercancel","pointermove"].forEach(function(ev){
        card.addEventListener(ev,function(){if(pressTimer){clearTimeout(pressTimer);pressTimer=null;}});
      });
      list.appendChild(card);
    });
  }
  Array.prototype.forEach.call(document.querySelectorAll('input[name="wScanMode"]'),function(r){
    r.addEventListener("change",renderQueue);
  });
  var langSelect=$id("wScanLang");
  if(langSelect){
    if(window.__scanPdfOcrLang)langSelect.value=window.__scanPdfOcrLang;
    langSelect.addEventListener("change",function(){
      window.__scanPdfOcrLang=langSelect.value;
      renderQueue();
    });
  }
  $id("wScanQuality").addEventListener("change",renderQueue);
  $id("wScanPageSize").addEventListener("change",function(){d.lastPdf=null;updateShare();renderQueue();});

  /* ---------- export ---------- */
  function fileName(){
    var raw=(nameIn&&nameIn.value||"").trim().replace(/[\\/:*?"<>|]/g,"-");
    if(!raw)raw=todayName();
    if(!/\.pdf$/i.test(raw))raw+=".pdf";
    return raw;
  }
  function pageBlob(p,qk){
    if(p.cache&&p.cache[qk])return Promise.resolve(p.cache[qk]);
    var q=QUALITY[qk];
    var canvas=processCanvas(p,q.maxDim);
    return canvasBlob(canvas,q.jpeg).then(function(blob){
      if(!blob)throw new Error("A page could not be encoded as JPEG.");
      var out={blob:blob,w:canvas.width,h:canvas.height};
      p.cache=p.cache||{};p.cache[qk]=out;
      return out;
    });
  }
  function filterSummary(){
    var counts={};
    d.pages.forEach(function(p){counts[p.filter]=(counts[p.filter]||0)+1;});
    return FILTERS.filter(function(f){return counts[f[0]];})
      .map(function(f){return f[1]+" ×"+counts[f[0]];}).join(", ");
  }
  function updateShare(){
    var btn=$id("wScanShare");
    var supported=false;
    try{
      supported=!!(navigator.share&&navigator.canShare&&
        navigator.canShare({files:[new File(["x"],"scan.pdf",{type:"application/pdf"})]}));
    }catch(e){supported=false;}
    btn.hidden=!supported;
    btn.disabled=!d.lastPdf;
    btn.title=d.lastPdf?"Share "+d.lastPdf.name:"Build the PDF first, then share it";
  }
  $id("wScanShare").addEventListener("click",function(){
    if(!d.lastPdf)return;
    var file;
    try{file=new File([d.lastPdf.blob],d.lastPdf.name,{type:"application/pdf"});}
    catch(e){say("Sharing is not available in this browser — use the Download button instead.","err");return;}
    navigator.share({files:[file],title:d.lastPdf.name}).catch(function(err){
      if(err&&err.name!=="AbortError")say("Sharing did not work — use the Download button instead.","err");
    });
  });
  /* ---------- OCR (Searchable mode) ----------
     Same engine and loading pattern as the OCR tools (app-part-10/11):
     Tesseract.js 5.0.5 from jsDelivr, normally already loaded globally by
     index.html; if that script failed (offline first visit) we re-request
     the exact same URL once. Worker, WASM core and the chosen language's
     traineddata then download from the same CDN on first OCR use and are
     cached by the browser (Tesseract caches language data in IndexedDB).
     Recognition itself is on-device; photos and text are never uploaded.
     There is no language auto-detect: Tesseract's OSD only reports script
     and orientation, not which of these languages a page is in, so the
     user picks (English by default, remembered in memory for this tab). */
  var OCR_LANG_LABEL={eng:"English",hin:"Hindi",tam:"Tamil",tel:"Telugu",kan:"Kannada",
    mal:"Malayalam",ben:"Bengali",mar:"Marathi",guj:"Gujarati",pan:"Punjabi",urd:"Urdu",
    ara:"Arabic",spa:"Spanish",fra:"French",deu:"German",por:"Portuguese",ita:"Italian",
    nld:"Dutch",rus:"Russian",jpn:"Japanese",kor:"Korean",chi_sim:"Chinese (Simplified)"};
  function ocrLang(){var s=$id("wScanLang");return (s&&s.value)||"eng";}
  function setProgress(pct,stage,showCancel){
    var wrap=$id("wScanProgress");if(!wrap)return;
    wrap.hidden=false;
    pct=Math.max(0,Math.min(100,Math.round(pct)));
    var bar=$id("wScanBar");if(bar)bar.style.width=pct+"%";
    var bw=$id("wScanBarWrap");if(bw)bw.setAttribute("aria-valuenow",String(pct));
    var st=$id("wScanStage");if(st&&stage)st.textContent=stage;
    var c=$id("wScanCancelOcr");if(c)c.hidden=!showCancel;
  }
  function hideProgress(){var w=$id("wScanProgress");if(w)w.hidden=true;}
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
  var OCR_CANCELLED={scanOcrCancelled:true};
  function raceCancel(promise){
    return Promise.race([promise,d.ocrCancelPromise]);
  }
  $id("wScanCancelOcr").addEventListener("click",function(){
    if(!d.busy||d.ocrCancelled)return;
    d.ocrCancelled=true;
    setProgress(parseInt(($id("wScanBarWrap")||{}).getAttribute&&$id("wScanBarWrap").getAttribute("aria-valuenow"),10)||0,
      "Cancelling OCR — the image-only PDF will still be built…",false);
    say("OCR cancelled — building the image-only PDF instead.");
    if(d.ocrWorker&&d.ocrWorker.terminate){
      try{var tp=d.ocrWorker.terminate();if(tp&&tp.catch)tp.catch(function(){});}catch(e){}
    }
    if(d.ocrCancelResolve)d.ocrCancelResolve(OCR_CANCELLED);
  });
  function wordsFromOcrData(data){
    var words=[];
    function push(w){
      if(!w)return;
      var text=String(w.text||"").trim();
      var b=w.bbox;
      if(!text||!b||!isFinite(b.x0)||!isFinite(b.y0)||!isFinite(b.x1)||!isFinite(b.y1))return;
      words.push({text:text,bbox:{x0:b.x0,y0:b.y0,x1:b.x1,y1:b.y1},
                  confidence:(typeof w.confidence==="number")?w.confidence:null});
    }
    if(data&&Array.isArray(data.words)&&data.words.length)data.words.forEach(push);
    else if(data&&Array.isArray(data.blocks)){
      data.blocks.forEach(function(block){
        (block.paragraphs||[]).forEach(function(par){
          (par.lines||[]).forEach(function(line){(line.words||[]).forEach(push);});
        });
      });
    }
    if(!words.length&&data&&typeof data.tsv==="string"){
      data.tsv.split("\n").slice(1).forEach(function(row){
        var c=row.split("\t");
        if(c.length<12||c[0]!=="5")return;
        var text=(c[11]||"").trim();if(!text)return;
        var left=+c[6],top=+c[7],w=+c[8],h=+c[9];
        if(!isFinite(left+top+w+h))return;
        words.push({text:text,bbox:{x0:left,y0:top,x1:left+w,y1:top+h},
                    confidence:isFinite(+c[10])?+c[10]:null});
      });
    }
    return words;
  }
  /* Invisible Unicode text layer. Standard PDF fonts (Helvetica/WinAnsi)
     cannot encode Hindi/Tamil/Telugu/etc., so words are written with a
     Type0/CID font whose ToUnicode map carries the real characters; the
     glyphs are never rendered (text rendering mode 3), so no embedded
     font is needed for find/select/copy to return the OCR text. Falls
     back to the existing tools' Helvetica + opacity 0 approach if the
     low-level pdf-lib objects are unavailable. */
  function buildUnicodeFont(doc,allWords){
    try{
      if(!PDFLib.PDFName||!PDFLib.PDFString||!doc.context||!doc.context.flateStream)return null;
      var cidByChar={},chars=[];
      allWords.forEach(function(w){
        var text=w.text,i=0;
        while(i<text.length){
          var cp=text.codePointAt(i),ch=String.fromCodePoint(cp);
          i+=ch.length;
          if(!cidByChar[ch]){cidByChar[ch]=chars.length+1;chars.push(ch);}
        }
      });
      if(!chars.length||chars.length>65000)return null;
      function hex(n,len){var s=n.toString(16).toUpperCase();while(s.length<len)s="0"+s;return s;}
      function utf16Hex(ch){
        var s="";for(var i=0;i<ch.length;i++)s+=hex(ch.charCodeAt(i),4);return s;
      }
      var cmap="/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n"
        +"/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n"
        +"/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n"
        +"1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n";
      for(var start=0;start<chars.length;start+=100){
        var slice=chars.slice(start,start+100);
        cmap+=slice.length+" beginbfchar\n";
        slice.forEach(function(ch,j){
          cmap+="<"+hex(start+j+1,4)+"> <"+utf16Hex(ch)+">\n";
        });
        cmap+="endbfchar\n";
      }
      cmap+="endcmap\nCMapName currentdict /CMap defineresource pop\nend\nend\n";
      var cmapRef=doc.context.register(doc.context.flateStream(cmap));
      var descriptorRef=doc.context.register(doc.context.obj({
        Type:"FontDescriptor",FontName:"StackpileOCR",Flags:4,
        FontBBox:[-100,-300,1200,1000],ItalicAngle:0,
        Ascent:800,Descent:-200,CapHeight:700,StemV:80
      }));
      var descendantRef=doc.context.register(doc.context.obj({
        Type:"Font",Subtype:"CIDFontType2",BaseFont:"StackpileOCR",
        CIDSystemInfo:{Registry:PDFLib.PDFString.of("Adobe"),
                       Ordering:PDFLib.PDFString.of("Identity"),Supplement:0},
        FontDescriptor:descriptorRef,CIDToGIDMap:"Identity",DW:500
      }));
      var fontRef=doc.context.register(doc.context.obj({
        Type:"Font",Subtype:"Type0",BaseFont:"StackpileOCR",
        Encoding:"Identity-H",DescendantFonts:[descendantRef],ToUnicode:cmapRef
      }));
      return {ref:fontRef,encode:function(text){
        var out="",i=0;
        while(i<text.length){
          var cp=text.codePointAt(i),ch=String.fromCodePoint(cp);
          i+=ch.length;
          out+=hex(cidByChar[ch]||0,4);
        }
        return out;
      }};
    }catch(e){return null;}
  }
  function drawInvisibleWords(doc,page,words,rect,imgW,imgH,unicodeFont,fallbackFont){
    var sx=rect.w/imgW,sy=rect.h/imgH,placed=0;
    var clean=words.map(function(w){
      return {text:w.text.replace(/[\u0000-\u001F\u007F]/g,"").trim(),bbox:w.bbox};
    }).filter(function(w){return w.text&&w.bbox.x1>w.bbox.x0&&w.bbox.y1>w.bbox.y0;});
    if(unicodeFont&&page.node&&typeof page.node.addContentStream==="function"){
      try{
        var resources=page.node.Resources();
        if(!resources){
          resources=doc.context.obj({});
          page.node.set(PDFLib.PDFName.of("Resources"),resources);
        }
        var fontDict=resources.lookup(PDFLib.PDFName.of("Font"));
        if(!fontDict){
          fontDict=doc.context.obj({});
          resources.set(PDFLib.PDFName.of("Font"),fontDict);
        }
        fontDict.set(PDFLib.PDFName.of("FscanOcr"),unicodeFont.ref);
        var ops=[];
        clean.forEach(function(w){
          var fs=Math.max(4,(w.bbox.y1-w.bbox.y0)*sy);
          var x=rect.x+w.bbox.x0*sx;
          var y=rect.y+rect.h-w.bbox.y1*sy;
          var widthPt=Math.max(1,(w.bbox.x1-w.bbox.x0)*sx);
          var estWidth=Math.max(1,fs*0.5*w.text.length);
          var tz=Math.max(10,Math.min(500,widthPt/estWidth*100));
          ops.push("BT /FscanOcr "+fs.toFixed(2)+" Tf 3 Tr "+tz.toFixed(1)+" Tz 1 0 0 1 "
            +x.toFixed(2)+" "+y.toFixed(2)+" Tm <"+unicodeFont.encode(w.text)+"> Tj ET");
          placed++;
        });
        if(ops.length){
          var ref=doc.context.register(doc.context.flateStream(ops.join("\n")));
          page.node.addContentStream(ref);
        }
        return placed;
      }catch(e){placed=0;/* fall through to Helvetica */}
    }
    if(!fallbackFont)return 0;
    clean.forEach(function(w){
      var t=(typeof pdfSafeText==="function")
        ?pdfSafeText(w.text).trim()
        :w.text.replace(/[^\x20-\x7E\xA0-\xFF]/g,"").trim();
      if(!t)return;
      var fs=Math.max(4,(w.bbox.y1-w.bbox.y0)*sy);
      try{
        page.drawText(t,{x:rect.x+w.bbox.x0*sx,y:rect.y+rect.h-w.bbox.y1*sy,
          size:fs,font:fallbackFont,color:PDFLib.rgb(1,1,1),opacity:0});
        placed++;
      }catch(e){}
    });
    return placed;
  }
  /* OCR every page sequentially on the exact filtered image the user saw
     (re-rendered at OCR resolution, at least 2000px on the long side even
     when the PDF quality is Smaller). Never throws for OCR problems: the
     caller still builds the image-only PDF and reports what happened. */
  async function runOcr(qk,lang){
    var total=d.pages.length;
    var out={perPage:[],failed:[],cancelled:false,engineError:null,
             totalWords:0,confWeighted:0,confWords:0,pageConfSum:0,pageConfCount:0,
             textParts:[]};
    var label=OCR_LANG_LABEL[lang]||lang;
    var ctx={page:0};
    function logger(m){
      if(!m||d.ocrCancelled)return;
      var status=String(m.status||""),prog=(typeof m.progress==="number")?m.progress:0;
      if(status.indexOf("recognizing")>=0||status.indexOf("recognising")>=0){
        setProgress(25+((Math.max(1,ctx.page)-1+prog)/total)*65,
          "OCR page "+Math.max(1,ctx.page)+" of "+total+" ("+label+")…",true);
      }else if(status.indexOf("language")>=0){
        setProgress(14+prog*8,"Downloading "+label+" language data (once, then cached)…",true);
      }else if(status){
        setProgress(10+prog*4,"Loading OCR engine…",true);
      }
    }
    setProgress(8,"Loading OCR engine and "+label+" language data — first use downloads a few MB, then your browser caches them. Recognition stays on this device.",true);
    var T=await raceCancel(loadTesseract());
    if(T===OCR_CANCELLED||d.ocrCancelled){out.cancelled=true;return out;}
    if(!T){
      out.engineError="The OCR engine could not be downloaded (you may be offline).";
      return out;
    }
    var worker=null;
    if(typeof T.createWorker==="function"){
      try{
        var created=T.createWorker(lang,undefined,{logger:logger,
          errorHandler:function(){}});
        created.then(function(w){
          if(d.ocrCancelled&&w&&w.terminate){try{w.terminate();}catch(e){}}
        },function(){});
        worker=await raceCancel(created);
      }catch(e){
        if(d.ocrCancelled){out.cancelled=true;return out;}
        out.engineError="The OCR engine or "+label+" language data could not be loaded"
          +(e&&e.message?" ("+String(e.message).slice(0,120)+")":"")+".";
        return out;
      }
      if(worker===OCR_CANCELLED||d.ocrCancelled){
        out.cancelled=true;
        if(worker&&worker!==OCR_CANCELLED&&worker.terminate){
          try{worker.terminate();}catch(e){}
        }
        return out;
      }
      d.ocrWorker=worker;
    }
    var ocrDim=Math.min(2600,Math.max(2000,QUALITY[qk].maxDim));
    try{
      for(var i=0;i<total;i++){
        if(d.ocrCancelled){out.cancelled=true;break;}
        ctx.page=i+1;
        setProgress(25+(i/total)*65,"OCR page "+(i+1)+" of "+total+" ("+label+")…",true);
        say("OCR page "+(i+1)+" of "+total+" — recognition runs on this device.");
        var canvas;
        try{canvas=processCanvas(d.pages[i],ocrDim);}
        catch(e){
          out.failed.push(i+1);out.perPage.push(null);
          out.textParts.push("[OCR failed on this page]");
          continue;
        }
        var res;
        try{
          var job=worker
            ?worker.recognize(canvas,{},{text:true,blocks:true,tsv:true})
            :T.recognize(canvas,lang,{logger:logger});
          res=await raceCancel(job);
        }catch(e){
          if(d.ocrCancelled){out.cancelled=true;break;}
          out.failed.push(i+1);out.perPage.push(null);
          out.textParts.push("[OCR failed on this page]");
          continue;
        }
        if(res===OCR_CANCELLED||d.ocrCancelled){out.cancelled=true;break;}
        var data=(res&&res.data)||{};
        var words=wordsFromOcrData(data);
        var text=String(data.text||"").trim();
        if(!text&&words.length)text=words.map(function(w){return w.text;}).join(" ");
        out.perPage.push({words:words,text:text,canvasW:canvas.width,canvasH:canvas.height});
        out.textParts.push(text);
        out.totalWords+=words.length;
        words.forEach(function(w){
          if(typeof w.confidence==="number"&&w.confidence>=0){
            out.confWeighted+=w.confidence;out.confWords++;
          }
        });
        if(typeof data.confidence==="number"&&data.confidence>=0){
          out.pageConfSum+=data.confidence;out.pageConfCount++;
        }
      }
    }finally{
      if(worker&&worker.terminate){
        try{var tp=worker.terminate();if(tp&&tp.catch)tp.catch(function(){});}catch(e){}
      }
      if(d.ocrWorker===worker)d.ocrWorker=null;
    }
    if(d.ocrCancelled)out.cancelled=true;
    return out;
  }
  function downloadBlobNow(blob,name){
    var url=URL.createObjectURL(blob);
    var a=document.createElement("a");
    a.href=url;a.download=name;
    document.body.appendChild(a);a.click();a.remove();
    setTimeout(function(){URL.revokeObjectURL(url);},4000);
  }
  /* Result card inside the widget: stats, extracted-text preview with Copy,
     PDF + TXT downloads, Scan more. Compress/Protect (and OCR handoff when
     OCR did not complete) stay on the shared spResultShow card. */
  function showScanResult(o){
    var host=$id("wScanResult");if(!host)return;
    var hasText=typeof o.text==="string"&&o.text.length>0;
    host.innerHTML=
      '<div style="border:2px solid var(--ink);border-radius:16px;background:var(--panel);padding:14px;margin-top:14px;box-shadow:3px 3px 0 var(--ink)">'
     +'<h3 style="margin:0 0 6px">'+escH(o.title)+'</h3>'
     +o.lines.map(function(l){return '<p class="msg" style="margin-top:4px">'+l+'</p>';}).join("")
     +(hasText
        ?'<details id="wScanTextDetails" style="margin-top:8px"><summary style="font-weight:800;cursor:pointer;min-height:44px;display:flex;align-items:center">Extracted text preview</summary>'
         +'<pre id="wScanTextPreview" style="white-space:pre-wrap;word-break:break-word;max-height:320px;overflow:auto;border:2px solid var(--line);border-radius:12px;padding:10px;margin:6px 0;font:inherit;font-size:.92rem">'+escH(o.text)+'</pre></details>'
        :"")
     +'<div class="w-row">'
     +'<button type="button" class="act" id="wScanDlPdf">Download PDF</button>'
     +(hasText?'<button type="button" class="act2" id="wScanDlTxt">Download .txt</button>'
               +'<button type="button" class="act2" id="wScanCopyText">Copy text</button>':"")
     +'<button type="button" class="act2" id="wScanMore">Scan more pages</button>'
     +'</div>'
     +'<p class="msg" id="wScanResultMsg" role="status" aria-live="polite"></p>'
     +'</div>';
    host.hidden=false;
    var rmsg=$id("wScanResultMsg");
    $id("wScanDlPdf").addEventListener("click",function(){
      if(d.lastPdf)downloadBlobNow(d.lastPdf.blob,d.lastPdf.name);
    });
    if(hasText){
      $id("wScanDlTxt").addEventListener("click",function(){
        if(d.lastTxt)downloadBlobNow(d.lastTxt.blob,d.lastTxt.name);
      });
      $id("wScanCopyText").addEventListener("click",function(){
        function done(ok){
          if(rmsg)rmsg.textContent=ok?"Extracted text copied."
            :"Copy did not work in this browser — open the preview, select the text, and copy it, or download the .txt.";
        }
        if(navigator.clipboard&&navigator.clipboard.writeText){
          navigator.clipboard.writeText(o.text).then(function(){done(true);},function(){done(false);});
        }else done(false);
      });
    }
    $id("wScanMore").addEventListener("click",function(){
      say("Add more pages — your "+d.pages.length+" page"+(d.pages.length>1?"s are":" is")+" still in the queue below.");
      var cap=$id("wScanCapture");
      if(cap)try{cap.scrollIntoView({block:"start",behavior:"smooth"});}catch(e){}
    });
    try{host.scrollIntoView({block:"nearest",behavior:"smooth"});}catch(e){}
  }

  $id("wScanBuild").addEventListener("click",function(){
    if(!d.pages.length||d.busy)return;
    if(typeof PDFLib==="undefined"){say("The PDF engine failed to load — reload the page and try again.","err");return;}
    d.busy=true;d.ocrCancelled=false;d.ocrWorker=null;
    d.ocrCancelPromise=new Promise(function(resolve){d.ocrCancelResolve=resolve;});
    renderQueue();
    var qk=qualityKey(),sizeKey=$id("wScanPageSize").value,name=fileName();
    var searchable=mode()==="searchable";
    var lang=ocrLang(),langLabel=OCR_LANG_LABEL[lang]||lang;
    var pageCount=d.pages.length;
    var resultHost=$id("wScanResult");if(resultHost){resultHost.hidden=true;resultHost.innerHTML="";}
    say(searchable?"Building the searchable PDF — OCR runs on this device…":"Building the PDF…");
    setProgress(2,"Preparing page images…",false);
    (async function(){
      var outs=[];
      for(var i=0;i<pageCount;i++){
        setProgress(2+(i/pageCount)*6,"Preparing page "+(i+1)+" of "+pageCount+"…",false);
        outs.push(await pageBlob(d.pages[i],qk));
      }
      var ocr=null;
      if(searchable)ocr=await runOcr(qk,lang);
      var ocrDone=!!(ocr&&!ocr.cancelled&&!ocr.engineError);
      setProgress(92,"Building the PDF…",false);
      var doc=await PDFLib.PDFDocument.create();
      var allWords=[];
      if(ocrDone)ocr.perPage.forEach(function(pp){
        if(pp)pp.words.forEach(function(w){allWords.push(w);});
      });
      var unicodeFont=allWords.length?buildUnicodeFont(doc,allWords):null;
      var fallbackFont=null;
      if(allWords.length&&!unicodeFont){
        try{fallbackFont=await doc.embedFont(PDFLib.StandardFonts.Helvetica);}catch(e){}
      }
      var placedWords=0;
      for(var j=0;j<pageCount;j++){
        var out=outs[j];
        var img=await doc.embedJpg(await out.blob.arrayBuffer());
        var pw,ph,rect,page;
        if(sizeKey==="fit"){
          var s=Math.min(1,842/Math.max(out.w,out.h));
          pw=Math.max(72,out.w*s);ph=Math.max(72,out.h*s);
          page=doc.addPage([pw,ph]);
          rect={x:0,y:0,w:pw,h:ph};
        }else{
          var base=sizeKey==="letter"?[612,792]:[595.28,841.89];
          pw=out.w>out.h?base[1]:base[0];
          ph=out.w>out.h?base[0]:base[1];
          var margin=18;
          var scale=Math.min((pw-margin*2)/out.w,(ph-margin*2)/out.h);
          var dw=out.w*scale,dh=out.h*scale;
          page=doc.addPage([pw,ph]);
          rect={x:(pw-dw)/2,y:(ph-dh)/2,w:dw,h:dh};
        }
        page.drawImage(img,{x:rect.x,y:rect.y,width:rect.w,height:rect.h});
        if(ocrDone&&ocr.perPage[j]&&ocr.perPage[j].words.length){
          placedWords+=drawInvisibleWords(doc,page,ocr.perPage[j].words,rect,
            ocr.perPage[j].canvasW,ocr.perPage[j].canvasH,unicodeFont,fallbackFont);
        }
      }
      var bytes=(typeof verifyPdfBytes==="function")?verifyPdfBytes(await doc.save()):await doc.save();
      var blob=new Blob([bytes],{type:"application/pdf"});
      d.lastPdf={blob:blob,name:name};
      if(typeof dlBlob==="function")dlBlob(blob,name);
      setProgress(100,"Done.",false);
      var sizeLabel=sizeKey==="fit"?"Fit to scan":(sizeKey==="letter"?"Letter":"A4");
      var lines=[
        pageCount+" page"+(pageCount>1?"s":"")+" · "+fmtB(blob.size)+" · "+sizeLabel+" · "+QUALITY[qk].label+" quality",
        "Filters: "+filterSummary()+".",
        "Built on this device — nothing was uploaded. Tap the Download button below to save "+escH(name)+", or download the pages as JPGs instead."
      ];
      var next=[["pdf-compress","Compress this PDF"],
                ["pdf-protect","Protect with a password"]];
      var cardTitle="Your scan is ready — "+name;
      var cardLines=lines.slice();
      var fullText=null;
      if(searchable&&ocrDone){
        var meanConf=ocr.confWords?ocr.confWeighted/ocr.confWords
          :(ocr.pageConfCount?ocr.pageConfSum/ocr.pageConfCount:null);
        var stats=pageCount+" page"+(pageCount>1?"s":"")+" · "+placedWords+" word"
          +(placedWords===1?"":"s")+" in the text layer · OCR confidence "
          +(meanConf===null?"not reported":Math.round(meanConf)+"%")
          +" · "+langLabel;
        lines.splice(1,0,stats);
        cardLines.splice(1,0,escH(stats)+".");
        if(ocr.failed.length){
          var failLine="OCR failed on page"+(ocr.failed.length>1?"s ":" ")+ocr.failed.join(", ")
            +" — "+(ocr.failed.length>1?"those pages are":"that page is")
            +" image-only in this PDF; the other pages are searchable.";
          lines.push(failLine);cardLines.push(escH(failLine));
        }
        if(placedWords<ocr.totalWords){
          var dropLine="OCR recognised "+ocr.totalWords+" words but only "+placedWords
            +" could be placed in the PDF text layer; the .txt below has the full recognised text.";
          lines.push(dropLine);cardLines.push(escH(dropLine));
        }
        if(!ocr.totalWords){
          var noneLine="OCR found no readable text on these pages, so this PDF has no selectable text. Check the page language, lighting and filter (Clean grey or Colour usually reads best), then build again.";
          lines.push(noneLine);cardLines.push(escH(noneLine));
        }
        var ocrLine="Searchable: the invisible text layer is exactly what OCR read on this device, errors included — proofread names, numbers and totals.";
        lines.push(ocrLine);cardLines.push(escH(ocrLine));
        if(d.pages.some(function(p){return p.filter==="bw";})){
          var bwLine="Note: Black & white pages can hurt OCR accuracy — Clean grey or Colour usually reads better.";
          lines.push(bwLine);cardLines.push(escH(bwLine));
        }
        fullText=pageCount>1
          ?ocr.textParts.map(function(t,idx){
              return "----- Page "+(idx+1)+" -----\n"+(t||"[no text recognised on this page]");
            }).join("\n\n")
          :(ocr.textParts[0]||"");
        var txtName=name.replace(/\.pdf$/i,"")+".txt";
        d.lastTxt={blob:new Blob([fullText],{type:"text/plain;charset=utf-8"}),
                   name:txtName,text:fullText};
        cardTitle="Your searchable scan is ready — "+name;
      }else if(searchable&&ocr&&ocr.cancelled){
        d.lastTxt=null;
        var cancelLine="OCR was cancelled, so this PDF is image-only (no selectable text). Build again with Searchable to retry, or hand it to the OCR tool below.";
        lines.push(cancelLine);cardLines.push(escH(cancelLine));
        cardTitle="Image-only scan ready (OCR cancelled) — "+name;
        next=[["ocr-search-pdf","Make it searchable (OCR)"]].concat(next);
      }else if(searchable&&ocr&&ocr.engineError){
        d.lastTxt=null;
        var errLine=ocr.engineError+" This PDF is image-only (no selectable text) — check your connection and build again with Searchable, or hand it to the OCR tool below. Nothing was uploaded.";
        lines.push(errLine);cardLines.push(escH(errLine));
        cardTitle="Image-only scan ready (OCR unavailable) — "+name;
        next=[["ocr-search-pdf","Make it searchable (OCR)"]].concat(next);
      }else{
        d.lastTxt=null;
        next=[["ocr-search-pdf","Make it searchable (OCR)"]].concat(next);
      }
      if(searchable){
        showScanResult({title:cardTitle,lines:cardLines,text:fullText});
      }
      if(typeof spResultShow==="function"){
        spResultShow({
          title:cardTitle,
          lines:lines,
          next:next,
          carryBlob:blob,carryName:name,
          againLabel:"Scan more pages",keep:true,
          onAgain:function(){
            say("Add more pages — your "+d.pages.length+" page"+(d.pages.length>1?"s are":" is")+" still in the queue below.");
            var cap=$id("wScanCapture");
            if(cap)try{cap.scrollIntoView({block:"start",behavior:"smooth"});}catch(e){}
          }
        });
      }
      say(searchable&&ocrDone
        ?"Done — "+name+" is searchable ("+placedWords+" words) and was built on this device."
        :"Done — "+name+" has "+pageCount+" page(s) and was built on this device.");
    })().catch(function(e){
      say("Could not build the PDF: "+(e&&e.message?e.message:String(e)),"err");
    }).then(function(){
      d.busy=false;d.ocrWorker=null;hideProgress();updateShare();renderQueue();
    });
  });
  $id("wScanJpgs").addEventListener("click",function(){
    if(!d.pages.length||d.busy)return;
    var qk=qualityKey(),base=fileName().replace(/\.pdf$/i,"");
    d.busy=true;renderQueue();
    say("Preparing JPGs…");
    (async function(){
      var outs=[];
      for(var i=0;i<d.pages.length;i++){
        say("Preparing page "+(i+1)+" of "+d.pages.length+"…");
        outs.push(await pageBlob(d.pages[i],qk));
      }
      if(outs.length===1){
        if(typeof dlBlob==="function")dlBlob(outs[0].blob,base+"-page-1.jpg");
        say("Done — one JPG is ready in the Download bar below.");
      }else if(typeof JSZip!=="undefined"){
        var zip=new JSZip();
        outs.forEach(function(o,i){zip.file(base+"-page-"+(i+1)+".jpg",o.blob);});
        var zipBlob=await zip.generateAsync({type:"blob"});
        if(typeof dlBlob==="function")dlBlob(zipBlob,base+"-jpgs.zip");
        say("Done — "+outs.length+" JPGs are zipped and ready in the Download bar below ("+fmtB(zipBlob.size)+").");
      }else{
        if(typeof dlBlob==="function")dlBlob(outs[0].blob,base+"-page-1.jpg");
        say("The ZIP engine did not load, so only page 1 was downloaded as a JPG. Reload the page to download all "+outs.length+" pages as a ZIP, or build the PDF instead.","err");
      }
    })().catch(function(e){
      say("Could not prepare the JPGs: "+(e&&e.message?e.message:String(e)),"err");
    }).then(function(){d.busy=false;renderQueue();});
  });

  /* ---------- cleanup on tool exit ---------- */
  function cleanup(){
    d.dead=true;
    d.ocrCancelled=true;
    if(d.ocrWorker&&d.ocrWorker.terminate){
      try{var tp=d.ocrWorker.terminate();if(tp&&tp.catch)tp.catch(function(){});}catch(e){}
      d.ocrWorker=null;
    }
    if(d.ocrCancelResolve)d.ocrCancelResolve(OCR_CANCELLED);
    stopCamera();
    closeMenu();
    d.pages.forEach(function(p){if(p.thumbUrl)URL.revokeObjectURL(p.thumbUrl);});
    d.pages=[];d.pending=[];d.editor=null;d.lastPdf=null;d.lastTxt=null;
  }
  if(typeof WIDGET!=="undefined")WIDGET.stops.push(cleanup);

  updateShare();
  renderQueue();
};
