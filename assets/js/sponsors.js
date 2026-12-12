/* Sponsor placements, sponsor booking page, owner panel, and Home page
   compaction helpers.

   There are exactly four sponsor slots: home-strip, home-tile, tool-strip
   and guide-category. Live sponsor state comes from GET /api/sponsors at
   runtime and is never baked into prerendered HTML. If that API is
   unavailable the static config below (all inactive by default) and the
   house card / email fallback remain, with no broken UI.

   Trust rules, enforced by the renderer and not configurable:
   - every paid placement carries a visible "Sponsored" badge
   - links are plain outbound links with ?ref=stackpile appended,
     rel="sponsored nofollow noopener", opening in a new tab
   - logos must be https URLs
   - no click tracking, no third-party scripts
   - nothing is shown for a slot unless a sponsor is active for it
     (the dismissible house card on Home is the only exception) */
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

var SLOT_DEFS=[
  {id:"home-strip",capacity:2,title:"Home strip",where:"A compact tile in the Sponsored row on the Home page, right after Quick tools.",price30:79,price90:199},
  {id:"home-tile",capacity:4,title:"Home tile",where:"A native tile in the Sponsored row on the Home page, sized like a tool card. Up to 4 sponsors share this placement.",price30:49,price90:119},
  {id:"tool-strip",capacity:2,title:"Tool strip",where:"A compact tile under the result area on every tool page.",price30:99,price90:249},
  {id:"guide-category",capacity:2,title:"Guides & categories card",where:"A compact tile alongside the blog guides and the category listings.",price30:59,price90:149}
];
function slotDef(id){for(var i=0;i<SLOT_DEFS.length;i++)if(SLOT_DEFS[i].id===id)return SLOT_DEFS[i];return null;}

/* Live state from /api/sponsors. apiOk=false until a fetch succeeds;
   checkout stays disabled and the email fallback is shown until then. */
var state={apiOk:false,checkoutEnabled:false,serverDate:null,active:{},prices:{},inventory:{},totals:null};
SLOT_DEFS.forEach(function(d){state.prices[d.id]={30:d.price30,90:d.price90};});
/* Static config prices may override the defaults above. */
(function(){
  var c=window.STACKPILE_SPONSORS;
  if(c&&c.slots)c.slots.forEach(function(s){
    if(s&&state.prices[s.placement]){
      if(typeof s.price30==="number")state.prices[s.placement][30]=s.price30;
      if(typeof s.price90==="number")state.prices[s.placement][90]=s.price90;
    }
  });
})();

/* Booking return parameters (from the hosted checkout redirect). A return
   visit only ever means "pending owner approval" — never paid or live. */
