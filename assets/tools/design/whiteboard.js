/* Stackpile tool: whiteboard (Design). Loaded on demand.
   Whiteboard: pen, highlighter, eraser, shapes, arrow, text, sticky
   notes, image insert, laser pointer, undo/redo (solo), a PDF page as
   background with page navigation (annotations kept per page), PNG/PDF
   export, and opt-in local session persistence. Collaboration rooms
   (code/link/QR, host approval, presence, live cursors, chat) run over
   the same peer-to-peer channel as P2P Share — board contents never pass
   through our server; manual code exchange needs no server at all. */
"use strict";
(function(){
var DESC="A whiteboard in your browser, solo or live with others: pen, highlighter, eraser, rectangle, ellipse, line and arrow shapes, text, sticky notes and image insert, with colour and stroke controls and undo/redo. Open a PDF as the background and annotate page by page — each page keeps its own marks — then export PNG or PDF. Tick the box to keep the board in this browser between visits; otherwise nothing is saved. Open a collaboration room to draw together live — presence, cursors, chat and a laser pointer over an encrypted peer-to-peer connection, with host approval for every joiner — or keep it solo. Board contents never pass through our server.";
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
/* ---------- collaboration (room or manual, peer-to-peer) ---------- */
if(!window.StackpileP2P){try{var __x=new XMLHttpRequest();__x.open("GET",location.origin+"/assets/js/p2p-core.js"+(window.__SPV?"?v="+window.__SPV:""),false);__x.send(null);if(__x.status>=200&&__x.status<300)(0,eval)(__x.responseText);}catch(e){}}
var P2P=window.StackpileP2P||null;
var session=null,manualWb=null,manualLink=null,connectedPeers={},peerNames={},myName="";
var cursorEls={},lastCursorSent=0,shapeEnd=null;
function inRoom(){return !!(session||manualLink);}
function wbSend(obj,exceptId){
  if(session){session.broadcastJson(obj,exceptId||null);return;}
  if(manualLink)manualLink.sendJson(obj);
}
function wbOp(op){op.t="wb-op";wbSend(op);}
function applyRemoteSeg(op){
  if(!layers[op.page])layers[op.page]=blankPage();
  var x=layers[op.page].getContext("2d");x.save();
  x.lineCap="round";x.lineJoin="round";
  if(op.tool==="highlighter"){x.globalAlpha=0.35;x.strokeStyle=op.color;x.lineWidth=op.stroke*5;}
  else if(op.tool==="eraser"){x.globalAlpha=1;x.lineWidth=op.stroke*7;x.globalCompositeOperation="destination-out";}
  else{x.globalAlpha=1;x.strokeStyle=op.color;x.lineWidth=op.stroke;}
  x.beginPath();x.moveTo(op.x1,op.y1);x.lineTo(op.x2,op.y2);x.stroke();x.restore();
}
function applyRemoteShape(op){
  if(!layers[op.page])layers[op.page]=blankPage();
  var keepTool=tool,keepColor=color,keepStroke=stroke;
  tool=op.tool;color=op.color;stroke=op.stroke;
  drawShape(layers[op.page].getContext("2d"),{x:op.x1,y:op.y1},{x:op.x2,y:op.y2});
  tool=keepTool;color=keepColor;stroke=keepStroke;
}
function applyRemoteText(op){
  if(!layers[op.page])layers[op.page]=blankPage();
  var keepPage=pageIdx,keepColor=color,keepStroke=stroke;
  pageIdx=op.page;color=op.color;stroke=op.stroke;
  var input=el("wbTextInput"),keepVal=input?input.value:"";
  if(input)input.value=op.text;
  placeText({x:op.x,y:op.y},op.sticky,true);
  if(input)input.value=keepVal;
  pageIdx=keepPage;color=keepColor;stroke=keepStroke;
}
function applyWbMessage(fromId,obj){
  if(obj.t==="wb-op"){
    if(obj.kind==="seg")applyRemoteSeg(obj);
    else if(obj.kind==="shape")applyRemoteShape(obj);
    else if(obj.kind==="text")applyRemoteText(obj);
    else if(obj.kind==="clear"){layers[obj.page]=blankPage();}
    else if(obj.kind==="image"&&obj.dataUrl){
      if(!layers[obj.page])layers[obj.page]=blankPage();
      var im=new Image();im.onload=function(){
        var s=Math.min(1,(W*0.6)/im.width,(H*0.6)/im.height);
        layers[obj.page].getContext("2d").drawImage(im,(W-im.width*s)/2,(H-im.height*s)/2,im.width*s,im.height*s);
        render();};im.src=obj.dataUrl;
    }
    else if(obj.kind==="bg"&&obj.dataUrl){
      var bg=new Image();bg.onload=function(){
        var c=document.createElement("canvas");c.width=bg.width;c.height=bg.height;
        c.getContext("2d").drawImage(bg,0,0);
        bgPages[obj.page]=c;bgName=obj.name||bgName;
        if(!layers[obj.page])layers[obj.page]=blankPage();
        render();};bg.src=obj.dataUrl;
    }
    render();
  }
  else if(obj.t==="wb-sync"){
    (obj.pages||[]).forEach(function(data,i){
      if(!data)return;
      if(!layers[i])layers[i]=blankPage();
      var im=new Image();im.onload=function(){layers[i].getContext("2d").drawImage(im,0,0);render();};im.src=data;
    });
    (obj.bg||[]).forEach(function(data,i){
      if(!data)return;
      var bg=new Image();bg.onload=function(){
        var c=document.createElement("canvas");c.width=bg.width;c.height=bg.height;
        c.getContext("2d").drawImage(bg,0,0);bgPages[i]=c;
        if(!layers[i])layers[i]=blankPage();render();};bg.src=data;
    });
    if(obj.bgName)bgName=obj.bgName;
    say("Board synced from the host.");
  }
  else if(obj.t==="wb-cursor"){showCursor(fromId,obj);}
  else if(obj.t==="wb-laser"){showLaser(fromId,obj);}
  else if(obj.t==="wb-chat"){addChat(obj.name||peerNames[fromId]||"Peer",obj.text);}
  else if(obj.t==="hello"){peerNames[fromId]=obj.name||peerNames[fromId];renderPresence();}
}
function showCursor(fromId,obj){
  var stage=el("wbStage");if(!stage||obj.page!==pageIdx)return;
  var dot=cursorEls[fromId];
  if(!dot){dot=document.createElement("div");dot.className="wb-cursor";
    dot.innerHTML="<span></span>";stage.appendChild(dot);cursorEls[fromId]=dot;}
  dot.style.left=(obj.x/W*100)+"%";dot.style.top=(obj.y/H*100)+"%";
  dot.style.background=obj.color||"#b3261e";
  dot.querySelector("span").textContent=obj.name||peerNames[fromId]||"Peer";
  dot.style.opacity="1";
  clearTimeout(dot._fade);dot._fade=setTimeout(function(){dot.style.opacity="0";},2500);
}
function showLaser(fromId,obj){
  var stage=el("wbStage");if(!stage||obj.page!==pageIdx)return;
  var dot=document.createElement("div");dot.className="wb-laser";
  dot.style.left=(obj.x/W*100)+"%";dot.style.top=(obj.y/H*100)+"%";
  stage.appendChild(dot);
  setTimeout(function(){dot.style.opacity="0";},450);
  setTimeout(function(){dot.remove();},800);
}
function addChat(name,text){
  var box=el("wbChatLog");if(!box)return;
  var row=document.createElement("div");
  row.innerHTML="<b></b> <span></span>";
  row.querySelector("b").textContent=name+":";
  row.querySelector("span").textContent=text;
  box.appendChild(row);box.scrollTop=box.scrollHeight;
}
function renderPresence(){
  var box=el("wbPresence");if(!box)return;
  var people=[];
  if(session){
    people.push({name:myName+" (you"+(session.role==="host"?", host":"")+")",on:true});
    if(session.role==="guest")people.push({name:"Host",on:!!connectedPeers.host});
    (session.peers||[]).forEach(function(p){
      if(session.role==="guest"&&p.id===session.selfId)return;
      peerNames[p.id]=p.name;
      people.push({name:p.name+(p.status==="pending"?" — waiting":""),on:!!connectedPeers[p.id],id:p.id,status:p.status});
    });
  }else if(manualLink){
    people.push({name:myName+" (you)",on:true});
    people.push({name:peerNames.manual||"Manual peer",on:!!connectedPeers.manual});
  }
  if(!people.length){box.innerHTML='<p class="wb-note">Solo board. Open a room below to draw together.</p>';return;}
  box.innerHTML=people.map(function(p){
    var initials=p.name.replace(/[^A-Za-z ]/g,"").split(" ").filter(Boolean).slice(0,2)
      .map(function(w){return w[0].toUpperCase();}).join("")||"?";
    var html='<span class="wb-person"><span class="wb-avatar'+(p.on?" on":"")+'">'+initials+'</span>'+P2P.esc(p.name)+'</span>';
    if(session&&session.role==="host"&&p.status==="pending"&&p.id){
      html+=' <button type="button" class="act" data-wb-approve="'+p.id+'">Approve</button>'
        +' <button type="button" class="act2" data-wb-reject="'+p.id+'">Reject</button>';
    }
    return html;
  }).join(" ");
  box.querySelectorAll("[data-wb-approve]").forEach(function(b){
    b.onclick=function(){session.decide(b.getAttribute("data-wb-approve"),"approve");};});
  box.querySelectorAll("[data-wb-reject]").forEach(function(b){
    b.onclick=function(){session.decide(b.getAttribute("data-wb-reject"),"reject");};});
}
function wbHooks(){
  return {
    onStatus:function(t,e){say(t,e);},
    onPeers:function(){renderPresence();},
    onPeerConnected:function(peerId,link){
      connectedPeers[peerId]=true;
      link.sendJson({t:"hello",name:myName});
      if(session&&session.role==="host"){
        link.sendJson({t:"wb-sync",bgName:bgName,
          pages:layers.map(function(l){return l?l.toDataURL("image/png"):null;}),
          bg:bgPages.map(function(c){return c?c.toDataURL("image/jpeg",0.7):null;})});
      }
      say("Connected — drawing together live, peer to peer.");
      renderPresence();syncUi();
    },
    onPeerMessage:function(peerId,obj,link){
      applyWbMessage(peerId,obj);
      if(session&&session.role==="host"&&obj.t&&obj.t.indexOf("wb-")===0){
        session.broadcastJson(obj,peerId);
      }
    },
    onPeerGone:function(peerId){
      delete connectedPeers[peerId];
      if(cursorEls[peerId]){cursorEls[peerId].remove();delete cursorEls[peerId];}
      say((peerNames[peerId]||"A peer")+" left the board.");
      renderPresence();
    },
    onPeerFailed:function(){renderPresence();}
  };
}
function broadcastBg(){
  if(!inRoom())return;
  bgPages.slice(0,20).forEach(function(c,i){
    wbOp({kind:"bg",page:i,name:bgName,dataUrl:c.toDataURL("image/jpeg",0.7)});
  });
  if(bgPages.length>20)say("Shared the first 20 PDF pages as background; later pages stay local.");
}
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
  if(u)u.disabled=inRoom()||!undoStack.length;if(r)r.disabled=inRoom()||!redoStack.length;
  if(u)u.title=inRoom()?"Undo is solo-only — in a room, erase your own marks":"";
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
function placeText(p,sticky,remote){
  var input=el("wbTextInput"),text=input?input.value.trim():"";
  if(!text){if(!remote)say("Type the "+(sticky?"sticky note":"text")+" in the box first, then click the board to place it.");return;}
  if(!remote)pushUndo();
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
  if(!remote){
    wbOp({kind:"text",page:pageIdx,text:text,sticky:!!sticky,x:p.x,y:p.y,color:color,stroke:stroke});
    say((sticky?"Sticky note":"Text")+" placed. Click again to place another, or switch tools.");
  }
}
function onDown(e){
  e.preventDefault();var p=pos(e);
  if(tool==="laser"){wbSend({t:"wb-laser",page:pageIdx,x:p.x,y:p.y});showLaser("me",{page:pageIdx,x:p.x,y:p.y});drawing=p;return;}
  if(tool==="text"||tool==="sticky"){placeText(p,tool==="sticky");return;}
  pushUndo();
  if(tool==="rect"||tool==="ellipse"||tool==="line"||tool==="arrow"){
    shapeStart=p;baseSnapshot=blankPage();baseSnapshot.getContext("2d").drawImage(layer(),0,0);drawing=true;return;
  }
  drawing=p;
  var x=layer().getContext("2d");x.save();styleStroke(x);
  x.beginPath();x.moveTo(p.x,p.y);x.lineTo(p.x+0.01,p.y+0.01);x.stroke();x.restore();
  wbOp({kind:"seg",page:pageIdx,tool:tool,color:color,stroke:stroke,x1:p.x,y1:p.y,x2:p.x+0.01,y2:p.y+0.01});
  render();
}
function onMove(e){
  var p=pos(e);
  if(inRoom()){
    var now=Date.now();
    if(now-lastCursorSent>60){lastCursorSent=now;
      wbSend({t:"wb-cursor",page:pageIdx,x:p.x,y:p.y,name:myName,color:color});}
  }
  if(!drawing)return;e.preventDefault();
  if(tool==="laser"){wbSend({t:"wb-laser",page:pageIdx,x:p.x,y:p.y});showLaser("me",{page:pageIdx,x:p.x,y:p.y});drawing=p;return;}
  if(shapeStart){shapeEnd=p;
    var fresh=blankPage();fresh.getContext("2d").drawImage(baseSnapshot,0,0);
    layers[pageIdx]=fresh;
    drawShape(layer().getContext("2d"),shapeStart,p);render();
    return;
  }
  var x=layer().getContext("2d");x.save();styleStroke(x);
  x.beginPath();x.moveTo(drawing.x,drawing.y);x.lineTo(p.x,p.y);x.stroke();x.restore();
  wbOp({kind:"seg",page:pageIdx,tool:tool,color:color,stroke:stroke,x1:drawing.x,y1:drawing.y,x2:p.x,y2:p.y});
  drawing=p;render();
}
function onUp(){
  if(!drawing)return;
  if(shapeStart&&shapeEnd){
    wbOp({kind:"shape",page:pageIdx,tool:tool,color:color,stroke:stroke,
      x1:shapeStart.x,y1:shapeStart.y,x2:shapeEnd.x,y2:shapeEnd.y});
  }
  shapeStart=null;shapeEnd=null;baseSnapshot=null;drawing=null;render();persist();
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
    render();broadcastBg();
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
    if(inRoom()&&file.size<1200000){
      var reader=new FileReader();
      reader.onload=function(){wbOp({kind:"image",page:pageIdx,dataUrl:String(reader.result)});};
      reader.readAsDataURL(file);
    }else if(inRoom())say("That image is too large to share live (over ~1.2 MB) — it stays on your board only.");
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
+"#wbStage{position:relative;max-width:100%}"
+".wb-cursor{position:absolute;width:12px;height:12px;border-radius:50%;border:2px solid #fff;transform:translate(-50%,-50%);pointer-events:none;transition:opacity .4s;z-index:3}"
+".wb-cursor span{position:absolute;left:14px;top:-4px;background:var(--ink,#26190e);color:var(--panel,#fffdf7);font-size:.7rem;font-weight:700;padding:1px 6px;border-radius:8px;white-space:nowrap}"
+".wb-laser{position:absolute;width:18px;height:18px;border-radius:50%;background:#e5484d;box-shadow:0 0 14px 6px rgba(229,72,77,.55);transform:translate(-50%,-50%);pointer-events:none;transition:opacity .35s;z-index:3}"
+".wb-person{display:inline-flex;align-items:center;gap:6px;margin:2px 10px 2px 0;font-weight:700}"
+".wb-avatar{display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:50%;border:2px solid var(--ink,#26190e);background:var(--panel,#fffdf7);font-size:.75rem}"
+".wb-avatar.on{background:var(--yellow-soft,#fff6d9)}"
+"#wbChatLog{max-height:160px;overflow:auto;border:2px solid var(--ink,#26190e);border-radius:12px;padding:8px 12px;margin:6px 0;background:var(--panel,#fffdf7)}"
+".wb-wrap textarea{width:100%;background:var(--panel,#fffdf7);color:var(--ink,#26190e);border:2px solid var(--ink,#26190e);border-radius:12px;padding:9px 11px;font:inherit;min-height:4rem;word-break:break-all}"
+"@media (max-width:480px){.wb-card{padding:14px}}";
var TOOLS=[["pen","Pen"],["highlighter","Highlighter"],["eraser","Eraser"],["rect","Rectangle"],
 ["ellipse","Ellipse"],["line","Line"],["arrow","Arrow"],["text","Text"],["sticky","Sticky note"],["laser","Laser pointer"]];
function init(){
  var root=el("whiteboardRoot");if(!root)return;
  dead=false;tool="pen";layers=[blankPage()];bgPages=[];bgName="";pageIdx=0;
  session=null;manualWb=null;manualLink=null;connectedPeers={};peerNames={};cursorEls={};
  myName=P2P?P2P.randomName():"Guest";
  undoStack=[];redoStack=[];drawing=null;shapeStart=null;
  root.innerHTML="<style>"+CSS+"</style><div class=\"wb-wrap\">"
  +'<div class="wb-card"><h3>How to use</h3><p class="wb-note">Pick a tool and draw. '
  +"For text and sticky notes, type in the box first, then click where they should go. "
  +"Open a PDF to annotate it page by page, or just sketch. Export PNG or PDF when done. "
  +"Draw solo, or open a collaboration room below to draw together live. "
  +"Nothing is uploaded, and nothing is saved unless you tick the keep box.</p>"
  +'<div class="wb-card" style="margin:0 0 14px"><h3>Draw together (optional)</h3>'
  +'<p class="wb-note">Presence, live cursors, chat and the laser pointer travel directly '
  +"browser-to-browser, encrypted. Our server only introduces you — it never sees the board. "
  +"Rooms hold up to 8 people, expire after 15 minutes idle, and every join needs the host's approval. "
  +"Undo is solo-only; in a room, erase your own marks. Keep this tab open while collaborating.</p>"
  +'<div class="wb-grid"><div><label class="f" for="wbName">Your display name</label>'
  +'<input type="text" id="wbName" maxlength="40" autocomplete="off"></div>'
  +'<div><label class="f" for="wbJoinCode">Join with a 6-character code</label>'
  +'<input type="text" id="wbJoinCode" maxlength="6" style="text-transform:uppercase;letter-spacing:.3em" autocomplete="off"></div></div>'
  +'<div class="w-row"><button type="button" class="act" id="wbCreateRoom">Create room</button>'
  +'<button type="button" class="act2" id="wbJoinRoom">Ask to join</button>'
  +'<button type="button" class="act2" id="wbLeaveRoom">Leave / close room</button></div>'
  +'<div id="wbRoomBox" hidden><p class="wb-note">Room code <b id="wbRoomCode" style="letter-spacing:.3em"></b> — share the link or QR:</p>'
  +'<canvas id="wbQr" width="440" height="440" style="display:block;margin:8px auto;max-width:220px;width:100%;height:auto;border:2px solid var(--ink,#26190e);border-radius:12px;background:#fff" aria-label="QR code for the whiteboard room link"></canvas>'
  +'<label class="f" for="wbRoomLink">Room link (the # key never reaches our server)</label>'
  +'<input type="text" id="wbRoomLink" readonly>'
  +'<div class="w-row"><button type="button" class="act2" id="wbCopyLink">Copy link</button></div></div>'
  +'<div id="wbPresence"><p class="wb-note">Solo board. Open a room to draw together.</p></div>'
  +'<details><summary>No-server manual connection</summary>'
  +'<p class="wb-note">Exchange connection codes instead — nothing touches Stackpile.</p>'
  +'<div class="w-row"><button type="button" class="act2" id="wbManualCreate">Create my code</button></div>'
  +'<label class="f" for="wbManualOffer">Your offer code</label><textarea id="wbManualOffer" readonly></textarea>'
  +'<label class="f" for="wbManualAnswer">Paste their answer code</label><textarea id="wbManualAnswer"></textarea>'
  +'<div class="w-row"><button type="button" class="act2" id="wbManualAccept">Connect</button></div>'
  +'<label class="f" for="wbManualJoinOffer">Or paste a sender offer code</label><textarea id="wbManualJoinOffer"></textarea>'
  +'<div class="w-row"><button type="button" class="act2" id="wbManualJoin">Create answer code</button></div>'
  +'<label class="f" for="wbManualJoinAnswer">Your answer code</label><textarea id="wbManualJoinAnswer" readonly></textarea>'
  +"</details></div>"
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
  +'<div id="wbStage"><canvas id="wbCanvas" width="'+W+'" height="'+H+'" aria-label="Whiteboard canvas"></canvas></div>'
  +'<div id="wbChatBox"><h4>Room chat</h4><div id="wbChatLog" aria-live="polite"></div>'
  +'<div class="wb-grid"><div style="flex:3 1 220px"><label class="f" for="wbChatIn">Message (peer-to-peer, never stored)</label>'
  +'<input type="text" id="wbChatIn" maxlength="500" autocomplete="off" placeholder="Join a room to chat"></div>'
  +'<div style="flex:0 1 auto"><button type="button" class="act2" id="wbChatSend">Send</button></div></div></div>'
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
    wbOp({kind:"clear",page:pageIdx});
    say(inRoom()?"Page cleared for everyone in the room.":"Page cleared. Undo brings the marks back.");};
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
  el("wbName").value=myName;
  el("wbName").addEventListener("change",function(){myName=this.value.trim()||myName;renderPresence();});
  function wbJoin(code,secret,inviteToken){
    if(!P2P){say("Collaboration core did not load — reload the page.",true);return;}
    if(session){say("Already in a room — leave it first.",true);return;}
    myName=el("wbName").value.trim()||myName;
    session=new P2P.RoomSession("whiteboard",wbHooks());
    session.join(code,myName,secret,inviteToken).then(function(){
      say("Asked to join room "+code+". Wait for the host to approve you — keep this tab open.");
      renderPresence();syncUi();
    }).catch(function(e){session=null;say(e.message,true);});
  }
  el("wbCreateRoom").onclick=function(){
    if(!P2P){say("Collaboration core did not load — reload the page.",true);return;}
    if(session){say("A room is already open.",true);return;}
    myName=el("wbName").value.trim()||myName;
    session=new P2P.RoomSession("whiteboard",wbHooks());
    session.create().then(function(data){
      el("wbRoomBox").hidden=false;
      el("wbRoomCode").textContent=data.code;
      var link=P2P.buildJoinLink("whiteboard",data.code,data.secret,"");
      el("wbRoomLink").value=link;
      P2P.drawQr(el("wbQr"),link);
      say("Room "+data.code+" is open. Share the link and approve joiners by name.");
      renderPresence();syncUi();
    }).catch(function(e){session=null;say(e.message+" Manual connection below needs no server.",true);});
  };
  el("wbJoinRoom").onclick=function(){
    var code=el("wbJoinCode").value.trim().toUpperCase();
    if(code.length!==6){say("Room codes are 6 characters.",true);return;}
    wbJoin(code,"","");
  };
  el("wbLeaveRoom").onclick=function(){
    if(session){session.stop(true);session=null;}
    if(manualLink){manualLink.close();manualLink=null;manualWb=null;}
    connectedPeers={};
    el("wbRoomBox").hidden=true;
    renderPresence();syncUi();
    say("Left the room. The board stays as it is on your screen.");
  };
  el("wbCopyLink").onclick=function(){
    if(P2P)P2P.copyText(el("wbRoomLink").value).then(function(){say("Room link copied.");})
      .catch(function(e){say(e.message,true);});
  };
  function manualWbHooks(){
    var h=wbHooks();
    return {onConnected:function(){h.onPeerConnected("manual",manualLink);},
      onMessage:function(obj){applyWbMessage("manual",obj);},
      onTimeout:function(){say(P2P.NAT_MESSAGE,true);},
      onState:function(s){if(s==="failed")say(P2P.NAT_MESSAGE,true);}};
  }
  el("wbManualCreate").onclick=function(){
    if(!P2P)return;
    say("Building your connection code…");
    P2P.manualOffer(manualWbHooks()).then(function(m){
      manualWb=m;manualLink=m.link;el("wbManualOffer").value=m.codeText;
      say("Send that code to the other device, then paste their answer here.");
      renderPresence();syncUi();
    }).catch(function(e){say(e.message,true);});
  };
  el("wbManualAccept").onclick=function(){
    if(!manualWb){say("Create your code first.",true);return;}
    manualWb.acceptAnswer(el("wbManualAnswer").value)
      .then(function(){say("Answer accepted — connecting directly…");})
      .catch(function(e){say(e.message,true);});
  };
  el("wbManualJoin").onclick=function(){
    if(!P2P)return;
    P2P.manualAnswer(el("wbManualJoinOffer").value,manualWbHooks()).then(function(m){
      manualLink=m.link;el("wbManualJoinAnswer").value=m.codeText;
      say("Send this answer code back. Keep this tab open.");
      renderPresence();syncUi();
    }).catch(function(e){say(e.message,true);});
  };
  function sendChat(){
    var input=el("wbChatIn"),text=input.value.trim();
    if(!text)return;
    if(!inRoom()){say("Join a room first — chat travels peer-to-peer.",true);return;}
    myName=el("wbName").value.trim()||myName;
    wbSend({t:"wb-chat",name:myName,text:text});
    addChat(myName+" (you)",text);
    input.value="";
  }
  el("wbChatSend").onclick=sendChat;
  el("wbChatIn").addEventListener("keydown",function(e){if(e.key==="Enter")sendChat();});
  if(P2P){
    var joinLink=P2P.parseJoinLink();
    if(joinLink){
      el("wbJoinCode").value=joinLink.code;
      el("wbJoinRoom").textContent="Ask to join room "+joinLink.code;
      el("wbJoinRoom").onclick=function(){wbJoin(joinLink.code,joinLink.secret,joinLink.inviteToken);};
      say("Room link detected for "+joinLink.code+". Check your display name, then press Ask to join.");
    }
    P2P.health().then(function(h){
      if(h&&!h.configured)say("Room signalling is not switched on yet on this site — the no-server manual connection below works fully. Solo drawing works as always.");
    });
  }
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
    dead=true;window.removeEventListener("mouseup",onUp);
    if(session)session.stop(false);
    if(manualLink)manualLink.close();});
}
if(typeof SELF_CONTAINED_WIDGETS!=="undefined")SELF_CONTAINED_WIDGETS["whiteboard"]=1;
window.__widgetInit=window.__widgetInit||{};
window.__widgetInit["whiteboard"]=init;
window.__whiteboardTest={tools:function(){return TOOLS.map(function(t){return t[0];});},
  state:function(){return{pageIdx:pageIdx,pages:Math.max(layers.length,bgPages.length),
    undo:undoStack.length,redo:redoStack.length,tool:tool,
    collab:{inRoom:inRoom(),connected:Object.keys(connectedPeers).length}};}};
__lazyFill("whiteboard",{id:"whiteboard",cat:"Design",name:"Whiteboard",desc:DESC,
 widget:"whiteboard",
 extras:'<div id="whiteboardRoot"><p class="msg" aria-live="polite">Loading whiteboard…</p></div>',
 sample:""});
})();
