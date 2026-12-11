"use strict";
var TOOL_DOCS=window.TOOL_DOCS||{};

TOOL_DOCS["skill-using-data-engineering-agent-skills"]={
 lead:"Start here when an agent session begins cold: this entry skill routes you to the right lifecycle command and platform preset instead of loading all 73 skills at once and hoping the model sorts it out.",
 steps:["Describe the job in one sentence, naming the source system, the destination, and who consumes the result. Vague briefs produce vague routing.", "Match the job to a lifecycle stage: defining something new points to /spec, an approved spec points to /plan, working code points to /validate or /review.", "Pick at most one platform preset for the workstream, such as the Snowflake or AWS profile, so defaults like staging layout and billing units stop being guessed.", "Load only the two or three skills that stage needs, for example CDC plus schema evolution for a new change stream, and leave the rest out of context.", "State the exit evidence before starting: a signed contract, a passing reconciliation, a row-count proof. The session ends when that evidence exists, not when code merely runs."],
 tips:["Re-route mid-session when the work changes character; a build task that uncovers a contract dispute belongs back in /spec, not patched over in code.", "Keep a short routing note in the ticket: preset chosen, skills loaded, command used. Reviewers then know which defaults were in force."],
 traps:["Dumping the whole pack into context, which dilutes the few instructions that matter and invites contradictory defaults", "Jumping straight to /build on a new dataset and having the ownership and grain argument at review time instead", "Letting the agent silently pick a warehouse dialect, file format, or schedule timezone that nobody agreed to"],
 cheat:[
  {t:"Lifecycle routing",c:["Situation", "Command", "Proof it worked"],r:[["New dataset, no agreement yet", "/spec", "Contract with grain, SLA, owner"], ["Spec approved, work unsequenced", "/plan", "Atomic tasks with checks"], ["Tasks ready, code unwritten", "/build", "Increment merged with tests"], ["Change ready to publish", "/validate", "Quality and contract checks green"], ["History must be replayed", "/backfill", "Range replayed, totals reconciled"], ["Release to production", "/ship", "Gates passed, rollback named"]]}
 ],
 faq:[["How many skills should one session load?", "Usually two to four: the stage skill, one build skill for the technique, and one governance or recovery skill if the data is sensitive or history is involved. More than that and instructions start competing."], ["What if my stack has no preset?", "Use the closest preset and write down where your platform differs, for example a different catalog or scheduler. The routing logic still holds; only the defaults change."]],
 related:["agent-skills-lifecycle", "agent-skills-explorer", "skill-data-specification", "agent-skills-starter-packs"]
};

TOOL_DOCS["skill-data-specification"]={
 lead:"The /spec step: pin down a data product on paper before anyone writes a pipeline, covering grain, schema, freshness SLA, retention, lineage expectations, and a named owner who answers when it breaks.",
 steps:["Interview the consumer first. Ask what decision the dataset feeds, how stale it may be before that decision suffers, and what a wrong row would cost.", "Declare the grain in one unambiguous sentence, such as one row per order line per day, and test it against three awkward real examples from the source.", "Draft the contract: column names and types, nullability, primary key, accepted values, and which fields are personal data needing masking or restricted access.", "Agree freshness and completeness targets with numbers, for instance landed by 06:30 with at least 99.5 percent of expected partitions present.", "Record retention, deletion behaviour, upstream sources, and the owner plus deputy. Get the consumer to sign off in the ticket, not in a chat thread."],
 tips:["Write two or three example rows into the spec, including an edge case like a refunded order. Examples settle arguments that column descriptions never do.", "Version the spec from day one. When grain or SLA changes later, a diff against version one shows exactly what consumers must re-approve."],
 traps:["Copying the source table shape and calling it a product, so every upstream quirk becomes your published interface", "An SLA like daily with no clock time, timezone, or completeness floor, which nobody can ever be in breach of", "No named owner, meaning the first freshness alert goes to a team alias that nobody monitors"],
 cheat:[
  {t:"Spec sections and the question each answers",c:["Section", "Question it settles"],r:[["Grain", "What does one row represent, exactly?"], ["Schema and keys", "What columns, types, and uniqueness are promised?"], ["Freshness SLA", "By when, in which timezone, how complete?"], ["Sensitivity", "Which fields are PII or regulated?"], ["Retention", "How long kept, how deleted, who approves?"], ["Ownership", "Who is paged, who approves changes?"]]}
 ],
 faq:[["How detailed should a spec be for a small internal table?", "One page is enough if grain, owner, freshness, and key columns are explicit. Detail should scale with the number of consumers and the cost of being wrong, not with table size."], ["Who writes it, producer or consumer?", "The producer drafts, the consumer approves the parts they depend on: grain, SLA, and field meanings. A spec only one side has read is a diary entry."]],
 related:["data-contract", "odcs-contract", "skill-pipeline-planning-and-task-breakdown", "skill-data-sharing-and-publishing-contracts"]
};

TOOL_DOCS["skill-pipeline-planning-and-task-breakdown"]={
 lead:"Turns an approved spec into a sequence of small, individually verifiable tasks an agent can execute and prove, so a three-week pipeline build becomes a chain of checked increments instead of one giant leap.",
 steps:["Slice by data flow, not by layer pride: land raw first, then parse and type, then model, then publish, with each slice runnable on a sample.", "Give every task an input, an output, and a verification query, for example row counts by partition or a checksum against the source extract.", "Order tasks so risk comes early. The unknown API pagination or the messy partner file gets tackled in task two, not discovered in week three.", "Mark dependencies and parallel-safe work explicitly; two tasks touching the same target table are never parallel, however tempting.", "Attach a rollback or discard note to each task: which table to drop, which flag to flip, what stays untouched if the increment is abandoned."],
 tips:["Size tasks so each finishes inside one agent session with its proof attached. A task needing three sessions is really three tasks wearing a trench coat.", "Put the reconciliation task in the plan now, while totals are cheap to compare, rather than bolting it on after go-live."],
 traps:["Tasks phrased as activities with no checkable output, like work on ingestion, which can be marked done while nothing lands", "Planning the happy path only, leaving late files, duplicates, and schema drift as surprises during the build", "A single big-bang cutover task at the end with no partial publish or fallback"],
 cheat:[
  {t:"Task card anatomy",c:["Field", "Example"],r:[["Input", "Partner SFTP drop, orders_*.csv"], ["Output", "raw.orders_landing, one row per file line"], ["Proof", "Line count equals trailer record count"], ["Depends on", "Landing bucket and feed contract task"], ["Discard path", "Drop landing partition, no downstream writes yet"]]}
 ],
 faq:[["How granular is too granular?", "If a task takes longer to describe than to do, merge it. The test is verifiability: each task should produce something a reviewer can check in minutes."], ["Does planning replace estimation?", "No, it feeds it. Once tasks carry proofs and dependencies, estimates stop being guesses about a monolith and become sums of known pieces."]],
 related:["skill-data-specification", "skill-orchestration-and-backfills", "backfill-planner", "agent-skills-lifecycle"]
};

TOOL_DOCS["skill-warehouse-and-schema-design"]={
 lead:"Modelling choices for analytical stores: grain, fact and dimension shapes, naming, clustering or partitioning keys, and the layout decisions that decide whether queries scan gigabytes or terabytes.",
 steps:["Start from the questions, not the source tables. List the five reports or analyses the warehouse must answer and the filters each one always applies.", "Fix fact grain first, then hang dimensions off it. A fact at order-line grain with a conformed date and product dimension beats three overlapping aggregates.", "Decide slowly changing behaviour per dimension attribute: overwrite for corrections, history rows where yesterday's territory or price must stay reproducible.", "Choose partition and clustering keys from real filter patterns, usually event date plus the highest-cardinality filter users actually set.", "Write naming rules down: prefixes for raw, staging, and marts, snake_case columns, and boolean and timestamp suffixes nobody has to guess."],
 tips:["Model the awkward many-to-many with a bridge table early; forcing it into a dimension column creates double-counting that surfaces months later.", "Keep a one-page grain register for every fact table. Most warehouse arguments are two people using the same table name for different grains."],
 traps:["One wide table per source system, so joining sales to returns becomes a research project every quarter", "Partitioning by a low-cardinality status column while every query filters on date, guaranteeing full scans", "Surrogate keys generated differently in each pipeline, quietly breaking dimension joins after a reload"],
 cheat:[
  {t:"Design decision guide",c:["Decision", "Reach for", "Watch out"],r:[["Fact grain", "Lowest level users filter by", "Aggregates nobody can drill into"], ["Dimension history", "Type 2 where past state matters", "Type 2 everywhere, joins explode"], ["Partition key", "Date most queries filter on", "Tiny partitions, metadata bloat"], ["Clustering", "High-cardinality common filter", "Clustering on rarely used columns"], ["Naming", "Prefix by layer, snake_case", "Source abbreviations leaking in"]]}
 ],
 faq:[["Star schema or one big table?", "Star when many consumers slice differently and dimensions are shared; one big table can suit a single well-understood workload with stable columns. Decide from query patterns, not fashion."], ["When is a data vault worth it?", "When source count is high, auditability of raw history is paramount, and the team can sustain the extra modelling discipline. For a handful of stable sources it is usually overhead."]],
 related:["star-schema", "fact-designer", "scd2-merge", "data-vault-gen", "skill-dbt-and-analytics-engineering"]
};

TOOL_DOCS["skill-operational-datastore-selection-relational-and-nosql"]={
 lead:"Choosing between relational and NoSQL operational stores for a workload, with access patterns, consistency needs, and growth shape made explicit instead of picked by team familiarity.",
 steps:["Write the access patterns first: the exact reads and writes, their keys, ordering, and latency budget. Stores are chosen by queries, not by data shape alone.", "Classify consistency needs per operation. A payment balance and a product review feed do not deserve the same guarantees or the same store.", "Estimate growth honestly: rows or documents per day, item size, hot partitions, and what the largest tenant does to everyone else.", "Check operational reality: backup and restore drills, schema migration tooling, secondary index behaviour, and who on the team has paged for this engine before.", "Prototype the two riskiest access patterns on realistic volume before committing; a weekend spike beats a quarter of regret."],
 tips:["Relational with JSON columns covers more document-shaped workloads than teams expect, while keeping joins and transactions in reserve.", "Price the exit: how hard is it to export everything and leave? Stores that are easy to enter and painful to leave deserve extra scrutiny."],
 traps:["Picking a document store for deeply relational data, then rebuilding joins in application code one N+1 query at a time", "Designing keys around today's screen and discovering the admin report needs a full scan every morning", "Ignoring hot-partition behaviour until a celebrity tenant or a viral item throttles the whole table"],
 cheat:[
  {t:"Store selection by workload signal",c:["Signal", "Leans relational", "Leans NoSQL"],r:[["Joins across entities", "Frequent and ad hoc", "Rare, denormalised reads"], ["Consistency", "Multi-row transactions", "Single-item, eventual ok"], ["Access pattern", "Varied, evolving queries", "Known keys, huge scale"], ["Schema change", "Migrations acceptable", "Fields vary per item"], ["Team skill", "SQL depth in house", "Distributed systems depth"]]}
 ],
 faq:[["Can one system use both?", "Yes, and most mature systems do: relational for orders and billing, a document or key-value store for sessions or feeds. The skill is drawing the boundary by access pattern."], ["What about a warehouse for operational reads?", "Warehouses optimise scans, not point lookups under latency budgets. Serving user-facing reads from one usually ends in caching layers that recreate a database badly."]],
 related:["warehouse-compare", "skill-warehouse-and-schema-design", "skill-reverse-etl-and-operational-data-serving", "skill-clickhouse-real-time-analytics"]
};

TOOL_DOCS["skill-data-mesh-and-domain-oriented-design"]={
 lead:"Domain-oriented ownership for data at organisational scale: each business domain publishes data products it owns end to end, with federated governance keeping the whole estate interoperable.",
 steps:["Map domains to business capabilities, not to source systems. Orders, pricing, and fulfilment are domains; the CRM database is not.", "For each domain, name the data products it publishes, the owner accountable for their quality, and the consumers who depend on them.", "Define the shared platform paved road: ingestion templates, contract format, catalog registration, and quality checks every domain gets for free.", "Set federated rules that are genuinely global, such as PII handling, identity keys for customer and product, and retention floors, and leave the rest to domains.", "Fund domain teams for product work, not ticket work. A mesh where domains have no capacity is just centralisation with extra meetings."],
 tips:["Start with two domains that already feel pain from the central queue; early wins recruit the sceptics better than architecture decks.", "Publish a product catalogue page per domain with SLA and contact. Discoverability is where mesh programmes live or die."],
 traps:["Rebranding the central team as a platform team while keeping every approval and pipeline in the same hands", "Domains publishing raw table dumps as products, with no contract, SLA, or owner, shifting integration pain to consumers", "Federated governance that means forty local standards for timestamps, currencies, and customer identity"],
 cheat:[
  {t:"Mesh building blocks",c:["Piece", "Owned by", "Example"],r:[["Data product", "Domain team", "Orders daily, contracted and SLA-backed"], ["Paved road", "Platform team", "Ingestion template with checks built in"], ["Global policy", "Federated group", "PII classification and masking rules"], ["Catalogue", "Platform, filled by domains", "Searchable products with owners"], ["Interop keys", "Federated group", "Shared customer and product identifiers"]]}
 ],
 faq:[["Is a mesh right for a small company?", "Usually not yet. Under a few dozen pipelines, one team with good contracts beats domain fragmentation. Mesh pays off when the central queue becomes the bottleneck."], ["How does this differ from microservices for data?", "The unit is a data product with consumers and an SLA, not a deployable service. Ownership of meaning and quality matters more than runtime boundaries."]],
 related:["skill-data-specification", "skill-data-catalog-and-discovery", "skill-data-platform-operating-model-and-service-ownership", "data-contract"]
};

TOOL_DOCS["skill-data-lake-and-zone-architecture"]={
 lead:"Landing, curated, and published zones for a data lake, with promotion rules between them so raw files stay replayable and consumers only ever touch data that passed checks.",
 steps:["Land everything byte-for-byte in the landing zone with source, arrival time, and file checksum recorded. Never edit raw; corrections arrive as new files.", "Promote to curated only after parsing, typing, deduplication, and schema validation succeed; failures go to a quarantine prefix with the reason attached.", "Publish consumer-ready datasets in the published zone at a declared grain, in an open table format where possible, with retention and access rules per dataset.", "Set lifecycle policies per zone: landing kept long for replay, curated versioned, published snapshots aligned to reporting needs.", "Automate zone movement with manifests, so a promotion is a recorded event listing exactly which files moved, not a folder someone dragged."],
 tips:["Partition landing by arrival date and source, not by business date; late files then land without rewriting history folders.", "Keep a small-files compaction job from day one. Thousands of tiny Parquet files will tax every engine that reads the lake."],
 traps:["Analysts querying the landing zone directly because it is fresher, then building reports on unvalidated duplicates", "Overwriting raw files in place during a fix, destroying the ability to replay or audit what originally arrived", "Zones defined by folder names only, with no promotion checks, so curated means someone felt confident that day"],
 cheat:[
  {t:"Zone contract",c:["Zone", "Contents", "Who may read"],r:[["Landing", "Raw files exactly as received", "Pipeline service accounts"], ["Quarantine", "Rejected files plus failure reason", "Data engineering on call"], ["Curated", "Typed, deduped, validated tables", "Modelling and ML teams"], ["Published", "Contracted products at fixed grain", "Analysts and downstream systems"]]}
 ],
 faq:[["Do I still need zones with a lakehouse table format?", "Yes, but zones become tables and namespaces with promotion checks rather than folder conventions. The discipline matters, the storage mechanics change."], ["How long should raw landing be kept?", "Long enough to replay the longest backfill you plausibly owe a consumer, often a year or more for cheap object storage, subject to privacy deletion duties."]],
 related:["skill-lakehouse-table-format-engineering", "parquet-designer", "skill-file-and-partner-feed-ingestion", "preset-apache-iceberg-lakehouse"]
};

TOOL_DOCS["skill-master-data-and-entity-resolution"]={
 lead:"Golden records from messy duplicates: matching rules, survivorship logic, and stewardship queues that turn five versions of the same customer into one record the business trusts.",
 steps:["Profile the duplicates first: exact key matches, fuzzy name and address variants, and the fields that actually distinguish two real people with similar names.", "Layer matching from deterministic to probabilistic: shared tax id or email first, then scored comparisons on name, address, and phone with thresholds you can explain.", "Define survivorship per attribute, not per record. The billing address may come from finance while the phone comes from the CRM, each with its own recency rule.", "Route the grey zone to a stewardship queue with side-by-side evidence; auto-merge only above a precision bar you have measured on labelled pairs.", "Publish the golden record with cross-reference keys back to every source id, so downstream joins survive and merges can be unpicked."],
 tips:["Measure precision and recall on a hand-labelled sample before tuning thresholds; intuition about fuzzy matching is reliably wrong.", "Keep merge history immutable. When a merge proves wrong, you need to split records and replay downstream effects, not edit in place."],
 traps:["Matching on name alone in a market full of common names, merging strangers and mailing one of them the other's statement", "Survivorship by most recent record overall, letting a stale-but-newly-synced system overwrite verified fields", "No stewardship path, so borderline pairs either auto-merge dangerously or duplicate forever"],
 cheat:[
  {t:"Matching layers",c:["Layer", "Signals", "Action"],r:[["Deterministic", "Tax id, verified email, account number", "Auto-merge"], ["Strong fuzzy", "Name plus postcode plus phone", "Auto-merge above high score"], ["Weak fuzzy", "Name similarity only", "Steward review queue"], ["Conflict", "Same id, different birth dates", "Block merge, investigate source"]]}
 ],
 faq:[["Build or buy entity resolution?", "Buy when volume is huge and matching is the product; build when rules are domain-specific and a few thousand grey-zone pairs a month is the real scale."], ["How do golden records handle deletion requests?", "Deletion must propagate to the golden record and every cross-referenced source copy, which is why the cross-reference map is a compliance asset, not bookkeeping."]],
 related:["skill-privacy-retention-and-right-to-delete", "skill-data-quality-and-contract-testing", "csv-dedupe", "sql-dedupe"]
};

TOOL_DOCS["skill-api-and-saas-ingestion-patterns"]={
 lead:"Pulling data from APIs and SaaS tools without losing records or getting throttled: pagination styles, rate-limit manners, auth token lifecycles, incremental windows, and replay from stored raw responses.",
 steps:["Read the API contract for pagination flavour first: cursor, offset, or link headers each fail differently when records are inserted mid-extract.", "Store every raw response page with request parameters and fetch time before parsing. Replay then costs nothing and parser bugs stop being data loss.", "Extract incrementally on an updated-at watermark with an overlap window, and dedupe on primary key plus updated timestamp at merge time.", "Respect rate limits with backoff and jitter, honour Retry-After headers, and schedule extracts away from the vendor's peak maintenance windows.", "Handle auth as a lifecycle: refresh tokens rotate, scopes differ per endpoint, and a 401 mid-run should pause and resume, not restart from page one."],
 tips:["Ask the vendor about deleted-record signalling. Many APIs hide deletions, so a periodic full key reconciliation is the only way tombstones surface.", "Log records fetched per run and alert on a sudden drop to near zero; silent empty extracts are the classic SaaS ingestion failure."],
 traps:["Offset pagination over a mutating list, skipping or double-reading records whenever rows are inserted during the crawl", "Watermarking on created-at only, so updates to old records never arrive and the warehouse quietly fossilises", "Parsing in flight and discarding raw payloads, making every parser fix require a fresh, rate-limited re-extract"],
 cheat:[
  {t:"Pagination styles and their hazards",c:["Style", "How it walks", "Hazard"],r:[["Cursor", "Opaque token per page", "Cursor expiry on long extracts"], ["Offset/limit", "Page numbers", "Inserts shift rows between pages"], ["Link headers", "Next URL supplied", "Forgetting to follow until absent"], ["Keyset", "Last seen id as filter", "Needs stable sortable key"]]}
 ],
 faq:[["Full extract or incremental?", "Incremental for volume and cost, with a scheduled full reconciliation of keys to catch deletions and drift. Small reference tables can simply reload fully."], ["What if the API has no updated-at field?", "Use snapshot diffing: land full extracts, hash rows, and derive changes yourself. It costs storage but beats pretending changes do not happen."]],
 related:["api-pipeline", "skill-source-reliability-and-extraction-resilience", "skill-cdc-and-incremental-loading", "openapi-viewer"]
};

TOOL_DOCS["skill-file-and-partner-feed-ingestion"]={
 lead:"Partner file and SFTP feeds that arrive late, duplicated, or malformed: feed contracts, landing discipline, trailer checks, and replay-safe processing that treats every file as evidence.",
 steps:["Agree a feed contract per partner: naming pattern, schedule window, encoding, delimiter, header and trailer rules, and what a late file triggers.", "Land files untouched with arrival metadata, then validate structure before parsing: row counts against trailer, checksum where supplied, column count per line.", "Make processing idempotent on file identity. The same file re-sent after a network blip must produce zero new rows, proven by a processed-file register.", "Quarantine malformed files whole rather than loading the good rows silently; partial loads poison reconciliations in ways nobody can trace.", "Publish a feed health view per partner: expected versus received, late arrivals, rejection reasons, so chasing partners uses facts not vibes."],
 tips:["Treat an absent file as an event worth alerting on; the most damaging feed failure is the one that produces no error at all.", "Keep partner-specific quirks in configuration, not code branches, so onboarding feed number thirty is a config review, not a release."],
 traps:["Loading by filename pattern with no register, so a re-sent file double-counts revenue for a day", "Guessing encodings and delimiters per file, corrupting names with accents whenever a partner changes export settings", "Deleting landed files after load, leaving nothing to replay when a parsing bug is found next month"],
 cheat:[
  {t:"Feed validation checks",c:["Check", "Catches"],r:[["Trailer row count", "Truncated transfers"], ["Checksum match", "Corruption in transit"], ["Header signature", "Wrong file or schema drift"], ["Duplicate file hash", "Re-sends and double loads"], ["Arrival window", "Silent partner outages"]]}
 ],
 faq:[["CSV or fixed width from legacy partners?", "Accept what the partner can reliably produce, but pin the layout in the contract with a version number. Format debates matter less than change control."], ["How do we handle corrections?", "Prefer restated files for the whole period or explicit correction records with keys. In-place edits to landed files destroy auditability."]],
 related:["csv-profile", "skill-api-and-saas-ingestion-patterns", "skill-data-reconciliation-and-financial-controls", "skill-data-lake-and-zone-architecture"]
};

