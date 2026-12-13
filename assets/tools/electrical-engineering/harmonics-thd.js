/* Stackpile tool: harmonics-thd (Electrical Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("harmonics-thd",{id:"harmonics-thd",cat:"Electrical Engineering",name:"Harmonics, THD, TDD & Neutral Loading",desc:"Turn a measured harmonic current spectrum into the numbers that matter: current THD, TDD against maximum demand current, true RMS current, distortion power factor and true PF, per-harmonic amps with sequence (positive/negative/zero), and triplen neutral loading in a three-phase four-wire system. Enter the spectrum from your power-quality meter — nothing is assumed for you.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="hmI1">Fundamental current I1 (A)</label><input type="number" id="hmI1" value="100" step="any"></div><div><label class="f" for="hmIl">Max demand current IL for TDD (A, 0 = use I1)</label><input type="number" id="hmIl" value="0" step="any"></div><div><label class="f" for="hmPf">Displacement PF (fundamental)</label><input type="number" id="hmPf" value="0.95" step="any"></div><div><label class="f" for="hmNeu">Fundamental neutral current from imbalance (A)</label><input type="number" id="hmNeu" value="0" step="any"></div></div><div class="row"><div><label class="f" for="hmSpec">Harmonic spectrum, one per line: order, % of fundamental</label><textarea id="hmSpec" rows="7">3, 20\n5, 15\n7, 10\n9, 5\n11, 6\n13, 4</textarea></div></div><p class="mono">Spectrum format is the % -of-fundamental reading most PQ meters report. Default spectrum is illustrative only — replace it with measured values. Neutral estimate assumes a balanced three-phase four-wire load plus the imbalance current you enter.</p>',
 noInput:true,
 run:function(){
  var I1=parseFloat($("hmI1").value),ILin=parseFloat($("hmIl").value);
  var dpf=parseFloat($("hmPf").value),neuFund=parseFloat($("hmNeu").value);
  var specStr=($("hmSpec")&&$("hmSpec").value)||"";
  if(!(I1>0))throw new Error("Fundamental current I1 must be above 0 A.");
  if(!(ILin>=0))throw new Error("Maximum demand current IL must be 0 (use I1) or a positive current in amps.");
  if(!(dpf>0&&dpf<=1))throw new Error("Displacement power factor must be above 0 and at most 1.");
  if(!(neuFund>=0))throw new Error("Fundamental neutral (imbalance) current must be 0 or positive amps.");
  function f(x,d){return Number(x).toFixed(d===undefined?3:d);}
  var harm=[],bad=[];
  specStr.split(/\n/).forEach(function(line,idx){
    line=line.trim();if(!line)return;
    var p=line.split(/[,:]/).map(function(s){return s.trim();});
    var order=parseInt(p[0],10),pct=parseFloat(p[1]);
    if(p.length!==2||!(order>=2)||!(pct>=0)){bad.push("line "+(idx+1)+": \""+line+"\"");return;}
    harm.push({h:order,pct:pct,amps:I1*pct/100});
  });
  if(bad.length)throw new Error("Could not read "+bad.join("; ")+". Format per line: harmonic order, percent of fundamental — e.g. \"5, 15\". Orders start at 2.");
  if(!harm.length)throw new Error("Add at least one harmonic line, e.g. \"5, 15\" for a 5th harmonic at 15% of fundamental.");
  harm.sort(function(a,b){return a.h-b.h;});
  var sumSq=harm.reduce(function(s,x){return s+x.amps*x.amps;},0);
  var thd=Math.sqrt(sumSq)/I1,irms=Math.sqrt(I1*I1+sumSq);
  var IL=ILin>0?ILin:I1,tdd=Math.sqrt(sumSq)/IL;
  var distPf=1/Math.sqrt(1+thd*thd),truePf=dpf*distPf;
  var triplen=harm.filter(function(x){return x.h%3===0;});
  var neuTrip=3*Math.sqrt(triplen.reduce(function(s,x){return s+x.amps*x.amps;},0));
  var neuTot=Math.sqrt(neuTrip*neuTrip+neuFund*neuFund);
  function seq(h){return h%3===0?"zero (triplen)":(h%3===1?"positive":"negative");}
  var out=["Harmonics analysis — I1 = "+f(I1,2)+" A, displacement PF "+f(dpf,3),"","Spectrum table:","Order | % of I1 | Amps | Sequence | Effect"];
  harm.forEach(function(x){
    var eff=x.h%3===0?"adds in neutral":(x.h%3===2?"reverse torque/heating in motors":"heating, extra losses");
    out.push(x.h+" | "+f(x.pct,2)+"% | "+f(x.amps,2)+" A | "+seq(x.h)+" | "+eff);
  });
  out.push("","Working:");
  out.push("  THD-I = sqrt(sum of Ih^2) / I1 = "+f(Math.sqrt(sumSq),2)+" / "+f(I1,2)+" = "+f(thd*100,2)+"%");
  out.push("  TDD = sqrt(sum of Ih^2) / IL = "+f(Math.sqrt(sumSq),2)+" / "+f(IL,2)+" = "+f(tdd*100,2)+"%"+(ILin>0?" (IL = maximum demand current you entered)":" (IL taken as I1, so TDD = THD here; for compliance, IL is the maximum demand load current, usually a 15/30-min demand at the point of common coupling)"));
  out.push("  True RMS current = sqrt(I1^2 + sum Ih^2) = "+f(irms,2)+" A ("+f((irms/I1-1)*100,2)+"% above fundamental — cables, breakers and transformers heat on RMS, and transformer eddy losses rise faster still with harmonic order)");
  out.push("  Distortion PF = 1/sqrt(1+THD^2) = "+f(distPf,4)+"; true PF = displacement PF x distortion PF = "+f(dpf,3)+" x "+f(distPf,4)+" = "+f(truePf,4));
  out.push("  Capacitor correction alone cannot fix distortion PF — it corrects displacement only, and undetuned capacitors can resonate with harmonic currents. See AC Phasor & Power for displacement correction.");
  out.push("","Neutral loading (balanced 3-phase 4-wire assumption):");
  if(triplen.length){
    out.push("  Triplen harmonics present: "+triplen.map(function(x){return x.h+"th ("+f(x.amps,2)+" A/phase)";}).join(", "));
    out.push("  Neutral triplen current = 3 x sqrt(sum of triplen Ih^2) = "+f(neuTrip,2)+" A — triplens from all three phases add in the neutral instead of cancelling.");
  }else{
    out.push("  No triplen (3rd, 9th, 15th...) harmonics in this spectrum, so balanced-load neutral current from harmonics is approx 0 A.");
  }
  out.push("  Total neutral approx sqrt(triplen^2 + imbalance^2) = sqrt("+f(neuTrip,2)+"^2 + "+f(neuFund,2)+"^2) = "+f(neuTot,2)+" A = "+f(neuTot/irms*100,1)+"% of phase RMS current"+(neuTot>irms?" — NEUTRAL EXCEEDS PHASE CURRENT: neutral must be sized at least for this, a common failure with single-phase electronic loads.":""));
  out.push("","Compliance note: THD at light load looks alarming while TDD stays modest, which is why IEEE 519-style limits are written as TDD at the PCC with limits depending on the short-circuit ratio Isc/IL, plus individual harmonic limits. Compare your TDD and per-order values against the standard and utility requirements that apply to your connection — this tool does not certify compliance.");
  out.push("Limits: current spectrum only (voltage THD depends on source impedance); phases assumed balanced for neutral; interharmonics and time variation not included.");
  out.push("Disclaimer: preliminary analysis from the spectrum you entered. Harmonic mitigation (detuned APFC, passive/active filters, transformer derating/K-factor, neutral sizing) must be designed and verified by a licensed electrical engineer with site measurements.");
  return out.join("\n");
 }});
