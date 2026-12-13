/* Stackpile tool: star-delta (Electrical Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("star-delta",{id:"star-delta",cat:"Electrical Engineering",name:"Star-Delta Starter Sizing (Contactor & Overload)",desc:"Size a star-delta starter from motor kW: full-load line current, phase voltage and current in star versus delta, star-phase starting current, and approximate main/delta/star contactor ratings and overload relay setting for both overload positions (line or phase circuit). India default 415 V three-phase, all inputs editable.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="sdKw">Motor shaft power (kW)</label><input type="number" id="sdKw" value="15" step="any"></div><div><label class="f" for="sdV">Line voltage (V)</label><input type="number" id="sdV" value="415" step="any"></div><div><label class="f" for="sdPf">Full-load power factor</label><input type="number" id="sdPf" value="0.85" step="any"></div><div><label class="f" for="sdEff">Efficiency (%)</label><input type="number" id="sdEff" value="90" step="any"></div></div><div class="row"><div><label class="f" for="sdDol">DOL starting current (x FLC)</label><input type="number" id="sdDol" value="6" step="any"></div><div><label class="f" for="sdMargin">Contactor sizing margin (x)</label><input type="number" id="sdMargin" value="1.0" step="any"></div><div><label class="f" for="sdOl">Overload relay position</label><select id="sdOl"><option value="phase">In phase (winding) circuit</option><option value="line">In line circuit</option></select></div></div><p class="mono">Motor must be delta-rated at line voltage with six winding ends brought out (e.g. 415 V delta nameplate). FLC here is estimated from kW/pf/efficiency — if the nameplate current differs, the nameplate governs; adjust pf/efficiency until FLC matches it, or scale settings by nameplate/estimated.</p>',
 noInput:true,
 run:function(){
  var kw=parseFloat($("sdKw").value),V=parseFloat($("sdV").value),pf=parseFloat($("sdPf").value);
  var eff=parseFloat($("sdEff").value),dol=parseFloat($("sdDol").value),margin=parseFloat($("sdMargin").value);
  var olPos=($("sdOl")&&$("sdOl").value)||"phase";
  if(!(kw>0))throw new Error("Motor power must be above 0 kW (kW = hp x 0.746).");
  if(!(V>0))throw new Error("Line voltage must be above 0 V (415 V three-phase is the Indian default).");
  if(!(pf>0&&pf<=1))throw new Error("Power factor must be above 0 and at most 1.");
  if(!(eff>0&&eff<100))throw new Error("Efficiency must be between 0 and 100%.");
  if(!(dol>=1))throw new Error("DOL starting multiple is typically 5-8x FLC — enter the datasheet value.");
  if(!(margin>=1&&margin<=2))throw new Error("Contactor margin must be between 1.0 and 2.0 (1.0 = exact calculated duty; many designers use 1.1-1.25).");
  function f(x,d){return Number(x).toFixed(d===undefined?2:d);}
  var pin=kw/(eff/100),flc=pin*1000/(Math.sqrt(3)*V*pf);
  var iPhase=flc/Math.sqrt(3);
  var std=[9,12,18,25,32,40,50,65,80,95,115,150,185,225,265,330,400];
  function pick(a){for(var i=0;i<std.length;i++){if(std[i]>=a)return std[i];}return null;}
  var mainDuty=iPhase,deltaDuty=iPhase,starDuty=flc/3;
  var out=["Star-delta starter sizing — "+f(kw,2)+" kW ("+f(kw/0.746,1)+" hp), "+f(V,0)+" V, pf "+f(pf,2)+", efficiency "+f(eff,0)+"%","","Working:"];
  out.push("  Input power Pin = kW/efficiency = "+f(pin,3)+" kW");
  out.push("  Full-load line current FLC = Pin x 1000 / (sqrt(3) x V x pf) = "+f(flc,2)+" A");
  out.push("","Star vs delta (running, at full load):");
  out.push("Connection | Phase voltage | Phase (winding) current | Line current");
  out.push("Delta (run) | "+f(V,0)+" V (= line) | FLC/sqrt(3) = "+f(iPhase,2)+" A | "+f(flc,2)+" A");
  out.push("Star (start) | V/sqrt(3) = "+f(V/Math.sqrt(3),0)+" V | = line current in star | starting: DOL/3 = "+f(dol*flc/3,1)+" A");
  out.push("  DOL starting line current would be "+f(dol,1)+" x FLC = "+f(dol*flc,1)+" A; star phase draws one-third of that, and starting torque is also one-third of DOL torque.");
  out.push("","Contactor duties (standard star-delta arrangement, margin x"+f(margin,2)+" applied to selection):");
  out.push("Contactor | Duty current | Select AC-3 rating at least");
  [["Main (line)",mainDuty],["Delta",deltaDuty],["Star",starDuty]].forEach(function(c){
    var need=c[1]*margin,p=pick(need);
    out.push(c[0]+" | "+f(c[1],2)+" A ("+f(c[1]/flc*100,0)+"% of FLC) | "+(p===null?"above 400 A frame — engineered selection":f(p,0)+" A (needs >= "+f(need,1)+" A)"));
  });
  out.push("  Main and delta contactors each carry winding (phase) current, 58% of FLC, in the usual arrangement where the overload sits in the phase circuit; the star contactor carries about 33% of FLC and only during starting. Confirm against your starter manufacturer's wiring diagram — arrangements differ.");
  out.push("","Overload relay setting:");
  if(olPos==="phase"){
    out.push("  Relay in PHASE circuit: set to FLC/sqrt(3) = 0.58 x "+f(flc,2)+" = "+f(iPhase,2)+" A. Choose a relay range covering this (setting near mid-range preferred).");
    out.push("  Warning: a relay set to full FLC in the phase circuit allows about 1.73x motor current before tripping — a classic star-delta commissioning error.");
  }else{
    out.push("  Relay in LINE circuit: set to FLC = "+f(flc,2)+" A. Choose a relay range covering this (setting near mid-range preferred).");
    out.push("  Note: with the relay in the line, main/delta contactor duties in some arrangements rise toward FLC — follow the starter manufacturer's table for that topology.");
  }
  out.push("  Set the star-delta timer so changeover happens when the motor is near full speed in star (often 5-15 s depending on inertia); early changeover causes a near-DOL surge, late changeover overheats the motor in star.");
  out.push("","Checks: six winding ends available and delta voltage rating correct; mechanical + electrical interlock between star and delta contactors; short-circuit protection (fuse/MCCB) coordinated with contactor/overload (type-2 coordination if required); cable sized for FLC and starting drop (see Cable Sizing).");
  out.push("Limits: FLC estimated, not nameplate; contactor frame list is illustrative AC-3 sizes — actual selection uses manufacturer utilisation category, ambient, duty cycles/hour and coordination tables.");
  out.push("Disclaimer: preliminary sizing only. Starter design, protection settings and commissioning must be verified by a licensed electrical engineer/electrician against the motor nameplate and manufacturer data before installation.");
  return out.join("\n");
 }});
