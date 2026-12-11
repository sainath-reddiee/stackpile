/* Stackpile tool: ai-summarize (AI Tools). Loaded on demand by assets/js/tool-lazy.js.
   Batch 4 parity: style picker, Summary / Key points / Original tabs with
   stats, copy + .txt download, model name+size upfront, explicit download
   with % progress and Cancel.
   Honest model limits: DistilBART-CNN-6-6 is a summarisation fine-tune, not
   an instruction-following model, so styles do NOT use a prompt prefix (it
   would be treated as article text). Quick / Standard / Detailed map to the
   decoder's min/max new-token lengths; Bullets uses a mid length and then
   formats the summary's own sentences as bullets on this device. Decoding
   in the shared core is greedy, so there is no temperature to offer.
   The model downloads only when Run is pressed (engineDl also stops the
   sample auto-run from downloading it when AI auto-download is enabled).
   Cancel aborts the Hugging Face fetches for this run only; once the model
   is loading or summarising there is nothing left to cancel, so the button
   hides. Stub note: index.html keys for this tool are ["sample","run"] —
   adding "extras" there is the clean fix; until then the first-open
   injection at the bottom fills #toolExtras (this file loads during the
   sample check, after the core has already read .extras). */
"use strict";
(function(){
 var STYLES={
  quick:{label:"Quick",minNew:20,maxNew:60,hint:"Quick — the shortest summary (up to about 60 tokens)."},
  standard:{label:"Standard",minNew:40,maxNew:140,hint:"Standard — the balanced summary this tool has always produced (up to about 140 tokens)."},
  detailed:{label:"Detailed",minNew:80,maxNew:220,hint:"Detailed — a longer summary that keeps more of the detail (up to about 220 tokens)."},
  bullets:{label:"Bullets",minNew:50,maxNew:160,hint:"Bullets — a mid-length summary, shown as one bullet per sentence. The bullets are formatting, not a different model."}
 };
 var extrasHtml=
  '<div id="sumRoot" style="box-sizing:border-box;max-width:100%">'
 +'<p class="msg" style="margin:0 0 8px">Model: <strong>DistilBART-CNN-6-6</strong> (Apache-2.0), about <strong>271 MB</strong> to download once. Nothing downloads until you press Run; after that first download it runs on your device and your text is never uploaded.</p>'
 +'<fieldset style="border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin:0;background:var(--panel);box-sizing:border-box;max-width:100%">'
 +'<legend style="font-weight:700;padding:0 6px">Summary style</legend>'
 +'<div style="display:flex;flex-wrap:wrap;gap:8px">'
 +Object.keys(STYLES).map(function(k){
    return '<label class="check" style="flex:1 1 120px;box-sizing:border-box"><input type="radio" name="sumStyle" value="'+k+'"'+(k==="standard"?" checked":"")+'> '+STYLES[k].label+'</label>';
  }).join("")
 +'</div>'
 +'<p class="msg" id="sumStyleHint" role="status" aria-live="polite" style="margin:8px 0 0">'+STYLES.standard.hint+' DistilBART does not follow written instructions, so styles change the summary length, not a prompt.</p>'
 +'</fieldset>'
 +'<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:10px">'
 +'<button type="button" class="act2" id="sumCancel" hidden>Cancel download</button>'
 +'<span class="msg" id="sumStatus" role="status" aria-live="polite" style="margin:0"></span>'
 +'</div>'
 +'<div id="sumResults"></div>'
 +'</div>';

 var cancelCtl=null;

 function words(t){var m=String(t||"").trim().match(/\S+/g);return m?m.length:0;}
 function readMins(w){var m=w/200;return m<1?"under 1 min":(Math.round(m*10)/10)+" min";}
 function sentences(t){
   var parts=String(t||"").replace(/\s+/g," ").match(/[^.!?]+[.!?]+["')\]]*\s*/g);
   if(!parts||!parts.length)parts=[String(t||"").trim()];
   return parts.map(function(s){return s.trim();}).filter(Boolean);
 }
 function escHtml(s){
   return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
 }
 function currentStyle(){
   var r=document.querySelector('input[name="sumStyle"]:checked');
   return (r&&STYLES[r.value])?r.value:"standard";
 }
 function setStatus(t){var el=document.getElementById("sumStatus");if(el)el.textContent=t||"";}
 function showCancel(on){var b=document.getElementById("sumCancel");if(b)b.hidden=!on;}

 function renderResults(summary,original,styleKey,truncated){
   var host=document.getElementById("sumResults");
   if(!host)return;
   var ow=words(original),sw=words(summary);
   var pct=ow?Math.round(sw/ow*100):0;
   var points=sentences(summary);
   var stats="Original "+ow.toLocaleString()+" words ("+readMins(ow)+" to read) · Summary "+sw.toLocaleString()
     +" words ("+readMins(sw)+") · Compression: the summary is "+pct+"% of the original"
     +(ow?" ("+Math.max(0,100-pct)+"% shorter)":"")
     +(truncated?" · Note: only the first 6,000 characters were sent to the model (its input limit).":"");
   var summaryHtml=styleKey==="bullets"
     ? '<ul style="margin:0;padding-left:20px">'+points.map(function(p){return "<li>"+escHtml(p)+"</li>";}).join("")+"</ul>"
     : '<p style="margin:0;white-space:pre-wrap">'+escHtml(summary)+"</p>";
   host.innerHTML=
    '<div style="margin-top:14px;border:1px solid var(--line);border-radius:12px;background:var(--panel);padding:12px;box-sizing:border-box;max-width:100%">'
   +'<div role="tablist" aria-label="Summary views" style="display:flex;flex-wrap:wrap;gap:8px">'
   +'<button type="button" role="tab" class="act2" data-sum-tab="summary" aria-selected="true">Summary</button>'
   +'<button type="button" role="tab" class="act2" data-sum-tab="points" aria-selected="false">Key points</button>'
   +'<button type="button" role="tab" class="act2" data-sum-tab="original" aria-selected="false">Original</button>'
   +'</div>'
   +'<p class="msg" style="margin:10px 0">'+escHtml(stats)+"</p>"
   +'<div data-sum-panel="summary" role="tabpanel" style="background:var(--code-bg);border-radius:10px;padding:12px;overflow-wrap:anywhere">'+summaryHtml+"</div>"
   +'<div data-sum-panel="points" role="tabpanel" hidden style="background:var(--code-bg);border-radius:10px;padding:12px;overflow-wrap:anywhere">'
   +'<p class="msg" style="margin:0 0 8px">The summary, one point per sentence:</p>'
   +'<ul style="margin:0;padding-left:20px">'+points.map(function(p){return "<li>"+escHtml(p)+"</li>";}).join("")+"</ul></div>"
   +'<div data-sum-panel="original" role="tabpanel" hidden style="background:var(--code-bg);border-radius:10px;padding:12px;white-space:pre-wrap;overflow-wrap:anywhere;max-height:320px;overflow:auto">'+escHtml(original)+"</div>"
   +'<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:12px">'
   +'<button type="button" class="act2" id="sumCopy">Copy summary</button>'
   +'<button type="button" class="act2" id="sumDl">Download summary (.txt)</button>'
   +'</div></div>';
 }
 function summaryText(){
   var host=document.getElementById("sumResults");
   var panel=host&&host.querySelector('[data-sum-panel="summary"]');
   if(!panel)return "";
   var items=panel.querySelectorAll("li");
   if(items.length)return Array.prototype.map.call(items,function(li){return "• "+li.textContent.trim();}).join("\n");
   return panel.textContent.trim();
 }

 /* One delegated listener set for the whole session: the extras HTML is
    re-rendered on every tool open, which would drop per-element listeners. */
 if(!window.__spSumB4){
   window.__spSumB4=1;
   document.addEventListener("change",function(e){
     if(e.target&&e.target.name==="sumStyle"){
       var hint=document.getElementById("sumStyleHint");
       if(hint&&STYLES[e.target.value])hint.textContent=STYLES[e.target.value].hint
         +" DistilBART does not follow written instructions, so styles change the summary length, not a prompt.";
     }
   });
   document.addEventListener("click",function(e){
     var t=e.target;
     if(!t||!t.closest)return;
     if(t.closest("#sumCancel")){
       if(cancelCtl){cancelCtl.abort();setStatus("Cancelling the download…");}
       return;
     }
     var tab=t.closest("[data-sum-tab]");
     if(tab){
       var host=document.getElementById("sumResults");if(!host)return;
       Array.prototype.forEach.call(host.querySelectorAll("[data-sum-tab]"),function(b){
         b.setAttribute("aria-selected",b===tab?"true":"false");
       });
       Array.prototype.forEach.call(host.querySelectorAll("[data-sum-panel]"),function(p){
         p.hidden=p.getAttribute("data-sum-panel")!==tab.getAttribute("data-sum-tab");
       });
       return;
     }
     if(t.closest("#sumCopy")){
       var text=summaryText();if(!text){setStatus("Nothing to copy yet — run the summariser first.");return;}
       function copied(){setStatus("Summary copied.");}
       if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(text).then(copied,function(){setStatus("Copy was blocked by the browser — select the summary text and copy it manually.");});
       else setStatus("Copy is not available in this browser — select the summary text and copy it manually.");
       return;
     }
     if(t.closest("#sumDl")){
       var txt=summaryText();if(!txt){setStatus("Nothing to download yet — run the summariser first.");return;}
       if(typeof dlBlob==="function")dlBlob(new Blob([txt+"\n"],{type:"text/plain"}),"summary.txt");
       setStatus("Your summary.txt is ready in the Download bar below.");
     }
   });
 }

 __lazyFill("ai-summarize",{id:"ai-summarize",cat:"AI Tools",name:"AI Summarisation (DistilBART)",
  desc:"First use downloads ~271 MB of models (DistilBART-CNN-6-6, Apache-2.0) — only when you press Run; summarisation then runs fully on your device via ONNX Runtime Web and your text is never uploaded. Pick Quick, Standard, Detailed or Bullets (styles change the summary length; the model does not follow written instructions), then compare Summary, Key points and Original with word counts, reading time and compression. Abstractive: it rewrites in its own words like a news editor, unlike the hub's extractive summarizer which only lifts sentences. Best on articles and reports of a few paragraphs.",
  engineDl:"DistilBART model (~271 MB)",
  extras:extrasHtml,
  sample:"The city council voted on Tuesday to approve the new data platform budget after a three-hour debate. Supporters said the platform would cut reporting time from days to minutes and save the equivalent of four full-time roles each year. Critics worried about the upfront cost of two million pounds and asked for a phased rollout with a review after six months. The chief data officer said the first phase would migrate the finance and operations dashboards by March, with the remaining departments following by the end of the year. The motion passed with nine votes in favour and three against. A public dashboard showing project spending will be published once the first phase goes live.",
  run:function(inp){
    if(inp.trim().length<200)throw new Error("Paste a longer text (a few paragraphs) — DistilBART summarises articles, not sentences.");
    var styleKey=currentStyle(),style=STYLES[styleKey];
    var original=inp,truncated=inp.length>6000;
    setStatus("");
    var results=document.getElementById("sumResults");if(results)results.innerHTML="";

    /* Scoped Cancel + % progress. The shared downloader reports MB in
       #toolMsg but takes no AbortSignal, so for this run only we wrap
       fetch to attach one to Hugging Face requests, and mirror the MB
       figures as a percentage. Both are undone when the run settles. */
    var ctl=(typeof AbortController!=="undefined")?new AbortController():null;
    cancelCtl=ctl;
    var origFetch=window.fetch,wrapped=null;
    if(ctl&&origFetch){
      wrapped=function(url,opts){
        if(String(url).indexOf("huggingface.co")>=0){
          opts=Object.assign({},opts||{},{signal:ctl.signal});
        }
        return origFetch.call(this,url,opts);
      };
      window.fetch=wrapped;
    }
    showCancel(!!ctl);
    var msgEl=document.getElementById("toolMsg"),observer=null;
    if(msgEl&&typeof MutationObserver!=="undefined"){
      observer=new MutationObserver(function(){
        var text=msgEl.textContent||"";
        var m=text.match(/Downloading .+? — ([\d.]+) \/ ([\d.]+) MB/);
        if(m&&text.indexOf("%")<0){
          var pct=Math.min(100,Math.round(parseFloat(m[1])/parseFloat(m[2])*100));
          msgEl.textContent=text.replace(" MB"," MB ("+pct+"%)");
        }
        if(/Loading the models|Summarising/.test(text))showCancel(false);
      });
      observer.observe(msgEl,{childList:true,characterData:true,subtree:true});
    }
    function cleanup(){
      if(observer)observer.disconnect();
      if(wrapped&&window.fetch===wrapped)window.fetch=origFetch;
      if(cancelCtl===ctl)cancelCtl=null;
      showCancel(false);
    }

    return aiSeq2Seq("Xenova/distilbart-cnn-6-6","toolMsg").then(function(m){
      var ids=[0].concat(m.tok.encode(inp.slice(0,6000))).concat([2]);
      if(ids.length>1024)ids=ids.slice(0,1024);
      aiSetMsg("toolMsg","Summarising on your device…");
      return aiS2SEncode(m,ids).then(function(enc){
        return aiS2SDecode(m,enc,{startId:2,eosIds:[2],maxNew:style.maxNew,forcedFirst:0,minNew:style.minNew}).then(function(gen){
          var out=m.tok.decode(gen,true).trim();
          var shown=styleKey==="bullets"
            ? sentences(out).map(function(s){return "• "+s;}).join("\n")
            : out;
          renderResults(out,original,styleKey,truncated);
          setStatus("Done — "+style.label+" summary ready below.");
          return [shown,"","— DistilBART-CNN (Apache-2.0), "+style.label+" style, summarised on your device via ONNX Runtime Web. Abstractive summaries can subtly distort numbers and names — check them against the source before quoting. Research estimate: ~80% of server summarisation quality. Nothing was uploaded."].join("\n");
        });
      });
    }).then(function(r){cleanup();return r;},function(e){
      cleanup();
      if(ctl&&ctl.signal.aborted)throw new Error("Download cancelled — nothing was summarised. Press Run to start the download again.");
      throw e;
    });
  }});

 /* First-open extras injection (see header note): on later opens the core
    renders .extras itself and this is a no-op. */
 try{
   if(typeof activeTool!=="undefined"&&activeTool&&activeTool.id==="ai-summarize"){
     var ex=document.getElementById("toolExtras");
     if(ex&&!document.getElementById("sumRoot"))ex.innerHTML=extrasHtml;
   }
 }catch(e){}
})();
