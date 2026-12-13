/* Stackpile tool: energy-audit (Electrical Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("energy-audit",{id:"energy-audit",cat:"Electrical Engineering",name:"Energy Audit & Savings Calculator (LED / BLDC)",desc:"Audit appliances by hours of use: annual kWh, cost at your tariff and CO2 at your emission factor, then a replacement scenario (LED for tube lights, BLDC for induction fans, efficient AC and so on) with kWh, rupee and CO2 savings and simple payback on your investment. Every rate is your input — defaults are labelled placeholders, never presented as your DISCOM tariff.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="enList">Appliances, one per line: name, qty, watts now, hours/day, days/year, replacement watts (0 = keep)</label><textarea id="enList" rows="7">Tube light, 6, 36, 8, 300, 18\nCeiling fan, 4, 75, 14, 300, 28\nAC, 2, 1600, 8, 200, 1200\nRefrigerator, 1, 150, 24, 365, 0\nGeyser, 1, 2000, 1, 200, 0</textarea></div></div><div class="row"><div><label class="f" for="enTariff">Your tariff (Rs/kWh) — from your bill</label><input type="number" id="enTariff" value="7" step="any"></div><div><label class="f" for="enCo2">CO2 factor (kg per kWh) — your grid factor</label><input type="number" id="enCo2" value="0.7" step="any"></div><div><label class="f" for="enInvest">Replacement investment (Rs total)</label><input type="number" id="enInvest" value="20000" step="any"></div></div><p class="mono">Defaults are labelled placeholders: Rs 7/kWh and 0.7 kg CO2/kWh are illustrative only — replace with your DISCOM slab-average rate and the emission factor you report against. Replacement watts are the new appliance rating (e.g. 28 W BLDC fan, 18 W LED batten); hours are effective running hours (AC/fridge cycle).</p>',
 noInput:true,
 run:function(){
  var listStr=($("enList")&&$("enList").value)||"";
  var tariff=parseFloat($("enTariff").value),co2f=parseFloat($("enCo2").value),invest=parseFloat($("enInvest").value);
  if(!(tariff>=0))throw new Error("Tariff must be 0 or positive Rs/kWh — use your slab-average rate (bill total / units) from a recent bill.");
  if(!(co2f>=0))throw new Error("CO2 factor must be 0 or positive kg/kWh, from the grid factor you report against.");
  if(!(invest>=0))throw new Error("Investment must be 0 or positive rupees (total cost of the replacements).");
  function f(x,d){return Number(x).toFixed(d===undefined?1:d);}
  var items=[],bad=[];
  listStr.split(/\n/).forEach(function(line,idx){
    line=line.trim();if(!line)return;
    var p=line.split(",").map(function(s){return s.trim();});
    if(p.length!==6){bad.push("line "+(idx+1)+": \""+line+"\"");return;}
    var qty=parseFloat(p[1]),w=parseFloat(p[2]),h=parseFloat(p[3]),d=parseFloat(p[4]),rw=parseFloat(p[5]);
    if(!(qty>0)||!(w>=0)||!(h>=0&&h<=24)||!(d>=0&&d<=366)||!(rw>=0)){bad.push("line "+(idx+1)+": \""+line+"\"");return;}
    var kwh=qty*w*h*d/1000,kwNew=rw>0?qty*rw*h*d/1000:kwh;
    items.push({name:p[0],qty:qty,w:w,h:h,d:d,rw:rw,kwh:kwh,kwNew:kwNew,save:kwh-kwNew});
  });
  if(bad.length)throw new Error("Could not read "+bad.join("; ")+". Format: name, qty, watts now, hours/day (max 24), days/year (max 366), replacement watts (0 = keep).");
  if(!items.length)throw new Error("Add at least one appliance line.");
  var tot=items.reduce(function(s,i){return s+i.kwh;},0);
  var totNew=items.reduce(function(s,i){return s+i.kwNew;},0);
  var save=tot-totNew,saveRs=save*tariff,saveCo2=save*co2f;
  var out=["Energy audit — tariff Rs "+f(tariff,2)+"/kWh, CO2 factor "+f(co2f,3)+" kg/kWh (both your inputs)","","Appliance table:","Appliance | Qty | W now -> W new | h/day | days/yr | kWh/yr now | kWh/yr new | Saved kWh"];
  items.forEach(function(i){out.push(i.name+" | "+i.qty+" | "+f(i.w,0)+" -> "+(i.rw>0?f(i.rw,0):"keep")+" | "+f(i.h,1)+" | "+f(i.d,0)+" | "+f(i.kwh,1)+" | "+f(i.kwNew,1)+" | "+f(i.save,1));});
  out.push("","Current annual consumption = "+f(tot,1)+" kWh, cost Rs "+f(tot*tariff,0)+"/year, CO2 "+f(tot*co2f,1)+" kg/year");
  out.push("After replacements = "+f(totNew,1)+" kWh, cost Rs "+f(totNew*tariff,0)+"/year, CO2 "+f(totNew*co2f,1)+" kg/year");
  out.push("Savings = "+f(save,1)+" kWh/year ("+f(tot>0?save/tot*100:0,1)+"%), Rs "+f(saveRs,0)+"/year, "+f(saveCo2,1)+" kg CO2/year");
  if(invest>0&&saveRs>0){
    var payback=invest/saveRs;
    out.push("Simple payback = investment / annual saving = Rs "+f(invest,0)+" / Rs "+f(saveRs,0)+" = "+f(payback,2)+" years ("+f(payback*12,1)+" months). Simple payback ignores tariff escalation, maintenance, lamp/driver life and discounting — replacements that also cut peak demand or maintenance look better than this number.");
  }else if(invest>0){
    out.push("Payback: no rupee saving at these inputs, so the Rs "+f(invest,0)+" investment does not pay back on energy alone — check replacement watts and hours.");
  }
  var ranked=items.slice().sort(function(a,b){return b.save-a.save;}).filter(function(i){return i.save>0;});
  if(ranked.length)out.push("","Best savings first: "+ranked.map(function(i){return i.name+" ("+f(i.save,0)+" kWh, Rs "+f(i.save*tariff,0)+"/yr)";}).join(", ")+". Do those first if budget is phased.");
  var topUse=items.slice().sort(function(a,b){return b.kwh-a.kwh;})[0];
  out.push("Largest consumer: "+topUse.name+" at "+f(topUse.kwh,0)+" kWh/year ("+f(tot>0?topUse.kwh/tot*100:0,0)+"% of audited total) — verify its hours/watts with a plug-in energy meter before trusting the audit; nameplate watts overstate cycling loads like AC and fridge.");
  out.push("","Method: kWh = qty x watts x hours/day x days/year / 1000. No standby loads, seasonal variation, or slab-tariff effects — savings valued at your flat input rate; if savings drop you into a cheaper slab, rupee savings are slightly lower than shown.");
  out.push("Disclaimer: preliminary audit for planning. Electrical replacement work (wiring, drivers, fan/AC installation) must be done by a licensed electrician; verify ratings, earthing and protection for new equipment.");
  return out.join("\n");
 }});
