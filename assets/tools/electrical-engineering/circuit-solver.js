/* Stackpile tool: circuit-solver (Electrical Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("circuit-solver",{id:"circuit-solver",cat:"Electrical Engineering",name:"Resistor Circuit Solver (Series / Parallel / Mixed)",desc:"Solve a DC resistor network properly, not just Ohm's law for one resistor: series, parallel, or a mixed network (R1 in series with a parallel bank R2/R3/R4, then R5), with equivalent resistance, total current, a branch voltage/current/power table for every resistor, and Kirchhoff KVL/KCL checks printed so you can verify the working.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="csMode">Topology</label><select id="csMode"><option value="mixed">Mixed: R1 + (R2 || R3 || R4) + R5</option><option value="series">Series: R1+R2+R3+R4+R5</option><option value="parallel">Parallel: R1 || R2 || R3 || R4 || R5</option></select></div><div><label class="f" for="csVs">Source voltage Vs (V)</label><input type="number" id="csVs" value="12" step="any"></div></div><div class="row"><div><label class="f" for="csR1">R1 (ohm)</label><input type="number" id="csR1" value="10" step="any"></div><div><label class="f" for="csR2">R2 (ohm)</label><input type="number" id="csR2" value="20" step="any"></div><div><label class="f" for="csR3">R3 (ohm)</label><input type="number" id="csR3" value="30" step="any"></div><div><label class="f" for="csR4">R4 (ohm, 0 = omit)</label><input type="number" id="csR4" value="0" step="any"></div><div><label class="f" for="csR5">R5 (ohm)</label><input type="number" id="csR5" value="5" step="any"></div></div><p class="mono">Mixed mode: R1 and R5 are series arms (0 allowed), R2 and R3 form the parallel bank, R4 joins the bank only if above 0. Series/parallel modes use every resistor above 0.</p>',
 noInput:true,
 run:function(){
  var mode=($("csMode")&&$("csMode").value)||"mixed";
  var Vs=parseFloat($("csVs").value);
  var R=[1,2,3,4,5].map(function(i){return parseFloat($("csR"+i).value);});
  if(!(Vs>0))throw new Error("Source voltage Vs must be above 0 V.");
  for(var i=0;i<5;i++){if(!(R[i]>=0)||!isFinite(R[i]))throw new Error("R"+(i+1)+" must be 0 (omit) or a positive resistance in ohms.");}
  function f(x,d){return Number(x).toFixed(d===undefined?4:d);}
  var rows=[],Req,Itot,notes=[];
  if(mode==="series"){
    var used=R.map(function(r,i){return{r:r,n:"R"+(i+1)};}).filter(function(x){return x.r>0;});
    if(used.length<1)throw new Error("Series mode needs at least one resistor above 0 ohm.");
    Req=used.reduce(function(s,x){return s+x.r;},0);Itot=Vs/Req;
    notes.push("Series: Req = "+used.map(function(x){return x.n;}).join(" + ")+" = "+f(Req)+" ohm");
    notes.push("Same current everywhere: I = Vs / Req = "+f(Vs,3)+" / "+f(Req)+" = "+f(Itot)+" A");
    used.forEach(function(x){rows.push([x.n,x.r,Itot*x.r,Itot,Itot*Itot*x.r]);});
  }else if(mode==="parallel"){
    var used2=R.map(function(r,i){return{r:r,n:"R"+(i+1)};}).filter(function(x){return x.r>0;});
    if(used2.length<2)throw new Error("Parallel mode needs at least two resistors above 0 ohm. For a single resistor use the Ohm's Law tool in Utilities.");
    var G=used2.reduce(function(s,x){return s+1/x.r;},0);Req=1/G;Itot=Vs/Req;
    notes.push("Parallel: 1/Req = "+used2.map(function(x){return "1/"+x.n;}).join(" + ")+" = "+f(G,6)+" S, so Req = "+f(Req)+" ohm");
    notes.push("Same voltage everywhere: each branch sees "+f(Vs,3)+" V; total I = Vs / Req = "+f(Itot)+" A");
    used2.forEach(function(x){var I=Vs/x.r;rows.push([x.n,x.r,Vs,I,Vs*I]);});
  }else{
    if(!(R[1]>0)||!(R[2]>0))throw new Error("Mixed mode needs R2 and R3 above 0 ohm — they form the parallel bank. R1/R5 may be 0, R4 is optional.");
    var bank=[{r:R[1],n:"R2"},{r:R[2],n:"R3"}];if(R[3]>0)bank.push({r:R[3],n:"R4"});
    var G2=bank.reduce(function(s,x){return s+1/x.r;},0),Rbank=1/G2;
    Req=R[0]+Rbank+R[4];Itot=Vs/Req;
    var Vbank=Itot*Rbank;
    notes.push("Step 1 — parallel bank: 1/Rbank = "+bank.map(function(x){return "1/"+f(x.r,3);}).join(" + ")+" = "+f(G2,6)+" S, so Rbank = "+f(Rbank)+" ohm");
    notes.push("Step 2 — equivalent: Req = R1 + Rbank + R5 = "+f(R[0],3)+" + "+f(Rbank)+" + "+f(R[4],3)+" = "+f(Req)+" ohm");
    notes.push("Step 3 — total current: I = Vs / Req = "+f(Vs,3)+" / "+f(Req)+" = "+f(Itot)+" A");
    notes.push("Step 4 — bank voltage: Vbank = I x Rbank = "+f(Itot)+" x "+f(Rbank)+" = "+f(Vbank)+" V (this is the voltage across each bank branch)");
    if(R[0]>0)rows.push(["R1 (series)",R[0],Itot*R[0],Itot,Itot*Itot*R[0]]);
    bank.forEach(function(x){var I=Vbank/x.r;rows.push([x.n+" (bank)",x.r,Vbank,I,Vbank*I]);});
    if(R[4]>0)rows.push(["R5 (series)",R[4],Itot*R[4],Itot,Itot*Itot*R[4]]);
  }
  var Ptot=Vs*Itot,sumP=rows.reduce(function(s,r){return s+r[4];},0);
  var out=["Resistor circuit solver — "+mode+" topology, Vs = "+f(Vs,3)+" V (DC, ideal source, no internal resistance)","","Working:"];
  notes.forEach(function(n){out.push("  "+n);});
  out.push("","Equivalent resistance Req = "+f(Req)+" ohm");
  out.push("Total current from source I = "+f(Itot)+" A");
  out.push("Total power delivered P = Vs x I = "+f(Ptot)+" W","","Branch table:","Resistor | R (ohm) | V across (V) | I through (A) | P dissipated (W)");
  rows.forEach(function(r){out.push(r[0]+" | "+f(r[1],3)+" | "+f(r[2])+" | "+f(r[3])+" | "+f(r[4]));});
  out.push("","Kirchhoff checks:");
  if(mode==="series"){var sv=rows.reduce(function(s,r){return s+r[2];},0);out.push("  KVL: sum of resistor voltages = "+f(sv)+" V, source = "+f(Vs,3)+" V, residual = "+f(Math.abs(sv-Vs),6)+" V");}
  if(mode==="parallel"){var si=rows.reduce(function(s,r){return s+r[3];},0);out.push("  KCL: sum of branch currents = "+f(si)+" A, source current = "+f(Itot)+" A, residual = "+f(Math.abs(si-Itot),6)+" A");}
  if(mode==="mixed"){
    var vSeries=rows.filter(function(r){return r[0].indexOf("series")>-1;}).reduce(function(s,r){return s+r[2];},0);
    var vBank=rows.filter(function(r){return r[0].indexOf("bank")>-1;})[0][2];
    var iBank=rows.filter(function(r){return r[0].indexOf("bank")>-1;}).reduce(function(s,r){return s+r[3];},0);
    out.push("  KVL: V(R1)+V(bank)+V(R5) = "+f(vSeries+vBank)+" V vs source "+f(Vs,3)+" V, residual = "+f(Math.abs(vSeries+vBank-Vs),6)+" V");
    out.push("  KCL at bank node: sum of bank branch currents = "+f(iBank)+" A vs current entering bank = "+f(Itot)+" A, residual = "+f(Math.abs(iBank-Itot),6)+" A");
  }
  out.push("  Power balance: sum of branch powers = "+f(sumP)+" W vs Vs x I = "+f(Ptot)+" W, residual = "+f(Math.abs(sumP-Ptot),6)+" W");
  var hot=rows.slice().sort(function(a,b){return b[4]-a[4];})[0];
  out.push("","Hottest resistor: "+hot[0]+" dissipates "+f(hot[4])+" W — its wattage rating must exceed this with margin (a common rule is at least 2x for reliability).");
  out.push("","Limits: DC resistive only. No source internal resistance, wire resistance, temperature coefficient, or reactive (L/C) parts — for AC use the AC Phasor & Power tool.");
  out.push("Disclaimer: preliminary calculation for study/design checking. Verify against the actual circuit and component ratings; for mains or safety-critical work, have a licensed electrician/engineer verify before energising.");
  return out.join("\n");
 }});
