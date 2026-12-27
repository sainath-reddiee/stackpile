/* Shell extras: remembered theme with a "System" option, and a Browse drawer
   (all categories with tool counts, available from every page). */
(function(){
"use strict";
function $(id){return document.getElementById(id);}
function esc2(s){return typeof esc==="function"?esc(s):String(s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}

/* ---------------- theme: cream | dark | system, remembered ---------------- */
var TKEY="stackpile_theme_v1",mq=window.matchMedia?window.matchMedia("(prefers-color-scheme: dark)"):null,applying=false;
function savedMode(){try{var v=localStorage.getItem(TKEY);return v==="dark"||v==="cream"||v==="system"?v:"cream";}catch(e){return "cream";}}
function saveMode(m){try{localStorage.setItem(TKEY,m);}catch(e){}}
function currentDark(){return document.documentElement.getAttribute("data-theme")==="dark";}
function paint(dark){
  applying=true;
  if(dark)document.documentElement.setAttribute("data-theme","dark");else document.documentElement.removeAttribute("data-theme");
  if(typeof SETTINGS!=="undefined")SETTINGS.theme=dark?"dark":"cream";
  setTimeout(function(){applying=false;},0);
}
function applyMode(m){
  if(m==="system")paint(!!(mq&&mq.matches));
  else paint(m==="dark");
  syncSeg();
}
function syncSeg(){
  var m=savedMode(),b=$("setThemeSystem");
  if(b)b.classList.toggle("on",m==="system");
  if(m==="system"){
    var c=$("setThemeCream"),d=$("setThemeDark");
    if(c)c.classList.remove("on");if(d)d.classList.remove("on");
  }
}
function wireTheme(){
  var cream=$("setThemeCream"),dark=$("setThemeDark");
  if(!cream||!dark||$("setThemeSystem"))return;
  var sys=document.createElement("button");
  sys.type="button";sys.id="setThemeSystem";sys.className="seg-btn";sys.textContent="System";
  dark.parentNode.appendChild(sys);
  sys.addEventListener("click",function(){saveMode("system");applyMode("system");if(typeof setMsg2==="function")setMsg2("Theme: follows your device.");});
  cream.addEventListener("click",function(){saveMode("cream");setTimeout(syncSeg,0);});
  dark.addEventListener("click",function(){saveMode("dark");setTimeout(syncSeg,0);});
  syncSeg();
}
if(mq&&mq.addEventListener)mq.addEventListener("change",function(){if(savedMode()==="system")applyMode("system");});
else if(mq&&mq.addListener)mq.addListener(function(){if(savedMode()==="system")applyMode("system");});
/* A change made elsewhere (for example the Ctrl K theme action) becomes the remembered choice. */
if(window.MutationObserver)new MutationObserver(function(){
  if(applying)return;
  saveMode(currentDark()?"dark":"cream");syncSeg();
}).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});
applyMode(savedMode());
wireTheme();

/* ---------------- Browse drawer ---------------- */
var drawer=null,backdrop=null,opener=null,lastFocus=null;
function catRows(filter){
  var f=(filter||"").trim().toLowerCase(),rows=toolCats();
  return rows.filter(function(r){return !f||String(r[0]).toLowerCase().indexOf(f)>=0||String(typeof tCat==="function"?tCat(r[0]):r[0]).toLowerCase().indexOf(f)>=0;});
}
function catExamples(cat){
  try{
    var all=(typeof TOOLS!=="undefined"&&TOOLS)||[];
    var names=all.filter(function(t){return t&&(t.cat===cat||t.category===cat);}).slice(0,3).map(function(t){return typeof tName==="function"?tName(t):t.name;}).filter(Boolean);
    return names.join(" \u00b7 ");
  }catch(e){return "";}
}
function renderRows(filter){
  var list=$("bdList");if(!list)return;
  var rows=catRows(filter);
  list.innerHTML=rows.length?rows.map(function(r){
    var color=typeof catColor==="function"?catColor(r[0]):"#ccc";
    var glyph=typeof catGlyph==="function"?catGlyph(r[0]):"";
    var ex=catExamples(r[0]);
    var catPath="/"+String(r[0]).toLowerCase().replace(/[^a-z0-9]+/g,"-");
    var catHref=(typeof spLocaleUrl==="function")?spLocaleUrl(catPath):catPath;
    return '<li><a class="bd-row" href="'+esc2(catHref)+'" data-bd-cat="'+esc2(r[0])+'"><span class="bd-card-top">'+spCatIcon(r[0],'bd-ico')+'<span class="bd-n">'+r[1]+'</span></span><span class="bd-name">'+esc2(typeof tCat==="function"?tCat(r[0]):r[0])+'</span>'+(ex?'<span class="bd-desc">'+esc2(ex)+'</span>':"")+'</a></li>';
  }).join(""):'<li class="bd-none">No category matches.</li>';
}
function build(){
  if(drawer)return;
  backdrop=document.createElement("div");backdrop.className="bd-backdrop";backdrop.hidden=true;
  drawer=document.createElement("aside");
  drawer.id="browseDrawer";drawer.className="bd";drawer.hidden=true;drawer.setAttribute("role","dialog");drawer.setAttribute("aria-modal","true");drawer.setAttribute("aria-label","Browse categories");
  drawer.innerHTML='<div class="bd-top"><div class="bd-handle" aria-hidden="true"></div><div class="bd-head"><b>Categories</b><button type="button" class="bd-x" aria-label="Close">×</button></div>'
     +'<input type="search" id="bdFilter" placeholder="Filter categories" aria-label="Filter categories" autocomplete="off"></div>'
    +'<div class="bd-scroll"><ul id="bdList" class="bd-list"></ul>'
    +'<nav class="bd-links" aria-label="More">'
    +'<a class="bd-link" href="'+(typeof spLocaleUrl==="function"?spLocaleUrl("/blog"):"/blog")+'" data-nav-page="blog" data-bd-link>Blog</a>'
    +'<a class="bd-link" href="'+(typeof spLocaleUrl==="function"?spLocaleUrl("/page/about"):"/page/about")+'" data-nav-page="about" data-bd-link>About</a>'
    +'<a class="bd-link" href="'+(typeof spLocaleUrl==="function"?spLocaleUrl("/page/privacy"):"/page/privacy")+'" data-nav-page="privacy" data-bd-link>Privacy</a>'
    +'<a class="bd-link" href="'+(typeof spLocaleUrl==="function"?spLocaleUrl("/page/install"):"/page/install")+'" data-nav-page="install" data-bd-link>Install Stackpile</a>'
    +'<a class="bd-link" href="'+(typeof spLocaleUrl==="function"?spLocaleUrl("/page/sponsors"):"/page/sponsors")+'" data-nav-page="sponsors" data-bd-link>Sponsor a slot</a>'
    +'<a class="bd-link" href="/skills" data-bd-link>DE Agent Skills (60)</a>'
    +'<a class="bd-link" href="'+(typeof spLocaleUrl==="function"?spLocaleUrl("/page/coffee"):"/page/coffee")+'" data-nav-page="coffee" data-bd-link>Support Stackpile</a>'
    +'</nav></div>';
  document.body.appendChild(backdrop);document.body.appendChild(drawer);
  backdrop.addEventListener("click",close);
  drawer.addEventListener("click",function(e){
    var n=e.target.closest?e.target:null;if(!n)return;
    if(n.closest(".bd-x")){close();return;}
    if(n.closest("[data-bd-link]")){close();return;}
    var c=n.closest("[data-bd-cat]");
    if(c){if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||(e.button&&e.button>0))return;e.preventDefault();var cat=c.getAttribute("data-bd-cat");close();if(typeof openCategory==="function")openCategory(cat);if(typeof syncNav==="function")syncNav();return;}
  });
  $("bdFilter").addEventListener("input",function(){renderRows(this.value);translateDrawer();});
  (function(){
    var handle=drawer.querySelector(".bd-handle"),startY=0,dy=0,dragging=false;
    if(!handle)return;
    handle.addEventListener("pointerdown",function(e){dragging=true;startY=e.clientY;dy=0;drawer.style.transition="none";try{handle.setPointerCapture(e.pointerId);}catch(err){}});
    handle.addEventListener("pointermove",function(e){if(!dragging)return;dy=Math.max(0,e.clientY-startY);drawer.style.transform="translateY("+dy+"px)";});
    function end(){if(!dragging)return;dragging=false;drawer.style.transition="";drawer.style.transform="";if(dy>80)close();}
    handle.addEventListener("pointerup",end);handle.addEventListener("pointercancel",end);
  })();
  drawer.addEventListener("keydown",function(e){
    if(e.key==="Escape"){e.preventDefault();close();return;}
    if(e.key!=="Tab")return;
    var f=drawer.querySelectorAll("button,input,a[href]"),first=f[0],last=f[f.length-1];
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
    else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
  });
}
function translateDrawer(){
  /* Drawer strings have no data-i18n and it starts hidden, so scope
     deferred it and labels stayed English (browser test 15 Dec).
     Translate its subtree at priority on open / filter re-render;
     phrase dictionary covers heading/links hi/te/es instantly,
     category names go through the on-device engine. */
  var lang=curLang();
  if(lang==="en"||!drawer)return;
  if(window.StackpilePageTranslate&&window.StackpilePageTranslate.translatePage)
    window.StackpilePageTranslate.translatePage(lang,drawer,{quiet:true});
}
function open(){
  build();lastFocus=document.activeElement;
  $("bdFilter").value="";renderRows("");
  backdrop.hidden=false;drawer.hidden=false;document.body.classList.add("bd-open");
  translateDrawer();
  requestAnimationFrame(function(){drawer.classList.add("on");backdrop.classList.add("on");});
  if(opener)opener.setAttribute("aria-expanded","true");
  if(!(window.matchMedia&&window.matchMedia("(pointer:coarse)").matches))setTimeout(function(){$("bdFilter").focus();},30);
}
function close(){
  if(!drawer||drawer.hidden)return;
  drawer.classList.remove("on");backdrop.classList.remove("on");document.body.classList.remove("bd-open");
  setTimeout(function(){drawer.hidden=true;backdrop.hidden=true;},160);
  if(opener)opener.setAttribute("aria-expanded","false");
  if(lastFocus&&lastFocus.focus)lastFocus.focus();
}
/* No category button in the header (owner, 14 Dec 2026): Categories live in
   the mobile dock, the rail/drawer and the footer browse link, which call
   StackpileShell.openBrowse() below. */