TOOL_DOCS["skill-source-reliability-and-extraction-resilience"]={
 lead:"Extraction that survives flaky sources: retries with backoff, checkpoints that resume mid-extract, drift detection, and failure isolation so one broken source cannot stall the whole platform.",
 steps:["Classify failures before retrying: transient network and throttling deserve backoff, auth and schema errors deserve a fast stop and a human.", "Checkpoint progress at page or partition granularity, storing the last committed cursor so a restart resumes instead of re-reading a million rows.", "Detect source drift by comparing each extract's schema and value distributions against the last good run, alerting before bad shapes reach curated tables.", "Isolate sources into separate jobs and queues with their own timeouts, so a hung vendor endpoint cannot consume every worker slot.", "Define a freshness budget per source and page on budget burn, not on every single failed attempt that a retry will heal."],
 tips:["Cap total retry time per run and fail loudly after it; infinite polite retrying converts an outage into silent staleness.", "Record attempt history with error classes. Reliability work without failure data is guesswork dressed as engineering."],
 traps:["Retrying non-idempotent writes, creating duplicate orders or payments on the second attempt", "One shared extraction job for twenty sources, where the slowest vendor sets everyone's freshness", "Checkpoints stored only in memory, so every deploy restarts long extracts from zero"],
 cheat:[
  {t:"Failure classes and responses",c:["Class", "Examples", "Response"],r:[["Transient", "Timeouts, 502, throttling", "Backoff with jitter, resume"], ["Auth", "Expired token, revoked scope", "Stop, alert owner, no retry storm"], ["Schema drift", "Renamed or retyped column", "Quarantine, notify contract owner"], ["Empty result", "Zero rows unexpectedly", "Hold publish, verify with source"]]}
 ],
 faq:[["How many retries is enough?", "Enough to ride out minutes-scale blips, bounded by the freshness budget. Beyond that, a clear failure with a checkpoint beats a zombie run."], ["Should extraction ever skip a bad partition?", "Only with an explicit policy and a visible gap marker downstream. Silent skipping turns a source problem into wrong numbers."]],
 related:["skill-api-and-saas-ingestion-patterns", "skill-incident-triage-and-pipeline-recovery", "skill-data-observability-and-sla-management", "freshness-sla"]
};

TOOL_DOCS["skill-python-data-engineering-and-pipeline-packaging"]={
 lead:"Python pipelines built like software, not scripts: package structure, typed configuration, dependency pinning, testable transforms, and entry points a scheduler can run the same way every time.",
 steps:["Structure the repo as an installable package with separate modules for extraction, transformation, and loading; notebooks and ad hoc scripts live outside it.", "Push all environment specifics into typed configuration loaded once at startup, failing fast on a missing bucket name instead of halfway through a load.", "Separate pure transformation functions from IO so unit tests run on small DataFrames or row lists without a warehouse connection.", "Pin dependencies with a lockfile and build one artefact, wheel or container image, that promotes unchanged from dev to production.", "Give every job a CLI with explicit date or partition arguments, structured logging, and a non-zero exit on failure that the scheduler can act on."],
 tips:["Idempotency is a design input: rerunning a job for the same partition should overwrite or merge deterministically, never append duplicates.", "Log row counts at each stage boundary. When numbers look wrong, stage counts localise the leak in minutes."],
 traps:["A 2,000-line script with credentials, SQL strings, and business rules interleaved, untestable and unreviewable", "Unpinned dependencies, so a routine rebuild silently upgrades a library and changes parsing behaviour in production", "Reading config from scattered environment lookups mid-job, producing half-loaded tables when one variable is missing"],
 cheat:[
  {t:"Pipeline package layout",c:["Piece", "Responsibility"],r:[["extract/", "Source clients, raw landing only"], ["transform/", "Pure functions, unit tested"], ["load/", "Warehouse writes, merge logic"], ["config.py", "Typed settings, validated at start"], ["cli.py", "Arguments, logging, exit codes"]]}
 ],
 faq:[["Pandas, Polars, or Spark for a new job?", "Match data size and team skill: single-node libraries until memory or runtime forces distribution. Spark for a 200 MB file is operational theatre."], ["How much testing is enough?", "Unit tests on transforms with edge-case rows, plus one integration test per source contract. Chasing coverage percentages matters less than covering money and key logic."]],
 related:["pyspark-template", "python-format", "skill-notebook-to-production-hardening", "skill-data-platform-ci-cd-and-release-management"]
};

TOOL_DOCS["skill-scala-data-engineering-on-jvm-runtimes"]={
 lead:"Scala on JVM runtimes for Spark-heavy estates: typed datasets where they pay, packaging and dependency discipline, and performance habits that avoid the classic shuffle and serialisation traps.",
 steps:["Decide where type safety earns its keep: typed Dataset APIs for core domain transforms, plain DataFrames for exploratory or schema-fluid work.", "Package with a proper build tool, shade or exclude conflicting dependencies deliberately, and keep the Spark version matrix pinned per cluster.", "Push filters and projections early, repartition on join keys intentionally, and read the physical plan before blaming the cluster.", "Avoid UDFs where built-in functions exist; where a UDF is unavoidable, keep it pure, serialisable, and tested outside Spark first.", "Test transforms with a local Spark session on small fixtures, including nulls and skewed keys, not just the happy path."],
 tips:["Case classes mirroring source schemas catch drift at compile or decode time, which beats silent null columns in production.", "Watch closure capture: referencing a large driver-side collection inside a transformation ships it to every executor."],
 traps:["Collecting data to the driver for a quick check inside production code, then meeting an out-of-memory error at month-end volume", "Dependency conflicts between the job jar and cluster libraries surfacing as NoSuchMethodError only after deployment", "Skewed joins where one null or default key holds half the rows and a single task runs for hours"],
 cheat:[
  {t:"Scala Spark decisions",c:["Choice", "Use when", "Cost"],r:[["Typed Dataset", "Stable domain schema", "Compile time, encoder friction"], ["DataFrame API", "Fluid schemas, SQL-like logic", "Runtime errors instead of compile"], ["Broadcast join", "One side genuinely small", "Driver memory pressure"], ["Salting keys", "Proven skew on hot key", "Extra shuffle and complexity"]]}
 ],
 faq:[["Scala or PySpark for a new team?", "PySpark hires faster and iterates quicker; Scala wins where JVM estates, strict typing, or existing libraries dominate. Team skill usually decides."], ["How do we debug a slow stage?", "Read task duration spread first: uniform slowness suggests volume or shuffle size, one straggler suggests skew or a bad partition."]],
 related:["spark-partition", "spark-sizing", "skill-spark-and-distributed-processing", "skill-java-data-engineering-and-integration-services"]
};

TOOL_DOCS["skill-java-data-engineering-and-integration-services"]={
 lead:"Java where integration services live: long-running connectors, metadata services, and streaming components that need JVM reliability, strong typing, and boring operational behaviour.",
 steps:["Scope Java to what it does best in a data estate: always-on connectors, API facades over legacy systems, and components other teams embed.", "Design connector boundaries with explicit schemas and versioned payloads, so a field change is a contract event, not a surprise at 2 a.m.", "Build idempotent consumers: deduplicate on message id or business key before applying side effects, because redelivery is normal.", "Externalise configuration and secrets, expose health and metrics endpoints, and make shutdown graceful so deploys do not drop in-flight batches.", "Test with contract tests against recorded payloads from real systems, including the malformed ones partners actually send."],
 tips:["A small, well-instrumented Java service often beats a sprawling integration platform for one critical connector; count operational surface before buying platforms.", "Log correlation ids end to end. Integration debugging without them becomes archaeology across five systems."],
 traps:["Treating a message queue as exactly-once and applying payments or inventory updates twice on redelivery", "Hardcoding endpoints and credentials per environment, guaranteeing a production incident during the next rotation", "Swallowing exceptions to keep the service up, converting visible failures into silent data loss"],
 cheat:[
  {t:"Integration service checklist",c:["Concern", "Practice"],r:[["Delivery", "At-least-once assumed, dedupe on key"], ["Schema", "Versioned payloads, compatibility checks"], ["Resilience", "Timeouts, circuit breakers, bounded retries"], ["Observability", "Metrics, traces, correlation ids"], ["Deploy", "Graceful drain, config outside artefact"]]}
 ],
 faq:[["Java or Python for a new connector?", "Python for batch and glue, Java when the component is long-running, concurrent, or must embed in a JVM estate. Throughput alone rarely decides."], ["How do we version payloads?", "Additive changes within a version, new version for breaking changes, and consumers tolerant of unknown fields from day one."]],
 related:["skill-scala-data-engineering-on-jvm-runtimes", "skill-streaming-and-messaging-systems", "java-format", "skill-enterprise-etl-and-data-integration-modernization"]
};

TOOL_DOCS["skill-etl-elt-and-modernization-strategy"]={
 lead:"Choosing ETL versus ELT per workload and sequencing modernisation so old paths retire safely: parity checks, dual runs, and a cutover story that does not depend on heroics.",
 steps:["Classify workloads by transformation weight and sensitivity: heavy cleansing or PII reduction before landing argues ETL, warehouse-native modelling argues ELT.", "Inventory the legacy estate honestly: job count, dependencies, schedules, and the reports nobody admits to using but everyone would miss.", "Sequence migration in slices with dual running, comparing outputs row by row and total by total before any consumer switches.", "Define parity tolerance per dataset in advance; exact match for financial totals, explained differences for timestamps and rounding.", "Retire old paths with a dated plan and a rollback window, then actually switch them off; zombie pipelines keep costing money and confusing lineage."],
 tips:["Modernise the contract first: a stable published interface lets the engine underneath change twice without consumers noticing.", "Budget for the long tail. The last ten percent of obscure jobs consumes half the migration calendar."],
 traps:["Lift-and-shift of every legacy quirk into the new platform, preserving bugs as features nobody dares fix", "Cutting over on a Friday with parity checked only on row counts, discovering value differences at month-end close", "Declaring migration done while the old scheduler still runs half the estate undocumented"],
 cheat:[
  {t:"ETL or ELT signals",c:["Signal", "ETL", "ELT"],r:[["PII handling", "Mask before landing", "Land raw, govern in warehouse"], ["Transform complexity", "Procedural, stateful", "Set-based SQL friendly"], ["Compute location", "Integration server", "Warehouse elasticity"], ["Replay needs", "Re-extract from source", "Re-transform landed raw"]]}
 ],
 faq:[["Can both patterns coexist?", "Yes, most estates run ELT for analytics modelling and ETL-style processing where regulation or source constraints demand pre-landing treatment."], ["What proves parity?", "Reconciled totals, key-level diffs on samples, and consumer sign-off over at least one full business cycle including month-end."]],
 related:["skill-enterprise-etl-and-data-integration-modernization", "skill-data-migration-and-platform-cutover", "skill-dbt-and-analytics-engineering", "skill-data-reconciliation-and-financial-controls"]
};

TOOL_DOCS["skill-enterprise-etl-and-data-integration-modernization"]={
 lead:"Modernising Informatica, Talend, DataStage, SSIS, or Matillion estates: discovering what thousands of mappings really do, parameterising the repeatable parts, and proving migration parity job by job.",
 steps:["Export mapping metadata and build a dependency graph before touching anything; the estate's real architecture is in its scheduler, not its diagrams.", "Cluster mappings by pattern: straight loads, slowly changing dimensions, aggregations, file writers. Patterns migrate as templates, one-offs migrate as exceptions.", "Extract parameters and connection details into configuration so the new platform is not born with hardcoded paths and credentials.", "Migrate in dependency order with dual runs per cluster, reconciling outputs before downstream consumers move.", "Track parity evidence per mapping in a register finance and audit can inspect; verbal assurance does not survive a regulator."],
 tips:["Interview the operators, not just the developers. The person who restarts failed sessions knows which jobs actually matter.", "Some mappings should die, not migrate. Usage evidence from scheduler logs settles which ones."],
 traps:["Automated conversion that transliterates every legacy function, producing unmaintainable code in a new syntax", "Ignoring session-level error handling and reject files, so bad rows that used to be quarantined now load silently", "Migrating the easy eighty percent and declaring victory while the critical month-end chain remains on the old platform"],
 cheat:[
  {t:"Mapping pattern clusters",c:["Pattern", "Migration approach"],r:[["Straight table load", "Template with config-driven mapping"], ["SCD dimension load", "Standard merge template, tested once"], ["Aggregation chain", "Rebuild as modelled SQL, reconcile totals"], ["File writer for partner", "Contract test on exact layout"], ["Hand-coded procedure", "Manual rebuild, business review"]]}
 ],
 faq:[["How long does an estate migration take?", "Driven by mapping count, parity rigour, and consumer switching, not conversion speed. Pattern clustering early gives the first honest estimate."], ["Keep the old tool for some jobs?", "Sometimes, for a bounded set with a review date. Permanent hybrid estates double licence and skills costs."]],
 related:["preset-informatica-data-integration", "preset-talend-data-integration", "skill-etl-elt-and-modernization-strategy", "skill-mainframe-modernization-and-data-offload"]
};

TOOL_DOCS["skill-mainframe-modernization-and-data-offload"]={
 lead:"Getting data off the mainframe without breaking the batch window: source inventory, copybook mapping, EBCDIC and packed-decimal handling, reconciliation, and cutover controls auditors accept.",
 steps:["Inventory datasets, copybooks, and batch dependencies with the mainframe team; undocumented flat files are where offload projects go to die.", "Map copybook layouts field by field, deciding explicit handling for COMP-3 packed decimals, signed overpunch, and date formats with century windows.", "Choose offload mechanics per dataset: scheduled extracts, change capture where available, or event publication, weighed against MIPS cost and window pressure.", "Reconcile with control totals from the source: record counts, hash totals, and financial sums computed on both sides before consumers trust the copy.", "Cut over in phases with the mainframe remaining system of record until parity holds across a full cycle, including month and year end."],
 tips:["Treat REDEFINES clauses and OCCURS arrays as design decisions to document, not parsing details; they encode business meaning.", "Keep raw landed extracts immutable. When a mapping bug surfaces, replay beats re-running a batch window you no longer own."],
 traps:["Assuming EBCDIC conversion is a solved detail, then mangling names and special characters in customer records", "Offloading extracts without deletion handling, so closed accounts live forever in the analytical copy", "Scheduling extracts inside the critical batch window and discovering the cost in a very tense operations meeting"],
 cheat:[
  {t:"Copybook hazards",c:["Construct", "Handling decision"],r:[["COMP-3 packed decimal", "Decimal precision and sign rules"], ["REDEFINES", "Which interpretation per record type"], ["OCCURS DEPENDING ON", "Variable arrays, flattening rule"], ["Two-digit year", "Century window, pivot year agreed"], ["Filler fields", "Drop or retain for audit"]]}
 ],
 faq:[["Extract or change capture from the mainframe?", "Change capture suits high-volume, low-latency needs where tooling exists; scheduled extracts suit most reporting offloads and are far simpler to reconcile."], ["Who owns mapping correctness?", "Jointly: mainframe owners for meaning, platform team for mechanics, with reconciled totals as the shared proof."]],
 related:["skill-enterprise-etl-and-data-integration-modernization", "skill-cdc-and-incremental-loading", "skill-data-reconciliation-and-financial-controls", "skill-data-migration-and-platform-cutover"]
};

TOOL_DOCS["skill-dbt-and-analytics-engineering"]={
 lead:"dbt as an engineering discipline: layered project structure, modelling conventions, tests that guard money logic, and documentation generated from the same code that builds the tables.",
 steps:["Layer the project staging, intermediate, marts, with staging doing renaming and typing only, so business logic lives in exactly one place.", "Declare sources with freshness checks and loaded-at fields; a stale source should fail loudly before models publish stale marts.", "Write tests where wrongness is expensive: uniqueness and not-null on keys, relationships between facts and dimensions, accepted values on statuses.", "Use exposures or downstream declarations so a model change shows which dashboards and reports it touches before merging.", "Run CI on pull requests building only changed models and their children against slimmed data, keeping feedback inside minutes."],
 tips:["Name models by business concept and grain, not by source system; fct_order_lines outlives the CRM it came from.", "A singular test encoding one finance rule, like refunds never exceeding payments, is worth fifty generic column tests."],
 traps:["Business logic copied into three marts with slight variations, producing three revenue numbers in one board pack", "Incremental models with no unique key discipline, duplicating rows on every rerun after a late-arriving batch", "Documentation written once at launch and never regenerated, describing columns that were renamed two quarters ago"],
 cheat:[
  {t:"dbt layer rules",c:["Layer", "Allowed", "Forbidden"],r:[["Staging", "Rename, cast, light dedupe", "Joins across sources, business rules"], ["Intermediate", "Joins, reusable logic", "Consumer-facing naming"], ["Marts", "Grain-declared facts and dims", "Raw source quirks leaking through"]]}
 ],
 faq:[["dbt Core or a managed platform?", "Core suits teams happy owning CI and scheduling; managed offerings trade money for orchestration, docs hosting, and guardrails. Modelling discipline matters more than the choice."], ["How do we test incremental models?", "Run them twice over the same window in CI and assert identical results; idempotency is the property that breaks first."]],
 related:["dbt-model", "dbt-tests", "dbt-lineage", "dbt-schema", "skill-semantic-layer-and-metric-governance"]
};

TOOL_DOCS["skill-cdc-and-incremental-loading"]={
 lead:"Change data capture and incremental loading that stay idempotent and replay-safe: ordering, delete handling, late updates, and merge logic that converges to the source truth every run.",
 steps:["Pick the capture mechanism per source: log-based CDC where available, updated-at polling where not, snapshot diffing as the honest fallback.", "Land changes as an append-only stream with operation type, source timestamp, and a sequence or log position for ordering.", "Merge into targets with deterministic rules: latest change per key wins, deletes become tombstones or hard deletes per the contract.", "Make every run replayable from landed changes; reprocessing a day must reproduce the same target state, byte for byte in effect.", "Reconcile periodically against a full source snapshot, because every CDC pipeline eventually misses something and needs a healing path."],
 tips:["Clock skew between source and pipeline breaks updated-at polling; overlap windows plus dedupe are cheaper than debugging missing rows.", "Test the delete path explicitly. Inserts and updates get exercised daily; deletes fail silently for months."],
 traps:["Merging on arrival order instead of source commit order, resurrecting rows that were updated then deleted", "Incremental filters on a non-indexed, non-monotonic column, causing full scans and missed late updates", "No snapshot reconciliation, so drift accumulates until a consumer finds it in a board report"],
 cheat:[
  {t:"Capture mechanisms compared",c:["Mechanism", "Latency", "Blind spot"],r:[["Log-based CDC", "Seconds", "Schema changes mid-stream"], ["Updated-at polling", "Minutes", "Deletes, clock skew"], ["Snapshot diff", "Hours", "Intermediate states lost"], ["Trigger tables", "Seconds", "Load on source, cleanup duty"]]}
 ],
 faq:[["Hard delete or tombstone in the target?", "Tombstone when downstream consumers or auditors need history; hard delete when privacy or contract demands erasure, with the deletion itself logged."], ["What ordering key should merges trust?", "Source commit sequence or log position where available; timestamps only with tie-breaking rules you have tested."]],
 related:["skill-debezium-and-kafka-connect-cdc", "scd2-merge", "snowflake-merge", "skill-safe-backfill-and-replay-orchestration"]
};

TOOL_DOCS["skill-debezium-and-kafka-connect-cdc"]={
 lead:"Debezium and Kafka Connect for database change streams: connector configuration, snapshot modes, outbox patterns, and schema-registry compatibility that keep consumers unbroken.",
 steps:["Start with source database prerequisites: WAL level or binlog format, replication slots, and a user with exactly the privileges capture requires.", "Choose snapshot mode deliberately; initial snapshot plus streaming is standard, but huge tables may need incremental snapshotting to avoid locking pain.", "Route topics by table with a naming convention consumers can predict, and decide key design so compaction and ordering behave per entity.", "Register schemas with compatibility rules before producers evolve; a renamed column should fail at registration, not in a consumer at midnight.", "Monitor connector lag, slot retention, and task restarts; a silently stalled connector looks exactly like a quiet database."],
 tips:["The outbox pattern solves dual-write inconsistency for application events; reach for it when services publish their own changes.", "Test failover: kill a Connect worker and watch tasks rebalance and resume from offsets without duplicates beyond dedupe tolerance."],
 traps:["Replication slots retaining WAL forever when a connector dies, filling the source database disk", "Schema changes deployed to the database before registry compatibility is checked, poisoning the topic for every consumer", "One topic for all tables with no key discipline, making per-entity ordering and compaction meaningless"],
 cheat:[
  {t:"Connector decisions",c:["Decision", "Options", "Deciding factor"],r:[["Snapshot mode", "Initial, incremental, never", "Table size and lock tolerance"], ["Topic layout", "Per table or routed groups", "Consumer count and ordering"], ["Delete handling", "Tombstone or rewrite", "Downstream erasure duties"], ["Schema format", "Avro, Protobuf, JSON Schema", "Registry and consumer tooling"]]}
 ],
 faq:[["Debezium or a managed CDC service?", "Managed where operational staffing is thin; Debezium where control, cost at scale, or unusual sources dominate. The change semantics are the same either way."], ["How are duplicates handled downstream?", "Assume at-least-once: consumers dedupe or merge on primary key plus source position, never on arrival order."]],
 related:["debezium-gen", "kafka-topic", "skill-kafka-resilience-and-schema-evolution", "skill-avro-protobuf-json-schema-registry"]
};

