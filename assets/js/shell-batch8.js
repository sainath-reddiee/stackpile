/* shell-batch8.js — Batch 8 shell parity (ihatepdf matrix §6):
   persistence restore (settings + language; favorites persist in
   app-part-13), visible breadcrumbs kept consistent with the edge
   BreadcrumbList JSON-LD, keyboard help dialog + "/" search + Esc
   layer + paste-to-upload, and the Settings language select synced
   to the full language list. Own design/copy throughout.
   Storage keys (all covered by Settings > Clear data):
     stackpile_settings_v1  {defaultCat,imgQ,aiAuto}
     stackpile_lang_v1      interface language code (absent = English)
     stackpile_favorites_v1 starred tool ids (written in app-part-13) */
(function(){
"use strict";
function $(id){return document.getElementById(id);}
function escH(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");}
var SET_KEY="stackpile_settings_v1",LANG_KEY="stackpile_lang_v1";

/* ---------------- styles ---------------- */
(function(){
  if($("spB8Css"))return;
  var s=document.createElement("style");s.id="spB8Css";
  s.textContent=
  ".sp-crumbs{display:flex;flex-wrap:wrap;align-items:center;gap:6px;font-size:.86rem;margin:2px 0 14px;color:var(--ink-2)}"+
  ".sp-crumbs a{color:inherit;font-weight:700;text-decoration:none;border-bottom:2px solid transparent}"+
  ".sp-crumbs a:hover{border-bottom-color:currentColor}"+
  ".sp-crumbs .sep{opacity:.55}"+
  ".sp-crumbs [aria-current]{font-weight:700;color:var(--ink)}"+
  ".sp-kbd-back{position:fixed;inset:0;background:rgba(20,14,6,.45);z-index:120;display:flex;align-items:center;justify-content:center;padding:16px}"+
  ".sp-kbd-back[hidden]{display:none}"+
  ".sp-kbd{background:var(--card,#fffdf5);color:var(--ink);border:var(--border);border-radius:18px;box-shadow:6px 6px 0 var(--ink);width:min(480px,100%);max-height:min(86vh,640px);overflow:auto;padding:20px 22px 16px}"+
  ".sp-kbd h2{margin:0 0 4px;font-size:1.15rem}"+
  ".sp-kbd p{margin:0 0 12px;color:var(--ink-2);font-size:.9rem}"+
  ".sp-kbd table{width:100%;border-collapse:collapse;font-size:.92rem}"+
  ".sp-kbd td{padding:7px 4px;border-top:1px solid var(--line,rgba(0,0,0,.12));vertical-align:top}"+
  ".sp-kbd td:first-child{white-space:nowrap;width:42%}"+
  ".sp-kbd kbd{display:inline-block;min-width:1.6em;text-align:center;padding:1px 6px;border:var(--border);border-bottom-width:3px;border-radius:6px;background:var(--sidebar,#f3ead8);font:700 .82rem inherit}"+
  ".sp-kbd .sp-kbd-x{float:right;background:none;border:0;font-size:1.3rem;line-height:1;color:var(--ink-2);cursor:pointer;padding:4px}"+
  "@media (max-width:720px){.sp-crumbs{font-size:.8rem;margin-bottom:10px}}";
  document.head.appendChild(s);
})();

/* ---------------- settings + language persistence ---------------- */
function readSettings(){
  try{var v=JSON.parse(localStorage.getItem(SET_KEY)||"null");return v&&typeof v==="object"?v:null;}catch(e){return null;}
}
function saveSettings(){
  if(typeof SETTINGS==="undefined")return;
  try{localStorage.setItem(SET_KEY,JSON.stringify({defaultCat:SETTINGS.defaultCat||"",imgQ:String(SETTINGS.imgQ||"80"),aiAuto:!!SETTINGS.aiAuto}));}catch(e){}
}
(function restoreSettings(){
  var v=readSettings();if(!v||typeof SETTINGS==="undefined")return;
  if(typeof v.defaultCat==="string")SETTINGS.defaultCat=v.defaultCat;
  if(v.imgQ==="60"||v.imgQ==="80"||v.imgQ==="92")SETTINGS.imgQ=v.imgQ;
  if(typeof v.aiAuto==="boolean")SETTINGS.aiAuto=v.aiAuto;
  var dc=$("setDefCat");if(dc&&SETTINGS.defaultCat)dc.value=SETTINGS.defaultCat;
  var iq=$("setImgQ");if(iq)iq.value=SETTINGS.imgQ;
  var q=$("imgQuality");if(q){q.value=SETTINGS.imgQ;var qv=$("qVal");if(qv)qv.textContent=SETTINGS.imgQ;}
  if(typeof syncAiSeg==="function")syncAiSeg();
})();
/* Save after the app's own handlers have updated SETTINGS (capture=false,
   registered last, so SETTINGS already holds the new value). */
["setAiAuto","setAiManual"].forEach(function(id){var b=$(id);if(b)b.addEventListener("click",function(){setTimeout(saveSettings,0);});});
["setImgQ","setDefCat"].forEach(function(id){var b=$(id);if(b)b.addEventListener("change",function(){setTimeout(saveSettings,0);});});

/* Language: persist every applied change (modal + Settings select both
   funnel through applyLang). English removes the key, so Clear data —
   which resets to English — leaves nothing behind. */
if(typeof window.applyLang==="function"&&!window.applyLang._spB8){
  var origApply=window.applyLang;
  var wrapped=function(code){
    origApply(code);
    try{
      if(typeof CUR_LANG!=="undefined"&&CUR_LANG&&CUR_LANG!=="en")localStorage.setItem(LANG_KEY,CUR_LANG);
      else localStorage.removeItem(LANG_KEY);
    }catch(e){}
    syncLangSel();
    if(typeof spLocaleizeAnchors==="function")spLocaleizeAnchors(document.body);
  };
  wrapped._spB8=true;
  window.applyLang=wrapped;
}
/* Settings select lists every interface language the modal offers. */
function syncLangSel(){
  var sel=$("langSel");if(!sel||typeof LANGS==="undefined")return;
  if(sel.options.length!==LANGS.length){
    var cur=(typeof CUR_LANG!=="undefined"&&CUR_LANG)||"en";
    sel.innerHTML=LANGS.map(function(L){
      return '<option value="'+escH(L.code)+'">'+escH(L.native)+" ("+escH(L.code.toUpperCase())+")</option>";
    }).join("");
    sel.value=cur;
  }else if(typeof CUR_LANG!=="undefined"&&sel.value!==CUR_LANG){
    sel.value=CUR_LANG;
  }
}
syncLangSel();
(function restoreLang(){
  var saved=null;
  try{saved=localStorage.getItem(LANG_KEY);}catch(e){}
  /* Middleware / early router pin wins over a stale localStorage key. */
  if(window.__SP_LOCALE&&typeof I18N!=="undefined"&&I18N[window.__SP_LOCALE])
    saved=window.__SP_LOCALE;
  if(!saved||saved==="en"||typeof I18N==="undefined"||!I18N[saved]||typeof setLanguage!=="function")return;
  /* Self-heal stale sessions: if a static locale was picked in an old
     in-place shell (pre locale-endpoint navigation), the saved choice
     exists but the URL is still unprefixed (or prefixed with another
     locale). Replace to the saved locale endpoint for this exact
     route so URL and language agree; English pick clears the key.
     In-place-only languages restore via dictionary + Bergamot.

     Never full-reload when the path already carries this locale or
     __SP_LOCALE matches — that fought early syncRoute stripping and
     reloaded forever on /ru/blog and friends. */
  if(typeof SP_STATIC_LOCALES!=="undefined"&&SP_STATIC_LOCALES[saved]&&
     typeof spLocaleTarget==="function"&&location.protocol!=="file:"){
    var here=location.pathname+(location.search||"")+(location.hash||"");
    var pathLang=(/^\/([a-z]{2})(\/|$)/.exec(location.pathname||"")||[])[1];
    if(pathLang===saved||window.__SP_LOCALE===saved){
      setLanguage(saved,{inPlace:true});
      return;
    }
    var target=spLocaleTarget(saved,location.pathname,location.search,location.hash);
    /* Loop guard: if the edge ever bounces this exact target back to the
       current URL (301 to English), a second replace in the same tab
       would reload forever. Allow one heal per target per 20s; after
       that stay on this URL and apply the language in place. */
    var healed=false;
    try{
      var hk="sp_lang_heal",prev=JSON.parse(sessionStorage.getItem(hk)||"null");
      if(prev&&prev.t===target&&Date.now()-prev.at<20000)healed=true;
      else if(target&&target!==here)sessionStorage.setItem(hk,JSON.stringify({t:target,at:Date.now()}));
    }catch(e){}
    if(target&&target!==here&&!healed){
      location.replace(target);
      return;
    }
  }
  setLanguage(saved,{inPlace:true});
})();

/* ---------------- breadcrumbs ----------------
   Visible trail mirrors the edge middleware BreadcrumbList exactly:
   tool  Stackpile > Category > Tool
   cat   Stackpile > Category
   page  Stackpile > Page title
   blog  Stackpile > Blog > Article title
   On SPA navigation the JSON-LD node is updated to match, so the
   visible trail and the structured data never disagree. */
var crumbsEl=null,lastCrumbKey="";
function ensureCrumbs(){
  if(crumbsEl&&document.body.contains(crumbsEl))return crumbsEl;
  var host=document.querySelector(".content");
  if(!host)return null;
  crumbsEl=document.createElement("nav");
  crumbsEl.className="sp-crumbs";crumbsEl.id="spCrumbs";
  crumbsEl.setAttribute("aria-label","Breadcrumb");crumbsEl.hidden=true;
  host.insertBefore(crumbsEl,host.firstChild);
  return crumbsEl;
}
function catSlugOf(c){return typeof spCatSlug==="function"?spCatSlug(c):String(c).toLowerCase().replace(/[^a-z0-9]+/g,"-");}
function crumbHref(p){return (typeof spLocaleUrl==="function")?spLocaleUrl(p):p;}
function currentCrumbs(){
  var cl=document.body.classList;
  if(cl.contains("focus")&&typeof activeTool!=="undefined"&&activeTool){
    return [{name:"Stackpile",href:crumbHref("/")},
            {name:activeTool.cat,href:crumbHref("/"+catSlugOf(activeTool.cat))},
            {name:activeTool.name,href:crumbHref("/tool/"+activeTool.id)}];
  }
  if(cl.contains("catv")&&typeof CATVIEW!=="undefined"&&CATVIEW.cat){
    return [{name:"Stackpile",href:crumbHref("/")},{name:CATVIEW.cat,href:crumbHref("/"+catSlugOf(CATVIEW.cat))}];
  }
  if(cl.contains("pagev")&&typeof CURPAGE!=="undefined"&&CURPAGE){
    if(CURPAGE.article){
      var t=CURPAGE.article;
      if(typeof articleBySlug==="function"){var a=articleBySlug(CURPAGE.article);if(a&&a.title)t=a.title;}
      return [{name:"Stackpile",href:crumbHref("/")},{name:"Blog",href:crumbHref("/blog")},{name:t,href:crumbHref("/blog/"+CURPAGE.article)}];
    }
    if(CURPAGE.key){
      var p=(typeof PAGES!=="undefined"&&PAGES[CURPAGE.key])||null;
      return [{name:"Stackpile",href:crumbHref("/")},{name:p?p.title:CURPAGE.key,href:crumbHref("/page/"+CURPAGE.key)}];
    }
  }
  return null;
}
function syncJsonLd(crumbs){
  var el=document.querySelector('script[type="application/ld+json"]');
  if(!el)return;
  var data;try{data=JSON.parse(el.textContent);}catch(e){return;}
  if(!data||!Array.isArray(data["@graph"]))return;
  var graph=data["@graph"].filter(function(n){return n&&n["@type"]!=="BreadcrumbList";});
  if(crumbs){
    graph.push({"@type":"BreadcrumbList",itemListElement:crumbs.map(function(c,i){
      return {"@type":"ListItem",position:i+1,name:c.name,item:"https://stackpile.dev"+c.href};
    })});
  }
  data["@graph"]=graph;
  el.textContent=JSON.stringify(data);
}
function renderCrumbs(){
  var el=ensureCrumbs();if(!el)return;
  var crumbs=currentCrumbs();
  var key=crumbs?crumbs.map(function(c){return c.href+"|"+c.name;}).join(">"):"";
  if(key===lastCrumbKey)return;
  lastCrumbKey=key;
  if(!crumbs){el.hidden=true;el.innerHTML="";syncJsonLd(null);return;}
  el.innerHTML=crumbs.map(function(c,i){
    var last=i===crumbs.length-1;
    var item=last?'<span aria-current="page">'+escH(c.name)+"</span>"
                 :'<a href="'+escH(c.href)+'">'+escH(c.name)+"</a>";
    return (i?'<span class="sep" aria-hidden="true">›</span>':"")+item;
  }).join("");
  el.hidden=false;
  syncJsonLd(crumbs);
}
renderCrumbs();
setInterval(renderCrumbs,600);
window.addEventListener("popstate",function(){setTimeout(renderCrumbs,60);});
document.addEventListener("click",function(){setTimeout(renderCrumbs,80);},true);

/* ---------------- keyboard layer ---------------- */
var kbdBack=null,kbdLastFocus=null;
var SHORTCUTS=[
  ["Ctrl / ⌘ + K","Search every tool (command palette)"],
  ["/","Jump to the search box"],
  ["?","This keyboard-shortcuts help"],
  ["Esc","Close the palette, drawer, language picker or this help"],
  ["↑ / ↓ + Enter","Move and open in the command palette"],
  ["Ctrl / ⌘ + Enter","Run the open tool (from its input box)"],
  ["Ctrl / ⌘ + V","Paste a file: on Home it routes to the right tool; in an open tool it loads into the file picker"]
];
function buildKbd(){
  if(kbdBack)return;
  kbdBack=document.createElement("div");
  kbdBack.className="sp-kbd-back";kbdBack.hidden=true;
  kbdBack.innerHTML='<div class="sp-kbd" role="dialog" aria-modal="true" aria-labelledby="spKbdTitle">'
    +'<button type="button" class="sp-kbd-x" aria-label="Close">×</button>'
    +'<h2 id="spKbdTitle">Keyboard shortcuts</h2>'
    +'<p>Everything here works without a mouse. Press <kbd>?</kbd> anywhere (outside a text box) to reopen this list.</p>'
    +"<table>"+SHORTCUTS.map(function(r){
        return "<tr><td>"+r[0].split(" + ").map(function(k){return "<kbd>"+escH(k)+"</kbd>";}).join(" + ")
          +"</td><td>"+escH(r[1])+"</td></tr>";
      }).join("")+"</table></div>";
  document.body.appendChild(kbdBack);
  kbdBack.addEventListener("click",function(e){
    if(e.target===kbdBack||e.target.closest(".sp-kbd-x"))closeKbd();
  });
  kbdBack.addEventListener("keydown",function(e){
    if(e.key!=="Tab")return;
    var f=kbdBack.querySelectorAll("button,a[href]"),first=f[0],last=f[f.length-1];
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
    else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
  });
}
function openKbd(){
  buildKbd();kbdLastFocus=document.activeElement;kbdBack.hidden=false;
  var x=kbdBack.querySelector(".sp-kbd-x");if(x)x.focus();
}
function closeKbd(){
  if(!kbdBack||kbdBack.hidden)return;
  kbdBack.hidden=true;
  if(kbdLastFocus&&kbdLastFocus.focus)kbdLastFocus.focus();
}
window.StackpileShortcuts={open:openKbd,close:closeKbd,list:SHORTCUTS};
function typingTarget(e){
  var t=e.target;if(!t)return false;
  var tag=(t.tagName||"").toUpperCase();
  return tag==="TEXTAREA"||tag==="SELECT"||t.isContentEditable||
    (tag==="INPUT"&&!/^(checkbox|radio|button|submit|range|color|file)$/i.test(t.type||""));
}
document.addEventListener("keydown",function(e){
  if(e.key==="Escape"){
    if(kbdBack&&!kbdBack.hidden){e.preventDefault();closeKbd();return;}
    var lm=$("langModal");
    if(lm&&!lm.hidden){e.preventDefault();lm.hidden=true;return;}
    return; /* palette / browse drawer handle their own Esc */
  }
  if(e.ctrlKey||e.metaKey||e.altKey||typingTarget(e))return;
  if(e.key==="?"){e.preventDefault();openKbd();}
  else if(e.key==="/"){
    var s=$("topSearch");
    if(s){e.preventDefault();s.focus();s.select&&s.select();}
  }
});

/* Paste-to-upload where safe: pasted files only, never while typing,
   never when a drop zone is armed for the paste (that handler owns it),
   never when another handler already claimed the event. */
document.addEventListener("paste",function(e){
  if(e.defaultPrevented||typingTarget(e))return;
  var files=e.clipboardData&&e.clipboardData.files;
  if(!files||!files.length)return;
  if(typeof dzPasteInto==="function"&&dzPasteInto._armed)return;
  if(typeof homePaste==="function"&&homePaste._armed)return;
  var cl=document.body.classList;
  if(cl.contains("focus")){
    var inputs=document.querySelectorAll('#toolExtras input[type="file"], .panel input[type="file"]');
    for(var i=0;i<inputs.length;i++){
      var inp=inputs[i];
      if(inp.disabled||inp.offsetParent===null)continue;
      try{
        var dt=new DataTransfer();
        Array.prototype.forEach.call(files,function(f){dt.items.add(f);});
        inp.files=dt.files;
        inp.dispatchEvent(new Event("change",{bubbles:true}));
        e.preventDefault();
        if(typeof toast==="function")toast("Pasted file loaded into the tool.");
      }catch(err){}
      return;
    }
    return;
  }
  if(!cl.contains("pagev")&&!cl.contains("blogv")&&!cl.contains("catv")&&
     !cl.contains("settings")&&!cl.contains("library")&&typeof homeRouteFiles==="function"){
    e.preventDefault();
    homeRouteFiles(files);
  }
});
})();