/* ---- Search demo: the placeholder types real jobs and shows the tool the smart engine picks ---- */
var DEMO=["make photo smaller","combine pdfs into one","is my token expired","what does 429 mean","blur a face","csv to json","remove shadows from a scan","extract invoice total","compress video for whatsapp","convert markdown to pdf","generate a strong password","count words in my essay"];
/* Display phrases localised; SmartSearch still gets the English query. */
var DEMO_I18N={
hi:{try:"आज़माएँ: ",phrases:["फ़ोटो छोटा करें","PDF को एक में जोड़ें","क्या मेरा टोकन खत्म हो गया","429 का मतलब क्या है","चेहरा धुंधला करें","csv से json","स्कैन से परछाई हटाएँ","चालान का कुल निकालें","whatsapp के लिए वीडियो छोटा करें","markdown से pdf बनाएँ","मज़बूत पासवर्ड बनाएँ","मेरे निबंध के शब्द गिनें"]},
te:{try:"ప్రయత్నించండి: ",phrases:["ఫోటో చిన్నది చేయండి","PDFలను ఒకటిగా కలపండి","నా టోకెన్ గడువు ముగిసిందా","429 అంటే ఏమిటి","ముఖాన్ని మసక చేయండి","csv నుండి json","స్కాన్ నుండి నీడలు తొలగించండి","ఇన్‌వాయిస్ మొత్తం తీయండి","whatsapp కోసం వీడియో కుదించండి","markdown నుండి pdf చేయండి","బలమైన పాస్‌వర్డ్ సృష్టించండి","నా వ్యాసంలో పదాలు లెక్కించండి"]},
es:{try:"Prueba: ",phrases:["hacer la foto más pequeña","combinar PDFs en uno","¿caducó mi token?","qué significa 429","difuminar una cara","csv a json","quitar sombras de un escaneo","extraer el total de la factura","comprimir vídeo para whatsapp","convertir markdown a pdf","generar una contraseña segura","contar palabras de mi ensayo"]}};
function curLang(){try{return window.CUR_LANG||localStorage.getItem("stackpile_lang_v1")||"en";}catch(e){return window.CUR_LANG||"en";}}
function demoPhrase(i){var d=DEMO_I18N[curLang()];return d?d.phrases[i%DEMO.length]:DEMO[i%DEMO.length];}
function demoPrefix(){var d=DEMO_I18N[curLang()];return d?d.try:"Try: ";}
function reducedMotion(){return window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;}
function topName(q){
  /* Cosmetic hint only: never build the search index for it (that was a
     ~300 ms main-thread block a few seconds after every page load). */
  try{var S=window.SmartSearch;if(!S||(S.fresh&&!S.fresh()))return "";var r=S.search(q,1);return r&&r[0]?(typeof tName==="function"?tName(r[0].tool):r[0].tool.name):"";}catch(e){return "";}
}
function startDemo(input,prefix){
  if(!input||input.getAttribute("data-demo")||reducedMotion())return;
  input.setAttribute("data-demo","1");
  var idx=Math.floor(Math.random()*DEMO.length),timer=0,alive=true;
  function base(){var d=window.I18N&&window.I18N[curLang()];return (d&&d.searchPh)||"Search the pile\u2026";}
  function later(fn,ms){clearTimeout(timer);timer=setTimeout(function(){if(alive)fn();},ms);}
  function idle(){return !input.value&&document.visibility!=="hidden"&&!document.hidden;}
  function show(t){input.setAttribute("placeholder",demoPrefix()+t);}
  function typeIt(q,i){
    if(!idle()){return later(function(){typeIt(q,0);},1500);}
    if(i<=q.length){show(q.slice(0,i)+(i<q.length?"|":""));return later(function(){typeIt(q,i+1);},48+Math.random()*40);}
    var n=topName(DEMO[idx]);
    if(n)show(q+"   \u2192  "+n);
    later(function(){eraseIt(q,q.length);},n?2300:1200);
  }
  function eraseIt(q,i){
    if(!idle()){return later(function(){typeIt(demoPhrase(idx),0);},1500);}
    if(i>0){show(q.slice(0,i-1));return later(function(){eraseIt(q,i-1);},16);}
    idx=(idx+1)%DEMO.length;later(function(){typeIt(demoPhrase(idx),0);},380);
  }
  input.addEventListener("input",function(){if(input.value){input.setAttribute("placeholder",base());}});
  input.addEventListener("blur",function(){if(!input.value)later(function(){typeIt(demoPhrase(idx),0);},900);});
  later(function(){typeIt(demoPhrase(idx),0);},1200);
  return function stop(){alive=false;clearTimeout(timer);input.setAttribute("placeholder",base());input.removeAttribute("data-demo");};
}
var stopDemo=startDemo($("topSearch"),"Try: ");
/* Language switch: restart the demo so it never keeps typing the
   previous language's phrase (mobile test 15 Dec 2026). */
