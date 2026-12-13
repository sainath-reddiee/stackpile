/* Stackpile tool: global-meeting-overlap-cost (IT & Workplace). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("global-meeting-overlap-cost",{id:"global-meeting-overlap-cost",cat:"IT & Workplace",name:"Global Meeting Overlap & Cost",desc:"Working-hours overlap heatmap across time zones with DST handled, best meeting windows ranked, and what the meeting costs per session and per year.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="gmPeople">Participants — one per line: name, IANA time zone, work start, work end, hourly cost (optional)</label><textarea id="gmPeople" rows="5">Hyderabad team,Asia/Kolkata,09:00,18:00,40\nBerlin team,Europe/Berlin,09:00,17:00,70\nNew York team,America/New_York,09:00,17:00,90</textarea></div></div><div class="row"><div><label class="f" for="gmDate">Meeting date</label><input type="date" id="gmDate" value="2026-12-14"></div><div><label class="f" for="gmDuration">Duration (minutes)</label><input type="number" id="gmDuration" value="60" min="5" max="480"></div><div><label class="f" for="gmPerYear">Sessions per year</label><input type="number" id="gmPerYear" value="50" min="1" max="366"></div></div><p class="mono">Time zones must be IANA names (Asia/Kolkata, Europe/Berlin, America/New_York) so daylight saving is handled for the exact date. Costs are in whatever currency you enter hourly rates in — use one currency for everyone. On-device only.</p>',
 noInput:true,
 run:function(){
  function parseTime(s,label){var m=/^(\d{1,2}):(\d{2})$/.exec((s||"").trim());if(!m)throw new Error(label+" must be HH:MM (24-hour), got '"+s+"'.");
    var h=Number(m[1]),mi=Number(m[2]);if(h>23||mi>59)throw new Error(label+" must be a real time of day, got '"+s+"'.");return h*60+mi;}
  function hhmm(mins){mins=((mins%1440)+1440)%1440;var h=Math.floor(mins/60),m=mins%60;return (h<10?"0":"")+h+":"+(m<10?"0":"")+m;}
  var dateRaw=($("gmDate").value||"").trim();if(!/^\d{4}-\d{2}-\d{2}$/.test(dateRaw))throw new Error("Pick a meeting date — overlap depends on daylight saving on that exact date.");
  var duration=parseFloat($("gmDuration").value),perYear=parseFloat($("gmPerYear").value);
  if(!(duration>=5&&duration<=480))throw new Error("Duration must be 5-480 minutes.");
  if(!(perYear>=1&&perYear<=366))throw new Error("Sessions per year must be 1-366.");
  var raw=($("gmPeople").value||"").trim();if(!raw)throw new Error("Add at least two participants: name, IANA time zone, work start, work end[, hourly cost].");
  var people=[];
  raw.split(/\n/).forEach(function(line,i){line=line.trim();if(!line)return;var p=line.split(",").map(function(s){return s.trim();});
    if(p.length<4||p.length>5)throw new Error("Line "+(i+1)+" ('"+line+"') must be: name, time zone, work start, work end[, hourly cost].");
    var tz=p[1];var tzOk=/^[A-Za-z_]+\/[A-Za-z_]+(\/[A-Za-z_]+)?$/.test(tz)||tz==="UTC";
    if(tzOk){try{new Intl.DateTimeFormat("en-GB",{timeZone:tz});}catch(e){tzOk=false;}}
    if(!tzOk)throw new Error("'"+tz+"' is not a recognised IANA time zone. Use Area/City form, e.g. Asia/Kolkata, Europe/Berlin, America/New_York, Australia/Sydney — abbreviations like IST or EST are ambiguous and some resolve to the wrong place with no daylight saving.");
    var ws=parseTime(p[2],p[0]+" work start"),we=parseTime(p[3],p[0]+" work end");
    if(we<=ws)throw new Error(p[0]+": work end must be after work start (overnight shifts are not modelled — split them).");
    var cost=p.length===5?Number(p[4]):0;if(!isFinite(cost)||cost<0)throw new Error(p[0]+": hourly cost must be 0 or more.");
    people.push({name:p[0],tz:tz,ws:ws,we:we,cost:cost,fmt:new Intl.DateTimeFormat("en-GB",{timeZone:tz,hour:"2-digit",minute:"2-digit",hourCycle:"h23",weekday:"short"})});});
  if(people.length<2)throw new Error("Add at least two participants — overlap needs two places.");
  if(people.length>30)throw new Error("At most 30 participant rows — group people who share a city and hours into one row with combined cost.");
  var dayStart=Date.parse(dateRaw+"T00:00:00Z");
  function localMins(person,utcMs){var parts=person.fmt.formatToParts(new Date(utcMs));var h=0,m=0;
    parts.forEach(function(x){if(x.type==="hour")h=Number(x.value)%24;if(x.type==="minute")m=Number(x.value);});return h*60+m;}
  function localLabel(person,utcMs){return person.fmt.format(new Date(utcMs));}
  function inHours(person,utcMs){var lm=localMins(person,utcMs),end=localMins(person,utcMs+duration*60000);
    return lm>=person.ws&&lm+duration<=person.we&&end>=lm;}
  var slots=[];
  for(var t=0;t<1440;t+=15){var ms=dayStart+t*60000;var inside=people.map(function(p){return inHours(p,ms);});
    slots.push({utc:t,inside:inside,count:inside.filter(Boolean).length});}
  var full=slots.filter(function(s){return s.count===people.length;});
  function windows(list){var out=[],cur=null;list.forEach(function(s){if(cur&&s.utc===cur.end)cur.end=s.utc+15;
    else{if(cur)out.push(cur);cur={start:s.utc,end:s.utc+15};}});if(cur)out.push(cur);return out;}
  var fullWin=windows(full);
  var bestCount=Math.max.apply(null,slots.map(function(s){return s.count;}));
  var bestWin=windows(slots.filter(function(s){return s.count===bestCount;}));
  var totalCost=people.reduce(function(s,p){return s+p.cost;},0)*duration/60;
  var out=["Global meeting overlap — "+dateRaw+" (UTC day), "+duration+" minutes, "+people.length+" participant rows","",
    "Participants: "+people.map(function(p){return p.name+" ("+p.tz+", "+hhmm(p.ws)+"-"+hhmm(p.we)+" local"+(p.cost?", "+p.cost+"/h":"")+")";}).join("; "),"",
    "=== Overlap heatmap (each row = 1 hour UTC, mark = that row is inside working hours for the full meeting) ===",
    "UTC    "+people.map(function(p){return p.name.slice(0,14);}).join(" | ")];
  for(var h=0;h<24;h++){var slot=slots[h*4];
    out.push(hhmm(h*60)+"  "+people.map(function(p,i){return (slot.inside[i]?"IN  ":"out ")+localLabel(p,dayStart+h*3600000);}).join(" | "));}
  out.push("");
  function describe(win,label){out.push(label);
    win.slice(0,6).forEach(function(w){out.push("  "+hhmm(w.start)+"-"+hhmm(w.end)+" UTC start window  =  "+
      people.map(function(p){return p.name+" "+localLabel(p,dayStart+w.start*60000);}).join(", "));});
    if(win.length>6)out.push("  ...and "+(win.length-6)+" more windows");out.push("");}
  if(fullWin.length)describe(fullWin,"=== Windows where EVERYONE is inside working hours (start the "+duration+"-min meeting in these) ===");
  else{out.push("=== No window fits everyone inside working hours on "+dateRaw+" ===","",
    "Best available: "+bestCount+" of "+people.length+" rows inside hours.");
    describe(bestWin,"Best-compromise start windows:");
    out.push("Options: rotate the pain (alternate who takes the early/late slot), split into two regional meetings with async notes, or shorten to "+Math.max(15,Math.floor(duration/2))+" minutes and re-check.","");}
  out.push("=== Cost ===");
  if(totalCost>0){people.forEach(function(p){if(p.cost)out.push(p.name+": "+p.cost+"/h x "+(duration/60)+" h = "+(Math.round(p.cost*duration/60*100)/100)+" per session");});
    out.push("Total per session = "+(Math.round(totalCost*100)/100),
      "At "+perYear+" sessions/year = "+(Math.round(totalCost*perYear*100)/100)+" per year",
      "Halving the duration or dropping one row saves proportionally — the annual figure is the one to quote when someone asks for a weekly hour of three continents.");
  } else out.push("No hourly costs entered, so no cost estimate. Add a fifth field per row (fully-loaded hourly cost, one currency) to price the meeting.");
  out.push("","Fairness check: if one row is always 'out', that team is subsidising the meeting with their evenings. Rotate start times between the best windows or compensate with a late start the next day.",
    "Limits: working hours are taken as entered (no lunch, no holidays — check local public holidays for "+dateRaw+"), and DST is exact for this date only; re-check after the next clock change.");
  return out.join("\n");
 }});
