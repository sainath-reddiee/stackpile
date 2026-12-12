/* Stackpile tool: pdf-repair (PDF). B5 parity: damage diagnosis report
   first, then salvage, in batch. Honest limits stated per file. */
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
 var DESC="Diagnose and repair damaged PDFs on this device, one or a batch at a time: each file gets a plain-language diagnosis first (missing header, truncated download, broken cross-reference, password protection), then salvage copies the pages into a fresh, clean PDF when the file can still be opened (a file cut off mid-object may recover no pages at all — the outcome says which happened). Download repaired files individually or as one ZIP, with a diagnosis report. Severe corruption and password-protected files are called out honestly — repair never removes a password. Nothing is uploaded.";
 var state={files:[],results:[],busy:false};
 function el(id){return document.getElementById(id);}
 function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
 function say(t){var m=el("repStatus");if(m)m.textContent=t;}
 function init(){
  var root=el("repRoot");if(!root)return;
  state={files:[],results:[],busy:false};
  root.innerHTML='<div style="box-sizing:border-box;max-width:100%">'
  +'<p class="msg" style="margin-top:0">Files never leave this device. Diagnosis runs first, so you see what is wrong before anything is rewritten.</p>'
  +'<label class="f" for="repFiles">Damaged PDF(s) — batch supported</label>'
  +'<input type="file" id="repFiles" accept="application/pdf,.pdf" multiple style="width:100%">'
  +'<div id="repList"></div>'
  +'<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px"><button type="button" class="act" id="repRun">Diagnose &amp; repair</button>'
  +'<button type="button" class="act2" id="repZip" hidden>Download all repaired (ZIP)</button>'
  +'<button type="button" class="act2" id="repReport" hidden>Download diagnosis report (.txt)</button></div>'
  +'<p class="msg" id="repStatus" role="status" aria-live="polite">Choose one or more PDFs to start.</p>'
  +'<div id="repResults"></div></div>';
  el("repFiles").addEventListener("change",async function(){
   var list=Array.prototype.slice.call(this.files||[]);this.value="";
   for(var i=0;i<list.length;i++)
    state.files.push({name:list[i].name,bytes:new Uint8Array(await list[i].arrayBuffer())});
   renderList();
   say(state.files.length+" file(s) ready. Press Diagnose & repair.");
  });
  el("repRun").addEventListener("click",function(){run().catch(function(e){say(e.message||String(e));});});
  el("repZip").addEventListener("click",async function(){
   var ok=state.results.filter(function(r){return r.bytes;});
   if(!ok.length){say("No repaired files yet.");return;}
   if(typeof JSZip==="undefined"){say("The ZIP library did not load — download repaired files individually.");return;}
   var zip=new JSZip();
   ok.forEach(function(r){zip.file(r.outName,r.bytes);});
   var blob=await zip.generateAsync({type:"blob"});
   if(typeof dlBlob==="function")dlBlob(blob,"repaired-pdfs.zip");
   say("ZIP with "+ok.length+" repaired PDF(s) is ready in the Download bar below.");
  });
  el("repReport").addEventListener("click",function(){
   var text=state.results.map(function(r){
    return "== "+r.name+" ==\n"+r.findings.map(function(f){return "["+f.level+"] "+f.msg;}).join("\n")
     +"\nOutcome: "+r.outcome;
   }).join("\n\n");
   if(text&&typeof dlBlob==="function")dlBlob(new Blob([text+"\n"],{type:"text/plain"}),"pdf-diagnosis-report.txt");
  });
 }
 function renderList(){
  var host=el("repList");if(!host)return;
  host.innerHTML=state.files.length
   ? '<p class="msg">'+state.files.map(function(f){return esc(f.name)+" ("+Math.max(1,Math.round(f.bytes.length/1024))+" KB)";}).join("<br>")+"</p>"
   : "";
 }
 async function repairOne(file){
  var findings=window.StackpileB5.diagnosePdf(file.bytes);
  var fatal=findings.some(function(f){return f.level==="error"&&/No %PDF- header|too small/.test(f.msg);});
  if(fatal)return {name:file.name,findings:findings,bytes:null,
   outcome:"Not repaired — this does not look like a recoverable PDF. Re-download or re-export the original if you can."};
  if(findings.some(function(f){return /\/Encrypt/.test(f.msg);}))
   return {name:file.name,findings:findings,bytes:null,
    outcome:"Not repaired — this PDF is password-protected or restricted, and repair never removes a password or restrictions. Unlock it first with its password (Unlock PDF), then repair the unlocked copy if it is still damaged."};
  if(typeof PDFLib==="undefined")throw new Error("The PDF library did not load — reload the page and try again.");
  try{
   var src=await PDFLib.PDFDocument.load(file.bytes.slice(0),{ignoreEncryption:true,updateMetadata:false});
   var count=src.getPageCount();
   if(!count)return {name:file.name,findings:findings,bytes:null,
    outcome:"Opened, but no pages could be recovered. The page tree is likely destroyed."};
   var out=await PDFLib.PDFDocument.create();
   var pages=await out.copyPages(src,src.getPageIndices());
   pages.forEach(function(p){out.addPage(p);});
   var bytes=await out.save({useObjectStreams:true});
   var encrypted=findings.some(function(f){return /Encrypt/.test(f.msg);});
   return {name:file.name,findings:findings,bytes:bytes,
    outName:file.name.replace(/\.pdf$/i,"")+"-repaired.pdf",
    outcome:"Repaired: "+count+" page(s) copied into a fresh PDF ("+Math.max(1,Math.round(bytes.length/1024))+" KB)."
     +(encrypted?" Note: the source carried an encryption dictionary; check the repaired copy opens as expected.":"")};
  }catch(e){
   return {name:file.name,findings:findings,bytes:null,
    outcome:"Could not be salvaged in this browser ("+((e&&e.message)||e)+"). If the diagnosis says truncated, re-download the file; severe corruption needs the original source."};
  }
 }
 async function run(){
  if(state.busy)return;
  if(!state.files.length)throw new Error("Choose at least one PDF first.");
  if(!loadB5())throw new Error("The repair module could not load — check your connection and reload.");
  state.busy=true;state.results=[];
  try{
   var host=el("repResults");host.innerHTML="";
   for(var i=0;i<state.files.length;i++){
    say("Diagnosing and repairing "+(i+1)+" of "+state.files.length+": "+state.files[i].name+"…");
    var r=await repairOne(state.files[i]);
    state.results.push(r);
    var card=document.createElement("div");
    card.style.cssText="border:2px solid var(--ink);border-radius:14px;padding:12px;margin-top:10px;background:var(--panel);box-sizing:border-box;max-width:100%";
    card.innerHTML='<h4 style="margin:0 0 6px;overflow-wrap:anywhere">'+esc(r.name)+"</h4>"
     +'<ul style="margin:0;padding-left:20px">'+r.findings.map(function(f){
        return "<li><strong>"+esc(f.level)+":</strong> "+esc(f.msg)+"</li>";}).join("")+"</ul>"
     +'<p class="msg"><strong>Outcome:</strong> '+esc(r.outcome)+"</p>"
     +(r.bytes?'<button type="button" class="act" data-rep-dl="'+i+'">Download repaired PDF</button>':"");
    host.appendChild(card);
   }
   host.querySelectorAll("[data-rep-dl]").forEach(function(b){
    b.addEventListener("click",function(){
     var r=state.results[+b.getAttribute("data-rep-dl")];
     if(r&&r.bytes&&typeof dlBlob==="function")
      dlBlob(new Blob([r.bytes],{type:"application/pdf"}),r.outName);
    });
   });
   var ok=state.results.filter(function(r){return r.bytes;}).length;
   el("repZip").hidden=ok<2;
   el("repReport").hidden=false;
   say("Done — "+ok+" of "+state.results.length+" file(s) repaired. Diagnosis and outcome for each file are above.");
  }finally{state.busy=false;}
 }
 if(typeof SELF_CONTAINED_WIDGETS!=="undefined")SELF_CONTAINED_WIDGETS["pdf-repair"]=1;
 window.__widgetInit=window.__widgetInit||{};
 window.__widgetInit["pdf-repair"]=init;
 __lazyFill("pdf-repair",{id:"pdf-repair",cat:"PDF",name:"Repair PDF (diagnose + batch)",desc:DESC,
  widget:"pdf-repair",noInput:true,
  extras:'<div id="repRoot"><p class="msg" aria-live="polite">Loading Repair PDF…</p></div>',
  run:function(){return "Use the panel above: add one or more damaged PDFs, press Diagnose & repair, read each diagnosis, then download repaired files individually or as a ZIP. Everything runs on this device.";}});
})();
