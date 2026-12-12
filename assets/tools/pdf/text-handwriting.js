/* Stackpile tool: text-handwriting (PDF). Loaded on demand.
   Renders typed or PDF-extracted text as handwriting on paper, entirely
   on this device: canvas drawing with handwriting-style system fonts,
   per-letter jitter for a human feel, and optional own-glyph capture
   (draw a-z A-Z 0-9 and punctuation yourself; letters without a captured
   glyph fall back to the chosen style). Captured glyphs are stored only
   if the user ticks the save box. PDF mode reads the text layer with
   PDF.js; scanned PDFs have no text layer and the tool says so (use
   Handwriting to PDF / OCR for those). */
"use strict";
(function(){
var MODE="text"; /* "text" or "pdf" */
var DESC=MODE==="text"
 ?"Turn typed or spoken text into handwriting on paper: seven handwriting styles (three bundled open-licence fonts — Caveat, Kalam, Patrick Hand — plus device-font styles), speak-to-type with your browser's speech recognition, ink colours, plain, ruled, grid, dotted or margin-ruled paper, and slant, messiness, size and spacing sliders with a live paginated preview. Draw your own letters (a-z, A-Z, 0-9 and punctuation) and they replace the font wherever they appear, with the style as fallback for letters you have not drawn; glyphs save on this device only if you tick the box. Export a PDF or PNG pages. Bundled styles look the same on every device and download once, only when picked; device-font styles vary by device — either way the preview is exactly what exports. Rendering runs locally and your text is never uploaded by Stackpile; speech recognition is your browser's service (Chrome sends voice to Google), which the tool states plainly before you press Speak."
 :"Turn a PDF's text into handwriting on paper: the text layer is read on this device, then re-written in seven handwriting styles (three bundled open-licence fonts — Caveat, Kalam, Patrick Hand — plus device-font styles) with ink colours, paper types, and slant, messiness, size and spacing sliders. Keep-design mode writes each piece of text back where it sat on the original page, with toggles to keep the original embedded images and table lines in place; reflow mode lays it out as fresh handwritten pages you can edit first. Draw your own letters and they replace the font, with fallback for the rest. Export PDF or PNG. Scanned PDFs have no text layer to read — this tool says so plainly instead of guessing; run OCR first for those. Nothing is uploaded.";
function el(id){return document.getElementById(id);}
function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");}
var STYLES=[
 {id:"casual",label:"Casual print",font:'"Segoe Print","Bradley Hand","Comic Sans MS",cursive',weight:"400",slant:2,mess:35},
 {id:"cursive",label:"Flowing cursive",font:'"Segoe Script","Snell Roundhand","Apple Chancery",cursive',weight:"400",slant:8,mess:30},
 {id:"neat",label:"Neat school hand",font:'"Comic Sans MS","Chalkboard SE","Segoe Print",cursive',weight:"400",slant:0,mess:12},
 {id:"marker",label:"Bold marker notes",font:'"Marker Felt","Segoe Print","Comic Sans MS",cursive',weight:"700",slant:-2,mess:25},
 {id:"caveat",label:"Caveat — flowing pen (bundled font)",font:'"Caveat","Segoe Script",cursive',weight:"600",slant:4,mess:22,
  webfont:{family:"Caveat",file:"font-caveat.js",weight:600,kb:74}},
 {id:"kalam",label:"Kalam — relaxed print, Hindi too (bundled font)",font:'"Kalam","Segoe Print",cursive',weight:"400",slant:0,mess:18,
  webfont:{family:"Kalam",file:"font-kalam.js",weight:400,kb:183}},
 {id:"patrick",label:"Patrick Hand — tidy notes (bundled font)",font:'"Patrick Hand","Comic Sans MS",cursive',weight:"400",slant:0,mess:14,
  webfont:{family:"Patrick Hand",file:"font-patrick-hand.js",weight:400,kb:56}}];
var PAPERS=[["plain","Plain"],["ruled","Ruled lines"],["margin","Margin ruled"],["grid","Grid"],["dotted","Dotted"]];
var INKS=[["#1e3a8a","Blue ink"],["#111111","Black ink"],["#7c2d12","Sepia"],["#166534","Green"],["#9d174d","Pink"],["#5b21b6","Purple"]];
var GLYPH_CHARS="abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,!?;:'\"-()&@#%+/".split("");
var PAGE_W=794,PAGE_H=1123; /* A4 at ~96dpi */
var glyphs={},useGlyphs=true,dead=false,lastPages=[],pdfPages=null,currentChar="a",drawing=null;
function rng(seed){var s=seed>>>0||1;return function(){s=(s*1664525+1013904223)>>>0;return s/4294967296;};}

/* ---- bundled open-licence handwriting fonts (lazy) ----
   Caveat, Kalam and Patrick Hand are SIL Open Font License 1.1 fonts,
   self-hosted as subset woff2 (base64 text modules) under assets/vendor/fonts/ with their
   licence texts beside them. A font file downloads only when its style
   is first chosen; the other styles use fonts already on the device.
   Kalam's subset also carries Devanagari, so Hindi words can render in
   a handwriting face instead of the device font. */
var HW_FONT_BASE=(function(){try{var s=document.currentScript&&document.currentScript.src;
  if(s)return new URL("../../vendor/fonts/",s).href;}catch(e){}return "assets/vendor/fonts/";})();
var hwFontState={}; /* style id -> "loading"|"ready"|"failed" */
function ensureStyleFont(style){
  if(!style||!style.webfont)return Promise.resolve(true);
  if(hwFontState[style.id]==="ready")return Promise.resolve(true);
  if(hwFontState[style.id]==="loading"&&style._fontPromise)return style._fontPromise;
  if(typeof FontFace==="undefined"||!document.fonts||!document.fonts.add){
    hwFontState[style.id]="failed";return Promise.resolve(false);}
  hwFontState[style.id]="loading";
  style._fontPromise=new Promise(function(resolve,reject){
    var have=window.__SP_HW_FONTS&&window.__SP_HW_FONTS[style.webfont.family];
    if(have)return resolve(have);
    var sc=document.createElement("script");
    sc.src=HW_FONT_BASE+style.webfont.file;
    sc.onload=function(){var d=window.__SP_HW_FONTS&&window.__SP_HW_FONTS[style.webfont.family];
      d?resolve(d):reject(new Error("font module empty"));};
    sc.onerror=function(){reject(new Error("font module failed"));};
    document.head.appendChild(sc);
  }).then(function(dataUri){
    var ff=new FontFace(style.webfont.family,'url("'+dataUri+'") format("woff2")',
      {weight:String(style.webfont.weight||400),style:"normal",display:"swap"});
    return ff.load();
  }).then(function(loaded){
    document.fonts.add(loaded);hwFontState[style.id]="ready";return true;
  }).catch(function(){hwFontState[style.id]="failed";return false;});
  return style._fontPromise;
}
function styleNoteText(style){
  if(!style.webfont)return style.label+": uses a handwriting font already on your device, so it can look different on another phone or computer.";
  var st=hwFontState[style.id];
  var base=style.label+": bundled "+style.webfont.family+" font (SIL Open Font License 1.1, licence text with the font files), downloaded once ("+style.webfont.kb+" KB) only when you pick this style, so it looks the same on every device.";
  if(st==="loading")return base+" Loading it now — the preview uses a device font until it arrives.";
  if(st==="failed")return base+" It could not be loaded just now (offline?), so a device handwriting font is standing in; pick the style again when you are back online.";
  return base;
}
/* ---- speak input (Web Speech API) ----
   Recognition is the browser's, not Stackpile's: Chrome and some other
   browsers send the audio to the browser vendor's service. Stackpile
   never receives, sends or stores the audio; only the transcript text
   the browser returns is appended to the box. */
var SPEECH_LANGS=[["en-IN","English (India)"],["en-US","English (US)"],["en-GB","English (UK)"],
 ["hi-IN","Hindi (हिन्दी)"],["te-IN","Telugu (తెలుగు)"],["ta-IN","Tamil (தமிழ்)"],
 ["kn-IN","Kannada (ಕನ್ನಡ)"],["ml-IN","Malayalam (മലയാളം)"],["bn-IN","Bengali (বাংলা)"],
 ["mr-IN","Marathi (मराठी)"],["gu-IN","Gujarati (ગુજરાતી)"],["pa-IN","Punjabi (ਪੰਜਾਬੀ)"],
 ["ur-IN","Urdu (اردو)"],["es-ES","Spanish"],["fr-FR","French"],["de-DE","German"]];
var SPEECH_DISCLOSURE="Speak uses your browser's speech recognition, not Stackpile's. "
 +"In Chrome and some other browsers your voice is sent to the browser vendor's service to be turned into text; "
 +"Stackpile itself does not receive, send or store your audio — only the transcript your browser returns lands in the box above. "
 +"If that matters, type or paste instead. Language support depends on the browser; if it rejects a language, pick another or type.";
function speechAppend(current,finalText){
  var add=String(finalText||"").replace(/\s+/g," ").trim();
  if(!add)return current||"";
  var cur=String(current||"");
  if(!cur)return add;
  return cur+(/[\s\n]$/.test(cur)?"":" ")+add;
}
function speechErrorText(code){
  if(code==="not-allowed"||code==="service-not-allowed")
    return "Microphone permission was refused, so nothing was heard. Allow the microphone for this site in your browser settings, then press Speak again — or type instead.";
  if(code==="audio-capture")
    return "No working microphone was found. Check the microphone is connected and not muted, then press Speak again.";
  if(code==="no-speech")
    return "Nothing was heard that time. Press Speak and talk a little closer to the microphone.";
  if(code==="network")
    return "The browser's recognition service could not be reached (it needs a network connection in Chrome). Check your connection, or type instead.";
  if(code==="language-not-supported")
    return "This browser does not support recognition in that language. Pick another language, or type instead.";
  if(code==="aborted")return "Listening stopped.";
  return "Speech recognition stopped with an error ("+code+"). Press Speak to try again, or type instead.";
}
/* State machine, injectable for tests: env.Recognition is the
   SpeechRecognition constructor (or null). hooks: onState(state,detail),
   onInterim(text), onFinal(text). States: idle, listening, stopping,
   error, unsupported. */
function createSpeechInput(env,hooks){
  hooks=hooks||{};
  var Ctor=env&&env.Recognition;
  var state=Ctor?"idle":"unsupported",rec=null,userStop=false,errored=false;
  function setState(s,detail){state=s;if(hooks.onState)hooks.onState(s,detail||"");}
  function start(lang){
    if(!Ctor){setState("unsupported",
      "This browser does not offer speech recognition (Firefox and some others do not), so there is no Speak button that could work here. Type or paste your text instead — everything else in this tool works the same.");return false;}
    if(state==="listening"||state==="stopping")return false;
    userStop=false;errored=false;
    try{rec=new Ctor();}catch(e){setState("error",speechErrorText("start-failed"));return false;}
    rec.lang=lang||"en-IN";rec.continuous=true;rec.interimResults=true;rec.maxAlternatives=1;
    rec.onresult=function(ev){
      var interim="";
      for(var i=ev.resultIndex||0;i<ev.results.length;i++){
        var r=ev.results[i],t=r&&r[0]&&r[0].transcript||"";
        if(r&&r.isFinal){if(hooks.onFinal)hooks.onFinal(t);}
        else interim+=t;
      }
      if(hooks.onInterim)hooks.onInterim(interim);
    };
    rec.onerror=function(ev){
      var code=(ev&&ev.error)||"unknown";
      if(code==="aborted"&&userStop)return; /* normal stop path; onend settles state */
      errored=true;setState("error",speechErrorText(code));
    };
    rec.onend=function(){
      rec=null;
      if(hooks.onInterim)hooks.onInterim("");
      if(errored)return; /* keep the error message up */
      if(userStop)setState("idle","Stopped. Your words are in the box — edit them, or press Speak to add more.");
      else if(state==="listening"||state==="stopping")
        setState("idle","Listening stopped (the browser ends a session after a pause). Press Speak to keep dictating.");
    };
    try{rec.start();}catch(e){rec=null;setState("error",speechErrorText("start-failed"));return false;}
    setState("listening","Listening… speak now. Words appear in the box as the browser recognises them; press Stop when you are done.");
    return true;
  }
  function stop(){
    if(!rec||state!=="listening")return false;
    userStop=true;setState("stopping","Stopping…");
    try{rec.stop();}catch(e){}
    return true;
  }
  return{start:start,stop:stop,state:function(){return state;},
    supported:!!Ctor};
}
/* ---- keep-images / keep-table-rules (PDF keep-design) ----
   Walks a PDF.js operator list tracking the CTM and graphics state.
   Images: paint ops with their CTM (unit square -> page points).
   Table rules: stroked paths plus thin filled rectangles (the way
   most table borders are drawn), already transformed to page points.
   Vector art, shading and image masks are not carried over. Pure and
   testable: OPS is pdfjsLib.OPS (or a stand-in with the same keys). */
function hwMul(m,n){return[m[0]*n[0]+m[1]*n[2],m[0]*n[1]+m[1]*n[3],
  m[2]*n[0]+m[3]*n[2],m[2]*n[1]+m[3]*n[3],m[4]*n[0]+m[5]*n[2]+n[4],m[4]*n[1]+m[5]*n[3]+n[5]];}
function hwPt(ctm,x,y){return[ctm[0]*x+ctm[2]*y+ctm[4],ctm[1]*x+ctm[3]*y+ctm[5]];}
function hwParsePath(args,ctm,OPS){
  var ops=args&&args[0],coords=args&&args[1];
  if(!ops||!coords||typeof ops.length!=="number"||typeof coords.length!=="number")return null;
  var segs=[],rects=[],i=0,cur=null,start=null;
  function num(){return coords[i++];}
  for(var k=0;k<ops.length;k++){
    var op=ops[k];
    if(op===OPS.moveTo){cur=hwPt(ctm,num(),num());start=cur;}
    else if(op===OPS.lineTo){var p=hwPt(ctm,num(),num());
      if(cur)segs.push([cur[0],cur[1],p[0],p[1]]);cur=p;}
    else if(op===OPS.curveTo){num();num();num();num();var cp=hwPt(ctm,num(),num());
      if(cur)segs.push([cur[0],cur[1],cp[0],cp[1]]);cur=cp;}
    else if(op===OPS.curveTo2){num();num();var c2=hwPt(ctm,num(),num());
      if(cur)segs.push([cur[0],cur[1],c2[0],c2[1]]);cur=c2;}
    else if(op===OPS.curveTo3){num();num();var c3=hwPt(ctm,num(),num());
      if(cur)segs.push([cur[0],cur[1],c3[0],c3[1]]);cur=c3;}
    else if(op===OPS.rectangle){var rx=num(),ry=num(),rw=num(),rh=num();
      var a=hwPt(ctm,rx,ry),b=hwPt(ctm,rx+rw,ry+rh);
      var rect=[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.abs(b[0]-a[0]),Math.abs(b[1]-a[1])];
      rects.push(rect);
      segs.push([rect[0],rect[1],rect[0]+rect[2],rect[1]],[rect[0]+rect[2],rect[1],rect[0]+rect[2],rect[1]+rect[3]],
        [rect[0]+rect[2],rect[1]+rect[3],rect[0],rect[1]+rect[3]],[rect[0],rect[1]+rect[3],rect[0],rect[1]]);
      cur=[rect[0],rect[1]];start=cur;}
    else if(op===OPS.closePath){if(cur&&start)segs.push([cur[0],cur[1],start[0],start[1]]);cur=start;}
    else return null; /* unknown path op: do not guess at the geometry */
  }
  return{segs:segs,rects:rects};
}
function hwCollectPaintOps(fnArray,argsArray,OPS){
  var images=[],rules=[],masks=0;
  var ctm=[1,0,0,1,0,0],stack=[];
  var stroke="#000000",fill="#000000",lineWidth=1,pending=null;
  function cssRgb(a){function c(v){return Math.max(0,Math.min(255,Math.round(v>1?v:v*255)));}
    return "rgb("+c(a[0]||0)+","+c(a[1]||0)+","+c(a[2]||0)+")";}
  function cssGray(a){var v=Math.max(0,Math.min(255,Math.round((a[0]||0)*255)));
    return "rgb("+v+","+v+","+v+")";}
  for(var oi=0;oi<fnArray.length;oi++){
    var fn=fnArray[oi],args=argsArray[oi]||[];
    if(fn===OPS.save)stack.push({ctm:ctm.slice(),stroke:stroke,fill:fill,lineWidth:lineWidth});
    else if(fn===OPS.restore){var s=stack.pop();
      if(s){ctm=s.ctm;stroke=s.stroke;fill=s.fill;lineWidth=s.lineWidth;}}
    else if(fn===OPS.transform&&args.length>=6)ctm=hwMul(args.slice(0,6),ctm);
    else if(fn===OPS.paintFormXObjectBegin){stack.push({ctm:ctm.slice(),stroke:stroke,fill:fill,lineWidth:lineWidth});
      if(args[0]&&args[0].length>=6)ctm=hwMul([].slice.call(args[0],0,6),ctm);}
    else if(fn===OPS.paintFormXObjectEnd){var s2=stack.pop();
      if(s2){ctm=s2.ctm;stroke=s2.stroke;fill=s2.fill;lineWidth=s2.lineWidth;}}
    else if(fn===OPS.setStrokeRGBColor)stroke=cssRgb(args);
    else if(fn===OPS.setFillRGBColor)fill=cssRgb(args);
    else if(fn===OPS.setStrokeGray)stroke=cssGray(args);
    else if(fn===OPS.setFillGray)fill=cssGray(args);
    else if(fn===OPS.setLineWidth)lineWidth=args[0]||1;
    else if(fn===OPS.paintImageXObject)images.push({name:args[0],inline:null,ctm:ctm.slice()});
    else if(fn===OPS.paintInlineImageXObject)images.push({name:null,inline:args[0],ctm:ctm.slice()});
    else if(fn===OPS.paintImageMaskXObject)masks++;
    else if(fn===OPS.constructPath)pending=hwParsePath(args,ctm,OPS);
    else if(fn===OPS.stroke||fn===OPS.closeStroke){
      if(pending)pending.segs.forEach(function(sg){
        rules.push({kind:"line",seg:sg,color:stroke,width:lineWidth});});
      pending=null;}
    else if(fn===OPS.fill||fn===OPS.eoFill){
      if(pending)pending.rects.forEach(function(r){
        if(Math.min(r[2],r[3])<=3)rules.push({kind:"rect",rect:r,color:fill,width:0});});
      pending=null;}
    else if(fn===OPS.fillStroke||fn===OPS.closeFillStroke||fn===OPS.eoFillStroke){
      if(pending){pending.segs.forEach(function(sg){
          rules.push({kind:"line",seg:sg,color:stroke,width:lineWidth});});
        pending.rects.forEach(function(r){
          if(Math.min(r[2],r[3])<=3)rules.push({kind:"rect",rect:r,color:fill,width:0});});}
      pending=null;}
    else if(fn===OPS.endPath||fn===OPS.clip||fn===OPS.eoClip)pending=null;
    if(rules.length>4000)rules.length=4000;
  }
  return{images:images,rules:rules,masks:masks};
}
/* Canvas transform for an embedded image: PDF image unit square
   (v=1 is the top row) under its CTM, scaled to the preview page. */
function hwImageTransform(ctm,scale,pageHpx,imgW,imgH){
  var a=ctm[0],b=ctm[1],c=ctm[2],d=ctm[3],e=ctm[4],f=ctm[5];
  return[scale*a/imgW,-scale*b/imgW,-scale*c/imgH,scale*d/imgH,
    scale*(c+e),pageHpx-scale*(d+f)];
}
function hwImageObjToCanvas(obj){
  var w=obj.width,h=obj.height;
  if(!w||!h)return null;
  var cap=1000,sc=Math.min(1,cap/Math.max(w,h));
  var full=document.createElement("canvas");full.width=w;full.height=h;
  var g=full.getContext("2d");
  if(obj.bitmap)g.drawImage(obj.bitmap,0,0);
  else if(obj.data){
    var img=g.createImageData(w,h),src=obj.data,kind=obj.kind,i,x,y;
    if(kind===1){var rowBytes=Math.ceil(w/8);
      for(y=0;y<h;y++)for(x=0;x<w;x++){
        var bit=(src[y*rowBytes+(x>>3)]>>(7-(x&7)))&1,v=bit?255:0,o=(y*w+x)*4;
        img.data[o]=img.data[o+1]=img.data[o+2]=v;img.data[o+3]=255;}
    }else{
      var comps=kind===3?4:kind===2?3:Math.max(1,Math.round(src.length/(w*h)));
      for(i=0;i<w*h;i++){
        img.data[i*4]=src[i*comps];
        img.data[i*4+1]=comps>1?src[i*comps+1]:src[i*comps];
        img.data[i*4+2]=comps>2?src[i*comps+2]:src[i*comps];
        img.data[i*4+3]=comps>3?src[i*comps+3]:255;}
    }
    g.putImageData(img,0,0);
  }else return null;
  if(sc>=1)return full;
  var small=document.createElement("canvas");
  small.width=Math.max(1,Math.round(w*sc));small.height=Math.max(1,Math.round(h*sc));
  small.getContext("2d").drawImage(full,0,0,small.width,small.height);
  return small;
}

function opts(){
  function v(id,d){var e=el(id);return e?e.value:d;}
  function n(id,d){var e=el(id);return e?+e.value:d;}
  var style=STYLES.filter(function(s){return s.id===v("hw2Style","casual");})[0]||STYLES[0];
  return{style:style,ink:v("hw2Ink","#1e3a8a"),paper:v("hw2Paper","ruled"),
    slant:n("hw2Slant",style.slant),mess:n("hw2Mess",35),size:n("hw2Size",30),
    line:n("hw2Line",150),letter:n("hw2Letter",0),paperTint:v("hw2Tint","#fffdf7"),
    keepImages:!el("hw2KeepImages")||el("hw2KeepImages").checked,
    keepTables:!el("hw2KeepTables")||el("hw2KeepTables").checked};
}
function fontStr(o,size){return o.style.weight+" "+size+"px "+o.style.font;}
function drawPaper(x,w,h,o,lineH,top){
  x.fillStyle=o.paperTint;x.fillRect(0,0,w,h);
  x.strokeStyle="rgba(90,120,180,0.35)";x.lineWidth=1;
  if(o.paper==="ruled"||o.paper==="margin"){
    for(var y=top+lineH*0.82;y<h-30;y+=lineH){x.beginPath();x.moveTo(0,y);x.lineTo(w,y);x.stroke();}
    if(o.paper==="margin"){x.strokeStyle="rgba(220,90,90,0.55)";x.beginPath();x.moveTo(84,0);x.lineTo(84,h);x.stroke();}
  }else if(o.paper==="grid"){
    for(var gx=28;gx<w;gx+=28){x.beginPath();x.moveTo(gx,0);x.lineTo(gx,h);x.stroke();}
    for(var gy=28;gy<h;gy+=28){x.beginPath();x.moveTo(0,gy);x.lineTo(w,gy);x.stroke();}
  }else if(o.paper==="dotted"){
    x.fillStyle="rgba(90,120,180,0.45)";
    for(var dx=28;dx<w;dx+=28)for(var dy=28;dy<h;dy+=28){x.beginPath();x.arc(dx,dy,1.6,0,7);x.fill();}
  }
}
function wrapText(text,measure,maxW){
  var lines=[];
  String(text||"").replace(/\r\n?/g,"\n").split("\n").forEach(function(para){
    if(!para.trim()){lines.push("");return;}
    var words=para.split(/\s+/),cur="";
    words.forEach(function(word){
      var trial=cur?cur+" "+word:word;
      if(measure(trial)<=maxW||!cur){cur=trial;}
      else{lines.push(cur);cur=word;}
      while(measure(cur)>maxW&&cur.length>1){ /* very long word: hard split */
        var cut=cur.length-1;while(cut>1&&measure(cur.slice(0,cut))>maxW)cut--;
        lines.push(cur.slice(0,cut));cur=cur.slice(cut);}
    });
    lines.push(cur);
  });
  return lines;
}
function drawGlyph(x,strokes,cx,baseline,size,ink){
  x.save();x.strokeStyle=ink;x.lineWidth=Math.max(1.6,size*0.055);x.lineCap="round";x.lineJoin="round";
  strokes.forEach(function(line){x.beginPath();
    line.forEach(function(p,i){var px=cx+p[0]*size*0.72,py=baseline-(1-p[1])*size;
      if(i===0)x.moveTo(px,py);else x.lineTo(px,py);});
    x.stroke();});
  x.restore();
}
/* Scripts that need shaping/ligatures (Indic, Arabic, Hebrew, Thai,
   combining marks, joiners) must be drawn as a whole run so the
   browser shapes them; per-letter drawing breaks them into isolated
   forms. Latin text keeps the per-letter jitter. */
function hwNeedsShaping(s){
  return /[\u0300-\u036F\u0590-\u05FF\u0600-\u06FF\u0700-\u074F\u0750-\u077F\u0780-\u07BF\u0900-\u097F\u0980-\u09FF\u0A00-\u0A7F\u0A80-\u0AFF\u0B00-\u0B7F\u0B80-\u0BFF\u0C00-\u0C7F\u0C80-\u0CFF\u0D00-\u0D7F\u0D80-\u0DFF\u0E00-\u0E7F\u0E80-\u0EFF\u0F00-\u0FFF\u1000-\u109F\u1780-\u17FF\u200C\u200D\uFB1D-\uFDFF\uFE70-\uFEFF]/.test(s);
}
function hwRuns(line){
  var runs=[],cur="",curShaped=null;
  String(line||"").split(/(\s+)/).forEach(function(part){
    if(!part)return;
    if(/^\s+$/.test(part)){if(cur)runs.push({text:cur,shaped:curShaped});cur="";curShaped=null;runs.push({text:part,shaped:false,space:true});return;}
    var shaped=hwNeedsShaping(part);
    if(curShaped===null||shaped===curShaped){cur+=part;curShaped=shaped;}
    else{runs.push({text:cur,shaped:curShaped});cur=part;curShaped=shaped;}
  });
  if(cur)runs.push({text:cur,shaped:curShaped});
  return runs;
}
function drawLine(x,line,left,baseline,o,rand){
  var size=o.size,meas=document.createElement("canvas").getContext("2d");
  meas.font=fontStr(o,size);
  var cx=left;
  hwRuns(line).forEach(function(run){
    if(run.space){cx+=meas.measureText(run.text).width+o.letter*run.text.length;return;}
    if(run.shaped){
      var rw=meas.measureText(run.text).width;
      var rjx=(rand()-0.5)*o.mess*0.04,rjy=(rand()-0.5)*o.mess*0.06;
      x.save();x.translate(cx+rjx,baseline+rjy);
      x.transform(1,0,-Math.tan(o.slant*Math.PI/180),1,0,0);
      x.font=fontStr(o,size);x.fillStyle=o.ink;
      x.textAlign="left";x.textBaseline="alphabetic";x.fillText(run.text,0,0);
      x.restore();
      cx+=rw+o.letter;
      return;
    }
    for(var i=0;i<run.text.length;i++){var ch=run.text[i];
      var w=meas.measureText(ch).width+o.letter;
      var jx=(rand()-0.5)*o.mess*0.06,jy=(rand()-0.5)*o.mess*0.09,rot=(rand()-0.5)*o.mess*0.0016;
      x.save();x.translate(cx+w/2+jx,baseline+jy);x.rotate(rot);
      x.transform(1,0,-Math.tan(o.slant*Math.PI/180),1,0,0);
      if(useGlyphs&&glyphs[ch]&&glyphs[ch].length){drawGlyph(x,glyphs[ch],-w/2,0,size,o.ink);}
      else{x.font=fontStr(o,size*(1+(rand()-0.5)*o.mess*0.0012));x.fillStyle=o.ink;
        x.textAlign="center";x.textBaseline="alphabetic";x.fillText(ch,0,0);}
      x.restore();
      cx+=w;
    }
  });
}
function renderTextPages(text,o){
  var left=o.paper==="margin"?104:64,right=PAGE_W-56,top=72;
  var lineH=o.size*o.line/100,perPage=Math.max(1,Math.floor((PAGE_H-top-56)/lineH));
  var meas=document.createElement("canvas").getContext("2d");meas.font=fontStr(o,o.size);
  var lines=wrapText(text,function(t){return meas.measureText(t).width+t.length*o.letter;},right-left);
  var pages=[];
  for(var s=0;s<lines.length;s+=perPage){
    var cv=document.createElement("canvas");cv.width=PAGE_W;cv.height=PAGE_H;
    var x=cv.getContext("2d");drawPaper(x,PAGE_W,PAGE_H,o,lineH,top);
    var rand=rng(1234+s*77);
    lines.slice(s,s+perPage).forEach(function(line,i){
      if(line)drawLine(x,line,left,top+lineH*(i+0.82),o,rand);});
    pages.push(cv);
    if(pages.length>=30)break;
  }
  return{pages:pages,truncated:lines.length>perPage*30,lineCount:lines.length};
}
function renderKeepDesign(pagesData,o){
  return pagesData.map(function(pd,pi){
    var scale=PAGE_W/pd.width,cv=document.createElement("canvas");
    cv.width=PAGE_W;cv.height=Math.round(pd.height*scale);
    var x=cv.getContext("2d"),lineH=o.size*o.line/100;
    drawPaper(x,cv.width,cv.height,o,lineH,40);
    if(o.keepImages&&pd.images)pd.images.forEach(function(im){
      if(!im.canvas)return;
      var t=hwImageTransform(im.ctm,scale,cv.height,im.canvas.width,im.canvas.height);
      x.save();x.transform(t[0],t[1],t[2],t[3],t[4],t[5]);
      x.drawImage(im.canvas,0,0);x.restore();});
    if(o.keepTables&&pd.rules)pd.rules.forEach(function(r){
      x.save();
      if(r.kind==="rect"){x.fillStyle=r.color;
        x.fillRect(r.rect[0]*scale,cv.height-(r.rect[1]+r.rect[3])*scale,
          Math.max(0.75,r.rect[2]*scale),Math.max(0.75,r.rect[3]*scale));}
      else{x.strokeStyle=r.color;x.lineWidth=Math.max(0.75,(r.width||1)*scale);x.lineCap="round";
        x.beginPath();x.moveTo(r.seg[0]*scale,cv.height-r.seg[1]*scale);
        x.lineTo(r.seg[2]*scale,cv.height-r.seg[3]*scale);x.stroke();}
      x.restore();});
    var rand=rng(987+pi*131);
    pd.items.forEach(function(it){
      if(!it.str.trim())return;
      var size=Math.max(10,Math.min(64,(it.height||12)*scale*1.15));
      var oo=Object.assign({},o,{size:size});
      drawLine(x,it.str,it.x*scale,cv.height-(it.y*scale),oo,rand);
    });
    return cv;
  });
}
function say(t,cls){var m=el("hw2Status");if(m){m.textContent=t;m.className="msg"+(cls?" "+cls:"");}}
function download(blob,name){if(typeof dlBlob==="function"){dlBlob(blob,name);return;}
  var a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;a.click();
  setTimeout(function(){URL.revokeObjectURL(a.href);},4000);}
function refresh(){
  var o=opts(),host=el("hw2Preview");if(!host)return;
  var note=el("hw2StyleNote");if(note)note.textContent=styleNoteText(o.style);
  if(o.style.webfont&&hwFontState[o.style.id]!=="ready"&&hwFontState[o.style.id]!=="failed"){
    ensureStyleFont(o.style).then(function(){if(!dead)refresh();});}
  var mode=MODE==="pdf"&&el("hw2Mode")?el("hw2Mode").value:"reflow";
  if(MODE==="pdf"&&mode==="keep"){
    if(!pdfPages||!pdfPages.length){host.innerHTML='<p class="hw2-note">Add a PDF first — keep-design writes its text back where it sat.</p>';lastPages=[];syncBtns();return;}
    lastPages=renderKeepDesign(pdfPages,o);
  }else{
    var text=el("hw2Text")?el("hw2Text").value:"";
    if(!text.trim()){host.innerHTML='<p class="hw2-note">Type or paste text'+(MODE==="pdf"?" (or add a PDF)":"")+' and the handwritten pages appear here.</p>';lastPages=[];syncBtns();return;}
    var r=renderTextPages(text,o);lastPages=r.pages;
    if(r.truncated)say("Preview capped at 30 pages — shorten the text or reduce size/spacing for the rest.");
  }
  host.innerHTML="";
  lastPages.forEach(function(cv,i){
    var wrap=document.createElement("div");wrap.className="hw2-page";
    var cap=document.createElement("p");cap.className="hw2-note";cap.textContent="Page "+(i+1)+" of "+lastPages.length;
    cv.style.width="100%";cv.style.height="auto";
    wrap.appendChild(cap);wrap.appendChild(cv);host.appendChild(wrap);
  });
  syncBtns();
}
function syncBtns(){
  var has=lastPages.length>0;
  ["hw2Pdf","hw2Png"].forEach(function(id){var b=el(id);if(b){b.disabled=!has;
    b.title=has?"":"Nothing to export yet — add text first";}});
  var g=el("hw2GlyphCount");
  if(g)g.textContent=Object.keys(glyphs).length+" of "+GLYPH_CHARS.length+" characters captured"
    +(useGlyphs?" — captured letters replace the font.":" — glyphs are off, the style font is used for everything.");
}
async function exportPdf(){
  if(!lastPages.length){say("Nothing to export yet — add text so pages render first.");return;}
  if(typeof PDFLib==="undefined"){say("The PDF library did not load — reload the page and try again.");return;}
  var doc=await PDFLib.PDFDocument.create();
  for(var i=0;i<lastPages.length;i++){
    var blob=await new Promise(function(r){lastPages[i].toBlob(r,"image/jpeg",0.92);});
    var img=await doc.embedJpg(new Uint8Array(await blob.arrayBuffer()));
    var page=doc.addPage([595.28,595.28*lastPages[i].height/lastPages[i].width]);
    page.drawImage(img,{x:0,y:0,width:page.getWidth(),height:page.getHeight()});
  }
  download(new Blob([await doc.save()],{type:"application/pdf"}),"handwriting.pdf");
  say("Downloaded handwriting.pdf ("+lastPages.length+" page(s)). The pages are images of handwriting, so the PDF text is not selectable.");
}
async function exportPng(){
  if(!lastPages.length){say("Nothing to export yet — add text so pages render first.");return;}
  if(lastPages.length>1&&typeof JSZip!=="undefined"){
    var zip=new JSZip();
    for(var i=0;i<lastPages.length;i++){
      var blob=await new Promise(function(r){lastPages[i].toBlob(r,"image/png");});
      zip.file("handwriting-page-"+(i+1)+".png",blob);
    }
    download(await zip.generateAsync({type:"blob"}),"handwriting-pages.zip");
    say("Downloaded handwriting-pages.zip ("+lastPages.length+" PNG pages).");
  }else if(lastPages.length>1){
    for(var j=0;j<lastPages.length;j++){
      await new Promise(function(r){lastPages[j].toBlob(function(b){download(b,"handwriting-page-"+(j+1)+".png");r();},"image/png");});
    }
    say("The ZIP library did not load, so all "+lastPages.length+" PNG pages were downloaded individually instead — none were dropped.");
  }else{
    lastPages[0].toBlob(function(b){download(b,"handwriting.png");},"image/png");
    say("Downloaded handwriting.png.");
  }
}
async function loadPdfFile(file){
  if(typeof pdfjsLib==="undefined"){say("The PDF reader did not load — reload the page and try again.");return;}
  say("Reading "+file.name+" on this device…");
  try{
    var pdf=await pdfjsLib.getDocument({data:(await file.arrayBuffer()).slice(0)}).promise;
    pdfPages=[];var allText=[],totalPages=pdf.numPages,imgCount=0,ruleCount=0,artNote="";
    for(var p=1;p<=Math.min(pdf.numPages,30);p++){
      var pg=await pdf.getPage(p),vp=pg.getViewport({scale:1}),tc=await pg.getTextContent();
      var items=tc.items.map(function(it){return{str:it.str,x:it.transform[4],y:it.transform[5],
        height:Math.abs(it.transform[3])||it.height||12};});
      var pageArt={images:[],rules:[]};
      try{
        var opl=await pg.getOperatorList();
        var found=hwCollectPaintOps(opl.fnArray,opl.argsArray,pdfjsLib.OPS);
        pageArt.rules=found.rules;ruleCount+=found.rules.length;
        for(var ii=0;ii<found.images.length&&pageArt.images.length<40;ii++){
          var fim=found.images[ii],obj=fim.inline;
          if(!obj){
            var store=(typeof fim.name==="string"&&fim.name.indexOf("g_")===0&&pdf.commonObjs)?pdf.commonObjs:pg.objs;
            obj=await Promise.race([
              new Promise(function(res){try{store.get(fim.name,function(ob){res(ob);});}catch(e){res(null);}}),
              new Promise(function(res){setTimeout(function(){res(null);},4000);})]);
          }
          var icv=obj?hwImageObjToCanvas(obj):null;
          if(icv){pageArt.images.push({canvas:icv,ctm:fim.ctm});imgCount++;}
        }
      }catch(eArt){artNote=" Embedded images and table lines could not be read from this PDF, so keep-design will handwrite the text only.";}
      pdfPages.push({width:vp.width,height:vp.height,items:items,images:pageArt.images,rules:pageArt.rules});
      var line="",lines=[];
      tc.items.forEach(function(it){line+=it.str;if(it.hasEOL){lines.push(line);line="";}else line+=" ";});
      if(line.trim())lines.push(line);
      allText.push(lines.join("\n"));
    }
    try{pdf.destroy();}catch(e){}
    var joined=allText.join("\n\n");
    if(!joined.trim()){pdfPages=null;
      say(file.name+" has no selectable text layer — it is probably a scan. This tool cannot invent the words; run Handwriting to PDF or OCR first, then paste the text here.");return;}
    el("hw2Text").value=joined;
    say("Read "+pdfPages.length+" page(s) from "+file.name+(totalPages>30?" — this PDF has "+totalPages+" pages and only the first 30 were read; split it to handwrite the rest.":".")
      +(imgCount||ruleCount?" Found "+imgCount+" embedded image(s) and "+ruleCount+" table line(s)/rule(s) — in Keep-design layout the toggles below keep them where they sat.":" No embedded images or table lines were found to keep.")
      +artNote+" Edit the text if you like, pick a style, and export.");
    refresh();
  }catch(e){say("Could not read that PDF: "+(e&&e.message||e));}
}
/* glyph capture */
function glyphPadSetup(){
  var pad=el("hw2Pad");if(!pad)return;var x=pad.getContext("2d");
  function drawPad(){
    x.fillStyle="#fffdf7";x.fillRect(0,0,pad.width,pad.height);
    x.strokeStyle="rgba(90,120,180,0.4)";x.beginPath();x.moveTo(0,pad.height*0.82);x.lineTo(pad.width,pad.height*0.82);x.stroke();
    x.fillStyle="rgba(38,25,14,0.16)";x.font="700 120px sans-serif";x.textAlign="center";x.textBaseline="alphabetic";
    x.fillText(currentChar,pad.width/2,pad.height*0.82);
    if(glyphs[currentChar])drawGlyph(x,glyphs[currentChar],pad.width/2-52,pad.height*0.82,145,"#1e3a8a");
    var lab=el("hw2PadLabel");if(lab)lab.textContent="Draw: "+currentChar+(glyphs[currentChar]?" (captured — draw again to replace)":"");
  }
  window.__hw2DrawPad=drawPad;
  function pos(e){var r=pad.getBoundingClientRect();
    var cx=e.touches?e.touches[0].clientX:e.clientX,cy=e.touches?e.touches[0].clientY:e.clientY;
    return[(cx-r.left)*pad.width/r.width,(cy-r.top)*pad.height/r.height];}
  function start(e){e.preventDefault();drawing=[pos(e)];}
  function move(e){if(!drawing)return;e.preventDefault();var p=pos(e),last=drawing[drawing.length-1];
    x.strokeStyle="#1e3a8a";x.lineWidth=4;x.lineCap="round";x.beginPath();x.moveTo(last[0],last[1]);x.lineTo(p[0],p[1]);x.stroke();
    drawing.push(p);}
  function end(){if(!drawing||drawing.length<2){drawing=null;return;}
    var norm=drawing.map(function(p){return[Math.min(1,Math.max(0,(p[0]-(pad.width/2-52))/104)),
      Math.min(1,Math.max(0,1-(pad.height*0.82-p[1])/145))];});
    glyphs[currentChar]=(glyphs[currentChar]&&el("hw2GlyphAppend")&&el("hw2GlyphAppend").checked)
      ?glyphs[currentChar].concat([norm]):[norm];
    drawing=null;drawPad();syncBtns();refresh();persistGlyphs();}
  pad.addEventListener("mousedown",start);pad.addEventListener("mousemove",move);
  window.addEventListener("mouseup",end);
  pad.addEventListener("touchstart",start,{passive:false});
  pad.addEventListener("touchmove",move,{passive:false});
  pad.addEventListener("touchend",end);
  if(typeof WIDGET!=="undefined"&&WIDGET.stops)WIDGET.stops.push(function(){window.removeEventListener("mouseup",end);});
  drawPad();
}
/* Glyph JSON export/import: validate before replacing, so a bad file
   never wipes captured letters. Format: {app,version,glyphs:{a:[[ [x,y],... ]]}} */
function glyphExportJson(){
  return JSON.stringify({app:"stackpile-handwriting-glyphs",version:1,glyphs:glyphs},null,1);
}
function glyphImportValidate(text){
  var data;
  try{data=JSON.parse(text);}catch(e){throw new Error("That file is not valid JSON.");}
  var g=(data&&data.glyphs&&typeof data.glyphs==="object")?data.glyphs:data;
  if(!g||typeof g!=="object"||Array.isArray(g))throw new Error("No glyphs object found in that file.");
  var out={},count=0;
  Object.keys(g).forEach(function(ch){
    if(GLYPH_CHARS.indexOf(ch)<0)return;
    var strokes=g[ch];
    if(!Array.isArray(strokes)||!strokes.length||strokes.length>40)
      throw new Error("Glyph \""+ch+"\" has an invalid stroke list.");
    var cleanStrokes=strokes.map(function(st){
      if(!Array.isArray(st)||!st.length||st.length>2000)
        throw new Error("Glyph \""+ch+"\" has an invalid stroke.");
      return st.map(function(pt){
        if(!Array.isArray(pt)||pt.length<2||!isFinite(pt[0])||!isFinite(pt[1]))
          throw new Error("Glyph \""+ch+"\" has an invalid point.");
        return [Math.max(-1,Math.min(2,pt[0])),Math.max(-1,Math.min(2,pt[1]))];
      });
    });
    out[ch]=cleanStrokes;count++;
  });
  if(!count)throw new Error("That file contains no usable glyphs (a-z, A-Z, 0-9, punctuation).");
  return out;
}
function persistGlyphs(){
  var save=el("hw2GlyphSave");
  try{
    if(save&&save.checked)localStorage.setItem("spGlyphs",JSON.stringify(glyphs));
  }catch(e){say("Glyphs could not be saved: this browser refused local storage. They still work for this session.");}
}
var CSS=".hw2-wrap{box-sizing:border-box;max-width:100%;color:var(--ink,#26190e)}.hw2-wrap *{box-sizing:border-box}"
+".hw2-card{background:var(--panel,#fffdf7);border:var(--border,2px solid #26190e);border-radius:18px;padding:16px 18px;margin-top:14px;max-width:100%}"
+".hw2-card h3{margin:0 0 8px;font-size:1.08rem;font-weight:900}.hw2-note{font-size:.9rem;line-height:1.55;color:var(--ink-2,#6b5b48);margin:6px 0}"
+".hw2-grid{display:flex;flex-wrap:wrap;gap:12px}.hw2-grid>div{flex:1 1 150px;min-width:0}"
+".hw2-wrap textarea,.hw2-wrap select{width:100%;background:var(--panel,#fffdf7);color:var(--ink,#26190e);border:2px solid var(--ink,#26190e);border-radius:12px;padding:9px 11px;font:inherit;font-size:.95rem;min-height:2.75rem}"
+".hw2-wrap textarea{min-height:9rem;resize:vertical;line-height:1.55}.hw2-wrap input[type=range]{width:100%;min-height:2.75rem}"
+".hw2-wrap input[type=color]{width:100%;height:2.75rem;padding:2px 4px;background:var(--panel,#fffdf7);border:2px solid var(--ink,#26190e);border-radius:12px}"
+".hw2-check{display:inline-flex;gap:8px;align-items:center;font-weight:700;min-height:2.75rem;margin-right:14px}"
+".hw2-page{margin-top:12px}.hw2-page canvas{border:2px solid var(--ink,#26190e);border-radius:10px;display:block;max-width:100%}"
+".hw2-chars{display:flex;flex-wrap:wrap;gap:4px}.hw2-chars button{min-width:2.4rem;min-height:2.4rem;border:1.5px solid var(--ink,#26190e);border-radius:8px;background:var(--panel,#fffdf7);color:var(--ink,#26190e);font:inherit;cursor:pointer}"
+".hw2-chars button.on{background:var(--yellow-soft,#fff6d9);font-weight:900}.hw2-chars button.has{box-shadow:inset 0 -3px 0 var(--accent,#b45309)}"
+".hw2-speak{display:flex;flex-wrap:wrap;gap:10px;align-items:end;margin-top:10px}"
      +".hw2-speak>div{flex:1 1 160px;min-width:0}.hw2-speak .act,.hw2-speak .act2{min-height:2.75rem}"
      +".hw2-speak button[aria-pressed=true]{outline:3px solid var(--accent,#b45309);outline-offset:2px}"
      +".hw2-interim{min-height:1.4em;font-style:italic}"
      +"@media (max-width:480px){.hw2-card{padding:14px}.hw2-speak .act,.hw2-speak .act2{flex:1 1 40%}}";
function slider(id,label,min,max,val,unit){
  return '<div><label class="f" for="'+id+'">'+label+' <span id="'+id+'Val">'+val+unit+'</span></label>'
    +'<input type="range" id="'+id+'" min="'+min+'" max="'+max+'" value="'+val+'"></div>';
}
var speechInput=null;
function setupSpeak(){
  var btn=el("hw2Speak"),stopBtn=el("hw2SpeakStop"),langSel=el("hw2SpeakLang");
  if(!btn)return;
  var Ctor=(typeof window!=="undefined")&&(window.SpeechRecognition||window.webkitSpeechRecognition);
  speechInput=createSpeechInput({Recognition:Ctor||null},{
    onState:function(state,detail){
      var st=el("hw2SpeakStatus");if(st)st.textContent=detail||"";
      btn.disabled=(state==="listening"||state==="stopping"||state==="unsupported");
      btn.setAttribute("aria-pressed",state==="listening"?"true":"false");
      btn.lastChild.textContent=state==="listening"?" Listening…":"Speak";
      if(stopBtn)stopBtn.disabled=state!=="listening";
      if(langSel)langSel.disabled=(state==="listening"||state==="stopping");
    },
    onInterim:function(t){var i=el("hw2Interim");if(i)i.textContent=t?("Hearing: "+t):"";},
    onFinal:function(t){
      var ta=el("hw2Text");if(!ta)return;
      ta.value=speechAppend(ta.value,t);refresh();
    }});
  if(!speechInput.supported){
    btn.disabled=true;if(stopBtn)stopBtn.disabled=true;if(langSel)langSel.disabled=true;
    var st=el("hw2SpeakStatus");
    if(st)st.textContent="This browser does not offer speech recognition (Firefox and some others do not), so Speak cannot work here. Type or paste your text instead — everything else in this tool works the same.";
    return;
  }
  btn.onclick=function(){
    var st=el("hw2SpeakStatus");
    if(st)st.textContent="Your browser will ask for microphone permission if it has not already. "+SPEECH_DISCLOSURE;
    speechInput.start(langSel?langSel.value:"en-IN");
  };
  if(stopBtn)stopBtn.onclick=function(){speechInput.stop();};
  if(typeof WIDGET!=="undefined"&&WIDGET.stops)WIDGET.stops.push(function(){
    if(speechInput)speechInput.stop();});
}
function init(){
  var root=el("hw2Root");if(!root)return;
  dead=false;lastPages=[];pdfPages=null;
  try{var saved=JSON.parse(localStorage.getItem("spGlyphs")||"null");
    if(saved&&typeof saved==="object")glyphs=saved;}catch(e){}
  root.innerHTML="<style>"+CSS+"</style><div class=\"hw2-wrap\">"
  +'<div class="hw2-card"><h3>How to use</h3><p class="hw2-note">'
  +(MODE==="pdf"?"Add a PDF — its text layer is read on this device — or paste text. Keep-design writes words back where they sat; reflow makes fresh handwritten pages from the editable text. "
                :"Type or paste text and it is written out by hand on paper, page by page, as you type. ")
  +"Pick a style, ink and paper, tune slant and messiness, and export PDF or PNG. "
  +"Seven styles: Caveat, Kalam and Patrick Hand are bundled open-licence fonts (SIL Open Font License) that download once, only when picked, and look the same everywhere — Kalam also covers Hindi (Devanagari). The other four use handwriting fonts already on your device, so they look a little different on every phone and computer. Either way the preview is exactly what exports. The handwriting styles and own-letter capture are Latin (a-z, A-Z, 0-9 and punctuation); Hindi, Tamil, Telugu, Arabic and other shaping scripts are drawn as whole words so letterforms stay joined, without the per-letter jitter — in the Kalam style Hindi uses Kalam itself, other scripts use your device font. "
  +(MODE==="pdf"?"In Keep-design layout, toggles can keep the original embedded images and table lines where they sat; vector artwork, shading and image masks are not carried over. ":"")
  +"Nothing is uploaded by Stackpile"+(MODE==="text"?" — except that Speak uses your browser's own speech recognition, explained under the Speak button":"")+".</p>"
  +(MODE==="pdf"?'<label class="f" for="hw2File">PDF to rewrite by hand</label><input type="file" id="hw2File" accept="application/pdf">'
    +'<div class="hw2-grid" style="margin-top:10px"><div><label class="f" for="hw2Mode">Layout</label><select id="hw2Mode">'
    +'<option value="reflow" selected>Reflow — fresh handwritten pages</option>'
    +'<option value="keep">Keep original design — words where they sat</option></select></div></div>'
    +'<div><label class="hw2-check"><input type="checkbox" id="hw2KeepImages" checked> Keep original images (Keep-design layout)</label>'
    +'<label class="hw2-check"><input type="checkbox" id="hw2KeepTables" checked> Keep table lines &amp; rules (Keep-design layout)</label></div>'
    +'<p class="hw2-note">Keep-design handwrites the text where it sat. With these on, embedded pictures and table borders from the original page are drawn back in place under the handwriting. Vector artwork, shading and image masks are not carried over, and Reflow layout ignores both toggles.</p>':"")
  +'<label class="f" for="hw2Text">'+(MODE==="pdf"?"Extracted text (editable)":"Your text")+'</label>'
  +'<textarea id="hw2Text" placeholder="Dear diary, today the monsoon finally arrived…"></textarea>'
  +(MODE==="text"
    ?'<div class="hw2-speak"><div><label class="f" for="hw2SpeakLang">Speak language</label><select id="hw2SpeakLang">'
      +SPEECH_LANGS.map(function(p){return '<option value="'+p[0]+'">'+esc(p[1])+"</option>";}).join("")+"</select></div>"
      +'<button type="button" class="act" id="hw2Speak" aria-pressed="false">'
      +'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" style="vertical-align:-3px;margin-right:6px"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 19v3"/></svg>'
      +'Speak</button>'
      +'<button type="button" class="act2" id="hw2SpeakStop" disabled>Stop</button></div>'
      +'<p class="hw2-note hw2-interim" id="hw2Interim" aria-live="polite"></p>'
      +'<p class="msg" id="hw2SpeakStatus" role="status" aria-live="polite"></p>'
      +'<p class="hw2-note">'+esc(SPEECH_DISCLOSURE)+"</p>"
    :"")
  +'<label class="f" for="hw2TxtFile">…or upload a .txt file</label><input type="file" id="hw2TxtFile" accept=".txt,text/plain"></div>'
  +'<div class="hw2-card"><h3>Style, ink and paper</h3><div class="hw2-grid">'
  +'<div><label class="f" for="hw2Style">Handwriting style</label><select id="hw2Style">'
  +STYLES.map(function(s){return '<option value="'+s.id+'">'+esc(s.label)+"</option>";}).join("")+"</select></div>"
  +'<div><label class="f" for="hw2InkPreset">Ink colour</label><select id="hw2InkPreset">'
  +INKS.map(function(p){return '<option value="'+p[0]+'">'+esc(p[1])+"</option>";}).join("")
  +'<option value="custom">Custom…</option></select></div>'
  +'<div id="hw2InkCustomWrap" hidden><label class="f" for="hw2Ink">Custom ink</label><input type="color" id="hw2Ink" value="#1e3a8a"></div>'
  +'<div><label class="f" for="hw2Paper">Paper</label><select id="hw2Paper">'
  +PAPERS.map(function(p){return '<option value="'+p[0]+'"'+(p[0]==="ruled"?" selected":"")+">"+esc(p[1])+"</option>";}).join("")+"</select></div>"
  +'<div><label class="f" for="hw2Tint">Paper tint</label><select id="hw2Tint">'
  +'<option value="#fffdf7" selected>Cream</option><option value="#ffffff">White</option>'
  +'<option value="#fdf3d8">Notebook yellow</option><option value="#eef4fb">Pale blue</option></select></div></div>'
  +'<p class="hw2-note" id="hw2StyleNote" aria-live="polite"></p>'
  +'<div class="hw2-grid">'
  +slider("hw2Size","Letter size",18,48,30,"px")+slider("hw2Slant","Slant",-15,20,2,"°")
  +slider("hw2Mess","Messiness",0,100,35,"%")+slider("hw2Line","Line spacing",110,220,150,"%")
  +slider("hw2Letter","Letter spacing",-2,8,0,"px")+"</div></div>"
  +'<div class="hw2-card"><h3>Your own handwriting (optional)</h3>'
  +'<p class="hw2-note">Pick a character, draw it on the pad, and your version replaces the font wherever that character appears. '
  +'Characters you have not drawn fall back to the chosen style. <span id="hw2GlyphCount"></span></p>'
  +'<div class="hw2-chars" id="hw2Chars">'+GLYPH_CHARS.map(function(c){
      return '<button type="button" data-char="'+esc(c)+'"'+(c===currentChar?' class="on"':"")+">"+esc(c)+"</button>";}).join("")+"</div>"
  +'<p class="hw2-note" id="hw2PadLabel">Draw: a</p>'
  +'<canvas id="hw2Pad" width="320" height="240" style="width:100%;max-width:320px;border:2px solid var(--ink,#26190e);border-radius:12px;touch-action:none;cursor:crosshair;background:#fffdf7"></canvas>'
  +'<div><label class="hw2-check"><input type="checkbox" id="hw2GlyphAppend"> Add strokes to this character (multi-stroke letters)</label>'
  +'<label class="hw2-check"><input type="checkbox" id="hw2GlyphUse" checked> Use my captured letters</label>'
  +'<label class="hw2-check"><input type="checkbox" id="hw2GlyphSave"> Save my letters on this device</label></div>'
  +'<div class="w-row"><button type="button" class="act2" id="hw2GlyphClear">Clear this character</button>'
  +'<button type="button" class="act2" id="hw2GlyphForget">Delete saved letters</button></div>'
  +'<div class="w-row"><button type="button" class="act2" id="hw2GlyphExport">Export my letters (JSON)</button>'
  +'<label class="act2" for="hw2GlyphImport" style="cursor:pointer;display:inline-flex;align-items:center;padding:0 14px;min-height:44px">Import letters (JSON)</label>'
  +'<input type="file" id="hw2GlyphImport" accept=".json,application/json" hidden></div>'
  +'<p class="hw2-note">Export saves your captured letters as a JSON file you can back up or move to another device; import validates the file first and only replaces your letters if it is sound.</p></div>'
  +'<div class="hw2-card"><h3>Preview and export</h3>'
  +'<div class="w-row"><button type="button" class="act" id="hw2Pdf" disabled>Download PDF</button>'
  +'<button type="button" class="act2" id="hw2Png" disabled>Download PNG page(s)</button></div>'
  +'<p class="msg" id="hw2Status" role="status" aria-live="polite">'
  +(MODE==="pdf"?"Add a PDF or paste text to start.":"Type some text to see it handwritten.")+"</p>"
  +'<div id="hw2Preview"></div></div></div>';
  var inkPreset=el("hw2InkPreset");
  function syncInk(){var custom=inkPreset.value==="custom";
    el("hw2InkCustomWrap").hidden=!custom;
    if(!custom)el("hw2Ink").value=inkPreset.value;}
  inkPreset.addEventListener("change",function(){syncInk();refresh();});
  ["hw2Text","hw2Style","hw2Paper","hw2Tint","hw2Mode"].forEach(function(id){var e=el(id);
    if(e){e.addEventListener("input",refresh);e.addEventListener("change",refresh);}});
  el("hw2Ink").addEventListener("input",refresh);
  ["hw2Size","hw2Slant","hw2Mess","hw2Line","hw2Letter"].forEach(function(id){var e=el(id);
    e.addEventListener("input",function(){var unit=id==="hw2Slant"?"°":id==="hw2Mess"||id==="hw2Line"?"%":"px";
      el(id+"Val").textContent=e.value+unit;refresh();});});
  el("hw2Style").addEventListener("change",function(){var o=opts();
    el("hw2Slant").value=o.style.slant;el("hw2SlantVal").textContent=o.style.slant+"°";
    if(typeof o.style.mess==="number"){el("hw2Mess").value=o.style.mess;
      el("hw2MessVal").textContent=o.style.mess+"%";}
    refresh();});
  if(MODE==="pdf")el("hw2File").addEventListener("change",function(){
    var f=this.files&&this.files[0];this.value="";if(f)loadPdfFile(f);});
  el("hw2Pdf").onclick=exportPdf;el("hw2Png").onclick=exportPng;
  el("hw2Chars").querySelectorAll("[data-char]").forEach(function(b){
    b.onclick=function(){currentChar=b.getAttribute("data-char");
      el("hw2Chars").querySelectorAll("button").forEach(function(x){
        x.classList.toggle("on",x===b);x.classList.toggle("has",!!glyphs[x.getAttribute("data-char")]);});
      if(window.__hw2DrawPad)window.__hw2DrawPad();};});
  el("hw2GlyphUse").addEventListener("change",function(){useGlyphs=this.checked;syncBtns();refresh();});
  el("hw2GlyphSave").addEventListener("change",function(){if(this.checked)persistGlyphs();
    else say("Letters will not be saved — they work for this session only.");});
  el("hw2GlyphClear").onclick=function(){delete glyphs[currentChar];
    if(window.__hw2DrawPad)window.__hw2DrawPad();syncBtns();refresh();persistGlyphs();};
  el("hw2GlyphForget").onclick=function(){glyphs={};
    try{localStorage.removeItem("spGlyphs");}catch(e){}
    if(window.__hw2DrawPad)window.__hw2DrawPad();syncBtns();refresh();
    say("Saved letters deleted from this device.");};
  el("hw2GlyphExport").onclick=function(){
    if(!Object.keys(glyphs).length){say("No captured letters to export yet — draw a character first.");return;}
    if(typeof dlBlob==="function")dlBlob(new Blob([glyphExportJson()],{type:"application/json"}),"stackpile-handwriting-glyphs.json");
    say("Exported "+Object.keys(glyphs).length+" captured letter(s) as JSON.");
  };
  el("hw2GlyphImport").addEventListener("change",async function(){
    var f=this.files&&this.files[0];this.value="";if(!f)return;
    try{
      var imported=glyphImportValidate(await f.text());
      glyphs=imported;
      if(window.__hw2DrawPad)window.__hw2DrawPad();
      syncBtns();refresh();persistGlyphs();
      say("Imported "+Object.keys(imported).length+" captured letter(s) from "+f.name+".");
    }catch(err){say("That glyph file could not be imported ("+(err&&err.message||err)+") — your current letters are unchanged.");}
  });
  el("hw2TxtFile").addEventListener("change",async function(){
    var f=this.files&&this.files[0];this.value="";if(!f)return;
    try{
      var text=await f.text();
      if(text.length>200000)text=text.slice(0,200000);
      el("hw2Text").value=text;refresh();
      say("Loaded "+f.name+" ("+text.length+" characters) — edit it above if you like, then export.");
    }catch(err){say("That text file could not be read — paste the text instead.");}
  });
  ["hw2KeepImages","hw2KeepTables"].forEach(function(id){var e=el(id);
    if(e)e.addEventListener("change",refresh);});
  if(MODE==="text")setupSpeak();
  glyphPadSetup();refresh();
  if(typeof WIDGET!=="undefined"&&WIDGET.stops)WIDGET.stops.push(function(){dead=true;lastPages=[];pdfPages=null;});
}
if(typeof SELF_CONTAINED_WIDGETS!=="undefined")SELF_CONTAINED_WIDGETS["text-handwriting"]=1;
window.__widgetInit=window.__widgetInit||{};
window.__widgetInit["text-handwriting"]=init;
window.__handwritingMakerTest={wrapText:wrapText,GLYPH_CHARS:GLYPH_CHARS,STYLES:STYLES,hwNeedsShaping:hwNeedsShaping,hwRuns:hwRuns,
  SPEECH_LANGS:SPEECH_LANGS,SPEECH_DISCLOSURE:SPEECH_DISCLOSURE,createSpeechInput:createSpeechInput,
  speechAppend:speechAppend,speechErrorText:speechErrorText,styleNoteText:styleNoteText,
  hwCollectPaintOps:hwCollectPaintOps,hwImageTransform:hwImageTransform,
  renderTextPages:renderTextPages,renderKeepDesign:renderKeepDesign,drawLine:drawLine,
  glyphs:function(){return glyphs;},setGlyph:function(c,s){glyphs[c]=s;},glyphExportJson:glyphExportJson,glyphImportValidate:glyphImportValidate};
__lazyFill("text-handwriting",{id:"text-handwriting",cat:"PDF",name:"Text to Handwriting",desc:DESC,
 widget:"text-handwriting",noInput:true,
 extras:'<div id="hw2Root"><p class="msg" aria-live="polite">Loading handwriting tool…</p></div>',
 run:function(){return "Use the panel above: "+(MODE==="pdf"?"add a PDF or paste text":"type your text, or press Speak and dictate it (your browser's speech recognition — Chrome sends voice to Google; Stackpile never receives the audio)")
   +", pick one of seven styles (Caveat, Kalam and Patrick Hand are bundled open-licence fonts that download once when picked), ink and paper, tune slant and messiness, optionally draw your own letters"
   +(MODE==="pdf"?", and in Keep-design layout choose whether original images and table lines stay in place":"")
   +", then download the PDF or PNG pages. Rendering runs on this device.";}});
})();
