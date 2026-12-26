/* Stackpile tool: cron-airflow (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("cron-airflow",{id:"cron-airflow",cat:"Data Engineering",name:"Cron → Airflow Schedule",desc:"Convert a cron expression into an Airflow DAG schedule — with the preset if one exists, and the two traps (Airflow runs in UTC by default; catchup) called out.",
 sample:"30 2 * * 1-5",
 extras:'<div class="row"><div><label class="f" for="caTz">Timezone (IANA)</label><input id="caTz" list="caTzList" value="UTC" placeholder="America/New_York"><datalist id="caTzList"><option value="UTC"></option><option value="Asia/Kolkata"></option><option value="America/New_York"></option><option value="America/Chicago"></option><option value="Europe/London"></option><option value="Europe/Berlin"></option><option value="Australia/Sydney"></option></datalist></div><div><label class="f" for="caFrom">Next runs from (in that timezone; empty = now)</label><input type="datetime-local" id="caFrom"></div></div>',
 run:function(inp){
  function extra(id){try{var e=(typeof $==="function")?$(id):null;return e&&e.value!=null?String(e.value).trim():"";}catch(_){return "";}}
  var seg=String(inp==null?"":inp).split("|").map(function(x){return x.trim();});
  if(seg.length>3)throw new Error("Use: cron expression [| timezone | from-datetime] — got "+seg.length+" |-separated parts.");
  var exprIn=seg[0]||"";
  if(!exprIn)throw new Error("Enter a 5-field cron expression (minute hour day-of-month month day-of-week) or a preset like @daily.");
  var PRESETS={"@hourly":"0 * * * *","@daily":"0 0 * * *","@midnight":"0 0 * * *","@weekly":"0 0 * * 0","@monthly":"0 0 1 * *","@quarterly":"0 0 1 */3 *","@yearly":"0 0 1 1 *","@annually":"0 0 1 1 *"};
  var presetIn=null,expr=exprIn.replace(/\s+/g," "),englishNote=null;
  var schedM=expr.match(/schedule(?:_interval)?\s*=\s*['"]([^'"]+)['"]/);
  if(schedM){englishNote="Detected: schedule= value extracted from a DAG paste.";expr=schedM[1].trim();}
  else if(expr.charAt(0)!=="@"&&!/^[\d*][\d*,\/\-A-Za-z ]*$/.test(expr)){
   /* Plain-English schedule -> cron, labelled; anything else stays loud. */
   var lowE=expr.toLowerCase(),tm=lowE.match(/\bat\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/);
   var hh=0,mm=0,timeNote="midnight (no time given — assumed)";
   if(/\bmidnight\b/.test(lowE)){hh=0;mm=0;timeNote="midnight";}
   else if(/\bnoon\b/.test(lowE)){hh=12;mm=0;timeNote="noon";}
   else if(tm){hh=+tm[1];mm=+(tm[2]||0);
    if(tm[3]==="pm"&&hh<12)hh+=12;if(tm[3]==="am"&&hh===12)hh=0;
    if(hh>23||mm>59)throw new Error("Time '"+tm[0]+"' in '"+exprIn+"' is not a valid time of day — use e.g. 'every weekday at 2:30am'.");
    timeNote=String(hh).padStart(2,"0")+":"+String(mm).padStart(2,"0");}
   var DOWE={sunday:0,monday:1,tuesday:2,wednesday:3,thursday:4,friday:5,saturday:6};
   var everyMin=lowE.match(/every\s+(\d+)\s+minutes?/);
   var dowM=lowE.match(/\b(sunday|monday|tuesday|wednesday|thursday|friday|saturday)s?\b/);
   var domM=lowE.match(/(?:on\s+)?(?:day\s+)?(\d{1,2})(?:st|nd|rd|th)?\s+of\s+(?:the\s+)?month/)||lowE.match(/monthly\s+on\s+(?:day\s+)?(\d{1,2})/);
   if(everyMin){var en=+everyMin[1];
    if(en<1||en>59)throw new Error("'every "+en+" minutes' cannot be a 5-field cron step (1-59) — use a timedelta schedule for longer intervals.");
    expr="*/"+en+" * * * *";}
   else if(/\bhourly\b|every\s+hour/.test(lowE))expr=mm+" * * * *";
   else if(/\bweekdays?\b|monday\s*(?:to|through|-)\s*friday/.test(lowE))expr=mm+" "+hh+" * * 1-5";
   else if(/\bweekends?\b/.test(lowE))expr=mm+" "+hh+" * * 0,6";
   else if(domM||/\bmonthly\b/.test(lowE)){var dom=domM?+domM[1]:1;
    if(dom<1||dom>31)throw new Error("Day-of-month "+dom+" is out of range 1-31.");
    expr=mm+" "+hh+" "+dom+" * *";}
   else if(dowM)expr=mm+" "+hh+" * * "+DOWE[dowM[1]];
   else if(/\bdaily\b|every\s+day/.test(lowE))expr=mm+" "+hh+" * * *";
   else throw new Error("Could not read '"+exprIn+"' as a cron expression or English schedule — try 'every weekday at 2:30am', 'daily at 06:00', 'every Monday at 9am', 'monthly on day 1 at midnight', a preset like @daily, or a 5-field cron like 30 2 * * 1-5.");
   englishNote="Detected: plain-English schedule '"+exprIn+"' read as cron "+expr+" at "+timeNote+" in the timezone below.";
  }
  if(expr.charAt(0)==="@"){
    var low=expr.toLowerCase();
    if(low==="@once")throw new Error("@once is not a cron schedule — in Airflow use schedule=None (manual) or OnceTimetable; there are no next runs to compute.");
    if(!PRESETS[low])throw new Error("Unknown preset '"+expr+"'. Airflow presets: @hourly, @daily, @weekly, @monthly, @quarterly, @yearly (plus @once = manual). '@every …' is not supported by Airflow/croniter.");
    presetIn=low;expr=PRESETS[low];
  }
  /* Quartz tokens only: standalone L/W/H, digit+L/W (15W, 5L), ? and #.
     Month/weekday NAMES containing those letters (JUL, WED, THU) are legal. */
  if(/[?#]/.test(expr)||/(^|[\s,\/-])[LWH]($|[\s,\/-])/.test(expr)||/\d[LWH]\b/.test(expr))
    throw new Error("Quartz-style ?, L, W, # and H are NOT supported by Airflow/croniter — rewrite with plain numbers, ranges, lists and steps (e.g. last day of month has no cron form; schedule the 1st and process the previous month).");
  var f=expr.split(" ");
  if(f.length===6)throw new Error("6 fields looks like a seconds-first cron — Airflow/croniter use 5 fields (minute hour day-of-month month day-of-week), no seconds. Drop the seconds field if it is 0.");
  if(f.length!==5)throw new Error("Expected a 5-field cron expression (minute hour day-of-month month day-of-week) — got "+f.length+" field(s): '"+expr+"'.");
  var MON={JAN:1,FEB:2,MAR:3,APR:4,MAY:5,JUN:6,JUL:7,AUG:8,SEP:9,OCT:10,NOV:11,DEC:12};
  var DOW={SUN:0,MON:1,TUE:2,WED:3,THU:4,FRI:5,SAT:6};
  var NAMES=["minute","hour","day-of-month","month","day-of-week"];
  var RANGES=[[0,59],[0,23],[1,31],[1,12],[0,7]];
  function val(tok,i,part){
    var up=tok.toUpperCase(),v=(i===3&&MON[up]!==undefined)?MON[up]:(i===4&&DOW[up]!==undefined)?DOW[up]:(/^\d+$/.test(tok)?+tok:NaN);
    if(isNaN(v))throw new Error("Invalid "+NAMES[i]+" value '"+tok+"' in '"+part+"'"+(i===3?" — use 1-12 or JAN-DEC":i===4?" — use 0-7 (0 and 7 = Sunday) or SUN-SAT":" — numbers only")+".");
    if(v<RANGES[i][0]||v>RANGES[i][1])throw new Error("Invalid "+NAMES[i]+" value '"+tok+"' — allowed range is "+RANGES[i][0]+"-"+RANGES[i][1]+(i===3?" or JAN-DEC":i===4?" or SUN-SAT":"")+".");
    return v;
  }
  function parseField(field,i){
    var set={},restricted=!(field==="*"||field==="*/1");
    field.split(",").forEach(function(p){
      if(!p)throw new Error("Empty item in "+NAMES[i]+" field '"+field+"' (stray comma?).");
      var range=p,step=1,sm=p.match(/^(.+)\/(\d+)$/);
      if(sm){range=sm[1];step=+sm[2];if(step<1)throw new Error("Invalid step in "+NAMES[i]+" field '"+p+"' — step must be a positive integer.");}
      else if(p.indexOf("/")>=0)throw new Error("Invalid "+NAMES[i]+" field '"+p+"' — steps look like */15 or 1-30/2.");
      var lo,hi;
      if(range==="*"){lo=RANGES[i][0];hi=(i===4?6:RANGES[i][1]);}
      else{
        var bits=range.split("-");
        if(bits.length===1){lo=val(bits[0],i,p);hi=sm?((i===4?6:RANGES[i][1])):lo;}
        else if(bits.length===2){lo=val(bits[0],i,p);hi=val(bits[1],i,p);
          if(hi<lo)throw new Error("Reversed range '"+range+"' in "+NAMES[i]+" field — cron ranges do not wrap; write "+hi+"-"+lo+" or a list like "+lo+","+hi+".");}
        else throw new Error("Invalid "+NAMES[i]+" field '"+p+"'.");
      }
      for(var v=lo;v<=hi;v+=step)set[i===4&&v===7?0:v]=1;
    });
    var arr=Object.keys(set).map(Number).sort(function(a,b){return a-b;});
    if(!arr.length)throw new Error("The "+NAMES[i]+" field '"+field+"' matches nothing.");
    return {set:set,arr:arr,restricted:restricted,raw:field};
  }
  var P=f.map(parseField);
  var bothRestricted=P[2].restricted&&P[4].restricted;
  // Impossible day-of-month (only fatal when day-of-week cannot rescue it via the OR rule)
  var MAXDOM={1:31,2:29,3:31,4:30,5:31,6:30,7:31,8:31,9:30,10:31,11:30,12:31};
  var domPossible=P[2].arr.some(function(d){return P[3].arr.some(function(m){return d<=MAXDOM[m];});});
  var warnings=[];
  if(!domPossible&&!P[4].restricted)
    throw new Error("IMPOSSIBLE schedule: day-of-month "+P[2].arr.join(",")+" never occurs in month(s) "+P[3].arr.join(",")+" (e.g. February 30) — this DAG would never run. Fix the day/month, or restrict day-of-week if you meant the cron OR rule.");
  if(!domPossible&&P[4].restricted)
    warnings.push("⚠ Day-of-month "+P[2].arr.join(",")+" never occurs in the selected month(s), but day-of-week is also restricted, so the cron OR rule rescues it: it fires on the weekday match alone. If that is not what you meant, fix the date.");
  if(bothRestricted)
    warnings.push("⚠ DOM/DOW OR SEMANTICS: both day-of-month ("+f[2]+") and day-of-week ("+f[4]+") are restricted, so cron fires when EITHER matches — not both. E.g. '0 0 1 * MON' runs on the 1st AND every Monday. Airflow/croniter follows this standard rule. For AND behaviour use a custom timetable or check the date inside the DAG.");
  if(P[2].set[29]&&P[3].arr.length===1&&P[3].arr[0]===2)
    warnings.push("⚠ February 29: this fires only in leap years (every 4 years, skipping non-leap centuries) — the next-5 list below spans ~20 years. That is correct cron behaviour, not a bug.");
  else if(P[2].arr.some(function(d){return d>=29;})&&P[3].restricted)
    warnings.push("⚠ Day-of-month "+P[2].arr.filter(function(d){return d>=29;}).join(",")+" does not exist in every selected month — short months are simply skipped (no clamp to month-end).");
  // ---- timezone ----
  var tzIn=seg[1]||extra("caTz")||"UTC";
  var fmt;
  try{fmt=new Intl.DateTimeFormat("en-US",{timeZone:tzIn,hourCycle:"h23",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",weekday:"short",timeZoneName:"shortOffset"});}
  catch(_){throw new Error("Invalid timezone '"+tzIn+"' — use an IANA name like UTC, Asia/Kolkata, America/New_York or Europe/London (fixed offsets like +05:30 are not accepted; Airflow/pendulum want the IANA name so DST rules apply).");}
  var tz=/^[A-Z][A-Za-z_+-]*(\/[A-Z][A-Za-z_+-]*)*$/.test(tzIn)?tzIn:fmt.resolvedOptions().timeZone; // keep entered IANA name (Intl canonicalises Asia/Kolkata -> Asia/Calcutta)
  function parts(ms){var o={};fmt.formatToParts(new Date(ms)).forEach(function(p){o[p.type]=p.value;});return o;}
  function wallMs(ms){var o=parts(ms);return Date.UTC(+o.year,+o.month-1,+o.day,+o.hour%24,+o.minute,+o.second);}
  function offsetMs(ms){return wallMs(ms)-Math.floor(ms/1000)*1000;}
  // All UTC instants whose wall time in tz equals wall (ms, wall-as-UTC): 0 = nonexistent (spring gap), 2 = ambiguous (fall fold)
  function instantsForWall(wall){
    var seen={},out=[];
    function tryCand(cand){if(!seen[cand]&&wallMs(cand)===wall){seen[cand]=1;out.push(cand);}}
    var guess=wall-offsetMs(wall);
    tryCand(wall-offsetMs(guess));
    if(out.length){ // possible second fold: probe offsets either side of the found instant
      tryCand(wall-offsetMs(out[0]-3*3600000));
      tryCand(wall-offsetMs(out[0]+3*3600000));
    }else{ // gap or exotic offset history: probe widely before declaring nonexistent
      [-18,-9,-3,3,9,18].forEach(function(h){tryCand(wall-offsetMs(wall+h*3600000));});
    }
    return out.sort(function(a,b){return a-b;});
  }
  function fmtLocal(ms){
    var o=parts(ms),off=offsetMs(ms)/60000,sign=off<0?"-":"+",ao=Math.abs(off);
    var offStr="UTC"+sign+String(Math.floor(ao/60)).padStart(2,"0")+":"+String(ao%60).padStart(2,"0");
    return o.year+"-"+o.month+"-"+o.day+" "+o.weekday+" "+String(+o.hour%24).padStart(2,"0")+":"+o.minute+" "+(o.timeZoneName||"")+" ("+offStr+")";
  }
  function fmtUtc(ms){return new Date(ms).toISOString().replace(".000Z","Z");}
  // ---- from instant ----
  var fromIn=seg[2]||extra("caFrom")||"";
  var fromMs;
  if(!fromIn)fromMs=Date.now();
  else{
    var m=fromIn.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?(Z|[+-]\d{2}:?\d{2})?$/);
    if(!m)throw new Error("From-datetime '"+fromIn+"' is not understood — use YYYY-MM-DD, YYYY-MM-DDTHH:MM (read in "+tz+"), or a full ISO instant with Z/offset.");
    var wall=Date.UTC(+m[1],+m[2]-1,+m[3],+(m[4]||0),+(m[5]||0),+(m[6]||0));
    var chk=new Date(wall);
    if(chk.getUTCFullYear()!==+m[1]||chk.getUTCMonth()!==+m[2]-1||chk.getUTCDate()!==+m[3]||+(m[4]||0)>23||+(m[5]||0)>59||+(m[6]||0)>59)
      throw new Error("From-datetime '"+fromIn+"' is not a real calendar date/time.");
    if(m[7]){fromMs=Date.parse(fromIn.replace(" ","T"));if(isNaN(fromMs))throw new Error("From-datetime '"+fromIn+"' could not be parsed.");}
    else{
      var inst=instantsForWall(wall);
      if(!inst.length)throw new Error("From-datetime '"+fromIn+"' does not exist in "+tz+" — it falls in a spring-forward DST gap. Pick a time outside the gap.");
      fromMs=inst[0];
      if(inst.length>1)warnings.push("⚠ From-datetime '"+fromIn+"' is ambiguous in "+tz+" (fall-back fold) — read as the FIRST occurrence ("+fmtUtc(inst[0])+"). Add a Z/offset instant to pin the second.");
    }
  }
  // ---- tick search over local calendar days ----
  function dayMatches(y,mo,d){
    if(!P[3].set[mo])return false;
    var dow=new Date(Date.UTC(y,mo-1,d)).getUTCDay();
    var domOk=!!P[2].set[d],dowOk=!!P[4].set[dow];
    if(bothRestricted)return domOk||dowOk;
    if(P[2].restricted)return domOk;
    if(P[4].restricted)return dowOk;
    return true;
  }
  var dstNotes={};
  function collect(dir,count){
    // dir=+1: ticks > fromMs ascending; dir=-1: ticks <= fromMs descending. Returns sorted ascending.
    var o=parts(fromMs);
    var base=Date.UTC(+o.year,+o.month-1,+o.day);
    var fromWall=wallMs(fromMs);
    var found=[],seen={};
    var hours=dir>0?P[1].arr:P[1].arr.slice().reverse();
    var mins=dir>0?P[0].arr:P[0].arr.slice().reverse();
    var maxDays=366*25;
    for(var k=0;k<maxDays;k++){
      var dayMs=base+dir*k*86400000;
      var dt=new Date(dayMs),y=dt.getUTCFullYear(),mo=dt.getUTCMonth()+1,d=dt.getUTCDate();
      if(dayMatches(y,mo,d)){
        for(var hi=0;hi<hours.length&&found.length<count;hi++)for(var mi=0;mi<mins.length&&found.length<count;mi++){
          var wall=Date.UTC(y,mo-1,d,hours[hi],mins[mi]);
          if(dir>0?wall<fromWall-3*3600000:wall>fromWall+3*3600000)continue; // cannot be on the wanted side of 'from' (3h fold slack)
          var inst=instantsForWall(wall);
          if(!inst.length){
            if(dir>0){var key="gap"+wall;if(!dstNotes[key])dstNotes[key]=[wall,"⚠ DST spring-forward: "+y+"-"+String(mo).padStart(2,"0")+"-"+String(d).padStart(2,"0")+" "+String(hours[hi]).padStart(2,"0")+":"+String(mins[mi]).padStart(2,"0")+" does not exist in "+tz+" (clocks jump over it) — that tick is SKIPPED, no run that day for this slot; it is not shifted to 03:00/03:30."];}
            continue;
          }
          if(inst.length>1&&dir>0){
            var k2="fold"+wall;
            if(!dstNotes[k2])dstNotes[k2]=[wall,"⚠ DST fall-back: "+y+"-"+String(mo).padStart(2,"0")+"-"+String(d).padStart(2,"0")+" "+String(hours[hi]).padStart(2,"0")+":"+String(mins[mi]).padStart(2,"0")+" occurs twice in "+tz+" — counted ONCE, at the first occurrence ("+fmtUtc(inst[0])+", DST offset); the second ("+fmtUtc(inst[1])+") does not create another run."];
          }
          var t=inst[0]; // first-occurrence semantics
          if(dir>0?t>fromMs:t<=fromMs){if(!seen[t]){seen[t]=1;found.push(t);}}
        }
      }
      if(found.length>=count)break;
    }
    found.sort(function(a,b){return a-b;});
    return dir>0?found.slice(0,count):found.slice(-count);
  }
  var next=collect(1,5);
  if(next.length<5)throw new Error("No 5 runs found in the next 25 years for '"+expr+"' in "+tz+" — the expression is effectively impossible (check day-of-month vs month).");
  var prevArr=collect(-1,1);
  var prev=prevArr.length?prevArr[0]:null;
  // ---- human description ----
  var DOWS=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
  var MONS=["","January","February","March","April","May","June","July","August","September","October","November","December"];
  function listOr(arr,fn){var s=arr.map(fn);return s.length>1?s.slice(0,-1).join(", ")+" and "+s[s.length-1]:s[0];}
  function rangePhrase(arr,names){
    if(arr.length>2&&arr.every(function(v,i){return i===0||v===arr[i-1]+1;}))return names[arr[0]]+" through "+names[arr[arr.length-1]];
    return listOr(arr,function(v){return names[v];});
  }
  var timePart;
  if(P[0].arr.length===60&&P[1].arr.length===24)timePart="Every minute";
  else if(P[1].arr.length===24&&P[0].raw.match(/^\*\/\d+$/))timePart="Every "+P[0].raw.slice(2)+" minutes";
  else if(P[1].arr.length===24&&P[0].arr.length===1)timePart="At minute "+P[0].arr[0]+" past every hour";
  else if(P[0].arr.length===1&&P[1].arr.length===1)timePart="At "+String(P[1].arr[0]).padStart(2,"0")+":"+String(P[0].arr[0]).padStart(2,"0");
  else if(P[0].arr.length===1)timePart="At minute "+P[0].arr[0]+" of hour(s) "+P[1].arr.join(", ");
  else timePart="At minute(s) "+P[0].arr.join(", ")+" of hour(s) "+(P[1].arr.length===24?"every hour":P[1].arr.join(", "));
  var dayPart="";
  var domTxt=P[2].restricted?("day-of-month "+P[2].arr.join(", ")):"";
  var dowTxt=P[4].restricted?rangePhrase(P[4].arr,DOWS):"";
  if(bothRestricted)dayPart=", on "+domTxt+" OR on "+dowTxt+" (cron OR rule — either match fires)";
  else if(domTxt&&dowTxt)dayPart=", on "+domTxt+" ("+dowTxt+")";
  else if(domTxt)dayPart=", on "+domTxt;
  else if(dowTxt)dayPart=", "+(P[4].arr.length===5&&P[4].arr[0]===1&&P[4].arr[4]===5?"Monday through Friday":dowTxt);
  var monPart=P[3].restricted?", in "+rangePhrase(P[3].arr,MONS):"";
  var meaning=timePart+dayPart+monPart+(dayPart||monPart?"":", every day")+".";
  // ---- preset equivalence from the parsed sets ----
  function eq(arr,ref){return arr.length===ref.length&&arr.every(function(v,i){return v===ref[i];});}
  var presetMatch=null;
  if(eq(P[0].arr,[0])&&P[1].arr.length===24&&!P[2].restricted&&!P[3].restricted&&!P[4].restricted)presetMatch="@hourly";
  else if(eq(P[0].arr,[0])&&eq(P[1].arr,[0])&&!P[2].restricted&&!P[3].restricted&&!P[4].restricted)presetMatch="@daily";
  else if(eq(P[0].arr,[0])&&eq(P[1].arr,[0])&&!P[2].restricted&&!P[3].restricted&&eq(P[4].arr,[0]))presetMatch="@weekly";
  else if(eq(P[0].arr,[0])&&eq(P[1].arr,[0])&&eq(P[2].arr,[1])&&!P[3].restricted&&!P[4].restricted)presetMatch="@monthly";
  else if(eq(P[0].arr,[0])&&eq(P[1].arr,[0])&&eq(P[2].arr,[1])&&eq(P[3].arr,[1,4,7,10])&&!P[4].restricted)presetMatch="@quarterly";
  else if(eq(P[0].arr,[0])&&eq(P[1].arr,[0])&&eq(P[2].arr,[1])&&eq(P[3].arr,[1])&&!P[4].restricted)presetMatch="@yearly";
  var schedForDag=presetIn||presetMatch||expr;
  var out=[];
  if(englishNote)out.push(englishNote);
  out.push("Cron: "+expr+(presetIn?"  (from preset "+presetIn+")":presetMatch?"  (= Airflow preset "+presetMatch+")":"  (no Airflow preset matches)"));
  out.push("Meaning: "+meaning);
  out.push("Timezone: "+tz+" — Airflow reads the cron in the DAG timezone (from a tz-aware pendulum start_date, or the timetable's timezone=), NOT UTC and not your laptop time, unless you set it so.");
  out.push("From: "+fmtLocal(fromMs)+" = "+fmtUtc(fromMs)+(fromIn?"":" (now)"));
  out.push("");
  out.push("Next 5 ticks (strictly after 'from') — a tick is when a run is created/triggered:");
  next.forEach(function(t,i){out.push("  "+(i+1)+". "+fmtLocal(t)+"  =  "+fmtUtc(t));});
  var notes=Object.keys(dstNotes).map(function(k){return dstNotes[k];})
    .filter(function(n){return n[0]<=next[4]+14*3600000;})
    .sort(function(a,b){return a[0]-b[0];}).map(function(n){return n[1];});
  if(notes.length){out.push("");notes.slice(0,4).forEach(function(n){out.push(n);});
    out.push("DST semantics used here (Airflow/croniter): nonexistent spring-forward wall times produce NO tick; ambiguous fall-back wall times tick ONCE at the first occurrence. Exact gap/fold handling has varied across Airflow/croniter versions (sub-hourly schedules in the repeated hour especially) — verify on your version, or schedule in UTC / outside 00:00-04:00 local to dodge it entirely.");}
  if(warnings.length){out.push("");warnings.forEach(function(w){out.push(w);});}
  out.push("");
  out.push("Timetable choice — pin one explicitly; a bare string schedule means CronDataIntervalTimetable in Airflow 2.x but CronTriggerTimetable in Airflow 3.x, so the same DAG changes meaning on upgrade:");
  if(prev!=null){
    out.push("  • CronDataIntervalTimetable (recommended for data pipelines): each run owns the interval between ticks and is created at its END.");
    out.push("      Run created "+fmtLocal(next[0])+" owns data interval ["+fmtLocal(prev)+", "+fmtLocal(next[0])+"), logical_date = "+fmtUtc(prev)+".");
    out.push("      Use {{ data_interval_start }} / {{ data_interval_end }} in templates — that interval is the data the run is responsible for, however late it actually executes.");
    out.push("  • CronTriggerTimetable (POSIX-cron-like): run created at the tick, data_interval_start = data_interval_end = logical_date = "+fmtUtc(next[0])+" (zero-width unless you pass interval=). Pick this when the tick itself is the event, not a data window.");
  }else{
    out.push("  • CronDataIntervalTimetable: run owns [previous tick, this tick), created at the end, logical_date = interval start. (No previous tick found within 25 years before 'from' — check start_date.)");
    out.push("  • CronTriggerTimetable: logical_date = data_interval_start = data_interval_end = the tick itself.");
  }
  var o0=parts(fromMs);
  out.push("");
  out.push("DAG snippet (data-interval variant; swap the timetable line for the trigger variant):");
  out.push("  import pendulum");
  out.push("  from airflow import DAG");
  out.push("  from airflow.operators.empty import EmptyOperator");
  out.push("  from airflow.timetables.interval import CronDataIntervalTimetable");
  out.push("  # from airflow.timetables.trigger import CronTriggerTimetable  # alternative");
  out.push("");
  out.push("  with DAG(");
  out.push("      dag_id=\"my_dag\",");
  out.push("      schedule=CronDataIntervalTimetable(\""+schedForDag+"\", timezone=\""+tz+"\"),");
  out.push("      # schedule=CronTriggerTimetable(\""+schedForDag+"\", timezone=\""+tz+"\"),");
  out.push("      start_date=pendulum.datetime("+ +o0.year+", "+ +o0.month+", "+ +o0.day+", tz=\""+tz+"\"),");
  out.push("      catchup=False,  # without this, a past start_date backfills every missed interval on first unpause");
  out.push("  ) as dag:");
  out.push("      EmptyOperator(task_id=\"start\")");
  out.push("");
  out.push("Notes: start_date is the floor, not the first run — the first data interval is the one containing/after it, and the run appears at that interval's end. Keep tasks idempotent per data interval; a rerun must rewrite exactly [data_interval_start, data_interval_end).");
  /* Whole output pastes as valid Python: the report rides as comments and
     the DAG snippet is dedented to top level, so copying it into a .py
     file compiles as-is. */
  var snipAt=out.findIndex(function(l){return l.indexOf("DAG snippet")===0;});
  var notesAt=out.findIndex(function(l){return l.indexOf("Notes: start_date")===0;});
  return out.map(function(l,i){
    if(i>snipAt&&i<notesAt)return l.replace(/^  /,"");
    return l?"# "+l:"";
  }).join("\n");
 }});
