/* Stackpile tool: med-productivity (Medical Coding). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("med-productivity",{id:"med-productivity",cat:"Medical Coding",name:"Coder Productivity Tracker",desc:"A per-chart timer and session counters for a coding day: time each chart, log it with your self-check result, and watch charts/hour, average minutes per chart and self-check accuracy build up. Counts and timers only — never a patient name, MRN or note — and the session lives in this tab only; closing it clears everything.",
 noInput:true,widget:"medprod",
 extras:'<div class="w-display" id="mpDisp">00:00.00<small>no chart running — press Start chart</small></div><div class="w-row"><button type="button" class="act" id="mpMain">Start chart</button><button type="button" class="act2" id="mpLog">Log chart</button><button type="button" class="act2" id="mpReset">Reset session</button></div><div class="row" style="margin-top:10px"><div><label class="f" for="mpCheck">Self-check on this chart</label><select id="mpCheck"><option value="ok">Passed my self-check</option><option value="err">I found an error</option></select></div></div><p id="mpStats" style="margin-top:10px"></p><p class="mono" id="mpLogList" style="margin-top:6px"></p>',
 run:function(){
  var d=WIDGET.data.mp;
  if(!d||!d.charts.length)return "No charts logged yet. Start the timer when you open a chart, pause it if you are interrupted, and press Log chart when you finish — the session counters above do the rest. Counts and timers only: never type a patient name, MRN or any note text into this hub.";
  var n=d.charts.length,ok=0,tot=0;d.charts.forEach(function(c){tot+=c.secs;if(c.ok)ok++;});
  var hrs=d.first?(Date.now()-d.first)/3600000:0;
  return ["Session so far:","Charts logged: "+n,"Charts/hour: "+(hrs>0?(n/hrs).toFixed(1):"—"),"Average per chart: "+(tot/n/60).toFixed(1)+" min","Self-check accuracy: "+(ok/n*100).toFixed(0)+"% ("+ok+" of "+n+" passed)","","Session only — nothing is stored, and closing this tab clears it. Counts and timers only: no patient information belongs in this tool."].join("\n");
 }});
