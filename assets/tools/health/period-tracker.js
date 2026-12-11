/* Stackpile tool: period-tracker (Health). Loaded on demand by assets/js/tool-lazy.js.
   Entries are stored ONLY in this browser on this device (localStorage key "stackpile-period").
   Nothing is uploaded, there is no account and nothing syncs. */
"use strict";
window.ptSave=function(){
  var d=$("ptLMP").value,c=$("ptCycle").value,l=$("ptLen").value;
  if(!d)throw new Error("Pick the first day of your last period first.");
  try{localStorage.setItem("stackpile-period",JSON.stringify({lmp:d,cycle:c,len:l}));}catch(e){throw new Error("This browser blocked saving on the device.");}
  return "Saved on this device only.";
};
window.ptClear=function(){
  try{localStorage.removeItem("stackpile-period");}catch(e){}
  $("ptLMP").value="";$("ptCycle").value="28";$("ptLen").value="5";
};
__lazyFill("period-tracker",{id:"period-tracker",cat:"Health",name:"Period & Ovulation Calculator",desc:"Next period, ovulation and fertile window from your last period and cycle length. Estimates only, stored on this device, never uploaded.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="ptLMP">First day of last period</label><input type="date" id="ptLMP" value="2026-11-01"></div><div><label class="f" for="ptCycle">Cycle length (days)</label><input type="number" id="ptCycle" value="28"></div><div><label class="f" for="ptLen">Period length (days)</label><input type="number" id="ptLen" value="5"></div></div><div class="w-row"><button type="button" class="act" onclick="try{var m=window.ptSave();var el=document.getElementById(\'ptSaved\');if(el)el.textContent=m;}catch(e){var el2=document.getElementById(\'ptSaved\');if(el2)el2.textContent=e.message;}">Save on this device</button><button type="button" class="act2" onclick="window.ptClear();var el=document.getElementById(\'ptSaved\');if(el)el.textContent=\'Saved entry cleared.\';">Clear saved entry</button></div><p class="mono" id="ptSaved" style="text-align:center;margin-top:8px">Saved entries stay only in this browser on this device. Nothing is uploaded.</p>',
 noInput:true,
 run:function(){
   var raw=$("ptLMP").value;
   if(!raw){
     try{var sv=JSON.parse(localStorage.getItem("stackpile-period")||"null");if(sv&&sv.lmp){raw=sv.lmp;$("ptCycle").value=sv.cycle;$("ptLen").value=sv.len;}}catch(e){}
   }
   if(!raw)throw new Error("Pick the first day of your last period, or save one first.");
   var cycle=parseInt($("ptCycle").value,10),len=parseInt($("ptLen").value,10);
   if(!(cycle>=21&&cycle<=45))throw new Error("Cycle length should be 21 to 45 days. If yours is outside that, ask a clinician rather than trusting a calculator.");
   if(!(len>=2&&len<=10))throw new Error("Period length should be 2 to 10 days.");
   function d(s){var p=s.split("-");return new Date(+p[0],+p[1]-1,+p[2]);}
   function f(dt){var y=dt.getFullYear(),m=dt.getMonth()+1,dd=dt.getDate();return y+"-"+(m<10?"0":"")+m+"-"+(dd<10?"0":"")+dd;}
   function add(dt,n){var x=new Date(dt);x.setDate(x.getDate()+n);return x;}
   var lmp=d(raw),next=add(lmp,cycle),ov=add(lmp,cycle-14),fertS=add(ov,-5);
   return ["Last period started: "+f(lmp)+" (cycle "+cycle+" days, period "+len+" days)",
    "Formula: next period = last period + cycle length · ovulation = last period + cycle - 14 days",
    "",
    "Next period: "+f(next)+" to "+f(add(next,len-1)),
    "Ovulation (estimated): "+f(ov),
    "Fertile window (estimated): "+f(fertS)+" to "+f(ov),
    "Following period: "+f(add(next,cycle)),
    "",
    "Ovulation timing assumes a regular cycle - stress, illness and perimenopause move it, and a 14-day luteal phase is an average, not a rule. These dates are estimates for planning only, not a diagnosis and not a reliable way to avoid pregnancy. Ask a clinician if cycles are irregular, very painful, or absent for 3 months."].join("\n");
 }});
