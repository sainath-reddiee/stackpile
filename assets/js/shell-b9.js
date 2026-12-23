/* Shell B9: sidebar groups + Recent/Favorites badges, recent-files
   discoverability (prompt at file-open moment, name filter), share-this-
   tool copy-link, and URL tool-state / mode preselect.
   Loaded after shell-batch8.js, before pwa.js. Everything here is
   presentation + localStorage on this device; no network, no tracking.
   Guards throughout so the prerender vm (fake DOM) boots it harmlessly. */
(function(){
  "use strict";
  if(typeof document==="undefined"||!document.body)return;
  function $(id){return document.getElementById(id);}
  function lsGet(k){try{return localStorage.getItem(k);}catch(e){return null;}}
  function lsSet(k,v){try{localStorage.setItem(k,v);}catch(e){}}
  function toast(msg){
    if(typeof window.toast==="function"){window.toast(msg);return;}
    var t=document.createElement("div");t.className="copy-toast";t.setAttribute("role","status");
    t.textContent=msg;document.body.appendChild(t);
    setTimeout(function(){t.classList.add("out");},2600);
    setTimeout(function(){if(t.parentNode)t.parentNode.removeChild(t);},3000);
  }
  function copyText(text,okMsg){
    function fallback(){
      var ta=document.createElement("textarea");ta.value=text;ta.style.position="fixed";ta.style.opacity="0";
      document.body.appendChild(ta);ta.select();
      var ok=false;try{ok=document.execCommand("copy");}catch(e){}
      ta.parentNode.removeChild(ta);
      toast(ok?okMsg:"Copy this link: "+text);
    }
    if(navigator.clipboard&&navigator.clipboard.writeText)
      navigator.clipboard.writeText(text).then(function(){toast(okMsg);},fallback);
    else fallback();
  }

  /* ---------- styles ---------- */
  var css=[
    "#navRecent .sp-badge,#navFav .sp-badge{position:static}",
    ".sp-badge{display:inline-flex;align-items:center;justify-content:center;min-width:20px;height:20px;padding:0 6px;margin-left:6px;border-radius:999px;background:var(--yellow,#ffcf4d);color:var(--ink,#26190e);border:1.5px solid var(--ink,#26190e);font-size:.72rem;font-weight:900;line-height:1;vertical-align:middle}",
    ".sp-badge[hidden]{display:none!important}",
    ".mtab .sp-badge{position:absolute;top:2px;right:calc(50% - 26px);margin:0;min-width:18px;height:18px;font-size:.66rem}",
    ".mtab{position:relative}",
    ".rail .sp-badge{position:absolute;top:2px;right:2px;margin:0;min-width:18px;height:18px;font-size:.66rem}",
    "body.rail-open .rail .sp-badge{position:static;margin-left:auto}",
    ".rail-group-head{display:none}",
    "@media (min-width:901px){body.rail-open .rail-group-head{display:flex;align-items:center;gap:6px;width:100%;margin:12px 0 4px;padding:4px 12px;background:none;border:0;box-shadow:none;color:var(--ink-2);font:inherit;font-size:.72rem;font-weight:800;letter-spacing:.09em;text-transform:uppercase;cursor:pointer;text-align:left;min-height:0}",
    "body.rail-open .rail-group-head .rg-chev{margin-left:auto;font-size:.8rem;transition:transform .15s}",
    "body.rail-open .rail-group-head[aria-expanded='false'] .rg-chev{transform:rotate(-90deg)}",
    "body.rail-open .rail .hnav.rail-cat-hidden{display:none!important}",
    ".rail-your{display:flex;flex-direction:column;gap:2px;margin-bottom:6px}",
    ".rail-your a{position:relative}}",
    ".sp-share-btn{flex:0 0 auto;align-self:flex-start;display:inline-flex;align-items:center;gap:6px;padding:8px 14px;border:var(--border);border-radius:999px;background:var(--panel);color:var(--ink);font:inherit;font-weight:800;font-size:.86rem;cursor:pointer;box-shadow:3px 3px 0 rgba(38,25,14,.12)}",
    ".sp-share-btn:hover{background:var(--yellow-soft,#fff4d6)}",
    ".sp-share-btn:focus-visible{outline:3px solid var(--accent);outline-offset:2px}",
    "@media (max-width:560px){.sp-share-btn{padding:7px 11px;font-size:.8rem}}",
    ".sp-rf-prompt{position:fixed;left:50%;transform:translateX(-50%);bottom:28px;z-index:390;width:min(440px,calc(100vw - 32px));background:var(--panel);border:var(--border);border-radius:16px;box-shadow:var(--shadow-lg,5px 5px 0 rgba(38,25,14,.2));padding:14px 16px}",
    "@media (max-width:720px){.sp-rf-prompt{bottom:96px}}",
    ".sp-rf-prompt b{display:block;font-size:.98rem;margin-bottom:4px}",
    ".sp-rf-prompt p{margin:0 0 10px;color:var(--ink-2);font-size:.88rem;line-height:1.45}",
    ".sp-rf-prompt .row{display:flex;gap:10px;flex-wrap:wrap;align-items:center}",
    ".sp-rf-prompt .no{background:none;border:0;padding:0;font:inherit;font-weight:700;color:var(--ink-2);text-decoration:underline;cursor:pointer;min-height:0}",
    ".sp-lib-filter{display:flex;gap:8px;align-items:center;margin:10px 0 4px}",
    ".sp-lib-filter input{flex:1 1 auto;min-width:0;padding:9px 13px;border:var(--border);border-radius:999px;background:var(--panel);color:var(--ink);font:inherit;font-size:.92rem}",
    ".sp-lib-filter input:focus-visible{outline:3px solid var(--accent);outline-offset:2px}",
    ".sp-lib-nomatch{color:var(--ink-2);font-weight:650;padding:8px 2px}"
  ].join("\n");
  var style=document.createElement("style");style.id="spB9Css";style.textContent=css;
  (document.head||document.body).appendChild(style);

  /* ---------- counts ---------- */
  function validCount(key){
    try{
      var a=JSON.parse(lsGet(key)||"[]");
      if(!Array.isArray(a))return 0;
      if(typeof toolById==="function")return a.filter(function(id){return !!toolById(id);}).length;
      return a.length;
    }catch(e){return 0;}
  }
  function recentCount(){return validCount("stackpile_recent_v1");}
  function favCount(){return validCount("stackpile_favorites_v1");}

  /* ---------- badges ---------- */
  function badge(parent,id){
    if(!parent)return null;
    var b=$(id);
    if(!b){b=document.createElement("span");b.className="sp-badge";b.id=id;b.setAttribute("aria-hidden","true");parent.appendChild(b);}
    return b;
  }
  var rfFileCount=null;
  function syncBadges(){
    var r=recentCount(),f=favCount();
    [["navRecent","spBadgeRecent",r],["navFav","spBadgeFav",f]].forEach(function(x){
      var b=badge($(x[0]),x[1]);if(!b)return;
      b.textContent=x[2]>99?"99+":String(x[2]);b.hidden=!x[2];
    });
    var tabs=document.querySelectorAll?document.querySelectorAll(".mtab[data-mob]"):[];
    Array.prototype.forEach.call(tabs,function(t){
      var kind=t.getAttribute("data-mob");
      if(kind!=="recent"&&kind!=="fav")return;
      var n=kind==="recent"?r:f;
      var b=badge(t,kind==="recent"?"spBadgeRecentM":"spBadgeFavM");if(!b)return;
      b.textContent=n>99?"99+":String(n);b.hidden=!n;
    });
    var yr=$("spRailRecentBadge"),yf=$("spRailFavBadge");
    if(yr){yr.textContent=r>99?"99+":String(r);yr.hidden=!r;}
    if(yf){yf.textContent=f>99?"99+":String(f);yf.hidden=!f;}
    var railRecent=$("spRailRecent");
    if(railRecent){
      var label="Recent"+(r?": "+r+" recent tool"+(r===1?"":"s"):"")+
        (rfFileCount?(", "+rfFileCount+" recent file"+(rfFileCount===1?"":"s")):"");
      railRecent.setAttribute("aria-label",label);
      railRecent.setAttribute("data-tip",label);
    }
    var railFav=$("spRailFav");
    if(railFav){
      var fl="Favorites"+(f?": "+f+" starred tool"+(f===1?"":"s"):"");
      railFav.setAttribute("aria-label",fl);railFav.setAttribute("data-tip",fl);
    }
  }
  function refreshFileCount(){
    var rf=window.StackpileRecentFiles;
    if(!rf||!rf.cfg||!rf.cfg().on){rfFileCount=null;syncBadges();return;}
    rf.list().then(function(a){rfFileCount=a?a.length:0;syncBadges();}).catch(function(){});
  }

  /* ---------- sidebar: Your tools + collapsible category groups ---------- */
  var GROUPS=[
    ["Files & documents",["PDF","Images","Office","Media","Files"]],
    ["Data & code",["Data & Formats","Data Engineering","SQL & Databases","Developer","AI Tools","Agent Skills"]],
    ["Work & money",["Business & Finance","Money","Productivity","Social & Marketing","Design"]],
    ["Life & learning",["Utilities","Security","Health","Students","Medical Coding","Computer Science","Electrical Engineering","Civil & Construction","VLSI Design","IT & Workplace"]]
  ];
  var GROUP_KEY="stackpile_rail_groups_v1";
  function collapsedGroups(){
    try{var o=JSON.parse(lsGet(GROUP_KEY)||"{}");return o&&typeof o==="object"?o:{};}catch(e){return {};}
  }
  function groupOf(cat){
    for(var i=0;i<GROUPS.length;i++)if(GROUPS[i][1].indexOf(cat)>=0)return GROUPS[i][0];
    return "More";
  }
  function buildRail(){
    var scroll=document.querySelector?document.querySelector(".rail-scroll"):null;
    var cats=$("headCats");
    if(!scroll||!cats||!cats.children||!cats.children.length)return false;
    if($("spRailYour"))return true;
    /* Your tools: Recent / Favorites with count badges, above categories.
       Plain anchors to the real routes; the app's delegated nav handles
       plain clicks, modified clicks open the route in a new tab. */
    var your=document.createElement("div");
    your.className="rail-your";your.id="spRailYour";
    your.innerHTML=
      '<div class="rail-label">Your tools</div>'+
      '<a class="hnav" id="spRailRecent" href="/recent" style="text-decoration:none"><span class="cat-ico si c-productivity" aria-hidden="true" data-no-translate><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-clock" width="24" height="24"/></svg></span><span>Recent</span><span class="sp-badge" id="spRailRecentBadge" hidden></span></a>'+
      '<a class="hnav" id="spRailFav" href="/favorites" style="text-decoration:none"><span class="cat-ico si c-design" aria-hidden="true" data-no-translate><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-star" width="24" height="24"/></svg></span><span>Favorites</span><span class="sp-badge" id="spRailFavBadge" hidden></span></a>';
    scroll.insertBefore(your,scroll.firstChild);
    /* Group headers interleaved with the category links. Links keep
       their order; a header is inserted before each group's first link.
       Collapsing only hides links while the rail is expanded (CSS), so
       the narrow icon rail always shows every category. */
    var collapsed=collapsedGroups();
    var seen={},links=Array.prototype.slice.call(cats.children);
    links.forEach(function(a){
      var cat=a.getAttribute("data-nav-cat")||"";
      var g=groupOf(cat);
      a.setAttribute("data-rail-group",g);
      if(!seen[g]){
        seen[g]=1;
        var head=document.createElement("button");
        head.type="button";head.className="rail-group-head";
        head.setAttribute("data-rail-group-head",g);
        head.setAttribute("aria-expanded",collapsed[g]?"false":"true");
        head.innerHTML="<span>"+g+"</span><span class=\"rg-chev\" aria-hidden=\"true\">▾</span>";
        head.addEventListener("click",function(){
          var c=collapsedGroups();
          c[g]=!c[g];lsSet(GROUP_KEY,JSON.stringify(c));
          applyGroups();
        });
        cats.insertBefore(head,a);
      }
    });
    applyGroups();
    syncBadges();
    return true;
  }
  function applyGroups(){
    var cats=$("headCats");if(!cats)return;
    var collapsed=collapsedGroups();
    /* The active category's group is always shown expanded. */
    var activeGroup=null;
    Array.prototype.forEach.call(cats.querySelectorAll("[data-nav-cat]"),function(a){
      if(a.classList.contains("on"))activeGroup=a.getAttribute("data-rail-group");
    });
    Array.prototype.forEach.call(cats.querySelectorAll("[data-rail-group-head]"),function(h){
      var g=h.getAttribute("data-rail-group-head");
      h.setAttribute("aria-expanded",(collapsed[g]&&g!==activeGroup)?"false":"true");
    });
    Array.prototype.forEach.call(cats.querySelectorAll("[data-nav-cat]"),function(a){
      var g=a.getAttribute("data-rail-group");
      a.classList.toggle("rail-cat-hidden",!!collapsed[g]&&g!==activeGroup);
    });
  }

  /* ---------- share this tool (copy link, with current mode/state) ---------- */
  function shareUrl(){
    if(typeof activeTool==="undefined"||!activeTool)return location.href;
    var q=(typeof toolStateQuery==="function")?toolStateQuery():"";
    return location.origin+"/tool/"+activeTool.id+q;
  }
  function buildShare(){
    var fav=$("favBtn");
    if(!fav||!fav.parentNode)return;
    /* The shell now ships this button so its space exists from first
       paint (inserting it late wrapped the header row: ~0.08 CLS on
       every tool page). Adopt it and wire it once. */
    var b=$("spShareBtn"),fresh=!b;
    if(b&&b.getAttribute("data-wired"))return;
    if(fresh)b=document.createElement("button");
    b.setAttribute("data-wired","1");
    b.type="button";b.id="spShareBtn";b.className="sp-share-btn";
    b.setAttribute("aria-label","Copy a link to this tool, including its current mode and settings");
    b.title="Copy link to this tool (mode and settings included; your input is never included)";
    b.innerHTML="<span aria-hidden=\"true\">⧉</span><span>Copy link</span>";
    b.addEventListener("click",function(){
      captureToolState();
      copyText(shareUrl(),"Link copied — it opens this tool with the same mode and settings.");
    });
    if(fresh)fav.parentNode.insertBefore(b,fav);
  }

  /* ---------- URL tool-state: capture + apply ---------- */
  var SAFE_INPUT={number:1,range:1,color:1,date:1,time:1,month:1,week:1,checkbox:1,radio:1};
  function panelControls(){
    var panel=document.querySelector?document.querySelector("#workbench .panel"):null;
    if(!panel||!panel.querySelectorAll)return [];
    return Array.prototype.slice.call(
      panel.querySelectorAll("#toolExtras select,#toolExtras input,#fileOpts select,#fileOpts input"));
  }
  function isModeSelect(el){
    return el.tagName==="SELECT"&&/mode/i.test(el.id||"");
  }
  function captureToolState(){
    if(typeof activeTool==="undefined"||!activeTool)return {};
    var params={},modeTaken=false;
    panelControls().forEach(function(el){
      if(!el.id||!/^[A-Za-z][A-Za-z0-9_-]{0,60}$/.test(el.id))return;
      if(el.tagName==="SELECT"){
        var def=el.querySelector?el.querySelector("option[selected]"):null;
        var defVal=def?def.value:(el.options&&el.options[0]?el.options[0].value:"");
        if(el.value===defVal)return;
        if(isModeSelect(el)&&!modeTaken){params.mode=el.value;modeTaken=true;}
        else params["s."+el.id]=el.value;
      }else if(el.tagName==="INPUT"&&SAFE_INPUT[el.type]){
        if(el.type==="checkbox"){
          if(el.checked!==el.defaultChecked)params["s."+el.id]=el.checked?"1":"0";
        }else if(el.type==="radio"){
          if(el.checked&&!el.defaultChecked)params["s."+el.id]=el.value;
        }else if(el.value!==el.defaultValue&&el.value!==""){
          params["s."+el.id]=String(el.value).slice(0,200);
        }
      }
    });
    if(typeof spSetToolState==="function")spSetToolState(activeTool.id,params);
    return params;
  }
  function slugify(s){return String(s||"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");}
  function setControl(el,value){
    if(!el)return false;
    if(el.tagName==="SELECT"){
      var ok=false;
      Array.prototype.forEach.call(el.options||[],function(o){
        if(o.value===value||slugify(o.textContent)===slugify(value)){el.value=o.value;ok=true;}
      });
      if(!ok)return false;
    }else if(el.tagName==="INPUT"&&SAFE_INPUT[el.type]){
      if(el.type==="checkbox")el.checked=(value==="1"||value==="true");
      else if(el.type==="radio"){if(el.value!==value)return false;el.checked=true;}
      else el.value=value;
    }else return false;
    el.dispatchEvent(new Event("input",{bubbles:true}));
    el.dispatchEvent(new Event("change",{bubbles:true}));
    return true;
  }
  function applyToolState(toolId,params){
    if(!params)return;
    var tries=0;
    (function attempt(){
      tries++;
      var ready=typeof activeTool!=="undefined"&&activeTool&&activeTool.id===toolId&&
        document.body.classList.contains("focus");
      if(!ready){if(tries<20)setTimeout(attempt,150);return;}
      /* Mode first: it often rebuilds the other controls. */
      if(params.mode){
        var done=false;
        panelControls().forEach(function(el){
          if(!done&&isModeSelect(el))done=setControl(el,params.mode);
        });
        if(!done&&document.querySelectorAll){
          var btns=document.querySelectorAll(
            "#workbench .panel [data-mode],#workbench .panel [data-pdf-mode],#workbench .panel [data-split-mode]");
          Array.prototype.forEach.call(btns,function(b){
            var v=b.getAttribute("data-mode")||b.getAttribute("data-pdf-mode")||b.getAttribute("data-split-mode");
            if(!done&&(v===params.mode||slugify(b.textContent)===slugify(params.mode))){b.click();done=true;}
          });
        }
      }
      /* Only this tool's own controls (the set capture reads). A
         document-wide $(id) let a shared link drive any control on the
         page, e.g. ?s.langSel=ar switched the interface language and
         ?s.setDefCat=... rewrote saved settings. */
      var own={};
      panelControls().forEach(function(el){if(el.id)own[el.id]=el;});
      Object.keys(params).forEach(function(k){
        if(k.indexOf("s.")!==0)return;
        var el=own[k.slice(2)];
        if(el)setControl(el,params[k]);
      });
      if(typeof spSetToolState==="function")spSetToolState(toolId,params);
    })();
  }
  window.spApplyToolState=applyToolState;
  window.spCaptureToolState=captureToolState;
  /* Self-apply on boot: the final route pass may have run before this
     file loaded, so read the state straight from the URL once. */
  (function bootApply(){
    var m=/^(?:\/[a-z]{2})?\/tool\/([a-z0-9-]+)$/.exec(location.pathname||"");
    if(!m||!location.search||typeof parseRouteQuery!=="function")return;
    var q=parseRouteQuery(location.search.replace(/^\?/,""));
    if(q.toolState&&Object.keys(q.toolState).length){
      if(typeof spSetToolState==="function")spSetToolState(m[1],q.toolState);
      applyToolState(m[1],q.toolState);
    }
  })();
  /* Keep the URL in step with trusted user changes (query-only
     replaceState via syncRoute; never a new history entry). */
  var captureTimer=0;
  document.addEventListener("change",function(e){
    if(!e.isTrusted)return;
    var t=e.target;
    if(!t||!t.closest||!t.closest("#toolExtras,#fileOpts"))return;
    if(!document.body.classList.contains("focus"))return;
    clearTimeout(captureTimer);
    captureTimer=setTimeout(function(){
      captureToolState();
      if(typeof syncRoute==="function")syncRoute();
    },350);
  },true);

  /* ---------- recent-files discoverability ---------- */
  function rfCfg(){
    try{return JSON.parse(lsGet("stackpile_recent_files_v1")||"{}");}catch(e){return {};}
  }
  var rfPromptShown=false;
  function maybeRfPrompt(file,target){
    if(rfPromptShown)return;
    var c=rfCfg();
    if(c.on||c.dismissed)return;
    try{if(sessionStorage.getItem("sp_rf_prompt_v1"))return;}catch(e){}
    rfPromptShown=true;
    try{sessionStorage.setItem("sp_rf_prompt_v1","1");}catch(e){}
    var d=document.createElement("aside");
    d.className="sp-rf-prompt";d.setAttribute("aria-label","Remember recent files");
    d.innerHTML="<b>Find this file again later?</b>"+
      "<p>Turn on Recent files and Stackpile remembers the name, size and a small thumbnail of files you open — in this browser only, nothing uploaded. You can also keep a copy for one-tap reopening.</p>"+
      '<div class="row"><button type="button" class="act" data-sp-rf-on>Turn on</button>'+
      '<a class="act2" href="/recent" data-sp-rf-open style="text-decoration:none">Open Recent</a>'+
      '<button type="button" class="no" data-sp-rf-no>No thanks</button></div>';
    document.body.appendChild(d);
    function close(){if(d.parentNode)d.parentNode.removeChild(d);}
    d.querySelector("[data-sp-rf-on]").addEventListener("click",function(){
      var cfg=rfCfg();cfg.on=true;cfg.dismissed=true;
      lsSet("stackpile_recent_files_v1",JSON.stringify(cfg));
      if(window.StackpileRecentFiles){
        if(file)window.StackpileRecentFiles.note(file,target);
        window.StackpileRecentFiles.refresh();
      }
      refreshFileCount();close();
      toast("Recent files on — find them under Recent, on this device only.");
    });
    d.querySelector("[data-sp-rf-no]").addEventListener("click",function(){
      var cfg=rfCfg();cfg.dismissed=true;
      lsSet("stackpile_recent_files_v1",JSON.stringify(cfg));
      close();
    });
    d.querySelector("[data-sp-rf-open]").addEventListener("click",function(){setTimeout(close,0);});
    setTimeout(function(){if(d.parentNode)close();},30000);
  }
  document.addEventListener("change",function(e){
    var t=e.target;
    if(t&&t.type==="file"&&t.files&&t.files.length)maybeRfPrompt(t.files[0],t);
  },true);
  document.addEventListener("drop",function(e){
    var fl=e.dataTransfer&&e.dataTransfer.files;
    if(fl&&fl.length)maybeRfPrompt(fl[0],e.target);
  },true);

  /* Name filter for the Recent view (recent tools + recent files). */
  function buildLibFilter(){
    var block=$("libRecentBlock");
    if(!block||$("spLibFilter"))return;
    var wrap=document.createElement("div");
    wrap.className="sp-lib-filter";wrap.id="spLibFilterWrap";
    wrap.innerHTML='<input type="search" id="spLibFilter" placeholder="Filter recent tools and files by name…" aria-label="Filter recent tools and files by name">';
    var head=$("libRecentHead");
    if(head&&head.nextSibling)block.insertBefore(wrap,head.nextSibling);
    else block.insertBefore(wrap,block.firstChild);
    var input=wrap.querySelector("input");
    input.addEventListener("input",function(){applyLibFilter(input.value);});
  }
  function applyLibFilter(q){
    q=String(q||"").trim().toLowerCase();
    var shown=0,total=0;
    ["libRecent","libRecentFiles"].forEach(function(id){
      var host=$(id);if(!host||!host.querySelectorAll)return;
      Array.prototype.forEach.call(
        host.querySelectorAll("[data-lib-tool],.rf-card"),function(row){
          total++;
          var hit=!q||row.textContent.toLowerCase().indexOf(q)>=0;
          row.style.display=hit?"":"none";
          if(hit)shown++;
        });
    });
    var note=$("spLibNoMatch");
    if(q&&total&&!shown){
      if(!note){
        note=document.createElement("p");note.id="spLibNoMatch";note.className="sp-lib-nomatch";
        var block=$("libRecentBlock");if(block)block.appendChild(note);
      }
      note.textContent="Nothing recent matches “"+q+"”.";
      note.hidden=false;
    }else if(note)note.hidden=true;
  }

  /* ---------- wiring / refresh ---------- */
  function refresh(){
    buildRail();buildShare();buildLibFilter();syncBadges();applyGroups();
    var input=$("spLibFilter");
    if(input&&input.value)applyLibFilter(input.value);
  }
  refresh();
  refreshFileCount();
  if(window.MutationObserver){
    var queued=false;
    new MutationObserver(function(){
      if(queued)return;queued=true;
      setTimeout(function(){queued=false;refresh();},60);
    }).observe(document.body,{attributes:true,attributeFilter:["class"]});
    var hc=$("headCats");
    if(hc)new MutationObserver(function(){setTimeout(refresh,60);})
      .observe(hc,{childList:true});
    var lr=$("libRecent");
    if(lr)new MutationObserver(function(){
      var input=$("spLibFilter");
      if(input&&input.value)applyLibFilter(input.value);
      syncBadges();
    }).observe(lr,{childList:true});
  }
  document.addEventListener("click",function(){setTimeout(function(){syncBadges();refreshFileCount();},120);});
  window.addEventListener("storage",function(){syncBadges();refreshFileCount();});
  window.addEventListener("focus",function(){syncBadges();});
  window.StackpileShellB9={syncBadges:syncBadges,applyGroups:applyGroups,
    captureToolState:captureToolState,applyToolState:applyToolState,shareUrl:shareUrl};
})();

