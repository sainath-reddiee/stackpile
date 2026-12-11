/* Stackpile tool: alarm-clock (Productivity). Loaded on demand by assets/js/tool-lazy.js.
   The alarm is set by this file itself (the hub has no shared alarm widget):
   a plain timeout that rings in this tab. Keep the tab open and audible. */
"use strict";
window.spBeep=window.spBeep||function(freq,dur){
  try{
    var AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
    var ctx=window.spBeepCtx||(window.spBeepCtx=new AC());
    if(ctx.state==="suspended")ctx.resume();
    var o=ctx.createOscillator(),g=ctx.createGain();
    o.type="sine";o.frequency.value=freq||880;
    g.gain.setValueAtTime(0.25,ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001,ctx.currentTime+(dur||0.4));
    o.connect(g);g.connect(ctx.destination);o.start();o.stop(ctx.currentTime+(dur||0.4));
  }catch(e){}
};
window.spAlarm={timer:null,at:null};
window.spAlarmMsg=function(msg){
  if(typeof document==="undefined")return;
  var el=document.getElementById("acDisp");if(el)el.innerHTML=msg;
};
window.spAlarmArm=function(){
  if(typeof document==="undefined")return "Enter a time above first.";
  var inp=document.getElementById("acTime");
  var v=inp?(inp.value||"").trim():"";
  if(!v)return "Enter a time above, then press Set alarm.";
  var m=v.match(/^(\d{1,2}):(\d{2})$/);
  if(!m)throw new Error("Enter the alarm time as HH:MM, for example 07:30.");
  var hh=parseInt(m[1],10),mm=parseInt(m[2],10);
  if(hh>23||mm>59)throw new Error("That time is not on the clock: hours 0 to 23, minutes 0 to 59.");
  var now=new Date(),target=new Date(now.getFullYear(),now.getMonth(),now.getDate(),hh,mm,0,0);
  if(target<=now)target=new Date(target.getTime()+24*60*60*1000);
  var ms=target-now;
  var h=Math.floor(ms/3600000),min=Math.round((ms%3600000)/60000);
  if(min===60){h+=1;min=0;}
  if(window.spAlarm.timer)clearTimeout(window.spAlarm.timer);
  window.spAlarm.at=target.getTime();
  window.spAlarm.timer=setTimeout(function(){
    window.spAlarm.timer=null;
    window.spBeep(880,0.5);setTimeout(function(){window.spBeep(880,0.5);},600);setTimeout(function(){window.spBeep(880,0.5);},1200);
    window.spAlarmMsg(v+"<small>alarm ringing now</small>");
  },ms);
  var day=(target.getDate()!==now.getDate())?"tomorrow":"today";
  var msg=v+"<small>alarm set for "+day+" · in "+h+" h "+min+" min · keep this tab open and audible</small>";
  window.spAlarmMsg(msg);
  return "Alarm set for "+v+" ("+day+"), in "+h+" h "+min+" min. Keep this tab open and audible; it beeps three times at the time.";
};
window.spAlarmCancel=function(){
  if(window.spAlarm.timer){clearTimeout(window.spAlarm.timer);window.spAlarm.timer=null;}
  window.spAlarm.at=null;
  window.spAlarmMsg("--:--<small>no alarm set</small>");
};
__lazyFill("alarm-clock",{id:"alarm-clock",cat:"Productivity",name:"Online Alarm Clock",desc:"Set an alarm for a time of day. It rings in this tab, so keep the tab open and audible. Shows the current time and how long until the alarm.",
 extras:'<div class="w-display" id="acDisp">--:--<small>no alarm set</small></div><div class="row"><div><label class="f" for="acTime">Alarm time</label><input type="time" id="acTime" value=""></div></div><div class="w-row"><button type="button" class="act" onclick="window.spAlarmArm()">Set alarm</button><button type="button" class="act2" onclick="window.spAlarmCancel()">Cancel</button></div>',
 noInput:true,
 run:function(){
   var v=(($("acTime")&&$("acTime").value)||"").trim();
   if(!v)return "Enter a time above, then press Set alarm. Run shows how long until the alarm; Set alarm arms the beep.";
   return window.spAlarmArm();
 }});
