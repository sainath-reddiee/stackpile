/* Sponsor placements, sponsor booking page, owner panel, and Home page
   compaction helpers.

   There are four placements (home-strip, home-tile, tool-strip,
   guide-category) with eight exclusive positions in total: 3 Home featured,
   2 Home tiles, 2 Tool strips and 1 Guides and categories. Position ids look
   like "home-strip-2"; the old single-slot ids are accepted as position 1. Live sponsor state comes from GET /api/sponsors at
   runtime and is never baked into prerendered HTML. If that API is
   unavailable the static config below (all inactive by default) and the
   house card / email fallback remain, with no broken UI.

   Trust rules, enforced by the renderer and not configurable:
   - every paid placement carries a visible "Sponsored" badge
   - links are plain outbound links with ?ref=stackpile appended,
     rel="sponsored nofollow noopener", opening in a new tab
   - logos must be https URLs
   - no click tracking, no third-party scripts
   - a slot with no active sponsor shows a clearly labelled "Ad space"
     card ("Your product here" + Advertise link) so every placement is
     visible and bookable, as on other tool hubs. It never shows a
     sponsor that is not active. */
window.STACKPILE_SPONSORS={
  enabled:true,
  slots:[
    {id:"home-strip-1",placement:"home-strip",label:"Sponsored",name:"Your product here",tagline:"A slim strip right after Quick tools, seen by every Home visitor.",url:"https://example.com/",logo:"",active:false,price30:79,price90:199},
    {id:"home-tile-1",placement:"home-tile",label:"Sponsored",name:"Your product here",tagline:"A native tile in the Most used grid.",url:"https://example.com/",logo:"",active:false,price30:49,price90:119},
    {id:"tool-strip-1",placement:"tool-strip",label:"Sponsored",name:"Your product here",tagline:"A thin strip under the result area on every tool page.",url:"https://example.com/",logo:"",active:false,price30:99,price90:249},
    {id:"guide-category-1",placement:"guide-category",label:"Sponsored",name:"Your product here",tagline:"A card alongside the guides and category listings.",url:"https://example.com/",logo:"",active:false,price30:59,price90:149}
  ]
};

