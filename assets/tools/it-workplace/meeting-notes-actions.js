/* Stackpile tool: meeting-notes-actions (IT & Workplace). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("meeting-notes-actions",{id:"meeting-notes-actions",cat:"IT & Workplace",name:"Meeting Notes to Actions",desc:"Turn a transcript or rough notes into decisions, action items with owner and date, a follow-up email, a Slack summary and Jira-ready tickets — local rules, on-device.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="mnTitle">Meeting title</label><input type="text" id="mnTitle" value="Checkout launch sync — 13 Dec"></div></div><div class="row"><div><label class="f" for="mnIn">Transcript or notes — one point per line works best. Lines with decided/agreed, will/to do/@name, blocked/risk are picked up.</label><textarea id="mnIn" rows="11">Priya: payment success rate is 92%, down from 96% last week\nWe decided to roll back the new retry logic until the bank timeout issue is fixed\nAgreed: launch date moves to 20 Dec\n@Rahul to add timeout metrics dashboard by Friday\nAnita will share the revised test plan by 16 Dec\nTODO: update the runbook with the rollback steps\nBlocked on bank sandbox access for UAT\nRisk: holiday traffic spike may exceed current DB connections\nQuestion: do we need a second approver for refunds?</textarea></div></div><p class="mono">Local rule-based extraction, on-device. Optional: paste the output into your own AI tool (bring your own key) to polish wording — nothing here needs an API key.</p>',
 noInput:true,
 run:function(){
  var title=($("mnTitle").value||"").trim()||"Meeting";
  var raw=($("mnIn").value||"").trim();
  if(!raw)throw new Error("Paste the transcript or notes first — one point per line gives the cleanest extraction.");
  var lines=raw.split(/\r?\n/).map(function(l){return l.trim().replace(/^[-*•]\s*/,"");}).filter(Boolean);
  if(lines.length<2)throw new Error("That is a single line. Paste the fuller notes so decisions and actions can be separated from discussion.");
  function mask(s){return s.replace(/\b(password|secret|token)\s*[:=]\s*\S+/gi,"$1=[MASKED]").replace(/\bBearer\s+\S+/gi,"Bearer [MASKED]");}
  var DATE_RE=/\b(by|before|on|due)\s+((?:\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*|\d{4}-\d{2}-\d{2}|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|tomorrow|EOD|end of (?:day|week|sprint)))\b/i;
  var decisions=[],actions=[],blockers=[],questions=[],other=[];
  lines.forEach(function(l){
    var clean=mask(l);
    if(/\b(decided|agreed|decision|we will go with|final call)\b/i.test(l)){decisions.push(clean.replace(/^(we\s+)?(decided|agreed)\s*(that\s+|:\s*)?/i,""));return;}
    if(/\b(blocked|blocker|risk|at risk|waiting on|dependency)\b/i.test(l)){blockers.push(clean);return;}
    if(/\?\s*$/.test(l)||/^question:/i.test(l)){questions.push(clean.replace(/^question:\s*/i,""));return;}
    var owner="",task=clean;
    var m;
    if((m=clean.match(/^@?([A-Z][a-z]+)\s+(?:will|to|owns?|is going to)\s+(.+)$/))){owner=m[1];task=m[2];}
    else if((m=clean.match(/^@([A-Za-z][\w.-]*)\s*[:\-]?\s+(.+)$/))){owner=m[1];task=m[2];}
    else if((m=clean.match(/^(?:todo|action(?: item)?|follow[- ]?up)\s*[:\-]\s*(.+)$/i))){task=m[1];}
    else if(/\b(todo|action item|please|need to|needs to|must)\b/i.test(l)){task=clean;}
    else {other.push(clean);return;}
    var dm=task.match(DATE_RE), due=dm?dm[2]:"";
    if(dm)task=task.replace(dm[0],"").replace(/\s+/g," ").trim();
    task=task.replace(/[.]+$/,"");
    actions.push({owner:owner||"(unassigned)",task:task.charAt(0).toUpperCase()+task.slice(1),due:due});
  });
  var out=[title+" — extracted on-device from "+lines.length+" line(s).","",
    "Step 1 — Decisions ("+decisions.length+")"];
  if(!decisions.length)out.push("  None detected. Mark them next time with decided/agreed so they are not re-argued later.");
  decisions.forEach(function(d){out.push("  - "+d);});
  out.push("","Step 2 — Action items ("+actions.length+")");
  if(!actions.length)out.push("  None detected. Action lines work best as: Name will do X by Friday.");
  actions.forEach(function(a,i){out.push("  "+(i+1)+". ["+a.owner+"] "+a.task+(a.due?" — by "+a.due:" — no date given, add one"));});
  var unassigned=actions.filter(function(a){return a.owner==="(unassigned)";}).length;
  if(unassigned)out.push("  Warning: "+unassigned+" action(s) have no owner. Unowned actions do not happen — assign before sending.");
  out.push("","Step 3 — Blockers and risks ("+blockers.length+")");
  if(!blockers.length)out.push("  None mentioned.");
  blockers.forEach(function(b){out.push("  - "+b);});
  out.push("","Step 4 — Open questions ("+questions.length+")");
  if(!questions.length)out.push("  None left open in the notes.");
  questions.forEach(function(q){out.push("  - "+q);});
  out.push("","=== Follow-up email (copy-ready) ===",
    "Subject: "+title+" — decisions and actions","",
    "Hi all,","",
    "Decisions:");
  (decisions.length?decisions:["(none recorded)"]).forEach(function(d){out.push("- "+d);});
  out.push("","Actions:");
  (actions.length?actions:[]).forEach(function(a){out.push("- "+a.owner+": "+a.task+(a.due?" (by "+a.due+")":""));});
  if(blockers.length){out.push("","Blockers/risks:");blockers.forEach(function(b){out.push("- "+b);});}
  out.push("","Please reply if anything above does not match your understanding.","",
    "=== Slack / Teams summary ===",
    "*"+title+"* — "+decisions.length+" decision(s), "+actions.length+" action(s)"+(blockers.length?", "+blockers.length+" blocker(s)":"")+".");
  actions.forEach(function(a){out.push("• "+a.owner+": "+a.task+(a.due?" (by "+a.due+")":""));});
  out.push("","=== Jira-ready tickets (one per action) ===");
  if(!actions.length)out.push("  (no actions to ticket)");
  actions.forEach(function(a,i){out.push("["+(i+1)+"] Summary: "+a.task,"    Assignee: "+a.owner+(a.due?"   Due: "+a.due:""),"    Description: From "+title+". Acceptance: done means the outcome is visible/verifiable, not just started.");});
  if(other.length)out.push("","Discussion lines not classified ("+other.length+") — kept so nothing is silently dropped:",other.map(function(o){return "  - "+o;}).join("\n"));
  out.push("","Limits: keyword rules, not comprehension. Sarcasm, implied actions and multi-line points can be missed or misfiled — skim the unclassified lines before sending.");
  return out.join("\n");
 }});
