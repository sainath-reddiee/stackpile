/* Left sidebar rail: expand/collapse, tooltips while narrow, and active-state sync.
   Navigation itself reuses the app's own delegated handlers (data-mob, data-nav-page,
   data-cat-all), so this file only adds presentation behaviour.
   The only thing stored is the open/closed choice, in this browser (localStorage). */
(function(){
  "use strict";
  var rail=document.getElementById("rail");
  if(!rail)return;
  var body=document.body,KEY="stackpile_rail_v1";
  function $(id){return document.getElementById(id);}

  /* Static .rail-tip ships in index.html with its accessible name, so the
     accessibility tree is correct before JS runs; reuse it, never duplicate. */
  var tip=body.querySelector(".rail-tip");
  if(!tip){
    tip=document.createElement("div");
    tip.className="rail-tip";tip.setAttribute("role","tooltip");tip.setAttribute("aria-label","Sidebar tooltip");tip.setAttribute("aria-hidden","true");
    body.appendChild(tip);
  }

  /* ---- expand / collapse ---- */
  var toggle=$("railToggle");
  function setOpen(open,save){
    body.classList.toggle("rail-open",open);
    if(toggle){
      var t=open?"Collapse sidebar":"Expand sidebar";
      toggle.setAttribute("aria-expanded",open?"true":"false");
      toggle.setAttribute("aria-label",t);
      toggle.setAttribute("data-tip",t);
    }
    if(save){try{localStorage.setItem(KEY,open?"1":"0");}catch(e){}}
    hideTip();
  }
  var stored="";
  try{stored=localStorage.getItem(KEY)||"";}catch(e){}
  setOpen(stored==="1",false);
  if(toggle)toggle.addEventListener("click",function(){setOpen(!body.classList.contains("rail-open"),true);});

  /* ---- header buttons that already have handlers ---- */
  function proxy(from,to){
    var a=$(from);if(!a)return;
    a.addEventListener("click",function(){var b=$(to);if(b)b.click();});
  }

  /* ---- tooltips (one fixed element, so the scrolling list cannot clip it) ---- */
  function tipText(b){
    var t=b.getAttribute("data-tip");
    if(t)return t;
    var lab=b.querySelector("span:nth-child(2)"),cnt=b.querySelector(".cnt");
    if(lab)return lab.textContent+(cnt?" ("+cnt.textContent+")":"");
    return b.getAttribute("aria-label")||"";
  }
  function showTip(b){
    if(body.classList.contains("rail-open")){hideTip();return;}
    var t=tipText(b);if(!t){hideTip();return;}
    var r=b.getBoundingClientRect();
    tip.textContent=t;tip.setAttribute("aria-label",t);tip.setAttribute("aria-hidden","false");
    tip.style.left=(r.right+10)+"px";
    tip.style.top=(r.top+r.height/2)+"px";
    tip.classList.add("on");
  }
  function hideTip(){tip.classList.remove("on");tip.setAttribute("aria-hidden","true");}
  function target(e){return e.target&&e.target.closest?e.target.closest(".ri,.hnav,.rail-logo"):null;}
  rail.addEventListener("mouseover",function(e){var b=target(e);if(b&&rail.contains(b))showTip(b);else hideTip();});
  rail.addEventListener("mouseleave",hideTip);
  rail.addEventListener("focusin",function(e){var b=target(e);if(b)showTip(b);});
  rail.addEventListener("focusout",hideTip);
  rail.addEventListener("click",hideTip);
  var sc=rail.querySelector(".rail-scroll");
  if(sc)sc.addEventListener("scroll",hideTip,{passive:true});

  /* ---- scroll cue: fade + chevron while more categories are below ---- */
  var more=document.createElement("div");
  more.className="rail-more";
  more.innerHTML='<button type="button" tabindex="-1" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg></button>';
  rail.appendChild(more);
  function cue(){
    var fb=$("railBottom");if(fb)rail.style.setProperty("--rail-foot",fb.offsetHeight+"px");
    var s=rail.querySelector(".rail-scroll");if(!s)return;
    rail.classList.toggle("has-more",s.scrollHeight-s.scrollTop-s.clientHeight>6);
  }
  more.querySelector("button").addEventListener("click",function(){
    var s=rail.querySelector(".rail-scroll");if(s)s.scrollBy({top:s.clientHeight*0.7,behavior:"smooth"});
  });
  if(sc)sc.addEventListener("scroll",cue,{passive:true});
  window.addEventListener("resize",cue);
  if(window.MutationObserver){var hc2=$("headCats");if(hc2)new MutationObserver(cue).observe(hc2,{childList:true});}
  setTimeout(cue,50);setTimeout(cue,800);

  /* ---- active state: mirror the app's own nav state ---- */
  function currentCat(){
    var cl=body.classList;
    if(cl.contains("catv")&&typeof CATVIEW!=="undefined"&&CATVIEW&&CATVIEW.cat)return CATVIEW.cat;
    if(cl.contains("focus")&&typeof activeTool!=="undefined"&&activeTool)return activeTool.cat||"";
    return "";
  }
  function pageKey(){
    var cl=body.classList;
    if(cl.contains("pagev")&&typeof CURPAGE!=="undefined"&&CURPAGE&&CURPAGE.key)return CURPAGE.key;
    return "";
  }
  var GROUP={privacy:"privacy",security:"privacy",terms:"privacy"};
  function sync(){
    var cat=currentCat(),pk=pageKey(),cl=body.classList,i,b;
    var mir=rail.querySelectorAll("[data-mirror]");
    for(i=0;i<mir.length;i++){
      b=mir[i];
      var src=$(b.getAttribute("data-mirror")),on=!!(src&&src.classList.contains("active"));
      if(b.getAttribute("data-mirror")==="navAll"&&cat)on=false;
      b.classList.toggle("on",on);
    }
    var cats=rail.querySelectorAll("[data-cat-all]");
    for(i=0;i<cats.length;i++){
      b=cats[i];
      var is=!!cat&&b.getAttribute("data-cat-all")===cat;
      b.classList.toggle("on",is);
      if(is)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current");
    }
    var pages=rail.querySelectorAll("[data-nav-page]");
    for(i=0;i<pages.length;i++){
      b=pages[i];
      var k=b.getAttribute("data-nav-page");
      b.classList.toggle("on",!!pk&&(GROUP[pk]||pk)===k);
    }
    }
  var queued=false;
  function queue(){if(queued)return;queued=true;setTimeout(function(){queued=false;sync();},0);}
  if(window.MutationObserver){
    new MutationObserver(queue).observe(body,{attributes:true,attributeFilter:["class"]});
    var hc=$("headCats");
    if(hc)new MutationObserver(queue).observe(hc,{childList:true});
  }
  rail.addEventListener("click",function(){setTimeout(sync,60);});
  sync();

  /* ---- coffee reminder: once a week at most, after about a minute of use ---- */
  var CKEY="stackpile_coffee_v1",WEEK=7*24*3600*1000,DELAY=60000;
  function lastShown(){try{return +localStorage.getItem(CKEY)||0;}catch(e){return 0;}}
  function markShown(){try{localStorage.setItem(CKEY,String(Date.now()));}catch(e){}}
  function showCoffee(){
    if(document.getElementById("coffeePop"))return;
    if(document.visibilityState!=="visible"){setTimeout(showCoffee,DELAY);return;}
    /* Batch 8 nudge budget: one coordinated nudge per session, never on
       the Support page, silenced by "Don't ask again" (see support.js). */
    if(window.StackpileNudge&&!window.StackpileNudge.claim())return;
    var d=document.createElement("aside");
    d.id="coffeePop";d.className="coffee-pop";d.setAttribute("aria-label","Support Stackpile");
    /* Single CTA (owner 12 Dec): "Support Stackpile" alone -> Support page. */
    d.innerHTML='<button type="button" class="cp-x" aria-label="Dismiss">×</button>'+
      '<b>Enjoying Stackpile?</b>'+
      '<p>Every tool is free, with no account and no watermark. If it saved you time, you can help keep it going.</p>'+
      '<div class="cp-row"><a class="act cp-yes" href="/page/coffee" data-nav-page="coffee">Support Stackpile</a>'+
      '<button type="button" class="cp-no">Not now</button></div>';
    document.body.appendChild(d);
    markShown();
    function close(){if(d.parentNode)d.parentNode.removeChild(d);}
    d.querySelector(".cp-x").addEventListener("click",close);
    d.querySelector(".cp-no").addEventListener("click",close);
    d.querySelector(".cp-yes").addEventListener("click",function(){setTimeout(close,0);});
  }
  if(Date.now()-lastShown()>WEEK)setTimeout(showCoffee,DELAY);

  /* ---- Ask-AI links without a URL prefill (Gemini): copy the question, then let the link open the site ---- */
  document.addEventListener("click",function(e){
    var a=e.target&&e.target.closest?e.target.closest("[data-copy-prompt]"):null;
    if(!a)return;
    var text=a.getAttribute("data-copy-prompt")||"";
    function toast(msg){
      var t=document.createElement("div");
      t.className="copy-toast";t.setAttribute("role","status");t.textContent=msg;
      document.body.appendChild(t);
      setTimeout(function(){t.classList.add("out");},2600);
      setTimeout(function(){if(t.parentNode)t.parentNode.removeChild(t);},3000);
    }
    try{
      if(navigator.clipboard&&navigator.clipboard.writeText){
        navigator.clipboard.writeText(text).then(function(){toast("Question copied. Paste it into Gemini with Ctrl+V.");},function(){toast("Open Gemini and ask about stackpile.dev.");});
      }else toast("Open Gemini and ask about stackpile.dev.");
    }catch(err){toast("Open Gemini and ask about stackpile.dev.");}
  });
})();
