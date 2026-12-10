"use strict";
var TOOL_DOCS=window.TOOL_DOCS||{};

TOOL_DOCS["skill-using-data-engineering-agent-skills"]={
 lead:"The canonical entry skill: how to load the pack, pick the closest platform preset, and choose the safest next lifecycle command (/spec, /plan, /build, /validate, /review, /backfill, /ship). An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: The outcome and its owner are written down.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["Loading every skill at once and drowning the task in context","Skipping /spec and having the contract argument at review time instead","Letting the agent pick platform defaults silently"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Start Here"],["Lifecycle stage","the whole lifecycle"],["Hub tools","Agent Skills Explorer & Bundle Builder"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["agent-skills-explorer","agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-data-specification"]={
 lead:"Define a data product before any code: contract, SLA, lineage, schema, retention and ownership, the /spec step of the lifecycle. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: The contract covers schema, grain, SLA, retention and owner.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["Designing the pipeline and inventing the contract afterwards","Choosing a store or format because it is familiar, not because it fits","A plan whose tasks can only be verified all together at the end"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Define And Plan"],["Lifecycle stage","/spec"],["Hub tools","ODCS Data Contract Generator; Data Contract Generator"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["odcs-contract","data-contract","agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-pipeline-planning-and-task-breakdown"]={
 lead:"Turn a spec into small, atomic, verifiable tasks an agent can execute and prove, the /plan step of the lifecycle. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: The contract covers schema, grain, SLA, retention and owner.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["Designing the pipeline and inventing the contract afterwards","Choosing a store or format because it is familiar, not because it fits","A plan whose tasks can only be verified all together at the end"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Define And Plan"],["Lifecycle stage","/plan"],["Hub tools","None mapped: use the Agent Skills Explorer"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-warehouse-and-schema-design"]={
 lead:"Warehouse and schema design: modelling choices, grain, naming and layout decisions for analytical stores. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: The contract covers schema, grain, SLA, retention and owner.","For schema changes: classify the change (additive, compatible, breaking) and line up the consumer migration before the producer moves.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["Designing the pipeline and inventing the contract afterwards","Choosing a store or format because it is familiar, not because it fits","A plan whose tasks can only be verified all together at the end"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Define And Plan"],["Lifecycle stage","/spec · /plan"],["Hub tools","ER Diagrammer; Star Schema / Fact Designer"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["er-diagrammer","fact-designer","agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-operational-datastore-selection-relational-and-nosql"]={
 lead:"Choose between relational and NoSQL operational stores for a workload, with the trade-offs made explicit. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: The contract covers schema, grain, SLA, retention and owner.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["Designing the pipeline and inventing the contract afterwards","Choosing a store or format because it is familiar, not because it fits","A plan whose tasks can only be verified all together at the end"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Define And Plan"],["Lifecycle stage","/spec · /plan"],["Hub tools","None mapped: use the Agent Skills Explorer"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-data-mesh-and-domain-oriented-design"]={
 lead:"Domain-oriented data ownership and data-mesh design: domains, data products and federated governance. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: The contract covers schema, grain, SLA, retention and owner.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["Designing the pipeline and inventing the contract afterwards","Choosing a store or format because it is familiar, not because it fits","A plan whose tasks can only be verified all together at the end"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Define And Plan"],["Lifecycle stage","/spec · /plan"],["Hub tools","None mapped: use the Agent Skills Explorer"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-data-lake-and-zone-architecture"]={
 lead:"Data lake and zone architecture: landing, curated and published zones with promotion rules between them. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: The contract covers schema, grain, SLA, retention and owner.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["Designing the pipeline and inventing the contract afterwards","Choosing a store or format because it is familiar, not because it fits","A plan whose tasks can only be verified all together at the end"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Define And Plan"],["Lifecycle stage","/spec · /plan"],["Hub tools","None mapped: use the Agent Skills Explorer"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-master-data-and-entity-resolution"]={
 lead:"Master data management and entity resolution: golden records, matching rules and survivorship. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: The contract covers schema, grain, SLA, retention and owner.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["Designing the pipeline and inventing the contract afterwards","Choosing a store or format because it is familiar, not because it fits","A plan whose tasks can only be verified all together at the end"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Define And Plan"],["Lifecycle stage","/spec · /plan"],["Hub tools","None mapped: use the Agent Skills Explorer"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-api-and-saas-ingestion-patterns"]={
 lead:"Ingest from APIs and SaaS sources: pagination, rate limits, auth, incremental extraction and replay. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: Re-running the job changes nothing (idempotency proven).","For API ingestion: handle pagination, rate limits and auth expiry as first-class cases, and checkpoint so a replay resumes mid-feed.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["A pipeline that only works when run exactly once, in order","Retries that double-load because there is no checkpoint or dedupe key","Treating schema drift as a surprise instead of an expected input"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Build And Model"],["Lifecycle stage","/build"],["Hub tools","API Pipeline Builder; API Tester; cURL → Code Converter"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["api-pipeline","api-tester","curl-to-code","agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-file-and-partner-feed-ingestion"]={
 lead:"Partner file and SFTP ingestion: feed contracts, landing, validation, duplicate handling and replay-safe processing. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: Re-running the job changes nothing (idempotency proven).","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["A pipeline that only works when run exactly once, in order","Retries that double-load because there is no checkpoint or dedupe key","Treating schema drift as a surprise instead of an expected input"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Build And Model"],["Lifecycle stage","/build"],["Hub tools","CSV Studio; Parity / Reconciliation Runner"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["csv-studio","parity-runner","agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-source-reliability-and-extraction-resilience"]={
 lead:"Make extraction resilient: retries, checkpoints, source drift and failure isolation for unreliable sources. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: Re-running the job changes nothing (idempotency proven).","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["A pipeline that only works when run exactly once, in order","Retries that double-load because there is no checkpoint or dedupe key","Treating schema drift as a surprise instead of an expected input"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Build And Model"],["Lifecycle stage","/build"],["Hub tools","API Tester"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["api-tester","agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-python-data-engineering-and-pipeline-packaging"]={
 lead:"Python pipeline engineering: packaging, structure and production hygiene for data jobs. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: Re-running the job changes nothing (idempotency proven).","For Python pipelines: package the job properly (pinned dependencies, config outside code) so it runs the same on a laptop and in production.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["A pipeline that only works when run exactly once, in order","Retries that double-load because there is no checkpoint or dedupe key","Treating schema drift as a surprise instead of an expected input"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Build And Model"],["Lifecycle stage","/build"],["Hub tools","Python Playground"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["python-playground","agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-scala-data-engineering-on-jvm-runtimes"]={
 lead:"Scala data engineering on JVM runtimes: Spark and JVM job patterns, packaging and performance. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: Re-running the job changes nothing (idempotency proven).","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["A pipeline that only works when run exactly once, in order","Retries that double-load because there is no checkpoint or dedupe key","Treating schema drift as a surprise instead of an expected input"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Build And Model"],["Lifecycle stage","/build"],["Hub tools","None mapped: use the Agent Skills Explorer"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-java-data-engineering-and-integration-services"]={
 lead:"Java for data integration: connectors, metadata services and integration components. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: Re-running the job changes nothing (idempotency proven).","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["A pipeline that only works when run exactly once, in order","Retries that double-load because there is no checkpoint or dedupe key","Treating schema drift as a surprise instead of an expected input"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Build And Model"],["Lifecycle stage","/build"],["Hub tools","None mapped: use the Agent Skills Explorer"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-etl-elt-and-modernization-strategy"]={
 lead:"ETL vs ELT strategy and modernization sequencing: parity checks and retiring old paths safely. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: Re-running the job changes nothing (idempotency proven).","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["A pipeline that only works when run exactly once, in order","Retries that double-load because there is no checkpoint or dedupe key","Treating schema drift as a surprise instead of an expected input"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Build And Model"],["Lifecycle stage","/build"],["Hub tools","None mapped: use the Agent Skills Explorer"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-enterprise-etl-and-data-integration-modernization"]={
 lead:"Modernize enterprise ETL estates (Informatica, Talend, DataStage, SSIS, Matillion): mapping discovery, parameterization and migration parity. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: Re-running the job changes nothing (idempotency proven).","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["A pipeline that only works when run exactly once, in order","Retries that double-load because there is no checkpoint or dedupe key","Treating schema drift as a surprise instead of an expected input"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Build And Model"],["Lifecycle stage","/build"],["Hub tools","None mapped: use the Agent Skills Explorer"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-mainframe-modernization-and-data-offload"]={
 lead:"Mainframe modernization and data offload: source inventory, copybook mapping, batch windows, reconciliation and cutover controls. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: Re-running the job changes nothing (idempotency proven).","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["A pipeline that only works when run exactly once, in order","Retries that double-load because there is no checkpoint or dedupe key","Treating schema drift as a surprise instead of an expected input"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Build And Model"],["Lifecycle stage","/build"],["Hub tools","None mapped: use the Agent Skills Explorer"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-dbt-and-analytics-engineering"]={
 lead:"dbt and analytics engineering: project structure, modelling discipline, tests and documentation. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: Re-running the job changes nothing (idempotency proven).","For dbt: keep staging models one-to-one with sources, push logic into intermediate models, and test every model's grain.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["A pipeline that only works when run exactly once, in order","Retries that double-load because there is no checkpoint or dedupe key","Treating schema drift as a surprise instead of an expected input"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Build And Model"],["Lifecycle stage","/build"],["Hub tools","dbt Model Generator; dbt Schema.yml Generator; dbt Tests Generator"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["dbt-model","dbt-schema","dbt-tests","agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-cdc-and-incremental-loading"]={
 lead:"Change data capture and incremental loading patterns that stay idempotent and replay-safe. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: Re-running the job changes nothing (idempotency proven).","For change data capture: pin the snapshot strategy, the primary-key / dedupe rule and how deletes travel, before the first connector starts.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["A pipeline that only works when run exactly once, in order","Retries that double-load because there is no checkpoint or dedupe key","Treating schema drift as a surprise instead of an expected input"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Build And Model"],["Lifecycle stage","/build"],["Hub tools","Incremental Load / MERGE Generator; Debezium CDC Generator"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["incremental-gen","debezium-gen","agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-debezium-and-kafka-connect-cdc"]={
 lead:"Debezium and Kafka Connect CDC: connector setup, outbox patterns and schema-registry compatibility. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: Re-running the job changes nothing (idempotency proven).","For change data capture: pin the snapshot strategy, the primary-key / dedupe rule and how deletes travel, before the first connector starts.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["A pipeline that only works when run exactly once, in order","Retries that double-load because there is no checkpoint or dedupe key","Treating schema drift as a surprise instead of an expected input"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Build And Model"],["Lifecycle stage","/build"],["Hub tools","Debezium CDC Generator; Kafka Config Generator"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["debezium-gen","kafka-config","agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-apache-beam-unified-batch-and-stream"]={
 lead:"Apache Beam: one pipeline model for unified batch and streaming processing. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: Re-running the job changes nothing (idempotency proven).","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["A pipeline that only works when run exactly once, in order","Retries that double-load because there is no checkpoint or dedupe key","Treating schema drift as a surprise instead of an expected input"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Build And Model"],["Lifecycle stage","/build"],["Hub tools","None mapped: use the Agent Skills Explorer"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-spark-and-distributed-processing"]={
 lead:"Spark and distributed processing: partitioning, shuffles, state and reliable job design. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: Re-running the job changes nothing (idempotency proven).","For Spark: size from the data, not the default, check partition counts, shuffle volume and skew on the biggest key before scaling the cluster.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["A pipeline that only works when run exactly once, in order","Retries that double-load because there is no checkpoint or dedupe key","Treating schema drift as a surprise instead of an expected input"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Build And Model"],["Lifecycle stage","/build"],["Hub tools","Spark Executor Sizing; Spark Partition Calculator; PySpark Template"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["spark-sizing","spark-partition","pyspark-template","agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-spark-serverless-reliability-and-state-management"]={
 lead:"Serverless Spark reliability: state management, restarts and hardening for managed Spark offerings. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: Re-running the job changes nothing (idempotency proven).","For Spark: size from the data, not the default, check partition counts, shuffle volume and skew on the biggest key before scaling the cluster.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["A pipeline that only works when run exactly once, in order","Retries that double-load because there is no checkpoint or dedupe key","Treating schema drift as a surprise instead of an expected input"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Build And Model"],["Lifecycle stage","/build"],["Hub tools","None mapped: use the Agent Skills Explorer"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-airflow-and-workflow-orchestration"]={
 lead:"Airflow and workflow orchestration: DAG design, scheduling semantics and operational discipline. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: Re-running the job changes nothing (idempotency proven).","For Airflow: make DAGs idempotent per logical date, set catchup deliberately, and never let a task depend on wall-clock 'now'.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["A pipeline that only works when run exactly once, in order","Retries that double-load because there is no checkpoint or dedupe key","Treating schema drift as a surprise instead of an expected input"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Build And Model"],["Lifecycle stage","/build"],["Hub tools","Airflow DAG Generator; Airflow DAG Validator; Cron Explainer & Next Runs"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["airflow-dag","airflow-validator","cron","agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-streaming-and-messaging-systems"]={
 lead:"Streaming and messaging systems: event backbones, delivery semantics, DLQs and event-time handling. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: Re-running the job changes nothing (idempotency proven).","For streaming: decide delivery semantics (at-least-once plus dedupe beats pretending exactly-once) and where the dead-letter queue lives.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["A pipeline that only works when run exactly once, in order","Retries that double-load because there is no checkpoint or dedupe key","Treating schema drift as a surprise instead of an expected input"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Build And Model"],["Lifecycle stage","/build"],["Hub tools","Streaming Skeleton Generator; Kafka Topic Designer"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["streaming-gen","kafka-topic","agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-kafka-resilience-and-schema-evolution"]={
 lead:"Kafka resilience and schema evolution: replay safety, compatibility and failure containment. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: Re-running the job changes nothing (idempotency proven).","For Kafka: agree partition keys, retention and the replay story up front, repartitioning later is a migration, not a tweak.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["A pipeline that only works when run exactly once, in order","Retries that double-load because there is no checkpoint or dedupe key","Treating schema drift as a surprise instead of an expected input"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Build And Model"],["Lifecycle stage","/build"],["Hub tools","Kafka Config Generator; Avro Schema Tools; Kafka Partition Calculator"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["kafka-config","avro-schema","kafka-partitions","agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-lakehouse-table-format-engineering"]={
 lead:"Lakehouse table formats (Iceberg, Hudi, Delta): layout, compaction, evolution and maintenance. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: Re-running the job changes nothing (idempotency proven).","For table formats: schedule compaction and snapshot expiry from day one, an unmaintained lakehouse table degrades silently.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["A pipeline that only works when run exactly once, in order","Retries that double-load because there is no checkpoint or dedupe key","Treating schema drift as a surprise instead of an expected input"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Build And Model"],["Lifecycle stage","/build"],["Hub tools","Iceberg / Delta Maintenance; Iceberg Table Designer; Partition & Clustering Advisor"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["iceberg-maint","iceberg-table","partition-advisor","agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-delta-lake-and-medallion-architecture"]={
 lead:"Delta Lake and medallion architecture: bronze, silver and gold layers with promotion rules. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: Re-running the job changes nothing (idempotency proven).","For table formats: schedule compaction and snapshot expiry from day one, an unmaintained lakehouse table degrades silently.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["A pipeline that only works when run exactly once, in order","Retries that double-load because there is no checkpoint or dedupe key","Treating schema drift as a surprise instead of an expected input"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Build And Model"],["Lifecycle stage","/build"],["Hub tools","Iceberg / Delta Maintenance; Star Schema / Fact Designer"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["iceberg-maint","fact-designer","agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-apache-hudi-lakehouse"]={
 lead:"Apache Hudi lakehouse patterns: upserts, incremental queries and table services. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: Re-running the job changes nothing (idempotency proven).","For table formats: schedule compaction and snapshot expiry from day one, an unmaintained lakehouse table degrades silently.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["A pipeline that only works when run exactly once, in order","Retries that double-load because there is no checkpoint or dedupe key","Treating schema drift as a surprise instead of an expected input"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Build And Model"],["Lifecycle stage","/build"],["Hub tools","None mapped: use the Agent Skills Explorer"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-duckdb-local-analytics-and-dev"]={
 lead:"DuckDB for local analytics and development: fast local proof paths before warehouse runs. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: Re-running the job changes nothing (idempotency proven).","For DuckDB: prove the logic locally on a real sample, then run the identical SQL in the warehouse, dialect differences surface early that way.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["A pipeline that only works when run exactly once, in order","Retries that double-load because there is no checkpoint or dedupe key","Treating schema drift as a surprise instead of an expected input"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Build And Model"],["Lifecycle stage","/build"],["Hub tools","SQL Playground"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["sql-playground","agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-feature-store-and-ml-data-pipelines"]={
 lead:"Feature stores and ML data pipelines: online/offline parity and point-in-time correctness. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: Re-running the job changes nothing (idempotency proven).","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["A pipeline that only works when run exactly once, in order","Retries that double-load because there is no checkpoint or dedupe key","Treating schema drift as a surprise instead of an expected input"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Build And Model"],["Lifecycle stage","/build"],["Hub tools","None mapped: use the Agent Skills Explorer"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-reverse-etl-and-operational-data-serving"]={
 lead:"Reverse ETL and operational data serving: pushing warehouse data back into operational systems safely. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: Re-running the job changes nothing (idempotency proven).","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["A pipeline that only works when run exactly once, in order","Retries that double-load because there is no checkpoint or dedupe key","Treating schema drift as a surprise instead of an expected input"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Build And Model"],["Lifecycle stage","/build"],["Hub tools","None mapped: use the Agent Skills Explorer"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-notebook-to-production-hardening"]={
 lead:"Take a notebook to production: refactor, parameterize, test and schedule it as a real pipeline. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: Re-running the job changes nothing (idempotency proven).","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["A pipeline that only works when run exactly once, in order","Retries that double-load because there is no checkpoint or dedupe key","Treating schema drift as a surprise instead of an expected input"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Build And Model"],["Lifecycle stage","/build"],["Hub tools","Python Playground"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["python-playground","agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-lineage-pii-and-governance"]={
 lead:"Lineage, PII handling and governance by default: know where data flows and what it carries. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: PII and regulated fields are identified and tagged.","For PII: trace it through lineage first, controls belong where PII actually flows, not where you assume it flows.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["Masking production extracts by hand, differently every time","Schema changes shipped on the hope that consumers will cope","Governance written as policy that nobody wired into the pipeline"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Govern And Protect"],["Lifecycle stage","/validate · /review"],["Hub tools","dbt Lineage Diagrammer; SQL Lineage Diagrammer; PII Detector & Masking"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["dbt-lineage","sql-lineage","pii-scan-mask","agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-data-security-compliance-and-regulated-data"]={
 lead:"Security and compliance for regulated data: PII, PCI and HIPAA controls, audit evidence and publish gates. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: PII and regulated fields are identified and tagged.","For regulated data: collect audit evidence as the pipeline runs (who accessed what, which gate passed), reconstructing it later rarely survives an audit.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["Masking production extracts by hand, differently every time","Schema changes shipped on the hope that consumers will cope","Governance written as policy that nobody wired into the pipeline"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Govern And Protect"],["Lifecycle stage","/validate · /review"],["Hub tools","PII Detector & Masking; PII Column Classifier; Data Masking"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["pii-scan-mask","pii-classifier","data-mask","agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-regional-data-compliance-and-sovereignty"]={
 lead:"Regional compliance and data sovereignty: GDPR, residency and jurisdiction overlays for Europe, USA, India, Saudi Arabia and more. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: PII and regulated fields are identified and tagged.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["Masking production extracts by hand, differently every time","Schema changes shipped on the hope that consumers will cope","Governance written as policy that nobody wired into the pipeline"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Govern And Protect"],["Lifecycle stage","/validate · /review"],["Hub tools","None mapped: use the Agent Skills Explorer"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-esg-and-sustainability-regulatory-reporting"]={
 lead:"ESG and sustainability reporting workflows: CSRD, ESRS and BRSR scope, methodology and assurance readiness. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: PII and regulated fields are identified and tagged.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["Masking production extracts by hand, differently every time","Schema changes shipped on the hope that consumers will cope","Governance written as policy that nobody wired into the pipeline"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Govern And Protect"],["Lifecycle stage","/validate · /review"],["Hub tools","None mapped: use the Agent Skills Explorer"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-lower-environment-data-masking-and-obfuscation"]={
 lead:"Mask and obfuscate data in lower environments: refresh boundaries, masking controls and retained usability. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: PII and regulated fields are identified and tagged.","For masking: keep masked data referentially intact, the same input must mask to the same value everywhere, or joins silently break.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["Masking production extracts by hand, differently every time","Schema changes shipped on the hope that consumers will cope","Governance written as policy that nobody wired into the pipeline"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Govern And Protect"],["Lifecycle stage","/validate · /review"],["Hub tools","Data Masking"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["data-mask","agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-schema-evolution-and-contract-migrations"]={
 lead:"Schema evolution and contract migrations: change schemas without breaking consumers. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: PII and regulated fields are identified and tagged.","For schema changes: classify the change (additive, compatible, breaking) and line up the consumer migration before the producer moves.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["Masking production extracts by hand, differently every time","Schema changes shipped on the hope that consumers will cope","Governance written as policy that nobody wired into the pipeline"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Govern And Protect"],["Lifecycle stage","/validate"],["Hub tools","Schema Diff & Migration Generator; ODCS Data Contract Generator"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["schema-diff","odcs-contract","agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-privacy-retention-and-right-to-delete"]={
 lead:"Privacy, retention and right-to-delete: deletion workflows that propagate through the platform. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: PII and regulated fields are identified and tagged.","For retention and deletion: prove deletion propagates to backups, replicas and downstream marts, not just the landing table.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["Masking production extracts by hand, differently every time","Schema changes shipped on the hope that consumers will cope","Governance written as policy that nobody wired into the pipeline"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Govern And Protect"],["Lifecycle stage","/validate · /review"],["Hub tools","Data Masking"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["data-mask","agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-data-catalog-and-discovery"]={
 lead:"Data catalogs and discovery: making datasets findable, owned and understood. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: PII and regulated fields are identified and tagged.","For catalogs: a dataset without an owner and a freshness signal is undiscoverable in practice, however good the search is.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["Masking production extracts by hand, differently every time","Schema changes shipped on the hope that consumers will cope","Governance written as policy that nobody wired into the pipeline"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Govern And Protect"],["Lifecycle stage","/validate · /review"],["Hub tools","dbt Manifest Lineage"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["dbt-manifest-lineage","agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-glue-data-catalog-and-lake-formation-governance"]={
 lead:"AWS governance with Glue Data Catalog and Lake Formation: cataloguing, permissions and fine-grained access. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: PII and regulated fields are identified and tagged.","For catalogs: a dataset without an owner and a freshness signal is undiscoverable in practice, however good the search is.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["Masking production extracts by hand, differently every time","Schema changes shipped on the hope that consumers will cope","Governance written as policy that nobody wired into the pipeline"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Govern And Protect"],["Lifecycle stage","/validate · /review"],["Hub tools","None mapped: use the Agent Skills Explorer"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-unity-catalog-and-lakehouse-governance"]={
 lead:"Databricks Unity Catalog governance for lakehouse estates: ownership, lineage and access control. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: PII and regulated fields are identified and tagged.","For catalogs: a dataset without an owner and a freshness signal is undiscoverable in practice, however good the search is.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["Masking production extracts by hand, differently every time","Schema changes shipped on the hope that consumers will cope","Governance written as policy that nobody wired into the pipeline"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Govern And Protect"],["Lifecycle stage","/validate · /review"],["Hub tools","None mapped: use the Agent Skills Explorer"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-microsoft-purview-and-azure-data-governance"]={
 lead:"Azure data governance with Microsoft Purview: scanning, classification and lineage on Azure estates. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: PII and regulated fields are identified and tagged.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["Masking production extracts by hand, differently every time","Schema changes shipped on the hope that consumers will cope","Governance written as policy that nobody wired into the pipeline"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Govern And Protect"],["Lifecycle stage","/validate · /review"],["Hub tools","None mapped: use the Agent Skills Explorer"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-dataplex-and-bigquery-governance"]={
 lead:"GCP governance with Dataplex and BigQuery: catalog, quality and access patterns. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: PII and regulated fields are identified and tagged.","For BigQuery: partition and cluster by the filters dashboards actually use, and watch bytes billed per query, not just slot counts.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["Masking production extracts by hand, differently every time","Schema changes shipped on the hope that consumers will cope","Governance written as policy that nobody wired into the pipeline"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Govern And Protect"],["Lifecycle stage","/validate · /review"],["Hub tools","None mapped: use the Agent Skills Explorer"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-openmetadata-datahub-and-openlineage"]={
 lead:"OpenMetadata, DataHub and OpenLineage: open-source cataloguing and lineage instrumentation. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: PII and regulated fields are identified and tagged.","For lineage: capture it from the pipeline or the manifest, not from a diagram someone drew last quarter.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["Masking production extracts by hand, differently every time","Schema changes shipped on the hope that consumers will cope","Governance written as policy that nobody wired into the pipeline"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Govern And Protect"],["Lifecycle stage","/validate · /review"],["Hub tools","None mapped: use the Agent Skills Explorer"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-avro-protobuf-json-schema-registry"]={
 lead:"Avro, Protobuf and JSON Schema with a schema registry: compatibility rules and evolution discipline. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: PII and regulated fields are identified and tagged.","For schema changes: classify the change (additive, compatible, breaking) and line up the consumer migration before the producer moves.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["Masking production extracts by hand, differently every time","Schema changes shipped on the hope that consumers will cope","Governance written as policy that nobody wired into the pipeline"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Govern And Protect"],["Lifecycle stage","/validate · /review"],["Hub tools","Avro Schema Tools; JSON → Protobuf; JSON Schema Generator"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["avro-schema","json-proto","json-schema","agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-data-contract-testing-with-schema-registry"]={
 lead:"Contract testing backed by a schema registry: prove producer/consumer compatibility before publish. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: PII and regulated fields are identified and tagged.","For schema changes: classify the change (additive, compatible, breaking) and line up the consumer migration before the producer moves.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["Masking production extracts by hand, differently every time","Schema changes shipped on the hope that consumers will cope","Governance written as policy that nobody wired into the pipeline"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Govern And Protect"],["Lifecycle stage","/validate · /review"],["Hub tools","ODCS Data Contract Generator; DQ Rule Generator"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["odcs-contract","dq-rule-gen","agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-great-expectations-deequ-and-cuallee"]={
 lead:"Data quality with Great Expectations, Deequ and Cuallee: expectation suites and constraint verification. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: PII and regulated fields are identified and tagged.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["Masking production extracts by hand, differently every time","Schema changes shipped on the hope that consumers will cope","Governance written as policy that nobody wired into the pipeline"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Govern And Protect"],["Lifecycle stage","/validate · /review"],["Hub tools","DQ Rule Generator; DQ SQL Generator"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["dq-rule-gen","dq-sql-gen","agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-data-reconciliation-and-financial-controls"]={
 lead:"Reconciliation and financial controls: prove two datasets agree, with evidence a finance team accepts. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: PII and regulated fields are identified and tagged.","For reconciliation: compare against an independent total (the source system or finance), not the pipeline's own logs.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["Masking production extracts by hand, differently every time","Schema changes shipped on the hope that consumers will cope","Governance written as policy that nobody wired into the pipeline"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Govern And Protect"],["Lifecycle stage","/validate · /backfill"],["Hub tools","Parity / Reconciliation Runner"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["parity-runner","agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-semantic-layer-and-metric-governance"]={
 lead:"Semantic layer and metric governance: one governed definition per metric, everywhere it is used. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: PII and regulated fields are identified and tagged.","For metrics: one governed definition, tested against a hand-computed total, before any dashboard is allowed to quote it.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["Masking production extracts by hand, differently every time","Schema changes shipped on the hope that consumers will cope","Governance written as policy that nobody wired into the pipeline"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Govern And Protect"],["Lifecycle stage","/validate · /review"],["Hub tools","None mapped: use the Agent Skills Explorer"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-data-sharing-and-publishing-contracts"]={
 lead:"Data sharing and publishing contracts: safe, explicit contracts for data leaving your boundary. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: PII and regulated fields are identified and tagged.","For contracts: version the contract with the data, and test producer and consumer against the same version in CI.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["Masking production extracts by hand, differently every time","Schema changes shipped on the hope that consumers will cope","Governance written as policy that nobody wired into the pipeline"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Govern And Protect"],["Lifecycle stage","/ship"],["Hub tools","Data Contract Generator; ODCS Data Contract Generator"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["data-contract","odcs-contract","agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-data-quality-and-contract-testing"]={
 lead:"Data quality and contract testing: quality checks and contract compliance as publish proof, core of /validate. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: Bad data is contained before diagnosis begins.","For contracts: version the contract with the data, and test producer and consumer against the same version in CI.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["Re-running the whole history when a two-day replay would do","Declaring recovery on a green run with no reconciliation","Fixing the data and leaving the cause in place"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Operate And Recover"],["Lifecycle stage","/validate"],["Hub tools","DQ Rule Generator; DQ SQL Generator"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["dq-rule-gen","dq-sql-gen","agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-data-quality-platforms-and-rule-management"]={
 lead:"Data-quality platforms and rule management: rule ownership, severity and tool boundaries across GX, Soda, Deequ and friends. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: Bad data is contained before diagnosis begins.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["Re-running the whole history when a two-day replay would do","Declaring recovery on a green run with no reconciliation","Fixing the data and leaving the cause in place"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Operate And Recover"],["Lifecycle stage","/validate · /review · /backfill"],["Hub tools","DQ Rule Generator"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["dq-rule-gen","agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-data-resiliency-testing-and-failure-injection"]={
 lead:"Resiliency testing and failure injection: drills for restart, outage, replay, checkpoint recovery and backlog catch-up. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: Bad data is contained before diagnosis begins.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["Re-running the whole history when a two-day replay would do","Declaring recovery on a green run with no reconciliation","Fixing the data and leaving the cause in place"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Operate And Recover"],["Lifecycle stage","/validate"],["Hub tools","Airflow DAG Validator; Seeded Test-Data Generator"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["airflow-validator","seeded-test-data","agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-data-platform-disaster-recovery-and-business-continuity"]={
 lead:"Disaster recovery and business continuity for data platforms: recovery objectives, failover choices and drill readiness. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: Bad data is contained before diagnosis begins.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["Re-running the whole history when a two-day replay would do","Declaring recovery on a green run with no reconciliation","Fixing the data and leaving the cause in place"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Operate And Recover"],["Lifecycle stage","/validate · /review · /backfill"],["Hub tools","None mapped: use the Agent Skills Explorer"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-test-data-preparation-and-synthetic-data"]={
 lead:"Test data preparation and synthetic data: safe fixtures and masked data with realistic shape. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: Bad data is contained before diagnosis begins.","For test data: generate the awkward cases on purpose, leap days, DST gaps, max-length strings, apostrophes and emoji.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["Re-running the whole history when a two-day replay would do","Declaring recovery on a green run with no reconciliation","Fixing the data and leaving the cause in place"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Operate And Recover"],["Lifecycle stage","/validate · /review · /backfill"],["Hub tools","Seeded Test-Data Generator; Mock Data Generator"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["seeded-test-data","mock-data","agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-warehouse-performance-and-cost-optimization"]={
 lead:"Warehouse performance and cost optimization: find the spend, prove the saving, keep the SLA. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: Bad data is contained before diagnosis begins.","For cost: attribute spend to workloads before optimising, the biggest line item is rarely the one people guess.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["Re-running the whole history when a two-day replay would do","Declaring recovery on a green run with no reconciliation","Fixing the data and leaving the cause in place"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Operate And Recover"],["Lifecycle stage","/validate · /review · /backfill"],["Hub tools","Snowflake Cost Calculator; Warehouse Cost Analysis; Cost per Query Estimator"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["snowflake-cost","file-cost-analysis","cost-per-query","agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-data-observability-and-sla-management"]={
 lead:"Data observability and SLA management: freshness, volume and quality signals with owners attached. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: Bad data is contained before diagnosis begins.","For observability: every signal needs an owner and an action, an alert nobody acts on is noise with a dashboard.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["Re-running the whole history when a two-day replay would do","Declaring recovery on a green run with no reconciliation","Fixing the data and leaving the cause in place"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Operate And Recover"],["Lifecycle stage","/review · /ship"],["Hub tools","Freshness & SLA Calculator"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["freshness-sla","agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-incident-triage-and-pipeline-recovery"]={
 lead:"Incident triage and pipeline recovery: contain, diagnose, recover and prove the fix. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: Bad data is contained before diagnosis begins.","For incidents: keep a running timeline while you work, memory rewrites it afterwards; the timeline doesn't.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["Re-running the whole history when a two-day replay would do","Declaring recovery on a green run with no reconciliation","Fixing the data and leaving the cause in place"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Operate And Recover"],["Lifecycle stage","/review"],["Hub tools","Access Log Parser; JSON Log Filter"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["access-log-parser","json-log-filter","agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-orchestration-and-backfills"]={
 lead:"Orchestration and backfills: scheduling discipline plus backfill guardrails, explicit ranges, idempotency, evidence. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: Bad data is contained before diagnosis begins.","For any replay: fix the exact date range, the expected row counts per day, and the sign-off you will accept, before the first run starts.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["Re-running the whole history when a two-day replay would do","Declaring recovery on a green run with no reconciliation","Fixing the data and leaving the cause in place"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Operate And Recover"],["Lifecycle stage","/backfill"],["Hub tools","Backfill Planner; Cron Explainer & Next Runs"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["backfill-planner","cron","agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-safe-backfill-and-replay-orchestration"]={
 lead:"Safe backfill and replay orchestration: replay history without corrupting the present, the /backfill core skill. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: Bad data is contained before diagnosis begins.","For any replay: fix the exact date range, the expected row counts per day, and the sign-off you will accept, before the first run starts.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["Re-running the whole history when a two-day replay would do","Declaring recovery on a green run with no reconciliation","Fixing the data and leaving the cause in place"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Operate And Recover"],["Lifecycle stage","/backfill"],["Hub tools","Backfill Planner"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["backfill-planner","agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-data-migration-and-platform-cutover"]={
 lead:"Data migration and platform cutover: dual-run, parity checks and a rollback path that actually exists. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: Bad data is contained before diagnosis begins.","For migrations and cutovers: dual-run old and new, reconcile them, and keep rollback open until parity holds for a full cycle.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["Re-running the whole history when a two-day replay would do","Declaring recovery on a green run with no reconciliation","Fixing the data and leaving the cause in place"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Operate And Recover"],["Lifecycle stage","/backfill"],["Hub tools","Parity / Reconciliation Runner; Schema Diff & Migration Generator"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["parity-runner","schema-diff","agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-mcp-data-observability-integration"]={
 lead:"MCP observability integration: wire data-platform signals into agent workflows via MCP servers. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: Bad data is contained before diagnosis begins.","For observability: every signal needs an owner and an action, an alert nobody acts on is noise with a dashboard.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["Re-running the whole history when a two-day replay would do","Declaring recovery on a green run with no reconciliation","Fixing the data and leaving the cause in place"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Operate And Recover"],["Lifecycle stage","/validate · /review · /backfill"],["Hub tools","MCP Config Templates"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["agent-skills-mcp-templates","agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-terraform-and-data-platform-infrastructure"]={
 lead:"Terraform for data platforms: environment boundaries, state discipline and reviewable infrastructure. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: State and environment boundaries are explicit.","For Terraform: one state per environment boundary, plan output reviewed like code, and no manual drift between applies.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["Infrastructure that exists only in one person's console history","A release whose rollback was never tried","Platform features shipped with no owner and no support boundary"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Platform And Infrastructure"],["Lifecycle stage","/ship"],["Hub tools","Terraform Generator; Kubernetes YAML Generator"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["terraform-gen","k8s-gen","agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-data-platform-ci-cd-and-release-management"]={
 lead:"Data platform CI/CD and release management: progressive release, release gates and rollback, the /ship core skill. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: State and environment boundaries are explicit.","For releases: define the gate evidence (tests, reconciliation, approvals) before the release leaves, not at the gate.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["Infrastructure that exists only in one person's console history","A release whose rollback was never tried","Platform features shipped with no owner and no support boundary"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Platform And Infrastructure"],["Lifecycle stage","/ship"],["Hub tools","GitHub Actions CI Generator; dbt CI Pipeline Generator"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["gha-ci","dbt-ci","agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-trino-presto-federated-query"]={
 lead:"Trino/Presto federated query: one SQL surface over lakes, warehouses and operational stores. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: State and environment boundaries are explicit.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["Infrastructure that exists only in one person's console history","A release whose rollback was never tried","Platform features shipped with no owner and no support boundary"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Platform And Infrastructure"],["Lifecycle stage","/ship"],["Hub tools","None mapped: use the Agent Skills Explorer"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-clickhouse-real-time-analytics"]={
 lead:"ClickHouse for real-time analytics: table design, ingestion and query patterns for sub-second reads. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: State and environment boundaries are explicit.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["Infrastructure that exists only in one person's console history","A release whose rollback was never tried","Platform features shipped with no owner and no support boundary"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Platform And Infrastructure"],["Lifecycle stage","/ship"],["Hub tools","None mapped: use the Agent Skills Explorer"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-superset-and-metrics-serving"]={
 lead:"Apache Superset and metrics serving: dashboards and governed metric delivery. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: State and environment boundaries are explicit.","For metrics: one governed definition, tested against a hand-computed total, before any dashboard is allowed to quote it.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["Infrastructure that exists only in one person's console history","A release whose rollback was never tried","Platform features shipped with no owner and no support boundary"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Platform And Infrastructure"],["Lifecycle stage","/ship"],["Hub tools","None mapped: use the Agent Skills Explorer"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-lakefs-and-data-versioning"]={
 lead:"lakeFS and data versioning: git-like branches, commits and rollbacks for data lakes. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: State and environment boundaries are explicit.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["Infrastructure that exists only in one person's console history","A release whose rollback was never tried","Platform features shipped with no owner and no support boundary"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Platform And Infrastructure"],["Lifecycle stage","/ship"],["Hub tools","None mapped: use the Agent Skills Explorer"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-snowflake-native-pipelines-and-governance"]={
 lead:"Snowflake-native pipelines and governance: Snowpipe, tasks, streams and Snowflake-side controls. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: State and environment boundaries are explicit.","For Snowflake: separate warehouses by workload, set auto-suspend aggressively, and grant through roles, never to users directly.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["Infrastructure that exists only in one person's console history","A release whose rollback was never tried","Platform features shipped with no owner and no support boundary"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Platform And Infrastructure"],["Lifecycle stage","/ship"],["Hub tools","Snowflake RBAC Generator; Snowflake Cost Calculator"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["snowflake-rbac","snowflake-cost","agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-bigquery-and-dataform-platform-engineering"]={
 lead:"BigQuery and Dataform platform engineering: warehouse-native transformation and governance on GCP. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: State and environment boundaries are explicit.","For BigQuery: partition and cluster by the filters dashboards actually use, and watch bytes billed per query, not just slot counts.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["Infrastructure that exists only in one person's console history","A release whose rollback was never tried","Platform features shipped with no owner and no support boundary"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Platform And Infrastructure"],["Lifecycle stage","/ship"],["Hub tools","Cost per Query Estimator"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["cost-per-query","agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["skill-data-platform-operating-model-and-service-ownership"]={
 lead:"Platform operating model and service ownership: service catalog, golden paths and support boundaries. An in-hub skill page with workflow, checklist and common mistakes.",
 steps:["Open the entry and run it. It needs no input: the skill page is generated for you.","Read What This Skill Does and When To Use It to confirm the skill matches the stage you are in.","Work through The Workflow in order, adapting each numbered step to your own platform and data.","Use the buttons above the output to open the matching hub tool, then tick the Checklist before calling the work done."],
 tips:["Checklist item to hold yourself to: State and environment boundaries are explicit.","Pair the skill with one platform preset from this category when the stack is known."],
 traps:["Infrastructure that exists only in one person's console history","A release whose rollback was never tried","Platform features shipped with no owner and no support boundary"],
 cheat:[
  {t:"Skill at a glance",c:["Field","Value"],r:[["Group","Platform And Infrastructure"],["Lifecycle stage","/ship"],["Hub tools","None mapped: use the Agent Skills Explorer"],["Needs input","No, the page is generated"]]},
  {t:"Lifecycle commands",c:["Command","Stage"],r:[["/spec","Define the data product"],["/plan","Plan the work"],["/build","Build incrementally"],["/validate","Prove publish safety"],["/review","Review the change"],["/backfill","Replay or cut over safely"],["/ship","Ship and operate"]]}
 ],
 faq:[["Do I have to install anything to use this?","No. The skill is presented as a page in this hub. Install bundles for a coding agent are assembled only in the Agent Skills Explorer."],["Where does the content come from?","It is adapted from an open-source (MIT) data-engineering agent-skills collection and rewritten as a working in-hub page."]],
 related:["agent-skills-explorer","agent-skills-lifecycle"]
};

TOOL_DOCS["preset-aws-data-engineering"]={
 lead:"AWS data engineering preset: the AWS operating profile for the core skills, S3, Glue, Athena and Iceberg patterns. Presets adapt the vendor-neutral core skills to one stack.",
 steps:["Open the entry and run it. It needs no input: the preset page is generated for you.","Read What This Preset Sets to see the stack it adapts the core skills to.","Compare How The Core Skills Change Under It with the vendor-neutral skills you plan to use.","Name the preset in your spec, then tick the Checklist and open any mapped hub tool from the buttons above the output."],
 tips:["Choose one preset per workstream so reviewers know which defaults apply.","Keep contracts and tests portable; only the operating defaults should be stack-specific."],
 traps:["A preset adapts skills, it does not replace them: you still need the core skill for each job (backfill, governance, cost).","Presets are guidance pages, not configuration. Nothing here provisions or changes any platform."],
 cheat:[
  {t:"Stack focus",c:["Stack component"],r:[["S3"],["Glue"],["Athena"],["EMR"],["Step Functions"],["Lake Formation"],["Iceberg"]]},
  {t:"How core skills change under a preset",c:["Skill area","Change"],r:[["Ingestion skills","Land data in the stack's native staging and file formats first, warehouse second"],["Governance skills","Use the stack's catalog, roles and masking features"],["Cost and performance skills","Watch the stack's billing unit (credits, slots, DBUs) and idle-spend traps"],["Recovery skills","Use the stack's replay and snapshot features first"]]}
 ],
 faq:[["What is a platform preset?","The core skills are vendor-neutral. A preset is the operating profile that adapts them to one stack: its services, defaults and failure modes."],["How do I combine it with skills?","Pick the preset, then select the core skills for your job in the Agent Skills Explorer."]],
 related:["docker-stack","compose-gen","agent-skills-explorer","agent-skills-starter-packs"]
};

TOOL_DOCS["preset-azure-data-engineering"]={
 lead:"Azure data engineering preset: the Azure operating profile for the core skills. Presets adapt the vendor-neutral core skills to one stack.",
 steps:["Open the entry and run it. It needs no input: the preset page is generated for you.","Read What This Preset Sets to see the stack it adapts the core skills to.","Compare How The Core Skills Change Under It with the vendor-neutral skills you plan to use.","Name the preset in your spec, then tick the Checklist and open any mapped hub tool from the buttons above the output."],
 tips:["Choose one preset per workstream so reviewers know which defaults apply.","Keep contracts and tests portable; only the operating defaults should be stack-specific."],
 traps:["A preset adapts skills, it does not replace them: you still need the core skill for each job (backfill, governance, cost).","Presets are guidance pages, not configuration. Nothing here provisions or changes any platform."],
 cheat:[
  {t:"Stack focus",c:["Stack component"],r:[["ADLS Gen2"],["Data Factory"],["Synapse"],["Databricks on Azure"],["Purview"]]},
  {t:"How core skills change under a preset",c:["Skill area","Change"],r:[["Ingestion skills","Land data in the stack's native staging and file formats first, warehouse second"],["Governance skills","Use the stack's catalog, roles and masking features"],["Cost and performance skills","Watch the stack's billing unit (credits, slots, DBUs) and idle-spend traps"],["Recovery skills","Use the stack's replay and snapshot features first"]]}
 ],
 faq:[["What is a platform preset?","The core skills are vendor-neutral. A preset is the operating profile that adapts them to one stack: its services, defaults and failure modes."],["How do I combine it with skills?","Pick the preset, then select the core skills for your job in the Agent Skills Explorer."]],
 related:["compose-gen","agent-skills-explorer","agent-skills-starter-packs"]
};

TOOL_DOCS["preset-gcp-data-engineering"]={
 lead:"GCP data engineering preset: the GCP operating profile, BigQuery, Dataflow and Pub/Sub patterns. Presets adapt the vendor-neutral core skills to one stack.",
 steps:["Open the entry and run it. It needs no input: the preset page is generated for you.","Read What This Preset Sets to see the stack it adapts the core skills to.","Compare How The Core Skills Change Under It with the vendor-neutral skills you plan to use.","Name the preset in your spec, then tick the Checklist and open any mapped hub tool from the buttons above the output."],
 tips:["Choose one preset per workstream so reviewers know which defaults apply.","Keep contracts and tests portable; only the operating defaults should be stack-specific."],
 traps:["A preset adapts skills, it does not replace them: you still need the core skill for each job (backfill, governance, cost).","Presets are guidance pages, not configuration. Nothing here provisions or changes any platform."],
 cheat:[
  {t:"Stack focus",c:["Stack component"],r:[["BigQuery"],["Dataflow"],["Pub/Sub"],["Dataplex"],["Cloud Composer"]]},
  {t:"How core skills change under a preset",c:["Skill area","Change"],r:[["Ingestion skills","Land data in the stack's native staging and file formats first, warehouse second"],["Governance skills","Use the stack's catalog, roles and masking features"],["Cost and performance skills","Watch the stack's billing unit (credits, slots, DBUs) and idle-spend traps"],["Recovery skills","Use the stack's replay and snapshot features first"]]}
 ],
 faq:[["What is a platform preset?","The core skills are vendor-neutral. A preset is the operating profile that adapts them to one stack: its services, defaults and failure modes."],["How do I combine it with skills?","Pick the preset, then select the core skills for your job in the Agent Skills Explorer."]],
 related:["cost-per-query","agent-skills-explorer","agent-skills-starter-packs"]
};

TOOL_DOCS["preset-databricks-lakehouse-engineering"]={
 lead:"Databricks lakehouse engineering preset: Delta, Unity Catalog and Databricks job patterns. Presets adapt the vendor-neutral core skills to one stack.",
 steps:["Open the entry and run it. It needs no input: the preset page is generated for you.","Read What This Preset Sets to see the stack it adapts the core skills to.","Compare How The Core Skills Change Under It with the vendor-neutral skills you plan to use.","Name the preset in your spec, then tick the Checklist and open any mapped hub tool from the buttons above the output."],
 tips:["Choose one preset per workstream so reviewers know which defaults apply.","Keep contracts and tests portable; only the operating defaults should be stack-specific."],
 traps:["A preset adapts skills, it does not replace them: you still need the core skill for each job (backfill, governance, cost).","Presets are guidance pages, not configuration. Nothing here provisions or changes any platform."],
 cheat:[
  {t:"Stack focus",c:["Stack component"],r:[["Delta Lake"],["Unity Catalog"],["Workflows"],["dbt on Databricks"]]},
  {t:"How core skills change under a preset",c:["Skill area","Change"],r:[["Ingestion skills","Land data in the stack's native staging and file formats first, warehouse second"],["Governance skills","Use the stack's catalog, roles and masking features"],["Cost and performance skills","Watch the stack's billing unit (credits, slots, DBUs) and idle-spend traps"],["Recovery skills","Use the stack's replay and snapshot features first"]]}
 ],
 faq:[["What is a platform preset?","The core skills are vendor-neutral. A preset is the operating profile that adapts them to one stack: its services, defaults and failure modes."],["How do I combine it with skills?","Pick the preset, then select the core skills for your job in the Agent Skills Explorer."]],
 related:["spark-sizing","agent-skills-explorer","agent-skills-starter-packs"]
};

TOOL_DOCS["preset-alibaba-cloud-data-engineering"]={
 lead:"Alibaba Cloud data engineering preset: the Alibaba Cloud operating profile for the core skills. Presets adapt the vendor-neutral core skills to one stack.",
 steps:["Open the entry and run it. It needs no input: the preset page is generated for you.","Read What This Preset Sets to see the stack it adapts the core skills to.","Compare How The Core Skills Change Under It with the vendor-neutral skills you plan to use.","Name the preset in your spec, then tick the Checklist and open any mapped hub tool from the buttons above the output."],
 tips:["Choose one preset per workstream so reviewers know which defaults apply.","Keep contracts and tests portable; only the operating defaults should be stack-specific."],
 traps:["A preset adapts skills, it does not replace them: you still need the core skill for each job (backfill, governance, cost).","Presets are guidance pages, not configuration. Nothing here provisions or changes any platform."],
 cheat:[
  {t:"Stack focus",c:["Stack component"],r:[["MaxCompute"],["DataWorks"],["Hologres"],["OSS"]]},
  {t:"How core skills change under a preset",c:["Skill area","Change"],r:[["Ingestion skills","Land data in the stack's native staging and file formats first, warehouse second"],["Governance skills","Use the stack's catalog, roles and masking features"],["Cost and performance skills","Watch the stack's billing unit (credits, slots, DBUs) and idle-spend traps"],["Recovery skills","Use the stack's replay and snapshot features first"]]}
 ],
 faq:[["What is a platform preset?","The core skills are vendor-neutral. A preset is the operating profile that adapts them to one stack: its services, defaults and failure modes."],["How do I combine it with skills?","Pick the preset, then select the core skills for your job in the Agent Skills Explorer."]],
 related:["agent-skills-explorer","agent-skills-starter-packs"]
};

TOOL_DOCS["preset-snowflake-modern-data-platform"]={
 lead:"Snowflake modern data platform preset: warehouse-native pipelines and governance. Presets adapt the vendor-neutral core skills to one stack.",
 steps:["Open the entry and run it. It needs no input: the preset page is generated for you.","Read What This Preset Sets to see the stack it adapts the core skills to.","Compare How The Core Skills Change Under It with the vendor-neutral skills you plan to use.","Name the preset in your spec, then tick the Checklist and open any mapped hub tool from the buttons above the output."],
 tips:["Choose one preset per workstream so reviewers know which defaults apply.","Keep contracts and tests portable; only the operating defaults should be stack-specific."],
 traps:["A preset adapts skills, it does not replace them: you still need the core skill for each job (backfill, governance, cost).","Presets are guidance pages, not configuration. Nothing here provisions or changes any platform."],
 cheat:[
  {t:"Stack focus",c:["Stack component"],r:[["Snowpipe"],["Tasks"],["Streams"],["Dynamic Tables"],["role-based access"]]},
  {t:"How core skills change under a preset",c:["Skill area","Change"],r:[["Ingestion skills","Land data in the stack's native staging and file formats first, warehouse second"],["Governance skills","Use the stack's catalog, roles and masking features"],["Cost and performance skills","Watch the stack's billing unit (credits, slots, DBUs) and idle-spend traps"],["Recovery skills","Use the stack's replay and snapshot features first"]]}
 ],
 faq:[["What is a platform preset?","The core skills are vendor-neutral. A preset is the operating profile that adapts them to one stack: its services, defaults and failure modes."],["How do I combine it with skills?","Pick the preset, then select the core skills for your job in the Agent Skills Explorer."]],
 related:["snowflake-cost","snowflake-rbac","agent-skills-explorer","agent-skills-starter-packs"]
};

TOOL_DOCS["preset-informatica-data-integration"]={
 lead:"Informatica data integration preset, for enterprise ETL estates. Presets adapt the vendor-neutral core skills to one stack.",
 steps:["Open the entry and run it. It needs no input: the preset page is generated for you.","Read What This Preset Sets to see the stack it adapts the core skills to.","Compare How The Core Skills Change Under It with the vendor-neutral skills you plan to use.","Name the preset in your spec, then tick the Checklist and open any mapped hub tool from the buttons above the output."],
 tips:["Choose one preset per workstream so reviewers know which defaults apply.","Keep contracts and tests portable; only the operating defaults should be stack-specific."],
 traps:["A preset adapts skills, it does not replace them: you still need the core skill for each job (backfill, governance, cost).","Presets are guidance pages, not configuration. Nothing here provisions or changes any platform."],
 cheat:[
  {t:"Stack focus",c:["Stack component"],r:[["PowerCenter / IDMC mappings"],["parameter files"],["session workflows"]]},
  {t:"How core skills change under a preset",c:["Skill area","Change"],r:[["Ingestion skills","Land data in the stack's native staging and file formats first, warehouse second"],["Governance skills","Use the stack's catalog, roles and masking features"],["Cost and performance skills","Watch the stack's billing unit (credits, slots, DBUs) and idle-spend traps"],["Recovery skills","Use the stack's replay and snapshot features first"]]}
 ],
 faq:[["What is a platform preset?","The core skills are vendor-neutral. A preset is the operating profile that adapts them to one stack: its services, defaults and failure modes."],["How do I combine it with skills?","Pick the preset, then select the core skills for your job in the Agent Skills Explorer."]],
 related:["agent-skills-explorer","agent-skills-starter-packs"]
};

TOOL_DOCS["preset-talend-data-integration"]={
 lead:"Talend data integration preset, for enterprise ETL estates. Presets adapt the vendor-neutral core skills to one stack.",
 steps:["Open the entry and run it. It needs no input: the preset page is generated for you.","Read What This Preset Sets to see the stack it adapts the core skills to.","Compare How The Core Skills Change Under It with the vendor-neutral skills you plan to use.","Name the preset in your spec, then tick the Checklist and open any mapped hub tool from the buttons above the output."],
 tips:["Choose one preset per workstream so reviewers know which defaults apply.","Keep contracts and tests portable; only the operating defaults should be stack-specific."],
 traps:["A preset adapts skills, it does not replace them: you still need the core skill for each job (backfill, governance, cost).","Presets are guidance pages, not configuration. Nothing here provisions or changes any platform."],
 cheat:[
  {t:"Stack focus",c:["Stack component"],r:[["Talend jobs"],["contexts"],["TAC scheduling"]]},
  {t:"How core skills change under a preset",c:["Skill area","Change"],r:[["Ingestion skills","Land data in the stack's native staging and file formats first, warehouse second"],["Governance skills","Use the stack's catalog, roles and masking features"],["Cost and performance skills","Watch the stack's billing unit (credits, slots, DBUs) and idle-spend traps"],["Recovery skills","Use the stack's replay and snapshot features first"]]}
 ],
 faq:[["What is a platform preset?","The core skills are vendor-neutral. A preset is the operating profile that adapts them to one stack: its services, defaults and failure modes."],["How do I combine it with skills?","Pick the preset, then select the core skills for your job in the Agent Skills Explorer."]],
 related:["agent-skills-explorer","agent-skills-starter-packs"]
};

TOOL_DOCS["preset-multi-cloud-hybrid-data-engineering"]={
 lead:"Multi-cloud and hybrid data engineering preset: one discipline across clouds and on-prem estates. Presets adapt the vendor-neutral core skills to one stack.",
 steps:["Open the entry and run it. It needs no input: the preset page is generated for you.","Read What This Preset Sets to see the stack it adapts the core skills to.","Compare How The Core Skills Change Under It with the vendor-neutral skills you plan to use.","Name the preset in your spec, then tick the Checklist and open any mapped hub tool from the buttons above the output."],
 tips:["Choose one preset per workstream so reviewers know which defaults apply.","Keep contracts and tests portable; only the operating defaults should be stack-specific."],
 traps:["A preset adapts skills, it does not replace them: you still need the core skill for each job (backfill, governance, cost).","Presets are guidance pages, not configuration. Nothing here provisions or changes any platform."],
 cheat:[
  {t:"Stack focus",c:["Stack component"],r:[["Portable patterns across AWS, Azure, GCP and on-prem estates"]]},
  {t:"How core skills change under a preset",c:["Skill area","Change"],r:[["Ingestion skills","Land data in the stack's native staging and file formats first, warehouse second"],["Governance skills","Use the stack's catalog, roles and masking features"],["Cost and performance skills","Watch the stack's billing unit (credits, slots, DBUs) and idle-spend traps"],["Recovery skills","Use the stack's replay and snapshot features first"]]}
 ],
 faq:[["What is a platform preset?","The core skills are vendor-neutral. A preset is the operating profile that adapts them to one stack: its services, defaults and failure modes."],["How do I combine it with skills?","Pick the preset, then select the core skills for your job in the Agent Skills Explorer."]],
 related:["terraform-gen","agent-skills-explorer","agent-skills-starter-packs"]
};

TOOL_DOCS["preset-apache-spark-engineering"]={
 lead:"Apache Spark engineering preset: the Spark operating profile for the core skills. Presets adapt the vendor-neutral core skills to one stack.",
 steps:["Open the entry and run it. It needs no input: the preset page is generated for you.","Read What This Preset Sets to see the stack it adapts the core skills to.","Compare How The Core Skills Change Under It with the vendor-neutral skills you plan to use.","Name the preset in your spec, then tick the Checklist and open any mapped hub tool from the buttons above the output."],
 tips:["Choose one preset per workstream so reviewers know which defaults apply.","Keep contracts and tests portable; only the operating defaults should be stack-specific."],
 traps:["A preset adapts skills, it does not replace them: you still need the core skill for each job (backfill, governance, cost).","Presets are guidance pages, not configuration. Nothing here provisions or changes any platform."],
 cheat:[
  {t:"Stack focus",c:["Stack component"],r:[["Spark SQL"],["Structured Streaming"],["Delta / Iceberg tables"]]},
  {t:"How core skills change under a preset",c:["Skill area","Change"],r:[["Ingestion skills","Land data in the stack's native staging and file formats first, warehouse second"],["Governance skills","Use the stack's catalog, roles and masking features"],["Cost and performance skills","Watch the stack's billing unit (credits, slots, DBUs) and idle-spend traps"],["Recovery skills","Use the stack's replay and snapshot features first"]]}
 ],
 faq:[["What is a platform preset?","The core skills are vendor-neutral. A preset is the operating profile that adapts them to one stack: its services, defaults and failure modes."],["How do I combine it with skills?","Pick the preset, then select the core skills for your job in the Agent Skills Explorer."]],
 related:["spark-sizing","spark-partition","agent-skills-explorer","agent-skills-starter-packs"]
};

TOOL_DOCS["preset-apache-flink-stream-processing"]={
 lead:"Apache Flink stream processing preset. Presets adapt the vendor-neutral core skills to one stack.",
 steps:["Open the entry and run it. It needs no input: the preset page is generated for you.","Read What This Preset Sets to see the stack it adapts the core skills to.","Compare How The Core Skills Change Under It with the vendor-neutral skills you plan to use.","Name the preset in your spec, then tick the Checklist and open any mapped hub tool from the buttons above the output."],
 tips:["Choose one preset per workstream so reviewers know which defaults apply.","Keep contracts and tests portable; only the operating defaults should be stack-specific."],
 traps:["A preset adapts skills, it does not replace them: you still need the core skill for each job (backfill, governance, cost).","Presets are guidance pages, not configuration. Nothing here provisions or changes any platform."],
 cheat:[
  {t:"Stack focus",c:["Stack component"],r:[["Flink SQL"],["DataStream API"],["savepoints"],["Kafka sources and sinks"]]},
  {t:"How core skills change under a preset",c:["Skill area","Change"],r:[["Ingestion skills","Land data in the stack's native staging and file formats first, warehouse second"],["Governance skills","Use the stack's catalog, roles and masking features"],["Cost and performance skills","Watch the stack's billing unit (credits, slots, DBUs) and idle-spend traps"],["Recovery skills","Use the stack's replay and snapshot features first"]]}
 ],
 faq:[["What is a platform preset?","The core skills are vendor-neutral. A preset is the operating profile that adapts them to one stack: its services, defaults and failure modes."],["How do I combine it with skills?","Pick the preset, then select the core skills for your job in the Agent Skills Explorer."]],
 related:["streaming-gen","agent-skills-explorer","agent-skills-starter-packs"]
};

TOOL_DOCS["preset-apache-airflow-orchestration"]={
 lead:"Apache Airflow orchestration preset. Presets adapt the vendor-neutral core skills to one stack.",
 steps:["Open the entry and run it. It needs no input: the preset page is generated for you.","Read What This Preset Sets to see the stack it adapts the core skills to.","Compare How The Core Skills Change Under It with the vendor-neutral skills you plan to use.","Name the preset in your spec, then tick the Checklist and open any mapped hub tool from the buttons above the output."],
 tips:["Choose one preset per workstream so reviewers know which defaults apply.","Keep contracts and tests portable; only the operating defaults should be stack-specific."],
 traps:["A preset adapts skills, it does not replace them: you still need the core skill for each job (backfill, governance, cost).","Presets are guidance pages, not configuration. Nothing here provisions or changes any platform."],
 cheat:[
  {t:"Stack focus",c:["Stack component"],r:[["DAGs"],["sensors"],["TaskFlow"],["backfill discipline"]]},
  {t:"How core skills change under a preset",c:["Skill area","Change"],r:[["Ingestion skills","Land data in the stack's native staging and file formats first, warehouse second"],["Governance skills","Use the stack's catalog, roles and masking features"],["Cost and performance skills","Watch the stack's billing unit (credits, slots, DBUs) and idle-spend traps"],["Recovery skills","Use the stack's replay and snapshot features first"]]}
 ],
 faq:[["What is a platform preset?","The core skills are vendor-neutral. A preset is the operating profile that adapts them to one stack: its services, defaults and failure modes."],["How do I combine it with skills?","Pick the preset, then select the core skills for your job in the Agent Skills Explorer."]],
 related:["airflow-dag","cron","agent-skills-explorer","agent-skills-starter-packs"]
};

TOOL_DOCS["preset-apache-kafka-streaming"]={
 lead:"Apache Kafka streaming preset. Presets adapt the vendor-neutral core skills to one stack.",
 steps:["Open the entry and run it. It needs no input: the preset page is generated for you.","Read What This Preset Sets to see the stack it adapts the core skills to.","Compare How The Core Skills Change Under It with the vendor-neutral skills you plan to use.","Name the preset in your spec, then tick the Checklist and open any mapped hub tool from the buttons above the output."],
 tips:["Choose one preset per workstream so reviewers know which defaults apply.","Keep contracts and tests portable; only the operating defaults should be stack-specific."],
 traps:["A preset adapts skills, it does not replace them: you still need the core skill for each job (backfill, governance, cost).","Presets are guidance pages, not configuration. Nothing here provisions or changes any platform."],
 cheat:[
  {t:"Stack focus",c:["Stack component"],r:[["Topics"],["Schema Registry"],["Connect"],["ksqlDB"]]},
  {t:"How core skills change under a preset",c:["Skill area","Change"],r:[["Ingestion skills","Land data in the stack's native staging and file formats first, warehouse second"],["Governance skills","Use the stack's catalog, roles and masking features"],["Cost and performance skills","Watch the stack's billing unit (credits, slots, DBUs) and idle-spend traps"],["Recovery skills","Use the stack's replay and snapshot features first"]]}
 ],
 faq:[["What is a platform preset?","The core skills are vendor-neutral. A preset is the operating profile that adapts them to one stack: its services, defaults and failure modes."],["How do I combine it with skills?","Pick the preset, then select the core skills for your job in the Agent Skills Explorer."]],
 related:["kafka-topic","kafka-config","agent-skills-explorer","agent-skills-starter-packs"]
};

TOOL_DOCS["preset-apache-iceberg-lakehouse"]={
 lead:"Apache Iceberg lakehouse preset. Presets adapt the vendor-neutral core skills to one stack.",
 steps:["Open the entry and run it. It needs no input: the preset page is generated for you.","Read What This Preset Sets to see the stack it adapts the core skills to.","Compare How The Core Skills Change Under It with the vendor-neutral skills you plan to use.","Name the preset in your spec, then tick the Checklist and open any mapped hub tool from the buttons above the output."],
 tips:["Choose one preset per workstream so reviewers know which defaults apply.","Keep contracts and tests portable; only the operating defaults should be stack-specific."],
 traps:["A preset adapts skills, it does not replace them: you still need the core skill for each job (backfill, governance, cost).","Presets are guidance pages, not configuration. Nothing here provisions or changes any platform."],
 cheat:[
  {t:"Stack focus",c:["Stack component"],r:[["Iceberg tables"],["REST catalog"],["compaction"],["snapshot expiry"]]},
  {t:"How core skills change under a preset",c:["Skill area","Change"],r:[["Ingestion skills","Land data in the stack's native staging and file formats first, warehouse second"],["Governance skills","Use the stack's catalog, roles and masking features"],["Cost and performance skills","Watch the stack's billing unit (credits, slots, DBUs) and idle-spend traps"],["Recovery skills","Use the stack's replay and snapshot features first"]]}
 ],
 faq:[["What is a platform preset?","The core skills are vendor-neutral. A preset is the operating profile that adapts them to one stack: its services, defaults and failure modes."],["How do I combine it with skills?","Pick the preset, then select the core skills for your job in the Agent Skills Explorer."]],
 related:["iceberg-maint","iceberg-table","agent-skills-explorer","agent-skills-starter-packs"]
};

TOOL_DOCS["sql-format"]={
 lead:"Reformat messy SQL into a readable layout in six dialects, with syntax-coloured output, a minify mode and Beautify, Minify and Validate presets. Strings, comments and quoted identifiers are tokenised, not rewritten.",
 steps:["Paste your SQL into Input and choose the Dialect (Snowflake, T-SQL, PostgreSQL, MySQL, SQLite or Standard).","Set Indent size and Max width, then tick the layout options you want, such as Expand comma lists or Break JOIN ON sections.","Press the Beautify preset for the house style, or Run after changing individual options.","Copy the plain text output, or copy the HTML source to paste coloured SQL into docs and tickets."],
 tips:["Pick the dialect first: it decides how quoted identifiers and special strings are read.","Use Keyword substitution (FROM=TO pairs) to swap type names, for example DATETIME2=TIMESTAMP_NTZ, when moving code between platforms.","Leave Preserve comments on for anything that goes into version control."],
 traps:["Formatting is cosmetic. Keyword substitution and Obfuscate / minify change the text, so run the result before trusting it.","Obfuscate / minify and the Randomize options are meant for demos and embedding, not for code you will review.","The Validate preset is a structural check only. It does not confirm that tables or columns exist."],
 cheat:[
  {t:"Main options",c:["Option","Effect"],r:[["Dialect","Snowflake, T-SQL, PostgreSQL, MySQL, SQLite or Standard SQL"],["Indent size","Spaces per indent level (1 to 8); Use tabs for indent overrides it"],["Max width","Line width in characters; 0 turns wrapping off"],["Expand comma lists","Puts each select item on its own line"],["Trailing commas","Comma at line end instead of line start"],["Expand CASE expressions","Breaks WHEN and THEN branches onto lines"],["Expand IN lists","One value per line inside IN (...)"],["Uppercase keywords","SELECT, FROM and so on in capitals"],["Enable coloring","Syntax-coloured preview plus copyable HTML"],["Obfuscate / minify","Collapses the query for compact embedding"]]}
 ],
 faq:[["Does it change what my query does?","Layout options only change whitespace and keyword case. Keyword substitution and obfuscate modes do change the text, so test those outputs."],["Which formatter should I use for 16 dialects?","Use SQL Formatter (sql-formatter library), which supports more dialects but loads from a CDN on first use."]],
 related:["sql-validator","sql-minify","sql-format-lib","sql-explainer"]
};

TOOL_DOCS["sql-in"]={
 lead:"Turn a column of IDs or names into a ready-to-paste SQL IN (...) list. Strings are quoted with doubled apostrophes, numbers stay bare in Auto mode, and duplicates are removed and counted.",
 steps:["Paste the values, one per line or comma-separated, into Input.","Choose Value type: Auto, Quote everything as strings, or Numbers.","Set Values per line to control how the list wraps.","Run and copy either the IN (...) block or the full WHERE your_column IN (...) line."],
 tips:["Use Quote everything as strings for IDs with leading zeros, such as 00123, so they are not read as numbers.","Check the duplicate count in the first output line against your source list.","Replace your_column in the generated WHERE line with the real column name."],
 traps:["Auto mode treats anything that looks like a plain number as a number, including zip codes and phone numbers. Switch to strings for those.","Numbers mode errors on the first non-numeric value instead of quoting it.","Very long IN lists can hit database limits (some engines cap the item count), so consider a temp table or join for thousands of values."],
 cheat:[
  {t:"Value type modes",c:["Mode","Behaviour","Example output"],r:[["Auto","Numbers bare, everything else quoted","1042, 'CUST-1001'"],["Quote everything as strings","Every value quoted, apostrophes doubled","'1042', 'O''Brien'"],["Numbers","No quotes, errors on text","1042, 1043"]]}
 ],
 faq:[["How are quotes inside values handled?","A single quote is doubled, so O'Brien becomes 'O''Brien', which is the standard SQL escape."],["Is the order preserved?","Yes. The first occurrence of each value keeps its position, later duplicates are dropped."]],
 related:["sql-format","sql-join-gen","csv-sql","dedupe-lines"]
};

TOOL_DOCS["sql-dedupe"]={
 lead:"Generate a query that keeps only the latest row per key using ROW_NUMBER with QUALIFY. You give it a table, a key column and an ordering column.",
 steps:["Enter one line in the form: table | key_column | order_by_column, for example orders | order_id | updated_at.","Run to generate the dedupe SELECT.","Copy the query and adjust the column list or filters for your use.","If your engine lacks QUALIFY, use the wrapped subquery form noted under the output."],
 tips:["Choose an ordering column that is unique per key, or add a tie-breaker, so the winner is deterministic.","Test the query by counting rows per key before and after."],
 traps:["The generated query orders by your column DESC, so it keeps the newest row. For the oldest row, edit DESC to ASC.","QUALIFY works in Snowflake, BigQuery and DuckDB. PostgreSQL, MySQL and SQL Server need the subquery form.","The output uses SELECT *, which you should replace with explicit columns in production code."],
 cheat:[
  {t:"Pattern by engine",c:["Engine","Dedupe form"],r:[["Snowflake, BigQuery, DuckDB","QUALIFY ROW_NUMBER() OVER (PARTITION BY key ORDER BY col DESC) = 1"],["PostgreSQL, MySQL 8, SQL Server","SELECT * FROM (SELECT *, ROW_NUMBER() OVER (PARTITION BY key ORDER BY col DESC) rn FROM t) x WHERE rn = 1"]]}
 ],
 faq:[["What if two rows tie on the order column?","ROW_NUMBER picks one arbitrarily. Add a second ORDER BY column to make the result repeatable."],["Does it delete duplicates?","No. It only generates a SELECT that returns one row per key."]],
 related:["scd2-merge","incremental-gen","csv-dedupe","sql-format"]
};

TOOL_DOCS["sql-to-csv-head"]={
 lead:"Build a Postgres or Snowflake connection string, plus the matching JDBC URL, from a few parts typed on one line.",
 steps:["Enter: type | host or account | port | database | user, for example postgres | db.example.com | 5432 | analytics | data_user.","Use snowflake as the type for Snowflake output.","Run, then copy the URL or the JDBC line.","Replace the <password> placeholder in your own secure config, not in shared text."],
 tips:["For Snowflake, put the account identifier in the second field. The port field is required by the format but is not used in the output.","Keep real passwords out of this field and out of pasted tickets."],
 traps:["Only Postgres and Snowflake are generated. Any other type falls back to the Postgres format.","Special characters in a password must be URL-encoded when you add it to the string.","The Snowflake URL uses a default warehouse of COMPUTE_WH. Change it to yours."],
 cheat:[
  {t:"Output formats",c:["Type","Pattern"],r:[["postgres","postgresql://user:<password>@host:port/database"],["postgres JDBC","jdbc:postgresql://host:port/database?user=user"],["snowflake","snowflake://user@account/database?warehouse=COMPUTE_WH"],["snowflake JDBC","jdbc:snowflake://account.snowflakecomputing.com/?db=database&user=user"]]}
 ],
 faq:[["Is my input sent anywhere?","The string is built in the page from what you type. Still, avoid entering real passwords."],["Does it test the connection?","No. It only assembles the text."]],
 related:["compose-gen","env-example","url-parse","snowflake-rbac"]
};

TOOL_DOCS["sql-minify"]={
 lead:"Collapse a formatted SQL query to a single line and strip comments, for embedding SQL in code or config files. It reports the size before and after.",
 steps:["Paste the SQL into Input.","Run to remove line comments, block comments and extra whitespace.","Copy the one-line result and the byte counts shown beneath it."],
 tips:["Keep the formatted version in source control and minify only for the embedding step.","Run the result once to confirm it still executes."],
 traps:["Comment stripping is pattern-based. A -- or /* sequence inside a string literal can be cut by mistake, so check queries that contain such text.","Everything goes onto one line, so a trailing -- comment or optimizer hint in a comment would be lost.","Whitespace inside quoted strings is collapsed too."],
 cheat:[
  {t:"What gets removed",c:["Pattern","Removed"],r:[["-- text","Line comments to end of line"],["/* text */","Block comments, including multi-line"],["Runs of whitespace","Collapsed to a single space"],["Leading and trailing space","Trimmed"]]}
 ],
 faq:[["Can I get the original back?","No, comments are discarded. Use SQL Formatter to re-indent the code, though removed comments stay gone."],["Why does it differ from the formatter's Obfuscate mode?","This tool is a simple regex pass. The formatter is token-based and safer with strings."]],
 related:["sql-format","sql-validator","js-min","css-min"]
};

TOOL_DOCS["sql-dialect"]={
 lead:"Translate common SQL constructs between Snowflake, BigQuery and Postgres, with a change log of what was rewritten. It is a heuristic starter, not a full transpiler.",
 steps:["Paste the SQL into Input.","Pick Direction: Snowflake to BigQuery, BigQuery to Snowflake, or Snowflake to Postgres.","Run and read the converted SQL together with the change log printed beneath it.","Test the result on the target engine before using it."],
 tips:["Read the change log to see exactly which rewrites fired and how many times.","Convert in small pieces. A single statement is easier to verify than a whole script."],
 traps:["Only the listed patterns are rewritten. Data types, QUALIFY, window functions and UDFs need a human pass.","TOP n is converted to a LIMIT appended at the end of the statement, so check queries with subqueries or unions.","ILIKE to LIKE for BigQuery is flagged for verification, because case handling can differ.","If nothing matches, the tool says so. That does not prove the SQL is portable."],
 cheat:[
  {t:"Rewrites by direction",c:["Direction","From","To"],r:[["Snowflake to BigQuery","SELECT TOP n","LIMIT n at the end"],["Snowflake to BigQuery","DATEADD(day, -7, x)","DATE_ADD(x, INTERVAL -7 day)"],["Snowflake to BigQuery","x::date","CAST(x AS date)"],["Snowflake to BigQuery","ILIKE","LIKE"],["Snowflake to BigQuery","CURRENT_TIMESTAMP","CURRENT_TIMESTAMP()"],["BigQuery to Snowflake","DATE_ADD(x, INTERVAL n unit)","DATEADD(unit, n, x)"],["BigQuery to Snowflake","LIMIT n at the end","TOP n"],["BigQuery to Snowflake","`name`","\"name\""],["Snowflake to Postgres","SELECT TOP n","LIMIT n at the end"],["Snowflake to Postgres","DATEADD(unit, n, x)","(x + INTERVAL 'n unit')"],["Snowflake to Postgres","GETDATE()","NOW()"]]}
 ],
 faq:[["Why did my query come back unchanged?","None of the supported patterns were found. It may already be compatible, or it uses constructs this converter does not cover."],["Does it handle stored procedures or DDL types?","No. It targets query constructs only."]],
 related:["sql-validator","sql-format","sql-format-lib","schema-converter"]
};

TOOL_DOCS["sql-validator"]={
 lead:"Check SQL for structural errors with line and column positions: unbalanced parentheses, unterminated strings and comments, and trailing or doubled commas. It also warns on risky statements.",
 steps:["Paste the SQL into Input and choose the Dialect so dollar-quoted strings and quoted identifiers are read correctly.","Run to get the list of errors and warnings with line and column.","Fix the first reported problem and run again, since one unclosed quote can hide later issues.","Review the warnings even when there are no errors."],
 tips:["Pick the dialect that matches where the SQL will run.","Treat warnings as a review prompt, not as failures."],
 traps:["It is a structural check. Valid structure does not mean the tables, columns or functions exist.","Warnings cover SELECT *, UPDATE or DELETE without WHERE, and DROP statements. Other risks are not checked.","An unterminated string can make everything after it look like part of the string."],
 cheat:[
  {t:"What it reports",c:["Finding","Kind"],r:[["Unbalanced parentheses","Error with line and column"],["Unterminated string","Error with line and column"],["Unterminated comment","Error with line and column"],["Trailing comma before FROM","Error"],["Doubled comma","Error"],["SELECT *","Warning"],["UPDATE or DELETE without WHERE","Warning"],["DROP statement","Warning"]]}
 ],
 faq:[["Does it run my SQL?","No. It reads the text only."],["Is this the same check as the formatter's Validate preset?","Yes, the Validate preset in the SQL Formatter uses the same validation."]],
 related:["sql-format","sql-explainer","sql-minify","sql-dialect"]
};

TOOL_DOCS["sql-to-orm"]={
 lead:"Paste one CREATE TABLE and get the matching Prisma model, Drizzle (pg-core) table or TypeScript interface. Primary keys, nullability, unique constraints and foreign keys are carried over.",
 steps:["Paste a single CREATE TABLE statement into Input.","Choose Target: Prisma model, Drizzle table (pg-core) or TypeScript interface.","Run and copy the generated code.","Review names, types and relations before adding it to your project."],
 tips:["Table and column names are converted to the target's naming style, and Prisma output keeps the original table name with @@map.","Use the Postgres flavour of DDL for the most predictable types."],
 traps:["One table per run. Several statements will not parse.","Prisma back-relations on the referenced models are not generated. Add the list fields there yourself.","Type mapping is pattern-based, so unusual or custom types may fall back to a string."],
 cheat:[
  {t:"Typical type mapping (Prisma)",c:["SQL type","Prisma type"],r:[["BIGSERIAL, BIGINT","BigInt"],["SERIAL, INT","Int"],["DECIMAL, NUMERIC","Decimal"],["DOUBLE, FLOAT, REAL","Float"],["BOOLEAN","Boolean"],["TIMESTAMP, DATE, TIME","DateTime"],["JSON","Json"],["VARCHAR, TEXT, UUID","String"]]}
 ],
 faq:[["Is nullability preserved?","Yes. Columns without NOT NULL become optional, and primary keys are treated as required."],["Does it need a database connection?","No. It parses the DDL text you paste."]],
 related:["ddl-json","json-ts","schema-converter","json-ddl"]
};

TOOL_DOCS["ddl-json"]={
 lead:"Convert a SQL CREATE TABLE into a JSON Schema, for API contracts or for validating records against the table you built.",
 steps:["Paste a full CREATE TABLE statement ending with );","Run to generate the JSON Schema.","Copy it into your contract or validator.","Tighten constraints such as lengths by hand if you need them."],
 tips:["NOT NULL and PRIMARY KEY columns are listed under required.","additionalProperties is set to false, so unknown fields fail validation."],
 traps:["Table-level constraints (PRIMARY KEY, FOREIGN KEY, UNIQUE, CHECK) are skipped. Only column lines are read.","Lengths, precision and defaults are not carried into the schema.","Types are matched by pattern, so unfamiliar types default to string."],
 cheat:[
  {t:"Type mapping",c:["SQL type","JSON Schema"],r:[["INT, BIGINT, SERIAL","integer"],["NUMBER, NUMERIC, DECIMAL, FLOAT, DOUBLE, REAL, MONEY","number"],["BOOLEAN","boolean"],["TIMESTAMP, DATETIME","string, format date-time"],["DATE","string, format date"],["JSON, VARIANT, OBJECT, ARRAY","object"],["Anything else","string"]]}
 ],
 faq:[["Can I go the other way?","Yes, use JSON to DDL (json-ddl) to generate a CREATE TABLE from JSON."],["Why is a nullable column not marked nullable?","The schema only lists NOT NULL columns as required. It does not add null to the allowed types."]],
 related:["json-ddl","json-schema","json-schema-validate","sql-to-orm"]
};

TOOL_DOCS["sql-join-gen"]={
 lead:"Build a JOIN skeleton between two tables with aliases, plus a fan-out check so you can see whether the join multiplies your rows.",
 steps:["Enter the Left table, Right table and Join key.","Choose Join type: LEFT JOIN, INNER JOIN or FULL OUTER JOIN.","In Input, list the columns to select, comma-separated. Unqualified columns get the l. alias.","Run and copy the query and the row-count and uniqueness probes beneath it."],
 tips:["Run the uniqueness probe on the right table before summing anything across the join.","Leave Input empty to select l.* from the left table."],
 traps:["The generator uses one key name on both sides (l.key = r.key). Rename for differently named keys.","Columns from the right table must be typed as r.column to be selected.","If the row count grows after the join, every SUM downstream is inflated."],
 cheat:[
  {t:"Join types offered",c:["Join","Keeps"],r:[["INNER JOIN","Only rows with a match on both sides"],["LEFT JOIN","All left rows, matched right columns or NULL"],["FULL OUTER JOIN","All rows from both sides"]]}
 ],
 faq:[["What is fan-out?","One left row matching several right rows, so the result has more rows than the left table."],["Does it run the query?","No, it only generates SQL text."]],
 related:["sql-dedupe","sql-explainer","sql-format","csv-sql"]
};

TOOL_DOCS["sql-format-lib"]={
 lead:"Format SQL with the sql-formatter JavaScript library (v12.2.0) across 16 dialects. It is a second, independent formatter next to the in-house one, with simple keyword-case and indent options.",
 steps:["Paste your SQL into Input.","Choose the Dialect, Keyword case, Indent style (Standard or Tabular) and Indent (2 spaces, 4 spaces or tabs).","Press Run. The library downloads from the jsDelivr CDN on first use.","Copy the formatted SQL."],
 tips:["Choose this tool for dialects such as BigQuery, Trino, Spark, Redshift, Oracle PL/SQL or Db2.","Use the in-house SQL Formatter when you want colouring, comment control or many layout toggles."],
 traps:["It needs network access to the CDN the first time it runs, about 230 KB.","Parse errors are the library's own messages, and unusual syntax may be rejected.","Check that the dialect matches. A wrong dialect can mis-handle quoting."],
 cheat:[
  {t:"Dialect choices",c:["Dialect","Dialect value"],r:[["Standard SQL","sql"],["BigQuery","bigquery"],["PostgreSQL","postgresql"],["MySQL","mysql"],["MariaDB","mariadb"],["Snowflake","snowflake"],["Trino / Presto","trino"],["Spark SQL","spark"],["Hive","hive"],["SQLite","sqlite"],["PL/SQL (Oracle)","plsql"],["Transact-SQL","transactsql"],["Db2","db2"],["Redshift","redshift"],["N1QL (Couchbase)","n1ql"],["SingleStoreDB","singlestoredb"]]}
 ],
 faq:[["Is my SQL uploaded?","The library is downloaded to your browser and runs there. The SQL text itself is not sent."],["Why two formatters?","The in-house one has more layout options and colouring. This one covers more dialects."]],
 related:["sql-format","sql-validator","sql-minify","sql-explainer"]
};

TOOL_DOCS["sql-explainer"]={
 lead:"Paste a query and get a plain-English walk through each clause plus an anti-pattern check. It reads the SQL text only and never touches your data.",
 steps:["Paste a SELECT, INSERT, UPDATE or DELETE statement into Input.","Run to get the clause-by-clause explanation.","Read the Anti-pattern pass at the end of the output.","Fix flagged habits, then run again to confirm."],
 tips:["Use it to review queries written by others before they hit a production warehouse.","Read the explanation with the data model in mind. It describes shape, not meaning."],
 traps:["A clean result only means none of the listed habits were found. It does not say the query is fast.","The checks are pattern-based and can miss or over-flag in complex queries.","It cannot know your indexes, clustering or data volumes."],
 cheat:[
  {t:"Anti-patterns it looks for",c:["Pattern","Why it matters"],r:[["SELECT *","Pulls every column and changes shape when the schema changes"],["LIKE '%text'","Leading wildcard defeats indexes and pruning"],["Function around a filtered column","Predicate is no longer index or partition friendly"],["NOT IN (SELECT ...)","A NULL in the subquery returns zero rows; use NOT EXISTS"],["JOIN with no ON","Cross join, rows multiply"],["SELECT DISTINCT","Often hides a fan-out join"],["ORDER BY with no LIMIT","Sorts the whole result"],["UPDATE or DELETE with no WHERE","Touches every row"],["INSERT with no column list","Breaks when columns are added"],["GROUP BY 1, 2","Reordering the select list silently regroups"]]}
 ],
 faq:[["Does it run the query?","No. It is a static reading of the text."],["Will it tell me the cost?","No. Use EXPLAIN on your own engine, then the EXPLAIN Plan Visualizer."]],
 related:["explain-visualizer","sql-validator","sql-format","sql-join-gen"]
};

TOOL_DOCS["sql-playground"]={
 lead:"Load CSV or JSON files as tables and run real SQL over them in the browser. The engine is SQLite compiled to WebAssembly, and results can be downloaded as CSV.",
 steps:["Load one or more CSV or JSON files, or paste data and give it a Table name, then press Load pasted data as a table.","Check the table list shown next to the load button. A sample orders table is preloaded.","Write your query in the SQL box (SQLite dialect).","Press Run query, then Download result as CSV if needed."],
 tips:["Each file becomes one table, so join across files with ordinary JOINs.","The engine loads on first use, so the first query can take a moment."],
 traps:["SQLite dialect only: no QUALIFY, and date functions differ from Snowflake or BigQuery.","The data lives in the page. Reloading the page clears your tables.","Very large files are limited by browser memory."],
 cheat:[
  {t:"SQLite equivalents",c:["Need","SQLite form"],r:[["Dedupe latest per key","SELECT * FROM (SELECT *, ROW_NUMBER() OVER (PARTITION BY k ORDER BY d DESC) rn FROM t) WHERE rn = 1"],["Date part","strftime('%Y-%m', col)"],["Current date","date('now')"],["Add days","date(col, '+7 day')"],["String concat","a || b"],["Case-insensitive match","col LIKE 'a%' (ASCII is case-insensitive)"]]}
 ],
 faq:[["Why SQLite instead of DuckDB?","The tool states that DuckDB-WASM could not be loaded by this site's script setup, so SQLite is used."],["Are my files uploaded?","The engine ships inside the hub and runs in the browser, so tables are built locally."]],
 related:["csv-sql","csv-studio","sql-format","parquet-viewer"]
};

TOOL_DOCS["explain-visualizer"]={
 lead:"Paste EXPLAIN (FORMAT JSON) or EXPLAIN ANALYZE JSON and see the plan as a drawn tree with each operator's share of cost and flagged hotspots. The query is never run.",
 steps:["Run EXPLAIN (FORMAT JSON) on your own database and copy the JSON output.","Paste it into the EXPLAIN JSON output box, or press Load sample plan to try it.","Press Visualize plan to draw the tree.","Read the Hotspots and plan table below the tree."],
 tips:["Use EXPLAIN ANALYZE where it is safe to run. It adds actual times and row counts.","Compare estimated rows with actual rows to spot bad statistics."],
 traps:["Postgres JSON plans are read in full. Other engines get only a generic tree and cost ranking.","EXPLAIN ANALYZE actually executes the query on your database, so avoid it for writes you do not want to run.","Cost values are relative estimates, not milliseconds."],
 cheat:[
  {t:"Things the tool calls out",c:["Signal","What it means"],r:[["Sequential scan on a big table","Missing or unused index, or a filter that cannot use one"],["Misestimated rows","Estimated and actual rows differ widely, so statistics may be stale"],["External merge sort","Sort spilled to disk, memory is too small"],["Nested loop blowup","Inner side repeated a very large number of times"],["High share of total cost","The operator to tune first"]]}
 ],
 faq:[["Does it execute my query?","No. It only parses the plan text you paste."],["Which engines work best?","Postgres JSON plans get the full reading."]],
 related:["sql-explainer","sql-format","json-format","sql-validator"]
};

TOOL_DOCS["med-cm-lookup"]={
 lead:"Search FY2027 ICD-10-CM diagnosis codes by code or by plain words. Each result shows billable status, chapter, parent, 7th-character and POA flags, and the data version stamp.",
 steps:["Type a code such as E11.9, or words such as type 2 diabetes with CKD, into Input.","Run to see the matching entry or up to 25 matches, billable codes first.","If you typed a partial code, read the list of codes that begin with it and choose the most specific one.","Check the code's chapter, parent and 7th-character notes before you use it."],
 tips:["Search by the condition term, as in the Alphabetic Index, not by the symptom.","Header entries are marked as not billable. Code to the highest specificity beneath them."],
 traps:["Always verify codes against the current official code set and guidelines before billing use. This lookup is a reference aid.","It covers diagnoses only. Procedure codes belong in the PCS and HCPCS tools.","The data is FY2027 (1 Oct 2026 to 30 Sep 2027). A date of service in another fiscal year needs that year's set."],
 cheat:[
  {t:"ICD-10-CM code structure",c:["Position","Meaning"],r:[["Character 1","Letter (all letters except U are used for chapters; U is reserved for special purposes)"],["Characters 2 and 3","Digits, completing the category"],["Characters 4 to 6","Etiology, anatomic site, severity or other detail"],["Decimal point","After the third character"],["Character 7","Extension, for example encounter type, when the category requires it"],["Length","3 to 7 characters"]]},
  {t:"Chapter ranges",c:["Range","Chapter"],r:[["A00-B99","Certain infectious and parasitic diseases"],["C00-D49","Neoplasms"],["D50-D89","Blood and immune mechanism"],["E00-E89","Endocrine, nutritional and metabolic"],["F01-F99","Mental, behavioral, neurodevelopmental"],["G00-G99","Nervous system"],["H00-H59","Eye and adnexa"],["H60-H95","Ear and mastoid"],["I00-I99","Circulatory system"],["J00-J99","Respiratory system"],["K00-K95","Digestive system"],["L00-L99","Skin and subcutaneous tissue"],["M00-M99","Musculoskeletal and connective tissue"],["N00-N99","Genitourinary system"],["O00-O9A","Pregnancy, childbirth, puerperium"],["P00-P96","Perinatal conditions"],["Q00-Q99","Congenital malformations"],["R00-R99","Symptoms, signs, abnormal findings"],["S00-T88","Injury, poisoning and certain other consequences"],["V00-Y99","External causes of morbidity"],["Z00-Z99","Factors influencing health status"],["U00-U85","Codes for special purposes"]]}
 ],
 faq:[["Why does a code show as not billable?","It is a category header with more specific codes beneath it. Report a code at its full available specificity."],["Can I search without knowing the code?","Yes. Type words, and every word must appear in the description."]],
 related:["med-validator","med-code-compare","med-7th-char","med-checklists"]
};

TOOL_DOCS["med-validator"]={
 lead:"Paste a list of diagnosis codes and check each against FY2027 ICD-10-CM: does it exist, is it billable or only a header, is a 7th character needed, and is it POA-exempt. An optional date of service is checked against the FY2027 window.",
 steps:["Paste codes into Input, separated by lines, spaces, commas or semicolons.","Optionally set the Date of service. It is checked against the FY2027 window only and is not stored.","Run and read the line for each code.","Correct any entry marked not found or not billable, then run again."],
 tips:["Run the whole encounter's diagnosis list at once to catch header codes early.","A header with a required 7th character is flagged, because every billable code beneath it is 7 characters."],
 traps:["Always verify against the current official code set before billing. This tool checks FY2027 only.","CC/MCC status and Includes or Excludes1 conflicts between code pairs are not checked.","Five-digit numeric entries are flagged as procedure-style codes. It validates diagnoses only."],
 cheat:[
  {t:"Result messages",c:["Message","Meaning"],r:[["Exists and billable","Valid at full specificity for FY2027"],["NOT billable, header","Category with child codes beneath it"],["7th character required","All billable codes below are 7 characters long"],["NOT FOUND","Typo, wrong fiscal year or another code set"],["POA exempt","No present-on-admission indicator is needed"],["POA indicator required","Report Y, N, U or W for inpatient claims as your payer requires"]]}
 ],
 faq:[["Which fiscal year does it check?","FY2027, which runs 1 October 2026 to 30 September 2027."],["Does it check procedure codes?","No. Use the PCS Builder or HCPCS Lookup."]],
 related:["med-cm-lookup","med-code-compare","med-7th-char","med-pcs-builder"]
};

TOOL_DOCS["med-pcs-builder"]={
 lead:"Build a 7-character ICD-10-PCS inpatient procedure code one character at a time. After each Run, only the characters that can legally come next are listed, counted from the FY2027 code file.",
 steps:["Type the characters you have into Input, starting with the section character, for example 0.","Run to see the legal characters for the next position and how many codes each leads to.","Add one character to Input and run again, repeating through all 7 positions.","At 7 characters, the tool returns the official description or says the code is not valid."],
 tips:["Use the axis breakdown on a full code to confirm each character's meaning.","If a prefix has no matches, delete the last character and run again."],
 traps:["Verify codes against the current official PCS code set and guidelines before billing. This is FY2027 data.","PCS is for inpatient hospital procedures. Outpatient and professional services use CPT and HCPCS.","Letters O and I are not used in PCS, because they look like 0 and 1."],
 cheat:[
  {t:"PCS sections (character 1)",c:["Value","Section"],r:[["0","Medical and Surgical"],["1","Obstetrics"],["2","Placement"],["3","Administration"],["4","Measurement and Monitoring"],["5","Extracorporeal or Systemic Assistance and Performance"],["6","Extracorporeal or Systemic Therapies"],["7","Osteopathic"],["8","Other Procedures"],["9","Chiropractic"],["B","Imaging"],["C","Nuclear Medicine"],["D","Radiation Therapy"],["F","Physical Rehabilitation and Diagnostic Audiology"],["G","Mental Health"],["H","Substance Abuse Treatment"],["X","New Technology"]]},
  {t:"Medical and Surgical axes",c:["Position","Axis"],r:[["1","Section"],["2","Body system"],["3","Root operation"],["4","Body part"],["5","Approach"],["6","Device"],["7","Qualifier"]]}
 ],
 faq:[["Why can't I build an invalid code?","Only characters that appear in real FY2027 codes at that position are offered."],["What does a full code return?","The official description and an axis breakdown."]],
 related:["med-hcpcs-lookup","med-validator","med-cm-lookup","med-cpt"]
};

TOOL_DOCS["med-hcpcs-lookup"]={
 lead:"Search HCPCS Level II codes from the CMS January 2027 file by code or by words. Results show long and short descriptions, plus added and termination dates.",
 steps:["Type a code such as A4253 or J3490, or words such as blood glucose test strips.","Run to see the exact entry, codes that begin with your prefix, or description matches.","Check the Status line for terminated codes before using one.","For J-codes, use the Drug Units Calculator to turn a dose into billing units."],
 tips:["Read the long descriptor, not just the short one, especially for drug dose per unit.","Use the termination date against your date of service."],
 traps:["Verify against the current official HCPCS file before billing, since codes are added and terminated quarterly.","Level II only. Five-digit numeric codes are CPT, which this hub does not bundle.","A terminated code must not be used for dates of service after its termination date."],
 cheat:[
  {t:"Level II code ranges by first letter",c:["Letter","Typical content"],r:[["A","Transportation, medical and surgical supplies"],["B","Enteral and parenteral therapy"],["C","Outpatient PPS pass-through items"],["E","Durable medical equipment"],["G","Temporary procedures and professional services"],["H","Behavioral health and substance use (state programs)"],["J","Drugs administered other than orally, chemotherapy"],["K","Temporary codes for DME MACs"],["L","Orthotic and prosthetic procedures"],["M","Medical services"],["P","Pathology and laboratory"],["Q","Temporary codes"],["R","Diagnostic radiology"],["S","Temporary national codes (non-Medicare payers)"],["T","State Medicaid codes"],["V","Vision and hearing services"]]}
 ],
 faq:[["Why is CPT not included?","CPT is AMA copyrighted. See the CPT tool for licensed routes."],["What does terminated mean?","The code is no longer valid for dates of service after the termination date."]],
 related:["med-drug-units","med-modifier-guide","med-cpt","med-validator"]
};

TOOL_DOCS["med-modifier-guide"]={
 lead:"Look up a billing modifier such as 25, 59, XE, LT or A1. CPT modifiers are explained in the hub's own words, and HCPCS Level II modifiers show the official CMS descriptor from the January 2027 file.",
 steps:["Type the modifier, for example 25 or XE, into Input.","Run to read what the modifier asserts and where audits focus.","For Level II modifiers, read the official CMS descriptor.","Search by word, such as left or oxygen, if you do not know the modifier."],
 tips:["Choose a specific X-modifier (XE, XP, XS, XU) over 59 when it describes the situation.","The documentation has to support the modifier, not just the claim edit."],
 traps:["Verify against the current official code sets and payer policy before billing.","CPT descriptors are paraphrased here, not AMA wording.","Whether a modifier can bypass an NCCI edit depends on the edit's modifier indicator in the current quarter's file, which this tool does not include."],
 cheat:[
  {t:"Commonly used modifiers (general meaning)",c:["Modifier","General meaning"],r:[["25","Significant, separately identifiable E/M on the same day as a procedure"],["59","Distinct procedural service, used when no more specific X-modifier fits"],["XE","Separate encounter"],["XP","Separate practitioner"],["XS","Separate structure or organ"],["XU","Unusual non-overlapping service"],["24","Unrelated E/M during a postoperative period"],["57","Decision for surgery"],["58","Staged or related procedure in the postoperative period"],["78","Unplanned return to the operating room"],["79","Unrelated procedure in the postoperative period"],["26","Professional component"],["TC","Technical component"],["50","Bilateral procedure"],["LT, RT","Left side, right side"],["JW","Drug amount discarded"],["JZ","No drug amount discarded"]]}
 ],
 faq:[["Does a modifier guarantee payment?","No. Payers apply their own edits and documentation rules."],["Which modifiers are explained in detail?","The tool lists the CPT modifiers it covers when your entry is not found."]],
 related:["med-global-days","med-hcpcs-lookup","med-denial-decoder","med-em-calc"]
};

TOOL_DOCS["med-em-calc"]={
 lead:"Level an office or hospital E/M visit by Medical Decision Making (2 of 3 elements) and by total time, and get the code number for each basis. Code numbers only, following AMA 2021 office and 2023 hospital guidelines.",
 steps:["Choose Setting: office or hospital, then the patient type or visit type.","Set the MDM levels for Problems, Data and Risk.","Enter total time if you want a time-based code.","Run and pick one basis, MDM or time, that your documentation supports."],
 tips:["MDM is the level met by two of the three elements, so one high element does not lift the level alone.","For time, document the total and what it covered."],
 traps:["Use one basis per encounter, never both.","Verify codes and thresholds against the current AMA and payer rules before billing.","Split/shared and critical care rules are not levelled here, and 99211 has no MDM level."],
 cheat:[
  {t:"Office time thresholds (minutes, as used by the tool)",c:["Code","Minimum time"],r:[["99202","15"],["99203","30"],["99204","45"],["99205","60"],["99212","10"],["99213","20"],["99214","30"],["99215","40"]]},
  {t:"Hospital time thresholds (minutes, as used by the tool)",c:["Code","Minimum time"],r:[["99221","40"],["99222","55"],["99223","75"],["99231","25"],["99232","35"],["99233","50"]]},
  {t:"MDM level to code",c:["MDM level","Office new","Office established","Hospital initial","Hospital subsequent"],r:[["Straightforward","99202","99212","99221","99231"],["Low","99203","99213","99221","99231"],["Moderate","99204","99214","99222","99232"],["High","99205","99215","99223","99233"]]}
 ],
 faq:[["What about prolonged services?","The tool suggests 99417 for office time (Medicare uses G2212) and 99418 for hospital time beyond the thresholds. Confirm with your payer."],["Are descriptors included?","No, code numbers only."]],
 related:["med-modifier-guide","med-cpt","med-global-days","med-checklists"]
};

TOOL_DOCS["med-checklists"]={
 lead:"Pick a condition and get a checklist of what the clinical note must say before the specific diagnosis code is defensible. Covers diabetes, sepsis, MI, heart failure, CKD, fractures, neoplasm, pregnancy and COVID-19.",
 steps:["Choose a Condition from the list.","Run to see the documentation checklist and the codes it supports.","Compare each item with the note you are coding.","Where an item is missing, raise a provider query."],
 tips:["Use it before coding, to know what to look for in the note.","Treat each missing item as a query, not a gap to fill by inference."],
 traps:["Do not infer a diagnosis from labs, vitals or the medication list alone.","Checklists follow the FY2027 Official Guidelines. Verify against the current guidelines and payer policy before billing.","No patient data belongs in this tool."],
 cheat:[
  {t:"Conditions and code families",c:["Condition","Typical code family"],r:[["Diabetes mellitus","E08 to E13"],["Sepsis","A40 and A41 families, with R65.2- for severe sepsis"],["Myocardial infarction","I21 and I22"],["Heart failure","I50"],["Chronic kidney disease","N18"],["Fractures","S and T codes with a 7th character"],["Neoplasm","C and D00 to D49"],["Pregnancy","O chapter"],["COVID-19","U07.1"]]}
 ],
 faq:[["Is this a coding guideline substitute?","No. It condenses what the guidelines look for. Use the guidelines for rulings."],["Does it store anything?","It takes no patient information."]],
 related:["med-cm-lookup","med-7th-char","med-validator","med-code-compare"]
};

TOOL_DOCS["med-cpt"]={
 lead:"CPT is AMA copyrighted, so no codes or descriptions are bundled. Look a code up on a licensed site through the buttons, or import your own licensed CPT file to search it on this device.",
 steps:["Use the Find-A-Code, ICD10Data or Codify buttons to look up a code on a licensed site.","Or choose your licensed CPT file (CSV or text, one code per line: code, description).","Press Run once to import the file, then type a code such as 99213, or search words, and Run again.","Close the tab when finished. The file is held in memory only."],
 tips:["Separate code and description with a comma, tab, semicolon or pipe.","Search with several words to narrow results. Up to 20 matches are shown."],
 traps:["Only rows with a 4 or 5 character numeric code (with an optional trailing letter) and a description are read.","Imported data lasts for the session. It is not uploaded or stored, so you must import again after reloading.","Without a loaded file, typed codes cannot be looked up in this tool."],
 cheat:[
  {t:"Accepted file layout",c:["Part","Example"],r:[["Code","99213"],["Separator","comma, tab, semicolon or pipe"],["Description","Your licensed descriptor text"],["Row example","99213,Your licensed descriptor"]]}
 ],
 faq:[["Why isn't CPT included?","CPT is a registered trademark and copyrighted work of the AMA, so it cannot be bundled."],["Is my file uploaded?","No. It is parsed in your browser and held in memory for the session only."]],
 related:["med-hcpcs-lookup","med-modifier-guide","med-em-calc","med-validator"]
};

TOOL_DOCS["med-code-compare"]={
 lead:"Put two ICD-10-CM diagnosis codes side by side from the FY2027 tabular: descriptions, billable status, chapter, parent, POA flag and what sits under each.",
 steps:["Paste two diagnosis codes, one per line, into Input.","Run to see the full detail for each code.","Read the Side by side summary: billable status, specificity and chapter.","Open the tabular notes for both before choosing."],
 tips:["Use it when two codes look similar, such as two diabetes complication codes.","If one code sits under the other, report the more specific one."],
 traps:["Verify against the current official code set before billing. This is FY2027 data.","Only the first two codes pasted are compared.","The documentation decides which code the encounter supports, not the comparison."],
 cheat:[
  {t:"Side by side checks",c:["Check","What it tells you"],r:[["Billable","Whether the code is usable or only a header"],["Specificity","Number of characters in each code"],["Same chapter","Difference is specificity or a note, so read Includes and Excludes"],["Different chapters","The codes describe different conditions"],["One under the other","Report only the more specific code for the same condition"]]}
 ],
 faq:[["Can I compare more than two?","No. Use the Code Validator for a list."],["Does it show Excludes1 conflicts?","No. Read the tabular notes for that."]],
 related:["med-cm-lookup","med-validator","med-7th-char","med-checklists"]
};

TOOL_DOCS["med-denial-decoder"]={
 lead:"Type an adjustment code from a remittance, such as CO-97, PR-1 or OA-23, and get the meaning in plain words, the usual cause and the next step. It is a curated subset of the X12 CARC and RARC lists.",
 steps:["Type the group and reason code from the remit, for example CO-97, or a word such as duplicate.","Run to read the group meaning, the reason and the suggested next step.","Check the companion RARC on the remit, which adds detail the CARC leaves out.","Follow the next step against the claim and the payer's remit guide."],
 tips:["Decode the group code and reason code together. The group says who owes the amount.","Pull the original claim status before rebilling a duplicate denial."],
 traps:["The list is a subset, not the full current X12 lists. If a code is missing, check X12 or your payer.","Your payer's remittance advice is the final word on a specific claim.","Do not bill the patient for CO amounts."],
 cheat:[
  {t:"Group codes",c:["Code","Meaning"],r:[["CO","Contractual Obligation, absorbed by the provider under contract"],["PR","Patient Responsibility"],["OA","Other Adjustments"],["PI","Payer Initiated Reductions"],["CR","Correction and Reversal"]]},
  {t:"Common reason codes",c:["Reason","Meaning"],r:[["1","Deductible amount"],["2","Coinsurance amount"],["3","Co-payment amount"],["4","Procedure code inconsistent with the modifier, or modifier missing"],["5","Procedure code inconsistent with place of service"],["6","Procedure code inconsistent with provider type or specialty"],["11","Diagnosis inconsistent with the procedure"],["16","Claim lacks information or has a billing error"],["18","Exact duplicate claim or service"],["22","May be covered by another payer"]]}
 ],
 faq:[["What is the difference between CARC and RARC?","The CARC says why an amount was adjusted. The RARC adds supplemental remark detail."],["Can I search by word?","Yes, for example duplicate, and matching reasons from the subset are listed."]],
 related:["med-pos-lookup","med-modifier-guide","med-validator","med-hcpcs-lookup"]
};

TOOL_DOCS["med-pos-lookup"]={
 lead:"Look up CMS two-digit Place of Service codes by code or by words such as telehealth, emergency or office. The POS drives pricing and edits, and a mismatch is a common cause of denials.",
 steps:["Type a code such as 22, or words such as telehealth or ambulance.","Run to see the POS name and what it means for the claim.","If several match, type the two-digit code alone for the full note.","Confirm the POS matches where the service actually happened."],
 tips:["Single digits are accepted, so 2 is read as 02.","Telehealth POS 02 and 10 are not interchangeable."],
 traps:["Verify against the current CMS POS code set and payer policy before billing.","CARC 5 and RARC N39 point to a POS mismatch with the procedure.","The set has gaps, so not every two-digit number exists."],
 cheat:[
  {t:"Frequently used POS codes",c:["Code","Place of service"],r:[["02","Telehealth provided other than in the patient's home"],["10","Telehealth provided in the patient's home"],["11","Office"],["12","Home"],["19","Off campus outpatient hospital"],["20","Urgent care facility"],["21","Inpatient hospital"],["22","On campus outpatient hospital"],["23","Emergency room, hospital"],["24","Ambulatory surgical center"],["31","Skilled nursing facility"],["32","Nursing facility"],["41","Ambulance, land"],["49","Independent clinic"],["81","Independent laboratory"],["99","Other place of service"]]}
 ],
 faq:[["Does POS change payment?","Yes, many fee schedules price differently by facility versus non-facility setting."],["Which POS is correct for a telehealth visit?","It depends on where the patient was and current payer rules. Check both 02 and 10 definitions."]],
 related:["med-denial-decoder","med-em-calc","med-modifier-guide","med-global-days"]
};

TOOL_DOCS["med-7th-char"]={
 lead:"Paste a diagnosis code, or type fracture, and see what its 7th character means and which rules apply: the A, D and S set, the fracture set, placeholder x and the fetus digits on O codes.",
 steps:["Paste a code such as S52.502A, or type fracture, into Input.","Run to see the meaning of the 7th character on your code.","Read the general or fracture tables below the result.","If your code is under 7 characters, add placeholder x as the tool explains."],
 tips:["A code that requires a 7th character is invalid without it.","Initial encounter means active treatment, not simply the first visit."],
 traps:["Verify against the current official guidelines and tabular notes before billing.","Which table applies depends on the category. Check the tabular note at the category.","An unstated fracture defaults to displaced and closed. Confirm against the note."],
 cheat:[
  {t:"General 7th characters",c:["Value","Meaning"],r:[["A","Initial encounter, active treatment"],["D","Subsequent encounter, healing or recovery phase"],["S","Sequela, late effect"]]},
  {t:"Fracture 7th characters",c:["Value","Meaning"],r:[["A","Initial encounter, closed fracture"],["B","Initial encounter, open fracture type I or II"],["C","Initial encounter, open fracture type IIIA, IIIB or IIIC"],["D","Subsequent encounter, routine healing"],["G","Subsequent encounter, delayed healing"],["K","Subsequent encounter, nonunion"],["P","Subsequent encounter, malunion"],["S","Sequela"]]}
 ],
 faq:[["What is placeholder x?","It fills empty positions before the 7th character so the 7th lands in position 7, for example S06.0x0A."],["What do 7th characters mean on O codes?","They identify the fetus, not the encounter."]],
 related:["med-cm-lookup","med-validator","med-code-compare","med-checklists"]
};

TOOL_DOCS["med-drug-units"]={
 lead:"Convert a dose given into J-code billing units. Enter the dose administered and the descriptor dose per unit to get exact units, whole units to bill and, with a vial size, the discarded amount.",
 steps:["Type the dose administered in Input, in the same unit as the descriptor.","Set Descriptor dose per 1 billing unit, for example 10 for injection, 10 mg.","Optionally enter the single-dose vial size to see the discarded amount.","Run and read the units to bill and the JW or JZ note."],
 tips:["Read the descriptor from the HCPCS Lookup and confirm the unit size every time.","Keep dose, descriptor and vial in the same unit."],
 traps:["A mistake between a 1 mg and a 10 mg descriptor is a tenfold billing error. Verify against the current HCPCS file before billing.","Units are whole numbers, and fractions round up to the next whole unit.","Administration is billed separately with its own code. The tool covers the drug only."],
 cheat:[
  {t:"Formulas",c:["Quantity","Formula"],r:[["Exact units","dose / descriptor dose"],["Units to bill","exact units rounded up to a whole number"],["Discarded amount","vial size minus dose"]]},
  {t:"Discard modifiers",c:["Modifier","Use"],r:[["JW","Report the discarded drug amount on its own line"],["JZ","Attests that no drug was discarded"]]}
 ],
 faq:[["What if the vial is smaller than the dose?","More than one vial was used, so enter the total content you drew from."],["Where do I find the descriptor dose?","In the HCPCS descriptor, for example the 10 mg in injection, 10 mg."]],
 related:["med-hcpcs-lookup","med-modifier-guide","med-denial-decoder","med-validator"]
};

TOOL_DOCS["med-global-days"]={
 lead:"From a date of surgery and the code's global-days indicator, get the global window, its last day and whether a second date falls inside it. It also applies the standard multiple-procedure reduction to a list of allowed amounts.",
 steps:["Enter the Date of surgery.","Choose the Global-days indicator that you read from your own fee-schedule lookup.","Optionally set a Second date to test against the window.","Optionally list allowed amounts, one per line, for the multiple-procedure reduction, then Run."],
 tips:["The tool lists the modifier families a date inside the window usually points to.","Use the second date test when you are unsure whether a visit is bundled."],
 traps:["The indicator is not looked up here. Fee-schedule files are not bundled, so take it from your own source.","The reduction shown is the standard Medicare pattern. Commercial payers vary, and bilateral surgery follows a different rule.","Verify against current payer policy before billing."],
 cheat:[
  {t:"Global indicators as computed",c:["Indicator","Window"],r:[["000","Day of the procedure only"],["010","Day of procedure plus the following 10 days"],["090","Day before, day of, and the following 90 days"],["ZZZ","Add-on, follows the primary procedure's global"],["YYY","Set by the payer, no standard window"],["MMM","Maternity package, no fixed day count"]]},
  {t:"Multiple-procedure pattern",c:["Rank by allowed amount","Pays"],r:[["Highest","100%"],["Second","50%"],["Third and later","25%"]]}
 ],
 faq:[["Which modifier applies inside the window?","It depends on documentation. The tool lists 24, 25, 57, 58, 78 and 79 as the usual family."],["Is a date computed for MMM?","No. The maternity package is not a fixed number of days."]],
 related:["med-modifier-guide","med-em-calc","med-pos-lookup","med-denial-decoder"]
};

TOOL_DOCS["med-productivity"]={
 lead:"A timer and session counters for a coding day. Time each chart, log it with your self-check result, and track charts per hour, average minutes per chart and self-check accuracy.",
 steps:["Press Start chart when you open a chart.","Pause it if you are interrupted, then resume.","Choose your Self-check result and press Log chart when you finish.","Press Run to see the session summary, or Reset session to start over."],
 tips:["Log every chart so averages mean something.","Use the self-check result honestly. It drives the accuracy percentage."],
 traps:["Counts and timers only. Never enter a patient name, MRN or note text.","The session lives in this tab only. Closing it clears everything.","Charts per hour is measured from the first logged chart, so idle time counts."],
 cheat:[
  {t:"Session metrics",c:["Metric","How it is calculated"],r:[["Charts logged","Number of Log chart presses"],["Charts per hour","Charts logged divided by hours since the first chart"],["Average per chart","Total chart seconds divided by charts, in minutes"],["Self-check accuracy","Charts passed divided by charts logged"]]}
 ],
 faq:[["Is anything saved?","No, nothing is stored. Closing the tab clears the session."],["Can I export results?","The tool shows counts in the page only, so copy them before closing."]],
 related:["med-checklists","med-validator","stopwatch","pomodoro-timer"]
};

TOOL_DOCS["agent-personas"]={
 lead:"Five specialist reviewer lenses from the data-engineering agent-skills pack: architecture, analytics engineering, reliability, infrastructure, and security and compliance. Each names what that reviewer hunts for.",
 steps:["Open the entry and run it. It needs no input.","Choose the one persona that matches the main risk of your change.","Open the skill you are working on and walk its checklist through that persona's questions.","Turn anything the persona would block on into a checklist item to close before /ship."],
 tips:["Use one lens per review rather than all five at once.","Use personas during /review, /validate and /ship."],
 traps:["The page is guidance text. It does not review your code or data.","Picking the wrong lens makes the review look thorough while missing the real risk."],
 cheat:[
  {t:"The five personas",c:["Persona","Best for"],r:[["data-architect","Platform shape, contracts, ownership, replay and recovery design"],["analytics-engineer-reviewer","dbt, marts, semantic consistency and model grain"],["data-platform-reliability-reviewer","SLAs, incidents, backfills, replay safety, operational readiness"],["data-platform-infrastructure-reviewer","Terraform, environment boundaries, secrets and access controls"],["data-security-and-compliance-auditor","PII, PCI, HIPAA, lineage, audit evidence, retention, publish controls"]]}
 ],
 faq:[["Do I need to install personas?","No. They are presented in this hub as review lenses."],["How many should I apply?","One, chosen by the risk of the change."]],
 related:["agent-skills-lifecycle","agent-skills-explorer","agent-skills-starter-packs","agent-skills-templates"]
};

TOOL_DOCS["agent-skills-lifecycle"]={
 lead:"The seven lifecycle commands the data-engineering agent-skills pack is built around, from /spec to /ship, with the principle behind each and the skills each command loads.",
 steps:["Open the entry and run it. It needs no input.","Find the command that matches the stage of your work.","Read its principle and the skills it lists.","Open each named skill from this category and work through its checklist."],
 tips:["Load only the skills for the stage you are in.","Move forward only when the stage's evidence exists."],
 traps:["Skipping /spec pushes the contract argument to review time.","The page is a map. Each skill's own entry holds the workflow and checklist."],
 cheat:[
  {t:"Lifecycle commands",c:["Command","Principle"],r:[["/spec","Contract, SLA, lineage, schema, retention, ownership"],["/plan","Small, atomic, verifiable tasks"],["/build","Safe slices over big rewrites"],["/validate","Quality, contract compliance and reconciliation are proof"],["/review","Reliability, governance, cost and operability"],["/backfill","Backfills, reruns and cutovers need explicit guardrails"],["/ship","Safe rollout, observability and rollback paths"]]}
 ],
 faq:[["Which skills belong to /validate?","Data Quality and Contract Testing, Data Reconciliation and Financial Controls, Schema Evolution and Contract Migrations, and Data Resiliency Testing and Failure Injection."],["Where is /build covered?","With the matching execution skill for the job plus one platform preset."]],
 related:["agent-skills-explorer","agent-personas","agent-skills-starter-packs","skill-data-specification"]
};

TOOL_DOCS["agent-skills-starter-packs"]={
 lead:"Thirteen ready-made skill combinations by problem area, such as AWS lakehouse, streaming reliability or regulated-data compliance. Each pairs one platform preset with the skills that solve that problem.",
 steps:["Open the entry and run it. It needs no input.","Read the pack names and one-line descriptions to find your problem area.","Open the named skills and preset from this category.","Or load the same combination in the Agent Skills Explorer to build an install bundle."],
 tips:["Start from the pack closest to your problem, then add or drop skills.","Keep the pack's preset so stack defaults stay consistent."],
 traps:["A pack is a starting selection, not a complete process.","The page lists packs only. Bundles are assembled in the Explorer."],
 cheat:[
  {t:"Starter packs",c:["Pack","Focus"],r:[["AWS Lakehouse Starter Pack","Lake zones, table formats, Spark and Airflow with the AWS preset"],["Databricks Medallion Starter Pack","Delta, dbt and observability with the Databricks preset"],["Warehouse Analytics Starter Pack","Schema design, dbt and the semantic layer"],["Streaming Reliability Starter Pack","Messaging, Kafka resilience, backfills and incident recovery"],["Privacy & Governance Starter Pack","Privacy and governance adoption"],["Regulated-Data Compliance Starter Pack","Security, lineage, PII, retention and publishing contracts"],["Data Platform CI/CD & Release Starter Pack","CI/CD and progressive release"],["Validation & Security Review Starter Pack","Contract testing, reconciliation and regulated-data controls"],["Regional Compliance & ESG Reporting Starter Pack","Regional compliance and ESG reporting"],["Test Data & Lower Environments Starter Pack","Synthetic data and masking"],["Enterprise ETL Modernization Starter Pack","Informatica and Talend estates"],["Resiliency Testing Starter Pack","Failure drills, observability and incident recovery"],["Production Reliability Starter Pack","Safe backfill, serverless Spark, Kafka reliability, reconciliation"]]}
 ],
 faq:[["How is this different from the Explorer?","This page lists the packs. The Explorer loads them interactively and exports a bundle."],["Can I change a pack's contents?","Yes, in the Explorer you can add or remove skills."]],
 related:["agent-skills-explorer","agent-skills-lifecycle","preset-aws-data-engineering","preset-databricks-lakehouse-engineering"]
};

TOOL_DOCS["agent-skills-mcp-templates"]={
 lead:"A guide to MCP server starter configurations for the systems a data platform connects to, such as GitHub, Postgres, Snowflake, Kafka and Terraform, with setup cautions to follow before connecting anything live.",
 steps:["Open the entry and run it. It needs no input.","Find the systems you want your agent to reach.","Read the cautions before connecting a live system.","Set credentials in environment variables and start with a read-only account."],
 tips:["Scope the server account to read-only until you trust the flow.","Check each server's own setup notes, since defaults differ."],
 traps:["Never put credentials in the config file.","The page describes templates and cautions. It does not connect to or test any system.","Warehouse and orchestration servers expose different things by default."],
 cheat:[
  {t:"Systems covered",c:["System","Use"],r:[["GitHub","Pull requests, issues and CI state"],["Postgres","Schemas and read queries on operational stores"],["Snowflake","Warehouse schemas, query history and cost signals"],["BigQuery","Datasets, jobs and slot usage"],["Databricks","Jobs, clusters and Unity Catalog metadata"],["dbt Cloud","Run status and model or test results"],["Airflow","DAG state, task failures and backfill control"],["Kafka","Topics, consumer groups and lag"],["Spark","Application and stage metrics"],["Terraform","Plan and state inspection"],["Slack and Jira","Incident paging, tickets and evidence links"]]}
 ],
 faq:[["Are secrets stored here?","No. Keep them in environment variables."],["Where are the contract templates?","In Agent Skill Templates, in this category."]],
 related:["agent-skills-templates","agent-skills-explorer","skill-mcp-data-observability-integration","env-example"]
};

TOOL_DOCS["agent-skills-templates"]={
 lead:"Eight working templates for data work: source, dataset and metric contracts, compliance controls, a backfill plan, a schema-change plan, release-gate evidence and an incident runbook. Each entry says what it captures.",
 steps:["Open the entry and run it. It needs no input.","Pick the template that matches your lifecycle stage.","Fill it in, using the hub generator named in the entry where one exists.","Attach the completed template to the change or incident it supports."],
 tips:["A contract only proves something when validated against real data.","Link evidence rather than asserting it."],
 traps:["Validating the blank dataset contract template errors by design.","The page describes the templates. It is not a form that saves your answers."],
 cheat:[
  {t:"Templates",c:["Template","Captures"],r:[["Source Contract","Owner, schema, freshness, volume expectations, change notice"],["Dataset Contract","Schema, grain, quality rules and SLA"],["Metric Contract","Formula, grain, owner and the hand-checked total"],["Compliance Controls","Classification, access, masking, retention and audit evidence"],["Backfill Plan","Range, chunking, idempotency proof, expected counts, sign-off"],["Schema-Change Plan","Compatibility class, consumers, migration order, rollback"],["Release-Gate Evidence","Tests, reconciliation totals, approvals, rollback path"],["Incident Runbook","Symptoms, first checks, containment, recovery, escalation, timeline"]]}
 ],
 faq:[["Which hub tools help fill these in?","The ODCS Data Contract Generator, Backfill Planner and Schema Diff & Migration Generator."],["Are filled templates saved?","No. Copy your work out of the page."]],
 related:["odcs-contract","backfill-planner","schema-diff","agent-skills-mcp-templates"]
};

TOOL_DOCS["agent-skills-explorer"]={
 lead:"Browse the data-engineering agent-skills pack of 73 workflow skills and 14 platform presets, filter by lifecycle group, and assemble an install bundle for a coding agent such as Claude, Cursor, Copilot, Gemini or Codex.",
 steps:["Search skills and presets, or filter by Lifecycle group.","Optionally choose a ready-made bundle from Start from a ready-made bundle.","Select or clear skills, then choose the Install surface and enter the Target project path.","Copy the bundle or use Download bundle (.md)."],
 tips:["Pick one platform preset and only the skills for your current stage.","Use Select all and Clear selection to reset quickly."],
 traps:["The bundle is built in your browser and exported. Nothing is installed by this page.","Replace the placeholder target path with your real project path before using the bundle.","Loading every skill at once crowds an agent's context."],
 cheat:[
  {t:"Install surfaces",c:["Surface","Note"],r:[["Claude","Claude"],["Cursor","Cursor"],["Copilot","GitHub Copilot"],["Gemini","Gemini"],["Kiro","Kiro"],["Windsurf","Windsurf"],["OpenCode","OpenCode"],["Codex","Codex"],["All surfaces","One bundle for every surface above"]]},
  {t:"Lifecycle groups",c:["Group","Focus"],r:[["Start Here","Entry skill and preset choice"],["Define And Plan","Contracts, planning, store choices"],["Build And Model","Ingestion, transformation, processing"],["Govern And Protect","Lineage, PII, masking, retention"],["Operate And Recover","Incidents, backfills, observability"],["Platform And Infrastructure","Terraform, CI/CD, query engines"],["Platform Presets","Stack-specific operating profiles"]]}
 ],
 faq:[["Does it upload my selection?","No. The bundle is assembled locally in the tab."],["Where do I read a skill's workflow?","Each skill and preset has its own entry in this category."]],
 related:["agent-skills-lifecycle","agent-skills-starter-packs","agent-personas","skill-using-data-engineering-agent-skills"]
};
