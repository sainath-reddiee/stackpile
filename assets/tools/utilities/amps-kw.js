/* Stackpile tool: amps-kw (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("amps-kw",{id:"amps-kw",cat:"Utilities",name:"Amps ⇄ kW Calculator",desc:"Convert between current and power for DC, single-phase and three-phase circuits — the sizing maths behind breakers, cables and gensets.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="akMode">I know</label><select id="akMode"><option value="kw">Power (kW) → find amps</option><option value="amps">Current (amps) → find kW</option></select></div><div><label class="f" for="akVal">Value (kW or amps, per the choice)</label><input type="number" id="akVal" value="10" min="0" step="any"></div><div><label class="f" for="akVolt">Voltage (V)</label><input type="number" id="akVolt" value="400" min="1" step="any"></div></div><div class="row"><div><label class="f" for="akPhase">System</label><select id="akPhase"><option value="3ph">Three-phase AC</option><option value="1ph">Single-phase AC</option><option value="dc">DC</option></select></div><div><label class="f" for="akPf">Power factor (AC only)</label><input type="number" id="akPf" value="0.85" min="0.1" max="1" step="0.01"></div></div>',
 noInput:true,
 run:function(){
  var mode=($("akMode")&&$("akMode").value)||"kw",val=parseFloat(($("akVal")&&$("akVal").value)||"0"),V=parseFloat(($("akVolt")&&$("akVolt").value)||"0");
  var phase=($("akPhase")&&$("akPhase").value)||"3ph",pf=parseFloat(($("akPf")&&$("akPf").value)||"0.85");
  if(!(val>0)||!(V>0))throw new Error("Enter a positive value and voltage.");
  if(phase!=="dc"&&!(pf>0&&pf<=1))throw new Error("Power factor must be between 0.1 and 1 for AC.");
  var factor=phase==="dc"?V:(phase==="1ph"?V*pf:Math.sqrt(3)*V*pf);
  var kw,a;
  if(mode==="kw"){kw=val;a=kw*1000/factor;}else{a=val;kw=a*factor/1000;}
  var label=phase==="dc"?"DC":(phase==="1ph"?"Single-phase AC":"Three-phase AC");
  return [label+" at "+V+" V"+(phase==="dc"?"":" · power factor "+pf)+":","",
  "Power:  "+kw.toFixed(3)+" kW","Current: "+a.toFixed(2)+" A","",
  phase==="3ph"?"Formula: kW = √3 × V(line–line) × A × pf ÷ 1000. The current is the per-line current of a balanced load.":(phase==="1ph"?"Formula: kW = V × A × pf ÷ 1000.":"Formula: kW = V × A ÷ 1000 (no power factor in DC)."),
  "Real loads draw more at start-up (motors) and cheap power supplies distort the waveform — size breakers and cables from the equipment's rated current, not from this conversion alone."].join("\n");
 }});
