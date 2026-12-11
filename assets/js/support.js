/* Support links for the "Support Stackpile" page.
   Paste your own links below. A button only appears when its link is set, so an
   empty value simply hides it. Only https links on the hosts listed in ALLOWED
   are rendered. Stackpile never sees payment details: the buttons just open the
   provider's own page in a new tab.

   paypal  your PayPal.Me link, e.g. "https://www.paypal.me/yourname"
   coffee  your Buy Me a Coffee page, e.g. "https://www.buymeacoffee.com/yourname"
   github  optional GitHub Sponsors page, e.g. "https://github.com/sponsors/yourname"
           (leave empty until GitHub Sponsors is set up and available for your region) */
window.STACKPILE_SUPPORT={
  paypal:"https://www.paypal.me/PSATYASAINATHREDDY",
  paypalQr:"/assets/img/paypal-qr.png",
  coffee:"https://www.buymeacoffee.com/sainath_reddy",
  github:""
};

(function(){
  "use strict";
  var ALLOWED=["paypal.me","www.paypal.me","paypal.com","www.paypal.com","buymeacoffee.com","www.buymeacoffee.com","github.com","www.github.com"];
  function safe(u,prefix){
    if(typeof u!=="string")return "";
    u=u.trim();
    if(!/^https:\/\/[^\s"'<>]+$/i.test(u))return "";
    try{
      var x=new URL(u);
      if(ALLOWED.indexOf(x.hostname.toLowerCase())<0)return "";
      if(prefix&&x.pathname.indexOf(prefix)!==0)return "";
      return u;
    }catch(e){return "";}
  }
  window.fillSupportLinks=function(){
    var box=document.getElementById("supportLinks");
    if(!box)return;
    var c=window.STACKPILE_SUPPORT||{},items=[];
    var p=safe(c.paypal),b=safe(c.coffee),g=safe(c.github,"/sponsors/");
    if(p)items.push(["Support with PayPal",p,"act"]);
    if(b)items.push(["Buy me a coffee",b,"act"]);
    if(g)items.push(["Sponsor on GitHub",g,"act2"]);
    if(!items.length){box.hidden=true;return;}
    box.hidden=false;
    var row=document.createElement("div");
    row.className="actions";
    items.forEach(function(it){
      var a=document.createElement("a");
      a.className=it[2];a.href=it[1];a.target="_blank";a.rel="noopener noreferrer";
      a.textContent=it[0];
      row.appendChild(a);
    });
    box.appendChild(row);
    function qrFigure(src,alt,caption){
      if(!src||!/^\/?assets\/img\/[a-z0-9._-]+\.(png|svg|webp)$/i.test(src))return;
      var fig=document.createElement("figure");
      fig.className="support-qr";
      var img=document.createElement("img");
      img.src="/"+src.replace(/^\//,"");img.width=200;img.height=200;img.loading="lazy";
      img.alt=alt;
      var cap=document.createElement("figcaption");
      cap.textContent=caption;
      fig.appendChild(img);fig.appendChild(cap);
      box.appendChild(fig);
    }
    if(p)qrFigure(c.paypalQr,"QR code that opens the Stackpile PayPal page","Scan for PayPal");
    var note=document.createElement("p");
    note.className="art-meta";
    note.textContent="Payments are handled entirely by the provider you choose. Stackpile never sees your payment details. Support is optional and does not unlock anything: every tool stays free.";
    box.appendChild(note);
  };
})();

/* Support-nudge budget (Batch 8): ONE coordinated nudge per session across
   both systems (this scroll nudge and the rail weekly reminder). Whichever
   fires first claims the session; the other stays silent. "Don't ask again"
   (spSupportNever) silences both, and neither shows on the Support page or
   while another dialog/popup is open. */
window.StackpileNudge=window.StackpileNudge||{
  claim:function(){
    try{
      if(localStorage.getItem("spSupportNever")==="1")return false;
      if(sessionStorage.getItem("stackpile_nudge_session_v1")==="1")return false;
      var p=(location.pathname||"")+(location.hash||"");
      if(p.indexOf("coffee")>=0)return false;
      if(document.querySelector(".sp-pop,#coffeePop,.sp-kbd-back:not([hidden]),#langModal:not([hidden]),#browseDrawer:not([hidden])"))return false;
      sessionStorage.setItem("stackpile_nudge_session_v1","1");
      return true;
    }catch(e){return false;}
  }
};

/* Scroll nudge: "Enjoying Stackpile?" — shown once per session, only after the
   visitor has spent 25s on the page AND scrolled 500px, never on the Support
   page itself. Dismiss is per session; "Don't ask again" is stored on this
   device only (localStorage) and never leaves it. */
(function(){
  "use strict";
  if(!document.body)return;
  var NEVER="spSupportNever", SHOWN="spSupportShown";
  try{if(localStorage.getItem(NEVER)==="1")return;}catch(e){}
  try{if(sessionStorage.getItem(SHOWN)==="1")return;}catch(e){}
  var t0=Date.now(), shown=false, timer=null;
  function onSupportPage(){
    var p=(location.pathname||"")+(location.hash||"");
    return p.indexOf("coffee")>=0;
  }
  function injectCss(){
    if(document.getElementById("spPopCss"))return;
    var s=document.createElement("style");
    s.id="spPopCss";
    s.textContent=
      ".sp-pop{position:fixed;right:16px;bottom:16px;z-index:80;width:min(340px,calc(100vw - 32px));background:#fffdf5;color:var(--ink);border:var(--border);border-radius:18px;box-shadow:6px 6px 0 var(--ink);padding:16px 16px 12px;font:inherit;opacity:0;transform:translateY(12px);transition:opacity .25s ease,transform .25s ease}"+
      ".sp-pop.sp-pop-in{opacity:1;transform:none}"+
      ".sp-pop-x{position:absolute;top:8px;right:10px;background:none;border:0;font-size:1.3rem;line-height:1;color:var(--ink-2);cursor:pointer;padding:4px}"+
      ".sp-pop-row{display:flex;gap:12px;align-items:flex-start}"+
      ".sp-pop-ico{flex:0 0 auto;width:40px;height:40px;border-radius:12px;background:var(--yellow);border:var(--border);display:flex;align-items:center;justify-content:center;color:var(--ink)}"+
      ".sp-pop-txt strong{display:block;font-size:1rem;margin-bottom:2px}"+
      ".sp-pop-txt p{margin:0;font-size:.88rem;color:var(--ink-2);line-height:1.45}"+
      ".sp-pop-actions{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-top:12px}"+
      ".sp-pop-actions .coffee{padding:9px 14px;font-size:.88rem}"+
      ".sp-pop-later{background:none;border:0;font:inherit;font-size:.88rem;font-weight:700;color:var(--ink-2);cursor:pointer;padding:6px 2px;text-decoration:underline}"+
      ".sp-pop-never{display:block;background:none;border:0;font:inherit;font-size:.78rem;color:var(--ink-2);cursor:pointer;padding:6px 0 0;margin-left:auto;text-decoration:underline}"+
      "@media (prefers-reduced-motion:reduce){.sp-pop{transition:none}}";
    document.head.appendChild(s);
  }
  function hide(el){ if(el)el.remove(); }
  function build(){
    injectCss();
    var el=document.createElement("div");
    el.className="sp-pop"; el.setAttribute("role","dialog"); el.setAttribute("aria-label","Support Stackpile");
    var sup=window.STACKPILE_SUPPORT||{};
    var coffeeLink=(typeof sup.coffee==="string"&&/^https:\/\/(www\.)?buymeacoffee\.com\/[A-Za-z0-9._-]+\/?$/.test(sup.coffee))
      ? '<a class="sp-pop-later" href="'+sup.coffee+'" target="_blank" rel="noopener noreferrer">Buy me a coffee</a>' : "";
    el.innerHTML=
      '<button type="button" class="sp-pop-x" aria-label="Close">&times;</button>'+
      '<div class="sp-pop-row"><span class="sp-pop-ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0 1 12 7.4a4.2 4.2 0 0 1 7.5 2.4C19.5 15.4 12 20 12 20z"/></svg></span>'+
      '<div class="sp-pop-txt"><strong>Enjoying Stackpile?</strong><p>Every tool is free. If it saved you time today, chip in to keep the pile growing.</p></div></div>'+
      '<div class="sp-pop-actions"><a class="coffee" href="/page/coffee" data-nav-page="coffee">Support Stackpile</a>'+coffeeLink+
      '<button type="button" class="sp-pop-later">Not now</button></div>'+
      '<button type="button" class="sp-pop-never">Don\'t ask again</button>';
    el.addEventListener("click",function(e){
      var t=e.target;
      if(t.closest(".sp-pop-x")||t.closest(".sp-pop-later")){hide(el);return;}
      if(t.closest(".sp-pop-never")){try{localStorage.setItem(NEVER,"1");}catch(err){} hide(el);return;}
      if(t.closest("[data-nav-page]")){hide(el);}
    });
    return el;
  }
  function show(){
    if(shown||onSupportPage())return;
    if(window.StackpileNudge&&!window.StackpileNudge.claim()){shown=true;return;}
    shown=true;
    try{sessionStorage.setItem(SHOWN,"1");}catch(e){}
    var el=build();
    document.body.appendChild(el);
    requestAnimationFrame(function(){el.classList.add("sp-pop-in");});
  }
  function check(){
    if(shown)return;
    if(Date.now()-t0>10*60*1000){if(timer)clearInterval(timer);return;}
    if(Date.now()-t0<25000)return;
    if((window.scrollY||window.pageYOffset||0)<500)return;
    show();
    if(timer)clearInterval(timer);
  }
  timer=setInterval(check,1000);
  window.addEventListener("scroll",check,{passive:true});
})();
