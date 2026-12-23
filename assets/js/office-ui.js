"use strict";
/* Office studios: shared UI plumbing (styles, file helpers, tool registration).
   Loaded after office-core.js and office-slides.js. The studios themselves live in
   office-sheet.js, office-doc.js, office-slides-ui.js and office-convert.js. */
(function(root){
var OFFICE=root.OFFICE=root.OFFICE||{};
if(typeof TOOLS==="undefined"||typeof document==="undefined")return;
var UI=OFFICE.ui={};

UI.$=function(id){return document.getElementById(id);};
UI.esc=OFFICE.esc;
UI.toast=function(m){if(typeof toast==="function")toast(m);};
UI.download=function(blob,name){
  if(typeof dlBlob==="function"){dlBlob(blob,name);return;}
  var a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();
  setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},2000);
};
UI.baseName=function(n){return String(n||"document").replace(/\.[^.]+$/,"").replace(/[^\w\- ]+/g,"_").trim()||"document";};
UI.readBuffer=function(file){return file.arrayBuffer?file.arrayBuffer():new Promise(function(res,rej){var r=new FileReader();r.onload=function(){res(r.result);};r.onerror=rej;r.readAsArrayBuffer(file);});};
UI.readText=function(file){return UI.readBuffer(file).then(function(b){var t=new TextDecoder("utf-8").decode(new Uint8Array(b));return t.charCodeAt(0)===0xFEFF?t.slice(1):t;});};
UI.fmtBytes=function(n){return n<1024?n+" B":n<1048576?(n/1024).toFixed(1)+" KB":(n/1048576).toFixed(1)+" MB";};
UI.ext=function(n){var m=/\.([A-Za-z0-9]+)$/.exec(n||"");return m?m[1].toLowerCase():"";};
UI.fileToDataUrl=function(file){return new Promise(function(res,rej){var r=new FileReader();r.onload=function(){res(r.result);};r.onerror=rej;r.readAsDataURL(file);});};

/* Wire a drop zone and a hidden file input to one handler(file[]). */
UI.dropzone=function(zone,input,handler){
  if(input)input.addEventListener("change",function(){var fl=Array.prototype.slice.call(input.files||[]);input.value="";if(fl.length)handler(fl);});
  if(zone){
    ["dragenter","dragover"].forEach(function(ev){zone.addEventListener(ev,function(e){e.preventDefault();zone.classList.add("of-drag");});});
    ["dragleave","drop"].forEach(function(ev){zone.addEventListener(ev,function(e){e.preventDefault();zone.classList.remove("of-drag");});});
    zone.addEventListener("drop",function(e){var fl=Array.prototype.slice.call((e.dataTransfer&&e.dataTransfer.files)||[]);if(fl.length)handler(fl);});
  }
};

