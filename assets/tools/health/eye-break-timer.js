/* Stackpile tool: eye-break-timer (Health). Loaded on demand by assets/js/tool-lazy.js.
   Self-contained 20-20-20 timer: the buttons call the window functions below, which run
   entirely in this tab. Intervals are registered in WIDGET.timers when the hub provides
   it, so switching tools stops the timer. No accounts, nothing uploaded. */
"use strict";
window.eyeState={timer:null,left:20*60,phase:"work",cycles:0,running:false,t0:0};
window.eyeReg=function(t){try{if(typeof WIDGET!=="undefined"&&WIDGET&&WIDGET.timers)WIDGET.timers.push(t);}catch(e){}return t;};
window.eyeBeep=function(){try{if(typeof wBeep==="function")wBeep(880,0.5);}catch(e){}};
window.eyeShow=function(){
  var s=window.eyeState,left=s.running?Math.max(0,s.left-Math.floor((Date.now()-s.t0)/1000)):s.left;
  var m=Math.floor(left/60),sec=left%60,txt=(m<10?"0":"")+m+":"+(sec<10?"0":"")+sec;
  var el=$("eyeDisp");if(!el)return;
  el.innerHTML=txt+"<small>"+(s.phase==="work"?"Work · look away in "+txt:"Break · look at something 20 feet away")+ " · "+s.cycles+" break(s) done</small>";
};
window.eyeToggle=function(){
  var s=window.eyeState;
  if(s.running){s.left=Math.max(0,s.left-Math.floor((Date.now()-s.t0)/1000));s.running=false;clearInterval(s.timer);s.timer=null;var b=$("eyeMain");if(b)b.textContent="Resume";window.eyeShow();return;}
  s.t0=Date.now();s.running=true;
  var b2=$("eyeMain");if(b2)b2.textContent="Pause";
  clearInterval(s.timer);s.timer=window.eyeReg(setInterval(function(){
    if(!s.running)return;
    var left=Math.max(0,s.left-Math.floor((Date.now()-s.t0)/1000));
    if(left<=0){
      window.eyeBeep();
      if(s.phase==="work"){s.phase="break";s.left=20;s.cycles++;}
      else{s.phase="work";s.left=20*60;}
      s.t0=Date.now();
    }
    window.eyeShow();
  },250));
  window.eyeShow();
};
window.eyeReset=function(){
  var s=window.eyeState;clearInterval(s.timer);s.timer=null;s.running=false;s.phase="work";s.left=20*60;s.cycles=0;
  var b=$("eyeMain");if(b)b.textContent="Start";
  window.eyeShow();
};
__lazyFill("eye-break-timer",{id:"eye-break-timer",cat:"Health",name:"20-20-20 Eye Break Timer",desc:"Every 20 minutes, look at something 20 feet away for 20 seconds. A live timer that counts work and break cycles in this tab.",
 noInput:true,widget:"eyebreak",
 extras:'<div class="w-display" id="eyeDisp">20:00<small>Work · look away in 20:00 · 0 break(s) done</small></div><div class="w-row"><button type="button" class="act" id="eyeMain" onclick="window.eyeToggle()">Start</button><button type="button" class="act2" onclick="window.eyeReset()">Reset</button></div><p class="mono" style="text-align:center;margin-top:8px">The 20-20-20 rule: every 20 minutes of screen time, look at something about 20 feet (6 metres) away for 20 seconds. A rest reminder, not medical advice.</p>',
 run:function(){return "Press Start above: the timer counts 20 minutes of work, then beeps and counts a 20-second break to look at something 20 feet away, then starts the next 20 minutes. One full cycle counts when a break finishes.";}});
