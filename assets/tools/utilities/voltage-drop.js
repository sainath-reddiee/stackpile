/* Stackpile tool: voltage-drop (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("voltage-drop",{id:"voltage-drop",cat:"Utilities",name:"Voltage Drop Calculator",desc:"Voltage lost in a cable run — the check that decides whether the cable size is big enough. Enter the supply voltage, load current, one-way run length, cable size and material; get the drop in volts and percent for single-phase, three-phase or DC, against the usual 3% / 5% design limits.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="vdVolt">Supply voltage (V)</label><input type="number" id="vdVolt" value="230" min="1" step="any"></div><div><label class="f" for="vdAmp">Load current (A)</label><input type="number" id="vdAmp" value="16" min="0" step="any"></div><div><label class="f" for="vdLen">One-way run length (m)</label><input type="number" id="vdLen" value="30" min="0" step="any"></div></div><div class="row"><div><label class="f" for="vdSize">Cable size (mm²)</label><select id="vdSize"><option value="1.5">1.5</option><option value="2.5" selected>2.5</option><option value="4">4</option><option value="6">6</option><option value="10">10</option><option value="16">16</option><option value="25">25</option><option value="35">35</option><option value="50">50</option></select></div><div><label class="f" for="vdMat">Conductor</label><select id="vdMat"><option value="cu">Copper</option><option value="al">Aluminium</option></select></div><div><label class="f" for="vdSys">System</label><select id="vdSys"><option value="1ph">Single-phase AC / DC (out and back)</option><option value="3ph">Three-phase AC (balanced)</option></select></div></div>',
 noInput:true,
 run:function(){
  var V=parseFloat($("vdVolt").value),I=parseFloat($("vdAmp").value),L=parseFloat($("vdLen").value);
  var A=parseFloat($("vdSize").value),rho=($("vdMat").value==="al")?0.0282:0.0175,sys=$("vdSys").value;
  if(!(V>0)||!(I>0)||!(L>0))throw new Error("Voltage, current and length must all be positive numbers.");
  var vd=(sys==="3ph"?Math.sqrt(3):2)*L*I*rho/A;
  var pct=vd/V*100;
  var sizes=[1.5,2.5,4,6,10,16,25,35,50];
  var out=["Voltage drop: "+vd.toFixed(2)+" V ("+pct.toFixed(2)+"% of "+V+" V) — the load sees about "+(V-vd).toFixed(1)+" V.",
   "",pct<=3?"Within the usual 3% design limit (lighting circuits) and the 5% limit for other uses.":(pct<=5?"Over the 3% lighting-circuit limit but within the 5% limit commonly used for other circuits — fine for sockets and motors, tight for lighting.":"Over both the usual 3% and 5% design limits — go up a cable size or shorten the run.")];
  var ni=sizes.indexOf(A);
  if(ni>=0&&ni<sizes.length-1){var vd2=(sys==="3ph"?Math.sqrt(3):2)*L*I*rho/sizes[ni+1];out.push("One size up ("+sizes[ni+1]+" mm²) would drop "+vd2.toFixed(2)+" V ("+(vd2/V*100).toFixed(2)+"%).");}
  out.push("","Resistive calculation with ρ = "+rho+" Ω·mm²/m ("+($("vdMat").value==="al"?"aluminium":"copper")+" at working temperature). Long runs and large cables also have reactance, which this ignores — for big three-phase feeders use the cable maker's tables. The 3% / 5% figures are the widely used IEC design guidance, not a quote from your local code.");
  return out.join("\n");
 }});
