/* Stackpile tool: email-slack-tone-templates (IT & Workplace). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("email-slack-tone-templates",{id:"email-slack-tone-templates",cat:"IT & Workplace",name:"Email / Slack Tone Templates",desc:"Workplace messages that land: escalation, follow-up, delay, leave, pushback and more — in polite, firm, urgent or friendly tone, for email or Slack, three lengths each.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="etScenario">Scenario</label><select id="etScenario"><option value="followup">Follow-up / nudge</option><option value="escalation">Escalation</option><option value="delay">Delay / deadline slip</option><option value="leave">Leave request</option><option value="pushback">Pushback / saying no</option><option value="askhelp">Asking for help</option><option value="decline">Declining a meeting</option><option value="thanks">Thank-you / appreciation</option><option value="status">Status update</option><option value="intro">Introduction / first contact</option></select></div><div><label class="f" for="etChannel">Channel</label><select id="etChannel"><option value="email">Email</option><option value="slack">Slack / chat</option></select></div><div><label class="f" for="etTone">Tone</label><select id="etTone"><option value="polite">Polite</option><option value="firm">Firm</option><option value="urgent">Urgent</option><option value="friendly">Friendly</option></select></div></div><div class="row"><div><label class="f" for="etTo">Recipient name</label><input type="text" id="etTo" value="Priya"></div><div><label class="f" for="etFrom">Your name</label><input type="text" id="etFrom" value="Alex"></div><div><label class="f" for="etDeadline">Deadline / date (optional)</label><input type="text" id="etDeadline" value="Friday EOD"></div></div><div class="row"><div><label class="f" for="etTopic">Topic — what this is about</label><input type="text" id="etTopic" value="the warehouse access approval"></div></div><div class="row"><div><label class="f" for="etContext">Context — facts, one per line</label><textarea id="etContext" rows="3">Requested on Monday, ticket DATA-482\nTwo downstream reports are blocked on it</textarea></div></div><div class="row"><div><label class="f" for="etAsk">The ask — exactly what you need them to do</label><input type="text" id="etAsk" value="approve the access request or tell me who can"></div></div><p class="mono">On-device only, template-based: your words are assembled, never rewritten by a server. Optional BYOK prompt at the end if you want your own AI to polish a draft — no key is collected here.</p>',
 noInput:true,
 run:function(){
  var scenario=$("etScenario").value,channel=$("etChannel").value,tone=$("etTone").value;
  var to=($("etTo").value||"").trim(),from=($("etFrom").value||"").trim(),
      deadline=($("etDeadline").value||"").trim(),topic=($("etTopic").value||"").trim(),ask=($("etAsk").value||"").trim();
  var context=($("etContext").value||"").split(/\n/).map(function(s){return s.trim();}).filter(Boolean);
  if(!topic)throw new Error("Topic is required — a message without a named subject gets ignored. E.g. 'the warehouse access approval'.");
  var NEEDS_ASK={followup:1,escalation:1,askhelp:1,pushback:1};
  if(NEEDS_ASK[scenario]&&!ask)throw new Error("This scenario needs a concrete ask: exactly what should "+(to||"they")+" do? Vague asks get vague replies.");
  var OPEN={polite:"I hope you are well.",firm:"Writing to move this forward.",urgent:"Flagging this as time-sensitive.",friendly:"Quick one from my side."};
  var CLOSE={polite:"Thank you for your time.",firm:"Please confirm either way so we can plan.",urgent:"Please respond today — if I do not hear back I will escalate through the next channel.",friendly:"Thanks a ton!"};
  var SUBJECT={followup:"Follow-up: "+topic,escalation:"Escalation: "+topic+" needs a decision",delay:"Update on "+topic+": revised timeline",
    leave:"Leave request"+(deadline?" — "+deadline:""),pushback:"Re: "+topic+" — capacity and options",askhelp:"Help needed: "+topic,
    decline:"Re: "+topic+" — cannot attend, input attached",thanks:"Thank you — "+topic,status:"Status update: "+topic,intro:"Introduction: "+topic};
  var BODY={
   followup:"Following up on "+topic+"."+(ask?" Could you please "+ask+"?":""),
   escalation:"I am escalating "+topic+" because it is now blocking delivery."+(ask?" I need you to "+ask+".":""),
   delay:"I need to share a delay on "+topic+". The honest position is below, with a revised plan rather than a surprise later.",
   leave:"I would like to request leave"+(deadline?" ("+deadline+")":"")+" in connection with "+topic+". Handover notes will be ready before I go, and I will flag anything urgent in advance.",
   pushback:"On "+topic+": I cannot take this on as scoped without dropping something else. Rather than a flat no, here are the trade-offs so we can choose deliberately.",
   askhelp:"I need help with "+topic+"."+(ask?" Specifically, could you "+ask+"?":"")+" I have already tried the obvious routes (below) so I am not wasting your time.",
   decline:"I cannot attend "+topic+", but I do not want to be a blocker: my input is below, and I am happy with the group deciding without me.",
   thanks:"Thank you for "+topic+". It made a real difference, and I wanted to say so properly rather than in passing.",
   status:"Status update on "+topic+": where things stand, what is next, and what I need.",
   intro:"Introducing myself in connection with "+topic+"."+(ask?" I would value it if you could "+ask+".":"")};
  var greet=channel==="slack"?("Hi "+(to||"there")+" — "):("Hi "+(to||"there")+",");
  var sign=channel==="slack"?(from?"\n— "+from:""):("\nBest regards"+(from?",\n"+from:""));
  var ctxBlock=context.length?(channel==="slack"?context.map(function(c){return "• "+c;}).join("\n"):context.map(function(c){return "- "+c;}).join("\n")):"";
  var deadlineLine=deadline&&scenario!=="leave"?("Timeline: needed by "+deadline+"."):"";
  function assemble(parts){return parts.filter(Boolean).join("\n\n");}
  var standard=assemble([greet,OPEN[tone]+" "+BODY[scenario],ctxBlock,deadlineLine,ask&&scenario!=="followup"&&scenario!=="escalation"&&scenario!=="askhelp"&&scenario!=="intro"?("What I need: "+ask+"."):"",CLOSE[tone]+sign]);
  var shortBody=BODY[scenario].split(". ")[0]+".";
  var short=assemble([greet,shortBody+(deadline&&scenario!=="leave"?" Needed by "+deadline+".":"")+(channel==="slack"?"":" "+CLOSE[tone])+sign]);
  var detailed=assemble([greet,OPEN[tone]+" "+BODY[scenario],
    context.length?"Background:\n"+ctxBlock:"",
    ask?"What I am asking for: "+ask+".":"",
    deadlineLine,
    "If this does not work on your side, tell me what would — I would rather adjust now than discover a problem at the deadline.",
    CLOSE[tone]+sign]);
  var out=["Message templates — "+scenario+", "+channel+", "+tone+" tone",""];
  if(channel==="email")out.push("Subject: "+SUBJECT[scenario],"");
  out.push("=== Standard (recommended) ===","",standard,"","=== Short version ===","",short,"","=== Detailed version ===","",detailed,"",
    "Tone notes: "+({polite:"polite works when the relationship matters more than speed; it fails when it buries the ask — note the ask is still explicit.",
      firm:"firm states the need and asks for confirmation either way; it is not rude, it is unambiguous.",
      urgent:"urgent must be rare to stay credible, and it names the consequence of silence — only send it if you will actually escalate.",
      friendly:"friendly suits peers and good news; do not use it for escalations, it reads as not serious."}[tone]),
    "Before sending: one ask per message · deadline is a date, not 'ASAP' · no blame words ('you failed', 'again') · re-read as the recipient on a bad day.",
    "","=== Optional BYOK polish prompt (your own AI account/key — nothing is sent from here) ===",
    "\"Rewrite this "+channel+" message in a "+tone+" tone, keep every fact, date and the exact ask, make it shorter:\\n\" + paste the standard version.");
  return out.join("\n");
 }});