TOOL_DOCS["skill-apache-beam-unified-batch-and-stream"]={
 lead:"Apache Beam's one model for batch and streaming: pipelines built on event time, windows, triggers, and watermarks that run unchanged on different runners.",
 steps:["Model the pipeline around event time from the start, assigning timestamps at ingestion and deciding allowed lateness per output.", "Choose windowing to match the question: fixed windows for hourly counts, sessions for user activity, sliding where overlap is the point.", "Set triggers consciously: early firings for low latency, late firings for corrections, and accumulation mode matching how consumers apply updates.", "Keep transforms runner-agnostic and side-effect free; stateful DoFns get explicit state specs and timers rather than hidden caches.", "Test with TestStream, advancing watermarks and injecting late data, so time behaviour is verified before a runner ever sees the pipeline."],
 tips:["The same pipeline running batch backfill and streaming production is Beam's real prize; design sinks to accept both modes idempotently.", "Watermark estimation from the slowest source partition decides freshness; one lagging input stalls every window."],
 traps:["Processing-time thinking in an event-time model, producing windows that shift meaning under backfill", "Unbounded state growth from windows that never garbage-collect because allowed lateness was set to forever", "Runner-specific hacks creeping in, quietly forfeiting portability that justified Beam"],
 cheat:[
  {t:"Beam time concepts",c:["Concept", "Meaning", "Tuning knob"],r:[["Watermark", "Event time completeness estimate", "Source idleness detection"], ["Window", "Grouping of elements by time", "Fixed, sliding, session length"], ["Trigger", "When results emit", "Early, on-time, late firings"], ["Allowed lateness", "How late data still counts", "State retention cost"]]}
 ],
 faq:[["Beam or native Flink and Spark APIs?", "Beam when portability across runners or unified batch-stream matters; native APIs when one engine's features or performance tuning dominate."], ["Where does Beam run in practice?", "Managed runners such as Dataflow, or Flink and Spark runners self-hosted; pipeline code stays the same, operations differ."]],
 related:["preset-apache-flink-stream-processing", "skill-streaming-and-messaging-systems", "preset-gcp-data-engineering", "skill-spark-and-distributed-processing"]
};

TOOL_DOCS["skill-spark-and-distributed-processing"]={
 lead:"Spark job design that survives real data: partitioning, shuffle awareness, skew handling, and memory tuning grounded in the physical plan rather than folklore settings.",
 steps:["Read the physical plan before tuning anything; exchange and sort nodes show where shuffles happen and which joins chose broadcast or sort-merge.", "Partition by the keys joins and aggregations actually use, sizing partitions so tasks run minutes, not seconds or hours.", "Hunt skew in task duration spread and key histograms; salt or split hot keys, and handle null-key piles explicitly.", "Cache only reused datasets that fit memory, and unpersist deliberately; caching everything is a slower way to spill.", "Write outputs partitioned for downstream readers, avoiding the small-files explosion that punishes every later scan."],
 tips:["Adaptive query execution fixes many partition and join mistakes at runtime; enable it and still fix egregious skew in code.", "Broadcast hints belong on genuinely small sides measured in megabytes; a stale statistics estimate can broadcast a table that grew."],
 traps:["Repartitioning to a round number copied from a blog, unrelated to data volume or core count", "UDF-heavy transforms blocking predicate pushdown and turning a scan into a full read", "Driver-side collect calls hiding in production paths, waiting for month-end volume to fail"],
 cheat:[
  {t:"Spark symptoms and causes",c:["Symptom", "Likely cause", "First move"],r:[["One task runs 10x longer", "Key skew", "Salt hot key, split nulls"], ["Huge shuffle read", "Wide join, no pruning", "Project early, filter early"], ["Spilling to disk", "Partitions too large", "More partitions, less cache"], ["Thousands of tiny files", "Over-partitioned write", "Coalesce before write"]]}
 ],
 faq:[["Spark SQL or DataFrame API?", "Equivalent performance; choose for readability and testability in your team. The plan matters, not the syntax."], ["When is Spark the wrong tool?", "Small data that fits one machine, or latency needs under seconds. DuckDB or a serving store will be simpler and faster."]],
 related:["spark-partition", "spark-sizing", "preset-apache-spark-engineering", "skill-duckdb-local-analytics-and-dev"]
};

TOOL_DOCS["skill-spark-serverless-reliability-and-state-management"]={
 lead:"Serverless Spark without the surprises: state management across restarts, checkpoint discipline, idempotent writes, and hardening jobs on managed offerings where you do not own the cluster.",
 steps:["Assume executors and drivers vanish; checkpoint streaming state to durable storage and make batch jobs restartable from partition boundaries.", "Write outputs with transactional table formats or atomic rename patterns so a killed job never leaves half a partition visible.", "Externalise all state: offsets, watermarks, and dedupe keys live in storage you control, not in driver memory or local disk.", "Set resource expectations from data volume, not hope; serverless scaling still has quotas, cold starts, and per-job limits to design around.", "Load-test restart behaviour by killing jobs mid-run in staging and verifying exactly-once effect at the sink."],
 tips:["Idempotent sink writes turn at-least-once execution into effectively-once results; invest there before chasing framework guarantees.", "Keep job artefacts small and dependencies bundled; serverless cold starts punish bloated jars and runtime downloads."],
 traps:["Streaming state on ephemeral storage, lost on the first platform restart with no way to rebuild windows", "Append-only writes with no dedupe, doubling output every time the platform retries a task", "Assuming infinite concurrency and discovering account quotas during the month-end peak"],
 cheat:[
  {t:"Serverless Spark hardening",c:["Risk", "Mitigation"],r:[["Executor loss", "Checkpoint state, recompute partitions"], ["Partial writes", "Transactional format or atomic commit"], ["Retry duplicates", "Idempotent merge on key"], ["Quota ceilings", "Concurrency budgets per workload"], ["Cold starts", "Slim artefacts, warm schedules"]]}
 ],
 faq:[["Serverless or self-managed clusters?", "Serverless for spiky, moderate workloads and small teams; dedicated clusters where sustained utilisation or exotic tuning justifies operations."], ["How is state recovered after failure?", "From checkpoints plus replayable input; design both before the first production run, not during the first incident."]],
 related:["skill-spark-and-distributed-processing", "preset-apache-spark-engineering", "skill-data-resiliency-testing-and-failure-injection", "preset-aws-data-engineering"]
};

TOOL_DOCS["skill-airflow-and-workflow-orchestration"]={
 lead:"Airflow DAG design with scheduling semantics you can defend: logical dates, idempotent tasks, sensor discipline, and operational habits that keep backfills boring.",
 steps:["Design tasks as idempotent units keyed by logical date; rerunning a task for the same interval must produce the same output, not a second copy.", "Keep DAG files light: no heavy computation or network calls at parse time, since the scheduler re-reads them constantly.", "Use sensors sparingly and in reschedule mode for long waits, so waiting tasks do not occupy worker slots for hours.", "Pass data between tasks through storage with explicit paths, not XCom payloads of actual datasets.", "Set retries, timeouts, and alerting per task criticality; a reference-data refresh and a finance close do not deserve identical paging."],
 tips:["Template the partition date into every path and query; most backfill pain is a hardcoded today hiding in a task.", "Test DAGs by rendering templates and running single tasks for a past date before deploying schedule changes."],
 traps:["Tasks that read current date internally, making backfills silently produce today's data labelled as history", "One mega-DAG for the whole platform, where a single failure blocks unrelated pipelines and deploys become risky", "Sensors in poke mode holding slots, starving the pool while waiting on an upstream file"],
 cheat:[
  {t:"Airflow design rules",c:["Rule", "Why"],r:[["Logical date everywhere", "Backfills reproduce history correctly"], ["Idempotent tasks", "Retries and reruns stay safe"], ["Light DAG parsing", "Scheduler keeps up with schedules"], ["Data via storage", "XCom is for metadata, not datasets"], ["Pools for scarce resources", "Warehouse concurrency stays bounded"]]}
 ],
 faq:[["Airflow or a warehouse-native scheduler?", "Airflow when orchestration spans systems and needs rich dependencies; native schedulers when work lives entirely inside one warehouse."], ["How should backfills be run?", "Explicit date ranges, concurrency capped, downstream consumers notified, with row-count proof per interval before declaring done."]],
 related:["airflow-dag", "cron-airflow", "preset-apache-airflow-orchestration", "skill-orchestration-and-backfills"]
};

TOOL_DOCS["skill-streaming-and-messaging-systems"]={
 lead:"Event backbones that hold up: delivery semantics chosen per consumer, dead-letter queues with replay, event-time handling, and schema discipline across producers you do not control.",
 steps:["Classify each flow by delivery need: payments demand exactly-once effect via dedupe, clickstreams tolerate duplicates, alerts must not be lost.", "Design topics or queues around entity keys so ordering holds where it matters and parallelism scales where it does not.", "Build the dead-letter path on day one, with poison-message quarantine, inspection tooling, and a replay procedure operators have rehearsed.", "Carry event time, ingestion time, and a schema version in every message; consumers will need all three the first time clocks disagree.", "Set retention from replay needs, not defaults: how far back must a new consumer or a fixed bug be able to re-read?"],
 tips:["Idempotent consumers are the cheapest exactly-once you will ever buy; dedupe on event id before side effects.", "Monitor consumer lag as time, not just message count; ten thousand messages means different things at different throughputs."],
 traps:["Exactly-once assumed from the broker while consumers apply side effects without dedupe", "DLQ as a write-only graveyard nobody inspects, quietly swallowing a producer bug for weeks", "Ordering promised globally, forcing single-partition throughput ceilings nobody budgeted for"],
 cheat:[
  {t:"Delivery semantics",c:["Semantics", "Guarantee", "Consumer duty"],r:[["At-most-once", "May lose, never duplicates", "Accept gaps, suit metrics"], ["At-least-once", "Never loses, may duplicate", "Dedupe on event id"], ["Exactly-once effect", "No duplicate outcomes", "Idempotent writes, transactions"]]}
 ],
 faq:[["Kafka or a cloud queue?", "Kafka for replayable streams and many consumers; managed queues for simple task distribution with less operational surface."], ["How large should messages be?", "Small and self-describing; large payloads belong in object storage with a reference in the message."]],
 related:["kafka-lag", "preset-apache-kafka-streaming", "skill-kafka-resilience-and-schema-evolution", "skill-apache-beam-unified-batch-and-stream"]
};

TOOL_DOCS["skill-kafka-resilience-and-schema-evolution"]={
 lead:"Kafka under failure and change: replication and ISR discipline, replay safety, compatibility rules that let schemas evolve, and containment so one bad producer cannot poison every consumer.",
 steps:["Set replication factor and min in-sync replicas to match durability promises, and verify producer acks settings actually enforce them.", "Register schemas with backward or full compatibility per topic, testing evolution in CI against the registry before producers deploy.", "Plan replay as a routine operation: offset reset procedures, consumer group naming for reprocessing, and sink idempotency proven in advance.", "Contain bad producers with quotas, ACLs per topic, and validation at the edge so malformed events die at ingestion, not in every consumer.", "Drill broker loss and partition leader movement in staging; resilience claims without a drill are marketing."],
 tips:["Compaction suits changelog topics keyed by entity; retention-based topics suit event history. Mixing the two models on one topic confuses everyone.", "Alert on under-replicated partitions and ISR shrink, not just broker uptime; durability erodes quietly before it fails loudly."],
 traps:["acks set to one on payment events for latency, losing acknowledged messages when a leader dies", "Schema changes that rename fields without compatibility checks, breaking consumers that deploy on their own schedule", "Offset resets performed ad hoc in production with no sink dedupe, duplicating a week of downstream writes"],
 cheat:[
  {t:"Kafka resilience settings",c:["Setting", "Protects against"],r:[["Replication factor 3", "Broker loss without data loss"], ["min.insync.replicas 2", "Writes surviving single failure"], ["acks=all", "Acknowledged means replicated"], ["Compatibility mode", "Consumer breakage on evolution"], ["Producer quotas", "One tenant flooding the cluster"]]}
 ],
 faq:[["How do we evolve a field type?", "Add a new field, dual-write during transition, migrate consumers, then retire the old field; in-place type changes break compatibility."], ["What does replay require from sinks?", "Idempotent or versioned writes keyed by entity and event position, so re-reading history converges instead of duplicating."]],
 related:["kafka-config", "kafka-partitions", "skill-avro-protobuf-json-schema-registry", "skill-debezium-and-kafka-connect-cdc"]
};

TOOL_DOCS["skill-lakehouse-table-format-engineering"]={
 lead:"Iceberg, Hudi, and Delta table engineering: file layout, compaction cadence, partition evolution, and maintenance jobs that keep lakehouse tables fast instead of slowly fragmenting.",
 steps:["Choose partition specs from query filters and data volume, favouring hidden partitioning transforms like day(event_ts) over raw timestamp columns.", "Set target file sizes deliberately and compact small files on a schedule; streaming ingestion without compaction taxes every scan.", "Plan schema and partition evolution as supported operations, testing column adds, renames, and partition changes against every reader engine.", "Expire snapshots and clean orphan files with retention aligned to audit and time-travel needs, not left at defaults forever.", "Monitor table health: file count per partition, average file size, snapshot growth, and scan amplification on key queries."],
 tips:["Sort or cluster within partitions on the second filter column; partition pruning plus clustering beats either alone.", "Maintenance is a product feature with an owner and a budget, not a cron job someone set up once and forgot."],
 traps:["Partitioning by hour on a small table, creating millions of tiny files and metadata that dwarfs the data", "Never expiring snapshots, so storage bills grow while time travel nobody uses justifies nothing", "Writers from two engines with different assumptions corrupting table metadata or bypassing constraints"],
 cheat:[
  {t:"Table maintenance duties",c:["Duty", "Cadence signal"],r:[["Compaction", "Small-file ratio rising"], ["Snapshot expiry", "Retention window passed"], ["Orphan cleanup", "Failed writes leaving files"], ["Stats refresh", "Planner choosing bad joins"], ["Partition evolution", "Query filters changed shape"]]}
 ],
 faq:[["Iceberg, Delta, or Hudi?", "Decide by engine ecosystem and feature needs: multi-engine openness, streaming upserts, or Databricks gravity. All three beat raw Parquet folders."], ["How big should files be?", "Large enough to amortise metadata, small enough for parallel scans and pruning; hundreds of megabytes is a common working range."]],
 related:["iceberg-table", "iceberg-maint", "parquet-designer", "preset-apache-iceberg-lakehouse", "skill-delta-lake-and-medallion-architecture"]
};

TOOL_DOCS["skill-delta-lake-and-medallion-architecture"]={
 lead:"Bronze, silver, gold with promotion rules that mean something: raw fidelity in bronze, conformed and deduped silver, consumer-shaped gold, each layer earning its storage.",
 steps:["Land bronze exactly as received with ingestion metadata, append-only, so any downstream bug can be replayed from source truth.", "Promote to silver with typing, deduplication on business keys, and conformed dimensions; rejected rows go to quarantine with reasons, not the bin.", "Build gold at declared grains for named consumers, with aggregates and metrics defined once and tested against silver totals.", "Enforce promotion checks between layers: row-count and checksum reconciliation, schema validation, freshness gates before gold refreshes.", "Set retention per layer: bronze long for replay, silver versioned, gold snapshots aligned to reporting calendars."],
 tips:["Medallion is a quality gradient, not a folder naming scheme; a silver table nobody validated is bronze with better marketing.", "Keep gold thin and purposeful. Every gold table should name its consumer; orphaned gold is tomorrow's confusion."],
 traps:["Business logic smeared across all three layers, so a metric definition lives in bronze parsing and gold aggregation simultaneously", "Silver tables that are just bronze with renamed columns, carrying duplicates into every gold aggregate", "Gold built directly from bronze for speed, bypassing dedupe and conformance until numbers diverge publicly"],
 cheat:[
  {t:"Medallion layer contract",c:["Layer", "Guarantee", "Typical reader"],r:[["Bronze", "Faithful raw copy, replayable", "Pipeline jobs only"], ["Silver", "Typed, deduped, conformed", "Modellers, ML features"], ["Gold", "Grain-declared, metric-tested", "Analysts, dashboards, APIs"]]}
 ],
 faq:[["Do small teams need all three layers?", "Bronze plus one curated layer often suffices until consumer count grows; add layers when quality gradients need enforcing, not by ritual."], ["Where do dimensions live?", "Conformed dimensions typically sit in silver, shared by gold facts, so customer and product mean one thing everywhere."]],
 related:["skill-lakehouse-table-format-engineering", "preset-databricks-lakehouse-engineering", "skill-data-lake-and-zone-architecture", "dbt-model"]
};

TOOL_DOCS["skill-apache-hudi-lakehouse"]={
 lead:"Hudi patterns for upsert-heavy lakehouse tables: copy-on-write versus merge-on-read, incremental queries for downstream pipelines, and table services that keep read performance honest.",
 steps:["Choose table type by read pattern: copy-on-write for scan-heavy analytics, merge-on-read where write latency and frequent upserts dominate.", "Define record keys and precombine fields carefully; upsert correctness depends on them more than on any tuning knob.", "Use incremental queries to feed downstream tables only changed records, with commit timeline checkpoints stored per consumer.", "Schedule table services: compaction for merge-on-read, clustering for query locality, cleaning for old file versions.", "Monitor commit timeline health and pending compactions; a backlog silently converts merge-on-read reads into archaeology."],
 tips:["Hudi shines where CDC upserts land directly into lake tables; if your workload is append-only, simpler formats may serve.", "Test reader compatibility early: every engine consuming the table must understand its table type and timeline."],
 traps:["Precombine field that is not monotonic, letting stale updates overwrite fresher records during upsert", "Merge-on-read with no compaction schedule, so read amplification grows until queries time out", "Record keys that are not unique in practice, collapsing distinct entities into one row"],
 cheat:[
  {t:"Hudi table type choice",c:["Type", "Write cost", "Read cost", "Suits"],r:[["Copy-on-write", "Higher, rewrites files", "Low, clean Parquet", "Analytics scans"], ["Merge-on-read", "Low, log files", "Higher until compaction", "Frequent upserts, CDC"]]}
 ],
 faq:[["Hudi or Iceberg for CDC landing?", "Hudi was built for upsert streams; Iceberg offers broader engine neutrality. Weigh reader ecosystem against write pattern."], ["What do table services cost?", "Compaction and clustering consume compute to save scan cost later; budget them as part of the table's running cost."]],
 related:["skill-lakehouse-table-format-engineering", "skill-cdc-and-incremental-loading", "parquet-viewer", "preset-apache-iceberg-lakehouse"]
};

TOOL_DOCS["skill-duckdb-local-analytics-and-dev"]={
 lead:"DuckDB as the fast local proof path: query Parquet and CSV in place, prototype transforms in seconds, and validate logic before paying warehouse compute or waiting on cluster queues.",
 steps:["Point DuckDB at landed files directly with glob patterns, checking row counts, null rates, and distributions before any pipeline code exists.", "Prototype the transform as SQL locally against a sample, iterating in seconds while the warehouse version would take minutes per attempt.", "Use it for test fixtures: generate expected outputs from small inputs, then assert pipeline results match in CI.", "Profile partner files on arrival shape: encoding surprises, delimiter drift, and type inference problems surface instantly.", "Promote proven SQL to the warehouse dialect deliberately, noting function differences rather than assuming portability."],
 tips:["A laptop DuckDB check often settles whether data or code is wrong before a ticket escalates to platform teams.", "Keep local samples representative, including ugly edge rows; clean samples prove clean-data behaviour only."],
 traps:["Treating local success as production proof while ignoring warehouse concurrency, permissions, and volume behaviour", "Copying production personal data to laptops for convenience, creating an ungoverned shadow dataset", "Dialect drift: functions that work locally silently differing in the target warehouse"],
 cheat:[
  {t:"DuckDB local uses",c:["Use", "Replaces"],r:[["File profiling", "Loading to warehouse to peek"], ["Transform prototyping", "Slow warehouse iteration loops"], ["Fixture generation", "Hand-built expected outputs"], ["Ad hoc reconciliation", "Spreadsheet wrangling of extracts"]]}
 ],
 faq:[["DuckDB or SQLite for local analytics?", "DuckDB for columnar analytical queries over files; SQLite for embedded transactional storage in applications. Different tools, different jobs."], ["Can DuckDB run in production pipelines?", "For small to medium transforms on one node, yes, with the same idempotency and testing discipline as any engine."]],
 related:["csv-profile", "parquet-viewer", "skill-spark-and-distributed-processing", "sql-playground"]
};

