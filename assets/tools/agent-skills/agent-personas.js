/* Stackpile tool: agent-personas (Agent Skills). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("agent-personas",{id:"agent-personas",cat:"Agent Skills",name:"Agent Personas — Review Lenses",desc:"The five specialist reviewer personas from the data-engineering agent-skills pack — architecture, analytics engineering, reliability, infrastructure, and security & compliance — and what each one is best used for in /review, /validate and /ship.",noInput:true,
 run:function(){return [
 "AGENT PERSONAS — FIVE REVIEW LENSES",
 "Use a persona for /review, /validate and /ship when you want one focused lens on the current change. In this hub: open the skill you are working on, run it, then re-read its checklist through the persona's lens below — each lens names what that reviewer hunts for and what they block on.",
 "",
 "• data-architect — Architecture reviewer",
 "  Best for: platform shape, contracts, ownership, replay, and recovery design",
 "• analytics-engineer-reviewer — Analytics reviewer",
 "  Best for: dbt, marts, semantic consistency, and model grain",
 "• data-platform-reliability-reviewer — Reliability reviewer",
 "  Best for: SLAs, incidents, backfills, replay safety, and operational readiness",
 "• data-platform-infrastructure-reviewer — Infrastructure reviewer",
 "  Best for: Terraform, environment boundaries, secrets, and access controls",
 "• data-security-and-compliance-auditor — Security and compliance reviewer",
 "  Best for: PII, PCI, HIPAA, lineage, audit evidence, retention, and publish controls",
 "",
 "HOW TO RUN A PERSONA REVIEW IN THIS HUB",
 "1. Pick the one lens that matches the risk of the change — not all five.",
 "2. Walk the skill's checklist asking the persona's 'best for' questions out loud.",
 "3. Anything the persona would block on becomes a checklist item to close before /ship.",
 "",
 SK_CREDIT
 ].join("\n");}});
