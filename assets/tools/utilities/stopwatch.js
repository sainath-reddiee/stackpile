/* Stackpile tool: stopwatch (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("stopwatch",{id:"stopwatch",cat:"Utilities",name:"Stopwatch",desc:"A proper stopwatch with laps — hundredths of a second, runs entirely in this tab.",noInput:true,widget:"stopwatch",
 extras:'<div class="w-display" id="wDisp">00:00.00</div><div class="w-row"><button type="button" class="act" id="wMain">Start</button><button type="button" class="act2" id="wLap">Lap</button><button type="button" class="act2" id="wReset">Reset</button></div><p class="mono" id="wLaps" style="text-align:center;margin-top:12px"></p>',
 run:function(){var d=WIDGET.data.sw;if(!d)return "The stopwatch is above.";var t=d.acc+(d.run?Date.now()-d.t0:0);return "Current stopwatch reading: "+wFmtMs(t)+(d.laps.length?" · "+d.laps.length+" lap(s) recorded.":".");}});