TOOL_DOCS["skill-feature-store-and-ml-data-pipelines"]={
 lead:"Feature pipelines with online and offline parity and point-in-time correctness, so models train on what serving will actually see and leakage stops inflating offline metrics.",
 steps:["Define features once with entity, timestamp, and transformation logic shared between training extraction and online serving paths.", "Build point-in-time joins for training sets: feature values as of the label timestamp, never from the future, verified with leakage tests.", "Materialise online features to a low-latency store with freshness SLAs per feature group and staleness alerts model owners see.", "Version feature definitions and log served values, so a prediction can be explained and a training set reproduced months later.", "Monitor feature drift and null rates in both stores; skew between offline and online values is a serving bug until proven otherwise."],
 tips:["Start with a feature registry and shared transforms before buying a platform; most early pain is definition drift, not infrastructure.", "Backfill features with the same code path as daily materialisation, or training data will encode a different reality than serving."],
 traps:["Training on end-of-day aggregates while serving sees intraday values, guaranteeing offline-online skew", "Label leakage through features computed after the event, producing models that ace validation and fail in production", "Online store updated by a separate hand-written job that drifts from the offline definition one fix at a time"],
 cheat:[
  {t:"Feature pipeline checks",c:["Check", "Catches"],r:[["Point-in-time join test", "Future leakage into training"], ["Offline-online parity diff", "Serving skew"], ["Freshness per feature group", "Stale online values"], ["Null-rate drift", "Upstream breakage"]]}
 ],
 faq:[["When is a feature store worth it?", "When multiple models share features or serving latency demands precomputation. One model with batch scoring may need only disciplined pipelines."], ["How are late-arriving feature values handled?", "Timestamped by event time with correction handling defined per feature; training extraction must respect the same rule."]],
 related:["skill-data-quality-and-contract-testing", "skill-streaming-and-messaging-systems", "skill-reverse-etl-and-operational-data-serving", "skill-data-observability-and-sla-management"]
};

TOOL_DOCS["skill-reverse-etl-and-operational-data-serving"]={
 lead:"Pushing warehouse truth back into operational systems, CRMs, ad platforms, and support tools, with sync semantics, rate limits, and failure handling that respect the receiving system.",
 steps:["Define the sync contract per destination: keys, fields, update versus upsert behaviour, and what happens to records that disappear from the source query.", "Sync incrementally on change detection, sending only deltas, and respect destination rate limits with batching and backoff.", "Validate before sending: required fields, format rules, and consent or suppression lists applied in the warehouse where they are auditable.", "Log every sync run with records sent, accepted, and rejected, keeping rejected payloads for correction and replay.", "Reconcile periodically with a full comparison, because incremental syncs drift and destinations get edited by hand."],
 tips:["Treat the destination as a consumer with an SLA: a broken sync to the CRM is an outage for sales, not a data team footnote.", "Dry-run mode that diffs intended changes without sending is worth building before the first production sync."],
 traps:["Full-table syncs every hour hammering a rate-limited API and overwriting manual edits in the destination", "No deletion or suppression handling, so opted-out customers keep receiving campaigns from stale segments", "Sync logic hidden in a vendor tool with no version control, unreviewable and unrecoverable"],
 cheat:[
  {t:"Reverse ETL decisions",c:["Decision", "Options"],r:[["Sync mode", "Incremental delta or full refresh"], ["Deletion behaviour", "Delete, flag inactive, ignore"], ["Conflict rule", "Warehouse wins or destination wins"], ["Failure handling", "Retry queue, dead letter, alert"]]}
 ],
 faq:[["Build or buy reverse ETL?", "Buy for many standard destinations; build when destinations are internal systems with custom APIs and strict audit needs."], ["How fresh must operational serving be?", "As fresh as the decision it feeds: ad suppression may need minutes, weekly territory assignments do not."]],
 related:["skill-operational-datastore-selection-relational-and-nosql", "skill-feature-store-and-ml-data-pipelines", "api-pipeline", "skill-data-sharing-and-publishing-contracts"]
};

TOOL_DOCS["skill-notebook-to-production-hardening"]={
 lead:"Taking a notebook that works on your laptop to a scheduled, tested, observable pipeline: refactor cells into functions, parameterise dates and paths, and remove the hidden state notebooks encourage.",
 steps:["Extract transformation logic into importable modules with functions taking explicit inputs; the notebook becomes a thin driver or disappears entirely.", "Parameterise everything environmental: dates, buckets, table names, credentials via the platform secret store, never pasted in cells.", "Add tests on the extracted functions with small fixtures covering the edge cases the notebook author handled by eyeballing output.", "Make execution order deterministic: a fresh top-to-bottom run must succeed, with no reliance on variables from deleted cells.", "Schedule it through the orchestrator with retries, alerting, and row-count logging, then delete the cron job on someone's laptop."],
 tips:["Keep an exploratory notebook beside the production code, importing the same functions, so analysis and pipeline never diverge.", "Pin the environment the notebook grew up in before refactoring; half of hardening is discovering which library versions matter."],
 traps:["Scheduling the raw notebook with papermill-style execution and calling it production, hidden state and all", "Credentials and personal paths baked into cells, breaking on the first run under a service account", "No tests because it worked interactively, until a source change silently shifts a column"],
 cheat:[
  {t:"Hardening checklist",c:["Notebook habit", "Production replacement"],r:[["Run cells out of order", "Deterministic entry point"], ["Hardcoded dates", "Scheduler-supplied parameters"], ["Print debugging", "Structured logging, metrics"], ["Manual rerun on failure", "Retries with idempotent writes"], ["Local file paths", "Governed storage locations"]]}
 ],
 faq:[["Should notebooks be banned?", "No, they are excellent for exploration. The line is scheduled production work, which needs code review, tests, and observability."], ["What about scheduled notebooks in warehouse platforms?", "Acceptable when parameterised, version-controlled, and alerted like any job; the format matters less than the discipline."]],
 related:["skill-python-data-engineering-and-pipeline-packaging", "skill-data-platform-ci-cd-and-release-management", "skill-airflow-and-workflow-orchestration", "python-format"]
};

TOOL_DOCS["skill-lineage-pii-and-governance"]={
 lead:"Knowing where data flows and what it carries: column-level lineage, PII classification at ingestion, and governance defaults that make audits a query instead of a fire drill.",
 steps:["Capture lineage automatically from pipeline runs and query logs where possible; hand-maintained diagrams rot within a quarter.", "Classify columns at landing with pattern and dictionary checks for emails, phone numbers, identifiers, and free text that hides all three.", "Propagate sensitivity tags downstream through lineage so a masked source column cannot reappear unmasked in a mart.", "Attach ownership and purpose to datasets: who owns it, what business purpose justifies the personal data, when that purpose expires.", "Review lineage before changes: a source column rename shows every affected report before the deploy, not after complaints."],
 tips:["Column-level lineage pays for itself the first time a regulator or a deletion request asks exactly where an email address went.", "Classify free-text fields as guilty until proven innocent; support notes and comments fields collect personal data relentlessly."],
 traps:["Lineage diagrams drawn for an audit and never updated, confidently wrong within months", "PII checks only on obviously named columns while identifiers hide in JSON blobs and comment fields", "Governance as a review board with no automation, so teams route around it to ship"],
 cheat:[
  {t:"Governance signals per dataset",c:["Signal", "Source"],r:[["Lineage edges", "Pipeline runs, query parsing"], ["Sensitivity tags", "Classifiers plus owner review"], ["Owner and purpose", "Catalog registration"], ["Retention clock", "Policy engine on tags"]]}
 ],
 faq:[["Table-level or column-level lineage?", "Table-level for impact basics; column-level where PII, finance, or regulatory reporting demands precision. Cost follows granularity."], ["Who classifies data?", "Automation proposes, dataset owners confirm. Pure automation misses context; pure manual does not scale."]],
 related:["pii-classifier", "sql-lineage", "skill-data-catalog-and-discovery", "skill-privacy-retention-and-right-to-delete"]
};

TOOL_DOCS["skill-data-security-compliance-and-regulated-data"]={
 lead:"Controls for regulated data, PII, PCI, and HIPAA scopes: encryption, access boundaries, audit evidence, and publish gates that stop non-compliant datasets reaching consumers.",
 steps:["Scope the regulated estate precisely: which systems hold card data, health data, or personal data, and which merely touch tokens or aggregates.", "Apply least-privilege access with role-based grants reviewed on a cadence, and break-glass procedures that log every use.", "Encrypt in transit and at rest with managed keys, and tokenise or vault the most sensitive fields so analytics rarely sees raw values.", "Gate publishing on compliance checks: classification present, retention set, access list approved, evidence attached to the dataset record.", "Produce audit evidence continuously: access logs, grant changes, and deletion records retained to the standard your regulator expects."],
 tips:["Shrinking scope beats hardening everything: tokenising card numbers at capture removes whole systems from PCI scope.", "Test restore and access-revocation procedures; controls that exist only in policy documents fail audits and incidents alike."],
 traps:["Production data copied to analytics with full card or health fields because masking was scheduled for later", "Shared service accounts with broad grants, making access logs useless for attribution", "Compliance evidence assembled by hand each audit from screenshots, instead of generated from system logs"],
 cheat:[
  {t:"Regulated data controls",c:["Control", "Evidence it produces"],r:[["Role-based access", "Grant history, review sign-offs"], ["Tokenisation", "Scope reduction record"], ["Publish gate", "Checklist per dataset release"], ["Access logging", "Who read what, when"], ["Deletion workflow", "Erasure certificates per request"]]}
 ],
 faq:[["How do analytics teams work with regulated data safely?", "Through masked or tokenised views with purpose-bound access, so most analysis never touches raw regulated fields."], ["What fails audits most often?", "Stale access grants, undocumented data flows, and evidence gaps, rather than exotic technical flaws."]],
 related:["pii-scan-mask", "snowflake-rbac", "skill-regional-data-compliance-and-sovereignty", "skill-lower-environment-data-masking-and-obfuscation"]
};

TOOL_DOCS["skill-regional-data-compliance-and-sovereignty"]={
 lead:"Regional overlays for GDPR, Indian DPDP, Saudi PDPL, and US state laws: residency constraints, lawful basis, transfer mechanisms, and the architecture choices they force.",
 steps:["Map where personal data of each region's residents is stored and processed, including backups, logs, and support access paths.", "Record lawful basis and purpose per processing activity; consent, contract, and legitimate interest are not interchangeable labels.", "Design residency into architecture: regional storage and processing where required, with cross-border transfers only under a documented mechanism.", "Build rights handling per region: access, correction, erasure, and portability with timelines each law specifies.", "Track regulatory change as an operational input; new rules arrive with deadlines that belong in the platform roadmap."],
 tips:["Data minimisation is the cheapest compliance control: fields never collected never need residency, retention, or erasure handling.", "Support and admin access counts as processing; an engineer in another country viewing records can be a transfer."],
 traps:["Assuming one global privacy policy satisfies every jurisdiction while residency rules differ sharply", "Backups and replicas quietly crossing borders that primary storage carefully respects", "Consent captured without purpose granularity, unusable as lawful basis when challenged"],
 cheat:[
  {t:"Regional overlay questions",c:["Question", "Why it matters"],r:[["Where must data reside?", "Architecture and cloud region choice"], ["What lawful basis applies?", "Whether processing may happen at all"], ["Which rights and timelines?", "Workflow and staffing design"], ["What transfer mechanism?", "Cross-border analytics legality"]]}
 ],
 faq:[["Can one platform serve all regions?", "Yes with regional cells and shared governance; a single global store usually collides with residency duties somewhere."], ["Who owns regional compliance?", "Legal interprets, platform implements, dataset owners attest. Any single owner alone leaves gaps."]],
 related:["privacy-policy-gen", "skill-privacy-retention-and-right-to-delete", "preset-multi-cloud-hybrid-data-engineering", "skill-data-security-compliance-and-regulated-data"]
};

TOOL_DOCS["skill-esg-and-sustainability-regulatory-reporting"]={
 lead:"ESG reporting under CSRD, ESRS, and BRSR: scope determination, emissions and social metric methodology, evidence trails, and assurance readiness built into data pipelines rather than spreadsheets.",
 steps:["Determine reporting scope and material topics first; double materiality assessment decides which disclosures actually apply.", "Define methodology per metric: emission factors, boundaries, estimation hierarchy where measured data is missing, and restatement policy.", "Ingest activity data with the same contract discipline as financial data: owners, freshness, validation, and lineage to source documents.", "Keep an evidence pack per disclosed figure linking value, method version, source records, and reviewer sign-off for assurance.", "Version methodologies and restate comparatives transparently when factors or boundaries change between reporting years."],
 tips:["Assurance providers test controls, not just numbers; pipeline checks and approvals are part of the deliverable.", "Start data collection a year before the first assured report; the first cycle always exposes missing meters and owners."],
 traps:["Spreadsheet-based ESG figures with no lineage, indefensible under limited assurance", "Emission factors copied from a website with no version or source, changing silently between years", "Scope boundaries drawn around convenient entities rather than the reporting standard's definition"],
 cheat:[
  {t:"ESG data pipeline pieces",c:["Piece", "Example"],r:[["Activity data", "kWh, fuel litres, travel km by entity"], ["Factor library", "Versioned emission factors with sources"], ["Calculation", "Documented method per disclosure"], ["Evidence pack", "Source docs, checks, sign-offs"], ["Restatement log", "Method changes and impact"]]}
 ],
 faq:[["How does ESG data differ from financial data?", "More estimation, more external factors, and evolving standards; the control discipline should be identical."], ["What does assurance readiness mean practically?", "Every published figure traceable to sources, methods versioned, and controls evidenced without heroics at year end."]],
 related:["skill-data-reconciliation-and-financial-controls", "skill-data-quality-and-contract-testing", "skill-regional-data-compliance-and-sovereignty", "data-contract"]
};

TOOL_DOCS["skill-lower-environment-data-masking-and-obfuscation"]={
 lead:"Masking production data for dev and test without destroying its usefulness: consistent pseudonymisation, format-preserving fakes, refresh boundaries, and controls proving raw values never leak down.",
 steps:["Classify fields by sensitivity and masking method: direct identifiers replaced, quasi-identifiers generalised, free text scrubbed or dropped.", "Mask consistently across tables so joins still work: the same customer maps to the same pseudonym everywhere in the lower environment.", "Preserve format and statistical shape where tests depend on it: valid-looking emails, realistic amounts, date ranges that keep partitions meaningful.", "Refresh on a governed schedule with masking applied during the copy, never landing raw production data in lower environments even briefly.", "Verify with scans after each refresh, hunting for unmasked patterns in new columns the masking rules did not know about."],
 tips:["Deterministic pseudonyms from a keyed hash keep referential integrity; keep the key out of lower environments entirely.", "Synthetic data beats masked data where volumes are small and patterns simple; masking earns its keep at realistic scale."],
 traps:["Masking names but leaving emails, phone numbers, or rare diagnosis codes that re-identify people in combination", "Refresh scripts that copy first and mask later, leaving a window where raw data sits in a weakly controlled environment", "Masked data so distorted that performance tests and edge cases no longer resemble production"],
 cheat:[
  {t:"Masking methods by field type",c:["Field", "Method"],r:[["Name, email, phone", "Consistent fake values"], ["Account or card number", "Format-preserving token"], ["Dates of birth", "Shift by consistent offset"], ["Free text notes", "Scrub patterns or drop column"], ["Rare categories", "Generalise to broader bucket"]]}
 ],
 faq:[["Masked production data or synthetic?", "Masked where realism and volume matter, synthetic where generation is easy and privacy risk must be near zero. Many teams use both."], ["Who approves lower-environment refreshes?", "Data owners with security review of masking rules; developers alone should not approve their own access to production-shaped data."]],
 related:["data-mask", "pii-scan-mask", "skill-test-data-preparation-and-synthetic-data", "skill-data-security-compliance-and-regulated-data"]
};

TOOL_DOCS["skill-schema-evolution-and-contract-migrations"]={
 lead:"Changing schemas without breaking consumers: additive-first evolution, deprecation windows, dual-write migrations, and contract versioning that treats every column as a public API.",
 steps:["Classify the change: additive columns are safe, renames and type changes are breaking, semantic redefinitions are breaking even when types match.", "Announce with a deprecation window proportional to consumer count, naming the replacement and the removal date in the catalog and changelog.", "Dual-write or dual-publish during transition so consumers migrate on their schedule while both shapes stay correct.", "Detect actual usage from query logs before removal; the consumer who never replied to the announcement is visible there.", "Remove in a major contract version with rollback notes, and keep the old shape restorable for one cycle."],
 tips:["Expand, migrate, contract is the reliable sequence for tables just as for APIs; skipping the middle step is where breakage lives.", "A column's meaning changing, like revenue becoming net of refunds, needs the same ceremony as a rename."],
 traps:["Renaming a column in place on Friday, breaking every dashboard and downstream pipeline by Monday", "Type widening assumed safe while a consumer's strict parser rejects the new precision", "Deprecation announced in a chat channel, with removal proceeding while silent consumers still read the field"],
 cheat:[
  {t:"Schema change safety",c:["Change", "Safety", "Ceremony"],r:[["Add nullable column", "Safe", "Changelog note"], ["Widen numeric type", "Mostly safe", "Consumer parser check"], ["Rename column", "Breaking", "Dual-publish, deprecation window"], ["Change meaning", "Breaking", "New column, new contract version"], ["Drop column", "Breaking", "Usage proof, major version"]]}
 ],
 faq:[["How long should deprecation windows be?", "Long enough for the slowest legitimate consumer release cycle, measured from usage data rather than guessed."], ["What about internal staging schemas?", "Lighter ceremony, but anything another team reads is a contract whether you called it one or not."]],
 related:["schema-diff", "skill-data-contract-testing-with-schema-registry", "skill-avro-protobuf-json-schema-registry", "data-contract"]
};

TOOL_DOCS["skill-privacy-retention-and-right-to-delete"]={
 lead:"Retention schedules and erasure workflows that actually propagate: deletion across warehouse, lake, backups, and downstream copies, with evidence each request was honoured.",
 steps:["Set retention per dataset from legal duty and business need, then automate expiry; data kept forever by default is liability by default.", "Build erasure as a pipeline: identity resolution to find every copy, deletion or crypto-shredding per store, and propagation to downstream consumers.", "Handle backups honestly with tombstone lists applied on restore, so a recovered database does not resurrect deleted people.", "Respect legal holds and financial record duties that override erasure, recording the exception per request with its basis.", "Log each request's scope, systems touched, and completion evidence within the response timeline the applicable law sets."],
 tips:["Crypto-shredding per-subject keys makes erasure in immutable lakes feasible; design for it before the first request arrives.", "Test erasure on a synthetic person end to end quarterly; untested deletion paths fail during real requests."],
 traps:["Deleting from the warehouse while the lake, feature store, and CRM sync keep serving the same person", "Retention policies documented but never automated, so expiry depends on someone remembering", "Erasure that breaks financial records the law requires keeping, creating a second compliance problem"],
 cheat:[
  {t:"Erasure propagation map",c:["Store", "Deletion method"],r:[["Warehouse tables", "Delete rows, verify counts"], ["Lake files", "Rewrite partitions or crypto-shred"], ["Backups", "Tombstone applied on restore"], ["Downstream consumers", "Deletion event or sync removal"], ["Logs and analytics", "Pseudonymise or expire"]]}
 ],
 faq:[["How fast must erasure complete?", "Within the statutory window for the region, with internal targets much shorter to leave room for exceptions."], ["What about aggregated data?", "Truly anonymised aggregates usually fall outside erasure; small-group aggregates that can re-identify do not."]],
 related:["skill-lineage-pii-and-governance", "skill-regional-data-compliance-and-sovereignty", "data-mask", "skill-master-data-and-entity-resolution"]
};

TOOL_DOCS["skill-data-catalog-and-discovery"]={
 lead:"Making datasets findable, owned, and understood: catalog registration as part of publishing, search that answers business questions, and usage signals that retire dead tables.",
 steps:["Register datasets at publish time from pipeline metadata: schema, owner, SLA, sensitivity, lineage, and sample queries, not by manual form filling.", "Write descriptions for searchers: business terms, grain, freshness, and the questions the dataset answers, in language analysts actually type.", "Surface trust signals beside results: last successful refresh, quality check status, consumer count, and deprecation warnings.", "Track usage from query logs to find duplicate and abandoned datasets, feeding a retirement process owners cannot ignore.", "Govern glossary terms centrally so revenue, active customer, and churn link to governed definitions, not local folklore."],
 tips:["A catalog nobody updates is worse than none, because it lies confidently; automate every field that can be automated.", "Seed discovery with the fifty datasets everyone asks about, perfectly documented, before cataloguing thousands shallowly."],
 traps:["Cataloguing everything with empty descriptions, producing a searchable list of mysteries", "Ownership fields pointing at teams that disbanded two reorganisations ago", "Discovery without access workflow, so finding data starts a week of ticket ping-pong"],
 cheat:[
  {t:"Catalog entry essentials",c:["Field", "Why searchers need it"],r:[["Business description", "Match to the question asked"], ["Grain and keys", "Join safety judgement"], ["Freshness and SLA", "Trust for today's decision"], ["Owner and contact", "Who to ask, who to page"], ["Sensitivity and access", "How to request legitimately"]]}
 ],
 faq:[["Catalog or wiki documentation?", "Catalog for structured, automatable metadata with lineage and usage; wiki for narrative. Linking the two beats choosing."], ["How do we get owners to maintain entries?", "Make registration part of the publish pipeline and show owners usage and quality signals they care about."]],
 related:["skill-openmetadata-datahub-and-openlineage", "skill-glue-data-catalog-and-lake-formation-governance", "skill-data-mesh-and-domain-oriented-design", "sql-lineage"]
};

