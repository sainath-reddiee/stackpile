/* Stackpile tool: thumbnail-outline (Images). Loaded on demand by assets/js/tool-lazy.js.
   Upload an image, remove its background with the same on-device model
   as AI Background Removal (U²-Netp, Apache-2.0, via ONNX Runtime Web —
   reusing the shared aiImgModel loader/cache when present, so a model
   already downloaded there is not downloaded again), then draw a
   coloured outline around the subject, preview it live, add an
   optional text label, and export PNG at original size and at
   1280×720 thumbnail size. The model (4.6 MB) downloads only when the
   user presses the button that says so — never when the tool opens or
   a file is chosen — and the photo is never uploaded. If the image
   already has transparency, that alpha can be used directly with no
   download at all. If the model cannot be downloaded or run, the tool
   says so plainly and points at AI Background Removal; it does not
   fake an outline around the whole picture. */
"use strict";
(function(){
var DESC="Make a thumbnail-style cut-out with a bold coloured outline around the subject. Add an image, then press the button to download the background-removal model (U²-Net-lite, 4.6 MB, one time — it is never downloaded just by opening this tool, and if you have used AI Background Removal before it is already cached) and remove the background on this device; your photo is never uploaded. Already have a transparent PNG? Its transparency can be used directly with no download. Then set the outline thickness and colour with a live preview on a transparent checkerboard or a background colour you pick, add an optional text label, and export PNG at the original size or at 1280×720 thumbnail size. Edges are only as clean as a 4.6 MB model can make them — hair and fur will fringe, and busy backgrounds can confuse it.";
var MODEL_URL="https://huggingface.co/BritishWerewolf/U-2-Netp/resolve/main/onnx/model.onnx";
var MODEL_LABEL="U²-Net-lite model (4.6 MB)";
var ORT_URL="https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/ort.min.js";

var src=null;      /* {name,canvas,width,height,hasAlpha} original image */
var subject=null;  /* canvas with transparent background, original size */
var busy=false,modelReady=false,lastExport=null,dead=false,renderQueued=false;

function el(id){return document.getElementById(id);}
function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");}
function fmtB(n){return (typeof fmtBytes==="function")?fmtBytes(n):Math.max(1,Math.round(n/1024))+" KB";}
function say(t,cls){var m=el("toStatus");if(m){m.textContent=t;m.className="msg"+(cls?" "+cls:"");}}
function mkCanvas(w,h){var c=document.createElement("canvas");c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c;}

var CSS=
".to-wrap{box-sizing:border-box;max-width:100%;color:var(--ink,#26190e)}"+
".to-wrap *{box-sizing:border-box}"+
".to-card{background:var(--panel,#fffdf7);border:var(--border,2px solid #26190e);border-radius:18px;padding:16px 18px;margin-top:14px;max-width:100%}"+
".to-card h3{margin:0 0 8px;font-size:1.08rem;font-weight:900}"+
".to-note{font-size:.9rem;line-height:1.55;color:var(--ink-2,#6b5b48);margin:6px 0}"+
".to-warn{background:var(--yellow-soft,#fff6d9);border:var(--border,2px solid #26190e);border-radius:14px;padding:10px 13px;font-size:.9rem;font-weight:600;line-height:1.5;margin:10px 0;color:var(--ink,#26190e)}"+
".to-wrap select,.to-wrap input[type=text]{width:100%;background:var(--panel,#fffdf7);color:var(--ink,#26190e);border:2px solid var(--ink,#26190e);border-radius:12px;padding:9px 11px;font:inherit;font-size:.95rem;min-height:2.75rem}"+
".to-wrap input[type=color]{width:100%;height:2.75rem;padding:2px 4px;background:var(--panel,#fffdf7);border:2px solid var(--ink,#26190e);border-radius:12px}"+
".to-wrap input[type=range]{width:100%;min-height:2.75rem}"+
".to-grid{display:flex;flex-wrap:wrap;gap:12px}"+
".to-grid>div{flex:1 1 140px;min-width:0}"+
".to-stage{border:2px solid var(--ink,#26190e);border-radius:14px;overflow:hidden;margin-top:10px;background:repeating-conic-gradient(#cfc4ae 0% 25%,#f3ead6 0% 50%) 0 0/22px 22px}"+
".to-stage canvas{display:block;width:100%;height:auto;max-width:100%}"+
".to-result{border:var(--border,2px solid #26190e);border-radius:16px;background:var(--panel,#fffdf7);padding:14px;margin-top:14px;box-shadow:3px 3px 0 var(--ink,#26190e)}"+
".to-result h4{margin:0 0 6px;overflow-wrap:anywhere}"+
"@media (max-width:480px){.to-card{padding:14px}}";

/* ---------- intake ---------- */
function loadImageFile(file){
  return new Promise(function(resolve,reject){
    var url=URL.createObjectURL(file),im=new Image();
    im.onload=function(){URL.revokeObjectURL(url);resolve(im);};
    im.onerror=function(){URL.revokeObjectURL(url);reject(new Error("that file could not be read as an image"));};
    im.src=url;
  });
}
function detectAlpha(canvas){
  /* Sample on a small copy: any meaningfully transparent pixel counts. */
  var sc=Math.min(1,160/Math.max(canvas.width,canvas.height));
  var t=mkCanvas(canvas.width*sc,canvas.height*sc),x=t.getContext("2d");
  x.drawImage(canvas,0,0,t.width,t.height);
  try{
    var d=x.getImageData(0,0,t.width,t.height).data;
    for(var i=3;i<d.length;i+=4)if(d[i]<245)return true;
  }catch(e){}
  return false;
}
async function addFile(file){
  if(busy||!file)return;
  busy=true;syncUi();
  try{
    var im=await loadImageFile(file);
    var c=mkCanvas(im.width,im.height);
    c.getContext("2d").drawImage(im,0,0);
    src={name:file.name,canvas:c,width:im.width,height:im.height,hasAlpha:detectAlpha(c)};
    subject=null;lastExport=null;
    var r=el("toResult");if(r){r.hidden=true;r.innerHTML="";}
    say(file.name+" loaded ("+im.width+" × "+im.height+" px). "+
      (src.hasAlpha
        ?"It already has transparency, so you can use that directly with no download — or still run the model below."
        :"Nothing has been downloaded. Press the button below when you are ready to download the 4.6 MB model (once) and remove the background on this device."));
    renderPreview();
  }catch(e){
    say("That image could not be opened ("+String((e&&e.message)||e).slice(0,120)+"). Try a JPG, PNG or WebP photo.","err");
  }finally{busy=false;syncUi();}
}

/* ---------- model (shared loader first, same-pattern fallback) ---------- */
function loadModel(){
  if(typeof aiImgModel==="function"){
    /* Same key + URL as AI Background Removal: a model already fetched
       there is reused from the shared cache, not downloaded again.
       Progress is reported into this tool's status line. */
    return aiImgModel("u2netp",MODEL_URL,"toStatus",MODEL_LABEL);
  }
  if(window.__toModelPromise)return window.__toModelPromise;
  window.__toModelPromise=new Promise(function(resolve,reject){
    function withOrt(ort){
      say("Downloading the "+MODEL_LABEL+" — one time, then your browser caches it. Your photo is not uploaded.");
      fetch(MODEL_URL).then(function(r){
        if(!r.ok)throw new Error("download failed (HTTP "+r.status+")");
        var total=parseInt(r.headers.get("Content-Length")||"0",10),loaded=0;
        if(!r.body||!r.body.getReader)return r.arrayBuffer();
        var reader=r.body.getReader(),chunks=[];
        function pump(){
          return reader.read().then(function(res){
            if(res.done){
              var buf=new Uint8Array(loaded),off=0;
              chunks.forEach(function(ch){buf.set(ch,off);off+=ch.length;});
              return buf.buffer;
            }
            chunks.push(res.value);loaded+=res.value.length;
            say("Downloading the "+MODEL_LABEL+" — "+(loaded/1048576).toFixed(1)+
              (total?" / "+(total/1048576).toFixed(1):"")+" MB (one-time; your browser caches it for next time)");
            return pump();
          });
        }
        return pump();
      }).then(function(buf){
        say("Loading the model into your browser…");
        return ort.InferenceSession.create(buf);
      }).then(function(session){resolve({ort:ort,session:session});},reject);
    }
    if(window.ort){withOrt(window.ort);return;}
    var s=document.createElement("script");
    s.src=ORT_URL;
    s.onload=function(){
      if(window.ort){
        try{window.ort.env.wasm.wasmPaths="https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/";}catch(e){}
        withOrt(window.ort);
      }else reject(new Error("the AI runtime loaded but did not initialise — reload the page and try again"));
    };
    s.onerror=function(){reject(new Error("the AI runtime could not be downloaded — check your connection and try again"));};
    document.head.appendChild(s);
  }).catch(function(e){window.__toModelPromise=null;throw e;});
  return window.__toModelPromise;
}

/* Same preprocessing + mask handling as AI Background Removal. */
async function segment(){
  var m=await loadModel();
  modelReady=true;
  say("Removing the background on your device…");
  var cv=mkCanvas(320,320),cx=cv.getContext("2d");
  cx.drawImage(src.canvas,0,0,320,320);
  var px=cx.getImageData(0,0,320,320).data;
  var mx=0,i;
  for(i=0;i<px.length;i+=4){if(px[i]>mx)mx=px[i];if(px[i+1]>mx)mx=px[i+1];if(px[i+2]>mx)mx=px[i+2];}
  mx=Math.max(mx,1);
  var mean=[0.485,0.456,0.406],std=[0.229,0.224,0.225];
  var input=new Float32Array(3*320*320);
  for(i=0;i<320*320;i++){
    input[i]=((px[i*4]/mx)-mean[0])/std[0];
    input[320*320+i]=((px[i*4+1]/mx)-mean[1])/std[1];
    input[2*320*320+i]=((px[i*4+2]/mx)-mean[2])/std[2];
  }
  var feeds={};feeds[m.session.inputNames[0]]=new m.ort.Tensor("float32",input,[1,3,320,320]);
  var out=await m.session.run(feeds);
  var t=out[m.session.outputNames[0]],d=t.data;
  var mn=Infinity,mx2=-Infinity;
  for(i=0;i<d.length;i++){if(d[i]<mn)mn=d[i];if(d[i]>mx2)mx2=d[i];}
  var rng=(mx2-mn)||1;
  var maskCv=mkCanvas(320,320),mcx=maskCv.getContext("2d");
  var mid=mcx.createImageData(320,320);
  for(i=0;i<320*320;i++){var a=Math.round(((d[i]-mn)/rng)*255);mid.data[i*4]=a;mid.data[i*4+1]=a;mid.data[i*4+2]=a;mid.data[i*4+3]=255;}
  mcx.putImageData(mid,0,0);
  var W=src.width,H=src.height;
  var maskBig=mkCanvas(W,H),mbx=maskBig.getContext("2d");
  mbx.imageSmoothingEnabled=true;mbx.drawImage(maskCv,0,0,W,H);
  var maskData=mbx.getImageData(0,0,W,H).data;
  var fg=mkCanvas(W,H),fx=fg.getContext("2d");
  fx.drawImage(src.canvas,0,0);
  var fdata=fx.getImageData(0,0,W,H);
  var kept=0;
  for(i=0;i<W*H;i++){fdata.data[i*4+3]=maskData[i*4];if(maskData[i*4]>128)kept++;}
  fx.putImageData(fdata,0,0);
  return {canvas:fg,keptFraction:kept/(W*H)};
}

async function runRemove(useAlpha){
  if(busy||!src)return;
  busy=true;syncUi();
  try{
    if(useAlpha){
      var c=mkCanvas(src.width,src.height);
      c.getContext("2d").drawImage(src.canvas,0,0);
      subject=c;
      say("Using the image's existing transparency — no model was downloaded. Set the outline below; the preview updates as you change it.");
    }else{
      var r=await segment();
      subject=r.canvas;
      if(r.keptFraction<0.005){
        say("The model found almost no subject in this image, so the cut-out is nearly empty. Try a photo where the subject stands out from the background, or use AI Background Removal to check the plain cut-out first. The outline controls below still work on what was found.","err");
      }else if(r.keptFraction>0.98){
        say("The model kept almost the whole image — it could not separate a subject from this background. Try a clearer photo, or check the plain cut-out in AI Background Removal. The outline below follows what was found.","err");
      }else{
        say("Background removed on your device — the photo was never uploaded. Set the outline thickness and colour below; the preview updates as you change them. Edges are only as clean as a 4.6 MB model can make them: hair and fur will fringe.");
      }
    }
    renderPreview();
  }catch(e){
    subject=null;renderPreview();
    say("The background could not be removed: "+String((e&&e.message)||e).slice(0,180)+
      " No outline was faked around the whole picture. Check your connection and press the button again, or try the plain cut-out in AI Background Removal first.","err");
    var link=el("toBgLink");if(link)link.hidden=false;
  }finally{busy=false;syncUi();}
}

/* ---------- outline rendering ---------- */
function controls(){
  return {
    thickness:Math.max(0,Math.min(80,Number(el("toThick").value)||0)),
    colour:el("toColour").value||"#ffd400",
    bgMode:el("toBgMode").value,
    bgColour:el("toBgColour").value||"#1d4ed8",
    label:(el("toLabel").value||"").trim(),
    labelPos:el("toLabelPos").value,
    labelColour:el("toLabelColour").value||"#ffffff",
    bgGrad:el("toBgGrad")?el("toBgGrad").value:"sunset",
    labelSize:el("toLabelSize")?Math.max(50,Math.min(200,Number(el("toLabelSize").value)||100)):100,
    subjectScale:el("toSubjectScale")?Math.max(40,Math.min(100,Number(el("toSubjectScale").value)||92)):92,
    exportSize:el("toExportSize")?el("toExportSize").value:"1280x720"
  };
}
/* Colour silhouette of the subject's alpha, dilated by drawing it at
   offsets inside the thickness radius. */
function outlineLayer(subj,thickness,colour,scale){
  var t=Math.round(thickness*scale);
  var w=Math.round(subj.width*scale),h=Math.round(subj.height*scale);
  var sil=mkCanvas(w,h),sx=sil.getContext("2d");
  sx.drawImage(subj,0,0,w,h);
  sx.globalCompositeOperation="source-in";
  sx.fillStyle=colour;sx.fillRect(0,0,w,h);
  var out=mkCanvas(w+t*2,h+t*2),ox=out.getContext("2d");
  if(t<=0){ox.drawImage(sil,0,0);return out;}
  var step=Math.max(1,Math.round(t/7));
  for(var dy=-t;dy<=t;dy+=step){
    for(var dx=-t;dx<=t;dx+=step){
      if(dx*dx+dy*dy<=t*t)ox.drawImage(sil,t+dx,t+dy);
    }
  }
  /* Exact outer ring so the thickness is true, not step-quantised. */
  var ring=Math.max(24,Math.min(96,t*2));
  for(var k=0;k<ring;k++){
    var a=(k/ring)*Math.PI*2;
    ox.drawImage(sil,t+Math.round(Math.cos(a)*t),t+Math.round(Math.sin(a)*t));
  }
  return out;
}
var GRADIENTS={sunset:["#f97316","#db2777"],ocean:["#0ea5e9","#1e3a8a"],
  forest:["#22c55e","#14532d"],grape:["#a855f7","#312e81"],mono:["#f8fafc","#94a3b8"]};
function paintBg(x,w,h,ctl){
  if(ctl.bgMode==="colour"){x.fillStyle=ctl.bgColour;x.fillRect(0,0,w,h);}
  else if(ctl.bgMode==="gradient"){
    var pair=GRADIENTS[ctl.bgGrad]||GRADIENTS.sunset;
    var g=x.createLinearGradient(0,0,w,h);g.addColorStop(0,pair[0]);g.addColorStop(1,pair[1]);
    x.fillStyle=g;x.fillRect(0,0,w,h);
  }
}
function bgName(ctl){
  return ctl.bgMode==="colour"?("on "+ctl.bgColour)
    :ctl.bgMode==="gradient"?("on a "+ctl.bgGrad+" gradient"):"on transparency";
}
function drawLabel(x,W,H,ctl,scale){
  if(!ctl.label)return;
  var size=Math.max(18,Math.round(Math.min(W,H)*0.11*(ctl.labelSize||100)/100));
  x.save();
  x.font="900 "+size+"px system-ui, sans-serif";
  x.textAlign="center";x.textBaseline="middle";
  /* Shrink to fit the width. */
  var maxW=W*0.92;
  while(x.measureText(ctl.label).width>maxW&&size>12){
    size=Math.round(size*0.92);
    x.font="900 "+size+"px system-ui, sans-serif";
  }
  var y=ctl.labelPos==="top"?size*0.85:H-size*0.85;
  x.lineJoin="round";
  x.strokeStyle=ctl.colour;
  x.lineWidth=Math.max(3,Math.round(size*0.16));
  x.strokeText(ctl.label,W/2,y);
  x.fillStyle=ctl.labelColour;
  x.fillText(ctl.label,W/2,y);
  x.restore();
}
/* Compose subject + outline (+ background + label) at a given scale.
   Returns a canvas sized to the outlined subject. */
function compose(scale){
  var ctl=controls();
  var layer=outlineLayer(subject,ctl.thickness,ctl.colour,scale);
  var out=mkCanvas(layer.width,layer.height),x=out.getContext("2d");
  paintBg(x,out.width,out.height,ctl);
  x.drawImage(layer,0,0);
  var t=Math.round(ctl.thickness*scale);
  x.drawImage(subject,t,t,Math.round(subject.width*scale),Math.round(subject.height*scale));
  drawLabel(x,out.width,out.height,ctl,scale);
  return out;
}
function renderPreview(){
  var stage=el("toStage"),cv=el("toPreview");
  if(!stage||!cv)return;
  if(!src){stage.hidden=true;return;}
  stage.hidden=false;
  var ctl=controls();
  stage.style.background=ctl.bgMode==="colour"?ctl.bgColour:"";
  var base=subject||src.canvas;
  var pad=subject?ctl.thickness:0;
  var scale=Math.min(1,900/Math.max(base.width+pad*2,base.height+pad*2));
  var composed=subject?compose(scale):(function(){
    var c=mkCanvas(base.width*scale,base.height*scale);
    var x=c.getContext("2d");
    paintBg(x,c.width,c.height,ctl);
    x.drawImage(base,0,0,c.width,c.height);
    return c;
  })();
  cv.width=composed.width;cv.height=composed.height;
  cv.getContext("2d").drawImage(composed,0,0);
  var cap=el("toCaption");
  if(cap)cap.textContent=subject
    ?"Preview: subject with a "+ctl.thickness+" px "+ctl.colour+" outline"+
      " "+bgName(ctl)+(ctl.bgMode==="transparent"?" (checkerboard)":"")+
      (ctl.label?", label “"+ctl.label+"”":"")+". Export keeps the full original resolution."
    :"Preview: your original image. Remove the background (or use its transparency) to see the outline.";
}
function queueRender(){
  if(renderQueued)return;
  renderQueued=true;
  requestAnimationFrame(function(){renderQueued=false;if(!dead)renderPreview();});
}

/* ---------- export ---------- */
function downloadNow(blob,name){
  var url=URL.createObjectURL(blob),a=document.createElement("a");
  a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();
  setTimeout(function(){URL.revokeObjectURL(url);},4000);
}
function baseName(){
  var n=(src?src.name:"thumbnail").replace(/\.[^.]+$/,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"");
  return n||"thumbnail";
}
async function exportPng(kind){
  if(busy||!subject)return;
  busy=true;syncUi();
  say("Building the PNG on this device…");
  try{
    var ctl=controls(),canvas,name;
    if(kind==="thumb"){
      var dims=/^(\d+)x(\d+)$/.exec(ctl.exportSize||"1280x720")||[null,1280,720];
      var FW=+dims[1],FH=+dims[2];
      canvas=mkCanvas(FW,FH);
      var x=canvas.getContext("2d");
      paintBg(x,FW,FH,ctl);
      /* Fit the outlined subject inside, label drawn on the 1280×720
         frame itself so it stays readable at thumbnail size. */
      var layer=outlineLayer(subject,ctl.thickness,ctl.colour,1);
      var fit=Math.min(FW/layer.width,FH/layer.height)*(ctl.subjectScale||92)/100;
      var dw=Math.round(layer.width*fit),dh=Math.round(layer.height*fit);
      var dx=Math.round((FW-dw)/2),dy=Math.round((FH-dh)/2);
      x.drawImage(layer,dx,dy,dw,dh);
      var t=ctl.thickness;
      x.drawImage(subject,dx+Math.round(t*fit),dy+Math.round(t*fit),
        Math.round(subject.width*fit),Math.round(subject.height*fit));
      drawLabel(x,FW,FH,ctl,1);
      name=baseName()+"-outline-"+FW+"x"+FH+".png";
    }else{
      canvas=compose(1);
      name=baseName()+"-outline.png";
    }
    var blob=await new Promise(function(res){canvas.toBlob(res,"image/png");});
    if(!blob)throw new Error("the PNG could not be encoded");
    lastExport={blob:blob,name:name,width:canvas.width,height:canvas.height};
    downloadNow(blob,name);
    var lines=[
      canvas.width+" × "+canvas.height+" px PNG · "+fmtB(blob.size)+" · "+ctl.thickness+" px outline in "+ctl.colour+
        " "+bgName(ctl)+(ctl.label?", label “"+ctl.label+"”":""),
      "Made on this device — the photo was never uploaded."
    ];
    showResult(name,lines);
    if(typeof spResultShow==="function"){
      spResultShow({title:"Your outlined thumbnail is ready — "+name,lines:lines,
        next:[["ai-bgremove","Plain background removal"],["image-resize","Resize image"]],
        carryBlob:blob,carryName:name,againLabel:"Outline another image",keep:true,
        onAgain:function(){var f=el("toFile");if(f)f.focus();}});
    }
    say("Done — "+name+" ("+canvas.width+" × "+canvas.height+" px, "+fmtB(blob.size)+") downloaded.");
  }catch(e){
    say("The PNG could not be built: "+String((e&&e.message)||e).slice(0,180),"err");
  }finally{busy=false;syncUi();}
}
function showResult(name,lines){
  var host=el("toResult");if(!host)return;
  host.innerHTML='<div class="to-result"><h4>Your outlined thumbnail is ready — '+esc(name)+"</h4>"+
    lines.map(function(l){return '<p class="msg" style="margin-top:4px">'+esc(l)+"</p>";}).join("")+
    '<div class="w-row"><button type="button" class="act" id="toDlAgain">Download PNG again</button></div></div>';
  host.hidden=false;
  el("toDlAgain").onclick=function(){if(lastExport)downloadNow(lastExport.blob,lastExport.name);};
  try{host.scrollIntoView({block:"nearest",behavior:"smooth"});}catch(e){}
}

function syncUi(){
  var run=el("toRun"),alpha=el("toAlpha"),expO=el("toExportOrig"),expT=el("toExportThumb");
  if(run){
    run.disabled=busy||!src;
    run.textContent=modelReady?"Remove background again":"Download model (4.6 MB) & remove background";
  }
  if(alpha){alpha.hidden=!(src&&src.hasAlpha);alpha.disabled=busy||!src;}
  if(expO)expO.disabled=busy||!subject;
  if(expT)expT.disabled=busy||!subject;
  var tv=el("toThickVal");
  if(tv&&el("toThick"))tv.textContent=el("toThick").value+" px";
  var lv=el("toLabelSizeVal");
  if(lv&&el("toLabelSize"))lv.textContent=el("toLabelSize").value+"%";
  var sv=el("toSubjectScaleVal");
  if(sv&&el("toSubjectScale"))sv.textContent=el("toSubjectScale").value+"%";
}

/* ---------- init ---------- */
function init(){
  var root=el("thumbnailOutlineRoot");if(!root)return;
  dead=false;src=null;subject=null;busy=false;lastExport=null;
  root.innerHTML="<style>"+CSS+"</style>"+
  '<div class="to-wrap">'+
  '<div class="to-card"><h3>1. Add an image and remove its background</h3>'+
  '<label class="f" for="toFile">Image</label>'+
  '<input type="file" id="toFile" accept="image/*">'+
  '<p class="to-note">Background removal runs on this device with the same model as AI Background Removal. The model is <strong>4.6 MB</strong> and downloads <strong>only when you press the button below</strong> — never when this tool opens or when you choose a file — then your browser caches it (already used AI Background Removal? Then it is already here). Your photo is never uploaded. If your image already has transparency, you can use that directly with no download.</p>'+
  '<div class="w-row"><button type="button" class="act" id="toRun" disabled>Download model (4.6 MB) &amp; remove background</button>'+
  '<button type="button" class="act2" id="toAlpha" hidden>Use existing transparency — no download</button></div>'+
  '<p class="msg" id="toStatus" role="status" aria-live="polite">No image yet — add one to start. Nothing is downloaded until you press the button above.</p>'+
  '<p class="msg" id="toBgLink" hidden>Plain cut-out first? Try <a href="/tool/ai-bgremove" data-goto-tool="ai-bgremove">AI Background Removal</a>, then bring its transparent PNG back here and use “Use existing transparency”.</p></div>'+

  '<div class="to-card"><h3>2. Outline, background and label</h3>'+
  '<div class="to-grid">'+
  '<div><label class="f" for="toThick">Outline thickness — <span id="toThickVal">14 px</span></label><input type="range" id="toThick" min="0" max="80" value="14"></div>'+
  '<div><label class="f" for="toColour">Outline colour</label><input type="color" id="toColour" value="#ffd400"></div>'+
  '<div><label class="f" for="toBgMode">Background</label><select id="toBgMode"><option value="transparent" selected>Transparent (checkerboard preview)</option><option value="colour">Solid colour</option><option value="gradient">Gradient</option></select></div>'+
  '<div><label class="f" for="toBgColour">Background colour</label><input type="color" id="toBgColour" value="#1d4ed8"></div>'+
  '<div style="flex:2 1 200px"><label class="f" for="toLabel">Text label (optional)</label><input type="text" id="toLabel" placeholder="e.g. WOW!" autocomplete="off" maxlength="60"></div>'+
  '<div><label class="f" for="toLabelPos">Label position</label><select id="toLabelPos"><option value="bottom" selected>Bottom</option><option value="top">Top</option></select></div>'+
  '<div><label class="f" for="toLabelColour">Label colour</label><input type="color" id="toLabelColour" value="#ffffff"></div>'+
  '<div><label class="f" for="toBgGrad">Gradient</label><select id="toBgGrad"><option value="sunset" selected>Sunset</option><option value="ocean">Ocean</option><option value="forest">Forest</option><option value="grape">Grape</option><option value="mono">Mono</option></select></div>'+
  '<div><label class="f" for="toLabelSize">Label size — <span id="toLabelSizeVal">100%</span></label><input type="range" id="toLabelSize" min="50" max="200" value="100"></div>'+
  '<div><label class="f" for="toSubjectScale">Subject size in frame — <span id="toSubjectScaleVal">92%</span></label><input type="range" id="toSubjectScale" min="40" max="100" value="92"></div>'+
  "</div>"+
  '<div class="to-stage" id="toStage" hidden><canvas id="toPreview" role="img" aria-label="Preview of the outlined subject"></canvas></div>'+
  '<p class="to-note" id="toCaption" aria-live="polite"></p></div>'+

  '<div class="to-card"><h3>3. Export PNG</h3>'+
  '<p class="to-note">Original size keeps your image resolution plus the outline around it. The framed export fits the outlined subject into the size you pick — video thumbnail, square post or vertical story'+
  " (transparent if you chose a transparent background, so pick a solid colour or gradient if the frame needs one).</p>"+
  '<div class="to-grid"><div><label class="f" for="toExportSize">Framed export size</label><select id="toExportSize">'+
  '<option value="1280x720" selected>1280×720 — video thumbnail</option><option value="1920x1080">1920×1080 — full HD</option>'+
  '<option value="1080x1080">1080×1080 — square post</option><option value="1080x1920">1080×1920 — vertical story</option>'+
  '<option value="800x450">800×450 — small thumbnail</option></select></div></div>'+
  '<div class="w-row"><button type="button" class="act" id="toExportOrig" disabled>Download PNG — original size</button>'+
  '<button type="button" class="act2" id="toExportThumb" disabled>Download PNG — framed size</button></div>'+
  '<div id="toResult" hidden></div></div>'+
  "</div>";

  el("toFile").addEventListener("change",function(){addFile(this.files&&this.files[0]);this.value="";});
  el("toRun").onclick=function(){runRemove(false);};
  el("toAlpha").onclick=function(){runRemove(true);};
  ["toThick","toColour","toBgMode","toBgColour","toLabel","toLabelPos","toLabelColour","toBgGrad","toLabelSize","toSubjectScale","toExportSize"].forEach(function(id){
    el(id).addEventListener("input",function(){syncUi();queueRender();});
    el(id).addEventListener("change",function(){syncUi();queueRender();});
  });
  el("toExportOrig").onclick=function(){exportPng("orig");};
  el("toExportThumb").onclick=function(){exportPng("thumb");};
  syncUi();renderPreview();
  if(typeof WIDGET!=="undefined"&&WIDGET.stops){
    WIDGET.stops.push(function(){dead=true;src=null;subject=null;lastExport=null;});
  }
}

if(typeof SELF_CONTAINED_WIDGETS!=="undefined")SELF_CONTAINED_WIDGETS["thumbnail-outline"]=1;
window.__widgetInit=window.__widgetInit||{};
window.__widgetInit["thumbnail-outline"]=init;
/* Exposed for the stubbed test harness only; not used by the page. */
window.__thumbnailOutlineTest={state:function(){return {hasSrc:!!src,hasSubject:!!subject,modelReady:modelReady,
  srcSize:src?[src.width,src.height]:null,hasAlpha:src?src.hasAlpha:null};},
  lastExport:function(){return lastExport;}};

__lazyFill("thumbnail-outline",{id:"thumbnail-outline",cat:"Images",name:"Thumbnail Outline Maker",desc:DESC,
 widget:"thumbnail-outline",
 noInput:true,
 extras:'<div id="thumbnailOutlineRoot"><p class="msg" aria-live="polite">Loading thumbnail outline tool…</p></div>',
 run:function(){
   return "Use the panel above: add an image, then press the button to download the 4.6 MB background-removal model (once) and remove the background on this device — or use an already-transparent PNG with no download. Your photo is never uploaded.\n\n"+
   "Set the outline thickness and colour with the live preview, pick a transparent or solid background, add an optional text label, and export PNG at original size or 1280×720.";
 }});
})();
