/* Stackpile tool: breathing-exercise (Health). Loaded on demand by assets/js/tool-lazy.js.
   Self-contained timer: the buttons call the window functions below, which run entirely
   in this tab. Intervals are registered in WIDGET.timers when the hub provides it, so
   switching tools stops the exercise. No accounts, nothing uploaded. */
"use strict";
window.breathState={timer:null,step:0,elapsed:0,running:false};
window.breathPatterns={"box":{name:"Box breathing",steps:[["Breathe in",4],["Hold",4],["Breathe out",4],["Hold",4]]},"478":{name:"4-7-8 breathing",steps:[["Breathe in",4],["Hold",7],["Breathe out",8]]},"coherent":{name:"Coherent breathing",steps:[["Breathe in",5],["Breathe out",5]]}};
window.breathReg=function(t){try{if(typeof WIDGET!=="undefined"&&WIDGET&&WIDGET.timers)WIDGET.timers.push(t);}catch(e){}return t;};
window.breathShow=function(){
  var s=window.breathState,pat=window.breathPatterns[($("brPat")&&$("brPat").value)||"box"];
  var step=pat.steps[s.step%pat.steps.length];
  var el=$("brDisp");if(!el)return;
  el.innerHTML=step[0]+"<small>"+pat.name+" · "+(s.elapsed)+"s in · cycle "+(Math.floor(s.elapsed/pat.steps.reduce(function(a,b){return a+b[1];},0))+1)+"</small>";
};
window.breathToggle=function(){
  var s=window.breathState;
  if(s.running){clearInterval(s.timer);s.running=false;var b=$("brMain");if(b)b.textContent="Start";return;}
  var pat=window.breathPatterns[($("brPat")&&$("brPat").value)||"box"];
  s.step=0;s.elapsed=0;s.running=true;
  var b2=$("brMain");if(b2)b2.textContent="Pause";
  window.breathShow();
  var tick=0;
  s.timer=window.breathReg(setInterval(function(){
    tick++;s.elapsed++;
    var total=0;for(var i=0;i<pat.steps.length;i++)total+=pat.steps[i][1];
    var pos=tick%total,acc=0;
    for(var j=0;j<pat.steps.length;j++){acc+=pat.steps[j][1];if(pos<acc){s.step=j;break;}}
    window.breathShow();
  },1000));
};
window.breathReset=function(){
  var s=window.breathState;clearInterval(s.timer);s.running=false;s.step=0;s.elapsed=0;
  var b=$("brMain");if(b)b.textContent="Start";
  var el=$("brDisp");if(el)el.innerHTML="Ready<small>Pick a pattern, press Start, and follow the prompt</small>";
};
__lazyFill("breathing-exercise",{id:"breathing-exercise",cat:"Health",name:"Breathing Exercise",desc:"Guided box, 4-7-8 and coherent breathing, timed in this tab. A calm-down aid, not medical advice.",
 noInput:true,widget:"breathing",
 extras:'<div class="row"><div><label class="f" for="brPat">Pattern</label><select id="brPat"><option value="box" selected>Box breathing (4 in, 4 hold, 4 out, 4 hold)</option><option value="478">4-7-8 breathing (4 in, 7 hold, 8 out)</option><option value="coherent">Coherent breathing (5 in, 5 out)</option></select></div></div><div class="w-display" id="brDisp">Ready<small>Pick a pattern, press Start, and follow the prompt</small></div><div class="w-row"><button type="button" class="act" id="brMain" onclick="window.breathToggle()">Start</button><button type="button" class="act2" onclick="window.breathReset()">Reset</button></div><p class="mono" style="text-align:center;margin-top:8px">Sit comfortably. If you feel dizzy, stop and breathe normally. This is a relaxation aid, not medical advice.</p>',
 run:function(){return "Press Start above and follow the prompt: breathe in, hold, and breathe out to the pattern you picked. Box breathing runs 4-4-4-4; 4-7-8 runs 4 in, 7 hold, 8 out; coherent breathing runs 5 in, 5 out. Stop if you feel dizzy.";}});
