/* Stackpile tool: interval-timer (Productivity). Loaded on demand by assets/js/tool-lazy.js.
   Live timer: the controls below are wired by this file itself (the hub has no
   shared interval-timer widget), using a plain interval that stops itself if
   the panel is gone. Nothing is uploaded. */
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
window.spIt={phase:"Work",round:1,leftMs:30000,workMs:30000,restMs:10000,rounds:8,run:false,started:false,t0:0,timer:null};
window.spItFmt=function(ms){
  ms=Math.max(0,ms);var s=Math.ceil(ms/1000);
  var m=Math.floor(s/60);s=s%60;
  return (m<10?"0":"")+m+":"+(s<10?"0":"")+s;
};
window.spItShow=function(){
  if(typeof document==="undefined")return;
  var el=document.getElementById("itDisp");if(!el)return;
  var d=window.spIt;
  el.innerHTML=window.spItFmt(d.leftMs)+"<small>"+d.phase+" · round "+d.round+" of "+d.rounds+(d.run?"":" · paused")+"</small>";
};
window.spItTick=function(){
  var d=window.spIt;
  if(typeof document==="undefined"||!document.getElementById("itDisp")){window.spItStop();return;}
  if(!d.run)return;
  d.leftMs-= (Date.now()-d.t0);d.t0=Date.now();
  if(d.leftMs<=0){
    if(d.phase==="Work"){
      window.spBeep(1046,0.4);
      d.phase="Rest";d.leftMs=d.restMs;d.t0=Date.now();
    }else{
      window.spBeep(784,0.4);
      if(d.round>=d.rounds){
        d.run=false;d.started=false;d.phase="Done";d.leftMs=0;
        if(d.timer){clearInterval(d.timer);d.timer=null;}
        window.spBeep(1046,0.5);setTimeout(function(){window.spBeep(1046,0.5);},500);
        window.spItShow();
        var b=document.getElementById("itMain");if(b)b.textContent="Start";
        return;
      }
      d.round++;d.phase="Work";d.leftMs=d.workMs;d.t0=Date.now();
    }
  }
  window.spItShow();
};
window.spItStop=function(){
  var d=window.spIt;
  if(d.timer){clearInterval(d.timer);d.timer=null;}
  d.run=false;
};
window.spItToggle=function(){
  var d=window.spIt;
  if(typeof document==="undefined")return;
  var b=document.getElementById("itMain");
  if(d.run){d.leftMs=Math.max(0,d.leftMs-(Date.now()-d.t0));window.spItStop();if(b)b.textContent="Resume";window.spItShow();return;}
  if(d.phase==="Done"||!d.started){
    var work=parseFloat(document.getElementById("itWork").value);
    var rest=parseFloat(document.getElementById("itRest").value);
    var rounds=parseInt(document.getElementById("itRounds").value,10);
    if(!(work>0)||!(rest>0)||!(rounds>=1&&rounds<=50)){
      var el=document.getElementById("itDisp");
      if(el)el.innerHTML="00:00<small>enter work and rest seconds above zero, and rounds from 1 to 50</small>";
      return;
    }
    d.workMs=Math.round(work*1000);d.restMs=Math.round(rest*1000);d.rounds=rounds;
    d.phase="Work";d.round=1;d.leftMs=d.workMs;d.started=true;
  }
  d.t0=Date.now();d.run=true;
  if(!d.timer)d.timer=setInterval(window.spItTick,100);
  if(b)b.textContent="Pause";
  window.spItShow();
};
window.spItReset=function(silent){
  window.spItStop();
  var d=window.spIt;
  if(typeof document!=="undefined"){
    var work=parseFloat((document.getElementById("itWork")||{}).value)||30;
    var rest=parseFloat((document.getElementById("itRest")||{}).value)||10;
    var rounds=parseInt(((document.getElementById("itRounds")||{}).value)||"8",10)||8;
    d.workMs=Math.round(work*1000);d.restMs=Math.round(rest*1000);d.rounds=rounds;
  }
  d.phase="Work";d.round=1;d.leftMs=d.workMs;d.started=false;
  if(typeof document!=="undefined"){var b=document.getElementById("itMain");if(b)b.textContent="Start";}
  if(!silent)window.spItShow();
};
__lazyFill("interval-timer",{id:"interval-timer",cat:"Productivity",name:"Interval Timer — HIIT & Tabata",desc:"Work and rest intervals on repeat: set the work seconds, rest seconds and rounds, then start. It beeps at every switch and at the end.",
 extras:'<div class="row"><div><label class="f" for="itWork">Work (seconds)</label><input type="number" id="itWork" value="30" min="1" step="1"></div><div><label class="f" for="itRest">Rest (seconds)</label><input type="number" id="itRest" value="10" min="1" step="1"></div><div><label class="f" for="itRounds">Rounds</label><input type="number" id="itRounds" value="8" min="1" max="50" step="1"></div></div><div class="w-display" id="itDisp">00:30<small>Work · round 1 of 8</small></div><div class="w-row"><button type="button" class="act" id="itMain" onclick="window.spItToggle()">Start</button><button type="button" class="act2" onclick="window.spItReset()">Reset</button></div>',
 noInput:true,
 run:function(){
   var work=parseFloat($("itWork").value),rest=parseFloat($("itRest").value),rounds=parseInt($("itRounds").value,10);
   if(!(work>0))throw new Error("Enter work seconds above zero.");
   if(!(rest>0))throw new Error("Enter rest seconds above zero.");
   if(!(rounds>=1&&rounds<=50))throw new Error("Enter rounds from 1 to 50.");
   var total=rounds*(work+rest)-rest;
   var out=["Interval plan: "+rounds+" rounds of "+work+"s work + "+rest+"s rest (no rest after the last round)","Total session: "+total+" seconds ("+Math.floor(total/60)+" min "+(total%60)+" s)",""];
   var t=0,i;
   for(i=1;i<=rounds;i++){
     out.push("Round "+i+": work "+work+"s ("+t+"s - "+(t+work)+"s)"+(i<rounds?"; rest "+rest+"s ("+(t+work)+"s - "+(t+work+rest)+"s)":""));
     t+=work+rest;
   }
   out.push("","Press Start above to run it live. It beeps at every switch and twice at the end.");
   return out.join("\n");
 }});
