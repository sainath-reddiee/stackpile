/* Stackpile tool: whiteboard (Design). Loaded on demand.
   Solo whiteboard: pen, highlighter, eraser, shapes, arrow, text, sticky
   notes, image insert, undo/redo, a PDF page as background with page
   navigation (annotations kept per page), PNG/PDF export, and opt-in
   local session persistence. Deliberately solo — no room, link or live
   collaboration, and the copy says so. Nothing is uploaded; a kept
   session stays in this browser until cleared. */
"use strict";
(function(){
var DESC="A solo whiteboard in your browser: pen, highlighter, eraser, rectangle, ellipse, line and arrow shapes, text, sticky notes and image insert, with colour and stroke controls and undo/redo. Open a PDF as the background and annotate page by page — each page keeps its own marks — then export PNG or PDF. Tick the box to keep the board in this browser between visits; otherwise nothing is saved. This board is solo by design: there is no room link or live collaboration, so to share, export and send the file. Nothing is uploaded.";
var W=1280,H=800;
var tool="pen",color="#26190e",stroke=4,dead=false;
var pageIdx=0,bgPages=[],bgName="",layers=[];
var undoStack=[],redoStack=[],drawing=null,shapeStart=null,baseSnapshot=null;
function el(id){return document.getElementById(id);}
function say(t,cls){var m=el("wbStatus");if(m){m.textContent=t;m.className="msg"+(cls?" "+cls:"");}}
function download(blob,name){if(typeof dlBlob==="function"){dlBlob(blob,name);return;}
  var a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;a.click();
  setTimeout(function(){URL.revokeObjectURL(a.href);},4000);}
function cv(){return el("wbCanvas");}
function blankPage(){var c=document.createElement("canvas");c.width=W;c.height=H;return c;}
function layer(){if(!layers[pageIdx])layers[pageIdx]=blankPage();return layers[pageIdx];}
function composite(target){
  var x=target.getContext("2d");
  x.fillStyle="#ffffff";x.fillRect(0,0,W,H);
  if(bgPages[pageIdx]){var bg=bgPages[pageIdx];
    var s=Math.min(W/bg.width,H/bg.height),w=bg.width*s,h=bg.height*s;
    x.drawImage(bg,(W-w)/2,(H-h)/2,w,h);}
  x.drawImage(layer(),0,0);
  return target;
}
function render(){composite(cv());syncUi();}
function snapshot(){return layer().toDataURL("image/png");}
function restore(dataUrl,done){
  var c=blankPage();layers[pageIdx]=c;
  if(!dataUrl){render();if(done)done();return;}
  var im=new Image();im.onload=function(){c.getContext("2d").drawImage(im,0,0);render();if(done)done();};
  im.onerror=function(){render();if(done)done();};im.src=dataUrl;
}
function pushUndo(){undoStack.push(snapshot());if(undoStack.length>40)undoStack.shift();redoStack=[];}
function persist(){
  var box=el("wbPersist");if(!box||!box.checked)return;
  try{localStorage.setItem("spWhiteboard",JSON.stringify({
    pages:layers.map(function(l){return l?l.toDataURL("image/png"):null;}),
    pageIdx:pageIdx,bgName:bgName}));
  }catch(e){say("Session could not be saved: this browser refused local storage ("+e.message+"). The board still works; export to keep it.");}
}
function syncUi(){
  var nav=el("wbNav");
  if(nav)nav.textContent=bgPages.length?("PDF page "+(pageIdx+1)+" of "+bgPages.length+(bgName?" — "+bgName:""))
    :("Board "+(pageIdx+1)+" of "+Math.max(layers.length,1));
  var prev=el("wbPrev"),next=el("wbNext");
  if(prev)prev.disabled=pageIdx===0;
  if(next)next.disabled=bgPages.length?pageIdx>=bgPages.length-1:false;
  var u=el("wbUndo"),r=el("wbRedo");
  if(u)u.disabled=!undoStack.length;if(r)r.disabled=!redoStack.length;
  document.querySelectorAll("[data-wbtool]").forEach(function(b){
    b.classList.toggle("on",b.getAttribute("data-wbtool")===tool);
    b.setAttribute("aria-pressed",b.getAttribute("data-wbtool")===tool?"true":"false");});
}
function pos(e){var r=cv().getBoundingClientRect();
  var cx=e.touches?e.touches[0].clientX:e.clientX,cy=e.touches?e.touches[0].clientY:e.clientY;
  return{x:(cx-r.left)*W/r.width,y:(cy-r.top)*H/r.height};}
function styleStroke(x){
  x.lineCap="round";x.lineJoin="round";
  if(tool==="highlighter"){x.globalAlpha=0.35;x.strokeStyle=color;x.lineWidth=stroke*5;}
  else if(tool==="eraser"){x.globalAlpha=1;x.lineWidth=stroke*7;
    x.globalCompositeOperation="destination-out";}
  else{x.globalAlpha=1;x.strokeStyle=color;x.lineWidth=stroke;}
}
function drawShape(x,a,b){
  x.save();x.globalAlpha=1;x.strokeStyle=color;x.fillStyle=color;x.lineWidth=stroke;
  x.lineCap="round";x.lineJoin="round";x.beginPath();
  if(tool==="rect")x.rect(Math.min(a.x,b.x),Math.min(a.y,b.y),Math.abs(b.x-a.x),Math.abs(b.y-a.y));
  else if(tool==="ellipse")x.ellipse((a.x+b.x)/2,(a.y+b.y)/2,Math.abs(b.x-a.x)/2,Math.abs(b.y-a.y)/2,0,0,7);
  else{x.moveTo(a.x,a.y);x.lineTo(b.x,b.y);}
  x.stroke();
  if(tool==="arrow"){var ang=Math.atan2(b.y-a.y,b.x-a.x),len=14+stroke*2;
    x.beginPath();x.moveTo(b.x,b.y);
    x.lineTo(b.x-len*Math.cos(ang-0.45),b.y-len*Math.sin(ang-0.45));
    x.lineTo(b.x-len*Math.cos(ang+0.45),b.y-len*Math.sin(ang+0.45));
    x.closePath();x.fill();}
  x.restore();
}
function placeText(p,sticky){
  var input=el("wbTextInput"),text=input?input.value.trim():"";
  if(!text){say("Type the "+(sticky?"sticky note":"text")+" in the box first, then click the board to place it.");return;}
  pushUndo();
  var x=layer().getContext("2d"),size=18+stroke*3;
  x.save();x.font="700 "+size+"px sans-serif";
  var words=text.split(/\s+/),lines=[],cur="";
  words.forEach(function(w){var t=cur?cur+" "+w:w;
    if(x.measureText(t).width>260&&cur){lines.push(cur);cur=w;}else cur=t;});
  if(cur)lines.push(cur);
  if(sticky){
    var wdt=Math.min(300,Math.max.apply(null,lines.map(function(l){return x.measureText(l).width;}))+28);
    var hgt=lines.length*(size*1.3)+28;
    x.fillStyle="#fff3a6";x.strokeStyle="#26190e";x.lineWidth=2;
    x.beginPath();x.rect(p.x,p.y,wdt,hgt);x.fill();x.stroke();
    x.fillStyle="#26190e";x.textBaseline="top";
    lines.forEach(function(l,i){x.fillText(l,p.x+14,p.y+14+i*size*1.3);});
  }else{
    x.fillStyle=color;x.textBaseline="top";
    lines.forEach(function(l,i){x.fillText(l,p.x,p.y+i*size*1.3);});
  }
  x.restore();render();persist();
  say((sticky?"Sticky note":"Text")+" placed. Click again to place another, or switch tools.");
}
function onDown(e){
  e.preventDefault();var p=pos(e);
  if(tool==="text"||tool==="sticky"){placeText(p,tool==="sticky");return;}
  pushUndo();
  if(tool==="rect"||tool==="ellipse"||tool==="line"||tool==="arrow"){
    shapeStart=p;baseSnapshot=blankPage();baseSnapshot.getContext("2d").drawImage(layer(),0,0);drawing=true;return;
  }
  drawing=p;
  var x=layer().getContext("2d");x.save();styleStroke(x);
  x.beginPath();x.moveTo(p.x,p.y);x.lineTo(p.x+0.01,p.y+0.01);x.stroke();x.restore();
  render();
}
function onMove(e){
  if(!drawing)return;e.preventDefault();var p=pos(e);
  if(shapeStart){
    var fresh=blankPage();fresh.getContext("2d").drawImage(baseSnapshot,0,0);
    layers[pageIdx]=fresh;
    drawShape(layer().getContext("2d"),shapeStart,p);render();
    return;
  }
  var x=layer().getContext("2d");x.save();styleStroke(x);
  x.beginPath();x.moveTo(drawing.x,drawing.y);x.lineTo(p.x,p.y);x.stroke();x.restore();
  drawing=p;render();
}
function onUp(){
  if(!drawing)return;
  shapeStart=null;baseSnapshot=null;drawing=null;render();persist();
}
async function loadPdfBg(file){
  if(typeof pdfjsLib==="undefined"){say("The PDF reader did not load — reload the page and try again.");return;}
  say("Rendering "+file.name+" as board background on this device…");
  try{
    var pdf=await pdfjsLib.getDocument({data:(await file.arrayBuffer()).slice(0)}).promise;
    bgPages=[];layers=[];pageIdx=0;undoStack=[];redoStack=[];bgName=file.name;
    for(var p=1;p<=Math.min(pdf.numPages,50);p++){
      var pg=await pdf.getPage(p),vp1=pg.getViewport({scale:1});
      var vp=pg.getViewport({scale:Math.min(2.5,1600/Math.max(vp1.width,vp1.height))});
      var c=document.createElement("canvas");c.width=vp.width;c.height=vp.height;
      var x=c.getContext("2d");x.fillStyle="#ffffff";x.fillRect(0,0,c.width,c.height);
      await pg.render({canvasContext:x,viewport:vp}).promise;
      bgPages.push(c);layers.push(blankPage());
    }
    try{pdf.destroy();}catch(e){}
    render();
    say(file.name+" loaded: "+bgPages.length+" page(s). Annotate each page; marks are kept per page. Export PDF to get every page back.");
  }catch(e){say("Could not open that PDF: "+(e&&e.message||e));}
}
async function insertImage(file){
  var url=URL.createObjectURL(file);
  try{var im=await new Promise(function(res,rej){var i=new Image();
      i.onload=function(){res(i);};i.onerror=function(){rej(new Error("not a readable image"));};i.src=url;});
    pushUndo();
    var s=Math.min(1,(W*0.6)/im.width,(H*0.6)/im.height);
    layer().getContext("2d").drawImage(im,(W-im.width*s)/2,(H-im.height*s)/2,im.width*s,im.height*s);
    render();persist();say(file.name+" placed in the centre of the board.");
  }catch(e){say("Could not insert that image: "+e.message);}
  finally{URL.revokeObjectURL(url);}
}
function exportPng(){
  var out=blankPage();composite(out);
  out.toBlob(function(b){download(b,"whiteboard-page-"+(pageIdx+1)+".png");},"image/png");
  say("Downloaded this page as PNG.");
}
async function exportPdf(){
  if(typeof PDFLib==="undefined"){say("The PDF library did not load — reload the page and try again.");return;}
  var doc=await PDFLib.PDFDocument.create(),count=Math.max(layers.length,bgPages.length,1);
  var keep=pageIdx;
  for(var i=0;i<count;i++){pageIdx=i;var out=blankPage();composite(out);
    var blob=await new Promise(function(r){out.toBlob(r,"image/jpeg",0.92);});
    var img=await doc.embedJpg(new Uint8Array(await blob.arrayBuffer()));
    var page=doc.addPage([841.89,841.89*H/W]);
    page.drawImage(img,{x:0,y:0,width:page.getWidth(),height:page.getHeight()});}
  pageIdx=keep;render();
  download(new Blob([await doc.save()],{type:"application/pdf"}),"whiteboard.pdf");
  say("Downloaded whiteboard.pdf ("+count+" page(s), background and marks baked in).");
}
var CSS=".wb-wrap{box-sizing:border-box;max-width:100%;color:var(--ink,#26190e)}.wb-wrap *{box-sizing:border-box}"
+".wb-card{background:var(--panel,#fffdf7);border:var(--border,2px solid #26190e);border-radius:18px;padding:16px 18px;margin-top:14px;max-width:100%}"
+".wb-note{font-size:.9rem;line-height:1.55;color:var(--ink-2,#6b5b48);margin:6px 0}"
+".wb-tools{display:flex;flex-wrap:wrap;gap:6px}.wb-tools button.on{background:var(--yellow-soft,#fff6d9);font-weight:900}"
+".wb-grid{display:flex;flex-wrap:wrap;gap:12px;align-items:end}.wb-grid>div{flex:1 1 140px;min-width:0}"
+".wb-wrap input[type=text]{width:100%;background:var(--panel,#fffdf7);color:var(--ink,#26190e);border:2px solid var(--ink,#26190e);border-radius:12px;padding:9px 11px;font:inherit;font-size:.95rem;min-height:2.75rem}"
+".wb-wrap input[type=color]{width:100%;height:2.75rem;padding:2px 4px;background:var(--panel,#fffdf7);border:2px solid var(--ink,#26190e);border-radius:12px}"
+".wb-wrap input[type=range]{width:100%;min-height:2.75rem}"
+".wb-check{display:inline-flex;gap:8px;align-items:center;font-weight:700;min-height:2.75rem;margin-right:14px}"
+"#wbCanvas{width:100%;height:auto;border:2px solid var(--ink,#26190e);border-radius:12px;background:#fff;touch-action:none;cursor:crosshair;display:block}"
+"@media (max-width:480px){.wb-card{padding:14px}}";
var TOOLS=[["pen","Pen"],["highlighter","Highlighter"],["eraser","Eraser"],["rect","Rectangle"],
 ["ellipse","Ellipse"],["line","Line"],["arrow","Arrow"],["text","Text"],["sticky","Sticky note"]];
function init(){
  var root=el("whiteboardRoot");if(!root)return;
  dead=false;tool="pen";layers=[blankPage()];bgPages=[];bgName="";pageIdx=0;
  undoStack=[];redoStack=[];drawing=null;shapeStart=null;
  root.innerHTML="<style>"+CSS+"</style><div class=\"wb-wrap\">"
  +'<div class="wb-card"><h3>How to use</h3><p class="wb-note">Pick a tool and draw. '
  +"For text and sticky notes, type in the box first, then click where they should go. "
  +"Open a PDF to annotate it page by page, or just sketch. Export PNG or PDF when done. "
  +"<b>This board is solo</b> — there is no room link or live collaboration; export and send the file to share. "
  +"Nothing is uploaded, and nothing is saved unless you tick the keep box.</p>"
  +'<div class="wb-tools" role="toolbar" aria-label="Whiteboard tools">'
  +TOOLS.map(function(t){return '<button type="button" class="act2" data-wbtool="'+t[0]+'" aria-pressed="false">'+t[1]+"</button>";}).join("")
  +"</div>"
  +'<div class="wb-grid" style="margin-top:10px">'
  +'<div><label class="f" for="wbColor">Colour</label><input type="color" id="wbColor" value="#26190e"></div>'
  +'<div><label class="f" for="wbStroke">Stroke <span id="wbStrokeVal">4</span></label>'
  +'<input type="range" id="wbStroke" min="1" max="16" value="4"></div>'
  +'<div style="flex:2 1 220px"><label class="f" for="wbTextInput">Text / sticky note wording</label>'
  +'<input type="text" id="wbTextInput" placeholder="Type, then click the board" autocomplete="off"></div></div>'
  +'<div class="w-row"><button type="button" class="act2" id="wbUndo" disabled>Undo</button>'
  +'<button type="button" class="act2" id="wbRedo" disabled>Redo</button>'
  +'<button type="button" class="act2" id="wbClear">Clear this page</button>'
  +'<label class="act2" for="wbImg" style="display:inline-flex;align-items:center;cursor:pointer">Insert image</label>'
  +'<input type="file" id="wbImg" accept="image/*" hidden>'
  +'<label class="act2" for="wbPdfBg" style="display:inline-flex;align-items:center;cursor:pointer">PDF background</label>'
  +'<input type="file" id="wbPdfBg" accept="application/pdf" hidden></div>'
  +'<div class="w-row"><button type="button" class="act2" id="wbPrev" disabled>← Previous page</button>'
  +'<b id="wbNav">Board 1 of 1</b>'
  +'<button type="button" class="act2" id="wbNext">Next page →</button>'
  +'<button type="button" class="act2" id="wbAddPage">Add blank board</button></div>'
  +'<canvas id="wbCanvas" width="'+W+'" height="'+H+'" aria-label="Whiteboard canvas"></canvas>'
  +'<div><label class="wb-check"><input type="checkbox" id="wbPersist"> Keep this board in this browser (annotations only — re-open the PDF for its background)</label></div>'
  +'<div class="w-row"><button type="button" class="act" id="wbPng">Download PNG (this page)</button>'
  +'<button type="button" class="act2" id="wbPdf">Download PDF (all pages)</button>'
  +'<button type="button" class="act2" id="wbForget">Delete kept board</button></div>'
  +'<p class="msg" id="wbStatus" role="status" aria-live="polite">Blank board ready — pick Pen and draw.</p>'
  +"</div></div>";
  root.querySelectorAll("[data-wbtool]").forEach(function(b){b.onclick=function(){
    tool=b.getAttribute("data-wbtool");syncUi();
    if(tool==="text"||tool==="sticky")say("Type the wording, then click the board to place it.");};});
  el("wbColor").addEventListener("input",function(){color=this.value;});
  el("wbStroke").addEventListener("input",function(){stroke=+this.value;el("wbStrokeVal").textContent=this.value;});
  var c=cv();
  c.addEventListener("mousedown",onDown);c.addEventListener("mousemove",onMove);
  window.addEventListener("mouseup",onUp);
  c.addEventListener("touchstart",onDown,{passive:false});
  c.addEventListener("touchmove",onMove,{passive:false});
  c.addEventListener("touchend",onUp);
  el("wbUndo").onclick=function(){if(!undoStack.length)return;
    redoStack.push(snapshot());restore(undoStack.pop(),function(){persist();});};
  el("wbRedo").onclick=function(){if(!redoStack.length)return;
    undoStack.push(snapshot());restore(redoStack.pop(),function(){persist();});};
  el("wbClear").onclick=function(){pushUndo();layers[pageIdx]=blankPage();render();persist();
    say("Page cleared. Undo brings the marks back.");};
  el("wbPrev").onclick=function(){if(pageIdx>0){pageIdx--;undoStack=[];redoStack=[];render();}};
  el("wbNext").onclick=function(){
    if(bgPages.length){if(pageIdx<bgPages.length-1){pageIdx++;undoStack=[];redoStack=[];render();}}
    else{if(pageIdx>=layers.length-1)layers.push(blankPage());pageIdx++;undoStack=[];redoStack=[];render();}};
  el("wbAddPage").onclick=function(){layers.push(blankPage());pageIdx=layers.length-1;
    undoStack=[];redoStack=[];render();say("Blank board "+(pageIdx+1)+" added.");};
  el("wbImg").addEventListener("change",function(){var f=this.files&&this.files[0];this.value="";if(f)insertImage(f);});
  el("wbPdfBg").addEventListener("change",function(){var f=this.files&&this.files[0];this.value="";if(f)loadPdfBg(f);});
  el("wbPng").onclick=exportPng;el("wbPdf").onclick=exportPdf;
  el("wbPersist").addEventListener("change",function(){
    if(this.checked){persist();say("Board will be kept in this browser. Untick or use Delete kept board to remove it.");}
    else say("Board will not be kept after you leave — export to save it.");});
  el("wbForget").onclick=function(){try{localStorage.removeItem("spWhiteboard");}catch(e){}
    el("wbPersist").checked=false;say("Kept board deleted from this browser.");};
  try{var kept=JSON.parse(localStorage.getItem("spWhiteboard")||"null");
    if(kept&&kept.pages&&kept.pages.length){
      el("wbPersist").checked=true;
      layers=kept.pages.map(function(){return blankPage();});
      pageIdx=Math.min(kept.pageIdx||0,layers.length-1);
      var pending=kept.pages.length;
      kept.pages.forEach(function(data,i){
        if(!data){if(--pending===0)render();return;}
        var im=new Image();im.onload=function(){layers[i].getContext("2d").drawImage(im,0,0);
          if(--pending===0){render();say("Kept board restored from this browser.");}};
        im.onerror=function(){if(--pending===0)render();};im.src=data;});
    }}catch(e){}
  render();
  if(typeof WIDGET!=="undefined"&&WIDGET.stops)WIDGET.stops.push(function(){
    dead=true;window.removeEventListener("mouseup",onUp);});
}
if(typeof SELF_CONTAINED_WIDGETS!=="undefined")SELF_CONTAINED_WIDGETS["whiteboard"]=1;
window.__widgetInit=window.__widgetInit||{};
window.__widgetInit["whiteboard"]=init;
window.__whiteboardTest={tools:function(){return TOOLS.map(function(t){return t[0];});},
  state:function(){return{pageIdx:pageIdx,pages:Math.max(layers.length,bgPages.length),
    undo:undoStack.length,redo:redoStack.length,tool:tool};}};
__lazyFill("whiteboard",{id:"whiteboard",cat:"Design",name:"Whiteboard",desc:DESC,
 widget:"whiteboard",
 extras:'<div id="whiteboardRoot"><p class="msg" aria-live="polite">Loading whiteboard…</p></div>',
 sample:""});
})();
