/* Stackpile tool: sprint-capacity-estimation (IT & Workplace). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("sprint-capacity-estimation",{id:"sprint-capacity-estimation",cat:"IT & Workplace",name:"Sprint Capacity & Estimation",desc:"Team capacity after leave and focus factor, velocity history, how many sprints a backlog really takes, and which stories fit this sprint.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="scTeam">Team — one per line: name, allocation %, leave days this sprint</label><textarea id="scTeam" rows="5">Asha,100,0\nRavi,100,2\nMei,50,0\nTom,100,1\nPriya,80,0</textarea></div></div><div class="row"><div><label class="f" for="scDays">Working days in sprint</label><input type="number" id="scDays" value="10" min="1"></div><div><label class="f" for="scHours">Hours per day</label><input type="number" id="scHours" value="8" min="1"></div><div><label class="f" for="scFocus">Focus factor % (meetings, support, reviews)</label><input type="number" id="scFocus" value="70" min="1" max="100"></div></div><div class="row"><div><label class="f" for="scVelocity">Velocity history — story points finished per past sprint, comma separated</label><input type="text" id="scVelocity" value="32, 28, 35, 30, 26"></div><div><label class="f" for="scBacklog">Backlog remaining (story points)</label><input type="number" id="scBacklog" value="180" min="0"></div></div><div class="row"><div><label class="f" for="scStart">Sprint start date</label><input type="date" id="scStart" value="2026-12-14"></div><div><label class="f" for="scWeeks">Sprint length (weeks)</label><input type="number" id="scWeeks" value="2" min="1" max="6"></div></div><div class="row"><div><label class="f" for="scStories">Candidate stories — one per line: name, points (in priority order)</label><textarea id="scStories" rows="6">Checkout retry fix,5\nSearch filters,8\nInvoice export,5\nAudit log UI,8\nEmail templates,3\nAdmin roles,13</textarea></div></div><p class="mono">On-device only. Velocity is points actually finished (done), not points started. Leave and part-time allocation scale this sprint against your historical velocity.</p>',
 noInput:true,
 run:function(){
  function num(id,label,min,max){var v=parseFloat($(id).value);if(!isFinite(v))throw new Error(label+" must be a number.");if(min!==undefined&&v<min)throw new Error(label+" must be at least "+min+".");if(max!==undefined&&v>max)throw new Error(label+" must be at most "+max+".");return v;}
  function fmt(x){return String(Math.round(x*100)/100);}
  var days=num("scDays","Working days in sprint",1,31),hours=num("scHours","Hours per day",1,24),focus=num("scFocus","Focus factor %",1,100);
  var backlog=num("scBacklog","Backlog remaining",0),weeks=num("scWeeks","Sprint length (weeks)",1,6);
  if(Math.floor(weeks)!==weeks)throw new Error("Sprint length must be a whole number of weeks.");
  var raw=($("scTeam").value||"").trim();if(!raw)throw new Error("Add at least one team member: name, allocation %, leave days. Example: Asha,100,0");
  var team=[],seen={};
  raw.split(/\n/).forEach(function(line,i){line=line.trim();if(!line)return;var p=line.split(",").map(function(s){return s.trim();});
    if(p.length<2||p.length>3)throw new Error("Team line "+(i+1)+" ('"+line+"') must be: name, allocation %[, leave days].");
    var alloc=Number(p[1]),leave=p.length===3?Number(p[2]):0;
    if(!p[0])throw new Error("Team line "+(i+1)+": name is empty.");
    if(seen[p[0].toLowerCase()])throw new Error("Duplicate team member '"+p[0]+"'.");
    seen[p[0].toLowerCase()]=1;
    if(!isFinite(alloc)||alloc<=0||alloc>100)throw new Error(p[0]+": allocation must be 1-100%.");
    if(!isFinite(leave)||leave<0||leave>days)throw new Error(p[0]+": leave days must be between 0 and the "+days+" working days.");
    team.push({name:p[0],alloc:alloc,leave:leave});});
  if(team.length>100)throw new Error("At most 100 team members — split larger orgs by team, velocity does not scale across teams.");
  var velRaw=($("scVelocity").value||"").trim();if(!velRaw)throw new Error("Enter velocity history, e.g. 32, 28, 35. Without history there is no honest forecast — run one sprint first or estimate in days instead.");
  var vel=velRaw.split(/[,\s]+/).filter(Boolean).map(Number);
  vel.forEach(function(v){if(!isFinite(v)||v<0)throw new Error("Velocity history must be numbers of 0 or more (points finished per sprint).");});
  if(vel.length>52)throw new Error("Velocity history: at most 52 sprints; older data describes a different team.");
  var startRaw=($("scStart").value||"").trim();var start=startRaw?new Date(startRaw+"T00:00:00Z"):null;
  if(startRaw&&isNaN(start))throw new Error("Sprint start date is not a valid date.");
  var gross=0,net=0;
  var rows=team.map(function(m){var g=days*m.alloc/100,n=Math.max(0,days-m.leave)*m.alloc/100;gross+=g;net+=n;
    return {name:m.name,alloc:m.alloc,leave:m.leave,gross:g,net:n,focusHours:n*hours*focus/100};});
  var capacityFactor=gross>0?net/gross:0;
  var sorted=vel.slice().sort(function(a,b){return a-b;});
  var avg=vel.reduce(function(s,v){return s+v;},0)/vel.length;
  var median=sorted.length%2?sorted[(sorted.length-1)/2]:(sorted[sorted.length/2-1]+sorted[sorted.length/2])/2;
  var lo=sorted[0],hi=sorted[sorted.length-1];
  if(avg<=0)throw new Error("Average velocity is 0 — the forecast would be infinite. Check the history: points finished, not started.");
  var planned=avg*capacityFactor,commit=Math.floor(planned*0.85);
  var out=["Sprint capacity & estimation — "+team.length+" people, "+days+" working days, focus factor "+focus+"%","",
    "=== Capacity this sprint ===","Name          Alloc%  Leave  Gross days  Net days  Focus hours"];
  rows.forEach(function(r){out.push(r.name+"  "+r.alloc+"%  "+r.leave+"  "+fmt(r.gross)+"  "+fmt(r.net)+"  "+fmt(r.focusHours));});
  out.push("","Gross person-days = "+fmt(gross),"Net person-days after leave = "+fmt(net)+"  ("+fmt(capacityFactor*100)+"% of gross)",
    "Total focus hours = "+fmt(net*hours*focus/100)+"  = net days "+fmt(net)+" x "+hours+" h x "+focus+"% focus",
    "The other "+(100-focus)+"% is not waste by default: meetings, reviews, support and incidents are real work — name them in the sprint goal or they eat the commitment silently.","",
    "=== Velocity (points finished per sprint) ===",
    "History: "+vel.join(", ")+"  ("+vel.length+" sprint"+(vel.length===1?"":"s")+")",
    "Average = "+fmt(avg)+"   Median = "+fmt(median)+"   Range = "+lo+" to "+hi,
    vel.length<3?"WARNING: fewer than 3 sprints of history — treat every date below as a guess, not a forecast.":"Spread check: range/average = "+fmt((hi-lo)/avg*100)+"%"+((hi-lo)/avg>0.6?" — high variance, plan on the low end and find out why sprints swing.":" — reasonably stable."),
    "Capacity-adjusted velocity this sprint = average "+fmt(avg)+" x capacity "+fmt(capacityFactor*100)+"% = "+fmt(planned)+" points",
    "Recommended commitment (85% of adjusted) = "+commit+" points. The 15% buffer absorbs the bug, the outage and the review cycle you cannot see yet.","");
  if(backlog>0){
    function sprintsFor(v){return v>0?Math.ceil(backlog/v):Infinity;}
    function dateAfter(n){if(!start||!isFinite(n))return "";var d=new Date(start.getTime()+n*weeks*7*86400000);return " (ends "+d.toISOString().slice(0,10)+")";}
    out.push("=== Backlog forecast: "+backlog+" points ===",
      "At average velocity "+fmt(avg)+": "+sprintsFor(avg)+" sprints"+dateAfter(sprintsFor(avg)),
      "At median velocity "+fmt(median)+": "+sprintsFor(median)+" sprints"+dateAfter(sprintsFor(median)),
      "At worst velocity "+lo+": "+(lo>0?sprintsFor(lo)+" sprints"+dateAfter(sprintsFor(lo)):"never — a 0-point sprint in history means the low end is unbounded; fix the cause, not the estimate"),
      "At best velocity "+hi+": "+sprintsFor(hi)+" sprints"+dateAfter(sprintsFor(hi)),
      "Quote the range, not the average: '"+sprintsFor(hi)+"-"+(lo>0?sprintsFor(lo):"?")+" sprints, most likely "+sprintsFor(avg)+"'. A single date from an average is how teams end up apologising.","");
  } else out.push("Backlog is 0 points — nothing to forecast. Add remaining points to get sprint counts and dates.","");
  var storiesRaw=($("scStories").value||"").trim();
  if(storiesRaw){
    var stories=[];storiesRaw.split(/\n/).forEach(function(line,i){line=line.trim();if(!line)return;
      var idx=line.lastIndexOf(",");if(idx<0)throw new Error("Story line "+(i+1)+" ('"+line+"') must be: name, points.");
      var name=line.slice(0,idx).trim(),pts=Number(line.slice(idx+1).trim());
      if(!name||!isFinite(pts)||pts<=0)throw new Error("Story line "+(i+1)+" ('"+line+"'): points must be above 0.");
      stories.push({name:name,pts:pts});});
    var cum=0;out.push("=== Candidate stories vs recommended commitment ("+commit+" points) ===");
    stories.forEach(function(s){cum+=s.pts;var verdict=cum<=commit?"FITS":(cum<=planned?"STRETCH (inside adjusted velocity, outside the 85% commitment)":"OVERFLOW");
      out.push(verdict+"  "+s.name+" — "+s.pts+" pts (cumulative "+cum+")");});
    out.push("Total candidate points = "+cum+". Stories are taken in your priority order; re-order the list to change what fits. Splitting an OVERFLOW story beats silently over-committing.");
  }
  out.push("","Limits: points are relative to this team only — never compare velocity across teams. Capacity scaling assumes leave removes output linearly, which understates handover cost. Re-forecast every sprint with fresh velocity.");
  return out.join("\n");
 }});
