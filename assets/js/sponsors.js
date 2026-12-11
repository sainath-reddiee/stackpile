/* Sponsor placements and Home page compaction helpers.
   Edit STACKPILE_SPONSORS below to run a placement: set active:true and fill in
   name, tagline and url (https only). Logo is optional: an https URL or a
   data:image URI, or leave it empty.

   Trust rules, enforced by the renderer and not configurable:
   - every placement carries a visible "Sponsored" badge
   - links open with rel="sponsored noopener" in a new tab
   - no click tracking, no third-party scripts, no network calls
   - nothing is shown for a slot unless active is true */
window.STACKPILE_SPONSORS={
  enabled:true,
  slots:[
    {id:"home-strip-1",placement:"home-strip",label:"Sponsored",name:"Your product here",tagline:"A slim strip right after Quick tools, seen by every Home visitor.",url:"https://example.com/",logo:"",active:false},
    {id:"home-tile-1",placement:"home-tile",label:"Sponsored",name:"Your product here",tagline:"A native tile in the Most used grid.",url:"https://example.com/",logo:"",active:false},
    {id:"tool-strip-1",placement:"tool-strip",label:"Sponsored",name:"Your product here",tagline:"A thin strip under the result area on every tool page.",url:"https://example.com/",logo:"",active:false}
  ]
};

