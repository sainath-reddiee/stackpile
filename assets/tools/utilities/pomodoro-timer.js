/* Stackpile tool: pomodoro-timer (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("pomodoro-timer",{id:"pomodoro-timer",cat:"Utilities",name:"Pomodoro Timer",desc:"The classic focus loop: 25 minutes of focus, 5 minutes of break, repeating, with a beep at each switch and a cycle counter.",noInput:true,widget:"pomodoro",
 extras:'<div class="w-display" id="wDisp">25:00.00<small>Focus · 0 full cycle(s) done</small></div><div class="w-row"><button type="button" class="act" id="wMain">Start</button><button type="button" class="act2" id="wReset">Reset</button></div>',
 run:function(){return "Press Start above: 25 minutes focus, then a 5-minute break, alternating. A full cycle counts when a break finishes.";}});
