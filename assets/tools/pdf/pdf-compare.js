/* Stackpile tool: pdf-compare (PDF). B5 parity: visual (rendered pixel)
   diff + word-level added/removed diff + downloadable report, on-device. */
"use strict";
(function(){
 function loadB5(){
  if(window.StackpileB5Bridge)return true;
  try{
   ["b5-audio-ai","b5-bridges"].forEach(function(n){
    var x=new XMLHttpRequest();
    x.open("GET","assets/js/"+n+".js"+(window.__SPV?"?v="+window.__SPV:""),false);
    x.send(null);
    if(!((x.status>=200&&x.status<300)||(x.status===0&&x.responseText)))throw new Error("HTTP "+x.status);
    (0,eval)(x.responseText+"\n//# sourceURL=assets/js/"+n+".js");
   });
   return !!window.StackpileB5Bridge;
  }catch(e){return false;}
 }
 var DESC="Compare two PDFs page by page on this device: which pages have identical text, a word-level diff showing exactly what was added and removed, and a visual diff that renders both versions and measures how many pixels changed (so layout, image and stamp changes are caught too, even on scanned pages with no text layer). Ignore-case and ignore-punctuation toggles keep trivial edits from flagging pages. Download the full comparison report as text or PDF, or a marked-up PDF with the red visual-diff pages. Nothing is uploaded.";
 var state={a:null,b:null,report:"",busy:false,marked:[]};
 function el(id){return document.getElementById(id);}
 function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
 function say(t){var m=el("cmpStatus");if(m)m.textContent=t;}
 function init(){
  var root=el("cmpRoot");if(!root)return;
  state={a:null,b:null,report:"",busy:false,marked:[]};
  root.innerHTML='<div style="box-sizing:border-box;max-width:100%">'
  +'<p class="msg" style="margin-top:0">Both PDFs stay on this device. Text diff uses the text layer; visual diff renders each page pair and counts changed pixels.</p>'
  +'<div style="display:flex;flex-wrap:wrap;gap:10px">'
  +'<div style="flex:1 1 200px;min-width:0"><label class="f" for="cmpA">First PDF (original)</label><input type="file" id="cmpA" accept="application/pdf,.pdf" style="width:100%"></div>'
  +'<div style="flex:1 1 200px;min-width:0"><label class="f" for="cmpB">Second PDF (revised)</label><input type="file" id="cmpB" accept="application/pdf,.pdf" style="width:100%"></div>'
  +'<div style="flex:1 1 150px;min-width:0"><label class="f" for="cmpMax">Max pages to compare</label><select id="cmpMax" style="width:100%"><option value="20">20 pages</option><option value="50" selected>50 pages</option><option value="100">100 pages</option></select></div>'
  +'</div>'
  +'<div style="display:flex;flex-wrap:wrap;gap:14px;margin-top:10px">'
  +'<label style="display:inline-flex;gap:6px;align-items:center;min-height:44px"><input type="checkbox" id="cmpIgnoreCase"> Ignore case (Hello = hello)</label>'
  +'<label style="display:inline-flex;gap:6px;align-items:center;min-height:44px"><input type="checkbox" id="cmpIgnorePunct"> Ignore punctuation (hello, = hello)</label></div>'
  +'<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px"><button type="button" class="act" id="cmpRun">Compare PDFs</button>'
  +'<button type="button" class="act2" id="cmpReportTxt" hidden>Download report (.txt)</button>'
  +'<button type="button" class="act2" id="cmpReportPdf" hidden>Download report (PDF)</button>'
  +'<button type="button" class="act2" id="cmpMarkedPdf" hidden>Download marked-up PDF (red = changed)</button></div>'
  +'<p class="msg" id="cmpStatus" role="status" aria-live="polite">Choose both PDFs, then press Compare PDFs.</p>'
  +'<div id="cmpResults"></div></div>';
  function pick(id,key){
   el(id).addEventListener("change",async function(){
    var f=this.files&&this.files[0];if(!f)return;
    state[key]={name:f.name,bytes:new Uint8Array(await f.arrayBuffer())};
    say("“"+f.name+"” loaded."+(state.a&&state.b?" Press Compare PDFs.":" Choose the other PDF too."));
   });
  }
  pick("cmpA","a");pick("cmpB","b");
  el("cmpRun").addEventListener("click",function(){run().catch(function(e){say(e.message||String(e));});});
  el("cmpReportTxt").addEventListener("click",function(){
   if(state.report&&typeof dlBlob==="function")dlBlob(new Blob([state.report+"\n"],{type:"text/plain"}),"pdf-comparison-report.txt");
  });
  el("cmpReportPdf").addEventListener("click",function(){
   if(!state.report||typeof textLinesToPdf!=="function")return;
   textLinesToPdf(state.report.split("\n"),"PDF comparison report").then(function(bytes){
    if(typeof dlBlob==="function")dlBlob(new Blob([bytes],{type:"application/pdf"}),"pdf-comparison-report.pdf");
   }).catch(function(e){say(e.message||String(e));});
  });
  el("cmpMarkedPdf").addEventListener("click",async function(){
   if(!state.marked.length||typeof PDFLib==="undefined"){say("No marked-up pages yet — run Compare first (pages that differ visually are marked).");return;}
   try{
    var doc=await PDFLib.PDFDocument.create();
    for(var i=0;i<state.marked.length;i++){
     var mk=state.marked[i];
     var blob=await new Promise(function(res){mk.canvas.toBlob(res,"image/png");});
     var img=await doc.embedPng(await blob.arrayBuffer());
     var page=doc.addPage([595.28,841.89]);
     var sc=Math.min(595.28/img.width,(841.89-40)/img.height);
     page.drawImage(img,{x:(595.28-img.width*sc)/2,y:20,width:img.width*sc,height:img.height*sc});
     var font=await doc.embedFont(PDFLib.StandardFonts.HelveticaBold);
     page.drawText("Page "+mk.page+" — red areas changed ("+(mk.fraction*100).toFixed(2)+"% of pixels)",
       {x:36,y:841.89-28,size:11,font:font,color:PDFLib.rgb(0.7,0.1,0.1)});
    }
    var bytes=await doc.save();
    if(typeof dlBlob==="function")dlBlob(new Blob([bytes],{type:"application/pdf"}),"pdf-comparison-marked-up.pdf");
    say("Marked-up PDF ready — "+state.marked.length+" differing page(s), red = changed pixels.");
   }catch(e){say(e.message||String(e));}
  });
 }
 async function pageTexts(bytes,max){
  var res=await window.StackpileB5Bridge.extractPdfPages(bytes,{maxPages:max});
  return res;
 }
 async function visualDiff(bytesA,bytesB,pageNo){
  var pdfA=await window.StackpileB5Bridge.openPdf(bytesA);
  var pdfB=await window.StackpileB5Bridge.openPdf(bytesB);
  try{
   var ca=await window.StackpileB5Bridge.renderPageCanvas(pdfA,pageNo,1);
   var cb=await window.StackpileB5Bridge.renderPageCanvas(pdfB,pageNo,1);
   var w=Math.max(ca.width,cb.width),h=Math.max(ca.height,cb.height);
   var ia=ca.getContext("2d").getImageData(0,0,ca.width,ca.height);
   var ib=cb.getContext("2d").getImageData(0,0,cb.width,cb.height);
   var d=window.StackpileB5.pixelDiff({data:ia.data,width:ca.width,height:ca.height},{data:ib.data,width:cb.width,height:cb.height},24);
   /* diff overlay canvas: changed pixels in red over faded original */
   var out=document.createElement("canvas");out.width=w;out.height=h;
   var ctx=out.getContext("2d"),img=ctx.createImageData(w,h);
   function pxAt(im,iw,ih,x,y){
    if(x>=iw||y>=ih)return [255,255,255];
    var k=(y*iw+x)*4;return [im.data[k],im.data[k+1],im.data[k+2]];
   }
   for(var yy=0;yy<h;yy++)for(var xx=0;xx<w;xx++){
    var k=(yy*w+xx)*4;
    var pa=pxAt(ia,ca.width,ca.height,xx,yy),pb=pxAt(ib,cb.width,cb.height,xx,yy);
    var delta=Math.max(Math.abs(pa[0]-pb[0]),Math.abs(pa[1]-pb[1]),Math.abs(pa[2]-pb[2]));
    if(delta>24){img.data[k]=220;img.data[k+1]=30;img.data[k+2]=30;img.data[k+3]=255;}
    else{var g=Math.round(0.299*pa[0]+0.587*pa[1]+0.114*pa[2]);
     img.data[k]=img.data[k+1]=img.data[k+2]=Math.round(g*0.35+165);img.data[k+3]=255;}
   }
   ctx.putImageData(img,0,0);
   out.style.cssText="width:100%;max-width:420px;height:auto;border:2px solid var(--ink);border-radius:10px;background:var(--panel)";
   return {fraction:d.fraction,canvas:out,sizeChanged:(ca.width!==cb.width||ca.height!==cb.height)};
  }finally{try{pdfA.destroy();}catch(e){}try{pdfB.destroy();}catch(e){}}
 }
 async function run(){
  if(state.busy)return;
  if(!state.a||!state.b)throw new Error("Choose both PDFs first — original and revised.");
  if(!loadB5())throw new Error("The compare module could not load — check your connection and reload.");
  state.busy=true;
  try{
   var max=+el("cmpMax").value||50;
   var normOpts={ignoreCase:!!(el("cmpIgnoreCase")&&el("cmpIgnoreCase").checked),
     ignorePunct:!!(el("cmpIgnorePunct")&&el("cmpIgnorePunct").checked)};
   state.marked=[];
   say("Reading both PDFs on this device…");
   var ra=await pageTexts(state.a.bytes,max),rb=await pageTexts(state.b.bytes,max);
   var n=Math.max(ra.pages.length,rb.pages.length);
   var rows=[],reportPages=[];
   var host=el("cmpResults");host.innerHTML="";
   for(var i=0;i<n;i++){
    var pa=ra.pages[i],pb=rb.pages[i];
    var pageNo=i+1;
    if(!pa||!pb){
     rows.push({page:pageNo,identical:false,note:"Page exists only in "+(!pa?"the second":"the first")+" PDF."});
     reportPages.push({page:pageNo,identical:false,aWords:pa?window.StackpileB5.wordsOf(pa.text).length:0,
      bWords:pb?window.StackpileB5.wordsOf(pb.text).length:0});
     continue;
    }
    say("Comparing page "+pageNo+" of "+n+" (text + visual)…");
    var normA=window.StackpileB5.normalizeCompare(pa.text,normOpts);
    var normB=window.StackpileB5.normalizeCompare(pb.text,normOpts);
    var identical=normA===normB;
    var diff=identical?{added:[],removed:[],aWords:window.StackpileB5.wordsOf(pa.text).length,bWords:window.StackpileB5.wordsOf(pb.text).length}
     :window.StackpileB5.wordDiff(normA,normB);
    var vis=null;
    try{vis=await visualDiff(state.a.bytes,state.b.bytes,pageNo);}catch(e){vis=null;}
    var verdictSame=identical&&(!vis||(vis.fraction<0.0005&&!vis.sizeChanged));
    rows.push({page:pageNo,identical:verdictSame,textSame:identical,
     diff:diff,vis:vis});
    reportPages.push({page:pageNo,identical:verdictSame,textSame:identical,
     sizeChanged:!!(vis&&vis.sizeChanged),aWords:diff.aWords,bWords:diff.bWords,
     added:diff.added.length,removed:diff.removed.length,
     addedSample:diff.added.slice(0,40),removedSample:diff.removed.slice(0,40),
     visual:vis?vis.fraction:null});
   }
   state.report=window.StackpileB5.compareReport(state.a.name,state.b.name,reportPages)
    +((ra.numPages!==rb.numPages)?"\nPage counts differ: "+ra.numPages+" vs "+rb.numPages+".":"")
    +((normOpts.ignoreCase||normOpts.ignorePunct)?"\nText compared with"+(normOpts.ignoreCase?" case ignored":"")+(normOpts.ignorePunct?" punctuation ignored":"")+".":"")
    +((ra.truncated||rb.truncated)?"\nNote: comparison stopped at "+max+" pages (your cap). Raise the cap to compare more.":"");
   var same=rows.filter(function(r){return r.identical;}).length;
   var html='<p class="msg"><strong>'+same+" of "+n+" page(s) identical</strong> (text and visual). "
    +(ra.numPages!==rb.numPages?"Page counts differ: "+ra.numPages+" vs "+rb.numPages+". ":"")
    +"Red areas in a diff view are pixels that changed.</p>";
   rows.forEach(function(r){
    html+='<div style="border:2px solid var(--ink);border-radius:14px;padding:12px;margin-top:10px;background:var(--panel);box-sizing:border-box;max-width:100%">'
     +'<h4 style="margin:0 0 6px">Page '+r.page+" — "+(r.identical?"identical":"differs")+"</h4>";
    if(r.note)html+='<p class="msg" style="margin:0">'+esc(r.note)+"</p>";
    else{
     html+='<p class="msg" style="margin:0">Text: '+(r.textSame?"identical":("+"+r.diff.added.length+" word(s) added, −"+r.diff.removed.length+" removed"))
      +" · Words "+r.diff.aWords+" → "+r.diff.bWords
      +(r.vis?" · Visual change: "+(r.vis.fraction*100).toFixed(2)+"% of pixels"+(r.vis.sizeChanged?" (page size also changed)":""):" · Visual diff unavailable for this page")
      +"</p>";
     if(r.diff&&r.diff.capped)html+='<p class="msg">'+esc(r.diff.note)+"</p>";
     if(r.diff&&r.diff.removed.length)html+='<p class="msg" style="overflow-wrap:anywhere"><strong>Removed:</strong> <span style="background:rgba(220,30,30,.14);padding:2px 4px;border-radius:4px">'+esc(r.diff.removed.slice(0,80).join(" "))+"</span>"+(r.diff.removed.length>80?" …":"")+"</p>";
     if(r.diff&&r.diff.added.length)html+='<p class="msg" style="overflow-wrap:anywhere"><strong>Added:</strong> <span style="background:rgba(20,160,60,.16);padding:2px 4px;border-radius:4px">'+esc(r.diff.added.slice(0,80).join(" "))+"</span>"+(r.diff.added.length>80?" …":"")+"</p>";
     html+='<div data-cmp-vis="'+r.page+'"></div>';
    }
    html+="</div>";
   });
   host.innerHTML=html;
   rows.forEach(function(r){
    if(r.vis&&r.vis.canvas&&r.vis.fraction>=0.0005){
     var slot=host.querySelector('[data-cmp-vis="'+r.page+'"]');
     if(slot){var cap=document.createElement("p");cap.className="msg";cap.textContent="Visual diff (red = changed):";
      slot.appendChild(cap);slot.appendChild(r.vis.canvas);}
    }
   });
   rows.forEach(function(r){if(r.vis&&r.vis.canvas&&r.vis.fraction>=0.0005)
     state.marked.push({page:r.page,canvas:r.vis.canvas,fraction:r.vis.fraction});});
   el("cmpReportTxt").hidden=false;el("cmpReportPdf").hidden=false;
   el("cmpMarkedPdf").hidden=!state.marked.length;
   say("Done — "+same+" of "+n+" page(s) identical. Download the report above for the full record.");
  }finally{state.busy=false;}
 }
 if(typeof SELF_CONTAINED_WIDGETS!=="undefined")SELF_CONTAINED_WIDGETS["pdf-compare"]=1;
 window.__widgetInit=window.__widgetInit||{};
 window.__widgetInit["pdf-compare"]=init;
 __lazyFill("pdf-compare",{id:"pdf-compare",cat:"PDF",name:"Compare Two PDFs",desc:DESC,
  widget:"pdf-compare",noInput:true,
  extras:'<div id="cmpRoot"><p class="msg" aria-live="polite">Loading Compare Two PDFs…</p></div>',
  run:function(){return "Use the panel above: choose the original and revised PDFs, then press Compare PDFs for text, word-level and visual diffs plus a downloadable report. Everything runs on this device.";}});
})();
