/* Stackpile tool: interview-prep-from-jd (IT & Workplace, Career). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("interview-prep-from-jd",{id:"interview-prep-from-jd",cat:"IT & Workplace",name:"Interview Prep from JD",desc:"Career: paste a job description to extract must-haves, likely questions per skill, a STAR story bank to prepare, honest gaps, and a day-by-day prep plan.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="ijRole">Role / company (optional)</label><input type="text" id="ijRole" value="Senior Data Engineer"></div><div><label class="f" for="ijDays">Days until interview</label><input type="number" id="ijDays" value="5" min="1" max="60"></div></div><div class="row"><div><label class="f" for="ijJd">Job description — paste the full text</label><textarea id="ijJd" rows="10">Senior Data Engineer. Must have strong SQL and Snowflake experience, dbt for transformations, and Airflow for orchestration. Required: data modelling, Python for pipelines, AWS S3 and Glue. Nice to have: Kafka, Spark, Terraform. You will own ingestion from APIs, build data quality checks, mentor junior engineers, and work with stakeholders on reporting. 5+ years of experience. Strong communication skills.</textarea></div></div><div class="row"><div><label class="f" for="ijSkills">Your skills — comma separated, only what you can defend in depth</label><textarea id="ijSkills" rows="3">SQL, Snowflake, dbt, Airflow, Python, data modelling, data quality</textarea></div></div><p class="mono">On-device only. Gaps are reported honestly: a skill in the JD that is not in your list is a gap to bridge from adjacent experience, never something to claim. Optional BYOK prompt at the end for your own AI account; no key is collected here.</p>',
 noInput:true,
 run:function(){
  var jd=($("ijJd").value||"").trim(),role=($("ijRole").value||"").trim()||"this role";
  var days=parseFloat($("ijDays").value);if(!(days>=1&&days<=60)||Math.floor(days)!==days)throw new Error("Days until interview must be a whole number from 1 to 60.");
  if(jd.length<120)throw new Error("Paste the fuller job description (at least a paragraph) — a title alone contains no must-haves to extract. Got "+jd.length+" characters.");
  var mine=($("ijSkills").value||"").toLowerCase().split(/[,\n]/).map(function(s){return s.trim();}).filter(Boolean);
  var BANK={
   "SQL":"Walk me through a slow query you fixed: how did you find the cause, and what changed?",
   "Snowflake":"How do you control Snowflake cost — warehouse sizing, auto-suspend, clustering — and how do you prove it worked?",
   "dbt":"How do you structure dbt models (staging/intermediate/marts) and test them? What breaks first at scale?",
   "Airflow":"How do you design an Airflow DAG that is idempotent and safe to backfill?",
   "Python":"Show how you would ingest a paginated REST API in Python with retries and rate-limit handling.",
   "AWS":"Which AWS services have you run in production, and what did you own versus what was managed for you?",
   "Spark":"When does Spark beat a warehouse, and how do you debug a skewed join?",
   "Kafka":"How do you guarantee exactly-once-ish delivery from Kafka into a warehouse, and what do you do about late data?",
   "Terraform":"How do you structure Terraform state and modules so a team can change infra safely?",
   "Kubernetes":"How do you debug a pod in CrashLoopBackOff, step by step?",
   "Docker":"What makes a production Dockerfile different from a tutorial one?",
   "Java":"Explain how you would find a memory leak in a long-running Java service.",
   "JavaScript":"Explain the event loop and a bug it caused you in production.",
   "React":"How do you decide state lives in a component, a store, or the server?",
   "data modelling":"Design a dimensional model for orders with returns: facts, dimensions, grain, slowly changing dimensions.",
   "data quality":"What data-quality checks do you run, where, and what happens when one fails at 3am?",
   "APIs":"How do you design an API that other teams can depend on for years (versioning, errors, idempotency)?",
   "CI/CD":"Describe your pipeline from commit to production and where it has failed you.",
   "testing":"What do you test, what do you deliberately not test, and how do you keep the suite fast?",
   "system design":"Design this system end to end: requirements first, then data flow, storage, failure modes, cost.",
   "leadership":"Tell me about a technical decision you drove that others initially disagreed with.",
   "mentoring":"How have you grown a junior engineer, concretely, in the last year?",
   "stakeholders":"Tell me about a stakeholder who wanted the wrong thing. What did you do?",
   "communication":"Explain your current project to a non-technical manager in two minutes."};
  var DETECT=[["SQL",/\bsql\b/i],["Snowflake",/snowflake/i],["dbt",/\bdbt\b/i],["Airflow",/airflow/i],
   ["Python",/python/i],["AWS",/\baws\b|amazon web/i],["Spark",/spark|pyspark/i],["Kafka",/kafka/i],
   ["Terraform",/terraform/i],["Kubernetes",/kubernetes|\bk8s\b/i],["Docker",/docker/i],["Java",/\bjava\b(?!script)/i],
   ["JavaScript",/javascript|typescript/i],["React",/react/i],["data modelling",/data model|dimensional|star schema/i],
   ["data quality",/data quality|soda|great expectations/i],["APIs",/\bapi|rest\b|graphql/i],
   ["CI/CD",/ci\/cd|continuous integration|jenkins|github actions/i],["testing",/\btest|tdd\b/i],
   ["system design",/system design|architecture|scalab/i],["leadership",/lead|own|drive|mentor/i],
   ["mentoring",/mentor|coach|junior/i],["stakeholders",/stakeholder|business partner/i],
   ["communication",/communication|present/i]];
  var found=DETECT.filter(function(d){return d[1].test(jd);}).map(function(d){return d[0];});
  if(!found.length)throw new Error("No recognised skills found in that JD text. Paste the responsibilities/requirements section, not just the company blurb.");
  function have(skill){var s=skill.toLowerCase();return mine.some(function(m){return m===s||s.indexOf(m)>=0||m.indexOf(s)>=0;});}
  var strong=found.filter(have),gaps=found.filter(function(s){return !have(s);});
  var lines=jd.split(/\n|(?<=\.)\s+/).map(function(s){return s.trim();}).filter(Boolean);
  var must=lines.filter(function(l){return /\b(must|required|essential|strong|proven|expert)\b/i.test(l);}).slice(0,6);
  var nice=lines.filter(function(l){return /nice to have|preferred|bonus|plus\b/i.test(l);}).slice(0,4);
  var years=/(\d+)\s*\+?\s*(?:years|yrs)/i.exec(jd);
  var out=["Interview prep — "+role+", "+days+" day"+(days===1?"":"s")+" to prepare","",
    "JD signals: "+found.length+" skill areas detected"+(years?", experience asked: "+years[1]+"+ years":"")+".",
    "You can defend: "+(strong.length?strong.join(", "):"none of the detected skills are in your list — check spelling, or this role is a stretch"),
    "Gaps to bridge (do not claim these): "+(gaps.length?gaps.join(", "):"none detected"),""];
  if(must.length){out.push("=== Must-have lines from the JD (prepare evidence for each) ===");must.forEach(function(l){out.push("- "+l.slice(0,180));});out.push("");}
  if(nice.length){out.push("=== Nice-to-have lines (one honest sentence each is enough) ===");nice.forEach(function(l){out.push("- "+l.slice(0,180));});out.push("");}
  out.push("=== Likely questions — your strong areas (expect depth) ===");
  strong.forEach(function(s){out.push("- ["+s+"] "+BANK[s]);});
  if(gaps.length){out.push("","=== Likely questions — gap areas (prepare a bridge, not a bluff) ===");
    gaps.forEach(function(s){out.push("- ["+s+"] "+BANK[s]);
      out.push("  Bridge: \"I have not run "+s+" in production. The closest I have owned is [adjacent system], where I [transferable result]. Here is how I would approach "+s+" in the first month: [learn, pair, small safe change].\"");});}
  out.push("","=== STAR story bank — prepare one story per prompt (Situation, Task, Action, Result with a number) ===",
    "- Hardest technical problem you solved end to end.",
    "- A production failure you owned: detection, fix, prevention.",
    "- A disagreement with a stakeholder or teammate, and how it ended.",
    "- Something you automated or simplified that saved measurable time/money.",
    "- A project that went wrong or slipped: what you changed afterwards.",
    "- Your current project in 2 minutes: problem, your role, stack, impact, what you would redo.",
    "","=== Prep plan for "+days+" day(s) ===");
  var phases=["Deep-dive your strong areas: answer each question above out loud, timed, with one production example each.",
    "Gap bridges + fundamentals of gap skills at say-as-is level: what it is, when it is used, how it compares to what you know.",
    "STAR stories: write bullets, rehearse to 2 minutes each, attach a number to every result.",
    "Mock round: full run with a friend or recorded; fix the two weakest answers only.",
    "Company/role research from public sources, your questions for them, logistics, early night."];
  for(var d=1;d<=days;d++){var idx=days===1?4:Math.min(4,Math.floor((d-1)/days*5));
    out.push("Day "+d+": "+phases[idx]);}
  out.push("","=== Questions to ask them ===",
    "- What does success in this role look like at 90 days, and who judges it?",
    "- What is the team shape — who would I report to, and who reviews my work?",
    "- What is the hardest current problem this hire is expected to take on?",
    "- How are on-call, releases and incidents handled?",
    "- What are the next steps and timeline after this round?",
    "","Honesty rules: never claim a gap skill, a tool you only read about, or years you cannot evidence. Interviewers probe exactly the claims that sound inflated; a clean bridge beats a caught bluff every time.",
    "","=== Optional BYOK prompt (your own AI account/key — nothing is sent from here) ===",
    "\"Act as the interviewer for "+role+". Ask me one question at a time from this JD, probe weak answers, and score specificity. JD:\\n\" + paste the JD.");
  return out.join("\n");
 }});
