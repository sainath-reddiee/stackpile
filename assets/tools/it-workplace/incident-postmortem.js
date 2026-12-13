/* Stackpile tool: incident-postmortem (IT & Workplace). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("incident-postmortem",{id:"incident-postmortem",cat:"IT & Workplace",name:"Incident Timeline + Postmortem",desc:"Timestamped incident notes in, sorted timeline with MTTR and a blameless postmortem with action items out — ready for Confluence or Notion.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="incTitle">Incident title</label><input type="text" id="incTitle" value="Checkout API 5xx spike — 13 Dec 2026"></div><div><label class="f" for="incImpact">Impact (users, revenue, duration if known)</label><input type="text" id="incImpact" value="Checkout failing for ~30% of users; orders delayed, none lost"></div></div><div class="row"><div><label class="f" for="incIn">Timeline notes — one event per line, starting with a time (09:14, 2026-12-13 09:14, or ISO). Words detected/alert, mitigated, resolved set the MTTR markers.</label><textarea id="incIn" rows="10">09:02 deploy of checkout v2.4.1 completed\n09:14 alert fired: checkout 5xx above 5% — detected by monitoring\n09:21 on-call acknowledged, started investigating payment timeouts\n09:38 root cause suspected: new retry logic exhausting DB connections\n09:47 mitigated: retry logic disabled via feature flag, error rate falling\n10:05 resolved: 5xx back to baseline for 15 minutes\nTODO: add connection-pool saturation alert (owner: Priya)\nTODO: load-test retry behaviour before re-enabling</textarea></div></div><p class="mono">Blameless by construction: the template asks what the system allowed, not who to blame. On-device only.</p>',
 noInput:true,
 run:function(){
  var title=($("incTitle").value||"").trim()||"Incident";
  var impact=($("incImpact").value||"").trim();
  var raw=($("incIn").value||"").trim();
  if(!raw)throw new Error("Paste timestamped incident notes first — one event per line, starting with the time.");
  function mask(s){return s.replace(/\b(password|secret|token)\s*[:=]\s*\S+/gi,"$1=[MASKED]").replace(/\bBearer\s+\S+/gi,"Bearer [MASKED]").replace(/\b[\w.+-]+@[\w-]+\.[\w.]+\b/g,"[MASKED-EMAIL]");}
  var events=[],actions=[],untimed=[];
  raw.split(/\r?\n/).map(function(l){return l.trim();}).filter(Boolean).forEach(function(l){
    if(/^(todo|action)\s*[:\-]/i.test(l)){actions.push(mask(l.replace(/^(todo|action)\s*[:\-]\s*/i,"")));return;}
    var m=l.match(/^(\d{4}-\d{2}-\d{2})[ T](\d{1,2}):(\d{2})(?::(\d{2}))?\s*[-—:]?\s*(.*)$/)||l.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*[-—:]?\s*(.*)$/);
    if(!m){untimed.push(mask(l));return;}
    var mins,text,label;
    if(m.length===6){mins=Number(m[2])*60+Number(m[3]);label=m[1]+" "+m[2]+":"+m[3];text=m[5];}
    else{mins=Number(m[1])*60+Number(m[2]);label=m[1]+":"+m[2];text=m[4];}
    if(Number(label.slice(-5,-3))>23||Number(label.slice(-2))>59)throw new Error("Line '"+l+"' has an impossible time. Use 24-hour HH:MM.");
    events.push({mins:mins,label:label,text:mask(text)});
  });
  if(events.length<2)throw new Error("Found "+events.length+" timestamped event(s). A timeline needs at least two, each starting with HH:MM or YYYY-MM-DD HH:MM.");
  events.sort(function(a,b){return a.mins-b.mins;});
  function find(re){for(var i=0;i<events.length;i++)if(re.test(events[i].text))return events[i];return null;}
  var detected=find(/\b(detected|alert|alarm|paged|reported)\b/i);
  var mitigated=find(/\b(mitigated|mitigation|workaround|rolled back|rollback|flag disabled)\b/i);
  var resolved=find(/\b(resolved|recovered|back to (normal|baseline)|all clear)\b/i);
  function dur(a,b){if(!a||!b)return null;var d=b.mins-a.mins;if(d<0)d+=1440;return d;}
  function fmtD(d){return d===null?"unknown":d>=60?Math.floor(d/60)+"h "+(d%60)+"m":d+" min";}
  var start=events[0],end=events[events.length-1];
  var out=["# Postmortem: "+title,"",
    "## Summary","<Two or three sentences: what broke, who felt it, how it ended. Write this last.>","",
    "## Impact",impact||"<Fill in: users affected, requests/orders affected, revenue or SLA impact, data loss if any.>",
    "","## Timeline (all times as noted; sorted for you)"];
  events.forEach(function(e,i){
    var gap=i?(" (+"+fmtD(dur(events[i-1],e))+" after previous)"):"";
    out.push("- "+e.label+" — "+e.text+gap);});
  out.push("","## Key durations",
    "- First noted event to last: "+fmtD(dur(start,end)),
    "- Detection: "+(detected?detected.label+" ("+detected.text+")":"not marked — add the word detected/alert to that line"),
    "- Time to mitigate (detected to mitigated): "+fmtD(dur(detected,mitigated)),
    "- MTTR (detected to resolved): "+fmtD(dur(detected,resolved)),
    "- Total incident window (first event to resolved): "+fmtD(dur(start,resolved)),
    "","## Root cause","<The technical cause, verified — not the first suspicion. If unverified, say so and name the experiment that would verify it.>",
    "","## Contributing factors (blameless)",
    "- What did the system/process allow that made this possible or slow to catch?",
    "- Which alert, dashboard, test or review step was missing — not who missed it?",
    "","## What went well","- <Detection, comms, rollback speed — keep these.>",
    "","## What went poorly","- <Delays, blind spots, unclear ownership.>",
    "","## Action items");
  if(!actions.length)out.push("- [ ] (none captured — add TODO: lines to the notes, each with an owner and a date)");
  actions.forEach(function(a){out.push("- [ ] "+a+( /owner/i.test(a)?"":" — owner: ?  due: ?"));});
  out.push("","## Lessons","<What a new team member should take from this incident.>");
  if(untimed.length)out.push("","Lines without timestamps (kept, not placed on the timeline):",untimed.map(function(u){return "- "+u;}).join("\n"));
  out.push("","Limits: times are taken as written in one timezone; an incident crossing midnight is handled by adding a day to negative gaps, but multi-day incidents need full dates on every line. MTTR markers come from keywords — check they landed on the right events.");
  return out.join("\n");
 }});
