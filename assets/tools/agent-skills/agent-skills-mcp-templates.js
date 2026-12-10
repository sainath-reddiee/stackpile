/* Stackpile tool: agent-skills-mcp-templates (Agent Skills). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("agent-skills-mcp-templates",{id:"agent-skills-mcp-templates",cat:"Agent Skills",name:"MCP Config Templates (Agent Skills Pack)",desc:"MCP server starter configurations for the systems a data platform actually connects to — GitHub, Postgres, Snowflake, BigQuery, Databricks, dbt Cloud, Airflow, Kafka, Spark, Terraform, and Slack/Jira incident flows — what each one is for, and the setup cautions to honour before connecting anything live.",noInput:true,
 run:function(){return [
 "MCP CONFIG TEMPLATES — CONNECT YOUR AGENT TO THE PLATFORM",
 "An MCP server gives your coding agent a governed doorway into a live system: read schemas, check pipeline state, query run history. Starter configurations exist for:",
 "",
 "• GitHub — pull requests, issues and CI state for the repo under change","• Postgres — schemas and read queries against operational stores","• Snowflake — warehouse schemas, query history and cost signals","• BigQuery — datasets, jobs and slot usage","• Databricks — jobs, clusters and Unity Catalog metadata","• dbt Cloud — run status and model/test results","• Airflow — DAG state, task failures and backfill control","• Kafka — topics, consumer groups and lag","• Spark — application and stage metrics","• Terraform — plan and state inspection","• Slack and Jira incident flows — page the owner, open the ticket, link the evidence",
 "",
 "Each configuration is a starting point only. Before connecting a live system: put credentials in environment variables (never in the config file), scope the server account to read-only until you trust the flow, and check that server's own setup notes — warehouse and orchestration servers differ in what they expose by default.",
 "",
 "Companion templates — Source Contract, Dataset Contract, Metric Contract, Compliance Controls, Backfill Plan, Schema-Change Plan, Release-Gate Evidence and the Incident Runbook — are presented in the Agent Skill Templates entry in this category.",
 "",
 SK_CREDIT
 ].join("\n");}});