document.addEventListener("click",function(e){
  if(e.target&&e.target.closest&&e.target.closest("[data-lang-pick]")){
    setTimeout(function(){
      if(stopDemo)stopDemo();
      stopDemo=startDemo($("topSearch"),"Try: ");
    },60);
  }
},true);
window.StackpileDemo={start:startDemo,phrases:DEMO,phrasesI18n:DEMO_I18N,curLang:curLang};

/* ---------------- mobile dock: hide while scrolling down or typing ---------------- */
(function(){
  var dock=document.querySelector(".mob-tab");if(!dock)return;
  var lastY=window.pageYOffset||0,ticking=false,mqm=window.matchMedia?window.matchMedia("(max-width:720px)"):null;
  function typing(){
    var a=document.activeElement;if(!a)return false;
    var t=(a.tagName||"").toUpperCase();
    return t==="TEXTAREA"||t==="SELECT"||a.isContentEditable||(t==="INPUT"&&!/^(checkbox|radio|button|submit|range|color|file)$/i.test(a.type));
  }
  function setKbd(){document.body.classList.toggle("kbd-open",!!(mqm&&mqm.matches&&typing()));}
  function update(){
    ticking=false;
    var y=window.pageYOffset||0,h=document.documentElement,max=h.scrollHeight-window.innerHeight,dy=y-lastY;
    if(Math.abs(dy)>6){
      if(dy>0&&y>120&&max-y>90)dock.classList.add("dock-hide");
      else if(dy<0||max-y<=90||y<=120)dock.classList.remove("dock-hide");
      lastY=y;
    }
  }
  window.addEventListener("scroll",update,{passive:true});
  document.addEventListener("focusin",setKbd);
  document.addEventListener("focusout",function(){setTimeout(setKbd,60);});
  dock.addEventListener("click",function(){dock.classList.remove("dock-hide");});
  window.addEventListener("hashchange",function(){dock.classList.remove("dock-hide");});
})();