TOOL_DOCS["skill-glue-data-catalog-and-lake-formation-governance"]={
 lead:"AWS governance with Glue Data Catalog and Lake Formation: table registration, fine-grained permissions, column-level security, and grants that survive team churn.",
 steps:["Register lake tables in the Glue catalog with schema and partition metadata kept current by crawlers or explicit DDL in code.", "Grant through Lake Formation permission model rather than bucket policies alone, using column and row filters for sensitive datasets.", "Separate catalog administration from data access roles, so the people who register tables cannot silently grant themselves everything.", "Tag resources for attribute-based access where team count makes per-table grants unmanageable, and audit tag changes like grants.", "Review permissions from Lake Formation audit logs on a cadence, revoking stale access before auditors find it."],
 tips:["Crawlers are convenient and occasionally wrong; critical tables deserve explicit schema definitions in version control.", "Test access with the actual analyst role, not an admin, before announcing a dataset as available."],
 traps:["Bucket policies granting broad S3 access that bypasses Lake Formation fine-grained controls entirely", "Crawler schema drift silently changing column types and breaking Athena queries downstream", "Granting to individuals instead of roles, leaving orphaned permissions after every reorganisation"],
 cheat:[
  {t:"Lake Formation controls",c:["Control", "Granularity"],r:[["Table grants", "Database and table level"], ["Column filters", "Exclude sensitive columns"], ["Row filters", "Predicate-based visibility"], ["Tag-based access", "Attribute-driven at scale"], ["Cross-account shares", "Governed external access"]]}
 ],
 faq:[["Glue catalog or an external catalog tool?", "Glue as the AWS-native registry, optionally synced to a broader catalog for discovery across platforms."], ["How do Athena and EMR share governance?", "Both honour Lake Formation permissions when configured, giving one grant model across query engines."]],
 related:["preset-aws-data-engineering", "skill-data-catalog-and-discovery", "skill-unity-catalog-and-lakehouse-governance", "terraform-gen"]
};

TOOL_DOCS["skill-unity-catalog-and-lakehouse-governance"]={
 lead:"Databricks Unity Catalog governance: three-level namespaces, ownership and grants, lineage across notebooks and jobs, and external locations that keep storage access auditable.",
 steps:["Organise catalogs and schemas by environment and domain, with naming that tells consumers whether a table is production or sandbox.", "Assign ownership to groups, not individuals, and grant privileges through group membership reviewed with HR joiner-leaver flows.", "Register external locations and storage credentials centrally so no workspace holds raw cloud keys in cluster configs.", "Use column masks and row filters for sensitive tables, testing them with the exact roles analysts use.", "Read lineage and audit logs to answer who accessed what and which jobs feed a table before changing it."],
 tips:["Delta sharing extends governed access to external consumers without copying data; evaluate it before building extract pipelines.", "Migrate legacy workspace-local tables deliberately; a half-migrated estate has two governance truths."],
 traps:["Grants on the metastore level broader than intended, quietly exposing every catalog beneath", "Personal access tokens with wide privileges embedded in scheduled jobs", "External locations pointing at whole buckets where a prefix would do, widening blast radius"],
 cheat:[
  {t:"Unity Catalog hierarchy",c:["Level", "Purpose"],r:[["Metastore", "Regional governance boundary"], ["Catalog", "Environment or domain container"], ["Schema", "Dataset grouping, grant point"], ["Table or view", "Consumer-facing asset"], ["External location", "Governed storage path"]]}
 ],
 faq:[["Unity Catalog or workspace-local governance?", "Unity Catalog for any estate beyond one team; workspace-local tables fragment lineage and access control."], ["How are non-Databricks consumers served?", "Through open table formats, sharing protocols, or governed extracts, decided per consumer need."]],
 related:["preset-databricks-lakehouse-engineering", "skill-glue-data-catalog-and-lake-formation-governance", "skill-delta-lake-and-medallion-architecture", "skill-lineage-pii-and-governance"]
};

TOOL_DOCS["skill-microsoft-purview-and-azure-data-governance"]={
 lead:"Azure governance with Microsoft Purview: scanning estates into a data map, classification of sensitive content, lineage from Azure services, and policies that follow data across subscriptions.",
 steps:["Register sources across subscriptions and resource groups, scanning on schedules matched to how fast each estate changes.", "Tune classification rules for your identifiers: employee ids, account numbers, and regional personal data patterns beyond the built-ins.", "Connect lineage from Data Factory, Synapse, and Databricks pipelines so impact analysis crosses service boundaries.", "Assign data owners and stewards in the catalog with review workflows for classification overrides and access requests.", "Use sensitivity labels and policies to drive protection in downstream tools, not just to decorate the catalog."],
 tips:["Scan a representative slice first and fix classification noise before rolling across the whole tenant; false positives destroy trust fast.", "Purview value compounds when access requests route through it; a read-only map changes nobody's behaviour."],
 traps:["Scanning everything with default rules and drowning stewards in low-confidence classifications", "Lineage gaps where custom code moves data invisibly, giving false confidence in impact analysis", "Catalog ownership assigned to a central team with no domain stewards to confirm meaning"],
 cheat:[
  {t:"Purview building blocks",c:["Piece", "Role"],r:[["Data map", "Scanned estate inventory"], ["Classification", "Sensitive content detection"], ["Lineage", "Flow across Azure services"], ["Glossary", "Business term definitions"], ["Access policies", "Governed data use"]]}
 ],
 faq:[["Purview or a third-party catalog on Azure?", "Purview where Azure depth and Microsoft 365 labels matter; third-party where multi-cloud discovery dominates."], ["How current is scanned metadata?", "As current as scan schedules; event-driven updates cover some sources, so set expectations per estate."]],
 related:["preset-azure-data-engineering", "skill-data-catalog-and-discovery", "skill-dataplex-and-bigquery-governance", "pii-classifier"]
};

TOOL_DOCS["skill-dataplex-and-bigquery-governance"]={
 lead:"GCP governance with Dataplex and BigQuery: lakes and zones organising assets, data quality tasks, policy tags for column security, and access control that scales across projects.",
 steps:["Organise Dataplex lakes and zones around domains and environments, attaching BigQuery datasets and storage buckets as governed assets.", "Apply policy tags to sensitive columns and grant fine-grained reader access by tag, so classification drives enforcement.", "Run Dataplex data quality tasks on published tables with rules owners actually review, alerting on failure trends.", "Use BigQuery row access policies and authorised views to share subsets without copying datasets per audience.", "Audit access through cloud logs and dataset usage views, pruning grants that no query has exercised in months."],
 tips:["Policy tags only work if classification is maintained; automate tag suggestions and review them like code.", "Authorised views are the cleanest sharing primitive in BigQuery; reach for them before dataset copies."],
 traps:["Project-level editor roles handed out for convenience, bypassing every dataset-level control beneath", "Policy tags applied inconsistently, leaving the same email column protected in one table and open in its copy", "Quality tasks configured once and ignored, their failures becoming background noise"],
 cheat:[
  {t:"GCP governance pieces",c:["Piece", "Controls"],r:[["Dataplex zones", "Asset organisation and discovery"], ["Policy tags", "Column-level access"], ["Row access policies", "Subset visibility"], ["Authorised views", "Governed sharing"], ["Quality tasks", "Rule checks with alerting"]]}
 ],
 faq:[["Dataplex or BigQuery controls alone?", "BigQuery controls suffice for a single-project estate; Dataplex earns its place across many projects and storage assets."], ["How is lineage captured?", "Through Dataplex lineage from supported services and query logs, with gaps where custom code moves data."]],
 related:["preset-gcp-data-engineering", "skill-bigquery-and-dataform-platform-engineering", "skill-microsoft-purview-and-azure-data-governance", "skill-data-quality-platforms-and-rule-management"]
};

TOOL_DOCS["skill-openmetadata-datahub-and-openlineage"]={
 lead:"Open-source cataloguing and lineage with OpenMetadata, DataHub, and OpenLineage events: instrument pipelines once, emit lineage as data, and keep governance portable across platforms.",
 steps:["Emit OpenLineage events from orchestrators and transformation tools so lineage is a by-product of running, not a documentation chore.", "Ingest metadata from warehouses, lakes, and BI tools into the catalog on schedules, reconciling duplicates by canonical dataset names.", "Add ownership, glossary terms, and quality results as catalog entities linked to datasets, giving searchers trust context.", "Use column-level lineage where emitters support it, prioritising regulated and finance datasets first.", "Operate the catalog like a product: upgrades, backups, and adoption metrics, or it becomes another abandoned wiki with an API."],
 tips:["Standard lineage events future-proof the investment; switching catalog front-ends later keeps the history.", "Start with the pipelines feeding executive reporting, where impact analysis questions actually arrive."],
 traps:["Custom lineage formats per team, making cross-platform impact analysis impossible", "Catalog ingestion running but nobody owning glossary or ownership quality, so search results stay untrusted", "Dataset naming inconsistencies creating duplicate catalog entries for the same table"],
 cheat:[
  {t:"Open lineage stack",c:["Layer", "Choice examples"],r:[["Event standard", "OpenLineage run and job events"], ["Catalog", "OpenMetadata or DataHub"], ["Emitters", "Airflow, dbt, Spark integrations"], ["Quality signals", "Test results as catalog entities"]]}
 ],
 faq:[["Open-source catalog or cloud-native?", "Open-source for multi-platform estates and portability; cloud-native where one platform dominates and integration depth wins."], ["How much instrumentation effort is realistic?", "Mostly configuration with modern orchestrators; custom emitters only for in-house frameworks."]],
 related:["skill-data-catalog-and-discovery", "sql-lineage", "dbt-lineage", "skill-lineage-pii-and-governance"]
};

TOOL_DOCS["skill-avro-protobuf-json-schema-registry"]={
 lead:"Avro, Protobuf, and JSON Schema under a registry: compatibility modes, evolution rules per format, and the discipline that lets producers and consumers deploy independently.",
 steps:["Pick format by ecosystem: Avro for Kafka data pipelines, Protobuf where services and code generation dominate, JSON Schema where human readability matters.", "Set compatibility mode per subject deliberately: backward for consumer-first safety, full where both directions must hold.", "Evolve with additive changes and defaults; field removal and type changes go through new versions with migration windows.", "Generate code or validate payloads in CI against the registry, failing builds that would break registered compatibility.", "Govern subjects with ownership and naming conventions so topic schemas are findable and changes have reviewers."],
 tips:["Defaults are evolution tools: a new Avro field with a default lets old consumers keep reading new data.", "Reserved field numbers in Protobuf prevent reuse accidents that corrupt meaning silently."],
 traps:["Producers writing without registry checks during an incident, poisoning topics with incompatible payloads", "JSON without schema discipline drifting field by field until consumers parse defensively forever", "Compatibility mode set to none for convenience, converting every schema change into a coordination meeting"],
 cheat:[
  {t:"Format comparison",c:["Format", "Strength", "Watch"],r:[["Avro", "Schema evolution, Kafka native", "Tooling learning curve"], ["Protobuf", "Codegen, compact, services", "Field number discipline"], ["JSON Schema", "Readable, web friendly", "Verbose, weaker typing"]]}
 ],
 faq:[["Which compatibility mode should be default?", "Backward is a sane default: new consumers read old data, producers can add fields with defaults safely."], ["Do batch files need a registry?", "Where many producers write shared datasets, yes in spirit: versioned schemas with compatibility checks, whatever the tool."]],
 related:["avro-schema", "json-schema", "skill-data-contract-testing-with-schema-registry", "kafka-config"]
};

TOOL_DOCS["skill-data-contract-testing-with-schema-registry"]={
 lead:"Contract tests backed by a schema registry: proving producer and consumer compatibility in CI before publish, with breaking changes failing builds instead of breaking dashboards.",
 steps:["Register the contract schema as the source of truth, with field semantics, nullability, and examples documented beside types.", "Run producer CI against the registry in compatibility-check mode; an incompatible change fails the build with the rule it violated.", "Add consumer-driven tests for semantic expectations types cannot express: status value sets, currency codes, timestamp timezone conventions.", "Version contracts explicitly and publish a changelog consumers subscribe to, with deprecation windows for breaking majors.", "Monitor production payloads against the contract to catch the producer that bypassed CI during an emergency fix."],
 tips:["Test the examples in the contract; documentation examples that fail validation teach consumers to distrust the contract.", "Semantic tests catch the failures schema checks miss, like amounts switching from pounds to pence."],
 traps:["Schema registered but producers free to write unregistered payloads, making the registry decorative", "Compatibility checked only in one direction while consumers lag two versions behind", "Contract tests owned by neither side, rotting until they are deleted in frustration"],
 cheat:[
  {t:"Contract test layers",c:["Layer", "Catches"],r:[["Registry compatibility", "Structural breaking changes"], ["Semantic assertions", "Value sets, units, conventions"], ["Example validation", "Documentation drift"], ["Production monitoring", "CI bypasses and drift"]]}
 ],
 faq:[["Who owns contract tests?", "Producers own registry compliance; consumers contribute semantic expectations. Joint ownership with named reviewers works best."], ["How do contracts handle urgent fixes?", "Expedited review, never skipped checks; the emergency path is where incompatible payloads usually enter."]],
 related:["data-contract", "odcs-contract", "skill-schema-evolution-and-contract-migrations", "skill-data-quality-and-contract-testing"]
};

TOOL_DOCS["skill-great-expectations-deequ-and-cuallee"]={
 lead:"Expectation suites and constraint verification with Great Expectations, Deequ, and Cuallee: quality checks expressed as code, run where data lives, with results consumers can inspect.",
 steps:["Choose the framework by runtime: Great Expectations for Python and warehouse workflows, Deequ for Spark-native constraint verification, Cuallee for lightweight checks.", "Start suites from profiling, then curate: expectations should encode business rules and known failure modes, not every statistic profiling can emit.", "Run validation as a publish gate with severity levels; critical expectations block, warnings create tickets with owners.", "Store results as data with run history so quality trends, flaky checks, and recurring failures are visible over time.", "Review suites when schemas or business rules change; stale expectations either cry wolf or bless broken data."],
 tips:["A small suite of meaningful checks beats hundreds of generated ones nobody reads when they fail.", "Validate at landing and at publish; early checks localise faults, publish checks protect consumers."],
 traps:["Expectations tuned to always pass, converting the quality gate into ceremony", "Validation running after consumers already read the data, making it an autopsy rather than a gate", "Results buried in logs instead of surfaced where dataset consumers judge trust"],
 cheat:[
  {t:"Framework fit",c:["Tool", "Home ground"],r:[["Great Expectations", "Python, warehouses, rich docs"], ["Deequ", "Spark datasets, constraint metrics"], ["Cuallee", "Lightweight Spark and SQL checks"]]}
 ],
 faq:[["One framework or several?", "Standardise on one per platform area; rule definitions should outlive tool choices where possible."], ["Who writes expectations?", "Dataset owners with consumer input on the failures that would hurt decisions most."]],
 related:["skill-data-quality-platforms-and-rule-management", "soda-gen", "skill-data-quality-and-contract-testing", "dbt-tests"]
};

TOOL_DOCS["skill-data-reconciliation-and-financial-controls"]={
 lead:"Proving two datasets agree with evidence finance accepts: control totals, key-level diffs, break investigation workflows, and sign-off that survives audit and month-end pressure.",
 steps:["Define reconciliation scope per flow: source extract versus landed, landed versus modelled, modelled versus reported, each with its own tolerance.", "Compare control totals first, counts and sums by partition, then drill to key-level diffs only where totals break.", "Classify breaks by cause: timing, late arrivals, transformation defects, source restatements, each with an owner and resolution path.", "Run reconciliations on the close calendar with cut-off rules agreed with finance, so in-flight transactions are handled consistently.", "Retain evidence packs per period: totals, breaks, explanations, approvals, stored where auditors can retrieve them without engineering help."],
 tips:["Reconcile money with exactness and counts with explanation; tolerances should be designed, not discovered during close.", "Automate break ageing reports; a break that survives three closes is a control failure, not a timing difference."],
 traps:["Reconciling only row counts while amounts drift through rounding or currency conversion defects", "Breaks cleared by adjusting entries with no root cause, hiding a pipeline defect for quarters", "Reconciliation owned solely by engineering, with finance seeing results too late to challenge"],
 cheat:[
  {t:"Reconciliation layers",c:["Comparison", "Proves"],r:[["Source vs landed", "Extraction completeness"], ["Landed vs modelled", "Transformation fidelity"], ["Modelled vs reported", "Publication correctness"], ["Period vs period", "Unexplained movement"]]}
 ],
 faq:[["How granular should diffs be?", "Totals daily, key-level on breaks, full key comparison at period close for material flows."], ["What tolerance is acceptable?", "Zero for counts of financial records; tiny, explained rounding for converted amounts, agreed in writing."]],
 related:["skill-data-quality-and-contract-testing", "skill-esg-and-sustainability-regulatory-reporting", "csv-dedupe", "skill-data-migration-and-platform-cutover"]
};

TOOL_DOCS["skill-semantic-layer-and-metric-governance"]={
 lead:"One governed definition per metric everywhere it is used: semantic models over warehouse tables, metric ownership, and BI tools consuming definitions instead of reinventing them.",
 steps:["Inventory the metrics executives actually argue about and trace each to its competing definitions across dashboards.", "Model entities, dimensions, and measures in the semantic layer with joins defined once, tested against known totals.", "Assign metric owners empowered to settle definition disputes, with changes versioned and announced like schema changes.", "Connect BI and downstream tools to the semantic layer so new dashboards inherit definitions rather than copying SQL.", "Monitor metric usage and orphan definitions, retiring metrics nobody consumes and merging duplicates that creep back."],
 tips:["Start with ten contested metrics, not the whole warehouse; governed revenue alone justifies the programme.", "Definitions need plain-language descriptions beside formulas; a metric nobody can explain will be redefined locally."],
 traps:["Semantic layer built but dashboards still querying raw tables, leaving two sources of truth", "Metric definitions changed silently in the layer, shifting every report with no announcement", "Governance committee approving definitions nobody implements, while teams keep spreadsheet versions"],
 cheat:[
  {t:"Metric governance pieces",c:["Piece", "Example"],r:[["Definition", "Revenue: recognised, net of refunds"], ["Owner", "Finance analytics lead"], ["Grain and dimensions", "By day, region, product"], ["Change log", "Version, reason, effective date"], ["Consumers", "Dashboards and APIs registered"]]}
 ],
 faq:[["Semantic layer or dbt metrics alone?", "Depends where consumption happens; the goal is one definition serving every tool, not a particular product."], ["How are definition disputes settled?", "By the named metric owner with finance or business authority, recorded in the change log."]],
 related:["dbt-model", "skill-superset-and-metrics-serving", "skill-data-catalog-and-discovery", "ad-metrics"]
};

TOOL_DOCS["skill-data-sharing-and-publishing-contracts"]={
 lead:"Data leaving your boundary safely: sharing contracts covering purpose, fields, freshness, security, and exit terms, whether the mechanism is a share, an API, or a scheduled extract.",
 steps:["Define the sharing purpose and permitted use in writing before mechanism talks; purpose limits fields more effectively than technology does.", "Minimise fields to what the recipient needs, masking or aggregating the rest, and document each field's meaning and sensitivity.", "Agree freshness, availability, and change notification terms with the same seriousness as internal SLAs.", "Choose mechanism by governance need: live shares for revocable access, extracts where recipient systems demand files, APIs for operational lookup.", "Build revocation and exit into the design: access can be withdrawn, copies inventoried, deletion attested at contract end."],
 tips:["A sharing contract with a review date prevents yesterday's project feed becoming permanent unowned exposure.", "Log recipient access and volume; unusual extraction patterns are a security signal, not just usage."],
 traps:["Emailing extracts to partners with no contract, inventory, or expiry, multiplying uncontrolled copies", "Sharing raw tables when an aggregated view would serve, exporting personal data by default", "No change notification duty, so recipients build on fields that vanish in your next release"],
 cheat:[
  {t:"Sharing contract clauses",c:["Clause", "Covers"],r:[["Purpose and use", "Permitted processing only"], ["Fields and sensitivity", "Minimisation, masking"], ["Freshness and support", "SLA and contacts"], ["Security duties", "Storage, access, breach notice"], ["Exit", "Revocation, deletion attestation"]]}
 ],
 faq:[["Live share or extract?", "Live share where platform support and revocation matter; extracts where recipients cannot connect, with stricter contract terms."], ["Who approves external sharing?", "Dataset owner plus privacy and security review proportionate to sensitivity."]],
 related:["skill-data-specification", "data-contract", "skill-reverse-etl-and-operational-data-serving", "skill-privacy-retention-and-right-to-delete"]
};

TOOL_DOCS["skill-data-quality-and-contract-testing"]={
 lead:"The /validate core: quality checks and contract compliance as publish proof, covering completeness, uniqueness, validity, and timeliness before consumers see a new partition.",
 steps:["Derive checks from the contract: key uniqueness, not-null fields, accepted values, referential integrity, and freshness against the SLA clock.", "Run checks as a gate between staging and publish, with failures quarantining the partition and alerting the owner with the failing rule named.", "Add statistical checks for volume and distribution shifts, tuned with history so genuine business spikes do not page the team weekly.", "Record results per run and dataset, exposing a quality status consumers can see beside the data they are about to trust.", "Review check coverage after every incident; each escaped defect should become a new check or an explicit accepted risk."],
 tips:["Checks on money and keys deserve blocking severity; cosmetic issues belong in warnings with tickets.", "Test the checks themselves with deliberately bad fixtures, or a broken rule silently passes everything."],
 traps:["Quality checks running but never blocking publish, training everyone to ignore red results", "Thresholds copied from another dataset, either screaming daily or sleeping through real breakage", "Freshness checked on job success rather than data arrival, blessing empty partitions as on time"],
 cheat:[
  {t:"Quality dimensions",c:["Dimension", "Example check"],r:[["Completeness", "Expected partitions present"], ["Uniqueness", "Primary key has no duplicates"], ["Validity", "Status within accepted values"], ["Consistency", "Totals match source control"], ["Timeliness", "Landed before SLA deadline"]]}
 ],
 faq:[["How many checks per dataset?", "Enough to cover contract promises and known failure modes; beyond that, maintenance cost exceeds protection."], ["Who responds to failures?", "The dataset owner, with consumer notification when publish is delayed beyond SLA."]],
 related:["dbt-tests", "soda-gen", "skill-great-expectations-deequ-and-cuallee", "freshness-sla"]
};

