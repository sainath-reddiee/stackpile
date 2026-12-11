/* Stackpile tool: tally-counter (Productivity). Loaded on demand by assets/js/tool-lazy.js.
   The counter lives in this file's own state (the hub has no shared counter
   widget): the buttons below update the number in the panel. Reloading the
   page resets it to zero. */
"use strict";
window.spTallyCount=window.spTallyCount||0;
window.spTallyShow=function(){
  if(typeof document==="undefined")return;
  var el=document.getElementById("tcDisp");if(!el)return;
  el.innerHTML=String(window.spTallyCount)+"<small>tap +1 or -1 · Reset returns to zero</small>";
};
window.spTally=function(d){
  window.spTallyCount=(window.spTallyCount||0)+d;
  window.spTallyShow();
};
window.spTallyReset=function(){
  window.spTallyCount=0;
  window.spTallyShow();
};
__lazyFill("tally-counter",{id:"tally-counter",cat:"Productivity",name:"Tally Counter",desc:"A simple tap counter: +1 and -1 buttons and a reset. For counting people, laps, reps or anything you tally by hand.",
 extras:'<div class="w-display" id="tcDisp">0<small>tap +1 or -1 · Reset returns to zero</small></div><div class="w-row"><button type="button" class="act" onclick="window.spTally(1)">+1</button><button type="button" class="act2" onclick="window.spTally(-1)">-1</button><button type="button" class="act2" onclick="window.spTallyReset()">Reset</button></div>',
 noInput:true,
 run:function(){
   return "Count: "+(window.spTallyCount||0)+".\nUse the +1 and -1 buttons above to change it; Reset returns to zero. Reloading the page resets the count.";
 }});
