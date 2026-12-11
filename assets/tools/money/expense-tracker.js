/* Stackpile tool: expense-tracker (Money). Loaded on demand by assets/js/tool-lazy.js.
   A live tracker, not a calculator: entries are stored in this browser only
   (localStorage), no account, nothing uploaded. */
"use strict";
(function(){
var KEY="stackpile-expense-tracker-v1";
function etLS(){try{return window.localStorage||null;}catch(e){return null;}}
function etLoad(){var ls=etLS();if(!ls)return [];try{var v=JSON.parse(ls.getItem(KEY)||"[]");return Array.isArray(v)?v:[];}catch(e){return [];}}
function etSave(list){var ls=etLS();if(!ls)return;try{ls.setItem(KEY,JSON.stringify(list));}catch(e){}}
function etEsc(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
function etToday(){try{return new Date().toISOString().slice(0,10);}catch(e){return "";}}
function etSummary(list){
  var total=0,byCat={},monthTotal=0,ym=etToday().slice(0,7);
  list.forEach(function(e){total+=e.a;byCat[e.c]=(byCat[e.c]||0)+e.a;if((e.dt||"").slice(0,7)===ym)monthTotal+=e.a;});
  var top=null;Object.keys(byCat).forEach(function(c){if(!top||byCat[c]>byCat[top])top=c;});
  return {total:total,count:list.length,monthTotal:monthTotal,top:top,topAmt:top?byCat[top]:0};
}
function etRender(){
  var listEl=$("etList"),sumEl=$("etSum");if(!listEl)return;
  var list=etLoad(),fmt=function(x){return "₹"+Math.round(x).toLocaleString("en-IN");};
  if(!list.length){listEl.innerHTML="<p class=\"st-note\">No expenses logged yet. Add your first expense above.</p>";}
  else{
    var html="<table style=\"width:100%;border-collapse:collapse;font-size:.92rem\"><tr><th style=\"text-align:left\">Date</th><th style=\"text-align:left\">What</th><th style=\"text-align:left\">Category</th><th style=\"text-align:right\">Amount</th><th></th></tr>";
    list.forEach(function(e,i){html+="<tr><td>"+etEsc(e.dt||"")+"</td><td>"+etEsc(e.d)+"</td><td>"+etEsc(e.c)+"</td><td style=\"text-align:right\">"+fmt(e.a)+"</td><td><button type=\"button\" class=\"act2\" onclick=\"etDel("+i+")\" aria-label=\"Delete entry\">x</button></td></tr>";});
    html+="</table>";
    listEl.innerHTML=html;
  }
  var s=etSummary(list);
  if(sumEl)sumEl.textContent=list.length?("Total: "+fmt(s.total)+" across "+s.count+" expense"+(s.count>1?"s":"")+" · This month: "+fmt(s.monthTotal)+(s.top?(" · Biggest category: "+s.top+" ("+fmt(s.topAmt)+")"):"")):"";
}
window.etAdd=function(){
  var dEl=$("etDesc"),aEl=$("etAmt"),cEl=$("etCat"),dtEl=$("etDate"),sumEl=$("etSum");
  var d=dEl?(dEl.value||"").trim():"",a=aEl?parseFloat(aEl.value):NaN,c=cEl?cEl.value:"Other",dt=dtEl?(dtEl.value||""):"";
  if(!d||!(a>0)){if(sumEl)sumEl.textContent="Enter a short description and an amount above ₹0.";return false;}
  var list=etLoad();list.unshift({d:d,a:Math.round(a*100)/100,c:c,dt:dt||etToday()});etSave(list);
  if(dEl)dEl.value="";if(aEl)aEl.value="";if(sumEl)sumEl.textContent="";
  etRender();return true;
};
window.etDel=function(i){var list=etLoad();if(i>=0&&i<list.length){list.splice(i,1);etSave(list);etRender();}};
window.etClear=function(){
  if(typeof confirm==="function"&&!confirm("Delete all logged expenses? This cannot be undone."))return;
  etSave([]);etRender();
};
window.etRender=etRender;
__lazyFill("expense-tracker",{id:"expense-tracker",cat:"Money",name:"Expense Tracker",desc:"Log everyday spending and watch the total build up: by category, by month, all stored in this browser only — no account, nothing uploaded.",
 sample:"",
 widget:"expense-tracker",
 extras:'<div class="row"><div><label class="f" for="etDesc">What did you spend on?</label><input type="text" id="etDesc" placeholder="e.g. Groceries at D-Mart"></div><div><label class="f" for="etAmt">Amount (₹)</label><input type="number" id="etAmt" placeholder="250" step="1"></div><div><label class="f" for="etCat">Category</label><select id="etCat"><option>Food</option><option>Transport</option><option>Shopping</option><option>Bills</option><option>Entertainment</option><option>Health</option><option selected>Other</option></select></div><div><label class="f" for="etDate">Date</label><input type="date" id="etDate"></div></div>'
 +'<div class="w-row"><button type="button" class="act" id="etAddBtn" onclick="etAdd()">Add expense</button><button type="button" class="act2" id="etClearBtn" onclick="etClear()">Clear all</button></div><div class="st-note" id="etSum"></div><div id="etList" style="margin-top:10px"></div><p class="st-note">Entries stay in this browser only (localStorage on your device). No account, nothing is uploaded, and clearing browser data clears the log.</p>',
 noInput:true,
 run:function(){
   var ab=$("etAddBtn"),cb=$("etClearBtn");
   if(ab&&!ab.dataset.wired){ab.dataset.wired="1";ab.addEventListener("click",function(){window.etAdd();});}
   if(cb&&!cb.dataset.wired){cb.dataset.wired="1";cb.addEventListener("click",function(){window.etClear();});}
   etRender();
   var s=etSummary(etLoad());
   function fmt(x){return "₹"+Math.round(x).toLocaleString("en-IN");}
   if(!s.count)return "No expenses logged yet. Add your first expense above: a short description, the amount, and a category. Entries are stored in this browser only.";
   return "Total logged: "+fmt(s.total)+" across "+s.count+" expense"+(s.count>1?"s":"")+".\nThis month: "+fmt(s.monthTotal)+"."+(s.top?"\nBiggest category: "+s.top+" ("+fmt(s.topAmt)+").":"")+"\nAdd more above, or delete single entries with the x beside them. Entries stay in this browser only.";
 }});
})();