TOOL_DOCS["skill-data-quality-platforms-and-rule-management"]={
 lead:"Running quality as a platform across GX, Soda, Deequ, and friends: rule ownership, severity policy, tool boundaries, and a rule catalogue that stops five teams checking the same thing five ways.",
 steps:["Map tools to platform areas deliberately: warehouse checks in one engine, Spark checks in another, with results unified in one store.", "Catalogue rules with owner, dataset, severity, and business rationale so duplicate and contradictory checks surface for merging.", "Set severity policy centrally: what blocks publish, what warns, what merely informs, applied consistently across teams.", "Provide rule templates for common patterns, uniqueness, freshness, reconciliation, so new datasets inherit checks by configuration.", "Report quality posture per domain: failing rules, ageing warnings, coverage gaps, reviewed with owners monthly."],
 tips:["Rules as version-controlled code beside pipelines outlive rules clicked into a UI nobody can diff.", "Measure rule precision: checks that fire falsely get tuned or deleted, or the whole platform loses credibility."],
 traps:["Every team adopting a different quality tool with results in separate silos nobody aggregates", "Thousands of auto-generated rules with no owners, failing in rotation and ignored as weather", "Severity inflation where everything blocks, so teams bypass the gate to ship anything"],
 cheat:[
  {t:"Rule management fields",c:["Field", "Purpose"],r:[["Owner", "Who fixes failures"], ["Severity", "Block, warn, or inform"], ["Rationale", "Business risk the rule guards"], ["Dataset and column", "Coverage mapping"], ["Last reviewed", "Staleness detection"]]}
 ],
 faq:[["One quality platform or best-of-breed?", "One results and governance layer matters more than one engine; engines can vary by runtime."], ["How are rules retired?", "When the risk disappears or a stronger check supersedes, with the catalogue recording why."]],
 related:["skill-great-expectations-deequ-and-cuallee", "soda-gen", "skill-data-observability-and-sla-management", "skill-data-quality-and-contract-testing"]
};

TOOL_DOCS["skill-data-resiliency-testing-and-failure-injection"]={
 lead:"Drills that prove pipelines recover: restart behaviour, outage simulation, replay from checkpoints, and backlog catch-up measured before a real incident grades you.",
 steps:["Catalogue failure modes per pipeline: source outage, schema break, worker loss, poison records, downstream unavailability, each with expected behaviour.", "Inject failures in staging on a schedule: kill tasks mid-run, delay sources, corrupt a test partition, and watch detection and recovery.", "Measure recovery time and data correctness after each drill, comparing outputs against a no-failure baseline run.", "Test backlog catch-up explicitly: after a six-hour outage, does the pipeline drain safely without overwhelming sources or sinks?", "Turn drill findings into fixes with owners and retest dates; a drill report nobody acts on is theatre."],
 tips:["Start drills where blast radius is understood; game days build confidence progressively, not by ambushing production.", "Checkpoint and replay paths need the most rehearsal because they run only when things are already broken."],
 traps:["Resilience claimed from architecture diagrams with no failure ever actually injected", "Recovery that restores processing but silently drops or duplicates the backlog window", "Drills only in staging with toy volumes, missing the throttling and quota behaviour of real scale"],
 cheat:[
  {t:"Drill scenarios",c:["Scenario", "Proves"],r:[["Kill worker mid-batch", "Restart and idempotent output"], ["Source delayed 6 hours", "Freshness alerting, catch-up rate"], ["Poison record injected", "Quarantine without pipeline halt"], ["Sink unavailable", "Backpressure and safe retry"], ["Schema break upstream", "Contract gate blocks publish"]]}
 ],
 faq:[["How often should drills run?", "Quarterly for critical pipelines, after major architecture changes, and before peak seasons."], ["Production or staging injection?", "Staging first, production only with mature observability, small blast radius, and explicit approval."]],
 related:["skill-data-platform-disaster-recovery-and-business-continuity", "skill-incident-triage-and-pipeline-recovery", "skill-safe-backfill-and-replay-orchestration", "backfill-planner"]
};

TOOL_DOCS["skill-data-platform-disaster-recovery-and-business-continuity"]={
 lead:"Recovery objectives for data platforms: RPO and RTO per dataset tier, failover choices across regions, backup verification, and drill readiness that distinguishes a plan from a hope.",
 steps:["Tier datasets by business criticality and set recovery objectives per tier; not every table deserves multi-region synchronous replication.", "Design backup and replication to meet those objectives, including catalogs, pipeline code, secrets, and scheduler state, not just data files.", "Document failover decision rights: who declares disaster, who approves failover, and how consumers are told where to read from.", "Restore into an isolated environment on a schedule and run reconciliation checks; untested backups are a hypothesis.", "Plan degraded operation: which reports run on stale data, which processes pause, and how catch-up proceeds after recovery."],
 tips:["Recovery time is dominated by decision and access problems, not data copy speed; rehearse the human path too.", "Immutable backups protect against ransomware and accidental deletion alike; keep them beyond production credentials' reach."],
 traps:["Backups of data without the catalog, code, and credentials needed to make it usable", "RTO promises made to the business that no restore drill has ever approached", "Failover that works technically while consumers keep reading the dead region's endpoints"],
 cheat:[
  {t:"Recovery tiers",c:["Tier", "Objective shape"],r:[["Critical", "Minutes to hours, near-zero data loss"], ["Important", "Same business day, bounded loss"], ["Rebuildable", "Re-derive from sources on demand"], ["Archive", "Restore on request, days acceptable"]]}
 ],
 faq:[["Multi-region active-active or backup-restore?", "Driven by tier objectives and cost; most datasets are served honestly by tested backup and restore."], ["What belongs in a DR drill?", "Restore, reconnect pipelines, reconcile totals, and communicate status, timed end to end."]],
 related:["skill-data-resiliency-testing-and-failure-injection", "skill-incident-triage-and-pipeline-recovery", "terraform-gen", "skill-data-platform-ci-cd-and-release-management"]
};

TOOL_DOCS["skill-test-data-preparation-and-synthetic-data"]={
 lead:"Safe test data with realistic shape: synthetic generation for edge cases, masked subsets for volume, and fixtures versioned beside the code they test.",
 steps:["Decide per use case: unit fixtures hand-built, integration data synthetic at volume, performance data masked or generated to production shape.", "Generate synthetic records preserving distributions and relationships that matter: key cardinality, null rates, skew, and temporal patterns.", "Seed edge cases deliberately: leap dates, maximum-length strings, zero and negative amounts, unicode names, duplicate keys.", "Version fixtures and generators with the code, so a failing test reproduces identically on every machine and in CI.", "Refresh masked subsets through the governed masking path, verifying no raw identifiers survive into test environments."],
 tips:["A small, vicious fixture set catches more defects than a huge realistic dump nobody understands.", "Generate data with the same schema contract as production, so schema drift breaks tests before it breaks pipelines."],
 traps:["Production extracts copied to developer laptops as test data, unmasked and uninventoried", "Synthetic data too clean to exercise dedupe, late arrival, or null handling paths", "Fixtures that change every run, making test failures irreproducible and ignored"],
 cheat:[
  {t:"Test data by purpose",c:["Purpose", "Approach"],r:[["Unit tests", "Hand-built edge-case rows"], ["Integration", "Synthetic with realistic relations"], ["Performance", "Production-shaped volume, masked"], ["Contract tests", "Examples from the contract itself"]]}
 ],
 faq:[["Synthetic or masked for integration tests?", "Synthetic where generation is feasible; masked where complex real relationships are hard to fake."], ["How is test data kept current?", "Generators updated with schema changes in the same pull request, enforced by contract tests."]],
 related:["skill-lower-environment-data-masking-and-obfuscation", "data-mask", "csv-profile", "skill-data-quality-and-contract-testing"]
};

TOOL_DOCS["skill-warehouse-performance-and-cost-optimization"]={
 lead:"Finding warehouse spend and proving savings without breaking SLAs: query-level attribution, idle capacity, clustering and caching decisions, and guardrails that keep costs from creeping back.",
 steps:["Attribute spend to workloads, teams, and queries from warehouse usage history before optimising anything; the top ten queries usually dominate.", "Fix the worst patterns first: full scans from missing partition filters, repeated identical queries that caching or materialisation should absorb.", "Right-size compute: separate workloads by concurrency and latency needs so dashboards do not queue behind month-end modelling.", "Apply clustering, partitioning, or sort keys where filter patterns justify, then measure scan reduction on real queries.", "Set budgets and alerts per team with showback reports, and re-measure after changes to prove savings in credits or slots, not anecdotes."],
 tips:["Idle and oversized warehouses burn more than bad SQL in many estates; auto-suspend settings are a finance control.", "Materialise the aggregate everyone queries hourly; compute spent once beats a thousand repeated scans."],
 traps:["Optimising query elegance while an always-on warehouse idles through nights and weekends", "Clustering everything, paying maintenance cost on tables whose queries never filter that way", "Cost cuts that silently breach freshness SLAs, trading visible savings for invisible trust loss"],
 cheat:[
  {t:"Cost levers",c:["Lever", "Saving shape"],r:[["Auto-suspend and sizing", "Idle spend removed"], ["Partition pruning", "Bytes scanned per query"], ["Result caching", "Repeated query cost"], ["Materialised aggregates", "Scan replaced by lookup"], ["Workload isolation", "Right-sized compute per need"]]}
 ],
 faq:[["How is saving proven?", "Compare attributed spend before and after over equivalent business periods, with SLA metrics shown alongside."], ["Who owns warehouse cost?", "Platform team owns guardrails and visibility; workload owners own their queries and schedules."]],
 related:["snowflake-cost", "cost-per-query", "snowflake-sizer", "explain-visualizer", "skill-data-observability-and-sla-management"]
};

TOOL_DOCS["skill-data-observability-and-sla-management"]={
 lead:"Freshness, volume, and quality signals with owners attached: observability that pages the right person with context, and SLA reporting consumers can hold you to.",
 steps:["Instrument every published dataset with freshness, row volume, and key quality metrics emitted by the pipeline itself.", "Set alert thresholds from history and SLA commitments, distinguishing a late source from a broken transform in the alert text.", "Route alerts to dataset owners with run links, recent changes, and consumer impact listed, not to a generic channel.", "Publish SLA attainment per dataset over rolling windows, visible to consumers, with breach explanations attached.", "Review alert precision monthly: noisy alerts get tuned or deleted, silent failures become new monitors."],
 tips:["Anomaly detection on volume catches the empty-but-successful run that status checks bless.", "Observability data is a dataset too; model it so trends and recurring failure modes are queryable."],
 traps:["Monitoring job success while data arrives empty, stale, or half-loaded", "Alerts without owners, acknowledged by whoever happens to see them and fixed by nobody", "SLA defined but never measured publicly, so breaches are discovered by consumers in meetings"],
 cheat:[
  {t:"Observability signals",c:["Signal", "Failure it catches"],r:[["Freshness lag", "Late or missing source data"], ["Volume anomaly", "Partial loads, source outages"], ["Quality pass rate", "Rule breakage trends"], ["Schema change events", "Unannounced upstream drift"], ["Consumer query errors", "Broken published contract"]]}
 ],
 faq:[["Build observability or buy a platform?", "Buy where estate breadth justifies; build the core signals regardless, because pipeline-emitted metrics feed any tool."], ["What makes an alert actionable?", "Named owner, likely cause, affected consumers, and a link to the run and its recent changes."]],
 related:["freshness-sla", "skill-incident-triage-and-pipeline-recovery", "skill-mcp-data-observability-integration", "skill-data-quality-platforms-and-rule-management"]
};

TOOL_DOCS["skill-incident-triage-and-pipeline-recovery"]={
 lead:"Containing and recovering from pipeline incidents: blast-radius assessment, consumer communication, safe restart or replay, and proof the fix holds before closing.",
 steps:["Establish blast radius first: which datasets are stale or wrong, which consumers are affected, and whether bad data already published.", "Contain before diagnosing deeply: pause downstream publishes, flag affected partitions, and stop the defect spreading.", "Diagnose from run logs, recent changes, and source behaviour, in that order; most incidents follow a change or an upstream event.", "Recover by the safest path: rerun idempotent tasks, replay from landed raw, or backfill the affected range with reconciliation.", "Communicate status to consumers on a cadence, then write the post-incident note with root cause, detection gap, and the check or alert now added."],
 tips:["Declaring data wrong early, with a correction timeline, preserves more trust than silent fixing.", "Keep a recovery runbook per critical pipeline; incident time is the worst moment to improvise replay commands."],
 traps:["Restarting everything at once, destroying the evidence needed to find root cause", "Fixing forward without quarantining bad partitions already consumed downstream", "Closing the incident when jobs go green, before reconciling the affected data window"],
 cheat:[
  {t:"Triage sequence",c:["Step", "Question answered"],r:[["Scope", "What is stale or wrong, who is affected?"], ["Contain", "How do we stop it spreading?"], ["Diagnose", "Change, source, or capacity?"], ["Recover", "Rerun, replay, or backfill?"], ["Prove", "Reconciliation over affected range"]]}
 ],
 faq:[["When should consumers be notified?", "As soon as published data is known wrong or SLA breach is likely, with updates until reconciliation passes."], ["What belongs in the post-incident note?", "Timeline, root cause, detection and recovery gaps, and dated follow-up actions with owners."]],
 related:["skill-data-observability-and-sla-management", "skill-safe-backfill-and-replay-orchestration", "backfill-planner", "skill-data-resiliency-testing-and-failure-injection"]
};

TOOL_DOCS["skill-orchestration-and-backfills"]={
 lead:"Scheduling discipline plus backfill guardrails: dependency-aware orchestration, explicit date ranges, idempotency proof, and evidence that history was rebuilt correctly.",
 steps:["Model dependencies between datasets explicitly so schedules follow data readiness, not hopeful clock offsets.", "Parameterise every job by logical date or partition range; backfill then becomes the same code path with different arguments.", "Cap backfill concurrency and sequence ranges to protect sources and warehouse capacity from the recovery itself.", "Notify downstream consumers before rewriting history they may have already reported on, agreeing restatement handling.", "Verify rebuilt ranges with row counts and reconciliations per partition before marking the backfill complete."],
 tips:["Backfill in reverse chronological order when consumers care most about recent data being correct first.", "A dry-run listing partitions and estimated cost prevents the classic accidental full-history rerun."],
 traps:["Backfills that overwrite partitions consumers are actively reading, with no snapshot or warning", "Jobs reading current date internally, so the backfill rebuilds today repeatedly under historical labels", "Unbounded parallel backfill saturating the warehouse and starving production workloads"],
 cheat:[
  {t:"Backfill guardrails",c:["Guardrail", "Prevents"],r:[["Explicit range", "Accidental full-history rerun"], ["Concurrency cap", "Capacity exhaustion"], ["Idempotency proof", "Duplicates on rerun"], ["Consumer notice", "Silent restatement surprises"], ["Per-partition verification", "Partial silent failure"]]}
 ],
 faq:[["How far back can we backfill?", "As far as landed raw data and source retention allow; that limit belongs in the dataset contract."], ["Backfill or forward fix?", "Backfill when history is wrong and consumers need restated truth; forward fix when only future data matters and history is documented as-is."]],
 related:["backfill-planner", "airflow-dag", "skill-safe-backfill-and-replay-orchestration", "cron-airflow"]
};

TOOL_DOCS["skill-safe-backfill-and-replay-orchestration"]={
 lead:"The /backfill core: replaying history without corrupting the present, using landed raw data, isolated target partitions, and reconciliation gates before the rebuilt data goes live.",
 steps:["Freeze the replay scope: exact partitions, source snapshot or raw range, and the code version that will rebuild them.", "Build into shadow tables or partitions first, leaving production untouched until verification passes.", "Reconcile shadow against expectations: control totals, key diffs versus current production, and explanation for every material difference.", "Swap or merge verified partitions atomically, keeping the previous version restorable for an agreed window.", "Record the replay in dataset lineage and notify consumers which ranges changed and why."],
 tips:["Replay from landed raw, never by re-extracting a source that has since mutated, unless restatement is the goal.", "Small pilot range first: one day replayed and reconciled proves the path before a year is committed."],
 traps:["Replaying directly over production partitions with no shadow build or rollback", "Using today's transformation code to rebuild history that was defined under older business rules, silently restating meaning", "Declaring success on job completion without reconciliation against totals finance recognises"],
 cheat:[
  {t:"Replay safety sequence",c:["Phase", "Gate"],r:[["Scope", "Range and code version frozen"], ["Shadow build", "Production untouched"], ["Reconcile", "Differences explained"], ["Swap", "Atomic, previous version kept"], ["Notify", "Consumers told what changed"]]}
 ],
 faq:[["What if raw landing was not retained?", "Then replay depends on source history features or backups; the gap belongs in the contract as a stated limitation."], ["How are late-arriving corrections handled?", "As explicit replay scopes with the same shadow and reconcile gates, however small."]],
 related:["backfill-planner", "skill-orchestration-and-backfills", "skill-data-migration-and-platform-cutover", "skill-incident-triage-and-pipeline-recovery"]
};

TOOL_DOCS["skill-data-migration-and-platform-cutover"]={
 lead:"Moving platforms with dual runs and parity proof: migration waves, consumer switching, rollback paths that actually exist, and decommissioning that finishes the job.",
 steps:["Inventory datasets, pipelines, consumers, and schedules, classifying by criticality and migration complexity for wave planning.", "Build the target landing and modelling layers to contract first, so consumers switch to identical interfaces, not new shapes.", "Dual-run each wave with reconciliation between old and new outputs over at least one full business cycle.", "Switch consumers in groups with a rollback window per group, monitoring query errors and freshness on the new platform.", "Decommission source pipelines and storage on a dated plan once parity and consumer sign-off are recorded."],
 tips:["Migrate the contract, not just the tables; identical published interfaces make consumer switching boring, which is the goal.", "Keep the old platform read-only during rollback windows rather than switching it off in triumph."],
 traps:["Big-bang cutover of every consumer on one weekend with parity checked on samples", "Rollback path documented but never rehearsed, depending on credentials or data already deleted", "Migration declared complete while shadow pipelines on the old platform still feed forgotten reports"],
 cheat:[
  {t:"Cutover wave checklist",c:["Item", "Evidence"],r:[["Parity reconciliation", "Totals and key diffs signed"], ["Consumer switching", "Groups moved, errors monitored"], ["Rollback rehearsal", "Timed, successful, documented"], ["Access and governance", "Grants mirrored and reviewed"], ["Decommission date", "Old pipelines off, storage retired"]]}
 ],
 faq:[["How long should dual running last?", "At least one full cycle including month-end for finance-adjacent data; longer where seasonality matters."], ["What usually delays cutover?", "Consumer switching and parity exceptions, rarely the data movement itself."]],
 related:["skill-etl-elt-and-modernization-strategy", "skill-safe-backfill-and-replay-orchestration", "skill-data-reconciliation-and-financial-controls", "preset-multi-cloud-hybrid-data-engineering"]
};

TOOL_DOCS["skill-mcp-data-observability-integration"]={
 lead:"Wiring data-platform signals into agent workflows through MCP servers: freshness, quality, lineage, and incident context exposed as tools an agent can query before it acts.",
 steps:["Expose read-only observability tools first: dataset freshness, last run status, quality results, and lineage lookup with bounded responses.", "Scope agent credentials to least privilege per environment, with audit logging of every tool call the agent makes.", "Design tool responses for reasoning: concise status, timestamps, owner, and links, not raw log dumps that flood context.", "Add guarded action tools only after read paths prove value: rerun requests or incident summaries behind human approval.", "Test agent behaviour against stale, failing, and missing datasets so it reports uncertainty instead of hallucinating health."],
 tips:["An agent that checks freshness before answering questions about data prevents confident answers from stale tables.", "Rate-limit and cache observability calls; a chatty agent should not become a load test on the catalog."],
 traps:["Write-capable tools exposed without approval gates, letting an agent rerun or alter production pipelines unsupervised", "Tool responses dumping thousands of log lines, burying the signal and the context window", "Credentials shared between agent and humans, destroying audit attribution"],
 cheat:[
  {t:"MCP observability tools",c:["Tool", "Returns"],r:[["Dataset freshness", "Last load, SLA status, owner"], ["Quality status", "Recent check results, failures"], ["Lineage lookup", "Upstream and downstream datasets"], ["Incident context", "Open issues, recent changes"]]}
 ],
 faq:[["Read-only or action tools first?", "Read-only until trust and audit are proven; actions follow behind approval and narrow scopes."], ["How is agent access audited?", "Per-call logs with identity, tool, parameters, and result summary, reviewed like any service account."]],
 related:["agent-skills-mcp-templates", "skill-data-observability-and-sla-management", "skill-incident-triage-and-pipeline-recovery", "agent-skills-explorer"]
};

TOOL_DOCS["skill-terraform-and-data-platform-infrastructure"]={
 lead:"Terraform for data platforms: environment boundaries, state discipline, reviewable modules for buckets, warehouses, and roles, and plans that reviewers can actually read.",
 steps:["Structure modules around platform building blocks: storage, catalog, compute, roles, with variables for environment differences.", "Keep state remote, locked, and separated per environment, with state access treated as production access.", "Review plans in pull requests with policy checks for public buckets, over-broad roles, and unencrypted storage.", "Import existing resources deliberately rather than recreating them, verifying plan emptiness before the first apply.", "Tag everything for cost attribution and ownership, so platform spend maps to teams without forensic accounting."],
 tips:["Small, frequent applies beat quarterly mega-plans nobody can review with confidence.", "Destroy protection on stateful resources prevents the worst plan-approval mistakes."],
 traps:["State stored locally or shared without locking, corrupting on concurrent applies", "One module for the entire platform, where a tag change plans to rebuild the warehouse", "Secrets committed in variable files because the pipeline needed them quickly"],
 cheat:[
  {t:"Terraform discipline",c:["Practice", "Protects"],r:[["Remote locked state", "Concurrent apply corruption"], ["Plan review in PR", "Surprise destroys and exposure"], ["Policy checks", "Public or unencrypted resources"], ["Per-environment state", "Blast radius of mistakes"], ["Cost tags", "Attribution and ownership"]]}
 ],
 faq:[["Terraform or cloud-native templates?", "Terraform where multi-cloud or module reuse matters; native where one cloud's tooling and support dominate."], ["How are data resources like tables managed?", "Platform scaffolding in Terraform, table DDL usually in migration tooling beside pipeline code."]],
 related:["terraform-gen", "skill-data-platform-ci-cd-and-release-management", "preset-aws-data-engineering", "docker-stack"]
};

