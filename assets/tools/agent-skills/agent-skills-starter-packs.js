/* Stackpile tool: agent-skills-starter-packs (Agent Skills). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("agent-skills-starter-packs",{id:"agent-skills-starter-packs",cat:"Agent Skills",name:"Agent Skill Starter Packs",desc:"Thirteen ready-made skill combinations by problem area — AWS lakehouse, Databricks medallion, streaming reliability, regulated-data compliance, production reliability and more. Each pack pairs one platform preset with the skills that solve that problem; the Agent Skills Explorer loads the same combinations interactively.",noInput:true,
 run:function(){
  var packs=[
  ["AWS Lakehouse Starter Pack","AWS lakehouse adoption: lake zones, table formats, Spark and Airflow skills with the AWS preset."],
  ["Databricks Medallion Starter Pack","Databricks medallion adoption: Delta, dbt and observability with the Databricks preset."],
  ["Warehouse Analytics Starter Pack","Warehouse analytics: schema design, dbt and the semantic layer — the combination dbt projects start from."],
  ["Streaming Reliability Starter Pack","Streaming reliability: messaging, Kafka resilience, backfills and incident recovery."],
  ["Privacy & Governance Starter Pack","Privacy and governance adoption pack."],
  ["Regulated-Data Compliance Starter Pack","Regulated-data compliance: security, lineage and PII, retention and publishing contracts on the multi-cloud preset."],
  ["Data Platform CI/CD & Release Starter Pack","Platform CI/CD and progressive release pack."],
  ["Validation & Security Review Starter Pack","Validation and security review: contract testing, reconciliation and regulated-data controls."],
  ["Regional Compliance & ESG Reporting Starter Pack","Regional compliance and ESG reporting pack."],
  ["Test Data & Lower Environments Starter Pack","Test data and lower environments: synthetic data plus masking, on the multi-cloud preset."],
  ["Enterprise ETL Modernization Starter Pack","Enterprise ETL modernization pack, for Informatica and Talend estates."],
  ["Resiliency Testing Starter Pack","Resiliency testing: failure drills, observability and incident recovery."],
  ["Production Reliability Starter Pack","Production reliability and failure recovery: safe backfill, serverless Spark and Kafka reliability, MCP observability, reconciliation."]
  ];
  var out=["STARTER PACKS — READY-MADE SKILL COMBINATIONS","Opinionated bundles by problem area: one platform preset plus the skills that solve it. The Agent Skills Explorer in this category loads the same combinations interactively — or open any named skill here and work through its checklist.",""];
  packs.forEach(function(p){out.push("• "+p[0],"  "+p[1]);});
  out.push("",SK_CREDIT);
  return out.join("\n");}});