UI.css=function(){
  if(document.getElementById("office-css"))return;
  var css=[
    ".of-root{color:var(--ink);display:flex;flex-direction:column;gap:10px;font-family:'Nunito',Inter,sans-serif}",
    ".of-bar{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:8px;border:var(--border);border-radius:12px;background:var(--panel,#fff);box-shadow:3px 3px 0 var(--ink,#26190e)}",
    "[class*=\"of-\"][hidden],[class*=\"dc-\"][hidden],[class*=\"sl-\"][hidden],[class*=\"sh-\"][hidden]{display:none!important}",
    ".of-bar .sep{width:1px;align-self:stretch;background:rgba(0,0,0,.18);margin:0 2px}",
    ".of-btn{font:inherit;font-size:.82rem;font-weight:800;padding:6px 10px;border:2px solid var(--ink,#26190e);border-radius:9px;background:#fff;color:var(--ink,#26190e);cursor:pointer;line-height:1.1}",
    ".of-btn:hover{background:#fde68a}.of-btn:focus-visible{outline:3px solid #0d9488;outline-offset:1px}",
    ".of-btn.pri{background:var(--pink,#ffd1e0)}.of-btn.on{background:#fde68a;box-shadow:inset 0 0 0 2px var(--ink,#26190e)}",
    ".of-btn[disabled]{opacity:.45;cursor:not-allowed}",
    "html[data-theme=dark] .of-btn{background:var(--panel);color:var(--ink)}html[data-theme=dark] .of-btn:hover{background:#3b3320}",
    ".of-sel,.of-in{font:inherit;font-size:.82rem;font-weight:700;padding:5px 8px;border:2px solid var(--ink,#26190e);border-radius:9px;background:#fff;color:var(--ink,#26190e)}",
    "html[data-theme=dark] .of-sel,html[data-theme=dark] .of-in{background:var(--panel);color:var(--ink)}",
    ".of-note{font-size:.8rem;color:var(--ink-2,#6b5b48);line-height:1.45}",
    ".of-drop{border:3px dashed var(--ink,#26190e);border-radius:14px;padding:18px;text-align:center;background:rgba(255,255,255,.55)}",
    ".of-drop.of-drag{background:#fef3c7}.of-drop b{display:block;font-size:1.05rem;margin-bottom:4px}",
    ".of-status{font-size:.8rem;font-weight:700;color:var(--ink-2,#6b5b48);display:flex;flex-wrap:wrap;gap:12px;align-items:center}",
    ".of-msg{font-size:.85rem;font-weight:700;padding:6px 10px;border-radius:9px;background:#ecfccb;border:2px solid #4d7c0f}.of-msg.err{background:#fee2e2;border-color:#b3261e}",
    ".of-menu{position:relative;display:inline-block}.of-menu>div{position:absolute;z-index:30;top:100%;left:0;margin-top:4px;min-width:min(170px,calc(100vw - 32px));max-width:calc(100vw - 32px);background:#fff;border:2px solid var(--ink,#26190e);border-radius:10px;box-shadow:3px 3px 0 var(--ink,#26190e);padding:4px;display:none}",
    ".of-menu.open>div{display:block}.of-menu>div button{display:block;width:100%;text-align:left;font:inherit;font-size:.82rem;font-weight:700;background:none;border:0;padding:6px 8px;border-radius:6px;cursor:pointer;color:var(--ink,#26190e)}.of-menu>div button:hover{background:#fde68a}",
    "html[data-theme=dark] .of-menu>div{background:var(--panel)}",
    /* sheet */
    ".sh-wrap{position:relative;border:var(--border);border-radius:12px;overflow:auto;height:min(62vh,560px);background:#fff;outline:none;box-shadow:3px 3px 0 var(--ink,#26190e)}",
    ".sh-wrap:focus-visible{outline:3px solid #0d9488}",
    ".sh-head{position:sticky;top:0;z-index:6;height:26px;background:#f3ead8}.sh-body{position:relative}",
    ".sh-corner,.sh-rh{position:sticky;left:0;z-index:5;width:46px;background:#f3ead8;border-right:2px solid #cdbf9f;border-bottom:1px solid #d9ccb0;font-size:.72rem;font-weight:800;color:#6b5b48;text-align:center;box-sizing:border-box;cursor:pointer;user-select:none}",
    ".sh-corner{position:absolute;top:0;left:0;z-index:7;height:26px;line-height:26px}.sh-rh{position:sticky;display:block;float:left}",
    ".sh-ch{position:absolute;top:0;height:26px;line-height:26px;text-align:center;font-size:.72rem;font-weight:800;color:#6b5b48;border-right:1px solid #d9ccb0;border-bottom:2px solid #cdbf9f;box-sizing:border-box;cursor:pointer;user-select:none;background:#f3ead8}",
    ".sh-ch.sel,.sh-rh.sel{background:#fde68a;color:#26190e}",
    ".sh-row{position:absolute;left:0;height:24px}",
    ".sh-c{position:absolute;top:0;height:24px;line-height:23px;padding:0 6px;border-right:1px solid #ece4d2;border-bottom:1px solid #ece4d2;box-sizing:border-box;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:.84rem;color:#26190e;cursor:cell;user-select:none}",
    ".sh-c.n{text-align:right}.sh-c.e{color:#b3261e;font-weight:700}.sh-c.f{color:#1d4ed8}.sh-c.in{background:#fff3c4}.sh-c.act{outline:2px solid #0d9488;outline-offset:-2px;background:#e6fffa;z-index:2}",
    ".sh-edit{position:absolute;z-index:9;height:26px;box-sizing:border-box;font:inherit;font-size:.84rem;padding:0 5px;border:2px solid #0d9488;background:#fff;color:#26190e;outline:none}",
    ".sh-fx{display:flex;gap:6px;align-items:center}.sh-fx .of-in{flex:1;min-width:120px}.sh-name{width:74px;text-align:center}",
    ".sh-tabs{display:flex;gap:4px;flex-wrap:wrap;align-items:center}.sh-tab{font:inherit;font-size:.8rem;font-weight:800;padding:5px 12px;border:2px solid var(--ink,#26190e);border-bottom-width:4px;border-radius:9px 9px 3px 3px;background:#fff;cursor:pointer;color:var(--ink,#26190e)}.sh-tab.on{background:#fde68a}",
    "html[data-theme=dark] .sh-wrap,html[data-theme=dark] .sh-tab{background:#1f1a12;color:#f5ecdc}html[data-theme=dark] .sh-c{color:#f5ecdc;border-color:#3a3226}html[data-theme=dark] .sh-c.act{background:#133d3a}html[data-theme=dark] .sh-edit{background:#1f1a12;color:#f5ecdc}",
    /* doc */
    "@media(max-width:720px){.dc-toolbar{position:static!important}.of-bar{gap:4px;padding:6px}.of-bar button,.of-bar select,.of-bar label.act,.of-bar label.act2{min-height:34px!important;height:34px;padding:0 9px!important;font-size:.78rem!important;border-radius:9px}.of-bar input[type=color]{width:30px;height:30px}.of-bar .sep{display:none}}",
    ".dc-toolbar{position:sticky;top:0;z-index:20}.dc-stage{background:#e9e1cf;border:var(--border);border-radius:12px;padding:18px 8px;overflow:auto;max-height:min(70vh,720px)}",
    ".dc-paper{margin:0 auto;background:#fff;color:#111;width:794px;max-width:100%;min-height:1000px;padding:72px 72px;box-shadow:0 2px 14px rgba(0,0,0,.25);outline:none;font-family:Calibri,Carlito,'Segoe UI',Arial,sans-serif;font-size:11pt;line-height:1.5;box-sizing:border-box;transform-origin:top center}",
    ".dc-paper h1{font-size:2em;color:#1f3864;margin:.6em 0 .3em}.dc-paper h2{font-size:1.55em;color:#2f5496;margin:.6em 0 .3em}.dc-paper h3{font-size:1.25em;color:#2f5496;margin:.6em 0 .3em}.dc-paper h4,.dc-paper h5,.dc-paper h6{color:#2f5496;margin:.6em 0 .3em}",
    ".dc-paper table{border-collapse:collapse;width:100%;margin:.6em 0}.dc-paper td,.dc-paper th{border:1px solid #999;padding:4px 8px;min-width:30px;vertical-align:top}.dc-paper th{background:#f2f2f2}",
    ".dc-paper blockquote{border-left:4px solid #bbb;margin:.6em 0;padding:0 1em;color:#444}.dc-paper pre{background:#f2f2f2;padding:8px 10px;font-family:Consolas,monospace;font-size:.9em;overflow:auto}.dc-paper img{max-width:100%;height:auto}",
    ".dc-paper a{color:#0563c1}.dc-paper mark.find{background:#fde047}",
    ".dc-paper.dc-dark h1,.dc-paper.dc-dark h2,.dc-paper.dc-dark h3,.dc-paper.dc-dark h4,.dc-paper.dc-dark h5,.dc-paper.dc-dark h6{color:#f3ead9}.dc-paper.dc-dark a{color:#e0a458}.dc-paper.dc-dark blockquote{color:#c9bda6}.dc-paper.dc-dark pre{background:rgba(255,255,255,.08)}",
    "@media(max-width:700px){.dc-paper{padding:28px 18px;min-height:600px}}",
    /* slides */
    ".sl-main{display:grid;grid-template-columns:150px minmax(0,1fr) 220px;gap:10px;align-items:start}",
    "@media(max-width:900px){.sl-main{grid-template-columns:100px minmax(0,1fr)}.sl-insp{grid-column:1/-1}}",
    "@media(max-width:640px){.sl-main{grid-template-columns:minmax(0,1fr)}.sl-rail{flex-direction:row;max-height:none;overflow-x:auto;overflow-y:hidden;order:2;padding:4px 2px 8px}.sl-thumb{width:110px}.sl-main>div:nth-child(2){order:1}.sl-insp{order:3}}",
    ".sl-rail{display:flex;flex-direction:column;gap:8px;max-height:min(64vh,600px);overflow:auto;padding:4px}",
    ".sl-thumb{position:relative;border:2px solid var(--ink,#26190e);border-radius:8px;cursor:pointer;background:#fff;overflow:hidden;aspect-ratio:16/9;flex:none}.sl-thumb.on{box-shadow:0 0 0 3px #0d9488}.sl-thumb .nn{position:absolute;left:3px;top:2px;font-size:.65rem;font-weight:900;z-index:3;background:#fff;border-radius:4px;padding:0 4px;color:#26190e}",
    ".sl-canvaswrap{border:var(--border);border-radius:12px;background:#d8cfbb;padding:12px;display:flex;justify-content:center;box-shadow:3px 3px 0 var(--ink,#26190e)}",
    ".sl-canvas{position:relative;background:#fff;width:100%;max-width:880px;aspect-ratio:16/9;overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,.3);container-type:inline-size}",
    ".sl-it{position:absolute;box-sizing:border-box;cursor:move;white-space:pre-wrap;overflow:hidden;line-height:1.18;outline:1px dashed transparent}",
    ".sl-it:hover{outline-color:#0d9488}.sl-it.sel{outline:2px solid #0d9488}.sl-it.editing{cursor:text;outline:2px solid #e0457b;overflow:visible}",
    ".sl-it img{width:100%;height:100%;object-fit:fill;display:block;pointer-events:none}.sl-h{position:absolute;width:12px;height:12px;background:#fff;border:2px solid #0d9488;border-radius:3px;right:-7px;bottom:-7px;cursor:nwse-resize;z-index:4}",
    ".sl-insp{border:var(--border);border-radius:12px;padding:10px;background:var(--panel,#fff);display:flex;flex-direction:column;gap:8px;font-size:.82rem;box-shadow:3px 3px 0 var(--ink,#26190e)}.sl-insp label{display:flex;justify-content:space-between;align-items:center;gap:6px;font-weight:800}.sl-insp .of-in{width:84px}",
    ".sl-present{position:fixed;inset:0;z-index:100000;background:#000;display:flex;align-items:center;justify-content:center}.sl-present .sl-canvas{max-width:none;width:min(100vw,177.78vh);box-shadow:none}",
    ".sl-present .x{position:fixed;right:14px;top:10px;color:#fff;font:700 .85rem Nunito,sans-serif;background:rgba(0,0,0,.5);border:1px solid #fff5;border-radius:8px;padding:6px 10px;cursor:pointer}"
  ].join("\n");
  var st=document.createElement("style");st.id="office-css";st.textContent=css;document.head.appendChild(st);
};