TOOL_DOCS["skill-data-platform-ci-cd-and-release-management"]={
 lead:"The /ship core: progressive release for pipelines and models, release gates on quality and contract checks, environment promotion, and rollback that is rehearsed rather than theoretical.",
 steps:["Build once and promote the same artefact through environments, with configuration injected per environment, never rebuilt per stage.", "Gate merges on tests, contract compatibility, and slim builds of changed models; gate production promotion on quality checks against staging data.", "Release progressively where possible: shadow runs, canary partitions, or dual publishing before full consumer switch.", "Automate rollback to the previous artefact and schema version, rehearsing it so the first real use is not improvisation.", "Record release notes per dataset: what changed, which consumers are affected, and where the evidence lives."],
 tips:["Pipeline releases deserve the same ceremony as application releases because consumers feel breakage identically.", "Feature flags for transformation logic let a bad rule be disabled without a redeploy during an incident."],
 traps:["Deploying by editing production jobs directly, leaving no artefact, review, or rollback", "CI that lints but never builds or tests against data, blessing logic that fails on first real partition", "Schema and code released in the wrong order, breaking consumers between the two steps"],
 cheat:[
  {t:"Release gates",c:["Gate", "Checks"],r:[["Merge", "Tests, contract compatibility, review"], ["Staging promotion", "Slim build, quality suite green"], ["Production", "Shadow or canary evidence"], ["Rollback", "Previous artefact restorable, rehearsed"]]}
 ],
 faq:[["How fast should pipeline releases be?", "Small and frequent with automated gates; speed comes from batch size, not skipped checks."], ["Who approves production promotion?", "Dataset owner or on-call for critical pipelines, automated for low-risk changes with full evidence."]],
 related:["dbt-ci", "skill-notebook-to-production-hardening", "terraform-gen", "skill-data-platform-operating-model-and-service-ownership"]
};

TOOL_DOCS["skill-trino-presto-federated-query"]={
 lead:"Trino and Presto as one SQL surface over lakes, warehouses, and operational stores: connector discipline, pushdown awareness, and knowing when federation beats copying data.",
 steps:["Catalogue sources as connectors with credentials scoped read-only, and document which system is authoritative per dataset.", "Design queries for pushdown: filters and projections the connector can execute remotely, verified in explain plans.", "Federate for exploration, low-volume joins, and freshness-critical lookups; materialise repeated heavy joins into the lakehouse.", "Govern with resource groups and query limits so exploratory federation cannot starve production reporting.", "Monitor connector latency and failure modes; a slow operational database becomes everyone's slow query."],
 tips:["Federation is a bridge, not a warehouse; repeated cross-system joins are a modelling requirement in disguise.", "Statistics and table metadata quality decide join order; stale stats produce heroic but wrong plans."],
 traps:["Joining a huge lake table to an operational store with no pushdown, pulling millions of rows into Trino memory", "Federated queries in executive dashboards with no caching, re-scanning source systems every refresh", "Credentials with write access on connectors used for analytics reads"],
 cheat:[
  {t:"Federate or materialise",c:["Signal", "Choice"],r:[["Ad hoc exploration", "Federate"], ["Repeated heavy join", "Materialise to lakehouse"], ["Freshness-critical lookup", "Federate with limits"], ["Source system fragile", "Materialise, protect source"]]}
 ],
 faq:[["Trino or warehouse external tables?", "Trino where many engines and sources meet; external tables where one warehouse is home and sources are files."], ["How is performance diagnosed?", "Explain plans showing pushdown, exchange sizes, and connector scan statistics per source."]],
 related:["sql-validator", "explain-visualizer", "skill-lakehouse-table-format-engineering", "warehouse-compare"]
};

TOOL_DOCS["skill-clickhouse-real-time-analytics"]={
 lead:"ClickHouse for sub-second analytical reads: MergeTree table design, sorting keys chosen from query patterns, ingestion that batches sensibly, and materialised views for the questions asked constantly.",
 steps:["Design tables around the dominant query pattern: sorting key columns in filter order, partitioning by time at a granularity matching retention.", "Ingest in batches large enough to amortise part creation, using asynchronous inserts or buffering where producers are chatty.", "Pre-aggregate with materialised views and aggregate functions for dashboards that repeat the same rollups.", "Set TTL policies for raw detail while keeping aggregates longer, matching storage cost to analytical value.", "Monitor part counts, merge backlog, and query memory; ClickHouse rewards operators who watch merges."],
 tips:["The sorting key is the index; choosing it from real WHERE clauses matters more than any other tuning.", "Wide tables with low-cardinality encodings suit event analytics; normalisation habits from OLTP slow everything down."],
 traps:["Row-by-row inserts creating thousands of tiny parts and merge storms", "Sorting key copied from table column order rather than query filters, forfeiting index pruning", "Joins designed like a warehouse star schema where denormalised event tables would answer directly"],
 cheat:[
  {t:"ClickHouse design choices",c:["Choice", "Guidance"],r:[["Sorting key", "Filter columns, low to high cardinality"], ["Partitioning", "Time-based, coarse enough to limit parts"], ["Ingestion", "Batched inserts, async where suitable"], ["Aggregates", "Materialised views for repeated rollups"], ["Retention", "TTL on detail, longer on aggregates"]]}
 ],
 faq:[["ClickHouse or warehouse for dashboards?", "ClickHouse where sub-second concurrency on event data dominates; warehouse where broad modelling and joins dominate."], ["How are updates handled?", "Append-mostly design with collapsing or replacing engines where corrections are unavoidable."]],
 related:["skill-streaming-and-messaging-systems", "skill-superset-and-metrics-serving", "partition-advisor", "skill-operational-datastore-selection-relational-and-nosql"]
};

TOOL_DOCS["skill-superset-and-metrics-serving"]={
 lead:"Apache Superset dashboards over governed metrics: dataset definitions, row-level security, caching that respects freshness, and dashboard sprawl kept under control.",
 steps:["Define Superset datasets over semantic-layer or gold tables with column descriptions and certified metrics flagged.", "Apply row-level security filters per role and test them with real user accounts, not admin previews.", "Tune caching per dashboard criticality, aligning cache TTL with data freshness so numbers never look fresher than they are.", "Certify a small set of executive dashboards with owners and review cadence; archive the long tail nobody opens.", "Version dashboard definitions as code where possible, reviewing changes like the reporting logic they are."],
 tips:["A dashboard's owner and last-reviewed date belong on the dashboard; unowned charts become untrusted charts.", "Query cost belongs in dashboard design: one chart scanning billions of rows needs an aggregate table, not patience."],
 traps:["Every analyst defining revenue inside their own chart SQL, recreating metric chaos in the BI layer", "Row-level security assumed from a filter that admin testing never actually exercised", "Cache serving yesterday's numbers under today's title during an incident review"],
 cheat:[
  {t:"Superset governance",c:["Area", "Practice"],r:[["Datasets", "Certified, described, owned"], ["Metrics", "Semantic definitions reused"], ["Security", "Row filters tested per role"], ["Caching", "TTL matched to freshness SLA"], ["Lifecycle", "Usage review, archive stale"]]}
 ],
 faq:[["Superset or commercial BI?", "Superset where open-source control and embedding matter; commercial where support and polished self-service dominate."], ["How are dashboard changes reviewed?", "Exported definitions in version control with owner approval for certified dashboards."]],
 related:["skill-semantic-layer-and-metric-governance", "skill-clickhouse-real-time-analytics", "ad-metrics", "skill-data-catalog-and-discovery"]
};

TOOL_DOCS["skill-lakefs-and-data-versioning"]={
 lead:"lakeFS brings git-like branches, commits, and rollbacks to data lakes: test pipelines on branched data, merge verified changes, and revert bad loads without restoring backups.",
 steps:["Branch production data for pipeline development so transform changes run against realistic volume without touching published tables.", "Commit data changes with messages linked to pipeline runs, creating an auditable history of what changed and why.", "Gate merges with quality checks on the branch; only verified data merges back to the main branch consumers read.", "Use rollback to revert a bad load to the previous commit while investigating, instead of emergency backfills under pressure.", "Set retention for branches and commits so versioning storage stays proportional to its insurance value."],
 tips:["Branching shines for backfill rehearsal: rebuild history on a branch, reconcile, then merge with confidence.", "Data versioning complements table formats; decide which layer owns rollback for each dataset to avoid confusion."],
 traps:["Long-lived branches diverging until merges become reconciliation projects", "Commits with no run metadata, giving history without explanation", "Versioning treated as backup, while deletion and ransomware protection still need separate controls"],
 cheat:[
  {t:"lakeFS operations",c:["Operation", "Use"],r:[["Branch", "Isolated pipeline testing"], ["Commit", "Auditable data change record"], ["Merge with checks", "Verified promotion to main"], ["Revert", "Undo a bad load fast"], ["Hooks", "Quality gates on merge"]]}
 ],
 faq:[["lakeFS or table-format time travel?", "Time travel reverts tables; lakeFS versions whole repositories across formats with branch workflows. Needs decide."], ["What storage overhead applies?", "Copy-on-write branching keeps overhead near changed data size, governed by retention policy."]],
 related:["skill-lakehouse-table-format-engineering", "git-branch-gen", "skill-safe-backfill-and-replay-orchestration", "preset-apache-iceberg-lakehouse"]
};

TOOL_DOCS["skill-snowflake-native-pipelines-and-governance"]={
 lead:"Snowflake-native building blocks used well: Snowpipe ingestion, streams and tasks for incremental processing, dynamic tables, and governance with roles, masking, and row access policies.",
 steps:["Land files through Snowpipe or scheduled copies into raw tables with load history monitored for silent failures.", "Process incrementally with streams capturing changes and tasks scheduling merges, handling stream staleness windows explicitly.", "Evaluate dynamic tables for declarative pipelines where target lag fits, keeping imperative tasks for logic needing control.", "Govern with role hierarchy, masking policies on sensitive columns, and row access policies tested per role.", "Watch credit consumption by warehouse and task graph, right-sizing and auto-suspending aggressively."],
 tips:["Streams plus tasks replace a surprising amount of external orchestration for in-warehouse flows; keep external schedulers for cross-system work.", "Time travel and cloning make dev and test copies cheap; clone production structure with masked data rather than rebuilding fixtures."],
 traps:["Tasks chaining without error handling, so one failure silently stalls the whole graph", "Streams left unconsumed past staleness limits, forcing full reloads at the worst moment", "Accountadmin used for daily work, bypassing every governance control the platform offers"],
 cheat:[
  {t:"Snowflake native pieces",c:["Piece", "Role"],r:[["Snowpipe", "Continuous file ingestion"], ["Streams", "Change capture on tables"], ["Tasks", "Scheduled SQL and procedures"], ["Dynamic tables", "Declarative target-lag pipelines"], ["Masking policies", "Column protection by role"]]}
 ],
 faq:[["Native tasks or external orchestrator?", "Native for in-warehouse flows; external where dependencies span systems or need richer scheduling logic."], ["How is cost controlled?", "Warehouse sizing, auto-suspend, resource monitors, and attribution by workload reviewed monthly."]],
 related:["snowflake-merge", "snowflake-rbac", "snowflake-cost", "preset-snowflake-modern-data-platform"]
};

TOOL_DOCS["skill-bigquery-and-dataform-platform-engineering"]={
 lead:"BigQuery and Dataform platform engineering on GCP: dataset organisation, slot and cost management, Dataform modelling with assertions, and governance through IAM and policy tags.",
 steps:["Organise projects and datasets by environment and domain, with IAM grants at dataset level reviewed like production access.", "Model in Dataform with declared sources, assertions on keys and freshness, and environments separating dev builds from production releases.", "Manage cost through slot reservations or on-demand guardrails, query labels for attribution, and partition filters required on large tables.", "Apply policy tags and row access policies for sensitive columns, testing with analyst identities.", "Monitor jobs for slot contention and expensive query patterns, feeding findings back to modelling standards."],
 tips:["Require partition filters on big tables at the dataset level; one unfiltered scan can cost more than a month of modelling.", "Dataform assertions beside models keep quality checks versioned with the logic they guard."],
 traps:["On-demand pricing with no query guardrails, discovered via a single dashboard's full-table scans", "Dataform workspaces treated as production, publishing unreviewed model changes directly", "Dataset-level editor grants sprawling across teams because project roles were easier"],
 cheat:[
  {t:"BigQuery platform controls",c:["Control", "Purpose"],r:[["Partition filter requirement", "Prevent full scans"], ["Slot reservations", "Predictable cost and capacity"], ["Policy tags", "Column-level security"], ["Dataform assertions", "Quality gates in code"], ["Query labels", "Cost attribution"]]}
 ],
 faq:[["Dataform or dbt on BigQuery?", "Dataform for native GCP integration; dbt where multi-warehouse portability or existing skills dominate."], ["Slots or on-demand?", "Slots for predictable heavy workloads, on-demand with guardrails for spiky or small estates."]],
 related:["preset-gcp-data-engineering", "skill-dataplex-and-bigquery-governance", "dbt-model", "cost-per-query"]
};

TOOL_DOCS["skill-data-platform-operating-model-and-service-ownership"]={
 lead:"Running the data platform as a product: service catalog, golden paths for common work, support boundaries, and ownership that stops the platform team becoming a ticket queue.",
 steps:["Publish a service catalog: what the platform offers, SLAs per service, and how teams onboard without filing archaeology tickets.", "Build golden paths for the five most common jobs, ingestion, modelling, quality checks, scheduling, access, as templates with guardrails built in.", "Define support boundaries explicitly: platform owns paved roads and reliability, domain teams own their data products and logic.", "Measure platform success by consumer outcomes: time to first dataset, pipeline failure rates, onboarding duration, not tickets closed.", "Run office hours and a public roadmap so teams plan around platform changes instead of being surprised by them."],
 tips:["Every repeated support question is a golden-path defect; fix the path, not just the ticket.", "Chargeback or showback changes behaviour more reliably than architecture reviews."],
 traps:["Platform team as a central pipeline factory, recreating the bottleneck the mesh was meant to remove", "Golden paths so rigid teams build shadow platforms to escape them", "Services launched with no owner, SLA, or deprecation policy, accumulating as unmaintained surface"],
 cheat:[
  {t:"Operating model pieces",c:["Piece", "Consumer promise"],r:[["Service catalog", "What exists, how to get it"], ["Golden paths", "Fast, guarded common workflows"], ["Support model", "Boundaries and response times"], ["Roadmap", "Changes teams can plan around"], ["Metrics", "Outcomes, not activity"]]}
 ],
 faq:[["How big should a platform team be?", "Sized to the paved-road surface it owns; if everything is custom, the model, not the headcount, is the problem."], ["Central platform or domain teams?", "Both: platform provides leverage, domains own products. The boundary is the operating model."]],
 related:["skill-data-mesh-and-domain-oriented-design", "skill-data-platform-ci-cd-and-release-management", "agent-skills-starter-packs", "skill-data-catalog-and-discovery"]
};

TOOL_DOCS["preset-aws-data-engineering"]={
 lead:"For teams building on AWS: S3 as the landing lake, Glue for catalog and ETL, Athena and EMR for query and Spark, Lake Formation for permissions, with Iceberg tables where open formats matter.",
 steps:["Land raw data in S3 buckets partitioned by source and arrival date, with lifecycle policies moving cold data to cheaper tiers automatically.", "Register tables in the Glue Data Catalog and govern access through Lake Formation column and row filters rather than bucket policies alone.", "Transform with Glue jobs or EMR Spark for heavy work, dbt on Athena or Redshift for modelled layers, choosing per workload weight.", "Orchestrate with Step Functions or MWAA, wiring quality checks as gates between landing, curated, and published zones.", "Watch cost by service and tag: S3 requests, Glue DPU hours, Athena bytes scanned, and idle EMR clusters each hide separate waste."],
 tips:["Athena partition projection and Iceberg tables remove whole classes of metastore maintenance on S3 lakes.", "VPC endpoints and bucket policies deserve review together; data exfiltration paths hide in their interaction."],
 traps:["Granting broad S3 access that bypasses Lake Formation fine-grained controls", "Glue crawlers silently drifting schemas on critical tables nobody pinned in code", "EMR clusters left running between jobs because termination was nobody's task"],
 cheat:[
  {t:"AWS stack composition",c:["Layer", "Service", "Paired skill"],r:[["Storage", "S3 with Iceberg tables", "Lake and zone architecture"], ["Catalog and access", "Glue Catalog, Lake Formation", "Glue governance skill"], ["Transform", "Glue, EMR, dbt on Athena", "Spark and dbt skills"], ["Orchestration", "Step Functions, MWAA", "Airflow orchestration"], ["Serving", "Athena, Redshift, QuickSight", "Semantic layer governance"]]}
 ],
 faq:[["Who is this preset for?", "Teams whose estate already lives in AWS accounts and who want core skills expressed in S3, Glue, and Lake Formation terms."], ["What does it not cover?", "Non-AWS sources beyond ingestion patterns, and application development; pair it with the relevant build skills."]],
 related:["skill-glue-data-catalog-and-lake-formation-governance", "preset-apache-iceberg-lakehouse", "terraform-gen", "agent-skills-explorer"]
};

TOOL_DOCS["preset-azure-data-engineering"]={
 lead:"For Microsoft estates: ADLS Gen2 storage, Data Factory pipelines, Synapse or Fabric analytics, Databricks where Spark depth is needed, and Purview governing the whole tenant.",
 steps:["Land data in ADLS Gen2 with folder and ACL design mirroring zones, using managed identities instead of stored keys everywhere.", "Move and transform with Data Factory for orchestration and mapping flows, reserving Databricks or Synapse Spark for code-heavy processing.", "Model serving layers in Synapse or Fabric warehouses, with Power BI semantic models as the governed consumption surface.", "Scan the estate into Microsoft Purview for classification, lineage, and stewardship across subscriptions.", "Control cost through integration runtime sizing, Spark pool autoscale limits, and pausing dedicated SQL pools outside business hours."],
 tips:["Managed identities and Key Vault references remove the credential sprawl Azure estates accumulate fastest.", "Fabric capacity units need the same budget guardrails as any shared compute; smoothing hides spikes until throttling teaches the lesson."],
 traps:["Data Factory pipelines with hardcoded connection strings copied between environments", "Purview scanning enabled but stewardship unassigned, so classifications age unreviewed", "Power BI datasets importing raw tables and redefining metrics outside governed models"],
 cheat:[
  {t:"Azure stack composition",c:["Layer", "Service", "Paired skill"],r:[["Storage", "ADLS Gen2 zones", "Data lake architecture"], ["Integration", "Data Factory, managed identities", "File and API ingestion"], ["Processing", "Synapse, Fabric, Databricks", "Spark processing"], ["Governance", "Microsoft Purview", "Purview governance skill"], ["Serving", "Power BI semantic models", "Semantic layer governance"]]}
 ],
 faq:[["Who is this preset for?", "Organisations standardised on Microsoft cloud and Power BI, wanting core skills in Azure service terms."], ["What does it not cover?", "Non-Microsoft BI and multi-cloud estates; combine with the hybrid preset where estates span clouds."]],
 related:["skill-microsoft-purview-and-azure-data-governance", "preset-databricks-lakehouse-engineering", "skill-data-catalog-and-discovery", "agent-skills-explorer"]
};

TOOL_DOCS["preset-gcp-data-engineering"]={
 lead:"For Google Cloud teams: Cloud Storage landing, Pub/Sub streaming, Dataflow for Beam pipelines, BigQuery as the analytical core, Dataform modelling, and Dataplex governance across projects.",
 steps:["Land batch files in Cloud Storage and stream events through Pub/Sub with schema validation at publish time.", "Process streams and batch uniformly with Dataflow where Beam portability matters, or BigQuery-native loads where SQL suffices.", "Model in BigQuery with Dataform, assertions guarding keys and freshness, partition filters required on large tables.", "Govern with Dataplex zones, policy tags on sensitive columns, and authorised views for sharing subsets.", "Manage cost through slot reservations for steady workloads and query labels attributing spend to teams."],
 tips:["BigQuery slot economics reward steady utilisation; spiky estates should model on-demand with guardrails before reserving.", "Pub/Sub dead-letter topics with replay tooling prevent poison messages stalling subscriptions silently."],
 traps:["Unfiltered scans on partitioned tables because partition requirements were never enforced", "Service account keys downloaded to laptops instead of workload identity federation", "Dataform workspaces publishing to production without review or assertions"],
 cheat:[
  {t:"GCP stack composition",c:["Layer", "Service", "Paired skill"],r:[["Storage", "Cloud Storage landing", "Lake zone architecture"], ["Streaming", "Pub/Sub, Dataflow", "Beam unified processing"], ["Warehouse", "BigQuery, Dataform", "BigQuery platform skill"], ["Governance", "Dataplex, policy tags", "Dataplex governance skill"], ["Serving", "Looker, authorised views", "Semantic layer governance"]]}
 ],
 faq:[["Who is this preset for?", "Teams centred on BigQuery and Google Cloud who want streaming, modelling, and governance expressed in GCP services."], ["What does it not cover?", "Operational databases and non-GCP warehouses; pair with datastore selection and migration skills as needed."]],
 related:["skill-bigquery-and-dataform-platform-engineering", "skill-dataplex-and-bigquery-governance", "skill-apache-beam-unified-batch-and-stream", "agent-skills-explorer"]
};

