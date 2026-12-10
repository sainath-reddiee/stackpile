"use strict";
/* Slide Studio: an in-browser presentation editor. Opens .pptx (text, pictures, shapes, notes), Markdown,
   outline text, .docx and HTML (headings become slides). Drag, resize, edit text on the slide, themes,
   speaker notes, full-screen present mode. Saves as .pptx (PptxGenJS), PDF (print), Markdown, HTML, text. */
(function(root){
var OFFICE=root.OFFICE,UI=OFFICE&&OFFICE.ui;if(!UI)return;
var W=OFFICE.SLIDE_W,H=OFFICE.SLIDE_H;

var OUTLINE_SAMPLE="# Launch plan\nQ3 go-to-market review\n\n## Goals\n- Reach 10,000 active users\n- Cut onboarding time in half\n- Ship the mobile app\nNote: open with the churn chart\n\n## Timeline\n- July: beta with 200 teams\n- August: public launch\n- September: first review\n\n## Thank you\nQuestions welcome";

function itemHtml(it,sl){
  if(it.t==="img")return '<img alt="" src="'+UI.esc(it.src||"")+'">';
  if(it.t==="shape")return "";
  var lines=String(it.text||"").split("\n");
  return lines.map(function(l){return it.bullets?'<div style="padding-left:.9em;text-indent:-.9em">• '+UI.esc(l)+"</div>":"<div>"+(UI.esc(l)||"&nbsp;")+"</div>";}).join("");
}
function itemStyle(it){
  var s="left:"+(it.x/W*100)+"%;top:"+(it.y/H*100)+"%;width:"+(it.w/W*100)+"%;height:"+(it.h/H*100)+"%;";
  if(it.t==="text")s+="font-size:"+((it.size||18)/72/W*100)+"cqw;color:"+(it.color||"#000")+";font-weight:"+(it.bold?800:400)+";font-style:"+(it.italic?"italic":"normal")+";text-align:"+(it.align||"left")+";font-family:"+(it.font||"Calibri")+",Arial,sans-serif;padding:.4cqw;";
  if(it.t==="shape")s+="background:"+(it.fill||"#6d28d9")+";"+(it.shape==="ellipse"?"border-radius:50%;":"")+(it.line?"border:2px solid "+it.line+";":"");
  return s;
}
function slideHtml(sl,opts){
  opts=opts||{};
  return '<div class="sl-canvas" style="background:'+UI.esc(sl.bg||"#fff")+'"'+(opts.id?' id="'+opts.id+'"':"")+">"
   +sl.items.map(function(it,i){return '<div class="sl-it'+(opts.sel===i?" sel":"")+'" data-i="'+i+'" style="'+itemStyle(it)+'">'+itemHtml(it)+(opts.sel===i&&opts.handles?'<span class="sl-h" data-h="1"></span>':"")+"</div>";}).join("")+"</div>";
}
function clone(o){return JSON.parse(JSON.stringify(o));}

function mount(el){
  var $=function(id){return el.querySelector("#"+id);};
  var S={deck:{slides:[OFFICE.newSlide("title",OFFICE.THEMES.clean),OFFICE.newSlide("content",OFFICE.THEMES.clean)],theme:"clean"},cur:0,sel:-1,undo:[],redo:[],dirty:false,name:"presentation",editing:false};
  el.innerHTML=
   '<div class="of-drop" id="slDrop"><b>Open a presentation or build one from an outline</b><div class="of-note">PowerPoint (.pptx), Markdown or text outline, Word (.docx) or HTML. Headings become slides. Everything stays in this tab.</div>'
   +'<div style="margin-top:8px;display:flex;gap:8px;justify-content:center;flex-wrap:wrap"><label class="of-btn pri" style="cursor:pointer">Open file<input type="file" id="slFile" hidden accept=".pptx,.md,.markdown,.txt,.docx,.html,.htm"></label><button type="button" class="of-btn" id="slOutlineBtn">Write as outline</button></div></div>'
   +'<div id="slOutline" hidden class="of-bar" style="align-items:stretch"><textarea id="slOutTxt" class="of-in" rows="9" style="flex:1;min-width:240px;font-family:monospace" aria-label="Slide outline" spellcheck="false"></textarea><div style="display:flex;flex-direction:column;gap:6px"><button type="button" class="of-btn pri" id="slOutGo">Build slides</button><button type="button" class="of-btn" id="slOutFrom">Fill from current deck</button><span class="of-note" style="max-width:220px"># starts the title slide, ## starts a slide, - makes bullets, Note: adds speaker notes, --- also splits slides.</span></div></div>'
   +'<div class="of-bar" id="slBar"></div>'
   +'<div class="sl-main"><div class="sl-rail" id="slRail" role="listbox" aria-label="Slides"></div><div><div class="sl-canvaswrap" id="slStage" tabindex="0" aria-label="Slide canvas"></div><div style="margin-top:8px"><label class="of-note" for="slNotes" style="font-weight:800">Speaker notes</label><textarea id="slNotes" class="of-in" rows="2" style="width:100%;box-sizing:border-box" placeholder="Notes for this slide (saved in the .pptx)"></textarea></div></div><div class="sl-insp" id="slInsp"></div></div>'
   +'<div class="of-status"><span id="slCount"></span><span id="slMsg"></span></div>'
   +'<div class="of-note">Double-click text to edit it. Drag to move, use the corner handle to resize, arrow keys nudge, Delete removes. Export keeps text, pictures, shapes, positions, colours and notes. Animations, transitions and charts from imported files are not kept, and tables become plain text rows.</div>';
  var stage=$("slStage"),rail=$("slRail"),insp=$("slInsp"),bar=$("slBar");
  function cur(){return S.deck.slides[S.cur];}
  function msg(t,bad){var m=$("slMsg");m.textContent=t||"";m.style.color=bad?"#b3261e":"";}
  function snap(){try{var j=JSON.stringify(S.deck);if(j.length>25e6){S.undo=[];return;}S.undo.push({deck:j,cur:S.cur});if(S.undo.length>40)S.undo.shift();S.redo=[];S.dirty=true;}catch(e){}}
  function restore(x){S.deck=JSON.parse(x.deck);S.cur=Math.min(x.cur,S.deck.slides.length-1);S.sel=-1;renderAll();}
  function undo(){if(!S.undo.length)return;S.redo.push({deck:JSON.stringify(S.deck),cur:S.cur});restore(S.undo.pop());}
  function redo(){if(!S.redo.length)return;S.undo.push({deck:JSON.stringify(S.deck),cur:S.cur});restore(S.redo.pop());}

  /* ---------- rendering ---------- */
  function renderRail(){
    rail.innerHTML=S.deck.slides.map(function(s,i){return '<div class="sl-thumb'+(i===S.cur?" on":"")+'" data-s="'+i+'" role="option" aria-selected="'+(i===S.cur)+'" tabindex="0"><span class="nn">'+(i+1)+"</span>"+slideHtml(s)+"</div>";}).join("");
    rail.querySelectorAll(".sl-canvas").forEach(function(c){c.style.maxWidth="none";c.style.boxShadow="none";c.style.pointerEvents="none";});
  }
  function renderStage(){
    stage.innerHTML=slideHtml(cur(),{sel:S.sel,handles:true,id:"slCanvas"});
    $("slNotes").value=cur().notes||"";
    $("slCount").textContent="Slide "+(S.cur+1)+" of "+S.deck.slides.length;
  }
  function renderInsp(){
    var s=cur(),it=S.sel>=0?s.items[S.sel]:null,h="";
    function num(id,label,v,step,min){return '<label>'+label+'<input class="of-in" type="number" id="'+id+'" value="'+(Math.round(v*100)/100)+'" step="'+(step||.1)+'"'+(min!=null?' min="'+min+'"':"")+"></label>";}
    if(!it){
      h='<b>Slide</b><label>Background<input type="color" id="inBg" value="'+UI.esc((s.bg||"#ffffff").slice(0,7))+'"></label><div class="of-note">Click an object on the slide to format it. Add text, pictures and shapes from the toolbar.</div>';
    }else{
      h="<b>"+(it.t==="text"?"Text box":it.t==="img"?"Picture":"Shape")+"</b>";
      if(it.t==="text"){
        h+=num("inSize","Size (pt)",it.size||18,1,6)
          +'<div style="display:flex;gap:4px;flex-wrap:wrap"><button type="button" class="of-btn'+(it.bold?" on":"")+'" id="inB"><b>B</b></button><button type="button" class="of-btn'+(it.italic?" on":"")+'" id="inI"><i>I</i></button><button type="button" class="of-btn'+(it.bullets?" on":"")+'" id="inBul">&bull; List</button></div>'
          +'<div style="display:flex;gap:4px"><button type="button" class="of-btn'+(it.align==="left"?" on":"")+'" data-al="left">Left</button><button type="button" class="of-btn'+(it.align==="center"?" on":"")+'" data-al="center">Centre</button><button type="button" class="of-btn'+(it.align==="right"?" on":"")+'" data-al="right">Right</button></div>'
          +'<label>Colour<input type="color" id="inCol" value="'+UI.esc((it.color||"#000000").slice(0,7))+'"></label>'
          +'<label>Font<select class="of-sel" id="inFont" style="width:96px">'+["Calibri","Arial","Georgia","Times New Roman","Verdana","Courier New","Trebuchet MS"].map(function(f){return "<option"+(f===it.font?" selected":"")+">"+f+"</option>";}).join("")+"</select></label>";
      }
      if(it.t==="shape")h+='<label>Fill<input type="color" id="inFill" value="'+UI.esc((it.fill||"#6d28d9").slice(0,7))+'"></label>';
      h+=num("inX","X (in)",it.x)+num("inY","Y (in)",it.y)+num("inW","Width",it.w,.1,.2)+num("inH","Height",it.h,.1,.2)
        +'<div style="display:flex;gap:4px;flex-wrap:wrap"><button type="button" class="of-btn" id="inFront">Bring front</button><button type="button" class="of-btn" id="inBack">Send back</button><button type="button" class="of-btn" id="inDup">Duplicate</button><button type="button" class="of-btn" id="inDel">Delete</button></div>';
    }
    insp.innerHTML=h;wireInsp();
  }
  function renderAll(){renderRail();renderStage();renderInsp();}
  function renderStageOnly(){renderStage();renderInsp();var t=rail.querySelector('[data-s="'+S.cur+'"]');if(t){t.innerHTML='<span class="nn">'+(S.cur+1)+"</span>"+slideHtml(cur());var c=t.querySelector(".sl-canvas");c.style.maxWidth="none";c.style.boxShadow="none";c.style.pointerEvents="none";}}

  /* ---------- inspector wiring ---------- */
  function setProp(k,v,live){var it=cur().items[S.sel];if(!it)return;if(!live)snap();it[k]=v;renderStageOnly();}
  function wireInsp(){
    var s=cur(),it=S.sel>=0?s.items[S.sel]:null;
    function on(id,ev,fn){var e=insp.querySelector("#"+id);if(e)e.addEventListener(ev,fn);}
    on("inBg","input",function(e){snap();s.bg=e.target.value;renderRail();renderStage();});
    if(!it)return;
    ["X:x","Y:y","W:w","H:h"].forEach(function(p){var k=p.split(":");on("in"+k[0],"change",function(e){var v=parseFloat(e.target.value);if(!isNaN(v))setProp(k[1],Math.max(k[1]==="w"||k[1]==="h"?.2:-W,v));});});
    on("inSize","change",function(e){var v=parseFloat(e.target.value);if(v>=6)setProp("size",v);});
    on("inB","click",function(){setProp("bold",!it.bold);});on("inI","click",function(){setProp("italic",!it.italic);});on("inBul","click",function(){setProp("bullets",!it.bullets);});
    insp.querySelectorAll("[data-al]").forEach(function(b){b.addEventListener("click",function(){setProp("align",b.dataset.al);});});
    on("inCol","input",function(e){setProp("color",e.target.value);});on("inFill","input",function(e){setProp("fill",e.target.value);});on("inFont","change",function(e){setProp("font",e.target.value);});
    on("inFront","click",function(){snap();var x=s.items.splice(S.sel,1)[0];s.items.push(x);S.sel=s.items.length-1;renderStageOnly();});
    on("inBack","click",function(){snap();var x=s.items.splice(S.sel,1)[0];s.items.unshift(x);S.sel=0;renderStageOnly();});
    on("inDup","click",dupItem);on("inDel","click",delItem);
  }
  function dupItem(){var s=cur(),it=s.items[S.sel];if(!it)return;snap();var c=clone(it);c.x=Math.min(W-.5,c.x+.3);c.y=Math.min(H-.5,c.y+.3);s.items.push(c);S.sel=s.items.length-1;renderStageOnly();}
  function delItem(){var s=cur();if(S.sel<0)return;snap();s.items.splice(S.sel,1);S.sel=-1;renderStageOnly();}

  /* ---------- canvas interaction ---------- */
  var drag=null;
  function canvasEl(){return stage.querySelector("#slCanvas");}
  stage.addEventListener("pointerdown",function(e){
    var cv=canvasEl();if(!cv)return;var t=e.target;
    if(S.editing&&t.closest&&t.closest(".sl-it.editing"))return;
    if(S.editing)endTextEdit();
    var h=t.closest&&t.closest("[data-h]"),node=t.closest&&t.closest(".sl-it");
    if(!node){S.sel=-1;renderStage();renderInsp();return;}
    var i=+node.dataset.i;if(S.sel!==i){S.sel=i;renderStage();renderInsp();node=stage.querySelector('.sl-it[data-i="'+i+'"]');}
    var it=cur().items[i],rectW=cv.getBoundingClientRect().width||880;
    drag={mode:h?"resize":"move",i:i,x0:e.clientX,y0:e.clientY,ix:it.x,iy:it.y,iw:it.w,ih:it.h,k:W/rectW,moved:false,snapped:false};
    if(e.preventDefault)e.preventDefault();
    stage.focus({preventScroll:true});
  });
  function onMove(e){
    if(!drag)return;var it=cur().items[drag.i];if(!it)return;
    var dx=(e.clientX-drag.x0)*drag.k,dy=(e.clientY-drag.y0)*drag.k;
    if(!drag.moved&&Math.abs(dx)+Math.abs(dy)<.03)return;
    if(!drag.snapped){snap();drag.snapped=true;}drag.moved=true;
    if(drag.mode==="move"){it.x=Math.round((drag.ix+dx)*20)/20;it.y=Math.round((drag.iy+dy)*20)/20;}
    else{it.w=Math.max(.3,Math.round((drag.iw+dx)*20)/20);it.h=Math.max(.3,Math.round((drag.ih+dy)*20)/20);}
    it.x=Math.max(.3-it.w,Math.min(W-.3,it.x));it.y=Math.max(.3-it.h,Math.min(H-.3,it.y));
    var n=stage.querySelector('.sl-it[data-i="'+drag.i+'"]');if(n)n.style.cssText=itemStyle(it);
  }
  function onUp(){if(!drag)return;var moved=drag.moved;drag=null;if(moved){renderStageOnly();}}
  document.addEventListener("pointermove",onMove);document.addEventListener("pointerup",onUp);
  UI.stop(function(){document.removeEventListener("pointermove",onMove);document.removeEventListener("pointerup",onUp);});
  stage.addEventListener("dblclick",function(e){
    var node=e.target.closest&&e.target.closest(".sl-it");if(!node)return;var i=+node.dataset.i,it=cur().items[i];if(it.t!=="text")return;
    S.sel=i;S.editing=true;snap();node.classList.add("editing");node.innerText=it.text;node.setAttribute("contenteditable","true");node.focus();
    var r=document.createRange();r.selectNodeContents(node);var sl=window.getSelection();sl.removeAllRanges();sl.addRange(r);
    node.addEventListener("blur",function b(){node.removeEventListener("blur",b);endTextEdit();});
  });
  function endTextEdit(){
    if(!S.editing)return;S.editing=false;var node=stage.querySelector(".sl-it.editing");if(!node)return;
    var it=cur().items[+node.dataset.i];if(it)it.text=node.innerText.replace(/ /g," ").replace(/\n$/,"");
    renderStageOnly();
  }
  stage.addEventListener("keydown",function(e){
    if(S.editing){if(e.key==="Escape"){e.preventDefault();endTextEdit();stage.focus();}return;}
    var s=cur(),it=S.sel>=0?s.items[S.sel]:null,k=e.key,ctrl=e.ctrlKey||e.metaKey;
    if(ctrl&&(k==="z"||k==="Z")){e.preventDefault();e.shiftKey?redo():undo();return;}
    if(ctrl&&(k==="y"||k==="Y")){e.preventDefault();redo();return;}
    if(ctrl&&(k==="d"||k==="D")){e.preventDefault();dupItem();return;}
    if(!it)return;
    if(k==="Delete"||k==="Backspace"){e.preventDefault();delItem();return;}
    var step=e.shiftKey?.5:.05,d={ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,-step],ArrowDown:[0,step]}[k];
    if(d){e.preventDefault();snap();it.x=Math.round((it.x+d[0])*100)/100;it.y=Math.round((it.y+d[1])*100)/100;renderStageOnly();}
    else if(k==="Enter"&&it.t==="text"){e.preventDefault();var n=stage.querySelector('.sl-it[data-i="'+S.sel+'"]');if(n)n.dispatchEvent(new MouseEvent("dblclick",{bubbles:true}));}
  });
  $("slNotes").addEventListener("input",function(e){cur().notes=e.target.value;S.dirty=true;});
  $("slNotes").addEventListener("focus",function(){snap();});
  rail.addEventListener("click",function(e){var t=e.target.closest(".sl-thumb");if(!t)return;endTextEdit();S.cur=+t.dataset.s;S.sel=-1;renderAll();});
  rail.addEventListener("keydown",function(e){var t=e.target.closest(".sl-thumb");if(!t)return;if(e.key==="Enter"||e.key===" "){e.preventDefault();t.click();}else if(e.key==="ArrowDown"&&S.cur<S.deck.slides.length-1){e.preventDefault();S.cur++;S.sel=-1;renderAll();}else if(e.key==="ArrowUp"&&S.cur>0){e.preventDefault();S.cur--;S.sel=-1;renderAll();}});

  /* ---------- slide operations ---------- */
  function th(){return OFFICE.THEMES[S.deck.theme]||OFFICE.THEMES.clean;}
  function addSlide(layout){snap();S.deck.slides.splice(S.cur+1,0,OFFICE.newSlide(layout,th()));S.cur++;S.sel=-1;renderAll();}
  function dupSlide(){snap();S.deck.slides.splice(S.cur+1,0,clone(cur()));S.cur++;S.sel=-1;renderAll();}
  function delSlide(){if(S.deck.slides.length<2){msg("A presentation needs at least one slide.",true);return;}snap();S.deck.slides.splice(S.cur,1);S.cur=Math.min(S.cur,S.deck.slides.length-1);S.sel=-1;renderAll();}
  function moveSlide(d){var j=S.cur+d;if(j<0||j>=S.deck.slides.length)return;snap();var x=S.deck.slides.splice(S.cur,1)[0];S.deck.slides.splice(j,0,x);S.cur=j;renderAll();}
  function addItem(it){snap();cur().items.push(it);S.sel=cur().items.length-1;renderStageOnly();}
  function addText(){addItem(OFFICE.textItem({x:1.5,y:2.5,w:5,h:1.2,text:"New text",size:24},th()));}
  function addShape(kind){addItem({t:"shape",shape:kind,x:4,y:2.5,w:3,h:2,fill:th().accent,line:""});}
  var imgIn=document.createElement("input");imgIn.type="file";imgIn.accept="image/png,image/jpeg,image/gif";imgIn.hidden=true;el.appendChild(imgIn);
  imgIn.addEventListener("change",function(){
    var f=imgIn.files[0];imgIn.value="";if(!f)return;if(f.size>10*1048576){msg("Images over 10 MB are too large to embed.",true);return;}
    UI.fileToDataUrl(f).then(function(u){var im=new Image();im.onload=function(){var w=Math.min(6,im.width/96||4),h=w*(im.height/(im.width||1));if(h>5){h=5;w=h*(im.width/(im.height||1));}addItem({t:"img",x:(W-w)/2,y:(H-h)/2,w:w,h:h,src:u});};im.onerror=function(){addItem({t:"img",x:3,y:1.5,w:5,h:4,src:u});};im.src=u;});
  });

  /* ---------- files ---------- */
  function loadDeck(deck,name,note){S.deck=deck;S.cur=0;S.sel=-1;S.undo=[];S.redo=[];S.dirty=false;S.name=UI.baseName(name||"presentation");renderAll();msg((note||"Opened "+name)+" ("+deck.slides.length+" slides).");}
  function openFiles(files){
    var f=files[0];if(!f)return;var ext=UI.ext(f.name);
    if(f.size>80*1048576){msg("That file is over 80 MB.",true);return;}
    msg("Opening "+f.name+"...");var p;
    if(ext==="pptx")p=UI.readBuffer(f).then(OFFICE.readPptx).then(function(d){loadDeck(d,f.name);if(d.warnings&&d.warnings.length)msg("Opened with notes: "+d.warnings.slice(0,2).join(" "));});
    else if(ext==="ppt")p=Promise.reject(new Error("Old .ppt files are not supported. Save it as .pptx in PowerPoint or LibreOffice first."));
    else if(ext==="docx")p=UI.readBuffer(f).then(OFFICE.docxToHtml).then(function(r){loadDeck(OFFICE.htmlToSlides(OFFICE.sanitizeHtml(r.html),S.deck.theme),f.name,"Built slides from "+f.name);});
    else if(ext==="html"||ext==="htm")p=UI.readText(f).then(function(t){loadDeck(OFFICE.htmlToSlides(OFFICE.sanitizeHtml(t),S.deck.theme),f.name,"Built slides from "+f.name);});
    else p=UI.readText(f).then(function(t){loadDeck(OFFICE.mdToSlides(t,S.deck.theme),f.name,"Built slides from "+f.name);});
    p.catch(function(e){msg("Could not open that file: "+(e&&e.message||e),true);});
  }
  function saveAs(fmt){
    endTextEdit();var done=function(b,ext){UI.download(b,S.name+"."+ext);S.dirty=false;msg("Saved "+S.name+"."+ext+" ("+UI.fmtBytes(b.size)+").");};
    msg("Preparing "+fmt.toUpperCase()+"...");
    if(fmt==="pptx")OFFICE.writePptx(S.deck,S.name).then(function(b){done(b,"pptx");}).catch(function(e){msg("Could not build the .pptx: "+(e&&e.message||e),true);});
    else if(fmt==="md")done(new Blob([OFFICE.slidesToMd(S.deck)],{type:"text/markdown"}),"md");
    else if(fmt==="txt")done(new Blob([OFFICE.slidesToText(S.deck)],{type:"text/plain"}),"txt");
    else if(fmt==="html")done(new Blob(['<!doctype html><meta charset="utf-8"><title>'+UI.esc(S.name)+"</title><body>"+OFFICE.slidesToHtml(S.deck)+"</body>"],{type:"text/html"}),"html");
    else if(fmt==="pdf")printDeck();
  }
  function printHtml(){
    return S.deck.slides.map(function(s){
      return '<div class="s" style="background:'+UI.esc(s.bg||"#fff")+'">'+s.items.map(function(it){
        var st="left:"+it.x+"in;top:"+it.y+"in;width:"+it.w+"in;height:"+it.h+"in;";
        if(it.t==="text")st+="font-size:"+(it.size||18)+"pt;color:"+(it.color||"#000")+";font-weight:"+(it.bold?700:400)+";font-style:"+(it.italic?"italic":"normal")+";text-align:"+(it.align||"left")+";font-family:"+(it.font||"Calibri")+",Arial,sans-serif;padding:.04in;";
        if(it.t==="shape")st+="background:"+(it.fill||"#6d28d9")+";"+(it.shape==="ellipse"?"border-radius:50%;":"");
        return '<div class="i" style="'+st+'">'+itemHtml(it)+"</div>";}).join("")+"</div>";
    }).join("");
  }
  function printDeck(){
    var fr=document.createElement("iframe");fr.style.cssText="position:fixed;right:0;bottom:0;width:0;height:0;border:0";document.body.appendChild(fr);
    var d=fr.contentWindow.document;d.open();
    d.write('<!doctype html><html><head><meta charset="utf-8"><title>'+UI.esc(S.name)+'</title><style>@page{size:13.333in 7.5in;margin:0}html,body{margin:0;padding:0}.s{position:relative;width:13.333in;height:7.5in;overflow:hidden;page-break-after:always;break-after:page;-webkit-print-color-adjust:exact;print-color-adjust:exact}.i{position:absolute;box-sizing:border-box;overflow:hidden;line-height:1.18;white-space:pre-wrap}.i img{width:100%;height:100%}</style></head><body>'+printHtml()+"</body></html>");d.close();
    msg("In the print dialog choose Save as PDF, and set margins to None.");
    setTimeout(function(){try{fr.contentWindow.focus();fr.contentWindow.print();}catch(e){msg("Printing was blocked by the browser.",true);}setTimeout(function(){fr.remove();},60000);},400);
  }
  function present(){
    endTextEdit();
    var ov=document.createElement("div"),i=S.cur,idleT=0,done=false,entered=false;
    ov.className="sl-present";ov.tabIndex=-1;document.body.appendChild(ov);
    function fsEl(){return document.fullscreenElement||document.webkitFullscreenElement||null;}
    /* Full screen is requested right here, synchronously inside the Present button's click (a user gesture), and the
       element is already in the page. If the browser refuses, the fixed full-window overlay below is the fallback. */
    var rf=ov.requestFullscreen||ov.webkitRequestFullscreen;
    if(rf){
      try{
        var pr=rf.call(ov);
        if(pr&&typeof pr.then==="function")pr.then(function(){entered=true;},function(){msg("Full screen was not allowed here, so the slideshow fills the window instead.");});
      }catch(e){msg("Full screen was not allowed here, so the slideshow fills the window instead.");}
    }
    function last(){return S.deck.slides.length-1;}
    function show(){
      ov.innerHTML='<style>.sl-present.idle,.sl-present.idle *{cursor:none!important}</style>'+slideHtml(S.deck.slides[i])
        +'<button type="button" class="x">Esc to exit</button>'
        +'<div class="sl-ctr" aria-live="polite" style="position:fixed;left:14px;bottom:10px;color:#fff;background:rgba(0,0,0,.5);border-radius:8px;padding:3px 9px;font:700 .8rem Nunito,sans-serif;pointer-events:none">'+(i+1)+" / "+(last()+1)+"</div>";
      ov.querySelector(".x").addEventListener("click",function(e){e.stopPropagation();close();});
    }
    function go(k){var n=Math.max(0,Math.min(last(),k));if(n!==i){i=n;show();}}
    function wake(){ov.classList.remove("idle");clearTimeout(idleT);idleT=setTimeout(function(){ov.classList.add("idle");},2000);}
    function close(){
      if(done)return;done=true;
      clearTimeout(idleT);
      document.removeEventListener("keydown",key,true);
      document.removeEventListener("fullscreenchange",fsc);document.removeEventListener("webkitfullscreenchange",fsc);
      if(fsEl()){try{var ex=document.exitFullscreen||document.webkitExitFullscreen,r=ex&&ex.call(document);if(r&&r.catch)r.catch(function(){});}catch(e){}}
      ov.remove();S.cur=i;S.sel=-1;renderAll();
    }
    function key(e){
      var k=e.key;
      if(k==="Escape"){e.preventDefault();e.stopPropagation();close();}
      else if(/^(ArrowRight|ArrowDown|PageDown| |Spacebar|Enter)$/.test(k)){e.preventDefault();e.stopPropagation();go(i+1);}
      else if(/^(ArrowLeft|ArrowUp|PageUp|Backspace)$/.test(k)){e.preventDefault();e.stopPropagation();go(i-1);}
      else if(k==="Home"){e.preventDefault();e.stopPropagation();go(0);}
      else if(k==="End"){e.preventDefault();e.stopPropagation();go(last());}
      wake();
    }
    /* the browser's own Esc leaves full screen without a keydown: close the overlay with it */
    function fsc(){if(fsEl()===ov)entered=true;else if(entered)close();}
    document.addEventListener("keydown",key,true);
    document.addEventListener("fullscreenchange",fsc);document.addEventListener("webkitfullscreenchange",fsc);
    ov.addEventListener("mousemove",wake);ov.addEventListener("touchstart",wake,{passive:true});
    ov.addEventListener("click",function(e){
      if(e.target.closest&&e.target.closest(".x"))return;
      var w=window.innerWidth||ov.clientWidth||1;
      if(e.clientX<w/3)go(i-1);
      else if(i<last())go(i+1);else close();
      wake();
    });
    show();wake();ov.focus();
  }

  /* ---------- toolbar ---------- */
  function btn(label,title,fn,cls){var b=document.createElement("button");b.type="button";b.className="of-btn "+(cls||"");b.textContent=label;b.title=title||"";b.addEventListener("click",function(){endTextEdit();fn();});bar.appendChild(b);return b;}
  function sep(){var s=document.createElement("span");s.className="sep";bar.appendChild(s);}
  var openLbl=document.createElement("label");openLbl.className="of-btn pri";openLbl.style.cursor="pointer";openLbl.innerHTML='Open<input type="file" hidden accept=".pptx,.md,.markdown,.txt,.docx,.html,.htm">';bar.appendChild(openLbl);UI.dropzone(null,openLbl.querySelector("input"),openFiles);
  bar.appendChild(UI.menu("Save as",[["PowerPoint (.pptx)",function(){saveAs("pptx");}],["PDF (print dialog)",function(){saveAs("pdf");}],["Markdown outline",function(){saveAs("md");}],["HTML",function(){saveAs("html");}],["Plain text",function(){saveAs("txt");}]],"pri"));
  btn("Present","Full-screen slideshow",present,"pri");sep();
  btn("Undo","Ctrl+Z",undo);btn("Redo","Ctrl+Y",redo);sep();
  bar.appendChild(UI.menu("+ Slide",[["Title slide",function(){addSlide("title");}],["Title and content",function(){addSlide("content");}],["Two columns",function(){addSlide("two");}],["Section header",function(){addSlide("section");}],["Blank",function(){addSlide("blank");}]]));
  btn("Duplicate","Duplicate slide",dupSlide);btn("Delete","Delete slide",delSlide);btn("↑","Move slide up",function(){moveSlide(-1);});btn("↓","Move slide down",function(){moveSlide(1);});sep();
  btn("Text","Add a text box",addText);
  btn("Picture","Add a picture",function(){imgIn.click();});
  btn("Rectangle","Add a rectangle",function(){addShape("rect");});btn("Ellipse","Add an ellipse",function(){addShape("ellipse");});sep();
  bar.appendChild(UI.menu("Theme",Object.keys(OFFICE.THEMES).map(function(k){return [OFFICE.THEMES[k].name,function(){snap();OFFICE.applyTheme(S.deck,k);renderAll();}];})));

  $("slOutlineBtn").addEventListener("click",function(){var o=$("slOutline");o.hidden=!o.hidden;if(!o.hidden&&!$("slOutTxt").value)$("slOutTxt").value=OUTLINE_SAMPLE;});
  $("slOutGo").addEventListener("click",function(){var t=$("slOutTxt").value;if(!t.trim())return;snap();var d=OFFICE.mdToSlides(t,S.deck.theme);d.theme=S.deck.theme;S.deck=d;S.cur=0;S.sel=-1;renderAll();msg("Built "+d.slides.length+" slides from the outline.");});
  $("slOutFrom").addEventListener("click",function(){$("slOutTxt").value=OFFICE.slidesToMd(S.deck);});
  UI.dropzone($("slDrop"),$("slFile"),openFiles);
  var guard=function(e){if(S.dirty&&document.getElementById("slStage")){e.preventDefault();e.returnValue="";}};
  window.addEventListener("beforeunload",guard);UI.stop(function(){window.removeEventListener("beforeunload",guard);});
  renderAll();
  el.__slides={state:S,loadDeck:loadDeck,saveAs:saveAs,addSlide:addSlide,addText:addText,undo:undo,redo:redo,openFiles:openFiles,renderAll:renderAll,present:present,printHtml:printHtml};
}

UI.register({id:"slide-studio",name:"Slide Studio: Online PowerPoint Editor",widget:"slidestudio",mount:mount,
  desc:"Open and edit PowerPoint (.pptx) files in the browser, or turn a Markdown outline, Word document or web page into slides. Drag and resize text, pictures and shapes, add speaker notes, switch themes, present full screen, and save as PPTX, PDF, Markdown or HTML. Free and private."});
})(typeof window!=="undefined"?window:globalThis);
