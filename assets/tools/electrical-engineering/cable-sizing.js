/* Stackpile tool: cable-sizing (Electrical Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("cable-sizing",{id:"cable-sizing",cat:"Electrical Engineering",name:"Cable Sizing & Breaker Calculator (with Voltage Drop)",desc:"Size a copper or aluminium cable and its MCB/MCCB together, the way the rules require: load current from kW/pf/voltage, smallest standard size whose derated ampacity carries the load, voltage drop over the run checked against your limit, and a breaker rating that sits between load current and cable capacity (Ib <= In <= Iz). The ampacity table is shown and editable — replace it with your cable manufacturer's table for your installation method.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="cbKw">Load (kW)</label><input type="number" id="cbKw" value="7.5" step="any"></div><div><label class="f" for="cbPf">Power factor</label><input type="number" id="cbPf" value="0.9" step="any"></div><div><label class="f" for="cbPh">Supply</label><select id="cbPh"><option value="3">Three-phase 415 V</option><option value="1">Single-phase 230 V</option></select></div><div><label class="f" for="cbV">Voltage (V)</label><input type="number" id="cbV" value="415" step="any"></div></div><div class="row"><div><label class="f" for="cbLen">One-way run length (m)</label><input type="number" id="cbLen" value="50" step="any"></div><div><label class="f" for="cbMat">Conductor</label><select id="cbMat"><option value="cu">Copper</option><option value="al">Aluminium</option></select></div><div><label class="f" for="cbDerate">Derating factor (temp/grouping, 0-1)</label><input type="number" id="cbDerate" value="0.9" step="any"></div><div><label class="f" for="cbMaxDrop">Max voltage drop (%)</label><input type="number" id="cbMaxDrop" value="5" step="any"></div></div><div class="row"><div><label class="f" for="cbTable">Ampacity table you are using: size mm2:amps, comma separated (EDITABLE assumption — replace with manufacturer table for your cable type &amp; installation method)</label><textarea id="cbTable" rows="3">1.5:15, 2.5:21, 4:28, 6:36, 10:50, 16:66, 25:83, 35:103, 50:125, 70:160, 95:195, 120:225</textarea></div></div><p class="mono">Default table is an indicative PVC-insulated copper reference for illustration only — it is NOT a substitute for the manufacturer table / IS 732 / IEC 60364-5-52 values for your exact installation method, ambient temperature and grouping. Resistivity used: Cu 0.0175, Al 0.0282 ohm-mm2/m at 20 C (hot conductor drops more).</p>',
 noInput:true,
 run:function(){
  var kw=parseFloat($("cbKw").value),pf=parseFloat($("cbPf").value);
  var ph=parseInt(($("cbPh")&&$("cbPh").value)||"3",10),V=parseFloat($("cbV").value);
  var len=parseFloat($("cbLen").value),mat=($("cbMat")&&$("cbMat").value)||"cu";
  var derate=parseFloat($("cbDerate").value),maxDrop=parseFloat($("cbMaxDrop").value);
  var tableStr=($("cbTable")&&$("cbTable").value)||"";
  if(!(kw>0))throw new Error("Load must be above 0 kW.");
  if(!(pf>0&&pf<=1))throw new Error("Power factor must be above 0 and at most 1.");
  if(!(V>0))throw new Error("Voltage must be above 0 V (India defaults: 230 V single-phase, 415 V three-phase).");
  if(!(len>0))throw new Error("One-way run length must be above 0 m. Enter the route length one way — the return path is added by the formula.");
  if(!(derate>0&&derate<=1))throw new Error("Derating factor must be above 0 and at most 1 (1 = no derating; hot/grouped/buried runs are below 1).");
  if(!(maxDrop>0&&maxDrop<=25))throw new Error("Maximum voltage drop must be a sensible percent, e.g. 3-5%.");
  var sizes=[];
  tableStr.split(",").forEach(function(p){var m=p.trim().match(/^([\d.]+)\s*:\s*([\d.]+)$/);if(m)sizes.push({a:parseFloat(m[1]),iz:parseFloat(m[2])});});
  if(sizes.length<1)throw new Error("Ampacity table is empty or unreadable. Use size:amps pairs like 2.5:21, 4:28, 6:36 — from your cable manufacturer table.");
  sizes.sort(function(a,b){return a.a-b.a;});
  function f(x,d){return Number(x).toFixed(d===undefined?3:d);}
  var rho=mat==="al"?0.0282:0.0175;
  var Ib=ph===3?kw*1000/(Math.sqrt(3)*V*pf):kw*1000/(V*pf);
  var breakers=[6,10,16,20,25,32,40,50,63,80,100,125,160,200,250,315,400];
  var In=null;for(var i=0;i<breakers.length;i++){if(breakers[i]>=Ib){In=breakers[i];break;}}
  function drop(a){var dv=ph===3?Math.sqrt(3)*Ib*len*rho/a:2*Ib*len*rho/a;return{dv:dv,pct:dv/V*100};}
  var rows=sizes.map(function(s){var d=drop(s.a),izD=s.iz*derate;
    return{a:s.a,iz:s.iz,izD:izD,dv:d.dv,pct:d.pct,ampOk:izD>=Ib,protOk:In!==null&&In<=izD,dropOk:d.pct<=maxDrop};});
  var chosen=null;for(var j=0;j<rows.length;j++){if(rows[j].ampOk&&rows[j].protOk&&rows[j].dropOk){chosen=rows[j];break;}}
  var out=["Cable sizing — "+f(kw,3)+" kW, pf "+f(pf,3)+", "+(ph===3?"three-phase":"single-phase")+" "+f(V,0)+" V, "+f(len,1)+" m one-way, "+(mat==="al"?"aluminium":"copper")+"","","Working:"];
  out.push("  Load current Ib = "+(ph===3?"kW x 1000 / (sqrt(3) x V x pf)":"kW x 1000 / (V x pf)")+" = "+f(Ib,2)+" A");
  out.push("  Smallest standard breaker rating In >= Ib: "+(In===null?"none up to 400 A — this load needs a larger frame / parallel runs, engineered design required":f(In,0)+" A"));
  out.push("  Required derated ampacity: Iz(derated) >= In = "+(In===null?"—":f(In,0)+" A")+"  (rule: Ib <= In <= Iz, so the breaker protects the cable)");
  out.push("  Voltage drop (resistive, 20 C): "+(ph===3?"sqrt(3) x Ib x L x rho / A":"2 x Ib x L x rho / A")+", rho = "+rho+" ohm-mm2/m, limit "+f(maxDrop,2)+"% of "+f(V,0)+" V = "+f(V*maxDrop/100,2)+" V");
  out.push("","Size check table (using YOUR ampacity table above):","Size mm2 | Table Iz A | Derated Iz A | Drop V | Drop % | Ampacity | Breaker<=Iz | Drop");
  rows.forEach(function(r){out.push(f(r.a,1)+" | "+f(r.iz,0)+" | "+f(r.izD,1)+" | "+f(r.dv,2)+" | "+f(r.pct,2)+" | "+(r.ampOk?"OK":"FAIL")+" | "+(r.protOk?"OK":"FAIL")+" | "+(r.dropOk?"OK":"FAIL"));});
  out.push("");
  if(chosen){
    out.push("SELECTED: "+f(chosen.a,1)+" mm2 "+(mat==="al"?"aluminium":"copper")+" cable with "+f(In,0)+" A breaker (MCB/MCCB as applicable).");
    out.push("  Ib "+f(Ib,2)+" A <= In "+f(In,0)+" A <= derated Iz "+f(chosen.izD,1)+" A; voltage drop "+f(chosen.dv,2)+" V ("+f(chosen.pct,2)+"%) within "+f(maxDrop,2)+"% limit; load-end voltage approx "+f(V-chosen.dv,1)+" V.");
    var next=rows[rows.indexOf(chosen)+1];
    if(next)out.push("  One size up ("+f(next.a,1)+" mm2) would drop "+f(next.dv,2)+" V ("+f(next.pct,2)+"%) and run cooler — worth it on long runs, motor starting, or future load growth.");
  }else{
    out.push("NO SIZE IN YOUR TABLE SATISFIES ALL THREE CHECKS. Extend the ampacity table to larger sizes, split the load, shorten the run, or raise the drop limit only if your code/equipment allows it. Do not simply fit a bigger breaker — that breaks Ib <= In <= Iz and leaves the cable unprotected.");
  }
  out.push("","Still to verify for a real installation (not in this calculation):");
  out.push("  - Ampacity for the ACTUAL installation method (conduit, tray, buried, grouped) and ambient/soil temperature — edit the table above with manufacturer / IS 732 / IEC 60364-5-52 values.");
  out.push("  - Short-circuit withstand (I2t), earth-fault loop impedance and disconnection time, neutral sizing under harmonics, motor starting drop if applicable.");
  out.push("  - Breaker type/curve (B/C/D MCB, MCCB settings), discrimination with upstream protection, and local utility / CEA / state rules.");
  out.push("Disclaimer: preliminary sizing only, based on the ampacity table and assumptions shown. Verify against the cable manufacturer data and local code (IS 732 / IEC 60364 and applicable Indian Electricity Rules/CEA regulations); a licensed electrical engineer/electrician must verify before installation. Undersized cable or oversized breaker is a fire risk.");
  return out.join("\n");
 }});
