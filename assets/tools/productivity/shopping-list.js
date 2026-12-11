/* Stackpile tool: shopping-list (Productivity). Loaded on demand by assets/js/tool-lazy.js.
   Items live only in this browser's localStorage, on this device. No account, no sync, nothing uploaded. */
"use strict";
window.spShopKey="stackpile_shopping_list_v1";
window.spShopMem=[];
window.spShopLoad=function(){
  try{var raw=window.localStorage&&window.localStorage.getItem(window.spShopKey);var arr=raw?JSON.parse(raw):[];return Array.isArray(arr)?arr:[];}
  catch(e){return window.spShopMem.slice();}
};
window.spShopSave=function(items){
  window.spShopMem=items.slice();
  try{if(window.localStorage)window.localStorage.setItem(window.spShopKey,JSON.stringify(items));}catch(e){}
};
window.spShopRender=function(){
  if(typeof document==="undefined")return;
  var el=document.getElementById("slList");if(!el)return;
  var items=window.spShopLoad();
  if(!items.length){el.innerHTML="Your list is empty. Add the first item above.";return;}
  el.innerHTML=items.map(function(it,i){
    return "<div><input type=\"checkbox\" id=\"slChk"+i+"\""+(it.done?" checked":"")+" onclick=\"window.spShopToggle("+i+")\"> <label for=\"slChk"+i+"\">"+String(it.t).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")+"</label> <button type=\"button\" class=\"act2\" onclick=\"window.spShopDel("+i+")\">Remove</button></div>";
  }).join("");
};
window.spShopAdd=function(){
  if(typeof document==="undefined")return;
  var inp=document.getElementById("slItem");if(!inp)return;
  var t=(inp.value||"").trim();if(!t)return;
  var items=window.spShopLoad();items.push({t:t,done:false});window.spShopSave(items);
  inp.value="";window.spShopRender();
};
window.spShopToggle=function(i){
  var items=window.spShopLoad();if(!items[i])return;
  items[i].done=!items[i].done;window.spShopSave(items);window.spShopRender();
};
window.spShopDel=function(i){
  var items=window.spShopLoad();items.splice(i,1);window.spShopSave(items);window.spShopRender();
};
window.spShopClearDone=function(){
  window.spShopSave(window.spShopLoad().filter(function(it){return !it.done;}));window.spShopRender();
};
window.spShopClearAll=function(){
  window.spShopSave([]);window.spShopRender();
};
__lazyFill("shopping-list",{id:"shopping-list",cat:"Productivity",name:"Shopping List",desc:"A plain shopping list that lives only on this device, in this browser. Tick items off as you buy them; nothing is uploaded or synced.",
 extras:'<div class="row"><div><label class="f" for="slItem">Item</label><input type="text" id="slItem" placeholder="e.g. Milk 1 litre"></div></div><div class="w-row"><button type="button" class="act" onclick="window.spShopAdd()">Add item</button><button type="button" class="act2" onclick="window.spShopClearDone()">Clear ticked</button><button type="button" class="act2" onclick="window.spShopClearAll()">Clear all</button></div><div class="mono" id="slList" style="text-align:left;margin-top:12px">Your list is empty. Add the first item above.</div>',
 noInput:true,
 run:function(){
   var items=window.spShopLoad();
   if(!items.length)return "Shopping list is empty. Type an item above and press Add item.\n\nItems are stored only in this browser on this device. No account, no sync, nothing uploaded.";
   var out=["Shopping list ("+items.length+" item"+(items.length===1?"":"s")+", "+items.filter(function(i){return i.done;}).length+" ticked):",""];
   items.forEach(function(it,i){out.push((i+1)+". ["+(it.done?"x":" ")+"] "+it.t);});
   out.push("","Stored only in this browser on this device. No account, no sync, nothing uploaded.");
   return out.join("\n");
 }});