/* Settings > AI keys status: provider names only, never key values.
   The central store lives in assets/js/ai-byok.js; this only checks which
   provider ids are present so Settings shows reuse state at a glance. */
(function () {
  "use strict";
  var LABELS = { gemini: "Gemini", openrouter: "OpenRouter", groq: "Groq",
    anthropic: "Anthropic", openai: "OpenAI", mistral: "Mistral",
    deepseek: "DeepSeek", ollama: "Ollama" };
  function idsIn(store, name) {
    try {
      var raw = store && store.getItem(name);
      var obj = raw ? JSON.parse(raw) : {};
      return Object.keys(obj).filter(function (k) { return !!obj[k]; });
    } catch (e) { return []; }
  }
  function refresh() {
    var sub = document.getElementById("setAiKeysSub");
    if (!sub) return;
    var session = idsIn(window.sessionStorage, "stackpile_ai_keys_session_v1");
    var device = idsIn(window.localStorage, "stackpile_ai_keys_v1")
      .filter(function (id) { return session.indexOf(id) === -1; });
    var parts = [];
    if (device.length) parts.push("remembered on this device: " +
      device.map(function (id) { return LABELS[id] || id; }).join(", "));
    if (session.length) parts.push("this session only: " +
      session.map(function (id) { return LABELS[id] || id; }).join(", "));
    var base = sub.getAttribute("data-base") || sub.textContent;
    sub.setAttribute("data-base", base);
    sub.textContent = base + (parts.length
      ? " Saved now — " + parts.join("; ") + "."
      : " No key saved yet.");
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", refresh);
  } else refresh();
  window.addEventListener("stackpile:ai-keys-changed", refresh);
  document.addEventListener("click", function () { setTimeout(refresh, 0); }, true);
})();
