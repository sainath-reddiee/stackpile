/* Stackpile tool: ticket-bug-builder (IT & Workplace). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("ticket-bug-builder",{id:"ticket-bug-builder",cat:"IT & Workplace",name:"Ticket / Bug Report Builder",desc:"Steps, expected, actual, environment and logs in — a Jira, GitHub or Azure DevOps-ready bug ticket with a severity helper out. Logs are masked.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="tbSummary">Summary — one line: what breaks, where</label><input type="text" id="tbSummary" value="Checkout fails with 500 when customer name is empty"></div></div><div class="row"><div><label class="f" for="tbSteps">Steps to reproduce — one per line</label><textarea id="tbSteps" rows="4">Open checkout with an item in cart\nClear the customer name field\nClick Pay now</textarea></div><div><label class="f" for="tbExpected">Expected behaviour</label><textarea id="tbExpected" rows="2">Validation message: customer name is required</textarea></div><div><label class="f" for="tbActual">Actual behaviour</label><textarea id="tbActual" rows="2">HTTP 500, generic error page, order not created</textarea></div></div><div class="row"><div><label class="f" for="tbEnv">Environment (app version, browser/device, env, account type)</label><input type="text" id="tbEnv" value="prod, checkout v2.4.1, Chrome 131, guest checkout"></div><div><label class="f" for="tbImpact">Impact</label><select id="tbImpact"><option value="all">All users, core flow down</option><option value="many" selected>Many users, core flow broken with workaround</option><option value="some">Some users / edge case</option><option value="cosmetic">Cosmetic only</option></select></div><div><label class="f" for="tbUrgency">Urgency</label><select id="tbUrgency"><option value="now">Now — revenue/safety/data at risk</option><option value="soon" selected>Soon — this sprint</option><option value="later">Later — backlog is fine</option></select></div></div><div class="row"><div><label class="f" for="tbLogs">Logs / error text (optional — masked in output)</label><textarea id="tbLogs" rows="3">2026-12-13 09:16:03 ERROR NullPointerException at OrderService.validate:84 token=abc123secret</textarea></div></div><p class="mono">A bug ticket that a stranger can reproduce gets fixed. This builder flags what is missing instead of letting it bounce back.</p>',
 noInput:true,
 run:function(){
  var summary=($("tbSummary").value||"").trim();
  var steps=($("tbSteps").value||"").split(/\r?\n/).map(function(s){return s.trim().replace(/^\d+[.)]\s*/,"");}).filter(Boolean);
  var expected=($("tbExpected").value||"").trim(), actual=($("tbActual").value||"").trim();
  var env=($("tbEnv").value||"").trim(), logs=($("tbLogs").value||"").trim();
  var impact=($("tbImpact")&&$("tbImpact").value)||"some", urgency=($("tbUrgency")&&$("tbUrgency").value)||"later";
  if(!summary)throw new Error("Write a one-line summary: what breaks, where. Example: Checkout fails with 500 when customer name is empty.");
  if(summary.length<15)throw new Error("Summary is too vague to triage ('"+summary+"'). Name the feature and the failure.");
  if(!steps.length)throw new Error("Add at least one reproduction step — without steps this bounces back as cannot reproduce.");
  if(!expected||!actual)throw new Error("Fill both Expected and Actual. The gap between them is the bug.");
  function mask(s){return s.replace(/\b(password|secret|token|api[_-]?key)\s*[:=]\s*\S+/gi,"$1=[MASKED]").replace(/\bBearer\s+\S+/gi,"Bearer [MASKED]").replace(/\b[\w.+-]+@[\w-]+\.[\w.]+\b/g,"[MASKED-EMAIL]").replace(/\beyJ[A-Za-z0-9_\-]{8,}\.[A-Za-z0-9_\-]{4,}\.[A-Za-z0-9_\-]{4,}\b/g,"[MASKED-JWT]");}
  var MATRIX={all:{now:"P1 — Critical",soon:"P1 — Critical",later:"P2 — High"},
    many:{now:"P1 — Critical",soon:"P2 — High",later:"P3 — Medium"},
    some:{now:"P2 — High",soon:"P3 — Medium",later:"P3 — Medium"},
    cosmetic:{now:"P3 — Medium",soon:"P4 — Low",later:"P4 — Low"}};
  var sev=(MATRIX[impact]&&MATRIX[impact][urgency])||"P3 — Medium";
  var missing=[];
  if(!env)missing.push("Environment (version, browser/device, prod vs staging) — the first question triage will ask.");
  if(!logs)missing.push("Logs or exact error text — attach the masked block or a screenshot.");
  if(steps.length===1)missing.push("Only one step — add the starting state (logged in? cart contents? data needed?).");
  if(!/\d|error|fail|500|404|crash|blank|wrong/i.test(summary+actual))missing.push("No concrete symptom named — quote the exact error message or status code.");
  var body=["## Summary",mask(summary),"",
    "## Steps to reproduce"].concat(steps.map(function(s,i){return (i+1)+". "+mask(s);}))
    .concat(["","## Expected behaviour",mask(expected),"","## Actual behaviour",mask(actual),"",
    "## Environment",env?mask(env):"(not provided — add version, browser/device, environment)","",
    "## Severity",sev+" (impact: "+impact+", urgency: "+urgency+")"]);
  if(logs)body.push("","## Logs / error (masked)","```",mask(logs),"```");
  body.push("","## Acceptance criteria","- [ ] Steps above no longer reproduce the actual behaviour","- [ ] Expected behaviour verified in the same environment","- [ ] Regression test or monitoring added where practical");
  var out=["Bug ticket — built on-device. Suggested severity: "+sev,"",
    "=== Markdown (GitHub / GitLab / Azure DevOps) ==="].concat(body).concat([
    "","=== Jira (wiki markup) ===",
    "h2. Summary",mask(summary),"h2. Steps to reproduce"].concat(steps.map(function(s,i){return "# "+mask(s);}))
    .concat(["h2. Expected",mask(expected),"h2. Actual",mask(actual),
    "h2. Environment",env?mask(env):"(not provided)","Priority: "+sev.split(" — ")[0]]));
  out.push("","=== Quality check ===");
  if(!missing.length)out.push("  Complete: summary, steps, expected vs actual, environment and evidence are all present.");
  missing.forEach(function(m){out.push("  Missing: "+m);});
  out.push("","Limits: severity is an impact x urgency heuristic — your team priority scheme wins. Masking covers labelled secrets and tokens; skim logs for anything unlabelled before attaching.");
  return out.join("\n");
 }});
