/* Stackpile tool: transformer-calculator (Electrical Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("transformer-calculator",{id:"transformer-calculator",cat:"Electrical Engineering",name:"Transformer Calculator (Efficiency, Regulation, Losses)",desc:"Rate a single- or three-phase transformer from its nameplate and test figures: turns ratio, full-load primary/secondary currents, iron and copper losses, efficiency at your load fraction and power factor (plus the load for maximum efficiency), approximate voltage regulation from %R and %X, and loaded secondary voltage. Worked table at 25/50/75/100/125% load included.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="xfKva">Rating (kVA)</label><input type="number" id="xfKva" value="100" step="any"></div><div><label class="f" for="xfPh">Phases</label><select id="xfPh"><option value="3">Three-phase</option><option value="1">Single-phase</option></select></div><div><label class="f" for="xfVp">Primary voltage (V)</label><input type="number" id="xfVp" value="11000" step="any"></div><div><label class="f" for="xfVs">Secondary voltage, no-load (V)</label><input type="number" id="xfVs" value="415" step="any"></div></div><div class="row"><div><label class="f" for="xfLoad">Load (% of kVA rating)</label><input type="number" id="xfLoad" value="75" step="any"></div><div><label class="f" for="xfPf">Load power factor (lagging)</label><input type="number" id="xfPf" value="0.9" step="any"></div><div><label class="f" for="xfIron">Iron (core) loss, constant (W)</label><input type="number" id="xfIron" value="300" step="any"></div><div><label class="f" for="xfCu">Copper loss at full load (W)</label><input type="number" id="xfCu" value="1500" step="any"></div></div><div class="row"><div><label class="f" for="xfR">%R (resistance drop at full load)</label><input type="number" id="xfR" value="1.2" step="any"></div><div><label class="f" for="xfX">%X (reactance drop at full load)</label><input type="number" id="xfX" value="4" step="any"></div></div><p class="mono">Iron/copper losses and %R/%X come from the transformer\'s test certificate or nameplate (% impedance is sqrt(%R^2+%X^2)). Defaults are an illustrative 100 kVA, 11 kV/415 V unit — replace with your transformer\'s figures.</p>',
 noInput:true,
 run:function(){
  var kva=parseFloat($("xfKva").value),ph=parseInt(($("xfPh")&&$("xfPh").value)||"3",10);
  var Vp=parseFloat($("xfVp").value),Vs=parseFloat($("xfVs").value);
  var loadPct=parseFloat($("xfLoad").value),pf=parseFloat($("xfPf").value);
  var iron=parseFloat($("xfIron").value),cu=parseFloat($("xfCu").value);
  var pR=parseFloat($("xfR").value),pX=parseFloat($("xfX").value);
  if(!(kva>0))throw new Error("Rating must be above 0 kVA.");
  if(!(Vp>0)||!(Vs>0))throw new Error("Primary and secondary voltages must be above 0 V.");
  if(!(loadPct>0&&loadPct<=200))throw new Error("Load must be above 0% and at most 200% of rating (above 100% is overload — check the cooling class and duration).");
  if(!(pf>0&&pf<=1))throw new Error("Load power factor must be above 0 and at most 1.");
  if(!(iron>=0)||!(cu>=0))throw new Error("Iron and copper losses must be 0 or positive watts, from the test certificate.");
  if(!(pR>=0)||!(pX>=0))throw new Error("%R and %X must be 0 or positive. If you only know % impedance, split it using the X/R ratio from the test certificate.");
  function f(x,d){return Number(x).toFixed(d===undefined?3:d);}
  var k=ph===3?Math.sqrt(3):1;
  var Ip=kva*1000/(k*Vp),Is=kva*1000/(k*Vs),x=loadPct/100;
  var sinPhi=Math.sqrt(1-pf*pf);
  function effAt(xx){var out=xx*kva*pf;var loss=(iron+xx*xx*cu)/1000;return{out:out,loss:loss,eff:out/(out+loss)*100};}
  function regAt(xx){return xx*(pR*pf+pX*sinPhi)+Math.pow(xx*(pX*pf-pR*sinPhi),2)/200;}
  var cur=effAt(x),reg=regAt(x),VsLoad=Vs*(1-reg/100);
  var out=["Transformer — "+f(kva,3)+" kVA, "+(ph===3?"three-phase":"single-phase")+", "+f(Vp,0)+" / "+f(Vs,0)+" V","","Working:"];
  out.push("  Turns ratio (voltage ratio) = Vp/Vs = "+f(Vp,0)+" / "+f(Vs,0)+" = "+f(Vp/Vs,4)+" : 1"+(Vp<Vs?" (step-up)":" (step-down)"));
  out.push("  Full-load primary current Ip = kVA x 1000 / ("+(ph===3?"sqrt(3) x ":"")+"Vp) = "+f(Ip,2)+" A");
  out.push("  Full-load secondary current Is = kVA x 1000 / ("+(ph===3?"sqrt(3) x ":"")+"Vs) = "+f(Is,2)+" A");
  out.push("  % impedance = sqrt(%R^2 + %X^2) = sqrt("+f(pR,2)+"^2 + "+f(pX,2)+"^2) = "+f(Math.hypot(pR,pX),3)+"%  (prospective short-circuit current at secondary approx Is / (%Z/100) = "+f(Is/(Math.hypot(pR,pX)/100),0)+" A, before source impedance)");
  out.push("","At "+f(loadPct,1)+"% load, pf "+f(pf,3)+" lagging:");
  out.push("  Output = x x kVA x pf = "+f(x,3)+" x "+f(kva,3)+" x "+f(pf,3)+" = "+f(cur.out,3)+" kW");
  out.push("  Iron loss (constant, whenever energised) = "+f(iron,0)+" W");
  out.push("  Copper loss = x^2 x full-load copper loss = "+f(x*x,4)+" x "+f(cu,0)+" = "+f(x*x*cu,1)+" W");
  out.push("  Total losses = "+f(cur.loss*1000,1)+" W; input = "+f(cur.out+cur.loss,3)+" kW");
  out.push("  Efficiency = output / (output + losses) = "+f(cur.eff,3)+"%");
  out.push("  Voltage regulation approx = x(%R cos phi + %X sin phi) + [x(%X cos phi - %R sin phi)]^2/200 = "+f(reg,3)+"%");
  out.push("  Loaded secondary voltage approx = "+f(Vs,0)+" x (1 - "+f(reg,3)+"/100) = "+f(VsLoad,1)+" V (tap position can shift this; regulation is quoted from no-load to this load)");
  if(iron>0&&cu>0){
    var xMax=Math.sqrt(iron/cu),eMax=effAt(xMax);
    out.push("","Maximum efficiency point: iron loss = copper loss when x = sqrt(iron/copper) = sqrt("+f(iron,0)+"/"+f(cu,0)+") = "+f(xMax,4)+" ("+f(xMax*100,1)+"% of rating), efficiency there = "+f(eMax.eff,3)+"% at pf "+f(pf,3)+".");
    out.push("  A transformer loaded far below this point wastes iron loss all day; far above it, copper loss (x^2) dominates and heating rises fast.");
  }
  out.push("","Load sweep at pf "+f(pf,3)+":","Load % | Output kW | Losses W | Efficiency % | Regulation % | Secondary V");
  [25,50,75,100,125].forEach(function(lp){var xx=lp/100,e=effAt(xx),r=regAt(xx);
    out.push(lp+" | "+f(e.out,2)+" | "+f(e.loss*1000,0)+" | "+f(e.eff,3)+" | "+f(r,3)+" | "+f(Vs*(1-r/100),1));});
  out.push("","All-day (energy) efficiency is lower than the full-load figure if the transformer stays energised at light load — iron loss runs 24 h. Compare kWh out vs kWh in over a real load cycle for distribution duty.");
  out.push("Limits: regulation formula is the standard approximation (lagging pf); exact phasor regulation differs slightly. Losses vary with temperature and tap; harmonics add stray losses not included.");
  out.push("Disclaimer: preliminary calculation from the figures you entered. Sizing, protection, earthing and paralleling of transformers must be verified by a licensed electrical engineer against the test certificate and applicable standards (e.g. IS/IEC series) before installation.");
  return out.join("\n");
 }});
