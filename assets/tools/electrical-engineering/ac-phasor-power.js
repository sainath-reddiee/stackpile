/* Stackpile tool: ac-phasor-power (Electrical Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("ac-phasor-power",{id:"ac-phasor-power",cat:"Electrical Engineering",name:"AC Phasor, Power & PF Correction (R-L-C)",desc:"Full single-phase AC analysis of an R-L-C load, series or parallel: XL, XC, impedance as a phasor (magnitude and angle), current, power factor with lag/lead, P/Q/S power triangle, series/parallel resonance frequency and Q factor, and the shunt capacitor (kVAR and microfarads) needed to correct to a target power factor. India defaults 230 V, 50 Hz — all editable.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="acMode">Connection</label><select id="acMode"><option value="series">Series R-L-C</option><option value="parallel">Parallel R || L || C</option></select></div><div><label class="f" for="acV">Supply voltage V (V rms)</label><input type="number" id="acV" value="230" step="any"></div><div><label class="f" for="acF">Frequency f (Hz)</label><input type="number" id="acF" value="50" step="any"></div></div><div class="row"><div><label class="f" for="acR">Resistance R (ohm)</label><input type="number" id="acR" value="30" step="any"></div><div><label class="f" for="acL">Inductance L (mH, 0 = none)</label><input type="number" id="acL" value="100" step="any"></div><div><label class="f" for="acC">Capacitance C (uF, 0 = none)</label><input type="number" id="acC" value="50" step="any"></div><div><label class="f" for="acPfT">Target PF for correction (0-1)</label><input type="number" id="acPfT" value="0.95" step="any"></div></div><p class="mono">Series: R, L, C in one loop. Parallel: each branch sits across the full supply. Set L or C to 0 to remove that element. Correction capacitor is a shunt capacitor across the supply terminals.</p>',
 noInput:true,
 run:function(){
  var mode=($("acMode")&&$("acMode").value)||"series";
  var V=parseFloat($("acV").value),fr=parseFloat($("acF").value),R=parseFloat($("acR").value);
  var LmH=parseFloat($("acL").value),CuF=parseFloat($("acC").value),pfT=parseFloat($("acPfT").value);
  if(!(V>0))throw new Error("Supply voltage must be above 0 V.");
  if(!(fr>0))throw new Error("Frequency must be above 0 Hz (India grid default is 50 Hz).");
  if(!(R>0))throw new Error("Resistance R must be above 0 ohm — a pure L or pure C load draws no real power and PF correction is undefined.");
  if(!(LmH>=0)||!(CuF>=0))throw new Error("L and C must be 0 (element absent) or positive. L is in millihenries, C in microfarads.");
  if(!(pfT>0&&pfT<=1))throw new Error("Target power factor must be above 0 and at most 1, e.g. 0.95.");
  function f(x,d){return Number(x).toFixed(d===undefined?4:d);}
  var w=2*Math.PI*fr,L=LmH/1000,C=CuF/1e6;
  var XL=L>0?w*L:0,XC=C>0?1/(w*C):0;
  var I,P,Q,S,pf,phiDeg,Zmag,notes=[];
  notes.push("Angular frequency w = 2 x pi x f = "+f(w,3)+" rad/s");
  notes.push("XL = wL = "+(L>0?f(XL)+" ohm":"— (no inductor)"));
  notes.push("XC = 1/(wC) = "+(C>0?f(XC)+" ohm":"— (no capacitor)"));
  if(mode==="series"){
    var X=XL-XC;Zmag=Math.hypot(R,X);I=V/Zmag;pf=R/Zmag;
    phiDeg=Math.atan2(X,R)*180/Math.PI;P=I*I*R;Q=I*I*X;S=V*I;
    notes.push("Net reactance X = XL - XC = "+f(X)+" ohm ("+(X>0?"inductive":X<0?"capacitive":"resistive — at resonance")+")");
    notes.push("Impedance phasor Z = R + jX = "+f(R,3)+" + j("+f(X)+") ohm = "+f(Zmag)+" ohm at angle "+f(phiDeg,2)+" degrees");
    notes.push("Current I = V / |Z| = "+f(V,3)+" / "+f(Zmag)+" = "+f(I)+" A (lags V by "+f(phiDeg,2)+" degrees if positive)");
    notes.push("Component voltages: VR = "+f(I*R)+" V, VL = "+f(I*XL)+" V, VC = "+f(I*XC)+" V — VL/VC can exceed the supply near resonance; check component voltage ratings.");
  }else{
    var IR=V/R,IL=XL>0?V/XL:0,IC=XC>0?V/XC:0,Iq=IL-IC;
    I=Math.hypot(IR,Iq);pf=IR/I;phiDeg=Math.atan2(Iq,IR)*180/Math.PI;
    P=V*IR;Q=V*Iq;S=V*I;Zmag=V/I;
    notes.push("Branch currents: IR = V/R = "+f(IR)+" A (in phase), IL = "+f(IL)+" A (lags 90 deg), IC = "+f(IC)+" A (leads 90 deg)");
    notes.push("Net reactive current = IL - IC = "+f(Iq)+" A ("+(Iq>0?"inductive":Iq<0?"capacitive":"cancelled — at resonance")+")");
    notes.push("Total current phasor I = "+f(IR)+" - j("+f(Iq)+") A = "+f(I)+" A at "+f(-phiDeg,2)+" degrees to V; equivalent |Z| = V/I = "+f(Zmag)+" ohm");
  }
  var lagLead=Math.abs(Q)<1e-9?"unity":(Q>0?"lagging (inductive)":"leading (capacitive)");
  var out=["AC phasor & power — "+mode+" R-L-C, "+f(V,3)+" V, "+f(fr,3)+" Hz, R="+f(R,3)+" ohm, L="+f(LmH,3)+" mH, C="+f(CuF,3)+" uF","","Working:"];
  notes.forEach(function(n){out.push("  "+n);});
  out.push("","Results:");
  out.push("  Impedance magnitude |Z| = "+f(Zmag)+" ohm, phase angle phi = "+f(phiDeg,2)+" degrees");
  out.push("  Line current I = "+f(I)+" A");
  out.push("  Power factor pf = cos(phi) = "+f(pf)+" "+lagLead);
  out.push("  Real power      P = V I pf = "+f(P,2)+" W");
  out.push("  Reactive power  Q = V I sin(phi) = "+f(Q,2)+" VAR ("+(Q>=0?"absorbed by inductance":"supplied by capacitance")+")");
  out.push("  Apparent power  S = V I = "+f(S,2)+" VA  (check: sqrt(P^2+Q^2) = "+f(Math.hypot(P,Q),2)+" VA)");
  if(L>0&&C>0){
    var f0=1/(2*Math.PI*Math.sqrt(L*C)),X0=2*Math.PI*f0*L;
    var Qfac=mode==="series"?X0/R:R/X0;
    out.push("","Resonance:");
    out.push("  f0 = 1 / (2 pi sqrt(LC)) = "+f(f0,3)+" Hz ("+(Math.abs(f0-fr)<0.5?"you are essentially AT resonance at this supply frequency":f0>fr?"above the supply frequency — net capacitive below f0 in series":"below the supply frequency")+")");
    out.push("  Reactance at resonance X0 = "+f(X0)+" ohm; quality factor Q = "+f(Qfac,3)+" ("+(mode==="series"?"X0/R, voltage magnification":"R/X0, current magnification")+")");
    out.push("  Bandwidth approx f0/Q = "+f(f0/Qfac,3)+" Hz");
  }else{
    out.push("","Resonance: needs both L and C present — one of them is 0, so there is no resonant frequency.");
  }
  out.push("","Power-factor correction to pf = "+f(pfT,3)+" (shunt capacitor across supply):");
  if(Q<=0){
    out.push("  Load is already "+lagLead+" — a shunt capacitor would make PF worse. If leading PF must be corrected, a shunt inductor (reactor) is used instead; that sizing is outside this tool.");
  }else if(pf>=pfT){
    out.push("  Present pf "+f(pf)+" already meets the target "+f(pfT,3)+"; no capacitor needed.");
  }else{
    var Qc=P*(Math.tan(Math.acos(pf))-Math.tan(Math.acos(pfT)));
    var Ccorr=Qc/(w*V*V),Iafter=P/(V*pfT);
    out.push("  Qc = P x (tan(phi1) - tan(phi2)) = "+f(P,2)+" x ("+f(Math.tan(Math.acos(pf)),4)+" - "+f(Math.tan(Math.acos(pfT)),4)+") = "+f(Qc,2)+" VAR ("+f(Qc/1000,4)+" kVAR)");
    out.push("  Capacitor C = Qc / (w V^2) = "+f(Ccorr*1e6,3)+" uF at "+f(V,3)+" V, "+f(fr,3)+" Hz (choose a standard AC-rated capacitor at or above this, with voltage rating above supply peak plus margin)");
    out.push("  Line current after correction = P / (V x pf_target) = "+f(Iafter)+" A, down from "+f(I)+" A ("+f((1-Iafter/I)*100,1)+"% reduction; real power P is unchanged)");
    out.push("  Note: fixed capacitors over-correct at light load and can resonate with supply inductance/harmonics — real installations use stepped APFC panels with detuning reactors where needed.");
  }
  out.push("","Limits: single-phase sinusoidal steady state, ideal L/C (no ESR, no saturation, no harmonics). Three-phase or distorted loads need a different analysis — see Harmonics & THD.");
  out.push("Disclaimer: preliminary calculation. Capacitor banks, resonance and protection must be verified by a licensed electrical engineer/electrician before installation; capacitors store charge after switch-off.");
  return out.join("\n");
 }});