var returnParams=null;
try{
  var qs=new URLSearchParams(window.location.search);
  if(qs.has("booking")||qs.has("bookingId")||qs.has("payment")||qs.has("payment_id")||qs.has("status")||qs.has("cancelled")){
    returnParams={booking:qs.get("booking")||qs.get("bookingId")||"",payment:qs.get("payment")||qs.get("payment_id")||"",status:(qs.get("status")||"").toLowerCase(),cancelled:qs.has("cancelled")};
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
function currentSponsors(placement){
  var list=state.active[placement];
  if(Array.isArray(list)&&list.length)return list;
  var st=staticSlot(placement);
  return st?[st]:[];
}
function currentSponsor(placement){
  /* Strips rotate daily among active sponsors so every buyer gets
     first position on some days; tiles/cards show all at once. */
  var list=currentSponsors(placement);
  if(!list.length)return null;
  var day=Math.floor(Date.parse(todayStr()+"T00:00:00Z")/86400000);
  return list[Math.abs(day)%list.length];
}
function inventoryText(id){
  var inv=state.inventory[id];
  var def=slotDef(id);
  var cap=inv?inv.capacity:(def?def.capacity:1);
  if(!inv)return cap+" slot"+(cap>1?"s":"")+" · availability confirmed by email.";
  var t=inv.taken+" of "+cap+" taken";
  if(inv.pending)t+=" · "+inv.pending+" pending";
  if(inv.soldOut)t+=" · Sold out"+(inv.nextAvailableDate?" until "+prettyDate(inv.nextAvailableDate):"");
  else t+=" · "+inv.available+" available";
  if(inv.bookedAhead)t+=" · "+inv.bookedAhead+" booked ahead";
  return t+".";
}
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

function initialBox(name){
  var t=(name||"?").trim();
  var box=el("span","sp-initial",t?t.charAt(0).toUpperCase():"?");
  box.setAttribute("aria-hidden","true");
  return box;
}
function tileInner(box,s){
  var logo=safeLogo(s.logo);
  if(logo){var img=el("img","sp-logo");img.src=logo;img.alt="";img.width=36;img.height=36;img.loading="lazy";img.decoding="async";box.appendChild(img);}
  else box.appendChild(initialBox(s.name));
  var body=el("span","sp-body");
  body.appendChild(el("b","sp-name",s.name));
  if(s.tagline)body.appendChild(el("span","sp-tag",s.tagline));
  box.appendChild(body);
  box.appendChild(badge());
  return box;
}
/* Compact native tile, same footprint as a tool card: logo/initial,
   brand, one-line tagline, small Sponsored label. Whole tile clickable,
   no Visit button. Used for every placement (home, tool, guide). */
function buildStrip(s,thin){
  var box=el("a","sp-strip sp-tile"+(thin?" sp-thin":""));
  tune(box,s);
  return tileInner(box,s);
}
function buildHouseTile(){
  var box=el("a","sp-strip sp-tile sp-house");
  box.href="/page/sponsors";
  box.setAttribute("data-nav-page","sponsors");
  box.setAttribute("data-sp-house","1");
  box.setAttribute("aria-label","Your brand here — advertise on Stackpile");
  box.appendChild(initialBox("+"));
  var body=el("span","sp-body");
  body.appendChild(el("b","sp-name","Your brand here"));
  body.appendChild(el("span","sp-tag","Advertise on Stackpile \u2192"));
  box.appendChild(body);
  box.appendChild(el("span","sp-badge","Available"));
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
function renderHomeStrip(){
  /* Home sponsors live in ONE compact Sponsored row (renderHomeSection);
     the old separate strip/house box is gone so nothing duplicates. */
  var host=$("spHomeStrip");if(!host)return;
  setSlot(host,null);
}
function renderToolStrip(){
  var host=$("spToolStrip");if(!host)return;
  var s=currentSponsor("tool-strip");
  setSlot(host,s?buildStrip(s,true):null,"Sponsored placement");
}
function renderTile(){
  /* No duplicate sponsor tiles in Most used — home sponsors show once,
     in the compact Sponsored row. Clear any stale tiles. */
  var mu=$("mostUsed");if(!mu)return;
  var old=mu.querySelectorAll(".mu-sponsor");
  for(var i=0;i<old.length;i++)old[i].parentNode.removeChild(old[i]);
  mu.classList.remove("has-sp");
}
function renderHomeSection(){
  var host=$("spHomeSection");if(!host)return;
  var all=currentSponsors("home-strip").concat(currentSponsors("home-tile"));
  var tot=state.totals;
  var available=tot?tot.available:null;
  while(host.firstChild)host.removeChild(host.firstChild);
  if(!all.length&&available===0){host.hidden=true;return;}
  var head=el("div","sec-head sp-sec-head");
  head.appendChild(el("h2",null,"Sponsored"));
  head.appendChild(el("span","rule"));
  var meta=tot?(tot.taken+" of "+tot.capacity+" taken \u00b7 "+tot.available+" available"):"";
  if(meta)head.appendChild(el("span","all sp-inv-meta",meta));
  var adv=el("a","all sp-adv-link","Advertise \u2192");
  adv.href="/page/sponsors";adv.setAttribute("data-nav-page","sponsors");
  head.appendChild(adv);
  host.appendChild(head);
  var grid=el("div","sp-home-grid");
  all.forEach(function(s){grid.appendChild(buildStrip(s,false));});
  if(available===null||available>0)grid.appendChild(buildHouseTile());
  host.appendChild(grid);
  host.hidden=false;
}

/* Guide/category slot: one host node, moved (never duplicated) into the
   blog list, category view or guide article, whichever is on screen. It is
   only inserted while a sponsor is active for the slot. */
var guideHost=null,guideSig="";
function ensureGuide(){
  var s=currentSponsor("guide-category");
  var guideList=currentSponsors("guide-category");
  var existing=document.querySelectorAll("#spGuideCat");
  for(var i=0;i<existing.length;i++){
    if(existing[i]!==guideHost&&existing[i].parentNode)existing[i].parentNode.removeChild(existing[i]);
  }
  if(!s){
    if(guideHost&&guideHost.parentNode)guideHost.parentNode.removeChild(guideHost);
    guideSig="";
    return;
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
  var sig=guideList.map(function(x){return x.name+"|"+x.tagline+"|"+x.url+"|"+x.logo;}).join(";");
  if(sig!==guideSig){
    guideSig=sig;
    while(guideHost.firstChild)guideHost.removeChild(guideHost.firstChild);
    guideList.forEach(function(x){guideHost.appendChild(buildStrip(x,false));});
    guideHost.setAttribute("role","region");
    guideHost.setAttribute("aria-label","Sponsored placements");
    guideHost.hidden=false;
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
    var id=raw.slotId||raw.id||raw.placement;
    if(!state.prices[id])return;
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
    state.active={};
    (Array.isArray(r.data.active)?r.data.active:[]).forEach(function(raw){
      if(!raw)return;
      var id=raw.slotId||raw.placement;
      if(!slotDef(id))return;
      var n=normalize(raw,id);
      if(n){(state.active[id]=state.active[id]||[]).push(n);}
    });
    state.inventory={};
    (Array.isArray(r.data.slots)?r.data.slots:[]).forEach(function(sl){
      if(sl&&sl.id&&sl.inventory)state.inventory[sl.id]=sl.inventory;
    });
    state.totals=r.data.inventory||null;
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
  renderHomeSection();
  renderToolStrip();
  renderTile();
  ensureGuide();
  syncMore();
}

/* ---------------- sponsors page: booking + owner panel ----------------
   app-part-13.js renders a static placeholder (#spBookRoot) with the four
   slots and the email fallback; this code replaces its contents with the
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
    slotId:slot?slot.value:"home-strip",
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
/* Owner-approved final prices (12 Dec 2026) are published publicly for
   transparency/brand review. Checkout itself stays hard-disabled until
   compliance approval + live keys; booking CTA remains email enquiry. */
function pricesVisible(){return true;}
function bkPrice(v){
  var p=state.prices[v.slotId];
  return p?p[v.durationDays]:0;
}
function updatePreview(){
  if(!bk)return;
  var v=bkValues();
  var box=bk.preview;
  while(box.firstChild)box.removeChild(box.firstChild);
  var strip=el("div","sp-strip sp-tile sp-preview-strip");
  tileInner(strip,{name:v.brand||"Your brand",tagline:v.description||"One line about your product, shown next to the tools.",logo:v.logoUrl||""});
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
  if(bk.invHead){
    var t=state.totals;
    bk.invHead.textContent=t?("Sponsor slots: "+t.taken+" of "+t.capacity+" taken · "+t.available+" left"+(t.pending?" · "+t.pending+" pending":"")):"Sponsor slots: 10 placements · availability confirmed by email";
  }
  if(bk.toggleBtns){var cd=bkValues().durationDays;[30,90].forEach(function(days){bk.toggleBtns[days].className="sp-toggle-btn"+(days===cd?" is-on":"");bk.toggleBtns[days].setAttribute("aria-pressed",days===cd?"true":"false");});}
  /* Slot cards: price + whether the slot is running right now. */
  SLOT_DEFS.forEach(function(d){
    var card=bk.slotCards[d.id];if(!card)return;
    var dur=bkValues().durationDays;
    card.price.textContent=money(state.prices[d.id][dur]);
    if(card.perDay)card.perDay.textContent=perDay(state.prices[d.id][dur],dur)+" · "+dur+" days"+(dur===90&&savePct(d)?" · save "+savePct(d)+"%":"");
    if(card.left){card.left.textContent=slotsLeftText(d);card.left.className="sp-left-pill "+((state.inventory[d.id]&&state.inventory[d.id].soldOut)?"is-out":"is-open");}
    if(card.dots){while(card.dots.firstChild)card.dots.removeChild(card.dots.firstChild);var inv2=state.inventory[d.id];var cap=inv2?inv2.capacity:d.capacity;var taken=inv2?inv2.taken:0;for(var di=0;di<cap;di++)card.dots.appendChild(el("i","sp-dot"+(di<taken?" is-taken":" is-free")));}
    if(card.cal&&card.cal.parentNode){var nc=calendarStrip(d);card.cal.parentNode.replaceChild(nc,card.cal);card.cal=nc;}
    var inv=state.inventory[d.id];
    if(state.apiOk&&inv){
      card.status.textContent=inventoryText(d.id)+(inv.soldOut?" Pick a start date after that, or email "+CONTACT_EMAIL+" for the waitlist.":"");
      card.status.className="sp-slot-status "+(inv.soldOut?"is-booked":"is-free");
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
    bk.checkoutNote.textContent="Online checkout is not switched on yet — no payment is taken here. Email "+CONTACT_EMAIL+" to book at the price shown; the button below pre-fills your booking details, and slots are confirmed first-come by reply.";
  }else if(bk.unavailable){
    bk.checkoutNote.textContent="That slot is not free for the dates picked. Choose a later start date, or email "+CONTACT_EMAIL+".";
  }else{
    bk.checkoutNote.textContent="Prices are in USD, plus any tax Dodo adds at checkout (for example GST in India; tax varies by country). Payment is taken on Dodo Payments' hosted checkout — Dodo is the Merchant of Record and issues the invoice/receipt. Your placement is then approved and set up manually, usually within 2 business days — it does not go live automatically. If it cannot run, you get a full refund.";
  }
  if(bk.f.start.input&&!bk.f.start.input.min)bk.f.start.input.min=todayStr();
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
      bk.unavailable=(d.reason!=="checkout_disabled");
      bk.avail.textContent=(d.reason==="checkout_disabled"||!state.checkoutEnabled)
        ?"Online checkout is not switched on yet — no payment is taken here. Email "+CONTACT_EMAIL+" to book at the price shown."
        :"Not available for those dates. Try a later start date, or email "+CONTACT_EMAIL+".";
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
      bk.formErr.textContent="The booking could not be started. Check the details, or email "+CONTACT_EMAIL+" to book at the price shown.";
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


/* ---- Advertise redesign helpers ---- */
function perDay(price,days){return "$"+(price/days).toFixed(2)+"/day";}
function savePct(d){var a=state.prices[d.id][30]*3,b=state.prices[d.id][90];return a>b?Math.round((1-b/a)*100):0;}
function placementMock(d){
  var mock=el("span","sp-mock sp-mock-"+d.id);mock.setAttribute("aria-hidden","true");
  var bar=el("span","sp-mock-bar");bar.appendChild(el("i"));bar.appendChild(el("i"));bar.appendChild(el("i"));mock.appendChild(bar);
  if(d.id==="home-tile"){var g=el("span","sp-mock-grid");for(var i=0;i<4;i++)g.appendChild(el("span","sp-mock-cell"+(i===1?" is-ad":"")));mock.appendChild(g);}
  else if(d.id==="guide-category"){var r=el("span","sp-mock-rows");r.appendChild(el("span","sp-mock-line"));r.appendChild(el("span","sp-mock-line is-ad"));r.appendChild(el("span","sp-mock-line"));mock.appendChild(r);}
  else{var r2=el("span","sp-mock-rows");r2.appendChild(el("span","sp-mock-line"));r2.appendChild(el("span","sp-mock-strip is-ad"));r2.appendChild(el("span","sp-mock-line"));mock.appendChild(r2);}
  mock.appendChild(el("span","sp-mock-cap",d.id==="home-tile"?"Home · Sponsored row":d.id==="tool-strip"?"Every tool page":d.id==="guide-category"?"Guides & categories":"Home · after Quick tools"));
  return mock;
}
function calendarStrip(d){
  var wrap=el("span","sp-cal");wrap.setAttribute("aria-label","Availability for the next 14 days");
  var inv=state.inventory[d.id];
  var base=new Date(todayStr()+"T00:00:00Z");
  for(var i=0;i<14;i++){
    var dt=new Date(base.getTime()+i*86400000);
    var iso=dt.toISOString().slice(0,10);
    var full=!!(inv&&inv.soldOut&&inv.nextAvailableDate&&iso<inv.nextAvailableDate);
    var cell=el("span","sp-cal-day"+(full?" is-full":" is-open"),String(dt.getUTCDate()));
    cell.title=prettyDate(iso)+(full?" — full":" — open");
    wrap.appendChild(cell);
  }
  return wrap;
}
function slotsLeftText(d){
  var inv=state.inventory[d.id];
  if(!state.apiOk||!inv)return d.capacity+" slot"+(d.capacity>1?"s":"")+" · check by email";
  if(inv.soldOut)return "Sold out"+(inv.nextAvailableDate?" · next "+prettyDate(inv.nextAvailableDate):"");
  return inv.available+" of "+inv.capacity+" left";
}

function mountBooking(root){
  while(root.firstChild)root.removeChild(root.firstChild);
  bk={root:root,form:null,f:{},slotCards:{},durLabels:{},busy:false,unavailable:false};

  if(returnParams){
    var banner=el("div","sp-return");
    banner.setAttribute("role","status");
    var failed=returnParams.cancelled||/fail|cancel|declin/.test(returnParams.status);
    if(failed){
      banner.appendChild(el("b",null,"Payment not completed — no charge was taken."));
      banner.appendChild(el("span",null," Your slot was not booked. You can try again below, or email "+CONTACT_EMAIL+" and I will help."));
    }else{
      banner.appendChild(el("b",null,"Payment received — your booking is pending approval."));
      banner.appendChild(el("span",null," Thanks! Returning from checkout does not switch the placement on yet. I check every booking by hand, usually within 2 business days, set the slot up manually, and email you once it is running — or refund you in full if it cannot run."));
    }
    if(returnParams.booking)banner.appendChild(el("span",null," Booking reference: "+returnParams.booking.slice(0,8)+"."));
    root.appendChild(banner);
    try{banner.scrollIntoView({block:"start"});}catch(e){}
  }

  var invHead=el("div","sp-inv-head");invHead.setAttribute("aria-live","polite");
  bk.invHead=invHead;root.appendChild(invHead);
  var form=el("form","sp-book-form");
  form.setAttribute("novalidate","");
  bk.form=form;

  var slotFs=el("fieldset","sp-fieldset");
  slotFs.appendChild(el("legend","sp-label","1 · Pick a slot"));
  var toggle=el("div","sp-dur-toggle");toggle.setAttribute("role","group");toggle.setAttribute("aria-label","Term length");
  bk.toggleBtns={};
  [30,90].forEach(function(days){
    var b=el("button","sp-toggle-btn"+(days===30?" is-on":""),days+" days"+(days===90?" · save up to 16%":""));b.type="button";b.dataset.days=String(days);
    b.addEventListener("click",function(){
      var r=bk.form.querySelector('input[name="spBkDur"][value="'+days+'"]');if(r)r.checked=true;
      bk.unavailable=false;scheduleAvailability();refreshBooking();
    });
    toggle.appendChild(b);bk.toggleBtns[days]=b;
  });
  slotFs.appendChild(toggle);
  var grid=el("div","sp-slotpick-grid");
  SLOT_DEFS.forEach(function(d,i){
    var lab=el("label","sp-slotpick");
    var radio=document.createElement("input");
    radio.type="radio";radio.name="spBkSlot";radio.value=d.id;
    if(i===0)radio.checked=true;
    lab.appendChild(radio);
    var txt=el("span","sp-slotpick-txt");
    txt.appendChild(placementMock(d));
    var head=el("span","sp-card-head");
    head.appendChild(el("b",null,d.title));
    var left=el("span","sp-left-pill is-open",slotsLeftText(d));
    head.appendChild(left);txt.appendChild(head);
    txt.appendChild(el("span","sp-slotpick-where",d.where));
    var priceRow=el("span","sp-price-row");
    var price=el("span","sp-slotpick-price");
    var per=el("span","sp-perday");
    priceRow.appendChild(price);priceRow.appendChild(per);txt.appendChild(priceRow);
    var dots=el("span","sp-dots");txt.appendChild(dots);
    var cal=calendarStrip(d);txt.appendChild(cal);
    txt.appendChild(el("span","sp-cal-cap","Next 14 days · green = open"));
    var status=el("span","sp-slot-status");
    txt.appendChild(status);
    lab.appendChild(txt);
    grid.appendChild(lab);
    bk.slotCards[d.id]={price:price,status:status,left:left,perDay:per,dots:dots,cal:cal};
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
  bk.f.start=field("Start date","spBkStart","date",{required:""},"Fixed term, no auto-renewal — the slot simply ends when the term does. Booking holds your dates for 45 minutes while you pay.");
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
  cardFs.appendChild(el("span","sp-label","Live preview — updates as you type"));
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
  var faq=el("div","sp-faq");
  faq.appendChild(el("h3",null,"Sponsor questions"));
  [
    ["What does the price include?","Slot prices are in USD for 30 or 90 days, plus any tax added at checkout. Dodo Payments may convert to your local currency and add tax such as GST in India; the exact total is shown before you pay."],
    ["Who charges me and sends the invoice?","Dodo Payments is the Merchant of Record: it takes payment on its hosted checkout and issues the invoice/receipt. Stackpile never sees your card details."],
    ["When does my placement go live?","Every booking is approved and set up manually, usually within 2 business days of payment. It never goes live automatically. If your start date passes during approval, the term shifts or you are refunded — email "+CONTACT_EMAIL+"."],
    ["What if my booking is rejected?","You get a full refund to the original payment method. Placements must be truthful and lawful, with no misleading claims, adult, gambling, crypto-scam or malware content; the owner may reject or remove a placement that breaks these rules."],
    ["Does it renew or can I cancel?","No auto-renewal: the slot ends when the term does, and rebooking is a fresh booking. To cancel or change dates, brand, link or logo, email "+CONTACT_EMAIL+" — changes are manual and depend on availability."],
    ["How is the placement labelled?","Every placement carries a visible Sponsored label, uses a plain outbound link, and never influences tool rankings or recommendations. No click tracking is added by Stackpile."],
    ["Checkout not working?","Use Book by email instead, or write to "+CONTACT_EMAIL+" with the slot and dates. Slots are confirmed first-come by reply."]
  ].forEach(function(qa){
    var d=el("details","sp-faq-item");
    d.appendChild(el("summary",null,qa[0]));
    d.appendChild(el("p",null,qa[1]));
    faq.appendChild(d);
  });
  root.appendChild(faq);
  root.appendChild(buildAdmin());
  refreshBooking();
  if(state.apiOk)scheduleAvailability();
}

/* Owner panel: discreet, token kept in sessionStorage only. */
function buildAdmin(){
  var details=el("details","sp-admin");
  details.appendChild(el("summary","sp-admin-summary","Sponsor admin"));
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
  renderHomeSection();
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
