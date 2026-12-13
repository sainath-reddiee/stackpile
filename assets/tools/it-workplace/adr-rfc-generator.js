/* Stackpile tool: adr-rfc-generator (IT & Workplace). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("adr-rfc-generator",{id:"adr-rfc-generator",cat:"IT & Workplace",name:"ADR / RFC Generator",desc:"Turn a decision and its alternatives into a review-ready ADR or RFC in Markdown — context, drivers, options table, consequences, risks and a review checklist.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="adrType">Document type</label><select id="adrType"><option value="ADR">ADR — architecture decision record</option><option value="RFC">RFC — request for comments</option></select></div><div><label class="f" for="adrStatus">Status</label><select id="adrStatus"><option>Proposed</option><option>Accepted</option><option>Rejected</option><option>Superseded</option><option>Deprecated</option></select></div><div><label class="f" for="adrDate">Date</label><input type="date" id="adrDate" value="2026-12-13"></div></div><div class="row"><div><label class="f" for="adrTitle">Title — the decision in one line</label><input type="text" id="adrTitle" value="Use dbt for all warehouse transformations"></div><div><label class="f" for="adrAuthors">Authors / reviewers</label><input type="text" id="adrAuthors" value="Data platform team; reviewers: analytics lead, DBA"></div></div><div class="row"><div><label class="f" for="adrContext">Context — problem, constraints, forces (one point per line)</label><textarea id="adrContext" rows="4">Transformations live in stored procedures nobody can test or review\nTwo teams have built the same customer logic differently\nWarehouse is Snowflake; team already writes SQL daily</textarea></div></div><div class="row"><div><label class="f" for="adrDecision">Decision / proposal</label><textarea id="adrDecision" rows="3">Adopt dbt as the single transformation layer. All new models in dbt with tests and docs; stored procedures frozen, migrated model by model.</textarea></div></div><div class="row"><div><label class="f" for="adrOptions">Alternatives considered — one per line: option | pros | cons</label><textarea id="adrOptions" rows="4">Keep stored procedures | no new tooling | untestable, logic stays duplicated\nSpark jobs | powerful, language-flexible | team has no Spark operations experience, heavier infra\ndbt (chosen) | SQL-native, tests, lineage, docs | new tool to learn, state management needed</textarea></div></div><div class="row"><div><label class="f" for="adrCons">Consequences — one per line, prefix + or -</label><textarea id="adrCons" rows="4">+ Every model gets tests, docs and lineage by default\n+ One definition of customer logic\n- Migration takes an estimated 6 weeks of part-time work\n- Team needs dbt training and CI setup</textarea></div></div><div class="row"><div><label class="f" for="adrRisks">Risks / open questions (one per line)</label><textarea id="adrRisks" rows="3">Performance of generated SQL on the largest fact table is unproven\nWho owns dbt version upgrades?</textarea></div></div><p class="mono">On-device only. Output is Markdown you can commit to your repo (docs/adr/) or paste into a wiki. A decision record with no rejected alternatives is a press release — the generator flags that.</p>',
 noInput:true,
 run:function(){
  function lines(id){return ($(id).value||"").split(/\n/).map(function(s){return s.trim();}).filter(Boolean);}
  var type=($("adrType").value||"ADR"),status=($("adrStatus").value||"Proposed"),date=($("adrDate").value||"").trim();
  var title=($("adrTitle").value||"").trim(),authors=($("adrAuthors").value||"").trim();
  var context=lines("adrContext"),decision=($("adrDecision").value||"").trim();
  var options=lines("adrOptions"),cons=lines("adrCons"),risks=lines("adrRisks");
  if(!title)throw new Error("Give the decision a one-line title, e.g. 'Use dbt for all warehouse transformations'.");
  if(title.length>120)throw new Error("Title is "+title.length+" characters — decision titles should fit in a table of contents. Shorten it and put detail in Context.");
  if(!context.length)throw new Error("Context is empty: what problem forces this decision, and what constraints bind it? One point per line.");
  if(!decision)throw new Error("Decision/proposal is empty: state what you are deciding in one or two sentences.");
  var warnings=[];
  if(options.length<2)warnings.push("Fewer than 2 alternatives listed — reviewers will ask what else was considered. Even 'do nothing' is an option worth rejecting explicitly.");
  if(!cons.some(function(c){return c.charAt(0)==="-";}))warnings.push("No negative consequences listed. Every real decision costs something; naming it builds trust.");
  if(!risks.length)warnings.push("No risks/open questions — add at least the one thing that could make this decision wrong.");
  if(status==="Accepted"&&type==="RFC")warnings.push("An RFC marked Accepted should link the decision it produced (often an ADR).");
  var slug=title.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,60);
  var out=["# "+type+": "+title,"",
    "- **Status:** "+status,
    "- **Date:** "+(date||"(set a date)"),
    "- **Authors / reviewers:** "+(authors||"(name the deciders — anonymous decisions get relitigated)"),
    "- **Suggested file:** `docs/"+type.toLowerCase()+"s/NNNN-"+slug+".md` (replace NNNN with the next number)","",
    "## Context",""];
  context.forEach(function(c){out.push("- "+c);});
  out.push("","## "+(type==="ADR"?"Decision":"Proposal"),"",decision,"");
  if(options.length){out.push("## Alternatives considered","","| Option | Pros | Cons |","|---|---|---|");
    options.forEach(function(o){var p=o.split("|").map(function(s){return s.trim();});
      out.push("| "+(p[0]||"")+" | "+(p[1]||"—")+" | "+(p[2]||"—")+" |");});
    out.push("");}
  if(cons.length){out.push("## Consequences","");
    var pos=cons.filter(function(c){return c.charAt(0)==="+";}),neg=cons.filter(function(c){return c.charAt(0)==="-";}),
        rest=cons.filter(function(c){return c.charAt(0)!=="+"&&c.charAt(0)!=="-";});
    if(pos.length){out.push("**Positive**","");pos.forEach(function(c){out.push("- "+c.slice(1).trim());});out.push("");}
    if(neg.length){out.push("**Negative / costs**","");neg.forEach(function(c){out.push("- "+c.slice(1).trim());});out.push("");}
    if(rest.length){out.push("**Other**","");rest.forEach(function(c){out.push("- "+c);});out.push("");}}
  if(risks.length){out.push("## Risks and open questions","");risks.forEach(function(r){out.push("- "+r);});out.push("");}
  out.push("## Review checklist","",
    "- [ ] Deciders named and have actually read this",
    "- [ ] At least one rejected alternative with a real reason",
    "- [ ] Costs and migration effort stated, not just benefits",
    "- [ ] Revisit trigger defined (date, metric, or event that reopens this decision)",
    "- [ ] Supersedes / superseded-by links updated if this replaces an earlier "+type,
    "");
  if(warnings.length){out.push("---","","**Generator warnings (fix before circulating):**");
    warnings.forEach(function(w){out.push("- "+w);});}
  out.push("","Note: "+(type==="ADR"?"ADRs are immutable once accepted — to change the decision, write a new ADR that supersedes this one; do not edit history.":"An RFC invites comment before deciding: circulate with a comment deadline and name who makes the final call."));
  return out.join("\n");
 }});