/* ---------------- footer: live counts and browse link ---------------- */
(function(){
  var el=$("footStats"),br=$("footBrowse");
  if(br)br.addEventListener("click",function(){if(window.StackpileShell)window.StackpileShell.openBrowse();});
  if(!el)return;
  el.setAttribute("data-no-translate",""); /* localised here; MT must not fight the timers */
  var STATS={
    en:function(n,c){return n+" tools"+(c?" in "+c+" categories":"")+" \u00b7 free, no sign-up";},
    hi:function(n,c){return n+" टूल"+(c?", "+c+" श्रेणियों में":"")+" \u00b7 मुफ़्त, साइन-अप नहीं";},
    te:function(n,c){return n+" టూల్స్"+(c?", "+c+" వర్గాల్లో":"")+" \u00b7 ఉచితం, సైన్-అప్ లేదు";},
    es:function(n,c){return n+" herramientas"+(c?" en "+c+" categorías":"")+" \u00b7 gratis, sin registro";}};
  function fill(){
    try{
      var n=(typeof TOOLS!=="undefined"?TOOLS:[]).length,c=(typeof toolCats==="function"?toolCats().length:0);
      var lang=(window.StackpileDemo&&window.StackpileDemo.curLang())||"en";
      if(n)el.textContent=(STATS[lang]||STATS.en)(n.toLocaleString(),c);
    }catch(e){}
  }
  fill();document.addEventListener("DOMContentLoaded",function(){setTimeout(fill,0);});setTimeout(fill,1500);setTimeout(fill,4500);window.addEventListener("load",function(){setTimeout(fill,300);});
  /* Refill at several points: CUR_LANG/localStorage may update after
     the click (modal close), which left the count one language behind. */
  document.addEventListener("click",function(e){if(e.target&&e.target.closest&&e.target.closest("[data-lang-pick]")){setTimeout(fill,60);setTimeout(fill,350);setTimeout(fill,1200);setTimeout(fill,2500);}},true);
  window.StackpileFootStats={fill:fill,templates:STATS};
})();

