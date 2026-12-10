/* Stackpile tool: agent-skills-templates (Agent Skills). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("agent-skills-templates",{id:"agent-skills-templates",cat:"Agent Skills",name:"Agent Skill Templates — Contracts & Plans",desc:"Eight working templates, presented as documents you fill in: source, dataset and metric contracts, compliance controls, a backfill plan, a schema-change plan, release-gate evidence and an incident runbook — what each one captures and the fields that matter.",noInput:true,
 run:function(){
  var t=[
  ["Source Contract","What a source promises its consumers: owner, schema, freshness, volume expectations and change notice. Fill it in with the ODCS Data Contract Generator in this hub."],
  ["Dataset Contract","The contract a dataset is checked against: schema, grain, quality rules and SLA. A contract only proves something when it is validated against actual data — validating the blank template alone errors by design, and that is the point."],
  ["Metric Contract","One governed definition per metric: formula, grain, owner and the hand-checked total it was verified against."],
  ["Compliance Controls","The controls a regulated dataset must evidence: classification, access, masking, retention and audit — one row per control, with its evidence."],
  ["Backfill Plan","A replay written down before it runs: exact range, chunking, idempotency proof, expected counts and the sign-off. The Backfill Planner in this hub generates the commands for it."],
  ["Schema-Change Plan","A schema change with its blast radius: compatibility class, affected consumers, migration order and rollback. Pair it with the Schema Diff & Migration Generator in this hub."],
  ["Release-Gate Evidence","The proof a /ship decision stands on: tests passed, reconciliation totals, approvals and the rollback path — linked, not asserted."],
  ["Incident Runbook","The pipeline-failure runbook: symptoms, first checks, containment, recovery, escalation and the timeline template."]
  ];
  var out=["WORKING TEMPLATES — CONTRACTS, PLANS AND EVIDENCE","Each template below is a document you fill in at the matching lifecycle stage. Several have a generator in this hub that produces the filled-in version.",""];
  t.forEach(function(x){out.push("• "+x[0],"  "+x[1]);});
  out.push("",SK_CREDIT);
  return out.join("\n");}});
