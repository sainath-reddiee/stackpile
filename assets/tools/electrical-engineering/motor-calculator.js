/* Stackpile tool: motor-calculator (Electrical Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("motor-calculator",{id:"motor-calculator",cat:"Electrical Engineering",name:"3-Phase Induction Motor Calculator",desc:"Work a three-phase induction motor from its rating plate: synchronous speed, slip, shaft torque, input power and estimated full-load line current, plus direct-on-line versus star-delta starting current and torque using your starting multiples. India defaults 415 V, 50 Hz — all editable. For starter component sizing, pair it with the Star-Delta Starter tool.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="mtKw">Shaft power rating (kW)</label><input type="number" id="mtKw" value="15" step="any"></div><div><label class="f" for="mtPoles">Poles</label><select id="mtPoles"><option value="2">2</option><option value="4" selected>4</option><option value="6">6</option><option value="8">8</option></select></div><div><label class="f" for="mtF">Supply frequency (Hz)</label><input type="number" id="mtF" value="50" step="any"></div><div><label class="f" for="mtV">Line voltage (V)</label><input type="number" id="mtV" value="415" step="any"></div></div><div class="row"><div><label class="f" for="mtRpm">Rated speed (rpm)</label><input type="number" id="mtRpm" value="1440" step="any"></div><div><label class="f" for="mtPf">Full-load power factor</label><input type="number" id="mtPf" value="0.85" step="any"></div><div><label class="f" for="mtEff">Full-load efficiency (%)</label><input type="number" id="mtEff" value="90" step="any"></div></div><div class="row"><div><label class="f" for="mtDolI">DOL starting current (x FLC)</label><input type="number" id="mtDolI" value="6" step="any"></div><div><label class="f" for="mtDolT">DOL starting torque (x rated)</label><input type="number" id="mtDolT" value="1.8" step="any"></div><div><label class="f" for="mtLoad">Operating load (% of rating)</label><input type="number" id="mtLoad" value="100" step="any"></div></div><p class="mono">kW, rpm, pf and efficiency are nameplate values (hp x 0.746 = kW). Starting multiples come from the motor datasheet — 6x current and 1.8x torque are common illustrative values, replace them with yours.</p>',
 noInput:true,
 run:function(){
  var kw=parseFloat($("mtKw").value),poles=parseInt(($("mtPoles")&&$("mtPoles").value)||"4",10);
  var fr=parseFloat($("mtF").value),V=parseFloat($("mtV").value),rpm=parseFloat($("mtRpm").value);
  var pf=parseFloat($("mtPf").value),eff=parseFloat($("mtEff").value);
  var dolI=parseFloat($("mtDolI").value),dolT=parseFloat($("mtDolT").value),loadPct=parseFloat($("mtLoad").value);
  if(!(kw>0))throw new Error("Shaft power rating must be above 0 kW (convert hp with kW = hp x 0.746).");
  if(!(fr>0)||!(V>0))throw new Error("Frequency and line voltage must be above 0 (India defaults 50 Hz, 415 V three-phase).");
  if(!(rpm>0))throw new Error("Rated speed must be above 0 rpm, from the nameplate.");
  if(!(pf>0&&pf<=1))throw new Error("Power factor must be above 0 and at most 1.");
  if(!(eff>0&&eff<100))throw new Error("Efficiency must be between 0 and 100% (nameplate, e.g. 90).");
  if(!(dolI>=1)||!(dolT>0))throw new Error("DOL starting current multiple is typically 5-8x FLC and starting torque multiple 1.5-2.5x rated — enter datasheet values.");
  if(!(loadPct>0&&loadPct<=150))throw new Error("Operating load must be above 0% and at most 150% of rating.");
  function f(x,d){return Number(x).toFixed(d===undefined?3:d);}
  var ns=120*fr/poles;
  if(rpm>=ns)throw new Error("Rated speed "+f(rpm,0)+" rpm is not below synchronous speed "+f(ns,0)+" rpm for a "+poles+"-pole "+f(fr,0)+" Hz motor — an induction motor must slip below ns. Check poles/rpm.");
  var slip=(ns-rpm)/ns,slipRpm=ns-rpm;
  var torque=9550*kw/rpm,pin=kw/(eff/100),flc=pin*1000/(Math.sqrt(3)*V*pf);
  var x=loadPct/100;
  var out=["3-phase induction motor — "+f(kw,3)+" kW ("+f(kw/0.746,1)+" hp), "+poles+"-pole, "+f(V,0)+" V, "+f(fr,0)+" Hz","","Working:"];
  out.push("  Synchronous speed ns = 120 f / poles = 120 x "+f(fr,0)+" / "+poles+" = "+f(ns,0)+" rpm");
  out.push("  Slip s = (ns - n) / ns = ("+f(ns,0)+" - "+f(rpm,0)+") / "+f(ns,0)+" = "+f(slip,4)+" ("+f(slip*100,2)+"%, "+f(slipRpm,0)+" rpm below synchronous)");
  out.push("  Rotor frequency at rated load = s x f = "+f(slip*fr,3)+" Hz");
  out.push("  Rated shaft torque T = 9550 x kW / rpm = 9550 x "+f(kw,3)+" / "+f(rpm,0)+" = "+f(torque,2)+" Nm");
  out.push("  Electrical input at full load Pin = kW / efficiency = "+f(kw,3)+" / "+f(eff/100,3)+" = "+f(pin,3)+" kW");
  out.push("  Estimated full-load line current FLC = Pin x 1000 / (sqrt(3) x V x pf) = "+f(flc,2)+" A");
  out.push("  Apparent power at full load S = sqrt(3) V I = "+f(Math.sqrt(3)*V*flc/1000,2)+" kVA; reactive Q = "+f(pin*Math.tan(Math.acos(pf)),2)+" kVAR lagging");
  out.push("","At operating load "+f(loadPct,0)+"% (linear approximation — pf and efficiency fall at part load, so treat current as a floor):");
  out.push("  Shaft power approx "+f(kw*x,3)+" kW, torque approx "+f(torque*x,2)+" Nm, line current approx "+f(flc*x,2)+" A (plus magnetising current, which does not scale down)");
  out.push("","Starting comparison:");
  out.push("Method | Line starting current | Starting torque");
  out.push("DOL (direct-on-line) | "+f(dolI,2)+" x FLC = "+f(dolI*flc,1)+" A | "+f(dolT,2)+" x rated = "+f(dolT*torque,1)+" Nm");
  out.push("Star-delta (star phase) | DOL/3 = "+f(dolI*flc/3,1)+" A | DOL/3 = "+f(dolT*torque/3,1)+" Nm");
  out.push("  Star-delta cuts BOTH line current and torque to one-third during the star phase — the load must break away and accelerate on "+f(dolT*torque/3,1)+" Nm, and the changeover to delta should happen near full speed or a second current surge follows.");
  out.push("  Voltage dip on starting depends on supply fault level: dip % approx starting kVA / (starting kVA + fault kVA) x 100. DOL starting kVA here = sqrt(3) x "+f(V,0)+" x "+f(dolI*flc,1)+" / 1000 = "+f(Math.sqrt(3)*V*dolI*flc/1000,1)+" kVA; star phase one-third of that.");
  out.push("","Checks before choosing a starter:");
  out.push("  - Star-delta needs a delta-rated motor with all six winding ends available (e.g. 415 V delta nameplate). A 415 V star-only motor cannot use it.");
  out.push("  - High-inertia or high breakaway loads (loaded compressors, crushers) may stall in star; soft starter or VFD gives controlled torque instead.");
  out.push("  - Cable, contactor and overload sizing: use the Star-Delta Starter Sizing tool with this FLC, and Cable Sizing for the feeder.");
  out.push("Limits: FLC is estimated from pf/efficiency — the nameplate current governs protection settings. Part-load current, starting multiples and torque curves are datasheet values, not constants.");
  out.push("Disclaimer: preliminary calculation. Motor protection, starter selection and cable sizing must be verified by a licensed electrical engineer/electrician against the nameplate, datasheet and applicable standards before installation.");
  return out.join("\n");
 }});