window.StackpileShell={openBrowse:open,closeBrowse:close,themeMode:savedMode};
})();

/* Navigation anchor guard (W2-B click contract). Navigation elements are real
   anchors with real hrefs. A ctrl/cmd/shift/alt or middle click stops
   propagation so no SPA handler fires in this tab and the browser opens the
   href in a new tab/window. A plain left click is preventDefault-ed so the
   SPA handler runs without a full reload.
   Direct-bound link types (data-reltool, data-mu-goto, data-goto, data-tool,
   data-cat-open, data-cat-all, and the command-palette buttons) are navigated
   HERE, delegated, in the capture phase: their per-node listeners do not
   survive innerHTML copies — tool-docs.js copies #howTo's innerHTML (with the
   "Also useful" data-reltool pills) into the docs panel, and the copied pills
   were dead because this guard also killed their href fallback. Capture +
   stopPropagation means the surviving direct handlers never double-fire.
   Link types with their own delegated handlers (data-article, data-open-tool,
   data-goto-tool, data-nav-*, data-mob, data-bd-cat) are left to them.
   Scoped to internal anchors carrying a navigation data attribute or a
   known nav id, so ordinary content/external links are untouched. */
(function(){
"use strict";
var SEL="a[href^=\"/\"][data-goto],a[href^=\"/\"][data-cat-all],a[href^=\"/\"][data-nav-page],"+
  "a[href^=\"/\"][data-nav-view],a[href^=\"/\"][data-goto-tool],a[href^=\"/\"][data-open-tool],"+
  "a[href^=\"/\"][data-article],a[href^=\"/\"][data-mob],a[href^=\"/\"][data-tool],"+
  "a[href^=\"/\"][data-cat-open],a[href^=\"/\"][data-mu-goto],a[href^=\"/\"][data-reltool],"+
  "a[href^=\"/\"][data-bd-cat],a[href^=\"/\"][data-bd-all],"+
  "a#navHome,a#navAll,a#navBlog,a#navRecent,a#navFav,a#logoHome,a#discDirBtn,a#focusCat,a#focusAll";
var TOOL_ATTRS=["data-reltool","data-mu-goto","data-goto","data-tool"];
var CAT_ATTRS=["data-cat-open","data-cat-all"];
function navAnchor(e){
  var t=e.target;
  return t&&t.closest?t.closest(SEL):null;
}
function attrOf(el,attrs){
  for(var i=0;i<attrs.length;i++)if(el.hasAttribute(attrs[i]))return el.getAttribute(attrs[i]);
  return null;
}
document.addEventListener("click",function(e){
  var t=e.target;
  var cmd=t&&t.closest?t.closest("[data-cmd-tool],[data-cmd-cat]"):null;
  var a=navAnchor(e);
  if(!a&&!cmd)return;
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||(e.button&&e.button>0)){if(a)e.stopPropagation();return;}
  if(cmd){
    e.preventDefault();e.stopPropagation();
    if(typeof closeCmdPalette==="function")closeCmdPalette();
    if(cmd.hasAttribute("data-cmd-tool")){if(typeof gotoTool==="function")gotoTool(cmd.getAttribute("data-cmd-tool"));}
    else{if(typeof openCategory==="function")openCategory(cmd.getAttribute("data-cmd-cat"));if(typeof syncNav==="function")syncNav();}
    return;
  }
  e.preventDefault();
  var tool=attrOf(a,TOOL_ATTRS),cat=tool==null?attrOf(a,CAT_ATTRS):null;
  if(tool!=null){e.stopPropagation();if(typeof gotoTool==="function")gotoTool(tool);}
  else if(cat!=null){e.stopPropagation();if(typeof openCategory==="function")openCategory(cat);}
},true);
document.addEventListener("auxclick",function(e){
  if(e.button===1&&navAnchor(e))e.stopPropagation();
},true);
})();
