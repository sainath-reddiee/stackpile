/* Stackpile tool: sla-uptime-calculator (IT & Workplace). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("sla-uptime-calculator",{id:"sla-uptime-calculator",cat:"IT & Workplace",name:"SLA / Uptime / Error-Budget Calculator",desc:"Convert an SLA target into allowed downtime per window, track error-budget burn from actual downtime or failed requests, and combine component availabilities.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="slaTarget">SLA / SLO target (%)</label><input type="number" id="slaTarget" value="99.9" step="0.01" min="50" max="100"></div><div><label class="f" for="slaWindow">Window (days)</label><input type="number" id="slaWindow" value="30" step="1" min="1"></div></div><div class="row"><div><label class="f" for="slaDowntime">Actual downtime so far in window (minutes)</label><input type="number" id="slaDowntime" value="20" step="1" min="0"></div><div><label class="f" for="slaIncidents">Incidents so far</label><input type="number" id="slaIncidents" value="2" step="1" min="0"></div></div><div class="row"><div><label class="f" for="slaRequests">Total requests in window (optional, for request-based SLI)</label><input type="number" id="slaRequests" value="1000000" step="1" min="0"></div><div><label class="f" for="slaErrors">Failed requests (optional)</label><input type="number" id="slaErrors" value="500" step="1" min="0"></div></div><div class="row"><div><label class="f" for="slaComponents">Components, one per line: name, availability % (optional; combined in series)</label><textarea id="slaComponents" rows="3">Load balancer, 99.99\nApp servers, 99.95\nDatabase, 99.95</textarea></div></div><p class="mono">Availability maths assumes downtime is measured the same way your SLA defines it — check exclusions, measurement points and partial-degradation rules in the contract.</p>',
 noInput:true,
 run:function(){
  function num(id,label,required){
    var v=($(id).value||"").trim();
    if(v===""){if(required)throw new Error(label+" is required.");return null;}
    var n=Number(v);if(!isFinite(n))throw new Error(label+" must be a number, got '"+v+"'.");
    return n;
  }
  var target=num("slaTarget","SLA target",true),windowDays=num("slaWindow","Window",true);
  var downtime=num("slaDowntime","Actual downtime",false),incidents=num("slaIncidents","Incidents",false);
  var requests=num("slaRequests","Total requests",false),errors=num("slaErrors","Failed requests",false);
  if(target<=0||target>100)throw new Error("SLA target must be above 0 and at most 100%. Targets like 99.9 or 99.95 are typical; 100% is not achievable and leaves zero error budget.");
  if(target===100)throw new Error("A 100% target allows zero downtime and zero errors — one failed request breaches it. Pick a realistic target like 99.9 or 99.95 so the error budget can guide release decisions.");
  if(windowDays<=0||Math.floor(windowDays)!==windowDays)throw new Error("Window must be a whole number of days, at least 1.");
  if(downtime!==null&&downtime<0)throw new Error("Actual downtime cannot be negative.");
  if(incidents!==null&&(incidents<0||Math.floor(incidents)!==incidents))throw new Error("Incidents must be a whole number, 0 or more.");
  if(requests!==null&&requests<0)throw new Error("Total requests cannot be negative.");
  if(errors!==null&&errors<0)throw new Error("Failed requests cannot be negative.");
  if(requests!==null&&errors!==null&&errors>requests)throw new Error("Failed requests ("+errors+") cannot exceed total requests ("+requests+").");
  var budgetFrac=1-target/100;
  function fmtMin(m){
    if(m<1)return (Math.round(m*60*10)/10)+" seconds";
    if(m<60)return (Math.round(m*10)/10)+" minutes";
    if(m<1440)return (Math.round(m/60*100)/100)+" hours ("+(Math.round(m*10)/10)+" min)";
    return (Math.round(m/1440*100)/100)+" days ("+(Math.round(m))+" min)";
  }
  function allowed(days){return days*24*60*budgetFrac;}
  var out=["=== SLA / uptime / error budget ===",
    "Target: "+target+"% over "+windowDays+" days   Error budget: "+(Math.round(budgetFrac*100000)/1000)+"% of the window","",
    "--- Allowed downtime by window ---"];
  [["per day",1],["per week",7],["per 30 days",30],["per quarter (90 days)",90],["per year (365 days)",365]].forEach(function(w){
    out.push("  "+w[0]+": "+fmtMin(allowed(w[1])));
  });
  out.push("  your window ("+windowDays+" days): "+fmtMin(allowed(windowDays)));
  out.push("","--- Reference table ---","  Target      Downtime / 30 days    Downtime / year");
  [99,99.5,99.9,99.95,99.99,99.999].forEach(function(t){
    var f=1-t/100;
    out.push("  "+t+"%"+(t===target?"  <- yours":"")+"   "+fmtMin(30*1440*f)+"   "+fmtMin(365*1440*f));
  });
  out.push("Each extra nine cuts allowed downtime 10x — and roughly multiplies the engineering cost. Match the target to what users actually need.");
  if(downtime!==null){
    var budget=allowed(windowDays),remaining=budget-downtime;
    var usedPct=budget>0?downtime/budget*100:0;
    var achieved=100*(1-downtime/(windowDays*1440));
    out.push("","--- Time-based budget tracking ---",
      "Budget: "+fmtMin(budget)+"   Used: "+fmtMin(downtime)+" ("+(Math.round(usedPct*10)/10)+"%)   Remaining: "+(remaining>=0?fmtMin(remaining):"OVER BUDGET by "+fmtMin(-remaining)),
      "Achieved availability so far: "+(Math.round(achieved*1000)/1000)+"% (target "+target+"%) — "+(remaining>=0?"within budget":"BUDGET EXHAUSTED"));
    if(incidents&&incidents>0){
      out.push("Incidents: "+incidents+"   MTTR: "+fmtMin(downtime/incidents)+" average per incident");
      var mtbfMin=(windowDays*1440-downtime)/incidents;
      out.push("MTBF (uptime per incident): "+fmtMin(mtbfMin));
    }
    if(usedPct>=100)out.push("ACTION: error budget exhausted — freeze non-essential releases, prioritise reliability work, and tell stakeholders before the window ends, not after.");
    else if(usedPct>=75)out.push("WARNING: over 75% of budget used. Slow risky changes, add canaries, and review the top incident causes now.");
    else if(usedPct>=50)out.push("Note: half the budget used. Normal release pace is fine if burn is not accelerating.");
    else out.push("Healthy budget. This is the room you have for releases, migrations and experiments — an untouched budget usually means the target is too loose or you are shipping too slowly.");
    // Burn-rate projection
    if(downtime>0)out.push("At the current burn rate the full budget lasts about "+(Math.round(windowDays*budget/downtime*10)/10)+" days of this "+windowDays+"-day window.");
  }
  if(requests&&errors!==null){
    var errRate=errors/requests*100,allowedErr=Math.floor(requests*budgetFrac);
    var reqAvail=100-errRate;
    out.push("","--- Request-based SLI ---",
      "Requests: "+requests.toLocaleString("en-US")+"   Failed: "+errors.toLocaleString("en-US")+"   Error rate: "+(Math.round(errRate*1000)/1000)+"%",
      "Success rate: "+(Math.round(reqAvail*1000)/1000)+"% vs target "+target+"% — "+(reqAvail>=target?"within budget":"OVER BUDGET"),
      "Allowed failures at this volume: "+allowedErr.toLocaleString("en-US")+"   Remaining: "+(allowedErr-errors).toLocaleString("en-US"));
    out.push("Request-based SLIs weight busy minutes more than quiet ones — usually fairer than clock downtime for user-facing APIs.");
  }
  var compRaw=($("slaComponents").value||"").trim();
  if(compRaw){
    var comps=[];
    compRaw.split(/\n/).forEach(function(l,i){
      if(!l.trim())return;
      var m=l.match(/^\s*(.+?)\s*,\s*([0-9.]+)\s*%?\s*$/);
      if(!m)throw new Error("Component line "+(i+1)+" must be: name, availability % — for example Database, 99.95");
      var a=parseFloat(m[2]);
      if(!(a>0&&a<=100))throw new Error("Component '"+m[1]+"' availability must be above 0 and at most 100%.");
      comps.push({name:m[1],avail:a});
    });
    if(comps.length){
      var series=comps.reduce(function(p,c){return p*c.avail/100;},1)*100;
      var weakest=comps.slice().sort(function(a,b){return a.avail-b.avail;})[0];
      out.push("","--- Composite availability (series: every component must be up) ---");
      comps.forEach(function(c){out.push("  "+c.name+": "+c.avail+"%  (allowed downtime "+fmtMin(30*1440*(1-c.avail/100))+" / 30 days)");});
      out.push("Combined: "+(Math.round(series*1000)/1000)+"%  =  "+fmtMin(30*1440*(1-series/100))+" downtime per 30 days");
      out.push("Weakest link: "+weakest.name+" ("+weakest.avail+"%). Series systems are always worse than their weakest component — your SLA cannot exceed this combined figure without redundancy.");
      out.push("Redundancy maths: two independent "+weakest.avail+"% replicas in parallel give "+(Math.round((1-Math.pow(1-weakest.avail/100,2))*100000)/1000)+"% for that tier (independence is the hard part — shared AZ, shared deploy and shared config break it).");
      if(series<target)out.push("WARNING: combined component availability ("+(Math.round(series*1000)/1000)+"%) is below your "+target+"% target. Either raise component reliability, add redundancy, or lower the promise.");
    }
  }
  out.push("","How to use an error budget: budget remaining = ship features and take calculated risks; budget exhausted = reliability work takes priority until it recovers. Agree that policy with product before the budget runs out, not during the argument.");
  out.push("Limits: arithmetic only. Real SLAs define measurement points, exclusions (planned maintenance, third parties), partial degradation and credit tiers — the contract text wins over this calculator.");
  return out.join("\n");
 }});