(function(){
"use strict";
var HOUSE_KEY="stackpile_sp_house_dismissed_v1";
var ADMIN_TOKEN_KEY="stackpile_sp_admin_token";
var CONTACT_EMAIL="hello@stackpile.dev";

var GROUPS=[
  {id:"home-strip",title:"Home featured",n:3,where:"A card in the featured row under the Home hero, seen by every Home visitor.",price30:79,price90:199},
  {id:"home-tile",title:"Home tile",n:2,where:"A native tile in the Most used grid on the Home page.",price30:49,price90:119},
  {id:"tool-strip",title:"Tool strip",n:2,where:"A thin strip under the result area on every tool page.",price30:99,price90:249},
  {id:"guide-category",title:"Guides and categories",n:1,where:"A card alongside the blog guides and the category listings.",price30:59,price90:149}
];
var SLOT_DEFS=[];
GROUPS.forEach(function(g){
  for(var i=1;i<=g.n;i++)SLOT_DEFS.push({id:g.id+"-"+i,group:g.id,position:i,title:g.n>1?g.title+" "+i:g.title,where:g.where,price30:g.price30,price90:g.price90});
});
function groupDef(id){for(var i=0;i<GROUPS.length;i++)if(GROUPS[i].id===id)return GROUPS[i];return null;}
/* Canonical position id; the old single-slot ids mean position 1. */
function canonId(id){
  if(typeof id!=="string")return null;
  for(var i=0;i<SLOT_DEFS.length;i++)if(SLOT_DEFS[i].id===id)return id;
  return groupDef(id)?id+"-1":null;
}
function slotDef(id){var c=canonId(id);if(!c)return null;for(var i=0;i<SLOT_DEFS.length;i++)if(SLOT_DEFS[i].id===c)return SLOT_DEFS[i];return null;}

/* Live state from /api/sponsors. apiOk=false until a fetch succeeds;
   checkout stays disabled and the email fallback is shown until then. */
var state={apiOk:false,checkoutEnabled:false,serverDate:null,active:{},booked:[],prices:{}};
SLOT_DEFS.forEach(function(d){state.prices[d.id]={30:d.price30,90:d.price90};});
/* Static config prices may override the defaults above. */
(function(){
  var c=window.STACKPILE_SPONSORS;
  if(c&&c.slots)c.slots.forEach(function(s){
    var g=s&&groupDef(s.placement);
    if(g)SLOT_DEFS.forEach(function(d){
      if(d.group!==g.id)return;
      if(typeof s.price30==="number")state.prices[d.id][30]=s.price30;
      if(typeof s.price90==="number")state.prices[d.id][90]=s.price90;
    });
  });
})();

/* Booking return parameters (from the hosted checkout redirect). A return
   visit only ever means "pending owner approval" — never paid or live. */
var returnParams=null;
try{
  var qs=new URLSearchParams(window.location.search);
  if(qs.has("booking")||qs.has("bookingId")||qs.has("payment")||qs.has("status")){
    returnParams={booking:qs.get("booking")||qs.get("bookingId")||"",payment:qs.get("payment")||"",status:qs.get("status")||""};
  }
}catch(e){}

function $(id){return document.getElementById(id);}
function el(tag,cls,text){var n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;}
function reduced(){try{return !!(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches);}catch(e){return false;}}
function money(n){return "$"+(Math.round(Number(n)*100)/100).toString().replace(/\.0+$/,"");}
function todayStr(){
  if(state.serverDate&&/^\d{4}-\d{2}-\d{2}/.test(state.serverDate))return state.serverDate.slice(0,10);
  var d=new Date(),m=("0"+(d.getMonth()+1)).slice(-2),day=("0"+d.getDate()).slice(-2);
  return d.getFullYear()+"-"+m+"-"+day;
}
function prettyDate(s){
  if(!s||!/^\d{4}-\d{2}-\d{2}/.test(s))return s||"";
  var p=s.slice(0,10).split("-");
  var months=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  return parseInt(p[2],10)+" "+months[parseInt(p[1],10)-1]+" "+p[0];
}

/* ---------------- sponsor slots ---------------- */
function safeUrl(u){
  if(typeof u!=="string")return "";
  u=u.trim();
  return /^https:\/\/[^\s"'<>]+$/i.test(u)?u:"";
}
function safeLogo(u){return safeUrl(u);}
/* Append the referral parameter to a plain outbound link, preserving any
   existing query string and hash. */
function refUrl(u){
  var base=safeUrl(u);if(!base)return "";
  try{
    var url=new URL(base);
    url.searchParams.set("ref","stackpile");
    return url.toString();
  }catch(e){
    var hash="",h=base.indexOf("#");
    if(h>=0){hash=base.slice(h);base=base.slice(0,h);}
    return base+(base.indexOf("?")>=0?"&":"?")+"ref=stackpile"+hash;
  }
}
function normalize(raw,placement){
  if(!raw)return null;
  var s={
    placement:placement,
    name:String(raw.brand||raw.name||"").trim(),
    tagline:String(raw.description||raw.tagline||"").trim(),
    url:safeUrl(raw.url||""),
    logo:safeLogo(raw.logoUrl||raw.logo||""),
    startDate:raw.startDate||"",endDate:raw.endDate||""
  };
  return (s.name&&s.url)?s:null;
}
function staticSlot(placement){
  var c=window.STACKPILE_SPONSORS;
  if(!c||!c.enabled||!c.slots||!c.slots.length)return null;
  for(var i=0;i<c.slots.length;i++){
    var s=c.slots[i];
    if(s&&s.active===true&&s.placement===placement){
      var n=normalize(s,placement);
      if(n)return n;
    }
  }
  return null;
}
/* Positions of a placement in order: [{id,position,sponsor|null}]. The
   static config can only fill position 1. */
function positionsOf(group){
  var out=[];
  SLOT_DEFS.forEach(function(d){
    if(d.group!==group)return;
    var sp=state.active[d.id]||(d.position===1?staticSlot(group):null);
    out.push({id:d.id,position:d.position,sponsor:sp});
  });
  return out;
}
function sponsorsOf(group){return positionsOf(group).filter(function(p){return p.sponsor;}).map(function(p){return p.sponsor;});}
function currentSponsor(group){var l=sponsorsOf(group);return l.length?l[0]:null;}
function describe(s){
  return "Sponsored: "+s.name+(s.tagline?". "+s.tagline:"")+" (opens in a new tab)";
}
function tune(a,s){
  a.href=refUrl(s.url);
  a.target="_blank";
  a.rel="sponsored nofollow noopener";
  a.setAttribute("aria-label",describe(s));
}
function badge(){return el("span","sp-badge","Sponsored");}

function buildStrip(s,thin){
  var box=el("div","sp-strip"+(thin?" sp-thin":""));
  box.appendChild(badge());
  var logo=safeLogo(s.logo);
  if(logo){var img=el("img","sp-logo");img.src=logo;img.alt="";img.width=48;img.height=48;img.loading="lazy";img.decoding="async";box.appendChild(img);}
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
var OPEN_COPY={
  "home-strip":"Reach data engineers, analysts and developers who use Stackpile every day.",
  "home-tile":"A native tile in the Most used grid.",
  "tool-strip":"Seen under the result on every tool page.",
  "guide-category":"Shown beside the guides and category listings."
};
/* Open-slot card for a placement with no active sponsor. Only the Home
   strip can be dismissed (for the session); other slots stay visible. */
function buildHouse(host,placement,thin,dismissible,openCount){
  var box=el("div","sp-strip sp-house"+(thin?" sp-thin":""));
  box.setAttribute("data-sp-house","1");
  box.appendChild(el("span","sp-badge","Ad space"));
  var body=el("div","sp-body");
  body.appendChild(el("b","sp-name","Your product here"));
  var copy=OPEN_COPY[placement]||OPEN_COPY["home-strip"];
  body.appendChild(el("span","sp-tag",openCount>1?openCount+" positions open. "+copy:copy));
  box.appendChild(body);
  var cta=el("a","sp-cta","Advertise on Stackpile");
  cta.href="/page/sponsors";
  cta.setAttribute("data-nav-page","sponsors");
  box.appendChild(cta);
  if(dismissible){
    var x=el("button","sp-x","\u00d7");
    x.type="button";
    x.setAttribute("aria-label","Dismiss this message for this session");
    x.addEventListener("click",function(){
      try{sessionStorage.setItem(HOUSE_KEY,"1");}catch(e){}
      setSlot(host,null);
      var h=$("heroSearchBtn");if(h)h.focus();
    });
    box.appendChild(x);
  }
  return box;
}

/* Cards for a placement: every active sponsor, then one open-slot card when
   at least one position is still free (labelled with how many are open). */
function buildMulti(host,group,thin,dismissible){
  var ps=positionsOf(group),live=ps.filter(function(p){return p.sponsor;});
  var free=ps.length-live.length;
  var row=el("div","sp-multi"+(live.length+(free?1:0)>1?" sp-multi-n":""));
  live.forEach(function(p){row.appendChild(buildStrip(p.sponsor,thin));});
  if(free)row.appendChild(buildHouse(host,group,thin,dismissible&&!live.length,free));
  return {node:row,live:live.length,free:free};
}
function renderHomeStrip(){
  var host=$("spHomeStrip");if(!host)return;
  var m=buildMulti(host,"home-strip",false,true);
  if(m.live){setSlot(host,m.node,"Sponsored placement");return;}
  if(houseDismissed()){setSlot(host,null);return;}
  setSlot(host,m.node,"Advertising on Stackpile");
}
function renderToolStrip(){
  var host=$("spToolStrip");if(!host)return;
  var m=buildMulti(host,"tool-strip",true,false);
  setSlot(host,m.node,m.live?"Sponsored placement":"Advertising on Stackpile");
}
function tileNode(s,open,openCount){
  var a=el("a","mu-sponsor"+(open?" mu-open-slot":""));
  if(!open){
    tune(a,s);
    a.appendChild(badge());
  }else{
    a.href="/page/sponsors";
    a.setAttribute("data-nav-page","sponsors");
    a.setAttribute("aria-label","Ad space: your product here. Advertise on Stackpile");
    a.appendChild(el("span","sp-badge","Ad space"));
    s={name:"Your product here",tagline:(openCount>1?openCount+" tiles open. ":"")+OPEN_COPY["home-tile"],logo:""};
  }
  var logo=safeLogo(s.logo);
  if(logo){var img=el("img","sp-tile-logo");img.src=logo;img.alt="";img.width=28;img.height=28;img.loading="lazy";img.decoding="async";a.appendChild(img);}
  var body=el("span","sp-tile-body");
  body.appendChild(el("span","sp-t",s.name));
  if(s.tagline)body.appendChild(el("span","sp-tile-tag",s.tagline));
  a.appendChild(body);
  return a;
}
function renderTile(){
  var mu=$("mostUsed");if(!mu)return;
  var old=mu.querySelectorAll(".mu-sponsor");
  for(var i=0;i<old.length;i++)old[i].parentNode.removeChild(old[i]);
  var hasRows=!!mu.querySelector(".mu-row");
  if(!hasRows){mu.classList.remove("has-sp");return;}
  var ps=positionsOf("home-tile"),free=0;
  ps.forEach(function(p){if(p.sponsor)mu.appendChild(tileNode(p.sponsor,false));else free++;});
  if(free)mu.appendChild(tileNode(null,true,free));
  mu.classList.add("has-sp");
}

/* Guide/category slot: one host node, moved (never duplicated) into the
   blog list, category view or guide article, whichever is on screen. It is
   shows an open-slot card while no sponsor is active. */
var guideHost=null,guideSig="";
function ensureGuide(){
  var s=currentSponsor("guide-category");
  var openSlot=!s;
  var existing=document.querySelectorAll("#spGuideCat");
  for(var i=0;i<existing.length;i++){
    if(existing[i]!==guideHost&&existing[i].parentNode)existing[i].parentNode.removeChild(existing[i]);
  }
  var parent=null,before=null,cl=document.body.classList;
  if(cl.contains("blogv")){
    var bl=$("blogList");if(bl){parent=bl.parentNode;before=bl;}
  }else if(cl.contains("catv")){
    var cv=$("catView"),ed=$("catEditorial");
    if(cv){parent=cv;before=ed?ed.nextSibling:cv.firstChild;}
  }else if(cl.contains("pagev")){
    var pb=$("pageBody");
    var art=pb?pb.querySelector(".art-body"):null;
    if(art&&!$("spBookRoot")){parent=art;before=art.querySelector(".art-cta");}
  }
  if(!parent){
    if(guideHost&&guideHost.parentNode)guideHost.parentNode.removeChild(guideHost);
    return;
  }
  if(!guideHost){
    guideHost=el("div","sp-slot sp-slot-guide");
    guideHost.id="spGuideCat";
  }
  var sig=openSlot?"open":(s.name+"|"+s.tagline+"|"+s.url+"|"+s.logo);
  if(sig!==guideSig){
    guideSig=sig;
    if(openSlot)setSlot(guideHost,buildHouse(guideHost,"guide-category",false,false,1),"Advertising on Stackpile");
    else setSlot(guideHost,buildStrip(s,false),"Sponsored placement");
  }
  if(guideHost.parentNode!==parent||guideHost.nextSibling!==before){
    parent.insertBefore(guideHost,before||null);
  }
}

/* ---------------- sponsor API ---------------- */
function fetchJson(url,opts){
  opts=opts||{};
  var ctrl=null,timer=null;
  if(typeof AbortController!=="undefined"){
    ctrl=new AbortController();
    opts.signal=ctrl.signal;
    timer=setTimeout(function(){try{ctrl.abort();}catch(e){}},8000);
  }
  opts.headers=Object.assign({"Accept":"application/json"},opts.headers||{});
  return fetch(url,opts).then(function(res){
    if(timer)clearTimeout(timer);
    return res.text().then(function(text){
      var data=null;
      try{data=text?JSON.parse(text):null;}catch(e){}
      return {status:res.status,ok:res.ok,data:data};
    });
  },function(err){
    if(timer)clearTimeout(timer);
    throw err;
  });
}
function applyApiPrices(slots){
  if(!slots)return;
  var list=Array.isArray(slots)?slots:Object.keys(slots).map(function(k){
    var v=slots[k]||{};v.slotId=v.slotId||v.id||k;return v;
  });
  list.forEach(function(raw){
    if(!raw)return;
    var id=canonId(raw.slotId||raw.id);
    if(!id||!state.prices[id])return;
    var p=raw.prices||raw.price||{};
    var p30=(typeof p==="object")?(p[30]||p["30"]||p.days30):null;
    var p90=(typeof p==="object")?(p[90]||p["90"]||p.days90):null;
    if(typeof raw.price30==="number")p30=raw.price30;
    if(typeof raw.price90==="number")p90=raw.price90;
    if(typeof p30==="number"&&p30>0)state.prices[id][30]=p30;
    if(typeof p90==="number"&&p90>0)state.prices[id][90]=p90;
  });
}
var apiLoading=false;
function loadApi(){
  if(apiLoading||typeof fetch==="undefined")return;
  if(window.location.protocol==="file:"){refreshBooking();return;}
  apiLoading=true;
  fetchJson("/api/sponsors").then(function(r){
    apiLoading=false;
    if(!r.ok||!r.data||r.data.ok===false)throw new Error("sponsors api unavailable");
    state.apiOk=true;
    state.checkoutEnabled=r.data.checkoutEnabled===true;
    state.serverDate=r.data.serverDate||null;
    applyApiPrices(r.data.slots);
    state.booked=(Array.isArray(r.data.booked)?r.data.booked:[]).filter(function(b){
      return b&&canonId(b.slotId)&&/^\d{4}-\d{2}-\d{2}/.test(b.startDate||"")&&/^\d{4}-\d{2}-\d{2}/.test(b.endDate||"");
    }).map(function(b){return {slotId:canonId(b.slotId),startDate:b.startDate.slice(0,10),endDate:b.endDate.slice(0,10)};});
    state.active={};
    (Array.isArray(r.data.active)?r.data.active:[]).forEach(function(raw){
      if(!raw)return;
      var id=canonId(raw.slotId||raw.placement);
      if(!id)return;
      var n=normalize(raw,slotDef(id).group);
      if(n)state.active[id]=n;
    });
    renderPlacements();
    refreshBooking();
    if(bk&&document.body.contains(bk.root))scheduleAvailability();
  }).catch(function(){
    apiLoading=false;
    state.apiOk=false;
    state.checkoutEnabled=false;
    /* Static config / house card / email fallback stay exactly as rendered. */
    renderPlacements();
    refreshBooking();
  });
}
function renderPlacements(){
  renderHomeStrip();
  renderToolStrip();
  renderTile();
  ensureGuide();
  syncMore();
}

/* ---------------- sponsors page: booking + owner panel ----------------
   app-part-13.js renders a static placeholder (#spBookRoot) with the
   placements and the email fallback; this code replaces its contents with the
   live booking UI whenever the sponsors page is on screen. */
var bk=null; /* mounted booking UI refs, rebuilt per page render */
function field(labelText,id,type,attrs,hint){
  var wrap=el("div","sp-field");
  var lab=el("label","sp-label",labelText);lab.htmlFor=id;
  wrap.appendChild(lab);
  var input=document.createElement(type==="textarea"?"textarea":"input");
  input.id=id;input.className="sp-input";
  if(type!=="textarea")input.type=type;
  if(attrs)Object.keys(attrs).forEach(function(k){input.setAttribute(k,attrs[k]);});
  wrap.appendChild(input);
  if(hint)wrap.appendChild(el("span","sp-hint",hint));
  var err=el("span","sp-field-err");err.id=id+"Err";err.hidden=true;
  wrap.appendChild(err);
  input.setAttribute("aria-describedby",err.id);
  return {wrap:wrap,input:input,err:err};
}
function setFieldErr(f,msg){
  if(!f)return;
  f.err.textContent=msg||"";
  f.err.hidden=!msg;
  if(msg)f.input.setAttribute("aria-invalid","true");
  else f.input.removeAttribute("aria-invalid");
}
function bkValues(){
  if(!bk)return {};
  var slot=bk.form.querySelector('input[name="spBkSlot"]:checked');
  var dur=bk.form.querySelector('input[name="spBkDur"]:checked');
  return {
    slotId:slot?slot.value:"home-strip-1",
    durationDays:dur?parseInt(dur.value,10):30,
    startDate:bk.f.start.input.value,
    brand:bk.f.brand.input.value.trim(),
    description:bk.f.description.input.value.trim(),
    url:bk.f.url.input.value.trim(),
    logoUrl:bk.f.logo.input.value.trim(),
    name:bk.f.name.input.value.trim(),
    email:bk.f.email.input.value.trim(),
    note:bk.f.note.input.value.trim(),
    companyWebsite:bk.honeypot.value
  };
}

/* ---------------- slot overview: taken / open + 90-day timeline ---------------- */
var TL_DAYS=90;
function dayNum(str){var p=String(str).slice(0,10).split("-");return Date.UTC(+p[0],+p[1]-1,+p[2])/86400000;}
function dayStr(n){var d=new Date(n*86400000),m=("0"+(d.getUTCMonth()+1)).slice(-2),dd=("0"+d.getUTCDate()).slice(-2);return d.getUTCFullYear()+"-"+m+"-"+dd;}
function slotRanges(id){
  var out=state.booked.filter(function(b){return b.slotId===id;}).map(function(b){return {s:dayNum(b.startDate),e:dayNum(b.endDate)};});
  var a=state.active[id];
  if(a&&a.startDate&&a.endDate){
    var s0=dayNum(a.startDate),e0=dayNum(a.endDate);
    if(!out.some(function(r){return r.s<=s0&&r.e>=e0;}))out.push({s:s0,e:e0});
  }
  out.sort(function(x,y){return x.s-y.s;});
  return out;
}
function slotInfo(id,t0){
  var rs=slotRanges(id),takenNow=false,freeFrom=t0,liveUntil=null;
  rs.forEach(function(r){
    if(r.s<=freeFrom&&r.e>=freeFrom){takenNow=true;liveUntil=Math.max(liveUntil||0,r.e);freeFrom=r.e+1;}
    else if(r.s<=freeFrom&&r.e<freeFrom){/* already past */}
  });
  /* walk adjacent ranges so freeFrom is the first genuinely free day */
  var moved=true;
  while(moved){moved=false;rs.forEach(function(r){if(r.s<=freeFrom&&r.e>=freeFrom){freeFrom=r.e+1;moved=true;}});}
  var next=null;rs.forEach(function(r){if(r.s>t0&&(next===null||r.s<next))next=r.s;});
  return {ranges:rs,takenNow:takenNow,liveUntil:liveUntil,freeFrom:freeFrom,nextBooking:next};
}
function buildOverview(){
  var box=el("section","sp-overview");
  box.setAttribute("aria-label","Slot availability");
  var head=el("div","sp-ov-head");
  head.appendChild(el("h2","sp-ov-title","Slots and availability"));
  var count=el("p","sp-ov-count");count.setAttribute("aria-live","polite");
  head.appendChild(count);
  box.appendChild(head);
  var rows={};
  var list=el("div","sp-ov-list");
  SLOT_DEFS.forEach(function(d){
    var row=el("div","sp-ov-row");
    var top=el("div","sp-ov-top");
    top.appendChild(el("b","sp-ov-name",d.title));
    var chip=el("span","sp-ov-chip");
    top.appendChild(chip);
    row.appendChild(top);
    var note=el("span","sp-ov-note");
    row.appendChild(note);
    var bar=el("div","sp-tl");
    bar.setAttribute("role","img");
    var today=el("span","sp-tl-today");bar.appendChild(today);
    row.appendChild(bar);
    list.appendChild(row);
    rows[d.id]={row:row,chip:chip,note:note,bar:bar};
  });
  box.appendChild(list);
  var scale=el("div","sp-tl-scale");
  var sl=[el("span",null,"Today"),el("span",null,"+30 days"),el("span",null,"+60 days"),el("span",null,"+90 days")];
  sl.forEach(function(n){scale.appendChild(n);});
  box.appendChild(scale);
  var legend=el("p","sp-ov-legend");
  legend.appendChild(el("span","sp-lg sp-lg-booked","Booked or live"));
  legend.appendChild(el("span","sp-lg sp-lg-free","Open"));
  box.appendChild(legend);
  var foot=el("p","sp-ov-foot");
  box.appendChild(foot);
  return {root:box,rows:rows,count:count,foot:foot};
}
function updateOverview(){
  if(!bk||!bk.ov)return;
  var t0=dayNum(todayStr()),taken=0,openNow=0;
  SLOT_DEFS.forEach(function(d){
    var r=bk.ov.rows[d.id],info=slotInfo(d.id,t0);
    if(state.apiOk){
      if(info.takenNow){taken++;}else{openNow++;}
      if(info.takenNow){
        r.chip.textContent="Taken";r.chip.className="sp-ov-chip is-taken";
        var run=state.active[d.id];
        r.note.textContent="Live until "+prettyDate(dayStr(info.liveUntil))+(info.freeFrom>info.liveUntil?" · next free "+prettyDate(dayStr(info.freeFrom)):"");
        if(run&&run.brand)r.note.textContent=r.note.textContent;
      }else{
        r.chip.textContent="Open";r.chip.className="sp-ov-chip is-open";
        r.note.textContent=info.nextBooking!==null?"Free now · next booking starts "+prettyDate(dayStr(info.nextBooking)):"Free now · no upcoming bookings";
      }
    }else{
      r.chip.textContent="Ask";r.chip.className="sp-ov-chip";
      r.note.textContent="Availability is confirmed by email.";
    }
    /* timeline */
    var bar=r.bar,kids=bar.querySelectorAll(".sp-tl-seg");
    for(var i=0;i<kids.length;i++)bar.removeChild(kids[i]);
    info.ranges.forEach(function(rg){
      var a=Math.max(rg.s,t0),b=Math.min(rg.e,t0+TL_DAYS-1);
      if(b<a)return;
      var seg=el("span","sp-tl-seg");
      seg.style.left=((a-t0)/TL_DAYS*100)+"%";
      seg.style.width=(((b-a)+1)/TL_DAYS*100)+"%";
      seg.title=prettyDate(dayStr(rg.s))+" to "+prettyDate(dayStr(rg.e));
      bar.appendChild(seg);
    });
    bar.setAttribute("aria-label",d.title+": "+(info.ranges.length?info.ranges.map(function(rg){return "booked "+prettyDate(dayStr(rg.s))+" to "+prettyDate(dayStr(rg.e));}).join("; "):"no bookings in the next 90 days"));
  });
  bk.ov.count.textContent=state.apiOk?(taken+" of "+SLOT_DEFS.length+" slots taken · "+openNow+" open now"):(SLOT_DEFS.length+" slots · availability by email");
  bk.ov.foot.textContent="Each slot is exclusive: one sponsor at a time, fixed 30 or 90 day terms, no renewal. Dates are UTC. Pending payment holds also block a slot until they expire.";
}

/* Placeholder prices stay in config but are only rendered publicly while
   checkout is enabled; on hold, pricing is by email enquiry. */
function pricesVisible(){return state.apiOk&&state.checkoutEnabled;}
function bkPrice(v){
  var p=state.prices[v.slotId];
  return p?p[v.durationDays]:0;
}
function updatePreview(){
  if(!bk)return;
  var v=bkValues();
  var box=bk.preview;
  while(box.firstChild)box.removeChild(box.firstChild);
  var strip=el("div","sp-strip sp-preview-strip");
  strip.appendChild(badge());
  var logo=safeLogo(v.logoUrl);
  if(logo){var img=el("img","sp-logo");img.src=logo;img.alt="";img.width=48;img.height=48;strip.appendChild(img);}
  var body=el("div","sp-body");
  body.appendChild(el("b","sp-name",v.brand||"Your brand"));
  body.appendChild(el("span","sp-tag",v.description||"One line about your product, shown next to the tools."));
  strip.appendChild(body);
  strip.appendChild(el("span","sp-cta","Visit ↗"));
  box.appendChild(strip);
  var def=slotDef(v.slotId);
  bk.summary.textContent=(def?def.title:v.slotId)+" · "+v.durationDays+" days · "+
    (pricesVisible()?money(bkPrice(v)):"pricing by email enquiry")+
    (v.startDate?" · from "+prettyDate(v.startDate):"");
  /* Email fallback always mirrors the form. */
  var lines=[
    "Hi Sainath,","",
    "I would like to sponsor Stackpile.",
    "Slot: "+(def?def.title:v.slotId)+" ("+v.slotId+")",
    "Term: "+v.durationDays+" days"+(v.startDate?", starting "+v.startDate:""),
    "Brand: "+(v.brand||""),
    "Description: "+(v.description||""),
    "Link: "+(v.url||""),
    "Logo: "+(v.logoUrl||""),
    "Name: "+(v.name||""),
    "Email: "+(v.email||""),
    v.note?("Note: "+v.note):""
  ].join("\n");
  bk.emailBtn.href="mailto:"+CONTACT_EMAIL+"?subject="+encodeURIComponent("Stackpile sponsorship — "+(def?def.title:v.slotId))+
    "&body="+encodeURIComponent(lines);
}
function refreshBooking(){
  if(!bk||!document.body.contains(bk.root))return;
  /* Slot cards: price + whether the slot is running right now. */
  SLOT_DEFS.forEach(function(d){
    var card=bk.slotCards[d.id];if(!card)return;
    card.price.textContent=pricesVisible()?money(state.prices[d.id][30])+" / 30 days · "+money(state.prices[d.id][90])+" / 90 days":"30 or 90 days · pricing by email enquiry";
    var run=state.active[d.id];
    if(run){
      card.status.textContent="Booked now"+(run.endDate?" until "+prettyDate(run.endDate):"")+" — you can still pick a later start date.";
      card.status.className="sp-slot-status is-booked";
    }else if(state.apiOk){
      card.status.textContent="Available to book.";
      card.status.className="sp-slot-status is-free";
    }else{
      card.status.textContent="Availability is confirmed by email.";
      card.status.className="sp-slot-status";
    }
  });
  var v=bkValues();
  bk.durLabels[30].textContent=pricesVisible()?"30 days — "+money(state.prices[v.slotId][30]):"30 days";
  bk.durLabels[90].textContent=pricesVisible()?"90 days — "+money(state.prices[v.slotId][90]):"90 days";
  var canCheckout=state.apiOk&&state.checkoutEnabled&&!bk.unavailable;
  bk.submit.disabled=!canCheckout||bk.busy;
  bk.submit.textContent=bk.busy?"Opening checkout…":(pricesVisible()?"Book this slot — "+money(bkPrice(v)):"Book this slot");
  if(!state.apiOk){
    bk.checkoutNote.textContent="Online checkout is not reachable right now. Email "+CONTACT_EMAIL+" instead — the button below pre-fills your booking details.";
  }else if(!state.checkoutEnabled){
    bk.checkoutNote.textContent="Online checkout is not switched on yet. Email "+CONTACT_EMAIL+" to book and confirm pricing — the button below pre-fills your booking details, and slots are confirmed first-come by reply.";
  }else if(bk.unavailable){
    bk.checkoutNote.textContent="That slot is not free for the dates picked. Choose a later start date, or email "+CONTACT_EMAIL+".";
  }else{
    bk.checkoutNote.textContent="Payment is taken on Dodo's hosted checkout. Your placement is then set up manually after owner approval — it does not go live automatically.";
  }
  if(bk.f.start.input&&!bk.f.start.input.min)bk.f.start.input.min=todayStr();
  updateOverview();
  updatePreview();
}
var availTimer=null;
function checkAvailability(manual){
  if(!bk)return;
  var v=bkValues();
  if(!state.apiOk||!v.startDate){
    if(manual)bk.avail.textContent=state.apiOk?"Pick a start date first.":"Availability check is offline — email "+CONTACT_EMAIL+" and I will confirm the dates.";
    return;
  }
  bk.avail.textContent="Checking availability…";
  var q="?slotId="+encodeURIComponent(v.slotId)+"&startDate="+encodeURIComponent(v.startDate)+
    "&durationDays="+encodeURIComponent(v.durationDays);
  fetchJson("/api/sponsors/availability"+q).then(function(r){
    if(!bk||!document.body.contains(bk.root))return;
    var d=r.data||{};
    if(!r.ok||d.ok===false){
      bk.unavailable=false;
      bk.avail.textContent="Could not check those dates just now — you can still continue, or email "+CONTACT_EMAIL+".";
      refreshBooking();return;
    }
    var price=(typeof d.priceUsd==="number")?d.priceUsd:(typeof d.price==="number")?d.price:(typeof d.amountUsd==="number")?d.amountUsd:null;
    if(price!=null&&state.prices[v.slotId])state.prices[v.slotId][v.durationDays]=price;
    if(d.available===false){
      bk.unavailable=true;
      bk.avail.textContent="Not available for those dates"+(d.reason?": "+d.reason:"")+". Try a later start date.";
    }else{
      bk.unavailable=false;
      bk.avail.textContent="Available: "+(slotDef(v.slotId)?slotDef(v.slotId).title:v.slotId)+", "+v.durationDays+
        " days from "+prettyDate(v.startDate)+(d.endDate?" to "+prettyDate(d.endDate):"")+
        (pricesVisible()?" — "+money(bkPrice(v)):" — pricing by email enquiry")+".";
    }
    refreshBooking();
  }).catch(function(){
    if(!bk||!document.body.contains(bk.root))return;
    bk.unavailable=false;
    bk.avail.textContent="Could not check those dates just now — you can still continue, or email "+CONTACT_EMAIL+".";
    refreshBooking();
  });
}
function scheduleAvailability(){
  if(availTimer)clearTimeout(availTimer);
  availTimer=setTimeout(function(){checkAvailability(false);},500);
}
function validateBooking(v){
  var errs=[];
  function need(f,ok,msg){setFieldErr(f,ok?"":msg);if(!ok)errs.push({f:f,msg:msg});}
  need(bk.f.brand,!!v.brand,"Add your brand name.");
  need(bk.f.description,!!v.description&&v.description.length<=140,"Add a one-line description (140 characters max).");
  need(bk.f.url,!!safeUrl(v.url),"Add an https:// link for the card.");
  need(bk.f.logo,!v.logoUrl||!!safeLogo(v.logoUrl),"Logo must be an https:// image URL, or leave it empty.");
  need(bk.f.start,!!v.startDate&&v.startDate>=todayStr(),"Pick a start date that is today or later.");
  need(bk.f.name,!!v.name,"Add your name so I know who is booking.");
  need(bk.f.email,/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email),"Add a valid email for the booking confirmation.");
  if(!bk.agree.checked)errs.push({f:null,msg:"Please tick the box confirming manual approval and the fixed term."});
  return errs;
}
function submitBooking(e){
  e.preventDefault();
  if(!bk||bk.busy)return;
  var v=bkValues();
  var errs=validateBooking(v);
  bk.formErr.hidden=errs.length===0;
  if(errs.length){
    bk.formErr.textContent=errs[0].msg;
    if(errs[0].f)errs[0].f.input.focus();
    return;
  }
  if(!state.apiOk||!state.checkoutEnabled){
    bk.formErr.hidden=false;
    bk.formErr.textContent="Online checkout is off right now — please use the email button below and I will confirm your slot by reply.";
    return;
  }
  bk.busy=true;refreshBooking();
  fetchJson("/api/sponsors/bookings",{
    method:"POST",
    headers:{"Content-Type":"application/json"},
    body:JSON.stringify(v)
  }).then(function(r){
    if(!bk)return;
    bk.busy=false;
    var d=r.data||{};
    if(r.status===503||d.error==="checkout_disabled"||d.code==="checkout_disabled"){
      state.checkoutEnabled=false;
      bk.formErr.hidden=false;
      bk.formErr.textContent="Online checkout has just been switched off — please use the email button below instead.";
      refreshBooking();return;
    }
    if(!r.ok||d.ok===false||!safeUrl(d.checkoutUrl||"")){
      bk.formErr.hidden=false;
      bk.formErr.textContent=(d.error&&typeof d.error==="string")?d.error:
        "The booking could not be started. Check the details, or email "+CONTACT_EMAIL+".";
      refreshBooking();return;
    }
    /* Hosted checkout only: redirect to the URL the API returned. */
    window.location.assign(d.checkoutUrl);
  }).catch(function(){
    if(!bk)return;
    bk.busy=false;
    bk.formErr.hidden=false;
    bk.formErr.textContent="The booking could not be started — the connection failed. Please use the email button below.";
    refreshBooking();
  });
}

function mountBooking(root){
  while(root.firstChild)root.removeChild(root.firstChild);
  bk={root:root,form:null,f:{},slotCards:{},durLabels:{},busy:false,unavailable:false};

  if(returnParams){
    var banner=el("div","sp-return");
    banner.setAttribute("role","status");
    banner.appendChild(el("b",null,"Thanks — your booking is pending owner approval."));
    banner.appendChild(el("span",null," Returning from checkout does not switch the placement on. I check every booking by hand, set the slot up manually, and email you once it is running — or refund you if it cannot run."));
    root.appendChild(banner);
  }

  bk.ov=buildOverview();
  root.appendChild(bk.ov.root);

  var form=el("form","sp-book-form");
  form.setAttribute("novalidate","");
  bk.form=form;

  var slotFs=el("fieldset","sp-fieldset");
  slotFs.appendChild(el("legend","sp-label","1 · Pick a slot"));
  var grid=el("div","sp-slotpick-grid");
  SLOT_DEFS.forEach(function(d,i){
    var lab=el("label","sp-slotpick");
    var radio=document.createElement("input");
    radio.type="radio";radio.name="spBkSlot";radio.value=d.id;
    if(i===0)radio.checked=true;
    lab.appendChild(radio);
    var txt=el("span","sp-slotpick-txt");
    txt.appendChild(el("b",null,d.title));
    txt.appendChild(el("span","sp-slotpick-where",d.where));
    var price=el("span","sp-slotpick-price");
    var status=el("span","sp-slot-status");
    txt.appendChild(price);txt.appendChild(status);
    lab.appendChild(txt);
    grid.appendChild(lab);
    bk.slotCards[d.id]={price:price,status:status};
  });
  slotFs.appendChild(grid);
  form.appendChild(slotFs);

  var durFs=el("fieldset","sp-fieldset");
  durFs.appendChild(el("legend","sp-label","2 · Term and start date"));
  var durRow=el("div","sp-dur-row");
  [30,90].forEach(function(days,i){
    var lab=el("label","sp-durpick");
    var radio=document.createElement("input");
    radio.type="radio";radio.name="spBkDur";radio.value=String(days);
    if(i===0)radio.checked=true;
    lab.appendChild(radio);
    var t=el("span",null,days+" days");
    lab.appendChild(t);
    durRow.appendChild(lab);
    bk.durLabels[days]=t;
  });
  durFs.appendChild(durRow);
  bk.f.start=field("Start date","spBkStart","date",{required:""},"Fixed term, no silent renewal — the slot simply ends when the term does.");
  bk.f.start.input.min=todayStr();
  bk.f.start.input.value=todayStr();
  durFs.appendChild(bk.f.start.wrap);
  var availRow=el("div","sp-avail-row");
  var availBtn=el("button","act2","Check availability");availBtn.type="button";
  availBtn.addEventListener("click",function(){checkAvailability(true);});
  availRow.appendChild(availBtn);
  bk.avail=el("span","sp-avail");bk.avail.setAttribute("aria-live","polite");
  availRow.appendChild(bk.avail);
  durFs.appendChild(availRow);
  form.appendChild(durFs);

  var cardFs=el("fieldset","sp-fieldset");
  cardFs.appendChild(el("legend","sp-label","3 · Your card"));
  bk.f.brand=field("Brand","spBkBrand","text",{required:"",maxlength:"60",autocomplete:"organization",placeholder:"Acme Data"});
  bk.f.description=field("Description","spBkDesc","text",{required:"",maxlength:"140",placeholder:"One line about your product"},"One line, shown next to your logo. 140 characters max.");
  bk.f.url=field("Link","spBkUrl","url",{required:"",placeholder:"https://your-product.example/",inputmode:"url"},"Plain outbound link; ?ref=stackpile is appended so you can see the visits.");
  bk.f.logo=field("Logo URL (optional)","spBkLogo","url",{placeholder:"https://your-product.example/logo.png",inputmode:"url"},"An https image URL. Leave empty and the card runs without a logo.");
  [bk.f.brand,bk.f.description,bk.f.url,bk.f.logo].forEach(function(f){cardFs.appendChild(f.wrap);});
  cardFs.appendChild(el("span","sp-label","Live preview"));
  bk.preview=el("div","sp-preview");
  cardFs.appendChild(bk.preview);
  bk.summary=el("p","sp-summary");bk.summary.setAttribute("aria-live","polite");
  cardFs.appendChild(bk.summary);
  form.appendChild(cardFs);

  var youFs=el("fieldset","sp-fieldset");
  youFs.appendChild(el("legend","sp-label","4 · Who is booking"));
  bk.f.name=field("Your name","spBkName","text",{required:"",autocomplete:"name"});
  bk.f.email=field("Email","spBkEmail","email",{required:"",autocomplete:"email",placeholder:"you@company.example"},"For the confirmation and setup emails only.");
  bk.f.note=field("Note (optional)","spBkNote","textarea",{rows:"3",maxlength:"500",placeholder:"Anything I should know before approving?"});
  [bk.f.name,bk.f.email,bk.f.note].forEach(function(f){youFs.appendChild(f.wrap);});
  form.appendChild(youFs);

  /* Honeypot: humans never see or fill this. */
  var hpWrap=el("div","sp-honeypot");
  hpWrap.setAttribute("aria-hidden","true");
  var hpLab=el("label",null,"Company website");hpLab.htmlFor="spBkCompanyWebsite";
  bk.honeypot=document.createElement("input");
  bk.honeypot.type="text";bk.honeypot.id="spBkCompanyWebsite";bk.honeypot.name="companyWebsite";
  bk.honeypot.tabIndex=-1;bk.honeypot.setAttribute("autocomplete","off");
  hpWrap.appendChild(hpLab);hpWrap.appendChild(bk.honeypot);
  form.appendChild(hpWrap);

  var agreeLab=el("label","sp-agree");
  bk.agree=document.createElement("input");
  bk.agree.type="checkbox";bk.agree.id="spBkAgree";
  agreeLab.appendChild(bk.agree);
  agreeLab.appendChild(el("span",null,"I understand every booking is approved and set up manually by the owner, the card is labelled “Sponsored”, it never influences tool rankings, and it runs for the fixed term I picked with no silent renewal."));
  form.appendChild(agreeLab);

  bk.formErr=el("p","sp-form-err");bk.formErr.setAttribute("role","alert");bk.formErr.hidden=true;
  form.appendChild(bk.formErr);

  var actions=el("div","sp-book-actions");
  bk.submit=el("button","act sp-submit","Book this slot");bk.submit.type="submit";
  actions.appendChild(bk.submit);
  bk.emailBtn=el("a","act2 sp-email-btn","Book by email instead");
  bk.emailBtn.href="mailto:"+CONTACT_EMAIL+"?subject="+encodeURIComponent("Stackpile sponsorship");
  actions.appendChild(bk.emailBtn);
  form.appendChild(actions);
  bk.checkoutNote=el("p","sp-checkout-note");bk.checkoutNote.setAttribute("aria-live","polite");
  form.appendChild(bk.checkoutNote);

  form.addEventListener("submit",submitBooking);
  form.addEventListener("input",function(e){
    if(e.target&&(e.target.name==="spBkSlot"||e.target.name==="spBkDur"||e.target===bk.f.start.input)){
      bk.unavailable=false;
      scheduleAvailability();
    }
    refreshBooking();
  });
  form.addEventListener("change",function(){refreshBooking();});
  root.appendChild(form);
  root.appendChild(buildAdmin());
  refreshBooking();
  if(state.apiOk)scheduleAvailability();
}

/* Owner panel: discreet, token kept in sessionStorage only. */
function buildAdmin(){
  var details=el("details","sp-admin");
  details.appendChild(el("summary","sp-admin-summary","Owner access"));
  var body=el("div","sp-admin-body");
  var tokField=field("Admin token","spAdminToken","password",{autocomplete:"off"},"Kept in this tab's session storage only — never in the URL or local storage.");
  body.appendChild(tokField.wrap);
  var row=el("div","sp-admin-row");
  var loadBtn=el("button","act2","Load bookings");loadBtn.type="button";
  var clearBtn=el("button","act2","Forget token");clearBtn.type="button";
  row.appendChild(loadBtn);row.appendChild(clearBtn);
  body.appendChild(row);
  var status=el("p","sp-admin-status");status.setAttribute("aria-live","polite");
  body.appendChild(status);
  var list=el("div","sp-admin-list");
  body.appendChild(list);
  details.appendChild(body);

  function token(){return tokField.input.value.trim();}
  function adminFetch(path,opts){
    opts=opts||{};
    opts.headers=Object.assign({"Authorization":"Bearer "+token()},opts.headers||{});
    return fetchJson(path,opts);
  }
  function act(booking,action){
    var label=action.charAt(0).toUpperCase()+action.slice(1);
    var who=(booking.brand||booking.id||"this booking");
    if(!window.confirm(label+" the booking for "+who+"?"))return;
    status.textContent=label+"ing…";
    adminFetch("/api/sponsors/admin/bookings/"+encodeURIComponent(booking.id)+"/"+action,{
      method:"POST",headers:{"Content-Type":"application/json"},body:"{}"
    }).then(function(r){
      if(!r.ok||(r.data&&r.data.ok===false)){
        status.textContent=label+" failed ("+r.status+"). "+((r.data&&r.data.error)||"Check the token and try again.");
        return;
      }
      status.textContent=label+" done for "+who+".";
      load();
      loadApi();
    }).catch(function(){status.textContent=label+" failed — connection error.";});
  }
  function renderList(bookings){
    while(list.firstChild)list.removeChild(list.firstChild);
    if(!bookings.length){list.appendChild(el("p","sp-admin-empty","No bookings yet."));return;}
    bookings.forEach(function(b){
      var card=el("div","sp-admin-card");
      var head=el("div","sp-admin-head");
      head.appendChild(el("b",null,b.brand||"(no brand)"));
      head.appendChild(el("span","sp-admin-state",String(b.status||b.paymentStatus||"pending")));
      card.appendChild(head);
      var meta=[
        (slotDef(b.slotId)?slotDef(b.slotId).title:b.slotId||""),
        b.durationDays?(b.durationDays+" days"):"",
        b.startDate?("from "+prettyDate(b.startDate)):"",
        b.endDate?("to "+prettyDate(b.endDate)):"",
        (typeof b.priceUsd==="number")?money(b.priceUsd):(typeof b.amountUsd==="number")?money(b.amountUsd):(typeof b.price==="number")?money(b.price):""
      ].filter(Boolean).join(" · ");
      if(meta)card.appendChild(el("p","sp-admin-meta",meta));
      if(b.description)card.appendChild(el("p","sp-admin-meta",b.description));
      var who=[b.name,b.email].filter(Boolean).join(" · ");
      if(who)card.appendChild(el("p","sp-admin-meta",who));
      if(b.url&&safeUrl(b.url)){
        var p=el("p","sp-admin-meta");
        var a=el("a",null,b.url);a.href=b.url;a.target="_blank";a.rel="noopener nofollow";
        p.appendChild(a);card.appendChild(p);
      }
      if(b.note)card.appendChild(el("p","sp-admin-meta","Note: "+b.note));
      var btns=el("div","sp-admin-btns");
      [["approve","Approve"],["reject","Reject"],["deactivate","Deactivate"],["refund","Refund"]].forEach(function(pair){
        var btn=el("button","act2 sp-admin-btn",pair[1]);btn.type="button";
        var st=String(b.status||"").toLowerCase();
        if((pair[0]==="approve"&&(st==="approved"||st==="active"||st==="live"))||
           (pair[0]==="reject"&&st==="rejected")||
           (pair[0]==="deactivate"&&(st==="deactivated"||st==="inactive"))||
           (pair[0]==="refund"&&st==="refunded"))btn.disabled=true;
        btn.addEventListener("click",function(){act(b,pair[0]);});
        btns.appendChild(btn);
      });
      card.appendChild(btns);
      list.appendChild(card);
    });
  }
  function load(){
    if(!token()){status.textContent="Paste the admin token first.";tokField.input.focus();return;}
    try{sessionStorage.setItem(ADMIN_TOKEN_KEY,token());}catch(e){}
    status.textContent="Loading bookings…";
    adminFetch("/api/sponsors/admin/bookings").then(function(r){
      if(r.status===401||r.status===403){status.textContent="That token was not accepted.";return;}
      if(!r.ok||!r.data||r.data.ok===false){status.textContent="Could not load bookings ("+r.status+").";return;}
      var bookings=Array.isArray(r.data.bookings)?r.data.bookings:(Array.isArray(r.data)?r.data:[]);
      bookings=bookings.map(function(b){b.id=b.id||b.bookingId;return b;});
      status.textContent=bookings.length+" booking"+(bookings.length===1?"":"s")+".";
      renderList(bookings);
    }).catch(function(){status.textContent="Could not load bookings — connection error.";});
  }
  loadBtn.addEventListener("click",load);
  clearBtn.addEventListener("click",function(){
    tokField.input.value="";
    try{sessionStorage.removeItem(ADMIN_TOKEN_KEY);}catch(e){}
    while(list.firstChild)list.removeChild(list.firstChild);
    status.textContent="Token forgotten for this tab.";
  });
  try{
    var saved=sessionStorage.getItem(ADMIN_TOKEN_KEY);
    if(saved){tokField.input.value=saved;}
  }catch(e){}
  return details;
}
function mountBookingIfNeeded(){
  var root=$("spBookRoot");
  if(!root){bk=null;return;}
  if(bk&&bk.root===root&&root.querySelector(".sp-book-form"))return;
  mountBooking(root);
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
  ensureGuide();
  mountBookingIfNeeded();
}
window.StackpileHome={afterMostUsed:afterMostUsed,afterDeck:afterDeck,render:renderAll,sync:function(){syncMore();syncDeck();}};
window.StackpileSponsors={render:renderPlacements,refresh:loadApi};

/* SPA route changes replace #pageBody / #blogList contents and toggle body
   view classes. Watch those (debounced, idempotent — our own insertions
   settle into a no-op) so the guide host and booking UI follow the route
   without ever duplicating. */
var syncQueued=false;
function queueSync(){
  if(syncQueued)return;
  syncQueued=true;
  var run=function(){syncQueued=false;ensureGuide();mountBookingIfNeeded();};
  if(window.requestAnimationFrame)window.requestAnimationFrame(run);
  else setTimeout(run,0);
}
function wireObservers(){
  if(typeof MutationObserver==="undefined")return;
  try{
    new MutationObserver(queueSync).observe(document.body,{attributes:true,attributeFilter:["class"]});
    ["pageBody","blogList","catView"].forEach(function(id){
      var n=$(id);
      if(n)new MutationObserver(queueSync).observe(n,{childList:true});
    });
  }catch(e){}
  window.addEventListener("popstate",queueSync);
  document.addEventListener("click",function(e){
    if(e.target&&typeof e.target.closest==="function"&&
       e.target.closest("[data-nav-page],[data-nav-view],[data-nav-cat],[data-article],[data-back]")){
      setTimeout(queueSync,0);setTimeout(queueSync,350);
    }
  });
}

function init(){
  renderAll();
  wireObservers();
  loadApi();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);
else init();
window.addEventListener("resize",function(){syncMore();syncDeck();});
})();
