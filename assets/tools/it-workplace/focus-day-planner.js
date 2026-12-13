/* Stackpile tool: focus-day-planner (IT & Workplace). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("focus-day-planner",{id:"focus-day-planner",cat:"IT & Workplace",name:"Focus Day Planner",desc:"Tasks and fixed meetings in, a realistic time-blocked day out — deep work protected, breaks scheduled, overflow named honestly instead of crammed in.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="fdStart">Day starts</label><input type="time" id="fdStart" value="09:00"></div><div><label class="f" for="fdEnd">Day ends</label><input type="time" id="fdEnd" value="18:00"></div><div><label class="f" for="fdBreak">Break after each focus block (minutes)</label><input type="number" id="fdBreak" value="10" min="0" max="60"></div><div><label class="f" for="fdBuffer">Buffer kept free at day end (minutes)</label><input type="number" id="fdBuffer" value="30" min="0" max="240"></div></div><div class="row"><div><label class="f" for="fdTasks">Tasks — one per line: name, minutes, priority (1 = must do, 2 = should, 3 = nice)</label><textarea id="fdTasks" rows="7">Design the ingestion retry logic,90,1\nReview two pull requests,45,1\nWrite sprint update,20,2\nFix flaky test,60,2\nRead dbt release notes,30,3\nInbox zero,25,3</textarea></div></div><div class="row"><div><label class="f" for="fdMeetings">Fixed meetings — one per line: start-end name</label><textarea id="fdMeetings" rows="3">10:30-11:00 Team standup\n14:00-15:00 Stakeholder review</textarea></div></div><p class="mono">On-device only. Priority 1 tasks are placed first into the earliest gaps; anything that does not fit is listed as overflow with the maths, not silently squeezed.</p>',
 noInput:true,
 run:function(){
  function parseTime(s,label){var m=/^(\d{1,2}):(\d{2})$/.exec((s||"").trim());if(!m)throw new Error(label+" must be HH:MM, got '"+s+"'.");
    var v=Number(m[1])*60+Number(m[2]);if(Number(m[1])>23||Number(m[2])>59)throw new Error(label+" is not a real time: '"+s+"'.");return v;}
  function hhmm(v){var h=Math.floor(v/60),m=v%60;return (h<10?"0":"")+h+":"+(m<10?"0":"")+m;}
  var start=parseTime($("fdStart").value,"Day start"),end=parseTime($("fdEnd").value,"Day end");
  if(end<=start)throw new Error("Day end must be after day start.");
  var breakM=parseFloat($("fdBreak").value),buffer=parseFloat($("fdBuffer").value);
  if(!(breakM>=0&&breakM<=60))throw new Error("Break must be 0-60 minutes.");
  if(!(buffer>=0&&buffer<=240))throw new Error("Buffer must be 0-240 minutes.");
  if(end-start-buffer<30)throw new Error("That leaves under 30 usable minutes — widen the day or shrink the buffer.");
  var tasksRaw=($("fdTasks").value||"").trim();
  if(!tasksRaw)throw new Error("Add at least one task: name, minutes, priority. Example: Write report,45,1");
  var tasks=[];tasksRaw.split(/\n/).forEach(function(line,i){line=line.trim();if(!line)return;
    var p=line.split(",").map(function(s){return s.trim();});
    if(p.length<2||p.length>3)throw new Error("Task line "+(i+1)+" ('"+line+"') must be: name, minutes[, priority 1-3].");
    var mins=Number(p[1]),pri=p.length===3?Number(p[2]):2;
    if(!p[0])throw new Error("Task line "+(i+1)+": name is empty.");
    if(!isFinite(mins)||mins<5||mins>480)throw new Error("'"+p[0]+"': minutes must be 5-480. Longer than that is a project — split it.");
    if([1,2,3].indexOf(pri)<0)throw new Error("'"+p[0]+"': priority must be 1 (must), 2 (should) or 3 (nice).");
    tasks.push({name:p[0],mins:mins,pri:pri,idx:tasks.length});});
  if(tasks.length>40)throw new Error("At most 40 tasks — a day plan with more is a backlog, not a plan.");
  var meetings=[];($("fdMeetings").value||"").split(/\n/).forEach(function(line,i){line=line.trim();if(!line)return;
    var m=/^(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})\s+(.+)$/.exec(line);
    if(!m)throw new Error("Meeting line "+(i+1)+" ('"+line+"') must be: HH:MM-HH:MM name. Example: 10:30-11:00 Standup");
    var s=parseTime(m[1],"Meeting start"),e=parseTime(m[2],"Meeting end");
    if(e<=s)throw new Error("Meeting '"+m[3]+"' ends before it starts.");
    if(s<start||e>end)throw new Error("Meeting '"+m[3]+"' ("+hhmm(s)+"-"+hhmm(e)+") falls outside your day "+hhmm(start)+"-"+hhmm(end)+".");
    meetings.push({name:m[3],start:s,end:e});});
  meetings.sort(function(a,b){return a.start-b.start;});
  for(var i=1;i<meetings.length;i++)if(meetings[i].start<meetings[i-1].end)
    throw new Error("Meetings overlap: '"+meetings[i-1].name+"' and '"+meetings[i].name+"'. Fix the calendar first — the planner will not double-book you.");
  var usableEnd=end-buffer;
  var gaps=[],cursor=start;
  meetings.forEach(function(m){if(m.start>cursor)gaps.push({start:cursor,end:m.start});cursor=Math.max(cursor,m.end);});
  if(cursor<usableEnd)gaps.push({start:cursor,end:usableEnd});
  var ordered=tasks.slice().sort(function(a,b){return a.pri-b.pri||b.mins-a.mins||a.idx-b.idx;});
  var placed=[],overflow=[];
  ordered.forEach(function(t){var done=false;
    for(var g=0;g<gaps.length&&!done;g++){var gap=gaps[g];
      if(gap.end-gap.start>=t.mins){placed.push({name:t.name,pri:t.pri,start:gap.start,end:gap.start+t.mins});
        gap.start=gap.start+t.mins+breakM;done=true;}}
    if(!done)overflow.push(t);});
  var timeline=[];
  meetings.forEach(function(m){timeline.push({start:m.start,end:m.end,label:"MEETING  "+m.name});});
  placed.forEach(function(p){timeline.push({start:p.start,end:p.end,label:"P"+p.pri+" FOCUS  "+p.name});});
  timeline.sort(function(a,b){return a.start-b.start;});
  var focusMins=placed.reduce(function(s,p){return s+(p.end-p.start);},0);
  var meetMins=meetings.reduce(function(s,m){return s+(m.end-m.start);},0);
  var dayMins=end-start;
  var out=["Focus day plan — "+hhmm(start)+" to "+hhmm(end)+" ("+dayMins+" minutes, "+buffer+" kept as end-of-day buffer)","",
    "=== Your day ==="];
  var prev=start;
  timeline.forEach(function(b){if(b.start>prev)out.push(hhmm(prev)+"-"+hhmm(b.start)+"  (break / slack, "+(b.start-prev)+" min)");
    out.push(hhmm(b.start)+"-"+hhmm(b.end)+"  "+b.label+"  ("+(b.end-b.start)+" min)");prev=Math.max(prev,b.end);});
  if(prev<end)out.push(hhmm(prev)+"-"+hhmm(end)+"  (buffer / shutdown, "+(end-prev)+" min)");
  out.push("","=== The maths ===",
    "Meetings: "+meetMins+" min ("+Math.round(meetMins/dayMins*100)+"% of the day)",
    "Planned focus: "+focusMins+" min across "+placed.length+" task(s); longest block "+(placed.length?Math.max.apply(null,placed.map(function(p){return p.end-p.start;})):0)+" min",
    "Breaks are built in after each focus block ("+breakM+" min) — they show as slack between blocks.");
  if(overflow.length){out.push("","=== Overflow — does not fit today ("+overflow.reduce(function(s,t){return s+t.mins;},0)+" min) ===");
    overflow.forEach(function(t){out.push("- P"+t.pri+" "+t.name+" ("+t.mins+" min)");});
    var mustOverflow=overflow.filter(function(t){return t.pri===1;});
    out.push(mustOverflow.length?"WARNING: "+mustOverflow.length+" must-do task(s) do not fit. Options in order: drop or shorten a meeting, split the task, move a P2/P3 out, or renegotiate the deadline today — not at 17:55."
      :"Only should/nice tasks overflowed — that is a healthy plan. Carry them to tomorrow deliberately, not guiltily.");}
  else out.push("","Everything fits, with buffer intact. Protect it: new requests today trade against the P3 list, not against the buffer.");
  out.push("","Shutdown checklist (last 10 minutes): tick off what actually finished · move overflow to tomorrow with a reason · write tomorrow's top 3 · close the loops you opened in chat/email.",
    "Limits: estimates are yours — if tasks routinely overrun by half, multiply your minutes by 1.5 before planning. Energy is not modelled: put P1 deep work in your sharpest hours by ordering the day start accordingly.");
  return out.join("\n");
 }});
