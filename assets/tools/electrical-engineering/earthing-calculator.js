/* Stackpile tool: earthing-calculator (Electrical Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("earthing-calculator",{id:"earthing-calculator",cat:"Electrical Engineering",name:"Earthing / Grounding Resistance Calculator",desc:"Estimate earth-electrode resistance from soil resistivity and rod geometry (Dwight formula), for a single rod and for parallel rods with a utilisation factor, check it against your target resistance, and see how many rods the target needs. Includes a soil-resistivity sensitivity table, because dry-season soil is where earthing designs fail.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="erRho">Soil resistivity rho (ohm-metre)</label><input type="number" id="erRho" value="100" step="any"></div><div><label class="f" for="erL">Rod/pipe length L (m)</label><input type="number" id="erL" value="3" step="any"></div><div><label class="f" for="erD">Rod/pipe diameter (mm)</label><input type="number" id="erD" value="40" step="any"></div></div><div class="row"><div><label class="f" for="erN">Number of rods in parallel</label><input type="number" id="erN" value="4" step="1"></div><div><label class="f" for="erEta">Utilisation factor eta (0-1)</label><input type="number" id="erEta" value="0.8" step="any"></div><div><label class="f" for="erTarget">Target resistance (ohm)</label><input type="number" id="erTarget" value="10" step="any"></div></div><p class="mono">Soil resistivity must be measured (Wenner 4-pin) at the site — 100 ohm-m is only an illustrative starting value; dry sand/rock can be 10x higher, wet clay far lower. Eta accounts for rods shielding each other: space rods at least one rod-length apart and eta around 0.8 is a planning figure; closer spacing lowers it.</p>',
 noInput:true,
 run:function(){
  var rho=parseFloat($("erRho").value),L=parseFloat($("erL").value),dmm=parseFloat($("erD").value);
  var n=parseInt($("erN").value,10),eta=parseFloat($("erEta").value),target=parseFloat($("erTarget").value);
  if(!(rho>0))throw new Error("Soil resistivity must be above 0 ohm-metre — measure it (Wenner method); do not design earthing on a guessed value.");
  if(!(L>0))throw new Error("Rod length must be above 0 m (common earth pipes/rods are 2.5-3 m).");
  if(!(dmm>0))throw new Error("Rod diameter must be above 0 mm (e.g. 40 mm GI pipe, 17-25 mm rod).");
  if(!(n>=1))throw new Error("Number of rods must be at least 1.");
  if(!(eta>0&&eta<=1))throw new Error("Utilisation factor eta must be above 0 and at most 1 (1 only for rods spaced far apart).");
  if(!(target>0))throw new Error("Target resistance must be above 0 ohm — take it from your applicable standard/installation requirement, not from this tool.");
  function f(x,d){return Number(x).toFixed(d===undefined?3:d);}
  var d=dmm/1000;
  if(8*L/d<=Math.E)throw new Error("Rod is too short/fat for the Dwight formula (needs 8L/d well above e). Check length in metres and diameter in millimetres.");
  function rodR(r){return r/(2*Math.PI*L)*(Math.log(8*L/d)-1);}
  var R1=rodR(rho),Rn=n===1?R1:R1/(n*eta);
  var needed=null;
  for(var m=1;m<=100;m++){var Rm=m===1?R1:R1/(m*eta);if(Rm<=target){needed=m;break;}}
  var out=["Earthing resistance estimate — rho "+f(rho,0)+" ohm-m, rod "+f(L,2)+" m x "+f(dmm,0)+" mm","","Working:"];
  out.push("  Dwight formula, single vertical rod: R = rho/(2 pi L) x [ln(8L/d) - 1]");
  out.push("  R1 = "+f(rho,0)+"/(2 pi x "+f(L,2)+") x [ln(8 x "+f(L,2)+"/"+f(d,3)+") - 1] = "+f(rho/(2*Math.PI*L),3)+" x "+f(Math.log(8*L/d)-1,3)+" = "+f(R1,2)+" ohm");
  out.push("  Parallel rods: Rn = R1 / (n x eta) = "+f(R1,2)+" / ("+n+" x "+f(eta,2)+") = "+f(Rn,2)+" ohm");
  out.push("","Result: "+n+" rod(s) give approx "+f(Rn,2)+" ohm against your target of "+f(target,2)+" ohm — "+(Rn<=target?"MEETS target on these assumptions":"DOES NOT meet target; more/longer electrodes or soil treatment needed")+".");
  out.push(needed===null?"  Even 100 rods at this eta do not reach the target in this soil — longer/deeper electrodes, a grid/ring, or engineered soil treatment is required; this is a design problem, not a rod-count problem."
    :"  Rods needed for target at eta "+f(eta,2)+": "+needed+" (giving approx "+f(needed===1?R1:R1/(needed*eta),2)+" ohm).");
  out.push("","Sensitivity to soil resistivity (same electrodes) — design for the dry season, not the monsoon:");
  out.push("Soil rho (ohm-m) | Single rod ohm | "+n+" rods ohm");
  [0.5,1,2,5].forEach(function(mult){var r=rho*mult,s=rodR(r);out.push(f(r,0)+" | "+f(s,2)+" | "+f(n===1?s:s/(n*eta),2));});
  out.push("","Design notes:");
  out.push("  - Length beats diameter: doubling L nearly halves R; doubling diameter helps only slightly (log term). Deep rods also reach permanently moist soil.");
  out.push("  - Space parallel rods at least one rod-length apart, bond them with an adequately sized earth conductor, and keep joints corrosion-proof and inspectable.");
  out.push("  - Resistance is only one criterion: fault-current capacity, step/touch voltage, lightning, and coordination with RCD/MCB disconnection all govern a real design (IS 3043 / IEC 60364 context).");
  out.push("  - Measure after installation with an earth tester, and re-measure periodically — corrosion and drying soil raise resistance over time. Chemical/charcoal-salt pits need maintenance and environmental care.");
  out.push("Limits: uniform-soil Dwight model; layered soil, nearby buried metal, and seasonal moisture change real values substantially. Eta is a planning factor, not a measured interaction.");
  out.push("Disclaimer: preliminary estimate only. Earthing is a life-safety system — design, installation and testing must be done/verified by a licensed electrical engineer/electrician to the applicable standard before energising.");
  return out.join("\n");
 }});
