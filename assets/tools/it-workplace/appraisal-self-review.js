/* Stackpile tool: appraisal-self-review (IT & Workplace, Career). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("appraisal-self-review",{id:"appraisal-self-review",cat:"IT & Workplace",name:"Appraisal Self-Review Builder",desc:"Career: turn raw achievements into impact bullets with metrics and scope, map evidence to competencies, and flag claims that need numbers before your manager reads them.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="apRole">Your role</label><input type="text" id="apRole" value="Senior Data Engineer"></div><div><label class="f" for="apPeriod">Review period</label><input type="text" id="apPeriod" value="Apr 2026 - Mar 2027"></div><div><label class="f" for="apRating">Self-rating you are aiming for (optional)</label><input type="text" id="apRating" value="Exceeds expectations"></div></div><div class="row"><div><label class="f" for="apWins">Achievements — one per line: what you did | metric/result | scope (team, users, money)</label><textarea id="apWins" rows="7">Rebuilt the nightly ingestion pipeline | runtime cut from 6h to 40min, failures down 80% | 27 source systems, 4 downstream teams\nAdded data-quality checks to the warehouse | caught 12 bad loads before reporting | finance and sales dashboards\nMentored two junior engineers | both shipped their first production models | team of 6\nLed the migration to the new warehouse | finished 2 weeks early | whole data platform</textarea></div></div><div class="row"><div><label class="f" for="apGoals">Goals from last review — one per line: goal | outcome</label><textarea id="apGoals" rows="3">Own one platform area end to end | done - ingestion is mine\nImprove stakeholder communication | monthly demo started, feedback positive</textarea></div></div><div class="row"><div><label class="f" for="apGrowth">Challenges / growth areas (honest, one per line)</label><textarea id="apGrowth" rows="3">Estimation on cross-team projects still optimistic\nWant deeper production Python experience</textarea></div></div><p class="mono">On-device only — nothing you type leaves the browser. The builder never invents metrics: lines without numbers are flagged so you add the real ones. Optional BYOK: a polish prompt is generated at the end for your own AI key or account; no key is collected here.</p>',
 noInput:true,
 run:function(){
  var role=($("apRole").value||"").trim()||"your role",period=($("apPeriod").value||"").trim(),rating=($("apRating").value||"").trim();
  var winsRaw=($("apWins").value||"").trim();
  if(!winsRaw)throw new Error("Add at least one achievement: what you did | metric/result | scope. Example: Cut report runtime | 6h to 40min | finance team");
  var WEAK=/^(helped|worked on|was involved|participated|assisted|supported|did|handled)\b/i;
  var STRONG=/^(led|built|designed|delivered|shipped|cut|reduced|increased|automated|migrated|launched|owned|drove|mentored|introduced|fixed|scaled|saved)\b/i;
  var COMP=[["Delivery & execution",/\b(shipped|delivered|launched|finished|migration|deadline|early|released)\b/i],
    ["Technical depth",/\b(pipeline|warehouse|architecture|performance|runtime|latency|scaled|automated|system|platform|quality checks)\b/i],
    ["Business impact",/\b(revenue|cost|saved|users|customers|finance|sales|dashboards|reporting|money)\b/i],
    ["Leadership & mentoring",/\b(led|mentored|owned|drove|coached|reviewed|hiring|team)\b/i],
    ["Collaboration",/\b(stakeholder|cross-team|partnered|demo|communication|downstream|teams)\b/i],
    ["Quality & reliability",/\b(quality|failures|reliability|caught|tests|incidents|accuracy)\b/i]];
  var wins=winsRaw.split(/\n/).map(function(s){return s.trim();}).filter(Boolean).map(function(line){
    var p=line.split("|").map(function(s){return s.trim();});
    return {what:p[0]||"",metric:p[1]||"",scope:p[2]||"",line:line};});
  if(wins.length>30)throw new Error("At most 30 achievements — pick the strongest 5-8 for the review itself; the rest belong in a brag document.");
  wins.forEach(function(w){if(!w.what)throw new Error("An achievement line is missing what you did: '"+w.line+"'");});
  var flags=[];
  wins.forEach(function(w,i){var n="Achievement "+(i+1)+" ('"+w.what.slice(0,50)+"')";
    if(!w.metric)flags.push(n+": no metric/result — add a number (time, %, count, money) or the outcome in words.");
    else if(!/\d/.test(w.metric))flags.push(n+": result has no number ('"+w.metric+"') — quantify it if you honestly can.");
    if(!w.scope)flags.push(n+": no scope — who benefited, how many users/teams/systems?");
    if(WEAK.test(w.what))flags.push(n+": starts with a weak verb — say what YOU did (led, built, owned), not that you were nearby.");
    if(!STRONG.test(w.what)&&!WEAK.test(w.what))flags.push(n+": consider a stronger opening verb (led, built, cut, shipped).");});
  function bullet(w){var s=w.what.replace(/\.$/,"");s=s.charAt(0).toUpperCase()+s.slice(1);
    if(w.metric)s+=" — "+w.metric;if(w.scope)s+=" ("+w.scope+")";return "- "+s+".";}
  var withMetric=wins.filter(function(w){return /\d/.test(w.metric);}).length;
  var out=["Appraisal self-review — "+role+(period?", "+period:""),"",
    "Evidence strength: "+wins.length+" achievements, "+withMetric+" with a numeric result ("+Math.round(withMetric/wins.length*100)+"%). "+
    (withMetric/wins.length>=0.6?"That is a credible, checkable review.":"Below 60% numeric — managers discount unquantified claims; add numbers before submitting."),"",
    "=== Summary paragraph (edit into your voice) ===",
    "As "+role+(period?" during "+period:"")+", my strongest contributions were: "+
    wins.slice(0,3).map(function(w){return w.what.charAt(0).toLowerCase()+w.what.slice(1)+(w.metric?" ("+w.metric+")":"");}).join("; ")+
    ". The sections below evidence impact, scope and growth against last period goals.","",
    "=== Impact bullets (paste-ready) ==="];
  wins.forEach(function(w){out.push(bullet(w));});
  out.push("","=== Competency evidence map ===");
  COMP.forEach(function(c){var hits=wins.filter(function(w){return c[1].test(w.line);});
    out.push(c[0]+": "+(hits.length?hits.length+" achievement(s) — e.g. '"+hits[0].what.slice(0,70)+"'":"NO EVIDENCE in your list — add an example or expect this to be scored on impression"));});
  var goalsRaw=($("apGoals").value||"").trim();
  if(goalsRaw){out.push("","=== Last period goals ===");
    goalsRaw.split(/\n/).map(function(s){return s.trim();}).filter(Boolean).forEach(function(g){
      var p=g.split("|").map(function(s){return s.trim();});
      out.push("- "+p[0]+": "+(p[1]||"OUTCOME MISSING — state done / partial / missed and why"));});}
  var growthRaw=($("apGrowth").value||"").trim();
  out.push("","=== Growth areas (framed honestly) ===");
  if(growthRaw)growthRaw.split(/\n/).map(function(s){return s.trim();}).filter(Boolean).forEach(function(g){
    out.push("- "+g.replace(/\.$/,"")+". Next step: name one concrete action and date before you submit — a growth area without a plan reads as a confession, with a plan it reads as ownership.");});
  else out.push("- None entered. Every credible review names one real growth area; 'no weaknesses' damages the rest of the document.");
  if(rating)out.push("","=== Self-rating: "+rating+" ===",
    "Justify it in one line per rating criterion using the bullets above. If your company calibrates against peers, evidence with scope (team/org/company) is what survives the room — adjectives do not.");
  if(flags.length){out.push("","=== Fix before submitting ("+flags.length+") ===");flags.forEach(function(f){out.push("- "+f);});}
  else out.push("","No structural flags: every achievement has a result, scope and an active verb.");
  out.push("","Checklist: numbers match what your manager can verify · no confidential figures your company forbids in reviews · credit collaborators by name where they mattered · keep a copy outside company systems where policy allows.",
    "","=== Optional BYOK polish prompt (use with your own AI account/key — nothing is sent from here) ===",
    "\"Rewrite this self-review for a "+role+" in a confident, specific tone. Keep every number and fact exactly as written, invent nothing, cut filler, keep it under 400 words:\\n\" + paste the bullets above.");
  return out.join("\n");
 }});