/* simple dropdown menu helper: UI.menu(label, [[text, fn]...]) -> element */
UI.menu=function(label,items,cls){
  var w=document.createElement("span");w.className="of-menu";
  var b=document.createElement("button");b.type="button";b.className="of-btn "+(cls||"");b.textContent=label+" ▾";
  var d=document.createElement("div");
  items.forEach(function(it){var x=document.createElement("button");x.type="button";x.textContent=it[0];x.addEventListener("click",function(){w.classList.remove("open");it[1]();});d.appendChild(x);});
  w.appendChild(b);w.appendChild(d);
  b.addEventListener("click",function(e){e.stopPropagation();var o=w.classList.contains("open");document.querySelectorAll(".of-menu.open").forEach(function(m){m.classList.remove("open");});if(!o)w.classList.add("open");});
  return w;
};
document.addEventListener("click",function(){document.querySelectorAll(".of-menu.open").forEach(function(m){m.classList.remove("open");});});

/* ---- registry plumbing (same pattern as studios-pro.js) ---- */
var HANDLERS={};
UI.register=function(spec){
  /* spec: {id, name, desc, widget, mount(rootEl, tool), cat, sample} */
  var existing=typeof toolById==="function"?toolById(spec.id):null;
  if(existing&&!existing.__bundle)return; /* real duplicate: keep first */
  var extras='<div class="of-root" id="'+spec.widget+'Root" data-office="1"></div>';
  if(existing){ /* lazy stub from bundle-stubs.js: fill it in place so TOOLS order/identity hold */
    existing.cat=spec.cat||existing.cat;existing.name=spec.name||existing.name;
    if(spec.desc)existing.desc=spec.desc;
    existing.widget=spec.widget;existing.noInput=true;existing.sample="";
    existing.officePreset=spec.preset||existing.officePreset||null;
    Object.defineProperty(existing,"extras",{value:extras,writable:true,configurable:true,enumerable:true});
    delete existing.__bundle;
  }else{
    TOOLS.push({id:spec.id,cat:spec.cat||"Office",name:spec.name,desc:spec.desc,widget:spec.widget,noInput:true,sample:"",
      extras:extras,officePreset:spec.preset||null});
  }
  if(typeof SELF_CONTAINED_WIDGETS!=="undefined")SELF_CONTAINED_WIDGETS[spec.widget]=1;
  HANDLERS[spec.widget]=spec.mount;
};
if(typeof initWidget==="function"){
  var orig=initWidget;
  initWidget=function(){
    orig();
    try{
      if(typeof activeTool!=="undefined"&&activeTool&&activeTool.widget&&HANDLERS[activeTool.widget]){
        UI.css();var el=document.getElementById(activeTool.widget+"Root");if(el){el.innerHTML="";HANDLERS[activeTool.widget](el,activeTool);}
      }
    }catch(e){if(typeof console!=="undefined")console.error("office studio failed:",e);}
  };
}
UI.stop=function(fn){if(typeof WIDGET!=="undefined"&&WIDGET.stops)WIDGET.stops.push(fn);};

/* Category setup: Office goes first so the flagship editors lead the Home page. */
(function(){
  if(typeof CATCOLORS!=="undefined"){CATCOLORS.Office="#c7d2fe";}
  if(typeof CATGLYPHS!=="undefined"){CATGLYPHS.Office="DOC";}
  if(typeof CATORDER!=="undefined"&&CATORDER.indexOf("Office")<0)CATORDER.unshift("Office");
  if(typeof SLUG2CAT!=="undefined")SLUG2CAT.office="Office";
})();
})(typeof window!=="undefined"?window:globalThis);
