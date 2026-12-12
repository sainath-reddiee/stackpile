/* Recent files: names, small thumbnails and (optionally) a copy of files you
   opened, kept in this browser only (IndexedDB). Off until the user turns it on.
   Shown on Home and in the Recent view; reopening a kept file sends it back to
   the tool it was used in. Nothing here is ever uploaded. */
(function(){
"use strict";
var LS="stackpile_recent_files_v1",DBN="stackpile-files",ST="recent",MAX=24,KEEP_MAX=25*1024*1024,THUMB=96;
var cache=[],noted=Object.create(null);

function cfg(){
  try{var c=JSON.parse(localStorage.getItem(LS)||"{}");return {on:!!c.on,keep:!!c.keep,dismissed:!!c.dismissed};}
  catch(e){return {on:false,keep:false,dismissed:false};}
}
function saveCfg(c){try{localStorage.setItem(LS,JSON.stringify(c));}catch(e){}}

var dbp=null;
function db(){
  if(dbp)return dbp;
  dbp=new Promise(function(res,rej){
    if(!window.indexedDB){rej(new Error("IndexedDB unavailable"));return;}
    var r=indexedDB.open(DBN,1);
    r.onupgradeneeded=function(){r.result.createObjectStore(ST,{keyPath:"key"});};
    r.onsuccess=function(){res(r.result);};
    r.onerror=function(){rej(r.error);};
  });
  dbp.catch(function(){dbp=null;});
  return dbp;
}
function tx(mode,fn){
  return db().then(function(d){
    return new Promise(function(res,rej){
      var t=d.transaction(ST,mode),req=fn(t.objectStore(ST));
      t.oncomplete=function(){res(req&&req.result);};
      t.onerror=function(){rej(t.error);};
      t.onabort=function(){rej(t.error);};
    });
  });
}
function list(){
  return tx("readonly",function(s){return s.getAll();}).then(function(a){
    a=(a||[]).sort(function(x,y){return y.ts-x.ts;});cache=a;return a;
  }).catch(function(){cache=[];return [];});
}

function kindOf(f){return typeof routeFileKind==="function"?routeFileKind(f):"other";}
function thumbOf(file){
  return new Promise(function(res){
    if(!/^image\//.test(file.type||"")||file.size>40*1024*1024||!window.URL||!document.createElement){res("");return;}
    var url=URL.createObjectURL(file),img=new Image(),done=false;
    function fin(v){if(done)return;done=true;try{URL.revokeObjectURL(url);}catch(e){}res(v);}
    img.onload=function(){
      try{
        var c=document.createElement("canvas");c.width=c.height=THUMB;
        var g=c.getContext("2d");if(!g){fin("");return;}
        var w=img.naturalWidth||img.width,h=img.naturalHeight||img.height;
        if(!w||!h){fin("");return;}
        var s=Math.max(THUMB/w,THUMB/h),dw=w*s,dh=h*s;
        g.fillStyle="#ffffff";g.fillRect(0,0,THUMB,THUMB);
        g.drawImage(img,(THUMB-dw)/2,(THUMB-dh)/2,dw,dh);
        fin(c.toDataURL("image/jpeg",0.7));
      }catch(e){fin("");}
    };
    img.onerror=function(){fin("");};
    setTimeout(function(){fin("");},4000);
    img.src=url;
  });
}
function toolFor(f,target){
  var home=(target&&target.closest&&target.closest("#dropCard,#ftypes"))||!document.body.classList.contains("focus");
  if(home&&window.HOME_ROUTES){var r=HOME_ROUTES[kindOf(f)];if(r)return r.tool;}
  return (window.activeTool&&activeTool.id)||"file-info";
}
function note(f,target){
  var c=cfg();if(!c.on||!f||!f.name)return;
  var key=f.name+"|"+f.size+"|"+(f.lastModified||0),now=Date.now();
  if(noted[key]&&now-noted[key]<2500)return;
  noted[key]=now;
  var tool=toolFor(f,target);
  thumbOf(f).then(function(th){
    var e={key:key,name:f.name,size:f.size,type:f.type||"",lm:f.lastModified||0,kind:kindOf(f),tool:tool,ts:Date.now(),thumb:th};
    if(c.keep&&f.size<=KEEP_MAX)e.blob=f;
    return tx("readwrite",function(s){return s.put(e);});
  }).then(trim).then(refresh).catch(function(){});
}
function trim(){
  return list().then(function(a){
    var extra=a.slice(MAX);
    if(!extra.length)return;
    return tx("readwrite",function(s){extra.forEach(function(e){s.delete(e.key);});return null;});
  });
}
function removeKey(key){return tx("readwrite",function(s){return s.delete(key);}).then(refresh);}
function clearAll(){return tx("readwrite",function(s){return s.clear();}).catch(function(){}).then(refresh);}

document.addEventListener("change",function(e){
  var t=e.target;if(!t||t.type!=="file"||!t.files)return;
  Array.prototype.slice.call(t.files,0,10).forEach(function(f){note(f,t);});
},true);
document.addEventListener("drop",function(e){
  var fl=e.dataTransfer&&e.dataTransfer.files;if(!fl||!fl.length)return;
  Array.prototype.slice.call(fl,0,10).forEach(function(f){note(f,e.target);});
},true);

/* ---------- UI ---------- */
function esc2(s){return typeof esc==="function"?esc(s):String(s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
function ago(ts){
  var s=Math.max(1,Math.round((Date.now()-ts)/1000));
  if(s<60)return "just now";
  if(s<3600)return Math.round(s/60)+" min ago";
  if(s<86400)return Math.round(s/3600)+" h ago";
  return Math.round(s/86400)+" d ago";
}
function ext(name){var m=/\.([a-z0-9]{1,5})$/i.exec(name||"");return m?m[1].toUpperCase():"FILE";}
function cardHtml(e,i){
  var tool=typeof toolById==="function"?toolById(e.tool):null;
  var th=e.thumb?'<img src="'+e.thumb+'" alt="" width="48" height="48">':'<span class="rf-ext">'+esc2(ext(e.name))+'</span>';
  var meta=(typeof fmtBytes==="function"?fmtBytes(e.size):e.size+" B")+" · "+ago(e.ts)+(tool?" · "+esc2(typeof tName==="function"?tName(tool):tool.name):"");
  var share=e.blob?'<button type="button" class="rf-x" data-rf-share="'+i+'" title="Send via P2P Share (browser to browser, no upload)" aria-label="Share '+esc2(e.name)+' via P2P">⇪</button>':"";
  return '<div class="rf-card"><button type="button" class="rf-open" data-rf-open="'+i+'" title="'+(e.blob?"Reopen in the tool":"Open the tool (pick the file again)")+'"><span class="rf-th">'+th+'</span><span class="rf-tx"><b>'+esc2(e.name)+'</b><small>'+meta+'</small></span></button>'+share+'<button type="button" class="rf-x" data-rf-del="'+i+'" aria-label="Remove '+esc2(e.name)+' from recent files">×</button></div>';
}
function sectionHtml(list2,idp){
  var c=cfg();
  if(!c.on){
    if(c.dismissed)return "";
    return '<div class="rf-opt"><div><b>Remember recent files?</b><span>Only the file name, size and a small thumbnail are stored, in this browser. Nothing is uploaded.</span></div><div class="rf-optb"><button type="button" class="act" data-rf-on>Turn on</button><button type="button" class="act2" data-rf-no>No thanks</button></div></div>';
  }
  if(!list2.length)return '<p class="rf-empty">Files you open will show up here. They stay on this device.'+'</p>';
  return '<div class="rf-grid">'+list2.map(cardHtml).join("")+'</div><div class="rf-foot"><span>Stored on this device only'+(c.keep?", with a copy for reopening":"")+'.</span><button type="button" class="act2" data-rf-clear>Clear recent files</button></div>';
}
function mount(id,before){
  var el=document.getElementById(id);
  if(el)return el;
  if(!before||!before.parentNode)return null;
  el=document.createElement("div");el.id=id;el.className="rf-wrap";
  before.parentNode.insertBefore(el,before);
  return el;
}
function refresh(){
  var c=cfg();
  return (c.on?list():Promise.resolve([])).then(function(a){
    cache=a;
    var showOpt=!c.on&&!c.dismissed;
    /* Home: its own heading above "Most used". */
    var mu=document.getElementById("mostUsed"),home=document.getElementById("rfHome");
    if(mu&&mu.previousElementSibling){
      if(!home){
        home=document.createElement("div");home.id="rfHome";home.className="rf-home";
        mu.previousElementSibling.parentNode.insertBefore(home,mu.previousElementSibling);
      }
      var show=false;/* Recent files live in Settings and the Recent view, not on Home */
      home.hidden=!show;
      home.innerHTML=show?'<div class="sec-head"><h2>Recent files</h2><span class="rule"></span><span class="all">On this device only</span></div>'+sectionHtml(a):"";
    }
    /* Recent view */
    var lr=document.getElementById("libRecent");
    if(lr){
      var lw=mount("libRecentFiles",lr);
      if(lw)lw.innerHTML='<h4 class="rf-h">Recent files</h4>'+sectionHtml(a)+'<h4 class="rf-h">Recent tools</h4>';
    }
    syncSettings();
  });
}
function reopen(e){
  if(!e)return;
  if(!e.blob){
    if(typeof toast==="function")toast("Pick “"+e.name+"” again. Only its name was kept.");
    if(typeof gotoTool==="function"&&e.tool)gotoTool(e.tool);
    return;
  }
  var f;try{f=new File([e.blob],e.name,{type:e.type,lastModified:e.lm});}catch(x){return;}
  var def=window.HOME_ROUTES&&HOME_ROUTES[kindOf(f)];
  if(typeof homeRouteFiles==="function"&&(!e.tool||(def&&def.tool===e.tool))){homeRouteFiles([f]);return;}
  if(typeof gotoTool==="function")gotoTool(e.tool);
  setTimeout(function(){
    var input=document.getElementById("imgFile")||document.getElementById("fileIn");
    if(!input)return;
    var dt=new DataTransfer();dt.items.add(f);
    try{input.files=dt.files;}catch(x){}
    input.dispatchEvent(new Event("change",{bubbles:true}));
  },120);
}
document.addEventListener("click",function(ev){
  var n=ev.target&&ev.target.closest?ev.target:null;if(!n)return;
  var o=n.closest("[data-rf-open]");
  if(o){reopen(cache[+o.getAttribute("data-rf-open")]);return;}
  var sh=n.closest("[data-rf-share]");
  if(sh){var se=cache[+sh.getAttribute("data-rf-share")];
    if(se&&se.blob){window.__spPendingShare={name:se.name,type:se.type,blob:se.blob};
      if(typeof gotoTool==="function")gotoTool("p2p-share");}
    return;}
  var d=n.closest("[data-rf-del]");
  if(d){var e=cache[+d.getAttribute("data-rf-del")];if(e)removeKey(e.key);return;}
  if(n.closest("[data-rf-clear]")){clearAll();return;}
  if(n.closest("[data-rf-on]")){var c=cfg();c.on=true;saveCfg(c);refresh();return;}
  if(n.closest("[data-rf-no]")){var c2=cfg();c2.dismissed=true;saveCfg(c2);refresh();return;}
});

/* ---------- Settings ---------- */
function ensureSettings(){
  if(document.getElementById("rfSettings"))return;
  var msg=document.getElementById("clearDataMsg");if(!msg||!msg.parentNode)return;
  var row=document.createElement("div");row.className="set-row";row.id="rfSettings";
  row.innerHTML='<div><b>Recent files</b><span>Remember the files you open, with a small thumbnail, so you can find them again. Stored in this browser only.</span>'
    +'<label class="check"><input type="checkbox" id="rfOn"> Remember recent files</label>'
    +'<label class="check"><input type="checkbox" id="rfKeep"> Keep a copy so I can reopen them (files up to 25 MB)</label></div>'
    +'<button type="button" class="act2" id="rfClearBtn">Clear recent files</button>';
  var anchor=document.getElementById("setClearData");
  var before=anchor&&anchor.closest(".set-row")||msg;
  before.parentNode.insertBefore(row,before);
  document.getElementById("rfOn").addEventListener("change",function(){var c=cfg();c.on=this.checked;if(c.on)c.dismissed=true;saveCfg(c);refresh();});
  document.getElementById("rfKeep").addEventListener("change",function(){var c=cfg();c.keep=this.checked;saveCfg(c);refresh();});
  document.getElementById("rfClearBtn").addEventListener("click",function(){clearAll();});
}
function syncSettings(){
  ensureSettings();
  var c=cfg(),a=document.getElementById("rfOn"),b=document.getElementById("rfKeep");
  if(a)a.checked=c.on;
  if(b){b.checked=c.keep;b.disabled=!c.on;}
}
var cdy=document.getElementById("setClearDataYes");
if(cdy)cdy.addEventListener("click",function(){clearAll();});

/* Keep the views in step with the app's own re-renders. */
if(typeof renderLibrary==="function"){
  var origRL=renderLibrary;
  renderLibrary=function(){var r=origRL.apply(this,arguments);try{refresh();}catch(e){}return r;};
}
window.StackpileRecentFiles={refresh:refresh,note:note,list:list,clear:clearAll,cfg:cfg};
refresh();
})();