(function(){
"use strict";
var HOUSE_KEY="stackpile_sp_house_dismissed_v1";

function $(id){return document.getElementById(id);}
function el(tag,cls,text){var n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;}
function reduced(){try{return !!(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches);}catch(e){return false;}}

/* ---------------- sponsor slots ---------------- */
function safeUrl(u){
  if(typeof u!=="string")return "";
  u=u.trim();
  return /^https:\/\/[^\s"'<>]+$/i.test(u)?u:"";
}
function safeLogo(u){
  if(typeof u!=="string")return "";
  u=u.trim();
  if(/^data:image\/(png|jpeg|gif|webp|svg\+xml);/i.test(u))return u;
  return safeUrl(u);
}
function activeSlot(placement){
  var c=window.STACKPILE_SPONSORS;
  if(!c||!c.enabled||!c.slots||!c.slots.length)return null;
  for(var i=0;i<c.slots.length;i++){
    var s=c.slots[i];
    if(s&&s.active===true&&s.placement===placement&&s.name&&safeUrl(s.url))return s;
  }
  return null;
}
function describe(s){
  return "Sponsored: "+s.name+(s.tagline?". "+s.tagline:"")+" (opens in a new tab)";
}
function tune(a,s){
  a.href=safeUrl(s.url);
  a.target="_blank";
  a.rel="sponsored noopener";
  a.setAttribute("aria-label",describe(s));
}
function badge(){return el("span","sp-badge","Sponsored");}

function buildStrip(s,thin){
  var box=el("div","sp-strip"+(thin?" sp-thin":""));
  box.appendChild(badge());
  var logo=safeLogo(s.logo);
  if(logo&&!thin){var img=el("img","sp-logo");img.src=logo;img.alt="";img.width=48;img.height=48;img.loading="lazy";img.decoding="async";box.appendChild(img);}
  var body=el("div","sp-body");
  var nm=el("a","sp-name",s.name);tune(nm,s);
  body.appendChild(nm);
  if(s.tagline)body.appendChild(el("span","sp-tag",s.tagline));
  box.appendChild(body);
  var cta=el("a","sp-cta","Visit ↗");tune(cta,s);
  box.appendChild(cta);
  return box;
}
function setSlot(host,node,label){
  while(host.firstChild)host.removeChild(host.firstChild);
  if(!node){host.hidden=true;host.removeAttribute("role");host.removeAttribute("aria-label");return;}
  host.appendChild(node);
  host.setAttribute("role","region");
  host.setAttribute("aria-label",label);
  host.hidden=false;
}
function houseDismissed(){try{return sessionStorage.getItem(HOUSE_KEY)==="1";}catch(e){return false;}}
function buildHouse(host){
  var box=el("div","sp-strip sp-house");
  box.setAttribute("data-sp-house","1");
  box.appendChild(el("span","sp-badge","Ad space"));
  var body=el("div","sp-body");
  body.appendChild(el("b","sp-name","Your product here"));
  body.appendChild(el("span","sp-tag","Reach data engineers, analysts and developers who use Stackpile every day."));
  box.appendChild(body);
  var cta=el("a","sp-cta","Advertise on Stackpile");
  cta.href="/page/sponsors";
  cta.setAttribute("data-nav-page","sponsors");
  box.appendChild(cta);
  var x=el("button","sp-x","×");
  x.type="button";
  x.setAttribute("aria-label","Dismiss this message for this session");
  x.addEventListener("click",function(){
    try{sessionStorage.setItem(HOUSE_KEY,"1");}catch(e){}
    setSlot(host,null);
    var h=$("heroSearchBtn");if(h)h.focus();
  });
  box.appendChild(x);
  return box;
}

function renderHomeStrip(){
  var host=$("spHomeStrip");if(!host)return;
  var s=activeSlot("home-strip");
  if(s){setSlot(host,buildStrip(s,false),"Sponsored placement");return;}
  if(houseDismissed()){setSlot(host,null);return;}
  setSlot(host,buildHouse(host),"Advertising on Stackpile");
}
function renderToolStrip(){
  var host=$("spToolStrip");if(!host)return;
  var s=activeSlot("tool-strip");
  setSlot(host,s?buildStrip(s,true):null,"Sponsored placement");
}
function renderTile(){
  var mu=$("mostUsed");if(!mu)return;
  var old=mu.querySelectorAll(".mu-sponsor");
  for(var i=0;i<old.length;i++)old[i].parentNode.removeChild(old[i]);
  var s=activeSlot("home-tile");
  var hasRows=!!mu.querySelector(".mu-row");
  if(!s||!hasRows){mu.classList.remove("has-sp");return;}
  var a=el("a","mu-sponsor");
  tune(a,s);
  a.appendChild(badge());
  a.appendChild(el("span","sp-t",s.name));
  mu.appendChild(a);
  mu.classList.add("has-sp");
}

/* ---------------- Most used: two rows, then Show more ---------------- */
function muCap(){
  var w=window.innerWidth||1280;
  return w>=1000?8:(w>=640?6:4);
}
function syncMore(){
  var mu=$("mostUsed"),row=$("muMoreRow"),btn=$("muMore");
  if(!mu||!row||!btn)return;
  var n=mu.querySelectorAll(".mu-row").length;
  var cap=muCap()-(mu.classList.contains("has-sp")?1:0);
  var open=mu.classList.contains("mu-open");
  row.hidden=n<=cap;
  btn.setAttribute("aria-expanded",open?"true":"false");
  var t=btn.querySelector(".mb-t");
  if(t)t.textContent=open?"Show fewer":("Show more ("+(n-cap)+")");
}
function wireMore(){
  var btn=$("muMore"),mu=$("mostUsed");
  if(!btn||!mu||btn.getAttribute("data-wired"))return;
  btn.setAttribute("data-wired","1");
  btn.addEventListener("click",function(){
    mu.classList.toggle("mu-open");
    syncMore();
  });
}

/* ---------------- category strip arrows ---------------- */
function syncDeck(){
  var deck=$("pileDeck"),strip=$("deckStrip"),p=$("deckPrev"),n=$("deckNext");
  if(!deck||!strip||!p||!n)return;
  strip.classList.toggle("is-filtering",deck.classList.contains("is-filtering"));
  var max=deck.scrollWidth-deck.clientWidth;
  p.disabled=deck.scrollLeft<=2;
  n.disabled=deck.scrollLeft>=max-2;
  if(max<=2){p.disabled=true;n.disabled=true;}
}
function scrollDeck(dir){
  var deck=$("pileDeck");if(!deck)return;
  var step=Math.max(240,Math.round(deck.clientWidth*0.8))*dir;
  if(deck.scrollBy)deck.scrollBy({left:step,behavior:reduced()?"auto":"smooth"});
  else deck.scrollLeft+=step;
  setTimeout(syncDeck,reduced()?0:350);
}
function wireDeck(){
  var deck=$("pileDeck"),p=$("deckPrev"),n=$("deckNext");
  if(!deck||!p||!n||deck.getAttribute("data-strip-wired"))return;
  deck.setAttribute("data-strip-wired","1");
  p.addEventListener("click",function(){scrollDeck(-1);});
  n.addEventListener("click",function(){scrollDeck(1);});
  deck.addEventListener("scroll",syncDeck,{passive:true});
}

/* ---------------- hero search button and "/" shortcut ---------------- */
function focusSearch(){
  var s=$("topSearch");
  if(!s)return false;
  try{s.focus({preventScroll:false});if(s.select)s.select();}catch(e){s.focus();}
  return true;
}
function wireSearch(){
  var b=$("heroSearchBtn");
  if(b&&!b.getAttribute("data-wired")){
    b.setAttribute("data-wired","1");
    b.addEventListener("click",function(){focusSearch();});
  }
  if(window.__spSlashWired)return;
  window.__spSlashWired=true;
  document.addEventListener("keydown",function(e){
    if(e.key!=="/"||e.ctrlKey||e.metaKey||e.altKey||e.defaultPrevented)return;
    var t=e.target,tag=t&&t.tagName;
    if(tag==="INPUT"||tag==="TEXTAREA"||tag==="SELECT"||(t&&t.isContentEditable))return;
    if(focusSearch())e.preventDefault();
  });
}

/* ---------------- public hooks ---------------- */
function afterMostUsed(){renderTile();syncMore();}
function afterDeck(){wireDeck();syncDeck();}
function renderAll(){
  renderHomeStrip();
  renderToolStrip();
  renderTile();
  wireMore();syncMore();
  wireDeck();syncDeck();
  wireSearch();
}
window.StackpileHome={afterMostUsed:afterMostUsed,afterDeck:afterDeck,render:renderAll,sync:function(){syncMore();syncDeck();}};

if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",renderAll);
else renderAll();
window.addEventListener("resize",function(){syncMore();syncDeck();});
})();
