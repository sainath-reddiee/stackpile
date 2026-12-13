/* Stackpile tool: home-load-estimator (Electrical Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("home-load-estimator",{id:"home-load-estimator",cat:"Electrical Engineering",name:"Home Load Estimator & Sanctioned Load (India)",desc:"Estimate a home's connected load and maximum demand from an appliance list, apply a diversity factor, suggest a sanctioned load to apply for, and estimate monthly units and bill at YOUR tariff. Built for Indian homes (230 V single-phase default): lights, fans, AC, geyser, fridge, washing machine and the rest, line by line so nothing hides.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="hlList">Appliances, one per line: name, qty, watts each, hours/day, days/month</label><textarea id="hlList" rows="9">LED light, 10, 9, 6, 30\nCeiling fan, 4, 75, 14, 30\nAC 1.5 ton, 2, 1600, 8, 30\nRefrigerator, 1, 150, 24, 30\nGeyser, 1, 2000, 1, 30\nWashing machine, 1, 500, 1, 20\nTV, 1, 100, 6, 30\nWater pump, 1, 750, 1, 30</textarea></div></div><div class="row"><div><label class="f" for="hlDiv">Diversity factor (0-1)</label><input type="number" id="hlDiv" value="0.7" step="any"></div><div><label class="f" for="hlV">Supply voltage (V)</label><input type="number" id="hlV" value="230" step="any"></div><div><label class="f" for="hlPf">Overall power factor</label><input type="number" id="hlPf" value="0.9" step="any"></div></div><div class="row"><div><label class="f" for="hlTariff">Your tariff (Rs per unit/kWh) — replace with your DISCOM slab rate</label><input type="number" id="hlTariff" value="7" step="any"></div><div><label class="f" for="hlFixed">Fixed charge (Rs/month) — from your bill</label><input type="number" id="hlFixed" value="100" step="any"></div><div><label class="f" for="hlDuty">Taxes/duty on energy charge (%)</label><input type="number" id="hlDuty" value="0" step="any"></div></div><p class="mono">Watts are nameplate/typical running watts you enter — AC and fridge cycle on/off, so hours/day should be effective running hours. Tariff default Rs 7/unit is a labelled placeholder only: Indian tariffs are slab-based and vary by state/DISCOM, so enter your actual rate.</p>',
 noInput:true,
 run:function(){
  var listStr=($("hlList")&&$("hlList").value)||"";
  var div=parseFloat($("hlDiv").value),V=parseFloat($("hlV").value),pf=parseFloat($("hlPf").value);
  var tariff=parseFloat($("hlTariff").value),fixed=parseFloat($("hlFixed").value),duty=parseFloat($("hlDuty").value);
  if(!(div>0&&div<=1))throw new Error("Diversity factor must be above 0 and at most 1 (0.6-0.8 is common for a home; 1 means everything runs at once).");
  if(!(V>0))throw new Error("Supply voltage must be above 0 V (230 V single-phase is the Indian domestic default).");
  if(!(pf>0&&pf<=1))throw new Error("Overall power factor must be above 0 and at most 1.");
  if(!(tariff>=0)||!(fixed>=0)||!(duty>=0))throw new Error("Tariff, fixed charge and duty must be 0 or positive — copy them from your electricity bill.");
  function f(x,d){return Number(x).toFixed(d===undefined?2:d);}
  var items=[],bad=[];
  listStr.split(/\n/).forEach(function(line,idx){
    line=line.trim();if(!line)return;
    var p=line.split(",").map(function(s){return s.trim();});
    if(p.length!==5){bad.push("line "+(idx+1)+": \""+line+"\"");return;}
    var qty=parseFloat(p[1]),w=parseFloat(p[2]),h=parseFloat(p[3]),d=parseFloat(p[4]);
    if(!(qty>0)||!(w>=0)||!(h>=0&&h<=24)||!(d>=0&&d<=31)){bad.push("line "+(idx+1)+": \""+line+"\"");return;}
    items.push({name:p[0],qty:qty,w:w,h:h,d:d,conn:qty*w,units:qty*w*h*d/1000});
  });
  if(bad.length)throw new Error("Could not read "+bad.join("; ")+". Format per line: name, qty, watts each, hours/day (max 24), days/month (max 31).");
  if(!items.length)throw new Error("Add at least one appliance line: name, qty, watts each, hours/day, days/month.");
  var conn=items.reduce(function(s,i){return s+i.conn;},0);
  var units=items.reduce(function(s,i){return s+i.units;},0);
  var demand=conn*div,demandKw=demand/1000;
  var sanctioned=Math.ceil(demandKw*2)/2;if(sanctioned<1)sanctioned=1;
  var current=demand/(V*pf);
  var energy=units*tariff,bill=energy*(1+duty/100)+fixed;
  var out=["Home load estimate — "+f(V,0)+" V, diversity "+f(div,2)+", pf "+f(pf,2),"","Appliance table:","Appliance | Qty | W each | Connected W | h/day | days/mo | Units/month"];
  items.forEach(function(i){out.push(i.name+" | "+i.qty+" | "+f(i.w,0)+" | "+f(i.conn,0)+" | "+f(i.h,1)+" | "+f(i.d,0)+" | "+f(i.units,1));});
  out.push("","Connected load (everything on at once) = "+f(conn,0)+" W = "+f(conn/1000,3)+" kW");
  out.push("Maximum demand estimate = connected x diversity = "+f(conn,0)+" x "+f(div,2)+" = "+f(demand,0)+" W = "+f(demandKw,3)+" kW");
  out.push("Demand current at "+f(V,0)+" V, pf "+f(pf,2)+" = "+f(current,1)+" A (main MCB/isolator and service cable must carry this with margin — see Cable Sizing)");
  out.push("Suggested sanctioned load to apply for: "+f(sanctioned,1)+" kW (demand rounded up to next 0.5 kW; DISCOMs sanction in kW/kVA slabs and may round differently — applying well below real demand risks excess-demand penalties, well above raises fixed charges)");
  if(demandKw>7)out.push("Note: demand above roughly 7 kW usually means a three-phase connection in most Indian DISCOM areas — confirm the threshold with your DISCOM and balance loads across phases.");
  out.push("","Monthly energy estimate = "+f(units,1)+" units (kWh)");
  out.push("Bill estimate at YOUR inputs: energy "+f(units,1)+" x Rs "+f(tariff,2)+" = Rs "+f(energy,0)+(duty>0?", plus "+f(duty,1)+"% duty = Rs "+f(energy*(1+duty/100),0):"")+", plus fixed Rs "+f(fixed,0)+" = Rs "+f(bill,0)+" per month");
  out.push("Real bills use slab rates (first units cheaper), fuel surcharge, meter rent and seasonal use — treat this as a planning estimate and re-run with your slab-average rate from a recent bill (total bill / units).");
  var top=items.slice().sort(function(a,b){return b.units-a.units;}).slice(0,3);
  out.push("","Biggest energy users: "+top.map(function(i){return i.name+" ("+f(i.units,0)+" units, "+f(i.units/units*100,0)+"%)";}).join(", ")+". Cutting hours or watts there moves the bill most — see Energy Audit for LED/BLDC savings.");
  out.push("Limits: diversity is a judgement, not a measurement; motor/AC starting currents, inverter/UPS charging and future appliances are not included. Fridge/AC units depend on thermostat cycling and season.");
  out.push("Disclaimer: preliminary estimate for planning and sanctioned-load application discussion. Final sanctioned load, wiring, MCB and earthing must be verified by a licensed electrician and your DISCOM's rules before installation.");
  return out.join("\n");
 }});
