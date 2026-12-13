/* Stackpile tool: oncall-handover-runbook (IT & Workplace). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("oncall-handover-runbook",{id:"oncall-handover-runbook",cat:"IT & Workplace",name:"On-call Handover + Runbook Generator",desc:"Turn shift notes into a structured on-call handover and per-alert runbooks with checks, fixes, escalation and stakeholder message templates.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="ocService">Service / team</label><input type="text" id="ocService" value="Orders API (payments team)"></div><div><label class="f" for="ocShift">Handover: from -> to, date/time</label><input type="text" id="ocShift" value="Asha -> Ravi, Fri 13 Dec 18:00 IST"></div></div><div class="row"><div><label class="f" for="ocIncidents">Active incidents, one per line: severity | title | status | owner | next step</label><textarea id="ocIncidents" rows="3">SEV2 | Checkout latency p95 above 2s in ap-south-1 | Mitigating | Asha | Watch DB connections after pool resize at 17:30\nSEV3 | Nightly report job delayed 40 min | Monitoring | Ravi | Check next run at 02:00</textarea></div></div><div class="row"><div><label class="f" for="ocChanges">Recent changes / deploys / risks, one per line</label><textarea id="ocChanges" rows="3">Deployed orders-api v1.4.2 at 16:10 (connection pool 20 -> 50)\nDB failover drill scheduled Sunday 10:00 IST\nMarketing campaign Monday 09:00, expect 3x traffic</textarea></div></div><div class="row"><div><label class="f" for="ocAlerts">Runbook alerts, one per line: alert | symptom | first checks | fix | escalate to</label><textarea id="ocAlerts" rows="3">HighErrorRate | 5xx above 2% for 5 min | Dashboard, recent deploys, DB health | Roll back last deploy if errors started after it | Payments lead + DB on-call\nQueueBacklog | Orders queue above 10k messages | Consumer lag, worker pods, downstream API | Scale workers, pause non-critical producers | Platform on-call</textarea></div></div><div class="row"><div><label class="f" for="ocMode">Generate</label><select id="ocMode"><option value="both">Handover + runbooks</option><option value="handover">Handover only</option><option value="runbook">Runbooks only</option></select></div><div><label class="f" for="ocEscalation">Escalation contacts (names/roles; phone numbers are masked)</label><input type="text" id="ocEscalation" value="Primary: Ravi, Secondary: Asha, Manager: Priya"></div></div><p class="mono">Phone numbers, emails and token-like values are masked in the output so the handover is safe to paste into chat or tickets.</p>',
 noInput:true,
 run:function(){
  var service=($("ocService").value||"").trim(),shift=($("ocShift").value||"").trim();
  var mode=($("ocMode")&&$("ocMode").value)||"both",esc=($("ocEscalation").value||"").trim();
  if(!service)throw new Error("Enter the service or team name — a handover without an owner service gets lost.");
  function mask(s){return String(s)
    .replace(/(\+?\d[\d\s-]{7,}\d)/g,function(m){var d=m.replace(/\D/g,"");return d.length>=10?"***"+d.slice(-4):m;})
    .replace(/([A-Za-z0-9._%+-]+)@([A-Za-z0-9.-]+)/g,"$1@***")
    .replace(/((?:password|secret|token|api[_-]?key)\w*\s*[=:]\s*)\S+/gi,"$1***");}
  function rows(id,cols,label){
    var raw=($(id).value||"").trim();if(!raw)return [];
    return raw.split(/\n/).filter(function(l){return l.trim();}).map(function(l,i){
      var parts=l.split("|").map(function(p){return p.trim();});
      if(parts.length<2)throw new Error(label+" line "+(i+1)+" needs pipe-separated fields. Got: '"+l.trim().slice(0,70)+"'");
      while(parts.length<cols)parts.push("");
      return parts.slice(0,cols);
    });
  }
  var incidents=rows("ocIncidents",5,"Incident"),alerts=rows("ocAlerts",5,"Alert");
  var changes=($("ocChanges").value||"").split(/\n/).map(function(l){return l.trim();}).filter(Boolean);
  if(mode!=="runbook"&&!incidents.length&&!changes.length)
    throw new Error("Add at least one active incident or a recent change/risk — an empty handover hides the quiet-shift risks. If truly quiet, write one change line: No incidents, no deploys.");
  if(mode!=="handover"&&!alerts.length)
    throw new Error("Add at least one alert line for the runbook: alert | symptom | first checks | fix | escalate to");
  incidents.forEach(function(r,i){
    if(!/^SEV[1-5]$/i.test(r[0])&&!/^(P[1-4]|critical|high|medium|low)$/i.test(r[0]))
      throw new Error("Incident line "+(i+1)+" severity '"+r[0]+"' is not recognised. Use SEV1-SEV5 (or P1-P4).");
  });
  var sevRank=function(s){var m=String(s).match(/(\d)/);return m?parseInt(m[1],10):9;};
  incidents.sort(function(a,b){return sevRank(a[0])-sevRank(b[0]);});
  var out=[];
  if(mode!=="runbook"){
    out.push("# On-call handover — "+mask(service));
    out.push("**Shift:** "+mask(shift||"(fill in from -> to and time)"));
    out.push("**Escalation:** "+mask(esc||"(fill in primary, secondary, manager)"));
    out.push("");
    var worst=incidents.length?incidents[0][0].toUpperCase():"none";
    out.push("## TL;DR");
    out.push(incidents.length
      ? incidents.length+" active incident(s), worst "+worst+". "+changes.length+" recent change/risk note(s). Details and next steps below — nothing here should surprise you at 3 AM."
      : "No active incidents. "+changes.length+" change/risk note(s) to be aware of below.");
    out.push("","## Active incidents");
    if(!incidents.length)out.push("- None. Quiet shift — still check dashboards once at shift start and confirm alert routing reaches you (send a test page).");
    incidents.forEach(function(r){
      out.push("- **"+r[0].toUpperCase()+" — "+mask(r[1])+"**");
      out.push("  - Status: "+mask(r[2]||"(not stated)")+"   Owner: "+mask(r[3]||"(unassigned — assign before handover ends)"));
      out.push("  - Next step: "+mask(r[4]||"(not stated — agree one before handover ends)"));
    });
    out.push("","## Recent changes, deploys and risks");
    if(!changes.length)out.push("- None recorded. Confirm deploys, config changes, feature flags and scheduled jobs with the outgoing on-call before accepting.");
    changes.forEach(function(c){out.push("- "+mask(c));});
    out.push("","## Watchlist for this shift",
      "- [ ] Dashboards checked at shift start (golden signals: latency, traffic, errors, saturation)",
      "- [ ] Alert routing verified — test page received on your phone, not just chat",
      "- [ ] Known noisy alerts acknowledged with expiry, not muted forever",
      "- [ ] Scheduled jobs, drills, campaigns and change freezes noted with times",
      "- [ ] Access verified: VPN, cloud console, deploy/rollback permissions, break-glass procedure");
    out.push("","## Handover checklist (outgoing -> incoming)",
      "1. Walk every active incident: impact, what was tried, what is next, who else is involved.",
      "2. Name the riskiest thing in the next 12 hours explicitly — silence reads as safety.",
      "3. Confirm escalation contacts are reachable this shift (leave, travel, time zones).",
      "4. Hand over open tickets/PRs that may page, with links, not just titles.",
      "5. Incoming repeats back top risks and next steps; fix misunderstandings now, not mid-incident.");
  }
  if(mode!=="handover"){
    if(out.length)out.push("","---","");
    out.push("# Runbooks — "+mask(service));
    alerts.forEach(function(a){
      out.push("","## Alert: "+mask(a[0]));
      out.push("**Symptom:** "+mask(a[1]||"(describe what the alert means in user terms)"));
      out.push("","**First checks (5 minutes):**");
      (a[2]?a[2].split(/[,;]/):["Dashboard golden signals","Recent deploys/config changes","Dependency health"]).forEach(function(c,i){
        if(c.trim())out.push((i+1)+". "+mask(c.trim()));});
      out.push("","**Mitigation:** "+mask(a[3]||"(fill in the fastest safe mitigation — rollback, scale, failover, feature-flag off)"));
      out.push("**Escalate to:** "+mask(a[4]||esc||"(fill in role/name and when — e.g. no improvement in 15 min, or SEV1 impact)"));
      out.push("","**While mitigating:**",
        "- Announce in the incident channel: alert, impact, what you are trying, next update time.",
        "- Prefer reversible actions (rollback, flag off, scale) over forward fixes under pressure.",
        "- Note timestamps for every action — the postmortem timeline writes itself.",
        "- Verify recovery on user-facing metrics, not just the alert clearing.");
      out.push("","**After:** confirm error budget impact, file follow-ups with owners, and update this runbook with anything that surprised you.");
    });
    out.push("","## Stakeholder message templates",
      "**Initial:** We are investigating [symptom] affecting [users/feature] since [time]. Impact: [what users see]. Next update in 30 minutes.",
      "**Update:** [Root cause or current hypothesis]. Mitigation in progress: [action]. Current impact: [improving/stable/worsening]. Next update at [time].",
      "**Resolved:** [Issue] resolved at [time]. Cause: [one line]. Impact window: [start-end], [users/requests affected]. Follow-ups: [link]. We are sorry for the disruption.");
  }
  out.push("","---","Generated handover/runbook draft — verify names, times and links before sending. Keep runbooks next to the code and rehearse the SEV1 path; an untested runbook is a hypothesis.");
  return out.join("\n");
 }});