TOOL_DOCS["preset-databricks-lakehouse-engineering"]={
 lead:"For Databricks-centred lakehouses: Delta Lake tables in medallion layers, Unity Catalog governance, jobs and workflows for orchestration, and Spark SQL plus notebooks disciplined into production code.",
 steps:["Land bronze Delta tables from Auto Loader or structured streaming, keeping raw fidelity with ingestion metadata.", "Build silver with Delta merges for upserts and CDC, conformed dimensions, and quarantine for rejected records.", "Publish gold aggregates for BI and ML, with Unity Catalog grants, column masks, and lineage across jobs.", "Orchestrate with Workflows, promoting notebooks only after refactoring into tested modules or SQL tasks.", "Tune cost through cluster policies, job clusters over all-purpose, photon where it pays, and Delta OPTIMIZE schedules."],
 tips:["Unity Catalog external locations keep storage credentials central; workspace-local tables fragment governance fast.", "Delta liquid clustering often beats manual partitioning for evolving filter patterns; test on real queries."],
 traps:["All-purpose clusters running scheduled production jobs at premium cost", "Notebooks promoted unchanged, hidden state and hardcoded paths included", "Medallion layers in name only, gold reading bronze directly under deadline pressure"],
 cheat:[
  {t:"Databricks composition",c:["Layer", "Feature", "Paired skill"],r:[["Ingestion", "Auto Loader, streaming tables", "CDC and incremental loading"], ["Storage", "Delta Lake medallion", "Delta medallion skill"], ["Governance", "Unity Catalog", "Unity Catalog skill"], ["Compute", "Job clusters, SQL warehouses", "Spark processing"], ["ML", "Feature store, MLflow", "Feature store pipelines"]]}
 ],
 faq:[["Who is this preset for?", "Teams standardising analytics and ML on Databricks who want medallion, governance, and cost habits in platform terms."], ["What does it not cover?", "Non-Delta table formats in depth and external BI governance beyond sharing; pair with lakehouse format skills."]],
 related:["skill-unity-catalog-and-lakehouse-governance", "skill-delta-lake-and-medallion-architecture", "preset-apache-spark-engineering", "agent-skills-explorer"]
};

TOOL_DOCS["preset-alibaba-cloud-data-engineering"]={
 lead:"For Alibaba Cloud estates, common in China and APAC operations: OSS storage, DataWorks orchestration, MaxCompute warehousing, DataHub streaming, and governance shaped by regional compliance duties.",
 steps:["Land data in OSS buckets organised by zone and region, respecting China data residency requirements from the first design decision.", "Orchestrate with DataWorks workflows and node scheduling, integrating MaxCompute SQL for warehouse-scale transformation.", "Stream through DataHub or Kafka-compatible services where real-time ingestion is required, with schema discipline at producers.", "Govern access through RAM policies and DataWorks data governance, classifying personal information under PIPL obligations.", "Monitor MaxCompute compute units and OSS request costs per project, with quotas preventing runaway jobs."],
 tips:["Regional compliance, especially PIPL and cross-border transfer rules, shapes architecture earlier here than in most presets.", "DataWorks lineage and quality nodes cover much governance natively; evaluate before bolting on external catalogs."],
 traps:["Assuming AWS patterns translate one-to-one, missing service and compliance differences that matter operationally", "Cross-border data flows designed before transfer assessments, forcing late re-architecture", "RAM policies granting broad project access because fine-grained design was deferred"],
 cheat:[
  {t:"Alibaba Cloud composition",c:["Layer", "Service", "Paired skill"],r:[["Storage", "OSS zones", "Lake architecture"], ["Warehouse", "MaxCompute", "Warehouse schema design"], ["Orchestration", "DataWorks", "Orchestration and backfills"], ["Streaming", "DataHub", "Streaming systems"], ["Compliance", "RAM, PIPL controls", "Regional compliance skill"]]}
 ],
 faq:[["Who is this preset for?", "Teams operating on Alibaba Cloud, particularly with China or APAC residency and PIPL duties."], ["What does it not cover?", "Other clouds' services; multi-cloud estates should combine with the hybrid preset."]],
 related:["skill-regional-data-compliance-and-sovereignty", "preset-multi-cloud-hybrid-data-engineering", "skill-data-lake-and-zone-architecture", "agent-skills-explorer"]
};

TOOL_DOCS["preset-snowflake-modern-data-platform"]={
 lead:"For warehouse-native platforms on Snowflake: Snowpipe and streams for ingestion, dbt modelling, tasks and dynamic tables for pipelines, masking and row policies for governance, credits watched like money.",
 steps:["Land raw data through Snowpipe or staged copies into bronze schemas, monitoring load history for silent partial failures.", "Model silver and gold with dbt, tests on keys and finance rules, exposures linking models to dashboards.", "Run incremental flows with streams and tasks or dynamic tables where target lag fits, handling staleness explicitly.", "Govern through role hierarchy, masking policies, row access policies, and secure data sharing for external consumers.", "Attribute credit spend by warehouse and workload, right-sizing, auto-suspending, and setting resource monitors with alerts."],
 tips:["Zero-copy cloning makes dev and test environments nearly free; masked clones beat synthetic fixtures for realism.", "Snowflake sharing replaces extract pipelines to partners already on the platform, with revocation built in."],
 traps:["Accountadmin as the daily working role, bypassing governance entirely", "Warehouses sized for month-end peaks running all month at that size", "Tasks chaining without error notification, stalling silently behind a failed predecessor"],
 cheat:[
  {t:"Snowflake composition",c:["Layer", "Feature", "Paired skill"],r:[["Ingestion", "Snowpipe, staged copies", "File feed ingestion"], ["Modelling", "dbt on Snowflake", "dbt analytics engineering"], ["Pipelines", "Streams, tasks, dynamic tables", "Snowflake native skill"], ["Governance", "Masking, row policies, sharing", "Lineage and PII governance"], ["Cost", "Resource monitors, attribution", "Warehouse cost optimisation"]]}
 ],
 faq:[["Who is this preset for?", "Teams whose analytical estate centres on Snowflake and who want ingestion, modelling, and governance in native terms."], ["What does it not cover?", "Streaming platforms and lakehouse formats beyond Iceberg tables; pair with Kafka or lakehouse presets where needed."]],
 related:["skill-snowflake-native-pipelines-and-governance", "snowflake-cost", "dbt-model", "agent-skills-explorer"]
};

TOOL_DOCS["preset-informatica-data-integration"]={
 lead:"For estates where Informatica PowerCenter or IICS remains the integration backbone: mapping discipline, session operations, parameterisation, and a modernisation path that coexists with cloud platforms.",
 steps:["Inventory mappings, workflows, and schedules with dependency analysis before changing or migrating anything.", "Standardise mapping patterns for loads, SCD dimensions, and aggregations, parameterising connections and file paths per environment.", "Operate sessions with reject-file handling, error thresholds, and alerting that operators actually monitor.", "Integrate cloud targets through IICS or connectors, landing governed data into lakehouse or warehouse platforms.", "Sequence modernisation by pattern clusters with dual-run parity, retiring mappings as replacements prove themselves."],
 tips:["Metadata exports reveal the real estate architecture; interview operators about which workflows truly matter.", "Parameter files and shared connection objects are governance, not convenience; audit them like code."],
 traps:["Transliterating every mapping to a new platform, preserving decades of quirks as unmaintainable code", "Reject handling disabled for speed, loading bad rows silently into finance tables", "Migration plans ignoring the month-end chain that only runs twelve times a year"],
 cheat:[
  {t:"Informatica composition",c:["Area", "Focus", "Paired skill"],r:[["Mappings", "Pattern templates, parameters", "Enterprise ETL modernisation"], ["Operations", "Sessions, rejects, alerts", "Incident triage"], ["Cloud integration", "IICS, connectors to lakehouse", "ETL ELT strategy"], ["Governance", "Metadata, lineage exports", "Catalog and discovery"], ["Migration", "Dual-run parity by cluster", "Platform cutover"]]}
 ],
 faq:[["Who is this preset for?", "Organisations running Informatica estates who must operate them well today while modernising in slices."], ["What does it not cover?", "Greenfield cloud-native design; pair with the target cloud preset for destination architecture."]],
 related:["skill-enterprise-etl-and-data-integration-modernization", "preset-talend-data-integration", "skill-etl-elt-and-modernization-strategy", "agent-skills-explorer"]
};

TOOL_DOCS["preset-talend-data-integration"]={
 lead:"For Talend estates, Data Integration and Cloud alike: job design with reusable components, context management across environments, data quality components, and migration options toward code-first pipelines.",
 steps:["Catalogue Talend jobs, contexts, and schedules, mapping dependencies and the targets each job feeds.", "Refactor repeated logic into joblets and shared components so fixes propagate instead of being copied job to job.", "Manage contexts and connections per environment through configuration, never hardcoded credentials in job designs.", "Embed data quality checks with reject flows and reporting, so bad records quarantine visibly rather than loading.", "Plan evolution: Talend Cloud where it fits, code-first pipelines where version control and testing demands outgrow the designer."],
 tips:["Generated code inspection settles performance arguments; read what the job actually compiles to before tuning components.", "Context variable discipline is the difference between promotable jobs and per-environment forks."],
 traps:["Copy-pasted job fragments diverging across dozens of jobs with slightly different rules", "Credentials embedded in job contexts committed to repositories", "Quality components present but reject flows unmonitored, quarantining data nobody reviews"],
 cheat:[
  {t:"Talend composition",c:["Area", "Focus", "Paired skill"],r:[["Job design", "Joblets, reusable components", "Python pipeline packaging"], ["Environments", "Contexts, connection config", "CI CD release management"], ["Quality", "Checks, reject flows", "Data quality testing"], ["Operations", "Schedules, monitoring", "Observability and SLA"], ["Evolution", "Cloud or code-first migration", "Modernisation strategy"]]}
 ],
 faq:[["Who is this preset for?", "Teams operating Talend jobs who need design discipline now and a credible path to modern pipelines."], ["What does it not cover?", "Warehouse modelling depth; pair with dbt and schema design skills for the analytical layer."]],
 related:["preset-informatica-data-integration", "skill-enterprise-etl-and-data-integration-modernization", "skill-data-quality-and-contract-testing", "agent-skills-explorer"]
};

TOOL_DOCS["preset-multi-cloud-hybrid-data-engineering"]={
 lead:"For estates spanning clouds and on-premises: portable table formats, identity federation, data residency cells, and one governance discipline expressed differently in each cloud's native controls.",
 steps:["Map data gravity and residency duties first: which datasets must stay in which region or cloud, and what may move.", "Standardise on open table formats and portable pipeline code so workloads can relocate without re-platforming data.", "Federate identity and access policy centrally, translating into each cloud's IAM, Lake Formation, Unity Catalog, or policy tags.", "Replicate or share across clouds deliberately with costed egress, preferring query federation where movement is wasteful.", "Unify observability and catalog across estates so consumers find and trust data regardless of where it physically sits."],
 tips:["Egress costs decide more multi-cloud designs than compute prices; model data movement before architecture.", "Portability has a price in native features forgone; spend it only where relocation is genuinely plausible."],
 traps:["Multi-cloud by accident after acquisitions, with three governance models and no unified catalog", "Replicating everything everywhere, multiplying cost, deletion duties, and inconsistency", "Identity sprawl with separate user stores per cloud drifting out of sync"],
 cheat:[
  {t:"Hybrid composition",c:["Concern", "Approach", "Paired skill"],r:[["Storage", "Open formats, regional cells", "Lakehouse table formats"], ["Identity", "Federated, policy translated", "Security and compliance"], ["Movement", "Share or federate, costed egress", "Data sharing contracts"], ["Governance", "One catalog, native enforcement", "Catalog and discovery"], ["Residency", "Regional compliance overlays", "Regional sovereignty skill"]]}
 ],
 faq:[["Who is this preset for?", "Organisations with genuine multi-cloud or hybrid estates from acquisition, regulation, or deliberate strategy."], ["What does it not cover?", "Single-cloud depth; combine with each cloud's preset for service-level detail."]],
 related:["skill-regional-data-compliance-and-sovereignty", "preset-aws-data-engineering", "preset-azure-data-engineering", "preset-gcp-data-engineering"]
};

TOOL_DOCS["preset-apache-spark-engineering"]={
 lead:"For Spark as the processing core, on any platform: job design, partitioning and shuffle discipline, structured streaming where needed, and testing habits that keep distributed jobs debuggable.",
 steps:["Design jobs around data volume and join patterns, reading physical plans before reaching for configuration knobs.", "Partition and sort outputs for downstream readers, avoiding small-files output that punishes every later scan.", "Handle skew explicitly with key analysis, salting, or broadcast strategies measured against real distributions.", "Use structured streaming with checkpointing and idempotent sinks where continuous processing is genuinely required.", "Test transforms locally on fixtures including nulls and hot keys, then load-test restart behaviour before production."],
 tips:["Adaptive query execution plus honest statistics fix more plans than manual hint collections.", "The driver is a single point of failure and memory; keep collect calls out of production paths entirely."],
 traps:["Configuration copied from blogs, unrelated to executor memory or data size", "UDFs blocking pushdown and turning selective scans into full reads", "Streaming checkpoints on ephemeral storage lost at first restart"],
 cheat:[
  {t:"Spark composition",c:["Area", "Focus", "Paired skill"],r:[["Batch processing", "Plans, partitions, skew", "Spark distributed skill"], ["Streaming", "Structured streaming, checkpoints", "Streaming systems"], ["Serverless", "State, restart, idempotent sinks", "Spark serverless skill"], ["Languages", "PySpark, Scala, SQL choice", "Scala and Python skills"], ["Storage", "Delta, Iceberg, Hudi tables", "Lakehouse formats"]]}
 ],
 faq:[["Who is this preset for?", "Teams whose heavy processing runs on Spark across EMR, Databricks, Dataproc, or self-managed clusters."], ["What does it not cover?", "Warehouse-native modelling and BI serving; pair with dbt and semantic layer skills."]],
 related:["skill-spark-and-distributed-processing", "spark-partition", "skill-spark-serverless-reliability-and-state-management", "agent-skills-explorer"]
};

TOOL_DOCS["preset-apache-flink-stream-processing"]={
 lead:"For Flink stream processing: event-time semantics, stateful operations with checkpointing, exactly-once sinks, and the operational discipline stateful streaming demands.",
 steps:["Model event time, watermarks, and allowed lateness per stream before writing operators; time semantics are the design.", "Design state deliberately: keyed state size, TTL policies, and state backend choice matched to recovery objectives.", "Configure checkpointing to durable storage with intervals balancing overhead against replay cost after failure.", "Build exactly-once effect through transactional sinks or idempotent writes, verified by failure injection, not assumed.", "Monitor backpressure, checkpoint duration, and state growth as first-class operational signals with owners."],
 tips:["Savepoints make upgrades and rescaling routine; practise taking and restoring them before you need one urgently.", "Watermark idleness handling prevents one quiet partition freezing every window downstream."],
 traps:["Unbounded state growth from windows and joins with no TTL, discovered via checkpoint failures", "Processing-time shortcuts that break correctness under replay and backfill", "Sinks that duplicate on recovery because exactly-once was configured in Flink but not at the destination"],
 cheat:[
  {t:"Flink composition",c:["Area", "Focus", "Paired skill"],r:[["Time semantics", "Watermarks, lateness, windows", "Beam unified model"], ["State", "Keyed state, TTL, backends", "Resiliency testing"], ["Recovery", "Checkpoints, savepoints", "Disaster recovery"], ["Sources and sinks", "Kafka, idempotent writes", "Kafka resilience"], ["Operations", "Backpressure, lag metrics", "Observability and SLA"]]}
 ],
 faq:[["Who is this preset for?", "Teams running stateful, low-latency stream processing where Flink's event-time and state model earns its operational cost."], ["What does it not cover?", "Batch modelling and warehouse serving; pair with lakehouse and dbt skills for the analytical side."]],
 related:["preset-apache-kafka-streaming", "skill-apache-beam-unified-batch-and-stream", "skill-streaming-and-messaging-systems", "agent-skills-explorer"]
};

TOOL_DOCS["preset-apache-airflow-orchestration"]={
 lead:"For Airflow as the orchestration layer: DAG design standards, scheduling semantics, executor and pool management, and backfill operations treated as routine rather than emergencies.",
 steps:["Set DAG standards: idempotent tasks keyed by logical date, light parsing, data passed through storage not XCom payloads.", "Organise DAGs by domain and criticality with pools bounding scarce resources like warehouse concurrency.", "Use sensors in reschedule mode and deferrable operators so waiting does not consume worker capacity.", "Operate backfills with explicit ranges, concurrency caps, and per-partition verification as standard procedure.", "Monitor scheduler health, task duration drift, and SLA misses with alerts routed to DAG owners."],
 tips:["Template partition dates into every path and query; backfill pain almost always traces to a hardcoded today.", "DAG versioning and deployment discipline matter as much as task code once dozens of teams contribute."],
 traps:["One mega-DAG coupling unrelated pipelines into shared failure and deployment risk", "Heavy computation at DAG parse time slowing the scheduler for everyone", "Retries without idempotency duplicating writes on every transient failure"],
 cheat:[
  {t:"Airflow composition",c:["Area", "Focus", "Paired skill"],r:[["DAG design", "Idempotency, logical dates", "Airflow orchestration skill"], ["Scheduling", "Dependencies, pools, sensors", "Orchestration and backfills"], ["Backfills", "Ranges, caps, verification", "Safe backfill replay"], ["Operations", "SLA alerts, owner routing", "Incident triage"], ["Deployment", "CI, DAG versioning", "CI CD release management"]]}
 ],
 faq:[["Who is this preset for?", "Platforms orchestrating cross-system pipelines with Airflow, self-hosted or managed."], ["What does it not cover?", "Transformation logic itself; pair with dbt, Spark, or Python skills for the work tasks perform."]],
 related:["skill-airflow-and-workflow-orchestration", "airflow-dag", "cron-airflow", "skill-orchestration-and-backfills"]
};

TOOL_DOCS["preset-apache-kafka-streaming"]={
 lead:"For Kafka as the event backbone: topic and partition design, producer and consumer discipline, schema registry governance, and resilience settings matched to durability promises.",
 steps:["Design topics by entity and ordering needs, sizing partitions for throughput and consumer parallelism together.", "Set producer acknowledgements, replication, and min in-sync replicas to match the durability each event class deserves.", "Govern schemas through a registry with compatibility modes enforced in producer CI before deployment.", "Build consumers idempotent with dedupe on event id, dead-letter handling, and lag monitored as time.", "Operate with quotas, ACLs per topic, and drills for broker loss and offset replay before incidents demand them."],
 tips:["Compaction for changelog topics, retention for event history; choosing per topic prevents subtle consumer bugs.", "Consumer lag in seconds, not messages, is the number that maps to business freshness."],
 traps:["Single-partition topics chosen for ordering nobody needed, capping throughput permanently", "Schema changes deployed without compatibility checks, breaking consumers on their own release cycles", "Dead-letter queues nobody inspects, swallowing producer defects for weeks"],
 cheat:[
  {t:"Kafka composition",c:["Area", "Focus", "Paired skill"],r:[["Topics", "Keys, partitions, retention", "Streaming systems"], ["Durability", "Replication, acks, ISR", "Kafka resilience skill"], ["Schemas", "Registry, compatibility", "Avro Protobuf registry skill"], ["CDC", "Debezium connectors, outbox", "Debezium Kafka Connect"], ["Processing", "Flink, Beam, or consumers", "Flink preset"]]}
 ],
 faq:[["Who is this preset for?", "Organisations running Kafka, managed or self-hosted, as their streaming backbone."], ["What does it not cover?", "Batch warehousing and BI; pair with lakehouse and modelling skills for analytical consumption."]],
 related:["skill-kafka-resilience-and-schema-evolution", "kafka-partitions", "preset-apache-flink-stream-processing", "skill-debezium-and-kafka-connect-cdc"]
};

TOOL_DOCS["preset-apache-iceberg-lakehouse"]={
 lead:"For Iceberg-centred lakehouses: open table format across engines, hidden partitioning, snapshot and branch workflows, and maintenance that keeps multi-engine access fast and safe.",
 steps:["Design tables with partition transforms matching query filters, evolving specs as access patterns change without rewriting history.", "Write from Spark, Flink, or warehouse engines against one catalog, verifying each reader honours table metadata and deletes.", "Maintain tables with compaction, snapshot expiry, and orphan cleanup on schedules owned like product features.", "Use snapshots and branches for audit, rollback, and backfill rehearsal before merging verified data to main.", "Govern through the catalog layer, Lake Formation, Unity Catalog, or open catalogs, with grants tested per engine."],
 tips:["Iceberg's engine neutrality is insurance; it pays when a second engine or a migration actually arrives.", "Delete files and merge-on-read need compaction discipline or read performance decays quietly."],
 traps:["Partitioning by raw timestamp columns instead of transforms, exploding partition counts", "Snapshots never expired, storage growing for time travel nobody uses", "Writers bypassing catalog commits with direct file manipulation, corrupting metadata trust"],
 cheat:[
  {t:"Iceberg composition",c:["Area", "Focus", "Paired skill"],r:[["Table design", "Partition transforms, sorting", "Lakehouse format skill"], ["Engines", "Spark, Trino, warehouse readers", "Trino federated query"], ["Maintenance", "Compaction, expiry, orphans", "Table maintenance duties"], ["Versioning", "Snapshots, branches, rollback", "lakeFS data versioning"], ["Governance", "Catalog grants per engine", "Glue or Unity governance"]]}
 ],
 faq:[["Who is this preset for?", "Teams building open lakehouses where multiple engines must read and write the same tables safely."], ["What does it not cover?", "Proprietary warehouse features and BI semantics; pair with semantic layer and warehouse presets."]],
 related:["iceberg-table", "iceberg-maint", "skill-lakehouse-table-format-engineering", "preset-aws-data-engineering"]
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
