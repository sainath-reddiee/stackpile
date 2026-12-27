"use strict";
"use strict";
var DIR=[
["Fivetran","Data Engineering","Paid","https://fivetran.com","Managed ELT connectors for 500+ sources with automatic schema drift handling.","Teams that want pipelines without maintaining connectors.","The default buy-over-build choice; cost grows with rows, so watch MAR on chatty sources."],
["Airbyte","Data Engineering","Freemium","https://airbyte.com","Open-source EL with a large connector catalog, plus a managed cloud option.","Teams wanting open-source ingestion they can self-host.","Best open option; connector quality varies, check the ones you need are GA."],
["Stitch","Data Engineering","Paid","https://www.stitchdata.com","Simple managed ELT for common SaaS and database sources.","Small teams needing quick, no-fuss replication.","Easy to start; fewer advanced options than Fivetran as you scale."],
["Debezium","Data Engineering","Open source","https://debezium.io","Log-based change data capture from database transaction logs into Kafka.","Real-time CDC from Postgres, MySQL, SQL Server and more.","The CDC standard. Needs Kafka and operational care, but nothing reads a WAL better."],
["dlt","Data Engineering","Open source","https://dlthub.com","Python library for building data load pipelines with schema evolution built in.","Engineers who prefer code-first ingestion in Python.","Lightweight and genuinely pleasant; great for API ingestion, the classic Python gap."],
["Apache NiFi","Data Engineering","Open source","https://nifi.apache.org","Visual flow-based data integration with strong provenance tracking.","Regulated or on-prem environments moving files and streams.","Powerful and proven; the UI feels dated and flows need discipline at scale."],
["Estuary","Data Engineering","Freemium","https://estuary.dev","Real-time data integration combining batch and streaming CDC in one platform.","Teams wanting near-real-time replication without Kafka plumbing.","Modern take on CDC; younger ecosystem than Fivetran or Airbyte."],
["Kafka Connect","Data Engineering","Open source","https://kafka.apache.org/documentation/#connect","Kafka's built-in framework for source and sink connectors.","Kafka shops standardising on one streaming backbone.","Free and flexible; you own connector operations and monitoring."],
["Apache Iceberg","Data & Formats","Open source","https://iceberg.apache.org","Open table format with time travel, schema evolution and hidden partitioning.","Lakehouses that must serve many engines from one copy of data.","The lakehouse table format to bet on; Snowflake, Spark and DuckDB all read it."],
["Delta Lake","Data & Formats","Open source","https://delta.io","Open table format with ACID transactions, native to Databricks and Spark.","Databricks-centric lakehouses.","Excellent inside the Databricks world; Iceberg has wider cross-engine reach."],
["Apache Hudi","Data & Formats","Open source","https://hudi.apache.org","Table format optimised for upserts and incremental processing on data lakes.","Upsert-heavy lakes on AWS and Spark.","Strong for CDC-into-lake patterns; smaller community than Iceberg or Delta."],
["Apache Parquet","Data & Formats","Open source","https://parquet.apache.org","Columnar file format that is the default storage layer of the modern lake.","Every analytical workload, everywhere.","Not a choice so much as a foundation — partition well and keep files 128MB–1GB."],
["Apache Avro","Data & Formats","Open source","https://avro.apache.org","Row-based serialisation with schemas, common for Kafka message payloads.","Streaming messages and schema-registry workflows.","Right for events in flight; use Parquet once data lands for analytics."],
["MinIO","Files","Freemium","https://min.io","S3-compatible object storage you can run anywhere, including on-prem.","Self-hosted lakes that need the S3 API without AWS.","The on-prem S3 stand-in; solid for dev lakes and air-gapped setups."],
["Snowflake","SQL & Databases","Paid","https://www.snowflake.com","Managed data cloud: warehouses, Snowpark, Cortex AI and native Iceberg support.","Organisations standardising on one governed analytics platform.","Superb concurrency and governance; cost discipline is on you — auto-suspend everything."],
["Google BigQuery","SQL & Databases","Paid","https://cloud.google.com/bigquery","Serverless warehouse with per-query pricing and deep GCP integration.","GCP shops and ad-hoc analytics at very large scale.","Zero-ops and fast; per-TB scan pricing punishes unpartitioned tables."],
["Databricks","SQL & Databases","Paid","https://www.databricks.com","Lakehouse platform unifying Spark engineering, SQL and ML on Delta.","Teams mixing heavy Spark engineering with BI and ML.","Best Spark experience available; can be a lot of platform for SQL-only teams."],
["Amazon Redshift","SQL & Databases","Paid","https://aws.amazon.com/redshift/","AWS's managed warehouse, tightly integrated with S3 and the AWS ecosystem.","AWS-committed teams with predictable workloads.","Fine inside AWS; newer teams usually evaluate Snowflake or Athena first."],
["DuckDB","SQL & Databases","Open source","https://duckdb.org","In-process analytical database that queries Parquet, CSV and Iceberg in place.","Local analytics, testing pipelines, and embedded BI.","The most useful free tool of the decade for data engineers — learn it."],
["ClickHouse","SQL & Databases","Freemium","https://clickhouse.com","Columnar database built for extremely fast analytical queries at scale.","Product analytics, logs and real-time dashboards.","Blisteringly fast; a different operational model from your warehouse, plan for it."],
["MotherDuck","SQL & Databases","Freemium","https://motherduck.com","Serverless DuckDB in the cloud with easy sharing and a generous free tier.","Small teams and analysts who love DuckDB's simplicity.","DuckDB without the laptop limits; young but moving fast."],
["Firebolt","SQL & Databases","Paid","https://www.firebolt.io","Warehouse engineered for low-latency, high-concurrency customer-facing analytics.","Embedded analytics where dashboards must answer in milliseconds.","Niche but excellent at its one job; not a general-purpose first warehouse."],
["PostgreSQL","SQL & Databases","Open source","https://www.postgresql.org","The default relational database — transactions, JSONB, extensions, everywhere.","Application backends and a surprising amount of analytics.","If unsure, start here. With pgvector and partitioning it covers more than ever."],
["MySQL","SQL & Databases","Open source","https://www.mysql.com","Ubiquitous open-source relational database behind much of the web.","Web application backends and read-replica reporting.","Solid and everywhere; Postgres usually wins for new analytical-leaning builds."],
["MongoDB","SQL & Databases","Freemium","https://www.mongodb.com","Document database for flexible, nested data models.","Product data with evolving schemas.","Great for documents; model carefully or analytics downstream becomes painful."],
["Redis","SQL & Databases","Freemium","https://redis.io","In-memory store for caching, queues and real-time features.","Caching layers and feature serving.","Blazing fast and simple; it is a complement to your warehouse, not a replacement."],
["Elasticsearch","SQL & Databases","Freemium","https://www.elastic.co/elasticsearch","Search and analytics engine for text, logs and observability data.","Full-text search and log analytics.","The search standard; cost and cluster care grow with log volume."],
["SQLite","SQL & Databases","Open source","https://www.sqlite.org","Embedded single-file database that runs everywhere.","Edge apps, local tooling, tests and prototypes.","Zero-admin and indestructible; pair with DuckDB when the queries get analytical."],
["dbt","Data Engineering","Freemium","https://www.getdbt.com","SQL-first transformation with tests, docs and lineage in code.","Analytics engineering on any major warehouse.","The standard. Model in SQL, test like software, and your warehouse stays sane."],
["SQLMesh","Data Engineering","Open source","https://sqlmesh.com","Transformation framework with virtual environments and efficient incremental runs.","Teams outgrowing dbt runs that recompute too much.","Smart about state and cost; smaller community than dbt, growing quickly."],
["Dataform","Data Engineering","Free tier","https://cloud.google.com/dataform","Google's dbt-like transformation tool, native to BigQuery.","BigQuery-only teams wanting a free, managed option.","Perfectly good on BigQuery; irrelevant everywhere else."],
["Coalesce","Data Engineering","Paid","https://coalesce.io","Visual-plus-code transformation platform built for Snowflake.","Snowflake teams that want GUI speed with code control.","Fast to build in; another vendor in the stack to justify."],
["Apache Spark","Data Engineering","Open source","https://spark.apache.org","Distributed compute engine for large-scale batch and streaming processing.","Petabyte-scale transformation and ML feature engineering.","Still the big-data workhorse; reach for PySpark when SQL alone stops scaling."],
["Apache Airflow","Data Engineering","Open source","https://airflow.apache.org","Workflow orchestration with DAGs defined in Python.","Teams standardising scheduling across the whole stack.","The default orchestrator; keep DAGs thin and push logic into tested code."],
["Dagster","Data Engineering","Freemium","https://dagster.io","Asset-centric orchestrator that models the data assets themselves.","Teams wanting lineage and observability built into orchestration.","The modern favourite; asset thinking pays off fast on new platforms."],
["Prefect","Data Engineering","Freemium","https://www.prefect.io","Python workflow orchestration with a light, developer-friendly model.","Python teams that find Airflow heavy for their needs.","Easy to adopt; smaller enterprise footprint than Airflow."],
["Kestra","Data Engineering","Freemium","https://kestra.io","Event-driven orchestration with workflows as YAML, language-agnostic.","Mixed-language teams and event-triggered pipelines.","Clean declarative model; younger than Airflow, worth a look for greenfield."],
["Mage","Data Engineering","Freemium","https://www.mage.ai","Notebook-style pipeline builder for data integration and transformation.","Small teams wanting pipelines without DAG boilerplate.","Friendly on-ramp; evaluate carefully for very large estates."],
["Apache Kafka","Data Engineering","Open source","https://kafka.apache.org","Distributed event streaming platform — the backbone of real-time data.","Event streaming, CDC transport and stream processing inputs.","The streaming standard; budget for operations or buy it managed."],
["Apache Flink","Data Engineering","Open source","https://flink.apache.org","Stream processing engine for stateful, exactly-once computations.","Serious real-time transformations and aggregations.","The strongest stream processor; a steeper learning curve than batch tools."],
["Redpanda","Data Engineering","Freemium","https://redpanda.com","Kafka-compatible streaming platform with simpler operations.","Kafka workloads without Zookeeper-era operational weight.","Drop-in speed and simplicity; check the features you use exist first."],
["Materialize","Data Engineering","Paid","https://materialize.com","Streaming database that keeps SQL views incrementally up to date.","Real-time dashboards and operational analytics on fresh data.","SQL you already know, always fresh; price it against your freshness needs."],
["RisingWave","Data Engineering","Open source","https://risingwave.com","Postgres-compatible streaming database for real-time materialised views.","Streaming analytics with a familiar SQL interface.","Promising open option for serving fresh aggregates cheaply."],
["Soda","Data Engineering","Freemium","https://www.soda.io","Data quality checks in SodaCL YAML, with a cloud platform for monitoring.","Warehouse data quality with checks engineers actually maintain.","SodaCL is the sweet spot — declarative checks that live with your code."],
["Great Expectations","Data Engineering","Open source","https://greatexpectations.io","Python framework for validating, documenting and profiling data.","Python-heavy teams needing expressive, code-level expectations.","Powerful and verbose; best where engineers own quality in code."],
["Elementary","Data Engineering","Freemium","https://www.elementary-data.com","dbt-native observability: anomaly detection and test results in the warehouse.","dbt projects wanting monitoring without another warehouse.","The natural add-on to a dbt stack; set it up before the first incident."],
["Monte Carlo","Data Engineering","Paid","https://www.montecarlodata.com","Data observability platform: freshness, volume, schema and distribution monitoring.","Enterprises that need data downtime treated like site downtime.","Category leader; enterprise pricing to match."],
["Deequ","Data Engineering","Open source","https://github.com/awslabs/deequ","Data quality verification library for Spark datasets, from Amazon.","Spark pipelines on AWS needing in-job quality gates.","Excellent inside Spark jobs; no UI, it is a library not a platform."],
["Datafold","Data Engineering","Paid","https://www.datafold.com","Data diffing and testing that catches regressions before deploy.","Teams reviewing warehouse changes in pull requests.","Diffing prod vs dev output catches what unit tests miss."],
["OpenLineage","Data Engineering","Open source","https://openlineage.io","Open standard for lineage and job metadata collection across tools.","Anyone building lineage that must outlive a single vendor.","Adopt the standard early; it makes every catalog cheaper to fill."],
["Marquez","Data Engineering","Open source","https://marquezproject.ai","Open-source metadata and lineage service implementing OpenLineage.","Self-hosted lineage for Airflow and Spark estates.","The reference OpenLineage backend; lightweight to run."],
["Metaplane","Data Engineering","Paid","https://www.metaplane.dev","Observability for warehouses: usage, cost and data quality monitoring.","Snowflake and BigQuery teams watching cost and freshness together.","Quick to value; especially good at surfacing idle warehouse spend."],
["DataHub","Data Engineering","Open source","https://datahubproject.io","Metadata platform for discovery, lineage and governance, from LinkedIn.","Organisations building an open, extensible data catalog.","The open-source catalog to beat; invest in ingestion pipelines for metadata."],
["OpenMetadata","Data Engineering","Open source","https://open-metadata.org","Open metadata platform covering catalog, quality, lineage and profiling.","Teams wanting catalog plus data quality in one open tool.","Broad and active; a strong free alternative to commercial catalogs."],
["Atlan","Data Engineering","Paid","https://atlan.com","Active metadata platform with a consumer-grade catalog experience.","Enterprises rolling governance out to non-engineers.","Best-in-class adoption experience; premium pricing."],
["Alation","Data Engineering","Paid","https://www.alation.com","Enterprise data catalog with search, governance and stewardship workflows.","Large, regulated organisations with formal stewardship.","Mature and thorough; implementation is a programme, not a weekend."],
["Collibra","Data Engineering","Paid","https://www.collibra.com","Governance-first platform for policies, privacy and data intelligence.","Heavily regulated industries — banking, insurance, pharma.","Governance depth is unmatched; engineers may find it heavy."],
["Microsoft Purview","Data Engineering","Paid","https://learn.microsoft.com/en-us/purview/","Microsoft's governance service across Azure, Microsoft 365 and beyond.","Microsoft-centric estates needing one governance pane.","Natural fit in Azure shops; less compelling outside them."],
["Immuta","Security","Paid","https://www.immuta.com","Data access governance: fine-grained policies enforced across platforms.","Organisations with strict row and column access requirements.","Policy-as-code access control done properly; enterprise sale."],
["HashiCorp Vault","Security","Freemium","https://developer.hashicorp.com/vault","Secrets management for credentials, tokens and encryption keys.","Any platform team managing database and API credentials.","Stop putting warehouse passwords in plain text — this is the fix."],
["Privacera","Security","Paid","https://privacera.com","Unified data security and access governance across clouds.","Multi-cloud estates needing consistent access policies.","Strong Ranger heritage; evaluate against Immuta for your platforms."],
["Tableau","Business & Finance","Paid","https://www.tableau.com","Enterprise BI with deep visual analytics and a huge user community.","Analyst teams building rich, exploratory dashboards.","Still the visualisation benchmark; licensing needs active management."],
["Power BI","Business & Finance","Paid","https://powerbi.microsoft.com","Microsoft's BI platform, bundled naturally into Microsoft 365 estates.","Organisations standardised on Microsoft.","Hard to beat on price inside M365; modelling discipline still required."],
["Looker","Business & Finance","Paid","https://cloud.google.com/looker","Governed BI with LookML semantic modelling on top of the warehouse.","Companies wanting one governed metrics layer for BI.","LookML is a real semantic layer; the investment is real too."],
["Metabase","Business & Finance","Freemium","https://www.metabase.com","Friendly open-source BI anyone can self-serve from, no SQL required.","Startups and internal reporting without a BI team.","Fastest path from database to shared dashboard that exists."],
["Apache Superset","Business & Finance","Open source","https://superset.apache.org","Open-source BI with rich charts and a SQL lab.","Teams wanting open BI with a semantic layer via dbt or Cube.","Powerful and free; you own the hosting and upgrades."],
["Evidence","Business & Finance","Open source","https://evidence.dev","Reports and dashboards as code, written in Markdown and SQL.","Analysts who want BI in Git next to their dbt project.","BI-as-code done elegantly; best for report-style outputs."],
["Lightdash","Business & Finance","Freemium","https://www.lightdash.com","BI built directly on your dbt project and its metrics.","dbt teams wanting BI without redefining metrics.","Your dbt models become the semantic layer — very little duplication."],
["LangChain","AI Tools","Open source","https://www.langchain.com","Framework for building LLM applications, agents and RAG pipelines.","Teams prototyping and shipping LLM features in Python.","Fastest way to a working agent; pin versions, the API moves quickly."],
["Pinecone","AI Tools","Freemium","https://www.pinecone.io","Managed vector database for embeddings, search and RAG retrieval.","Production RAG without running your own vector store.","Zero-ops vectors; compare against pgvector before paying for simple cases."],
["MLflow","AI Tools","Open source","https://mlflow.org","Open platform for experiment tracking, model registry and deployment.","ML teams needing experiment and model lifecycle management.","The open standard for tracking; pairs naturally with Databricks."],
["Feast","AI Tools","Open source","https://feast.dev","Open-source feature store for serving ML features consistently.","Teams fighting training-serving skew in production ML.","Solves a real problem; only adopt once features are reused across models."],
["Weights & Biases","AI Tools","Freemium","https://wandb.ai","Experiment tracking, evaluation and model management platform.","ML and LLM teams that live in training runs and evals.","Beloved by practitioners; the LLM eval tooling is catching up fast."],
["Hugging Face","AI Tools","Freemium","https://huggingface.co","The hub for open models, datasets and Spaces demos.","Anyone evaluating or fine-tuning open-weight models.","Start every open-model question here; check licences before commercial use."],
["Terraform","Developer","Freemium","https://developer.hashicorp.com/terraform","Infrastructure as code for provisioning data platforms declaratively.","Platform teams managing warehouses, buckets and roles as code.","The IaC default — Snowflake and dbt Cloud resources included."],
["Docker","Developer","Freemium","https://www.docker.com","Containers for packaging pipelines, tools and local development environments.","Every engineer, for reproducible local stacks.","Pin your Airflow and dbt environments in containers and end works-on-my-machine."],
["Kubernetes","Developer","Open source","https://kubernetes.io","Container orchestration for running data services at scale.","Platform teams running Airflow, Spark or streaming on their own infra.","Powerful and complex; use managed services until scale forces your hand."],
["GitHub Actions","Developer","Freemium","https://github.com/features/actions","CI/CD built into GitHub for testing and deploying data code.","Teams already on GitHub for dbt, SQL and pipeline code.","Run sqlfluff, dbt tests and slim CI on every pull request — cheap insurance."],
["Pulumi","Developer","Freemium","https://www.pulumi.com","Infrastructure as code in Python, TypeScript and other real languages.","Teams that prefer general-purpose languages over HCL.","Great fit for Python-first data platform teams."]
];
var activeTool=null;
var toolQuery="";
function esc(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");}
var I18N={en:{tagline:"Data-stack toolkit",pageTitle:"Stackpile",navHome:"Home",navAll:"All tools",navDir:"Directory",navRes:"Research",navSettings:"Settings",searchPh:"Search the pile…",heroH:"Every tool in your data stack, <span class=\"hl\">one pile.</span>",universalDrop:"Universal drop",dropTitle:"Drop anything",dropSub:"We’ll figure out what it is.",chooseFile:"Choose file",pasteBtn:"Paste",localNote:"Nothing leaves this device, except in BYOK AI tools you connect",quickActions:"Quick actions",mostUsed:"Most used",commonTasks:"Common tasks",categories:"Categories",toolsCount:"{n} tools",allToolsN:"All {n} tools →",featured:"Featured",popular:"Popular",filterPh:"Filter tools in this category…",sortRecommended:"Recommended",sortPopular:"Popular",sortRecent:"Recently used",sortAZ:"A–Z",privacyH:"Private by design",privacy1:"Nothing is uploaded — every tool runs on this device, in this tab, except BYOK AI tools you connect with your own key.",privacy2:"No Stackpile account, and your files and text are never tracked or logged by Stackpile. In a BYOK AI tool, your content goes to the provider you chose, under its terms.",privacy3:"Favorites, recents and settings are remembered in this browser only — nothing is sent anywhere, and Clear data in Settings wipes them.",faqH:"Questions",faq1q:"Is Stackpile really free?",faq1a:"Yes. Tools run in your browser, so there is no Stackpile server bill to pass on — no account, no watermark, no per-file limits. BYOK AI tools use your own provider key, so any provider charges are on your provider account.",faq2q:"Where do my files go?",faq2a:"Nowhere, for almost every tool: files are processed on your device and never uploaded. The named exceptions: BYOK AI tools send your content from your browser directly to the AI provider you chose, with your own key; P2P rooms send files directly to people you invite; and HTML to PDF can fetch a web address you paste, which makes your browser contact that site directly (no cookies or login sent). Stackpile never sees any of it.",faq3q:"Why do some AI tools download a model first?",faq3a:"The on-device AI tools run open models on your device: the first run downloads the model — its size is stated on the tool — and after that it works in the tab, offline. The BYOK AI tools download no model; they call a provider you choose, with your own key, when you press Run.",faq4q:"Can I use Stackpile offline?",faq4a:"Once the page has loaded, most tools keep working without a connection, because everything runs locally. On-device AI tools need their one-time model download first, and Markdown maths and diagrams download their open-source rendering engines only when a document uses them; your files still never leave the device. BYOK AI tools need a connection, because they call your chosen provider.",faq5q:"Which tools are partial?",faq5a:"A few say “Partial” on the tool itself — video conversion re-encodes in real time, and PDF to Word rebuilds headings, tables and images as a clean re-layout rather than an exact photocopy. Scanned pages are read by the in-tool OCR fallback in PDF to Word, PDF to Excel and Extract Text, up to 20 scanned pages per run. Each tool is labelled on its own page where a limit applies.",footFav:"Favorites",footRecent:"Recent",back:"← Back",inputL:"Input",outputL:"Output",runBtn:"Run",runningL:"Running…",loadSample:"Load sample",clearBtn:"Clear",copyOutput:"Copy output",downloadOutput:"Download output",howToUse:"How to use",howInput:"Input",howOutput:"Output",howCopy:"Copy",howCopied:"Copied ✓",howT1:"Paste or type your input in the Input box — or tap “Load sample” to start from the built-in example.",howT2:"Press “Run” (or Ctrl+Enter). Everything runs locally in your browser.",howT3:"Read the result in the Output box.",howT4:"Tap “Copy output” to copy it, or “Download output” to save it as a text file.",howW1:"Use the controls in the panel above — this tool is live and interactive, there is no Run step.",howW2:"Anything it produces (a file, a preview, a timer) updates right there in the panel.",howW3:"Where the tool offers a download, the button appears in the panel or in the Download bar under it.",howI1:"Choose an image with the picker above, or drag & drop it onto this panel.",howI2:"Set the options the tool shows (max width, quality).",howI3:"Press the Run button — the image is processed on your device, never uploaded.",howI4:"The result appears in the panel with its own “Download” button — tap it to save.",howF1:"Choose the file(s) with the picker above, or drag & drop them onto this panel.",howF1multi:" This tool accepts multiple files.",howF2:"Set any options the tool shows — they appear under the picker.",howF3:"Press the Run button. Processing happens on your device; nothing is uploaded.",howF4:"When it finishes, tap the “⬇ Download …” button in the Download bar under the panel to save your file.",howInText:"Text typed or pasted into the Input box.",howInTextSample:" This tool opens with a sample already loaded and run.",howOutText:"Text in the Output box — copy it, or download it as a .txt file.",howInWidget:"Whatever the panel asks for — text, files, or just the on-screen controls.",howOutWidget:"A live result in the panel — a preview, a timer, or a downloadable file.",howInImage:"One image file from your device (PNG, JPG, WebP and the other formats your browser can open).",howOutImage:"A processed image, previewed in the panel, saved with the Download button under the preview.",howInFile:"File(s) from your device",howAccepts:" — accepts: ",howAnyType:" — any file type",howOutPdf:"A new PDF file, delivered by the tap-to-download button in the Download bar under the panel.",howOutFile:"A processed file, delivered by the tap-to-download button in the Download bar under the panel; some tools also show a report in the result area.",howExSample:"Example — the sample this tool works with",howBuilt:"How it is built",howCode:"The code this tool runs",howSampleIn:"— Sample input —",howOutputMark:"— Output —",howNoInput:"(no input needed — this tool works from its options alone)",howNoSample:"(paste your own input — this tool has no built-in sample)",howPressRun:"(press Run — the result appears here and in the Output box)",chooseImageL:"Choose an image — or drag & drop it onto this panel",chooseFilesL:"Choose file(s) — or drag & drop them onto this panel",maxWidthL:"Max width (px)",qualityL:"JPEG quality",dlReady:"Your file is ready — tap Download to save it:",libTitle:"Your library",libDesc:"Tools you opened recently and tools you starred — remembered in this browser on this device. On a shared device, clear them in Settings before handing it over.",recentH:"Recent",favH:"Favorites",libEmptyRecent:"Nothing yet — tools you open will show up here.",libEmptyFav:"Nothing pinned yet — tap the star on any tool to keep it here.",wbHeadSub:"{n} tools — pick one and run it here",dirHeadSub:"{n} data-stack tools",settingsDesc:"Saved in this browser on this device — they survive a reload. On a shared device, anyone using this browser profile can see them; Clear data below removes everything.",setThemeH:"Theme",setThemeSub:"Cream is the classic Stackpile look; Dark rests your eyes at night.",themeCream:"Cream",themeDark:"Dark",setDefCatH:"Default category",setDefCatSub:"Open the workbench at this category’s first tool.",defCatOpt:"Workbench default (JSON Formatter)",setImgQH:"Image download quality",setImgQSub:"Default JPEG quality used by the image tools.",imgQ60:"60% — smallest files",imgQ80:"80% — balanced",imgQ92:"92% — best quality",setAiH:"On-device AI models",setAiSub:"AI tools download their model the first time they run. Auto lets a tool start downloading as soon as it opens with its sample; On Run waits until you press Run.",aiAutoL:"Auto",aiManualL:"On Run only",setFavH:"Favorites",setFavSub:"Clear every tool you pinned as a favorite.",setRecentH:"Recent",setRecentSub:"Clear the list of tools you opened recently.",clearFavBtn:"Clear favorites",clearRecentBtn:"Clear recent",footerText:"Snowflake credit prices vary by edition and region — the calculator uses the per-credit price you enter.",priceAny:"Any pricing",priceOpen:"Open source",priceFree:"Free tier",pricePaid:"Paid",priceFreemium:"Freemium",allCats:"All categories",dirEmptyT:"No directory tools match — try a different search or category.",useInHouse:"Use in-house →",bestFor:"Best for:",noMatch:"No utility matches.",catPrefix:"Category: ",chooseFirst:"Choose a file first.",chooseImageFirst:"Choose an image first.",selectedMsg:"Selected: {names} — now press Run.",doneMsg:"Done.",copiedMsg:"Output copied.",nothingCopy:"Nothing to copy yet — run the tool first.",nothingDl:"Nothing to download yet — run the tool first.",sampleNone:"This tool has no sample — paste your own input above, or just press Run if it works from the options alone.",aiSampleNote:"Sample loaded. Model downloads are set to “On Run only” in Settings — press Run when you are ready to download this tool’s model.",dzDrag:"Drag & drop file(s) here, or",dzBrowse:"Browse",dzPaste:"Paste",dzClear:"Clear",dzDone:"Done — your result is ready below.",dzWorking:"Working…",pressCtrlV:"Press Ctrl+V to paste",langLabel:"Language",langNote:"Headings, buttons and categories switch to the language you pick, and your choice is remembered in this browser. Interface, tool names and descriptions switch instantly in Hindi, Telugu and Spanish; full article text uses the one-time on-device model download. Results a tool produces stay as they are. For translating text itself, use the language tools:",langModalTitle:"Choose your language",langSearchPh:"Search languages…",langModalNote:"Headings, buttons and categories switch to the language you pick, and your choice is remembered in this browser. Interface, tool names and descriptions switch instantly in Hindi, Telugu and Spanish; full article text uses the one-time on-device model download. Tool results stay as they are.",imgCompress:"Compress image",imgBase64:"Convert to Base64",imgConvert:"Convert image",imgResize:"Resize image",imgGrayscale:"Convert to greyscale",imgRotate:"Rotate image",imgFlip:"Flip image",imgPalette:"Extract palette",imgWebp:"Convert to WebP",imgCropSq:"Crop to square",imgInvert:"Invert colours",imgMeme:"Make meme",imgApply:"Apply edits",imgFrameShot:"Frame screenshot",imgSocial:"Make social image",imgFrameDevice:"Frame in device",imgRedact:"Redact region",imgPixelate:"Pixelate image",imgSharpen:"Sharpen image",imgRound:"Round corners",imgBmp:"Convert to BMP",imgAscii:"Make ASCII art",imgSplit:"Split into tiles"}};
var CUR_LANG="en";
var TOOL_I18N={};
var LANGS=[
  {code:"en",native:"English",en:"English"},
  {code:"es",native:"Español",en:"Spanish"},
  {code:"fr",native:"Français",en:"French"},
  {code:"de",native:"Deutsch",en:"German"},
  {code:"hi",native:"हिन्दी",en:"Hindi"},
  {code:"te",native:"తెలుగు",en:"Telugu"},
  {code:"ja",native:"日本語",en:"Japanese"}
];
var CAT_I18N={
es:{"Data & Formats":["Datos y formatos","Convierte, limpia, perfila e inspecciona JSON, CSV, YAML y compañía."],"Data Engineering":["Ingeniería de datos","Generadores y calculadoras para dbt, Airflow, SodaCL, PySpark, Kafka, Snowflake y el resto del stack moderno: solo pipelines, nada genérico."],"SQL & Databases":["SQL y bases de datos","Formatea, valida, convierte y construye SQL, más las cadenas de conexión para ejecutarlo contra una base de datos real."],"Developer":["Desarrollo","Utilidades diarias para desarrolladores: codificar, decodificar, generar, probar, programar."],"Text":["Texto","Cuenta, limpia, convierte y compara texto."],"Images":["Imágenes","Comprime, convierte, redimensiona y edita imágenes en el navegador."],"Media":["Multimedia","Herramientas de audio y vídeo que nunca suben tus archivos."],"Files":["Archivos","Inspecciona, convierte y maneja archivos de todo tipo."],"PDF":["PDF","Fusiona, divide, protege y transforma PDF: todo en el dispositivo."],"Security":["Seguridad","Hashes, contraseñas, tokens y ayudas de cifrado."],"Design":["Diseño","Colores, degradados y generadores de CSS."],"Social & Marketing":["Social y marketing","Tamaños, textos y recursos para publicaciones sociales."],"Business & Finance":["Negocios y finanzas","Facturas, recibos y las cuentas detrás: préstamos, intereses, impuestos y rendimientos."],"Utilities":["Utilidades","Pequeñas herramientas que ahorran pequeños minutos, cada día."],"Medical Coding":["Codificación médica","Referencia ICD-10-CM, ICD-10-PCS y HCPCS para codificadores en activo: datos oficiales de CMS/CDC, con versión en cada resultado, sin datos de pacientes, nunca."],"AI Tools":["Herramientas de IA","Modelos abiertos que funcionan en el dispositivo: nada de lo que escribes sale de la pestaña."]},
fr:{"Data & Formats":["Données et formats","Convertissez, nettoyez, profilez et inspectez JSON, CSV, YAML et compagnie."],"Data Engineering":["Ingénierie des données","Générateurs et calculateurs pour dbt, Airflow, SodaCL, PySpark, Kafka, Snowflake et le reste de la stack moderne — des pipelines uniquement, rien de générique."],"SQL & Databases":["SQL et bases de données","Formatez, validez, convertissez et construisez du SQL — plus les chaînes de connexion pour l’exécuter contre une vraie base de données."],"Developer":["Développement","Utilitaires quotidiens pour développeurs — encoder, décoder, générer, tester, planifier."],"Text":["Texte","Comptez, nettoyez, convertissez et comparez du texte."],"Images":["Images","Compressez, convertissez, redimensionnez et modifiez des images dans le navigateur."],"Media":["Médias","Outils audio et vidéo qui ne téléversent jamais vos fichiers."],"Files":["Fichiers","Inspectez, convertissez et manipulez des fichiers de toutes sortes."],"PDF":["PDF","Fusionnez, divisez, protégez et transformez des PDF — tout sur l’appareil."],"Security":["Sécurité","Hachages, mots de passe, jetons et aides au chiffrement."],"Design":["Design","Couleurs, dégradés et générateurs CSS."],"Social & Marketing":["Social et marketing","Formats, légendes et ressources pour les publications sociales."],"Business & Finance":["Affaires et finance","Factures, reçus et les calculs derrière — prêts, intérêts, impôts et rendements."],"Utilities":["Utilitaires","De petits outils qui font gagner de petites minutes, chaque jour."],"Medical Coding":["Codage médical","Référence ICD-10-CM, ICD-10-PCS et HCPCS pour les codeurs en activité — données officielles CMS/CDC, version indiquée sur chaque résultat, aucune donnée patient, jamais."],"AI Tools":["Outils d’IA","Des modèles ouverts qui tournent sur l’appareil — rien de ce que vous tapez ne quitte l’onglet."]},
de:{"Data & Formats":["Daten & Formate","JSON, CSV, YAML und Freunde konvertieren, bereinigen, profilieren und prüfen."],"Data Engineering":["Data Engineering","Generatoren und Rechner für dbt, Airflow, SodaCL, PySpark, Kafka, Snowflake und den Rest des modernen Stacks — nur Pipelines, nichts Generisches."],"SQL & Databases":["SQL & Datenbanken","SQL formatieren, validieren, konvertieren und bauen — plus die Verbindungszeichenfolgen, um es gegen eine echte Datenbank auszuführen."],"Developer":["Entwickler","Alltägliche Entwickler-Werkzeuge — kodieren, dekodieren, generieren, testen, planen."],"Text":["Text","Text zählen, bereinigen, konvertieren und vergleichen."],"Images":["Bilder","Bilder im Browser komprimieren, konvertieren, skalieren und bearbeiten."],"Media":["Medien","Audio- und Video-Werkzeuge, die Ihre Dateien nie hochladen."],"Files":["Dateien","Dateien jeder Art prüfen, konvertieren und handhaben."],"PDF":["PDF","PDFs zusammenführen, teilen, schützen und umwandeln — alles auf dem Gerät."],"Security":["Sicherheit","Hashes, Passwörter, Token und Verschlüsselungshelfer."],"Design":["Design","Farben, Farbverläufe und CSS-Generatoren."],"Social & Marketing":["Social & Marketing","Größen, Texte und Assets für Social Posts."],"Business & Finance":["Business & Finanzen","Rechnungen, Belege und die Geldrechnung dahinter — Kredite, Zinsen, Steuern und Renditen."],"Utilities":["Werkzeuge","Kleine Werkzeuge, die jeden Tag kleine Minuten sparen."],"Medical Coding":["Medizinische Kodierung","ICD-10-CM-, ICD-10-PCS- und HCPCS-Referenz für arbeitende Kodierer — offizielle CMS/CDC-Daten, versionsgestempelt auf jedem Ergebnis, keine Patientendaten, niemals."],"AI Tools":["KI-Werkzeuge","Offene Modelle, die auf dem Gerät laufen — nichts, was Sie tippen, verlässt den Tab."]},
hi:{"Data & Formats":["डेटा और फ़ॉर्मैट","JSON, CSV, YAML और उनके साथियों को बदलें, साफ़ करें, प्रोफ़ाइल करें और जांचें।"],"Data Engineering":["डेटा इंजीनियरिंग","dbt, Airflow, SodaCL, PySpark, Kafka, Snowflake और बाकी आधुनिक स्टैक के लिए जेनरेटर और कैलकुलेटर — सिर्फ़ पाइपलाइन, कुछ भी सामान्य नहीं।"],"SQL & Databases":["SQL और डेटाबेस","SQL को फ़ॉर्मैट, सत्यापित, परिवर्तित और बनाएं — साथ में असली डेटाबेस पर चलाने के लिए कनेक्शन स्ट्रिंग।"],"Developer":["डेवलपर","रोज़मर्रा की डेवलपर उपयोगिताएं — एनकोड, डिकोड, जेनरेट, टेस्ट, शेड्यूल।"],"Text":["टेक्स्ट","टेक्स्ट गिनें, साफ़ करें, बदलें और तुलना करें।"],"Images":["छवियां","ब्राउज़र में छवियां संपीड़ित, परिवर्तित, आकार बदलें और संपादित करें।"],"Media":["मीडिया","ऑडियो और वीडियो टूल जो आपकी फ़ाइलें कभी अपलोड नहीं करते।"],"Files":["फ़ाइलें","हर तरह की फ़ाइलों की जांच, रूपांतरण और प्रबंधन।"],"PDF":["PDF","PDF को मर्ज, स्प्लिट, सुरक्षित और रूपांतरित करें — सब डिवाइस पर।"],"Security":["सुरक्षा","हैश, पासवर्ड, टोकन और एन्क्रिप्शन सहायक।"],"Design":["डिज़ाइन","रंग, ग्रेडिएंट और CSS जेनरेटर।"],"Social & Marketing":["सोशल और मार्केटिंग","सोशल पोस्ट के लिए आकार, कैप्शन और एसेट।"],"Business & Finance":["व्यापार और वित्त","चालान, रसीदें और उनके पीछे का पैसा-हिसाब — ऋण, ब्याज, कर और रिटर्न।"],"Utilities":["उपयोगिताएं","छोटे टूल जो हर दिन छोटे मिनट बचाते हैं।"],"Medical Coding":["मेडिकल कोडिंग","कार्यरत कोडर्स के लिए ICD-10-CM, ICD-10-PCS और HCPCS संदर्भ — आधिकारिक CMS/CDC डेटा, हर परिणाम पर संस्करण-मुहर, कोई मरीज़ डेटा नहीं, कभी नहीं।"],"AI Tools":["AI टूल","डिवाइस पर चलने वाले ओपन मॉडल — आप जो टाइप करते हैं वह टैब से बाहर नहीं जाता।"]},
te:{"Data & Formats":["డేటా & ఫార్మాట్‌లు","JSON, CSV, YAML మరియు వాటి స్నేహితులను మార్చండి, శుభ్రం చేయండి, ప్రొఫైల్ చేయండి మరియు తనిఖీ చేయండి."],"Data Engineering":["డేటా ఇంజినీరింగ్","dbt, Airflow, SodaCL, PySpark, Kafka, Snowflake మరియు మిగతా ఆధునిక స్టాక్ కోసం జనరేటర్లు మరియు కాలిక్యులేటర్లు — పైప్‌లైన్లు మాత్రమే, సాధారణమైనది ఏదీ కాదు."],"SQL & Databases":["SQL & డేటాబేస్‌లు","SQLను ఫార్మాట్ చేయండి, ధృవీకరించండి, మార్చండి మరియు నిర్మించండి — అలాగే నిజమైన డేటాబేస్‌పై నడపడానికి కనెక్షన్ స్ట్రింగ్‌లు."],"Developer":["డెవలపర్","రోజువారీ డెవలపర్ యుటిలిటీలు — ఎన్‌కోడ్, డీకోడ్, జనరేట్, టెస్ట్, షెడ్యూల్."],"Text":["టెక్స్ట్","టెక్స్ట్‌ను లెక్కించండి, శుభ్రం చేయండి, మార్చండి మరియు పోల్చండి."],"Images":["చిత్రాలు","బ్రౌజర్‌లో చిత్రాలను కుదించండి, మార్చండి, పరిమాణం మార్చండి మరియు సవరించండి."],"Media":["మీడియా","మీ ఫైళ్ళను ఎప్పుడూ అప్‌లోడ్ చేయని ఆడియో మరియు వీడియో టూల్స్."],"Files":["ఫైళ్ళు","అన్ని రకాల ఫైళ్ళను తనిఖీ చేయండి, మార్చండి మరియు నిర్వహించండి."],"PDF":["PDF","PDFలను విలీనం చేయండి, విభజించండి, రక్షించండి మరియు మార్చండి — అన్నీ పరికరంలోనే."],"Security":["భద్రత","హ్యాష్‌లు, పాస్‌వర్డ్‌లు, టోకెన్‌లు మరియు ఎన్‌క్రిప్షన్ సహాయకులు."],"Design":["డిజైన్","రంగులు, గ్రేడియంట్లు మరియు CSS జనరేటర్లు."],"Social & Marketing":["సోషల్ & మార్కెటింగ్","సోషల్ పోస్ట్‌ల కోసం పరిమాణాలు, క్యాప్షన్‌లు మరియు ఆస్తులు."],"Business & Finance":["వ్యాపారం & ఆర్థికం","ఇన్‌వాయిస్‌లు, రసీదులు మరియు వాటి వెనుక ఉన్న డబ్బు లెక్కలు — రుణాలు, వడ్డీ, పన్ను మరియు రాబడి."],"Utilities":["యుటిలిటీలు","ప్రతిరోజూ చిన్న నిమిషాలను ఆదా చేసే చిన్న టూల్స్."],"Medical Coding":["మెడికల్ కోడింగ్","పనిచేస్తున్న కోడర్ల కోసం ICD-10-CM, ICD-10-PCS మరియు HCPCS రిఫరెన్స్ — అధికారిక CMS/CDC డేటా, ప్రతి ఫలితంపై వెర్షన్ స్టాంప్, రోగి డేటా ఎప్పుడూ లేదు."],"AI Tools":["AI టూల్స్","పరికరంలో నడిచే ఓపెన్ మోడల్స్ — మీరు టైప్ చేసేది ట్యాబ్‌ను వదలదు."]},
ja:{"Data & Formats":["データと形式","JSON、CSV、YAMLなどを変換、クリーン、プロファイル、検査します。"],"Data Engineering":["データエンジニアリング","dbt、Airflow、SodaCL、PySpark、Kafka、Snowflakeなどモダンスタック向けのジェネレーターと計算機 — パイプライン専用、汎用品なし。"],"SQL & Databases":["SQLとデータベース","SQLの整形、検証、変換、構築 — さらに実際のデータベースで実行するための接続文字列。"],"Developer":["開発者","日常の開発者ユーティリティ — エンコード、デコード、生成、テスト、スケジュール。"],"Text":["テキスト","テキストを数え、クリーンし、変換し、比較します。"],"Images":["画像","ブラウザで画像を圧縮、変換、リサイズ、編集します。"],"Media":["メディア","ファイルを決してアップロードしない音声・動画ツール。"],"Files":["ファイル","あらゆる種類のファイルを検査、変換、処理します。"],"PDF":["PDF","PDFを結合、分割、保護、変換 — すべて端末上で。"],"Security":["セキュリティ","ハッシュ、パスワード、トークン、暗号化ヘルパー。"],"Design":["デザイン","色、グラデーション、CSSジェネレーター。"],"Social & Marketing":["ソーシャルとマーケティング","ソーシャル投稿のためのサイズ、キャプション、アセット。"],"Business & Finance":["ビジネスと金融","請求書、領収書、そしてその裏側のお金の計算 — ローン、利息、税金、リターン。"],"Utilities":["ユーティリティ","毎日小さな時間を節約する小さなツール。"],"Medical Coding":["医療コーディング","現役コーダー向けのICD-10-CM、ICD-10-PCS、HCPCSリファレンス — 公式CMS/CDCデータ、すべての結果にバージョン表示、患者データは一切なし。"],"AI Tools":["AIツール","端末上で動作するオープンモデル — 入力したものがタブを離れることはありません。"]}
};
/* Hybrid dictionaries (15 Dec 2026): categories added after the first
   CAT_I18N pass, so every one of the 27 categories switches instantly
   in hi/te/es instead of falling back to English. */
Object.assign(CAT_I18N.hi,{
"Agent Skills":["एजेंट स्किल्स","AI कोडिंग एजेंटों के लिए वर्कफ़्लो स्किल्स — डेटा-इंजीनियरिंग पैक, प्रीसेट और स्टार्टर पैक, यहीं देखें और बंडल करें।"],
"Civil & Construction":["सिविल और निर्माण","सिविल इंजीनियरों के लिए अनुमान, स्टील, प्लॉट और साइट कैलकुलेटर — आपकी दरों पर मात्रा और लागत, IS संदर्भ के साथ, केवल प्रारंभिक।"],
"Computer Science":["कंप्यूटर साइंस","ऑपरेटिंग सिस्टम, नेटवर्क, डेटाबेस, कंपाइलर और एल्गोरिद्म — हर चरण दिखाने वाले सिम्युलेटर और सॉल्वर, CSE छात्रों और इंटरव्यू तैयारी के लिए।"],
"Electrical Engineering":["इलेक्ट्रिकल इंजीनियरिंग","सर्किट, AC पावर, मोटर, ट्रांसफ़ॉर्मर, केबल साइज़िंग और अर्थिंग — मान्यताओं और सुरक्षा अस्वीकरण के साथ पूरे हिसाब।"],
"IT & Workplace":["IT और कार्यस्थल","रोज़मर्रा के IT काम — HAR और लॉग ट्राइएज, इंसिडेंट, PR, मीटिंग, क्लाउड लागत, सुरक्षा और करियर टूल। डिवाइस पर, सीक्रेट छिपे हुए।"],
"Money":["पैसा","भारतीय पैसा-हिसाब — टैक्स, बचत योजनाएँ, ऋण और रोज़ का बजट, हर उत्तर पर दरें लिखी हुईं।"],
"Health":["स्वास्थ्य","रोज़मर्रा के स्वास्थ्य नंबर — प्रोटीन, पानी, हार्ट-रेट ज़ोन और बहुत कुछ। केवल संदर्भ सीमाएँ, कभी निदान नहीं।"],
"Students":["छात्र","पढ़ाई, नोट्स, फ़्लैशकार्ड और परीक्षा की तैयारी के टूल — सब डिवाइस पर।"],
"Productivity":["उत्पादकता","दिन को चलाए रखने वाले छोटे टूल — टाइमर, अलार्म, सूचियाँ और काउंटर।"],
"Office":["ऑफ़िस","ब्राउज़र में Word, Excel और PowerPoint — Office दस्तावेज़ बिना अपलोड किए खोलें, बदलें और परिवर्तित करें।"],
"VLSI Design":["VLSI डिज़ाइन","STA टाइमिंग, CDC, FIFO, DFT और फ़्लोरप्लान के पहले-चरण अनुमान, मान्यताओं के साथ — साइन-ऑफ़ नहीं।"]});
Object.assign(CAT_I18N.te,{
"Agent Skills":["ఏజెంట్ స్కిల్స్","AI కోడింగ్ ఏజెంట్ల కోసం వర్క్‌ఫ్లో స్కిల్స్ — డేటా-ఇంజినీరింగ్ ప్యాక్, ప్రీసెట్లు మరియు స్టార్టర్ ప్యాక్‌లు, ఇక్కడే చూడండి, బండిల్ చేయండి."],
"Civil & Construction":["సివిల్ & నిర్మాణం","సివిల్ ఇంజినీర్ల కోసం అంచనా, స్టీల్, ప్లాట్ మరియు సైట్ కాలిక్యులేటర్లు — మీ రేట్లతో పరిమాణాలు మరియు ఖర్చులు, IS సూచనలతో, ప్రాథమికం మాత్రమే."],
"Computer Science":["కంప్యూటర్ సైన్స్","ఆపరేటింగ్ సిస్టమ్స్, నెట్‌వర్క్‌లు, డేటాబేస్‌లు, కంపైలర్లు మరియు అల్గోరిథమ్‌లు — ప్రతి దశ చూపించే సిమ్యులేటర్లు మరియు సాల్వర్లు, CSE విద్యార్థులు మరియు ఇంటర్వ్యూ సన్నద్ధత కోసం."],
"Electrical Engineering":["ఎలక్ట్రికల్ ఇంజినీరింగ్","సర్క్యూట్లు, AC పవర్, మోటార్లు, ట్రాన్స్‌ఫార్మర్లు, కేబుల్ సైజింగ్ మరియు ఎర్తింగ్ — ఊహలు మరియు భద్రతా హెచ్చరికలతో పూర్తి లెక్కలు."],
"IT & Workplace":["IT & కార్యాలయం","రోజువారీ IT పనులు — HAR మరియు లాగ్ ట్రయేజ్, ఇన్సిడెంట్లు, PRలు, మీటింగ్‌లు, క్లౌడ్ ఖర్చు, భద్రత మరియు కెరీర్ టూల్స్. పరికరంలోనే, రహస్యాలు దాచబడి."],
"Money":["డబ్బు","భారతీయ డబ్బు లెక్కలు — పన్ను, పొదుపు పథకాలు, రుణాలు మరియు రోజువారీ బడ్జెట్లు, ప్రతి సమాధానంపై రేట్లు రాసి ఉంటాయి."],
"Health":["ఆరోగ్యం","రోజువారీ ఆరోగ్య సంఖ్యలు — ప్రోటీన్, నీరు, హార్ట్-రేట్ జోన్‌లు మరియు మరిన్ని. సూచన పరిధులు మాత్రమే, ఎప్పుడూ నిర్ధారణ కాదు."],
"Students":["విద్యార్థులు","చదువు, నోట్స్, ఫ్లాష్‌కార్డులు మరియు పరీక్ష సన్నద్ధత కోసం టూల్స్ — అన్నీ పరికరంలోనే."],
"Productivity":["ఉత్పాదకత","రోజును ముందుకు నడిపించే చిన్న టూల్స్ — టైమర్లు, అలారమ్‌లు, జాబితాలు మరియు కౌంటర్లు."],
"Office":["ఆఫీస్","బ్రౌజర్‌లో Word, Excel మరియు PowerPoint — Office పత్రాలను అప్‌లోడ్ చేయకుండా తెరవండి, సవరించండి, మార్చండి."],
"VLSI Design":["VLSI డిజైన్","STA టైమింగ్, CDC, FIFO, DFT మరియు ఫ్లోర్‌ప్లాన్ మొదటి-దశ అంచనాలు, ఊహలతో — సైన్-ఆఫ్ కాదు."]});
Object.assign(CAT_I18N.es,{
"Agent Skills":["Habilidades de agentes","Habilidades de flujo de trabajo para agentes de código con IA: el paquete de ingeniería de datos, ajustes y paquetes iniciales, para explorar y agrupar aquí."],
"Civil & Construction":["Civil y construcción","Calculadoras de estimación, acero, parcelas y obra para ingenieros civiles: cantidades y costes a tus precios, con referencias IS, solo preliminares."],
"Computer Science":["Informática","Sistemas operativos, redes, bases de datos, compiladores y algoritmos: simuladores y solucionadores con cada paso, para estudiantes e entrevistas."],
"Electrical Engineering":["Ingeniería eléctrica","Circuitos, potencia CA, motores, transformadores, dimensionado de cables y puesta a tierra: cálculos completos con supuestos y avisos de seguridad."],
"IT & Workplace":["IT y trabajo","El día a día de IT: triaje de HAR y registros, incidentes, PR, reuniones, coste en la nube, seguridad y carrera. En el dispositivo, secretos ocultos."],
"Money":["Dinero","Cuentas de dinero de la India: impuestos, esquemas de ahorro, préstamos y presupuestos diarios, con las tasas en cada respuesta."],
"Health":["Salud","Números de salud cotidianos: proteína, agua, zonas de frecuencia cardíaca y más. Solo rangos de referencia, nunca un diagnóstico."],
"Students":["Estudiantes","Herramientas para estudiar, notas, tarjetas y preparación de exámenes, todo en el dispositivo."],
"Productivity":["Productividad","Pequeñas herramientas que mantienen el día en marcha: temporizadores, alarmas, listas y contadores."],
"Office":["Oficina","Word, Excel y PowerPoint en el navegador: abre, edita y convierte documentos de Office sin subirlos."],
"VLSI Design":["Diseño VLSI","Estimaciones de primer paso de temporización STA, CDC, FIFO, DFT y floorplan, con supuestos: no es sign-off."]});
function tStr(k){var d=(typeof I18N!=="undefined"&&I18N[CUR_LANG])||null;if(d&&d[k])return d[k];var e=(typeof I18N!=="undefined"&&I18N.en)||{};return e[k]||k;}
function toolI18nEntry(t){if(CUR_LANG==="en")return null;var d=TOOL_I18N[CUR_LANG];return d?d[t.id]||null:null;}
function tName(t){var e=toolI18nEntry(t);return e?e[0]:t.name;}
function tDesc(t){var e=toolI18nEntry(t);if(e&&e[1])return e[1];return t.desc.split("—")[0].split(".")[0];}
function tCat(c){if(CUR_LANG==="en")return c;var d=CAT_I18N[CUR_LANG];return (d&&d[c])?d[c][0]:c;}
function tCatPurpose(c){if(CUR_LANG!=="en"){var d=CAT_I18N[CUR_LANG];if(d&&d[c])return d[c][1];}return CATPURPOSE[c]||("Every "+c+" tool in the pile.");}
function imgRunLabel(mode){
  var map={base64:"imgBase64",convert:"imgConvert",resize:"imgResize",grayscale:"imgGrayscale",rotate90:"imgRotate",flip:"imgFlip",palette:"imgPalette",webp:"imgWebp",cropsquare:"imgCropSq",invert:"imgInvert",meme:"imgMeme",photoeditor:"imgApply",shotstudio:"imgFrameShot",socialmaker:"imgSocial",devicemock:"imgFrameDevice",redactstudio:"imgRedact",pixelate:"imgPixelate",sharpen:"imgSharpen",roundcorners:"imgRound",bmp:"imgBmp",asciiart:"imgAscii",splitimg:"imgSplit",watermark:"imgWatermark",faviconset:"imgFavicon",blur:"imgBlur",crop42:"imgCrop",stripmeta:"imgStripMeta",fxstudio:"imgFx",cbsim:"imgCbSim",circlecrop:"imgCircle",borderframe:"imgBorder",captionbar:"imgCaption",bgremove:"imgBgRemove",sigextract:"imgSig",winframe:"imgWinFrame",socialsizes:"imgSocialSizes",browsermock:"imgBrowserMock",phonemock:"imgPhoneMock",beautify:"imgBeautify"};
  return tStr(map[mode]||"imgCompress");
}
/* Featured revamp: starting places ranked by everyday-job frequency
   (scan/merge/compress/split/convert, all-in-one workflow, image jobs,
   GST/AI/QR/UPI). Real on-device use re-ranks from here — see note. */
var MOST_USED=["scan-pdf","pdf-merge","pdf-compress","pdf-split","pdf-word","jpg-pdf","workflow-builder","image-compress","image-resize","img-bgremove","gst-invoice","ai-chatpdf-key","ai-summarize","qr-code","upi-qr","password","pdf-sign","resume-builder","json-format","sql-format"];
var MU_WHY={
"scan-pdf":"Paper to PDF from the phone in your pocket — the everyday scan job",
"pdf-split":"Pull the pages you need out of a big PDF",
"pdf-word":"Edit a PDF's contents in Word instead of retyping it",
"jpg-pdf":"Photos and screenshots into one tidy PDF",
"workflow-builder":"Chain merge, compress, protect and more in one run",
"image-resize":"Right-size an image for the form or portal asking for it",
"img-bgremove":"Cut a subject out of its background, on-device",
"gst-invoice":"A compliant GST invoice with the tax split done for you",
"ai-chatpdf-key":"Ask questions of a long PDF with your own API key",
"ai-summarize":"The gist of a long document, summarised on-device",
"upi-qr":"A payment QR anyone can scan to pay you",
"pdf-sign":"Sign a document without printing it first",
"resume-builder":"A clean résumé, exported ready to send",
"json-format":"Pretty-print and validate JSON in one paste",
"sql-format":"Readable SQL before it goes into review",
"photo-editor":"The everyday photo fix-up — crop, light and colour in one place",
"pdf-editor":"Annotate and tidy a PDF without sending it anywhere",
"screenshot-studio":"Turns a raw screenshot into an image worth sharing",
"image-compress":"Shrinks an image before you upload or send it",
"pdf-studio":"A health report on a PDF, plus a cleaned copy",
"pdf-merge":"Combining files is the most common PDF job there is",
"pdf-compress":"Makes a heavy PDF small enough to email",
"password":"A strong password in one tap, generated on-device",
"invoice-gen":"Bill a client without hunting for a spreadsheet template",
"image-convert":"PNG, JPG and WebP conversion without an upload site",
"social-image-maker":"One image, right-sized for every platform",
"csv-studio":"Open, clean and sanity-check a CSV in seconds",
"color-full":"One colour, every format — HEX, RGB, HSL, CMYK, OKLCH",
"pdf-unlock":"Takes a password you know off your own PDF",
"qr-code":"A QR code for a link, a text or a Wi-Fi network",
"receipt-gen":"A clean receipt for a sale or an expense",
"file-info":"See what a file really is before you trust it",
"markdown-editor":"Write Markdown with the preview beside it",
"gradient":"Build a CSS gradient and copy the code",
"regex":"Test a pattern against real text before it ships"};
var MU_I18N={
en:{note:"Ranked by real use on this device — every open and every run is counted and remembered in this browser only, and nothing is ever sent anywhere. Tools you haven’t used yet keep their starting place.",
opened:"Opened {n}×",run:"run {n}×",device:"on this device"},
es:{note:"Ordenado por el uso real en este dispositivo: cada apertura y cada ejecución se cuentan solo en esta pestaña, y nunca se envía nada a ningún sitio. Las herramientas que aún no has usado mantienen su lugar inicial.",
opened:"Abierta {n}×",run:"ejecutada {n}×",device:"en este dispositivo"},
fr:{note:"Classé selon l’utilisation réelle sur cet appareil : chaque ouverture et chaque exécution sont comptées dans cet onglet uniquement, et rien n’est jamais envoyé nulle part. Les outils pas encore utilisés gardent leur place de départ.",
opened:"Ouvert {n}×",run:"exécuté {n}×",device:"sur cet appareil"},
de:{note:"Sortiert nach echter Nutzung auf diesem Gerät — jedes Öffnen und Ausführen wird nur in diesem Tab gezählt und nirgends hingesendet. Tools, die du noch nicht genutzt hast, behalten ihren Startplatz.",
opened:"{n}× geöffnet",run:"{n}× ausgeführt",device:"auf diesem Gerät"},
hi:{note:"इस डिवाइस पर असली उपयोग के हिसाब से क्रमबद्ध — हर खोलना और चलाना सिर्फ़ इसी टैब में गिना जाता है, और कुछ भी कहीं भेजा नहीं जाता। जिन टूल का आपने अभी उपयोग नहीं किया, वे अपनी शुरुआती जगह पर हैं।",
opened:"{n} बार खोला",run:"{n} बार चलाया",device:"इस डिवाइस पर"},
te:{note:"ఈ పరికరంలో నిజమైన వినియోగం ఆధారంగా క్రమబద్ధం — ప్రతి తెరవడం, ప్రతి అమలు ఈ ట్యాబ్‌లోనే లెక్కించబడుతుంది, ఏదీ ఎక్కడికీ పంపబడదు. మీరు ఇంకా వాడని టూల్స్ వాటి ప్రారంభ స్థానంలోనే ఉంటాయి.",
opened:"{n}× తెరిచారు",run:"{n}× అమలు చేశారు",device:"ఈ పరికరంలో"},
ja:{note:"このデバイスでの実際の使用回数で並べています — 開いた回数と実行した回数はこのタブの中だけで数え、どこにも送信しません。まだ使っていないツールは開始位置のままです。",
opened:"{n}回開いた",run:"{n}回実行",device:"このデバイスで"}};
function muStr(k){var d=MU_I18N[CUR_LANG]||MU_I18N.en;return d[k]||MU_I18N.en[k]||k;}
var USAGE={};
var MU_KEY="stackpile_usage_v1";
/* Counts now persist across visits (this browser only). */
try{
  var _mu=JSON.parse(localStorage.getItem(MU_KEY)||"{}");
  Object.keys(_mu||{}).slice(0,400).forEach(function(k){
    var v=_mu[k];
    if(v&&typeof v==="object"&&isFinite(v.o)&&isFinite(v.r))USAGE[k]={o:Math.max(0,v.o|0),r:Math.max(0,v.r|0)};
  });
}catch(e){}
var _muTimer=0;
function saveUsage(){
  clearTimeout(_muTimer);
  _muTimer=setTimeout(function(){try{localStorage.setItem(MU_KEY,JSON.stringify(USAGE));}catch(e){}},400);
}
var MU_CLEARED=false;
var usageArmed=false;
document.addEventListener("pointerdown",function(){usageArmed=true;},true);
document.addEventListener("keydown",function(){usageArmed=true;},true);
function bumpUsage(id,kind){
  if(!usageArmed||!id)return;
  var u=USAGE[id]||(USAGE[id]={o:0,r:0});
  if(kind==="run")u.r++;else u.o++;
  saveUsage();
}
function muScore(id){var u=USAGE[id];return u?(u.o+2*u.r):0;}
function renderMostUsed(){
  var mu=$("mostUsed");if(!mu)return;
  var ids=MU_CLEARED?[]:MOST_USED.slice();
  Object.keys(USAGE).forEach(function(id){if(muScore(id)>0&&ids.indexOf(id)<0)ids.push(id);});
  if(MU_CLEARED&&!ids.length){
    mu.innerHTML='<p class="mu-note">'+esc(muStr("note"))+'</p><div class="empty">Nothing here yet — tools you open and run will appear here, ranked by your own use.</div>';
    if(window.StackpileHome&&StackpileHome.afterMostUsed)StackpileHome.afterMostUsed();
    return;
  }
  ids.sort(function(a,b){
    var d=muScore(b)-muScore(a);if(d)return d;
    var ia=MOST_USED.indexOf(a),ib=MOST_USED.indexOf(b);
    return (ia<0?999:ia)-(ib<0?999:ib);
  });
  var h='<p class="mu-note">'+esc(muStr("note"))+'</p>';
  h+=ids.slice(0,20).map(function(id,i){
    var t=toolById(id);if(!t)return "";
    /* Batch 31: simple rows — rank + tool name + category chip only.
       No description line, no per-row reason; the ranking note above
       the list is the only explanation, and the ranking itself is
       unchanged (real opens/runs on this device, runs weigh double). */
    var th=(typeof spLocaleUrl==="function")?spLocaleUrl("/tool/"+t.id):"/tool/"+t.id;
    return '<a class="mu-row" href="'+th+'" data-mu-goto="'+t.id+'">'
      +'<span class="mu-rank" aria-hidden="true">'+(i+1)+'</span>'+spToolIcon(t,'cat-ico')
      +'<span class="mu-name">'+esc(tName(t))+'</span>'+(muScore(t.id)>0?'<span class="mu-n" title="Opens plus runs on this device">'+(USAGE[t.id].o+USAGE[t.id].r)+'\u00d7</span>':'')
      +'<span class="mu-cat" style="background:'+catColor(t.cat)+'">'+esc(tCat(t.cat))+'</span></a>';
  }).join("");
  mu.innerHTML=h;
  Array.prototype.forEach.call(mu.querySelectorAll("[data-mu-goto]"),function(b){
    b.addEventListener("click",function(e){if(typeof spNavClick!=="function"||spNavClick(e))gotoTool(b.getAttribute("data-mu-goto"));});
  });
  if(window.StackpileHome&&StackpileHome.afterMostUsed)StackpileHome.afterMostUsed();
}
function toast(msg){
  var t=$("toast");if(!t)return;
  t.textContent=msg;t.hidden=false;
  clearTimeout(toast._h);
  toast._h=setTimeout(function(){t.hidden=true;},2600);
}
/* Language codes that have an assets/i18n-<code>.js file in the deploy. None ship yet.
   Requesting a missing file hits the SPA fallback (index.html served as text/html),
   which the browser rejects with a MIME error, so only listed codes are requested.
   Add a code here when its file is added; tool names then translate for that language. */
var TOOL_I18N_FILES=["ar","de","es","fr","hi","id","it","ja","ko","nl","pl","pt","ru","te","tr","uk","vi","zh"];/* codes with a shipped assets/i18n-<code>.js (tool names); generated by scripts/build-tool-i18n.js */
function loadToolI18n(code,done){
  if(code==="en"||TOOL_I18N[code]||TOOL_I18N_FILES.indexOf(code)<0){done();return;}
  var s=document.createElement("script");
  s.src="/assets/i18n-"+code+".js"+(window.__SPV?"?v="+window.__SPV:"");
  s.onload=function(){done();};
  s.onerror=function(){done();};
  document.head.appendChild(s);
}
/* Static localized locales: real /<lang>/... pages (edge-rendered,
   hreflang + per-locale sitemaps). Picking one navigates to that
   endpoint on the current route, Jellykit-style; the localized page
   then boots the native instant-dictionary pack (tool names,
   descriptions, tool-internal UI, FAQ/runner/sponsors phrases) with
   Bergamot on-device full-page translation as the long-tail fallback.
   Hindi/Telugu/Bengali/Tamil/Urdu have no static pages (owner
   direction: local languages excluded from static build), so they
   keep switching in place via the same instant dictionary + Bergamot
   native feature. English is the unprefixed canonical. */
var SP_STATIC_LOCALES={ar:1,de:1,es:1,fr:1,id:1,it:1,ja:1,ko:1,nl:1,pl:1,pt:1,ru:1,tr:1,uk:1,vi:1,zh:1};
/* Snapshot of the head the edge localized for this landing URL, taken
   before any app script rewrites it (updateSiteMeta restores it). */
if(typeof window!=="undefined"&&window.__SP_LOCALE&&SP_STATIC_LOCALES[window.__SP_LOCALE]&&!window.__SP_EDGE_META){
  try{
    var _spc=document.querySelector('link[rel="canonical"]'),_spd=document.querySelector('meta[name="description"]');
    window.__SP_EDGE_META={lang:window.__SP_LOCALE,path:location.pathname,title:document.title,
      desc:_spd?_spd.getAttribute("content"):"",canonical:_spc?_spc.getAttribute("href"):""};
  }catch(e){}
}
function spStripLocalePrefix(path){
  var m=/^\/([a-z]{2})(\/.*)?$/.exec(path||"");
  if(m&&SP_STATIC_LOCALES[m[1]])return m[2]||"/";
  return path||"/";
}
/* Where picking `code` should land. Static locales get their /<code>/
   endpoint; English and in-place-only languages (hi/te/...) get the
   unprefixed route. Returning the unprefixed route for in-place codes
   matters on a localized page: picking Hindi on /es/blog used to apply
   Hindi in place while the URL and every link stayed /es/..., so the
   next click or reload snapped back to Spanish (the /es/ pin wins). */
function spLocaleTarget(code,path,search,hash){
  var base=spStripLocalePrefix(path||"/"),q=search||"",h=hash||"";
  if(h.indexOf("#/")===0&&h!=="#/"){
    var hr=h.slice(1),qi=hr.indexOf("?");
    base=qi>=0?hr.slice(0,qi):hr;
    q=qi>=0?hr.slice(qi):"";
    h="";
  }
  if(base.length>1&&base.charAt(base.length-1)==="/")base=base.slice(0,-1);
  if(!base)base="/";
  /* "#/\\evil.com" or "//evil.com" would become a protocol-relative
     (off-site) target for location.assign. Only same-site paths. */
  if(base.charAt(0)!=="/"||/^\/[\/\\]/.test(base))base="/";
  if(code==="en"||!SP_STATIC_LOCALES[code])return base+q+h;
  return "/"+code+(base==="/"?"/":base)+q+h;
}
function setLanguage(code,opts){
  if(!code||(typeof I18N!=="undefined"&&!I18N[code]))code="en";
  if((!opts||!opts.inPlace)&&typeof location!=="undefined"&&location.protocol!=="file:"){
    var target=spLocaleTarget(code,location.pathname,location.search,location.hash);
    if(target&&target!==location.pathname+(location.search||"")+(location.hash||"")){
      try{
        if(code==="en")localStorage.removeItem("stackpile_lang_v1");
        else localStorage.setItem("stackpile_lang_v1",code);
      }catch(e){}
      location.assign(target);
      return;
    }
  }
  if(!opts||!opts.inPlace)window.__SP_LANG_PICK=code;
  loadToolI18n(code,function(){applyLang(code);});
}
/* Belt-and-braces picker navigation: a delegated capture-phase
   handler, installed once at boot, so picking a static locale (or
   English) navigates to the locale endpoint immediately even if the
   per-button handler was lost to a grid re-render, an overlay, or a
   stale shell. Download-model icons keep their own behaviour;
   in-place-only languages fall through to the normal handler. */
if(typeof document!=="undefined"&&!window.__SP_LANGNAV_DELEGATED){
  window.__SP_LANGNAV_DELEGATED=1;
  document.addEventListener("click",function(e){
    var t=e.target;
    if(!t||!t.closest||t.closest("[data-lang-dl]"))return;
    var b=t.closest("[data-lang-pick]");
    if(!b)return;
    var code=b.getAttribute("data-lang-pick");
    /* In-place-only languages fall through to the per-button handler,
       except on a localized URL, where they must leave the /xx/ prefix. */
    if(code!=="en"&&!SP_STATIC_LOCALES[code]&&spStripLocalePrefix(location.pathname)===location.pathname)return;
    e.preventDefault();
    e.stopPropagation();
    setLanguage(code);
  },true);
}
function renderLangGrid(filter){
  var g=$("langGrid");if(!g)return;
  var f=(filter||"").toLowerCase();
  g.innerHTML=LANGS.filter(function(L){
    return !f||L.native.toLowerCase().indexOf(f)>=0||L.en.toLowerCase().indexOf(f)>=0||L.code.indexOf(f)>=0;
  }).map(function(L){
    return '<button type="button" class="lang-opt'+(L.code===CUR_LANG?" on":"")+'" data-lang-pick="'+L.code+'"><span><span class="ln">'+esc(L.native)+'</span><span class="le">'+esc(L.en)+'</span></span><span class="lang-code">'+L.code.toUpperCase()+'</span></button>';
  }).join("");
  Array.prototype.forEach.call(g.querySelectorAll("[data-lang-pick]"),function(b){
    b.addEventListener("click",function(){setLanguage(b.getAttribute("data-lang-pick"));closeLangModal();});
  });
}
function openLangModal(){
  var m=$("langModal");if(!m)return;
  renderLangGrid("");
  var s=$("langSearch");if(s)s.value="";
  m.hidden=false;
  if(s)setTimeout(function(){s.focus();},40);
}
function closeLangModal(){var m=$("langModal");if(m)m.hidden=true;}
var TAG_LABELS={data:"Data",json:"JSON",csv:"CSV",sql:"SQL",xml:"XML",yaml:"YAML",toml:"TOML",html:"HTML",css:"CSS",javascript:"JavaScript",markdown:"Markdown",pdf:"PDF",image:"Image",audio:"Audio",video:"Video",file:"File",text:"Text",url:"URL",regex:"Regex",jwt:"JWT",crypto:"Crypto",encoding:"Encoding",git:"Git",api:"API",network:"Network",date:"Date & Time",color:"Color",random:"Random",security:"Security",ai:"AI",finance:"Finance",medical:"Medical",generator:"Generator",formatter:"Formatter",converter:"Converter",validator:"Validator",calculator:"Calculator",health:"Health",education:"Education",productivity:"Productivity"};
var TAG_RULES=[
["json",/json/],["csv",/csv/],["sql",/sql/],["xml",/xml|sitemap/],["yaml",/yaml/],["toml",/toml/],
["html",/html/],["css",/css|scss|less/],["javascript",/javascript|node\.js/],["markdown",/markdown/],
["pdf",/pdf/],["image",/image|photo|png|jpe?g|webp|favicon|icon|svg/],["audio",/\baudio\b|mp3|wav|microphone|\bvoice\b|speech|tone generator|dtmf/],
["video",/video|webm|mp4|screen record/],["file",/file|zip|archive|folder/],["text",/text|word count|character|\bpost\b|thread/],
["url",/url|utm|query string|link/],["regex",/regex|regular expression/],["jwt",/jwt/],
["crypto",/encrypt|decrypt|hash|cipher|crypto|checksum|totp|\brsa\b|ecdsa/],
["encoding",/base64|base32|base58|base85|encode|decode|unicode|punycode|morse|caesar|binary|octal|hex/],
["git",/\bgit\b|github|gitignore|\bcommit\b|branch name/],["api",/api|curl|http|fetch|axios|websocket|graphql|openapi|swagger|request|endpoint/],
["network",/subnet|cidr|ipv6|ipv4|ip address|\bdns\b|mac address/],
["date",/\bdate\b|\btime\b|timestamp|cron|calendar|timezone|age calc|stopwatch|countdown|pomodoro|timer\b/],["color",/color|colour|palette|gradient|contrast/],
["random",/random|uuid|nanoid|ulid|mock data|fake data|password generat/],
["generator",/generat|builder|maker|creator/],["formatter",/format|beautif|minif|prettier/],
["converter",/convert|⇄|→/],["validator",/valid|lint|checker|verify|inspector|lookup|diff|parser/],
["calculator",/calculat|\bcalc\b|equation|solver/],
["finance",/invoice|\bemi\b|\bloan\b|\bgst\b|\btax\b|salary|interest|financ|budget|\bcost\b|\bprice\b|revenue/]
];
var TAG_CAT_BASE={"SQL & Databases":["sql"],"PDF":["pdf","file"],"Images":["image"],"Files":["file"],"Security":["security","crypto"],"Text":["text"],"Data Engineering":["data"],"Medical Coding":["medical"],"Business & Finance":["finance"],"AI Tools":["ai"],"Agent Skills":["ai","data"],"Money":["finance"],"Health":["health"],"Students":["education"],"Productivity":["productivity"]};
var TAG_PRIORITY=["json","csv","sql","xml","yaml","toml","html","css","javascript","markdown","pdf","image","audio","video","file","text","data","regex","jwt","crypto","encoding","git","api","network","date","color","random","security","ai","finance","medical","url","generator","formatter","converter","validator","calculator","health","education","productivity"];
var TOOL_TAG_CACHE={};
function toolTags(t){
  if(TOOL_TAG_CACHE[t.id])return TOOL_TAG_CACHE[t.id];
  var hay=(t.id+" "+t.name+" "+(t.desc||"")).toLowerCase();
  var found={};
  (TAG_CAT_BASE[t.cat]||[]).forEach(function(g){found[g]=1;});
  TAG_RULES.forEach(function(r){if(r[1].test(hay))found[r[0]]=1;});
  /* The PDF tag means "in the PDF category" — one count everywhere.
     Tools in other categories that merely mention PDF do not carry it. */
  if(t.cat!=="PDF")delete found.pdf;
  if(/password/.test(hay)&&t.cat==="Security")found.crypto=1;
  var out=TAG_PRIORITY.filter(function(g){return found[g];}).slice(0,6);
  TOOL_TAG_CACHE[t.id]=out;
  return out;
}
function tagLabel(g){return TAG_LABELS[g]||g;}
function toolsWithTags(list,tags){
  if(!tags||!tags.length)return list;
  return list.filter(function(t){var tt=toolTags(t);return tags.every(function(g){return tt.indexOf(g)>=0;});});
}
function sortToolsBy(list,sort){
  var arr=list.slice();
  if(sort==="az")arr.sort(function(a,b){return tName(a).localeCompare(tName(b));});
  else if(sort==="za")arr.sort(function(a,b){return tName(b).localeCompare(tName(a));});
  else if(sort==="pop")arr.sort(function(a,b){var ia=MOST_USED.indexOf(a.id),ib=MOST_USED.indexOf(b.id);return ((ia<0?999:ia)-(ib<0?999:ib))||tName(a).localeCompare(tName(b));});
  else if(sort==="new")arr.sort(function(a,b){return TOOLS.indexOf(b)-TOOLS.indexOf(a);});
  else if(sort==="recent")arr.sort(function(a,b){var ia=recentIds.indexOf(a.id),ib=recentIds.indexOf(b.id);return (ia<0?999:ia)-(ib<0?999:ib);});
  return arr;
}
function tagChipsHTML(scopeList,selected){
  var counts={};
  scopeList.forEach(function(t){toolTags(t).forEach(function(g){counts[g]=(counts[g]||0)+1;});});
  selected.forEach(function(g){if(!(g in counts))counts[g]=0;});
  var ids=Object.keys(counts).sort(function(a,b){return (selected.indexOf(b)>=0)-(selected.indexOf(a)>=0)||counts[b]-counts[a]||tagLabel(a).localeCompare(tagLabel(b));});
  return ids.map(function(g){
    return '<button type="button" class="fchip'+(selected.indexOf(g)>=0?" on":"")+'" data-ftag="'+g+'" aria-pressed="'+(selected.indexOf(g)>=0?"true":"false")+'">'+esc(tagLabel(g))+'<span class="cnt">'+counts[g]+'</span></button>';
  }).join("");
}
function wireTagChips(container,selected,rerender){
  if(!container)return;
  Array.prototype.forEach.call(container.querySelectorAll("[data-ftag]"),function(b){
    b.addEventListener("click",function(){
      var g=b.getAttribute("data-ftag"),i=selected.indexOf(g);
      if(i>=0)selected.splice(i,1);else selected.push(g);
      rerender();
      if(typeof syncRoute==="function")syncRoute();
    });
  });
}
var SEARCHF={tags:[],sort:"rec"};
var ROUTEQ=null;
/* URL tool-state (B9): ?mode=<value>&s.<controlId>=<value> on tool
   routes. Only non-text controls are ever captured (selects, toggles,
   numbers — never typed text, files or secrets; see shell-b9.js), so a
   shared link preselects a mode/configuration without carrying input. */
var SP_TOOLQ={tool:null,params:{}};
function spSetToolState(tool,params){SP_TOOLQ={tool:tool||null,params:params||{}};}
function toolStateQuery(){
  if(!SP_TOOLQ.tool||typeof activeTool==="undefined"||!activeTool||activeTool.id!==SP_TOOLQ.tool)return "";
  var parts=[];
  Object.keys(SP_TOOLQ.params).sort().forEach(function(k){
    var v=SP_TOOLQ.params[k];
    if(v!=null&&String(v)!=="")parts.push(encodeURIComponent(k)+"="+encodeURIComponent(String(v).slice(0,200)));
  });
  return parts.length?"?"+parts.join("&"):"";
}
function routeQuery(){
  var cl0=document.body.classList;
  if(cl0.contains("focus")&&typeof activeTool!=="undefined"&&activeTool)return toolStateQuery();
  var parts=[],all={};
  function grab(state){if(state.tags&&state.tags.length)all.tag=state.tags.join(",");if(state.sort&&state.sort!=="rec")all.sort=state.sort;if(state.cat)all.cat=state.cat;}
  var cl=document.body.classList;
  /* Category view: the category is already the path (/pdf), so a
     ?cat=PDF copy only turned every clean landing URL into a query
     variant via replaceState. Keep tag/sort refinements only. */
  if(cl.contains("catv")&&typeof CATVIEW!=="undefined"&&CATVIEW.cat){grab(CATVIEW);delete all.cat;}
  else if(cl.contains("wb")){grab(SEARCHF);if(typeof toolQuery!=="undefined"&&toolQuery)all.q=toolQuery;}
  Object.keys(all).forEach(function(k){parts.push(k+"="+encodeURIComponent(all[k]));});
  return parts.length?"?"+parts.join("&"):"";
}
function parseRouteQuery(qs){
  var out={tags:[],sort:"",q:"",cat:"",toolState:{}};
  if(!qs)return out;
  qs.split("&").forEach(function(pr){
    var kv=pr.split("=");if(kv.length<2)return;
    var k,v;
    /* A stray "%" (e.g. ?q=%) made decodeURIComponent throw and the
       whole route was never applied. Skip the malformed pair instead. */
    try{k=decodeURIComponent(kv[0]);v=decodeURIComponent(kv.slice(1).join("="));}catch(e){return;}
    if(k==="tag")out.tags=v.split(",").filter(function(g){return TAG_LABELS[g];});
    if(k==="sort"&&["rec","pop","recent","new","az","za"].indexOf(v)>=0)out.sort=v;
    if(k==="q")out.q=v.slice(0,200);
    if(k==="cat")out.cat=v.slice(0,60);
    if(k==="mode"&&/^[A-Za-z0-9._-]{1,60}$/.test(v))out.toolState.mode=v;
    if(/^s\.[A-Za-z][A-Za-z0-9_-]{0,60}$/.test(k))out.toolState[k]=v.slice(0,200);
  });
  return out;
}
/* Click contract for navigation anchors (W2-B): plain left click stays in
   the SPA (preventDefault, then the existing navigation runs); ctrl/cmd/
   shift/alt or non-primary clicks return false so the browser default
   (new tab/window) wins and no SPA navigation happens. */
function spNavClick(e){
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||(e.button&&e.button>0))return false;
  e.preventDefault();return true;
}
function spCatSlug(c){return typeof catSlug==="function"?catSlug(c):String(c).toLowerCase().replace(/[^a-z0-9]+/g,"-");}
/* Category editorial (W2-B): purpose line + short genuine introduction per
   category, rendered by renderCatView under the category header. Tool links
   carry data-goto (wired by renderCatView) and guide links data-article, so
   plain clicks stay in the SPA and modified clicks open the real URL. */
var CATEDITORIAL={
"Data & Formats":{purpose:"Convert, clean and reshape structured data — CSV, JSON, XML, YAML and friends — without uploading it anywhere.",body:'<p>This category is the workbench for everyday data wrangling: turning one format into another, cleaning messy columns, and checking that a file is shaped the way the next system expects. Analysts, data engineers and anyone handed a spreadsheet export will find the converters here, from <a href="/tool/csv-json" data-goto="csv-json">CSV to JSON</a> and <a href="/tool/csv-md" data-goto="csv-md">CSV to Markdown Table</a> to <a href="/tool/csv-sql" data-goto="csv-sql">CSV to SQL INSERT</a> for seed data and fixtures. Everything runs in your browser tab, so the rows you paste never leave your device.</p><p>A typical flow: clean a supplier export with <a href="/tool/csv-dedupe" data-goto="csv-dedupe">CSV Dedupe &amp; Clean</a>, pivot it with the <a href="/tool/csv-pivot" data-goto="csv-pivot">CSV Pivot Table Generator</a>, then read the <a href="/blog/csv-json" data-article="csv-json">CSV to JSON guide</a> if you want the details on quoted fields and embedded commas before you ship the output.</p>'},
"SQL & Databases":{purpose:"Write, format, check and convert SQL — and run it against your own files, right in the tab.",body:'<p>These tools cover the SQL you write every day: formatting a query so a reviewer can read it, validating it before it reaches a warehouse, converting between dialects, and building the fiddly parts — joins, IN lists, dedupe patterns — without typing them by hand. Start with the <a href="/tool/sql-format" data-goto="sql-format">SQL Formatter</a>, check the result in the <a href="/tool/sql-validator" data-goto="sql-validator">SQL Validator &amp; Lint</a>, and use the <a href="/tool/sql-explainer" data-goto="sql-explainer">SQL Explainer</a> when a query someone else wrote needs decoding.</p><p>When you want to see real rows, the <a href="/tool/sql-playground" data-goto="sql-playground">SQL Playground</a> runs queries on files you open locally, and the <a href="/tool/explain-visualizer" data-goto="explain-visualizer">EXPLAIN Plan Visualizer</a> turns plan JSON into something readable. The <a href="/blog/sql-format" data-article="sql-format">SQL Formatter guide</a> explains the formatting choices. Queries and data stay on your device.</p>'},
"Data Engineering":{purpose:"Design, generate and sanity-check pipelines, models and warehouse jobs — the data-stack bench.",body:'<p>This is Stackpile’s home turf: generators and calculators for ingestion, transformation, orchestration, warehousing and data quality. Sketch a pipeline with the <a href="/tool/airflow-dag" data-goto="airflow-dag">Airflow DAG Generator</a>, model the warehouse side with the <a href="/tool/dbt-model" data-goto="dbt-model">dbt Model Generator</a> and <a href="/tool/star-schema" data-goto="star-schema">Star Schema Designer</a>, then price the result with the <a href="/tool/snowflake-cost" data-goto="snowflake-cost">Snowflake Cost Calculator</a> before anything runs in production.</p><p>Quality and governance have their own corner: <a href="/tool/dq-rule-gen" data-goto="dq-rule-gen">Data Quality Rule Generator</a>, <a href="/tool/data-contract" data-goto="data-contract">Data Contract Generator</a> and <a href="/tool/pii-scan-mask" data-goto="pii-scan-mask">PII Scan &amp; Mask</a>. Every tool runs locally in the browser, so schemas, sample rows and cost inputs are never uploaded. The <a href="/blog/snowflake-cost" data-article="snowflake-cost">Snowflake cost guide</a> walks through the maths. Running these workflows with an agent instead? <a href="/skills">60 free data-engineering agent skills</a> (Snowflake, dbt, Airflow, SQL, Spark, Kafka) install as SKILL.md files.</p>'},
"Developer":{purpose:"The everyday developer bench: formatters, encoders, generators, playgrounds and reference checks.",body:'<p>If it is a small job you would normally paste into a random website, it probably lives here — and here it runs on your device instead. Format and validate code, encode and decode <a href="/tool/base64" data-goto="base64">Base64</a>, build a <a href="/tool/cron" data-goto="cron">cron expression</a> and see its next runs, generate <a href="/tool/uuid" data-goto="uuid">UUIDs</a>, or decode a token with the <a href="/tool/jwt" data-goto="jwt">JWT Decoder</a> without sending it to a server.</p><p>There are also full playgrounds — <a href="/tool/python-playground" data-goto="python-playground">Python</a>, JavaScript, HTML and CSS — plus converters like <a href="/tool/curl-to-code" data-goto="curl-to-code">cURL to Code</a> and generators for Docker, Kubernetes and GitHub Actions files. A good first read is the <a href="/blog/cron" data-article="cron">Cron Explainer guide</a>. Nothing you paste is uploaded; that is the point of the category.</p>'},
"AI Tools":{purpose:"Two kinds: open AI models that run on your device (no account, no upload, the model downloads once), and BYOK AI tools that use your own API key. Add a key once in AI Settings and every BYOK tool reuses it — keys stay on this device and go only to your provider.",body:'<p>Most of these tools run open models directly in your browser tab. The first run downloads the model — each tool states its size before it starts — and after that your images, audio and text are processed locally and never sent anywhere. Remove a photo background with <a href="/tool/ai-bgremove" data-goto="ai-bgremove">AI Background Removal</a>, blur faces with <a href="/tool/ai-faceblur" data-goto="ai-faceblur">AI Face Detection &amp; Blur</a>, or caption an image with <a href="/tool/ai-caption" data-goto="ai-caption">AI Image Captioning</a>.</p><p>Text and audio are covered too: <a href="/tool/ai-sentiment" data-goto="ai-sentiment">sentiment analysis</a>, <a href="/tool/ai-ner" data-goto="ai-ner">named-entity redaction</a> for scrubbing names out of a document, and on-device chat and code helpers. Results depend on the model and your hardware, so treat outputs as a starting point and check them. The <a href="/blog/ai-bgremove" data-article="ai-bgremove">background removal guide</a> explains what to expect.</p><p>The BYOK AI tools in this category work differently and say so on the tool: they use your own API key, and when you press Run your content is sent from your browser directly to the provider you chose (Gemini, OpenAI, Anthropic, OpenRouter, Groq, Mistral, DeepSeek, or Ollama on your own machine). Stackpile never sees your content or key. Manage keys in <a href="/tool/ai-settings" data-goto="ai-settings">AI Settings</a>; they are session-only unless you tick Remember. If you want nothing to leave your device, use the on-device tools above.</p>'},
"Agent Skills":{purpose:"Browse, compare and bundle agent skills — presented in plain language, with in-hub ways to work each one.",body:'<p>Agent skills are reusable instruction packs that teach an AI coding agent how to do a job well. This category collects them by topic — data engineering, orchestration, lakehouse formats and more — and presents each one in plain language: what it does, when to reach for it, and how to work it with tools inside this hub. Start in the <a href="/tool/agent-skills-explorer" data-goto="agent-skills-explorer">Agent Skills Explorer &amp; Bundle Builder</a> to search the collection and assemble a bundle.</p><p>From there, <a href="/tool/agent-skills-starter-packs" data-goto="agent-skills-starter-packs">Starter Packs</a> group skills for common stacks, <a href="/tool/agent-skills-templates" data-goto="agent-skills-templates">Templates</a> give you contracts and plans to copy, and the <a href="/tool/agent-skills-lifecycle" data-goto="agent-skills-lifecycle">Skill Lifecycle</a> walks a skill from spec to shipped. Everything is read and built locally in your browser; the <a href="/blog/agent-skills-explorer" data-article="agent-skills-explorer">Explorer guide</a> is a good orientation. For data-engineering-specific installable skills, see <a href="/skills">Data Engineering Skills (60)</a> — a separate catalog beside the DE tools.</p>'},
"Medical Coding":{purpose:"Reference aids for medical coders — lookups, validators and audit helpers that run on your own files.",body:'<p>This category supports the reference side of medical coding work: checking code structure, comparing code sets year over year, reading remittance and denial files, and preparing audit samples. Tools such as the <a href="/tool/med-validator" data-goto="med-validator">ICD-10-CM Code Validator</a>, <a href="/tool/med-code-compare" data-goto="med-code-compare">Code Compare</a> and <a href="/tool/med-denial-analyzer" data-goto="med-denial-analyzer">Denial Analyzer</a> work on files you open or paste, and that data stays in your browser tab.</p><p>Several tools are bring-your-own-file by design, because licensed code sets belong to their publishers; the <a href="/tool/med-cpt" data-goto="med-cpt">CPT tool</a> explains that split. Everything here is a reference aid only — it does not replace the official code books, payer policy, or a qualified coder’s judgement, and final coding decisions remain yours. The <a href="/blog/med-validator" data-article="med-validator">validator guide</a> shows the checks it runs.</p>'},
"Health":{purpose:"Small, honest health calculators and timers — reference numbers you can check, computed on your device.",body:'<p>Health tools here answer the small questions people actually type into a search box: what a blood-pressure reading falls into, how much water to aim for, what heart-rate zone a workout sits in, or when to rest your eyes. The <a href="/tool/bp-checker" data-goto="bp-checker">Blood Pressure Checker</a> places a reading in its category, the <a href="/tool/water-intake" data-goto="water-intake">Water Intake Calculator</a> estimates a daily target, and the <a href="/tool/heart-rate-zones" data-goto="heart-rate-zones">Heart Rate Zone Calculator</a> turns age into training zones.</p><p>Timers are part of the category too: the <a href="/tool/eye-break-timer" data-goto="eye-break-timer">20-20-20 Eye Break Timer</a> for screen work and the <a href="/tool/breathing-exercise" data-goto="breathing-exercise">Breathing Exercise</a> for a one-minute reset. A simple routine is to check a number, read what it means, then set the timer that helps you act on it. Everything is calculated locally — no health data is uploaded or stored by the site.</p><p>These are general reference calculators, not medical advice and not a diagnosis. Readings vary through the day and formulas are population averages, so use the results to decide what to discuss with a clinician, not to replace one. The <a href="/blog/bp-checker" data-article="bp-checker">Blood Pressure Checker guide</a> explains the categories it uses.</p>'},
"PDF":{purpose:"Merge, split, compress, convert and repair PDFs — on your device, with no upload and no watermark.",body:'<p>This is the largest document bench on Stackpile: the full set of PDF jobs people usually hand to an upload site, done locally instead. Combine files with <a href="/tool/pdf-merge" data-goto="pdf-merge">Merge PDF</a>, shrink one with <a href="/tool/pdf-compress" data-goto="pdf-compress">Compress PDF</a>, pull pages out with <a href="/tool/pdf-split" data-goto="pdf-split">Split PDF</a>, or turn a scan into text with <a href="/tool/pdf-text" data-goto="pdf-text">PDF to Text</a>. Your documents never leave the browser tab.</p><p>Beyond the basics there are editors, annotators, form tools, redaction, signing, page numbering, watermarks and converters to Word, images, text and Markdown (table rows can be extracted as CSV). A common flow is merge, then compress to a target size, then add page numbers before sending. Where a tool is partial — for example keeping text rather than layout — it says so on the tool itself. Start with the <a href="/blog/pdf-compress" data-article="pdf-compress">Compress PDF guide</a> if file size is your problem.</p>'},
"Images":{purpose:"Compress, resize, convert and edit images locally — including batch jobs that come back as a ZIP.",body:'<p>Image tools here cover the jobs between taking a photo and using it: compressing to an exact size for a form or portal, resizing and cropping, converting formats, removing metadata, and light editing. <a href="/tool/image-compress" data-goto="image-compress">Image Compressor</a> and <a href="/tool/image-resize" data-goto="image-resize">Image Resizer</a> handle the everyday cases, <a href="/tool/passport-photo" data-goto="passport-photo">Passport Photo</a> prepares a correctly sized print sheet, and <a href="/tool/img-stripmeta" data-goto="img-stripmeta">Strip Image Metadata</a> removes EXIF details before you share a picture.</p><p>For many files at once, <a href="/tool/batch-image" data-goto="batch-image">Batch Image Processor</a> applies one job to a whole set and returns a ZIP. There is also a <a href="/tool/photo-editor" data-goto="photo-editor">Photo Editor</a> studio for adjustments. Everything runs in your browser, so photos are not uploaded. The <a href="/blog/image-compress" data-article="image-compress">Image Compressor guide</a> explains quality versus size.</p>'},
"Media":{purpose:"Trim, convert and inspect audio and video in the browser — plus subtitles, OCR and recording.",body:'<p>Media tools handle the small audio and video jobs that do not justify installing an editor: trimming a clip, extracting audio from video, converting formats, normalising volume, and checking what a file actually contains. Start with <a href="/tool/audio-trim" data-goto="audio-trim">Audio Trimmer</a>, <a href="/tool/video-extract-audio" data-goto="video-extract-audio">Extract Audio from Video</a> or <a href="/tool/video-compress" data-goto="video-compress">Compress Video</a>, and inspect anything odd with the metadata tools before you share it.</p><p>Subtitles have their own set — generate, shift and convert SRT and VTT with tools like <a href="/tool/srt-shift" data-goto="srt-shift">SRT Shifter</a> — and <a href="/tool/ocr" data-goto="ocr">OCR</a> pulls text out of images and scans. Processing happens on your device; note that video conversion re-encodes in real time, so long clips take a while. The <a href="/blog/ocr" data-article="ocr">OCR guide</a> covers getting clean text from a scan.</p>'},
"Files":{purpose:"Inspect, hash, split, join, encrypt and convert files — including looking inside archives without extracting them.",body:'<p>This category is about files themselves rather than their contents: what type a file really is, whether two copies are identical, how to split a large file for sending, and how to protect one with encryption. Check a mystery download with the <a href="/tool/file-type" data-goto="file-type">File Type Detector</a>, compare copies with <a href="/tool/file-compare" data-goto="file-compare">File Compare</a>, or browse a ZIP’s contents with the <a href="/tool/archive-browser" data-goto="archive-browser">Archive Browser</a> before extracting anything.</p><p>For moving data around, <a href="/tool/file-splitter" data-goto="file-splitter">File Splitter</a> and <a href="/tool/file-joiner" data-goto="file-joiner">File Joiner</a> work as a pair, and <a href="/tool/file-encrypt" data-goto="file-encrypt">Encrypt File</a> protects a file with a password using AES-256-GCM. Hashing and EXIF tools round out the set. Everything runs locally, which matters when the file is sensitive. The <a href="/blog/file-encrypt" data-article="file-encrypt">Encrypt File guide</a> explains the format.</p>'},
"Text":{purpose:"Clean, count, convert and analyse text — from deduping lines to readability and diffs.",body:'<p>Text tools take the paste-and-fix jobs off your plate: removing duplicate or empty lines, sorting, changing case, extracting emails and numbers, counting words and characters, and comparing two versions with a <a href="/tool/diff" data-goto="diff">diff</a>. Writers reach for <a href="/tool/text-counters" data-goto="text-counters">Word &amp; Character Counter</a> and <a href="/tool/readability" data-goto="readability">Readability</a>; anyone cleaning a list starts with <a href="/tool/dedupe-lines" data-goto="dedupe-lines">Remove Duplicate Lines</a> and <a href="/tool/sort-lines" data-goto="sort-lines">Sort Lines</a>.</p><p>There are also converters — Markdown to HTML, slugs, citations, braille and morse — and analysers for word frequency and repeated phrases. A typical flow is scrub, dedupe, sort, then count before the text goes into a document or a database. All of it happens in your tab, so drafts and lists are never uploaded. The <a href="/blog/text-counters" data-article="text-counters">counter guide</a> explains what is counted.</p>'},
"Security":{purpose:"Generate passwords and keys, check tokens and scan for secrets — locally, because that is the only safe way.",body:'<p>Security tools only make sense if the secret never leaves your machine, so everything here runs in the browser tab. Generate a strong <a href="/tool/password" data-goto="password">password</a> or <a href="/tool/passphrase" data-goto="passphrase">passphrase</a>, check its strength, create API keys and TOTP codes with the <a href="/tool/totp" data-goto="totp">2FA Code Generator</a>, and sign or verify tokens with the JWT tools.</p><p>There are also scanners and redactors: <a href="/tool/secret-scanner" data-goto="secret-scanner">Secret Scanner</a> looks for leaked keys in text before you commit it, and the <a href="/tool/aadhaar-pan" data-goto="aadhaar-pan">Aadhaar / PAN scanner</a> finds and redacts those numbers in documents. Key-pair generators cover RSA, ECDSA and SSH. Generated secrets are shown once, in your tab — store them in a password manager. The <a href="/blog/password" data-article="password">Password Generator guide</a> explains the options.</p>'},
"Design":{purpose:"Colour, CSS and layout generators with copy-ready output — palettes, gradients, shadows and type scales.",body:'<p>Design tools turn visual decisions into code you can paste. Pick and convert colours with the <a href="/tool/color-picker" data-goto="color-picker">Colour Picker</a> and <a href="/tool/color-full" data-goto="color-full">Colour Converter</a>, build a <a href="/tool/palette-gen" data-goto="palette-gen">palette</a>, then check text against its background with the <a href="/tool/contrast" data-goto="contrast">Contrast Checker</a> before you commit to a combination.</p><p>The CSS generators cover gradients, shadows, border radius, clip paths, grids, clamp() sizing and button styles, each with live preview and copyable output. Layout helpers include aspect-ratio and px-to-rem converters, and the <a href="/tool/svg-optimizer" data-goto="svg-optimizer">SVG Optimizer</a> shrinks icon files. Everything runs locally, so brand colours and unreleased assets stay private. The <a href="/blog/contrast" data-article="contrast">Contrast Checker guide</a> explains the WCAG ratios.</p>'},
"Business & Finance":{purpose:"Invoices, GST, loans, margins and marketing maths for small businesses and freelancers.",body:'<p>This category covers the paperwork and arithmetic of running a small business: generating invoices, quotes and receipts, working out GST, comparing loan offers, and checking whether a price actually leaves a margin. Create documents with the <a href="/tool/invoice-gen" data-goto="invoice-gen">Invoice Generator</a> and <a href="/tool/gst-invoice" data-goto="gst-invoice">GST Invoice</a>, then run the numbers with the <a href="/tool/emi" data-goto="emi">EMI Calculator</a>, <a href="/tool/breakeven" data-goto="breakeven">Break-even Calculator</a> and <a href="/tool/margin-calc" data-goto="margin-calc">Margin Calculator</a>.</p><p>Marketing and career tools sit alongside: ad metrics, conversion rates, a resume builder and cover-letter generator. Figures you enter stay in your browser; nothing is uploaded. These calculators are arithmetic aids, not financial advice — verify tax and loan figures against official documents before filing or signing. The <a href="/blog/emi" data-article="emi">EMI guide</a> shows how the instalment is derived.</p>'},
"Money":{purpose:"Personal-finance calculators for Indian savers — tax, salary, deposits, loans and everyday splits.",body:'<p>Money tools answer personal-finance questions with the actual arithmetic shown: old versus new income-tax regimes, take-home salary, EPF and gratuity, and the small-savings family — PPF-style deposits, RD, SCSS, NSC, KVP, MIS and SSY. Compare regimes with the <a href="/tool/income-tax" data-goto="income-tax">Income Tax Calculator</a>, check a deposit with the <a href="/tool/rd-calc" data-goto="rd-calc">RD Calculator</a>, and split a group bill with the <a href="/tool/expense-splitter" data-goto="expense-splitter">Group Expense Splitter</a>.</p><p>Budgeting and borrowing are covered too: the <a href="/tool/budget-503020" data-goto="budget-503020">50/30/20 Budget Planner</a>, credit-card payoff, home-loan eligibility and loan comparison. Rates and rules change, so each calculator states the basis it uses and you should verify before acting; these are reference calculations, not financial advice. Your numbers never leave the tab. The <a href="/blog/income-tax" data-article="income-tax">income-tax guide</a> walks through the comparison.</p>'},
"Social & Marketing":{purpose:"Size, format and preview social posts — images, captions, hashtags, UTM links and mockups.",body:'<p>Social tools prepare a post before it goes out: sizing an image for each platform, formatting a caption so line breaks survive, building a tracked link, and previewing how a shared URL will look. Start with the <a href="/tool/social-sizer" data-goto="social-sizer">Social Image Sizer</a>, tidy the text with the <a href="/tool/caption-formatter" data-goto="caption-formatter">Caption Formatter</a>, and tag the destination with the <a href="/tool/utm" data-goto="utm">UTM Link Builder</a> so campaign traffic is measurable.</p><p>There are also hashtag and post-length checkers, Open Graph tag generators and previews, and mockups for WhatsApp and tweets when you need to show a client exactly what will publish. Images are processed in your browser and never uploaded, which matters for unreleased campaign creative. The <a href="/blog/utm" data-article="utm">UTM guide</a> explains naming conventions that keep analytics readable.</p>'},
"Utilities":{purpose:"The everyday drawer: dates, units, random pickers, timers, QR codes and small calculators.",body:'<p>Utilities is the miscellaneous drawer, organised: date and time tools, unit converters, random generators, timers, and the small calculators that settle arguments. Work out an <a href="/tool/age-calc" data-goto="age-calc">age</a> or a date difference, convert units, make a <a href="/tool/qr-code" data-goto="qr-code">QR code</a> or a Wi-Fi QR for guests, or let the <a href="/tool/random-picker" data-goto="random-picker">Random Picker</a> choose fairly from a list.</p><p>Timers and focus tools — <a href="/tool/pomodoro-timer" data-goto="pomodoro-timer">Pomodoro</a>, stopwatch, countdown — sit next to converters for temperature, currency-style number words, and time zones. Everything runs locally and works offline once loaded, so the drawer is there when the network is not. The <a href="/blog/qr-code" data-article="qr-code">QR Code guide</a> covers size and error correction.</p>'},
"Students":{purpose:"Practice and homework helpers that show the working — tables, mental maths, numerals and speed problems.",body:'<p>Student tools are built for practice, not just answers. The <a href="/tool/multiplication-tables" data-goto="multiplication-tables">Multiplication Tables</a> tool generates tables to learn and test against, and <a href="/tool/mental-maths" data-goto="mental-maths">Mental Maths Practice</a> serves short arithmetic drills you can repeat until the method sticks. Because everything runs in the browser, practice works on a school computer, a shared family laptop or a phone, with no account and nothing uploaded.</p><p>For homework checks, the <a href="/tool/roman-numerals" data-goto="roman-numerals">Roman Numeral Converter</a> converts both ways so you can verify an answer, and the <a href="/tool/speed-distance-time" data-goto="speed-distance-time">Speed, Distance &amp; Time Calculator</a> solves the triangle from any two values — useful for checking the third after you have worked it out on paper. A good routine is attempt first, check second, then redo the ones that went wrong.</p><p>Teachers and parents can use the same tools to generate practice sets quickly and to confirm answers while marking. Related study helpers such as flashcards, GPA and final-grade calculators live in <a href="/utilities" data-cat-all="Utilities">Utilities</a>. Start with the <a href="/blog/mental-maths" data-article="mental-maths">Mental Maths guide</a> for drill ideas.</p>'},
"Productivity":{purpose:"Timers, lists and counters that keep a day moving — focus intervals, alarms, shopping and tallies.",body:'<p>Productivity tools are deliberately small: each does one job, opens instantly, and needs no account. The <a href="/tool/interval-timer" data-goto="interval-timer">Interval Timer</a> runs work-and-rest cycles for training or focused sprints, the <a href="/tool/alarm-clock" data-goto="alarm-clock">Online Alarm Clock</a> covers a desk-side reminder, and the <a href="/tool/tally-counter" data-goto="tally-counter">Tally Counter</a> counts anything from laps to inventory with one tap.</p><p>For the household side, the <a href="/tool/shopping-list" data-goto="shopping-list">Shopping List</a> keeps a running list you can tick off, and the <a href="/tool/cooking-converter" data-goto="cooking-converter">Cooking Measurement Converter</a> translates cups, grams and spoons mid-recipe without mental arithmetic. A simple workflow is to set an interval, work the list in front of you, and tally completions as you go — the counter gives you a visible score, which is often enough to finish the last few repetitions or items.</p><p>Everything runs locally in the tab, so lists and timers are private and keep working offline once loaded. For deeper focus work, pair these with the <a href="/utilities" data-cat-all="Utilities">Utilities</a> timers such as Pomodoro and stopwatch. The <a href="/blog/interval-timer" data-article="interval-timer">Interval Timer guide</a> explains setting up rounds.</p>'},
"Office":{purpose:"Convert between Word, Excel, PowerPoint and open formats — and edit documents, sheets and slides in the tab.",body:'<p>Office tools move documents between formats without a desktop suite or an upload: DOCX to PDF-style conversions, XLSX to CSV and JSON, PPTX to HTML, and the open formats — ODT, ODS — in both directions. The <a href="/tool/office-converter" data-goto="office-converter">Office Converter</a> is the front door; specific pairs such as <a href="/tool/oc-xlsx-csv" data-goto="oc-xlsx-csv">XLSX to CSV</a> and <a href="/tool/oc-docx-md" data-goto="oc-docx-md">DOCX to Markdown</a> are one tap from the grid below.</p><p>There are also in-browser editors: <a href="/tool/doc-studio" data-goto="doc-studio">Doc Studio</a> for documents, Sheet Studio for spreadsheets and Slide Studio for decks. Conversion is best-effort — complex layouts may shift — so check the output before sending it on. Files are processed on your device and never uploaded. The <a href="/blog/office-converter" data-article="office-converter">Office Converter guide</a> lists the supported pairs.</p>'}
};
function catEditorialHTML(cat){
  var e=CATEDITORIAL[cat];if(!e)return "";
  return '<p class="cat-purpose-line">'+esc(e.purpose)+'</p>'+e.body;
}
var CATVIEW={cat:null,filter:"",sort:"rec",tags:[]};
function catCardHTML(t){
  var tagList=toolTags(t);
  /* Image UX B6: card tags on Images were auto-derived noise (six chips
     incl. "Image"/"File" on almost every card) — keep the three most
     specific, drop the two that say nothing. */
  if(t.cat==="Images")tagList=tagList.filter(function(g){return g!=="image"&&g!=="file";}).slice(0,3);
  var tags=tagList.map(function(g){return "<span>"+esc(tagLabel(g))+"</span>";}).join("");
  var badge=(typeof sp5DeferredBadge==="function")?sp5DeferredBadge(t):"";
  var th=(typeof spLocaleUrl==="function")?spLocaleUrl("/tool/"+t.id):"/tool/"+t.id;
  return '<a class="feat-card" href="'+th+'" data-goto="'+t.id+'">'+spToolIcon(t,'cat-ico')+'<span><b>'+esc(tName(t))+'</b>'+badge+'<span class="fc-d">'+esc(tDesc(t))+'</span>'+(tags?'<span class="fc-tags">'+tags+'</span>':"")+'</span></a>';
}
function catPopRowHTML(t,rank){
  var th=(typeof spLocaleUrl==="function")?spLocaleUrl("/tool/"+t.id):"/tool/"+t.id;
  return '<a class="trow" href="'+th+'" data-goto="'+t.id+'">'+spToolIcon(t,'cat-ico')+'<b>'+rank+'. '+esc(tName(t))+'</b><span>'+esc(tCat(t.cat))+'</span></a>';
}
function openCategory(cat){
  pushNav();exitFocus();closeSettings();closeLibrary();clearViews();
  CATVIEW.cat=cat;CATVIEW.filter="";CATVIEW.sort="rec";CATVIEW.tags=[];
  if(ROUTEQ){CATVIEW.tags=ROUTEQ.tags||[];if(ROUTEQ.sort)CATVIEW.sort=ROUTEQ.sort;ROUTEQ=null;}
  var f=$("catFilter");if(f)f.value="";
  var s=$("catSort");if(s)s.value=CATVIEW.sort;
  document.body.classList.add("catv");
  renderCatView();
  window.scrollTo({top:0,behavior:"instant"});
  if(typeof syncNav==="function")syncNav();
}
function renderCatView(){
  var cat=CATVIEW.cat;if(!cat)return;
  var tools=TOOLS.filter(function(t){return t.cat===cat;});
  if(cat==="PDF"&&typeof sp5PdfOrder==="function")tools=sp5PdfOrder(tools);
  $("catTitle").textContent=tCat(cat);
  $("catSub").textContent=tStr("toolsCount").replace("{n}",tools.length);
  var edEl=$("catEditorial");if(edEl)edEl.innerHTML=catEditorialHTML(cat);
  /* Image UX B6: featured is curated by everyday use, not registry order
     (which put Image to Base64 in the flagship row). */
  /* Featured revamp (12 Dec): every category's Featured row is curated by
     everyday-job frequency, not registry order (which led PDF with
     text-pdf and AI with a token counter). Medical Coding featured is
     the homepage deck top-6 (lookup, validator, booklet, codebook,
     compare, 7th character). */
  var SP_B6_FEATURED={
  "PDF":["scan-pdf","pdf-merge","pdf-compress","pdf-split","pdf-word","jpg-pdf"],
  "Images":["image-compress","image-resize","image-convert","photo-editor","img-bgremove","passport-photo"],
  "Office":["office-converter","doc-studio","sheet-studio","slide-studio","oc-xlsx-csv","oc-docx-md"],
  "AI Tools":["ai-chatpdf-key","ai-summarize","ai-bgremove","ai-translate","ai-whisper","ai-vision-key"],
  "Data & Formats":["json-format","csv-json","json-csv","json-yaml","csv-dedupe","mock-data"],
  "Data Engineering":["snowflake-cost","dbt-model","airflow-dag","soda-gen","api-pipeline","er-diagrammer"],
  "SQL & Databases":["sql-format","sql-playground","sql-in","sql-dialect","sql-explainer","explain-visualizer"],
  "Developer":["regex","jwt","base64","uuid","cron","hash"],
  "Business & Finance":["gst-invoice","invoice-gen","resume-builder","pos-bill","gst-filing","emi"],
  "Money":["upi-qr","income-tax","home-loan-eligibility","take-home-salary","expense-splitter","lakh-crore"],
  "Files":["file-info","zip-creator","zip-extract","file-compare","exif-viewer","batch-renamer"],
  "Text":["case","diff","find-replace","dedupe-lines","summarizer","slug"],
  "Utilities":["qr-code","unit-convert","age-calc","date-diff","discount-calc","tz-convert"],
  "Security":["password","aadhaar-pan","encrypt-text","totp","secret-scanner","api-key-gen"],
  "Design":["color-full","gradient","palette-gen","contrast","whiteboard","svg-optimizer"],
  "Social & Marketing":["social-image-maker","social-sizer","utm","whatsapp-link","og-preview","hashtags"],
  "Media":["ocr","ocr-search-pdf","tts","video-compress","audio-trim","gif-editor"],
  "Productivity":["workflow-builder","interval-timer","alarm-clock","shopping-list","tally-counter","cooking-converter"],
  "Agent Skills":["agent-skills-explorer","agent-skills-starter-packs","agent-skills-lifecycle","agent-personas","agent-skills-templates","agent-skills-mcp-templates"],
  "Students":["mental-maths","multiplication-tables","speed-distance-time","roman-numerals"],
  "Health":["water-intake","bp-checker","body-fat","protein-intake","heart-rate-zones","eye-break-timer"],
  "Medical Coding":["med-cm-lookup","med-validator","med-icd-booklet","med-my-codebook","med-code-compare","med-7th-char"]};
  var featIds=SP_B6_FEATURED[cat];
  var feat=featIds?featIds.map(function(id){return tools.filter(function(x){return x.id===id;})[0];}).filter(Boolean):tools.slice(0,3);
  $("catFeatured").innerHTML=feat.map(catCardHTML).join("");
  var pop=tools.filter(function(t){return MOST_USED.indexOf(t.id)>=0;});
  pop.sort(function(a,b){return MOST_USED.indexOf(a.id)-MOST_USED.indexOf(b.id);});
  if(pop.length<5)tools.forEach(function(t){if(pop.length<5&&pop.indexOf(t)<0)pop.push(t);});
  $("catPopular").innerHTML=pop.slice(0,5).map(function(t,i){return catPopRowHTML(t,i+1);}).join("");
  var q=CATVIEW.filter.toLowerCase();
  var list=tools.filter(function(t){return !q||tName(t).toLowerCase().indexOf(q)>=0||t.name.toLowerCase().indexOf(q)>=0||tDesc(t).toLowerCase().indexOf(q)>=0;});
  list=toolsWithTags(list,CATVIEW.tags);
  list=sortToolsBy(list,CATVIEW.sort);
  /* Image UX B6: on Images with the recommended sort and no filter, group
     by job (high-usage first inside each group) instead of registry order,
     which buried compare/viewer/dimensions at the bottom. Any other sort
     or an active filter keeps the flat list the user asked for. */
  var SP_B6_GROUPS=[
    ["Convert & shrink",["image-compress","image-convert","image-resize","image-to-bmp","svg-png","image-base64","base64-image","favicon-set"]],
    ["Edit & enhance",["photo-editor","img-crop","image-cropsquare","img-circle","image-rotate","image-flip","img-bgremove","thumbnail-outline","image-watermark","image-grayscale","image-invert","image-blur","image-pixelate","image-sharpen","img-effects","img-border","img-caption","meme-generator","image-round-corners","image-redaction-studio","screenshot-studio","img-sigextract","img-winframe","img-cbsim"]],
    ["Batch & combine",["batch-image","batch-transform","img-combine","contact-sheet","gif-maker","image-splitter"]],
    ["Inspect & check",["img-dimensions","img-viewer","img-compare","print-size","image-palette","img-stripmeta"]],
    ["Create",["passport-photo","wallpaper-gen","image-ascii"]]];
  if(cat==="Images"&&(!CATVIEW.sort||CATVIEW.sort==="rec")&&!CATVIEW.filter&&!CATVIEW.tags.length){
    var byId={};list.forEach(function(x){byId[x.id]=x;});
    var groupedHtml="",seenIds={};
    SP_B6_GROUPS.forEach(function(grp){
      var members=grp[1].map(function(id){return byId[id];}).filter(Boolean);
      if(!members.length)return;
      members.forEach(function(x){seenIds[x.id]=1;});
      groupedHtml+='<h3 class="cat-group-head" style="grid-column:1/-1;margin:18px 0 2px;font-size:1.05rem">'+esc(grp[0])+"</h3>"+
        members.map(catCardHTML).join("");
    });
    var rest=list.filter(function(x){return !seenIds[x.id];});
    if(rest.length)groupedHtml+='<h3 class="cat-group-head" style="grid-column:1/-1;margin:18px 0 2px;font-size:1.05rem">More image tools</h3>'+rest.map(catCardHTML).join("");
    $("catAll").innerHTML=groupedHtml;
  }else{
    $("catAll").innerHTML=list.map(catCardHTML).join("");
  }
  var chipsEl=$("catTagChips");
  if(chipsEl){chipsEl.innerHTML=tagChipsHTML(tools,CATVIEW.tags);wireTagChips(chipsEl,CATVIEW.tags,function(){renderCatView();});}
  var meta=$("catFilterMeta");
  if(meta){
    var filtering=CATVIEW.tags.length||CATVIEW.filter||CATVIEW.sort!=="rec";
    meta.innerHTML="<span>"+list.length+" of "+tools.length+" tools"+(CATVIEW.tags.length?" · tags: "+CATVIEW.tags.map(tagLabel).join(", "):"")+"</span>"+(filtering?'<button type="button" class="fclear" id="catClearFilters">Clear all filters</button>':"");
    var cb=$("catClearFilters");
    if(cb)cb.addEventListener("click",function(){CATVIEW.tags=[];CATVIEW.filter="";CATVIEW.sort="rec";var fi=$("catFilter");if(fi)fi.value="";var cs=$("catSort");if(cs)cs.value="rec";renderCatView();if(typeof syncRoute==="function")syncRoute();});
  }
  var emptyEl=$("catEmpty");
  emptyEl.hidden=list.length>0;
  if(!list.length)emptyEl.innerHTML='No tool in this category matches. <button type="button" class="fclear" id="catEmptyClear">Clear all filters</button>';
  var ec=$("catEmptyClear");
  if(ec)ec.addEventListener("click",function(){CATVIEW.tags=[];CATVIEW.filter="";CATVIEW.sort="rec";var fi=$("catFilter");if(fi)fi.value="";var cs=$("catSort");if(cs)cs.value="rec";renderCatView();if(typeof syncRoute==="function")syncRoute();});
  Array.prototype.forEach.call(document.querySelectorAll("#catView [data-goto]"),function(b){
    b.addEventListener("click",function(e){if(spNavClick(e))gotoTool(b.getAttribute("data-goto"));});
  });
  Array.prototype.forEach.call(document.querySelectorAll("#catView [data-cat-all]"),function(b){
    b.addEventListener("click",function(e){if(spNavClick(e))openCategory(b.getAttribute("data-cat-all"));});
  });
  if(typeof spLocaleizeAnchors==="function")spLocaleizeAnchors($("catView"));
  var f=$("catFilter"),s=$("catSort");
  if(f&&!f.getAttribute("data-wired")){f.setAttribute("data-wired","1");f.addEventListener("input",function(){CATVIEW.filter=f.value;renderCatView();var nf=$("catFilter");nf.focus();var v=nf.value;nf.setSelectionRange(v.length,v.length);});}
  if(s&&!s.getAttribute("data-wired")){s.setAttribute("data-wired","1");s.addEventListener("change",function(){CATVIEW.sort=s.value;renderCatView();if(typeof syncRoute==="function")syncRoute();});}
}
function fmtBytes(n){
  if(n==null||isNaN(n))return "";
  if(n<1024)return Math.round(n)+" B";
  if(n<1048576)return (n/1024).toFixed(1)+" KB";
  if(n<1073741824)return (n/1048576).toFixed(2).replace(/\.?0+$/,"")+" MB";
  return (n/1073741824).toFixed(2).replace(/\.?0+$/,"")+" GB";
}
/* ===== Shared file-tool shell: truthful status, validate-on-select,
   verb CTA, append-never-replace queues (Batch 1 PDF UX) =====
   One status truth: selection/validation state lives in the drop zone
   (.dz-status); run working/done/error lives in the message under the
   CTA (#fileMsg/#imgMsg). Nothing says "Done" until a run finishes. */
var DZONES={};
var SP_PENDING_APPEND=null; /* {inputId, base:[File], toolId} set by Browse/drop on a multi-file tool */
var SP_RUNNING=false;
var SP_LAST_FILES={file:[],image:[]}; /* last validated queue per shell input */
var SP_VERBS={"pdf-merge":"Merge PDFs","pdf-compress":"Compress PDF","pdf-split":"Split PDF","pdf-rotate":"Rotate PDF","pdf-delete":"Delete pages","pdf-extract-pages":"Extract pages","pdf-split-size":"Split by size","pdf-split-text":"Split by text","pdf-split-bookmark":"Split at bookmarks","pdf-to-zip":"Make ZIP","pdf-reorder":"Reorder pages","pdf-watermark":"Add watermark","pdf-pagenum":"Add page numbers","pdf-word":"Convert to Word","pdf-to-docx":"Convert to Word","pdf-jpg":"Convert to images","jpg-pdf":"Create PDF","pdf-anyimg":"Create PDF","pdf-protect":"Protect PDF","pdf-unlock":"Unlock PDF","pdf-sign":"Sign PDF","pdf-extractimg":"Extract images","pdf-crop":"Crop PDF","pdf-resize":"Resize PDF","pdf-nup":"Make sheets","pdf-flatten":"Flatten PDF","pdf-split-bookmark":"Split at bookmarks","pdf-metadata":"Save metadata","pdf-repair":"Repair PDF","pdf-text":"Extract text","zip-creator":"Create ZIP","zip-extract":"Extract ZIP","file-hash":"Fingerprint file","file-compare":"Compare files","img-compare":"Compare images","docx-pdf":"Convert to PDF","xlsx-pdf":"Convert to PDF","pptx-pdf":"Convert to PDF","pdf-changepw":"Change password","pdf-restrict":"Restrict permissions","pdf-redact":"Black out text","pdf-secure-redact":"Redact permanently","pdf-sanitize":"Sanitize PDF","pdf-privacy-scan":"Scan for privacy risks","pdf-redaction-check":"Check this redaction","pdf-remove-restrictions":"Remove restrictions","pdf-sig-check":"Check signature","pdf-viewer":"Open PDF","pdf-info":"Show PDF info","pdf-inspect":"Inspect PDF","pdf-metadata":"Update metadata","pdf-size-analyzer":"Analyze size","pdf-font-inspector":"Inspect fonts","pdf-compare":"Compare PDFs","pdf-annotator":"Add annotation","pdf-add-image":"Add image to PDF","pdf-stamp":"Stamp PDF","pdf-editor":"Edit PDF","pdf-header-footer":"Add header & footer","pdf-bates":"Add Bates numbers","pdf-flip":"Flip pages","pdf-formfill":"Fill form / list fields","pdf-screenshot":"Capture page region","pdf-insert-pages":"Insert pages","pdf-interleave":"Interleave PDFs","pdf-altmerge":"Alternate-merge PDFs","pdf-remove-blank":"Remove blank pages","pdf-toc":"Add contents page","pdf-split-text":"Extract matching pages","pdf-markdown":"Convert to Markdown","pdf-html":"Convert to HTML","pdf-json":"Convert to JSON","pdf-to-xml":"Convert to XML","pdf-to-zip":"Split into ZIP","img-viewer":"View image","img-dimensions":"Show dimensions","img-combine":"Combine images","contact-sheet":"Make contact sheet","batch-image":"Process images","batch-transform":"Transform images","gif-maker":"Make GIF","exif-viewer":"View EXIF data"};
var SP_MIN_FILES={"file-compare":2,"img-compare":2,"pdf-compare":2,"pdf-interleave":2,"pdf-altmerge":2,"pdf-add-image":2,"gif-maker":2,"img-combine":2};
/* Real count/format requirements stated in the drop zone (Image UX B1).
   Only limits the engines actually enforce — nothing invented. */
var SP_IMG_MULTI={"image-convert":1,"image-resize":1,"image-watermark":1,"image-rotate":1,"image-flip":1};
var SP_DZ_NOTE={"image-convert":"one image or a batch — as many as you like","image-resize":"one image or a batch — as many as you like","image-watermark":"one image or a batch — as many as you like","image-rotate":"one image or a batch — as many as you like","image-flip":"one image or a batch — as many as you like","img-compare":"2 images — original first, edited second","gif-maker":"at least 2 images, in frame order","img-combine":"at least 2 images","batch-image":"as many images as you like","batch-transform":"as many images as you like","contact-sheet":"as many images as you like"};
function spVerb(t){
  if(!t)return tStr("runBtn");
  if(SP_VERBS[t.id])return SP_VERBS[t.id];
  var n=String(t.name||"").replace(/\s*\([^)]*\)\s*/g," ").replace(/\s+/g," ").trim();
  var m=n.match(/^PDF\s*(?:→|->|to)\s*(.+)$/i);
  if(m)return "Convert to "+m[1].replace(/^\./,"").trim();
  if(/→\s*PDF$/i.test(n)||/\bto PDF$/i.test(n))return "Convert to PDF";
  return n||tStr("runBtn");
}
/* Plain-words description of an accept="" list: {label, noun, a} */
function spAcceptInfo(accept){
  var toks=String(accept||"").split(",").map(function(s){return s.trim().toLowerCase();}).filter(Boolean);
  if(!toks.length)return {label:"Any file type",noun:"file",a:"a file",toks:toks};
  var names=[],noun="file",a="a file";
  function add(x){if(names.indexOf(x)<0)names.push(x);}
  toks.forEach(function(tok){
    if(tok==="application/pdf"||tok===".pdf"){add("PDF");noun="PDF";a="a PDF";}
    else if(tok==="image/*"){add("Images (JPG, PNG, WebP and more)");noun="image";a="an image";}
    else if(tok==="image/jpeg"||tok===".jpg"||tok===".jpeg"){add("JPG images");noun="JPG image";a="a JPG image";}
    else if(tok==="image/gif"){add("GIF images");noun="GIF image";a="a GIF image";}
    else if(tok===".svg"||tok==="image/svg+xml"){add("SVG images");noun="SVG image";a="an SVG image";}
    else if(tok==="audio/*"){add("Audio files");noun="audio file";a="an audio file";}
    else if(tok==="video/*"){add("Video files");noun="video file";a="a video file";}
    else if(tok.indexOf("wordprocessingml")>=0||tok===".docx"){add("Word documents (.docx)");noun="Word document";a="a Word document";}
    else if(tok.indexOf("spreadsheetml")>=0||tok===".xlsx"){add("Excel spreadsheets (.xlsx)");noun="Excel spreadsheet";a="an Excel spreadsheet";}
    else if(tok.indexOf("presentationml")>=0||tok===".pptx"){add("PowerPoint files (.pptx)");noun="PowerPoint file";a="a PowerPoint file";}
    else if(tok===".zip"||tok==="application/zip"){add("ZIP files");noun="ZIP file";a="a ZIP file";}
    else if(tok===".cbz"){add("CBZ comic files");noun="CBZ file";a="a CBZ file";}
    else if(tok===".epub"){add("EPUB books");noun="EPUB book";a="an EPUB book";}
    else if(tok===".eml"){add("Email files (.eml)");noun="email file";a="an email file";}
    else if(/^\.(ttf|otf|woff2?)$/.test(tok)||tok==="font/*"){add("Font files");noun="font file";a="a font file";}
    else if(tok.charAt(0)==="."){add(tok.slice(1).toUpperCase()+" files");}
    else if(tok.slice(-2)==="/*"){add(tok.slice(0,-2)+" files");}
    else add(tok);
  });
  return {label:names.join(" or "),noun:noun,a:a,toks:toks};
}
function spFileExt(f){var m=String(f.name||"").toLowerCase().match(/\.([a-z0-9]+)$/);return m?m[1]:"";}
function spTypeMatches(f,info){
  if(!info.toks.length)return true;
  var ext="."+spFileExt(f),type=String(f.type||"").toLowerCase();
  return info.toks.some(function(tok){
    if(tok.charAt(0)===".")return tok===ext;
    if(tok.slice(-2)==="/*")return type.indexOf(tok.slice(0,-1))===0;
    return type===tok;
  });
}
/* Magic-byte check for formats with a reliable signature. Returns a
   Promise of true (looks real / cannot tell) or false (damaged/renamed). */
function spMagicOk(f){
  var ext=spFileExt(f),type=String(f.type||"").toLowerCase();
  var kind=null;
  if(ext==="pdf"||type==="application/pdf")kind="pdf";
  else if(["zip","docx","xlsx","pptx","epub","cbz","odt","ods","odp"].indexOf(ext)>=0)kind="zip";
  else if(ext==="jpg"||ext==="jpeg"||type==="image/jpeg")kind="jpg";
  else if(ext==="png"||type==="image/png")kind="png";
  else if(ext==="gif"||type==="image/gif")kind="gif";
  else if(ext==="webp"||type==="image/webp")kind="webp";
  else if(ext==="bmp"||type==="image/bmp")kind="bmp";
  else if(ext==="svg"||type==="image/svg+xml")kind="svg";
  if(!kind||!f.slice)return Promise.resolve(true);
  return f.slice(0,1024).arrayBuffer().then(function(buf){
    var b=new Uint8Array(buf);
    function has(sig,from){for(var i=0;i<sig.length;i++)if(b[(from||0)+i]!==sig[i])return false;return true;}
    if(kind==="pdf"){ /* header may sit after a short junk prefix */
      for(var i=0;i+4<b.length&&i<1024;i++)if(has([0x25,0x50,0x44,0x46,0x2d],i))return true;
      return false;
    }
    if(kind==="zip")return has([0x50,0x4b,0x03,0x04])||has([0x50,0x4b,0x05,0x06])||has([0x50,0x4b,0x07,0x08]);
    if(kind==="jpg")return has([0xff,0xd8,0xff]);
    if(kind==="png")return has([0x89,0x50,0x4e,0x47]);
    if(kind==="gif")return has([0x47,0x49,0x46,0x38]);
    if(kind==="webp")return has([0x52,0x49,0x46,0x46])&&has([0x57,0x45,0x42,0x50],8);
    if(kind==="bmp")return has([0x42,0x4d]);
    if(kind==="svg"){var s="";for(var j=0;j<b.length;j++)s+=String.fromCharCode(b[j]);return s.toLowerCase().indexOf("<svg")>=0;}
    return true;
  }).catch(function(){return true;});
}
/* Decode check for image picks: magic bytes pass a truncated file, so
   actually open it (downscaled where the browser allows) before queueing.
   Resolves true when the browser can read it, false when it cannot. */
function spDecodeOk(f){
  /* Tail check first: a truncated file can still "decode" partially in
     some browsers, but its end marker is missing. */
  var ext=spFileExt(f),type=String(f.type||"").toLowerCase();
  var kind=(ext==="jpg"||ext==="jpeg"||type==="image/jpeg")?"jpg":(ext==="png"||type==="image/png")?"png":(ext==="gif"||type==="image/gif")?"gif":(ext==="webp"||type==="image/webp")?"webp":(ext==="bmp"||type==="image/bmp")?"bmp":null;
  if(kind&&f.slice){
    return f.slice(Math.max(0,f.size-16)).arrayBuffer().then(function(buf){
      var b=new Uint8Array(buf),s="";
      for(var i=0;i<b.length;i++)s+=String.fromCharCode(b[i]);
      var ok=true;
      if(kind==="png")ok=s.indexOf("IEND")>=0;
      else if(kind==="jpg")ok=b.length>=2&&b[b.length-2]===0xff&&b[b.length-1]===0xd9;
      else if(kind==="gif")ok=b.length>=1&&b[b.length-1]===0x3b;
      else if(kind==="webp"||kind==="bmp"){
        return f.slice(0,8).arrayBuffer().then(function(h){
          var dv=new DataView(h);
          var declared=kind==="webp"?dv.getUint32(4,true)+8:dv.getUint32(2,true);
          if(declared>f.size)return false;
          return spDecodePixels(f);
        }).catch(function(){return spDecodePixels(f);});
      }
      if(!ok)return false;
      return spDecodePixels(f);
    }).catch(function(){return spDecodePixels(f);});
  }
  return spDecodePixels(f);
}
function spDecodePixels(f){
  return new Promise(function(resolve){
    var done=false;function fin(v){if(!done){done=true;resolve(v);}}
    setTimeout(function(){fin(true);},12000); /* never hang the queue on a huge file */
    try{
      if(window.createImageBitmap&&!/svg/i.test(f.type||"")&&!/\.svg$/i.test(f.name||"")){
        var p;
        try{p=createImageBitmap(f,{resizeWidth:64,resizeQuality:"low"});}catch(e){p=createImageBitmap(f);}
        p.then(function(bm){if(bm&&bm.close)bm.close();fin(true);},function(){
          /* Some formats decode via <img> but not createImageBitmap. */
          var u=URL.createObjectURL(f),im=new Image();
          im.onload=function(){URL.revokeObjectURL(u);fin(true);};
          im.onerror=function(){URL.revokeObjectURL(u);fin(false);};
          im.src=u;
        });
        return;
      }
    }catch(e){}
    var u2=URL.createObjectURL(f),im2=new Image();
    im2.onload=function(){URL.revokeObjectURL(u2);fin(true);};
    im2.onerror=function(){URL.revokeObjectURL(u2);fin(false);};
    im2.src=u2;
  });
}
function dzFiles(input){return input&&input.files?Array.prototype.slice.call(input.files):[];}
/* Loaded preview (Image UX B2): image chips carry a thumbnail plus
   dimensions, format and size, decoded locally (same canvas-thumbnail
   idea as recent-files.js thumbOf, here via object URL + <img>). */
var SP_THUMB_CACHE=(typeof WeakMap!=="undefined")?new WeakMap():null;
function spIsImageFile(f){
  return /^image\//.test(f.type||"")||/\.(png|jpe?g|webp|gif|bmp|svg|avif)$/i.test(f.name||"");
}
function spImgFormat(f){
  var m=String(f.name||"").match(/\.([a-z0-9]+)$/i);
  var ext=m?m[1].toUpperCase():String(f.type||"").split("/")[1];
  if(!ext)return "";
  ext=ext.replace("JPEG","JPG").replace("+XML","");
  return ext.toUpperCase();
}
function spThumbFor(f,cb){
  var hit=SP_THUMB_CACHE&&SP_THUMB_CACHE.get(f);
  if(hit){cb(hit);return;}
  var url;
  try{url=URL.createObjectURL(f);}catch(e){cb(null);return;}
  var im=new Image(),done=false;
  function fin(info){
    if(done)return;done=true;
    if(info&&SP_THUMB_CACHE)SP_THUMB_CACHE.set(f,info);
    cb(info);
  }
  im.onload=function(){fin({url:url,w:im.naturalWidth||im.width,h:im.naturalHeight||im.height});};
  im.onerror=function(){fin(null);};
  setTimeout(function(){fin(null);},6000);
  im.src=url;
}
function dzRenderChips(key){
  var z=DZONES[key];if(!z)return;
  var files=dzFiles(z.input);
  var countBadge=files.length>1?'<span class="dcount">'+files.length+(files.every(spIsImageFile)?" images":" files")+"</span>":"";
  /* Image UX B6 (parity floor): A–Z sort for multi-image queues. */
  if(files.length>1&&z.input.multiple&&files.every(spIsImageFile))
    countBadge+='<button type="button" class="act2" data-dz-sortaz="1" style="padding:4px 10px;font-size:.8rem">Sort A–Z</button>';
  z.chips.innerHTML=countBadge+files.map(function(f,i){
    if(spIsImageFile(f)){
      var fmt=spImgFormat(f);
      return '<span class="dchip dchip-img"><img class="dthumb" data-dthumb="'+i+'" alt=""><span>'+esc(f.name)+'</span><span class="dmeta" data-dmeta="'+i+'">'+(fmt?fmt+" · ":"")+fmtBytes(f.size)+'</span><button type="button" data-dz-remove="'+i+'" aria-label="Remove '+esc(f.name)+'">✕</button></span>';
    }
    return '<span class="dchip"><span>'+esc(f.name)+'</span><span class="dsize">'+fmtBytes(f.size)+'</span><button type="button" data-dz-remove="'+i+'" aria-label="Remove '+esc(f.name)+'">✕</button></span>';
  }).join("");
  files.forEach(function(f,i){
    if(!spIsImageFile(f))return;
    spThumbFor(f,function(info){
      if(!info)return;
      var img=z.chips.querySelector('[data-dthumb="'+i+'"]');
      var meta=z.chips.querySelector('[data-dmeta="'+i+'"]');
      /* The queue may have changed while decoding — only paint if this
         chip still stands for the same file. */
      if(dzFiles(z.input)[i]!==f)return;
      if(img)img.src=info.url;
      if(meta&&info.w&&info.h){
        var fmt=spImgFormat(f);
        meta.textContent=info.w+"×"+info.h+(fmt?" · "+fmt:"")+" · "+fmtBytes(f.size);
      }
    });
  });
  Array.prototype.forEach.call(z.chips.querySelectorAll("[data-dz-remove]"),function(b){
    b.addEventListener("click",function(){
      var idx=parseInt(b.getAttribute("data-dz-remove"),10);
      var dt=new DataTransfer();
      dzFiles(z.input).forEach(function(f,i){if(i!==idx)dt.items.add(f);});
      z.input.files=dt.files;
      z.input.dispatchEvent(new Event("change",{bubbles:true}));
    });
  });
  var sortBtn=z.chips.querySelector("[data-dz-sortaz]");
  if(sortBtn)sortBtn.addEventListener("click",function(){
    var sorted=dzFiles(z.input).slice().sort(function(a,b){return a.name.localeCompare(b.name,undefined,{numeric:true});});
    var dt2=new DataTransfer();sorted.forEach(function(f){dt2.items.add(f);});
    z.input.files=dt2.files;
    z.input.dispatchEvent(new Event("change",{bubbles:true}));
  });
  var browse=z.zone.querySelector('[data-dz-act="browse"]');
  if(browse){
    browse.textContent=(z.input.multiple&&files.length)?"Add more files":tStr("dzBrowse");
  }
}
function dzSetStatus(key,text,kind){
  var z=DZONES[key];if(!z)return;
  z.status.textContent=text||"";
  z.status.className="dz-status"+(kind?" "+kind:"");
}
function dzProgress(key,on){
  var z=DZONES[key];if(!z)return;
  if(on){z.bar.hidden=false;z.bar.firstChild.style.width="35%";clearInterval(z._pi);var w=35;z._pi=setInterval(function(){w=Math.min(w+9,88);z.bar.firstChild.style.width=w+"%";},220);}
  else{clearInterval(z._pi);z.bar.firstChild.style.width="100%";setTimeout(function(){z.bar.hidden=true;z.bar.firstChild.style.width="0%";},450);}
}
/* Run-state messages (#fileMsg/#imgMsg) never echo into the drop zone:
   the drop zone owns selection state, the CTA area owns run state.
   Working clears the ready line; a run error clears stale results. */
function dzSyncFromMsg(key){
  var z=DZONES[key];if(!z)return;
  var m=$(z.msgId);if(!m)return;
  var txt=m.textContent||"";
  if(!txt)return;
  if(txt===tStr("dzWorking")){SP_RUNNING=true;dzProgress(key,true);if(key==="file"||key==="image")dzSetStatus(key,"","");else dzSetStatus(key,txt,"");return;}
  dzProgress(key,false);
  var isErr=m.className.indexOf("err")>=0;
  if(key==="file"||key==="image"){
    if(isErr&&SP_RUNNING){
      if(typeof clearDlBar==="function")clearDlBar();
      var fr=$("fileResult");if(fr&&key==="file"&&!(window.__FQ&&__FQ.files&&__FQ.files.length))fr.innerHTML="";
      var sr=$("spResult");if(sr&&key==="file"&&!sr.dataset.spKeep){sr.innerHTML="";sr.hidden=true;}
      var ir=$("imgResult");if(ir&&key==="image"){ir.innerHTML="";if(typeof spClearImgCard==="function")spClearImgCard();}
    }
    SP_RUNNING=false;
    dzSetStatus(key,"","");
    spSyncCtas();
    return;
  }
  dzSetStatus(key,txt,isErr?"err":"ok");
}
function spReadyText(key,count){
  var verb=(key==="image")?($("imgRun")?$("imgRun").textContent:"Run"):spVerb(activeTool);
  if(key==="file"&&activeTool&&count===1){
    if(activeTool.id==="pdf-delete")return "Ready — tap the pages to remove, then press Delete pages.";
    if(activeTool.id==="pdf-reorder")return "Ready — drag pages into order, then press Reorder pages.";
    if(activeTool.id==="pdf-rotate")return "Ready — turn a page, then press Rotate.";
  }
  if(count>1)return count+((key==="image"||(activeTool&&/image/.test(activeTool.fileAccept||"")))?" images":" files")+" ready — press "+verb+".";
  /* Image UX B6: inspect tools show on select — no extra Run press. */
  if(key==="file"&&activeTool&&activeTool.id==="img-viewer")return "Opening your image…";
  if(key==="file"&&activeTool&&activeTool.id==="img-dimensions")return "Reading its details…";
  return "Ready — press "+verb+".";
}
function spSyncCtas(){
  var fi=$("fileIn"),run=$("fileRun"),hint=$("fileRunHint");
  if(run&&activeTool){
    var verb=spVerb(activeTool);
    if(!SP_RUNNING)run.textContent=verb;
    var n=fi?dzFiles(fi).length:0;
    if(window.__FQ&&__FQ.toolId===activeTool.id)n=__FQ.files.length;
    var min=SP_MIN_FILES[activeTool.id]||1;
    run.disabled=SP_RUNNING||n<min;
    var sp2v=(typeof sp2CtaState==="function")?sp2CtaState(n):null;
    if(sp2v&&!SP_RUNNING){
      run.textContent=sp2v.label;
      run.disabled=!!sp2v.disabled;
      if(hint)hint.textContent=sp2v.hint||"";
    }else if(hint){
      if(n<min){
        var info=spAcceptInfo(activeTool.fileAccept||(fi?fi.accept:""));
        var plural=info.noun==="image"?"images":info.noun==="PDF"?"PDFs":info.noun+" files";
        hint.textContent=(min>1?("Choose "+min+" "+plural+" first"):("Choose "+info.a+" first"));
      }else hint.textContent="";
    }
  }
  var im=$("imgFile"),irun=$("imgRun"),ihint=$("imgRunHint");
  if(irun){
    var has=im&&dzFiles(im).length>0;
    irun.disabled=!has;
    if(ihint)ihint.textContent=has?"":"Choose an image first";
  }
}
function spArmAppend(input){
  if(input.multiple){
    var cur=dzFiles(input);
    if(cur.length)SP_PENDING_APPEND={inputId:input.id,base:cur,toolId:activeTool?activeTool.id:null};
  }
}
/* Validate-on-select gate for the shared shell inputs. Capture phase on
   document so no other change listener ever sees an invalid file queued.
   Invalid files are named and never added; an existing queue survives. */
document.addEventListener("change",function(e){
  var input=e.target;
  if(!input||(input.id!=="fileIn"&&input.id!=="imgFile")||e.__spValidated)return;
  var key=input.id==="imgFile"?"image":"file";
  var incoming=dzFiles(input);
  var pending=(SP_PENDING_APPEND&&SP_PENDING_APPEND.inputId===input.id&&(!activeTool||SP_PENDING_APPEND.toolId===activeTool.id))?SP_PENDING_APPEND:null;
  SP_PENDING_APPEND=null;
  e.stopPropagation();
  var base=pending?pending.base:[];
  /* Add-more appends, never replaces (Image UX B1): on a multi-file image
     tool, a fresh pick that does not already contain the queued files is
     merged onto the queue however the picker was opened (Browse, label,
     drop). A pick that is a subset of the queue is a removal — kept as-is. */
  if(!base.length&&input.multiple&&activeTool&&(/image/.test(activeTool.fileAccept||"")||activeTool.special==="image")&&SP_LAST_FILES[key]&&SP_LAST_FILES[key].length){
    var lastQ=SP_LAST_FILES[key];
    var isSubset=incoming.length&&incoming.every(function(f){return lastQ.indexOf(f)>=0;});
    if(!isSubset)base=lastQ.slice();
  }
  var accept=(key==="file"&&activeTool)?(activeTool.fileAccept||input.accept||""):(input.accept||"");
  var info=spAcceptInfo(accept);
  if(!input.multiple&&incoming.length>1)incoming=incoming.slice(0,1);
  /* Files already in the queue (paste-merge path) are not re-judged. */
  var fresh=incoming.filter(function(f){return base.indexOf(f)<0;});
  var kept=incoming.filter(function(f){return base.indexOf(f)>=0;});
  Promise.all(fresh.map(function(f){
    if(f.size===0)return Promise.resolve({f:f,err:"empty"});
    if(!spTypeMatches(f,info))return Promise.resolve({f:f,err:"type"});
    return spMagicOk(f).then(function(ok){
      if(!ok)return {f:f,err:"damaged"};
      /* Image tools that must decode the file check that now, at select,
         so a truncated/corrupt image is named here — not after Run.
         Excluded: EXIF viewer (metadata can outlive pixel damage),
         Base64 (encodes the bytes as-is) and the AI tools. */
      var decodeCheck=info.noun==="image"&&activeTool&&activeTool.id!=="exif-viewer"&&activeTool.imgMode!=="base64"&&!/^ai-/.test(activeTool.id);
      if(!decodeCheck)return {f:f,err:null};
      return spDecodeOk(f).then(function(dok){return {f:f,err:dok?null:"damaged"};});
    });
  })).then(function(verdicts){
    var accepted=base.concat(kept),rejected=[];
    verdicts.forEach(function(v){if(v.err)rejected.push(v);else accepted.push(v.f);});
    /* An all-invalid pick never destroys the queue already there. */
    var restored=false;
    if(!accepted.length&&rejected.length&&SP_LAST_FILES[key]&&SP_LAST_FILES[key].length){
      accepted=SP_LAST_FILES[key].slice();restored=true;
    }
    SP_LAST_FILES[key]=accepted.slice();
    if(!input.multiple&&accepted.length>1)accepted=accepted.slice(accepted.length-1);
    var dt=new DataTransfer();
    accepted.forEach(function(f){dt.items.add(f);});
    try{input.files=dt.files;}catch(err){}
    var ev=new Event("change",{bubbles:true});ev.__spValidated=true;
    input.dispatchEvent(ev);
    /* A changed selection invalidates any earlier result/download. */
    if(typeof clearDlBar==="function")clearDlBar();
    if(key==="file"&&!(window.__FQ&&__FQ.files&&__FQ.files.length)){var fr=$("fileResult");if(fr)fr.innerHTML="";var sr0=$("spResult");if(sr0&&!sr0.dataset.spKeep){sr0.innerHTML="";sr0.hidden=true;}}
    if(key==="image"){var ir=$("imgResult");if(ir)ir.innerHTML="";if(typeof spClearImgCard==="function")spClearImgCard();}
    var m=$(key==="image"?"imgMsg":"fileMsg");
    if(m&&!SP_RUNNING){m.textContent="";m.className="msg";}
    if(rejected.length){
      var parts=rejected.slice(0,3).map(function(v){
        if(v.err==="empty")return "“"+v.f.name+"” is empty (0 bytes), so it wasn't added.";
        if(v.err==="type")return "“"+v.f.name+"” isn't "+info.a+" — this tool needs "+info.label+", so it wasn't added.";
        if(activeTool&&activeTool.id==="pdf-repair")return "“"+v.f.name+"” doesn't start like a PDF at all, so even Repair can't use it — it wasn't added. Pick the damaged PDF itself.";
        if(info.noun==="image")return "“"+v.f.name+"” couldn't be opened as an image here — it may be damaged, renamed, or a format this browser can't read (like HEIC), so it wasn't added. Try a JPG or PNG copy.";
        return "“"+v.f.name+"” has the right name but doesn't look like a real "+info.noun+" inside — it may be damaged or renamed, so it wasn't added. Try a different copy.";
      });
      if(rejected.length>3)parts.push("And "+(rejected.length-3)+" more file(s) weren't added.");
      if(accepted.length)parts.push((base.length||restored)?"Your earlier file(s) are still queued — press "+(key==="image"?$("imgRun").textContent:spVerb(activeTool))+" when ready.":spReadyText(key,accepted.length));
      dzSetStatus(key,parts.join(" "),"err");
    }else if(accepted.length){
      dzSetStatus(key,spReadyText(key,accepted.length),"ok");
    }else{
      dzSetStatus(key,"","");
    }
    dzRenderChips(key);
    if(typeof sp2OnFiles==="function")sp2OnFiles(key);
    spSyncCtas();
    /* Image UX B6: viewer/dimensions auto-show the moment a valid image
       lands (picker, drop, paste or handoff) — selecting IS the action. */
    if(key==="file"&&activeTool&&(activeTool.id==="img-viewer"||activeTool.id==="img-dimensions")&&
       accepted.length===1&&verdicts.some(function(v){return !v.err;})){
      var runBtn=$("fileRun");
      if(runBtn&&!runBtn.disabled)setTimeout(function(){runBtn.click();},30);
    }
    if(key==="image"){spImgControls();if(typeof spB3Refresh==="function")spB3Refresh();}
  });
},true);
function buildDropzone(key,inputId,msgId){
  var input=$(inputId);if(!input||DZONES[key])return;
  var zone=document.createElement("div");zone.className="dz";zone.id="dz-"+key;
  zone.innerHTML='<div class="dz-top"><span class="dz-ic" aria-hidden="true">+</span><span class="dz-head"><span class="dz-txt"></span><span class="dz-sub"></span></span><span class="dz-btns"><button type="button" class="act2" data-dz-act="browse"></button><button type="button" class="act2" data-dz-act="paste"></button><button type="button" class="act2" data-dz-act="clear"></button></span></div><div class="dz-files"></div><div class="dz-progress" hidden><i style="width:0%"></i></div><p class="dz-status" role="status" aria-live="polite"></p>';
  input.parentNode.insertBefore(zone,input);
  input.style.display="none";
  var z={input:input,zone:zone,chips:zone.querySelector(".dz-files"),bar:zone.querySelector(".dz-progress"),status:zone.querySelector(".dz-status"),msgId:msgId};
  DZONES[key]=z;
  zone.querySelector('[data-dz-act="browse"]').addEventListener("click",function(){spArmAppend(input);input.click();});
  input.addEventListener("cancel",function(){SP_PENDING_APPEND=null;});
  zone.querySelector('[data-dz-act="clear"]').addEventListener("click",function(){
    SP_PENDING_APPEND=null;SP_RUNNING=false;if(key==="file"||key==="image")SP_LAST_FILES[key]=[];
    input.value="";try{input.files=new DataTransfer().files;}catch(err){}
    dzRenderChips(key);dzSetStatus(key,"","");dzProgress(key,false);
    var m=$(msgId);if(m){m.textContent="";m.className="msg";}
    if(typeof clearDlBar==="function")clearDlBar();else{var dl=$("dlBar");if(dl)dl.hidden=true;}
    if(key==="file"){window.__FQ=null;var fr=$("fileResult");if(fr)fr.innerHTML="";if(typeof sp2Reset==="function")sp2Reset();}
    if(key==="image"){var ir=$("imgResult");if(ir)ir.innerHTML="";if(typeof spClearImgCard==="function")spClearImgCard();spImgControls();}
    spSyncCtas();
  });
  zone.querySelector('[data-dz-act="paste"]').addEventListener("click",function(){
    dzPasteInto(key);
  });
  ["dragenter","dragover"].forEach(function(ev){zone.addEventListener(ev,function(e){e.preventDefault();zone.classList.add("drag");});});
  ["dragleave","drop"].forEach(function(ev){zone.addEventListener(ev,function(e){e.preventDefault();zone.classList.remove("drag");});});
  zone.addEventListener("drop",function(e){
    e.stopPropagation();
    var files=e.dataTransfer&&e.dataTransfer.files;
    if(files&&files.length){spArmAppend(input);input.files=files;input.dispatchEvent(new Event("change",{bubbles:true}));}
  });
  input.addEventListener("change",function(){dzRenderChips(key);});
  var m=$(msgId);
  if(m)new MutationObserver(function(){dzSyncFromMsg(key);}).observe(m,{childList:true,characterData:true,attributes:true,attributeFilter:["class"]});
  refreshDropzones();
}
function dzPasteInto(key){
  var z=DZONES[key];if(!z)return;
  function armToast(){toast(tStr("pressCtrlV"));dzPasteInto._armed=key;}
  function addFile(f){
    var dt=new DataTransfer();
    if(z.input.multiple)dzFiles(z.input).forEach(function(x){dt.items.add(x);});
    dt.items.add(f);
    z.input.files=dt.files;z.input.dispatchEvent(new Event("change",{bubbles:true}));
  }
  if(navigator.clipboard&&navigator.clipboard.read){
    navigator.clipboard.read().then(function(items){
      var got=false;
      items.forEach(function(it){
        it.types.forEach(function(ty){
          if(ty.indexOf("image/")===0||ty==="application/pdf"){
            it.getType(ty).then(function(blob){
              addFile(new File([blob],"pasted-file."+(ty.split("/")[1]||"bin"),{type:ty}));
            });
            got=true;
          }
        });
      });
      if(!got)armToast();
    },function(){armToast();});
  }else armToast();
}
document.addEventListener("paste",function(e){
  var key=dzPasteInto._armed;if(!key)return;
  dzPasteInto._armed=null;
  var z=DZONES[key];if(!z)return;
  var files=e.clipboardData&&e.clipboardData.files;
  if(files&&files.length){
    if(z.input.multiple){
      var dt=new DataTransfer();
      dzFiles(z.input).forEach(function(x){dt.items.add(x);});
      Array.prototype.forEach.call(files,function(f){dt.items.add(f);});
      z.input.files=dt.files;
    }else z.input.files=files;
    z.input.dispatchEvent(new Event("change",{bubbles:true}));
  }
});
function buildDropzones(){
  buildDropzone("file","fileIn","fileMsg");
  buildDropzone("image","imgFile","imgMsg");
  var ir=$("imgRun");
  if(ir&&!ir.getAttribute("data-dz-wired")){ir.setAttribute("data-dz-wired","1");ir.addEventListener("click",function(){if($("imgFile")&&$("imgFile").files.length)dzProgress("image",true);});}
}
function refreshDropzones(){
  Object.keys(DZONES).forEach(function(key){
    var z=DZONES[key];
    var txt=z.zone.querySelector(".dz-txt"),sub=z.zone.querySelector(".dz-sub");
    if(key==="file"&&activeTool){
      var info=spAcceptInfo(activeTool.fileAccept||z.input.accept||"");
      var multi=!!activeTool.fileMultiple;
      var multiWord=info.noun==="image"?"images":info.label==="PDF"?"PDF files":"files";
      if(CUR_LANG==="en")txt.textContent="Drag & drop "+(multi?multiWord:info.a)+" here, or";
      else txt.textContent=tStr("dzDrag");
      var dzNote=SP_DZ_NOTE[activeTool.id];
      sub.textContent=info.label+" · "+(dzNote||(multi?"multiple "+multiWord:"one "+info.noun))+" · "+tStr("localNote");
      var lbl=document.querySelector('label[for="fileIn"]');
      if(lbl&&CUR_LANG==="en")lbl.textContent="Choose "+(multi?multiWord:info.a)+" — or drag & drop "+(multi?"them":"it")+" onto this panel";
    }else if(key==="image"){
      var imgMulti=!!(activeTool&&typeof SP_IMG_MULTI!=="undefined"&&SP_IMG_MULTI[activeTool.id]);
      if(CUR_LANG==="en")txt.textContent=imgMulti?"Drag & drop images here, or":"Drag & drop an image here, or";
      else txt.textContent=tStr("dzDrag");
      var imgNote=activeTool&&SP_DZ_NOTE[activeTool.id];
      sub.textContent="Images (JPG, PNG, WebP and more) · "+(imgNote||"one image")+" · "+(spIsByokTool(activeTool)?spByokNote():tStr("localNote"));
      var ilbl=document.querySelector('label[for="imgFile"]');
      if(ilbl&&CUR_LANG==="en")ilbl.textContent=imgMulti?"Choose images — or drag & drop them onto this panel":"Choose an image — or drag & drop it onto this panel";
    }else{
      /* Extras-upload zones (studios, widgets): same truthful shell as
         the main dropzones — formats, one-image, on-device note. */
      var acc=(z.input.accept||"");
      if(/image/.test(acc)){
        txt.textContent="Drag & drop an image here, or";
        if(sub)sub.textContent="Images (JPG, PNG, WebP and more) · one image · "+tStr("localNote");
      }else{
        txt.textContent=tStr("dzDrag");
        if(sub)sub.textContent=tStr("localNote");
      }
    }
    z.zone.querySelector('[data-dz-act="paste"]').textContent=tStr("dzPaste");
    z.zone.querySelector('[data-dz-act="clear"]').textContent=tStr("dzClear");
    dzRenderChips(key);
  });
  spSyncCtas();
}
/* BYOK AI tools (bring your own key): on Run, content + the user's own key go
   from the browser directly to the provider they chose. Their badge and
   dropzone note must say so; every other tool keeps the on-device wording. */
var SP_BYOK_TOOLS={"ai-settings":1,"ai-chatpdf-key":1,"ai-summarize-key":1,"ai-translate-key":1,"ai-rewrite-key":1,"ai-extract-key":1,"ai-vision-key":1,"ai-sheet-key":1,"ai-code-key":1};
function spIsByokTool(t){return !!(t&&t.id&&SP_BYOK_TOOLS[t.id]);}
function spByokNote(){return "Uses your API key — content goes to your provider";}
function spSyncByokBadge(){
  try{
    var badge=document.querySelector(".td-local");
    if(!badge||typeof activeTool==="undefined"||!activeTool)return;
    var byok=spIsByokTool(activeTool);
    var want=byok?spByokNote():"Runs on your device — nothing uploaded";
    var title=byok?"This BYOK AI tool sends your content from your browser directly to the AI provider you choose, using your own API key. Stackpile never sees your content or key. The on-device AI tools need no key.":"This tool runs in your browser. Your input is not uploaded.";
    if(badge.textContent.replace(/^\s+|\s+$/g,"")!==want)badge.innerHTML='<i aria-hidden="true"></i>'+want;
    if(badge.getAttribute("title")!==title)badge.setAttribute("title",title);
    if(byok)badge.setAttribute("data-byok","1");else badge.removeAttribute("data-byok");
  }catch(e){}
}
(function(){
  try{
    var titleEl=document.getElementById("toolName");
    var host=titleEl&&titleEl.parentNode?titleEl.parentNode:document.body;
    if(host&&typeof MutationObserver!=="undefined"){
      new MutationObserver(function(){spSyncByokBadge();}).observe(host,{childList:true,subtree:true,characterData:true});
    }
  }catch(e){}
  /* app-02.js (loaded after this file) redefines I18N with all languages, so the
     English strings above are overwritten before first paint completes. Patch
     I18N.en back once every script has run; translations are left untouched
     (noted gap — do not machine-translate privacy copy). */
  function patchEn(){
    try{
      if(typeof I18N!=="undefined"&&I18N.en){
        var en=I18N.en;
        en.localNote="Nothing leaves this device, except in BYOK AI tools you connect";
        en.privacy1="Nothing is uploaded — every tool runs on this device, in this tab, except BYOK AI tools you connect with your own key.";
        en.privacy2="No Stackpile account, and your files and text are never tracked or logged by Stackpile. In a BYOK AI tool, your content goes to the provider you chose, under its terms.";
        en.privacy3="Favorites, recents and settings are remembered in this browser only — nothing is sent anywhere, Clear data in Settings wipes them, and BYOK API keys are session-only unless you tick Remember.";
        en.faq1a="Yes. Tools run in your browser, so there is no Stackpile server bill to pass on — no account, no watermark, no per-file limits. BYOK AI tools use your own provider key, so any provider charges are on your provider account.";
        en.faq2a="Nowhere, for almost every tool: files are processed on your device and never uploaded. The exception is the BYOK AI tools — there, pressing Run sends your content from your browser directly to the AI provider you chose, using your own key. Stackpile never sees it. Only small preferences (favorites, recents, settings, language) are remembered in this browser, and Clear data in Settings wipes them.";
        en.faq3a="The on-device AI tools run open models on your device: the first run downloads the model — its size is stated on the tool — and after that it works in the tab, offline. The BYOK AI tools download no model; they call a provider you choose, with your own key, when you press Run.";
        en.faq4a="Once the page has loaded, most tools keep working without a connection, because everything runs locally. On-device AI tools need their one-time model download first, and Markdown maths and diagrams download their open-source rendering engines only when a document uses them; your files still never leave the device. BYOK AI tools need a connection, because they call your chosen provider.";
      }
      if((typeof CUR_LANG==="undefined"||CUR_LANG==="en")&&typeof I18N!=="undefined"&&I18N.en){
        ["localNote","privacy1","privacy2","privacy3","faq1a","faq2a","faq3a","faq4a"].forEach(function(k){
          Array.prototype.forEach.call(document.querySelectorAll('[data-i18n="'+k+'"]'),function(el){el.textContent=I18N.en[k];});
        });
      }
      spSyncByokBadge();
    }catch(e){}
  }
  /* Boot scripts may run after DOMContentLoaded, and app-02.js loads after
     this file, so patch again on window load and after every language
     switch back to English (applyLang would otherwise restore the old
     unscoped English strings from its own table). */
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",patchEn);
  else patchEn();
  [0,250,1000].forEach(function(ms){setTimeout(patchEn,ms);});
  window.addEventListener("load",function(){
    patchEn();
    try{
      if(typeof applyLang==="function"&&!applyLang.__spByokWrapped){
        var origApplyLang=applyLang;
        var wrapped=function(code){var r=origApplyLang.apply(this,arguments);patchEn();return r;};
        wrapped.__spByokWrapped=1;
        window.applyLang=wrapped;
      }
    }catch(e){}
  });
})();
function enhanceExtrasUploads(){
  var ex=$("toolExtras");if(!ex)return;
  var msgEl=ex.querySelector(".msg,.st-msg,.dz-status");
  var msgId=(msgEl&&msgEl.id)?msgEl.id:"toolMsg";
  Array.prototype.forEach.call(ex.querySelectorAll('input[type="file"]'),function(inp){
    if(inp.hasAttribute("hidden"))return;
    var id=inp.id;if(!id)return;
    var key="x-"+id;
    var z=DZONES[key];
    if(z&&z.input!==inp){
      /* The extras were re-rendered since this zone was built — its
         input is a detached node now. Retire the stale zone and build
         a fresh one around the live input. */
      if(z.zone&&z.zone.parentNode)z.zone.parentNode.removeChild(z.zone);
      if(z._pi){clearInterval(z._pi);z._pi=null;}
      delete DZONES[key];z=null;
    }
    if(z)return;
    buildDropzone(key,id,msgId);
  });
}
var HOME_ACCEPT={image:"image/*",pdf:".pdf",csv:".csv,text/csv",json:".json,application/json",zip:".zip",text:".txt,.md,text/plain",audio:"audio/*",video:"video/*",svg:".svg,image/svg+xml",font:".ttf,.otf,.woff,.woff2"};
function routeFileKind(f){
  var n=(f.name||"").toLowerCase(),ty=f.type||"";
  if(ty.indexOf("image/svg")===0||/\.svg$/.test(n))return "svg";
  if(ty.indexOf("image/")===0||/\.(png|jpe?g|gif|webp|avif|bmp|ico|heic|heif|tiff?)$/.test(n))return "image";
  if(ty==="application/pdf"||/\.pdf$/.test(n))return "pdf";
  if(/\.xlsx?$/.test(n)||ty.indexOf("spreadsheet")>=0||ty==="application/vnd.ms-excel")return "xlsx";
  if(/\.docx?$/.test(n)||ty.indexOf("wordprocessing")>=0||ty==="application/msword")return "docx";
  if(/\.pptx?$/.test(n)||ty.indexOf("presentation")>=0)return "pptx";
  if(/\.csv$/.test(n)||ty==="text/csv")return "csv";
  if(/\.jsonl?$/.test(n)||ty==="application/json")return "json";
  if(/\.parquet$/.test(n))return "parquet";
  if(/\.(zip|tar|gz|tgz|7z|rar)$/.test(n)||ty.indexOf("zip")>=0||ty.indexOf("compressed")>=0)return "zip";
  if(ty.indexOf("audio/")===0||/\.(mp3|wav|ogg|m4a|flac|aac)$/.test(n))return "audio";
  if(ty.indexOf("video/")===0||/\.(mp4|webm|mov|mkv|avi)$/.test(n))return "video";
  if(/\.(ttf|otf|woff2?)$/.test(n)||ty.indexOf("font")===0)return "font";
  if(/\.sql$/.test(n))return "sql";
  if(/\.xml$/.test(n)||ty.indexOf("xml")>=0)return "xml";
  if(/\.ya?ml$/.test(n))return "yaml";
  if(/\.html?$/.test(n)||ty==="text/html")return "html";
  if(/\.md$/.test(n))return "markdown";
  if(/\.(js|ts|py|java|c|cpp|css|sh|php|rb|go|rs)$/.test(n))return "code";
  if(ty.indexOf("text/")===0||/\.(txt|log)$/.test(n))return "text";
  return "other";
}
/* Ranked suggestions per kind: [toolId, carryKind]. First = recommended.
   Carry kinds: file -> #fileIn, image -> #imgFile, textfile -> read as text. */
var HOME_SUGGEST={
 pdf:[["pdf-merge","file"],["pdf-compress","file"],["pdf-split","file"],["pdf-word","file"],["pdf-editor","file"]],
 image:[["image-compress","image"],["image-convert","image"],["image-resize","image"],["photo-editor","image"]],
 csv:[["csv-studio","file"],["csv-json","file"]],
 json:[["json-format","textfile"],["json-studio","textfile"]],
 zip:[["zip-extract","file"],["file-info","file"]],
 audio:[["audio-trim","file"],["audio-studio","file"],["audio-inspect","file"]],
 video:[["video-frame","file"],["video-trim","file"],["video-studio","file"]],
 svg:[["svg-optimizer","textfile"],["svg-png","file"],["svg-viewer","textfile"]],
 text:[["text-counters","textfile"],["markdown-editor","textfile"]],
 markdown:[["markdown-editor","textfile"],["text-counters","textfile"]],
 sql:[["sql-format","textfile"]],
 xml:[["xml-format","textfile"]],
 yaml:[["yaml-format","textfile"]],
 html:[["html-format","textfile"]],
 code:[["text-counters","textfile"],["file-info","file"]],
 xlsx:[["xlsx-csv","file"],["xlsx-pdf","file"]],
 docx:[["docx-pdf","file"],["docx-text","file"]],
 pptx:[["pptx-pdf","file"],["pptx-text","file"]],
 parquet:[["parquet-viewer","file"],["file-info","file"]],
 font:[["file-info","file"],["file-hash","file"]],
 other:[["file-info","file"],["file-hash","file"],["zip-creator","file"]]
};
var HOME_ROUTES={};
Object.keys(HOME_SUGGEST).forEach(function(k){HOME_ROUTES[k]={tool:HOME_SUGGEST[k][0][0],kind:HOME_SUGGEST[k][0][1]};});
function dropStatusSet(text,ok){
  var s=$("dropStatus");if(!s)return;
  s.textContent=text||"";s.className="drop-status"+(ok?" ok":"");
}
function openDropSuggestion(toolId,kind,group,text){
  gotoTool(toolId);
  var tries=0;
  (function attempt(){
    tries++;
    if(kind==="textfile"||text!=null){
      var ti=$("toolInput");
      if(ti){
        if(text!=null){ti.value=text;ti.dispatchEvent(new Event("input",{bubbles:true}));var rb=$("runBtn");if(rb&&activeTool&&typeof activeTool.run==="function")rb.click();return;}
        var rd=new FileReader();
        rd.onload=function(){ti.value=String(rd.result||"");ti.dispatchEvent(new Event("input",{bubbles:true}));var rb=$("runBtn");if(rb&&activeTool&&typeof activeTool.run==="function")rb.click();};
        rd.onerror=function(){toast("Could not read that file as text.");};
        rd.readAsText(group[0]);return;
      }
    }else{
      var input=$(kind==="image"?"imgFile":"fileIn")||$("fileIn")||$("imgFile");
      if(input){
        try{var dt=new DataTransfer();group.forEach(function(f){dt.items.add(f);});input.files=dt.files;}catch(e){}
        input.dispatchEvent(new Event("change",{bubbles:true}));
        if(typeof refreshDropzones==="function")refreshDropzones();
        return;
      }
    }
    if(tries<25)setTimeout(attempt,160);
    else toast("Tool opened — choose the file there to continue.");
  })();
}
function homeRouteFiles(files){
  files=Array.prototype.slice.call(files||[]);if(!files.length)return;
  var groups={},order=[];
  files.forEach(function(f){var k=routeFileKind(f);if(!groups[k]){groups[k]=[];order.push(k);}groups[k].push(f);});
  var box=$("dropFiles");
  if(!box){var r=HOME_ROUTES[order[0]];openDropSuggestion(r.tool,r.kind,groups[order[0]]);return;}
  box.hidden=false;
  box.innerHTML=order.map(function(k,gi){
    var group=groups[k];
    var chips=group.map(function(f){return '<span class="dchip"><span>'+esc(f.name)+'</span><span class="dsize">'+fmtBytes(f.size)+'</span></span>';}).join("");
    var btns=(HOME_SUGGEST[k]||HOME_SUGGEST.other).filter(function(sg){return toolById(sg[0]);}).map(function(sg,i){
      var t=toolById(sg[0]);
      return '<button type="button" class="drop-suggest'+(i===0?" rec":"")+'" data-drop-group="'+gi+'" data-drop-tool="'+sg[0]+'" data-drop-kind="'+sg[1]+'">'+esc(t?tName(t):sg[0])+(i===0?' <span>Recommended</span>':"")+'</button>';
    }).join("");
    return '<div class="drop-group">'+chips+'<div class="drop-suggests" role="group" aria-label="Suggested tools">'+btns+'</div></div>';
  }).join("");
  Array.prototype.forEach.call(box.querySelectorAll("[data-drop-tool]"),function(b){
    b.addEventListener("click",function(){
      var k=order[+b.getAttribute("data-drop-group")];
      openDropSuggestion(b.getAttribute("data-drop-tool"),b.getAttribute("data-drop-kind"),groups[k]);
    });
  });
  dropStatusSet(files.length+(files.length===1?" file":" files")+" ready — pick a tool, your file carries over.",true);
  box.scrollIntoView({behavior:"smooth",block:"nearest"});
}
function homePaste(){
  function armToast(){toast(tStr("pressCtrlV"));homePaste._armed=true;}
  if(navigator.clipboard&&navigator.clipboard.read){
    navigator.clipboard.read().then(function(items){
      var files=[],texts=[],pending=0,done=false;
      function finish(){if(done)return;done=true;if(files.length)homeRouteFiles(files);else if(texts.length)homeRouteText(texts[0]);else armToast();}
      items.forEach(function(it){
        it.types.forEach(function(ty){
          if(ty==="text/plain"){pending++;it.getType(ty).then(function(b){b.text().then(function(tx){if(tx)texts.push(tx);if(--pending<=0)finish();});},function(){if(--pending<=0)finish();});}
          else{pending++;it.getType(ty).then(function(b){files.push(new File([b],"pasted-file."+(ty.split("/")[1]||"bin"),{type:ty}));if(--pending<=0)finish();},function(){if(--pending<=0)finish();});}
        });
      });
      if(!pending)finish();
    },function(){
      if(navigator.clipboard.readText){navigator.clipboard.readText().then(function(tx){if(tx)homeRouteText(tx);else armToast();},function(){armToast();});}
      else armToast();
    });
  }else if(navigator.clipboard&&navigator.clipboard.readText){
    navigator.clipboard.readText().then(function(tx){if(tx)homeRouteText(tx);else armToast();},function(){armToast();});
  }else armToast();
}
function detectTextKind(tx){
  var t=String(tx||"").trim();
  if(!t)return "text";
  try{JSON.parse(t);return "json";}catch(e){}
  if(/^https?:\/\/\S+$/.test(t))return "url";
  if(/^(select|insert|update|delete|create|with)\b/i.test(t))return "sql";
  if(/^<\?xml|^<[a-z][\s\S]*<\/[a-z]+>$/i.test(t))return "xml";
  var lines=t.split(/\n/).filter(function(l){return l.trim();});
  if(lines.length>1&&lines.every(function(l){return l.indexOf(",")>=0;}))return "csv";
  if(/^[\w-]+:\s/m.test(t)&&lines.length>1)return "yaml";
  if(/^#{1,6}\s/m.test(t))return "markdown";
  return "text";
}
function homeRouteText(tx){
  var kind=detectTextKind(tx);
  var map={json:[["json-format"],["json-studio"]],sql:[["sql-format"]],xml:[["xml-format"]],yaml:[["yaml-format"]],markdown:[["markdown-editor"],["text-counters"]],csv:[["csv-json"]],url:[["text-counters"]],text:[["text-counters"],["markdown-editor"]]};
  var box=$("dropFiles");
  if(!box){openDropSuggestion(map[kind][0][0],"textfile",null,tx);return;}
  box.hidden=false;
  box.innerHTML='<div class="drop-group"><span class="dchip"><span>Pasted '+esc(kind.toUpperCase())+' text</span><span class="dsize">'+tx.length+' chars</span></span><div class="drop-suggests">'+map[kind].filter(function(sg){return toolById(sg[0]);}).map(function(sg,i){var t=toolById(sg[0]);return '<button type="button" class="drop-suggest'+(i===0?" rec":"")+'" data-drop-text-tool="'+sg[0]+'">'+esc(t?tName(t):sg[0])+(i===0?' <span>Recommended</span>':"")+'</button>';}).join("")+'</div></div>';
  Array.prototype.forEach.call(box.querySelectorAll("[data-drop-text-tool]"),function(b){
    b.addEventListener("click",function(){openDropSuggestion(b.getAttribute("data-drop-text-tool"),"textfile",null,tx);});
  });
  dropStatusSet("Pasted text ready — pick a tool.",true);
}
document.addEventListener("paste",function(e){
  var key=dzPasteInto._armed;if(!key)return;
  dzPasteInto._armed=null;
  var z=DZONES[key];if(!z)return;
  var files=e.clipboardData&&e.clipboardData.files;
  if(files&&files.length){
    if(z.input.multiple){
      var dt=new DataTransfer();
      dzFiles(z.input).forEach(function(x){dt.items.add(x);});
      Array.prototype.forEach.call(files,function(f){dt.items.add(f);});
      z.input.files=dt.files;
    }else z.input.files=files;
    z.input.dispatchEvent(new Event("change",{bubbles:true}));
  }
});
function buildDropzones(){
  buildDropzone("file","fileIn","fileMsg");
  buildDropzone("image","imgFile","imgMsg");
  var ir=$("imgRun");
  if(ir&&!ir.getAttribute("data-dz-wired")){ir.setAttribute("data-dz-wired","1");ir.addEventListener("click",function(){if($("imgFile")&&$("imgFile").files.length)dzProgress("image",true);});}
}
function refreshDropzones(){
  Object.keys(DZONES).forEach(function(key){
    var z=DZONES[key];
    var txt=z.zone.querySelector(".dz-txt"),sub=z.zone.querySelector(".dz-sub");
    if(key==="file"&&activeTool){
      var info=spAcceptInfo(activeTool.fileAccept||z.input.accept||"");
      var multi=!!activeTool.fileMultiple;
      var multiWord=info.noun==="image"?"images":info.label==="PDF"?"PDF files":"files";
      if(CUR_LANG==="en")txt.textContent="Drag & drop "+(multi?multiWord:info.a)+" here, or";
      else txt.textContent=tStr("dzDrag");
      var dzNote=SP_DZ_NOTE[activeTool.id];
      sub.textContent=info.label+" · "+(dzNote||(multi?"multiple "+multiWord:"one "+info.noun))+" · "+tStr("localNote");
      var lbl=document.querySelector('label[for="fileIn"]');
      if(lbl&&CUR_LANG==="en")lbl.textContent="Choose "+(multi?multiWord:info.a)+" — or drag & drop "+(multi?"them":"it")+" onto this panel";
    }else if(key==="image"){
      var imgMulti=!!(activeTool&&typeof SP_IMG_MULTI!=="undefined"&&SP_IMG_MULTI[activeTool.id]);
      if(CUR_LANG==="en")txt.textContent=imgMulti?"Drag & drop images here, or":"Drag & drop an image here, or";
      else txt.textContent=tStr("dzDrag");
      var imgNote=activeTool&&SP_DZ_NOTE[activeTool.id];
      sub.textContent="Images (JPG, PNG, WebP and more) · "+(imgNote||"one image")+" · "+(spIsByokTool(activeTool)?spByokNote():tStr("localNote"));
      var ilbl=document.querySelector('label[for="imgFile"]');
      if(ilbl&&CUR_LANG==="en")ilbl.textContent=imgMulti?"Choose images — or drag & drop them onto this panel":"Choose an image — or drag & drop it onto this panel";
    }else{
      /* Extras-upload zones (studios, widgets): same truthful shell as
         the main dropzones — formats, one-image, on-device note. */
      var acc=(z.input.accept||"");
      if(/image/.test(acc)){
        txt.textContent="Drag & drop an image here, or";
        if(sub)sub.textContent="Images (JPG, PNG, WebP and more) · one image · "+tStr("localNote");
      }else{
        txt.textContent=tStr("dzDrag");
        if(sub)sub.textContent=tStr("localNote");
      }
    }
    z.zone.querySelector('[data-dz-act="paste"]').textContent=tStr("dzPaste");
    z.zone.querySelector('[data-dz-act="clear"]').textContent=tStr("dzClear");
    dzRenderChips(key);
  });
  spSyncCtas();
}
/* BYOK AI tools (bring your own key): on Run, content + the user's own key go
   from the browser directly to the provider they chose. Their badge and
   dropzone note must say so; every other tool keeps the on-device wording. */
var SP_BYOK_TOOLS={"ai-settings":1,"ai-chatpdf-key":1,"ai-summarize-key":1,"ai-translate-key":1,"ai-rewrite-key":1,"ai-extract-key":1,"ai-vision-key":1,"ai-sheet-key":1,"ai-code-key":1};
function spIsByokTool(t){return !!(t&&t.id&&SP_BYOK_TOOLS[t.id]);}
function spByokNote(){return "Uses your API key — content goes to your provider";}
function spSyncByokBadge(){
  try{
    var badge=document.querySelector(".td-local");
    if(!badge||typeof activeTool==="undefined"||!activeTool)return;
    var byok=spIsByokTool(activeTool);
    var want=byok?spByokNote():"Runs on your device — nothing uploaded";
    var title=byok?"This BYOK AI tool sends your content from your browser directly to the AI provider you choose, using your own API key. Stackpile never sees your content or key. The on-device AI tools need no key.":"This tool runs in your browser. Your input is not uploaded.";
    if(badge.textContent.replace(/^\s+|\s+$/g,"")!==want)badge.innerHTML='<i aria-hidden="true"></i>'+want;
    if(badge.getAttribute("title")!==title)badge.setAttribute("title",title);
    if(byok)badge.setAttribute("data-byok","1");else badge.removeAttribute("data-byok");
  }catch(e){}
}
(function(){
  try{
    var titleEl=document.getElementById("toolName");
    var host=titleEl&&titleEl.parentNode?titleEl.parentNode:document.body;
    if(host&&typeof MutationObserver!=="undefined"){
      new MutationObserver(function(){spSyncByokBadge();}).observe(host,{childList:true,subtree:true,characterData:true});
    }
  }catch(e){}
  /* app-02.js (loaded after this file) redefines I18N with all languages, so the
     English strings above are overwritten before first paint completes. Patch
     I18N.en back once every script has run; translations are left untouched
     (noted gap — do not machine-translate privacy copy). */
  function patchEn(){
    try{
      if(typeof I18N!=="undefined"&&I18N.en){
        var en=I18N.en;
        en.localNote="Nothing leaves this device, except in BYOK AI tools you connect";
        en.privacy1="Nothing is uploaded — every tool runs on this device, in this tab, except BYOK AI tools you connect with your own key.";
        en.privacy2="No Stackpile account, and your files and text are never tracked or logged by Stackpile. In a BYOK AI tool, your content goes to the provider you chose, under its terms.";
        en.privacy3="Favorites, recents and settings are remembered in this browser only — nothing is sent anywhere, Clear data in Settings wipes them, and BYOK API keys are session-only unless you tick Remember.";
        en.faq1a="Yes. Tools run in your browser, so there is no Stackpile server bill to pass on — no account, no watermark, no per-file limits. BYOK AI tools use your own provider key, so any provider charges are on your provider account.";
        en.faq2a="Nowhere, for almost every tool: files are processed on your device and never uploaded. The exception is the BYOK AI tools — there, pressing Run sends your content from your browser directly to the AI provider you chose, using your own key. Stackpile never sees it. Only small preferences (favorites, recents, settings, language) are remembered in this browser, and Clear data in Settings wipes them.";
        en.faq3a="The on-device AI tools run open models on your device: the first run downloads the model — its size is stated on the tool — and after that it works in the tab, offline. The BYOK AI tools download no model; they call a provider you choose, with your own key, when you press Run.";
        en.faq4a="Once the page has loaded, most tools keep working without a connection, because everything runs locally. On-device AI tools need their one-time model download first, and Markdown maths and diagrams download their open-source rendering engines only when a document uses them; your files still never leave the device. BYOK AI tools need a connection, because they call your chosen provider.";
      }
      if((typeof CUR_LANG==="undefined"||CUR_LANG==="en")&&typeof I18N!=="undefined"&&I18N.en){
        ["localNote","privacy1","privacy2","privacy3","faq1a","faq2a","faq3a","faq4a"].forEach(function(k){
          Array.prototype.forEach.call(document.querySelectorAll('[data-i18n="'+k+'"]'),function(el){el.textContent=I18N.en[k];});
        });
      }
      spSyncByokBadge();
    }catch(e){}
  }
  /* Boot scripts may run after DOMContentLoaded, and app-02.js loads after
     this file, so patch again on window load and after every language
     switch back to English (applyLang would otherwise restore the old
     unscoped English strings from its own table). */
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",patchEn);
  else patchEn();
  [0,250,1000].forEach(function(ms){setTimeout(patchEn,ms);});
  window.addEventListener("load",function(){
    patchEn();
    try{
      if(typeof applyLang==="function"&&!applyLang.__spByokWrapped){
        var origApplyLang=applyLang;
        var wrapped=function(code){var r=origApplyLang.apply(this,arguments);patchEn();return r;};
        wrapped.__spByokWrapped=1;
        window.applyLang=wrapped;
      }
    }catch(e){}
  });
})();
function enhanceExtrasUploads(){
  var ex=$("toolExtras");if(!ex)return;
  var msgEl=ex.querySelector(".msg,.st-msg,.dz-status");
  var msgId=(msgEl&&msgEl.id)?msgEl.id:"toolMsg";
  Array.prototype.forEach.call(ex.querySelectorAll('input[type="file"]'),function(inp){
    if(inp.hasAttribute("hidden"))return;
    var id=inp.id;if(!id)return;
    var key="x-"+id;
    var z=DZONES[key];
    if(z&&z.input!==inp){
      /* The extras were re-rendered since this zone was built — its
         input is a detached node now. Retire the stale zone and build
         a fresh one around the live input. */
      if(z.zone&&z.zone.parentNode)z.zone.parentNode.removeChild(z.zone);
      if(z._pi){clearInterval(z._pi);z._pi=null;}
      delete DZONES[key];z=null;
    }
    if(z)return;
    buildDropzone(key,id,msgId);
  });
}
var HOME_ACCEPT={image:"image/*",pdf:".pdf",csv:".csv,text/csv",json:".json,application/json",zip:".zip",text:".txt,.md,text/plain",audio:"audio/*",video:"video/*",svg:".svg,image/svg+xml",font:".ttf,.otf,.woff,.woff2"};
function routeFileKind(f){
  var n=(f.name||"").toLowerCase(),ty=f.type||"";
  if(ty.indexOf("image/svg")===0||/\.svg$/.test(n))return "svg";
  if(ty.indexOf("image/")===0||/\.(png|jpe?g|gif|webp|avif|bmp|ico|heic|heif|tiff?)$/.test(n))return "image";
  if(ty==="application/pdf"||/\.pdf$/.test(n))return "pdf";
  if(/\.xlsx?$/.test(n)||ty.indexOf("spreadsheet")>=0||ty==="application/vnd.ms-excel")return "xlsx";
  if(/\.docx?$/.test(n)||ty.indexOf("wordprocessing")>=0||ty==="application/msword")return "docx";
  if(/\.pptx?$/.test(n)||ty.indexOf("presentation")>=0)return "pptx";
  if(/\.csv$/.test(n)||ty==="text/csv")return "csv";
  if(/\.jsonl?$/.test(n)||ty==="application/json")return "json";
  if(/\.parquet$/.test(n))return "parquet";
  if(/\.(zip|tar|gz|tgz|7z|rar)$/.test(n)||ty.indexOf("zip")>=0||ty.indexOf("compressed")>=0)return "zip";
  if(ty.indexOf("audio/")===0||/\.(mp3|wav|ogg|m4a|flac|aac)$/.test(n))return "audio";
  if(ty.indexOf("video/")===0||/\.(mp4|webm|mov|mkv|avi)$/.test(n))return "video";
  if(/\.(ttf|otf|woff2?)$/.test(n)||ty.indexOf("font")===0)return "font";
  if(/\.sql$/.test(n))return "sql";
  if(/\.xml$/.test(n)||ty.indexOf("xml")>=0)return "xml";
  if(/\.ya?ml$/.test(n))return "yaml";
  if(/\.html?$/.test(n)||ty==="text/html")return "html";
  if(/\.md$/.test(n))return "markdown";
  if(/\.(js|ts|py|java|c|cpp|css|sh|php|rb|go|rs)$/.test(n))return "code";
  if(ty.indexOf("text/")===0||/\.(txt|log)$/.test(n))return "text";
  return "other";
}
/* Ranked suggestions per kind: [toolId, carryKind]. First = recommended.
   Carry kinds: file -> #fileIn, image -> #imgFile, textfile -> read as text. */
var HOME_SUGGEST={
 pdf:[["pdf-merge","file"],["pdf-compress","file"],["pdf-split","file"],["pdf-word","file"],["pdf-editor","file"]],
 image:[["image-compress","image"],["image-convert","image"],["image-resize","image"],["photo-editor","image"]],
 csv:[["csv-studio","file"],["csv-json","file"]],
 json:[["json-format","textfile"],["json-studio","textfile"]],
 zip:[["zip-extract","file"],["file-info","file"]],
 audio:[["audio-trim","file"],["audio-studio","file"],["audio-inspect","file"]],
 video:[["video-frame","file"],["video-trim","file"],["video-studio","file"]],
 svg:[["svg-optimizer","textfile"],["svg-png","file"],["svg-viewer","textfile"]],
 text:[["text-counters","textfile"],["markdown-editor","textfile"]],
 markdown:[["markdown-editor","textfile"],["text-counters","textfile"]],
 sql:[["sql-format","textfile"]],
 xml:[["xml-format","textfile"]],
 yaml:[["yaml-format","textfile"]],
 html:[["html-format","textfile"]],
 code:[["text-counters","textfile"],["file-info","file"]],
 xlsx:[["xlsx-csv","file"],["xlsx-pdf","file"]],
 docx:[["docx-pdf","file"],["docx-text","file"]],
 pptx:[["pptx-pdf","file"],["pptx-text","file"]],
 parquet:[["parquet-viewer","file"],["file-info","file"]],
 font:[["file-info","file"],["file-hash","file"]],
 other:[["file-info","file"],["file-hash","file"],["zip-creator","file"]]
};
var HOME_ROUTES={};
Object.keys(HOME_SUGGEST).forEach(function(k){HOME_ROUTES[k]={tool:HOME_SUGGEST[k][0][0],kind:HOME_SUGGEST[k][0][1]};});
function dropStatusSet(text,ok){
  var s=$("dropStatus");if(!s)return;
  s.textContent=text||"";s.className="drop-status"+(ok?" ok":"");
}
function openDropSuggestion(toolId,kind,group,text){
  gotoTool(toolId);
  var tries=0;
  (function attempt(){
    tries++;
    if(kind==="textfile"||text!=null){
      var ti=$("toolInput");
      if(ti){
        if(text!=null){ti.value=text;ti.dispatchEvent(new Event("input",{bubbles:true}));var rb=$("runBtn");if(rb&&activeTool&&typeof activeTool.run==="function")rb.click();return;}
        var rd=new FileReader();
        rd.onload=function(){ti.value=String(rd.result||"");ti.dispatchEvent(new Event("input",{bubbles:true}));var rb=$("runBtn");if(rb&&activeTool&&typeof activeTool.run==="function")rb.click();};
        rd.onerror=function(){toast("Could not read that file as text.");};
        rd.readAsText(group[0]);return;
      }
    }else{
      var input=$(kind==="image"?"imgFile":"fileIn")||$("fileIn")||$("imgFile");
      if(input){
        try{var dt=new DataTransfer();group.forEach(function(f){dt.items.add(f);});input.files=dt.files;}catch(e){}
        input.dispatchEvent(new Event("change",{bubbles:true}));
        if(typeof refreshDropzones==="function")refreshDropzones();
        return;
      }
    }
    if(tries<25)setTimeout(attempt,160);
    else toast("Tool opened — choose the file there to continue.");
  })();
}
function homeRouteFiles(files){
  files=Array.prototype.slice.call(files||[]);if(!files.length)return;
  var groups={},order=[];
  files.forEach(function(f){var k=routeFileKind(f);if(!groups[k]){groups[k]=[];order.push(k);}groups[k].push(f);});
  var box=$("dropFiles");
  if(!box){var r=HOME_ROUTES[order[0]];openDropSuggestion(r.tool,r.kind,groups[order[0]]);return;}
  box.hidden=false;
  box.innerHTML=order.map(function(k,gi){
    var group=groups[k];
    var chips=group.map(function(f){return '<span class="dchip"><span>'+esc(f.name)+'</span><span class="dsize">'+fmtBytes(f.size)+'</span></span>';}).join("");
    var btns=(HOME_SUGGEST[k]||HOME_SUGGEST.other).filter(function(sg){return toolById(sg[0]);}).map(function(sg,i){
      var t=toolById(sg[0]);
      return '<button type="button" class="drop-suggest'+(i===0?" rec":"")+'" data-drop-group="'+gi+'" data-drop-tool="'+sg[0]+'" data-drop-kind="'+sg[1]+'">'+esc(t?tName(t):sg[0])+(i===0?' <span>Recommended</span>':"")+'</button>';
    }).join("");
    return '<div class="drop-group">'+chips+'<div class="drop-suggests" role="group" aria-label="Suggested tools">'+btns+'</div></div>';
  }).join("");
  Array.prototype.forEach.call(box.querySelectorAll("[data-drop-tool]"),function(b){
    b.addEventListener("click",function(){
      var k=order[+b.getAttribute("data-drop-group")];
      openDropSuggestion(b.getAttribute("data-drop-tool"),b.getAttribute("data-drop-kind"),groups[k]);
    });
  });
  dropStatusSet(files.length+(files.length===1?" file":" files")+" ready — pick a tool, your file carries over.",true);
  box.scrollIntoView({behavior:"smooth",block:"nearest"});
}
function homePaste(){
  function armToast(){toast(tStr("pressCtrlV"));homePaste._armed=true;}
  if(navigator.clipboard&&navigator.clipboard.read){
    navigator.clipboard.read().then(function(items){
      var files=[],texts=[],pending=0,done=false;
      function finish(){if(done)return;done=true;if(files.length)homeRouteFiles(files);else if(texts.length)homeRouteText(texts[0]);else armToast();}
      items.forEach(function(it){
        it.types.forEach(function(ty){
          if(ty==="text/plain"){pending++;it.getType(ty).then(function(b){b.text().then(function(tx){if(tx)texts.push(tx);if(--pending<=0)finish();});},function(){if(--pending<=0)finish();});}
          else{pending++;it.getType(ty).then(function(b){files.push(new File([b],"pasted-file."+(ty.split("/")[1]||"bin"),{type:ty}));if(--pending<=0)finish();},function(){if(--pending<=0)finish();});}
        });
      });
      if(!pending)finish();
    },function(){
      if(navigator.clipboard.readText){navigator.clipboard.readText().then(function(tx){if(tx)homeRouteText(tx);else armToast();},function(){armToast();});}
      else armToast();
    });
  }else if(navigator.clipboard&&navigator.clipboard.readText){
    navigator.clipboard.readText().then(function(tx){if(tx)homeRouteText(tx);else armToast();},function(){armToast();});
  }else armToast();
}
function homeRouteText(tx){
  var isJson=false;try{JSON.parse(tx);isJson=true;}catch(e){}
  gotoTool(isJson?"json-format":"text-counters");
  $("toolInput").value=tx;
  var rb=$("runBtn");if(rb&&activeTool&&typeof activeTool.run==="function")rb.click();
}
document.addEventListener("paste",function(e){
  var card=$("dropCard");
  var onHome=card&&card.offsetParent!==null;
  if(!homePaste._armed&&!onHome)return;
  var tag=(e.target&&e.target.tagName)||"";
  if(tag==="INPUT"||tag==="TEXTAREA"||tag==="SELECT")return;
  homePaste._armed=false;
  var files=e.clipboardData&&e.clipboardData.files;
  if(files&&files.length){e.preventDefault();homeRouteFiles(files);return;}
  var tx=e.clipboardData&&e.clipboardData.getData?e.clipboardData.getData("text/plain"):"";
  if(tx){e.preventDefault();homeRouteText(tx);}
});
function wireHomeDrop(){
  var card=$("dropCard"),hf=$("homeFile");
  if(!card||!hf)return;
  ["dragenter","dragover"].forEach(function(ev){card.addEventListener(ev,function(e){e.preventDefault();card.classList.add("drag");});});
  ["dragleave","drop"].forEach(function(ev){card.addEventListener(ev,function(e){e.preventDefault();card.classList.remove("drag");});});
  window.addEventListener("dragover",function(e){if(card.offsetParent!==null)e.preventDefault();});
  window.addEventListener("drop",function(e){if(card.offsetParent!==null&&e.target!==card&&!(card.contains&&card.contains(e.target))){var wf=e.dataTransfer&&e.dataTransfer.files;if(wf&&wf.length){e.preventDefault();homeRouteFiles(wf);}}});
  card.addEventListener("drop",function(e){
    var files=e.dataTransfer&&e.dataTransfer.files;
    if(files&&files.length)homeRouteFiles(files);
  });
  hf.addEventListener("change",function(){if(hf.files&&hf.files.length)homeRouteFiles(hf.files);hf.value="";});
  Array.prototype.forEach.call(document.querySelectorAll("#ftypes [data-filetype]"),function(b){
    b.addEventListener("click",function(){
      hf.accept=HOME_ACCEPT[b.getAttribute("data-filetype")]||"";
      hf.click();
    });
  });
  var cf=$("chooseFileBtn");
  if(cf){var clone=cf.cloneNode(true);cf.parentNode.replaceChild(clone,cf);clone.addEventListener("click",function(){hf.accept="";hf.click();});}
  var pb=$("pasteBtn");
  if(pb){var pclone=pb.cloneNode(true);pb.parentNode.replaceChild(pclone,pb);pclone.addEventListener("click",function(){homePaste();});}
}
function reEscapeQuery(s){return String(s).replace(/[.*+?^${}()|[\]\\]/g,"\\$&");}
/* "word" must not match "words" or "password". Names and ids match on a
   token prefix (so "pdf" finds "PDF Merge" and "word" finds "Word Sorter").
   Descriptions match a whole word only, so a mention of "words" in the
   ICD-10 lookup does not win the search. */
function fieldHasQuery(field,q,wholeWord){
  if(!field||!q)return false;
  var fold=function(x){return String(x).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");};
  var src=fold(field);
  var body=reEscapeQuery(fold(q));
  var re=wholeWord?new RegExp("(?:^|[^\\p{L}\\p{M}\\p{N}])"+body+"(?![\\p{L}\\p{M}\\p{N}])","u"):new RegExp("(?:^|[^\\p{L}\\p{M}\\p{N}])"+body,"u");
  return re.test(src);
}
function toolSearchRank(t,q){
  if(!q)return 1;
  var name=(t.name||"")+(typeof tName==="function"?" "+tName(t):"");
  var id=t.id||"";
  var cat=(t.cat||"")+(typeof tCat==="function"?" "+tCat(t.cat):"");
  var desc=typeof tDesc==="function"?tDesc(t):(t.desc||"");
  var s=0;
  if(fieldHasQuery(name,q,false))s+=100;
  if(fieldHasQuery(id,q,false))s+=80;
  if(fieldHasQuery(cat,q,true))s+=30;
  if(fieldHasQuery(desc,q,true))s+=15;
  if(String(t.name||"").toLowerCase().indexOf(q)===0)s+=40;
  /* Featured revamp: everyday-job intent pins, mirroring search-engine.js
     so page search and the palette agree — "scan" is Scan to PDF first,
     "workflow / all in one" is the Workflow Builder. */
  if(s>0){
    if((q==="scan"||q==="scanner"||q==="scanning")&&t.id==="scan-pdf")s+=80;
    if((q.indexOf("workflow")>=0||q.indexOf("all in one")>=0||q.indexOf("all-in-one")>=0)&&t.id==="workflow-builder")s+=80;
  }
  return s;
}
function renderToolList(){
  var q=(toolQuery||"").toLowerCase().trim(),html="";
  /* Batch 41: Search results carry the same tag chips + sort as everywhere else. */
  var sChips=$("searchTagChips");
  if(sChips){
    var scope=TOOLS.filter(function(t){return toolSearchRank(t,q)>0;});
    sChips.innerHTML=tagChipsHTML(scope,SEARCHF.tags);
    wireTagChips(sChips,SEARCHF.tags,function(){renderToolList();});
    var sMeta=$("searchFilterMeta"),sSort=$("searchSort");
    if(sSort&&!sSort.getAttribute("data-wired")){sSort.setAttribute("data-wired","1");sSort.addEventListener("change",function(){SEARCHF.sort=sSort.value;renderToolList();if(typeof syncRoute==="function")syncRoute();});}
    if(sSort)sSort.value=SEARCHF.sort;
    if(sMeta){
      var matchCount=toolsWithTags(scope,SEARCHF.tags).length;
      sMeta.innerHTML="<span>"+matchCount+" of "+scope.length+" matching tools"+(SEARCHF.sort!=="rec"?" · sorted "+({az:"A\u2013Z",za:"Z\u2013A",pop:"Most used",new:"Newest"}[SEARCHF.sort]||""):"")+"</span>"+((SEARCHF.tags.length||SEARCHF.sort!=="rec"||q)?'<button type="button" class="fclear" id="searchClearFilters">Clear all filters</button>':"");
      var scb=$("searchClearFilters");
      if(scb)scb.addEventListener("click",function(){SEARCHF.tags=[];SEARCHF.sort="rec";toolQuery="";dirState.q="";var ts=$("topSearch");if(ts)ts.value="";renderToolList();if(typeof syncRoute==="function")syncRoute();});
    }
  }
  var catRows=toolCats().map(function(c){
    var inCat=TOOLS.filter(function(t){return t.cat===c[0]&&toolSearchRank(t,q)>0;});
    inCat=toolsWithTags(inCat,SEARCHF.tags);
    if(q&&(!SEARCHF.sort||SEARCHF.sort==="rec"))inCat.sort(function(a,b){return toolSearchRank(b,q)-toolSearchRank(a,q)||a.name.localeCompare(b.name);});
    else inCat=sortToolsBy(inCat,SEARCHF.sort);
    var best=0;inCat.forEach(function(t){var r=toolSearchRank(t,q);if(r>best)best=r;});
    return {cat:c[0],tools:inCat,best:best};
  }).filter(function(row){return row.tools.length;});
  if(q&&(!SEARCHF.sort||SEARCHF.sort==="rec"))catRows.sort(function(a,b){return b.best-a.best||a.cat.localeCompare(b.cat);});
  if(SEARCHF.sort&&SEARCHF.sort!=="rec"){
    var flat=sortToolsBy(toolsWithTags(scope,SEARCHF.tags),SEARCHF.sort);
    html=flat.map(function(t){
      var th=(typeof spLocaleUrl==="function")?spLocaleUrl("/tool/"+t.id):"/tool/"+t.id;
      return '<a class="tool-btn'+(activeTool&&activeTool.id===t.id?" active":"")+'" href="'+th+'" data-tool="'+t.id+'">'+spToolIcon(t,'ticon')+'<span class="tb-text">'+esc(tName(t))+'<span class="n">'+esc(tCat(t.cat))+" · "+esc(tDesc(t))+'</span></span></a>';
    }).join("");
    $("toolList").innerHTML=html||'<p style="padding:8px;color:var(--ink-2)">'+esc(tStr("noMatch"))+'</p>';
    Array.prototype.forEach.call(document.querySelectorAll("[data-tool]"),function(b){b.addEventListener("click",function(e){if(spNavClick(e))gotoTool(b.getAttribute("data-tool"));});});
    return;
  }
  catRows.forEach(function(row){
    var c=[row.cat],inCat=row.tools;
    if(!inCat.length)return;
    /* Batch 32: the category header is a button — tapping the category
       name opens that category page; tapping a tool opens the tool. */
    var catPath="/"+(typeof spCatSlug==="function"?spCatSlug(c[0]):c[0]);
    var catHref=(typeof spLocaleUrl==="function")?spLocaleUrl(catPath):catPath;
    html+='<a class="tool-cat" href="'+catHref+'" data-cat-open="'+esc(c[0])+'">'+esc(tCat(c[0]))+'<span class="tc-arrow" aria-hidden="true">→</span></a>';
    inCat.forEach(function(t){
      var th=(typeof spLocaleUrl==="function")?spLocaleUrl("/tool/"+t.id):"/tool/"+t.id;
      html+='<a class="tool-btn'+(activeTool&&activeTool.id===t.id?" active":"")+'" href="'+th+'" data-tool="'+t.id+'">'+spToolIcon(t,'ticon')+'<span class="tb-text">'+esc(tName(t))+((typeof sp5DeferredBadge==="function")?sp5DeferredBadge(t):"")+'<span class="n">'+esc(tDesc(t))+"</span></span></a>";
    });
  });
  $("toolList").innerHTML=html||'<p style="padding:8px;color:var(--ink-2)">'+esc(tStr("noMatch"))+'</p>';
  Array.prototype.forEach.call(document.querySelectorAll("[data-tool]"),function(b){
    b.addEventListener("click",function(e){if(spNavClick(e))gotoTool(b.getAttribute("data-tool"));});
  });
  Array.prototype.forEach.call(document.querySelectorAll("#toolList [data-cat-open]"),function(b){
    b.addEventListener("click",function(e){if(spNavClick(e))openCategory(b.getAttribute("data-cat-open"));});
  });
}
function resetToolPanel(){
  var ti=$("toolInput");if(ti)ti.value="";
  var to=$("toolOutput");if(to){to.value="";to.placeholder="";}
  var tm=$("toolMsg");if(tm){tm.textContent="";tm.className="msg";}
  var rb=$("runBtn");if(rb){rb.disabled=false;rb.textContent=tStr("runBtn");}
  var fi=$("fileIn");if(fi)fi.value="";window.__FQ=null;SP_PENDING_APPEND=null;SP_RUNNING=false;SP_LAST_FILES={file:[],image:[]};
  var fo=$("fileOpts");if(fo)fo.innerHTML="";
  var fr=$("fileResult");if(fr)fr.innerHTML="";
  if(typeof sp2Reset==="function")sp2Reset();
  var fm=$("fileMsg");if(fm){fm.textContent="";fm.className="msg";}
  var frn=$("fileRun");if(frn)frn.disabled=false;
  var gf=$("imgFile");if(gf)gf.value="";
  var gr=$("imgResult");if(gr)gr.innerHTML="";
  var gsr=$("spImgResult");if(gsr){gsr.innerHTML="";gsr.hidden=true;}
  var gm=$("imgMsg");if(gm){gm.textContent="";gm.className="msg";}
  var iw=$("imgWidth");if(iw)iw.value="1600";
  var iq=$("imgQuality");if(iq)iq.value="80";
  var qv=$("qVal");if(qv)qv.textContent="80";
  clearDlBar();
  Object.keys(DZONES).forEach(function(key){
    var z=DZONES[key];if(!z)return;
    if(z._pi){clearInterval(z._pi);z._pi=null;}
    if(z.bar){z.bar.hidden=true;if(z.bar.firstChild)z.bar.firstChild.style.width="0%";}
    dzSetStatus(key,"","");
    dzRenderChips(key);
  });
  dzPasteInto._armed=null;
}
var SELF_CONTAINED_WIDGETS={passport:1,svgpng:1,whiteboard:1,kbinspect:1,cssplay:1,jsplay:1,codeimg:1,ogimg:1,phimg:1,wstest:1,erdstudio:1,'erdstudio-acc':1,lineage:1,parquetview:1,sqlplay:1,pyplay:1,jspkg:1,voicerec:1,screenrec:1,tone:1,stopwatch:1,countdown:1,pomodoro:1,metronome:1,deadpixel:1,playground:1,scanpdf:1,webcam:1,csvstudio:1,jsonstudio:1,redactstudio:1,autoredactpii:1};
function isSelfContainedWidget(w){return typeof w==="string"&&!!(SELF_CONTAINED_WIDGETS[w]||w.indexOf("byok")===0);}
/* Focus-layout set: tools that open in the wide focus workbench. NOT the
   studios list — the canonical studios are STACKPILE_STUDIOS (app-part-13),
   which the home grid and its count read. */
var STUDIO_FOCUS_TOOLS=window.STUDIO_FOCUS_TOOLS={"photo-editor":1,"screenshot-studio":1,"pdf-studio":1,"image-compress":1,"image-redaction-studio":1,"csv-studio":1,"json-studio":1,"audio-studio":1,"video-studio":1,"invoice-gen":1,"sql-playground":1,"er-diagrammer":1,"whiteboard":1};
window.stBeforeAfter=function(container,beforeUrl,afterUrl,opts){
  if(!container)return null;
  opts=opts||{};
  var pos=typeof opts.initial==="number"?Math.max(0,Math.min(100,opts.initial)):50;
  var bLbl=opts.beforeLabel||"Before",aLbl=opts.afterLabel||"After";
  container.innerHTML="";
  var root=document.createElement("div");root.className="st-ba";
  var bImg=document.createElement("img");bImg.className="ba-base";bImg.alt=bLbl;bImg.src=beforeUrl;bImg.draggable=false;
  if(opts.maxHeight)bImg.style.maxHeight=opts.maxHeight+"px";
  var afterWrap=document.createElement("div");afterWrap.className="ba-after";
  var aImg=document.createElement("img");aImg.alt=aLbl;aImg.src=afterUrl;aImg.draggable=false;
  afterWrap.appendChild(aImg);
  var badgeB=document.createElement("span");badgeB.className="ba-badge ba-b";badgeB.textContent=bLbl;
  var badgeA=document.createElement("span");badgeA.className="ba-badge ba-a";badgeA.textContent=aLbl;
  var line=document.createElement("div");line.className="ba-line";
  var knob=document.createElement("button");knob.type="button";knob.className="ba-knob";
  knob.setAttribute("role","slider");knob.setAttribute("aria-label","Before and after comparison split");
  knob.setAttribute("aria-valuemin","0");knob.setAttribute("aria-valuemax","100");
  knob.textContent="↔";
  root.appendChild(bImg);root.appendChild(afterWrap);root.appendChild(badgeB);root.appendChild(badgeA);root.appendChild(line);root.appendChild(knob);
  container.appendChild(root);
  function setPos(p){
    pos=Math.max(0,Math.min(100,p));
    afterWrap.style.clipPath="inset(0 0 0 "+pos.toFixed(2)+"%)";
    line.style.left=pos.toFixed(2)+"%";
    knob.style.left=pos.toFixed(2)+"%";
    knob.setAttribute("aria-valuenow",String(Math.round(pos)));
  }
  setPos(pos);
  var dragging=false;
  function fromClientX(cx){
    var r=root.getBoundingClientRect();
    if(!r.width)return;
    setPos(((cx-r.left)/r.width)*100);
  }
  root.addEventListener("pointerdown",function(e){
    dragging=true;
    try{root.setPointerCapture(e.pointerId);}catch(err){}
    fromClientX(e.clientX);
    e.preventDefault();
  });
  root.addEventListener("pointermove",function(e){
    if(!dragging)return;
    fromClientX(e.clientX);
  });
  function stopDrag(){dragging=false;}
  root.addEventListener("pointerup",stopDrag);
  root.addEventListener("pointercancel",stopDrag);
  knob.addEventListener("keydown",function(e){
    var step=e.shiftKey?10:2;
    if(e.key==="ArrowLeft"){e.preventDefault();setPos(pos-step);}
    else if(e.key==="ArrowRight"){e.preventDefault();setPos(pos+step);}
    else if(e.key==="Home"){e.preventDefault();setPos(0);}
    else if(e.key==="End"){e.preventDefault();setPos(100);}
  });
  return {
    setPos:setPos,
    getPos:function(){return pos;},
    update:function(newB,newA,newOpts){
      if(newB)bImg.src=newB;
      if(newA)aImg.src=newA;
      if(newOpts&&newOpts.beforeLabel)badgeB.textContent=newOpts.beforeLabel;
      if(newOpts&&newOpts.afterLabel)badgeA.textContent=newOpts.afterLabel;
    }
  };
};
(function(){
  var btn=$("studioDrawerBtn");
  if(btn){
    btn.addEventListener("click",function(e){
      e.stopPropagation();
      var on=document.body.classList.toggle("drawer-open");
      btn.setAttribute("aria-expanded",on?"true":"false");
    });
  }
  document.addEventListener("click",function(e){
    if(!document.body.classList.contains("drawer-open"))return;
    var tl=document.querySelector(".tool-list");
    if(tl&&tl.contains(e.target))return;
    if(btn&&btn.contains(e.target))return;
    document.body.classList.remove("drawer-open");
    if(btn)btn.setAttribute("aria-expanded","false");
  });
  document.addEventListener("keydown",function(e){
    if(e.key==="Escape"&&document.body.classList.contains("drawer-open")){
      document.body.classList.remove("drawer-open");
      if(btn)btn.setAttribute("aria-expanded","false");
    }
  });
})();
/* Per-mode visibility for the shared Max width / quality controls
   (Image UX B1): a control is shown only where the engine reads it.
   Max width is read only by the legacy compress fall-through, so every
   named mode hides it (resize has its own width fields). Quality is
   wired into the JPEG/WebP encodes and shown only when the chosen
   output format actually uses it. */
var SP_IMG_KNOWN_MODES={base64:1,convert:1,resize:1,grayscale:1,rotate90:1,flip:1,palette:1,webp:1,cropsquare:1,invert:1,meme:1,photoeditor:1,shotstudio:1,socialmaker:1,devicemock:1,redactstudio:1,pixelate:1,sharpen:1,roundcorners:1,bmp:1,asciiart:1,splitimg:1,watermark:1,faviconset:1,blur:1,crop42:1,stripmeta:1,fxstudio:1,cbsim:1,circlecrop:1,borderframe:1,captionbar:1,bgremove:1,sigextract:1,winframe:1,socialsizes:1,browsermock:1,phonemock:1,beautify:1};
function spImgControls(){
  var iw=$("imgWidth"),iq=$("imgQuality");
  if(!iw||!iq)return;
  var mode=activeTool?activeTool.imgMode:null;
  var f=$("imgFile")&&$("imgFile").files[0];
  var showW=!SP_IMG_KNOWN_MODES[mode];
  var showQ=false;
  if(showW)showQ=true;
  else if(mode==="grayscale"||mode==="webp"||mode==="blur")showQ=true;
  else if(mode==="convert"){
    var fmt=($("imgFmt")&&$("imgFmt").value)||"auto";
    showQ=fmt!=="image/png";
  }
  else if(mode==="resize")showQ=!(($("imgRzFmt")&&$("imgRzFmt").value)==="png");
  else if(mode==="stripmeta")showQ=!(($("smFmt")&&$("smFmt").value)==="image/png");
  else if(mode==="rotate90")showQ=!(($("rotFill")&&$("rotFill").value)==="transparent")&&(!f||f.type!=="image/png");
  else if(mode==="flip"||mode==="cropsquare"||mode==="invert")showQ=!f||f.type!=="image/png";
  else if(mode==="watermark")showQ=!(($("iwFmt")&&$("iwFmt").value)==="image/png");
  else if(mode==="crop42")showQ=!(($("icFmt")&&$("icFmt").value)==="image/png");
  else if(mode==="bgremove")showQ=!(($("bgOut")&&$("bgOut").value)==="transparent"||($("bgFmt")&&$("bgFmt").value)==="image/png");
  if(iw.parentNode)iw.parentNode.style.display=showW?"":"none";
  if(iq.parentNode)iq.parentNode.style.display=showQ?"":"none";
  var row=iw.parentNode&&iw.parentNode.parentNode;
  if(row&&row.className==="row")row.style.display=(showW||showQ)?"":"none";
}
document.addEventListener("change",function(e){
  if(e.target&&(e.target.id==="imgFmt"||e.target.id==="imgRzFmt"||e.target.id==="smFmt"))spImgControls();
});
function selectTool(id){
  /* Re-opening the tool already on screen keeps the work in progress;
     every other tool opens fresh — its own sample/default only. */
  if(activeTool&&activeTool.id===id&&document.body.classList.contains("focus")){
    syncToolListActive();syncFavBtn();return;
  }
  teardownWidget();
  resetToolPanel();
  activeTool=null;
  TOOLS.forEach(function(t){if(t.id===id)activeTool=t;});
  if(!activeTool)return;
  var isStudioFocus=!!STUDIO_FOCUS_TOOLS[activeTool.id];
  document.body.classList.toggle("studio-focus",isStudioFocus);
  document.body.classList.remove("drawer-open");
  var drBtn=$("studioDrawerBtn");
  if(drBtn){drBtn.hidden=!isStudioFocus;drBtn.setAttribute("aria-expanded","false");}
  trackRecent(activeTool.id);
  bumpUsage(activeTool.id,"open");
  /* Edge-localized first open: the served HTML already carries this
     tool's guide/FAQ/extras in the locale language (depth injection).
     Rebuilding them from the English JS data and letting page-translate
     swap back after its pack fetch is the English first-paint flash.
     Preserve the server slots on the first open of the deep-linked
     tool; SPA navigation and language switches rebuild as before. */
  var spPreserve=null;
  try{
    var spLoc=window.__SP_LOCALE;
    if(spLoc&&spLoc!=="en"&&!window.__SP_DEPTH_PRESERVE_DONE&&
       (location.pathname==="/"+spLoc+"/tool/"+activeTool.id||
        location.pathname==="/"+spLoc+"/tool/"+activeTool.id+"/")){
      spPreserve={};
      ["toolName","toolDesc","toolTags","toolExtras","calcGuide","howTo"].forEach(function(k){
        var el=$(k);if(el&&el.innerHTML.trim())spPreserve[k]=el.innerHTML;
      });
      if(!spPreserve.howTo&&!spPreserve.calcGuide)spPreserve=null;
      else{
        window.__SP_DEPTH_PRESERVED={lang:spLoc,id:activeTool.id};
        /* Already in the page language: keep page-translate from
           re-translating it as if it were English source. Removed
           again on any rebuild below. */
        Object.keys(spPreserve).forEach(function(k){var el=$(k);if(el)el.setAttribute("data-no-translate","");});
      }
    }
    window.__SP_DEPTH_PRESERVE_DONE=1;
  }catch(e){spPreserve=null;}
  if(!spPreserve)["toolName","toolDesc","toolTags","toolExtras","calcGuide","howTo"].forEach(function(k){
    var el=$(k);if(el)el.removeAttribute("data-no-translate");
  });
  if(!(spPreserve&&spPreserve.toolName))$("toolName").textContent=tName(activeTool);
  var tiEl=$("toolIco");if(tiEl&&typeof spToolIcon==="function")tiEl.innerHTML=spToolIcon(activeTool,"cat-ico tool-head-ico");
  var fcEl=$("focusCat");if(fcEl)fcEl.setAttribute("href","/"+spCatSlug(activeTool.cat));
  if(!(spPreserve&&spPreserve.toolDesc))$("toolDesc").textContent=toolI18nEntry(activeTool)?toolI18nEntry(activeTool)[1]:activeTool.desc;
  var ttEl=$("toolTags");
  if(ttEl&&!(spPreserve&&spPreserve.toolTags))ttEl.innerHTML=toolTags(activeTool).map(function(g){return "<span>"+esc(tagLabel(g))+"</span>";}).join("");
  if(!(spPreserve&&spPreserve.toolExtras))$("toolExtras").innerHTML=activeTool.extras||"";
  if(activeTool.id==="snowflake-cost"&&typeof sfSyncUI==="function")sfSyncUI();
  /* Build the calculator guide FIRST among the render steps: it depends
     only on activeTool, and building it here means a hiccup in the sample
     auto-run, a widget init or the how-to can never leave #calcGuide
     sitting empty and hidden under a working calculator. */
  if(typeof buildCalcGuide==="function"&&!(spPreserve&&spPreserve.calcGuide))buildCalcGuide();
  var isImage=activeTool.special==="image";
  if(isImage){$("imgRun").textContent=imgRunLabel(activeTool.imgMode);$("imgFile").multiple=!!SP_IMG_MULTI[activeTool.id];spImgControls();if(typeof spB3Init==="function")spB3Init();if(typeof spB4Init==="function")spB4Init();}
  var isFile=(activeTool.special==="pdf"||activeTool.special==="pdfsig"||activeTool.special==="qpdf"||activeTool.special==="filecrypt"||activeTool.special==="exif"||activeTool.special==="file"||activeTool.special==="ocr"||activeTool.special==="docx"||activeTool.special==="xlsx"||activeTool.special==="pptx"||activeTool.special==="video"||activeTool.special==="aiimg"||activeTool.special==="aiaudio"||activeTool.special==="aipdf"||activeTool.special==="audiotool"||activeTool.special==="videotool"||activeTool.special==="batchimg"||activeTool.special==="spectro"||activeTool.special==="aicolor");
  $("imageUI").hidden=!isImage;
  $("fileUI").hidden=!isFile;
  $("textUI").hidden=isImage||isFile;
  if(activeTool.hideTextUI)$("textUI").hidden=true;
  /* Self-contained widget workbenches render their own result — the
     generic Output box under them could only ever sit empty. */
  if(isSelfContainedWidget(activeTool.widget))$("textUI").hidden=true;
  if(isFile){
    var fi=$("fileIn");
    fi.multiple=!!activeTool.fileMultiple; fi.accept=activeTool.fileAccept||"";
    $("fileOpts").innerHTML=activeTool.fileOpts||"";
    if(typeof spB4Init==="function")spB4Init();
    $("fileRun").textContent=spVerb(activeTool);
    if(typeof sp2InitTool==="function")sp2InitTool();
    /* Warn immediately — not after a dead Run click — if an engine failed to load. */
    if(activeTool.special==="pdf"||activeTool.special==="aipdf"){
      var miss=[];
      if(typeof PDFLib==="undefined")miss.push("pdf-lib");
      if(typeof pdfjsLib==="undefined")miss.push("PDF.js");
      if(miss.length)fileMsg("⚠ The PDF engine failed to load ("+miss.join(" + ")+") — this tool cannot run. The libraries ship inside the hub, so reload the page; if it still fails, the page itself did not load completely.",false);
    }
    if((activeTool.special==="docx"||activeTool.special==="xlsx"||activeTool.special==="pptx"||activeTool.special==="batchimg"||activeTool.id==="zip-creator"||activeTool.id==="zip-extract")&&typeof JSZip==="undefined"){
      fileMsg("⚠ The ZIP engine (JSZip) failed to load — this tool cannot run. It ships inside the hub, so reload the page.",false);
    }
  }
  if(activeTool.noInput||activeTool.widget==="bcscan"){$("toolInput").style.display="none";$("inputLabel").style.display="none";$("sampleBtn").style.display="none";}
  else{$("toolInput").style.display="";$("inputLabel").style.display="";$("sampleBtn").style.display="";}
  /* The barcode scanner is the one widget whose result genuinely lands
     in the generic Output box (decoded codes, one per line, for copy /
     download) — so its Output stays, its unused Input side is hidden,
     and the box explains itself instead of sitting blank before a scan. */
  var toEl=$("toolOutput");if(toEl)toEl.placeholder=(activeTool.widget==="bcscan")?"Codes you scan will appear here, one per line — ready to copy or download.":"";
  /* The generic Run button only exists when the tool has a run() behind
     it. Widget workbenches (the file-driven analysis tools, the timers,
     the scanners) drive themselves from their own controls — showing
     them a Run button that can only no-op reads as a broken tool, which
     is exactly what was reported against Warehouse Cost Analysis. */
  var rb3=$("runBtn");if(rb3)rb3.style.display=(typeof activeTool.run==="function")?"":"none";
  syncToolListActive();
  syncFavBtn();
  clearDlBar();
  autoRunSample();
  initWidget();
  if(typeof spB5Init==="function")spB5Init();
  if(typeof spB6Init==="function")spB6Init();
  if(!(spPreserve&&spPreserve.howTo))buildHowTo();
  refreshDropzones();
  enhanceExtrasUploads();
  /* DE tools only: optional "Send context to AI" BYOK panel.
     Guarded + self-gating; non-DE tools are unaffected. */
  if(window.DeAiContext)try{window.DeAiContext.maybeMount(activeTool);}catch(e){}
}
function syncToolListActive(){
  Array.prototype.forEach.call(document.querySelectorAll("[data-tool]"),function(b){b.classList.toggle("active",!!(activeTool&&b.getAttribute("data-tool")===activeTool.id));});
}
var AUTORUN_SKIP={tts:1,"kokoro-tts":1,"base64-image":1};
function autoRunSample(){
  /* Jellykit-style: a tool opens already working — sample loaded, output visible,
     no blank panel and no dead first click. Skipped only where running has a
     side effect (the browser-voice TTS would start speaking uninvited). */
  if(!activeTool||typeof activeTool.run!=="function")return;
  if(AUTORUN_SKIP[activeTool.id])return;
  /* Self-contained widgets drive themselves from their own controls;
     their stub run() exists only to fill an Output box they no longer
     show, so there is nothing to auto-run. */
  if(isSelfContainedWidget(activeTool.widget))return;
  if(activeTool.cat==="AI Tools"&&!SETTINGS.aiAuto){if(activeTool.sample)$("toolInput").value=activeTool.sample;setMsg(tStr("aiSampleNote"),true);return;}
  if(activeTool.engineDl){if(activeTool.sample)$("toolInput").value=activeTool.sample;setMsg("Sample loaded. Press Run — the first run downloads the "+activeTool.engineDl+" once; after that it runs locally in this tab.",true);return;}
  if(activeTool.noInput){$("runBtn").click();}
  else if(activeTool.sample){$("toolInput").value=activeTool.sample;$("runBtn").click();}
  else if(activeTool.sample===""){$("toolInput").value="";$("runBtn").click();}
}
function setMsg(text,ok){var m=$("toolMsg");m.textContent=text;m.className="msg "+(ok?"ok":"err");}
function friendlyErr(e){
  if(!e)return "Something went wrong.";
  if(e.name==="SyntaxError")return "That input could not be parsed — for the JSON tools it usually means the input is empty or not valid JSON yet.";
  if(e.name==="TypeError"&&/invalid url/i.test(e.message||""))return "That is not a valid URL — enter the full address, including https://.";
  return e.message||String(e);
}
$("runBtn").addEventListener("click",function(e){
  if(!activeTool||typeof activeTool.run!=="function")return;
  clearDlBar();
  noteRecent(activeTool.name);
  if(e&&e.isTrusted)bumpUsage(activeTool.id,"run");
  var btn=$("runBtn"),label=btn.textContent;
  function done(){btn.disabled=false;btn.textContent=label;}
  btn.disabled=true;btn.textContent=tStr("runningL");
  try{
    var runTool=activeTool;
    var res=activeTool.run($("toolInput").value);
    if(res&&typeof res.then==="function"){setMsg(tStr("runningL"),true);res.then(function(r){if(activeTool!==runTool)return;$("toolOutput").value=r;setMsg(tStr("doneMsg"),true);refreshHowTo();done();}).catch(function(e){if(activeTool!==runTool)return;$("toolOutput").value="";setMsg(friendlyErr(e),false);done();});}
    else{$("toolOutput").value=res;setMsg(tStr("doneMsg"),true);refreshHowTo();done();}
  }catch(e){$("toolOutput").value="";setMsg(friendlyErr(e),false);done();}
});
$("sampleBtn").addEventListener("click",function(){
  if(!activeTool)return;
  if(typeof activeTool.sample!=="string"){setMsg(tStr("sampleNone"),false);return;}
  $("toolInput").value=activeTool.sample;
  $("runBtn").click();
});
$("toolInput").addEventListener("keydown",function(e){if((e.ctrlKey||e.metaKey)&&e.key==="Enter"){e.preventDefault();$("runBtn").click();}});
(function(){
  var liveTimer=null;
  $("toolInput").addEventListener("input",function(){
    if(liveTimer)clearTimeout(liveTimer);
    if(!activeTool||typeof activeTool.run!=="function")return;
    if(activeTool.engineDl||activeTool.asyncRun||activeTool.cat==="AI Tools")return;
    if($("toolInput").value.length>200000){setMsg("Large input ("+Math.round($("toolInput").value.length/1024)+" KB) — live-run paused so typing stays responsive. Press Run when ready.",true);return;}
    if(AUTORUN_SKIP[activeTool.id])return;
    if(isSelfContainedWidget(activeTool.widget))return;
    var runTool=activeTool;
    liveTimer=setTimeout(function(){
      if(activeTool!==runTool)return;
      try{
        var res=activeTool.run($("toolInput").value);
        if(res&&typeof res.then==="function"){
          res.then(function(r){if(activeTool===runTool){$("toolOutput").value=r;setMsg(tStr("doneMsg"),true);}}).catch(function(e){if(activeTool===runTool){$("toolOutput").value="";setMsg(friendlyErr(e),false);}});
        }else{
          $("toolOutput").value=res;
          setMsg(tStr("doneMsg"),true);
        }
      }catch(e){
        $("toolOutput").value="";
        setMsg(friendlyErr(e),false);
      }
    },180);
  });
})();
function wireDrop(zone,input,isText){
  if(!zone||!input)return;
  ["dragenter","dragover"].forEach(function(ev){zone.addEventListener(ev,function(e){e.preventDefault();zone.style.outline="2px dashed #161616";zone.style.outlineOffset="4px";});});
  ["dragleave","drop"].forEach(function(ev){zone.addEventListener(ev,function(e){e.preventDefault();zone.style.outline="";zone.style.outlineOffset="";});});
  zone.addEventListener("drop",function(e){
    var files=e.dataTransfer&&e.dataTransfer.files;
    if(!files||!files.length)return;
    if(isText){
      var f=files[0];
      if(f.size>2000000){setMsg("That file is over 2 MB — paste a smaller excerpt instead.",false);return;}
      f.text().then(function(tx){$("toolInput").value=tx;setMsg("Loaded "+f.name+" ("+(f.size/1024).toFixed(1)+" KB) into the input — press Run (or Ctrl+Enter).",true);});
      return;
    }
    if(typeof spArmAppend==="function")spArmAppend(input);
    try{input.files=files;}catch(err){}
    input.dispatchEvent(new Event("change",{bubbles:true}));
  });
}
wireDrop($("textUI"),$("toolInput"),true);
wireDrop($("fileUI"),$("fileIn"),false);
wireDrop($("imageUI"),$("imgFile"),false);
/* Selection status is owned by the validate-on-select gate above —
   no second "Selected: …" line under the CTA. */
$("clearBtn").addEventListener("click",function(){$("toolInput").value="";$("toolOutput").value="";setMsg("",true);});
$("copyBtn").addEventListener("click",function(){
  var v=$("toolOutput").value; if(!v){setMsg(tStr("nothingCopy"),false);return;}
  function done(){setMsg(tStr("copiedMsg"),true);}
  if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(v).then(done,function(){$("toolOutput").select();document.execCommand("copy");done();});}
  else{$("toolOutput").select();document.execCommand("copy");done();}
});
$("dlBtn").addEventListener("click",function(){
  /* If the tool already staged a binary file (e.g. a PDF from Text→PDF, JSON→PDF, HTML→PDF, Form Creator),
     trigger that staged download instead of downloading a .txt status message. */
  var staged=document.querySelector("#dlLinks a.dl-link");
  if(staged){staged.click();setMsg("Downloading "+staged.getAttribute("download")+"…",true);return;}
  var v=$("toolOutput").value; if(!v){setMsg(tStr("nothingDl"),false);return;}
  var ext="txt",mime="text/plain";
  var id=activeTool?activeTool.id:"output",trimmed=v.trim();
  if(/^(json-|yaml-json|avro-|kafka-config|debezium-gen|odcs|data-contract|dbt-schema|dbt-tests|precommit|soda-gen|docker-stack|compose|k8s|gha-ci)/.test(id)||trimmed.charAt(0)==="{"||trimmed.charAt(0)==="["){
    if(/yaml|dbt-schema|dbt-tests|precommit|soda|contract|docker|compose|k8s|gha/.test(id)){ext="yml";mime="text/yaml";}
    else if(trimmed.charAt(0)==="{"||trimmed.charAt(0)==="["){ext="json";mime="application/json";}
  }
  if(/airflow|pyspark|api-pipeline|streaming|ge-generator|cron-airflow|python/.test(id)){ext="py";mime="text/x-python";}
  else if(/dbt-model|incremental|copy-into|merge|rbac|scd2|star-schema|surrogate|iceberg|sql-|csv-sql|json-sql|dq-sql|schema-converter|json-ddl|ddl/.test(id)){ext="sql";mime="text/x-sql";}
  else if(/csv|json-csv/.test(id)&&trimmed.indexOf("\n")>0&&trimmed.split("\n")[0].indexOf(",")>0){ext="csv";mime="text/csv";}
  else if(/xml/.test(id)){ext="xml";mime="application/xml";}
  else if(/terraform/.test(id)){ext="tf";mime="text/plain";}
  dlBlob(new Blob([v],{type:mime}),id+"-output."+ext);
  setMsg("Your file is ready — tap the Download button below to save it.",true);
});
$("imgQuality").addEventListener("input",function(){$("qVal").textContent=$("imgQuality").value;});
$("imgRun").addEventListener("click",function(e){
  var f=$("imgFile").files[0],msg=$("imgMsg");
  if(!f){msg.textContent=tStr("chooseImageFirst");msg.className="msg err";return;}
  clearDlBar();
  if(typeof spClearImgCard==="function")spClearImgCard();
  /* One status at a time: a fresh run replaces any earlier Done/error,
     and the drop-zone Ready line clears while it works. */
  msg.textContent=tStr("dzWorking");msg.className="msg";
  if(e&&e.isTrusted)bumpUsage(activeTool.id,"run");
  if(activeTool&&activeTool.imgMode==="base64"){
    var rd=new FileReader();
    rd.onload=function(){
      var dataUrl=String(rd.result);
      var comma=dataUrl.indexOf(",");
      var rawB64=comma>=0?dataUrl.slice(comma+1):dataUrl;
      /* Verify it really decodes as an image before calling it done —
         the bytes are encoded as-is either way, but say so honestly. */
      var probeUrl=URL.createObjectURL(f),probe=new Image(),settledB64=false;
      function finishB64(okDecode,dims){
        if(settledB64)return;settledB64=true;URL.revokeObjectURL(probeUrl);
        var warn="";
        if(dataUrl.length>100000)warn=" ⚠ That's a large string to inline ("+fmtBytes(dataUrl.length)+" of text) — most pages should link the image file instead; compress or resize it first if you must embed it.";
        else if(dataUrl.length>32768)warn=" That's on the large side for inlining — fine for an email signature or a small icon, heavy for a web page.";
        var linesB64=[esc(f.name)+(dims?" · "+dims:"")+" · "+fmtBytes(f.size)+" · "+esc(f.type||"image")+" → "+dataUrl.length.toLocaleString()+" characters as a data URL ("+rawB64.length.toLocaleString()+" raw Base64)."+warn];
        if(!okDecode)linesB64.push("⚠ This file couldn't be verified as a readable image in this browser — the Base64 below is its exact bytes, but check the file before embedding it.");
        spImgResult({file:f,noDl:true,carryBlob:f,carryName:f.name,
          title:"Base64 ready — "+f.name,
          lines:linesB64,
          previewHtml:'<div class="spb4-row" style="align-items:flex-end"><div><label class="f" for="spB4B64Fmt">Format</label><select id="spB4B64Fmt"><option value="data" selected>Data URL (data:image/…;base64,…)</option><option value="raw">Raw Base64 only</option></select></div>'
            +'<div><button type="button" class="act" id="spB4B64Copy">📋 Copy Base64</button></div></div>'
            +'<label class="f" for="spB4B64Out">Base64 output</label><textarea class="out" id="spB4B64Out" readonly style="min-height:120px">'+esc(dataUrl)+'</textarea>'});
        var fmtSel=$("spB4B64Fmt"),outBox=$("spB4B64Out");
        if(fmtSel&&outBox)fmtSel.addEventListener("change",function(){outBox.value=fmtSel.value==="raw"?rawB64:dataUrl;});
        if(typeof spB4WireCopy==="function")spB4WireCopy("spB4B64Copy","spB4B64Out");
        msg.textContent="Done — tap Copy Base64, or select the text in the box.";msg.className="msg ok";
      }
      probe.onload=function(){finishB64(true,(probe.naturalWidth||probe.width)+"×"+(probe.naturalHeight||probe.height));};
      probe.onerror=function(){finishB64(false,"");};
      setTimeout(function(){finishB64(false,"");},4000);
      probe.src=probeUrl;
    };
    rd.onerror=function(){msg.textContent="“"+f.name+"” could not be read — try choosing it again.";msg.className="msg err";};
    rd.readAsDataURL(f); return;
  }
  if(activeTool&&activeTool.imgMode==="palette"){
    var urlP=URL.createObjectURL(f),imP=new Image();
    imP.onload=function(){
      var pal;
      try{pal=spB5Palette(imP);}catch(e){msg.textContent="Could not read pixels from that image.";msg.className="msg err";URL.revokeObjectURL(urlP);return;}
      var hexes=pal.map(function(c){return c.hex;});
      var txtOut="Colour palette from "+f.name+" ("+imP.width+"x"+imP.height+")\n"
        +"Sampled dominant colours — HEX values are approximate.\n\n"
        +pal.map(function(c){return c.hex+"  ("+c.pct+"% of sampled pixels)";}).join("\n")
        +"\n\nCSS:\n:root{\n"+pal.map(function(c,i){return "  --palette-"+(i+1)+": "+c.hex+";";}).join("\n")+"\n}\n";
      var blobP=new Blob([txtOut],{type:"text/plain"});
      var outNameP=spConvName(f,"txt","palette");
      spImgResult({file:f,blob:blobP,name:outNameP,carryBlob:f,carryName:f.name,
        title:"Palette extracted — "+f.name,
        lines:[esc(f.name)+" · "+imP.width+"×"+imP.height+" · "+fmtBytes(f.size)+" → "+pal.length+" dominant colours (sampled, so HEX is approximate — percentages are of sampled pixels, not exact coverage): "
          +pal.map(function(c){return c.hex+" ("+c.pct+"%)";}).join(" · "),
          "Tap any swatch to copy its HEX. The Download bar has "+outNameP+" with the HEX list and ready-to-paste CSS variables."],
        previewHtml:'<div id="spB5PalResult"></div><div style="margin-top:6px"><button type="button" class="act" id="spB5PalCopyAll">📋 Copy all HEX codes</button></div>'});
      var hostP=$("spB5PalResult");
      if(hostP)pal.forEach(function(c){
        var b=document.createElement("button");b.type="button";b.className="spb5-sw";
        b.title="Copy "+c.hex;b.setAttribute("data-hex",c.hex);
        b.innerHTML='<i style="background:'+c.hex+'"></i><span>'+c.hex+'<br>'+c.pct+'%</span>';
        b.addEventListener("click",function(){spB5CopyText(c.hex,b);});
        hostP.appendChild(b);
      });
      var ca=$("spB5PalCopyAll");
      if(ca)ca.addEventListener("click",function(){spB5CopyText(hexes.join(", "),ca);});
      msg.textContent="Done — palette extracted locally. Tap a swatch to copy, or download the palette file below.";msg.className="msg ok";URL.revokeObjectURL(urlP);
    };
    imP.onerror=function(){msg.textContent="“"+f.name+"” could not be read as an image — it may be damaged, or a format this browser can’t open. Try a different copy, ideally JPG or PNG.";msg.className="msg err";};
    imP.src=urlP; return;
  }
  if(activeTool&&activeTool.imgMode==="convert"){spConvertRun(dzFiles($("imgFile")),msg);return;}
  if(activeTool&&activeTool.imgMode==="watermark"){spWatermarkRun(dzFiles($("imgFile")),msg);return;}
  if(activeTool&&activeTool.imgMode==="faviconset"){
    if(typeof JSZip==="undefined"){msg.textContent="The ZIP library didn't load — check your connection and reload the page.";msg.className="msg err";return;}
    var furl=URL.createObjectURL(f),fim=new Image();
    fim.onload=function(){
      var sideF=Math.min(fim.width,fim.height),sxF=(fim.width-sideF)/2,syF=(fim.height-sideF)/2;
      function pngAt(size,flattenWhite){return new Promise(function(res){var c=document.createElement("canvas");c.width=size;c.height=size;var x=c.getContext("2d");if(flattenWhite){x.fillStyle="#ffffff";x.fillRect(0,0,size,size);}x.drawImage(fim,sxF,syF,sideF,sideF,0,0,size,size);c.toBlob(res,"image/png");});}
      var sizesF=[16,32,48,180,192,512];
      Promise.all(sizesF.map(function(sz){return pngAt(sz,sz===180);})).then(async function(blobs){
        var bySize={};sizesF.forEach(function(sz,i){bySize[sz]=blobs[i];});
        var zipF=new JSZip();
        zipF.file("favicon-16.png",bySize[16]);zipF.file("favicon-32.png",bySize[32]);zipF.file("favicon-48.png",bySize[48]);
        zipF.file("apple-touch-icon.png",bySize[180]);zipF.file("android-chrome-192x192.png",bySize[192]);zipF.file("android-chrome-512x512.png",bySize[512]);
        var icoSizes=[16,32,48];
        var bufs=await Promise.all(icoSizes.map(function(sz){return bySize[sz].arrayBuffer();}));
        var headLen=6+16*3,total=headLen+bufs.reduce(function(a,b){return a+b.byteLength;},0);
        var ico=new Uint8Array(total),dv=new DataView(ico.buffer);
        dv.setUint16(0,0,true);dv.setUint16(2,1,true);dv.setUint16(4,3,true);
        var off=headLen;
        bufs.forEach(function(b,i){var e=6+i*16,sz=icoSizes[i];ico[e]=sz;ico[e+1]=sz;ico[e+2]=0;ico[e+3]=0;dv.setUint16(e+4,1,true);dv.setUint16(e+6,32,true);dv.setUint32(e+8,b.byteLength,true);dv.setUint32(e+12,off,true);ico.set(new Uint8Array(b),off);off+=b.byteLength;});
        zipF.file("favicon.ico",ico);
        var appName=(($("fvAppName")&&$("fvAppName").value)||"App").trim()||"App";
        var manifestF={name:appName,short_name:appName.slice(0,24),icons:[{src:"android-chrome-192x192.png",sizes:"192x192",type:"image/png"},{src:"android-chrome-512x512.png",sizes:"512x512",type:"image/png"}],theme_color:"#26190e",background_color:"#fff6e9",display:"standalone"};
        zipF.file("site.webmanifest",JSON.stringify(manifestF,null,2));
        var snippetF='<link rel="icon" href="/favicon.ico" sizes="any">\n<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">\n<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16.png">\n<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">\n<link rel="manifest" href="/site.webmanifest">';
        zipF.file("head-snippet.html",snippetF);
        var zb=await zipF.generateAsync({type:"blob"});
        var zipNameF=spConvName(f,"zip","favicon-set");
        var linesF=[esc(f.name)+" · "+fim.width+"×"+fim.height+" · "+fmtBytes(f.size)+" → "+zipNameF+" · "+fmtBytes(zb.size)+". Contents: favicon.ico (16/32/48), PNG icons, apple-touch-icon (180, flattened onto white for iOS), Android 192/512, site.webmanifest (app name “"+esc(appName)+"”) and the head snippet below."];
        if(fim.width!==fim.height)linesF.push("Your image isn't square, so the centre "+sideF+"×"+sideF+" square was used — check the preview: anything outside the centre is cut off.");
        if(sideF<512)linesF.push("⚠ Upscale warning: your source square is "+sideF+" px, so the 512 px Android icon"+(sideF<192?" and the 192 px icon":"")+" had to be scaled up and will look soft. A square source of 512 px or more gives a crisp kit.");
        else linesF.push("Source is "+sideF+" px square — every icon size is a clean downscale, no upscaling.");
        var prevUrls={};
        [16,32,48].forEach(function(sz){prevUrls[sz]=URL.createObjectURL(bySize[sz]);});
        var favHtml='<p class="mono" style="font-size:.85rem;margin:4px 0">Preview at real size (light + dark browser chrome):</p><div class="spb4-fav">'
          +[16,32,48].map(function(sz){return '<figure><span class="sw"><img src="'+prevUrls[sz]+'" width="'+sz+'" height="'+sz+'" alt="Favicon at '+sz+' pixels"></span><figcaption>'+sz+'×'+sz+'</figcaption></figure>'
            +'<figure><span class="sw dark"><img src="'+prevUrls[sz]+'" width="'+sz+'" height="'+sz+'" alt="Favicon at '+sz+' pixels on dark"></span><figcaption>'+sz+' dark</figcaption></figure>';}).join("")
          +'</div>'
          +'<label class="f" for="spB4FavSnippet">HTML for your &lt;head&gt;</label><textarea class="out" id="spB4FavSnippet" readonly style="min-height:130px">'+esc(snippetF)+'</textarea>'
          +'<div style="margin-top:8px"><button type="button" class="act" id="spB4FavCopy">📋 Copy HTML snippet</button></div>';
        spImgResult({file:f,blob:zb,name:zipNameF,carryBlob:f,carryName:f.name,
          title:"Favicon set ready — "+zipNameF,
          lines:linesF,
          previewHtml:favHtml});
        if(typeof spB4WireCopy==="function")spB4WireCopy("spB4FavCopy","spB4FavSnippet");
        msg.textContent="Done — favicon set is ready: tap the Download button below to save it.";msg.className="msg ok";URL.revokeObjectURL(furl);
      }).catch(function(e){msg.textContent=e.message||String(e);msg.className="msg err";});
    };
    fim.onerror=function(){msg.textContent="“"+f.name+"” could not be read as an image — it may be damaged, or a format this browser can’t open. Try a different copy, ideally JPG or PNG.";msg.className="msg err";};
    fim.src=furl; return;
  }
  if(activeTool&&["crop42","stripmeta","fxstudio","cbsim","circlecrop","borderframe","captionbar","bgremove","sigextract","winframe","socialsizes"].indexOf(activeTool.imgMode)>=0){runImageMode4(f,activeTool.imgMode,msg);return;}
  if(activeTool&&["asciiart","pixelate","blur","sharpen","roundcorners","bmp","splitimg"].indexOf(activeTool.imgMode)>=0){runImageMode3(f,activeTool.imgMode,msg);return;}
  if(activeTool&&["meme","browsermock","phonemock","beautify"].indexOf(activeTool.imgMode)>=0){runImageMode2(f,activeTool.imgMode,msg);return;}
  if(activeTool&&["photoeditor","shotstudio","socialmaker","devicemock","redactstudio"].indexOf(activeTool.imgMode)>=0){runImageStudio(f,activeTool.imgMode,msg);return;}
  if(activeTool&&activeTool.imgMode==="rotate90"){spRotateRun(dzFiles($("imgFile")),msg);return;}
  if(activeTool&&activeTool.imgMode==="flip"){spFlipRun(dzFiles($("imgFile")),msg);return;}
  if(activeTool&&["resize","grayscale","webp","cropsquare","invert"].indexOf(activeTool.imgMode)>=0){
    if(activeTool.imgMode==="resize"&&dzFiles($("imgFile")).length>1){spResizeBatch(dzFiles($("imgFile")),msg);return;}
    var mode3=activeTool.imgMode,url3=URL.createObjectURL(f),im3=new Image();
    im3.onload=function(){
      var cv3=document.createElement("canvas"),ctx3;
      if(mode3==="rotate90"){cv3.width=im3.height;cv3.height=im3.width;ctx3=cv3.getContext("2d");ctx3.translate(cv3.width,0);ctx3.rotate(Math.PI/2);ctx3.drawImage(im3,0,0);}
      else if(mode3==="cropsquare"){
        var side3=Math.min(im3.width,im3.height);cv3.width=side3;cv3.height=side3;ctx3=cv3.getContext("2d");
        var sqOff=window.__spSqOff||{fx:0.5,fy:0.5};ctx3.drawImage(im3,(im3.width-side3)*sqOff.fx,(im3.height-side3)*sqOff.fy,side3,side3,0,0,side3,side3);
      }
      else if(mode3==="grayscale"||mode3==="invert"){
        cv3=spB5Render(mode3,im3,1);ctx3=cv3.getContext("2d");
      }
      else{
        var tw=im3.width,th=im3.height;
        var rzNotes=[];
        if(mode3==="resize"&&$("imgRzW")){
          var rd=spResizeDims(im3.width,im3.height);
          if(rd.error){msg.textContent=rd.error;msg.className="msg err";URL.revokeObjectURL(url3);return;}
          tw=rd.tw;th=rd.th;rzNotes=rd.notes;
        }else if(mode3==="resize"){
          var reqW0=Math.max(1,parseInt($("imgWidth").value,10)||im3.width);
          tw=reqW0;th=Math.round(im3.height*(reqW0/im3.width));
        }
        if(mode3!=="resize"){var sc=tw/im3.width; th=Math.round(im3.height*sc); tw=Math.round(im3.width*sc);}
        cv3.width=tw;cv3.height=th;ctx3=cv3.getContext("2d");
        if(mode3==="resize"&&$("imgRzFmt")&&$("imgRzFmt").value==="jpg"){ctx3.fillStyle="#ffffff";ctx3.fillRect(0,0,cv3.width,cv3.height);}
        if(mode3==="flip"){ctx3.translate(cv3.width,0);ctx3.scale(-1,1);}
        if(mode3==="grayscale"){try{ctx3.filter="grayscale(1)";}catch(e){}}
        if(mode3==="invert"){try{ctx3.filter="invert(1)";}catch(e){}}
        ctx3.drawImage(im3,0,0,cv3.width,cv3.height);
      }
      var isPng=(f.type==="image/png"&&mode3!=="grayscale");
      var outMime=mode3==="webp"?"image/webp":(isPng?"image/png":"image/jpeg"),outExt=mode3==="webp"?"webp":(isPng?"png":"jpg");
      if(mode3==="resize"&&$("imgRzFmt")){
        var rzFmt=$("imgRzFmt").value;
        outMime=rzFmt==="png"?"image/png":rzFmt==="webp"?"image/webp":"image/jpeg";
        outExt=rzFmt==="png"?"png":rzFmt==="webp"?"webp":"jpg";
      }
      cv3.toBlob(function(blob){
        if(!blob){msg.textContent="This browser could not produce that format.";msg.className="msg err";return;}
        var out3=URL.createObjectURL(blob),label3={resize:"Resized",grayscale:"Greyscale",rotate90:"Rotated 90°",flip:"Flipped horizontally",webp:"Converted to WebP",cropsquare:"Cropped to square",invert:"Colours inverted"}[mode3];
        var suffix3={resize:"resized",grayscale:"greyscale",rotate90:"rotated",flip:"flipped",webp:"",cropsquare:"square",invert:"inverted"}[mode3];
        var outName3=spConvName(f,outExt,suffix3);
        var lines3=[spImgSummary(f,im3.width,im3.height,blob,cv3.width,cv3.height)];
        if(mode3==="resize"&&typeof rzNotes!=="undefined")rzNotes.forEach(function(n){lines3.push(n);});
        spImgResult({file:f,blob:blob,name:outName3,previewUrl:out3,previewAlt:label3+" version of your image",
          title:label3+" — "+outName3+" is ready",
          lines:lines3});
        msg.textContent="Done — use the Download bar below.";msg.className="msg ok";URL.revokeObjectURL(url3);
      },outMime,(parseInt($("imgQuality").value,10)||80)/100);
    };
    im3.onerror=function(){msg.textContent="“"+f.name+"” could not be read as an image — it may be damaged, or a format this browser can’t open. Try a different copy, ideally JPG or PNG.";msg.className="msg err";};
    im3.src=url3; return;
  }
  var url=URL.createObjectURL(f),img=new Image();
  img.onload=function(){
    var maxW=parseInt($("imgWidth").value,10)||1600,scale=Math.min(1,maxW/img.width);
    var c=document.createElement("canvas");c.width=Math.round(img.width*scale);c.height=Math.round(img.height*scale);
    c.getContext("2d").drawImage(img,0,0,c.width,c.height);
    c.toBlob(function(blob){
      if(!blob){msg.textContent="This browser could not compress that image.";msg.className="msg err";URL.revokeObjectURL(url);return;}
      var out=URL.createObjectURL(blob);
      var outNameC=spConvName(f,"jpg","compressed");
      spImgResult({file:f,blob:blob,name:outNameC,previewUrl:out,previewAlt:"Compressed version of your image",
        title:"Compressed — "+outNameC+" is ready",
        lines:[spImgSummary(f,img.width,img.height,blob,c.width,c.height)],
        next:[["image-resize","Resize it"],["image-convert","Convert its format"]]});
      msg.textContent="Done — use the Download bar below.";msg.className="msg ok";URL.revokeObjectURL(url);
    },"image/jpeg",(parseInt($("imgQuality").value,10)||80)/100);
  };
  img.onerror=function(){msg.textContent="“"+f.name+"” could not be read as an image — it may be damaged, or a format this browser can’t open. Try a different copy, ideally JPG or PNG.";msg.className="msg err";};
  img.src=url;
});
function runFileBase64(f){
  var rd=new FileReader();
  rd.onload=function(){
    var dataUrl=String(rd.result||"");
    var plain=$("fbPlain")&&$("fbPlain").checked;
    var b64=plain?dataUrl.slice(dataUrl.indexOf(",")+1):dataUrl;
    $("fileResult").innerHTML='<p class="mono" style="font-size:.9rem">'+esc(f.name)+' · '+(f.size/1024).toFixed(1)+' KB · '+esc(f.type||"unknown type")+' → '+b64.length.toLocaleString()+' characters of Base64</p><label class="f">'+(plain?"Base64":"Data URL (ready to embed)")+'</label><textarea class="out" readonly style="min-height:140px">'+esc(b64)+'</textarea>';
    fileMsg("Done — copy the Base64 from the box.",true);
  };
  rd.onerror=function(){fileMsg("That file could not be read.",false);};
  rd.readAsDataURL(f);
}
function runImageMode3(f,mode,msg){
  var url=URL.createObjectURL(f),img=new Image();
  img.onload=function(){
    function done(){URL.revokeObjectURL(url);}
    function showResult(html){$("imgResult").innerHTML=html;}
    function previewAndDownload(canvas,blob,name,label){
      var out=URL.createObjectURL(blob);
      var outName=spImgName(f,name);
      spImgResult({file:f,blob:blob,name:outName,previewUrl:out,previewAlt:label+" version of your image",
        title:label+" — "+outName+" is ready",
        lines:[spImgSummary(f,img.width,img.height,blob,canvas.width,canvas.height)]});
      msg.textContent="Done — use the Download bar below.";msg.className="msg ok";done();
    }
    if(mode==="asciiart"){
      var targetW=parseInt(($("iaWidth")&&$("iaWidth").value)||"90",10)||90;
      var aRes;
      try{aRes=spB5Ascii(img,targetW);}
      catch(e){msg.textContent="Could not read pixels from that image.";msg.className="msg err";done();return;}
      var blobA=new Blob([aRes.art+"\n"],{type:"text/plain"});
      var outNameA=spConvName(f,"txt","ascii");
      spImgResult({file:f,blob:blobA,name:outNameA,carryBlob:f,carryName:f.name,
        title:"ASCII art ready — "+f.name,
        lines:[esc(f.name)+" · "+img.width+"×"+img.height+" · "+fmtBytes(f.size)+" → ASCII art, "+aRes.w+" × "+aRes.h+" characters ("+aRes.art.length.toLocaleString()+" characters of text). A monospace font keeps the picture aligned."],
        previewHtml:'<label class="f" for="spB5AsciiOut">ASCII art</label><textarea class="out" id="spB5AsciiOut" readonly style="min-height:260px;font-size:10px;line-height:1.1">'+esc(aRes.art)+'</textarea>'
          +'<div style="margin-top:8px"><button type="button" class="act" id="spB5AsciiCopy">📋 Copy ASCII art</button></div>'});
      var acb=$("spB5AsciiCopy");
      if(acb)acb.addEventListener("click",function(){spB5CopyText(aRes.art,acb);});
      msg.textContent="Done — ASCII art generated locally. Copy it, or download "+outNameA+" below.";msg.className="msg ok";done();return;
    }
    if(mode==="blur"){
      var cvB=spB5Render("blur",img,1);
      cvB.toBlob(function(blob){
        if(!blob){msg.textContent="This browser could not blur that image.";msg.className="msg err";done();return;}
        previewAndDownload(cvB,blob,"blurred.jpg","Blurred");
      },"image/jpeg",(parseInt(($("imgQuality")&&$("imgQuality").value)||"80",10)||80)/100);
      return;
    }
    if(mode==="pixelate"){
      var cvP=spB5Render("pixelate",img,1);
      cvP.toBlob(function(blob){
        if(!blob){msg.textContent="This browser could not produce that image.";msg.className="msg err";done();return;}
        previewAndDownload(cvP,blob,"pixelated.png","Pixelated");
      },"image/png");
      return;
    }
    if(mode==="sharpen"){
      var cvS;
      try{cvS=spB5Render("sharpen",img,1);}
      catch(e){msg.textContent="Could not read pixels from that image.";msg.className="msg err";done();return;}
      cvS.toBlob(function(blob){
        if(!blob){msg.textContent="This browser could not produce that image.";msg.className="msg err";done();return;}
        previewAndDownload(cvS,blob,"sharpened.png","Sharpened");
      },"image/png");
      return;
    }
    if(mode==="roundcorners"){
      var cvR=spB5Render("roundcorners",img,1);
      cvR.toBlob(function(blob){
        if(!blob){msg.textContent="This browser could not produce that image.";msg.className="msg err";done();return;}
        previewAndDownload(cvR,blob,"rounded.png","Rounded corners");
      },"image/png");
      return;
    }
    if(mode==="bmp"){
      var bgB=($("bmpBg")&&$("bmpBg").value)||"#ffffff";
      var maxWB=parseInt(($("bmpMaxW")&&$("bmpMaxW").value)||"",10);
      var wB=img.width,hB=img.height;
      if(maxWB&&wB>maxWB){hB=Math.max(1,Math.round(hB*maxWB/wB));wB=maxWB;}
      var cvB=document.createElement("canvas");cvB.width=wB;cvB.height=hB;
      var ctxB=cvB.getContext("2d");
      ctxB.fillStyle=bgB;ctxB.fillRect(0,0,wB,hB);
      ctxB.drawImage(img,0,0,wB,hB);
      var idB;
      try{idB=ctxB.getImageData(0,0,cvB.width,cvB.height);}
      catch(e){msg.textContent="Could not read pixels from that image.";msg.className="msg err";done();return;}
      var bmpArr=SPX.bmpBytes(idB.data,cvB.width,cvB.height);
      var blobB=new Blob([bmpArr],{type:"image/bmp"});
      var outNameB=spConvName(f,"bmp","");
      var alphaB=(typeof spAlphaOf==="function")?spAlphaOf(f,img):false;
      var linesB=[spImgSummary(f,img.width,img.height,blobB,cvB.width,cvB.height)+". BMP is 24-bit uncompressed, so it is usually much bigger than the original — that is expected."];
      if(blobB.size>10485760)linesB.push("⚠ That's a "+fmtBytes(blobB.size)+" file. If the receiving software allows it, set a max width above and run again — halving the width quarters the BMP size.");
      if(alphaB)linesB.push("Transparency was flattened onto "+bgB+" (BMP has no transparency in this encoder) — change the background colour above and run again if you need a different one.");
      if(wB!==img.width)linesB.push("Resized from "+img.width+"×"+img.height+" to "+wB+"×"+hB+" by your max-width setting.");
      spImgResult({file:f,blob:blobB,name:outNameB,previewUrl:cvB.toDataURL("image/png"),previewAlt:"Preview of the image converted to BMP",
        title:"Converted to BMP — "+outNameB+" is ready",
        lines:linesB});
      msg.textContent="Done — use the Download bar below.";msg.className="msg ok";done();return;
    }
    if(mode==="splitimg"){
      if(typeof JSZip==="undefined"){msg.textContent="The ZIP library didn't load — check your connection and reload.";msg.className="msg err";done();return;}
      var grid=(($("isGrid")&&$("isGrid").value)||"3x3").split("x");
      var cols=parseInt(grid[0],10)||3,rows=parseInt(grid[1],10)||3;
      if(img.width<cols*2||img.height<rows*2){msg.textContent="That image ("+img.width+"×"+img.height+") is too small to split into a "+cols+" × "+rows+" grid — pick a smaller grid or a bigger image.";msg.className="msg err";done();return;}
      /* Distribute the remainder: first columns/rows get +1px, so tile
         sizes sum exactly to the source — nothing silently cropped. */
      function spans(total,n){var base=Math.floor(total/n),rem=total-base*n,out=[],pos=0;for(var i=0;i<n;i++){var s=base+(i<rem?1:0);out.push({pos:pos,size:s});pos+=s;}return out;}
      var colSpans=spans(img.width,cols),rowSpans=spans(img.height,rows);
      var zip=new JSZip(),usedNames={},jobs=[];
      for(var r=0;r<rows;r++)for(var c=0;c<cols;c++){
        (function(r,c){
          var cvT=document.createElement("canvas");cvT.width=colSpans[c].size;cvT.height=rowSpans[r].size;
          cvT.getContext("2d").drawImage(img,colSpans[c].pos,rowSpans[r].pos,cvT.width,cvT.height,0,0,cvT.width,cvT.height);
          var tileName=spBaseName(f.name)+"-tile-r"+(r+1)+"c"+(c+1)+".png";
          if(typeof spDedupeName==="function")tileName=spDedupeName(tileName,usedNames);
          jobs.push(new Promise(function(res){cvT.toBlob(function(b){res({name:tileName,blob:b,w:cvT.width,h:cvT.height});},"image/png");}));
        })(r,c);
      }
      Promise.all(jobs).then(function(tiles){
        var inside=tiles.filter(function(t){return t.blob;});
        if(!inside.length)throw new Error("None of the tiles could be encoded in this browser — try a smaller grid or a JPG/PNG copy of the image.");
        inside.forEach(function(t){zip.file(t.name,t.blob);});
        return zip.generateAsync({type:"blob"}).then(function(zb){return {zb:zb,inside:inside};});
      }).then(function(res){
        var zb=res.zb,zipNameS=spConvName(f,"zip","tiles");
        var colW=colSpans.map(function(s){return s.size;}).join("+");
        var rowH=rowSpans.map(function(s){return s.size;}).join("+");
        var linesS=[esc(f.name)+" · "+img.width+"×"+img.height+" · "+fmtBytes(f.size)+" → "+cols+" × "+rows+" grid, "+res.inside.length+" PNG tiles in "+zipNameS+" ("+fmtBytes(zb.size)+").",
          "Column widths "+colW+" = "+img.width+" px; row heights "+rowH+" = "+img.height+" px — every pixel is in a tile, nothing cropped. Tiles are named "+esc(spBaseName(f.name))+"-tile-r1c1.png … -tile-r"+rows+"c"+cols+".png (row, column)."];
        if(zb.size>f.size*2)linesS.push("The ZIP is much bigger than the original because tiles are lossless PNG — that's expected for a JPG source.");
        var gridLines="";
        colSpans.slice(1).forEach(function(s){gridLines+='<i style="left:'+(s.pos/img.width*100)+'%;top:0;width:2px;height:100%"></i>';});
        rowSpans.slice(1).forEach(function(s){gridLines+='<i style="top:'+(s.pos/img.height*100)+'%;left:0;height:2px;width:100%"></i>';});
        spImgResult({file:f,blob:zb,name:zipNameS,carryBlob:null,
          title:"Split into "+res.inside.length+" tiles — "+zipNameS+" is ready",
          lines:linesS,
          previewHtml:'<p class="mono" style="font-size:.85rem;margin:4px 0">Tile grid over your image:</p><span class="spb4-grid"><img src="'+url+'" alt="Your image with the tile grid drawn over it">'+gridLines+'</span>'});
        msg.textContent="Done — tiles are ready: tap the Download button below.";msg.className="msg ok";
        /* Keep the source URL alive for the preview; revoke on next run
           is handled by the shell clearing the result. */
      }).catch(function(e){msg.textContent=e.message||String(e);msg.className="msg err";done();});
      return;
    }
    msg.textContent="Unknown image mode.";msg.className="msg err";done();
  };
  img.onerror=function(){msg.textContent="“"+f.name+"” could not be read as an image — it may be damaged, or a format this browser can’t open. Try a different copy, ideally JPG or PNG.";msg.className="msg err";URL.revokeObjectURL(url);};
  img.src=url;
}
function dlBlob(blob,name){/* Superseded by the staged-download dlBlob in the Batch 14 section below (it replaces this binding before any tool runs): no programmatic .click() — auto-clicks after async processing are silently blocked by browsers/WebViews, so the file is staged as a visible Download button in the Download bar and saved by one real tap. Kept as a safe fallback with the same behaviour. */
  var url=URL.createObjectURL(blob);var bar=$("dlBar"),links=$("dlLinks");
  if(bar&&links){var a=document.createElement("a");a.className="act dl-link";a.href=url;a.download=name;a.setAttribute("data-dl-name",name);a.textContent="⬇ Download "+name;links.appendChild(a);bar.hidden=false;try{bar.scrollIntoView({block:"nearest"});}catch(e){}}
}
function fileMsg(t,ok){var m=$("fileMsg");m.textContent=t;m.className="msg "+(ok?"ok":"err");}
function fileBusy(on){var b=$("fileRun");if(b){if(on){SP_RUNNING=true;b.setAttribute("data-label",b.textContent);b.disabled=true;b.textContent=tStr("dzWorking");}else{SP_RUNNING=false;var l=b.getAttribute("data-label");if(l)b.textContent=l;}}dzProgress("file",on);if(!on)spSyncCtas();}
$("fileRun").addEventListener("click",function(e){
  if(!activeTool)return;
  noteRecent(activeTool.name);
  var files=$("fileIn").files;
  if(window.__FQ&&__FQ.toolId===activeTool.id&&__FQ.files.length)files=__FQ.files;
  if(!files||!files.length){fileMsg(tStr("chooseFirst"),false);return;}
  clearDlBar();
  if(["batch-image","batch-transform","gif-maker","img-combine","contact-sheet","img-compare","img-viewer","img-dimensions","exif-viewer"].indexOf(activeTool.id)>=0){fileMsg(tStr("dzWorking"),true);var sr1=$("spResult");if(sr1){sr1.innerHTML="";sr1.hidden=true;}}
  if(e&&e.isTrusted)bumpUsage(activeTool.id,"run");
  var mode=activeTool.pdfMode;
  if(activeTool.id==="zip-creator"){runZip(files);return;}
  if(activeTool.id==="zip-extract"){runZipExtract(files[0]);return;}
  if(activeTool.id==="file-type"){runFileType(files[0]);return;}
  if(activeTool.id==="file-compare"){runFileCompare(files);return;}
  if(activeTool.id==="dup-finder"){runDupFinder(files);return;}
  if(activeTool.id==="hex-view"){runHexView(files[0]);return;}
  if(activeTool.id==="file-hash"){runFileHash(files[0]);return;}
  if(activeTool.id==="sprite-sheet"){runSpriteSheet(files);return;}
  if(activeTool.id==="app-icon-gen"){runAppIcons(files[0]);return;}
  if(activeTool.id==="file-splitter"){runFileSplit(files[0]);return;}
  if(activeTool.id==="file-joiner"){runFileJoin(files);return;}
  if(activeTool.id==="file-base64"){runFileBase64(files[0]);return;}
  if(activeTool.id==="img-combine"){runImgCombine(files);return;}
  if(activeTool.id==="contact-sheet"){runContactSheet(files);return;}
  if(activeTool.id==="img-dimensions"){runImgDimensions(files[0]);return;}
  if(activeTool.id==="img-compare"){runImgCompare(files);return;}
  if(activeTool.id==="gif-maker"){runGifMaker(files);return;}
  if(activeTool.id==="folder-analyzer"){runFolderAnalyzer(files);return;}
  if(activeTool.id==="font-preview"){runFontPreview(files[0]);return;}
  if(activeTool.id==="batch-transform"){runBatchTransform(files);return;}
  if(activeTool.id==="batch-rename-zip"){runBatchRenameZip(files);return;}
  if(activeTool.id==="pptx-pdf"){runPptxPdf(files[0]);return;}
  if(activeTool.id==="img-viewer"){runImgViewer(files[0]);return;}
  if(activeTool.special==="file"){runFileInfo(files[0]);return;}
  if(activeTool.special==="ocr"){runOcr(files[0]);return;}
  if(activeTool.id==="docx-pdf"){runDocxPdf(files[0]);return;}
  if(activeTool.id==="xlsx-pdf"){runXlsxPdf(files[0]);return;}
  if(activeTool.special==="docx"){runDocx(files[0]);return;}
  if(activeTool.special==="xlsx"){runXlsx(files[0]);return;}
  if(activeTool.special==="pptx"){runPptx(files[0]);return;}
  if(activeTool.special==="pdfsig"){runPdfSig(files[0]);return;}
  if(activeTool.special==="video"){runVideoFrame(files[0]);return;}
  if(activeTool.special==="aiimg"){runAiImageTool(files[0]);return;}
  if(activeTool.special==="aiaudio"){runAiAudioTool(files[0]);return;}
  if(activeTool.special==="aipdf"){runAiPdfChat(files[0]);return;}
  if(activeTool.special==="qpdf"){runQpdfTool(activeTool.qpdfMode,files[0],files);return;}
  if(activeTool.special==="filecrypt"){runFileCrypt(files[0]);return;}
  if(activeTool.special==="audiotool"){runAudioTool(activeTool.audioMode,files);return;}
  if(activeTool.special==="videotool"){runVideoTool(activeTool.videoMode,files);return;}
  if(activeTool.special==="batchimg"){runBatchImage(files);return;}
  if(activeTool.special==="spectro"){runSpectrogram(files[0]);return;}
  if(activeTool.special==="aicolor"){runAiColorize(files[0]);return;}
  if(activeTool.special==="exif"){runExifViewer(files[0]);return;}
  if(typeof PDFLib==="undefined"&&mode!=="text"&&mode!=="jpg"&&mode!=="word"){fileMsg("The PDF library didn't load — check your connection and reload the page.",false);return;}
  fileMsg(tStr("dzWorking"),true);
  fileBusy(true);
  runPdfTool(mode,files).then(function(){fileBusy(false);if(mode!=="text"&&mode!=="jpg"&&mode!=="png"&&mode!=="webp"&&mode!=="info"&&mode!=="inspect"&&mode!=="word"&&mode!=="extractimg"&&mode!=="wordcount"&&mode!=="html"&&mode!=="markdown"&&mode!=="json"&&mode!=="attachments"&&mode!=="compare"&&mode!=="viewer"&&mode!=="formfill"&&mode!=="removemeta"&&mode!=="metadata"&&mode!=="repair"&&mode!=="merge"&&mode!=="split"&&mode!=="compress"&&mode!=="rotate"&&mode!=="delete"&&mode!=="reorder"&&mode!=="watermark"&&mode!=="pagenum"&&mode!=="crop"&&mode!=="resize"&&mode!=="unlock"&&mode!=="redact"&&mode!=="secureredact"&&mode!=="sanitize"&&mode!=="privacyscan"&&mode!=="redactcheck"&&mode!=="removerestrictions"&&mode!=="bookmarks"&&mode!=="pagesizes"&&mode!=="sizeanalyze"&&mode!=="colorspace"&&mode!=="fontinspect"&&mode!=="screenshot"&&mode!=="sign"&&mode!=="annotator"&&mode!=="addimage"&&mode!=="stamp"&&mode!=="editor"&&mode!=="headerfooter"&&mode!=="bates"&&mode!=="flipmirror"&&mode!=="insertpages"&&mode!=="interleave"&&mode!=="altmerge"&&mode!=="blankpages"&&mode!=="tocpage"&&mode!=="splittext"&&mode!=="toxml"&&mode!=="tozip"&&mode!=="extractpages"&&mode!=="splitsize"&&mode!=="splitbookmark"&&!(window.PDFX&&window.PDFX.noDone&&window.PDFX.noDone[mode]))fileMsg("Done — your file is ready: tap the Download button below to save it.",true);}).catch(function(e){fileBusy(false);fileMsg(e.message||String(e),false);});
});
window.__FQ=null;
function fqSyncInput(){
  var fi=$("fileIn");if(!fi)return;
  var dt=new DataTransfer();
  if(window.__FQ)__FQ.files.forEach(function(f){dt.items.add(f);});
  try{fi.files=dt.files;}catch(e){}
  SP_LAST_FILES.file=window.__FQ?__FQ.files.slice():[];
  if(typeof dzRenderChips==="function")dzRenderChips("file");
  if(typeof clearDlBar==="function")clearDlBar();
  var n=window.__FQ?__FQ.files.length:0;
  dzSetStatus("file",n?spReadyText("file",n):"",n?"ok":"");
  spSyncCtas();
}
/* ===== Batch B1 PDF core depth: pure helpers (unit-tested in
   tests/pdf-b1.test.mjs by slicing between the SPB1-PURE markers) ===== */
/*SPB1-PURE-START*/
var SPB1={
 paperName:function(w,h){
   var papers=[[595.28,841.89,"A4"],[612,792,"US Letter"],[841.89,1190.55,"A3"],[419.53,595.28,"A5"],[612,1008,"US Legal"],[297.64,419.53,"A6"]];
   for(var i=0;i<papers.length;i++){
     var p=papers[i];
     if(Math.abs(p[0]-w)<4&&Math.abs(p[1]-h)<4)return p[2];
     if(Math.abs(p[1]-w)<4&&Math.abs(p[0]-h)<4)return p[2]+" landscape";
   }
   return "";
 },
 pageSizeText:function(w,h){
   var mm=function(v){return Math.round(v*25.4/72);};
   var name=SPB1.paperName(w,h);
   return mm(w)+" × "+mm(h)+" mm"+(name?" ("+name+")":"")+" · "+Math.round(w)+" × "+Math.round(h)+" pt";
 },
 parsePagesOrdered:function(spec,total){
   var pages=[],seen={},parts=String(spec||"").split(",");
   for(var i=0;i<parts.length;i++){
     var part=parts[i].trim();if(!part)continue;
     var m=part.match(/^(\d+)\s*-\s*(\d+)$/),single=part.match(/^(\d+)$/);
     if(m){
       var a=parseInt(m[1],10),b=parseInt(m[2],10);
       if(a>b)return {error:"\u201c"+part+"\u201d runs backwards \u2014 write the smaller page first, like "+b+"-"+a+"."};
       for(var k=a;k<=b;k++){
         if(k<1||k>total)return {error:"Page "+k+" isn't in this PDF \u2014 it has "+total+(total===1?" page":" pages")+"."};
         if(!seen[k]){seen[k]=1;pages.push(k);}
       }
     }else if(single){
       var n=parseInt(single[1],10);
       if(n<1||n>total)return {error:"Page "+n+" isn't in this PDF \u2014 it has "+total+(total===1?" page":" pages")+"."};
       if(!seen[n]){seen[n]=1;pages.push(n);}
     }else return {error:"\u201c"+part+"\u201d isn't a page number \u2014 use numbers and ranges like 2, 4-5."};
   }
   return {pages:pages};
 },
 parseTerms:function(raw){
   return String(raw||"").split(/[\n,;]+/).map(function(s){return s.trim();}).filter(Boolean);
 },
 /* pageTexts: array of strings (page 1 first). Returns {hits:[1-based
    pages], byPage:{page:[terms]}} or {error}. */
 matchPages:function(pageTexts,terms,opts){
   opts=opts||{};
   var pats=[];
   for(var i=0;i<terms.length;i++){
     try{
       pats.push({term:terms[i],re:opts.regex?new RegExp(terms[i],opts.caseSensitive?"":"i"):null,
         needle:opts.caseSensitive?terms[i]:terms[i].toLowerCase()});
     }catch(e){return {error:"“"+terms[i]+"” is not a valid regular expression: "+e.message};}
   }
   var hits=[],byPage={};
   pageTexts.forEach(function(text,idx){
     var hay=opts.caseSensitive?text:text.toLowerCase(),found=[];
     pats.forEach(function(p){
       if(p.re?p.re.test(text):hay.indexOf(p.needle)>=0)found.push(p.term);
     });
     if(found.length){hits.push(idx+1);byPage[idx+1]=found;}
   });
   return {hits:hits,byPage:byPage};
 },
 /* Split at each match: a new part starts on every matching page.
    pre: "keep" (pages before first match = own part), "attach" (join
    first part), "drop". Returns [{pages:[1-based],start}] */
 textSections:function(hits,total,pre){
   if(!hits.length)return [];
   var parts=[];
   hits.forEach(function(h,i){
     var end=(i+1<hits.length?hits[i+1]:total+1)-1,pages=[];
     for(var p=h;p<=end;p++)pages.push(p);
     parts.push({pages:pages,start:h});
   });
   if(hits[0]>1){
     var prePages=[];for(var q=1;q<hits[0];q++)prePages.push(q);
     if(pre==="keep")parts.unshift({pages:prePages,start:1,pre:true});
     else if(pre==="attach")parts[0].pages=prePages.concat(parts[0].pages);
   }
   return parts;
 },
 /* Flatten a resolved outline tree [{title,page,children}] keeping
    entries at level <= maxLevel (1 = top level only). */
 flattenOutline:function(items,maxLevel){
   var out=[];
   (function walk(list,level){
     (list||[]).forEach(function(it){
       if(level<=maxLevel&&it.page>=0)out.push({title:it.title,page:it.page,level:level});
       if(it.children&&it.children.length)walk(it.children,level+1);
     });
   })(items,1);
   return out;
 },
 /* marks: [{title,page(0-based)}] -> parts [{title,pages:[1-based]}].
    Same-page marks collapse to the first; pre handling as above. */
 bookmarkParts:function(marks,total,pre){
   var sorted=marks.slice().sort(function(a,b){return a.page-b.page;}),uniq=[];
   sorted.forEach(function(m){
     if(m.page<0||m.page>=total)return;
     if(uniq.length&&uniq[uniq.length-1].page===m.page)return;
     uniq.push(m);
   });
   if(!uniq.length)return [];
   var parts=uniq.map(function(m,i){
     var end=(i+1<uniq.length?uniq[i+1].page:total)-1,pages=[];
     for(var p=m.page;p<=end;p++)pages.push(p+1);
     return {title:m.title,pages:pages};
   });
   if(uniq[0].page>0){
     var prePages=[];for(var q=1;q<=uniq[0].page;q++)prePages.push(q);
     if(pre==="attach")parts[0].pages=prePages.concat(parts[0].pages);
     else if(pre!=="drop")parts.unshift({title:"Before first bookmark",pages:prePages});
   }
   return parts;
 },
 sizeTargetBytes:function(value,unit,preset){
   if(preset&&preset!=="custom"){
     var p=parseFloat(preset);
     if(p>0)return Math.floor(p);
   }
   var v=parseFloat(value);
   if(!(v>0))return 0;
   return Math.floor(v*(unit==="KB"?1024:1024*1024));
 },
 sizeLabel:function(bytes){
   if(bytes>=1024*1024){var mb=bytes/(1024*1024);return (Math.round(mb*100)/100)+" MB";}
   return Math.round(bytes/1024)+" KB";
 },
 /* Re-encode ladder for target-size compression, best quality first.
    Attempts below the ratio hint are tried first so a file that must
    shrink a lot does not waste time on near-lossless renders. */
 compressLadder:function(){
   return [[220,0.85],[200,0.8],[180,0.75],[150,0.72],[130,0.65],[110,0.6],
           [100,0.55],[85,0.5],[72,0.45],[60,0.4],[50,0.35],[40,0.3]];
 },
 /* JFIF density patch: set APP0 units=1 (dpi) and X/Y density. If the
    JPEG has no JFIF APP0 segment, insert one after SOI. */
 jpegSetDpi:function(bytes,dpi){
   var b=new Uint8Array(bytes),d=Math.max(1,Math.min(65535,Math.round(dpi)));
   if(b.length<4||b[0]!==0xFF||b[1]!==0xD8)return b;
   if(b[2]===0xFF&&b[3]===0xE0&&b.length>=20&&b[6]===0x4A&&b[7]===0x46){
     var out=new Uint8Array(b);out[13]=1;
     out[14]=(d>>8)&255;out[15]=d&255;out[16]=(d>>8)&255;out[17]=d&255;
     return out;
   }
   var seg=new Uint8Array([0xFF,0xE0,0,16,0x4A,0x46,0x49,0x46,0,1,1,1,(d>>8)&255,d&255,(d>>8)&255,d&255,0,0]);
   var res=new Uint8Array(b.length+seg.length);
   res.set(b.subarray(0,2),0);res.set(seg,2);res.set(b.subarray(2),2+seg.length);
   return res;
 },
 crc32:function(bytes){
   var table=SPB1._crcTable;
   if(!table){table=[];for(var n=0;n<256;n++){var c=n;for(var k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;table[n]=c>>>0;}SPB1._crcTable=table;}
   var crc=0xFFFFFFFF;
   for(var i=0;i<bytes.length;i++)crc=table[(crc^bytes[i])&255]^(crc>>>8);
   return (crc^0xFFFFFFFF)>>>0;
 },
 /* Insert/replace a PNG pHYs chunk (pixels per metre) after IHDR. */
 pngSetDpi:function(bytes,dpi){
   var b=new Uint8Array(bytes);
   if(b.length<33||b[0]!==0x89||b[1]!==0x50)return b;
   var ppm=Math.round(dpi/0.0254);
   var chunk=new Uint8Array(21);
   var dv=new DataView(chunk.buffer);
   dv.setUint32(0,9);chunk.set([0x70,0x48,0x59,0x73],4); /* pHYs */
   dv.setUint32(8,ppm);dv.setUint32(12,ppm);chunk[16]=1;
   dv.setUint32(17,SPB1.crc32(chunk.subarray(4,17)));
   /* Drop an existing pHYs chunk if present. */
   var parts=[b.subarray(0,33)],off=33;
   while(off+8<=b.length){
     var len=new DataView(b.buffer,b.byteOffset+off,4).getUint32(0);
     var type=String.fromCharCode(b[off+4],b[off+5],b[off+6],b[off+7]);
     if(type!=="pHYs")parts.push(b.subarray(off,off+12+len));
     off+=12+len;
     if(type==="IEND")break;
   }
   var total=21;parts.forEach(function(p){total+=p.length;});
   var res=new Uint8Array(total),at=0;
   res.set(parts[0],0);at=parts[0].length;res.set(chunk,at);at+=21;
   for(var i=1;i<parts.length;i++){res.set(parts[i],at);at+=parts[i].length;}
   return res;
 },
 /* Minimal uncompressed RGB TIFF (little-endian, one strip) with
    X/YResolution tags so readers report the intended DPI. */
 tiffBytes:function(rgba,w,h,dpi){
   var px=w*h*3,header=8,ifdEntries=12,ifdSize=2+ifdEntries*12+4;
   var bitsOff=header+ifdSize,resOff=bitsOff+6,stripOff=resOff+16;
   var buf=new ArrayBuffer(stripOff+px),u8=new Uint8Array(buf),dv=new DataView(buf);
   u8[0]=0x49;u8[1]=0x49;dv.setUint16(2,42,true);dv.setUint32(4,header,true);
   dv.setUint16(header,ifdEntries,true);
   var e=header+2;
   function ent(tag,type,count,val){dv.setUint16(e,tag,true);dv.setUint16(e+2,type,true);dv.setUint32(e+4,count,true);dv.setUint32(e+8,val,true);e+=12;}
   ent(256,4,1,w);            /* ImageWidth */
   ent(257,4,1,h);            /* ImageLength */
   ent(258,3,3,bitsOff);      /* BitsPerSample */
   ent(259,3,1,1);            /* Compression: none */
   ent(262,3,1,2);            /* Photometric: RGB */
   ent(273,4,1,stripOff);     /* StripOffsets */
   ent(277,3,1,3);            /* SamplesPerPixel */
   ent(278,4,1,h);            /* RowsPerStrip */
   ent(279,4,1,px);           /* StripByteCounts */
   ent(282,5,1,resOff);       /* XResolution */
   ent(283,5,1,resOff+8);     /* YResolution */
   ent(296,3,1,2);            /* ResolutionUnit: inch */
   dv.setUint32(e,0,true);
   dv.setUint16(bitsOff,8,true);dv.setUint16(bitsOff+2,8,true);dv.setUint16(bitsOff+4,8,true);
   var d=Math.max(1,Math.round(dpi));
   dv.setUint32(resOff,d,true);dv.setUint32(resOff+4,1,true);
   dv.setUint32(resOff+8,d,true);dv.setUint32(resOff+12,1,true);
   for(var i=0,j=stripOff;i<w*h;i++,j+=3){u8[j]=rgba[i*4];u8[j+1]=rgba[i*4+1];u8[j+2]=rgba[i*4+2];}
   return u8;
 }
};
/*SPB1-PURE-END*/
/* ===== Batch B2 studio finishing: pure helpers (tested by
   tests/pdf-b2.test.mjs by slicing between the SPB2-PURE markers) ===== */
/*SPB2-PURE-START*/
var SPB2={
 initials:function(name){
   var parts=String(name||"").trim().split(/\s+/).filter(Boolean);
   if(!parts.length)return "";
   return parts.map(function(p){return p.replace(/^[^A-Za-z]+/,"").charAt(0).toUpperCase();}).filter(Boolean).join(".")+".";
 },
 /* Annotation bounding box in page fractions. Text/image/sticky/note
    carry an estimated height so hit-testing and resize work uniformly. */
 annBox:function(a){
   if(!a)return null;
   if(a.type==="draw"&&a.pts&&a.pts.length){
     var xs=a.pts.map(function(p){return p[0];}),ys=a.pts.map(function(p){return p[1];});
     return {x:Math.min.apply(null,xs),y:Math.min.apply(null,ys),x2:Math.max.apply(null,xs),y2:Math.max.apply(null,ys)};
   }
   if(a.type==="text"||a.type==="note"){
     var w=Math.max(0.04,(a.text||"").length*(a.size||0.03)*0.55),h=(a.size||0.03)*1.25;
     if(a.type==="note"){w=Math.max(w,0.16);h=Math.max(h,0.055);}
     return {x:a.x,y:a.y,x2:a.x+w,y2:a.y+h};
   }
   if(a.type==="image"){
     var iw=a.iw||0.28,ih=a.ih||iw*0.42;
     return {x:a.x,y:a.y,x2:a.x+iw,y2:a.y+ih};
   }
   return {x:Math.min(a.x,a.x2),y:Math.min(a.y,a.y2),x2:Math.max(a.x,a.x2),y2:Math.max(a.y,a.y2)};
 },
 /* Topmost annotation whose box contains the point (pad in fractions). */
 hitAnn:function(list,px,py,pad){
   pad=pad||0.008;
   for(var i=(list||[]).length-1;i>=0;i--){
     var b=SPB2.annBox(list[i]);
     if(b&&px>=b.x-pad&&px<=b.x2+pad&&py>=b.y-pad&&py<=b.y2+pad)return i;
   }
   return -1;
 },
 /* Move an annotation by fractions, clamped so its box stays on-page. */
 moveAnn:function(a,dx,dy){
   var b=SPB2.annBox(a);if(!b)return a;
   dx=Math.max(-b.x,Math.min(1-b.x2,dx));dy=Math.max(-b.y,Math.min(1-b.y2,dy));
   if(a.pts)a.pts=a.pts.map(function(p){return [p[0]+dx,p[1]+dy];});
   if(a.x!==undefined){a.x+=dx;a.y+=dy;}
   if(a.x2!==undefined){a.x2+=dx;a.y2+=dy;}
   return a;
 },
 /* Resize from the bottom-right handle to a new corner (fractions).
    Shapes scale their box; text/note scale font size; image scales
    width keeping aspect via stored ih; draw scales its points. */
 resizeAnn:function(a,nx,ny){
   var b=SPB2.annBox(a);if(!b)return a;
   nx=Math.max(b.x+0.015,Math.min(1,nx));ny=Math.max(b.y+0.012,Math.min(1,ny));
   var sx=(nx-b.x)/Math.max(0.001,b.x2-b.x),sy=(ny-b.y)/Math.max(0.001,b.y2-b.y);
   if(a.type==="draw"&&a.pts){
     a.pts=a.pts.map(function(p){return [b.x+(p[0]-b.x)*sx,b.y+(p[1]-b.y)*sy];});
   }else if(a.type==="text"||a.type==="note"){
     a.size=Math.max(0.008,Math.min(0.14,(a.size||0.03)*sy));
   }else if(a.type==="image"){
     a.iw=Math.max(0.03,Math.min(1-b.x,nx-b.x));a.ih=a.iw*((b.y2-b.y)/Math.max(0.001,b.x2-b.x));
   }else{
     a.x=b.x;a.y=b.y;a.x2=nx;a.y2=ny;
   }
   return a;
 },
 /* Undo/redo stacks per page: pushHistory records a snapshot of the
    page annotation list BEFORE a mutation; undo/redo swap snapshots. */
 snapshot:function(list){
   return JSON.parse(JSON.stringify((list||[]).map(function(a){
     var c=Object.assign({},a);delete c.img;return c;
   })));
 },
 /* Multi-term redaction terms: comma / semicolon / newline separated,
    trimmed, de-duplicated case-insensitively, order kept. */
 parseRedactTerms:function(raw){
   var seen={},out=[];
   String(raw||"").split(/[,\n;]+/).forEach(function(t){
     t=t.trim();var k=t.toLowerCase();
     if(t&&!seen[k]){seen[k]=1;out.push(t);}
   });
   return out;
 },
 /* Which terms hit a text run (case-insensitive substring). */
 termHits:function(str,terms){
   var low=String(str||"").toLowerCase();
   return (terms||[]).filter(function(t){return low.indexOf(t.toLowerCase())>=0;});
 },
 /* Term occurrences across a page's text items, line by line. A term
    split across items (SEC + RET, kerning/ligature splits) is found by
    searching the joined line, and each hit carries proportional
    segment boxes for the overlapped part of each item only, so a term
    inside a long line no longer blacks out the whole line. Items:
    {str,transform,width,height} as PDF.js gives them. Returns
    [{term,segments:[{x,y,w,h}]}] in PDF points (y = baseline). */
 redactLineHits:function(items,terms){
   var clean=(terms||[]).map(function(t){return String(t||"").trim();}).filter(Boolean);
   if(!clean.length)return [];
   var lines=[];
   (items||[]).forEach(function(it){
     if(!it||!it.str||!it.transform)return;
     var y=it.transform[5],line=null;
     for(var i=0;i<lines.length;i++)if(Math.abs(lines[i].y-y)<=2){line=lines[i];break;}
     if(!line){line={y:y,items:[]};lines.push(line);}
     line.items.push(it);
   });
   var hits=[],seen={};
   lines.forEach(function(line){
     line.items.sort(function(a,b){return a.transform[4]-b.transform[4];});
     [""," "].forEach(function(joiner){
       var text="",segs=[];
       line.items.forEach(function(it,idx){
         if(idx&&joiner){segs.push(null);text+=joiner;}
         segs.push({start:text.length,end:text.length+it.str.length,item:it});
         text+=it.str;
       });
       var low=text.toLowerCase();
       clean.forEach(function(term){
         var needle=term.toLowerCase(),at=0;
         while(true){
           var pos=low.indexOf(needle,at);if(pos<0)break;
           at=pos+Math.max(1,needle.length);
           var end=pos+needle.length,segments=[],key=term.toLowerCase()+"|";
           segs.forEach(function(sg){
             if(!sg||sg.end<=pos||sg.start>=end)return;
             var it=sg.item,len=Math.max(1,it.str.length),tr=it.transform;
             var a=Math.max(pos,sg.start)-sg.start,b=Math.min(end,sg.end)-sg.start;
             var wItem=(it.width||0)*Math.abs(tr[0]);if(!wItem)wItem=len*5;
             var hItem=(it.height||0)*Math.abs(tr[3]);if(!hItem)hItem=Math.abs(tr[3])*1.2||10;
             var seg={x:tr[4]+(a/len)*wItem,y:tr[5],w:Math.max(1,((b-a)/len)*wItem),h:hItem};
             segments.push(seg);key+=seg.x.toFixed(1)+","+seg.y.toFixed(1)+","+seg.w.toFixed(1)+";";
           });
           if(segments.length&&!seen[key]){seen[key]=1;hits.push({term:term,segments:segments});}
         }
       });
     });
   });
   return hits;
 },
 /* Invert scope: all / odd / even / typed range via a page parser. */
 invertPages:function(scope,rangeText,total,parsePages){
   if(scope==="odd"||scope==="even"){
     var out=[];for(var i=1;i<=total;i++)if((i%2===1)===(scope==="odd"))out.push(i);
     return {pages:out};
   }
   if(scope==="range"){
     if(!String(rangeText||"").trim())return {error:"Type the pages to invert, like 2,4-5, or choose All pages."};
     var p=parsePages(rangeText,total);
     if(p.error)return {error:p.error};
     return {pages:p.pages};
   }
   var all=[];for(var j=1;j<=total;j++)all.push(j);
   return {pages:all};
 },
 /* Sign scope pages: single typed page, every page, or typed list. */
 signPages:function(scope,pageText,total,parsePages){
   if(scope==="all"){var a=[];for(var i=1;i<=total;i++)a.push(i);return {pages:a};}
   if(scope==="list"){
     if(!String(pageText||"").trim())return {error:"Type the pages to sign, like 1,3-4, or choose Last page."};
     var p=parsePages(pageText,total);
     if(p.error)return {error:p.error};
     return {pages:p.pages};
   }
   var t=String(pageText||"").trim();
   if(!t)return {pages:[total]};
   var n=parseInt(t,10);
   if(!(n>=1&&n<=total))return {error:"Page "+t+" isn't in this PDF - it has "+total+" page(s) (leave the page box blank for the last page)."};
   return {pages:[n]};
 },
 /* Saved-signature storage shape: only typed text/style or a drawn
    PNG data URL the user explicitly chose to remember. */
 savedSigValid:function(v){
   if(!v||typeof v!=="object")return false;
   if(v.kind==="typed")return typeof v.text==="string"&&v.text.trim().length>0;
   if(v.kind==="drawn")return typeof v.dataUrl==="string"&&v.dataUrl.indexOf("data:image/png")===0;
   return false;
 },
 /* Form field navigation: next/prev index wrapping, -1 when empty. */
 fieldNav:function(current,count,dir){
   if(!count)return -1;
   if(current<0||current>=count)return dir<0?count-1:0;
   return (current+dir+count)%count;
 },
 /* Redaction box colour: named choices only, black default. A light
    colour still removes the text (page is rasterised); it only
    changes what the box looks like. */
 redactColour:function(name){
   var map={black:"#000000",white:"#ffffff",grey:"#6b6b6b",red:"#c22e4d",blue:"#1d2a6b"};
   return map[name]||"#000000";
 },
 /* Merge page-size unify: named sizes in PDF points (portrait). */
 pageSizePt:function(name,customW,customH,unit){
   var map={a4:[595.28,841.89],a5:[419.53,595.28],a3:[841.89,1190.55],
     letter:[612,792],legal:[612,1008],tabloid:[792,1224],executive:[522,756]};
   if(name==="custom"){
     var f={mm:72/25.4,cm:72/2.54,in:72,pt:1}[unit]||1;
     var w=parseFloat(customW)*f,h=parseFloat(customH)*f;
     if(!(w>=72&&w<=4320&&h>=72&&h<=4320))return null;
     return [w,h];
   }
   return map[name]?map[name].slice():null;
 },
 /* Place src rect into dst page: fit (whole page visible), fill
    (cover, edges cropped), stretch (exact, may distort). Margin in pt. */
 fitRect:function(srcW,srcH,dstW,dstH,mode,margin){
   margin=Math.max(0,Math.min(margin||0,Math.min(dstW,dstH)/2-6));
   var aw=dstW-2*margin,ah=dstH-2*margin;
   if(mode==="stretch")return {x:margin,y:margin,w:aw,h:ah};
   var sc=mode==="fill"?Math.max(aw/srcW,ah/srcH):Math.min(aw/srcW,ah/srcH);
   var w=srcW*sc,h=srcH*sc;
   return {x:(dstW-w)/2,y:(dstH-h)/2,w:w,h:h};
 },
 /* Invert modes: full flip; dark = soft dark invert (white->near
    black, black->soft white, gentler contrast); sepia/grayscale =
    warm/neutral reading tones of the original (not inverted). */
 invertPixel:function(r,g,b,mode){
   if(mode==="dark")return [Math.round(18+(255-r)*0.88),Math.round(18+(255-g)*0.88),Math.round(22+(255-b)*0.88)];
   if(mode==="grayscale"){var y=Math.round(0.299*r+0.587*g+0.114*b);return [y,y,y];}
   if(mode==="sepia"){
     return [Math.min(255,Math.round(r*0.393+g*0.769+b*0.189)),
             Math.min(255,Math.round(r*0.349+g*0.686+b*0.168)),
             Math.min(255,Math.round(r*0.272+g*0.534+b*0.131))];
   }
   return [255-r,255-g,255-b];
 },
 /* Visual redact phrases: one per line (commas stay inside phrases). */
 parsePhrases:function(raw){
   var seen={},out=[];
   String(raw||"").split(/\n+/).forEach(function(t){
     t=t.trim();if(t&&!seen[t.toLowerCase()]){seen[t.toLowerCase()]=1;out.push(t);}
   });
   return out;
 },
 /* Editable split part name: keep it a safe .pdf filename. */
 splitPartName:function(raw,fallback){
   var n=String(raw||"").trim().replace(/[\\/:*?"<>|\u0000-\u001f]/g,"-").replace(/\s+/g," ");
   if(!n)return fallback;
   if(!/\.pdf$/i.test(n))n+=".pdf";
   return n.slice(0,120);
 },
 /* Two-halves cut point from a percentage of the page count. */
 halfCut:function(total,pct){
   var p=parseFloat(pct);if(!(p>0))p=50;
   p=Math.max(1,Math.min(99,p));
   return Math.max(1,Math.min(total-1,Math.round(total*p/100)));
 },
 /* Merge per-side crop. Sides are percentages of the page as it will
    be seen AFTER the file's Rotate setting (the editor preview is
    turned the same way), so Left always means the viewer's left.
    allPages on = every page taken from the file; off = page 1 of the
    file only (source index 0), even if a range takes other pages. */
 mergeCropNormalize:function(crop){
   function side(v){v=parseFloat(v);if(!(v>0))return 0;return Math.min(90,Math.round(v*10)/10);}
   var c={left:side(crop&&crop.left),right:side(crop&&crop.right),
     top:side(crop&&crop.top),bottom:side(crop&&crop.bottom),
     allPages:!(crop&&crop.allPages===false)};
   /* Keep at least 5% of each dimension: an over-large opposing pair
      is scaled down proportionally rather than inverting the box. */
   [["left","right"],["top","bottom"]].forEach(function(pair){
     var sum=c[pair[0]]+c[pair[1]];
     if(sum>95){c[pair[0]]=Math.round(c[pair[0]]*95/sum*10)/10;
       c[pair[1]]=Math.round(c[pair[1]]*95/sum*10)/10;}
   });
   return c;
 },
 /* The crop stored on a queued file: per-side editor value wins; the
    older uniform inset (0-40%, all sides, all pages) still counts. */
 mergeCropForFile:function(f){
   if(f&&f.__spCropSides)return SPB2.mergeCropNormalize(f.__spCropSides);
   var u=Math.max(0,Math.min(40,parseFloat(f&&f.__spCrop)||0));
   if(u>0)return SPB2.mergeCropNormalize({left:u,right:u,top:u,bottom:u,allPages:true});
   return SPB2.mergeCropNormalize(null);
 },
 mergeCropActive:function(crop){
   var c=SPB2.mergeCropNormalize(crop);
   return c.left>0||c.right>0||c.top>0||c.bottom>0;
 },
 mergeCropApplies:function(crop,sourceIndex){
   var c=SPB2.mergeCropNormalize(crop);
   return SPB2.mergeCropActive(c)&&(c.allPages||sourceIndex===0);
 },
 /* Viewer sides -> unrotated page-coordinate sides for a page whose
    total rotation (its own /Rotate plus the file Rotate setting) is
    totalRot degrees clockwise. Percentages transfer unchanged: the
    side's denominator dimension swaps with the page. */
 mergeCropToPageSides:function(crop,totalRot){
   var c=SPB2.mergeCropNormalize(crop);
   var r=((Math.round((totalRot||0)/90)*90)%360+360)%360;
   if(r===90)return {left:c.top,right:c.bottom,top:c.right,bottom:c.left,allPages:c.allPages};
   if(r===180)return {left:c.right,right:c.left,top:c.bottom,bottom:c.top,allPages:c.allPages};
   if(r===270)return {left:c.bottom,right:c.top,top:c.left,bottom:c.right,allPages:c.allPages};
   return c;
 },
 /* Visible page area: MediaBox intersect CropBox. */
 mergeCropBase:function(page){
   var m=page.getMediaBox(),cb=page.getCropBox();
   var x=Math.max(m.x,cb.x),y=Math.max(m.y,cb.y);
   var x2=Math.min(m.x+m.width,cb.x+cb.width),y2=Math.min(m.y+m.height,cb.y+cb.height);
   if(!(x2>x&&y2>y))return {x:m.x,y:m.y,width:m.width,height:m.height};
   return {x:x,y:y,width:x2-x,height:y2-y};
 },
 /* Cropped rect inside base (PDF points, y from the bottom). ix/iy
    are the left/bottom insets from the base origin. */
 mergeCropRect:function(base,pageSides){
   if(!base||!(base.width>0)||!(base.height>0))return null;
   var c=SPB2.mergeCropNormalize(pageSides);
   var ix=base.width*c.left/100,ir=base.width*c.right/100;
   var iy=base.height*c.bottom/100,it=base.height*c.top/100;
   return {x:base.x+ix,y:base.y+iy,width:base.width-ix-ir,
     height:base.height-iy-it,ix:ix,iy:iy};
 },
 /* Apply the crop to a copied page (duck-typed pdf-lib page): both
    CropBox and MediaBox become the cropped rect, so no viewer shows
    the trimmed area. Returns the rect, or null when this page is not
    cropped (no crop set, or page-1-only and this is not page 1). */
 mergeCropApply:function(page,crop,fileRot,sourceIndex){
   if(!SPB2.mergeCropApplies(crop,sourceIndex))return null;
   var total=((page.getRotation().angle+(fileRot||0))%360+360)%360;
   var rect=SPB2.mergeCropRect(SPB2.mergeCropBase(page),
     SPB2.mergeCropToPageSides(crop,total));
   if(!rect)return null;
   page.setCropBox(rect.x,rect.y,rect.width,rect.height);
   if(page.setMediaBox)page.setMediaBox(rect.x,rect.y,rect.width,rect.height);
   return rect;
 },
 /* Drag-box fractions (x/y from the top-left) <-> crop sides. */
 mergeCropFractions:function(crop){
   var c=SPB2.mergeCropNormalize(crop);
   return {x:c.left/100,y:c.top/100,
     w:1-(c.left+c.right)/100,h:1-(c.top+c.bottom)/100};
 },
 mergeCropFromFractions:function(fr,allPages){
   return SPB2.mergeCropNormalize({left:fr.x*100,right:(1-fr.x-fr.w)*100,
     top:fr.y*100,bottom:(1-fr.y-fr.h)*100,allPages:allPages});
 },
 /* One drag step: handle is move/nw/n/ne/e/se/s/sw/w, dx/dy are
    percentage points (dy positive downward, as on screen). The box
    never leaves the page and always keeps 5% of each dimension. */
 mergeCropDrag:function(crop,handle,dx,dy){
   var c=SPB2.mergeCropNormalize(crop);
   var l=c.left,r=c.right,t=c.top,b=c.bottom,minKeep=5;
   dx=parseFloat(dx)||0;dy=parseFloat(dy)||0;
   if(handle==="move"){
     dx=Math.max(-l,Math.min(r,dx));dy=Math.max(-t,Math.min(b,dy));
     l+=dx;r-=dx;t+=dy;b-=dy;
   }else{
     if(handle.indexOf("w")>=0)l=Math.max(0,Math.min(100-r-minKeep,l+dx));
     if(handle.indexOf("e")>=0)r=Math.max(0,Math.min(100-l-minKeep,r-dx));
     if(handle.indexOf("n")>=0)t=Math.max(0,Math.min(100-b-minKeep,t+dy));
     if(handle.indexOf("s")>=0)b=Math.max(0,Math.min(100-t-minKeep,b-dy));
   }
   return SPB2.mergeCropNormalize({left:l,right:r,top:t,bottom:b,allPages:c.allPages});
 },
 mergeCropSummary:function(crop){
   var c=SPB2.mergeCropNormalize(crop);
   if(!SPB2.mergeCropActive(c))return "No crop";
   function v(n){return String(Math.round(n*10)/10);}
   return "Crop L"+v(c.left)+"% · R"+v(c.right)+"% · T"+v(c.top)+"% · B"+v(c.bottom)+"% · "+
     (c.allPages?"all pages":"page 1 only");
 },
 /* Page-size unify placement with the crop applied FIRST: fit/fill/
    stretch see the cropped dimensions (ew x eh in page coordinates,
    dispW x dispH as displayed after total rotation), and the content
    is shifted so the cropped region lands in the fit rect. */
 mergeUnifyPlacement:function(o){
   var total=(((o.pageRot||0)+(o.fileRot||0))%360+360)%360;
   var cropped=SPB2.mergeCropApplies(o.crop,o.sourceIndex);
   var pageSides=cropped?SPB2.mergeCropToPageSides(o.crop,total)
     :{left:0,right:0,top:0,bottom:0,allPages:true};
   var cr=SPB2.mergeCropRect(o.base,pageSides);
   var ew=Math.max(1,cr.width),eh=Math.max(1,cr.height);
   var dw=o.unifyPt[0],dh=o.unifyPt[1];
   var swap=(total===90||total===270);
   var dispW=swap?eh:ew,dispH=swap?ew:eh;
   if(o.keepOrient&&(dispW>dispH)!==(dw>dh)){var t2=dw;dw=dh;dh=t2;}
   var rect=SPB2.fitRect(dispW,dispH,dw,dh,o.fit,o.margin);
   var sx=rect.w/ew,sy=rect.h/eh;
   if(swap){sx=rect.h/ew;sy=rect.w/eh;}
   return {ew:ew,eh:eh,dispW:dispW,dispH:dispH,dw:dw,dh:dh,rect:rect,
     sx:sx,sy:sy,swap:swap,totalRot:total,cropped:cropped,cropRect:cr,
     boxW:swap?dh:dw,boxH:swap?dw:dh,
     tx:(swap?rect.y:rect.x)-cr.x*sx,ty:(swap?rect.x:rect.y)-cr.y*sy};
 }
};

/*SPB2-PURE-END*/
function fqRender(){
  var box=$("fileResult");if(!box||!window.__FQ)return;
  var q=__FQ;
  if(!q.files.length){box.innerHTML="";window.__FQ=null;return;}
  var total=q.files.reduce(function(a,f){return a+f.size;},0);
  box.innerHTML='<p class="mono" id="fqHead" style="font-size:.88rem;margin:4px 0 8px">'+q.files.length+(q.files.length===1?' file':' files')+' queued · '+fmtBytes(total)+' total — they run in this order. '+(activeTool&&activeTool.id==="pdf-merge"?'Drag a card by its handle (or use Earlier / Later), set a page range per file if you only want some pages, then press ':'Reorder or remove, then press ')+esc(spVerb(activeTool))+'.</p><div class="fq-grid" style="display:flex;flex-wrap:wrap;gap:10px"></div>';
  /* Image UX B6 (parity floor): A–Z sort for multi-image queues. */
  if(q.files.length>1&&activeTool&&activeTool.cat==="Images"){
    var sortRow=document.createElement("div");sortRow.style.cssText="margin:0 0 8px";
    var sortB=document.createElement("button");sortB.type="button";sortB.className="act2";sortB.id="fqSortAz";
    sortB.textContent="Sort queue A–Z ("+q.files.length+" images)";
    sortB.addEventListener("click",function(){
      q.files.sort(function(a,b){return a.name.localeCompare(b.name,undefined,{numeric:true});});
      fqSyncInput();fqRender();
    });
    sortRow.appendChild(sortB);
    box.insertBefore(sortRow,box.querySelector(".fq-grid"));
  }
  var grid=box.querySelector(".fq-grid");
  q.files.forEach(function(f,i){
    var card=document.createElement("div");card.className="fq-card";card.style.cssText="width:172px;border:2px solid var(--ink);border-radius:12px;padding:8px;background:var(--panel);color:var(--ink)";
    var th=document.createElement("div");th.style.cssText="height:86px;display:flex;align-items:center;justify-content:center;overflow:hidden;border-radius:8px;background:var(--panel-2);border:1px solid var(--line)";th.innerHTML='<span class="mono" style="font-size:.72rem;color:var(--ink-2)">…</span>';
    var nm=document.createElement("div");nm.className="mono";nm.style.cssText="font-size:.72rem;margin-top:6px;word-break:break-all";nm.textContent=(i+1)+". "+f.name;
    var meta=document.createElement("div");meta.className="mono";meta.style.cssText="font-size:.7rem;color:var(--ink-2)";meta.textContent=fmtBytes(f.size);
    if(typeof spIsImageFile==="function"&&spIsImageFile(f)){
      var fmtQ=spImgFormat(f);
      meta.textContent=(fmtQ?fmtQ+" · ":"")+fmtBytes(f.size);
      spThumbFor(f,function(info){
        if(info&&info.w&&info.h)meta.textContent=info.w+"×"+info.h+(fmtQ?" · "+fmtQ:"")+" · "+fmtBytes(f.size);
      });
    }
    var isMerge=activeTool&&activeTool.id==="pdf-merge";
    if(isMerge){
      var handle=document.createElement("div");handle.className="fq-drag";handle.draggable=true;
      handle.style.cssText="cursor:grab;font-size:.72rem;font-weight:700;padding:6px 8px;border:1.5px dashed var(--line);border-radius:8px;text-align:center;margin-bottom:6px;touch-action:none";
      handle.textContent="⠿ Drag to reorder";handle.setAttribute("aria-label","Drag "+f.name+" to reorder");
      handle.addEventListener("dragstart",function(e){q._drag=i;card.style.opacity=".5";try{e.dataTransfer.effectAllowed="move";e.dataTransfer.setData("text/plain",String(i));}catch(err){}});
      handle.addEventListener("dragend",function(){card.style.opacity="";q._drag=null;});
      card.appendChild(handle);
      card.addEventListener("dragover",function(e){if(q._drag!=null&&q._drag!==i){e.preventDefault();card.style.outline="3px solid var(--accent)";}});
      card.addEventListener("dragleave",function(){card.style.outline="";});
      window.addEventListener("dragover",function(e){if(card.offsetParent!==null)e.preventDefault();});
  window.addEventListener("drop",function(e){if(card.offsetParent!==null&&e.target!==card&&!(card.contains&&card.contains(e.target))){var wf=e.dataTransfer&&e.dataTransfer.files;if(wf&&wf.length){e.preventDefault();homeRouteFiles(wf);}}});
  card.addEventListener("drop",function(e){
        e.preventDefault();card.style.outline="";
        var from=q._drag;if(from==null||from===i)return;
        var moved=q.files.splice(from,1)[0];q.files.splice(i,0,moved);
        fqSyncInput();fqRender();
      });
    }
    var bar=document.createElement("div");bar.style.cssText="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px";
    function qb(label,cls,fn){var b=document.createElement("button");b.type="button";b.className="act2"+(cls?" "+cls:"");b.style.cssText="flex:1 1 44%;padding:8px 6px;font-size:.78rem";b.textContent=label;b.addEventListener("click",function(){fn();});return b;}
    bar.appendChild(qb("↑ Earlier","",function(){if(i>0){var t=q.files[i-1];q.files[i-1]=q.files[i];q.files[i]=t;fqSyncInput();fqRender();}}));
    bar.appendChild(qb("↓ Later","",function(){if(i<q.files.length-1){var t=q.files[i+1];q.files[i+1]=q.files[i];q.files[i]=t;fqSyncInput();fqRender();}}));
    var rmBtn=qb("✕ Remove","btn-danger",function(){q.files.splice(i,1);fqSyncInput();fqRender();});rmBtn.style.flex="1 1 100%";bar.appendChild(rmBtn);
    card.appendChild(th);card.appendChild(nm);card.appendChild(meta);
    if(isMerge){
      var rgLab=document.createElement("label");rgLab.className="mono";
      rgLab.style.cssText="display:block;font-size:.7rem;margin-top:8px;color:var(--ink-2)";
      rgLab.textContent="Pages from this file (blank = all)";
      var rg=document.createElement("input");rg.type="text";rg.className="fq-range";
      rg.placeholder="e.g. 1-3,5";rg.autocomplete="off";
      rg.style.cssText="width:100%;box-sizing:border-box;margin-top:3px;padding:7px 8px;border:1.5px solid var(--line);border-radius:8px;background:var(--panel);color:var(--ink)";
      rg.value=f.__spRange||"";
      rg.setAttribute("aria-label","Pages to take from "+f.name+", blank for all pages");
      rg.addEventListener("input",function(){f.__spRange=rg.value;});
      rgLab.appendChild(rg);card.appendChild(rgLab);
      var rotLab=document.createElement("label");rotLab.className="mono";
      rotLab.style.cssText="display:block;font-size:.7rem;margin-top:8px;color:var(--ink-2)";
      rotLab.textContent="Rotate this file's pages";
      var rot=document.createElement("select");rot.className="fq-rotate";
      rot.style.cssText="width:100%;box-sizing:border-box;margin-top:3px;padding:7px 8px;border:1.5px solid var(--line);border-radius:8px;background:var(--panel);color:var(--ink)";
      [["0","No rotation"],["90","90° clockwise"],["180","180°"],["270","270° clockwise"]].forEach(function(o){
        var op=document.createElement("option");op.value=o[0];op.textContent=o[1];rot.appendChild(op);});
      rot.value=String(f.__spRot||0);
      rot.setAttribute("aria-label","Rotate pages from "+f.name);
      rot.addEventListener("change",function(){f.__spRot=parseInt(rot.value,10)||0;});
      rotLab.appendChild(rot);card.appendChild(rotLab);
      var cropWrap=document.createElement("div");cropWrap.style.cssText="margin-top:8px";
      var cropBtn=document.createElement("button");cropBtn.type="button";
      cropBtn.className="act2 fq-crop";cropBtn.textContent="✂ Crop sides…";
      cropBtn.style.cssText="width:100%;box-sizing:border-box;padding:8px 6px;font-size:.78rem;background:var(--panel);color:var(--ink)";
      cropBtn.setAttribute("aria-label","Crop sides for "+f.name);
      cropBtn.addEventListener("click",function(){spMergeCropEditor(f,function(){fqRender();});});
      var cropSum=document.createElement("div");cropSum.className="mono fq-crop-summary";
      cropSum.style.cssText="font-size:.7rem;margin-top:4px;color:var(--ink-2)";
      cropSum.textContent=SPB2.mergeCropSummary(SPB2.mergeCropForFile(f));
      cropWrap.appendChild(cropBtn);cropWrap.appendChild(cropSum);card.appendChild(cropWrap);
    }
    if(activeTool&&activeTool.id==="jpg-pdf"){
      var rotBtn=qb("⟳ Rotate image ("+(f.__spRot||0)+"°)",'',function(){
        f.__spRot=((f.__spRot||0)+90)%360;fqRender();});
      rotBtn.style.flex="1 1 100%";bar.appendChild(rotBtn);
    }
    card.appendChild(bar);
    grid.appendChild(card);
    if(/\.pdf$/i.test(f.name)||f.type==="application/pdf"){
      if(typeof pdfjsLib!=="undefined"){
        if(!pdfjsLib.GlobalWorkerOptions.workerSrc)pdfjsLib.GlobalWorkerOptions.workerSrc="/assets/vendor/pdf.worker.min.js"+(window.__SPV?"?v="+window.__SPV:"");
        f.arrayBuffer().then(function(ab){return pdfjsLib.getDocument({data:ab.slice(0)}).promise;}).then(function(doc){
          meta.textContent=fmtBytes(f.size)+" · "+doc.numPages+(doc.numPages===1?" page":" pages");
          doc.getPage(1).then(function(pg1){
            var vp1=pg1.getViewport({scale:1});
            f.__spPageW=vp1.width;f.__spPageH=vp1.height;f.__spPageRot=pg1.rotate||0;
            f.__spPageSize=SPB1.pageSizeText(vp1.width,vp1.height);
            if(activeTool&&activeTool.id==="pdf-merge")meta.textContent+=" · page "+f.__spPageSize;
          }).catch(function(){});
          q._pages=q._pages||{};q._pages[f.name+"|"+f.size]=doc.numPages;
          var head=$("fqHead");
          if(head&&window.__FQ===q){
            var known=q.files.filter(function(x){return q._pages[x.name+"|"+x.size];});
            if(known.length===q.files.length){
              var tp=q.files.reduce(function(a,x){return a+q._pages[x.name+"|"+x.size];},0);
              head.textContent=q.files.length+(q.files.length===1?" file":" files")+" queued · "+tp+(tp===1?" page":" pages")+" · "+fmtBytes(total)+" total — they run in this order. Reorder or remove, then press "+spVerb(activeTool)+".";
            }
          }
          return spThumbUrl(doc,1,150).then(function(url){
            th.innerHTML="";var im=document.createElement("img");im.src=url;im.alt="First page of "+f.name;im.draggable=false;im.style.maxWidth="100%";th.appendChild(im);
          }).finally(function(){try{doc.destroy();}catch(e){}});
        }).catch(function(){th.innerHTML='<span class="mono" style="font-size:.72rem;color:#8a7a63">PDF</span>';});
      }else th.innerHTML='<span class="mono" style="font-size:.72rem;color:#8a7a63">PDF</span>';
    }else if(f.type.indexOf("image/")===0){
      var iu=URL.createObjectURL(f);var im2=document.createElement("img");im2.src=iu;im2.alt=f.name;im2.draggable=false;im2.style.maxWidth="100%";th.innerHTML="";th.appendChild(im2);
    }else{
      th.innerHTML='<span class="mono" style="font-size:.72rem;color:#8a7a63">'+esc((f.name.split(".").pop()||"FILE").toUpperCase())+'</span>';
    }
  });
}
/* Merge per-side crop editor: draggable box over the first-page
   preview (turned by the file's Rotate setting, so Left/Right/Top/
   Bottom are the viewer's sides in the merged file), sliders synced
   two-way, uniform-inset preset, all-pages / page-1-only toggle.
   Cancel leaves the file untouched; Apply stores __spCropSides. */
function spMergeCropEditor(f,onDone){
  var old=$("spMergeCropOverlay");if(old)old.remove();
  var fileRot=((parseInt(f.__spRot,10)||0)%360+360)%360;
  var crop=SPB2.mergeCropForFile(f);
  var overlay=document.createElement("div");overlay.id="spMergeCropOverlay";
  overlay.style.cssText="position:fixed;inset:0;z-index:10000;background:rgba(20,12,6,.55);display:flex;align-items:center;justify-content:center;padding:12px;overflow:auto";
  var panel=document.createElement("div");
  panel.setAttribute("role","dialog");panel.setAttribute("aria-modal","true");
  panel.setAttribute("aria-label","Crop sides for "+f.name);
  panel.style.cssText="background:var(--panel);color:var(--ink);border:2px solid var(--ink);border-radius:16px;box-shadow:var(--shadow-lg);width:100%;max-width:680px;max-height:94vh;overflow:auto;padding:16px;box-sizing:border-box";
  overlay.appendChild(panel);
  function el(tag,css,text){var e=document.createElement(tag);if(css)e.style.cssText=css;if(text!=null)e.textContent=text;return e;}
  panel.appendChild(el("h3","margin:0 0 6px;font-size:1.05rem","✂ Crop sides — "+f.name));
  panel.appendChild(el("p","margin:0 0 10px;font-size:.85rem;color:var(--ink-2)",
    "Drag the box or its handles, or use the sliders. Left, Right, Top and Bottom are percentages of the page as it will appear after this file's Rotate setting"+(fileRot?" ("+fileRot+"°)":"")+". The preview is page 1; the toggle below decides whether the same crop lands on every page or on page 1 only."));

  /* Stage: preview image (or a proportional placeholder) + drag box. */
  var aspect=(f.__spPageW&&f.__spPageH)?f.__spPageW/f.__spPageH:210/297;
  if(fileRot===90||fileRot===270)aspect=1/aspect;
  var stage=el("div","position:relative;margin:0 auto;background:var(--panel-2);border:1.5px solid var(--line);border-radius:10px;overflow:hidden;user-select:none;-webkit-user-select:none");
  var placeholder=el("div","position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;padding:16px;font-size:.85rem;color:var(--ink-2)","Loading first-page preview…");
  var img=document.createElement("img");img.alt="First page of "+f.name;img.draggable=false;
  img.style.cssText="position:absolute;inset:0;width:100%;height:100%;object-fit:fill;display:none";
  var box=el("div","position:absolute;border:2.5px solid var(--accent);box-shadow:0 0 0 9999px rgba(20,12,6,.45);cursor:move;touch-action:none;box-sizing:border-box");
  box.tabIndex=0;box.setAttribute("role","slider");
  box.setAttribute("aria-label","Crop box. Drag to move, drag a handle to resize. Arrow keys move it, Alt plus arrow keys resize it, Shift makes bigger steps.");
  stage.appendChild(placeholder);stage.appendChild(img);stage.appendChild(box);
  var handles={};
  [["nw","nwse-resize"],["n","ns-resize"],["ne","nesw-resize"],["e","ew-resize"],
   ["se","nwse-resize"],["s","ns-resize"],["sw","nesw-resize"],["w","ew-resize"]].forEach(function(h){
    var hd=el("div","position:absolute;width:26px;height:26px;transform:translate(-50%,-50%);background:var(--panel);border:2.5px solid var(--accent);border-radius:8px;touch-action:none;box-sizing:border-box;cursor:"+h[1]);
    hd.setAttribute("data-handle",h[0]);hd.setAttribute("aria-hidden","true");
    stage.appendChild(hd);handles[h[0]]=hd;
  });
  panel.appendChild(stage);
  function sizeStage(){
    stage.style.aspectRatio=String(aspect);
    stage.style.width="min(100%,"+(54*aspect).toFixed(2)+"vh)";
  }
  sizeStage();

  /* Sliders + number boxes, one row per side. */
  var grid=el("div","display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px 14px;margin-top:12px");
  var controls={};
  [["left","Left"],["right","Right"],["top","Top"],["bottom","Bottom"]].forEach(function(pair){
    var side=pair[0],wrap=el("div","");
    var lab=el("label","display:block;font-size:.8rem;font-weight:700;color:var(--ink-2)",pair[1]+" %");
    var row=el("div","display:flex;align-items:center;gap:8px");
    var range=document.createElement("input");range.type="range";
    range.min="0";range.max="90";range.step="0.5";range.className="fq-crop-range";
    range.style.cssText="flex:1;min-width:0;accent-color:var(--accent);height:32px";
    range.setAttribute("aria-label",pair[1]+" crop percent");
    var num=document.createElement("input");num.type="number";
    num.min="0";num.max="90";num.step="0.5";num.className="fq-crop-num";
    num.style.cssText="width:64px;box-sizing:border-box;padding:7px 6px;border:1.5px solid var(--line);border-radius:8px;background:var(--panel);color:var(--ink)";
    num.setAttribute("aria-label",pair[1]+" crop percent value");
    function setSide(v){
      var other={left:"right",right:"left",top:"bottom",bottom:"top"}[side];
      crop[side]=Math.max(0,Math.min(95-crop[other],parseFloat(v)||0));
      crop=SPB2.mergeCropNormalize(crop);render();
    }
    range.addEventListener("input",function(){setSide(range.value);});
    num.addEventListener("input",function(){setSide(num.value);});
    row.appendChild(range);row.appendChild(num);wrap.appendChild(lab);wrap.appendChild(row);
    grid.appendChild(wrap);controls[side]={range:range,num:num};
  });
  panel.appendChild(grid);

  /* Uniform-inset preset (the old all-sides control) + clear. */
  var preset=el("div","display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:10px");
  preset.appendChild(el("span","font-size:.85rem;font-weight:700;color:var(--ink-2)","Uniform inset preset"));
  var uni=document.createElement("input");uni.type="number";uni.min="0";uni.max="40";uni.step="1";
  uni.className="fq-crop-uniform";
  uni.value=String((crop.left===crop.right&&crop.left===crop.top&&crop.left===crop.bottom&&crop.left>0)?crop.left:5);
  uni.style.cssText="width:64px;box-sizing:border-box;padding:7px 6px;border:1.5px solid var(--line);border-radius:8px;background:var(--panel);color:var(--ink)";
  uni.setAttribute("aria-label","Uniform inset percent for all sides");
  var uniBtn=el("button","","Apply to all sides");uniBtn.type="button";uniBtn.className="act2";
  uniBtn.style.cssText="padding:8px 14px;font-size:.82rem;background:var(--panel);color:var(--ink)";
  uniBtn.addEventListener("click",function(){
    var u=Math.max(0,Math.min(40,parseFloat(uni.value)||0));
    crop=SPB2.mergeCropNormalize({left:u,right:u,top:u,bottom:u,allPages:crop.allPages});render();
  });
  var clearBtn=el("button","","Clear crop");clearBtn.type="button";clearBtn.className="act2";
  clearBtn.style.cssText="padding:8px 14px;font-size:.82rem;background:var(--panel);color:var(--ink)";
  clearBtn.addEventListener("click",function(){
    crop=SPB2.mergeCropNormalize({left:0,right:0,top:0,bottom:0,allPages:crop.allPages});render();
  });
  preset.appendChild(uni);preset.appendChild(uniBtn);preset.appendChild(clearBtn);
  panel.appendChild(preset);

  /* Scope toggle, stated plainly both ways. */
  var scopeLab=el("label","display:block;padding:10px 0 2px;font-size:.9rem;font-weight:700");
  var scope=document.createElement("input");scope.type="checkbox";scope.className="fq-crop-allpages";
  scope.checked=crop.allPages;scope.style.cssText="width:20px;height:20px;vertical-align:-4px;accent-color:var(--accent)";
  scopeLab.appendChild(scope);
  scopeLab.appendChild(document.createTextNode(" Apply to all pages of this file"));
  var scopeHint=el("p","margin:2px 0 0;font-size:.82rem;color:var(--ink-2)");
  scope.addEventListener("change",function(){crop.allPages=scope.checked;render();});
  panel.appendChild(scopeLab);panel.appendChild(scopeHint);
  var summary=el("p","margin:8px 0 0;font-size:.85rem");summary.setAttribute("aria-live","polite");
  panel.appendChild(summary);
  panel.appendChild(el("p","margin:6px 0 0;font-size:.8rem;color:var(--ink-2)",
    "Honest limit: cropping trims the page's visible area (CropBox and MediaBox). The trimmed content stays in the file's content stream, so do not use crop to hide anything secret — use Secure PDF Redaction for that."));

  var btnRow=el("div","display:flex;flex-wrap:wrap;gap:10px;justify-content:flex-end;margin-top:14px");
  var cancelBtn=el("button","","Cancel");cancelBtn.type="button";cancelBtn.className="act2 fq-crop-cancel";
  cancelBtn.style.cssText="padding:10px 18px;background:var(--panel);color:var(--ink)";
  var applyBtn=el("button","","Apply crop");applyBtn.type="button";applyBtn.className="act fq-crop-apply";
  function close(){overlay.remove();document.removeEventListener("keydown",onKey,true);}
  cancelBtn.addEventListener("click",close);
  applyBtn.addEventListener("click",function(){
    if(SPB2.mergeCropActive(crop))f.__spCropSides=SPB2.mergeCropNormalize(crop);
    else delete f.__spCropSides;
    f.__spCrop=0;close();if(onDone)onDone();
  });
  btnRow.appendChild(cancelBtn);btnRow.appendChild(applyBtn);panel.appendChild(btnRow);
  overlay.addEventListener("pointerdown",function(e){if(e.target===overlay)close();});
  function onKey(e){if(e.key==="Escape"){e.preventDefault();close();}}
  document.addEventListener("keydown",onKey,true);

  function render(){
    var fr=SPB2.mergeCropFractions(crop);
    box.style.left=(fr.x*100)+"%";box.style.top=(fr.y*100)+"%";
    box.style.width=(fr.w*100)+"%";box.style.height=(fr.h*100)+"%";
    var pos={nw:[fr.x,fr.y],n:[fr.x+fr.w/2,fr.y],ne:[fr.x+fr.w,fr.y],
      e:[fr.x+fr.w,fr.y+fr.h/2],se:[fr.x+fr.w,fr.y+fr.h],
      s:[fr.x+fr.w/2,fr.y+fr.h],sw:[fr.x,fr.y+fr.h],w:[fr.x,fr.y+fr.h/2]};
    Object.keys(handles).forEach(function(k){
      handles[k].style.left=(pos[k][0]*100)+"%";handles[k].style.top=(pos[k][1]*100)+"%";
    });
    ["left","right","top","bottom"].forEach(function(side){
      controls[side].range.value=String(crop[side]);
      if(document.activeElement!==controls[side].num)controls[side].num.value=String(crop[side]);
    });
    scope.checked=crop.allPages;
    scopeHint.textContent=crop.allPages
      ?"Every page taken from this file gets this crop."
      :"Only page 1 of this file gets this crop; its other pages are left as they are. If the page range on the card excludes page 1, no page is cropped.";
    summary.textContent=SPB2.mergeCropSummary(crop)+" — keeps "+
      Math.round(fr.w*100)+"% × "+Math.round(fr.h*100)+"% of the page.";
    box.setAttribute("aria-valuetext",summary.textContent);
  }

  /* Pointer drag (mouse + touch): move the box or pull a handle. */
  function wireDrag(elm,handle){
    elm.addEventListener("pointerdown",function(e){
      e.preventDefault();e.stopPropagation();
      var rect=stage.getBoundingClientRect(),startX=e.clientX,startY=e.clientY,startCrop=crop;
      try{elm.setPointerCapture(e.pointerId);}catch(err){}
      function mv(ev){
        crop=SPB2.mergeCropDrag(startCrop,handle,
          (ev.clientX-startX)/Math.max(1,rect.width)*100,
          (ev.clientY-startY)/Math.max(1,rect.height)*100);
        render();
      }
      function up(){
        elm.removeEventListener("pointermove",mv);
        elm.removeEventListener("pointerup",up);
        elm.removeEventListener("pointercancel",up);
      }
      elm.addEventListener("pointermove",mv);
      elm.addEventListener("pointerup",up);
      elm.addEventListener("pointercancel",up);
    });
  }
  wireDrag(box,"move");
  Object.keys(handles).forEach(function(k){wireDrag(handles[k],k);});
  box.addEventListener("keydown",function(e){
    var step=e.shiftKey?5:1,used=true;
    if(e.altKey){
      if(e.key==="ArrowRight")crop=SPB2.mergeCropDrag(crop,"e",step,0);
      else if(e.key==="ArrowLeft")crop=SPB2.mergeCropDrag(crop,"e",-step,0);
      else if(e.key==="ArrowDown")crop=SPB2.mergeCropDrag(crop,"s",0,step);
      else if(e.key==="ArrowUp")crop=SPB2.mergeCropDrag(crop,"s",0,-step);
      else used=false;
    }else{
      if(e.key==="ArrowRight")crop=SPB2.mergeCropDrag(crop,"move",step,0);
      else if(e.key==="ArrowLeft")crop=SPB2.mergeCropDrag(crop,"move",-step,0);
      else if(e.key==="ArrowDown")crop=SPB2.mergeCropDrag(crop,"move",0,step);
      else if(e.key==="ArrowUp")crop=SPB2.mergeCropDrag(crop,"move",0,-step);
      else used=false;
    }
    if(used){e.preventDefault();render();}
  });

  document.body.appendChild(overlay);
  render();box.focus();

  /* First-page preview via the shared pdf.js thumbnail renderer,
     turned by the file's Rotate setting; proportional box fallback. */
  function fallback(){
    placeholder.textContent="Preview unavailable — the box is drawn to this page's proportions, and the percentages still apply exactly.";
  }
  function showPreview(url){
    if(!fileRot){img.src=url;img.style.display="block";placeholder.style.display="none";return;}
    var im=new Image();
    im.onload=function(){
      var swap=(fileRot===90||fileRot===270);
      var cv=document.createElement("canvas");
      cv.width=swap?im.height:im.width;cv.height=swap?im.width:im.height;
      var ctx=cv.getContext("2d");
      ctx.translate(cv.width/2,cv.height/2);ctx.rotate(fileRot*Math.PI/180);
      ctx.drawImage(im,-im.width/2,-im.height/2);
      img.src=cv.toDataURL("image/png");img.style.display="block";placeholder.style.display="none";
    };
    im.onerror=fallback;im.src=url;
  }
  if(typeof pdfjsLib!=="undefined"&&typeof spThumbUrl==="function"){
    f.arrayBuffer().then(function(ab){return pdfjsLib.getDocument({data:ab.slice(0)}).promise;})
    .then(function(doc){
      return doc.getPage(1).then(function(pg){
        var vp=pg.getViewport({scale:1});
        f.__spPageW=vp.width;f.__spPageH=vp.height;f.__spPageRot=pg.rotate||0;
        aspect=vp.width/vp.height;
        if(fileRot===90||fileRot===270)aspect=1/aspect;
        sizeStage();
      }).catch(function(){}).then(function(){
        return spThumbUrl(doc,1,720).then(showPreview);
      }).finally(function(){try{doc.destroy();}catch(e){}});
    }).catch(fallback);
  }else fallback();
}

(function(){
  var fi=$("fileIn");if(!fi)return;
  fi.addEventListener("change",function(){
    if(!activeTool||!activeTool.fileMultiple){window.__FQ=null;return;}
    var cur=Array.prototype.slice.call(fi.files||[]);
    if(!cur.length){window.__FQ=null;var box=$("fileResult");if(box)box.innerHTML="";return;}
    /* Preserve the user's queue order across add-more and chip removes:
       keep queued files still present, append genuinely new ones. */
    if(window.__FQ&&__FQ.toolId===activeTool.id){
      var kept=__FQ.files.filter(function(f){return cur.indexOf(f)>=0;});
      cur.forEach(function(f){if(kept.indexOf(f)<0)kept.push(f);});
      window.__FQ={toolId:activeTool.id,files:kept};
    }else{
      window.__FQ={toolId:activeTool.id,files:cur};
    }
    fqRender();
  });
})();

/* ===== Batch 2 PDF UX: page previews, visual page tools, one result
   pattern for the high-usage core tools =====
   Merge already rendered first-page thumbnails with pdf.js; this layer
   shares that renderer (spThumbUrl) with the single-file core tools so
   every core tool shows the pages it is about to change, and gives them
   one result card: summary, Process another file, next-tool handoff.
   State lives in SP2 and is reset whenever the tool or file changes. */
var SP2_CORE={"pdf-bates":1,"pdf-flip":1,"pdf-merge":1,"pdf-compress":1,"pdf-split":1,"pdf-rotate":1,"pdf-delete":1,"pdf-reorder":1,"pdf-watermark":1,"pdf-pagenum":1,"pdf-crop":1,"pdf-resize":1,"pdf-word":1,"pdf-to-docx":1,"pdf-text":1,"pdf-jpg":1,"pdf-tables":1,"pdf-pptx":1,"pdf-to-bmp":1,"pdf-protect":1,"pdf-unlock":1,"pdf-changepw":1,"pdf-restrict":1,"pdf-redact":1,"pdf-secure-redact":1,"pdf-sanitize":1,"pdf-sig-check":1,"pdf-viewer":1,"pdf-info":1,"pdf-inspect":1,"pdf-metadata":1,"pdf-size-analyzer":1,"pdf-font-inspector":1,"pdf-compare":1,"pdf-sign":1,"pdf-annotator":1,"pdf-add-image":1,"pdf-stamp":1,"pdf-editor":1,"pdf-header-footer":1,"pdf-formfill":1,"pdf-screenshot":1,"pdf-insert-pages":1,"pdf-interleave":1,"pdf-altmerge":1,"pdf-remove-blank":1,"pdf-toc":1,"pdf-split-text":1,"pdf-markdown":1,"pdf-html":1,"pdf-json":1,"pdf-to-xml":1,"pdf-to-zip":1,"pdf-nup":1,"pdf-flatten":1,"pdf-split-bookmark":1,"pdf-extract-pages":1,"pdf-split-size":1,"pdf-split-text":1};
var SP2_GRID={"pdf-delete":1,"pdf-reorder":1,"pdf-split":1,"pdf-rotate":1,"pdf-extract-pages":1};
var SP2_CAP=60; /* thumbnails rendered at most; the rest are counted, not drawn */
var SP2=null;
function sp2IsCore(){return !!(activeTool&&SP2_CORE[activeTool.id]);}
function spBaseName(name){
  var b=String(name||"document").replace(/\.[a-z0-9]+$/i,"").replace(/[^\w\- ]+/g,"-").replace(/\s+/g,"-").replace(/-+/g,"-").replace(/^-|-$/g,"");
  return (b||"document").slice(0,60);
}
function spOutName(file,suffix){return spBaseName(file&&file.name)+"-"+suffix+".pdf";}
function spPageWord(n){return n+(n===1?" page":" pages");}
/* Strict page-spec parser: "2,4-5" -> {pages:[2,4,5]} or {error:"…"}.
   Nothing is silently ignored — a bad token names itself. */
function spParsePages(spec,total){
  var pages=[],seen={},parts=String(spec||"").split(",");
  for(var i=0;i<parts.length;i++){
    var part=parts[i].trim();if(!part)continue;
    var m=part.match(/^(\d+)\s*-\s*(\d+)$/),single=part.match(/^(\d+)$/);
    if(m){
      var a=parseInt(m[1],10),b=parseInt(m[2],10);
      if(a>b)return {error:"“"+part+"” runs backwards — write the smaller page first, like "+b+"-"+a+"." };
      for(var k=a;k<=b;k++){
        if(k<1||k>total)return {error:"Page "+k+" isn't in this PDF — it has "+spPageWord(total)+"."};
        if(!seen[k]){seen[k]=1;pages.push(k);}
      }
    }else if(single){
      var n=parseInt(single[1],10);
      if(n<1||n>total)return {error:"Page "+n+" isn't in this PDF — it has "+spPageWord(total)+"."};
      if(!seen[n]){seen[n]=1;pages.push(n);}
    }else{
      return {error:"“"+part+"” isn't a page number — use numbers and ranges like 2, 4-5."};
    }
  }
  pages.sort(function(x,y){return x-y;});
  return {pages:pages};
}
function spCompactPages(pages){
  if(!pages.length)return "";
  var out=[],start=pages[0],prev=pages[0];
  for(var i=1;i<=pages.length;i++){
    if(i<pages.length&&pages[i]===prev+1){prev=pages[i];continue;}
    out.push(start===prev?String(start):start+"-"+prev);
    if(i<pages.length){start=pages[i];prev=pages[i];}
  }
  return out.join(",");
}
/* Shared thumbnail renderer (the approach Merge's queue already used). */
function spThumbUrl(doc,pageNum,width){
  return doc.getPage(pageNum).then(function(pg){
    var vp=pg.getViewport({scale:1});
    var sc=Math.min(2,(width||140)/vp.width);
    var vp2=pg.getViewport({scale:sc});
    var cv=document.createElement("canvas");
    cv.width=Math.max(1,Math.round(vp2.width));cv.height=Math.max(1,Math.round(vp2.height));
    var ctx=cv.getContext("2d");ctx.fillStyle="#ffffff";ctx.fillRect(0,0,cv.width,cv.height);
    return pg.render({canvasContext:ctx,viewport:vp2}).promise.then(function(){return cv.toDataURL("image/png");});
  });
}
function sp2Reset(){
  SP2=null;
  var p=$("spPreview");if(p){p.innerHTML="";p.hidden=true;}
  var r=$("spResult");if(r){r.innerHTML="";r.hidden=true;}
}
function sp2InitTool(){
  sp2Reset();
  if(typeof sp5InitTool==="function")sp5InitTool();
  if(!sp2IsCore())return;
  /* Option controls live in #fileOpts, rebuilt per tool — wire fresh. */
  var opts=$("fileOpts");
  if(opts){
    Array.prototype.forEach.call(opts.querySelectorAll("input,select"),function(el){
      el.addEventListener("input",function(){sp2OptsChanged(el);});
      el.addEventListener("change",function(){sp2OptsChanged(el);});
    });
  }
  if(typeof sp4InitTool==="function")sp4InitTool();
  spSyncCtas();
}
function sp2OptsChanged(el){
  if(typeof sp4OptsChanged==="function")sp4OptsChanged(el);
  if(typeof sp5OptsChanged==="function")sp5OptsChanged(el);
  if(!sp2IsCore())return;
  var id=activeTool.id;
  if(id==="pdf-rotate"&&el.id==="fpAngle"&&SP2&&SP2.pages){
    var ang=parseInt(el.value,10)||0;
    if(ang){for(var i=1;i<=SP2.pages;i++)SP2.rot[i]=ang;sp2RenderGridState();}
  }
  if((id==="pdf-delete"||id==="pdf-extract-pages")&&el.id==="fpPages"&&SP2&&SP2.pages&&!SP2._syncing){
    var v=el.value.trim();
    if(!v){SP2.del={};SP2.textErr=null;}
    else{
      var parsed=spParsePages(v,SP2.pages);
      if(parsed.error){SP2.textErr=parsed.error;}
      else{SP2.textErr=null;SP2.del={};parsed.pages.forEach(function(p){SP2.del[p]=1;});}
    }
    sp2RenderGridState();
  }
  if(id==="pdf-reorder"&&el.id==="fpPages"&&SP2&&SP2.pages&&!SP2._syncing){
    var v2=el.value.trim();
    if(!v2){SP2.order=sp2Identity(SP2.pages);SP2.textErr=null;}
    else{
      var order=[],seen={},bad=null,toks=v2.split(",");
      for(var t=0;t<toks.length;t++){
        var tok=toks[t].trim();if(!tok)continue;
        if(!/^\d+$/.test(tok)){bad="“"+tok+"” isn't a page number — list page numbers like 3,1,2.";break;}
        var n=parseInt(tok,10);
        if(n<1||n>SP2.pages){bad="Page "+n+" isn't in this PDF — it has "+spPageWord(SP2.pages)+".";break;}
        seen[n]=1;order.push(n); /* repeats duplicate the page in place */
      }
      if(bad)SP2.textErr=bad;
      else{
        SP2.textErr=null;
        for(var q=1;q<=SP2.pages;q++)if(!seen[q])order.push(q);
        SP2.order=order;
      }
    }
    sp2RenderGridState();
  }
  if(id==="pdf-jpg"||id==="pdf-to-bmp")spImgEstimate();
  if(id==="pdf-compress"&&typeof spB1CompPreview==="function")spB1CompPreview();
  if(id==="pdf-split-size"&&typeof spB1SizePreview==="function")spB1SizePreview();
  if(id==="pdf-split")sp2RenderSplit();
  if(id==="pdf-watermark"||id==="pdf-pagenum"||id==="pdf-bates"||id==="pdf-flip"||id==="pdf-header-footer")sp2RenderOverlay();
  if(id==="pdf-crop"||id==="pdf-resize"||id==="pdf-nup"||id==="pdf-flatten"||id==="pdf-split-bookmark")sp2RenderOverlay();
  if(id==="pdf-flatten")sp3FlatNote();
  spSyncCtas();
}
function sp2Identity(n){var a=[];for(var i=1;i<=n;i++)a.push(i);return a;}
/* Called after the Batch 1 validate-on-select gate settles the queue. */
function sp2OnFiles(key){
  if(key!=="file"||!sp2IsCore())return;
  var fi=$("fileIn"),files=fi?dzFiles(fi):[];
  var r=$("spResult");if(r){r.innerHTML="";r.hidden=true;}
  if(activeTool.id==="pdf-merge"){SP2=null;return;} /* queue grid is Merge's preview */
  if(!files.length){sp2Reset();if(typeof sp5InitTool==="function")sp5InitTool();spSyncCtas();return;}
  var file=(typeof sp5PickPdf==="function"&&(activeTool.id==="pdf-add-image"||activeTool.id==="pdf-watermark"))?sp5PickPdf(files):files[0];
  if(SP2&&SP2.file===file&&SP2.toolId===activeTool.id){
    if(typeof sp5OnFiles==="function")sp5OnFiles(file);
    if(typeof sp5SlotHTML==="function"){
      var slotBox=document.querySelector("#spPreview .sp5-slots");
      if(slotBox)slotBox.outerHTML=sp5SlotHTML();
      else if(sp5Slots(activeTool.id)&&!SP2.loading&&!SP2.failed)sp2RenderShell();
    }
    if(typeof sp5RenderMark==="function")sp5RenderMark();
    if(typeof sp2RenderOverlay==="function")sp2RenderOverlay();
    spSyncCtas();return;
  }
  SP2={toolId:activeTool.id,file:file,pages:0,pageW:0,pageH:0,thumbs:{},del:{},rot:{},order:null,textErr:null,failed:false,loading:true};
  if(typeof sp5OnFiles==="function")sp5OnFiles(file);
  sp2RenderShell();
  sp2LoadPreview(file);
  if(typeof sp4OnFiles==="function")sp4OnFiles(file);
  spSyncCtas();
}
function sp2LoadPreview(file){
  var mine=SP2;
  if(typeof pdfjsLib==="undefined"){mine.failed=true;mine.loading=false;sp2RenderShell();spSyncCtas();return;}
  if(typeof ensurePdfJsWorker==="function")ensurePdfJsWorker();
  file.arrayBuffer().then(function(ab){
    return pdfjsLib.getDocument({data:ab.slice(0)}).promise;
  }).then(function(doc){
    if(SP2!==mine){try{doc.destroy();}catch(e){}return;}
    mine.pages=doc.numPages;
    mine.order=sp2Identity(doc.numPages);
    return doc.getPage(1).then(function(pg){
      var vp=pg.getViewport({scale:1});mine.pageW=vp.width;mine.pageH=vp.height;
      mine.loading=false;
      sp2RenderShell();
      spSyncCtas();
      /* Render thumbnails one by one so a long document never hangs the tab. */
      var want=(SP2_GRID[mine.toolId]||(typeof SP5_PLACE!=="undefined"&&SP5_PLACE[mine.toolId]))?Math.min(doc.numPages,SP2_CAP):1;
      var chain=Promise.resolve();
      for(var n=1;n<=want;n++)(function(pageNum){
        chain=chain.then(function(){
          if(SP2!==mine)return;
          return spThumbUrl(doc,pageNum,SP2_GRID[mine.toolId]?150:(typeof SP5_PLACE!=="undefined"&&SP5_PLACE[mine.toolId]?120:260)).then(function(url){
            mine.thumbs[pageNum]=url;
            Array.prototype.forEach.call(document.querySelectorAll('[data-sp-thumb="'+pageNum+'"]'),function(img){
              if(img.id==="sp5Img"&&SP5&&SP5.large[pageNum])return;
              img.src=url;img.classList.add("on");
            });
          }).catch(function(){});
        });
      })(n);
      return chain.then(function(){try{doc.destroy();}catch(e){}});
    });
  }).catch(function(err){
    if(SP2!==mine)return;
    mine.failed=true;mine.loading=false;
    mine.protected=!!(err&&(err.name==="PasswordException"||/password/i.test(err.message||"")));
    sp2RenderShell();spSyncCtas();
  });
}
function sp2HeadHTML(){
  var f=SP2.file;
  var meta=SP2.loading?"Opening…":(SP2.failed?fmtBytes(f.size):spPageWord(SP2.pages)+" · "+fmtBytes(f.size));
  return '<div class="sp-prev-head"><strong>'+esc(f.name)+'</strong><span>'+esc(meta)+'</span></div>';
}
function sp2NoteText(){
  var id=SP2.toolId;
  if(SP2.failed){
    if(SP2.protected){
      if(id==="pdf-unlock")return "This PDF is password-protected, so there's no preview — that's expected. Type its password below and press Unlock PDF.";
      if(id==="pdf-viewer")return "This PDF is password-protected, so there's no preview yet — type its password below to open it.";
      if(id==="pdf-changepw")return "This PDF is password-protected, so there's no preview — that's expected. Type the current password below.";
      return "This PDF is password-protected, so there's no preview. Unlock it first, then use this tool on the unlocked copy.";
    }
    return "Couldn't preview this PDF — it may be damaged. You can still try the tool below.";
  }
  if(SP2.loading)return "Opening your PDF…";
  if(id==="pdf-delete")return "Tap the pages you want to remove, or use the Odd / Even / Blank shortcuts. Marked pages will be deleted.";
  if(id==="pdf-extract-pages")return "Tap the pages you want to keep, or use the Odd / Even / Blank shortcuts. They become a new PDF (or one PDF per page).";
  if(id==="pdf-split-size")return "First page shown. The part list under it is measured from your file, so you can see the split before you run it.";
  if(id==="pdf-split-text")return "First page shown. Pages are matched on their text layer; scanned pages with no text are flagged, not guessed.";
  if(id==="pdf-reorder")return "Drag pages into the order you want, use the arrow buttons, or type the order — repeat a number to duplicate that page.";
  if(id==="pdf-rotate")return "Tap ↻ on a page to turn just that page, or choose an angle below to turn every page.";
  if(id==="pdf-split")return "This is what you will get — the list updates as you change the options below. Pick mode: tap pages to choose them. Custom mode: click \u2702 Cut after on a page to set a cut point.";
  if(id==="pdf-compress")return "Original and compressed previews side by side — page through them and zoom before you commit. Pick a level, or a target size like Under 2 MB, below.";
  if(id==="pdf-watermark")return "First page shown - the line under it says where the watermark will land.";
  if(id==="pdf-pagenum")return "First page shown - the line under it previews your number style and position.";
  if(id==="pdf-bates")return "First page of the first PDF shown. Pick more PDFs and the sequence continues across them in picker order.";
  if(id==="pdf-flip")return "First page shown unflipped - flipped pages will read backwards, exactly as they print.";
  if(id==="pdf-crop")return "First page shown — drag on it to draw the area to keep, or type margins per side below. The dashed line is what stays.";
  if(id==="pdf-resize")return "First page shown. Pick the new size below; scale it to fit, or keep its size and pad.";
  if(id==="pdf-nup")return "First page shown. Pick pages per sheet, paper and reading order below.";
  if(id==="pdf-flatten")return "First page of the first PDF shown. Pick a flatten mode below — each mode says what it keeps and what it gives up.";
  if(id==="pdf-split-bookmark")return "First page shown. The PDF is cut at the bookmark level you choose below; pages before the first bookmark follow your choice too.";
  if(id==="pdf-word")return "First page shown. Headings, tables (merged cells kept), lists and images are rebuilt from the page — a clean re-layout, so exact fonts and columns can differ.";
  if(id==="pdf-to-docx")return "First page shown. Headings, tables, lists and images are rebuilt, with a page break per PDF page — exact fonts and columns can differ.";
  if(id==="pdf-text")return "First page shown. The readable text layer is extracted — scanned pages with no text layer will be flagged, not silently skipped.";
  if(id==="pdf-jpg")return "First page shown. Choose format, DPI and JPEG quality below — the size estimate updates before you convert.";
  if(id==="pdf-to-bmp")return "First page shown. BMP files are uncompressed and large — check the size estimate below before you convert.";
  if(id==="pdf-tables")return "First page shown. Rows of text are extracted as CSV — check the result before trusting it.";
  if(id==="pdf-pptx")return "First page shown. One text slide per page — layout and images are not carried over.";
  if(id==="pdf-protect")return "First page shown. The copy will ask for the open password you set below; this original stays unchanged.";
  if(id==="pdf-unlock")return "First page shown — this PDF opens without a password, so there may be nothing to unlock. Press Unlock PDF and the tool will check.";
  if(id==="pdf-changepw")return "First page shown. The copy keeps every page and swaps in the new password.";
  if(id==="pdf-restrict")return "First page shown. The copy still opens for everyone; the flags below tell readers what to allow.";
  if(id==="pdf-redact")return "First page shown. Black boxes will cover the text — but the words stay inside the file (see the warning below).";
  if(id==="pdf-secure-redact")return "First page shown. Pages are rebuilt as pictures so the named text is removed for real.";
  if(id==="pdf-sanitize")return "First page shown. Metadata, attachments, scripts and annotations are stripped; page content is untouched.";
  if(id==="pdf-sig-check")return "First page shown. The check looks for a digital signature and anything appended after signing.";
  if(id==="pdf-viewer")return "Opening below…";
  if(id==="pdf-info"||id==="pdf-inspect")return "First page shown. Press the button below to read what this file says about itself.";
  if(id==="pdf-metadata")return "First page shown. Its current metadata is listed below — edit from that.";
  if(id==="pdf-size-analyzer")return "First page shown. Press Analyze size to see where the bytes sit.";
  if(id==="pdf-font-inspector")return "First page shown. Press Inspect fonts to list the fonts this file uses.";
  if(id==="pdf-compare")return "First page of the first PDF shown. Choose a second PDF too, then press Compare PDFs.";
  if(id==="pdf-sign")return "Choose the page, then click where your signature should sit.";
  if(id==="pdf-annotator")return "Choose the page, then click where the mark should go.";
  if(id==="pdf-add-image")return "Choose the page, then click where the image should sit.";
  if(id==="pdf-stamp")return "The stamp as it will land — pick a position or click the page.";
  if(id==="pdf-screenshot")return "The dashed box is what will be captured.";
  if(id==="pdf-editor")return "First page shown with your overlay text on it.";
  if(id==="pdf-header-footer")return "First page shown — header at the top, footer at the foot, on every page.";
  if(id==="pdf-formfill")return "First page shown. Press the button with the box empty to list the form fields and their types.";
  if(id==="pdf-insert-pages")return "First page of the main PDF shown. The labelled slots below say which file is which.";
  if(id==="pdf-interleave")return "First page of the fronts PDF shown. The labelled slots below say which file is which.";
  if(id==="pdf-altmerge")return "First page of the first PDF shown. The labelled slots below say which file is which.";
  if(id==="pdf-remove-blank")return "First page shown. Every page is checked for visible content before anything is removed.";
  if(id==="pdf-toc")return "First page shown. Your contents page will be added in front of it.";
  if(id==="pdf-split-text")return "First page shown. Only pages containing your text are kept.";
  if(id==="pdf-markdown")return "First page shown. The text layer becomes Markdown — scanned pages with no text layer will be flagged, not silently skipped.";
  if(id==="pdf-html")return "First page shown. The text layer becomes a simple HTML page — scanned pages will be flagged.";
  if(id==="pdf-json")return "First page shown. File info, metadata and each page's text become JSON — scanned pages will be flagged.";
  if(id==="pdf-to-xml")return "First page shown. Each page's text becomes XML lines — scanned pages will be flagged.";
  if(id==="pdf-to-zip")return "First page shown. Choose what goes in the ZIP below: page images (JPG, PNG, WebP, BMP or TIFF) or one PDF per page.";
  return "";
}
/* ===== Batch B1 workbench UI: grid zoom, page shortcuts, blank scan,
   compress side-by-side preview, split-by-size live preview ===== */
function spB1GridToolbarHTML(){
  var id=SP2.toolId,zoom=SP2.gridZoom||118;
  var pct=Math.round(zoom/118*100);
  var html='<div class="sp-b1-bar" style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:8px 0">';
  if(id==="pdf-delete"||id==="pdf-extract-pages"||id==="pdf-split"){
    var verb=id==="pdf-delete"?"Delete":"Select";
    html+='<button type="button" class="act2 sp-mini" data-spb1-act="odd">'+verb+' odd pages</button>'
      +'<button type="button" class="act2 sp-mini" data-spb1-act="even">'+verb+' even pages</button>'
      +'<button type="button" class="act2 sp-mini" data-spb1-act="blank">'+verb+' blank pages</button>'
      +'<button type="button" class="act2 sp-mini" data-spb1-act="all">Select all</button>'
      +'<button type="button" class="act2 sp-mini" data-spb1-act="invert">Invert selection</button>'
      +'<button type="button" class="act2 sp-mini" data-spb1-act="clear">Clear</button>';
  }
  html+='<span style="flex:1"></span><span class="mono" style="font-size:.78rem">Grid zoom</span>'
    +'<button type="button" class="act2 sp-mini" data-spb1-zoom="-1" aria-label="Smaller page thumbnails">−</button>'
    +'<span class="mono" id="spB1ZoomPct" style="font-size:.78rem;min-width:3.2em;text-align:center">'+pct+'%</span>'
    +'<button type="button" class="act2 sp-mini" data-spb1-zoom="1" aria-label="Larger page thumbnails">+</button></div>';
  return html;
}
function spB1ApplyZoom(){
  var grid=$("spGrid");if(!grid||!SP2)return;
  var zoom=SP2.gridZoom||118;
  grid.style.gridTemplateColumns="repeat(auto-fill,minmax("+zoom+"px,1fr))";
  var pct=$("spB1ZoomPct");if(pct)pct.textContent=Math.round(zoom/118*100)+"%";
}
function spB1SyncPickText(){
  var marked=Object.keys(SP2.del).map(Number).sort(function(a,b){return a-b;});
  var inp=$("fpPages");
  if(inp&&(SP2.toolId==="pdf-delete"||SP2.toolId==="pdf-extract-pages"||SP2.toolId==="pdf-split")){
    SP2._syncing=true;inp.value=spCompactPages(marked);SP2._syncing=false;
  }
  SP2.textErr=null;
  sp2RenderGridState();
  if(SP2.toolId==="pdf-split")sp2RenderSplit();
  spSyncCtas();
}
function spB1Shortcut(act,btn){
  if(!SP2||!SP2.pages)return;
  if(SP2.toolId==="pdf-split"){
    var modeEl=$("fpSplitMode"),curMode=modeEl?modeEl.value:"range";
    if(curMode!=="pick"&&curMode!=="range"&&modeEl)modeEl.value="pick";
  }
  if(act==="blank"){spB1BlankScan(btn);return;}
  var next={};
  for(var p=1;p<=SP2.pages;p++){
    if(act==="odd"&&p%2===1)next[p]=1;
    else if(act==="even"&&p%2===0)next[p]=1;
    else if(act==="all")next[p]=1;
    else if(act==="invert"&&!SP2.del[p])next[p]=1;
  }
  SP2.del=next;
  spB1SyncPickText();
}
async function spB1BlankScan(btn){
  if(!SP2||typeof pdfjsLib==="undefined")return;
  var mine=SP2,old=btn?btn.textContent:"";
  if(btn){btn.disabled=true;btn.textContent="Scanning pages…";}
  try{
    ensurePdfJsWorker();
    var ab=await mine.file.arrayBuffer();
    var doc=await pdfjsLib.getDocument({data:ab.slice(0)}).promise;
    var blanks=[];
    try{
      for(var p=1;p<=doc.numPages;p++){
        var pg=await doc.getPage(p),vp=pg.getViewport({scale:0.5});
        var cv=document.createElement("canvas");
        cv.width=Math.max(2,Math.floor(vp.width));cv.height=Math.max(2,Math.floor(vp.height));
        var ctx=cv.getContext("2d");ctx.fillStyle="#ffffff";ctx.fillRect(0,0,cv.width,cv.height);
        await pg.render({canvasContext:ctx,viewport:vp}).promise;
        var data=ctx.getImageData(0,0,cv.width,cv.height).data,nonWhite=0;
        for(var i=0;i<data.length;i+=16){if(data[i]<245||data[i+1]<245||data[i+2]<245)nonWhite++;}
        if(nonWhite/Math.ceil(data.length/16)<0.0002)blanks.push(p);
      }
    }finally{try{doc.destroy();}catch(e){}}
    if(SP2!==mine)return;
    mine.del={};blanks.forEach(function(p){mine.del[p]=1;});
    spB1SyncPickText();
    var foot=$("spFoot");
    if(foot&&!blanks.length)foot.textContent="No blank pages found — every page has visible content (checked at the same threshold as Remove Blank Pages).";
    else if(foot)foot.textContent="Blank pages found: "+blanks.join(", ")+" — "+(mine.toolId==="pdf-delete"?"marked for deletion.":"selected.")+" Faint scans can read as blank; check the thumbnails before running.";
  }catch(e){
    var foot2=$("spFoot");if(foot2)foot2.innerHTML='<span class="sp-err">Blank scan failed: '+esc(e.message||String(e))+"</span>";
  }finally{if(btn){btn.disabled=false;btn.textContent=old;}}
}
function spB1WireToolbar(){
  Array.prototype.forEach.call(document.querySelectorAll("[data-spb1-act]"),function(b){
    b.addEventListener("click",function(){spB1Shortcut(b.getAttribute("data-spb1-act"),b);});
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-spb1-zoom]"),function(b){
    b.addEventListener("click",function(){
      if(!SP2)return;
      SP2.gridZoom=Math.max(84,Math.min(240,(SP2.gridZoom||118)+parseInt(b.getAttribute("data-spb1-zoom"),10)*22));
      spB1ApplyZoom();
    });
  });
  spB1ApplyZoom();
}
/* Compress side-by-side preview: original vs a simulated re-encode of
   the same page at the chosen level, with page navigation and zoom.
   The simulation is labelled as such; the run itself may pick the
   lossless result instead if that is smaller. */
function spB1CompLevel(){
  var radio=document.querySelector('input[name="fpCompMode"]:checked');
  var cmode=radio?radio.value:"ebook";
  if(cmode==="lossless")return {cmode:cmode,label:"Lossless (identical pages)"};
  if(cmode==="screen")return {cmode:cmode,dpi:100,jq:0.55,label:"Screen · 100 DPI"};
  if(cmode==="print")return {cmode:cmode,dpi:220,jq:0.85,label:"Press quality · 220 DPI"};
  if(cmode==="target"){
    var preset=document.querySelector('input[name="fpCompPreset"]:checked');
    var target=SPB1.sizeTargetBytes(($("fpCompTarget")&&$("fpCompTarget").value)||"",($("fpCompUnit")&&$("fpCompUnit").value)||"MB",preset?preset.value:"custom");
    var ratio=SP2&&SP2.file&&target?target/SP2.file.size:0.5;
    var step=ratio>=0.8?[220,0.85]:ratio>=0.5?[150,0.72]:ratio>=0.3?[100,0.55]:[72,0.45];
    return {cmode:cmode,dpi:step[0],jq:step[1],target:target,
      label:"Target "+(target?SPB1.sizeLabel(target):"—")+" (preview simulates "+step[0]+" DPI; the run searches levels until it fits)"};
  }
  return {cmode:"ebook",dpi:150,jq:0.72,label:"Balanced · 150 DPI"};
}
async function spB1CompPreview(){
  var box=$("spB1Comp");if(!box||!SP2||SP2.toolId!=="pdf-compress"||SP2.failed||SP2.loading)return;
  var mine=SP2,token=(mine._compToken=(mine._compToken||0)+1);
  var page=Math.max(1,Math.min(mine.pages||1,mine.compPage||1));mine.compPage=page;
  var zoom=mine.compZoom||100,level=spB1CompLevel();
  var head=box.querySelector(".sp-b1-comp-head"),body=box.querySelector(".sp-b1-comp-body");
  if(head)head.innerHTML='<button type="button" class="act2 sp-mini" data-spb1-cpage="-1" '+(page<=1?"disabled":"")+'>← Prev page</button>'
    +'<span class="mono" style="font-size:.8rem">Page '+page+" of "+mine.pages+"</span>"
    +'<button type="button" class="act2 sp-mini" data-spb1-cpage="1" '+(page>=mine.pages?"disabled":"")+'>Next page →</button>'
    +'<span style="flex:1"></span><span class="mono" style="font-size:.8rem">Zoom</span>'
    +[50,100,150,200].map(function(z){return '<button type="button" class="act2 sp-mini" data-spb1-czoom="'+z+'" aria-pressed="'+(z===zoom)+'">'+z+"%</button>";}).join("");
  Array.prototype.forEach.call(box.querySelectorAll("[data-spb1-cpage]"),function(b){
    b.addEventListener("click",function(){mine.compPage=page+parseInt(b.getAttribute("data-spb1-cpage"),10);spB1CompPreview();});
  });
  Array.prototype.forEach.call(box.querySelectorAll("[data-spb1-czoom]"),function(b){
    b.addEventListener("click",function(){mine.compZoom=parseInt(b.getAttribute("data-spb1-czoom"),10);spB1CompPreview();});
  });
  if(typeof pdfjsLib==="undefined"){if(body)body.innerHTML='<p class="sp-prev-note">Preview unavailable — PDF.js did not load.</p>';return;}
  try{
    ensurePdfJsWorker();
    var ab=await mine.file.arrayBuffer();
    var doc=await pdfjsLib.getDocument({data:ab.slice(0)}).promise;
    try{
      var pg=await doc.getPage(page);
      async function render(scale,jq){
        var vp=pg.getViewport({scale:scale});
        var cv=document.createElement("canvas");
        cv.width=Math.max(1,Math.round(vp.width));cv.height=Math.max(1,Math.round(vp.height));
        var ctx=cv.getContext("2d");ctx.fillStyle="#ffffff";ctx.fillRect(0,0,cv.width,cv.height);
        await pg.render({canvasContext:ctx,viewport:vp}).promise;
        if(jq==null)return {url:cv.toDataURL("image/png"),bytes:0};
        var blob=await new Promise(function(res){cv.toBlob(res,"image/jpeg",jq);});
        return {url:URL.createObjectURL(blob),bytes:blob?blob.size:0};
      }
      var orig=await render(2,null);
      var sim=level.dpi?await render(level.dpi/72,level.jq):orig;
      if(SP2!==mine||mine._compToken!==token)return;
      var w=Math.round(320*zoom/100);
      body.innerHTML='<div style="display:flex;flex-wrap:wrap;gap:12px;overflow-x:auto">'
        +'<figure style="margin:0"><figcaption class="mono" style="font-size:.78rem;margin-bottom:4px">Original · page '+page+'</figcaption>'
        +'<img src="'+orig.url+'" alt="Original page '+page+'" style="width:'+w+'px;max-width:none;border:1px solid var(--line);border-radius:8px;background:#fff"></figure>'
        +'<figure style="margin:0"><figcaption class="mono" style="font-size:.78rem;margin-bottom:4px">Compressed preview · '+esc(level.label)+(sim.bytes?" · this page ≈ "+fmtBytes(sim.bytes):"")+'</figcaption>'
        +'<img src="'+sim.url+'" alt="Compressed preview of page '+page+'" style="width:'+w+'px;max-width:none;border:1px solid var(--line);border-radius:8px;background:#fff"></figure></div>'
        +'<p class="sp-prev-note">Preview only: the download is built when you press Compress PDF, and the lossless copy wins automatically if it is smaller. Re-encoded pages lose selectable text.</p>';
    }finally{try{doc.destroy();}catch(e){}}
  }catch(e){
    if(body&&SP2===mine)body.innerHTML='<p class="sp-prev-note">Could not preview this PDF ('+esc(e.message||String(e))+'). You can still try compressing below.</p>';
  }
}
/* Split-by-size live preview: exact packing measured by building trial
   parts with pdf-lib, same algorithm as the run. Capped so a huge file
   cannot hang the tab; the cap is stated, not hidden. */
function spB1SizeTarget(){
  return SPB1.sizeTargetBytes(($("fpText")&&$("fpText").value)||"",($("fpUnit")&&$("fpUnit").value)||"MB",
    ($("fpPreset")&&$("fpPreset").value)||"custom");
}
function spB1SizePreview(){
  var box=$("spB1SizePrev");if(!box||!SP2||SP2.toolId!=="pdf-split-size"||SP2.failed||SP2.loading)return;
  var mine=SP2,target=spB1SizeTarget();
  clearTimeout(mine._sizeTimer);
  if(!target){box.innerHTML='<p class="sp-prev-note">Type a target size (or pick a preset) to preview the parts.</p>';return;}
  if(mine.pages>300){box.innerHTML='<p class="sp-prev-note">Live preview is capped at 300 pages so the tab stays responsive — the run itself still packs every page under '+SPB1.sizeLabel(target)+'.</p>';return;}
  box.innerHTML='<p class="sp-prev-note">Measuring parts under '+SPB1.sizeLabel(target)+'…</p>';
  mine._sizeTimer=setTimeout(async function(){
    var token=(mine._sizeToken=(mine._sizeToken||0)+1);
    try{
      var doc=await loadPdfForEdit(mine.file);
      async function build(idxs){
        var nd=await PDFLib.PDFDocument.create();
        var cps=await nd.copyPages(doc,idxs);cps.forEach(function(p){nd.addPage(p);});
        return (await nd.save()).length;
      }
      var groups=[],cur=[],sizes=[],over=[];
      for(var i=0;i<doc.getPageCount();i++){
        var trial=cur.concat([i]),tb=await build(trial);
        if(tb<=target||!cur.length){cur=trial;if(tb>target)over.push(i+1);}
        else{groups.push(cur);sizes.push(await build(cur));cur=[i];
          if(await build(cur)>target)over.push(i+1);}
      }
      if(cur.length){groups.push(cur);sizes.push(await build(cur));}
      if(SP2!==mine||mine._sizeToken!==token)return;
      box.innerHTML='<p class="sp-prev-note"><strong>You will get '+groups.length+(groups.length===1?" part":" parts")+'</strong> under '+SPB1.sizeLabel(target)+' each (measured, not estimated):</p><ul class="sp-out-list">'
        +groups.slice(0,12).map(function(g,i){
            return "<li>Part "+(i+1)+" — pages "+(g[0]+1)+"–"+(g[g.length-1]+1)+" · "+fmtBytes(sizes[i])+(sizes[i]>target?' <strong>over target (single page)</strong>':"")+"</li>";
          }).join("")
        +(groups.length>12?"<li>…and "+(groups.length-12)+" more parts</li>":"")+"</ul>"
        +(over.length?'<p class="sp-prev-note">Page(s) '+over.join(", ")+" alone exceed the target and ship as their own part.</p>":"");
    }catch(e){
      if(SP2===mine)box.innerHTML='<p class="sp-prev-note">Preview failed ('+esc(e.message||String(e))+') — the run will report the same problem plainly.</p>';
    }
  },350);
}
function sp2RenderShell(){
  var box=$("spPreview");if(!box||!SP2)return;
  box.hidden=false;
  var html=sp2HeadHTML()+'<p class="sp-prev-note">'+esc(sp2NoteText())+'</p>';
  if(!SP2.failed&&!SP2.loading){
    if(SP2_GRID[SP2.toolId]){
      html+=spB1GridToolbarHTML();
      html+='<div class="sp-grid" id="spGrid"></div>';
      if(SP2.pages>SP2_CAP)html+='<p class="sp-prev-note">Showing the first '+SP2_CAP+' of '+SP2.pages+' pages — the options below still cover every page'+(SP2.toolId==="pdf-split"?' (in Pick mode, type page numbers like 80, 90-92 in the Pages box to pick pages past the grid)':"")+'.</p>';
      html+='<div class="sp-prev-foot" id="spFoot" role="status" aria-live="polite"></div>';
    }else if(SP2.toolId==="pdf-compress"){
      html+='<div id="spB1Comp"><div class="sp-b1-comp-head" style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:8px 0"></div><div class="sp-b1-comp-body"><p class="sp-prev-note">Building side-by-side preview…</p></div></div>';
    }else if(typeof sp5IsPlace==="function"&&sp5IsPlace()&&SP5){
      html+=sp5ShellHTML();
    }else{
      html+='<div class="sp-single"><div class="sp-single-thumb" id="spSingleThumb"><img data-sp-thumb="1" alt="First page of '+esc(SP2.file.name)+'"><span class="sp-overlay" id="spOverlay"></span></div><div class="sp-single-meta" id="spSingleMeta"></div></div>';
      if(SP2.toolId==="pdf-split-size")html+='<div id="spB1SizePrev"></div>';
      if(typeof sp5SlotHTML==="function")html+=sp5SlotHTML();
    }
  }
  box.innerHTML=html;
  if(!SP2.failed&&!SP2.loading){
    if(SP2_GRID[SP2.toolId]){sp2BuildGrid();spB1WireToolbar();}
    else if(SP2.toolId==="pdf-compress")spB1CompPreview();
    else if(typeof sp5IsPlace==="function"&&sp5IsPlace()&&SP5)sp5WireShell();
    else sp2RenderOverlay();
    if(SP2.toolId==="pdf-split-size")spB1SizePreview();
  }
}
function sp2CardHTML(pageNum){
  var id=SP2.toolId;
  var controls="";
  if(id==="pdf-reorder")controls='<span class="sp-card-btns"><button type="button" class="act2 sp-mini" data-sp-move="-1" aria-label="Move page '+pageNum+' earlier">←</button><button type="button" class="act2 sp-mini" data-sp-move="1" aria-label="Move page '+pageNum+' later">→</button></span>';
  if(id==="pdf-rotate")controls='<span class="sp-card-btns"><button type="button" class="act2 sp-mini" data-sp-rot="1" aria-label="Rotate page '+pageNum+' 90 degrees">↻ Turn</button></span>';
  if(id==="pdf-split")controls='<span class="sp-card-btns"><button type="button" class="act2 sp-mini" data-sp-cut="1" aria-pressed="false" aria-label="Cut after page '+pageNum+'">\u2702 Cut after</button></span>';
  var tapLabel=id==="pdf-delete"?"Mark page "+pageNum+" for deletion":id==="pdf-extract-pages"?"Select page "+pageNum+" to extract":id==="pdf-split"?"Select page "+pageNum+" (Pick / range modes)":"";
  return '<div class="sp-card" data-sp-page="'+pageNum+'"'+(tapLabel?' role="button" tabindex="0" aria-pressed="false" aria-label="'+tapLabel+'"':"")+(id==="pdf-reorder"?' draggable="true"':"")+'>'
    +'<span class="sp-thumb"><img data-sp-thumb="'+pageNum+'" alt="Page '+pageNum+'"><span class="sp-badge sp-badge-page">Page '+pageNum+'</span><span class="sp-badge sp-badge-state" hidden></span></span>'
    +controls+'</div>';
}
function sp2BuildGrid(){
  var grid=$("spGrid");if(!grid||!SP2)return;
  var count=Math.min(SP2.pages,SP2_CAP),html="";
  var order=(SP2.toolId==="pdf-reorder"&&SP2.order)?SP2.order:sp2Identity(SP2.pages);
  for(var i=0;i<count;i++)html+=sp2CardHTML(order[i]);
  grid.innerHTML=html;
  Array.prototype.forEach.call(grid.querySelectorAll(".sp-card"),function(card){
    var pageNum=parseInt(card.getAttribute("data-sp-page"),10);
    if(SP2.thumbs[pageNum]){
      var img=card.querySelector("img");img.src=SP2.thumbs[pageNum];img.classList.add("on");
    }
    if(SP2.toolId==="pdf-delete"||SP2.toolId==="pdf-extract-pages"||SP2.toolId==="pdf-split"){
      var tapCard=function(e){
        if(e&&e.target&&e.target.closest&&e.target.closest("[data-sp-cut]"))return;
        if(SP2.toolId==="pdf-split"){
          var smode=(($("fpSplitMode")&&$("fpSplitMode").value)||"range");
          if(smode!=="pick"&&smode!=="range")return;
          if(SP2.del[pageNum])delete SP2.del[pageNum];else SP2.del[pageNum]=1;
          var inp=$("fpPages");
          if(inp&&(smode==="range"||smode==="pick")){SP2._syncing=true;inp.value=spCompactPages(Object.keys(SP2.del).map(Number).sort(function(a,b){return a-b;}));SP2._syncing=false;}
          sp2RenderGridState();sp2RenderSplit();spSyncCtas();return;
        }
        sp2ToggleDelete(pageNum);
      };
      card.addEventListener("click",tapCard);
      card.addEventListener("keydown",function(e){
        if(e.key==="Enter"||e.key===" "){e.preventDefault();tapCard(e);}
      });
    }
    Array.prototype.forEach.call(card.querySelectorAll("[data-sp-move]"),function(b){
      b.addEventListener("click",function(){sp2Move(pageNum,parseInt(b.getAttribute("data-sp-move"),10));});
    });
    Array.prototype.forEach.call(card.querySelectorAll("[data-sp-rot]"),function(b){
      b.addEventListener("click",function(){
        SP2.rot[pageNum]=((SP2.rot[pageNum]||0)+90)%360;
        sp2RenderGridState();spSyncCtas();
      });
    });
    Array.prototype.forEach.call(card.querySelectorAll("[data-sp-cut]"),function(b){
      b.addEventListener("click",function(){sp3ToggleCut(pageNum);});
    });
    if(SP2.toolId==="pdf-reorder"){
      card.addEventListener("dragstart",function(e){
        SP2._dragPage=pageNum;card.classList.add("dragging");
        try{e.dataTransfer.effectAllowed="move";e.dataTransfer.setData("text/plain",String(pageNum));}catch(err){}
      });
      card.addEventListener("dragend",function(){card.classList.remove("dragging");SP2._dragPage=null;});
      card.addEventListener("dragover",function(e){e.preventDefault();card.classList.add("drop-target");});
      card.addEventListener("dragleave",function(){card.classList.remove("drop-target");});
      window.addEventListener("dragover",function(e){if(card.offsetParent!==null)e.preventDefault();});
  window.addEventListener("drop",function(e){if(card.offsetParent!==null&&e.target!==card&&!(card.contains&&card.contains(e.target))){var wf=e.dataTransfer&&e.dataTransfer.files;if(wf&&wf.length){e.preventDefault();homeRouteFiles(wf);}}});
  card.addEventListener("drop",function(e){
        e.preventDefault();card.classList.remove("drop-target");
        var from=SP2._dragPage;if(!from||from===pageNum)return;
        var order2=SP2.order.slice();
        order2.splice(order2.indexOf(from),1);
        order2.splice(order2.indexOf(pageNum),0,from);
        SP2.order=order2;SP2.textErr=null;
        sp2SyncOrderText();sp2RenderGridState();spSyncCtas();
      });
    }
  });
  sp2RenderGridState();
  if(SP2.toolId==="pdf-split")sp2RenderSplit();
}
/* Cut points (Batch 3): clicking \u2702 Cut after page N switches to
   Custom mode and writes the contiguous ranges the cuts make, so the
   typed box, the live list and the run always agree. */
function sp3ToggleCut(pageNum){
  if(!SP2||!SP2.pages)return;
  if(pageNum>=SP2.pages)return;
  SP2.cuts=SP2.cuts||{};
  if(SP2.cuts[pageNum])delete SP2.cuts[pageNum];else SP2.cuts[pageNum]=1;
  var modeEl=$("fpSplitMode");if(modeEl)modeEl.value="custom";
  var cuts=Object.keys(SP2.cuts).map(Number).sort(function(a,b){return a-b;});
  var ranges=[],start=1;
  cuts.forEach(function(c){ranges.push(start===c?String(c):start+"-"+c);start=c+1;});
  ranges.push(start===SP2.pages?String(SP2.pages):start+"-"+SP2.pages);
  var inp=$("fpPages");
  if(inp){SP2._syncing=true;inp.value=ranges.join(",");SP2._syncing=false;}
  sp2RenderSplit();spSyncCtas();
}
function sp3PaintCuts(){
  var grid=$("spGrid");if(!grid||!SP2)return;
  var cuts=SP2.cuts||{};
  Array.prototype.forEach.call(grid.querySelectorAll("[data-sp-cut]"),function(b){
    var card=b.closest?b.closest(".sp-card"):null;
    var pageNum=card?parseInt(card.getAttribute("data-sp-page"),10):0;
    var on=!!cuts[pageNum];
    b.setAttribute("aria-pressed",on?"true":"false");
    b.textContent=on?"\u2702 Cut here \u2713":"\u2702 Cut after";
    if(card)card.classList.toggle("sp-cut-after",on);
  });
}
function sp2ToggleDelete(pageNum){
  if(SP2.del[pageNum])delete SP2.del[pageNum];else SP2.del[pageNum]=1;
  SP2.textErr=null;
  var marked=Object.keys(SP2.del).map(Number).sort(function(a,b){return a-b;});
  var inp=$("fpPages");
  if(inp){SP2._syncing=true;inp.value=spCompactPages(marked);SP2._syncing=false;}
  sp2RenderGridState();spSyncCtas();
}
function sp2Move(pageNum,dir){
  var order=SP2.order.slice(),i=order.indexOf(pageNum),j=i+dir;
  if(j<0||j>=order.length)return;
  order[i]=order[j];order[j]=pageNum;
  SP2.order=order;SP2.textErr=null;
  sp2SyncOrderText();sp2RenderGridState();spSyncCtas();
}
function sp2SyncOrderText(){
  var inp=$("fpPages");if(!inp||!SP2.order)return;
  var changed=SP2.order.some(function(p,i){return p!==i+1;});
  SP2._syncing=true;inp.value=changed?SP2.order.join(","):"";SP2._syncing=false;
}
/* Refresh card states (marks, badges, order) without re-rendering thumbs. */
function sp2RenderGridState(){
  var grid=$("spGrid"),foot=$("spFoot");
  if(!grid||!SP2)return;
  if(SP2.toolId==="pdf-reorder"&&SP2.order){
    SP2.order.slice(0,SP2_CAP).forEach(function(pageNum){
      var card=grid.querySelector('[data-sp-page="'+pageNum+'"]');
      if(card)grid.appendChild(card);
    });
  }
  Array.prototype.forEach.call(grid.querySelectorAll(".sp-card"),function(card){
    var pageNum=parseInt(card.getAttribute("data-sp-page"),10);
    var badge=card.querySelector(".sp-badge-state");
    var img=card.querySelector("img");
    card.classList.remove("marked","dimmed");
    if(badge){badge.hidden=true;badge.textContent="";}
    if(img){img.style.transform="";img.style.maxWidth="";img.style.maxHeight="";}
    if((SP2.toolId==="pdf-delete"||SP2.toolId==="pdf-extract-pages"||SP2.toolId==="pdf-split")&&SP2.del[pageNum]){
      card.classList.add("marked");
      card.setAttribute("aria-pressed","true");
      if(badge){badge.hidden=false;badge.textContent=SP2.toolId==="pdf-delete"?"✕ Delete":"✓ Picked";}
    }else if(SP2.toolId==="pdf-delete"||SP2.toolId==="pdf-extract-pages"||SP2.toolId==="pdf-split"){
      card.setAttribute("aria-pressed","false");
    }
    if(SP2.toolId==="pdf-rotate"){
      var ang=SP2.rot[pageNum]||0;
      if(ang&&img){
        img.style.transform="rotate("+ang+"deg)";
        if(ang%180!==0){img.style.maxWidth="118px";img.style.maxHeight="92px";}
      }
      if(ang&&badge){badge.hidden=false;badge.textContent=ang+"°";}
    }
    if(SP2.toolId==="pdf-reorder"&&SP2.order){
      var pos=SP2.order.indexOf(pageNum)+1;
      var pageBadge=card.querySelector(".sp-badge-page");
      if(pageBadge)pageBadge.textContent="Page "+pageNum+" · #"+pos;
    }
  });
  if(foot){
    if(SP2.textErr)foot.innerHTML='<span class="sp-err">'+esc(SP2.textErr)+'</span>';
    else if(SP2.toolId==="pdf-delete"){
      var marked=Object.keys(SP2.del).length;
      foot.textContent=marked?marked+" of "+SP2.pages+" pages marked for deletion — "+(SP2.pages-marked)+" will remain.":"No pages marked yet.";
    }else if(SP2.toolId==="pdf-extract-pages"){
      var picked=Object.keys(SP2.del).length;
      foot.textContent=picked?picked+" of "+SP2.pages+" pages selected to extract.":"No pages selected yet — tap pages or use a shortcut above.";
    }else if(SP2.toolId==="pdf-reorder"){
      var changed=SP2.order&&(SP2.order.length!==SP2.pages||SP2.order.some(function(p,i){return p!==i+1;}));
      foot.textContent=changed?"New order: "+SP2.order.join(", "):"Pages are in their original order.";
    }else if(SP2.toolId==="pdf-rotate"){
      var turned=Object.keys(SP2.rot).filter(function(k){return SP2.rot[k]%360!==0;}).length;
      foot.textContent=turned?turned+" of "+SP2.pages+" pages will be turned.":"No pages turned yet.";
    }
  }
}
/* Split plan: the single source for both the live preview and the run,
   so what the list promises is exactly what downloads. */
function sp2SplitPlan(){
  if(!SP2||!SP2.pages)return null;
  var total=SP2.pages,base=spBaseName(SP2.file.name);
  var smode=(($("fpSplitMode")&&$("fpSplitMode").value)||"range");
  var spec=(($("fpPages")&&$("fpPages").value)||"").trim();
  var parts=[];
  function part(pages){
    var fallback=base+"-pages-"+spCompactPages(pages)+".pdf";
    var key=pages.join(",");
    var custom=(SP2._partNames&&SP2._partNames[key])||"";
    parts.push({pages:pages,name:SPB2.splitPartName(custom,fallback),key:key});
  }
  if(smode==="pick"){
    var picked=Object.keys(SP2.del||{}).map(Number).sort(function(a,b){return a-b;});
    if(spec){
      var parsedPick=spParsePages(spec,total);
      if(parsedPick.error)return {error:parsedPick.error};
      picked=parsedPick.pages.slice().sort(function(a,b){return a-b;});
    }
    if(!picked.length)return {error:"Tap the pages you want, type them in the Pages box (like 80, 90-92), or use Select odd / even / blank above — Pick mode makes a file from exactly those pages."};
    var pickOut=(($("fpPickOut")&&$("fpPickOut").value)||"one");
    if(pickOut==="each")picked.forEach(function(pg){part([pg]);});
    else part(picked);
    return {mode:smode,parts:parts,cta:pickOut==="each"?"Extract "+picked.length+" files":"Extract "+spPageWord(picked.length)};
  }
  if(smode==="bysize"||smode==="bybookmark"||smode==="bytext"){
    if(smode==="bysize"){
      var tgt=SPB1.sizeTargetBytes(($("fpSplitSize")&&$("fpSplitSize").value)||"",($("fpSplitUnit")&&$("fpSplitUnit").value)||"MB",($("fpSplitPreset")&&$("fpSplitPreset").value)||"custom");
      if(!tgt)return {error:"Type a target size per part (or pick a preset) in the variant options below."};
      return {mode:smode,variant:true,parts:[],cta:"Split by size (under "+SPB1.sizeLabel(tgt)+" each)",
        note:"Parts are packed page by page so each stays under "+SPB1.sizeLabel(tgt)+"; a single page over the target ships alone and is flagged. You get each part plus a ZIP of all of them."};
    }
    if(smode==="bybookmark"){
      var lvl=(($("fpSplitLevel")&&$("fpSplitLevel").value)||"1");
      return {mode:smode,variant:true,parts:[],cta:"Split at bookmarks",
        note:"Cut at "+(lvl==="1"?"top-level bookmarks":lvl==="2"?"bookmarks down to level 2":"bookmarks at every level")+", one named PDF per section, each downloadable plus a ZIP. If this PDF has no bookmarks, the run says so plainly."};
    }
    var terms=SPB1.parseTerms(($("fpSplitText")&&$("fpSplitText").value)||"");
    if(!terms.length)return {error:"Type the text to split on in the variant options below (comma-separated for several terms)."};
    var tmode=(($("fpSplitTextMode")&&$("fpSplitTextMode").value)||"extract");
    return {mode:smode,variant:true,parts:[],cta:tmode==="atmatch"?"Split at each match":"Extract matching pages",
      note:tmode==="atmatch"?"A new file starts on every page containing "+terms.map(function(x){return "“"+x+"”";}).join(" or ")+", running until the next match. Each part downloads on its own, plus a ZIP."
        :"Only pages containing "+terms.map(function(x){return "“"+x+"”";}).join(" or ")+" are kept, in one PDF (or one per page, per the variant options)."};
  }
  if(smode==="range"){
    if(!spec)return {error:"Type the pages to extract, like 1-3,5."};
    var parsed=spParsePages(spec,total);
    if(parsed.error)return {error:parsed.error};
    if(!parsed.pages.length)return {error:"Type the pages to extract, like 1-3,5."};
    part(parsed.pages);
    return {mode:smode,parts:parts,cta:"Extract "+spPageWord(parsed.pages.length)};
  }
  if(smode==="custom"){
    if(!spec)return {error:"Type the ranges to make, like 1-3,5,8-10 — each range becomes its own file. Or click \u2702 Cut after on the pages above."};
    var toks=spec.split(","),seenName={};
    for(var ti=0;ti<toks.length;ti++){
      var tok=toks[ti].trim();if(!tok)continue;
      var tp=spParsePages(tok,total);
      if(tp.error)return {error:tp.error};
      if(!tp.pages.length)return {error:"\u201c"+tok+"\u201d has no pages in it."};
      var nm=base+"-pages-"+spCompactPages(tp.pages)+".pdf";
      if(seenName[nm])return {error:"\u201c"+tok+"\u201d makes the same file twice ("+nm+") — remove the duplicate range."};
      seenName[nm]=1;
      parts.push({pages:tp.pages,name:SPB2.splitPartName((SP2._partNames&&SP2._partNames[tp.pages.join(",")])||"",nm),key:tp.pages.join(",")});
    }
    if(!parts.length)return {error:"Type the ranges to make, like 1-3,5,8-10 — each range becomes its own file."};
    return {mode:smode,parts:parts,cta:"Split into "+parts.length+(parts.length===1?" file":" files")};
  }
  if(smode==="equal"){
    if(!/^\d+$/.test(spec))return {error:"Type how many equal parts to make, like 3."};
    var nParts=parseInt(spec,10);
    if(nParts<2)return {error:"Equal parts needs at least 2 — for one file, use Extract a page range."};
    if(nParts>total)return {error:"This PDF has "+spPageWord(total)+", so it cannot make "+nParts+" parts — every part needs at least one page."};
    var baseSize=Math.floor(total/nParts),extra=total%nParts,at=1;
    for(var pi=0;pi<nParts;pi++){
      var sz=baseSize+(pi<extra?1:0),grpE=[];
      for(var qe=0;qe<sz;qe++)grpE.push(at++);
      part(grpE);
    }
    return {mode:smode,parts:parts,cta:"Split into "+nParts+" files"};
  }
  if(smode==="each"){
    for(var i=1;i<=total;i++)part([i]);
    return {mode:smode,parts:parts,cta:"Split into "+total+" files"};
  }
  if(smode==="halves"){
    if(total<2)return {error:"This PDF has only one page — there is nothing to split."};
    var cutPct=parseFloat(($("fpHalfCut")&&$("fpHalfCut").value)||"50");
    var half=SPB2.halfCut(total,isNaN(cutPct)?50:cutPct);
    part(sp2Identity(half));
    var rest=[];for(var h=half+1;h<=total;h++)rest.push(h);
    part(rest);
    if((($("fpHalfOrder")&&$("fpHalfOrder").value)||"normal")==="reverse")parts.reverse();
    return {mode:smode,parts:parts,cta:"Split into 2 files (cut after page "+half+" of "+total+")"};
  }
  /* chunks */
  if(!/^\d+$/.test(spec))return {error:"Type how many pages each part should hold, like 2."};
  var per=parseInt(spec,10);
  if(per<1||per>total)return {error:"Pages per part must be between 1 and "+total+" for this PDF."};
  for(var s=1;s<=total;s+=per){
    var grp=[];for(var q=s;q<Math.min(total,s+per-1)+1;q++)grp.push(q);
    part(grp);
  }
  return {mode:smode,parts:parts,cta:"Split into "+parts.length+(parts.length===1?" file":" files")};
}
/* Live match preview for Split by-text / by-bookmark: counts and page
   lists from the actual file, so a wrong term or level shows before
   the run. Page texts / outline are cached per chosen file; preview
   reads at most 300 pages and says so. */
function sp2VariantPreview(smode){
  if(!SP2||!SP2.file||(smode!=="bytext"&&smode!=="bybookmark"))return;
  var mine=SP2,token=(mine._varToken=(mine._varToken||0)+1);
  clearTimeout(mine._varTimer);
  mine._varTimer=setTimeout(async function(){
    var host=$("spVariantPrev");
    if(SP2!==mine||mine._varToken!==token||!host)return;
    if(typeof pdfjsLib==="undefined"){host.innerHTML='<p class="sp-prev-note">Match preview unavailable — PDF.js did not load. The run will still search.</p>';return;}
    try{
      ensurePdfJsWorker();
      if(!mine._varDoc){
        var ab=await mine.file.arrayBuffer();
        mine._varDoc=await pdfjsLib.getDocument({data:ab.slice(0)}).promise;
      }
      var pdf=mine._varDoc,cap=Math.min(pdf.numPages,300),capNote=pdf.numPages>300?" (preview reads the first 300 of "+pdf.numPages+" pages; the run covers all)":"";
      var html="";
      if(smode==="bytext"){
        var terms=SPB1.parseTerms(($("fpSplitText")&&$("fpSplitText").value)||"");
        if(!terms.length){host.innerHTML="";return;}
        if(!mine._varTexts){
          mine._varTexts=[];
          for(var p=1;p<=cap;p++){
            var pg=await pdf.getPage(p),tc=await pg.getTextContent();
            mine._varTexts.push(tc.items.map(function(it){return it.str;}).join(" "));
          }
        }
        var matched=SPB1.matchPages(mine._varTexts,terms,{
          regex:!!($("fpSplitTextRegex")&&$("fpSplitTextRegex").checked),
          caseSensitive:!!($("fpSplitTextCase")&&$("fpSplitTextCase").checked)});
        if(matched.error)html='<p class="sp-prev-note"><strong>Preview:</strong> '+esc(matched.error)+'</p>';
        else if(!matched.hits.length)html='<p class="sp-prev-note"><strong>Preview: no page matches</strong> '+terms.map(function(x){return "“"+esc(x)+"”";}).join(" or ")+capNote+'. Check the spelling before running.</p>';
        else{
          var tmode=(($("fpSplitTextMode")&&$("fpSplitTextMode").value)||"extract");
          var partsN=tmode==="atmatch"?SPB1.textSections(matched.hits,pdf.numPages,(($("fpSplitTextPre")&&$("fpSplitTextPre").value)||"keep")).length:1;
          html='<p class="sp-prev-note"><strong>Preview: '+matched.hits.length+' matching page(s)</strong> — page '+matched.hits.slice(0,40).join(", ")+(matched.hits.length>40?", …":"")+capNote
            +(tmode==="atmatch"?'. Split at each match makes '+partsN+' file(s).':'. Extract keeps those pages.')+'</p>';
        }
      }else{
        var outline=null;try{outline=await pdf.getOutline();}catch(eO){}
        if(!outline||!outline.length){
          html='<p class="sp-prev-note"><strong>Preview: this PDF has no bookmarks</strong> (no document outline), so split-by-bookmarks cannot run on it. Split by text search or page ranges instead.</p>';
        }else{
          async function resolve(items){
            var out=[];
            for(var i=0;i<(items||[]).length;i++){
              var it=items[i],dest=it.dest,pIdx=-1;
              try{
                if(typeof dest==="string")dest=await pdf.getDestination(dest);
                if(Array.isArray(dest)&&dest[0])pIdx=await pdf.getPageIndex(dest[0]);
              }catch(eD){}
              out.push({title:String(it.title||"Section").trim()||"Section",page:pIdx,children:await resolve(it.items)});
            }
            return out;
          }
          var lvl=(($("fpSplitLevel")&&$("fpSplitLevel").value)||"1");
          var marks=SPB1.flattenOutline(await resolve(outline),lvl==="all"?99:parseInt(lvl,10)||1);
          var specs=SPB1.bookmarkParts(marks,pdf.numPages,(($("fpSplitPreBookmark")&&$("fpSplitPreBookmark").value)||"keep"));
          if(!specs.length)html='<p class="sp-prev-note"><strong>Preview: no bookmark at this level lands on a page.</strong> Try a deeper level.</p>';
          else html='<p class="sp-prev-note"><strong>Preview: '+specs.length+' section(s)</strong> — '
            +specs.slice(0,12).map(function(s){return esc(s.title)+" (pages "+spCompactPages(s.pages)+")";}).join(" · ")
            +(specs.length>12?" · …and "+(specs.length-12)+" more":"")+'</p>';
        }
      }
      if(SP2===mine&&mine._varToken===token){var host2=$("spVariantPrev");if(host2)host2.innerHTML=html;}
    }catch(e){
      if(SP2===mine&&mine._varToken===token){var host3=$("spVariantPrev");if(host3)host3.innerHTML='<p class="sp-prev-note">Match preview failed ('+esc(e.message||String(e))+') — the run will report the same problem plainly.</p>';}
    }
  },350);
}
function sp2RenderSplit(){
  if(!SP2||SP2.toolId!=="pdf-split"||!SP2.pages)return;
  var smode=(($("fpSplitMode")&&$("fpSplitMode").value)||"range");
  var inp=$("fpPages"),lbl=document.querySelector('label[for="fpPages"]');
  if(inp){
    var needsInput=(smode==="range"||smode==="chunks"||smode==="custom"||smode==="equal"||smode==="pick");
    inp.disabled=!needsInput;
    if(lbl)lbl.textContent=smode==="chunks"?"Pages in each part":smode==="equal"?"Number of equal parts":smode==="custom"?"Ranges — one file each (e.g. 1-3,5,8-10)":smode==="pick"?"Pages to pick — tap above or type (e.g. 80, 90-92)":(smode==="range"?"Pages to extract — type, or tap pages above (e.g. 1-3,5)":"Pages — not needed for this mode, use the variant options below");
    if(SP2._splitMode!==smode){
      if(smode==="pick"){SP2._syncing=true;inp.value=spCompactPages(Object.keys(SP2.del||{}).map(Number).sort(function(a,b){return a-b;}));SP2._syncing=false;}
      SP2._splitMode=smode;
    }
    if((smode==="range"||smode==="pick")&&inp.value.trim()){
      var parsedR=spParsePages(inp.value.trim(),SP2.pages);
      if(!parsedR.error){SP2.del={};parsedR.pages.forEach(function(pg){SP2.del[pg]=1;});}
    }
    if(smode==="pick"&&!inp.value.trim()&&SP2._pickTyped){SP2.del={};}
    SP2._pickTyped=(smode==="pick");
    if((smode==="chunks"||smode==="equal")&&!/^\d+$/.test(inp.value.trim())){SP2._syncing=true;inp.value=smode==="equal"?"3":"2";SP2._syncing=false;}
    if(smode==="custom"&&/^\d+$/.test(inp.value.trim())&&SP2._wasNum){SP2._syncing=true;inp.value="1-3,4-6";SP2._syncing=false;}
    if(smode==="range"&&/^\d+$/.test(inp.value.trim())&&SP2._wasNum){SP2._syncing=true;inp.value="1-3";SP2._syncing=false;}
  }
  SP2._wasNum=(smode==="chunks"||smode==="equal");
  if(smode!=="custom"&&SP2.cuts&&Object.keys(SP2.cuts).length){SP2.cuts={};}
  sp3PaintCuts();
  var plan=sp2SplitPlan();
  var grid=$("spGrid"),foot=$("spFoot");
  if(grid){
    var partOf={};
    if(plan&&plan.parts)plan.parts.forEach(function(p,idx){p.pages.forEach(function(pg){partOf[pg]=idx+1;});});
    Array.prototype.forEach.call(grid.querySelectorAll(".sp-card"),function(card){
      var pageNum=parseInt(card.getAttribute("data-sp-page"),10);
      var badge=card.querySelector(".sp-badge-state");
      card.classList.toggle("dimmed",!!(plan&&plan.parts&&plan.parts.length&&!partOf[pageNum]));
      if(badge){
        if(plan&&plan.parts&&plan.parts.length>1&&partOf[pageNum]){badge.hidden=false;badge.textContent="File "+partOf[pageNum];}
        else{badge.hidden=true;badge.textContent="";}
      }
    });
  }
  if(foot){
    if(!plan)foot.textContent="";
    else if(plan.error)foot.innerHTML='<span class="sp-err">'+esc(plan.error)+'</span>';
    else if(plan.variant){foot.innerHTML='<span class="sp-out-head">'+esc(plan.note)+'</span><div id="spVariantPrev"><p class="sp-prev-note">Checking this PDF for matches…</p></div>';sp2VariantPreview(smode);}
    else{
      var shown=plan.parts.slice(0,12).map(function(p){
        return '<li><input type="text" class="sp-part-name" data-part-key="'+esc(p.key||p.pages.join(","))+'" value="'+esc(p.name)+'" aria-label="File name for pages '+esc(spCompactPages(p.pages))+'" style="max-width:100%;box-sizing:border-box;padding:6px 8px;border:1.5px solid var(--line);border-radius:8px;background:var(--panel);color:var(--ink)"> — '+spPageWord(p.pages.length)+' ('+esc(spCompactPages(p.pages))+')</li>';
      }).join("");
      if(plan.parts.length>12)shown+='<li>…and '+(plan.parts.length-12)+' more files</li>';
      foot.innerHTML='<span class="sp-out-head">You will get '+plan.parts.length+(plan.parts.length===1?" file":" files")+(plan.parts.length>1?" — download each one, or all together as a ZIP":"")+'. Rename any part below before running:</span><ul class="sp-out-list">'+shown+'</ul>';
      Array.prototype.forEach.call(foot.querySelectorAll(".sp-part-name"),function(inp){
        inp.addEventListener("change",function(){
          SP2._partNames=SP2._partNames||{};
          SP2._partNames[inp.getAttribute("data-part-key")]=inp.value;
          sp2RenderSplit();spSyncCtas();
        });
      });
    }
  }
}
/* Crop drag-box (Batch 3): drag on the first-page preview to draw the
   area to keep; the four per-side margins fill in from the drag. */
function sp3WireCropDrag(){
  var thumb=$("spSingleThumb");
  if(!thumb||thumb.dataset.sp3CropWired)return;
  thumb.dataset.sp3CropWired="1";
  thumb.style.touchAction="none";thumb.style.cursor="crosshair";
  var drag=null;
  function frac(e){
    var r=thumb.getBoundingClientRect();
    return {x:Math.max(0,Math.min(1,(e.clientX-r.left)/Math.max(1,r.width))),
            y:Math.max(0,Math.min(1,(e.clientY-r.top)/Math.max(1,r.height)))};
  }
  thumb.addEventListener("pointerdown",function(e){
    if(!activeTool||activeTool.id!=="pdf-crop")return;
    if((($("fpCropMode")&&$("fpCropMode").value)||"manual")!=="manual")return;
    drag=frac(e);
    try{thumb.setPointerCapture(e.pointerId);}catch(err){}
    e.preventDefault();
  });
  thumb.addEventListener("pointermove",function(e){
    if(!drag||!SP2||!SP2.pageW)return;
    var cur=frac(e);
    var x0=Math.min(drag.x,cur.x),x1=Math.max(drag.x,cur.x);
    var y0=Math.min(drag.y,cur.y),y1=Math.max(drag.y,cur.y);
    if(x1-x0<0.02||y1-y0<0.02)return;
    function set(id,v){var el=$(id);if(el)el.value=String(Math.round(v));}
    set("fpCropL",x0*SP2.pageW);set("fpCropR",(1-x1)*SP2.pageW);
    set("fpCropT",y0*SP2.pageH);set("fpCropB",(1-y1)*SP2.pageH);
    sp2RenderOverlay();spSyncCtas();
  });
  function end(){drag=null;}
  thumb.addEventListener("pointerup",end);
  thumb.addEventListener("pointercancel",end);
}
/* Flatten mode consequence note under the picker (Batch 3). */
function sp3FlatNote(){
  var note=$("fpFlatNote");if(!note)return;
  var m=($("fpFlatMode")&&$("fpFlatMode").value)||"forms";
  note.textContent={
    forms:"Forms only: typed-in values become part of the page and can no longer be edited. Comments and links stay. Text stays selectable.",
    full:"Full flatten: every page is rebuilt as a picture, exactly as it looks. Nothing can be edited, selected or searched afterwards, and the file usually gets bigger.",
    strip:"Strip & flatten: comments, highlights, sticky notes and links are removed, and form values bake into the page. The page text itself stays selectable.",
    stealth:"Stealth: title, author and other identifying metadata are cleared, the XMP stream is removed, and producer and dates are set to neutral values. Page content is untouched — anything written inside the pages themselves stays."
  }[m]||"";
}
function sp2RenderOverlay(){
  if(!SP2||SP2.failed||SP2.loading)return;
  var meta=$("spSingleMeta"),ov=$("spOverlay");
  if(!meta)return;
  var id=SP2.toolId;
  if(id==="pdf-watermark"){
    var wmKind=(($("fpKind")&&$("fpKind").value)||"text");
    var txt=(($("fpText")&&$("fpText").value)||"").trim();
    var wmPos=(($("fpPos")&&$("fpPos").value)||"center").replace(/-/g," ");
    var wmTile=$("fpTile")&&$("fpTile").checked;
    var wmLayer=(($("fpLayer")&&$("fpLayer").value)||"front");
    if(ov){ov.className="sp-overlay sp-ov-watermark";ov.textContent=wmKind==="image"?"":txt;ov.style.opacity=wmKind==="image"?"0":"";}
    meta.textContent=wmKind==="image"?("Your image will be stamped "+(wmTile?"tiled across the page":("at the "+wmPos))+", "+(wmLayer==="behind"?"behind":"in front of")+" the content. Pick the image together with the PDF.")
      :txt?("\u201c"+txt+"\u201d will be stamped "+(wmTile?"tiled across the page":("at the "+wmPos))+" of the chosen pages, "+(wmLayer==="behind"?"behind":"in front of")+" the content.")
      :"Type the watermark text below, or switch the kind to Image.";
  }else if(id==="pdf-pagenum"){
    var pnT=(($("fpTemplate")&&$("fpTemplate").value)||"page-of");
    var pnStart=parseInt((($("fpStart")&&$("fpStart").value)||"1"),10);if(isNaN(pnStart))pnStart=1;
    var pnPos=(($("fpPos")&&$("fpPos").value)||"bottom-center").replace(/-/g," ");
    var pnLast=pnStart+SP2.pages-1;
    var pnEx=pnT==="plain"?String(pnStart):pnT==="x-of-y"?(pnStart+" of "+pnLast):pnT==="page-x"?("Page "+pnStart):pnT==="roman"||pnT==="roman-upper"?"roman numerals":pnT==="custom"?((($("fpCustom")&&$("fpCustom").value)||"").replace(/\{n\}/g,String(pnStart)).replace(/\{total\}/g,String(pnLast))||"your template"):("Page "+pnStart+" of "+pnLast);
    if(ov){ov.className="sp-overlay sp-ov-pagenum";ov.textContent=pnEx;ov.style.opacity="";}
    meta.textContent="\u201c"+pnEx+"\u201d at the "+pnPos+" of "+SP2.pages+" pages"+(($("fpSkipFirst")&&$("fpSkipFirst").checked)?" (first page left bare, still counted)":"")+".";
  }else if(id==="pdf-bates"){
    var btPre=(($("fpText")&&$("fpText").value)||"");
    var btSuf=(($("fpSuffix")&&$("fpSuffix").value)||"");
    var btStart=parseInt((($("fpStart")&&$("fpStart").value)||"1"),10);if(isNaN(btStart))btStart=1;
    var btPad=parseInt((($("fpPad")&&$("fpPad").value)||"6"),10)||6;
    var btPos=(($("fpPos")&&$("fpPos").value)||"bottom-right").replace(/-/g," ");
    var btEx=btPre+String(btStart).padStart(Math.min(12,Math.max(1,btPad)),"0")+btSuf;
    if(ov){ov.className="sp-overlay sp-ov-pagenum";ov.textContent=btEx;ov.style.opacity="";}
    meta.textContent="First label \u201c"+btEx+"\u201d at the "+btPos+", counting up page by page"+(SP2.pages?(" across "+SP2.pages+" pages in this file"):"")+". More PDFs continue the sequence.";
  }else if(id==="pdf-flip"){
    var fmKind=(($("fpKind")&&$("fpKind").value)||"horizontal");
    var fmScope=(($("fpScope")&&$("fpScope").value)||"all");
    if(ov){ov.className="sp-overlay";ov.textContent="";ov.style.opacity="0";}
    meta.textContent=(fmKind==="both"?"Both-ways mirror":fmKind==="vertical"?"Top-to-bottom mirror":"Left-to-right mirror")+" on "+(fmScope==="all"?"all "+SP2.pages+" pages":fmScope==="range"?"the pages you list below":fmScope+" pages")+". Flipped text reads backwards, as it prints.";
  }else if(id==="pdf-crop"){
    var cmode=($("fpCropMode")&&$("fpCropMode").value)||"manual";
    var cL=parseFloat(($("fpCropL")&&$("fpCropL").value)||""),cR=parseFloat(($("fpCropR")&&$("fpCropR").value)||""),
        cT=parseFloat(($("fpCropT")&&$("fpCropT").value)||""),cB=parseFloat(($("fpCropB")&&$("fpCropB").value)||"");
    var cscope=($("fpCropScope")&&$("fpCropScope").value)||"all";
    var scopeTxt=cscope==="all"?"all "+SP2.pages+" pages":cscope==="range"?"the pages you list below":cscope+" pages";
    if(ov){
      ov.className="sp-overlay sp-ov-crop";
      if(cmode==="manual"&&SP2.pageW&&[cL,cR,cT,cB].every(function(v){return !isNaN(v)&&v>=0;})){
        ov.style.left=Math.min(95,cL/SP2.pageW*100)+"%";ov.style.right=Math.min(95,cR/SP2.pageW*100)+"%";
        ov.style.top=Math.min(95,cT/SP2.pageH*100)+"%";ov.style.bottom=Math.min(95,cB/SP2.pageH*100)+"%";
        ov.hidden=false;
      }else ov.hidden=true;
    }
    sp3WireCropDrag();
    meta.textContent=cmode==="auto"
      ?"Auto-crop measures the content on "+scopeTxt+" and trims the white space around it, keeping your breathing room. Blank pages are left as they are."
      :([cL,cR,cT,cB].some(function(v){return isNaN(v)||v<0;})
        ?"Type a margin for each side in points (72 points = 1 inch), or drag on the page to draw the area to keep."
        :"Keeping the dashed area: trimming left "+cL+", right "+cR+", top "+cT+", bottom "+cB+" points on "+scopeTxt+". Drag on the page to redraw it.");
  }else if(id==="pdf-resize"){
    var sel=$("fpText"),target=sel?sel.options[sel.selectedIndex].text:"";
    var rfit=($("fpResizeFit")&&$("fpResizeFit").value)||"scale";
    var rTarget=(sel&&sel.value==="custom")
      ?(($("fpResizeW")&&$("fpResizeW").value)||"?")+" × "+(($("fpResizeH")&&$("fpResizeH").value)||"?")+" pt (custom)"
      :target.replace(/\s*\(.*\)\s*/,"");
    meta.textContent="Pages are about "+Math.round(SP2.pageW)+" × "+Math.round(SP2.pageH)+" points now. New size: "+rTarget+". "+
      (rfit==="pad"?"Pages keep their size and are padded with white space — a page bigger than the new size stops the run instead of being cropped."
                  :"Pages are scaled to fit and centred — scaled, never cropped.");
  }else if(id==="pdf-nup"){
    var nper=($("fpNupPer")&&$("fpNupPer").value)||"4";
    var ngrid=nper==="custom"
      ?(($("fpNupCols")&&$("fpNupCols").value)||"?")+" × "+(($("fpNupRows")&&$("fpNupRows").value)||"?")+" grid"
      :nper+" pages per sheet";
    var npaper=(($("fpNupPaper")&&$("fpNupPaper").value)==="letter")?"US Letter":"A4";
    var norder=(($("fpNupOrder")&&$("fpNupOrder").value)==="down")?"down each column first":"across each row first";
    meta.textContent=ngrid+" on "+npaper+", reading "+norder+". "+SP2.pages+" pages in this file"+((($("fpNupRange")&&$("fpNupRange").value)||"").trim()?" — only the pages you list below are included.":".");
  }else if(id==="pdf-flatten"){
    var fmode=($("fpFlatMode")&&$("fpFlatMode").value)||"forms";
    meta.textContent={forms:"Forms only: form values bake into the page; comments, links and selectable text stay.",
      full:"Full flatten: every page becomes a picture. Nothing is editable or selectable afterwards, and files usually grow.",
      strip:"Strip & flatten: comments, highlights and links are removed and form values bake in. Text stays selectable.",
      stealth:"Stealth: identifying metadata is cleared and producer and dates are normalised. Page content and text stay."}[fmode]||"";
  }else if(id==="pdf-split-bookmark"){
    var preB=($("fpPreBookmark")&&$("fpPreBookmark").value)||"keep";
    var lvlB=(($("fpLevel")&&$("fpLevel").value)||"1");
    meta.textContent="Cut at "+(lvlB==="1"?"the top-level bookmarks":lvlB==="2"?"bookmarks down to level 2":"bookmarks at every level")+", one file per section, named from the bookmark titles, each downloadable plus a ZIP. Pages before the first bookmark: "+
      (preB==="keep"?"kept as a first part.":preB==="attach"?"attached to the first section.":"left out of every file — check that is really what you want.");
  }else if(id==="pdf-editor"){
    var eTxt=(($("fpText")&&$("fpText").value)||"").trim();
    var ePos=(($("fpPos")&&$("fpPos").value)||"top");
    var eSize=parseInt(($("fpSize")&&$("fpSize").value)||"11",10)||11;
    if(ov){
      ov.className="sp-overlay sp5-ov-editor sp5-ov-"+ePos;
      ov.textContent=eTxt;
      ov.style.fontSize=ePos==="diag"?"1rem":Math.max(9,Math.min(20,eSize*0.9))+"px";
    }
    meta.textContent=eTxt?("\u201c"+eTxt+"\u201d at the "+(ePos==="diag"?"diagonal":ePos)+" of the chosen pages"+(ePos==="diag"&&eSize<28?" — diagonal marks are drawn at least 28 pt so they stay readable (you set "+eSize+" pt)":"")+". You will get "+sp5OutName()+".")
      :"Type the overlay text below, or list pages to delete. You will get "+sp5OutName()+".";
  }else if(id==="pdf-header-footer"){
    function zone(id2){var e=$(id2);return e?e.value.trim():"";}
    var zones=[["fpHL","header left"],["fpHC","header centre"],["fpHR","header right"],["fpFL","footer left"],["fpFC","footer centre"],["fpFR","footer right"]];
    var used=zones.filter(function(z){return zone(z[0]);});
    function tok(t){return t.replace(/\{page\}/g,"1").replace(/\{pages\}/g,String(SP2.pages)).replace(/\{date\}/g,"today").replace(/\{filename\}/g,SP2.file.name.replace(/\.pdf$/i,""));}
    if(ov){
      ov.className="sp-overlay sp5-ov-hf";ov.style.opacity="";
      ov.innerHTML='<span class="sp5-ov-head">'+esc([zone("fpHL"),zone("fpHC"),zone("fpHR")].filter(Boolean).map(tok).join("  ·  "))+'</span>'
        +'<span class="sp5-ov-foot">'+esc([zone("fpFL"),zone("fpFC"),zone("fpFR")].filter(Boolean).map(tok).join("  ·  "))+"</span>";
    }
    meta.textContent=used.length?(used.map(function(z){return z[1]+" \u201c"+zone(z[0])+"\u201d";}).join(" · ")+" on "+SP2.pages+" pages"+(($("fpSkipFirst")&&$("fpSkipFirst").checked)?" (first page left bare)":"")+". {page}, {pages}, {date} and {filename} are filled in per page. You will get "+sp5OutName()+".")
      :"Type into any header or footer zone below. You will get "+sp5OutName()+".";
  }else if(id==="pdf-compress"){
    meta.textContent=SP2.file.name+" is "+fmtBytes(SP2.file.size)+" across "+spPageWord(SP2.pages)+".";
  }else{
    var outExt={"pdf-word":"docx","pdf-to-docx":"docx","pdf-text":"txt","pdf-tables":"csv","pdf-pptx":"pptx","pdf-markdown":"md","pdf-html":"html","pdf-json":"json","pdf-to-xml":"xml","pdf-to-zip":"zip"}[id];
    var outSuffix={"pdf-protect":"protected","pdf-unlock":"unlocked","pdf-changepw":"new-password","pdf-restrict":"restricted","pdf-redact":"blacked-out","pdf-secure-redact":"securely-redacted","pdf-sanitize":"sanitized","pdf-metadata":"metadata","pdf-formfill":"filled","pdf-insert-pages":"pages-inserted","pdf-interleave":"interleaved","pdf-altmerge":"alternated","pdf-remove-blank":"no-blank-pages","pdf-toc":"with-contents","pdf-split-text":"matching-pages","pdf-flip":"flipped","pdf-bates":"bates","pdf-watermark":"watermarked","pdf-pagenum":"numbered"}[id];
    meta.textContent=outExt?("You will get "+spConvName(SP2.file,outExt,id==="pdf-tables"?"tables":id==="pdf-to-zip"?"pages":null)+" · "+spPageWord(SP2.pages)+"."):
      outSuffix?("You will get "+spOutName(SP2.file,outSuffix)+" · "+spPageWord(SP2.pages)+" · "+fmtBytes(SP2.file.size)+"."):
      (spPageWord(SP2.pages)+" · "+fmtBytes(SP2.file.size)+".");
  }
  if(id==="pdf-jpg"||id==="pdf-to-bmp")spImgEstimate();
}
/* CTA truth for core tools: label, disabled state and the reason.
   Returns null to keep the Batch 1 behaviour. */
function sp2CtaState(fileCount){
  if(!sp2IsCore()||!fileCount)return null;
  if(typeof sp4CtaState==="function"){var sp4v=sp4CtaState(fileCount);if(sp4v)return sp4v;}
  if(typeof sp5CtaState==="function"){var sp5v=sp5CtaState(fileCount);if(sp5v)return sp5v;}
  var id=activeTool.id;
  if(id==="pdf-watermark"){
    var wmKind2=(($("fpKind")&&$("fpKind").value)||"text");
    var txt=(($("fpText")&&$("fpText").value)||"").trim();
    if(wmKind2==="text"&&!txt)return {label:"Add watermark",disabled:true,hint:"Type the watermark text first, or switch the kind to Image"};
    return null;
  }
  if(id==="pdf-flip"&&(($("fpScope")&&$("fpScope").value)==="range")&&!(($("fpRange")&&$("fpRange").value)||"").trim())
    return {label:"Flip pages",disabled:true,hint:"Type the pages to flip, like 2,4-6 - or choose All pages"};
  if(id==="pdf-pagenum"&&(($("fpTemplate")&&$("fpTemplate").value)==="custom")&&!(($("fpCustom")&&$("fpCustom").value)||"").trim())
    return {label:"Add page numbers",disabled:true,hint:"Type your template with {n} in it, for example - {n} -"};
  if(!SP2||SP2.toolId!==id||SP2.failed||SP2.loading||!SP2.pages)return null;
  if(id==="pdf-delete"){
    if(SP2.textErr)return {label:"Delete pages",disabled:true,hint:SP2.textErr};
    var marked=Object.keys(SP2.del).length;
    if(!marked)return {label:"Delete pages",disabled:true,hint:"Tap pages above to mark them for deletion"};
    if(marked>=SP2.pages)return {label:"Delete pages",disabled:true,hint:"Keep at least one page"};
    return {label:"Delete "+spPageWord(marked),disabled:false,hint:""};
  }
  if(id==="pdf-extract-pages"){
    if(SP2.textErr)return {label:"Extract pages",disabled:true,hint:SP2.textErr};
    var pickedN=Object.keys(SP2.del).length;
    if(!pickedN)return {label:"Extract pages",disabled:true,hint:"Tap pages above to select them"};
    var eachOut=(($("fpExtractOut")&&$("fpExtractOut").value)==="each");
    return {label:eachOut?"Extract "+pickedN+" files":"Extract "+spPageWord(pickedN),disabled:false,hint:""};
  }
  if(id==="pdf-compress"){
    var lvl2=spB1CompLevel();
    if(lvl2.cmode==="target"&&!lvl2.target)return {label:"Compress PDF",disabled:true,hint:"Pick an Under-X-MB preset or type a target size"};
    if(lvl2.cmode==="target")return {label:"Compress to under "+SPB1.sizeLabel(lvl2.target),disabled:false,hint:""};
    return null;
  }
  if(id==="pdf-split-size"){
    var tgt2=spB1SizeTarget();
    if(!tgt2)return {label:"Split by size",disabled:true,hint:"Type a target size or pick a preset"};
    return {label:"Split under "+SPB1.sizeLabel(tgt2)+" each",disabled:false,hint:""};
  }
  if(id==="pdf-split-text"){
    var terms2=SPB1.parseTerms(($("fpText")&&$("fpText").value)||"");
    if(!terms2.length)return {label:"Split by text",disabled:true,hint:"Type the text to search for"};
    return null;
  }
  if(id==="pdf-reorder"){
    if(SP2.textErr)return {label:"Reorder pages",disabled:true,hint:SP2.textErr};
    var changed=SP2.order&&(SP2.order.length!==SP2.pages||SP2.order.some(function(p,i){return p!==i+1;}));
    if(!changed)return {label:"Reorder pages",disabled:true,hint:"Move a page to change the order"};
    return {label:"Reorder pages",disabled:false,hint:""};
  }
  if(id==="pdf-rotate"){
    var turned=Object.keys(SP2.rot).filter(function(k){return SP2.rot[k]%360!==0;}).length;
    if(!turned)return {label:"Rotate PDF",disabled:true,hint:"Turn a page first — tap ↻ Turn, or choose an angle for all pages"};
    return {label:"Rotate "+spPageWord(turned),disabled:false,hint:""};
  }
  if(id==="pdf-split"){
    var plan=sp2SplitPlan();
    if(!plan)return null;
    if(plan.error)return {label:"Split PDF",disabled:true,hint:plan.error};
    return {label:plan.cta,disabled:false,hint:""};
  }
  if(id==="pdf-crop"){
    var cm2=($("fpCropMode")&&$("fpCropMode").value)||"manual";
    var cs2=($("fpCropScope")&&$("fpCropScope").value)||"all";
    if(cs2==="range"&&!(($("fpCropRange")&&$("fpCropRange").value)||"").trim())
      return {label:"Crop PDF",disabled:true,hint:"Type the pages to crop, like 2,4-6 — or choose All pages"};
    if(cm2==="auto")return {label:"Auto-crop white space",disabled:false,hint:""};
    var mL=parseFloat(($("fpCropL")&&$("fpCropL").value)||""),mR=parseFloat(($("fpCropR")&&$("fpCropR").value)||""),
        mT=parseFloat(($("fpCropT")&&$("fpCropT").value)||""),mB=parseFloat(($("fpCropB")&&$("fpCropB").value)||"");
    if([mL,mR,mT,mB].some(function(v){return isNaN(v)||v<0;}))
      return {label:"Crop PDF",disabled:true,hint:"Type a margin for each side, in points — or drag on the page"};
    if(SP2.pageW&&(SP2.pageW-mL-mR<50||SP2.pageH-mT-mB<50))
      return {label:"Crop PDF",disabled:true,hint:"Those margins leave under 50 points of page — trim less"};
    return {label:"Crop PDF",disabled:false,hint:""};
  }
  if(id==="pdf-resize"){
    var rsel=$("fpText");
    if(rsel&&rsel.value==="custom"){
      var rw2=parseFloat(($("fpResizeW")&&$("fpResizeW").value)||""),rh2=parseFloat(($("fpResizeH")&&$("fpResizeH").value)||"");
      if(!(rw2>=72&&rw2<=2592)||!(rh2>=72&&rh2<=2592))
        return {label:"Resize PDF",disabled:true,hint:"Custom width and height must be 72 to 2592 points (1 to 36 inches)"};
    }
    return null;
  }
  if(id==="pdf-nup"){
    var nper2=($("fpNupPer")&&$("fpNupPer").value)||"4";
    if(nper2==="custom"){
      var nc=parseInt(($("fpNupCols")&&$("fpNupCols").value)||"",10),nr=parseInt(($("fpNupRows")&&$("fpNupRows").value)||"",10);
      if(!(nc>=1&&nc<=8)||!(nr>=1&&nr<=8))
        return {label:"Make sheets",disabled:true,hint:"Custom grid columns and rows must each be 1 to 8"};
      return {label:"Make sheets ("+(nc*nr)+" per sheet)",disabled:false,hint:""};
    }
    return {label:"Make sheets ("+nper2+" per sheet)",disabled:false,hint:""};
  }
  if(id==="pdf-flatten"){
    var fm2=($("fpFlatMode")&&$("fpFlatMode").value)||"forms";
    var flabel={forms:"Flatten forms",full:"Flatten fully (pictures)",strip:"Strip & flatten",stealth:"Stealth flatten"}[fm2]||"Flatten PDF";
    return {label:fileCount>1?flabel+" ("+fileCount+" PDFs)":flabel,disabled:false,hint:""};
  }
  if(id==="pdf-split-bookmark")return {label:"Split at bookmarks",disabled:false,hint:""};
  return null;
}
/* One result pattern: summary card above the download bar, with
   Process another file and labelled next-tool handoffs. */
var SP2_NEXT={
  "pdf-merge":[["pdf-compress","Compress"],["auto-redact-pii","Auto-redact PII"],["pdf-protect","Password protect"]],
  "pdf-compress":[["auto-redact-pii","Auto-redact PII"],["pdf-protect","Password protect"],["pdf-merge","Merge with another PDF"]],
  "pdf-split":[["pdf-merge","Merge PDFs"],["pdf-compress","Compress a part"]],
  "pdf-rotate":[["pdf-merge","Merge it with another PDF"],["pdf-compress","Compress this PDF"]],
  "pdf-delete":[["pdf-merge","Merge it with another PDF"],["pdf-compress","Compress this PDF"]],
  "pdf-extract-pages":[["pdf-merge","Merge it with another PDF"],["pdf-compress","Compress this PDF"]],
  "pdf-split-size":[["pdf-compress","Compress a part instead"],["pdf-merge","Merge PDFs"]],
  "pdf-split-text":[["pdf-text","Extract all the text"],["pdf-split","Split by page range instead"]],
  "pdf-reorder":[["pdf-merge","Merge it with another PDF"],["pdf-compress","Compress this PDF"]],
  "pdf-watermark":[["pdf-protect","Protect it with a password"],["pdf-compress","Compress this PDF"]],
  "pdf-pagenum":[["pdf-watermark","Add a watermark"],["pdf-compress","Compress this PDF"]],
  "pdf-crop":[["pdf-compress","Compress this PDF"],["pdf-resize","Resize the cropped pages"]],
  "pdf-nup":[["pdf-booklet","Fold-and-staple booklet instead"],["pdf-compress","Compress this PDF"]],
  "pdf-flatten":[["pdf-protect","Protect the flattened copy"],["pdf-info","Verify with PDF Info"]],
  "pdf-split-bookmark":[["pdf-split","Split by ranges instead"],["pdf-merge","Merge PDFs"]],
  "pdf-resize":[["pdf-compress","Compress this PDF"],["pdf-merge","Merge it with another PDF"]],
  "pdf-word":[["pdf-to-docx","Need paragraphs + page breaks instead?"],["pdf-text","Extract plain text instead"]],
  "pdf-to-docx":[["pdf-word","Need plain reading-order text instead?"],["pdf-text","Extract plain text instead"]],
  "pdf-text":[["pdf-word","Convert to Word instead"],["pdf-tables","Extract tables as CSV"]],
  "pdf-tables":[["csv-studio","Open in CSV Studio"],["sql-playground","Query with local SQL"],["csv-charts","Chart it"]],
  "pdf-jpg":[["jpg-pdf","Turn images back into a PDF"],["pdf-compress","Compress the PDF instead"]],
  "pdf-to-bmp":[["pdf-jpg","Smaller images (JPG/PNG) instead"]],
  "pdf-pptx":[["pdf-jpg","Page images instead"],["pdf-text","Extract plain text"]],
  "jpg-pdf":[["pdf-compress","Compress this PDF"],["pdf-merge","Merge it with another PDF"]],
  "pdf-anyimg":[["pdf-compress","Compress this PDF"],["pdf-merge","Merge it with another PDF"]],
  "docx-pdf":[["pdf-compress","Compress this PDF"],["pdf-merge","Merge it with another PDF"]],
  "pdf-epub":[["pdf-compress","Compress this PDF"],["pdf-text","Extract its text"]],
  "ocr-search-pdf":[["pdf-tables","Extract tables"],["ai-extract-key","AI extract data"],["pdf-text","Extract text"]],
  "pdf-protect":[["pdf-unlock","Unlock this copy"],["pdf-viewer","Open it in the viewer"]],
  "pdf-unlock":[["pdf-protect","Protect it with a new password"],["pdf-compress","Compress this PDF"]],
  "pdf-changepw":[["pdf-unlock","Unlock this copy"],["pdf-viewer","Open it in the viewer"]],
  "pdf-restrict":[["pdf-protect","Lock it with an open password instead"],["pdf-info","Check its info"]],
  "pdf-redact":[["pdf-secure-redact","Redact it for real instead"]],
  "pdf-secure-redact":[["pdf-protect","Protect the redacted copy"],["pdf-compress","Compress this PDF"]],
  "pdf-sanitize":[["pdf-info","Verify with PDF Info"],["pdf-protect","Protect the clean copy"]],
  "pdf-sig-check":[["pdf-info","See its info"],["pdf-protect","Protect this PDF"]],
  "pdf-info":[["pdf-metadata","Edit its metadata"],["pdf-protect","Protect this PDF"]],
  "pdf-inspect":[["pdf-info","Shorter info read"],["pdf-size-analyzer","Where do the bytes sit?"]],
  "pdf-metadata":[["pdf-info","Verify with PDF Info"],["pdf-sanitize","Strip everything instead"]],
  "pdf-size-analyzer":[["pdf-compress","Compress this PDF"],["pdf-info","See its info"]],
  "pdf-font-inspector":[["pdf-inspect","Structural view"],["pdf-info","See its info"]],
  "pdf-compare":[["pdf-info","See the first PDF's info"]],
  "pdf-sign":[["pdf-protect","Protect it with a password"],["pdf-compress","Compress this PDF"]],
  "pdf-annotator":[["pdf-sign","Sign it"],["pdf-compress","Compress this PDF"]],
  "pdf-add-image":[["pdf-compress","Compress this PDF"],["pdf-protect","Protect it with a password"]],
  "pdf-stamp":[["pdf-sign","Sign it instead"],["pdf-watermark","Add a watermark"]],
  "pdf-editor":[["pdf-annotator","Annotate a page"],["pdf-compress","Compress this PDF"]],
  "pdf-header-footer":[["pdf-pagenum","Add page numbers"],["pdf-watermark","Add a watermark"]],
  "pdf-bates":[["pdf-merge","Merge the set first"],["pdf-compress","Compress this PDF"]],
  "pdf-flip":[["pdf-rotate","Rotate instead"],["pdf-compress","Compress this PDF"]],
  "pdf-privacy-scan":[["pdf-sanitize","Fix it: Sanitize PDF"],["auto-redact-pii","Auto-redact personal data"]],
  "pdf-redaction-check":[["pdf-secure-redact","Redact for real instead"],["pdf-sanitize","Sanitize leftovers"]],
  "pdf-remove-restrictions":[["pdf-privacy-scan","Privacy-scan it"],["pdf-protect","Protect it properly"]],
  "pdf-formfill":[["pdf-flatten","Flatten the filled form"],["pdf-sign","Sign it"]],
  "pdf-screenshot":[["pdf-jpg","Convert every page to images"],["pdf-crop","Crop PDF margins"]],
  "pdf-insert-pages":[["pdf-merge","Merge PDFs instead"],["pdf-compress","Compress this PDF"]],
  "pdf-interleave":[["pdf-altmerge","Alternate two PDFs instead"],["pdf-compress","Compress this PDF"]],
  "pdf-altmerge":[["pdf-interleave","Front/back scans? Use Interleave"],["pdf-compress","Compress this PDF"]],
  "pdf-remove-blank":[["pdf-compress","Compress this PDF"],["pdf-split","Split it"]],
  "pdf-toc":[["pdf-bookmarks","Edit the bookmark outline"],["pdf-compress","Compress this PDF"]],
  "pdf-split-text":[["pdf-text","Extract all the text"],["pdf-split","Split by page range instead"]],
  "pdf-markdown":[["pdf-text","Plain text instead"],["pdf-html","HTML instead"]],
  "pdf-html":[["pdf-markdown","Markdown instead"],["pdf-text","Plain text instead"]],
  "pdf-json":[["pdf-to-xml","XML instead"],["pdf-text","Plain text instead"]],
  "pdf-to-xml":[["pdf-json","JSON instead"],["pdf-text","Plain text instead"]],
  "pdf-to-zip":[["pdf-split","Split into ranges instead"],["pdf-merge","Merge PDFs"]],
  /* Image UX B2: labelled next steps for image tools. The result blob is
     carried into the next tool (no re-upload) unless the pair's third item
     is false (text tools / ZIP outputs, where carrying makes no sense). */
  "image-convert":[["image-compress","Compress this image"],["image-resize","Resize it"]],
  "image-resize":[["image-compress","Compress this image"],["print-size","Check its print size",false]],
  "img-crop":[["image-compress","Compress this image"],["image-watermark","Add a watermark"]],
  "image-cropsquare":[["image-compress","Compress this image"],["favicon-set","Make a favicon set"]],
  "img-circle":[["image-compress","Compress this image"],["photo-editor","Open in Photo Editor"]],
  "img-bgremove":[["image-watermark","Add a watermark"],["image-compress","Compress this image"]],
  "image-watermark":[["image-compress","Compress this image"],["img-stripmeta","Strip its metadata"]],
  "img-stripmeta":[["exif-viewer","Verify in EXIF Viewer"],["img-dimensions","See its dimensions & details"],["image-compress","Compress this image"]],
  "exif-viewer":[["img-stripmeta","Strip this metadata"],["img-dimensions","See its dimensions & details"],["img-viewer","View the image"]],
  "img-dimensions":[["image-resize","Resize this image"],["img-stripmeta","Strip its metadata"],["exif-viewer","Full EXIF view"]],
  "img-viewer":[["photo-editor","Open in Photo Editor"],["img-dimensions","See its dimensions & details"],["image-compress","Compress this image"]],
  "img-compare":[["photo-editor","Edit the second image"],["img-dimensions","Check the second image's details"],["image-compress","Compress the second image"]],
  "image-compress":[["image-resize","Resize it"],["image-convert","Convert its format"]],
  "photo-editor":[["image-compress","Compress this image"],["image-resize","Resize it"]],
  "screenshot-studio":[["image-compress","Compress this image"],["image-watermark","Add a watermark"]],
  "image-redaction-studio":[["img-stripmeta","Strip its metadata"],["image-compress","Compress this image"]],
  "passport-photo":[["image-compress","Compress this image"],["print-size","Check its print size",false]],
  "svg-png":[["favicon-set","Make a favicon set"],["app-icon-gen","Make app icons"]],
  "favicon-set":[["app-icon-gen","Make app icons from this image"],["image-resize","Resize the source image"]],
  "app-icon-gen":[["favicon-set","Make a favicon set from this image"]],
  "batch-image":[["batch-transform","Transform a batch instead",false],["contact-sheet","Make a contact sheet instead",false]],
  "batch-transform":[["batch-image","Process a batch instead",false],["contact-sheet","Make a contact sheet instead",false]],
  "gif-maker":[["gif-editor","Edit this GIF"],["img-viewer","View this GIF"],["image-convert","Convert it to a still image"]],
  "image-splitter":[["contact-sheet","Make a contact sheet instead",false],["batch-image","Process a batch instead",false]],
  "img-combine":[["image-compress","Compress this image"],["image-watermark","Add a watermark"]],
  "contact-sheet":[["image-compress","Compress this image"],["photo-editor","Open in Photo Editor"]],
  "sprite-sheet":[["image-compress","Compress this image"],["photo-editor","Open in Photo Editor"]],
  "image-base64":[["base64-image","Decode Base64 back to an image",false],["image-compress","Compress this image"],["image-convert","Convert this image"]],
  "base64-image":[["image-base64","Encode an image to Base64",false],["image-convert","Convert an image",false],["image-compress","Compress an image",false]],
  "image-palette":[["photo-editor","Open in Photo Editor"],["image-compress","Compress this image"]],
  "image-ascii":[["meme-generator","Make a meme from it"],["image-palette","Extract its colours"]],
  "meme-generator":[["image-compress","Compress this image"],["photo-editor","Open in Photo Editor"]],
  "image-blur":[["image-compress","Compress this image"],["photo-editor","Open in Photo Editor"]],
  "image-pixelate":[["image-redaction-studio","Redact part of it instead"],["image-compress","Compress this image"]],
  "image-sharpen":[["image-compress","Compress this image"],["photo-editor","Open in Photo Editor"]],
  "image-round-corners":[["image-compress","Compress this image"],["photo-editor","Open in Photo Editor"]],
  "image-to-bmp":[["image-convert","Convert it back to PNG or JPG"],["img-dimensions","Check its details"],["image-compress","Compress a smaller copy"]],
  "img-effects":[["image-compress","Compress this image"],["photo-editor","Open in Photo Editor"]],
  "img-cbsim":[["photo-editor","Open in Photo Editor"],["image-compress","Compress this image"]],
  "img-border":[["image-compress","Compress this image"],["photo-editor","Open in Photo Editor"]],
  "img-caption":[["image-compress","Compress this image"],["photo-editor","Open in Photo Editor"]],
  "img-sigextract":[["photo-editor","Open in Photo Editor"],["image-compress","Compress this image"]],
  "img-winframe":[["image-compress","Compress this image"],["photo-editor","Open in Photo Editor"]],
  "image-grayscale":[["img-effects","Try more effects"],["image-compress","Compress this image"]],
  "image-invert":[["img-effects","Try more effects"],["image-compress","Compress this image"]],
  "image-rotate":[["image-flip","Flip it too"],["image-compress","Compress this image"]],
  "image-flip":[["image-rotate","Rotate it too"],["image-compress","Compress this image"]]
};
/* Batch 3 conversions: source-derived names, scanned-PDF guard, partial
   warnings and a rough image-size estimate shown before converting. */
function spConvName(file,ext,suffix){return spBaseName(file&&file.name)+(suffix?"-"+suffix:"")+"."+ext;}
function spEmptyPagesNote(empty,total){
  if(!empty||!empty.length)return "";
  return empty.length+" of "+spPageWord(total)+" had no readable text (page"+(empty.length===1?" ":"s ")+empty.join(", ")+") — those pages contribute nothing. They may be scans; run OCR on them first if you need their words.";
}
function spScannedShow(file,total){
  spResultShow({warn:true,title:"This looks like a scanned PDF — no readable text inside",
    lines:["Checked "+spPageWord(total||1)+" of "+esc(file?file.name:"your file")+" and found no text layer to convert, so no empty file was made. The pages are pictures of text, not text itself.",
           "Run OCR first — it reads the pictures and adds a searchable text layer. Then convert again. The OCR tool reads the first 20 pages of a PDF. PDF to Word, PDF to Excel and Extract Text also OCR scanned pages in-tool."],
    next:[["ocr-search-pdf","Run OCR on this file →"],["pdf-jpg","Convert pages to images instead"]],
    carryBlob:file,carryName:file?file.name:"document.pdf",againLabel:"Choose another file",keep:true});
  fileMsg("This looks like a scanned PDF — no readable text inside. No empty file was made; run OCR first (button in the card above).",false);
}
function spImgEstimate(){
  var el=$("spEst");if(!el)return;
  if(!SP2||!SP2.pages||!SP2.pageW){el.textContent="Choose a PDF and the rough output size will be estimated here before you convert.";return;}
  var isBmp=activeTool&&activeTool.id==="pdf-to-bmp";
  var fmt=isBmp?"bmp":(($("fpText")&&$("fpText").value)||"jpg");
  var qual=(($("fpQuality")&&$("fpQuality").value)||"screen");
  var dpiIn=parseFloat(($("fpDpi")&&$("fpDpi").value)||"");
  var scale=dpiIn>0?Math.max(36,Math.min(600,dpiIn))/72:(qual==="print"?(isBmp?2:2.5):(isBmp?1:1.5));
  var jqRaw=parseFloat(($("fpJpegQ")&&$("fpJpegQ").value)||"");var jqIn=jqRaw>0?Math.max(10,Math.min(100,jqRaw)):jqRaw;
  var rangeTxt=(($("fpRange")&&$("fpRange").value)||"").trim();
  var count=SP2.pages;
  if(rangeTxt){var parsed=spParsePages(rangeTxt,SP2.pages);count=parsed.error?0:parsed.pages.length;}
  if(!count){el.textContent="Fix the page range — the estimate needs valid pages.";return;}
  var px=SP2.pageW*scale*SP2.pageH*scale;
  var perPx=fmt==="bmp"?3:fmt==="png"?0.6:fmt==="webp"?0.07:0.1;
  var est=px*perPx*count;
  el.textContent="Rough estimate: "+count+(count===1?" image":" images")+" at "+Math.round(scale*72)+" DPI"+(jqIn>0&&(fmt==="jpg"||fmt==="webp")?", JPEG quality "+Math.round(jqIn):"")+" ≈ "+fmtBytes(est)+" total"+(fmt==="bmp"?" — BMP is uncompressed, so it is always large; JPG or PNG is far smaller":"")+(est>10*1024*1024?". That is a big download — Screen quality or fewer pages will shrink it.":". Actual size depends on the pages.");
}
function spResultShow(opts){
  opts=opts||{};
  var box=$(opts.boxId||(($("imageUI")&&!$("imageUI").hidden)?"spImgResult":"spResult"));
  if(!box&&opts.boxId==="spImgResult"&&$("imgResult")){
    /* Older prerendered markup may lack the slot — make it on the spot. */
    box=document.createElement("div");box.id="spImgResult";box.hidden=true;
    $("imgResult").parentNode.insertBefore(box,$("imgResult").nextSibling);
  }
  if(!box)box=$("spResult");if(!box)return;
  var next=opts.next||(activeTool&&SP2_NEXT[activeTool.id])||[];
  var html='<div class="sp-result-card'+(opts.warn?" warn":"")+'"><strong class="sp-result-title">'+esc(opts.title||"Done")+'</strong>';
  (opts.lines||[]).forEach(function(line){html+='<p>'+line+'</p>';});
  html+='<div class="sp-result-actions"><button type="button" class="act2" data-sp-again="1">'+esc(opts.againLabel||"Process another file")+'</button>';
  next.forEach(function(pair){
    html+='<button type="button" class="act2" data-sp-next="'+pair[0]+'">'+esc(pair[1])+' →</button>';
  });
  html+='</div></div>';
  box.innerHTML=html;box.hidden=false;if(opts.keep)box.dataset.spKeep="1";else delete box.dataset.spKeep;
  var again=box.querySelector("[data-sp-again]");
  if(again)again.addEventListener("click",function(){if(opts.onAgain)opts.onAgain();else sp2ProcessAnother();});
  Array.prototype.forEach.call(box.querySelectorAll("[data-sp-next]"),function(b){
    b.addEventListener("click",function(){
      var target=b.getAttribute("data-sp-next");
      var pair=null;next.forEach(function(p){if(p[0]===target)pair=p;});
      var carry=(pair&&pair.length>2)?pair[2]:opts.carryBlob,carryName=(pair&&pair[3])||opts.carryName||"document.pdf";
      if(carry&&typeof window.handoffToTool==="function"){
        window.handoffToTool(target,carry,carryName);
      }else if(typeof gotoTool==="function"){
        gotoTool(target);
      }
    });
  });
  setTimeout(function(){
    try{box.scrollIntoView({block:"start",behavior:"smooth"});}catch(e){}
  },80);
}
function sp2ProcessAnother(){
  var imgUI=$("imageUI");
  if(activeTool&&activeTool.special==="image"&&imgUI&&!imgUI.hidden){
    var im=$("imgFile");
    if(im){im.value="";try{im.files=new DataTransfer().files;}catch(e){}}
    SP_LAST_FILES.image=[];SP_PENDING_APPEND=null;SP_RUNNING=false;
    if(typeof clearDlBar==="function")clearDlBar();
    var ir=$("imgResult");if(ir)ir.innerHTML="";
    var sr=$("spImgResult");if(sr){sr.innerHTML="";sr.hidden=true;}
    var m=$("imgMsg");if(m){m.textContent="";m.className="msg";}
    dzRenderChips("image");dzSetStatus("image","","");dzProgress("image",false);
    spSyncCtas();if(typeof spImgControls==="function")spImgControls();if(typeof spB3Refresh==="function")spB3Refresh();
    var zone=$("dz-image");
    if(zone)try{zone.scrollIntoView({block:"start",behavior:"smooth"});}catch(e){}
    return;
  }
  var fi=$("fileIn");
  if(fi)fi.value="";
  window.__FQ=null;
  SP_LAST_FILES.file=[];
  sp2Reset();
  if(typeof clearDlBar==="function")clearDlBar();
  dzRenderChips("file");
  dzSetStatus("file","","");
  var m=$("fileMsg");if(m){m.textContent="";m.className="msg";}
  var fr=$("fileResult");if(fr)fr.innerHTML="";
  spSyncCtas();
  var zone=$("dz-file");
  if(zone)try{zone.scrollIntoView({block:"start",behavior:"smooth"});}catch(e){}
}



/* ===== Image UX B3a: convert + resize depth =====
   Smart default format with a real trial-encode size estimate, plain-words
   format guidance, alpha background colour, animated-GIF announcement,
   batch convert/resize to a ZIP with deduped names and honest counts,
   resize live resulting-dimension chip, percentage mode and presets.
   New controls are injected from JS so the prerendered extras markup
   (and its 98 chunks) do not need regenerating for this batch. */
var SP_B3_ALPHA=(typeof WeakMap!=="undefined")?new WeakMap():null;
var SP_B3_GIF=(typeof WeakMap!=="undefined")?new WeakMap():null;
var SP_B3_EST={};
function spDedupeName(name,used){
  if(!used[name]){used[name]=1;return name;}
  var m=String(name).match(/^(.*)(\.[^.]+)$/);
  var base=m?m[1]:name,ext=m?m[2]:"";
  for(var i=2;;i++){var n=base+"-"+i+ext;if(!used[n]){used[n]=1;return n;}}
}
function spLoadImgFile(f){
  return new Promise(function(res,rej){
    var u=URL.createObjectURL(f),im=new Image();
    im.onload=function(){res({img:im,url:u});};
    im.onerror=function(){URL.revokeObjectURL(u);rej(new Error("read"));};
    im.src=u;
  });
}
/* Does this image actually use transparency? Sampled on a small canvas. */
function spAlphaOf(f,img){
  if(SP_B3_ALPHA&&SP_B3_ALPHA.has(f))return SP_B3_ALPHA.get(f);
  var has=false;
  try{
    var c=document.createElement("canvas");
    var sc=Math.min(1,96/Math.max(1,img.width));
    c.width=Math.max(1,Math.round(img.width*sc));c.height=Math.max(1,Math.round(img.height*sc));
    var x=c.getContext("2d",{willReadFrequently:true});
    x.drawImage(img,0,0,c.width,c.height);
    var d=x.getImageData(0,0,c.width,c.height).data;
    for(var i=3;i<d.length;i+=4){if(d[i]<250){has=true;break;}}
  }catch(e){has=false;}
  if(SP_B3_ALPHA)SP_B3_ALPHA.set(f,has);
  return has;
}
/* Count GIF image frames by walking the block structure (bounded read). */
function spGifFrames(f){
  if(SP_B3_GIF&&SP_B3_GIF.has(f))return Promise.resolve(SP_B3_GIF.get(f));
  return f.slice(0,Math.min(f.size,8388608)).arrayBuffer().then(function(buf){
    var b=new Uint8Array(buf),frames=0;
    try{
      if(b.length<13||b[0]!==0x47||b[1]!==0x49||b[2]!==0x46)throw new Error("not gif");
      var packed=b[10],i=13;
      if(packed&0x80)i+=3*(1<<((packed&0x07)+1));
      function skipSub(){while(i<b.length){var n=b[i++];if(!n)break;i+=n;}}
      while(i<b.length){
        var marker=b[i++];
        if(marker===0x3b)break;
        if(marker===0x21){i++;skipSub();}
        else if(marker===0x2c){
          frames++;
          if(frames>1)break;
          var lp=b[i+8];i+=9;
          if(lp&0x80)i+=3*(1<<((lp&0x07)+1));
          i++;skipSub();
        }else break;
      }
    }catch(e){frames=1;}
    if(SP_B3_GIF)SP_B3_GIF.set(f,frames);
    return frames;
  }).catch(function(){return 1;});
}
function spMimeExt(mime){return mime==="image/jpeg"?"jpg":mime==="image/webp"?"webp":mime==="image/avif"?"avif":"png";}
function spMimeLabel(mime){return mime==="image/jpeg"?"JPG":mime==="image/webp"?"WebP":mime==="image/avif"?"AVIF":"PNG";}
function spSrcMime(f){
  if(f.type&&f.type.indexOf("image/")===0)return f.type;
  var ext=spFileExt(f);
  return ext==="jpg"||ext==="jpeg"?"image/jpeg":ext==="png"?"image/png":ext==="webp"?"image/webp":ext==="gif"?"image/gif":ext==="svg"?"image/svg+xml":ext==="bmp"?"image/bmp":ext==="avif"?"image/avif":"";
}
/* Smart default: never blindly swap a photo JPG to a 5-8x bigger PNG.
   Transparency goes to WebP (keeps it, usually smallest); photos to
   WebP/JPG; vector/line art to PNG. Explicit choice always wins. */
function spConvertTarget(f,img,alpha){
  var sel=($("imgFmt")&&$("imgFmt").value)||"auto";
  if(sel!=="auto")return sel;
  var src=spSrcMime(f);
  if(src==="image/svg+xml")return "image/png";
  if(alpha)return "image/webp";
  if(src==="image/jpeg"||src==="image/gif")return "image/webp";
  if(src==="image/webp")return "image/jpeg";
  if(src==="image/png"){
    var bpp=img&&img.width?f.size/(img.width*img.height):0;
    return bpp>0.35?"image/jpeg":"image/webp";
  }
  if(src==="image/bmp")return "image/png";
  return "image/png";
}
function spEncodeImg(img,mime,q,bg,tw,th){
  var c=document.createElement("canvas");
  c.width=tw||img.width;c.height=th||img.height;
  var x=c.getContext("2d");
  if(mime==="image/jpeg"){x.fillStyle=bg||"#ffffff";x.fillRect(0,0,c.width,c.height);}
  x.drawImage(img,0,0,c.width,c.height);
  return new Promise(function(res){c.toBlob(function(b){res(b);},mime,q);});
}
function spB3Files(){var im=$("imgFile");return im?dzFiles(im):[];}
var SP_B3_TOKEN=0;
function spB3Init(){
  if(!activeTool)return;
  var ex=$("toolExtras");
  if(activeTool.imgMode==="convert"&&ex&&$("imgFmt")&&!$("imgFmtGuide")){
    var sel=$("imgFmt");
    var autoOpt=sel.querySelector('option[value="auto"]');
    if(autoOpt)autoOpt.textContent="Best match for each image (recommended)";
    /* AVIF encode only where the browser genuinely produces it. */
    if(window.__spAvif===undefined){
      window.__spAvif=null;
      try{
        var tc=document.createElement("canvas");tc.width=2;tc.height=2;
        tc.toBlob(function(b){
          window.__spAvif=!!(b&&b.type==="image/avif");
          if(window.__spAvif)spB3Init();
        },"image/avif",0.8);
      }catch(e){window.__spAvif=false;}
    }else if(window.__spAvif&&!sel.querySelector('option[value="image/avif"]')){
      var ao=document.createElement("option");ao.value="image/avif";
      ao.textContent="AVIF (smallest, newer — not every app opens it)";
      sel.appendChild(ao);
    }
    var guide=document.createElement("div");
    guide.id="imgFmtGuide";guide.className="st-note";guide.setAttribute("aria-live","polite");
    sel.parentNode.insertBefore(guide,sel.nextSibling);
    var bgRow=document.createElement("div");
    bgRow.id="imgBgRow";bgRow.className="st-note";bgRow.hidden=true;
    bgRow.innerHTML='<label class="f" for="imgBg">Background colour for transparent areas</label>'+
      '<input type="color" id="imgBg" value="#ffffff" style="width:56px;height:34px;padding:2px;vertical-align:middle"> '+
      '<span>JPG cannot keep transparency, so transparent areas become this colour — white unless you change it.</span>';
    guide.parentNode.insertBefore(bgRow,guide.nextSibling);
  }
  if(activeTool.imgMode==="resize"&&ex&&$("imgRzUnit")&&!$("imgRzLive")){
    var unit=$("imgRzUnit");
    if(!unit.querySelector('option[value="pct"]')){
      var po=document.createElement("option");po.value="pct";
      po.textContent="% of original";unit.appendChild(po);
    }
    var presets=document.createElement("div");
    presets.className="st-preset-pills";presets.id="imgRzPresets";
    presets.innerHTML=[["1920","1080","1920×1080 Full HD"],["1280","720","1280×720 HD"],
      ["1080","1080","1080×1080 Square post"],["1080","1350","1080×1350 Portrait post"],
      ["800","800","800×800"],["400","400","400×400 Avatar"]].map(function(p){
        return '<button type="button" data-rzw="'+p[0]+'" data-rzh="'+p[1]+'">'+p[2]+'</button>';
      }).join("");
    var live=document.createElement("div");
    live.id="imgRzLive";live.className="st-note";live.setAttribute("aria-live","polite");
    live.style.fontWeight="700";
    ex.appendChild(presets);ex.appendChild(live);
    Array.prototype.forEach.call(presets.querySelectorAll("button"),function(b){
      b.addEventListener("click",function(){
        if($("imgRzUnit"))$("imgRzUnit").value="px";
        if($("imgRzW"))$("imgRzW").value=b.getAttribute("data-rzw");
        if($("imgRzH"))$("imgRzH").value=b.getAttribute("data-rzh");
        Array.prototype.forEach.call(presets.querySelectorAll("button"),function(x){x.classList.toggle("on",x===b);});
        spB3Refresh();
      });
    });
    var lock=$("imgRzLock");
    if(lock&&lock.parentNode&&!$("imgRzLockState")){
      var ls=document.createElement("span");ls.id="imgRzLockState";ls.className="st-note";
      lock.parentNode.appendChild(ls);
    }
  }
  if(typeof spB3bInit==="function")spB3bInit();
  spB3Refresh();
}
function spB3Refresh(){
  if(!activeTool)return;
  if(activeTool.imgMode==="convert")spConvertGuide();
  else if(activeTool.imgMode==="resize")spResizeLive();
  if(typeof spB3bRefresh==="function")spB3bRefresh();
}
function spConvertGuide(){
  var guide=$("imgFmtGuide");if(!guide)return;
  var files=spB3Files(),token=++SP_B3_TOKEN;
  var bgRow=$("imgBgRow");
  var sel=($("imgFmt")&&$("imgFmt").value)||"auto";
  if(bgRow)bgRow.hidden=!(sel==="image/jpeg");
  if(!files.length){
    guide.innerHTML="Which format? <b>Photos</b> → JPG or WebP (small files). "+
      "<b>Transparency, logos, screenshots</b> → PNG or WebP (WebP is usually smallest and keeps transparency). "+
      "PNG of a photo is often 5–8× bigger than the JPG, so “Best match” never swaps blindly. "+
      "Animated GIFs become a still picture. HEIC photos may not open in this browser — if yours is refused, export a JPG copy from your phone first. "+
      "You can add a whole batch; several images come back as one ZIP.";
    return;
  }
  var f=files[0];
  spLoadImgFile(f).then(function(o){
    if(token!==SP_B3_TOKEN){URL.revokeObjectURL(o.url);return;}
    var img=o.img,alpha=spAlphaOf(f,img),target=spConvertTarget(f,img,alpha);
    if(bgRow)bgRow.hidden=target!=="image/jpeg";
    var srcLabel=spMimeLabel(spSrcMime(f))||"image";
    var why=target==="image/webp"?(alpha?"WebP keeps the transparency and is usually the smallest file.":
        "WebP keeps the same look in a usually smaller file — pick JPG instead if the place you are sending it to does not accept WebP.")
      :target==="image/jpeg"?"JPG is the most widely accepted format for photos."
      :target==="image/avif"?"AVIF is usually the smallest of all, but newer apps may not open it."
      :"PNG keeps every pixel exactly — best for logos, screenshots and transparency, but photos get much bigger.";
    var head="<b>"+esc(f.name)+"</b> ("+srcLabel+", "+img.width+"×"+img.height+", "+fmtBytes(f.size)+") → <b>"+
      spMimeLabel(target)+"</b>"+(files.length>1?" · first of "+files.length+" images — all convert to one ZIP":"")+". "+why;
    var notes=[];
    if(alpha&&target==="image/jpeg")notes.push("This image has transparency — it will be flattened onto the background colour below.");
    if(alpha&&target!=="image/jpeg")notes.push("Transparency is kept.");
    var gifP=(spSrcMime(f)==="image/gif")?spGifFrames(f):Promise.resolve(1);
    gifP.then(function(frames){
      if(token!==SP_B3_TOKEN)return;
      if(frames>1)notes.push("This is an animated GIF ("+frames+"+ frames) — converting keeps the first frame only, as a still picture.");
      guide.innerHTML=head+(notes.length?" "+notes.join(" "):"")+" <span data-est>Checking the likely size…</span>";
      /* Real trial encode = an honest size estimate, cached per choice. */
      var q=(parseInt(($("imgQuality")&&$("imgQuality").value)||"80",10)||80)/100;
      var bg=($("imgBg")&&$("imgBg").value)||"#ffffff";
      var key=[f.name,f.size,f.lastModified||0,target,q,target==="image/jpeg"?bg:""].join("|");
      function showEst(size){
        if(token!==SP_B3_TOKEN)return;
        var el=guide.querySelector("[data-est]");if(!el)return;
        el.textContent=size?("Likely size: about "+fmtBytes(size)+spImgPct(f.size,size)+"."):"";
      }
      if(SP_B3_EST[key]){showEst(SP_B3_EST[key]);URL.revokeObjectURL(o.url);return;}
      if(img.width*img.height>16000000){showEst(0);URL.revokeObjectURL(o.url);return;}
      spEncodeImg(img,target,q,bg).then(function(b){
        URL.revokeObjectURL(o.url);
        if(b){SP_B3_EST[key]=b.size;showEst(b.size);}else showEst(0);
      });
    });
  }).catch(function(){
    if(token===SP_B3_TOKEN)guide.textContent="That image could not be opened here — try a JPG or PNG copy.";
  });
}
function spResizeDims(iw,ih){
  var unit=($("imgRzUnit")&&$("imgRzUnit").value)||"px";
  var dpi=Math.max(36,parseFloat(($("imgRzDpi")&&$("imgRzDpi").value)||"96")||96);
  var per=unit==="in"?dpi:unit==="cm"?dpi/2.54:unit==="mm"?dpi/25.4:1;
  var reqW=parseFloat(($("imgRzW")&&$("imgRzW").value)||"");
  var reqH=parseFloat(($("imgRzH")&&$("imgRzH").value)||"");
  var lock=!$("imgRzLock")||$("imgRzLock").checked;
  var noUp=!$("imgNoUpscale")||$("imgNoUpscale").checked;
  var pxW=isFinite(reqW)&&reqW>0?(unit==="pct"?iw*reqW/100:reqW*per):0;
  var pxH=isFinite(reqH)&&reqH>0?(unit==="pct"?ih*reqH/100:reqH*per):0;
  if(!pxW&&!pxH)return {error:"Enter a width, a height, or both."};
  var tw,th,notes=[],capped=false;
  if(lock){
    if(pxW&&pxH){var fit=Math.min(pxW/iw,pxH/ih);tw=iw*fit;th=ih*fit;}
    else if(pxW){tw=pxW;th=ih*(pxW/iw);}
    else{th=pxH;tw=iw*(pxH/ih);}
    if(noUp&&(tw>iw||th>ih)){var cap=Math.min(1,iw/tw,ih/th);tw*=cap;th*=cap;capped=true;}
  }else{
    tw=pxW||iw;th=pxH||ih;
    if(noUp&&(tw>iw||th>ih)){tw=Math.min(tw,iw);th=Math.min(th,ih);capped=true;}
  }
  tw=Math.max(1,Math.round(tw));th=Math.max(1,Math.round(th));
  if(capped)notes.push("“Don’t enlarge” is on, so it stays at "+tw+"×"+th+" instead of growing past the original "+iw+"×"+ih+".");
  else if(tw>iw||th>ih)notes.push("⚠ This enlarges past the original "+iw+"×"+ih+" — it may look soft.");
  if(lock&&pxW&&pxH&&(Math.abs(tw-pxW)>1||Math.abs(th-pxH)>1)&&!capped)
    notes.push("Fitted inside "+Math.round(pxW)+"×"+Math.round(pxH)+" to keep the shape — the result is "+tw+"×"+th+", never stretched.");
  if(!lock&&Math.abs((tw/th)-(iw/ih))/(iw/ih)>0.02)
    notes.push("⚠ Width and height change the shape — the picture will look stretched.");
  return {tw:tw,th:th,notes:notes,lock:lock};
}
function spResizeLive(){
  var live=$("imgRzLive");if(!live)return;
  var lockState=$("imgRzLockState");
  var lock=!$("imgRzLock")||$("imgRzLock").checked;
  if(lockState)lockState.textContent=lock?" — locked: height follows width, shape kept":" — unlocked: exact width × height, shape can stretch";
  var files=spB3Files(),token=++SP_B3_TOKEN;
  var fmt=($("imgRzFmt")&&$("imgRzFmt").value)||"jpg";
  if(!files.length){
    live.textContent="Pick an image (or a batch) and the resulting size will show here as you change the options. Several images come back as one ZIP.";
    return;
  }
  var f=files[0];
  spThumbFor(f,function(info){
    if(token!==SP_B3_TOKEN)return;
    if(!info||!info.w){live.textContent="";return;}
    var d=spResizeDims(info.w,info.h);
    if(d.error){live.textContent=d.error;return;}
    var txt=info.w+"×"+info.h+" → "+d.tw+"×"+d.th+" · "+fmt.toUpperCase()+
      (files.length>1?" · first of "+files.length+" images — each is resized the same way into one ZIP":"");
    if(fmt==="jpg")txt+=" · transparent areas become white";
    live.textContent=txt+(d.notes.length?" "+d.notes.join(" "):"");
  });
}
document.addEventListener("input",function(e){
  if(!e.target||!activeTool)return;
  if(["imgRzW","imgRzH","imgRzDpi","imgQuality","imgBg"].indexOf(e.target.id)>=0)spB3Refresh();
});
document.addEventListener("change",function(e){
  if(!e.target||!activeTool)return;
  if(["imgFmt","imgRzUnit","imgRzFmt","imgRzLock","imgNoUpscale","imgBg"].indexOf(e.target.id)>=0)spB3Refresh();
});
function spConvertRun(files,msg){
  var q=(parseInt(($("imgQuality")&&$("imgQuality").value)||"80",10)||80)/100;
  var bg=($("imgBg")&&$("imgBg").value)||"#ffffff";
  var used={},results=[],failed=[],notes=[];
  var chain=Promise.resolve();
  files.forEach(function(f){
    chain=chain.then(function(){
      return spLoadImgFile(f).then(function(o){
        var img=o.img,alpha=spAlphaOf(f,img),target=spConvertTarget(f,img,alpha);
        var gifP=(spSrcMime(f)==="image/gif")?spGifFrames(f):Promise.resolve(1);
        return gifP.then(function(frames){
          return spEncodeImg(img,target,q,bg).then(function(blob){
            URL.revokeObjectURL(o.url);
            if(!blob)throw new Error("encode");
            var ext=spMimeExt(target);
            var srcExt=(f.name.match(/\.([a-z0-9]+)$/i)||[])[1];
            var name=spConvName(f,ext,(srcExt&&srcExt.toLowerCase().replace("jpeg","jpg")===ext)?"converted":"");
            if(files.length>1)name=spDedupeName(name,used);
            results.push({file:f,blob:blob,name:name,w:img.width,h:img.height,target:target,alpha:alpha,frames:frames});
          });
        });
      }).catch(function(){failed.push(f.name);});
    });
  });
  chain.then(function(){
    if(!results.length){
      msg.textContent="None of those images could be converted here — "+failed.join(", ")+" could not be read. Try JPG or PNG copies.";
      msg.className="msg err";return;
    }
    var gifN=results.filter(function(r){return r.frames>1;}).length;
    if(gifN)notes.push(gifN+(gifN===1?" animated GIF became":" animated GIFs became")+" a still picture (first frame only) — animation is not kept.");
    var flatN=results.filter(function(r){return r.alpha&&r.target==="image/jpeg";}).length;
    if(flatN)notes.push("Transparency was flattened onto "+bg+" in "+flatN+(flatN===1?" image":" images")+" (JPG cannot keep it).");
    if(results.length===1&&files.length===1){
      var r=results[0];
      var lines=[spImgSummary(r.file,r.w,r.h,r.blob,r.w,r.h)];
      lines.push("Converted "+(spMimeLabel(spSrcMime(r.file))||"image")+" → "+spMimeLabel(r.target)+".");
      if(r.blob.size>r.file.size*1.5)lines.push("⚠ The new file is much bigger — that is normal for PNG of a photo. WebP or JPG would usually be smaller; change “Convert to” and run again if size matters.");
      notes.forEach(function(n){lines.push(n);});
      var outUrl=URL.createObjectURL(r.blob);
      spImgResult({file:r.file,blob:r.blob,name:r.name,previewUrl:outUrl,previewAlt:"Converted image",
        title:"Converted to "+spMimeLabel(r.target)+" — "+r.name+" is ready",lines:lines});
      msg.textContent="Done — use the Download bar below.";msg.className="msg ok";
      return;
    }
    if(typeof JSZip==="undefined"){msg.textContent="The ZIP engine didn't load — reload the page.";msg.className="msg err";return;}
    var zip=new JSZip(),totIn=0,totOut=0;
    results.forEach(function(r){zip.file(r.name,r.blob);totIn+=r.file.size;totOut+=r.blob.size;});
    zip.generateAsync({type:"blob"}).then(function(zb){
      var zipNameCv=spConvName(results[0].file,"zip","converted-images");
      var lines=[results.length+" of "+files.length+" images converted → "+zipNameCv+" · "+
        fmtBytes(totIn)+" → "+fmtBytes(totOut)+spImgPct(totIn,totOut)+" (before ZIP packing)."];
      lines.push("Inside: "+results.slice(0,10).map(function(r){return esc(r.name)+" ("+fmtBytes(r.blob.size)+")";}).join(", ")+
        (results.length>10?" and "+(results.length-10)+" more":"")+".");
      if(failed.length)lines.push("⚠ "+failed.length+" could not be read and "+(failed.length===1?"is":"are")+" not in the ZIP: "+failed.map(esc).join(", ")+".");
      notes.forEach(function(n){lines.push(n);});
      spImgResult({file:results[0].file,blob:zb,name:zipNameCv,carryBlob:null,carryName:zipNameCv,
        title:results.length+" of "+files.length+" images converted — ZIP is ready",lines:lines,
        next:[["image-compress","Compress images",false],["image-resize","Resize images",false]]});
      msg.textContent="Done — "+results.length+" of "+files.length+" converted"+(failed.length?"; "+failed.length+" couldn't be read (named in the result)":"")+". Use the Download bar below.";
      msg.className="msg ok";
    });
  });
}
function spResizeBatch(files,msg){
  var fmt=($("imgRzFmt")&&$("imgRzFmt").value)||"jpg";
  var mime=fmt==="png"?"image/png":fmt==="webp"?"image/webp":"image/jpeg";
  var q=(parseInt(($("imgQuality")&&$("imgQuality").value)||"80",10)||80)/100;
  var used={},results=[],failed=[],capN=0,upN=0;
  var chain=Promise.resolve();
  files.forEach(function(f){
    chain=chain.then(function(){
      return spLoadImgFile(f).then(function(o){
        var img=o.img,d=spResizeDims(img.width,img.height);
        if(d.error){URL.revokeObjectURL(o.url);failed.push(f.name+" ("+d.error+")");return;}
        return spEncodeImg(img,mime,q,"#ffffff",d.tw,d.th).then(function(blob){
          URL.revokeObjectURL(o.url);
          if(!blob)throw new Error("encode");
          if(d.notes.some(function(n){return n.indexOf("Don’t enlarge")>=0;}))capN++;
          if(d.notes.some(function(n){return n.indexOf("enlarges past")>=0;}))upN++;
          results.push({file:f,blob:blob,name:spDedupeName(spConvName(f,fmt,"resized"),used),
            iw:img.width,ih:img.height,tw:d.tw,th:d.th});
        });
      }).catch(function(){failed.push(f.name);});
    });
  });
  chain.then(function(){
    if(!results.length){
      msg.textContent="None of those images could be resized here — "+failed.join(", ")+".";
      msg.className="msg err";return;
    }
    if(typeof JSZip==="undefined"){msg.textContent="The ZIP engine didn't load — reload the page.";msg.className="msg err";return;}
    var zip=new JSZip(),totIn=0,totOut=0;
    results.forEach(function(r){zip.file(r.name,r.blob);totIn+=r.file.size;totOut+=r.blob.size;});
    zip.generateAsync({type:"blob"}).then(function(zb){
      var zipNameRz=spConvName(results[0].file,"zip","resized-images");
      var lines=[results.length+" of "+files.length+" images resized → "+zipNameRz+" · "+
        fmtBytes(totIn)+" → "+fmtBytes(totOut)+spImgPct(totIn,totOut)+" (before ZIP packing)."];
      lines.push("Inside: "+results.slice(0,10).map(function(r){
        return esc(r.name)+" ("+r.iw+"×"+r.ih+" → "+r.tw+"×"+r.th+", "+fmtBytes(r.blob.size)+")";
      }).join(", ")+(results.length>10?" and "+(results.length-10)+" more":"")+".");
      if(capN)lines.push(capN+(capN===1?" image stayed":" images stayed")+" at original size because “Don’t enlarge” is on.");
      if(upN)lines.push("⚠ "+upN+(upN===1?" image was":" images were")+" enlarged past the original — they may look soft.");
      if(failed.length)lines.push("⚠ "+failed.length+" could not be resized and "+(failed.length===1?"is":"are")+" not in the ZIP: "+failed.map(esc).join(", ")+".");
      spImgResult({file:results[0].file,blob:zb,name:zipNameRz,carryBlob:null,carryName:zipNameRz,
        title:results.length+" of "+files.length+" images resized — ZIP is ready",lines:lines,
        next:[["image-compress","Compress images",false],["image-convert","Convert images",false]]});
      msg.textContent="Done — "+results.length+" of "+files.length+" resized"+(failed.length?"; "+failed.length+" couldn't be read (named in the result)":"")+". Use the Download bar below.";
      msg.className="msg ok";
    });
  });
}

/* ===== Image UX B3b: crop / watermark / rotate-flip / bgremove depth =====
   Visual crop editor (drag handles, thirds grid, dimmed outside, px fields
   synced both ways, keyboard nudging), square/circle position drag,
   watermark live preview + 9-point position grid + opacity/size + logo +
   smart format + batch, rotate CCW/180/arbitrary angle with disclosed
   background fill + orientation filter + batch, flip vertical/both + batch,
   colour-key bgremove before/after slider over checkerboard with
   tolerance/feather live preview and background-colour replacement.
   Controls are injected from JS (B3a pattern) so prerendered extras markup
   stays valid; legacy fields stay in the DOM and are kept in sync. */
var SP_B3B={tool:null,fileKey:null,img:null,url:null,
  crop:null,sq:{fx:0.5,fy:0.5},circ:{fx:0.5,fy:0.5},
  wmPos:"br",wmTile:false,logoFile:null,logoImg:null,logoUrl:null,
  rotBase:90,flipDir:"h",bgSplit:50,token:0};
var SP_B3B_MODES={crop42:1,cropsquare:1,circlecrop:1,watermark:1,rotate90:1,flip:1,bgremove:1};
function spB3bCss(){
  if($("spB3bCss"))return;
  var st=document.createElement("style");st.id="spB3bCss";
  st.textContent=
  ".spb3b{margin:10px 0}"+
  ".spb3b-stage{position:relative;max-width:720px;margin:8px 0;border:2px solid var(--ink);border-radius:12px;overflow:hidden;background:var(--panel);touch-action:none;user-select:none;-webkit-user-select:none}"+
  ".spb3b-stage img{display:block;width:100%;height:auto;pointer-events:none}"+
  ".spb3b-stage canvas{display:block;width:100%;height:auto}"+
  ".spb3b-crop{position:absolute;border:2px solid #fff;outline:1.5px solid rgba(0,0,0,.65);box-shadow:0 0 0 9999px rgba(10,8,4,.55);cursor:move;touch-action:none;background-image:linear-gradient(to right,transparent calc(33.333% - .5px),rgba(255,255,255,.75) calc(33.333% - .5px),rgba(255,255,255,.75) calc(33.333% + .5px),transparent calc(33.333% + .5px)),linear-gradient(to right,transparent calc(66.666% - .5px),rgba(255,255,255,.75) calc(66.666% - .5px),rgba(255,255,255,.75) calc(66.666% + .5px),transparent calc(66.666% + .5px)),linear-gradient(to bottom,transparent calc(33.333% - .5px),rgba(255,255,255,.75) calc(33.333% - .5px),rgba(255,255,255,.75) calc(33.333% + .5px),transparent calc(33.333% + .5px)),linear-gradient(to bottom,transparent calc(66.666% - .5px),rgba(255,255,255,.75) calc(66.666% - .5px),rgba(255,255,255,.75) calc(66.666% + .5px),transparent calc(66.666% + .5px))}"+
  ".spb3b-crop:focus-visible{outline:3px solid var(--accent,#b45309);outline-offset:1px}"+
  ".spb3b-crop.circle{border-radius:50%}"+
  ".spb3b-h{position:absolute;width:22px;height:22px;margin:-11px 0 0 -11px;background:#fff;border:2px solid rgba(0,0,0,.7);border-radius:6px;touch-action:none;z-index:2}"+
  ".spb3b-h[data-h=nw]{left:0;top:0;cursor:nwse-resize}.spb3b-h[data-h=n]{left:50%;top:0;cursor:ns-resize}"+
  ".spb3b-h[data-h=ne]{left:100%;top:0;cursor:nesw-resize}.spb3b-h[data-h=e]{left:100%;top:50%;cursor:ew-resize}"+
  ".spb3b-h[data-h=se]{left:100%;top:100%;cursor:nwse-resize}.spb3b-h[data-h=s]{left:50%;top:100%;cursor:ns-resize}"+
  ".spb3b-h[data-h=sw]{left:0;top:100%;cursor:nesw-resize}.spb3b-h[data-h=w]{left:0;top:50%;cursor:ew-resize}"+
  ".spb3b-checker{background-image:linear-gradient(45deg,#cfc8b8 25%,transparent 25%),linear-gradient(-45deg,#cfc8b8 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#cfc8b8 75%),linear-gradient(-45deg,transparent 75%,#cfc8b8 75%);background-size:20px 20px;background-position:0 0,0 10px,10px -10px,-10px 0;background-color:#f4efe2}"+
  ".spb3b-ba{position:relative;max-width:720px;margin:8px 0;border:2px solid var(--ink);border-radius:12px;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none}"+
  ".spb3b-ba canvas{display:block;width:100%;height:auto}"+
  ".spb3b-ba .spb3b-before{position:absolute;inset:0;width:100%;height:100%;object-fit:fill;pointer-events:none}"+
  ".spb3b-ba .spb3b-splitline{position:absolute;top:0;bottom:0;width:3px;margin-left:-1.5px;background:#fff;box-shadow:0 0 0 1px rgba(0,0,0,.6);cursor:ew-resize;z-index:3}"+
  ".spb3b-ba .spb3b-tag{position:absolute;top:8px;z-index:2;background:rgba(20,14,6,.78);color:#fff8ec;font:700 .72rem Inter,sans-serif;padding:3px 9px;border-radius:999px;pointer-events:none}"+
  ".spb3b-grid9{display:inline-grid;grid-template-columns:repeat(3,40px);gap:4px;vertical-align:middle}"+
  ".spb3b-grid9 button{height:34px;border:1.5px solid var(--line);background:var(--panel);color:var(--ink);border-radius:8px;cursor:pointer;font-size:1rem;line-height:1}"+
  ".spb3b-grid9 button.on{background:var(--ink);color:var(--bg,#fff8ec);border-color:var(--ink)}"+
  ".spb3b-px{display:flex;flex-wrap:wrap;gap:8px;align-items:end;margin:8px 0}"+
  ".spb3b-px>div{min-width:92px;flex:0 1 120px}"+
  ".spb3b-note{font-size:.85rem;color:var(--ink-2,#5b4a33);margin:6px 0}"+
  ".spb3b-note b{color:var(--ink)}";
  document.head.appendChild(st);
}
function spB3bStage(){
  var ex=$("toolExtras");if(!ex)return null;
  var d=$("spB3b");
  if(!d){d=document.createElement("div");d.id="spB3b";d.className="spb3b";ex.appendChild(d);}
  return d;
}
function spB3bFileKey(f){return f?[f.name,f.size,f.lastModified||0].join("|"):"";}
function spB3bFirstImg(cb){
  var files=spB3Files();
  if(!files.length){SP_B3B.img=null;SP_B3B.fileKey=null;cb(null,null);return;}
  var f=files[0],key=spB3bFileKey(f);
  if(SP_B3B.img&&SP_B3B.fileKey===key){cb(f,SP_B3B.img);return;}
  var token=++SP_B3B.token;
  spLoadImgFile(f).then(function(o){
    if(token!==SP_B3B.token){URL.revokeObjectURL(o.url);return;}
    if(SP_B3B.url)URL.revokeObjectURL(SP_B3B.url);
    SP_B3B.img=o.img;SP_B3B.url=o.url;SP_B3B.fileKey=key;
    cb(f,o.img);
  }).catch(function(){if(token===SP_B3B.token)cb(f,null);});
}
function spB3bHideField(id){
  var el=$(id);if(el&&el.parentNode)el.parentNode.style.display="none";
}
function spB3bInit(){
  if(!activeTool||!SP_B3B_MODES[activeTool.imgMode])return;
  spB3bCss();
  if(SP_B3B.tool!==activeTool.id){
    SP_B3B.tool=activeTool.id;SP_B3B.crop=null;
    SP_B3B.sq={fx:0.5,fy:0.5};SP_B3B.circ={fx:0.5,fy:0.5};
    SP_B3B.wmPos="br";SP_B3B.wmTile=false;SP_B3B.rotBase=90;SP_B3B.flipDir="h";SP_B3B.bgSplit=50;
    window.__spSqOff=SP_B3B.sq;window.__spCircOff=SP_B3B.circ;
  }
  var mode=activeTool.imgMode;
  if(mode==="crop42")spCropInit();
  else if(mode==="cropsquare"||mode==="circlecrop")spSqInit(mode);
  else if(mode==="watermark")spWmInit();
  else if(mode==="rotate90")spRotInit();
  else if(mode==="flip")spFlipInit();
  else if(mode==="bgremove")spBgInit();
  spB3bRefresh();
}
function spB3bRefresh(){
  if(!activeTool||!SP_B3B_MODES[activeTool.imgMode])return;
  var mode=activeTool.imgMode;
  if(mode==="crop42")spCropRefresh();
  else if(mode==="cropsquare"||mode==="circlecrop")spSqRefresh(mode);
  else if(mode==="watermark")spWmRefresh();
  else if(mode==="rotate90")spRotRefresh();
  else if(mode==="flip")spFlipRefresh();
  else if(mode==="bgremove")spBgRefresh();
}
/* Smart output format shared by crop/watermark/bgremove: never silently
   inflate a photo to PNG. Explicit choice always wins. */
function spB3bFmt(f,img,alpha,choice){
  if(choice&&choice!=="auto")return choice;
  if(alpha)return "image/png";
  var src=spSrcMime(f);
  if(src==="image/jpeg"||src==="image/gif"||src==="image/webp")return "image/jpeg";
  if(src==="image/png"){
    var bpp=img&&img.width?f.size/(img.width*img.height):0;
    return bpp>0.35?"image/jpeg":"image/png";
  }
  return "image/png";
}
function spB3bFmtNote(f,img,alpha,choice){
  var mime=spB3bFmt(f,img,alpha,choice);
  if(choice&&choice!=="auto")return "Downloads as "+spMimeLabel(mime)+".";
  if(alpha)return "Downloads as PNG so the transparency is kept.";
  if(mime==="image/jpeg")return "Downloads as JPG — a photo as PNG would be several times bigger for no visible gain. Pick PNG below if you need it exact.";
  return "Downloads as PNG — this looks like a graphic or screenshot, where PNG stays crisp and small.";
}
function spCanvasBlob(cv,mime,q){
  return new Promise(function(res){cv.toBlob(function(b){res(b);},mime,q);});
}
/* Batch runner for watermark/rotate/flip: per-file isolation, deduped ZIP
   names, honest N-of-M counts, orientation skips named. */
function spB3bBatch(files,msg,opts){
  var used={},results=[],failed=[],skipped=[],notes=[];
  var chain=Promise.resolve();
  files.forEach(function(f){
    chain=chain.then(function(){
      return spLoadImgFile(f).then(function(o){
        var img=o.img;
        if(opts.filter){
          var isP=img.height>img.width,isL=img.width>img.height;
          if((opts.filter==="portrait"&&!isP)||(opts.filter==="landscape"&&!isL)){
            URL.revokeObjectURL(o.url);
            skipped.push(f.name+" ("+img.width+"×"+img.height+")");
            return;
          }
        }
        var alpha=spAlphaOf(f,img);
        var gifP=(spSrcMime(f)==="image/gif")?spGifFrames(f):Promise.resolve(1);
        return gifP.then(function(frames){
          return opts.process(f,img,alpha).then(function(r){
            URL.revokeObjectURL(o.url);
            if(!r||!r.blob)throw new Error("encode");
            r.file=f;r.iw=img.width;r.ih=img.height;r.frames=frames;
            if(files.length>1)r.name=spDedupeName(r.name,used);
            results.push(r);
          });
        });
      }).catch(function(){failed.push(f.name);});
    });
  });
  chain.then(function(){
    if(!results.length){
      var why=skipped.length&&!failed.length?
        "None of those images match the orientation filter — "+skipped.join(", ")+" skipped. Change the filter and run again.":
        "None of those images could be processed here — "+failed.concat(skipped).join(", ")+". Try JPG or PNG copies.";
      msg.textContent=why;msg.className="msg err";return;
    }
    var gifN=results.filter(function(r){return r.frames>1;}).length;
    if(gifN)notes.push(gifN+(gifN===1?" animated GIF became":" animated GIFs became")+" a still picture (first frame only) — animation is not kept.");
    if(opts.notes)opts.notes.forEach(function(n){notes.push(n);});
    if(results.length===1&&files.length===1){
      var r=results[0];
      var lines=[spImgSummary(r.file,r.iw,r.ih,r.blob,r.w,r.h)];
      (r.lines||[]).forEach(function(n){lines.push(n);});
      notes.forEach(function(n){lines.push(n);});
      spImgResult({file:r.file,blob:r.blob,name:r.name,
        previewUrl:URL.createObjectURL(r.blob),previewAlt:opts.alt,
        title:opts.title(r),lines:lines});
      msg.textContent="Done — use the Download bar below.";msg.className="msg ok";
      return;
    }
    if(typeof JSZip==="undefined"){msg.textContent="The ZIP engine didn't load — reload the page.";msg.className="msg err";return;}
    var zip=new JSZip(),totIn=0,totOut=0;
    results.forEach(function(r){zip.file(r.name,r.blob);totIn+=r.file.size;totOut+=r.blob.size;});
    zip.generateAsync({type:"blob"}).then(function(zb){
      var zipNameGen=spConvName(results[0].file,"zip",opts.verb+"-images");
      var lines=[results.length+" of "+files.length+" images "+opts.verb+" → "+zipNameGen+" · "+
        fmtBytes(totIn)+" → "+fmtBytes(totOut)+spImgPct(totIn,totOut)+" (before ZIP packing)."];
      lines.push("Inside: "+results.slice(0,10).map(function(r){
        return esc(r.name)+" ("+r.iw+"×"+r.ih+" → "+r.w+"×"+r.h+", "+fmtBytes(r.blob.size)+")";
      }).join(", ")+(results.length>10?" and "+(results.length-10)+" more":"")+".");
      if(skipped.length)lines.push(skipped.length+(skipped.length===1?" image was":" images were")+" skipped by the orientation filter and "+(skipped.length===1?"is":"are")+" not in the ZIP: "+skipped.map(esc).join(", ")+".");
      if(failed.length)lines.push("⚠ "+failed.length+" could not be read and "+(failed.length===1?"is":"are")+" not in the ZIP: "+failed.map(esc).join(", ")+".");
      notes.forEach(function(n){lines.push(n);});
      spImgResult({file:results[0].file,blob:zb,name:zipNameGen,carryBlob:null,carryName:zipNameGen,
        title:results.length+" of "+files.length+" images "+opts.verb+" — ZIP is ready",lines:lines,
        next:opts.next});
      msg.textContent="Done — "+results.length+" of "+files.length+" "+opts.verb+
        (skipped.length?"; "+skipped.length+" skipped by the filter":"")+
        (failed.length?"; "+failed.length+" couldn't be read (named in the result)":"")+
        ". Use the Download bar below.";
      msg.className="msg ok";
    });
  });
}

/* ---------- CROP ---------- */
function spCropRatio(){
  var r=parseFloat(($("icRatio")&&$("icRatio").value)||"")||0;
  return r>0?r:0;
}
function spCropInit(){
  var d=spB3bStage();if(!d||$("spCropStage"))return;
  ["icX","icY","icRW","icRH","icW"].forEach(spB3bHideField);
  var ratioRow=$("icRatio")?$("icRatio").parentNode.parentNode:null;
  d.innerHTML=
  '<div class="st-preset-pills" id="spCropPills">'+
  [["","Free"],["1","1:1 Square"],["0.8","4:5 Portrait"],["1.5","3:2 Photo"],["1.7778","16:9 Wide"],["0.5625","9:16 Story"],["1.3333","4:3"]].map(function(p){
    return '<button type="button" data-cropratio="'+p[0]+'">'+p[1]+'</button>';
  }).join("")+'</div>'+
  '<div class="spb3b-note" id="spCropHint">Pick an image and it appears here — drag the box, pull its handles, or type exact pixels. Arrow keys nudge the box (Shift = bigger steps, Alt+arrows resize).</div>'+
  '<div class="spb3b-stage" id="spCropStage" hidden><img id="spCropImg" alt="Your image with the crop box on it">'+
  '<div class="spb3b-crop" id="spCropBox" tabindex="0" role="slider" aria-label="Crop box. Arrow keys move it, Alt plus arrow keys resize it.">'+
  ["nw","n","ne","e","se","s","sw","w"].map(function(h){return '<i class="spb3b-h" data-h="'+h+'"></i>';}).join("")+
  '</div></div>'+
  '<div class="spb3b-px">'+
  '<div><label class="f" for="icPxX">Left (px)</label><input type="number" id="icPxX" min="0"></div>'+
  '<div><label class="f" for="icPxY">Top (px)</label><input type="number" id="icPxY" min="0"></div>'+
  '<div><label class="f" for="icPxW">Width (px)</label><input type="number" id="icPxW" min="1"></div>'+
  '<div><label class="f" for="icPxH">Height (px)</label><input type="number" id="icPxH" min="1"></div>'+
  '<div><label class="f" for="icFmt">Download as</label><select id="icFmt"><option value="auto">Best match (recommended)</option><option value="image/jpeg">JPG — smallest for photos</option><option value="image/png">PNG — exact pixels</option><option value="image/webp">WebP — small, keeps transparency</option></select></div>'+
  '</div>'+
  '<div class="spb3b-note" id="spCropNote" aria-live="polite"></div>';
  if(ratioRow&&ratioRow.parentNode===d.parentNode){}
  Array.prototype.forEach.call(d.querySelectorAll("[data-cropratio]"),function(b){
    b.addEventListener("click",function(){
      if($("icRatio"))$("icRatio").value=b.getAttribute("data-cropratio");
      SP_B3B.crop=null;spCropRefresh();
    });
  });
  ["icPxX","icPxY","icPxW","icPxH"].forEach(function(id){
    $(id).addEventListener("input",function(){
      var img=SP_B3B.img;if(!img)return;
      var c={x:parseFloat($("icPxX").value)||0,y:parseFloat($("icPxY").value)||0,
             w:parseFloat($("icPxW").value)||1,h:parseFloat($("icPxH").value)||1};
      var ratio=spCropRatio();
      if(ratio&&(id==="icPxW"||id==="icPxH")){
        if(id==="icPxW")c.h=c.w/ratio;else c.w=c.h*ratio;
      }
      spCropSet(c,img,true);
    });
  });
  $("icFmt").addEventListener("change",function(){spCropRefresh();if(typeof spImgControls==="function")spImgControls();});
  if($("icRatio"))$("icRatio").addEventListener("change",function(){SP_B3B.crop=null;spCropRefresh();});
  spCropWireDrag();
}
function spCropDefault(img){
  var ratio=spCropRatio();
  if(ratio){
    var wpct=Math.max(5,Math.min(100,parseFloat(($("icW")&&$("icW").value)||"90")||90));
    var w=img.width*wpct/100,h=w/ratio;
    if(h>img.height){h=img.height;w=h*ratio;}
    return {x:(img.width-w)/2,y:(img.height-h)/2,w:w,h:h};
  }
  return {x:img.width*0.1,y:img.height*0.1,w:img.width*0.8,h:img.height*0.8};
}
function spCropSet(c,img,fromInput){
  var ratio=spCropRatio();
  c.w=Math.max(1,Math.min(img.width,c.w));
  c.h=Math.max(1,Math.min(img.height,c.h));
  if(ratio){
    c.h=c.w/ratio;
    if(c.h>img.height){c.h=img.height;c.w=c.h*ratio;}
    if(c.w>img.width){c.w=img.width;c.h=c.w/ratio;}
  }
  c.x=Math.max(0,Math.min(img.width-c.w,c.x));
  c.y=Math.max(0,Math.min(img.height-c.h,c.y));
  SP_B3B.crop={x:Math.round(c.x),y:Math.round(c.y),w:Math.max(1,Math.round(c.w)),h:Math.max(1,Math.round(c.h))};
  var box=$("spCropBox");
  if(box){
    box.style.left=(SP_B3B.crop.x/img.width*100)+"%";
    box.style.top=(SP_B3B.crop.y/img.height*100)+"%";
    box.style.width=(SP_B3B.crop.w/img.width*100)+"%";
    box.style.height=(SP_B3B.crop.h/img.height*100)+"%";
  }
  if(!fromInput){
    if($("icPxX"))$("icPxX").value=SP_B3B.crop.x;
    if($("icPxY"))$("icPxY").value=SP_B3B.crop.y;
    if($("icPxW"))$("icPxW").value=SP_B3B.crop.w;
    if($("icPxH"))$("icPxH").value=SP_B3B.crop.h;
  }else{
    if($("icPxX")&&document.activeElement!==$("icPxX"))$("icPxX").value=SP_B3B.crop.x;
    if($("icPxY")&&document.activeElement!==$("icPxY"))$("icPxY").value=SP_B3B.crop.y;
    if($("icPxW")&&document.activeElement!==$("icPxW"))$("icPxW").value=SP_B3B.crop.w;
    if($("icPxH")&&document.activeElement!==$("icPxH"))$("icPxH").value=SP_B3B.crop.h;
  }
  /* keep the legacy % fields in sync for any other reader */
  if($("icX"))$("icX").value=(SP_B3B.crop.x/img.width*100).toFixed(2);
  if($("icY"))$("icY").value=(SP_B3B.crop.y/img.height*100).toFixed(2);
  if($("icRW"))$("icRW").value=(SP_B3B.crop.w/img.width*100).toFixed(2);
  if($("icRH"))$("icRH").value=(SP_B3B.crop.h/img.height*100).toFixed(2);
  var note=$("spCropNote");
  if(note){
    var f=spB3Files()[0];
    var alpha=f?spAlphaOf(f,img):false;
    var choice=($("icFmt")&&$("icFmt").value)||"auto";
    note.innerHTML="Crop result: <b>"+SP_B3B.crop.w+"×"+SP_B3B.crop.h+" px</b> from "+img.width+"×"+img.height+
      (ratio?" · ratio locked":" · free shape")+". "+(f?spB3bFmtNote(f,img,alpha,choice):"");
  }
  var pills=$("spCropPills");
  if(pills)Array.prototype.forEach.call(pills.querySelectorAll("button"),function(b){
    b.classList.toggle("on",b.getAttribute("data-cropratio")===((($("icRatio")||{}).value)||""));
  });
}
function spCropRefresh(){
  if(!$("spCropStage"))return;
  spB3bFirstImg(function(f,img){
    var stage=$("spCropStage"),hint=$("spCropHint");
    if(!img){
      stage.hidden=true;
      if(hint)hint.textContent=f?"That image could not be opened here — try a JPG or PNG copy.":
        "Pick an image and it appears here — drag the box, pull its handles, or type exact pixels. Arrow keys nudge the box (Shift = bigger steps, Alt+arrows resize).";
      var note=$("spCropNote");if(note)note.textContent="";
      return;
    }
    stage.hidden=false;
    if(hint)hint.textContent="Drag the box to move it, pull a handle to resize. The dimmed part is cut away. Arrow keys nudge (Shift = bigger steps, Alt+arrows resize).";
    var im=$("spCropImg");
    if(im&&SP_B3B.url&&im.src!==SP_B3B.url)im.src=SP_B3B.url;
    if(!SP_B3B.crop)SP_B3B.crop=spCropDefault(img);
    spCropSet(SP_B3B.crop,img,false);
  });
}
function spCropWireDrag(){
  var box=$("spCropBox"),stage=$("spCropStage");
  if(!box||box.getAttribute("data-wired"))return;
  box.setAttribute("data-wired","1");
  var drag=null;
  box.addEventListener("pointerdown",function(e){
    var img=SP_B3B.img;if(!img||!SP_B3B.crop)return;
    var h=e.target&&e.target.getAttribute?e.target.getAttribute("data-h"):null;
    drag={h:h||"move",sx:e.clientX,sy:e.clientY,c0:{x:SP_B3B.crop.x,y:SP_B3B.crop.y,w:SP_B3B.crop.w,h:SP_B3B.crop.h}};
    try{box.setPointerCapture(e.pointerId);}catch(err){}
    e.preventDefault();
  });
  box.addEventListener("pointermove",function(e){
    if(!drag)return;
    var img=SP_B3B.img;if(!img)return;
    var rect=stage.getBoundingClientRect();
    if(!rect.width)return;
    var dx=(e.clientX-drag.sx)*img.width/rect.width;
    var dy=(e.clientY-drag.sy)*img.height/rect.height;
    var c={x:drag.c0.x,y:drag.c0.y,w:drag.c0.w,h:drag.c0.h};
    var ratio=spCropRatio(),h=drag.h;
    if(h==="move"){c.x+=dx;c.y+=dy;}
    else{
      if(h.indexOf("e")>=0)c.w=drag.c0.w+dx;
      if(h.indexOf("w")>=0){c.x=drag.c0.x+dx;c.w=drag.c0.w-dx;}
      if(h.indexOf("s")>=0)c.h=drag.c0.h+dy;
      if(h.indexOf("n")>=0){c.y=drag.c0.y+dy;c.h=drag.c0.h-dy;}
      if(ratio){
        if(h==="n"||h==="s"){c.w=c.h*ratio;c.x=drag.c0.x+(drag.c0.w-c.w)/2;}
        else{
          var nh=c.w/ratio;
          if(h.indexOf("n")>=0)c.y=drag.c0.y+drag.c0.h-nh;
          c.h=nh;
        }
      }
      if(c.w<8){if(h.indexOf("w")>=0)c.x=drag.c0.x+drag.c0.w-8;c.w=8;}
      if(c.h<8){if(h.indexOf("n")>=0)c.y=drag.c0.y+drag.c0.h-8;c.h=8;}
    }
    spCropSet(c,img,false);
    e.preventDefault();
  });
  ["pointerup","pointercancel"].forEach(function(ev){
    box.addEventListener(ev,function(){drag=null;});
  });
  box.addEventListener("keydown",function(e){
    var img=SP_B3B.img;if(!img||!SP_B3B.crop)return;
    var step=e.shiftKey?10:1,c={x:SP_B3B.crop.x,y:SP_B3B.crop.y,w:SP_B3B.crop.w,h:SP_B3B.crop.h},used=true;
    if(e.altKey){
      if(e.key==="ArrowRight")c.w+=step;
      else if(e.key==="ArrowLeft")c.w-=step;
      else if(e.key==="ArrowDown")c.h+=step;
      else if(e.key==="ArrowUp")c.h-=step;
      else used=false;
    }else{
      if(e.key==="ArrowRight")c.x+=step;
      else if(e.key==="ArrowLeft")c.x-=step;
      else if(e.key==="ArrowDown")c.y+=step;
      else if(e.key==="ArrowUp")c.y-=step;
      else used=false;
    }
    if(used){spCropSet(c,img,false);e.preventDefault();}
  });
}

/* ---------- SQUARE / CIRCLE position ---------- */
function spSqInit(mode){
  var d=spB3bStage();if(!d||$("spSqStage"))return;
  var circle=mode==="circlecrop";
  d.innerHTML=
  '<div class="spb3b-note" id="spSqHint">Pick an image and it appears here — drag the '+(circle?"circle":"square")+' to choose which part stays. The dimmed part is cut away.</div>'+
  '<div class="spb3b-stage" id="spSqStage" hidden><img id="spSqImg" alt="Your image with the '+(circle?"circle":"square")+' on it">'+
  '<div class="spb3b-crop'+(circle?" circle":"")+'" id="spSqBox" tabindex="0" role="slider" aria-label="'+(circle?"Circle":"Square")+' position. Arrow keys move it."></div></div>'+
  '<div class="st-preset-pills" id="spSqPills">'+
  [["0","Start"],["0.5","Centre"],["1","End"]].map(function(p){
    return '<button type="button" data-sqpos="'+p[0]+'">'+p[1]+'</button>';
  }).join("")+'</div>'+
  '<div class="spb3b-note" id="spSqNote" aria-live="polite"></div>';
  Array.prototype.forEach.call(d.querySelectorAll("[data-sqpos]"),function(b){
    b.addEventListener("click",function(){
      var v=parseFloat(b.getAttribute("data-sqpos"));
      var off=circle?SP_B3B.circ:SP_B3B.sq;
      var img=SP_B3B.img;
      if(img){if(img.width>=img.height)off.fx=v;else off.fy=v;}
      else{off.fx=v;off.fy=v;}
      spSqRefresh(mode);
    });
  });
  var box=$("spSqBox"),stage=$("spSqStage"),drag=null;
  box.addEventListener("pointerdown",function(e){
    var img=SP_B3B.img;if(!img)return;
    var off=circle?SP_B3B.circ:SP_B3B.sq;
    drag={sx:e.clientX,sy:e.clientY,fx:off.fx,fy:off.fy};
    try{box.setPointerCapture(e.pointerId);}catch(err){}
    e.preventDefault();
  });
  box.addEventListener("pointermove",function(e){
    if(!drag)return;
    var img=SP_B3B.img;if(!img)return;
    var rect=stage.getBoundingClientRect();if(!rect.width)return;
    var side=Math.min(img.width,img.height);
    var slackX=img.width-side,slackY=img.height-side;
    var off=circle?SP_B3B.circ:SP_B3B.sq;
    if(slackX>0)off.fx=Math.max(0,Math.min(1,drag.fx+(e.clientX-drag.sx)*img.width/rect.width/slackX));
    if(slackY>0)off.fy=Math.max(0,Math.min(1,drag.fy+(e.clientY-drag.sy)*img.height/rect.height/slackY));
    spSqPlace(mode,img);
    e.preventDefault();
  });
  ["pointerup","pointercancel"].forEach(function(ev){box.addEventListener(ev,function(){drag=null;});});
  box.addEventListener("keydown",function(e){
    var img=SP_B3B.img;if(!img)return;
    var off=circle?SP_B3B.circ:SP_B3B.sq,step=e.shiftKey?0.1:0.02,used=true;
    if(e.key==="ArrowRight")off.fx=Math.min(1,off.fx+step);
    else if(e.key==="ArrowLeft")off.fx=Math.max(0,off.fx-step);
    else if(e.key==="ArrowDown")off.fy=Math.min(1,off.fy+step);
    else if(e.key==="ArrowUp")off.fy=Math.max(0,off.fy-step);
    else used=false;
    if(used){spSqPlace(mode,img);e.preventDefault();}
  });
}
function spSqPlace(mode,img){
  var circle=mode==="circlecrop";
  var off=circle?SP_B3B.circ:SP_B3B.sq;
  window.__spSqOff=SP_B3B.sq;window.__spCircOff=SP_B3B.circ;
  var side=Math.min(img.width,img.height);
  var sx=(img.width-side)*off.fx,sy=(img.height-side)*off.fy;
  var box=$("spSqBox");
  if(box){
    box.style.left=(sx/img.width*100)+"%";
    box.style.top=(sy/img.height*100)+"%";
    box.style.width=(side/img.width*100)+"%";
    box.style.height=(side/img.height*100)+"%";
  }
  var note=$("spSqNote");
  if(note){
    var where=img.width===img.height?"the whole image is already square":
      img.width>img.height?(off.fx<0.34?"the left part":off.fx>0.66?"the right part":"the centre"):
      (off.fy<0.34?"the top part":off.fy>0.66?"the bottom part":"the centre");
    note.innerHTML="Keeps <b>"+where+"</b> — result <b>"+side+"×"+side+" px</b> from "+img.width+"×"+img.height+
      (circle?". Downloads as PNG so the corners stay transparent.":".");
  }
  var pills=$("spSqPills");
  if(pills){
    var cur=img.width>=img.height?off.fx:off.fy;
    Array.prototype.forEach.call(pills.querySelectorAll("button"),function(b){
      b.classList.toggle("on",Math.abs(parseFloat(b.getAttribute("data-sqpos"))-cur)<0.01);
    });
  }
}
function spSqRefresh(mode){
  if(!$("spSqStage"))return;
  spB3bFirstImg(function(f,img){
    var stage=$("spSqStage");
    if(!img){stage.hidden=true;var n=$("spSqNote");if(n)n.textContent="";return;}
    stage.hidden=false;
    var im=$("spSqImg");
    if(im&&SP_B3B.url&&im.src!==SP_B3B.url)im.src=SP_B3B.url;
    spSqPlace(mode,img);
  });
}

/* ---------- WATERMARK ---------- */
function spWmOpts(){
  return {
    text:(($("iwText")&&$("iwText").value)||"").trim(),
    pos:SP_B3B.wmPos,tile:SP_B3B.wmTile,
    opacity:(parseFloat(($("iwOpacity")&&$("iwOpacity").value)||"45")||45)/100,
    size:(parseFloat(($("iwSize")&&$("iwSize").value)||"100")||100)/100,
    style:($("iwStyle")&&$("iwStyle").value)||"auto",
    fmt:($("iwFmt")&&$("iwFmt").value)||"auto",
    logo:SP_B3B.logoImg
  };
}
function spWmAnchor(pos,W,H,pad){
  var col=pos.charAt(1),row=pos.charAt(0);
  return {
    x:col==="l"?pad:col==="c"?W/2:W-pad,
    y:row==="t"?pad:row==="m"?H/2:H-pad,
    align:col==="l"?"left":col==="c"?"center":"right",
    baseline:row==="t"?"top":row==="m"?"middle":"bottom"
  };
}
function spWmDraw(ctx,img,W,H,o){
  ctx.drawImage(img,0,0,W,H);
  var fs=Math.max(10,Math.round(W*0.045*o.size));
  ctx.save();
  ctx.globalAlpha=o.opacity;
  var dark=o.style==="black";
  ctx.fillStyle=dark?"#111111":"#ffffff";
  ctx.strokeStyle=dark?"rgba(255,255,255,0.7)":"rgba(0,0,0,0.65)";
  ctx.lineWidth=Math.max(1,fs/7);
  ctx.shadowColor=dark?"rgba(255,255,255,0.5)":"rgba(0,0,0,0.45)";
  ctx.shadowBlur=fs/6;ctx.shadowOffsetY=fs/14;
  ctx.font="700 "+fs+"px Arial, sans-serif";
  ctx.lineJoin="round";
  function stampText(x,y){
    if(!o.text)return;
    ctx.strokeText(o.text,x,y);ctx.fillText(o.text,x,y);
  }
  function stampLogo(cx,cy,align,baseline){
    if(!o.logo)return;
    var lw=W*0.25*o.size,lh=lw*o.logo.height/Math.max(1,o.logo.width);
    var x=align==="left"?cx:align==="center"?cx-lw/2:cx-lw;
    var y=baseline==="top"?cy:baseline==="middle"?cy-lh/2:cy-lh;
    ctx.drawImage(o.logo,x,y,lw,lh);
  }
  if(o.tile){
    ctx.translate(W/2,H/2);ctx.rotate(-Math.PI/7);
    ctx.textAlign="center";ctx.textBaseline="middle";
    var tw=o.text?ctx.measureText(o.text).width:0;
    var lw=o.logo?W*0.25*o.size:0;
    var stepX=Math.max(tw,lw)+fs*3,stepY=fs*4+(o.logo?lw*o.logo.height/Math.max(1,o.logo.width):0);
    for(var gy=-H;gy<H;gy+=stepY)for(var gx=-W;gx<W;gx+=stepX){
      stampText(gx,gy);
      if(o.logo)stampLogo(gx,gy+fs,"center","top");
    }
  }else{
    var pad=fs*0.8,a=spWmAnchor(o.pos,W,H,pad);
    ctx.textAlign=a.align;ctx.textBaseline=a.baseline;
    if(o.logo&&o.text){
      var lh2=W*0.25*o.size*o.logo.height/Math.max(1,o.logo.width);
      var dir=a.baseline==="top"?1:-1;
      stampLogo(a.x,a.y,a.align,a.baseline);
      ctx.textBaseline=dir>0?"top":"bottom";
      stampText(a.x,a.y+dir*(lh2+fs*0.35));
    }else if(o.logo){
      stampLogo(a.x,a.y,a.align,a.baseline);
    }else{
      stampText(a.x,a.y);
    }
  }
  ctx.restore();
}
function spWmInit(){
  var d=spB3bStage();if(!d||$("spWmStage"))return;
  spB3bHideField("iwPos");spB3bHideField("iwAlpha");
  var posNames={tl:"Top left",tc:"Top centre",tr:"Top right",ml:"Middle left",mc:"Centre",mr:"Middle right",bl:"Bottom left",bc:"Bottom centre",br:"Bottom right"};
  d.innerHTML=
  '<div class="row">'+
  '<div><label class="f">Position</label><span class="spb3b-grid9" id="spWmGrid" role="group" aria-label="Watermark position">'+
  ["tl","tc","tr","ml","mc","mr","bl","bc","br"].map(function(p){
    return '<button type="button" data-wmpos="'+p+'" aria-label="'+posNames[p]+'" title="'+posNames[p]+'">●</button>';
  }).join("")+'</span> '+
  '<button type="button" class="act2" id="spWmTile" aria-pressed="false">Tile across whole image (proof)</button></div>'+
  '<div><label class="f" for="iwOpacity">Opacity — <span id="iwOpacityVal">45</span>%</label><input type="range" id="iwOpacity" min="5" max="100" value="45"></div>'+
  '<div><label class="f" for="iwSize">Size — <span id="iwSizeVal">100</span>%</label><input type="range" id="iwSize" min="40" max="220" value="100"></div>'+
  '</div>'+
  '<div class="row">'+
  '<div><label class="f" for="iwStyle">Text colour</label><select id="iwStyle"><option value="auto">White with dark outline (reads on light and dark photos)</option><option value="black">Black with light outline</option></select></div>'+
  '<div><label class="f" for="iwFmt">Download as</label><select id="iwFmt"><option value="auto">Best match (recommended)</option><option value="image/jpeg">JPG — smallest for photos</option><option value="image/png">PNG — exact pixels, keeps transparency</option><option value="image/webp">WebP — small, keeps transparency</option></select></div>'+
  '<div><label class="f">Logo image (optional)</label><button type="button" class="act2" id="spWmLogoBtn">Choose a logo…</button> <span id="spWmLogoName" class="spb3b-note"></span>'+
  '<input type="file" id="iwLogo" accept="image/*" hidden></div>'+
  '</div>'+
  '<div class="spb3b-note" id="spWmHint">Pick an image (or a batch) and the watermark previews here live, exactly where it will land.</div>'+
  '<div class="spb3b-stage" id="spWmStage" hidden><canvas id="spWmCanvas" aria-label="Live preview of the watermarked image"></canvas></div>'+
  '<div class="spb3b-note" id="spWmNote" aria-live="polite"></div>';
  Array.prototype.forEach.call(d.querySelectorAll("[data-wmpos]"),function(b){
    b.addEventListener("click",function(){
      SP_B3B.wmPos=b.getAttribute("data-wmpos");SP_B3B.wmTile=false;
      if($("iwPos"))$("iwPos").value="corner";
      spWmRefresh();
    });
  });
  $("spWmTile").addEventListener("click",function(){
    SP_B3B.wmTile=!SP_B3B.wmTile;
    if($("iwPos"))$("iwPos").value=SP_B3B.wmTile?"tile":"corner";
    spWmRefresh();
  });
  ["iwOpacity","iwSize"].forEach(function(id){
    $(id).addEventListener("input",function(){
      $(id+"Val").textContent=$(id).value;
      if(id==="iwOpacity"&&$("iwAlpha"))$("iwAlpha").value=String(Math.max(0.05,Math.min(1,parseFloat($(id).value)/100)));
      spWmRefresh();
    });
  });
  ["iwStyle","iwFmt"].forEach(function(id){
    $(id).addEventListener("change",function(){spWmRefresh();if(typeof spImgControls==="function")spImgControls();});
  });
  if($("iwText"))$("iwText").addEventListener("input",spWmRefresh);
  $("spWmLogoBtn").addEventListener("click",function(){
    if(SP_B3B.logoFile){
      SP_B3B.logoFile=null;SP_B3B.logoImg=null;
      if(SP_B3B.logoUrl)URL.revokeObjectURL(SP_B3B.logoUrl);
      SP_B3B.logoUrl=null;$("iwLogo").value="";
      spWmRefresh();return;
    }
    $("iwLogo").click();
  });
  $("iwLogo").addEventListener("change",function(){
    var f=$("iwLogo").files[0];if(!f)return;
    spLoadImgFile(f).then(function(o){
      SP_B3B.logoFile=f;SP_B3B.logoImg=o.img;SP_B3B.logoUrl=o.url;
      spWmRefresh();
    }).catch(function(){
      $("spWmLogoName").textContent="“"+f.name+"” could not be read as an image — try a PNG or JPG logo.";
    });
  });
}
function spWmRefresh(){
  if(!$("spWmStage"))return;
  var grid=$("spWmGrid");
  if(grid)Array.prototype.forEach.call(grid.querySelectorAll("button"),function(b){
    b.classList.toggle("on",!SP_B3B.wmTile&&b.getAttribute("data-wmpos")===SP_B3B.wmPos);
  });
  var tile=$("spWmTile");
  if(tile){tile.setAttribute("aria-pressed",SP_B3B.wmTile?"true":"false");tile.classList.toggle("on",SP_B3B.wmTile);}
  var ln=$("spWmLogoName"),lb=$("spWmLogoBtn");
  if(ln)ln.textContent=SP_B3B.logoFile?SP_B3B.logoFile.name:"";
  if(lb)lb.textContent=SP_B3B.logoFile?"Remove logo":"Choose a logo…";
  spB3bFirstImg(function(f,img){
    var stage=$("spWmStage"),note=$("spWmNote"),hint=$("spWmHint");
    if(!img){stage.hidden=true;if(note)note.textContent="";return;}
    stage.hidden=false;
    if(hint)hint.textContent="Live preview — this is where the watermark lands. Change the text, position, opacity or size and watch it move.";
    var cv=$("spWmCanvas");
    var sc=Math.min(1,900/Math.max(1,img.width));
    cv.width=Math.max(1,Math.round(img.width*sc));
    cv.height=Math.max(1,Math.round(img.height*sc));
    spWmDraw(cv.getContext("2d"),img,cv.width,cv.height,spWmOpts());
    if(note){
      var files=spB3Files();
      var alpha=spAlphaOf(f,img);
      note.innerHTML=(files.length>1?"Previewing the first of <b>"+files.length+" images</b> — the same watermark goes on all of them, back as one ZIP. ":"")+
        spB3bFmtNote(f,img,alpha,spWmOpts().fmt);
    }
  });
}
function spWatermarkRun(files,msg){
  var o=spWmOpts();
  if(!o.text&&!o.logo){
    msg.textContent="Enter the watermark text first — or choose a logo image.";
    msg.className="msg err";return;
  }
  var q=(parseInt(($("imgQuality")&&$("imgQuality").value)||"80",10)||80)/100;
  spB3bBatch(files,msg,{
    verb:"watermarked",zipName:"watermarked-images.zip",alt:"Watermarked version of your image",
    title:function(r){return "Watermark added — "+r.name+" is ready";},
    next:[["image-compress","Compress images",false],["img-stripmeta","Strip metadata",false]],
    process:function(f,img,alpha){
      var mime=spB3bFmt(f,img,alpha,o.fmt);
      var cv=document.createElement("canvas");cv.width=img.width;cv.height=img.height;
      var ctx=cv.getContext("2d");
      if(mime==="image/jpeg"){ctx.fillStyle="#ffffff";ctx.fillRect(0,0,cv.width,cv.height);}
      spWmDraw(ctx,img,cv.width,cv.height,o);
      return spCanvasBlob(cv,mime,q).then(function(blob){
        var lines=[spB3bFmtNote(f,img,alpha,o.fmt)];
        if(alpha&&mime==="image/jpeg")lines.push("Transparency was flattened onto white (JPG cannot keep it).");
        return {blob:blob,name:spConvName(f,spMimeExt(mime),"watermarked"),w:cv.width,h:cv.height,lines:lines};
      });
    }
  });
}

/* ---------- ROTATE ---------- */
function spRotAngle(){
  var fine=parseFloat(($("rotFine")&&$("rotFine").value)||"0")||0;
  return SP_B3B.rotBase+fine;
}
function spRotDims(w,h,deg){
  var rad=deg*Math.PI/180,cos=Math.abs(Math.cos(rad)),sin=Math.abs(Math.sin(rad));
  return {w:Math.max(1,Math.round(w*cos+h*sin)),h:Math.max(1,Math.round(w*sin+h*cos))};
}
function spRotDraw(ctx,img,W,H,deg,fill){
  var d=spRotDims(W,H,deg);
  if(fill){ctx.fillStyle=fill;ctx.fillRect(0,0,d.w,d.h);}
  ctx.save();
  ctx.translate(d.w/2,d.h/2);
  ctx.rotate(deg*Math.PI/180);
  ctx.drawImage(img,-W/2,-H/2,W,H);
  ctx.restore();
  return d;
}
function spRotFill(){
  var v=($("rotFill")&&$("rotFill").value)||"white";
  if(v==="transparent")return null;
  if(v==="custom")return ($("rotFillColor")&&$("rotFillColor").value)||"#ffffff";
  return v==="black"?"#000000":"#ffffff";
}
function spRotInit(){
  var d=spB3bStage();if(!d||$("spRotStage"))return;
  d.innerHTML=
  '<div class="st-preset-pills" id="spRotPills">'+
  [["90","90° clockwise"],["-90","90° counter-clockwise"],["180","180°"],["0","Straighten only"]].map(function(p){
    return '<button type="button" data-rotbase="'+p[0]+'">'+p[1]+'</button>';
  }).join("")+'</div>'+
  '<div class="row">'+
  '<div><label class="f" for="rotFine">Straighten — <span id="rotFineVal">0</span>°</label><input type="range" id="rotFine" min="-45" max="45" step="0.5" value="0"></div>'+
  '<div><label class="f" for="rotFill">Corners after straightening</label><select id="rotFill"><option value="white">Fill with white</option><option value="black">Fill with black</option><option value="custom">Fill with a colour →</option><option value="transparent">Keep transparent (PNG)</option></select></div>'+
  '<div><label class="f" for="rotFillColor">Fill colour</label><input type="color" id="rotFillColor" value="#ffffff"></div>'+
  '<div><label class="f" for="rotFilter">Batch: only rotate</label><select id="rotFilter"><option value="all">Every image</option><option value="portrait">Portrait images only</option><option value="landscape">Landscape images only</option></select></div>'+
  '</div>'+
  '<div class="spb3b-note" id="spRotHint">Pick an image (or a batch) and the rotated result previews here. Phone photos are shown the right way up first (their EXIF orientation), then rotated — never double-rotated.</div>'+
  '<div class="spb3b-stage" id="spRotStage" hidden><canvas id="spRotCanvas" aria-label="Live preview of the rotated image"></canvas></div>'+
  '<div class="spb3b-note" id="spRotNote" aria-live="polite"></div>';
  Array.prototype.forEach.call(d.querySelectorAll("[data-rotbase]"),function(b){
    b.addEventListener("click",function(){SP_B3B.rotBase=parseFloat(b.getAttribute("data-rotbase"));spRotRefresh();});
  });
  $("rotFine").addEventListener("input",function(){$("rotFineVal").textContent=$("rotFine").value;spRotRefresh();});
  ["rotFill","rotFilter"].forEach(function(id){
    $(id).addEventListener("change",function(){spRotRefresh();if(typeof spImgControls==="function")spImgControls();});
  });
  $("rotFillColor").addEventListener("input",spRotRefresh);
}
function spRotRefresh(){
  if(!$("spRotStage"))return;
  var pills=$("spRotPills");
  if(pills)Array.prototype.forEach.call(pills.querySelectorAll("button"),function(b){
    b.classList.toggle("on",parseFloat(b.getAttribute("data-rotbase"))===SP_B3B.rotBase);
  });
  spB3bFirstImg(function(f,img){
    var stage=$("spRotStage"),note=$("spRotNote");
    if(!img){stage.hidden=true;if(note)note.textContent="";return;}
    stage.hidden=false;
    var deg=spRotAngle(),fill=spRotFill();
    var sc=Math.min(1,760/Math.max(img.width,img.height));
    var pw=Math.max(1,Math.round(img.width*sc)),ph=Math.max(1,Math.round(img.height*sc));
    var dims=spRotDims(pw,ph,deg);
    var cv=$("spRotCanvas");cv.width=dims.w;cv.height=dims.h;
    var ctx=cv.getContext("2d");
    if(!fill){
      /* checkerboard behind transparent corners in the preview only */
      ctx.fillStyle="#f4efe2";ctx.fillRect(0,0,cv.width,cv.height);
      ctx.fillStyle="#cfc8b8";
      for(var yy=0;yy<cv.height;yy+=20)for(var xx=0;xx<cv.width;xx+=20){
        if(((xx+yy)/20)%2===0)ctx.fillRect(xx,yy,20,20);
      }
    }
    spRotDraw(ctx,img,pw,ph,deg,fill);
    if(note){
      var out=spRotDims(img.width,img.height,deg);
      var files=spB3Files();
      var fine=parseFloat(($("rotFine")&&$("rotFine").value)||"0")||0;
      note.innerHTML="Rotating <b>"+deg+"°</b>"+(fine?" (including "+fine+"° straighten)":"")+
        " — result <b>"+out.w+"×"+out.h+" px</b> from "+img.width+"×"+img.height+". "+
        (fill?("Empty corners are filled with "+(fill==="#ffffff"?"white":fill==="#000000"?"black":fill)+"."):
              "Empty corners stay transparent, so this downloads as PNG.")+
        (files.length>1?" Previewing the first of "+files.length+" images — all rotate the same way into one ZIP.":"");
    }
  });
}
function spRotateRun(files,msg){
  var deg=spRotAngle(),fill=spRotFill();
  var filter=($("rotFilter")&&$("rotFilter").value)||"all";
  var q=(parseInt(($("imgQuality")&&$("imgQuality").value)||"80",10)||80)/100;
  spB3bBatch(files,msg,{
    verb:"rotated",zipName:"rotated-images.zip",alt:"Rotated version of your image",
    filter:filter==="all"?null:filter,
    title:function(r){return "Rotated "+deg+"° — "+r.name+" is ready";},
    next:[["image-flip","Flip images",false],["image-compress","Compress images",false]],
    process:function(f,img,alpha){
      var dims=spRotDims(img.width,img.height,deg);
      var cv=document.createElement("canvas");cv.width=dims.w;cv.height=dims.h;
      spRotDraw(cv.getContext("2d"),img,img.width,img.height,deg,fill);
      var mime=!fill?"image/png":(spSrcMime(f)==="image/png"?"image/png":"image/jpeg");
      return spCanvasBlob(cv,mime,q).then(function(blob){
        var lines=["Rotated "+deg+"°. "+(fill?("Empty corners filled with "+(fill==="#ffffff"?"white":fill==="#000000"?"black":fill)+"."):"Empty corners kept transparent (PNG).")];
        return {blob:blob,name:spConvName(f,spMimeExt(mime),"rotated"),w:cv.width,h:cv.height,lines:lines};
      });
    }
  });
}

/* ---------- FLIP ---------- */
function spFlipDraw(ctx,img,W,H,dir){
  ctx.save();
  if(dir==="h"||dir==="both"){ctx.translate(W,0);ctx.scale(-1,1);}
  if(dir==="v"||dir==="both"){ctx.translate(0,H);ctx.scale(1,-1);}
  ctx.drawImage(img,0,0,W,H);
  ctx.restore();
}
function spFlipInit(){
  var d=spB3bStage();if(!d||$("spFlipStage"))return;
  d.innerHTML=
  '<div class="st-preset-pills" id="spFlipPills">'+
  [["h","Flip horizontally (mirror)"],["v","Flip vertically (upside down)"],["both","Flip both ways"]].map(function(p){
    return '<button type="button" data-flipdir="'+p[0]+'">'+p[1]+'</button>';
  }).join("")+'</div>'+
  '<div class="spb3b-note" id="spFlipHint">Pick an image (or a batch) and the flipped result previews here.</div>'+
  '<div class="spb3b-stage" id="spFlipStage" hidden><canvas id="spFlipCanvas" aria-label="Live preview of the flipped image"></canvas></div>'+
  '<div class="spb3b-note" id="spFlipNote" aria-live="polite"></div>';
  Array.prototype.forEach.call(d.querySelectorAll("[data-flipdir]"),function(b){
    b.addEventListener("click",function(){SP_B3B.flipDir=b.getAttribute("data-flipdir");spFlipRefresh();});
  });
}
function spFlipLabel(dir){
  return dir==="v"?"Flipped vertically":dir==="both"?"Flipped both ways":"Flipped horizontally";
}
function spFlipRefresh(){
  if(!$("spFlipStage"))return;
  var pills=$("spFlipPills");
  if(pills)Array.prototype.forEach.call(pills.querySelectorAll("button"),function(b){
    b.classList.toggle("on",b.getAttribute("data-flipdir")===SP_B3B.flipDir);
  });
  spB3bFirstImg(function(f,img){
    var stage=$("spFlipStage"),note=$("spFlipNote");
    if(!img){stage.hidden=true;if(note)note.textContent="";return;}
    stage.hidden=false;
    var sc=Math.min(1,760/Math.max(img.width,img.height));
    var cv=$("spFlipCanvas");
    cv.width=Math.max(1,Math.round(img.width*sc));
    cv.height=Math.max(1,Math.round(img.height*sc));
    spFlipDraw(cv.getContext("2d"),img,cv.width,cv.height,SP_B3B.flipDir);
    if(note){
      var files=spB3Files();
      note.innerHTML=spFlipLabel(SP_B3B.flipDir)+" — result <b>"+img.width+"×"+img.height+" px</b> (same size)."+
        (files.length>1?" Previewing the first of "+files.length+" images — all flip the same way into one ZIP.":"");
    }
  });
}
function spFlipRun(files,msg){
  var dir=SP_B3B.flipDir;
  var q=(parseInt(($("imgQuality")&&$("imgQuality").value)||"80",10)||80)/100;
  spB3bBatch(files,msg,{
    verb:"flipped",zipName:"flipped-images.zip",alt:"Flipped version of your image",
    title:function(r){return spFlipLabel(dir)+" — "+r.name+" is ready";},
    next:[["image-rotate","Rotate images",false],["image-compress","Compress images",false]],
    process:function(f,img,alpha){
      var cv=document.createElement("canvas");cv.width=img.width;cv.height=img.height;
      var mime=spSrcMime(f)==="image/png"?"image/png":"image/jpeg";
      var ctx=cv.getContext("2d");
      if(mime==="image/jpeg"){ctx.fillStyle="#ffffff";ctx.fillRect(0,0,cv.width,cv.height);}
      spFlipDraw(ctx,img,cv.width,cv.height,dir);
      return spCanvasBlob(cv,mime,q).then(function(blob){
        return {blob:blob,name:spConvName(f,spMimeExt(mime),"flipped"),w:cv.width,h:cv.height,
          lines:[spFlipLabel(dir)+"."]};
      });
    }
  });
}

/* ---------- BGREMOVE (colour key) ---------- */
function spBgOpts(){
  return {
    keySel:($("bgKey")&&$("bgKey").value)||"auto",
    color:($("bgColor")&&$("bgColor").value)||"#ffffff",
    tol:parseFloat(($("bgTol")&&$("bgTol").value)||"48")||48,
    feather:parseFloat(($("bgFeather")&&$("bgFeather").value)||"43")||0,
    out:($("bgOut")&&$("bgOut").value)||"transparent",
    outColor:($("bgOutColor")&&$("bgOutColor").value)||"#ffffff",
    fmt:($("bgFmt")&&$("bgFmt").value)||"auto"
  };
}
function spBgHexRgb(hex){
  var n=parseInt(String(hex||"#000000").slice(1),16);
  return [n>>16&255,n>>8&255,n&255];
}
function spBgRgbHex(c){
  return "#"+c.map(function(v){return Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,"0");}).join("");
}
/* Colour-key one image onto a W×H canvas. Returns {canvas,pct,key} where
   pct is how much of the image became (mostly) transparent. Shared by the
   live preview here and the full-size engine in app-part-17. */
function spBgKeyCanvas(img,W,H,o){
  var cv=document.createElement("canvas");cv.width=W;cv.height=H;
  var ctx=cv.getContext("2d",{willReadFrequently:true});
  ctx.drawImage(img,0,0,W,H);
  var id=ctx.getImageData(0,0,W,H),d=id.data,key;
  if(o.keySel==="white")key=[255,255,255];
  else if(o.keySel==="green")key=[0,255,0];
  else if(o.keySel==="blue")key=[0,0,255];
  else if(o.keySel==="custom")key=spBgHexRgb(o.color);
  else{
    var corners=[[0,0],[W-1,0],[0,H-1],[W-1,H-1]],ar=0,ag=0,ab=0;
    corners.forEach(function(cn){var ci=(cn[1]*W+cn[0])*4;ar+=d[ci];ag+=d[ci+1];ab+=d[ci+2];});
    key=[ar/4,ag/4,ab/4];
  }
  var feather=Math.max(0,o.feather),clear=0,total=W*H;
  var isGB=(o.keySel==="green"||o.keySel==="blue");
  for(var i=0;i<d.length;i+=4){
    var dr=d[i]-key[0],dg=d[i+1]-key[1],db=d[i+2]-key[2];
    var dist=Math.sqrt(dr*dr+dg*dg+db*db);
    if(dist<o.tol)d[i+3]=0;
    else if(feather>0&&dist<o.tol+feather)d[i+3]=Math.round(d[i+3]*(dist-o.tol)/feather);
    if(d[i+3]<128)clear++;
    if(isGB&&d[i+3]>0){
      var dom=o.keySel==="green"?d[i+1]:d[i+2];
      var other=Math.max(d[i],o.keySel==="green"?d[i+2]:d[i+1]);
      if(dom>other){if(o.keySel==="green")d[i+1]=other;else d[i+2]=other;}
    }
  }
  ctx.putImageData(id,0,0);
  if(o.out!=="transparent"){
    var bg=o.out==="white"?"#ffffff":o.outColor;
    var cv2=document.createElement("canvas");cv2.width=W;cv2.height=H;
    var ctx2=cv2.getContext("2d");
    ctx2.fillStyle=bg;ctx2.fillRect(0,0,W,H);
    ctx2.drawImage(cv,0,0);
    return {canvas:cv2,pct:total?clear/total*100:0,key:key};
  }
  return {canvas:cv,pct:total?clear/total*100:0,key:key};
}
function spBgInit(){
  var d=spB3bStage();if(!d||$("spBgStage"))return;
  d.innerHTML=
  '<div class="row">'+
  '<div><label class="f" for="bgFeather">Edge softness (feather) — <span id="bgFeatherVal">43</span></label><input type="range" id="bgFeather" min="0" max="120" value="43"></div>'+
  '<div><label class="f" for="bgOut">New background</label><select id="bgOut"><option value="transparent">Transparent (PNG cut-out)</option><option value="white">White</option><option value="custom">A colour →</option></select></div>'+
  '<div><label class="f" for="bgOutColor">Background colour</label><input type="color" id="bgOutColor" value="#ffffff"></div>'+
  '<div><label class="f" for="bgFmt">Download as</label><select id="bgFmt"><option value="auto">Best match (recommended)</option><option value="image/jpeg">JPG — smallest</option><option value="image/png">PNG — exact pixels</option></select></div>'+
  '</div>'+
  '<div class="spb3b-note" id="spBgHint">Pick an image and the cut-out previews here over a checkerboard — drag the divider to compare before and after, and tune tolerance and edge softness until the edge looks clean. This keys out one plain colour; for messy photo backgrounds use the AI tool below.</div>'+
  '<div class="spb3b-ba spb3b-checker" id="spBgStage" hidden>'+
  '<canvas id="spBgCanvas" aria-label="Preview of the image with its background removed"></canvas>'+
  '<img class="spb3b-before" id="spBgBefore" alt="">'+
  '<span class="spb3b-tag" style="left:8px">Before</span><span class="spb3b-tag" style="right:8px">After</span>'+
  '<div class="spb3b-splitline" id="spBgSplitLine"></div></div>'+
  '<div class="row"><div><label class="f" for="bgSplit">Before / after divider</label><input type="range" id="bgSplit" min="0" max="100" value="50"></div></div>'+
  '<div class="spb3b-note" id="spBgNote" aria-live="polite"></div>'+
  '<div class="spb3b-note">Messy real-world background? <button type="button" class="act2" id="spBgAiBtn">Try AI Background Removal →</button> It understands the subject instead of keying one colour.</div>';
  var deb=null;
  function schedule(){if(deb)clearTimeout(deb);deb=setTimeout(spBgRefresh,90);}
  ["bgKey","bgColor","bgTol","bgFeather","bgOut","bgOutColor","bgFmt"].forEach(function(id){
    var el=$(id);if(!el)return;
    el.addEventListener("input",function(){
      if(id==="bgTol"&&$("bgTolVal"))$("bgTolVal").textContent=el.value;
      if(id==="bgFeather"&&$("bgFeatherVal"))$("bgFeatherVal").textContent=el.value;
      schedule();
      if(typeof spImgControls==="function")spImgControls();
    });
    el.addEventListener("change",schedule);
  });
  $("bgSplit").addEventListener("input",function(){
    SP_B3B.bgSplit=parseFloat($("bgSplit").value)||0;
    spBgPlaceSplit();
  });
  var stage=$("spBgStage"),dragging=false;
  function splitFromEvent(e){
    var rect=stage.getBoundingClientRect();if(!rect.width)return;
    SP_B3B.bgSplit=Math.max(0,Math.min(100,(e.clientX-rect.left)/rect.width*100));
    if($("bgSplit"))$("bgSplit").value=SP_B3B.bgSplit;
    spBgPlaceSplit();
  }
  stage.addEventListener("pointerdown",function(e){
    dragging=true;
    try{try{stage.setPointerCapture(e.pointerId);}catch(err){}}catch(err){}
    splitFromEvent(e);e.preventDefault();
  });
  stage.addEventListener("pointermove",function(e){if(dragging){splitFromEvent(e);e.preventDefault();}});
  ["pointerup","pointercancel"].forEach(function(ev){stage.addEventListener(ev,function(){dragging=false;});});
  $("spBgAiBtn").addEventListener("click",function(){
    var f=spB3Files()[0];
    if(f&&typeof window.handoffToTool==="function")window.handoffToTool("ai-bgremove",f,f.name);
    else if(typeof gotoTool==="function")gotoTool("ai-bgremove");
  });
}
function spBgPlaceSplit(){
  var before=$("spBgBefore"),line=$("spBgSplitLine");
  if(before)before.style.clipPath="inset(0 "+(100-SP_B3B.bgSplit)+"% 0 0)";
  if(line)line.style.left=SP_B3B.bgSplit+"%";
}
function spBgRefresh(){
  if(!$("spBgStage"))return;
  spB3bFirstImg(function(f,img){
    var stage=$("spBgStage"),note=$("spBgNote");
    if(!img){stage.hidden=true;if(note)note.textContent="";return;}
    stage.hidden=false;
    var sc=Math.min(1,800/Math.max(img.width,img.height));
    var W=Math.max(1,Math.round(img.width*sc)),H=Math.max(1,Math.round(img.height*sc));
    var o=spBgOpts();
    var res;
    try{res=spBgKeyCanvas(img,W,H,o);}
    catch(e){if(note)note.textContent="Could not read pixels from that image.";return;}
    var cv=$("spBgCanvas");
    cv.width=W;cv.height=H;
    cv.getContext("2d").drawImage(res.canvas,0,0);
    var before=$("spBgBefore");
    if(before&&SP_B3B.url&&before.src!==SP_B3B.url)before.src=SP_B3B.url;
    spBgPlaceSplit();
    if(note){
      var pct=Math.round(res.pct);
      var diag=pct<2?" ⚠ Almost nothing matched that colour — this may not be a plain background, or the key colour is off. Try Auto, raise tolerance, or use the AI tool below.":
        pct>95?" ⚠ Almost everything matched — the subject is probably the same colour as the background. Lower the tolerance.":
        " That looks like a plain background — check the edge around the subject before you commit.";
      var fmtTxt=o.out==="transparent"?"Downloads as a transparent PNG cut-out.":
        "The cut-out is placed on "+(o.out==="white"?"white":o.outColor)+" and downloads as "+
        (o.fmt==="image/png"?"PNG.":"JPG (smaller; pick PNG for exact pixels).");
      note.innerHTML="Key colour <b>"+spBgRgbHex(res.key)+"</b> · <b>"+pct+"%</b> of the image becomes "+
        (o.out==="transparent"?"transparent":"the new background")+"."+diag+" "+fmtTxt;
    }
  });
}

/* ===== Image UX B2: one result pattern for image tools =====
   Every image engine ends here: preview in the result area, the file
   staged on the Download bar via dlBlob (Download / Copy image / Share /
   Continue-in), and the result card (summary + Process another + labelled
   next-tool buttons that carry the file, no re-upload). */
function spImgPct(inBytes,outBytes){
  if(!inBytes||!outBytes||inBytes===outBytes)return "";
  var p=Math.round((1-outBytes/inBytes)*100);
  if(p>0)return " ("+p+"% smaller)";
  if(p<0)return " ("+Math.abs(p)+"% bigger)";
  return " (same size)";
}
/* "cropped.png" + photo.jpg -> "photo-cropped.png" (source-derived). */
function spImgName(file,generic){
  var m=String(generic||"image.png").match(/^(.*)\.([a-z0-9]+)$/i);
  if(!m)return generic;
  return spConvName(file,m[2].toLowerCase(),m[1]);
}
function spImgSummary(file,inW,inH,blob,outW,outH){
  var left=esc(file?file.name:"Your image")+((inW&&inH)?" · "+inW+"×"+inH:"")+((file&&file.size)?" · "+fmtBytes(file.size):"");
  var right=(outW&&outH)?outW+"×"+outH+" · ":"";
  return left+" → "+right+fmtBytes(blob.size)+spImgPct(file?file.size:0,blob.size);
}
/* ===== Image UX B4: batch/convert integrity helpers + panel options =====
   Injected controls (no extras-markup change, prerender stays valid):
   honest semantics stated before Run for the batch/convert slice, plus
   the metadata scanner the EXIF stripper uses to prove what it removed. */
function spB4Styles(){
  if(document.getElementById("spB4Css"))return;
  var st=document.createElement("style");st.id="spB4Css";
  st.textContent=".spb4-note{font-size:.88rem;line-height:1.45;background:var(--panel-2);border:1.5px solid var(--line);border-radius:10px;padding:9px 12px;margin:10px 0;color:var(--ink)}"
    +".spb4-note b{color:var(--ink)}"
    +".spb4-row{display:flex;flex-wrap:wrap;gap:10px;margin:10px 0}.spb4-row>div{flex:1 1 160px}"
    +".spb4-checker{background:repeating-conic-gradient(#d8cbb2 0% 25%,#fffdf7 0% 50%) 0 0/16px 16px}"
    +".spb4-fav{display:flex;flex-wrap:wrap;gap:14px;align-items:flex-end;margin:6px 0}"
    +".spb4-fav figure{margin:0;text-align:center;font-size:.72rem;color:var(--ink-2)}"
    +".spb4-fav .sw{display:inline-flex;align-items:center;justify-content:center;padding:8px;border:1.5px solid var(--line);border-radius:8px;background:#fffdf7}"
    +".spb4-fav .sw.dark{background:#262019}"
    +".spb4-fav img{image-rendering:pixelated;display:block}"
    +".spb4-grid{position:relative;display:inline-block;max-width:100%}"
    +".spb4-grid img{display:block;max-width:100%;border-radius:8px}"
    +".spb4-grid i{position:absolute;background:rgba(38,25,14,.65);pointer-events:none}";
  document.head.appendChild(st);
}
function spB4Note(parent,id,html){
  if(!parent||document.getElementById(id))return document.getElementById(id);
  var d=document.createElement("div");d.id=id;d.className="spb4-note";d.innerHTML=html;
  parent.appendChild(d);return d;
}
function spB4Field(parent,id,label,inner){
  if(!parent||document.getElementById(id))return;
  var wrap=document.createElement("div");wrap.className="spb4-row";
  wrap.innerHTML='<div><label class="f" for="'+id+'">'+label+'</label>'+inner+'</div>';
  parent.appendChild(wrap);
}
function spB4Init(){
  if(!activeTool)return;
  spB4Styles();
  var id=activeTool.id,fo=$("fileOpts"),ex=$("toolExtras");
  if(id==="batch-image"&&fo){
    var note=spB4Note(fo,"spB4Note","");
    var upd=function(){
      var fmt=($("biFormat")&&$("biFormat").value)||"";
      var t="";
      if(fmt==="image/jpeg")t="<b>JPG flattens transparency onto white</b> and animated GIFs become a still picture. Some files (small PNGs especially) can come out <b>bigger</b> as JPG — the result lists every file's before → after size so you can spot them. Duplicate names in the ZIP are kept apart as <span class=\"mono\">name.jpg, name-2.jpg…</span>";
      else if(fmt==="image/png")t="<b>PNG keeps transparency</b> but photos usually get much bigger. Animated GIFs become a still picture. Duplicate names in the ZIP are kept apart as <span class=\"mono\">name.png, name-2.png…</span>";
      else if(fmt==="image/webp")t="<b>WebP keeps transparency</b> and is usually the smallest. Animated GIFs become a still picture. Duplicate names in the ZIP are kept apart as <span class=\"mono\">name.webp, name-2.webp…</span>";
      else t="<b>Keep format</b> re-encodes each file in its own format. GIF, SVG and BMP have no canvas encoder, so those become <b>PNG stills</b> — the result names every file that changed format. Duplicate names in the ZIP are kept apart as <span class=\"mono\">name.jpg, name-2.jpg…</span>";
      if(note)note.innerHTML=t;
    };
    var sel=$("biFormat");if(sel&&!sel.__spB4){sel.__spB4=1;sel.addEventListener("change",upd);}
    upd();
  }
  if(id==="batch-transform"&&fo){
    spB4Field(fo,"btFormat","Save as",'<select id="btFormat"><option value="">Keep each file\'s format</option><option value="image/png">PNG</option><option value="image/jpeg">JPG</option><option value="image/webp">WebP</option></select>');
    spB4Note(fo,"spB4Note","With <b>no rotation, no flip and no crop</b>, files are copied into the ZIP <b>unchanged</b> — no re-encode, no size inflation. GIF, SVG and BMP become PNG stills when a transform is applied; the result names them. Duplicate names are kept apart as <span class=\"mono\">name.jpg, name-2.jpg…</span>");
  }
  if(id==="gif-maker"&&fo){
    spB4Field(fo,"gmLoop","Loop",'<select id="gmLoop"><option value="0" selected>Loop forever</option><option value="once">Play once</option><option value="2">Play 3 times</option><option value="4">Play 5 times</option></select>');
    spB4Note(fo,"spB4Note","Frames play <b>in queue order</b> — use ↑ Earlier / ↓ Later to reorder, ✕ Remove to drop a frame. Every frame is centre-cropped to the <b>first frame's shape</b> at the width above, on white. Smaller width + longer delay = smaller GIF.");
  }
  if(id==="img-combine"&&fo){
    var wrap=document.createElement("div");wrap.className="spb4-row";wrap.id="spB4CombineRow";
    if(!document.getElementById("cbSize")){
      wrap.innerHTML='<div><label class="f" for="cbSize">Image sizes</label><select id="cbSize"><option value="match" selected>Match the smallest</option><option value="keep">Keep original sizes</option></select></div>'
        +'<div><label class="f" for="cbAlign">Alignment</label><select id="cbAlign"><option value="start">Start (top / left)</option><option value="centre" selected>Centre</option><option value="end">End (bottom / right)</option></select></div>'
        +'<div><label class="f" for="cbFormat">Save as</label><select id="cbFormat"><option value="image/png" selected>PNG</option><option value="image/jpeg">JPG (smaller)</option></select></div>';
      fo.appendChild(wrap);
    }
    var cnote=spB4Note(fo,"spB4Note","");
    var cupd=function(){
      var layout=($("cbLayout")&&$("cbLayout").value)||"side";
      var size=($("cbSize")&&$("cbSize").value)||"match";
      var t="";
      if(layout==="side")t=size==="match"?"Side by side: every image is scaled to the <b>shortest image's height</b> so the row lines up — nothing is cropped.":"Side by side at <b>original sizes</b>: the row is as tall as the tallest image, shorter ones align as chosen, background fills the rest.";
      else if(layout==="stack")t=size==="match"?"Stacked: every image is scaled to the <b>narrowest image's width</b> so the column lines up — nothing is cropped.":"Stacked at <b>original sizes</b>: the column is as wide as the widest image, narrower ones align as chosen, background fills the rest.";
      else t="Grid: each image is <b>centre-cropped</b> to fill its cell (edges can be cut). Cell size follows the smallest image.";
      t+=" JPG flattens transparency onto the background colour.";
      if(cnote)cnote.innerHTML=t;
    };
    ["cbLayout","cbSize"].forEach(function(x){var e=$(x);if(e&&!e.__spB4){e.__spB4=1;e.addEventListener("change",cupd);}});
    cupd();
  }
  if(id==="contact-sheet"&&fo){
    var cwrap=document.createElement("div");cwrap.className="spb4-row";
    if(!document.getElementById("csBg")){
      cwrap.innerHTML='<div><label class="f" for="csBg">Cell background</label><select id="csBg"><option value="#ffffff" selected>White</option><option value="#171310">Dark (photographer\'s sheet)</option><option value="#fff6e9">Cream</option></select></div>'
        +'<div><label class="f" for="csCap">Captions</label><select id="csCap"><option value="1" selected>File name under each frame</option><option value="">No captions</option></select></div>';
      fo.appendChild(cwrap);
    }
    spB4Note(fo,"spB4Note","Transparent areas sit on the <b>cell background</b> you pick — white by default, never silently black. Frames are fitted whole into their cells (letterboxed), never cropped.");
  }
  if(activeTool.imgMode==="faviconset"&&ex){
    spB4Field(ex,"fvAppName","App name (goes in site.webmanifest)",'<input type="text" id="fvAppName" value="App" maxlength="60">');
    spB4Note(ex,"spB4Note","Your image is <b>centre-cropped to square</b>. For a crisp 512 px Android icon, start from a square image of <b>512 px or more</b> — smaller sources are upscaled and the result will warn you. The preview shows the icon at its real 16 / 32 / 48 px sizes.");
  }
  if(activeTool.imgMode==="bmp"&&ex){
    var bwrap=document.createElement("div");bwrap.className="spb4-row";
    if(!document.getElementById("bmpBg")){
      bwrap.innerHTML='<div><label class="f" for="bmpBg">Transparency background</label><input type="color" id="bmpBg" value="#ffffff"></div>'
        +'<div><label class="f" for="bmpMaxW">Max width (px, blank = original)</label><input type="number" id="bmpMaxW" placeholder="e.g. 1600" min="16" max="12000"></div>';
      ex.appendChild(bwrap);
    }
    var bnote=spB4Note(ex,"spB4Note","");
    var bupd=function(){
      var f=$("imgFile")&&$("imgFile").files[0];
      var base="BMP is <b>uncompressed</b>: about <b>width × height × 3 bytes</b> — a 6000×4000 photo makes a <b>68 MB</b> file. Transparency is flattened onto the background colour above (white by default).";
      if(f&&typeof spThumbFor==="function"){
        spThumbFor(f,function(info){
          if(info&&info.w&&info.h){
            var mw=parseInt(($("bmpMaxW")&&$("bmpMaxW").value)||"",10);
            var w=info.w,h=info.h;
            if(mw&&w>mw){h=Math.round(h*mw/w);w=mw;}
            var est=54+((w*3+3)&~3)*h;
            if(bnote)bnote.innerHTML=base+" <b>"+esc(f.name)+"</b> at "+w+"×"+h+" will be about <b>"+fmtBytes(est)+"</b>"+(est>10485760?" — that's large; set a max width if the receiving software allows it.":".");
          }
        });
      }
      if(bnote)bnote.innerHTML=base;
    };
    var mwEl=$("bmpMaxW");if(mwEl&&!mwEl.__spB4){mwEl.__spB4=1;mwEl.addEventListener("input",bupd);}
    var fi=$("imgFile");if(fi&&!fi.__spB4Bmp){fi.__spB4Bmp=1;fi.addEventListener("change",function(){setTimeout(bupd,60);});}
    bupd();
  }
  if(activeTool.imgMode==="splitimg"&&ex){
    spB4Note(ex,"spB4Note","Tiles are named <span class=\"mono\">yourname-tile-r1c1.png</span> (row, column). When the size doesn't divide evenly, the extra pixels go to the <b>first columns/rows</b> — no column is silently cropped, and the tile sizes in the result add back up to your image. Tiles are PNG, so the ZIP can be much bigger than a JPG original.");
  }
  if(activeTool.imgMode==="base64"&&ex){
    var xnote=spB4Note(ex,"spB4Note","Base64 is about <b>33% bigger</b> than the file and only worth inlining for small images (icons, tiny logos). Need the reverse? <button type=\"button\" class=\"act2\" id=\"spB4ToDecode\">Decode Base64 back to an image →</button>");
    var db=$("spB4ToDecode");
    if(db&&!db.__spB4){db.__spB4=1;db.addEventListener("click",function(){if(typeof gotoTool==="function")gotoTool("base64-image");});}
  }
  if(activeTool.imgMode==="stripmeta"&&ex){
    spB4Note(ex,"spB4Note","The result lists <b>what was found and removed</b> (EXIF fields, GPS, XMP, colour profile, text chunks) and checks the new file's bytes to confirm the blocks are gone. JPG re-saves at the quality slider; PNG is lossless but larger.");
  }
}
/* Copy-button wiring for result previewHtml (favicon snippet, Base64). */
function spB4WireCopy(btnId,textId){
  var b=document.getElementById(btnId),t=document.getElementById(textId);
  if(!b||!t||b.__spB4)return;b.__spB4=1;
  b.addEventListener("click",function(){
    var v=t.value!=null?t.value:t.textContent;
    function done(){var old=b.textContent;b.textContent="Copied ✓";setTimeout(function(){b.textContent=old;},1600);}
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(v).then(done,function(){t.select();try{document.execCommand("copy");}catch(e){}done();});
    else{t.select();try{document.execCommand("copy");}catch(e){}done();}
  });
}
/* Metadata inventory from raw bytes: JPEG APPn segments (+EXIF IFD tag
   counts incl. GPS), PNG chunks, WebP chunks, GIF comment extensions.
   Used by the stripper to state what was removed — never guesses. */
function spB4MetaScan(bytes){
  var b=bytes,items=[],gps=false,exifTags=0;
  function str(off,len){var s="";for(var i=0;i<len&&off+i<b.length;i++)s+=String.fromCharCode(b[off+i]);return s;}
  if(b.length>4&&b[0]===0xFF&&b[1]===0xD8){
    var dv=new DataView(b.buffer,b.byteOffset,b.byteLength),off=2;
    while(off+4<=b.length){
      if(b[off]!==0xFF)break;
      var marker=b[off+1];
      if(marker===0xDA||marker===0xD9)break;
      var segLen=dv.getUint16(off+2,false);
      if(segLen<2)break;
      var body=off+4;
      if(marker===0xE1&&str(body,6)==="Exif\0\0"){
        var tiff=body+6,little=str(tiff,2)==="II";
        try{
          function u16(o){return dv.getUint16(tiff+o,little);}
          function u32(o){return dv.getUint32(tiff+o,little);}
          var countIfd=function(ifdOff,depth){
            if(!ifdOff||depth>3||tiff+ifdOff+2>b.length)return;
            var n=u16(ifdOff);exifTags+=n;
            for(var i=0;i<n;i++){
              var e=ifdOff+2+i*12;if(tiff+e+12>b.length)break;
              var tag=u16(e);
              if(tag===0x8825){gps=true;countIfd(u32(e+8),depth+1);}
              else if(tag===0x8769)countIfd(u32(e+8),depth+1);
            }
          };
          if(u16(2)===42)countIfd(u32(4),0);
        }catch(e){}
        items.push("EXIF block ("+(segLen-2).toLocaleString()+" bytes"+(exifTags?", "+exifTags+" fields":"")+")");
      }
      else if(marker===0xE1&&str(body,28).indexOf("http://ns.adobe.com/xap/1.0/")===0)items.push("XMP metadata");
      else if(marker===0xE2&&str(body,11)==="ICC_PROFILE")items.push("ICC colour profile");
      else if(marker===0xE2&&str(body,4)==="MPF\0")items.push("MPF multi-picture data");
      else if(marker===0xED&&str(body,13)==="Photoshop 3.0")items.push("Photoshop IRB data");
      else if(marker===0xFE)items.push("JPEG comment");
      off+=2+segLen;
    }
    if(gps)items.push("GPS location");
  }else if(b.length>8&&b[0]===0x89&&b[1]===0x50){
    var o=8;
    while(o+12<=b.length){
      var len=((b[o]<<24)|(b[o+1]<<16)|(b[o+2]<<8)|b[o+3])>>>0;
      var type=str(o+4,4);
      if(type==="eXIf")items.push("EXIF block ("+len.toLocaleString()+" bytes)");
      else if(type==="tEXt"||type==="iTXt"||type==="zTXt")items.push("text chunk ("+type+")");
      else if(type==="iCCP")items.push("ICC colour profile");
      else if(type==="tIME")items.push("modification time (tIME)");
      if(type==="IEND"||len>b.length)break;
      o+=12+len;
    }
  }else if(b.length>12&&str(0,4)==="RIFF"&&str(8,4)==="WEBP"){
    var p=12;
    while(p+8<=b.length){
      var clen=(b[p+4]|(b[p+5]<<8)|(b[p+6]<<16)|(b[p+7]<<24))>>>0;
      var ct=str(p,4);
      if(ct==="EXIF")items.push("EXIF block ("+clen.toLocaleString()+" bytes)");
      else if(ct==="XMP ")items.push("XMP metadata");
      else if(ct==="ICCP")items.push("ICC colour profile");
      p+=8+clen+(clen%2);
    }
  }else if(b.length>6&&(str(0,6)==="GIF89a"||str(0,6)==="GIF87a")){
    if(str(0,Math.min(b.length,65536)).indexOf("\x21\xFE")>=0)items.push("GIF comment");
  }
  return {items:items,gps:gps,exifTags:exifTags};
}
function spB4MetaClean(bytes){
  /* A browser-embedded standard sRGB ICC profile is not personal
     metadata; everything else (EXIF/GPS/XMP/text/comments) must go. */
  var s=spB4MetaScan(bytes);
  return s.items.every(function(i){return i.indexOf("ICC colour profile")===0;});
}
function spImgResult(o){
  o=o||{};
  var slot=o.slot||((activeTool&&activeTool.special==="image")?"image":"file");
  var box=$(slot==="image"?"imgResult":"fileResult");
  if(box&&!o.keepPreview){
    if(o.previewHtml!=null)box.innerHTML=o.previewHtml;
    else if(o.previewUrl)box.innerHTML='<img src="'+o.previewUrl+'" alt="'+esc(o.previewAlt||"Result image")+'" style="max-width:100%;border-radius:12px;border:2px solid var(--ink)">';
    else box.innerHTML="";
  }
  if(o.blob&&!o.noDl&&typeof dlBlob==="function")dlBlob(o.blob,o.name);
  spResultShow({title:o.title||((o.name||"Your image")+" is ready"),lines:o.lines||[],
    next:o.next,carryBlob:(o.carryBlob!==undefined?o.carryBlob:o.blob),
    carryName:o.carryName||o.name,againLabel:o.againLabel||"Process another image",
    boxId:slot==="image"?"spImgResult":"spResult"});
}
/* Widget studios have no shell result slot: a next-step button row under
   the studio's own message, same labels and file-carrying as the card. */
function spWidgetNext(anchor,blob,name,targets,onAgain,againLabel){
  var a=(typeof anchor==="string")?$(anchor):anchor;
  if(!a||!a.parentNode)return;
  var row=a.parentNode.querySelector(":scope > .sp-widget-next");
  if(!row){row=document.createElement("div");row.className="sp-widget-next";a.parentNode.insertBefore(row,a.nextSibling);}
  row.innerHTML="";
  if(onAgain){
    var ab=document.createElement("button");ab.type="button";ab.className="act2";
    ab.textContent=againLabel||"Process another image";
    ab.addEventListener("click",function(){row.innerHTML="";onAgain();});
    row.appendChild(ab);
  }
  (targets||[]).forEach(function(pair){
    var b=document.createElement("button");b.type="button";b.className="act2";
    b.textContent=pair[1]+" →";b.setAttribute("data-sp-next",pair[0]);
    b.addEventListener("click",function(){
      var carry=(pair.length>2)?pair[2]:blob;
      if(carry&&typeof window.handoffToTool==="function")window.handoffToTool(pair[0],carry,name);
      else if(typeof gotoTool==="function")gotoTool(pair[0]);
    });
    row.appendChild(b);
  });
}
function spClearImgCard(){
  var sr=$("spImgResult");if(sr){sr.innerHTML="";sr.hidden=true;}
}

/* ===== Batch 5 PDF UX: edit placement confidence + discovery =====
   Click-to-place previews for the edit slice (sign, annotator,
   add-image, stamp, screenshot): a page strip to choose the page, a
   large page you click to position the mark, and an overlay that shows
   where it will land. The overlay is indicative but close — same spot,
   same relative size; the exact font rendering can differ slightly.
   Placement state lives in SP5 and is read by the engines in
   app-part-12.js. The rest of the slice joins SP2_CORE above, so it
   shares the Batch 2 preview + result pattern. */
var SP5_PLACE={"pdf-sign":1,"pdf-annotator":1,"pdf-add-image":1,"pdf-stamp":1,"pdf-screenshot":1};
var SP5_SLICE={"pdf-watermark":1,"pdf-sign":1,"pdf-annotator":1,"pdf-add-image":1,"pdf-stamp":1,"pdf-editor":1,"pdf-header-footer":1,"pdf-formfill":1,"pdf-screenshot":1,"pdf-insert-pages":1,"pdf-interleave":1,"pdf-altmerge":1,"pdf-remove-blank":1,"pdf-toc":1,"pdf-split-text":1,"pdf-markdown":1,"pdf-html":1,"pdf-json":1,"pdf-to-xml":1,"pdf-to-zip":1};
var SP5=null; /* {toolId,file,page,x,y,placed,large:{},imgAspect,imgName} x/y = fractions from top-left */
function sp5IsPlace(){return !!(activeTool&&SP5_PLACE[activeTool.id]);}
function sp5Val(id){var e=$(id);return e?e.value:"";}
function sp5Files(){
  var fi=$("fileIn");
  if(window.__FQ&&activeTool&&__FQ.toolId===activeTool.id&&__FQ.files.length)return __FQ.files.slice();
  return fi?dzFiles(fi):[];
}
function sp5PickPdf(files){
  for(var i=0;i<files.length;i++){var f=files[i];if(f.type==="application/pdf"||/\.pdf$/i.test(f.name))return f;}
  return files[0]||null;
}
function sp5Slots(id){
  return {"pdf-insert-pages":["Main PDF","Pages to insert (optional — leave out for one blank page)"],
    "pdf-interleave":["Fronts PDF (odd pages)","Backs PDF (even pages)"],
    "pdf-altmerge":["First PDF (A)","Second PDF (B)"],
    "pdf-add-image":["Main PDF","Image to place (PNG or JPG)"],"pdf-watermark":["Main PDF","Watermark image (only for an image watermark)"]}[id]||null;
}
function sp5SlotHTML(){
  var slots=activeTool&&sp5Slots(activeTool.id);if(!slots)return "";
  var files=sp5Files(),rows=[];
  slots.forEach(function(label,i){
    var f=null;
    if(activeTool.id==="pdf-add-image"||activeTool.id==="pdf-watermark"){
      f=i===0?sp5PickPdf(files):files.filter(function(x){return x!==sp5PickPdf(files);})[0];
    }else f=files[i];
    rows.push('<div class="sp5-slot"><strong>'+esc(label)+':</strong> '+(f?esc(f.name)+" · "+fmtBytes(f.size):'<span class="sp5-slot-empty">not chosen yet</span>')+'</div>');
  });
  return '<div class="sp5-slots">'+rows.join("")+'</div>';
}
function sp5InitTool(){
  SP5=null;
  if(!activeTool||!SP5_SLICE[activeTool.id])return;
  var opts=$("fileOpts");
  if(opts&&sp5Slots(activeTool.id)&&!opts.querySelector(".sp5-slotnote")){
    var note=document.createElement("div");
    note.className="sp4-note sp5-slotnote";
    note.innerHTML="<strong>Two files, in this order:</strong> "+sp5Slots(activeTool.id).map(esc).join(" &nbsp;→&nbsp; ")+". Pick both in the same picker (or add the second after the first); the preview below labels which is which.";
    opts.insertBefore(note,opts.firstChild);
  }
}
function sp5ResetFor(file){
  var id=activeTool.id;
  var def={"pdf-sign":{x:0.58,y:0.86},"pdf-add-image":{x:0.76,y:0.84},"pdf-stamp":{x:0.5,y:0.5}}[id]||{x:0.5,y:0.5};
  SP5={toolId:id,file:file,page:1,x:def.x,y:def.y,placed:false,large:{},imgAspect:0,imgName:""};
  window.SP5=SP5;
  if(id==="pdf-sign"){
    var pg=parseInt(sp5Val("fpPage"),10);
    SP5.page=(pg>=1)?pg:0; /* 0 = last page, resolved once pages are known */
  }
  if(id==="pdf-annotator")SP5.page=Math.max(1,parseInt(sp5Val("fpPage"),10)||1);
  if(id==="pdf-screenshot")SP5.page=Math.max(1,parseInt(sp5Val("fpText"),10)||1);
}
function sp5OnFiles(file){
  if(!activeTool||!SP5_SLICE[activeTool.id])return;
  if(!SP5||SP5.toolId!==activeTool.id||SP5.file!==file)sp5ResetFor(file);
  sp5RefreshImage();
}
function sp5RefreshImage(){
  if(!SP5||SP5.toolId!=="pdf-add-image")return;
  var files=sp5Files(),pdf=sp5PickPdf(files);
  var img=files.filter(function(f){return f!==pdf;})[0];
  SP5.imgName=img?img.name:"";
  if(img&&img.type.indexOf("image/")===0){
    var url=URL.createObjectURL(img),im=new Image();
    im.onload=function(){if(SP5&&im.naturalWidth)SP5.imgAspect=im.naturalHeight/im.naturalWidth;URL.revokeObjectURL(url);sp5RenderMark();};
    im.onerror=function(){URL.revokeObjectURL(url);};
    im.src=url;
  }
  sp5RenderMark();
}
function sp5PageCount(){return (SP2&&SP2.pages)||0;}
function sp5ClampPage(){
  var n=sp5PageCount();if(!n||!SP5)return;
  if(SP5.page<1)SP5.page=(SP5.toolId==="pdf-sign"&&!SP5.placed)?n:1;
  if(SP5.page>n)SP5.page=n;
}
function sp5ShellHTML(){
  return '<div class="sp5-wrap"><div class="sp5-stage" id="sp5Stage" tabindex="0" role="button" aria-label="Page preview — click or tap where the mark should go. Arrow keys nudge it.">'
    +'<img id="sp5Img" alt="Page preview"><span class="sp5-mark" id="sp5Mark"></span></div>'
    +'<div class="sp5-side"><div class="sp5-meta" id="sp5Meta" role="status" aria-live="polite"></div>'
    +'<div class="sp5-strip" id="sp5Strip" aria-label="Choose a page"></div></div></div>'
    +sp5SlotHTML();
}
function sp5WireShell(){
  var stage=$("sp5Stage");if(!stage||!SP5)return;
  sp5ClampPage();
  sp5BuildStrip();
  sp5LoadLarge(SP5.page);
  sp5RenderMark();
  stage.addEventListener("click",function(e){
    var img=$("sp5Img");if(!img)return;
    var r=img.getBoundingClientRect();
    if(!r.width||!r.height)return;
    var x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
    sp5PlaceAt(x,y);
  });
  stage.addEventListener("keydown",function(e){
    var step=e.shiftKey?0.05:0.01,dx=0,dy=0;
    if(e.key==="ArrowLeft")dx=-step;else if(e.key==="ArrowRight")dx=step;
    else if(e.key==="ArrowUp")dy=-step;else if(e.key==="ArrowDown")dy=step;else return;
    e.preventDefault();
    var cur=sp5CurrentXY();
    sp5PlaceAt(cur.x+dx,cur.y+dy);
  });
}
function sp5BuildStrip(){
  var strip=$("sp5Strip");if(!strip||!SP2)return;
  var count=Math.min(SP2.pages,SP2_CAP),html="";
  for(var n=1;n<=count;n++){
    html+='<button type="button" class="sp5-strip-btn'+(SP5&&SP5.page===n?" on":"")+'" data-sp5-page="'+n+'" aria-label="Show page '+n+'" aria-pressed="'+(SP5&&SP5.page===n?"true":"false")+'">'
      +'<img data-sp-thumb="'+n+'" alt=""><span>'+n+'</span></button>';
  }
  if(SP2.pages>SP2_CAP)html+='<span class="sp5-strip-more">first '+SP2_CAP+' of '+SP2.pages+'</span>';
  strip.innerHTML=html;
  Array.prototype.forEach.call(strip.querySelectorAll("[data-sp5-page]"),function(b){
    var n=parseInt(b.getAttribute("data-sp5-page"),10);
    var img=b.querySelector("img");
    if(SP2.thumbs[n]&&img){img.src=SP2.thumbs[n];img.classList.add("on");}
    b.addEventListener("click",function(){sp5SetPage(n,true);});
  });
}
function sp5SetPage(n,fromStrip){
  if(!SP5)return;
  SP5.page=n;sp5ClampPage();n=SP5.page;
  var id=SP5.toolId;
  if(id==="pdf-sign"||id==="pdf-annotator"){var e=$("fpPage");if(e)e.value=n;}
  if(id==="pdf-screenshot"){var e2=$("fpText");if(e2)e2.value=n;}
  if(id==="pdf-add-image"&&fromStrip){var s=$("fpText");if(s)s.value="chosen";}
  if(id==="pdf-stamp"&&fromStrip){var s2=$("fpPages");if(s2)s2.value="chosen";}
  Array.prototype.forEach.call(document.querySelectorAll("[data-sp5-page]"),function(b){
    var on=parseInt(b.getAttribute("data-sp5-page"),10)===n;
    b.classList.toggle("on",on);b.setAttribute("aria-pressed",on?"true":"false");
  });
  sp5LoadLarge(n);
  sp5RenderMark();
  spSyncCtas();
}
function sp5LoadLarge(page){
  var img=$("sp5Img");if(!img||!SP5||!SP2)return;
  if(SP5.large[page]){img.src=SP5.large[page];img.classList.add("on");sp5RenderMark();return;}
  if(SP2.thumbs[page]){img.src=SP2.thumbs[page];img.classList.add("on");}
  if(typeof pdfjsLib==="undefined")return;
  if(typeof ensurePdfJsWorker==="function")ensurePdfJsWorker();
  var mine=SP5,file=SP2.file;
  file.arrayBuffer().then(function(ab){
    return pdfjsLib.getDocument({data:ab.slice(0)}).promise;
  }).then(function(doc){
    return spThumbUrl(doc,page,560).then(function(url){
      try{doc.destroy();}catch(e){}
      if(SP5!==mine)return;
      mine.large[page]=url;
      var im=$("sp5Img");
      if(im&&mine.page===page){im.src=url;im.classList.add("on");sp5RenderMark();}
    });
  }).catch(function(){});
}
/* Current placement as top-left fractions, per tool. */
function sp5CurrentXY(){
  if(!SP5)return {x:0.5,y:0.5};
  var id=SP5.toolId,W=(SP2&&SP2.pageW)||595,H=(SP2&&SP2.pageH)||842;
  if(id==="pdf-annotator"){
    var x=parseFloat(sp5Val("fpX"))||0,y=parseFloat(sp5Val("fpY"))||0;
    var w=parseFloat(sp5Val("fpW"))||300,h=parseFloat(sp5Val("fpH"))||16;
    return {x:(x+w/2)/W,y:1-(y+h/2)/H};
  }
  if(id==="pdf-screenshot"){
    var rx=parseFloat(sp5Val("fpRx"))||0,ry=parseFloat(sp5Val("fpRy"))||0;
    var rw=parseFloat(sp5Val("fpRw"))||100,rh=parseFloat(sp5Val("fpRh"))||50;
    return {x:(rx+rw/2)/100,y:(ry+rh/2)/100};
  }
  return {x:SP5.x,y:SP5.y};
}
function sp5PlaceAt(x,y){
  if(!SP5||!SP2)return;
  x=Math.max(0.01,Math.min(0.99,x));y=Math.max(0.01,Math.min(0.99,y));
  var id=SP5.toolId,W=SP2.pageW||595,H=SP2.pageH||842;
  SP5.placed=true;
  if(id==="pdf-annotator"){
    var w=Math.max(4,parseFloat(sp5Val("fpW"))||300),h=Math.max(4,parseFloat(sp5Val("fpH"))||16);
    var px=Math.round(Math.max(0,Math.min(W-w,x*W-w/2)));
    var py=Math.round(Math.max(0,Math.min(H-h,(1-y)*H-h/2)));
    if($("fpX"))$("fpX").value=px;
    if($("fpY"))$("fpY").value=py;
  }else if(id==="pdf-screenshot"){
    var rw=Math.max(1,parseFloat(sp5Val("fpRw"))||100),rh=Math.max(1,parseFloat(sp5Val("fpRh"))||50);
    var rx=Math.max(0,Math.min(100-rw,Math.round(x*100-rw/2)));
    var ry=Math.max(0,Math.min(100-rh,Math.round(y*100-rh/2)));
    if($("fpRx"))$("fpRx").value=rx;
    if($("fpRy"))$("fpRy").value=ry;
  }else{
    SP5.x=x;SP5.y=y;
    if(id==="pdf-stamp"){var pos=$("fpPos");if(pos)pos.value="custom";}
  }
  sp5RenderMark();
  spSyncCtas();
}
function sp5OutName(){
  if(!SP2||!SP2.file)return "";
  var id=SP5?SP5.toolId:(activeTool&&activeTool.id);
  var suffix={"pdf-sign":"signed","pdf-annotator":"annotated","pdf-add-image":"with-image","pdf-stamp":"stamped","pdf-editor":"edited","pdf-header-footer":"header-footer","pdf-formfill":"filled","pdf-insert-pages":"pages-inserted","pdf-interleave":"interleaved","pdf-altmerge":"alternated","pdf-remove-blank":"no-blank-pages","pdf-toc":"with-contents","pdf-split-text":"matching-pages"}[id];
  if(suffix)return spOutName(SP2.file,suffix);
  var ext={"pdf-markdown":"md","pdf-html":"html","pdf-json":"json","pdf-to-xml":"xml","pdf-to-zip":"zip"}[id];
  if(ext)return spConvName(SP2.file,ext,id==="pdf-to-zip"?"pages":null);
  if(id==="pdf-screenshot")return spBaseName(SP2.file.name)+"-page-"+((SP5&&SP5.page)||1)+".png";
  return "";
}
function sp5RenderMark(){
  var mark=$("sp5Mark"),meta=$("sp5Meta"),stage=$("sp5Stage");
  if(!SP5||!SP2||SP2.loading||SP2.failed)return;
  sp5ClampPage();
  var id=SP5.toolId,W=SP2.pageW||595,H=SP2.pageH||842;
  var stageW=stage?stage.clientWidth:320;
  var pxPerPt=stageW/W;
  if(mark){
    mark.className="sp5-mark";mark.innerHTML="";mark.removeAttribute("style");
    if(id==="pdf-sign"){
      var name=sp5Val("fpText").trim()||"Your name";
      var size=parseFloat(sp5Val("fpSize"))||20;
      mark.classList.add("sp5-mark-sign");
      mark.style.left=(SP5.x*100)+"%";mark.style.top=(SP5.y*100)+"%";
      mark.style.fontSize=Math.max(10,size*pxPerPt)+"px";
      var dateOn=!$("fpDate")||$("fpDate").checked;
      mark.innerHTML=esc(name)+(dateOn?'<span class="sp5-mark-date">Signed electronically - '+esc(new Date().toLocaleDateString())+'</span>':"");
    }else if(id==="pdf-annotator"){
      var kind=sp5Val("fpKind")||"highlight";
      var ax=parseFloat(sp5Val("fpX"))||0,ay=parseFloat(sp5Val("fpY"))||0;
      var aw=Math.max(4,parseFloat(sp5Val("fpW"))||300),ah=Math.max(4,parseFloat(sp5Val("fpH"))||16);
      mark.classList.add("sp5-mark-annot","sp5-annot-"+kind);
      mark.style.left=(ax/W*100)+"%";mark.style.top=((1-(ay+ah)/H)*100)+"%";
      mark.style.width=(aw/W*100)+"%";mark.style.height=Math.max(2.2,ah/H*100)+"%";
      if(kind==="note")mark.textContent=sp5Val("fpText").trim()||"Note";
    }else if(id==="pdf-add-image"){
      var iw=parseFloat(sp5Val("fpSize"))||180;
      var ih=iw*(SP5.imgAspect||0.6);
      mark.classList.add("sp5-mark-image");
      mark.style.left=(SP5.x*100)+"%";mark.style.top=(SP5.y*100)+"%";
      mark.style.width=(iw/W*100)+"%";mark.style.height=(ih/H*100)+"%";
      mark.textContent=SP5.imgName||"your image";
    }else if(id==="pdf-stamp"){
      var txt=(sp5Val("fpText").trim()||"APPROVED").toUpperCase();
      var pos=sp5Val("fpPos")||"diag";
      var cx=SP5.x,cy=SP5.y,rot=-30;
      if(pos==="top-right"){cx=0.78;cy=0.1;rot=-8;}
      else if(pos==="bottom-right"){cx=0.78;cy=0.9;rot=-8;}
      else if(pos==="bottom-left"){cx=0.22;cy=0.9;rot=-8;}
      else if(pos==="top-left"){cx=0.22;cy=0.1;rot=-8;}
      else if(pos==="centre"){cx=0.5;cy=0.5;rot=0;}
      else if(pos==="diag"){cx=0.5;cy=0.5;rot=-30;}
      var mult=parseFloat(sp5Val("fpSize"))||1;
      var sizeST=Math.max(20,Math.min(72,(W*0.62)/(txt.length*0.68)))*mult;
      mark.classList.add("sp5-mark-stamp");
      mark.style.left=(cx*100)+"%";mark.style.top=(cy*100)+"%";
      mark.style.fontSize=Math.max(9,sizeST*pxPerPt)+"px";
      mark.style.transform="translate(-50%,-50%) rotate("+rot+"deg)";
      mark.textContent=txt;
    }else if(id==="pdf-screenshot"){
      var rx=parseFloat(sp5Val("fpRx"))||0,ry=parseFloat(sp5Val("fpRy"))||0;
      var rw=parseFloat(sp5Val("fpRw"))||100,rh=parseFloat(sp5Val("fpRh"))||50;
      mark.classList.add("sp5-mark-region");
      mark.style.left=rx+"%";mark.style.top=ry+"%";
      mark.style.width=rw+"%";mark.style.height=rh+"%";
      mark.textContent="capture region";
    }
  }
  if(meta){
    var pageTxt="Page "+SP5.page+" of "+SP2.pages+" · page size about "+Math.round(W)+" × "+Math.round(H)+" pt";
    var what={
      "pdf-sign":"Click the page where your signature should sit. It will be signed on page "+SP5.page+" only.",
      "pdf-annotator":"Click the page to place the "+(sp5Val("fpKind")||"highlight")+". The numbers below fine-tune it; it cannot land off the page.",
      "pdf-add-image":"Click the page where the image centre should sit"+(sp5Val("fpText")==="all"?" — the same spot on every page":sp5Val("fpText")==="first"?" — on the first page":sp5Val("fpText")==="chosen"?" — on page "+SP5.page:" — on the last page")+".",
      "pdf-stamp":"Pick a position below, or click the page to stamp there"+(sp5Val("fpPages")==="chosen"?" — page "+SP5.page+" only":" — on every page")+".",
      "pdf-screenshot":"Click the page to move the capture region; the percentage boxes below fine-tune it."
    }[id]||"";
    meta.innerHTML="<strong>"+esc(pageTxt)+"</strong><br>"+esc(what)
      +"<br>You will get <strong>"+esc(sp5OutName())+"</strong>. Preview is indicative but close — same spot and relative size; exact letter shapes may differ slightly.";
  }
}
function sp5OptsChanged(el){
  if(!activeTool||!SP5_SLICE[activeTool.id])return;
  if(sp5IsPlace()&&SP5){
    if((activeTool.id==="pdf-sign"||activeTool.id==="pdf-annotator")&&el.id==="fpPage"){
      var n=parseInt(el.value,10);if(n>=1)sp5SetPage(n,false);
    }
    if(activeTool.id==="pdf-screenshot"&&el.id==="fpText"){
      var n2=parseInt(el.value,10);if(n2>=1)sp5SetPage(n2,false);
    }
    sp5RenderMark();
  }else if(typeof sp2RenderOverlay==="function"){
    sp2RenderOverlay();
  }
  spSyncCtas();
}
/* CTA truth for the edit slice: disabled with the reason, never a
   silent default shipped by accident. */
function sp5CtaState(fileCount){
  if(!activeTool||!SP5_SLICE[activeTool.id]||!fileCount)return null;
  var id=activeTool.id;
  if(id==="pdf-sign"&&!sp5Val("fpText").trim())
    return {label:"Sign PDF",disabled:true,hint:"Type your name first — that is what will be signed"};
  if(id==="pdf-stamp"&&!sp5Val("fpText").trim())
    return {label:"Stamp PDF",disabled:true,hint:"Type the stamp text first (for example APPROVED)"};
  if(id==="pdf-header-footer"&&!["fpHL","fpHC","fpHR","fpFL","fpFC","fpFR","fpText","fpFooter"].some(function(z){return sp5Val(z).trim();}))
    return {label:"Add header & footer",disabled:true,hint:"Type into any header or footer zone first"};
  if(id==="pdf-editor"&&!sp5Val("fpText").trim()&&!sp5Val("fpDel").trim())
    return {label:"Edit PDF",disabled:true,hint:"Type overlay text, list pages to delete, or both"};
  if(id==="pdf-split-text"&&!sp5Val("fpText").trim())
    return {label:"Extract matching pages",disabled:true,hint:"Type the text to search for first"};
  if(id==="pdf-toc"&&!sp5Val("fpText").trim())
    return {label:"Add contents page",disabled:true,hint:"List the contents entries first — one per line: Title — page"};
  if(id==="pdf-annotator"&&(sp5Val("fpKind")==="note")&&!sp5Val("fpText").trim())
    return {label:"Add annotation",disabled:true,hint:"Type the note text first"};
  if(id==="pdf-annotator"&&SP2&&SP2.pages&&!SP2.failed&&!SP2.loading){
    var W=SP2.pageW||595,H=SP2.pageH||842;
    var x=parseFloat(sp5Val("fpX")),y=parseFloat(sp5Val("fpY"));
    var w=parseFloat(sp5Val("fpW")),h=parseFloat(sp5Val("fpH"));
    if(isNaN(x)||isNaN(y)||isNaN(w)||isNaN(h)||w<4||h<4)
      return {label:"Add annotation",disabled:true,hint:"Position and size must be numbers (width and height at least 4 pt)"};
    if(x<0||y<0||x+w>W||y+h>H)
      return {label:"Add annotation",disabled:true,hint:"That box falls off the page (page is about "+Math.round(W)+" × "+Math.round(H)+" pt) — click the page to place it inside"};
  }
  if(id==="pdf-screenshot"&&SP2&&SP2.pages&&!SP2.failed&&!SP2.loading){
    var pg=parseInt(sp5Val("fpText"),10);
    if(!(pg>=1&&pg<=SP2.pages))
      return {label:"Capture page region",disabled:true,hint:"Page "+(isNaN(pg)?"?":pg)+" isn't in this PDF — it has "+spPageWord(SP2.pages)};
  }
  if(id==="pdf-sign"&&SP2&&SP2.pages&&!SP2.failed&&!SP2.loading){
    var sp=sp5Val("fpPage").trim();
    if(sp&&!(parseInt(sp,10)>=1&&parseInt(sp,10)<=SP2.pages))
      return {label:"Sign PDF",disabled:true,hint:"Page "+sp+" isn't in this PDF — it has "+spPageWord(SP2.pages)+" (leave blank for the last page)"};
  }
  return null;
}
/* One defined PDF count + high-usage-first order for the PDF category.
   Rule: tools whose category is PDF (116, including the 2 honestly
   deferred pages, badged "Not available yet" and ordered last). */
var SP5_PDF_ORDER=["pdf-merge","pdf-compress","scan-pdf","pdf-split","pdf-word","jpg-pdf","pdf-jpg","docx-pdf","pdf-sign","pdf-rotate","pdf-flip","pdf-protect","pdf-unlock","pdf-text","pdf-editor","pdf-studio","pdf-delete","pdf-reorder","pdf-watermark","pdf-pagenum","pdf-crop","pdf-resize","pdf-redact","pdf-secure-redact","pdf-annotator","pdf-formfill","pdf-add-image","pdf-stamp","pdf-header-footer","pdf-bates","pdf-insert-pages","pdf-extractimg","pdf-tables","pdf-to-docx","xlsx-pdf","pptx-pdf","pdf-pptx","pdf-anyimg","pdf-viewer","pdf-info","pdf-inspect","pdf-metadata","pdf-compare","pdf-repair","pdf-sanitize","pdf-changepw","pdf-restrict","pdf-sig-check"];
function sp5PdfOrder(list){
  return list.slice().sort(function(a,b){
    var da=/deferred$/.test(a.id)?1:0,db=/deferred$/.test(b.id)?1:0;
    if(da!==db)return da-db;
    var ia=SP5_PDF_ORDER.indexOf(a.id),ib=SP5_PDF_ORDER.indexOf(b.id);
    if(ia<0)ia=999;if(ib<0)ib=999;
    if(ia!==ib)return ia-ib;
    return TOOLS.indexOf(a)-TOOLS.indexOf(b);
  });
}
function sp5DeferredBadge(t){
  return /deferred$/.test(t.id)?'<span class="sp5-badge-deferred">Not available yet</span>':"";
}

/* ===== Batch 4 PDF UX: security + inspect confidence =====
   Password fields that guard against typos (confirm, show/hide,
   strength, a minimum length), plain-words diagnosis instead of raw
   engine errors, verification summaries on results, and inspect
   numbers that add up. The slice tools join SP2_CORE above, so they
   share the Batch 2 preview + result pattern. */
var SP4_SLICE={"pdf-protect":1,"pdf-unlock":1,"pdf-changepw":1,"pdf-restrict":1,"pdf-redact":1,"pdf-secure-redact":1,"pdf-sanitize":1,"pdf-sig-check":1,"pdf-viewer":1,"pdf-info":1,"pdf-inspect":1,"pdf-metadata":1,"pdf-size-analyzer":1,"pdf-font-inspector":1,"pdf-compare":1};
var SP4_META=null; /* current metadata of the chosen file (pdf-metadata) */
var SP4_VIEWER_FILE=null;
function sp4IsSlice(){return !!(activeTool&&SP4_SLICE[activeTool.id]);}
function sp4Val(id){var e=$(id);return e?e.value:"";}
function sp4PwScore(pw){
  pw=String(pw||"");
  if(!pw)return {score:0,label:"",guidance:"",ok:false};
  if(pw.length<4)return {score:0,label:"Too short",guidance:"Use at least 4 characters — 12 or more, or a few words together, is much safer. A 1-character password protects nothing.",ok:false};
  var classes=0;
  if(/[a-z]/.test(pw))classes++;
  if(/[A-Z]/.test(pw))classes++;
  if(/[0-9]/.test(pw))classes++;
  if(/[^A-Za-z0-9]/.test(pw))classes++;
  var common=/^(password|1234|123456|qwerty|letmein|admin|test|abcd|1111|0000)/i.test(pw);
  var score=1;
  if(pw.length>=8)score++;
  if(pw.length>=12)score++;
  if(classes>=3&&pw.length>=8)score++;
  if(common)score=1;
  score=Math.min(4,score);
  var labels=["","Weak","OK","Strong","Very strong"];
  var guide=score===1?"Short passwords are easy to guess. A longer one — 12+ characters or a few words — is much safer.":
    score===2?"Decent. Longer is stronger: 12+ characters or a few words together.":
    score===3?"Good password. Keep a copy somewhere safe — it cannot be recovered if forgotten.":
    "Excellent. Keep a copy somewhere safe — it cannot be recovered if forgotten.";
  if(common)guide="That is one of the first passwords a guesser tries. Pick something less predictable.";
  return {score:score,label:labels[score],guidance:guide,ok:true};
}
function sp4StrengthHTML(pw){
  var s=sp4PwScore(pw);
  if(!pw)return "";
  var bars="";
  for(var i=1;i<=4;i++)bars+='<span class="sp4-bar'+(i<=s.score?" on s"+s.score:"")+'"></span>';
  return '<span class="sp4-bars" aria-hidden="true">'+bars+'</span><strong>'+esc(s.label)+'</strong> <span>'+esc(s.guidance)+'</span>';
}
/* Reads the password fields for the active tool, paints strength +
   mismatch feedback, and returns {valid,hint} for the CTA. */
function sp4PwState(){
  if(!activeTool)return {valid:true,hint:""};
  var id=activeTool.id,user=sp4Val("qpUser"),confirm=sp4Val("qpUser2"),owner=sp4Val("qpOwner"),owner2=sp4Val("qpOwner2"),cur=sp4Val("qpCur");
  var st=$("sp4Strength"),err=$("sp4PwErr");
  function paint(pw){if(st)st.innerHTML=sp4StrengthHTML(pw);}
  function mismatch(a,b,what){
    if(err){
      if(b&&a!==b){err.textContent="The two "+what+" passwords don't match yet — check for a typo.";err.hidden=false;}
      else if(b&&a===b){err.textContent="Passwords match.";err.hidden=false;err.className="sp4-ok";}
      else{err.textContent="";err.hidden=true;}
      if(!(b&&a===b))err.className="sp4-err";
    }
  }
  if(id==="pdf-protect"||id==="pdf-changepw"){
    paint(user);mismatch(user,confirm,"open");
    if(id==="pdf-changepw"&&!cur)return {valid:false,hint:"Type the current password first"};
    if(!user)return {valid:false,hint:id==="pdf-changepw"?"Type the new open password":"Type the open password first"};
    if(!sp4PwScore(user).ok)return {valid:false,hint:"Password is too short — use at least 4 characters (12+ is much safer)"};
    if(!confirm)return {valid:false,hint:"Type the password again to confirm it"};
    if(user!==confirm)return {valid:false,hint:"The two passwords don't match yet"};
    if(owner&&owner.length<4)return {valid:false,hint:"The owner password is too short — use at least 4 characters, or leave it blank"};
    if(owner&&!owner2)return {valid:false,hint:"Type the owner password again to confirm it"};
    if(owner&&owner!==owner2)return {valid:false,hint:"The two owner passwords don't match yet"};
    if(!owner&&owner2)return {valid:false,hint:"The owner confirm box is filled but the owner password is blank — fill both, or clear both"};
    return {valid:true,hint:""};
  }
  if(id==="pdf-restrict"){
    paint(owner);mismatch(owner,owner2,"owner");
    if(!owner)return {valid:false,hint:"Type the owner password first"};
    if(!sp4PwScore(owner).ok)return {valid:false,hint:"Owner password is too short — use at least 4 characters (12+ is much safer)"};
    if(!owner2)return {valid:false,hint:"Type the owner password again to confirm it"};
    if(owner!==owner2)return {valid:false,hint:"The two owner passwords don't match yet"};
    return {valid:true,hint:""};
  }
  return {valid:true,hint:""};
}
function sp4CtaState(fileCount){
  if(!sp4IsSlice()||!fileCount)return null;
  var id=activeTool.id;
  if(id==="pdf-protect"||id==="pdf-changepw"||id==="pdf-restrict"){
    var s=sp4PwState();
    var label=id==="pdf-protect"?"Protect PDF":id==="pdf-changepw"?"Change password":"Restrict permissions";
    return {label:label,disabled:!s.valid,hint:s.hint};
  }
  if(id==="pdf-redact"||id==="pdf-secure-redact"){
    var term=sp4Val("fpText").trim();
    if(!term)return {label:id==="pdf-redact"?"Black out text":"Redact permanently",disabled:true,hint:"Type the text to "+(id==="pdf-redact"?"black out":"redact")+" first"};
    return null;
  }
  if(id==="pdf-metadata"){
    var mode=sp4Val("fpMetaMode");
    if(mode==="clear")return {label:"Clear all metadata",disabled:false,hint:""};
    if(SP4_META){
      var pairs=[["fpText",SP4_META.title],["fpMetaAuthor",SP4_META.author],["fpMetaSubject",SP4_META.subject],
                 ["fpMetaKeywords",SP4_META.keywords],["fpMetaCreator",SP4_META.creator],["fpMetaProducer",SP4_META.producer]];
      var changed=pairs.some(function(pr){return sp4Val(pr[0]).trim()!==String(pr[1]||"").trim();});
      function dtMin(d){
        if(!d)return "";
        function pad(n){return String(n).padStart(2,"0");}
        return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate())+"T"+pad(d.getHours())+":"+pad(d.getMinutes());
      }
      if(sp4Val("fpMetaCreated")!==dtMin(SP4_META.created))changed=true;
      if(sp4Val("fpMetaModified")!==dtMin(SP4_META.modified))changed=true;
      if(!changed)return {label:"Save metadata",disabled:true,hint:"Nothing changed yet — edit a field, or choose Clear ALL"};
    }
    return {label:"Save metadata",disabled:false,hint:""};
  }
  return null;
}
function sp4InitTool(){
  if(!sp4IsSlice())return;
  SP4_META=null;SP4_VIEWER_FILE=null;
  var opts=$("fileOpts");if(!opts)return;
  Array.prototype.forEach.call(opts.querySelectorAll("[data-sp4-show]"),function(b){
    b.addEventListener("click",function(){
      var inp=$(b.getAttribute("data-sp4-show"));if(!inp)return;
      var show=inp.type==="password";
      inp.type=show?"text":"password";
      b.textContent=show?"Hide":"Show";
      b.setAttribute("aria-label",(show?"Hide":"Show")+" password");
      inp.focus();
    });
  });
  Array.prototype.forEach.call(opts.querySelectorAll("[data-sp4-goto]"),function(b){
    b.addEventListener("click",function(){
      var target=b.getAttribute("data-sp4-goto");
      var fi=$("fileIn"),files=fi?dzFiles(fi):[];
      if(files.length&&typeof window.handoffToTool==="function")window.handoffToTool(target,files[0],files[0].name);
      else if(typeof gotoTool==="function")gotoTool(target);
    });
  });
  Array.prototype.forEach.call(opts.querySelectorAll("[data-sp4-preset]"),function(b){
    b.addEventListener("click",function(){
      var p=b.getAttribute("data-sp4-preset");
      var vals=p==="print"?{qpPrint:"full",qpModify:"none",qpCopy:"n",qpAnnot:"n"}:
               p==="copy"?{qpPrint:"full",qpModify:"all",qpCopy:"n",qpAnnot:"y"}:
               {qpPrint:"none",qpModify:"none",qpCopy:"n",qpAnnot:"n"};
      Object.keys(vals).forEach(function(k){var e=$(k);if(e)e.value=vals[k];});
      spSyncCtas();
    });
  });
  sp4PwState();
  spSyncCtas();
}
function sp4OptsChanged(el){
  if(!sp4IsSlice())return;
  sp4PwState();
  spSyncCtas();
}
/* After a file is chosen: metadata shows the file's current values
   (edit from truth, never a blind prefill); the viewer just opens. */
function sp4OnFiles(file){
  if(!sp4IsSlice()||!file)return;
  var id=activeTool.id;
  if(id==="pdf-metadata"){
    var box=$("sp4MetaCurrent");
    if(box)box.textContent="Reading the current metadata of "+file.name+"…";
    sp4Info(file).then(function(info){
      if(!activeTool||activeTool.id!=="pdf-metadata")return;
      SP4_META=info;
      if(box)box.innerHTML="<strong>Current metadata</strong> — Title: "+esc(info.title||"(none)")+" · Author: "+esc(info.author||"(none)")+" · Subject: "+esc(info.subject||"(none)")+" · Keywords: "+esc(info.keywords||"(none)")+" · Creator: "+esc(info.creator||"(none)")+" · Producer: "+esc(info.producer||"(none)")+" · Created: "+esc(info.created?info.created.toLocaleString():"(none)")+" · Modified: "+esc(info.modified?info.modified.toLocaleString():"(none)");
      function setF(id,v){var el=$(id);if(el)el.value=v||"";}
      setF("fpText",info.title);setF("fpMetaAuthor",info.author);setF("fpMetaSubject",info.subject);
      setF("fpMetaKeywords",info.keywords);setF("fpMetaCreator",info.creator);setF("fpMetaProducer",info.producer);
      function dtLocal(d){
        if(!d)return "";
        function pad(n){return String(n).padStart(2,"0");}
        return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate())+"T"+pad(d.getHours())+":"+pad(d.getMinutes());
      }
      setF("fpMetaCreated",dtLocal(info.created));setF("fpMetaModified",dtLocal(info.modified));
      spSyncCtas();
    }).catch(function(){
      if(box)box.textContent="Couldn't read this file's current metadata — it may be password-protected or damaged. Unlock or repair it first.";
    });
  }
  if(id==="pdf-viewer"&&SP4_VIEWER_FILE!==file){
    SP4_VIEWER_FILE=file;
    setTimeout(function(){
      if(activeTool&&activeTool.id==="pdf-viewer"&&!SP_RUNNING){
        var run=$("fileRun");if(run&&!run.disabled)run.click();
      }
    },350);
  }
}
/* True document info: load with updateMetadata:false so pdf-lib does
   not rewrite Producer/Creator before we read them. */
async function sp4Info(fileOrBytes){
  var bytes;
  if(fileOrBytes&&typeof fileOrBytes.arrayBuffer==="function")bytes=new Uint8Array(await fileOrBytes.arrayBuffer());
  else bytes=fileOrBytes instanceof Uint8Array?fileOrBytes:new Uint8Array(fileOrBytes);
  var doc=await PDFLib.PDFDocument.load(bytes.slice(),{updateMetadata:false,ignoreEncryption:true});
  function g(fn){try{return fn.call(doc)||"";}catch(e){return "";}}
  var head="";for(var i=0;i<Math.min(1024,bytes.length);i++)head+=String.fromCharCode(bytes[i]);
  var vm=head.match(/%PDF-([\d.]+)/);
  function gd(fn){try{var d=fn.call(doc);return d instanceof Date&&!isNaN(d)?d:null;}catch(e){return null;}}
  return {pages:doc.getPageCount(),title:g(doc.getTitle),author:g(doc.getAuthor),subject:g(doc.getSubject),
    keywords:g(doc.getKeywords),creator:g(doc.getCreator),producer:g(doc.getProducer),
    created:gd(doc.getCreationDate),modified:gd(doc.getModificationDate),
    encrypted:typeof pdfBytesHasEncrypt==="function"&&pdfBytesHasEncrypt(bytes),
    version:vm?vm[1]:"",size:bytes.length,
    pageSizes:doc.getPages().map(function(p){var s=p.getSize();return {w:s.width,h:s.height,rot:p.getRotation().angle};})};
}
function sp4InfoLines(file,info,inspect){
  var lines=[];
  if(inspect)lines.push("PDF version (header): "+(info.version||"not found"));
  lines.push("Pages: "+info.pages);
  lines.push("Title: "+(info.title||"—"));
  lines.push("Author: "+(info.author||"—"));
  lines.push("Subject: "+(info.subject||"—"));
  lines.push("Keywords: "+(info.keywords||"—"));
  lines.push("Creator: "+(info.creator||"—"));
  lines.push("Producer: "+(info.producer||"—"));
  lines.push("Password-protected: "+(info.encrypted?"yes (encryption present)":"no"));
  lines.push("File size: "+fmtBytes(file.size));
  if(inspect){
    lines.push("","Page sizes:");
    info.pageSizes.forEach(function(s,i){lines.push("  Page "+(i+1)+": "+Math.round(s.w)+" × "+Math.round(s.h)+" pts · rotation "+s.rot+"°");});
  }
  return lines;
}
/* Size breakdown whose percentages sum to 100: stream payloads are
   classified, and whatever is left is labelled as structure. */
async function sp4SizeBreakdown(file){
  var bytes=new Uint8Array(await file.arrayBuffer());
  var doc=await PDFLib.PDFDocument.load(bytes.slice(),{updateMetadata:false,ignoreEncryption:true});
  var contentRefs={};
  doc.getPages().forEach(function(pg){
    try{
      var c=pg.node.get(PDFLib.PDFName.of("Contents"));
      if(!c)return;
      if(typeof c.size==="function"&&typeof c.get==="function"){for(var i=0;i<c.size();i++)contentRefs[String(c.get(i))]=1;}
      else contentRefs[String(c)]=1;
    }catch(e){}
  });
  var imgB=0,fontB=0,contentB=0,otherB=0,imgCount=0;
  doc.context.enumerateIndirectObjects().forEach(function(pair){
    var obj=pair[1],len=0;
    try{if(obj&&obj.contents)len=obj.contents.length||0;}catch(e){}
    if(!len)return;
    var dict=obj&&obj.dict?obj.dict:null,subtype="",type="";
    try{
      if(dict){
        var st=dict.get(PDFLib.PDFName.of("Subtype"));if(st)subtype=st.toString();
        var tp=dict.get(PDFLib.PDFName.of("Type"));if(tp)type=tp.toString();
      }
    }catch(e){}
    var isFont=false;
    try{
      if(dict&&(dict.get(PDFLib.PDFName.of("FontFile"))||dict.get(PDFLib.PDFName.of("FontFile2"))||dict.get(PDFLib.PDFName.of("FontFile3"))||dict.get(PDFLib.PDFName.of("Length1"))))isFont=true;
    }catch(e){}
    if(subtype.indexOf("Image")>=0){imgB+=len;imgCount++;}
    else if(isFont||/FontDescriptor|Type1C|CIDFontType0C/.test(type+subtype))fontB+=len;
    else if(contentRefs[String(pair[0])])contentB+=len;
    else otherB+=len;
  });
  var total=file.size,streams=imgB+fontB+contentB+otherB;
  var rest=Math.max(0,total-streams);
  var denom=Math.max(total,streams);
  function pct(b){return denom?(b/denom*100).toFixed(1):"0.0";}
  var lines=["Total file size: "+fmtBytes(total)+" across "+spPageWord(doc.getPageCount())+" — average "+fmtBytes(total/Math.max(1,doc.getPageCount()))+" per page.","",
    "Where the bytes sit:",
    "• Embedded images: "+fmtBytes(imgB)+" ("+pct(imgB)+"%) · "+imgCount+" image stream(s)",
    "• Page content (text and drawing instructions): "+fmtBytes(contentB)+" ("+pct(contentB)+"%)",
    "• Embedded font programs: "+fmtBytes(fontB)+" ("+pct(fontB)+"%)",
    "• Other streams (metadata, attachments, form data): "+fmtBytes(otherB)+" ("+pct(otherB)+"%)",
    "• File structure and everything else (cross-reference table, object headers, dictionaries): "+fmtBytes(rest)+" ("+pct(rest)+"%)","",
    imgB>total*0.6?"Images dominate this file — downscaling them is where the win is. Compress PDF re-saves losslessly; image-heavy scans shrink most by re-rendering at a lower quality.":
    contentB>total*0.6?"Page content dominates — this is mostly text and drawing instructions, so there is little fat to trim.":
    "No single culprit — the size is spread across the document."];
  if(streams>total)lines.push("Note: stream payloads add up to more than the file size because some are stored compressed; percentages are of the payload total.");
  return {lines:lines,pages:doc.getPageCount(),imgB:imgB,total:total};
}
function sp4RawFonts(bytes){
  var s="",CH=65536;
  for(var i=0;i<bytes.length;i+=CH)s+=String.fromCharCode.apply(null,bytes.subarray(i,Math.min(bytes.length,i+CH)));
  var names={},m,re=/\/BaseFont\s*\/([A-Za-z0-9+\-._]+)/g;
  while((m=re.exec(s))!==null){
    var nm=m[1].replace(/#([0-9A-Fa-f]{2})/g,function(_,h){return String.fromCharCode(parseInt(h,16));});
    names[nm]=1;
  }
  return Object.keys(names).sort();
}
var SP4_STANDARD_FONTS={"Helvetica":1,"Helvetica-Bold":1,"Helvetica-Oblique":1,"Helvetica-BoldOblique":1,"Times-Roman":1,"Times-Bold":1,"Times-Italic":1,"Times-BoldItalic":1,"Courier":1,"Courier-Bold":1,"Courier-Oblique":1,"Courier-BoldOblique":1,"Symbol":1,"ZapfDingbats":1};
function sp4FontNote(name){
  var base=name.replace(/^[A-Z]{6}\+/,"");
  if(SP4_STANDARD_FONTS[base])return "standard font — built into PDF readers, not embedded in the file";
  if(/^[A-Z]{6}\+/.test(name))return "embedded subset (only the characters used are included)";
  return "embedded or referenced font program";
}
function sp4WordOverlap(a,b){
  var ca={},cb={},ta=0,tb=0;
  a.forEach(function(w){ca[w]=(ca[w]||0)+1;ta++;});
  b.forEach(function(w){cb[w]=(cb[w]||0)+1;tb++;});
  if(!ta&&!tb)return 100;
  if(!ta||!tb)return 0;
  var shared=0;
  Object.keys(ca).forEach(function(w){shared+=Math.min(ca[w],cb[w]||0);});
  return Math.round(2*shared/(ta+tb)*100);
}
/* Plain-words mapping for qpdf failures — raw engine text and exit
   codes never reach the screen. */
function sp4QpdfMessage(e,context){
  var detail=String((e&&e.qpdfDetail)||""),msg=String((e&&e.message)||"");
  if(/could not be downloaded|timed out|did not initialise|engine/i.test(msg)&&!(e&&e.qpdfExit!==undefined))
    return "The password engine (a one-time ~1.3 MB download) couldn't load — check your connection and try again. Nothing was changed.";
  if(context==="unlock"||context==="changepw"){
    if((e&&e.qpdfExit===2)||/password/i.test(detail))
      return context==="unlock"?"That password didn't open this file — check caps lock and try again. Nothing was changed.":
        "That current password didn't open this file — check caps lock and try again. Nothing was changed.";
  }
  if(/password/i.test(detail))return "That password didn't open this file — check it and try again. Nothing was changed.";
  return "This file couldn't be processed — it may be damaged, or use a kind of encryption this tool can't handle. Nothing was changed. Try Repair PDF for a damaged file.";
}
async function sp4VerifyProtected(out,pw){
  try{
    var dec=await qpdfRun(["--password="+pw,"/in.pdf","--decrypt","/out.pdf"],out.slice(),[pw]);
    var doc=await PDFLib.PDFDocument.load(dec.slice(),{updateMetadata:false});
    return doc.getPageCount();
  }catch(e){return 0;}
}
function sp4PermLines(){
  function lab(id,map){var v=sp4Val(id);return map[v]||v;}
  return "Printing: "+lab("qpPrint",{full:"allowed (full quality)",low:"low resolution only",none:"blocked"})+
    " · Editing: "+lab("qpModify",{all:"allowed",none:"blocked"})+
    " · Copying text: "+lab("qpCopy",{y:"allowed",n:"blocked"})+
    " · Comments: "+lab("qpAnnot",{y:"allowed",n:"blocked"})+".";
}
/* Viewer: opens straight away; a protected PDF gets a password
   prompt in place, plus a handoff to Unlock carrying the file. */
async function sp4ViewerOpen(file,bytes){
  if(typeof pdfjsLib==="undefined")throw new Error("The PDF viewer engine didn't load — reload the page and try again.");
  ensurePdfJsWorker();
  var resV=$("fileResult");
  function showPrompt(wrong){
    var prev=$("spPreview");if(prev)prev.hidden=true;
    resV.innerHTML='<div class="sp4-warn"><strong>This PDF is password-protected.</strong><p>Type its open password to read it here — the password stays on this device. Or send the file to Unlock PDF to remove the password for good.</p>'+
      '<label class="f" for="vwPw">Open password</label><div class="sp4-pwrow"><input type="password" id="vwPw" placeholder="The password that opens this PDF" autocomplete="current-password"><button type="button" class="act2 sp4-show" data-sp4-show="vwPw">Show</button></div>'+
      (wrong?'<p class="sp4-err" role="alert">That password didn\'t open this file — check caps lock and try again.</p>':"")+
      '<div class="sp-result-actions"><button type="button" class="act" id="vwOpen">Open PDF</button><button type="button" class="act2" id="vwUnlock">Unlock it instead →</button><button type="button" class="act2" id="vwAgain">Choose another file</button></div></div>';
    var show=resV.querySelector("[data-sp4-show]");
    if(show)show.addEventListener("click",function(){var inp=$("vwPw");var s=inp.type==="password";inp.type=s?"text":"password";show.textContent=s?"Hide":"Show";inp.focus();});
    $("vwOpen").addEventListener("click",function(){tryOpen($("vwPw").value);});
    $("vwPw").addEventListener("keydown",function(e){if(e.key==="Enter")tryOpen($("vwPw").value);});
    $("vwUnlock").addEventListener("click",function(){if(typeof window.handoffToTool==="function")window.handoffToTool("pdf-unlock",file,file.name);else gotoTool("pdf-unlock");});
    $("vwAgain").addEventListener("click",function(){SP4_VIEWER_FILE=null;sp2ProcessAnother();});
    fileMsg("This PDF is password-protected — type its password below to open it.",true);
    setTimeout(function(){var i=$("vwPw");if(i)i.focus();},60);
  }
  async function tryOpen(pw){
    var pdf;
    try{
      pdf=await pdfjsLib.getDocument({data:bytes.slice(),password:pw||undefined}).promise;
    }catch(e){
      if(e&&(e.name==="PasswordException"||/password/i.test(e.message||""))){showPrompt(!!pw);return;}
      throw new Error("Couldn't read this file as a PDF — it may be damaged. Try Repair PDF, or choose a different copy.");
    }
    render(pdf);
  }
  function render(pdf){
    var prev=$("spPreview");if(prev)prev.hidden=true;
    resV.innerHTML='<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px"><button type="button" class="act2" id="vwPrev">‹ Prev</button><span class="mono" id="vwInfo" style="font-size:.9rem"></span><button type="button" class="act2" id="vwNext">Next ›</button><label class="f" style="margin:0" for="vwZoom">Zoom</label><select id="vwZoom"><option value="0.8">80%</option><option value="1.1" selected>110%</option><option value="1.5">150%</option><option value="2">200%</option></select><button type="button" class="act2" id="vwFull">Present (fullscreen)</button><button type="button" class="act2" id="vwAgain2">Process another file</button></div><div id="vwStage" style="overflow:auto;background:var(--code-bg);border-radius:10px;padding:10px;text-align:center"></div>';
    var curV=1,stageV=document.getElementById("vwStage");
    async function renderV(){
      var pgV=await pdf.getPage(curV);
      var scV=parseFloat((document.getElementById("vwZoom")||{}).value)||1.1;
      var vpV=pgV.getViewport({scale:scV});
      var cvV=document.createElement("canvas");cvV.width=vpV.width;cvV.height=vpV.height;cvV.style.maxWidth="100%";
      var ctx=cvV.getContext("2d");ctx.fillStyle="#ffffff";ctx.fillRect(0,0,cvV.width,cvV.height);
      await pgV.render({canvasContext:ctx,viewport:vpV}).promise;
      stageV.innerHTML="";stageV.appendChild(cvV);
      document.getElementById("vwInfo").textContent="Page "+curV+" of "+pdf.numPages;
      document.getElementById("vwPrev").disabled=curV<=1;
      document.getElementById("vwNext").disabled=curV>=pdf.numPages;
    }
    document.getElementById("vwPrev").addEventListener("click",function(){if(curV>1){curV--;renderV();}});
    document.getElementById("vwNext").addEventListener("click",function(){if(curV<pdf.numPages){curV++;renderV();}});
    document.getElementById("vwZoom").addEventListener("change",renderV);
    document.getElementById("vwFull").addEventListener("click",function(){var el=document.getElementById("vwStage");if(el&&el.requestFullscreen)el.requestFullscreen().catch(function(){fileMsg("Fullscreen was blocked by the browser.",false);});});
    document.getElementById("vwAgain2").addEventListener("click",function(){SP4_VIEWER_FILE=null;try{pdf.destroy();}catch(e){}sp2ProcessAnother();});
    renderV();
    fileMsg("Viewing "+file.name+" locally — "+spPageWord(pdf.numPages)+". Present gives a fullscreen, presentation-style view.",true);
  }
  await tryOpen("");
}

"use strict";
var SQL_KW_BASE=("SELECT FROM WHERE GROUP ORDER BY HAVING LIMIT OFFSET FETCH FIRST NEXT ROWS ONLY AS DISTINCT ALL TOP WITH UNION EXCEPT INTERSECT MINUS "+
"JOIN INNER LEFT RIGHT FULL OUTER CROSS NATURAL ON USING AND OR NOT NULL IS IN EXISTS BETWEEN LIKE ILIKE ESCAPE CASE WHEN THEN ELSE END "+
"INSERT INTO VALUES UPDATE SET DELETE MERGE CREATE TABLE VIEW INDEX ALTER DROP TRUNCATE GRANT REVOKE COMMIT ROLLBACK BEGIN TRANSACTION "+
"PRIMARY KEY FOREIGN REFERENCES UNIQUE CHECK DEFAULT CONSTRAINT ASC DESC NULLS LAST "+
"CAST COUNT SUM AVG MIN MAX COALESCE NULLIF LENGTH SUBSTRING TRIM UPPER LOWER NOW CURRENT_DATE CURRENT_TIMESTAMP DATEADD DATEDIFF "+
"ROW_NUMBER RANK DENSE_RANK LAG LEAD NTILE OVER PARTITION WINDOW QUALIFY RETURNING RECURSIVE TEMP TEMPORARY IF REPLACE "+
"INT INTEGER BIGINT SMALLINT TINYINT DECIMAL NUMERIC FLOAT DOUBLE REAL VARCHAR CHAR NVARCHAR TEXT DATE TIME TIMESTAMP DATETIME BOOLEAN BOOL "+
"GENERATED IDENTITY AUTOINCREMENT SERIAL BIGSERIAL TRUE FALSE UNKNOWN LATERAL OF NOWAIT UNBOUNDED PRECEDING FOLLOWING CURRENT ROW RANGE").split(" ");
var SQL_KW_DIALECT={
  snowflake:"QUALIFY ILIKE WITHIN CLUSTER CLONE PIVOT UNPIVOT SAMPLE TABLESAMPLE TRY_CAST LISTAGG OBJECT_CONSTRUCT ARRAY_AGG FLATTEN LATERAL SEMI AT BEFORE CHANGES STREAM TASK STAGE PIPE COPY".split(" "),
  tsql:"TOP PERCENT TIES NOCOUNT XACT_ABORT IDENTITY_INSERT ROWGUIDCOL OUTPUT APPLY OPENJSON STRING_AGG AT TIME ZONE THROW RAISERROR TRY CATCH TRAN NOEXPAND".split(" "),
  postgresql:"RETURNING ILIKE SIMILAR MATERIALIZED LATERAL TABLESAMPLE REPEATABLE READ COMMITTED SERIALIZABLE DEFERRABLE INITIALLY GENERATED ALWAYS STORED CONFLICT DO NOTHING".split(" "),
  mysql:"STRAIGHT_JOIN SQL_CALC_FOUND_ROWS REGEXP RLIKE SOUNDS DIV MOD XOR SHOW DESCRIBE EXPLAIN ANALYZE".split(" "),
  sqlite:"RETURNING GLOB REGEXP PRAGMA VACUUM ATTACH DETACH INDEXED".split(" "),
  standard:"FETCH FIRST ROWS ONLY".split(" ")
};
function sqlKwSet(dialect){
  var s={};SQL_KW_BASE.forEach(function(k){s[k]=1;});
  (SQL_KW_DIALECT[dialect]||[]).forEach(function(k){s[k]=1;});
  return s;
}
var SQL_PHRASES=["GROUP BY","ORDER BY","LEFT OUTER JOIN","RIGHT OUTER JOIN","FULL OUTER JOIN","LEFT JOIN","RIGHT JOIN","FULL JOIN","INNER JOIN","CROSS JOIN","UNION ALL","UNION DISTINCT","INSERT INTO","DELETE FROM","CREATE TABLE","CREATE OR REPLACE TABLE","IS NOT NULL","IS NULL","NOT IN","NOT EXISTS","NOT BETWEEN","NOT LIKE","NOT ILIKE","PRIMARY KEY","FOREIGN KEY","ORDER BY","WHEN MATCHED","WHEN NOT MATCHED","GROUP BY ALL","INTERSECT ALL","EXCEPT ALL","INTERSECT DISTINCT","EXCEPT DISTINCT","ON CONFLICT","ON DUPLICATE KEY UPDATE","FOR UPDATE","FOR NO KEY UPDATE","FOR SHARE","FOR KEY SHARE","DO NOTHING","DO UPDATE","SKIP LOCKED","IS DISTINCT FROM","IS NOT DISTINCT FROM"];
SQL_PHRASES.sort(function(a,b){return b.split(" ").length-a.split(" ").length;});
var SQL_BREAK_PHRASES={"ON CONFLICT":1,"ON DUPLICATE KEY UPDATE":1,"FOR UPDATE":1,"FOR NO KEY UPDATE":1,"FOR SHARE":1,"FOR KEY SHARE":1};
var SQL_INLINE_PHRASES={"DO NOTHING":1,"DO UPDATE":1,"SKIP LOCKED":1,"IS DISTINCT FROM":1,"IS NOT DISTINCT FROM":1};
var SQL_SET_OPS={"UNION":1,"UNION ALL":1,"UNION DISTINCT":1,"EXCEPT":1,"EXCEPT ALL":1,"EXCEPT DISTINCT":1,"INTERSECT":1,"INTERSECT ALL":1,"INTERSECT DISTINCT":1,"MINUS":1};
var SQL_CLAUSES={SELECT:1,FROM:1,WHERE:1,HAVING:1,LIMIT:1,OFFSET:1,VALUES:1,SET:1,UPDATE:1,DELETE:1,INSERT:1,MERGE:1,RETURNING:1,QUALIFY:1,WINDOW:1,FETCH:1};
var SQL_JOINS={JOIN:1,"LEFT JOIN":1,"RIGHT JOIN":1,"FULL JOIN":1,"LEFT OUTER JOIN":1,"RIGHT OUTER JOIN":1,"FULL OUTER JOIN":1,"INNER JOIN":1,"CROSS JOIN":1};
function sqlTokenize(sql,dialect){
  var toks=[],i=0,n=sql.length,line=1,col=1,err=null;
  var kw=sqlKwSet(dialect);
  function adv(k){for(var j=0;j<k;j++){if(sql[i]==="\n"){line++;col=1;}else col++;i++;}}
  function push(t,v,l,c){toks.push({t:t,v:v,line:l,col:c});}
  while(i<n){
    var ch=sql[i],l0=line,c0=col;
    if(ch===" "||ch==="\t"||ch==="\r"||ch==="\n"||ch==="\f"||ch==="\v"){adv(1);continue;}
    /* comments */
    if(ch==="-"&&sql[i+1]==="-"){var s=i;while(i<n&&sql[i]!=="\n")adv(1);push("com",sql.slice(s,i),l0,c0);continue;}
    if(ch==="# "&&dialect==="mysql"){var s2=i;while(i<n&&sql[i]!=="\n")adv(1);push("com",sql.slice(s2,i),l0,c0);continue;}
    if(ch==="/"&&sql[i+1]==="*"){var s3=i;adv(2);var closed=false;while(i<n){if(sql[i]==="*"&&sql[i+1]==="/"){adv(2);closed=true;break;}adv(1);}if(!closed&&!err)err={line:l0,col:c0,msg:"Unterminated block comment"};push("com",sql.slice(s3,i),l0,c0);continue;}
    /* dollar-quoted strings (Snowflake / PostgreSQL) */
    if(ch==="$"&&(dialect==="snowflake"||dialect==="postgresql")){
      var m=sql.slice(i).match(/^\$([A-Za-z_][A-Za-z0-9_]*)?\$/);
      if(m){var tag=m[0],s4=i;adv(tag.length);var end=sql.indexOf(tag,i);if(end<0){if(!err)err={line:l0,col:c0,msg:"Unterminated dollar-quoted string"};while(i<n)adv(1);}else{while(i<end)adv(1);adv(tag.length);}push("str",sql.slice(s4,i),l0,c0);continue;}
    }
    /* strings & quoted identifiers */
    if(ch==="'"||ch==='"'||ch==="`"||ch==="["){
      var close=ch==="["?"]":ch,s5=i;adv(1);var ok=false;
      while(i<n){
        if(sql[i]==="\\"&&dialect==="mysql"&&(ch==="'"||ch==='"')){adv(2);continue;}
        if(sql[i]===close){
          if(sql[i+1]===close&&ch!=="`"){adv(2);continue;}
          adv(1);ok=true;break;
        }
        adv(1);
      }
      if(!ok&&!err)err={line:l0,col:c0,msg:ch==="'"?"Unterminated string literal":"Unterminated quoted identifier"};
      var kind=(ch==="'"||(ch==='"'&&(dialect==="mysql"||dialect==="standard")))?"str":"word";
      /* N'...' / E'...' / X'...' prefixes were tokenised as a word just before — merge */
      var prev=toks[toks.length-1];
      if(kind==="str"&&prev&&prev.t==="word"&&/^[NEXB]$/i.test(prev.v)&&prev.line===l0&&prev.col+prev.v.length===c0){prev.t="str";prev.v=prev.v+sql.slice(s5,i);toks.pop();push("str",prev.v,prev.line,prev.col);}
      else push(kind,sql.slice(s5,i),l0,c0);
      continue;
    }
    /* numbers */
    if(/[0-9]/.test(ch)||(ch==="."&&/[0-9]/.test(sql[i+1]||""))){var s6=i;while(i<n&&/[0-9._eE+-]/.test(sql[i])&&!( (sql[i]==="+"||sql[i]==="-")&&!/^[eE]$/.test(sql[i-1]) ))adv(1);push("num",sql.slice(s6,i),l0,c0);continue;}
    var threeEarly=sql.substr(i,3);
    if(["<=>","->>"].indexOf(threeEarly)>=0){push("sym",threeEarly,l0,c0);adv(3);continue;}
    /* two-char operators that must win over the variable branch (:: cast, := ...) */
    var twoEarly=sql.substr(i,2);
    if(["::",":=","<=",">=","<>","!=","||","->","=>"].indexOf(twoEarly)>=0){push("sym",twoEarly,l0,c0);adv(2);continue;}
    /* variables / parameters */
    if(ch==="@"||ch===":"||ch==="?"){
      var s7=i;adv(1);while(i<n&&/[A-Za-z0-9_$]/.test(sql[i]))adv(1);
      if(i>s7+1||ch==="?")push("word",sql.slice(s7,i),l0,c0);else push("sym",ch,l0,c0);
      continue;
    }
    if(ch==="$"&&/[0-9]/.test(sql[i+1]||"")){var s8=i;adv(1);while(i<n&&/[0-9]/.test(sql[i]))adv(1);push("word",sql.slice(s8,i),l0,c0);continue;}
    /* words */
    if(/[A-Za-z_]/.test(ch)){var s9=i;while(i<n&&/[A-Za-z0-9_$]/.test(sql[i]))adv(1);var w=sql.slice(s9,i);push(kw[w.toUpperCase()]?"kw":"word",w,l0,c0);continue;}
    /* symbols: longest first */
    var three=sql.substr(i,3),two=sql.substr(i,2);
    if(["<=>","->>","::="].indexOf(three)>=0){push("sym",three,l0,c0);adv(3);continue;}
    if(["<=",">=","<>","!=","||","::","->",":=","=>","..<"].indexOf(two)>=0){push("sym",two,l0,c0);adv(2);continue;}
    push("sym",ch,l0,c0);adv(1);
  }
  return {toks:toks,err:err};
}
function sqlKwCase(v,opts,rng){
  if(opts.randomKwCase)return v.split("").map(function(c){return rng()<0.5?c.toUpperCase():c.toLowerCase();}).join("");
  if(opts.upperKw)return v.toUpperCase();
  if(opts.lowerKw)return v.toLowerCase();
  return v;
}
var SQL_STD_PHRASES=[["LEFT OUTER JOIN","LEFT JOIN"],["RIGHT OUTER JOIN","RIGHT JOIN"],["CHARACTER VARYING","VARCHAR"],["DOUBLE PRECISION","DOUBLE"]];
function sqlStandardize(toks){
  /* work on the uppercased word stream; returns a new token array */
  function seq(idx,words){for(var k=0;k<words.length;k++){var t=toks[idx+k];if(!t||(t.t!=="kw"&&t.t!=="word")||t.v.toUpperCase()!==words[k])return false;}return true;}
  var out=[];
  for(var i=0;i<toks.length;i++){
    var done=false;
    for(var p=0;p<SQL_STD_PHRASES.length;p++){
      var from=SQL_STD_PHRASES[p][0].split(" ");
      if(seq(i,from)){
        var to=SQL_STD_PHRASES[p][1].split(" ");
        for(var k=0;k<to.length;k++)out.push({t:"kw",v:to[k],line:toks[i].line,col:toks[i].col});
        i+=from.length-1;done=true;break;
      }
    }
    if(done)continue;
    var t=toks[i];
    if(t.t==="sym"&&t.v==="!="){out.push({t:"sym",v:"<>",line:t.line,col:t.col});continue;}
    out.push(t);
  }
  return out;
}
function sqlSubstitute(toks,subs){
  if(!subs||!subs.length)return toks;
  var map={};subs.forEach(function(pr){map[pr[0].toUpperCase()]=pr[1];});
  return toks.map(function(t){
    if((t.t==="kw"||t.t==="word")&&map[t.v.toUpperCase()]!=null)return {t:t.t,v:map[t.v.toUpperCase()],line:t.line,col:t.col,sub:1};
    return t;
  });
}
function sqlFormat(sql,opts){
  opts=opts||{};
  var dialect=opts.dialect||"standard";
  var indentUnit=opts.useTabs?"\t":new Array((opts.indentSize||4)+1).join(" ");
  var maxW=opts.maxWidth||0;
  var rng=opts._rng||Math.random;
  var tz=sqlTokenize(sql,dialect);
  if(tz.err)throw new Error(tz.err.msg+" at line "+tz.err.line+", column "+tz.err.col+" — fix the SQL before formatting; formatting it as-is would hide the break.");
  var toks=tz.toks.filter(function(t){return opts.preserveComments||t.t!=="com";});
  if(opts.standardize)toks=sqlStandardize(toks);
  if(opts.kwSubs)toks=sqlSubstitute(toks,opts.kwSubs);
  /* split into statements at top-level ';' */
  var stmts=[],cur=[],depth=0;
  toks.forEach(function(t){
    if(t.t==="sym"&&t.v==="(")depth++;
    if(t.t==="sym"&&t.v===")")depth--;
    if(t.t==="sym"&&t.v===";"&&depth===0){cur.push(t);stmts.push(cur);cur=[];return;}
    if(t.t==="com"&&!cur.length&&stmts.length){
      var lastSt=stmts[stmts.length-1],lt=lastSt[lastSt.length-1];
      if(lt&&lt.line===t.line){lastSt.push(t);return;}
    }
    cur.push(t);
  });
  if(cur.length)stmts.push(cur);
  var outLines=[];
  stmts.forEach(function(st,si){
    if(si>0&&opts.statementBreaks)outLines.push({ind:0,txt:""});
    var fl=sqlFormatStatement(st,opts,indentUnit,maxW,rng,dialect);
    fl.forEach(function(L){outLines.push(L);});
  });
  return outLines.map(function(L){return new Array(L.ind+1).join(indentUnit)+L.txt;}).join("\n").replace(/\n{3,}/g,"\n\n").trim();
}
function sqlFormatStatement(toks,opts,indentUnit,maxW,rng,dialect){
  var stmtVerb="";
  for(var _vi=0;_vi<toks.length;_vi++){if(toks[_vi].t==="kw"){stmtVerb=toks[_vi].v.toUpperCase();break;}}
  var inMerge=stmtVerb==="MERGE";
  var isCreateTable=stmtVerb==="CREATE";
  var createParenUsed=false;
  var lines=[],cur={ind:0,txt:""};
  var depth=0;             /* paren depth */
  var caseStack=[];        /* indents of open CASE expressions */
  var betweenPending=-1;     /* paren depth of the BETWEEN awaiting its AND, -1 if none */
  var region="start";      /* start | select | from | where | other */
  var prev=null;
  var parenStack=[];       /* {type:'sub'|'list'|'in'|'func'|'create', ind} */
  function indStr(n){return n;}
  function newline(ind){lines.push(cur);cur={ind:ind,txt:""};}
  function brk(ind){if(cur.txt)newline(ind);else cur.ind=ind;}
  function curLen(){return cur.ind*indentUnit.length+cur.txt.length;}
  function kwText(t){return t.sub?t.v:sqlKwCase(t.v,opts,rng);}
  function isKw(t,word){return t&&(t.t==="kw"||t.t==="word")&&t.v.toUpperCase()===word;}
  function phraseAt(idx,phrase){
    var words=phrase.split(" ");
    for(var k=0;k<words.length;k++){var t=toks[idx+k];if(!t||(t.t!=="kw"&&t.t!=="word")||t.v.toUpperCase()!==words[k])return false;}
    return true;
  }
  function spaceBefore(t,p){
    if(!p)return false;
    if(t.t==="sym"&&(t.v===","||t.v===")"||t.v==="."||t.v===";"))return false;
    if(p.t==="sym"&&(p.v==="("||p.v==="."))return false;
    if(t.t==="sym"&&t.v==="("){
      /* function call / type size: no space (COUNT(, VARCHAR().
         Space only after the few keywords that introduce a list: IN (…, EXISTS (… */
      if(p.t==="kw")return {IN:1,EXISTS:1,ANY:1,SOME:1,ALL:1,VALUES:1,AS:1,OVER:1,FROM:1,JOIN:1,"LEFT JOIN":1,"RIGHT JOIN":1,"FULL JOIN":1,"INNER JOIN":1,"CROSS JOIN":1,"LEFT OUTER JOIN":1,"RIGHT OUTER JOIN":1,"FULL OUTER JOIN":1,LATERAL:1,WHERE:1,AND:1,OR:1,NOT:1,ON:1,USING:1,SELECT:1,DISTINCT:1,HAVING:1,WHEN:1,THEN:1,ELSE:1,CASE:1,SET:1,INSERT:1,UNION:1,"UNION ALL":1,INTERSECT:1,EXCEPT:1,MINUS:1,GROUP:1,BY:1,"ORDER BY":1,"GROUP BY":1,"ON CONFLICT":1,RETURNING:1,QUALIFY:1,WINDOW:1,"NOT IN":1,"NOT EXISTS":1}[p.v.toUpperCase()]?true:false;
      if(p.t==="word")return false;
      return true;
    }
    if(t.t==="sym"&&t.v==="::")return false;
    if(p.t==="sym"&&p.v==="::")return false;
    return true;
  }
  function append(t,textOverride){
    var v=textOverride!=null?textOverride:(t.t==="kw"?kwText(t):t.v);
    if(cur.txt&&spaceBefore(t,prev))cur.txt+=" ";
    cur.txt+=v;
    prev=t;
  }
  var i=0;
  while(i<toks.length){
    var t=toks[i];
    /* phrase keywords (multi-word) */
    var phrase=null;
    if(t.t==="kw"||t.t==="word"){
      for(var pi=0;pi<SQL_PHRASES.length;pi++){if(phraseAt(i,SQL_PHRASES[pi])){phrase=SQL_PHRASES[pi];break;}}
    }
    var up=phrase||(t.t==="kw"?t.v.toUpperCase():null);
    /* comments: keep on their own line position, then continue */
    if(t.t==="com"){
      if(cur.txt)cur.txt+=" ";
      cur.txt+=t.v;prev=t;
      if(t.v.indexOf("--")===0||t.v.indexOf("#")===0)newline(cur.ind);
      i++;continue;
    }
    /* inline phrases (DO NOTHING, IS DISTINCT FROM ...): upper-cased, never break a line */
    if(phrase&&SQL_INLINE_PHRASES[phrase]){
      append(t,sqlKwCase(phrase,opts,rng));i+=phrase.split(" ").length;prev={t:"kw",v:phrase};continue;
    }
    /* statement-level clause breaks */
    if(depth===0&&phrase||(depth===0&&t.t==="kw"&&(SQL_CLAUSES[t.v.toUpperCase()]||SQL_SET_OPS[t.v.toUpperCase()]))){
      var word=phrase||t.v.toUpperCase();
      if(SQL_JOINS[word]||word==="JOIN"){
        if(opts.clauseBreaks)brk(0);
        append(t,sqlKwCase(word,opts,rng));i+=word.split(" ").length;region="from";prev={t:"kw",v:word};
        continue;
      }
      if(word==="VALUES"&&prev&&prev.t==="sym"&&prev.v!==")"){append(t);i++;continue;}  /* VALUES(col) as a function, e.g. ON DUPLICATE KEY UPDATE a=VALUES(a) */
      if(word==="SELECT"||word==="INSERT INTO"||word==="INSERT")createParenUsed=true;
      if(inMerge&&(word==="UPDATE"||word==="SET"||word==="INSERT INTO"||word==="INSERT"||word==="VALUES"||word==="DELETE")){
        /* inside MERGE, the WHEN..THEN actions stay on their lines */
      }
      else if((word==="WHEN MATCHED"||word==="WHEN NOT MATCHED")&&!caseStack.length){
        if(opts.clauseBreaks)brk(0);
        append(t,sqlKwCase(word,opts,rng));i+=word.split(" ").length;prev={t:"kw",v:word};region="other";
        continue;
      }
      else if(word==="GROUP BY"||word==="ORDER BY"||SQL_CLAUSES[word]||word==="INSERT INTO"||word==="DELETE FROM"||SQL_BREAK_PHRASES[word]){
        if(opts.clauseBreaks)brk(0);
        append(t,sqlKwCase(word,opts,rng));i+=word.split(" ").length;
        region=(word==="SELECT")?"select":(word==="FROM")?"from":(word==="WHERE")?"where":"other";
        prev={t:"kw",v:word};
        continue;
      }
      if(SQL_SET_OPS[word]){
        brk(0);
        append(t,sqlKwCase(word,opts,rng));i+=word.split(" ").length;region="start";prev={t:"kw",v:word};
        continue;
      }
    }
    if(depth===0&&t.t==="kw"){
      var u=t.v.toUpperCase();
      if(inMerge&&u==="USING"){if(opts.clauseBreaks)brk(0);append(t);i++;region="from";continue;}
      if(u==="JOIN"&&opts.clauseBreaks){brk(0);append(t);i++;region="from";continue;}
      if(u==="ON"&&region==="from"&&opts.breakJoinOn){brk(1);append(t);i++;continue;}
    }
    /* CASE expressions */
    if(isKw(t,"CASE")&&opts.expandCase){
      append(t);caseStack.push({ind:cur.ind,depth:depth});i++;continue;
    }
    if(isKw(t,"WHEN")&&opts.expandCase&&caseStack.length&&caseStack[caseStack.length-1].depth===depth){
      brk(caseStack[caseStack.length-1].ind+1);
      append(t);i++;continue;
    }
    if(isKw(t,"ELSE")&&opts.expandCase&&caseStack.length&&caseStack[caseStack.length-1].depth===depth){
      brk(caseStack[caseStack.length-1].ind+1);
      append(t);i++;continue;
    }
    if(isKw(t,"END")&&caseStack.length&&caseStack[caseStack.length-1].depth===depth){
      if(opts.expandCase&&cur.txt)newline(caseStack[caseStack.length-1].ind);
      append(t);caseStack.pop();i++;continue;
    }
    /* boolean breaks */
    if(isKw(t,"AND")&&betweenPending===depth){
      betweenPending=-1;
      if(depth===0&&opts.expandBetween&&(region==="where"||region==="from"))brk(1);
      append(t);i++;continue;
    }
    if(depth===0&&(isKw(t,"AND")||isKw(t,"OR"))&&(region==="where"||region==="from")){
      if(opts.expandBool||(maxW&&curLen()>maxW)){brk(1);append(t);i++;continue;}
    }
    if(isKw(t,"BETWEEN")){betweenPending=depth;append(t);i++;continue;}
    /* parentheses */
    if(t.t==="sym"&&t.v==="("){
      if(isCreateTable&&!createParenUsed&&depth===0&&opts.expandCommas&&!(toks[i+1]&&(isKw(toks[i+1],"SELECT")||isKw(toks[i+1],"WITH")))){
        createParenUsed=true;
        var dC=1,jC=i+1,innerC=[];
        while(jC<toks.length&&dC>0){var tC=toks[jC];if(tC.t==="sym"&&tC.v==="(")dC++;if(tC.t==="sym"&&tC.v===")"){dC--;if(dC===0)break;}innerC.push(tC);jC++;}
        append(t);newline(1);
        var partsC=[],cpC=[],ddC=0;
        innerC.forEach(function(x){if(x.t==="sym"&&x.v==="(")ddC++;if(x.t==="sym"&&x.v===")")ddC--;if(x.t==="sym"&&x.v===","&&ddC===0){partsC.push(cpC);cpC=[];}else cpC.push(x);});
        partsC.push(cpC);
        partsC.forEach(function(part,idx){
          var tmpC=sqlFormatStatement(part,opts,indentUnit,maxW,rng,dialect);
          var txtC=tmpC.map(function(L){return L.txt;}).join(" ");
          if(idx>0)newline(1);
          if(!opts.trailingCommas&&idx>0)cur.txt+=", ";
          cur.txt+=txtC;
          if(opts.trailingCommas&&idx<partsC.length-1)cur.txt+=",";
        });
        newline(0);cur.txt=")";prev={t:"sym",v:")"};
        i=jC+1;continue;
      }
      var nx=toks[i+1];
      var isSub=nx&&(isKw(nx,"SELECT")||isKw(nx,"WITH"));
      var prevUp=prev?(prev.v||"").toUpperCase():"";
      var isIn=prev&&(prev.t==="kw"&&prevUp==="IN");
      var isCreate=parenStack._createNext;
      if(isSub){
        /* collect the subquery tokens and format recursively */
        var d=1,j=i+1,inner=[];
        while(j<toks.length&&d>0){var tt=toks[j];if(tt.t==="sym"&&tt.v==="(")d++;if(tt.t==="sym"&&tt.v===")"){d--;if(d===0)break;}inner.push(tt);j++;}
        var parenInd=cur.ind;
        append(t);
        if(inner.length){
          var sub=sqlFormatStatement(inner,opts,indentUnit,maxW,rng,dialect);
          sub.forEach(function(L){newline(parenInd+1+L.ind);cur.txt=L.txt;});
          newline(parenInd);cur.txt=")";
        }else cur.txt+=")";
        prev={t:"sym",v:")"};
        i=j+1;continue;
      }
      if(isIn&&opts.expandIn){
        /* count items at depth 1 */
        var d2=1,j2=i+1,items=1,innerToks=[];
        while(j2<toks.length&&d2>0){var t2=toks[j2];if(t2.t==="sym"&&t2.v==="(")d2++;if(t2.t==="sym"&&t2.v===")"){d2--;if(d2===0)break;}if(t2.t==="sym"&&t2.v===","&&d2===1)items++;innerToks.push(t2);j2++;}
        if(items>3||curLen()> (maxW||100000)){
          var baseIndIn=cur.ind;
          append(t);newline(baseIndIn+1);
          var parts=[],cp=[],dd=0;
          innerToks.forEach(function(x){if(x.t==="sym"&&x.v==="(")dd++;if(x.t==="sym"&&x.v===")")dd--;if(x.t==="sym"&&x.v===","&&dd===0){parts.push(cp);cp=[];}else cp.push(x);});
          parts.push(cp);
          parts.forEach(function(part,idx){
            var tmp=sqlFormatStatement(part,opts,indentUnit,maxW,rng,dialect);
            var txt=tmp.map(function(L){return L.txt;}).join(" ");
            if(idx>0)newline(baseIndIn+1);
            if(!opts.trailingCommas&&idx>0)cur.txt+=", ";
            cur.txt+=txt;
            if(opts.trailingCommas&&idx<parts.length-1)cur.txt+=",";
          });
          newline(baseIndIn);cur.txt=")";prev={t:"sym",v:")"};
          i=j2+1;continue;
        }
      }
      append(t);depth++;parenStack.push({});i++;continue;
    }
    if(t.t==="sym"&&t.v===")"){depth--;parenStack.pop();append(t);i++;continue;}
    /* commas */
    if(t.t==="sym"&&t.v===","){
      var inSelectList=depth===0&&region==="select";
      var inCte=depth===0&&prev&&prev.t==="sym"&&prev.v===")";
      if((inSelectList&&opts.expandCommas)||(inSelectList&&maxW&&curLen()>maxW)){
        if(opts.trailingCommas){
          append(t);
          var jx=i+1;
          while(toks[jx]&&toks[jx].t==="com"&&toks[jx].line===t.line){cur.txt+=" "+toks[jx].v;prev=toks[jx];jx++;}
          newline(1);i=jx;continue;
        }
        else{newline(1);cur.txt+=",";prev=t;}
        i++;continue;
      }
      append(t);
      if(!opts.spaceAfterComma&&cur.txt)cur.txt=cur.txt; /* space handled by spaceBefore of next token; suppress below */
      i++;continue;
    }
    /* default */
    append(t);
    if(prev&&prev.t==="sym"&&prev.v===","&&!opts.spaceAfterComma){
      /* remove the space spaceBefore added after a comma */
      /* handled at append-time instead — see spaceBefore wrapper below */
    }
    i++;
  }
  lines.push(cur);
  return lines.filter(function(L){return L.txt!==""||true;});
}
function sqlApplyCommaSpacing(text,opts){
  if(opts.spaceAfterComma)return text;
  return text.replace(/('(?:[^']|'')*'|"(?:[^"]|"")*"|`[^`]*`|--[^\n]*|\/\*[\s\S]*?\*\/)|, (?=[^\n])/g,function(m,keep){return keep||",";});
}
function sqlMinify(sql,opts){
  opts=opts||{};
  var dialect=opts.dialect||"standard";
  var tz=sqlTokenize(sql,dialect);
  var toks=tz.toks.filter(function(t){return opts.preserveComments?t.t==="com"?true:false:t.t!=="com";});
  if(opts.standardize)toks=sqlStandardize(toks);
  if(opts.kwSubs)toks=sqlSubstitute(toks,opts.kwSubs);
  var rng=opts._rng||Math.random;
  function needsSpace(a,b){
    if(!a)return false;
    var la=a[a.length-1],fb=b[0];
    if(/[A-Za-z0-9_$]/.test(la)&&/[A-Za-z0-9_$]/.test(fb))return true;
    if(la==="-"&&fb==="-")return true;
    if(la==="+"&&fb==="+")return true;
    if(la==="/"&&fb==="*")return true;
    if(la==="*"&&fb==="/")return true;
    if(a==="("||b===")"||b===","||b==="."||a===".")return false;
    return false;
  }
  var out="",prevTxt="";
  toks.forEach(function(t){
    var v=t.t==="kw"?(t.sub?t.v:sqlKwCase(t.v,opts,rng)):t.v;
    if(needsSpace(prevTxt,v))out+=" ";
    out+=v;prevTxt=v;
  });
  return out.trim();
}
var SQL_PALETTES=[
  {kw:"#7c3aed",str:"#15803d",num:"#c2410c",com:"#94a3b8",fn:"#0369a1",pun:"#334155"},
  {kw:"#b91c1c",str:"#166534",num:"#a16207",com:"#94a3b8",fn:"#0f766e",pun:"#334155"},
  {kw:"#1d4ed8",str:"#15803d",num:"#be185d",com:"#94a3b8",fn:"#7c2d12",pun:"#334155"},
  {kw:"#0f766e",str:"#b45309",num:"#6d28d9",com:"#94a3b8",fn:"#be123c",pun:"#334155"}
];
var SQL_FUNCS={COUNT:1,SUM:1,AVG:1,MIN:1,MAX:1,COALESCE:1,NULLIF:1,CAST:1,LENGTH:1,SUBSTRING:1,TRIM:1,UPPER:1,LOWER:1,DATEADD:1,DATEDIFF:1,ROW_NUMBER:1,RANK:1,DENSE_RANK:1,LAG:1,LEAD:1,NTILE:1,ABS:1,ROUND:1,CONCAT:1,LEFT:1,RIGHT:1,REPLACE:1,SPLIT_PART:1,TO_CHAR:1,EXTRACT:1,DATE_TRUNC:1};
function sqlColorize(formatted,dialect,palette){
  var tz=sqlTokenize(formatted,dialect);
  var escH=function(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");};
  /* rebuild with original whitespace: walk the source alongside tokens */
  var out="",pos=0,src=formatted;
  /* simpler: tokenise loses whitespace, so re-derive by scanning */
  var toks=tz.toks,idx=0;
  while(idx<toks.length){
    var t=toks[idx];
    var found=src.indexOf(t.v,pos);
    if(found<0){out+=escH(t.v);idx++;continue;}
    out+=escH(src.slice(pos,found));
    var style=null;
    if(t.t==="kw")style="color:"+palette.kw+";font-weight:600";
    else if(t.t==="str")style="color:"+palette.str;
    else if(t.t==="num")style="color:"+palette.num;
    else if(t.t==="com")style="color:"+palette.com+";font-style:italic";
    else if(t.t==="word"&&SQL_FUNCS[t.v.toUpperCase()])style="color:"+palette.fn;
    else if(t.t==="sym")style="color:"+palette.pun;
    out+=style?'<span style="'+style+'">'+escH(t.v)+"</span>":escH(t.v);
    pos=found+t.v.length;idx++;
  }
  out+=escH(src.slice(pos));
  return '<pre style="font-family:ui-monospace,Menlo,Consolas,monospace;font-size:13px;line-height:1.55;white-space:pre-wrap">'+out+"</pre>";
}
function sqlValidate(sql,dialect){
  var out=[];
  var tz=sqlTokenize(sql,dialect||"standard");
  if(tz.err)out.push("✗ Line "+tz.err.line+", col "+tz.err.col+": "+tz.err.msg+".");
  var depth=0,stack=[];
  var toks=tz.toks;
  for(var i=0;i<toks.length;i++){
    var t=toks[i];
    if(t.t==="sym"&&t.v==="("){depth++;stack.push(t);}
    if(t.t==="sym"&&t.v===")"){
      depth--;
      if(depth<0){out.push("✗ Line "+t.line+", col "+t.col+": closing parenthesis with no matching opening one.");depth=0;}
      else stack.pop();
      var pv=toks[i-1];
      if(pv&&pv.t==="sym"&&pv.v===",")out.push("✗ Line "+pv.line+", col "+pv.col+": trailing comma before ')' — most engines reject this.");
    }
    if(t.t==="sym"&&t.v===","){
      var nx=toks[i+1];
      if(nx&&nx.t==="kw"&&(nx.v.toUpperCase()==="FROM"||nx.v.toUpperCase()==="WHERE"||nx.v.toUpperCase()==="GROUP"))out.push("✗ Line "+t.line+", col "+t.col+": trailing comma before "+nx.v.toUpperCase()+" — remove it.");
      if(nx&&nx.t==="sym"&&nx.v===",")out.push("✗ Line "+t.line+", col "+t.col+": two commas in a row.");
    }
  }
  if(stack.length){var f=stack[0];out.push("✗ Line "+f.line+", col "+f.col+": opening parenthesis here is never closed ("+stack.length+" unclosed).");}
  /* keyword checks look at code only: strings, comments and quoted identifiers are skipped, and the UPDATE of ON CONFLICT DO UPDATE / ON DUPLICATE KEY UPDATE / FOR UPDATE is not a statement */
  var upper=toks.filter(function(t){return t.t==="kw"||t.t==="num"||t.t==="sym"||(t.t==="word"&&/^[A-Za-z_@:?$]/.test(t.v));}).map(function(t){return t.v;}).join(" ").toUpperCase()
    .replace(/\bDO UPDATE\b|\bKEY UPDATE\b|\bFOR (?:NO KEY )?UPDATE\b/g,"DO_SET");
  if(!toks.length)out.push("✗ Nothing to validate — the input is empty.");
  if(/\bSELECT\s+\*/.test(upper))out.push("⚠ SELECT * — name your columns; it breaks silently when the table changes.");
  if(/\b(UPDATE|DELETE)\b/.test(upper)&&!/\bWHERE\b/.test(upper))out.push("⚠ UPDATE / DELETE without WHERE — this touches every row in the table.");
  if(/\bDROP\s+(TABLE|DATABASE|SCHEMA)\b/.test(upper))out.push("⚠ DROP statement present — destructive; double-check the environment before running.");
  if(/\bSELECT\b/.test(upper)&&!/\bFROM\b/.test(upper))out.push("ℹ SELECT without FROM — a literal select, or a clause went missing?");
  var errs=out.filter(function(x){return x.indexOf("✗")===0;}).length;
  if(!errs&&toks.length)out.unshift("✓ No structural errors found ("+toks.length+" tokens checked).");
  out.push("","Structural validation only — it checks balance, quoting and common mistakes with positions. Full dialect parsing still happens in the real engine.");
  return out.join("\n");
}
function sqlFmtOpts(){
  function chk(id,d){var e=$(id);return e?!!e.checked:d;}
  function val(id,d){var e=$(id);return e?e.value:d;}
  var subs=[];
  var subTxt=val("sfKwSub","");
  if(subTxt)subTxt.split(",").forEach(function(pr){var kv=pr.split("=");if(kv.length===2&&kv[0].trim())subs.push([kv[0].trim(),kv[1].trim()]);});
  var maxW=parseInt(val("sfMaxWidth","120"),10)||0;
  if(chk("sfRandWidth",false))maxW=60+Math.floor(Math.random()*81);
  return {
    dialect:val("sfDialect","snowflake"),
    indentSize:Math.min(8,Math.max(1,parseInt(val("sfIndent","4"),10)||4)),
    useTabs:chk("sfTabs",false),
    maxWidth:maxW,
    statementBreaks:chk("sfStmtBreaks",true),
    clauseBreaks:chk("sfClauseBreaks",true),
    expandCommas:chk("sfExpandCommas",true),
    trailingCommas:chk("sfTrailingCommas",true),
    spaceAfterComma:chk("sfSpaceComma",true),
    expandBool:chk("sfExpandBool",true),
    expandCase:chk("sfExpandCase",true),
    expandBetween:chk("sfExpandBetween",false),
    expandIn:chk("sfExpandIn",false),
    breakJoinOn:chk("sfBreakJoinOn",true),
    upperKw:chk("sfUpperKw",true),
    standardize:chk("sfStandardize",false),
    preserveComments:chk("sfPreserveComments",true),
    randomKwCase:chk("sfRandKwCase",false),
    kwSubs:subs.length?subs:null,
    _obfuscate:chk("sfObfuscate",false),
    _coloring:chk("sfColoring",true),
    _randColors:chk("sfRandColors",false)
  };
}
function sqlRunFormatter(inp){
  if(!inp||!inp.trim())throw new Error("Paste some SQL first — or tap Load sample to see it work on a Snowflake query with a CTE, a window function and a CASE.");
  var o=sqlFmtOpts();
  var out=o._obfuscate?sqlMinify(inp,o):sqlApplyCommaSpacing(sqlFormat(inp,o),o);
  var prev=$("sqlHtmlPrev"),src=$("sqlHtmlSrc");
  if(o._coloring&&!o._obfuscate){
    var pal=SQL_PALETTES[o._randColors?Math.floor(Math.random()*SQL_PALETTES.length):0];
    var html=sqlColorize(out,o.dialect,pal);
    if(prev)prev.innerHTML=html;
    if(src)src.value=html;
  }else{
    if(prev)prev.innerHTML='<span style="color:var(--ink-2)">'+(o._obfuscate?"Minified output has no coloured view — untick Obfuscate / minify to see it.":"Coloring is off — tick Enable coloring to get the highlighted view and its HTML source.")+'</span>';
    if(src)src.value="";
  }
  return out;
}
function initSqlFmt(){
  function setChk(id,v){var e=$(id);if(e)e.checked=v;}
  var b=$("sfPresetBeautify"),m=$("sfPresetMinify"),v=$("sfPresetValidate");
  if(b)b.addEventListener("click",function(){
    setChk("sfObfuscate",false);setChk("sfClauseBreaks",true);setChk("sfExpandCommas",true);
    setChk("sfTrailingCommas",true);setChk("sfSpaceComma",true);setChk("sfExpandBool",true);
    setChk("sfExpandCase",true);setChk("sfBreakJoinOn",true);setChk("sfUpperKw",true);
    setChk("sfColoring",true);setChk("sfStmtBreaks",true);setChk("sfPreserveComments",true);
    $("runBtn").click();
  });
  if(m)m.addEventListener("click",function(){setChk("sfObfuscate",true);$("runBtn").click();});
  if(v)v.addEventListener("click",function(){
    var inp=$("toolInput").value;
    if(!inp.trim()){setMsg("Paste some SQL to validate first.",false);return;}
    $("toolOutput").value=sqlValidate(inp,($("sfDialect")&&$("sfDialect").value)||"snowflake");
    setMsg("Validation complete — see the output box.",true);
  });
  var col=$("sfColoring");
  if(col)col.addEventListener("change",function(){$("runBtn").click();});
}
/* qpdf compression candidate (pure; unit-tested). qpdf is Apache-2.0;
   the @jspawn/qpdf-wasm build already shipped for protect/unlock is
   reused — no Ghostscript/MuPDF (AGPL) anywhere. --optimize-images
   (lossy: recompresses images as JPEG where that shrinks them) is
   added ONLY for the lossy levels; lossless/target-structure runs
   never touch image data. This qpdf 11.0 build has no
   --jpeg-quality, so levels differ by the smallest image size they
   will optimise. Text, fonts and layout are preserved either way. */
function qpdfCompressArgs(level){
  var args=["--object-streams=generate","--compress-streams=y",
    "--recompress-flate","--compression-level=9",
    "--remove-unreferenced-resources=yes"];
  var min={screen:200,ebook:400,print:800}[level];
  if(min)args.push("--optimize-images",
    "--oi-min-width="+min,"--oi-min-height="+min,
    "--oi-min-area="+(min*min));
  args.push("/in.pdf","/out.pdf");
  return args;
}
if(typeof window!=="undefined")window.SP_QPDF_COMPRESS={args:qpdfCompressArgs};
var QPDF_BASE="https://cdn.jsdelivr.net/npm/@jspawn/qpdf-wasm@0.0.2/";
var qpdfScriptPromise=null;
function loadQpdf(){
  if(typeof window.Module==="function")return Promise.resolve(window.Module);
  if(qpdfScriptPromise)return qpdfScriptPromise;
  qpdfScriptPromise=new Promise(function(resolve,reject){
    var settled=false;
    var timer=setTimeout(function(){
      if(!settled){settled=true;qpdfScriptPromise=null;reject(new Error("The password engine timed out while loading — check your connection and try again. Nothing was changed."));}
    },15000);
    var s=document.createElement("script");
    s.src=QPDF_BASE+"qpdf.js";
    s.integrity="sha256-ASnpSTDzT5s7Nx2wBCf5roFQK8i+SHP5rRFPw1OuMG8=";
    s.crossOrigin="anonymous";
    s.onload=function(){
      if(settled)return;settled=true;clearTimeout(timer);
      if(typeof window.Module==="function")resolve(window.Module);
      else{qpdfScriptPromise=null;reject(new Error("The password engine loaded but did not initialise — reload the page and try again. Nothing was changed."));}
    };
    s.onerror=function(){
      if(settled)return;settled=true;clearTimeout(timer);
      qpdfScriptPromise=null;reject(new Error("The password engine could not be downloaded — check your connection and try again. Nothing was changed."));
    };
    document.head.appendChild(s);
  });
  return qpdfScriptPromise;
}
function qpdfRun(args,inputBytes,secrets){
  return loadQpdf().then(function(createModule){
    return new Promise(function(resolve,reject){
      var done=false;
      var timer=setTimeout(function(){if(!done){done=true;reject(new Error("The password engine timed out while starting — try again. Nothing was changed."));}},15000);
      Promise.resolve(createModule({
        locateFile:function(f){return QPDF_BASE+f;},
        noInitialRun:true,
        print:function(){},
        printErr:function(){},
        onAbort:function(what){if(!done){done=true;clearTimeout(timer);reject(new Error("The password engine stopped unexpectedly — try again. Nothing was changed."));}}
      })).then(function(mod){if(!done){done=true;clearTimeout(timer);resolve(mod);}},function(err){if(!done){done=true;clearTimeout(timer);reject(err);}});
    });
  }).then(function(mod){
    mod.FS.writeFile("/in.pdf",inputBytes instanceof Uint8Array?inputBytes:new Uint8Array(inputBytes));
    /* Capture console during the run: qpdf can echo its command line (which contains
       passwords) on error, so nothing it prints reaches the real console, and any
       collected text is scrubbed of the passwords before being shown. */
    var logged=[];
    var oldLog=console.log,oldErr=console.error,oldWarn=console.warn;
    console.log=function(){logged.push(Array.prototype.join.call(arguments," "));};
    console.error=console.log;console.warn=console.log;
    var code;
    try{code=mod.callMain(args);}finally{console.log=oldLog;console.error=oldErr;console.warn=oldWarn;}
    var out=null;
    if(code===0||code===3){try{out=mod.FS.readFile("/out.pdf");}catch(e){out=null;}}
    if((code!==0&&code!==3)||!out||!out.length){
      var detail=logged.join(" ").replace(/\s+/g," ").trim();
      (secrets||[]).forEach(function(sec){if(sec)detail=detail.split(sec).join("•••");});
      var err=new Error("The password engine could not process this file.");
      err.qpdfExit=code;err.qpdfDetail=detail;
      throw err;
    }
    return out instanceof Uint8Array?out.slice():new Uint8Array(out);
  });
}
function pdfWinAnsiSafe(s){
  return String(s==null?"":s).replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/[–—]/g,"-").replace(/…/g,"...")
    .replace(/€/g,"EUR ").replace(/₹/g,"Rs ").replace(/✓/g,"v").replace(/[^\x20-\x7E\xA0-\xFF]/g,"?");
}
async function pdfReadBytes(file){return new Uint8Array(await file.arrayBuffer());}
async function pdfLibCanCopyPages(bytes){
  try{
    if(typeof pdfBytesHasEncrypt==="function"&&pdfBytesHasEncrypt(bytes))return false;
    var doc=await PDFLib.PDFDocument.load(bytes.slice(),{updateFieldAppearances:false});
    var n=doc.getPageCount();
    if(!n)return true;
    var tmp=await PDFLib.PDFDocument.create(),idx=[];
    for(var i=0;i<n;i++)idx.push(i);
    await tmp.copyPages(doc,idx);
    return true;
  }catch(e){return false;}
}
async function pdfTryQpdfDecrypt(bytes){
  var tries=[""];
  for(var ti=0;ti<tries.length;ti++){
    try{
      var pw=tries[ti];
      var out=await qpdfRun(["--password="+pw,"/in.pdf","--decrypt","/out.pdf"],bytes.slice(),pw?[pw]:[]);
      return out instanceof Uint8Array?out:new Uint8Array(out);
    }catch(e){
      if(e&&e.qpdfExit!==undefined&&/password/i.test(e.qpdfDetail||"")){
        throw new Error("This PDF requires an open password. Run 'Unlock PDF' with the password first, then use this tool on the unlocked copy.");
      }
      if(e&&e.qpdfExit!==undefined)continue;
    }
  }
  return null;
}
async function pdfRebuildUnencrypted(bytes,password){
  if(typeof pdfjsLib==="undefined")throw new Error("PDF.js didn't load — check your connection and reload.");
  if(typeof ensurePdfJsWorker==="function")ensurePdfJsWorker();
  var pdf=await pdfjsLib.getDocument({data:bytes.slice(),password:password||undefined}).promise;
  try{
    var nd=await PDFLib.PDFDocument.create();
    for(var p=1;p<=pdf.numPages;p++){
      var page=await pdf.getPage(p);
      var vp1=page.getViewport({scale:1}),vp2=page.getViewport({scale:2});
      var cv=document.createElement("canvas");cv.width=Math.max(1,Math.round(vp2.width));cv.height=Math.max(1,Math.round(vp2.height));
      var ctx=cv.getContext("2d");ctx.fillStyle="#ffffff";ctx.fillRect(0,0,cv.width,cv.height);
      await page.render({canvasContext:ctx,viewport:vp2}).promise;
      var jpg=await new Promise(function(res){cv.toBlob(res,"image/jpeg",0.92);});
      var img=await nd.embedJpg(await jpg.arrayBuffer());
      var pg=nd.addPage([vp1.width,vp1.height]);
      pg.drawImage(img,{x:0,y:0,width:vp1.width,height:vp1.height});
    }
    return await nd.save();
  }finally{try{pdf.destroy();}catch(e){}}
}
async function pdfNormalizeBytes(bytes){
  if(await pdfLibCanCopyPages(bytes))return bytes.slice();
  var dec=await pdfTryQpdfDecrypt(bytes);
  if(dec&&await pdfLibCanCopyPages(dec))return dec;
  return await pdfRebuildUnencrypted(bytes,"");
}
async function loadPdfForEdit(file){
  var bytes=await pdfReadBytes(file);
  var norm;
  try{norm=await pdfNormalizeBytes(bytes);}
  catch(e){
    if(e&&(e.name==="PasswordException"||/password/i.test(e.message||"")))throw new Error("This PDF is password-protected. Run Unlock PDF with its password first, then use this tool on the unlocked copy.");
    throw new Error("Couldn't read this file as a PDF — it may be damaged. Try Repair PDF, or choose a different copy.");
  }
  try{return await PDFLib.PDFDocument.load(norm,{updateFieldAppearances:false});}
  catch(e){
    try{return await PDFLib.PDFDocument.load(norm,{ignoreEncryption:true,updateFieldAppearances:false});}
    catch(e2){throw new Error("This PDF could not be processed — it may be password-protected or damaged. Try Unlock PDF if you know the password, or Repair PDF for a damaged file.");}
  }
}
function runQpdfTool(mode,f,allFiles){
  function val(id){var e=$(id);return e?e.value:"";}
  var userPw=val("qpUser"),ownerPw=val("qpOwner"),curPw=val("qpCur");
  var state=(typeof sp4PwState==="function")?sp4PwState():{valid:true};
  if(!state.valid){fileMsg(state.hint+".",false);return;}
  /* Batch encrypt: several files, one shared password, ZIP out.
     Single-file options (owner password, AES choice) still apply. */
  if(mode==="protect"&&allFiles&&allFiles.length>1){
    fileBusy(true);
    fileMsg("Encrypting "+allFiles.length+" files with the shared password — the password engine downloads once (~1.3 MB), then everything happens on this device…",true);
    (async function(){
      try{
        if(typeof JSZip==="undefined")throw new Error("The ZIP library didn't load — needed to bundle the encrypted files. Reload the page.");
        var zip=new JSZip(),done=[],skipped=[],usedNames={};
        var ownerBatch=ownerPw||userPw;
        var bitsBatch=val("qpBits")==="128"?"128":"256";
        for(var bi=0;bi<allFiles.length;bi++){
          var bf=allFiles[bi];
          try{
            var bBytes=new Uint8Array(await bf.arrayBuffer());
            if(typeof pdfBytesHasEncrypt==="function"&&pdfBytesHasEncrypt(bBytes)){
              skipped.push(bf.name+" — already password-protected, left out");continue;}
            var bOut=await qpdfRun(["/in.pdf","--encrypt",userPw,ownerBatch,bitsBatch,"--","/out.pdf"],
              bBytes.slice(),[userPw,ownerBatch]);
            var bName=spOutName(bf,"protected");
            if(usedNames[bName]){var bn=2;while(usedNames[bName.replace(/\.pdf$/i," ("+bn+").pdf")])bn++;
              bName=bName.replace(/\.pdf$/i," ("+bn+").pdf");}
            usedNames[bName]=1;
            zip.file(bName,verifyPdfBytes(bOut));
            done.push(bName);
            fileMsg("Encrypted "+done.length+" of "+allFiles.length+"…",true);
          }catch(eB){skipped.push(bf.name+" — "+(eB.message||eB));}
        }
        if(!done.length)throw new Error("Nothing was encrypted. "+skipped.join(" · "));
        var zipBlob=await zip.generateAsync({type:"blob"});
        dlBlob(zipBlob,"protected-pdfs.zip");
        spResultShow({warn:!!skipped.length,
          title:"Batch encrypted — "+done.length+" file(s) in protected-pdfs.zip",
          lines:["AES-"+bitsBatch+" with the shared open password"+(ownerPw?" and your owner password":"")+" · "+fmtBytes(zipBlob.size)+".",
                 "Encrypted: "+done.map(esc).join(", ")+"."]
            .concat(skipped.length?["Skipped: "+skipped.map(esc).join(" · ")+"."]:[])
            .concat(["Write the password down somewhere safe — it cannot be recovered, for any of these files."]),
          carryBlob:zipBlob,carryName:"protected-pdfs.zip"});
        fileMsg("Done — protected-pdfs.zip is ready: tap the Download button below to save it.",true);
      }catch(eBatch){fileMsg(eBatch.message||String(eBatch),false);}
      finally{fileBusy(false);}
    })();
    return;
  }
  var suffix=mode==="protect"?"protected":mode==="changepw"?"new-password":"restricted";
  var outName=spOutName(f,suffix);
  fileBusy(true);
  fileMsg("Working locally — the password engine downloads once (~1.3 MB), then everything happens on this device…",true);
  f.arrayBuffer().then(async function(buf){
    var bytes=new Uint8Array(buf);
    var encrypted=typeof pdfBytesHasEncrypt==="function"&&pdfBytesHasEncrypt(bytes);
    if(mode==="protect"&&encrypted){
      spResultShow({warn:true,title:"This PDF is already password-protected",
        lines:[esc(f.name)+" already has encryption on it, so adding another password would not work. Change its password instead, or unlock it first and then protect the unlocked copy."],
        next:[["pdf-changepw","Change its password",f,f.name],["pdf-unlock","Unlock it first",f,f.name]],
        againLabel:"Choose another file",keep:true});
      fileMsg("This PDF is already password-protected — nothing was changed. See the card above.",true);
      return;
    }
    if(mode==="changepw"&&!encrypted){
      spResultShow({warn:true,title:"This PDF has no password to change",
        lines:[esc(f.name)+" opens without a password, so there is no current password to replace. Use Protect PDF to lock it with a new password."],
        next:[["pdf-protect","Protect it with a password",f,f.name]],
        againLabel:"Choose another file",keep:true});
      fileMsg("This PDF has no password — nothing was changed. Protect it instead (card above).",true);
      return;
    }
    if(mode==="restrict"&&encrypted){
      spResultShow({warn:true,title:"This PDF is already encrypted",
        lines:[esc(f.name)+" already has a password or permissions on it. Unlock it first, then set the permissions you want on the unlocked copy."],
        next:[["pdf-unlock","Unlock it first",f,f.name]],
        againLabel:"Choose another file",keep:true});
      fileMsg("This PDF is already encrypted — nothing was changed. See the card above.",true);
      return;
    }
    var args,secrets=[userPw,ownerPw,curPw];
    if(mode==="protect"){
      if(!ownerPw)ownerPw=userPw;
      args=["/in.pdf","--encrypt",userPw,ownerPw,val("qpBits")==="128"?"128":"256","--","/out.pdf"];
    }else if(mode==="changepw"){
      if(!ownerPw)ownerPw=userPw;
      args=["--password="+curPw,"/in.pdf","--encrypt",userPw,ownerPw,"256","--","/out.pdf"];
    }else{
      args=["/in.pdf","--encrypt","",ownerPw,"256","--print="+(val("qpPrint")||"none"),"--modify="+(val("qpModify")||"none"),"--extract="+(val("qpCopy")||"n"),"--annotate="+(val("qpAnnot")||"n"),"--","/out.pdf"];
    }
    var out=await qpdfRun(args,bytes.slice(),secrets);
    var blob=new Blob([verifyPdfBytes(out)],{type:"application/pdf"});
    dlBlob(blob,outName);
    var verifyPw=mode==="restrict"?ownerPw:userPw;
    var pages=await sp4VerifyProtected(out,verifyPw);
    var pageTxt=pages?spPageWord(pages)+" · ":"";
    if(mode==="protect"){
      spResultShow({title:"Protected — "+outName+" is ready",
        lines:[pageTxt+fmtBytes(f.size)+" → "+fmtBytes(blob.size)+" · AES-"+(val("qpBits")==="128"?"128":"256")+" encryption applied on this device. Anyone opening the copy must type the open password you set"+(val("qpOwner")?" (the owner password guards printing/copying permissions).":" (the same password also guards permissions)."),
          pages?"Checked here: the copy re-opened with your password and all "+spPageWord(pages)+" are inside.":"The copy is encrypted; please test it below before sharing.",
          "Test it: download the file and try opening it — it should ask for the password. Keep that password somewhere safe: if you forget it, the file cannot be opened and we cannot recover it. Your original "+esc(f.name)+" is unchanged."],
        carryBlob:blob,carryName:outName});
      fileMsg("Done — "+outName+" is ready: tap the Download button below, then test that it asks for your password.",true);
    }else if(mode==="changepw"){
      spResultShow({title:"Password changed — "+outName+" is ready",
        lines:[pageTxt+fmtBytes(f.size)+" → "+fmtBytes(blob.size)+" · AES-256 encryption with the new password; content, text and layout are preserved exactly.",
          pages?"Checked here: the copy re-opened with the new password and all "+spPageWord(pages)+" are inside. The old password no longer opens this copy.":"Please test the copy below before sharing.",
          "Test it: download the file and open it with the new password. Keep it somewhere safe — if you forget it, the file cannot be opened and we cannot recover it. Your original is unchanged."],
        carryBlob:blob,carryName:outName});
      fileMsg("Done — "+outName+" is ready: tap the Download button below, then test the new password.",true);
    }else{
      spResultShow({title:"Permissions set — "+outName+" is ready",
        lines:[pageTxt+fmtBytes(f.size)+" → "+fmtBytes(blob.size)+" · "+sp4PermLines(),
          "The copy opens without a password. Readers that honour permissions will enforce these flags; a determined user with other tools can ignore them — permissions are advisory, not a lock. The owner password guards changing these settings, so keep it somewhere safe.",
          "Test it: download the file, open it, and try the blocked actions in your reader."],
        carryBlob:blob,carryName:outName});
      fileMsg("Done — "+outName+" is ready: tap the Download button below to save it.",true);
    }
  }).catch(function(e){
    fileMsg(sp4QpdfMessage(e,mode),false);
  }).then(function(){fileBusy(false);});
}
function runFileCrypt(f){
  var pw=(($("fcPw")&&$("fcPw").value)||"");
  if(!pw){fileMsg("Enter a password first.",false);return;}
  var enc=new TextEncoder();
  function deriveKey(salt,usage){
    return crypto.subtle.importKey("raw",enc.encode(pw),"PBKDF2",false,["deriveKey"]).then(function(base){
      return crypto.subtle.deriveKey({name:"PBKDF2",salt:salt,iterations:210000,hash:"SHA-256"},base,{name:"AES-GCM",length:256},false,usage);
    });
  }
  if(activeTool.id==="file-encrypt"){
    fileBusy(true);
    fileMsg("Encrypting locally (PBKDF2 + AES-256-GCM)…",true);
    var salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
    deriveKey(salt,["encrypt"]).then(function(key){
      return f.arrayBuffer().then(function(buf){return crypto.subtle.encrypt({name:"AES-GCM",iv:iv},key,buf);});
    }).then(function(ct){
      var magic=enc.encode("HUBENC1");
      var out=new Uint8Array(magic.length+16+12+ct.byteLength);
      out.set(magic,0);out.set(salt,magic.length);out.set(iv,magic.length+16);out.set(new Uint8Array(ct),magic.length+28);
      dlBlob(new Blob([out],{type:"application/octet-stream"}),f.name+".enc");
      fileBusy(false);
      fileMsg("Done — "+f.name+".enc is ready — tap the Download button below to save it. It opens only with Decrypt File and the same password.",true);
    }).catch(function(e){fileBusy(false);fileMsg(e.message||String(e),false);});
  }else{
    fileBusy(true);
    fileMsg("Decrypting locally…",true);
    f.arrayBuffer().then(function(buf){
      var all=new Uint8Array(buf);
      var magic=new TextDecoder().decode(all.slice(0,7));
      if(magic!=="HUBENC1")throw new Error("This file was not produced by Encrypt File (missing HUBENC1 header).");
      var salt=all.slice(7,23),iv=all.slice(23,35),ct=all.slice(35);
      return deriveKey(salt,["decrypt"]).then(function(key){return crypto.subtle.decrypt({name:"AES-GCM",iv:iv},key,ct);});
    }).then(function(pt){
      var name=f.name.replace(/\.enc$/i,"")||"decrypted.bin";
      dlBlob(new Blob([pt]),name);
      fileBusy(false);
      fileMsg("Done — "+name+" is ready: tap the Download button below to save it.",true);
    }).catch(function(e){
      fileBusy(false);
      if(e&&/operation/i.test(e.name+" "+(e.message||"")))fileMsg("Decryption failed — wrong password, or the .enc file is damaged. Nothing was written.",false);
      else fileMsg(e.message||String(e),false);
    });
  }
}
function runExifViewer(f){
  fileBusy(true);
  fileMsg("Reading EXIF locally…",true);
  f.arrayBuffer().then(function(buf){
    var b=new Uint8Array(buf);
    function fail(msg,title){
      spImgResult({slot:"file",file:f,noDl:true,carryBlob:f,carryName:f.name,
        title:title||"No EXIF data found — "+f.name,
        lines:[esc(f.name)+" · "+fmtBytes(f.size)+". "+msg],
        previewHtml:""});
      fileBusy(false);fileMsg("Done — see the result above.",true);
    }
    if(b.length<4||b[0]!==0xFF||b[1]!==0xD8){fail("Not a JPEG file (no FF D8 header) — EXIF reading here covers JPEG photos.","Not a JPEG — "+f.name);return;}
    var dv=new DataView(buf);
    var exifOff=-1,exifLen=0;
    var off=2;
    while(off+4<=b.length){
      if(b[off]!==0xFF)break;
      var marker=b[off+1];
      if(marker===0xDA)break;
      var segLen=dv.getUint16(off+2,false);
      if(marker===0xE1&&off+4+6<=b.length&&String.fromCharCode(b[off+4],b[off+5],b[off+6],b[off+7],b[off+8],b[off+9])==="Exif\0\0"){exifOff=off+4;exifLen=segLen-2;break;}
      off+=2+segLen;
    }
    if(exifOff<0){fail("No EXIF block in this JPEG. That is normal for screenshots, chat-app exports and images an editor has re-saved — the metadata was never written or was stripped.");return;}
    var tiff=exifOff+6;
    var little=String.fromCharCode(b[tiff],b[tiff+1])==="II";
    function u16(o){return dv.getUint16(tiff+o,little);}
    function u32(o){return dv.getUint32(tiff+o,little);}
    if(u16(2)!==42){fail("EXIF block found but its TIFF header is not recognised.");return;}
    function typeSize(t){return {1:1,2:1,3:2,4:4,5:8,7:1,9:4,10:8}[t]||1;}
    function readValue(entryOff,count,type){
      var size=typeSize(type)*count;
      var valOff=size<=4?entryOff+8:tiff+u32(entryOff+8);
      if(type===2){var s="";for(var i=0;i<count;i++){var c=b[valOff+i];if(c===0)break;s+=String.fromCharCode(c);}return s;}
      if(type===3)return u16(valOff-(tiff)+0)+0===0?dv.getUint16(valOff,little):dv.getUint16(valOff,little);
      if(type===4)return dv.getUint32(valOff,little);
      if(type===5||type===10){var num=dv.getUint32(valOff,little),den=dv.getUint32(valOff+4,little);return den?num/den:0;}
      return null;
    }
    function parseIFD(ifdOff,wanted){
      var out={};
      if(!ifdOff||tiff+ifdOff+2>buf.byteLength)return out;
      var count=dv.getUint16(tiff+ifdOff,little);
      for(var i=0;i<count;i++){
        var e=tiff+ifdOff+2+i*12;
        if(e+12>buf.byteLength)break;
        var tag=dv.getUint16(e,little),type=dv.getUint16(e+2,little),cnt=dv.getUint32(e+4,little);
        if(wanted[tag]!==undefined){
          if(type===3&&cnt===1)out[wanted[tag]]=dv.getUint16(e+8,little);
          else if(type===4&&cnt===1)out[wanted[tag]]=dv.getUint32(e+8,little);
          else if((type===5||type===10)&&cnt===1){var vo=dv.getUint32(e+8,little);var n1=dv.getUint32(tiff+vo,little),d1=dv.getUint32(tiff+vo+4,little);out[wanted[tag]]=d1?n1/d1:0;}
          else if(type===5||type===10){var arr=[];var base=dv.getUint32(e+8,little);for(var j=0;j<cnt;j++){var n2=dv.getUint32(tiff+base+j*8,little),d2=dv.getUint32(tiff+base+j*8+4,little);arr.push(d2?n2/d2:0);}out[wanted[tag]]=arr;}
          else out[wanted[tag]]=readValue(e-tiff,cnt,type);
        }
        if(tag===0x8769)out.__exifIFD=dv.getUint32(e+8,little);
        if(tag===0x8825)out.__gpsIFD=dv.getUint32(e+8,little);
      }
      return out;
    }
    var main=parseIFD(u32(4),{0x010F:"Make",0x0110:"Model",0x0131:"Software",0x0132:"DateTime",0x0100:"Image width",0x0101:"Image height",0x0112:"Orientation"});
    var lines=["File: "+f.name+" · "+fmtBytes(f.size)+" · EXIF block: "+exifLen+" bytes · Byte order: "+(little?"little-endian (II)":"big-endian (MM)")];
    ["Make","Model","Software","DateTime","Image width","Image height","Orientation"].forEach(function(k){if(main[k]!==undefined&&main[k]!=="")lines.push(k+": "+main[k]);});
    if(main.__exifIFD){var ex=parseIFD(main.__exifIFD,{0x9003:"Date taken (original)",0x9004:"Date digitised",0xA002:"Pixel width",0xA003:"Pixel height",0x829A:"Exposure (s)",0x829D:"F-number",0x8822:"Exposure program",0x8827:"ISO",0x920A:"Focal length (mm)"});["Date taken (original)","Date digitised","Pixel width","Pixel height","Exposure (s)","F-number","ISO","Focal length (mm)"].forEach(function(k){if(ex[k]!==undefined&&ex[k]!=="")lines.push(k+": "+ex[k]);});}
    if(main.__gpsIFD){var gps=parseIFD(main.__gpsIFD,{0x0001:"GPS latitude ref",0x0002:"GPS latitude",0x0003:"GPS longitude ref",0x0004:"GPS longitude"});if(Array.isArray(gps["GPS latitude"])&&Array.isArray(gps["GPS longitude"])){var lat=gps["GPS latitude"],lon=gps["GPS longitude"];var la=(lat[0]+lat[1]/60+lat[2]/3600)*(gps["GPS latitude ref"]==="S"?-1:1);var lo=(lon[0]+lon[1]/60+lon[2]/3600)*(gps["GPS longitude ref"]==="W"?-1:1);lines.push("GPS: "+la.toFixed(6)+", "+lo.toFixed(6)+"  (https://www.google.com/maps?q="+la.toFixed(6)+","+lo.toFixed(6)+")");}}
    spImgResult({slot:"file",file:f,noDl:true,carryBlob:f,carryName:f.name,
      title:"EXIF found — "+f.name,
      lines:[esc(f.name)+" · "+fmtBytes(f.size)+" · EXIF block "+exifLen+" bytes. Full details below."],
      previewHtml:'<pre class="mono" style="font-size:.88rem;white-space:pre-wrap">'+lines.join("\n").replace(/&/g,"&amp;").replace(/</g,"&lt;")+"</pre>"});
    fileBusy(false);
    fileMsg("Done — EXIF read on your device.",true);
  }).catch(function(e){fileBusy(false);fileMsg(e.message||String(e),false);});
}
function sha256Hex(buf){return crypto.subtle.digest("SHA-256",buf).then(function(h){return Array.from(new Uint8Array(h)).map(function(b){return b.toString(16).padStart(2,"0");}).join("");});}
function runFileType(f){
  fileMsg("Reading the file header locally…",true);
  f.slice(0,512).arrayBuffer().then(function(buf){
    var b=new Uint8Array(buf);
    function sig(bytes,off){off=off||0;for(var i=0;i<bytes.length;i++)if(b[off+i]!==bytes[i])return false;return true;}
    function str(off,len){var s="";for(var i=0;i<len&&off+i<b.length;i++)s+=String.fromCharCode(b[off+i]);return s;}
    var found="Unknown — no known signature matched";
    if(sig([0x25,0x50,0x44,0x46]))found="PDF document";
    else if(sig([0x89,0x50,0x4E,0x47,0x0D,0x0A,0x1A,0x0A]))found="PNG image";
    else if(sig([0xFF,0xD8,0xFF]))found="JPEG image";
    else if(str(0,6)==="GIF87a"||str(0,6)==="GIF89a")found="GIF image";
    else if(str(0,4)==="RIFF"&&str(8,4)==="WEBP")found="WebP image";
    else if(str(0,4)==="RIFF"&&str(8,4)==="WAVE")found="WAV audio";
    else if(sig([0x50,0x4B,0x03,0x04]))found="ZIP archive (DOCX / XLSX / PPTX / JAR / APK are also ZIP containers)";
    else if(sig([0x1F,0x8B]))found="gzip archive";
    else if(str(4,4)==="ftyp")found="MP4 / MOV media (ISO ftyp box)";
    else if(str(0,3)==="ID3"||sig([0xFF,0xFB]))found="MP3 audio";
    else if(str(0,4)==="%!PS")found="PostScript";
    else if(sig([0x7F,0x45,0x4C,0x46]))found="ELF executable (Linux / Unix)";
    else if(sig([0x4D,0x5A]))found="Windows executable / DLL (MZ)";
    else if(sig([0x25,0x21]))found="Script or text starting with a shebang/comment";
    else if(b.length&&Array.prototype.every.call(b,function(x){return x===9||x===10||x===13||(x>=32&&x<127);}))found="Plain text (printable ASCII)";
    var hex=Array.from(b.slice(0,16)).map(function(x){return x.toString(16).padStart(2,"0");}).join(" ");
    $("fileResult").innerHTML='<pre class="mono" style="white-space:pre-wrap;font-size:.88rem;background:var(--code-bg);border-radius:10px;padding:14px">'+esc(["File: "+f.name,"Size: "+f.size.toLocaleString()+" bytes","Browser-reported type: "+(f.type||"(none)"),"Detected from magic bytes: "+found,"First 16 bytes (hex): "+hex].join("\n"))+"</pre>";
    fileMsg("Done — identified from the file's own bytes, nothing uploaded.",true);
  }).catch(function(e){fileMsg(e.message||String(e),false);});
}
function runFileCompare(files){
  if(!files[1]){fileMsg("Choose TWO files to compare.",false);return;}
  fileMsg("Hashing both files locally…",true);
  Promise.all([files[0].arrayBuffer(),files[1].arrayBuffer()]).then(function(bufs){
    return Promise.all([sha256Hex(bufs[0]),sha256Hex(bufs[1])]).then(function(hs){
      var same=hs[0]===hs[1];
      $("fileResult").innerHTML='<pre class="mono" style="white-space:pre-wrap;font-size:.88rem;background:var(--code-bg);border-radius:10px;padding:14px">'+esc([files[0].name+" — "+files[0].size.toLocaleString()+" bytes","  SHA-256: "+hs[0],files[1].name+" — "+files[1].size.toLocaleString()+" bytes","  SHA-256: "+hs[1],"",same?"VERDICT: identical — byte-for-byte the same file.":"VERDICT: different files (even a one-byte change flips the hash)."].join("\n"))+"</pre>";
      fileMsg("Done — compared locally by content hash.",true);
    });
  }).catch(function(e){fileMsg(e.message||String(e),false);});
}
function runDupFinder(files){
  fileMsg("Hashing "+files.length+" files locally…",true);
  Promise.all(Array.prototype.map.call(files,function(f){return f.arrayBuffer().then(function(b){return sha256Hex(b).then(function(h){return {name:f.name,size:f.size,hash:h};});});})).then(function(res){
    var groups={};res.forEach(function(r){(groups[r.hash]=groups[r.hash]||[]).push(r);});
    var dupKeys=Object.keys(groups).filter(function(k){return groups[k].length>1;});
    var wasted=0;dupKeys.forEach(function(k){wasted+=groups[k][0].size*(groups[k].length-1);});
    var lines=[res.length+" files hashed · "+Object.keys(groups).length+" unique contents · "+dupKeys.length+" duplicate group(s) · "+(wasted/1024).toFixed(1)+" KB recoverable"];
    dupKeys.forEach(function(k,i){lines.push("","Group "+(i+1)+" ("+groups[k].length+" copies, "+groups[k][0].size.toLocaleString()+" bytes each):");groups[k].forEach(function(r){lines.push("  "+r.name);});});
    if(!dupKeys.length)lines.push("","No duplicates — every file has unique content.");
    $("fileResult").innerHTML='<pre class="mono" style="white-space:pre-wrap;font-size:.88rem;background:var(--code-bg);border-radius:10px;padding:14px">'+esc(lines.join("\n"))+"</pre>";
    fileMsg("Done — duplicates found by content, not by name.",true);
  }).catch(function(e){fileMsg(e.message||String(e),false);});
}
function runHexView(f){
  fileMsg("Reading locally…",true);
  f.slice(0,4096).arrayBuffer().then(function(buf){
    var b=new Uint8Array(buf),lines=[];
    for(var off=0;off<b.length;off+=16){
      var chunk=b.slice(off,off+16);
      var hex=Array.from(chunk).map(function(x){return x.toString(16).padStart(2,"0");}).join(" ").padEnd(47," ");
      var asc=Array.from(chunk).map(function(x){return x>=32&&x<127?String.fromCharCode(x):"·";}).join("");
      lines.push(off.toString(16).padStart(8,"0")+"  "+hex+"  |"+asc+"|");
    }
    if(f.size>4096)lines.push("","…showing the first 4 KB of "+f.size.toLocaleString()+" bytes.");
    $("fileResult").innerHTML='<pre class="mono" style="white-space:pre;font-size:.8rem;background:var(--code-bg);border-radius:10px;padding:14px;overflow-x:auto">'+esc(lines.join("\n"))+"</pre>";
    fileMsg("Done — hex dump generated locally.",true);
  }).catch(function(e){fileMsg(e.message||String(e),false);});
}
function runZipExtract(f){
  if(typeof JSZip==="undefined"){fileMsg("The ZIP library didn't load — check your connection and reload the page.",false);return;}
  fileMsg("Reading ZIP locally…",true);
  JSZip.loadAsync(f).then(function(zip){
    var names=Object.keys(zip.files).filter(function(n){return !zip.files[n].dir;});
    var resZ=$("fileResult");
    resZ.innerHTML='<p class="mono" style="font-size:.9rem">'+names.length+' file(s) in '+esc(f.name)+":</p>";
    if(!names.length){fileMsg("Done — the ZIP contains no files.",true);return;}
    names.forEach(function(n){
      var link=document.createElement("a");link.className="act2";link.textContent="Download "+n;link.style.display="inline-block";link.style.margin="4px 0";link.style.textDecoration="none";
      link.addEventListener("click",function(){zip.files[n].async("blob").then(function(b){dlBlob(b,n.split("/").pop()||"file");});});
      resZ.appendChild(link);resZ.appendChild(document.createElement("br"));
    });
    fileMsg("Done — click a file to download it. Nothing was uploaded.",true);
  }).catch(function(e){fileMsg("That file could not be read as a ZIP ("+(e.message||e)+").",false);});
}
function runZip(files){
  if(typeof JSZip==="undefined"){fileMsg("The ZIP library didn't load — check your connection and reload the page.",false);return;}
  fileMsg(tStr("dzWorking"),true);
  var zip=new JSZip(),seen={};
  var jobs=Array.prototype.map.call(files,function(f){
    var name=f.name; if(seen[name])name="copy-"+name; seen[f.name]=1;
    return f.arrayBuffer().then(function(b){zip.file(name,b);});
  });
  Promise.all(jobs).then(function(){return zip.generateAsync({type:"blob",compression:"DEFLATE"});})
    .then(function(blob){dlBlob(blob,"files.zip");fileMsg("Done — "+files.length+" file(s) zipped locally — tap the Download button below to save the ZIP.",true);})
    .catch(function(e){fileMsg(e.message||String(e),false);});
}
function runFileSplit(f){
  if(typeof JSZip==="undefined"){fileMsg("The ZIP library didn't load — check your connection and reload the page.",false);return;}
  var mb=parseFloat(($("fsSize")&&$("fsSize").value)||"10");
  if(!(mb>0)){fileMsg("Enter a part size in MB first.",false);return;}
  var partSize=Math.max(1,Math.floor(mb*1024*1024)),parts=Math.max(1,Math.ceil(f.size/partSize));
  fileMsg("Splitting "+f.name+" into "+parts+" part(s)…",true);
  f.arrayBuffer().then(function(buf){return crypto.subtle.digest("SHA-256",buf);}).then(function(hashBuf){
    var hex=Array.from(new Uint8Array(hashBuf)).map(function(b){return b.toString(16).padStart(2,"0");}).join("");
    var zip=new JSZip();
    for(var i=0;i<parts;i++)zip.file(f.name+".part"+String(i+1).padStart(3,"0"),f.slice(i*partSize,Math.min(f.size,(i+1)*partSize)));
    zip.file("manifest.txt","File: "+f.name+"\nBytes: "+f.size+"\nParts: "+parts+"\nPart size (max): "+partSize+" bytes\nSHA-256: "+hex+"\nJoin with the File Joiner tool (select every .part file). Parts are stored uncompressed inside this ZIP — extract them first, then join.");
    return zip.generateAsync({type:"blob",compression:"STORE"});
  }).then(function(blob){
    dlBlob(blob,f.name+"-parts.zip");
    $("fileResult").innerHTML='<p class="mono" style="font-size:.9rem">'+esc(f.name)+' → '+parts+' part(s) of up to '+mb+' MB, packed in '+esc(f.name)+'-parts.zip with a manifest (size + SHA-256). Extract the ZIP, then join the .part files with File Joiner.</p>';
    fileMsg("Done — parts ZIP is ready — tap the Download button below to save it.",true);
  }).catch(function(e){fileMsg(e.message||String(e),false);});
}
function runFileJoin(files){
  var arr=Array.prototype.slice.call(files).sort(function(a,b){return a.name.localeCompare(b.name,undefined,{numeric:true});});
  if(!arr.length){fileMsg(tStr("chooseFirst"),false);return;}
  var outName=(($("fjName")&&$("fjName").value)||"").trim()||arr[0].name.replace(/\.part\d+$/i,"")||"joined-file";
  var total=arr.reduce(function(a,f){return a+f.size;},0);
  var blob=new Blob(arr,{type:arr[0].type||"application/octet-stream"});
  dlBlob(blob,outName);
  $("fileResult").innerHTML='<p class="mono" style="font-size:.9rem">Joined '+arr.length+' part(s) in name order ('+arr.map(function(f){return esc(f.name);}).join(", ")+') into '+esc(outName)+' — '+total.toLocaleString()+' bytes. If a part is missing or out of order, the joined file will not match the SHA-256 in the splitter manifest — that check is how you know.</p>';
  fileMsg("Done — joined file is ready — tap the Download button below to save it.",true);
}
function runOcr(f){
  if(activeTool&&activeTool.ocrMode==="search"){runOcrSearchPdf(f);return;}
  if(typeof Tesseract==="undefined"){fileMsg("OCR couldn't run — the engine downloads on first use and didn't load. Check your connection, then press the button again; your file is still chosen and nothing was uploaded.",false);return;}
  fileMsg("OCR running — language data downloads once, then recognition is on-device. Allow 10–60 seconds…",true);
  function showResult(txt,conf){
    $("fileResult").innerHTML='<label class="f">Recognised text'+(conf!==null?" ("+Math.round(conf)+"% mean confidence)":"")+'</label><textarea class="out" readonly style="min-height:260px">'+esc(txt)+'</textarea>';
    fileMsg("Done — OCR ran in your browser (Tesseract.js). Check names, numbers and totals by eye: OCR is weakest exactly there.",true);
  }
  if(f.type==="application/pdf"){
    if(typeof pdfjsLib==="undefined"){fileMsg("PDF.js didn't load — check your connection and reload.",false);return;}
    if(!pdfjsLib.GlobalWorkerOptions.workerSrc)pdfjsLib.GlobalWorkerOptions.workerSrc="/assets/vendor/pdf.worker.min.js"+(window.__SPV?"?v="+window.__SPV:"");
    f.arrayBuffer().then(function(data){return pdfjsLib.getDocument({data:data.slice(0)}).promise;}).then(async function(pdf){
      try{
        var n=Math.min(20,pdf.numPages),all=[],confSum=0;
        for(var p=1;p<=n;p++){
          fileMsg("OCR: rendering page "+p+" of "+n+"…",true);
          var page=await pdf.getPage(p);var vp=page.getViewport({scale:2});var cv=document.createElement("canvas");cv.width=vp.width;cv.height=vp.height;
          var octx=cv.getContext("2d");octx.fillStyle="#ffffff";octx.fillRect(0,0,cv.width,cv.height);
          await page.render({canvasContext:octx,viewport:vp}).promise;
          fileMsg("OCR: recognising page "+p+" of "+n+"…",true);
          var res=await Tesseract.recognize(cv,"eng");
          all.push("----- Page "+p+" -----\n"+((res&&res.data&&res.data.text)||""));
          confSum+=(res&&res.data&&res.data.confidence)||0;
        }
        showResult(all.join("\n\n"),n?confSum/n:null);
      }finally{try{pdf.destroy();}catch(e){}}
    }).catch(function(e){fileMsg("OCR failed: "+(e.message||e),false);});
    return;
  }
  var url=URL.createObjectURL(f);
  Tesseract.recognize(url,"eng").then(function(res){
    showResult((res&&res.data&&res.data.text)||"",(res&&res.data&&typeof res.data.confidence==="number")?res.data.confidence:null);
    URL.revokeObjectURL(url);
  }).catch(function(e){fileMsg("OCR failed: "+(e.message||e),false);});
}
function rasterImageFileToPng(file){
  return new Promise(function(resolve,reject){
    var url=URL.createObjectURL(file),im=new Image();
    im.onload=function(){
      var c=document.createElement("canvas");
      c.width=im.naturalWidth||im.width;c.height=im.naturalHeight||im.height;
      var x=c.getContext("2d");x.fillStyle="#ffffff";x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0);
      c.toBlob(function(b){
        URL.revokeObjectURL(url);
        if(!b){reject(new Error("Could not decode "+(file.name||"that image")));return;}
        b.arrayBuffer().then(resolve,reject);
      },"image/png");
    };
    im.onerror=function(){URL.revokeObjectURL(url);reject(new Error((file.name||"That file")+" is not a readable image."));};
    im.src=url;
  });
}
function jsonRecordsToSql(raw, opts){
  opts=opts||{};
  var data=raw;
  if(typeof raw==="string"){
    var txt=raw.replace(/^\uFEFF/,"").trim();
    if(!txt)throw new Error("Paste a JSON object or an array of objects first.");
    data=JSON.parse(txt);
    if(typeof data==="string")data=JSON.parse(data);
  }
  if(data&&typeof data==="object"&&!Array.isArray(data)){
    if(Array.isArray(data.data))data=data.data;
    else if(Array.isArray(data.records))data=data.records;
    else if(Array.isArray(data.rows))data=data.rows;
    else data=[data];
  }
  if(!Array.isArray(data)||!data.length)throw new Error("Expected a JSON object or a non-empty array of objects.");
  var dialect=opts.dialect||"postgres";
  var types={
    postgres:{int:"BIGINT",float:"DOUBLE PRECISION",bool:"BOOLEAN",text:"TEXT",date:"DATE",datetime:"TIMESTAMP",array:"TEXT[]"},
    mysql:{int:"BIGINT",float:"DOUBLE",bool:"TINYINT(1)",text:"TEXT",date:"DATE",datetime:"DATETIME"},
    sqlite:{int:"INTEGER",float:"REAL",bool:"INTEGER",text:"TEXT",date:"TEXT",datetime:"TEXT"},
    sqlserver:{int:"BIGINT",float:"FLOAT",bool:"BIT",text:"NVARCHAR(MAX)",date:"DATE",datetime:"DATETIME2"},
    snowflake:{int:"NUMBER(38,0)",float:"FLOAT",bool:"BOOLEAN",text:"VARCHAR",date:"DATE",datetime:"TIMESTAMP_NTZ",array:"ARRAY"}
  }[dialect];
  if(!types)throw new Error("Unknown SQL dialect.");
  function flatInto(obj,prefix,out){
    Object.keys(obj).forEach(function(k){
      var key=prefix?prefix+"_"+k:k, v=obj[k];
      if(Array.isArray(v)){
        var prim=v.every(function(x){return x==null||typeof x==="string"||typeof x==="number"||typeof x==="boolean";});
        if(prim&&(opts.dialect==="snowflake"||opts.dialect==="postgres"))out[key]=v.slice();
        else out[key]=prim?v.map(function(x){return x==null?"":String(x);}).join(", "):JSON.stringify(v);
      }else if(opts.flatten!==false&&v&&typeof v==="object"){
        flatInto(v,key,out);
      }else if(v&&typeof v==="object"){
        out[key]=JSON.stringify(v);
      }else out[key]=v;
    });
    return out;
  }
  var records=data.map(function(row,i){
    if(!row||typeof row!=="object"||Array.isArray(row))throw new Error("Record "+(i+1)+" is not a JSON object.");
    return flatInto(row,"",{});
  });
  var used={},order=[],keyMap={};
  records.forEach(function(rec){
    Object.keys(rec).forEach(function(rawKey){
      if(keyMap[rawKey])return;
      var base=String(rawKey).replace(/[^A-Za-z0-9_]/g,"_").replace(/_+/g,"_").replace(/^_+|_+$/g,"");
      if(!base)base="col";
      if(/^[0-9]/.test(base))base="c_"+base;
      var name=base,n=2;
      while(used[name]){name=base+"_"+n;n++;}
      used[name]=1;keyMap[rawKey]=name;order.push(rawKey);
    });
  });
  if(!order.length)throw new Error("Those objects have no fields to turn into columns.");
  function kindOf(v){
    if(v==null)return null;
    if(Array.isArray(v))return "array";
    if(typeof v==="boolean")return "bool";
    if(typeof v==="number")return isFinite(v)?(Math.floor(v)===v?"int":"float"):"text";
    if(typeof v==="string"){
      if(/^\d{4}-\d{2}-\d{2}$/.test(v))return "date";
      if(/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(v))return "datetime";
      return "text";
    }
    return "text";
  }
  function mergeKind(a,b){
    if(!a)return b; if(!b||a===b)return a;
    if((a==="int"&&b==="float")||(a==="float"&&b==="int"))return "float";
    if((a==="date"&&b==="datetime")||(a==="datetime"&&b==="date"))return "datetime";
    return "text";
  }
  var kinds={};
  order.forEach(function(raw){
    var k=null;
    records.forEach(function(rec){ if(Object.prototype.hasOwnProperty.call(rec,raw))k=mergeKind(k,kindOf(rec[raw])); });
    kinds[raw]=k||"text";
  });
  function quoteIdent(name){
    if(dialect==="mysql")return "`"+name.replace(/`/g,"``")+"`";
    if(dialect==="sqlserver")return "["+name.replace(/]/g,"]]")+"]";
    return '"'+name.replace(/"/g,'""')+'"';
  }
  function lit(v){
    if(v==null)return "NULL";
    if(Array.isArray(v)){
      if(dialect==="snowflake")return "ARRAY_CONSTRUCT("+v.map(function(x){return lit(x);}).join(", ")+")";
      if(dialect==="postgres")return "ARRAY["+v.map(function(x){return lit(x);}).join(", ")+"]::TEXT[]";
      return lit(v.join(", "));
    }
    if(typeof v==="boolean"){
      if(dialect==="mysql"||dialect==="sqlite"||dialect==="sqlserver")return v?"1":"0";
      return v?"TRUE":"FALSE";
    }
    if(typeof v==="number")return isFinite(v)?String(v):"NULL";
    var s=String(v).replace(/'/g,"''");
    if(dialect==="mysql")s=s.replace(/\\/g,"\\\\");
    return "'"+s+"'";
  }
  var tableRaw=String(opts.table||"my_table").trim()||"my_table";
  var tableName=tableRaw.replace(/[^A-Za-z0-9_]/g,"_").replace(/_+/g,"_").replace(/^_+|_+$/g,"")||"my_table";
  if(/^[0-9]/.test(tableName))tableName="t_"+tableName;
  var qTable=quoteIdent(tableName);
  var qCols=order.map(function(raw){return quoteIdent(keyMap[raw]);});
  if(opts.create===false&&opts.insert===false)throw new Error("Turn on CREATE TABLE, INSERT, or both.");
  var lines=[];
  lines.push("-- "+dialect+" · "+records.length+" row(s) · nested objects flattened with _ · "+(dialect==="snowflake"||dialect==="postgres"?"primitive arrays kept as array columns":"primitive arrays joined as text")+" · object arrays stored as JSON text");
  if(typeof bigIntWarn==="function"&&typeof raw==="string"){var bw2=bigIntWarn(raw);if(bw2)lines.push("-- "+bw2);}
  if(opts.drop){
    lines.push(dialect==="sqlserver"?"IF OBJECT_ID(N'"+tableName+"', N'U') IS NOT NULL DROP TABLE "+qTable+";":"DROP TABLE IF EXISTS "+qTable+";");
  }
  if(opts.create!==false){
    var defs=order.map(function(raw){return "  "+quoteIdent(keyMap[raw])+" "+types[kinds[raw]];});
    var create="CREATE TABLE ";
    lines.push(create+qTable+" (\n"+defs.join(",\n")+"\n);");
  }
  if(opts.insert!==false){
    var batch=opts.multi===false?1:100;
    for(var i=0;i<records.length;i+=batch){
      var chunk=records.slice(i,i+batch);
      var values=chunk.map(function(rec){
        return "("+order.map(function(raw){return lit(Object.prototype.hasOwnProperty.call(rec,raw)?rec[raw]:null);}).join(", ")+")";
      });
      lines.push("INSERT INTO "+qTable+" ("+qCols.join(", ")+") VALUES\n"+values.join(",\n")+";");
    }
  }
  return lines.join("\n\n")+"\n";
}

/* ===== Image UX B5 — edit / effects / studios =====
   One shared renderer (spB5Render) drives BOTH the live preview
   (downscaled source, px parameters scaled) and the full-size engines
   in app-part-10/13/17, so the preview cannot drift from the download.
   Preview panel: debounced option changes, hold/toggle original. */
var SP_B5_PV={blur:1,grayscale:1,invert:1,pixelate:1,sharpen:1,fxstudio:1,borderframe:1,roundcorners:1,captionbar:1,meme:1,cbsim:1,sigextract:1,winframe:1,asciiart:1,palette:1};
var SP_B5={file:null,src:null,origW:0,origH:0,showOrig:false,timer:null,tool:null};
function spB5Val(id,def){var e=$(id);return e?e.value:def;}
function spB5HexRgb(hex){var n=parseInt(String(hex||"#000000").slice(1),16);return [n>>16&255,n>>8&255,n&255];}
function spB5Canvas(w,h){var c=document.createElement("canvas");c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c;}
/* Wrap text to maxW, breaking over-long words; returns lines. */
function spB5Wrap(ctx,text,maxW){
  var words=String(text).split(/\s+/).filter(Boolean),lines=[],cur="";
  function pushWord(wd){
    while(ctx.measureText(wd).width>maxW&&wd.length>1){
      var lo=1,hi=wd.length;
      while(lo<hi){var mid=Math.ceil((lo+hi)/2);if(ctx.measureText(wd.slice(0,mid)).width<=maxW)lo=mid;else hi=mid-1;}
      if(cur){lines.push(cur);cur="";}
      lines.push(wd.slice(0,lo));wd=wd.slice(lo);
    }
    var t=cur?cur+" "+wd:wd;
    if(ctx.measureText(t).width>maxW&&cur){lines.push(cur);cur=wd;}else cur=t;
  }
  words.forEach(pushWord);
  if(cur)lines.push(cur);
  return lines;
}
function spB5Render(mode,src,scale){
  scale=scale||1;
  var W=src.width,H=src.height,cv,ctx;
  function base(w,h){cv=spB5Canvas(w||W,h||H);ctx=cv.getContext("2d");return cv;}
  if(mode==="blur"||mode==="grayscale"||mode==="invert"){
    base();
    var f=mode==="blur"?("blur("+Math.max(0.4,(parseFloat(spB5Val("ibRadius","8"))||8)*scale)+"px)"):mode==="grayscale"?"grayscale(1)":"invert(1)";
    try{ctx.filter=f;}catch(e){}
    ctx.drawImage(src,0,0,W,H);
    return cv;
  }
  if(mode==="pixelate"){
    var block=Math.max(1,(parseInt(spB5Val("ipBlock","14"),10)||14)*scale);
    var small=spB5Canvas(W/block,H/block);
    small.getContext("2d").drawImage(src,0,0,small.width,small.height);
    base();ctx.imageSmoothingEnabled=false;ctx.drawImage(small,0,0,W,H);
    return cv;
  }
  if(mode==="sharpen"){
    base();ctx.drawImage(src,0,0);
    var amt=Math.max(0,Math.min(200,parseFloat(spB5Val("spSharpAmt","100"))||100))/100;
    if(amt===0)return cv;
    var id=ctx.getImageData(0,0,W,H),d=id.data,orig=new Uint8ClampedArray(d);
    var c0=1+4*amt;
    for(var y=1;y<H-1;y++)for(var x=1;x<W-1;x++){
      var i=(y*W+x)*4;
      for(var ch=0;ch<3;ch++){
        d[i+ch]=orig[i+ch]*c0-amt*(orig[i-W*4+ch]+orig[i+W*4+ch]+orig[i-4+ch]+orig[i+4+ch]);
      }
    }
    ctx.putImageData(id,0,0);
    return cv;
  }
  if(mode==="circlecrop"){
    var side=Math.min(W,H);base(side,side);
    ctx.beginPath();ctx.arc(side/2,side/2,side/2,0,7);ctx.clip();
    var off=window.__spCircOff||{fx:0.5,fy:0.5};
    ctx.drawImage(src,(W-side)*off.fx,(H-side)*off.fy,side,side,0,0,side,side);
    return cv;
  }
  if(mode==="roundcorners"){
    var radSel=spB5Val("irRadius","40");
    var rad=radSel==="50%"?Math.min(W,H)/2:Math.min((parseInt(radSel,10)||40)*scale,Math.min(W,H)/2);
    base();ctx.beginPath();
    if(ctx.roundRect)ctx.roundRect(0,0,W,H,rad);
    else{ctx.moveTo(rad,0);ctx.arcTo(W,0,W,H,rad);ctx.arcTo(W,H,0,H,rad);ctx.arcTo(0,H,0,0,rad);ctx.arcTo(0,0,W,0,rad);ctx.closePath();}
    ctx.clip();ctx.drawImage(src,0,0);
    return cv;
  }
  if(mode==="cbsim"){
    var matrices={
      protanopia:[0.567,0.433,0,0.558,0.442,0,0,0.242,0.758],
      deuteranopia:[0.625,0.375,0,0.7,0.3,0,0,0.3,0.7],
      tritanopia:[0.95,0.05,0,0,0.433,0.567,0,0.475,0.525],
      achromatopsia:[0.299,0.587,0.114,0.299,0.587,0.114,0.299,0.587,0.114],
      protanomaly:[0.817,0.183,0,0.333,0.667,0,0,0.125,0.875],
      deuteranomaly:[0.8,0.2,0,0.258,0.742,0,0,0.142,0.858]};
    var M=matrices[spB5Val("cbType","protanopia")]||matrices.protanopia;
    base();ctx.drawImage(src,0,0);
    var idB=ctx.getImageData(0,0,W,H),dB=idB.data;
    for(var iB=0;iB<dB.length;iB+=4){var rB=dB[iB],gB=dB[iB+1],bB=dB[iB+2];
      dB[iB]=rB*M[0]+gB*M[1]+bB*M[2];dB[iB+1]=rB*M[3]+gB*M[4]+bB*M[5];dB[iB+2]=rB*M[6]+gB*M[7]+bB*M[8];}
    ctx.putImageData(idB,0,0);
    return cv;
  }
  if(mode==="fxstudio"){
    var effect=spB5Val("fxEffect","noir");
    var amtF=Math.max(0,Math.min(100,parseFloat(spB5Val("fxAmt","80"))||80))/100;
    base();
    var filterMap={noir:"grayscale(1) contrast(1.15)",warm:"sepia(0.45) saturate(1.25) brightness(1.05)",
      matte:"contrast(0.82) brightness(1.12) saturate(0.75)",blur:"blur("+Math.max(0.5,6*scale)+"px)",hue:"hue-rotate(120deg)"};
    if(filterMap[effect]){
      try{ctx.filter=filterMap[effect];}catch(e){}
      ctx.drawImage(src,0,0);
      try{ctx.filter="none";}catch(e){}
      if(amtF<1){ctx.globalAlpha=1-amtF;ctx.drawImage(src,0,0);ctx.globalAlpha=1;}
      return cv;
    }
    ctx.drawImage(src,0,0);
    var idF=ctx.getImageData(0,0,W,H),d=idF.data,origF=new Uint8ClampedArray(d);
    var cA=spB5HexRgb(spB5Val("fxColor","#26190e")),cB=spB5HexRgb(spB5Val("fxColor2","#ffe9c9"));
    var i,x2,y2;
    function blend(){if(amtF<1){for(var bi=0;bi<d.length;bi++){if(bi%4===3)continue;d[bi]=origF[bi]+(d[bi]-origF[bi])*amtF;}}}
    if(effect==="sepia"){
      for(i=0;i<d.length;i+=4){var r=d[i],g=d[i+1],b=d[i+2];
        d[i]=Math.min(255,0.393*r+0.769*g+0.189*b);d[i+1]=Math.min(255,0.349*r+0.686*g+0.168*b);d[i+2]=Math.min(255,0.272*r+0.534*g+0.131*b);}
    }else if(effect==="duotone"){
      for(i=0;i<d.length;i+=4){var lum=(0.2126*d[i]+0.7152*d[i+1]+0.0722*d[i+2])/255;
        d[i]=cA[0]+(cB[0]-cA[0])*lum;d[i+1]=cA[1]+(cB[1]-cA[1])*lum;d[i+2]=cA[2]+(cB[2]-cA[2])*lum;}
    }else if(effect==="posterize"){
      var levels=Math.max(2,Math.round(2+(1-amtF)*6)),step=255/(levels-1);
      for(i=0;i<d.length;i+=4)for(var ch2=0;ch2<3;ch2++)d[i+ch2]=Math.round(Math.round(d[i+ch2]/step)*step);
      ctx.putImageData(idF,0,0);return cv;
    }else if(effect==="threshold"){
      var th=128+(amtF-0.8)*160;
      for(i=0;i<d.length;i+=4){var l2=0.2126*d[i]+0.7152*d[i+1]+0.0722*d[i+2];var v=l2>=th?255:0;d[i]=d[i+1]=d[i+2]=v;}
    }else if(effect==="solarize"){
      var th2=255-amtF*255;
      for(i=0;i<d.length;i+=4)for(var ch3=0;ch3<3;ch3++){if(d[i+ch3]>th2)d[i+ch3]=255-d[i+ch3];}
    }else if(effect==="gamma"){
      var gam=0.4+amtF*1.8,lut=[];for(var lv=0;lv<256;lv++)lut[lv]=Math.round(255*Math.pow(lv/255,1/gam));
      for(i=0;i<d.length;i+=4){d[i]=lut[d[i]];d[i+1]=lut[d[i+1]];d[i+2]=lut[d[i+2]];}
    }else if(effect==="tint"){
      for(i=0;i<d.length;i+=4)for(var chT=0;chT<3;chT++)
        d[i+chT]=Math.min(255,d[i+chT]*(0.35+0.65*cA[chT]/255)+cA[chT]*0.25);
    }else if(effect==="emboss"||effect==="edges"||effect==="sketch"){
      var gray=new Float32Array(W*H);
      for(i=0;i<W*H;i++)gray[i]=0.2126*origF[i*4]+0.7152*origF[i*4+1]+0.0722*origF[i*4+2];
      for(y2=1;y2<H-1;y2++)for(x2=1;x2<W-1;x2++){
        var idx=(y2*W+x2)*4;
        var gx=-gray[(y2-1)*W+x2-1]-2*gray[y2*W+x2-1]-gray[(y2+1)*W+x2-1]+gray[(y2-1)*W+x2+1]+2*gray[y2*W+x2+1]+gray[(y2+1)*W+x2+1];
        var gy=-gray[(y2-1)*W+x2-1]-2*gray[(y2-1)*W+x2]-gray[(y2-1)*W+x2+1]+gray[(y2+1)*W+x2-1]+2*gray[(y2+1)*W+x2]+gray[(y2+1)*W+x2+1];
        if(effect==="emboss"){var ev=Math.max(0,Math.min(255,128+gx*0.6+gy*0.6));d[idx]=d[idx+1]=d[idx+2]=ev;}
        else if(effect==="edges"){var mg=Math.min(255,Math.sqrt(gx*gx+gy*gy));d[idx]=d[idx+1]=d[idx+2]=mg;}
        else{var sk=Math.min(255,Math.sqrt(gx*gx+gy*gy));var sv=255-Math.min(255,sk*1.4);
          d[idx]=d[idx+1]=d[idx+2]=Math.max(0,Math.min(255,sv*0.4+gray[y2*W+x2]*0.6*(sv/255)+40));}
      }
    }else if(effect==="halftone"){
      var cell=Math.max(3,Math.round((4+(1-amtF)*10)*Math.max(scale,0.35)));
      var smallH=spB5Canvas(W/cell,H/cell);
      smallH.getContext("2d").drawImage(src,0,0,smallH.width,smallH.height);
      var sd=smallH.getContext("2d").getImageData(0,0,smallH.width,smallH.height).data;
      ctx.fillStyle="#ffffff";ctx.fillRect(0,0,W,H);ctx.fillStyle="#171310";
      for(var hy=0;hy<smallH.height;hy++)for(var hx2=0;hx2<smallH.width;hx2++){
        var si=(hy*smallH.width+hx2)*4;
        var dl=1-(0.2126*sd[si]+0.7152*sd[si+1]+0.0722*sd[si+2])/255;
        var rr=dl*cell*0.62;
        if(rr>0.3){ctx.beginPath();ctx.arc(hx2*cell+cell/2,hy*cell+cell/2,rr,0,7);ctx.fill();}
      }
      return cv;
    }else if(effect==="vignette"){
      ctx.putImageData(idF,0,0);
      var vg=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*0.32,W/2,H/2,Math.max(W,H)*0.72);
      vg.addColorStop(0,"rgba(0,0,0,0)");vg.addColorStop(1,"rgba(0,0,0,"+(0.25+amtF*0.55)+")");
      ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
      return cv;
    }else if(effect==="grain"){
      var amp=10+amtF*50;
      for(i=0;i<d.length;i+=4){var nz=(Math.random()-0.5)*2*amp;d[i]+=nz;d[i+1]+=nz;d[i+2]+=nz;}
    }
    blend();ctx.putImageData(idF,0,0);
    return cv;
  }
  if(mode==="borderframe"){
    var padPct=Math.max(0,Math.min(30,parseFloat(spB5Val("bfPad","6"))||0));
    var bw=Math.max(0,(parseFloat(spB5Val("bfBorder","6"))||0)*scale);
    var pad=Math.round(W*padPct/100),off=pad+bw;
    base(W+off*2,H+off*2);
    ctx.fillStyle=spB5Val("bfBg","#ffffff");ctx.fillRect(0,0,cv.width,cv.height);
    var sh=$("bfShadow");
    if(sh&&sh.checked){ctx.save();ctx.shadowColor="rgba(23,19,16,0.35)";
      ctx.shadowBlur=Math.max(4,pad*0.5);ctx.shadowOffsetY=Math.max(2,pad*0.16);
      ctx.fillStyle="#ffffff";ctx.fillRect(off,off,W,H);ctx.restore();}
    ctx.drawImage(src,off,off);
    if(bw>0){ctx.lineWidth=bw;ctx.strokeStyle=spB5Val("bfBorderColor","#26190e");
      ctx.strokeRect(off-bw/2,off-bw/2,W+bw,H+bw);}
    return cv;
  }
  if(mode==="captionbar"){
    var text=String(spB5Val("capText","")||"").trim();
    var pos=spB5Val("capPos","bottom");
    var fs=Math.max(11,Math.round(W*0.032)),lines=[],guard=0;
    var probe=spB5Canvas(4,4).getContext("2d");
    while(guard++<24){
      probe.font="600 "+fs+"px Arial, sans-serif";
      lines=text?spB5Wrap(probe,text,W*0.92):[];
      if(lines.length<=3||fs<=11)break;
      fs=Math.round(fs*0.88);
    }
    var lineH=Math.round(fs*1.3);
    var barH=Math.max(Math.round(fs*2.1),lines.length*lineH+Math.round(fs*0.9));
    base(W,H+barH);
    var barY=pos==="top"?0:H,imgY=pos==="top"?barH:0;
    ctx.fillStyle=spB5Val("capBg","#26190e");ctx.fillRect(0,barY,W,barH);
    ctx.drawImage(src,0,imgY);
    ctx.font="600 "+fs+"px Arial, sans-serif";
    ctx.textAlign="center";ctx.textBaseline="middle";
    if(lines.length){
      ctx.fillStyle=spB5Val("capColor","#fff6e9");
      var startY=barY+barH/2-(lines.length-1)*lineH/2;
      lines.forEach(function(l,i){ctx.fillText(l,W/2,startY+i*lineH);});
    }else{
      ctx.fillStyle="rgba(255,246,233,0.55)";
      ctx.fillText("(your caption will sit here)",W/2,barY+barH/2);
    }
    cv.__spLines=lines.length;
    return cv;
  }
  if(mode==="meme"){
    base();ctx.drawImage(src,0,0);
    var top=String(spB5Val("mmTop","")||"").trim().toUpperCase();
    var bot=String(spB5Val("mmBottom","")||"").trim().toUpperCase();
    function layout(text){
      if(!text)return null;
      var size=Math.max(14,Math.round(W/11)),ls=[],g=0;
      while(g++<30){
        ctx.font="900 "+size+"px 'Arial Black',Arial,sans-serif";
        ls=spB5Wrap(ctx,text,W*0.92);
        if((ls.length<=3&&ls.length*size*1.12<=H*0.34)||size<=12)break;
        size=Math.round(size*0.88);
      }
      return {size:size,lines:ls};
    }
    function drawTxt(lay,isTop){
      if(!lay)return;
      ctx.font="900 "+lay.size+"px 'Arial Black',Arial,sans-serif";
      ctx.textAlign="center";ctx.textBaseline=isTop?"top":"bottom";
      lay.lines.forEach(function(l,i){
        var y=isTop?Math.max(6,H*0.012)+i*(lay.size*1.12)
                   :H-Math.max(6,H*0.012)-(lay.lines.length-1-i)*(lay.size*1.12);
        ctx.lineWidth=Math.max(2,lay.size/6);ctx.strokeStyle="#000";
        ctx.strokeText(l,W/2,y);
        ctx.fillStyle="#fff";ctx.fillText(l,W/2,y);
      });
    }
    drawTxt(layout(top),true);drawTxt(layout(bot),false);
    return cv;
  }
  if(mode==="sigextract"){
    var thS=parseFloat(spB5Val("sigThresh","200"))||200;
    var invEl=$("spSigInvert"),invert=!!(invEl&&invEl.checked);
    base();ctx.drawImage(src,0,0);
    var idSi=ctx.getImageData(0,0,W,H),dSi=idSi.data,ink=0;
    for(var iSi=0;iSi<dSi.length;iSi+=4){
      var lumS=0.2126*dSi[iSi]+0.7152*dSi[iSi+1]+0.0722*dSi[iSi+2];
      var keep=invert?(lumS<=255-thS?0:lumS<255-thS+60?Math.round(255*(lumS-(255-thS))/60):255)
                     :(lumS>=thS?0:lumS>thS-60?Math.round(255*(thS-lumS)/60):255);
      dSi[iSi+3]=keep;
      if(invert){dSi[iSi]=255-dSi[iSi];dSi[iSi+1]=255-dSi[iSi+1];dSi[iSi+2]=255-dSi[iSi+2];}
      if(keep>128)ink++;
    }
    ctx.putImageData(idSi,0,0);
    cv.__spInkPct=Math.round(ink/(W*H)*1000)/10;
    return cv;
  }
  if(mode==="winframe"){
    var styleW=spB5Val("wfStyle","mac");
    var titleW=String(spB5Val("wfTitle","")||"").trim();
    var barW=Math.max(26,Math.round(44*scale));
    base(W,H+barW);
    ctx.fillStyle=styleW==="mac"?"#ececec":"#f3f3f3";ctx.fillRect(0,0,W,barW);
    ctx.fillStyle="rgba(0,0,0,0.08)";ctx.fillRect(0,barW-1,W,1);
    function fitTitle(maxW,basePx,family){
      var px=basePx;
      ctx.font=(styleW==="mac"?"500 ":"400 ")+px+"px "+family;
      while(ctx.measureText(titleW).width>maxW&&px>8){px-=1;ctx.font=(styleW==="mac"?"500 ":"400 ")+px+"px "+family;}
      var t=titleW;
      while(ctx.measureText(t).width>maxW&&t.length>1)t=t.slice(0,-2).trim()+"…";
      return t;
    }
    ctx.textBaseline="middle";
    if(styleW==="mac"){
      ["#ff5f57","#febc2e","#28c840"].forEach(function(cc,ix){
        ctx.beginPath();ctx.fillStyle=cc;
        ctx.arc((20+ix*22)*scale,barW/2,Math.max(3,6.5*scale),0,7);ctx.fill();});
      ctx.fillStyle="#333";ctx.textAlign="center";
      ctx.fillText(fitTitle(W*0.72,Math.max(9,14*scale),"Arial, sans-serif"),W/2,barW/2);
    }else{
      ctx.fillStyle="#222";ctx.textAlign="left";
      ctx.fillText(fitTitle(Math.max(40,W-150*scale),Math.max(9,13*scale),"'Segoe UI', Arial, sans-serif"),14*scale,barW/2);
      ctx.font="400 "+Math.max(9,15*scale)+"px 'Segoe UI', Arial, sans-serif";ctx.textAlign="center";
      ctx.fillText("—",W-118*scale,barW/2);ctx.fillText("▢",W-74*scale,barW/2);
      ctx.fillStyle="#c42b1c";ctx.fillRect(W-46*scale,0,46*scale,barW);
      ctx.fillStyle="#fff";ctx.fillText("✕",W-23*scale,barW/2);
    }
    ctx.drawImage(src,0,barW,W,H);
    return cv;
  }
  base();ctx.drawImage(src,0,0);
  return cv;
}
function spB5Ascii(src,targetW){
  var cv=spB5Canvas(targetW,Math.max(1,Math.round(src.height*(targetW/src.width)*0.5)));
  var ctx=cv.getContext("2d");ctx.drawImage(src,0,0,cv.width,cv.height);
  var data=ctx.getImageData(0,0,cv.width,cv.height).data;
  var ramp=" .:-=+*#%@",rows=[];
  for(var y=0;y<cv.height;y++){
    var row="";
    for(var x=0;x<cv.width;x++){
      var si=(y*cv.width+x)*4;
      var lum=0.2126*data[si]+0.7152*data[si+1]+0.0722*data[si+2];
      var a=data[si+3]/255;
      lum=lum*a+255*(1-a);
      row+=ramp.charAt(Math.max(0,Math.min(ramp.length-1,Math.floor((255-lum)/256*ramp.length))));
    }
    rows.push(row.replace(/\s+$/,""));
  }
  return {art:rows.join("\n"),w:cv.width,h:cv.height};
}
function spB5Palette(src){
  var sc=Math.min(1,160/src.width);
  var cv=spB5Canvas(src.width*sc,src.height*sc);
  var ctx=cv.getContext("2d");ctx.drawImage(src,0,0,cv.width,cv.height);
  var data=ctx.getImageData(0,0,cv.width,cv.height).data;
  var buckets={},total=0;
  for(var i=0;i<data.length;i+=16){
    if(data[i+3]<128)continue;
    var r=Math.round(data[i]/16)*16,g=Math.round(data[i+1]/16)*16,b=Math.round(data[i+2]/16)*16;
    var key=Math.min(255,r)+","+Math.min(255,g)+","+Math.min(255,b);
    buckets[key]=(buckets[key]||0)+1;total++;
  }
  return Object.keys(buckets).sort(function(a,b){return buckets[b]-buckets[a];}).slice(0,8).map(function(k){
    var p=k.split(",").map(Number);
    var hex="#"+p.map(function(x){return x.toString(16).padStart(2,"0").toUpperCase();}).join("");
    return {hex:hex,pct:total?Math.round(buckets[k]/total*1000)/10:0};
  });
}
/* Patch JPEG JFIF density to 300 DPI (insert APP0 if missing). */
function spB5JpegDpi(blob,dpi){
  return blob.arrayBuffer().then(function(buf){
    var b=new Uint8Array(buf);
    if(b.length<4||b[0]!==0xFF||b[1]!==0xD8)return blob;
    var out=null;
    if(b.length>18&&b[2]===0xFF&&b[3]===0xE0&&b[6]===0x4A&&b[7]===0x46&&b[8]===0x49&&b[9]===0x46){
      out=new Uint8Array(b);
      out[13]=1;out[14]=dpi>>8;out[15]=dpi&255;out[16]=dpi>>8;out[17]=dpi&255;
    }else{
      var seg=new Uint8Array([0xFF,0xE0,0,16,0x4A,0x46,0x49,0x46,0,1,1,1,dpi>>8,dpi&255,dpi>>8,dpi&255,0,0]);
      out=new Uint8Array(b.length+seg.length);
      out.set(b.subarray(0,2),0);out.set(seg,2);out.set(b.subarray(2),2+seg.length);
    }
    return new Blob([out],{type:"image/jpeg"});
  }).catch(function(){return blob;});
}
function spB5Css(){
  if(document.getElementById("spB5Css"))return;
  var st=document.createElement("style");st.id="spB5Css";
  st.textContent=".spb5-pv{margin:14px 0;border:2px solid var(--ink);border-radius:14px;padding:12px;background:var(--panel)}"
    +".spb5-pv h3{margin:0 0 8px;font-size:1rem}"
    +".spb5-stage{display:flex;justify-content:center;background:repeating-conic-gradient(rgba(127,127,127,.18) 0 25%,transparent 0 50%) 0 0/18px 18px;border-radius:10px;padding:8px}"
    +".spb5-stage canvas{max-width:100%;height:auto;border-radius:8px}"
    +".spb5-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:8px}"
    +".spb5-note{font-size:.88rem;color:var(--ink-2);margin:8px 0 0}"
    +".spb5-ascii{font-size:9px;line-height:1.1;overflow:auto;max-height:340px;white-space:pre;margin:0}"
    +".spb5-sw{display:inline-flex;flex-direction:column;align-items:center;gap:3px;margin:0 8px 8px 0;background:none;border:none;cursor:pointer;color:var(--ink);font:inherit;font-size:.78rem}"
    +".spb5-sw i{width:46px;height:46px;border-radius:10px;border:1px solid var(--line);display:block}"
    +".spb5-thumbs{display:flex;gap:8px;overflow-x:auto;padding:6px 2px}"
    +".spb5-thumb{flex:0 0 auto;background:none;border:2px solid transparent;border-radius:10px;padding:3px;cursor:pointer;color:var(--ink);font:inherit;font-size:.72rem;text-align:center}"
    +".spb5-thumb.on{border-color:var(--ink)}"
    +".spb5-thumb canvas{width:84px;height:auto;border-radius:6px;display:block}"
    +".spb5-guide{position:absolute;inset:8% 22%;border:2px dashed #f2517c;border-radius:50%/42%;pointer-events:none}"
    +"@media(max-width:480px){.spb5-thumb canvas{width:64px}}";
  document.head.appendChild(st);
}
function spB5OutInfo(mode){
  var f=SP_B5.file;
  var fmt={blur:"JPG",grayscale:"JPG",pixelate:"PNG",sharpen:"PNG",fxstudio:"PNG",borderframe:"PNG",
    roundcorners:"PNG",captionbar:"PNG",meme:"PNG",cbsim:"PNG",sigextract:"PNG",winframe:"PNG"}[mode];
  if(mode==="invert")fmt=(f&&f.type==="image/png")?"PNG":"JPG";
  return fmt||"";
}
function spB5Refresh(){
  var panel=$("spB5Pv");
  if(!panel||!activeTool||!SP_B5_PV[activeTool.imgMode])return;
  var mode=activeTool.imgMode,note=$("spB5Note"),stage=$("spB5Stage");
  var f=$("imgFile")&&$("imgFile").files[0];
  if(!f){
    SP_B5.file=null;SP_B5.src=null;
    stage.innerHTML='<p class="spb5-note" style="margin:6px">Choose an image above — a live preview appears here and updates as you change the options, before you download anything.</p>';
    note.textContent="";return;
  }
  function draw(){
    if(!SP_B5.src)return;
    var src=SP_B5.src,scale=src.width/SP_B5.origW;
    try{
      if(mode==="asciiart"){
        var tw=parseInt(spB5Val("iaWidth","90"),10)||90;
        var a=spB5Ascii(src,tw);
        stage.innerHTML='<pre class="spb5-ascii" id="spB5Ascii"></pre>';
        $("spB5Ascii").textContent=a.art;
        note.textContent="Live preview: "+a.w+" × "+a.h+" characters. Press "+($("imgRun")?$("imgRun").textContent:"Run")+" for Copy and Download (.txt).";
        return;
      }
      if(mode==="palette"){
        var pal=spB5Palette(src);
        stage.innerHTML='<div id="spB5Pal"></div>';
        var host=$("spB5Pal");
        pal.forEach(function(c){
          var b=document.createElement("button");b.type="button";b.className="spb5-sw";
          b.title="Copy "+c.hex;b.setAttribute("data-hex",c.hex);
          b.innerHTML='<i style="background:'+c.hex+'"></i><span>'+c.hex+'<br>'+c.pct+'%</span>';
          b.addEventListener("click",function(){spB5CopyText(c.hex,b);});
          host.appendChild(b);
        });
        note.textContent="Live preview: "+pal.length+" dominant colours (sampled, so treat HEX as approximate). Tap a swatch to copy it. Press Extract palette for copy-all and a downloadable palette file.";
        return;
      }
      var out=SP_B5.showOrig?src:spB5Render(mode,src,scale);
      stage.innerHTML="";
      var disp=spB5Canvas(out.width,out.height);
      disp.id="spB5Canvas";disp.setAttribute("aria-label",SP_B5.showOrig?"Original image preview":"Live preview of the result");
      disp.getContext("2d").drawImage(out,0,0);
      stage.appendChild(disp);
      var ow=Math.round(out.width/scale),oh=Math.round(out.height/scale);
      if(mode==="winframe"){ow=SP_B5.origW;oh=SP_B5.origH+44;}
      else if(mode==="borderframe"){
        var padF=Math.round(SP_B5.origW*Math.max(0,Math.min(30,parseFloat(spB5Val("bfPad","6"))||0))/100);
        var offF=padF+Math.max(0,parseFloat(spB5Val("bfBorder","6"))||0);
        ow=SP_B5.origW+offF*2;oh=SP_B5.origH+offF*2;}
      else if(mode==="roundcorners"||mode==="blur"||mode==="grayscale"||mode==="invert"||mode==="pixelate"||mode==="sharpen"||mode==="fxstudio"||mode==="cbsim"||mode==="sigextract"||mode==="meme"){
        ow=SP_B5.origW;oh=SP_B5.origH;}
      var extra="";
      if(mode==="sigextract"&&out.__spInkPct!=null&&!SP_B5.showOrig)
        extra=" Ink kept: about "+out.__spInkPct+"% of pixels"+(out.__spInkPct<0.2?" — almost nothing is being kept; lower the threshold.":out.__spInkPct>60?" — most of the page is being kept; raise the threshold.":".");
      if(mode==="captionbar"&&out.__spLines>1&&!SP_B5.showOrig)
        extra=" Caption wraps over "+out.__spLines+" lines (nothing is cut off).";
      if(mode==="winframe")extra=" Full width kept — no silent downscale.";
      if(mode==="fxstudio")extra=" Grain is random, so the download's grain differs slightly from this preview.";
      note.textContent=(SP_B5.showOrig?"Showing the original. ":"Live preview at "+out.width+"×"+out.height+" — ")
        +"the download will be "+ow+"×"+oh+" "+spB5OutInfo(mode)+"."+extra;
      if(mode==="fxstudio")spB5FxThumbs(src,scale);
      if(mode==="cbsim")spB5CbThumbs(src,scale);
    }catch(e){
      note.textContent="Preview could not be drawn for this image — the download may still work; try Run, or a JPG/PNG copy.";
    }
  }
  if(SP_B5.file===f&&SP_B5.src){draw();return;}
  SP_B5.file=f;
  var url=URL.createObjectURL(f),im=new Image();
  im.onload=function(){
    SP_B5.origW=im.naturalWidth||im.width;SP_B5.origH=im.naturalHeight||im.height;
    var sc=Math.min(1,720/SP_B5.origW);
    var c=spB5Canvas(SP_B5.origW*sc,SP_B5.origH*sc);
    c.getContext("2d").drawImage(im,0,0,c.width,c.height);
    SP_B5.src=c;URL.revokeObjectURL(url);
    if(activeTool&&SP_B5_PV[activeTool.imgMode])draw();
  };
  im.onerror=function(){URL.revokeObjectURL(url);};
  im.src=url;
}
function spB5CopyText(text,btn){
  function done(){if(btn){var old=btn.innerHTML;btn.innerHTML="Copied ✓";
    setTimeout(function(){btn.innerHTML=old;},1400);}}
  if(navigator.clipboard&&navigator.clipboard.writeText)
    navigator.clipboard.writeText(text).then(done,function(){done();});
  else done();
}
function spB5Thumbs(hostId,items,current,onPick,renderOne){
  var host=$(hostId);if(!host||!SP_B5.src)return;
  var sig=items.map(function(i){return i[0];}).join(",")+"|"+(SP_B5.file?SP_B5.file.name+SP_B5.file.size:"")
    +"|"+spB5Val("fxAmt","")+"|"+spB5Val("fxColor","")+"|"+spB5Val("fxColor2","");
  if(host.getAttribute("data-sig")!==sig){
    host.setAttribute("data-sig",sig);host.innerHTML="";
    var thumbSrc=spB5Canvas(168,Math.max(1,Math.round(168*SP_B5.src.height/SP_B5.src.width)));
    thumbSrc.getContext("2d").drawImage(SP_B5.src,0,0,thumbSrc.width,thumbSrc.height);
    items.forEach(function(it){
      var b=document.createElement("button");b.type="button";b.className="spb5-thumb";
      b.setAttribute("data-val",it[0]);b.title=it[1];
      var c=renderOne(it[0],thumbSrc);
      b.appendChild(c);
      var s=document.createElement("span");s.textContent=it[1];b.appendChild(s);
      b.addEventListener("click",function(){onPick(it[0]);});
      host.appendChild(b);
    });
  }
  Array.prototype.forEach.call(host.children,function(b){
    b.classList.toggle("on",b.getAttribute("data-val")===current);
  });
}
function spB5FxThumbs(src,scale){
  var sel=$("fxEffect");if(!sel)return;
  var items=Array.prototype.map.call(sel.options,function(o){
    return [o.value,o.textContent.replace(/^Preset — /,"").split(" (")[0]];});
  var saved=sel.value;
  spB5Thumbs("spB5Thumbs",items,saved,function(v){
    sel.value=v;sel.dispatchEvent(new Event("change",{bubbles:true}));spB5Queue();
  },function(v,thumbSrc){
    sel.value=v;
    var c=spB5Render("fxstudio",thumbSrc,thumbSrc.width/SP_B5.origW);
    sel.value=saved;
    return c;
  });
}
function spB5CbThumbs(src,scale){
  var sel=$("cbType");if(!sel)return;
  var items=Array.prototype.map.call(sel.options,function(o){
    return [o.value,o.textContent.split(" (")[0]];});
  var saved=sel.value;
  spB5Thumbs("spB5Thumbs",items,saved,function(v){
    sel.value=v;sel.dispatchEvent(new Event("change",{bubbles:true}));spB5Queue();
  },function(v,thumbSrc){
    sel.value=v;
    var c=spB5Render("cbsim",thumbSrc,thumbSrc.width/SP_B5.origW);
    sel.value=saved;
    return c;
  });
}
function spB5Queue(){
  if(SP_B5.timer)clearTimeout(SP_B5.timer);
  SP_B5.timer=setTimeout(spB5Refresh,120);
}
function spB5Init(){
  if(!activeTool)return;
  spB5Css();
  var id=activeTool.id,mode=activeTool.imgMode;
  if(!(activeTool.special==="image"&&SP_B5_PV[mode])){var oldPv=$("spB5Pv");if(oldPv)oldPv.remove();}
  /* --- one-shot effects: live preview panel --- */
  if(activeTool.special==="image"&&SP_B5_PV[mode]){
    var ui=$("imageUI");
    if(ui&&!$("spB5Pv")){
      var panel=document.createElement("div");
      panel.className="spb5-pv";panel.id="spB5Pv";
      panel.innerHTML='<h3>Live preview</h3><div class="spb5-stage" id="spB5Stage"></div>'
        +(mode==="fxstudio"||mode==="cbsim"?'<div class="spb5-thumbs" id="spB5Thumbs" aria-label="Preview every option"></div>':"")
        +'<div class="spb5-row"><button type="button" class="act2" id="spB5Orig" aria-pressed="false">Hold / tap to see original</button></div>'
        +'<p class="spb5-note" id="spB5Note" aria-live="polite"></p>';
      var actions=ui.querySelector(".actions");
      if(actions)ui.insertBefore(panel,actions);else ui.appendChild(panel);
      var ob=$("spB5Orig"),downAt=0;
      function setOrig(v){SP_B5.showOrig=v;ob.setAttribute("aria-pressed",v?"true":"false");spB5Refresh();}
      ob.addEventListener("pointerdown",function(){downAt=Date.now();setOrig(true);});
      ob.addEventListener("pointerup",function(){
        /* Quick tap toggles (touch), press-and-hold peeks (mouse). */
        if(Date.now()-downAt<300){SP_B5.origLock=!SP_B5.origLock;setOrig(!!SP_B5.origLock);}
        else setOrig(!!SP_B5.origLock);});
      ["pointerleave","pointercancel"].forEach(function(ev){
        ob.addEventListener(ev,function(){if(SP_B5.showOrig&&!SP_B5.origLock)setOrig(false);});});
      ob.addEventListener("click",function(e){e.preventDefault();});
      ob.addEventListener("keydown",function(e){
        if(e.key===" "||e.key==="Enter"){e.preventDefault();SP_B5.origLock=!SP_B5.origLock;setOrig(!!SP_B5.origLock);}});
    }
    if(SP_B5.tool!==id){SP_B5.tool=id;SP_B5.file=null;SP_B5.src=null;SP_B5.showOrig=false;SP_B5.origLock=false;
      var th=$("spB5Thumbs");if(th){th.innerHTML="";th.removeAttribute("data-sig");}}
    var ex=$("toolExtras");
    if(ex&&!ex.__spB5){ex.__spB5=1;
      ex.addEventListener("input",spB5Queue);
      ex.addEventListener("change",spB5Queue);}
    var fi=$("imgFile");
    if(fi&&!fi.__spB5){fi.__spB5=1;fi.addEventListener("change",function(){setTimeout(spB5Refresh,80);});}
    /* tool-specific injected controls */
    if(mode==="sharpen"&&ex&&!$("spSharpAmt")){
      var wrap=document.createElement("div");
      wrap.innerHTML='<label class="f" for="spSharpAmt">Sharpening strength — <span id="spSharpAmtVal">100</span>%</label>'
        +'<input type="range" id="spSharpAmt" min="0" max="200" step="5" value="100">'
        +'<p class="spb5-note">100% is the classic 3×3 sharpen. Lower for a gentle crisp-up; higher can add halos — watch the preview.</p>';
      ex.appendChild(wrap);
      $("spSharpAmt").addEventListener("input",function(){$("spSharpAmtVal").textContent=this.value;});
    }
    if(mode==="sigextract"&&ex&&!$("spSigInvert")){
      var wrap2=document.createElement("div");
      wrap2.innerHTML='<label class="check"><input type="checkbox" id="spSigInvert"> Dark paper, light ink (invert — ink is drawn dark on transparency)</label>';
      ex.appendChild(wrap2);
    }
    if(mode==="fxstudio"){
      var updFx=function(){
        var eff=spB5Val("fxEffect","noir");
        ["fxColor","fxColor2"].forEach(function(cid){
          var el=$(cid);if(!el)return;
          var show=(cid==="fxColor")?(eff==="duotone"||eff==="tint"):eff==="duotone";
          var holder=el.parentNode;
          if(holder)holder.style.display=show?"":"none";
        });
        var th2=$("spB5Thumbs");
        if(th2)Array.prototype.forEach.call(th2.children,function(b){
          b.classList.toggle("on",b.getAttribute("data-val")===eff);});
      };
      var fxSel=$("fxEffect");
      if(fxSel&&!fxSel.__spB5){fxSel.__spB5=1;fxSel.addEventListener("change",updFx);}
      updFx();
      var amtEl=$("fxAmt");
      if(amtEl&&!amtEl.__spB5){amtEl.__spB5=1;
        amtEl.addEventListener("input",function(){var v=$("fxAmtVal");if(v)v.textContent=amtEl.value;});}
    }
    if(mode==="sigextract"){
      var thEl=$("sigThresh");
      if(thEl&&!thEl.__spB5){thEl.__spB5=1;
        thEl.addEventListener("input",function(){var v=$("sigThreshVal");if(v)v.textContent=thEl.value;});}
    }
    spB5Refresh();
    return;
  }
  /* --- studios: always-visible Export + quality honesty + empty state --- */
  if(id==="photo-editor"||id==="screenshot-studio"){
    var isPe=id==="photo-editor";
    var bar=document.querySelector("#toolExtras .st-bar");
    var expBtn=$(isPe?"pe2Export":"ss2Export");
    if(bar&&expBtn&&!$("spB5Export")){
      var b=document.createElement("button");
      b.type="button";b.className="act";b.id="spB5Export";b.textContent="Export";
      b.title=isPe?"Export with the format/frame chosen in Frame & export":"Export with the size/format chosen in Size & export";
      b.addEventListener("click",function(){expBtn.click();});
      bar.appendChild(b);
    }
    var fmtEl=$(isPe?"pe2Fmt":"ss2Fmt"),qualRow=$(isPe?"pe2QualRow":"ss2QualRow");
    if(fmtEl&&qualRow){
      var updQ=function(){qualRow.style.display=fmtEl.value==="image/png"?"none":"";};
      if(!fmtEl.__spB5){fmtEl.__spB5=1;fmtEl.addEventListener("change",updQ);}
      updQ();
    }
    var info=$(isPe?"pe2Info":"ss2Info");
    var gated=isPe?["pe2Undo","pe2Redo","pe2Reset","pe2SplitToggle","pe2Compare","spB5Export"]
                  :["ss2Undo","spB5Export"];
    var syncEmpty=function(){
      var empty=!info||/No (photo|screenshot) loaded/.test(info.textContent||"");
      gated.forEach(function(gid){var g=$(gid);if(g)g.disabled=empty;});
    };
    if(info&&!info.__spB5){info.__spB5=1;
      new MutationObserver(syncEmpty).observe(info,{childList:true,characterData:true,subtree:true});}
    syncEmpty();
    return;
  }
  /* --- wallpaper: preview and download always agree --- */
  if(id==="wallpaper-gen"){
    var exW=$("toolExtras");
    if(exW&&!$("spB5WpNote")){
      var note=document.createElement("p");
      note.className="spb5-note";note.id="spB5WpNote";
      note.innerHTML="Changing size, style or colours <b>regenerates the preview and the staged download together</b> — the file in the Download bar always matches what you see. Pick <b>Custom size</b> for any width × height.";
      exW.appendChild(note);
      var sizeSel=$("wpSize");
      if(sizeSel&&!sizeSel.querySelector('option[value="custom"]')){
        var opt=document.createElement("option");opt.value="custom";opt.textContent="Custom size…";
        sizeSel.appendChild(opt);
        var cw=document.createElement("div");cw.className="row";cw.id="spB5WpCustom";cw.hidden=true;
        cw.innerHTML='<div><label class="f" for="wpCustomW">Width (px)</label><input type="number" id="wpCustomW" value="1600" min="16" max="8000"></div>'
          +'<div><label class="f" for="wpCustomH">Height (px)</label><input type="number" id="wpCustomH" value="900" min="16" max="8000"></div>';
        exW.insertBefore(cw,note);
      }
    }
    var regen=function(){
      var cw2=$("spB5WpCustom"),ss=$("wpSize");
      if(cw2&&ss)cw2.hidden=ss.value!=="custom";
      if(typeof clearDlBar==="function")clearDlBar();
      var rb=$("runBtn");if(rb)rb.click();
    };
    var queueRegen=function(){
      if(SP_B5.timer)clearTimeout(SP_B5.timer);
      SP_B5.timer=setTimeout(regen,250);
    };
    ["wpSize","wpStyle","wpC1","wpC2","wpCustomW","wpCustomH"].forEach(function(cid){
      var el=$(cid);
      if(el&&!el.__spB5){el.__spB5=1;
        el.addEventListener("change",queueRegen);
        el.addEventListener("input",queueRegen);}
    });
    return;
  }
}

/* ===== Image UX B6: inspect depth + discovery (final batch) =====
   Dimensions auto-shows on select with a real metadata readout (EXIF,
   DPI tag, colour profile, bit depth, alpha) parsed from the file bytes
   on this device; the viewer gains a true zoom % (fit is a real %),
   100%, rotate-view, drag-pan and fullscreen; compare gains a draggable
   before/after slider, an adjustable disclosed threshold, file
   identities, a 3rd-file warning and downloadable comparison images;
   print-size gains validation and a target-sheet fit. New controls are
   injected from JS so prerendered extras markup stays valid. */
function spB6Css(){
  if(document.getElementById("spB6Css"))return;
  var st=document.createElement("style");st.id="spB6Css";
  st.textContent=
   ".spb6-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:10px 0}"+
   ".spb6-note{font-size:.88rem;color:var(--ink-2);margin:8px 0;line-height:1.5}"+
   ".spb6-warn{background:var(--yellow-soft,#fff3cd);border:2px solid var(--ink);border-radius:12px;padding:10px 12px;font-size:.9rem;margin:10px 0;color:var(--ink)}"+
   ".spb6-table{width:100%;border-collapse:collapse;font-size:.92rem;margin:10px 0}"+
   ".spb6-table th{text-align:left;padding:7px 10px 7px 0;color:var(--ink-2);font-weight:700;vertical-align:top;white-space:nowrap}"+
   ".spb6-table td{padding:7px 0;border-bottom:1px solid var(--line)}"+
   ".spb6-table tr:last-child td{border-bottom:none}"+
   ".spb6-checker{background:repeating-conic-gradient(#d8d2c4 0% 25%,#f4efe2 0% 50%) 0 0/22px 22px}"+
   "html[data-theme=dark] .spb6-checker{background:repeating-conic-gradient(#3a342a 0% 25%,#241f18 0% 50%) 0 0/22px 22px}"+
   ".spb6-stage{overflow:auto;max-height:72vh;border:2px solid var(--ink);border-radius:14px;background:var(--panel);text-align:center}"+
   ".spb6-stage:fullscreen{max-height:none;background:var(--panel)}"+
   ".spb6-stage:focus-visible{outline:3px solid var(--focus,#7c5cff);outline-offset:2px}"+
   ".spb6-cmp{position:relative;overflow:hidden;border:2px solid var(--ink);border-radius:14px;background:#fff;touch-action:none;user-select:none}"+
   ".spb6-cmp img{display:block;width:100%;height:auto;pointer-events:none}"+
   ".spb6-cmp .spb6-top{position:absolute;inset:0}"+
   ".spb6-cmp .spb6-top img{width:100%;height:100%;object-fit:fill}"+
   ".spb6-handle{position:absolute;top:0;bottom:0;width:3px;background:var(--ink);margin-left:-1px;cursor:ew-resize;z-index:3}"+
   ".spb6-handle::after{content:'↔';position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);background:var(--panel);color:var(--ink);border:2px solid var(--ink);border-radius:999px;width:34px;height:34px;line-height:30px;text-align:center;font-weight:900}"+
   ".spb6-tag{position:absolute;top:8px;z-index:2;background:var(--panel);color:var(--ink);border:2px solid var(--ink);border-radius:999px;padding:2px 10px;font-size:.78rem;font-weight:800;max-width:44%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}"+
   ".spb6-fields{display:flex;flex-wrap:wrap;gap:12px;margin:10px 0}"+
   ".spb6-fields>div{flex:1 1 140px}"+
   ".spb6-fields label{display:block;font-weight:700;font-size:.85rem;margin-bottom:4px}"+
   ".spb6-fields input,.spb6-fields select{width:100%;box-sizing:border-box;padding:9px 10px;border:2px solid var(--ink);border-radius:10px;background:var(--panel);color:var(--ink);font:inherit}";
  document.head.appendChild(st);
}
/* ---- metadata readout from the file bytes (JPEG/PNG/WebP/GIF/BMP/SVG) ---- */
function spB6Meta(f){
  var out={format:null,dpiX:null,dpiY:null,dpiSource:null,profile:null,hasProfile:false,
    bitDepth:null,colour:null,alphaChannel:null,exif:null,hasXmp:false,animated:null};
  return f.slice(0,Math.min(f.size,4194304)).arrayBuffer().then(function(buf){
    var b=new Uint8Array(buf),dv=new DataView(buf);
    function str(o,n){var s="";for(var i=0;i<n&&o+i<b.length;i++)s+=String.fromCharCode(b[o+i]);return s;}
    function iccName(o,len){
      try{
        if(o+132> b.length)return null;
        var count=dv.getUint32(o+128,false);
        for(var i=0;i<count&&i<64;i++){
          var e=o+132+i*12;if(e+12>b.length)break;
          if(str(e,4)!=="desc")continue;
          var off=dv.getUint32(e+4,false),size=dv.getUint32(e+8,false),p=o+off;
          if(str(p,4)==="desc"&&p+12<b.length){
            var n=dv.getUint32(p+8,false),s="";
            for(var j=0;j<Math.min(n,120)&&p+12+j<b.length;j++){var c=b[p+12+j];if(!c)break;s+=String.fromCharCode(c);}
            if(s.trim())return s.trim();
          }
          if(str(p,4)==="mluc"&&p+28<b.length){
            var recOff=dv.getUint32(p+20,false),recLen=dv.getUint32(p+16,false),s2="";
            for(var k=0;k+1<Math.min(recLen,240)&&p+recOff+k+1<b.length;k+=2){var cc=dv.getUint16(p+recOff+k,false);if(!cc)break;s2+=String.fromCharCode(cc);}
            if(s2.trim())return s2.trim();
          }
          return null;
        }
      }catch(e){}
      return null;
    }
    function parseTiff(tiff){
      var ex={};
      try{
        var little=str(tiff,2)==="II";
        if(dv.getUint16(tiff+2,little)!==42)return ex;
        function u16(o){return dv.getUint16(tiff+o,little);}
        function u32(o){return dv.getUint32(tiff+o,little);}
        function val(e,type,cnt){
          var size={1:1,2:1,3:2,4:4,5:8,7:1,9:4,10:8}[type]||1;
          var vo=size*cnt<=4?e+8:tiff+u32(e+8-tiff);
          if(type===2){var s="";for(var i=0;i<cnt&&vo+i<b.length;i++){if(!b[vo+i])break;s+=String.fromCharCode(b[vo+i]);}return s.trim();}
          if(cnt===1){
            if(type===3)return dv.getUint16(vo,little);
            if(type===4)return dv.getUint32(vo,little);
            if(type===5||type===10){var d=dv.getUint32(vo+4,little);return d?dv.getUint32(vo,little)/d:0;}
            if(type===9)return dv.getInt32(vo,little);
            if(type===1||type===7)return b[vo];
          }
          if(type===5||type===10){var arr=[];for(var j=0;j<cnt&&j<4;j++){var dd=dv.getUint32(vo+j*8+4,little);arr.push(dd?dv.getUint32(vo+j*8,little)/dd:0);}return arr;}
          return null;
        }
        function ifd(off,wanted){
          var o={};if(!off||tiff+off+2>b.length)return o;
          var n=u16(off);
          for(var i=0;i<n&&i<256;i++){
            var e=tiff+off+2+i*12;if(e+12>b.length)break;
            var tag=dv.getUint16(e,little),type=dv.getUint16(e+2,little),cnt=dv.getUint32(e+4,little);
            if(wanted[tag])o[wanted[tag]]=val(e,type,cnt);
            if(tag===0x8769)o.__ex=u32(off+2+i*12+8);
            if(tag===0x8825)o.__gps=u32(off+2+i*12+8);
          }
          return o;
        }
        var main=ifd(u32(4),{0x010F:"make",0x0110:"model",0x0131:"software",0x0132:"datetime",
          0x0112:"orientation",0x011A:"xres",0x011B:"yres",0x0128:"resUnit"});
        Object.keys(main).forEach(function(k){ex[k]=main[k];});
        if(main.__ex){
          var sub=ifd(main.__ex,{0x9003:"taken",0x8827:"iso",0x829D:"fnumber",0x829A:"exposure",0x920A:"focal",0xA405:"focal35"});
          Object.keys(sub).forEach(function(k){if(k.indexOf("__")!==0)ex[k]=sub[k];});
        }
        if(main.__gps){
          var g=ifd(main.__gps,{0x0001:"latRef",0x0002:"lat",0x0003:"lonRef",0x0004:"lon"});
          ex.gps=true;
          if(Array.isArray(g.lat)&&Array.isArray(g.lon)){
            ex.lat=(g.lat[0]+g.lat[1]/60+g.lat[2]/3600)*(g.latRef==="S"?-1:1);
            ex.lon=(g.lon[0]+g.lon[1]/60+g.lon[2]/3600)*(g.lonRef==="W"?-1:1);
          }
        }
      }catch(e){}
      return ex;
    }
    try{
      if(b.length>3&&b[0]===0xFF&&b[1]===0xD8){
        out.format="JPEG";out.alphaChannel=false;
        var off=2;
        while(off+4<=b.length&&b[off]===0xFF){
          var marker=b[off+1];
          if(marker===0xDA||marker===0xD9)break;
          var segLen=dv.getUint16(off+2,false);
          if(segLen<2)break;
          var seg=off+4;
          if(marker===0xE0&&str(seg,5)==="JFIF\0"&&seg+12<=b.length){
            var unit=b[seg+7],xd=dv.getUint16(seg+8,false),yd=dv.getUint16(seg+10,false);
            if(unit===1&&xd){out.dpiX=xd;out.dpiY=yd;out.dpiSource="JFIF header";}
            else if(unit===2&&xd){out.dpiX=Math.round(xd*2.54);out.dpiY=Math.round(yd*2.54);out.dpiSource="JFIF header";}
          }
          if(marker===0xE1&&str(seg,6)==="Exif\0\0")out.exif=parseTiff(seg+6);
          if(marker===0xE1&&str(seg,28).indexOf("http://ns.adobe.com/xap/1.0/")===0)out.hasXmp=true;
          if(marker===0xE2&&str(seg,11)==="ICC_PROFILE"){out.hasProfile=true;out.profile=iccName(seg+14,segLen)||out.profile;}
          if((marker===0xC0||marker===0xC1||marker===0xC2)&&seg+6<=b.length){
            out.bitDepth=b[seg];
            var comp=b[seg+5];
            out.colour=comp===1?"Greyscale":comp===3?"YCbCr (colour)":comp===4?"CMYK":""+comp+" components";
          }
          off+=2+segLen;
        }
        if(out.exif&&out.exif.xres){
          var mult=out.exif.resUnit===3?2.54:1;
          out.dpiX=Math.round(out.exif.xres*mult);out.dpiY=Math.round((out.exif.yres||out.exif.xres)*mult);
          out.dpiSource="EXIF tag";
        }
      }else if(b.length>8&&b[0]===0x89&&str(1,3)==="PNG"){
        out.format="PNG";
        var p=8;
        while(p+12<=b.length){
          var len=dv.getUint32(p,false),type=str(p+4,4),data=p+8;
          if(type==="IHDR"&&data+10<=b.length){
            out.bitDepth=b[data+8];
            var ct=b[data+9];
            out.colour={0:"Greyscale",2:"RGB colour",3:"Indexed colour (palette)",4:"Greyscale + alpha",6:"RGB colour + alpha"}[ct]||("colour type "+ct);
            out.alphaChannel=(ct===4||ct===6);
          }
          if(type==="tRNS")out.alphaChannel=true;
          if(type==="pHYs"&&data+9<=b.length&&b[data+8]===1){
            var px=dv.getUint32(data,false),py=dv.getUint32(data+4,false);
            if(px){out.dpiX=Math.round(px*0.0254);out.dpiY=Math.round(py*0.0254);out.dpiSource="pHYs chunk";}
          }
          if(type==="iCCP"){
            out.hasProfile=true;
            var nm="";for(var i2=0;i2<Math.min(len,80)&&b[data+i2];i2++)nm+=String.fromCharCode(b[data+i2]);
            if(nm.trim())out.profile=nm.trim();
          }
          if(type==="sRGB"&&!out.profile)out.profile="sRGB (declared in file)";
          if(type==="gAMA"&&!out.profile)out.profile=null;
          if(type==="eXIf")out.exif=parseTiff(data);
          if(type==="iTXt"||type==="tEXt"||type==="zTXt"){
            var head=str(data,Math.min(len,60));
            if(/XML:com\.adobe\.xmp/.test(head))out.hasXmp=true;
          }
          if(type==="acTL")out.animated=true;
          if(type==="IDAT"||type==="IEND")break;
          p+=12+len;
        }
      }else if(str(0,4)==="RIFF"&&str(8,4)==="WEBP"){
        out.format="WebP";
        var kind=str(12,4);
        if(kind==="VP8X"&&b.length>21){
          var flags=b[20];
          out.alphaChannel=!!(flags&0x10);out.hasProfile=!!(flags&0x20);
          out.animated=!!(flags&0x02);
          if(flags&0x08)out.exif={};
          out.colour="YCbCr / RGB colour";
        }else if(kind==="VP8L"){out.colour="RGB colour (lossless)";out.alphaChannel=true;}
        else if(kind==="VP8 "){out.colour="YCbCr (lossy)";out.alphaChannel=false;}
        out.bitDepth=8;
      }else if(str(0,6)==="GIF87a"||str(0,6)==="GIF89a"){
        out.format="GIF";out.colour="Indexed colour (palette)";out.alphaChannel=true;out.bitDepth=8;
      }else if(str(0,2)==="BM"&&b.length>54){
        out.format="BMP";out.alphaChannel=false;
        out.bitDepth=dv.getUint16(28,true);
        var xppm=dv.getInt32(38,true),yppm=dv.getInt32(42,true);
        if(xppm>0){out.dpiX=Math.round(xppm*0.0254);out.dpiY=Math.round(yppm*0.0254);out.dpiSource="BMP header";}
        out.colour="RGB colour";
      }else if(/^\s*(<\?xml|<svg)/.test(str(0,200))){
        out.format="SVG";out.colour="Vector drawing";out.alphaChannel=true;
      }
    }catch(e){}
    return out;
  }).catch(function(){return out;});
}
function spB6Gcd(a,b){return b?spB6Gcd(b,a%b):a;}
function spB6CrossLinks(f,w,h){
  var row=document.createElement("div");row.className="spb6-row";row.id="spB6Cross";
  function btn(label,fn){var b=document.createElement("button");b.type="button";b.className="act2";b.textContent=label;
    b.addEventListener("click",fn);row.appendChild(b);return b;}
  btn("Check print size at "+w+"×"+h+" →",function(){
    if(typeof gotoTool==="function")gotoTool("print-size");
    setTimeout(function(){
      var ti=$("toolInput");
      if(ti){ti.value=w+" | "+h;ti.dispatchEvent(new Event("input",{bubbles:true}));}
      var rb=$("runBtn");if(rb)rb.click();
    },250);
  });
  btn("Strip metadata →",function(){if(window.handoffToTool)window.handoffToTool("img-stripmeta",f,f.name);});
  btn("Full EXIF view →",function(){if(window.handoffToTool)window.handoffToTool("exif-viewer",f,f.name);});
  return row;
}
/* ---- img-dimensions: auto-show + full readout ---- */
function spB6Dimensions(f){
  spB6Css();fileBusy(true);fileMsg("Reading the image details on your device…",true);
  Promise.all([b42LoadImage(f),spB6Meta(f)]).then(function(rs){
    var img=rs[0].img,url=rs[0].url,meta=rs[1];
    fileBusy(false);
    var w=img.width,h=img.height,g=spB6Gcd(w,h)||1;
    var alphaUsed=(typeof spAlphaOf==="function")?spAlphaOf(f,img):false;
    var rows=[];
    rows.push(["File",esc(f.name)+" · "+fmtBytes(f.size)]);
    var sniffed=meta.format||(typeof spImgFormat==="function"?spImgFormat(f):null)||"Unknown";
    var browserType=f.type||"not reported by the browser";
    rows.push(["Format",esc(sniffed)+" (read from the file bytes; browser says "+esc(browserType)+")"]);
    rows.push(["Dimensions","<b>"+w+" × "+h+" px</b>"]);
    rows.push(["Aspect ratio",(w/g)+":"+(h/g)+" ("+(w/h).toFixed(3)+":1)"]);
    rows.push(["Megapixels",(w*h/1e6).toFixed(2)+" MP"]);
    if(meta.colour||meta.bitDepth)
      rows.push(["Colour",(meta.colour?esc(meta.colour):"")+(meta.bitDepth?" · "+meta.bitDepth+" bits per channel":"")]);
    rows.push(["Transparency",meta.alphaChannel===false?"No alpha channel — fully opaque by format":
      alphaUsed?"Alpha channel present and used (some pixels are transparent)":
      meta.alphaChannel?"Alpha channel present, but every pixel sampled is opaque":"No transparency found in the pixels sampled"]);
    rows.push(["Colour profile",meta.profile?esc(meta.profile):
      meta.hasProfile?"Embedded profile present (name not readable)":"No embedded profile — browsers and most print shops assume sRGB"]);
    if(meta.dpiX)
      rows.push(["DPI tag","<b>"+meta.dpiX+" × "+meta.dpiY+" DPI</b> ("+esc(meta.dpiSource||"file tag")+") — at that tag the print size is "+
        (w/meta.dpiX).toFixed(1)+" × "+(h/meta.dpiY).toFixed(1)+" in ("+(w/meta.dpiX*2.54).toFixed(1)+" × "+(h/meta.dpiY*2.54).toFixed(1)+" cm)"]);
    else
      rows.push(["DPI tag","None in the file. Screens ignore DPI; print size depends on the DPI you print at (below)."]);
    rows.push(["Print size","At 300 DPI: "+(w/300).toFixed(1)+" × "+(h/300).toFixed(1)+" in ("+(w/300*2.54).toFixed(1)+" × "+(h/300*2.54).toFixed(1)+" cm) · at 150 DPI: "+
      (w/150).toFixed(1)+" × "+(h/150).toFixed(1)+" in ("+(w/150*2.54).toFixed(1)+" × "+(h/150*2.54).toFixed(1)+" cm)"]);
    if(meta.animated)rows.push(["Animation","Animated image — dimensions are for the canvas/frame size."]);
    var ex=meta.exif,exRows=[];
    if(ex){
      if(ex.make||ex.model)exRows.push(["Camera",esc([ex.make,ex.model].filter(Boolean).join(" "))]);
      if(ex.taken||ex.datetime)exRows.push(["Date taken",esc(String(ex.taken||ex.datetime))]);
      if(ex.software)exRows.push(["Software",esc(String(ex.software))]);
      if(ex.orientation&&ex.orientation!==1)
        exRows.push(["Orientation","EXIF orientation "+ex.orientation+" — the browser has already rotated it upright; the dimensions above are as displayed."]);
      var shot=[];
      if(ex.iso)shot.push("ISO "+ex.iso);
      if(ex.fnumber)shot.push("f/"+Number(ex.fnumber).toFixed(1));
      if(ex.exposure)shot.push(ex.exposure>=1?ex.exposure+" s":"1/"+Math.round(1/ex.exposure)+" s");
      if(ex.focal)shot.push(Math.round(ex.focal)+" mm"+(ex.focal35?" ("+Math.round(ex.focal35)+" mm equivalent)":""));
      if(shot.length)exRows.push(["Shot settings",esc(shot.join(" · "))]);
      if(ex.gps)exRows.push(["GPS location",(ex.lat!=null?ex.lat.toFixed(6)+", "+ex.lon.toFixed(6)+" — ":"")+
        "this file carries where it was taken. Strip metadata before sharing if that matters."]);
      if(!exRows.length)exRows.push(["EXIF","An EXIF block is present, with no camera/date fields this readout recognises."]);
    }
    var html='<div class="spb6-checker" style="border:2px solid var(--ink);border-radius:14px;padding:10px;text-align:center">'+
      '<img id="spB6DimImg" src="'+url+'" alt="'+esc(f.name)+'" style="max-width:100%;max-height:46vh;border-radius:8px"></div>'+
      '<table class="spb6-table" id="spB6DimTable">'+rows.map(function(r){return "<tr><th>"+r[0]+"</th><td>"+r[1]+"</td></tr>";}).join("")+"</table>";
    if(exRows.length)
      html+='<h3 style="margin:14px 0 4px">Camera / EXIF details</h3><table class="spb6-table" id="spB6ExifTable">'+
        exRows.map(function(r){return "<tr><th>"+r[0]+"</th><td>"+r[1]+"</td></tr>";}).join("")+"</table>";
    else
      html+='<p class="spb6-note" id="spB6NoExif">No EXIF camera data in this file — normal for screenshots, downloads and chat-app exports.'+
        (meta.hasXmp?" It does carry XMP metadata.":"")+"</p>";
    html+='<div class="spb6-row"><button type="button" class="act2" id="spB6CopyReport">Copy this report</button></div>';
    b42Result(html);
    var host=$("fileResult");
    if(host)host.appendChild(spB6CrossLinks(f,w,h));
    var report=rows.concat(exRows).map(function(r){
      var d=document.createElement("div");d.innerHTML=r[1];return r[0]+": "+d.textContent;}).join("\n");
    var cb=$("spB6CopyReport");
    if(cb)cb.addEventListener("click",function(){
      function done(){cb.textContent="Copied ✓";setTimeout(function(){cb.textContent="Copy this report";},1600);}
      if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(report).then(done,function(){});
    });
    spImgResult({slot:"file",file:f,noDl:true,keepPreview:true,carryBlob:f,carryName:f.name,
      againLabel:"Check another image",
      title:w+" × "+h+" px — "+f.name,
      lines:[esc(f.name)+" · "+w+"×"+h+" px · "+fmtBytes(f.size)+" · "+esc(sniffed)+
        (meta.dpiX?" · "+meta.dpiX+" DPI tag":" · no DPI tag")+
        (ex&&(ex.make||ex.model)?" · "+esc([ex.make,ex.model].filter(Boolean).join(" ")):"")+
        ". Full readout, preview and next steps below. Nothing was uploaded."]});
    fileMsg("Done — details above, read on your device.",true);
  }).catch(function(e){fileBusy(false);fileMsg(e.message||String(e),false);});
}
/* ---- img-viewer: true zoom %, 100%, rotate view, pan, fullscreen ---- */
function spB6Viewer(f){
  spB6Css();fileBusy(true);fileMsg("Opening the image on your device…",true);
  Promise.all([b42LoadImage(f),spB6Meta(f)]).then(function(rs){
    var img=rs[0].img,url=rs[0].url,meta=rs[1];
    fileBusy(false);
    var nw=img.width,nh=img.height;
    b42Result(
      '<p class="mono" id="spB6VwBar" style="font-size:.9rem;margin:4px 0">'+esc(f.name)+" · "+nw+"×"+nh+" px · "+fmtBytes(f.size)+
        " · "+esc(meta.format||spImgFormat(f)||"image")+(meta.dpiX?" · "+meta.dpiX+" DPI tag":"")+"</p>"+
      '<div class="spb6-row" role="group" aria-label="Viewer controls">'+
        '<button type="button" class="act2" id="vwOut">− Zoom out</button>'+
        '<span class="mono" id="vwPct" style="font-size:.95rem;font-weight:800;min-width:64px;text-align:center">fit</span>'+
        '<button type="button" class="act2" id="vwIn">+ Zoom in</button>'+
        '<button type="button" class="act2" id="vwFit">Fit</button>'+
        '<button type="button" class="act2" id="vw100">100%</button>'+
        '<button type="button" class="act2" id="vwRot">⟳ Rotate view</button>'+
        '<button type="button" class="act2" id="vwFull">⛶ Fullscreen</button></div>'+
      '<div class="spb6-stage" id="vwStage" tabindex="0" aria-label="Image stage. Plus and minus zoom, 0 fits, 1 is 100 percent, R rotates, F fullscreen. Drag to pan when zoomed.">'+
        '<div id="vwBox" style="position:relative;margin:0 auto">'+
        '<img id="vwImg" src="'+url+'" alt="'+esc(f.name)+'" draggable="false" style="position:absolute;left:50%;top:50%;max-width:none"></div></div>'+
      '<p class="spb6-note">Zoom % is against the image’s real pixels ('+nw+'×'+nh+'). Drag inside the frame to pan when zoomed. '+
        'Rotate only turns this view — the file is unchanged. Keys: + − 0 1 R F.</p>');
    var stage=$("vwStage"),box=$("vwBox"),imgEl=$("vwImg"),pct=$("vwPct");
    var rot=0,scale=null,fitMode=true;
    function fitScale(){
      var avail=Math.max(120,(stage.clientWidth||640)-4);
      var dispW=(rot%180===0)?nw:nh;
      return Math.min(1,avail/dispW);
    }
    function apply(){
      if(fitMode||scale==null)scale=fitScale();
      scale=Math.max(0.02,Math.min(8,scale));
      var dw=Math.round(nw*scale),dh=Math.round(nh*scale);
      var bw=(rot%180===0)?dw:dh,bh=(rot%180===0)?dh:dw;
      box.style.width=bw+"px";box.style.height=bh+"px";
      imgEl.style.width=dw+"px";imgEl.style.height=dh+"px";
      imgEl.style.transform="translate(-50%,-50%) rotate("+rot+"deg)";
      pct.textContent=Math.round(scale*100)+"%"+(fitMode?" (fit)":"");
      stage.style.cursor=(bw>stage.clientWidth||bh>stage.clientHeight)?"grab":"default";
    }
    function zoomBy(k){
      if(fitMode){scale=fitScale();fitMode=false;}
      scale=Math.max(0.02,Math.min(8,scale*k));apply();
    }
    $("vwIn").addEventListener("click",function(){zoomBy(1.3);});
    $("vwOut").addEventListener("click",function(){zoomBy(1/1.3);});
    $("vwFit").addEventListener("click",function(){fitMode=true;apply();});
    $("vw100").addEventListener("click",function(){fitMode=false;scale=1;apply();});
    $("vwRot").addEventListener("click",function(){rot=(rot+90)%360;apply();});
    $("vwFull").addEventListener("click",function(){
      if(document.fullscreenElement)document.exitFullscreen();
      else if(stage.requestFullscreen)stage.requestFullscreen();
    });
    document.addEventListener("fullscreenchange",function(){setTimeout(apply,60);});
    window.addEventListener("resize",function(){if(fitMode)apply();});
    stage.addEventListener("keydown",function(e){
      if(e.key==="+"||e.key==="="){zoomBy(1.3);e.preventDefault();}
      else if(e.key==="-"){zoomBy(1/1.3);e.preventDefault();}
      else if(e.key==="0"){fitMode=true;apply();e.preventDefault();}
      else if(e.key==="1"){fitMode=false;scale=1;apply();e.preventDefault();}
      else if(e.key==="r"||e.key==="R"){rot=(rot+90)%360;apply();e.preventDefault();}
      else if(e.key==="f"||e.key==="F"){$("vwFull").click();e.preventDefault();}
    });
    var pan=null;
    stage.addEventListener("pointerdown",function(e){
      if(stage.scrollWidth<=stage.clientWidth&&stage.scrollHeight<=stage.clientHeight)return;
      pan={x:e.clientX,y:e.clientY,sl:stage.scrollLeft,st:stage.scrollTop};
      try{stage.setPointerCapture(e.pointerId);}catch(err){}stage.style.cursor="grabbing";
    });
    stage.addEventListener("pointermove",function(e){
      if(!pan)return;
      stage.scrollLeft=pan.sl-(e.clientX-pan.x);
      stage.scrollTop=pan.st-(e.clientY-pan.y);
    });
    ["pointerup","pointercancel"].forEach(function(ev){
      stage.addEventListener(ev,function(){pan=null;apply();});
    });
    apply();
    spImgResult({slot:"file",file:f,noDl:true,keepPreview:true,carryBlob:f,carryName:f.name,
      againLabel:"View another image",
      title:f.name+" — "+nw+"×"+nh,
      lines:[esc(f.name)+" · "+nw+"×"+nh+" px · "+fmtBytes(f.size)+" · "+esc(meta.format||spImgFormat(f)||"image")+
        ". Shown from your device only — zoom, rotate-view and fullscreen above; the file itself is unchanged."]});
    fileMsg("Done — viewing locally.",true);
  }).catch(function(e){fileBusy(false);fileMsg(e.message||String(e),false);});
}
/* ---- img-compare: slider + side-by-side + difference, honest threshold ---- */
function spB6Compare(files){
  spB6Css();
  if(files.length<2){fileMsg("Choose two images: the original first, then the edited version.",false);return;}
  var extra=files.slice(2);
  var threshEl=$("spB6Thresh");
  var threshold=threshEl?Math.max(0,Math.min(64,parseInt(threshEl.value,10)||8)):8;
  fileBusy(true);fileMsg("Comparing on your device…",true);
  Promise.all([b42LoadImage(files[0]),b42LoadImage(files[1])]).then(function(rs){
    var a=rs[0].img,b=rs[1].img;
    var W=Math.max(a.width,b.width),H=Math.max(a.height,b.height);
    var scaledNote="";
    var cap=6000;
    if(Math.max(W,H)>cap){
      var k=cap/Math.max(W,H);
      scaledNote=" Compared at "+Math.round(W*k)+"×"+Math.round(H*k)+" (scaled down from "+W+"×"+H+" so the comparison stays fast).";
      W=Math.round(W*k);H=Math.round(H*k);
    }
    function flat(img){
      var cv=document.createElement("canvas");cv.width=W;cv.height=H;
      var cx=cv.getContext("2d",{willReadFrequently:true});
      cx.fillStyle="#fff";cx.fillRect(0,0,W,H);cx.drawImage(img,0,0,W,H);
      return cx.getImageData(0,0,W,H).data;
    }
    var da=flat(a),db=flat(b);
    var diffs=new Uint8Array(W*H),sum=0;
    for(var i=0,p=0;i<da.length;i+=4,p++){
      var m=(Math.abs(da[i]-db[i])+Math.abs(da[i+1]-db[i+1])+Math.abs(da[i+2]-db[i+2]))/3;
      diffs[p]=Math.round(m);sum+=m;
    }
    var mean=(sum/(W*H)).toFixed(2);
    var alphaA=(typeof spAlphaOf==="function")&&spAlphaOf(files[0],a);
    var alphaB=(typeof spAlphaOf==="function")&&spAlphaOf(files[1],b);
    var sizeNote=(a.width!==b.width||a.height!==b.height)?
      "The images are different sizes ("+a.width+"×"+a.height+" vs "+b.width+"×"+b.height+"), so both were stretched to "+W+"×"+H+" for the comparison — size differences alone will light up the difference view.":"";
    var alphaNote=(alphaA||alphaB)?"Transparency was flattened onto white before comparing.":"";
    function pctAt(t){
      var d=0;for(var j=0;j<diffs.length;j++)if(diffs[j]>t)d++;
      return d/(W*H)*100;
    }
    var cvD=document.createElement("canvas");cvD.width=W;cvD.height=H;
    function drawDiff(t){
      var cx=cvD.getContext("2d"),id=cx.createImageData(W,H);
      for(var j=0;j<diffs.length;j++){
        var m=diffs[j],o=j*4;
        if(m>t){id.data[o]=Math.min(255,60+m*3);id.data[o+1]=40;id.data[o+2]=60;}
        else{id.data[o]=24;id.data[o+1]=24;id.data[o+2]=24;}
        id.data[o+3]=255;
      }
      cx.putImageData(id,0,0);
    }
    drawDiff(threshold);
    var cvS=document.createElement("canvas");cvS.width=W*2+12;cvS.height=H;
    var cxS=cvS.getContext("2d");
    cxS.fillStyle="#ffffff";cxS.fillRect(0,0,cvS.width,H);
    cxS.drawImage(a,0,0,W,H);cxS.drawImage(b,W+12,0,W,H);
    fileBusy(false);
    var pct=pctAt(threshold);
    var warnHtml=extra.length?'<div class="spb6-warn" id="spB6ExtraWarn"><b>Only the first two images were compared.</b> '+
      extra.length+" extra file"+(extra.length===1?" was":"s were")+" not used: "+esc(extra.map(function(f){return f.name;}).join(", "))+
      ". Remove files from the queue above to compare a different pair.</div>":"";
    b42Result(warnHtml+
      '<p class="mono" id="spB6CmpHead" style="font-size:.92rem"></p>'+
      '<div class="spb6-row" role="group" aria-label="Comparison view">'+
        '<button type="button" class="act2" data-cmp-view="slider">Before / after slider</button>'+
        '<button type="button" class="act2" data-cmp-view="side">Side by side</button>'+
        '<button type="button" class="act2" data-cmp-view="diff">Difference</button></div>'+
      '<div id="spB6CmpSlider" class="spb6-cmp" style="aspect-ratio:'+W+"/"+H+'">'+
        '<img src="'+rs[1].url+'" alt="Edited: '+esc(files[1].name)+'">'+
        '<div class="spb6-top" id="spB6CmpTop"><img src="'+rs[0].url+'" alt="Original: '+esc(files[0].name)+'"></div>'+
        '<span class="spb6-tag" style="left:8px">Original · '+esc(files[0].name)+'</span>'+
        '<span class="spb6-tag" style="right:8px">Edited · '+esc(files[1].name)+'</span>'+
        '<div class="spb6-handle" id="spB6CmpHandle"></div></div>'+
      '<div class="spb6-row"><label for="spB6CmpRange" style="font-weight:700;font-size:.88rem">Slider</label>'+
        '<input type="range" id="spB6CmpRange" min="0" max="100" value="50" style="flex:1 1 200px" aria-label="Before after slider position"></div>'+
      '<div id="spB6CmpSide" hidden></div>'+
      '<div id="spB6CmpDiff" hidden></div>'+
      '<div class="spb6-row"><label for="spB6ThreshResult" style="font-weight:700;font-size:.88rem">Count a pixel as changed when its average colour shift is over</label>'+
        '<input type="range" id="spB6ThreshResult" min="0" max="64" step="1" value="'+threshold+'" style="flex:1 1 160px">'+
        '<span class="mono" id="spB6ThreshVal">'+threshold+" / 255</span></div>"+
      '<p class="spb6-note">The threshold ignores tiny re-save noise. At 0, even a one-step colour change counts; '+
        'the default 8 matches what most people can see. The percentage and the difference view update as you move it.</p>'+
      '<div class="spb6-row">'+
        '<button type="button" class="act2" id="spB6DlDiff">Download difference image</button>'+
        '<button type="button" class="act2" id="spB6DlSlider">Download slider view</button></div>');
    function head(){
      var el=$("spB6CmpHead");
      if(el)el.textContent="Pixels changed: "+pctAt(threshold).toFixed(2)+"% (threshold over "+threshold+
        "/255) · mean absolute difference: "+mean+" / 255 · compared at "+W+"×"+H;
    }
    head();
    var sideHost=$("spB6CmpSide"),diffHost=$("spB6CmpDiff");
    cvS.style.width="100%";cvS.style.borderRadius="12px";cvS.style.border="2px solid var(--ink)";
    cvD.style.width="100%";cvD.style.borderRadius="12px";cvD.style.border="2px solid var(--ink)";
    sideHost.appendChild(cvS);diffHost.appendChild(cvD);
    Array.prototype.forEach.call(document.querySelectorAll("[data-cmp-view]"),function(btn){
      btn.addEventListener("click",function(){
        var v=btn.getAttribute("data-cmp-view");
        $("spB6CmpSlider").hidden=v!=="slider";
        document.querySelector("#spB6CmpRange").parentNode.hidden=v!=="slider";
        sideHost.hidden=v!=="side";diffHost.hidden=v!=="diff";
      });
    });
    var slider=$("spB6CmpSlider"),top=$("spB6CmpTop"),handle=$("spB6CmpHandle"),range=$("spB6CmpRange");
    function setSlider(pctPos){
      pctPos=Math.max(0,Math.min(100,pctPos));
      top.style.clipPath="inset(0 "+(100-pctPos)+"% 0 0)";
      handle.style.left=pctPos+"%";
      range.value=Math.round(pctPos);
      slider.dataset.pos=pctPos;
    }
    setSlider(50);
    range.addEventListener("input",function(){setSlider(parseFloat(range.value));});
    var dragging=false;
    function sliderFromEvent(e){
      var r=slider.getBoundingClientRect();
      setSlider((e.clientX-r.left)/r.width*100);
    }
    slider.addEventListener("pointerdown",function(e){dragging=true;try{slider.setPointerCapture(e.pointerId);}catch(err){}sliderFromEvent(e);});
    slider.addEventListener("pointermove",function(e){if(dragging)sliderFromEvent(e);});
    ["pointerup","pointercancel"].forEach(function(ev){slider.addEventListener(ev,function(){dragging=false;});});
    var tr=$("spB6ThreshResult");
    tr.addEventListener("input",function(){
      threshold=parseInt(tr.value,10)||0;
      $("spB6ThreshVal").textContent=threshold+" / 255";
      var pre=$("spB6Thresh");if(pre)pre.value=threshold;
      var preVal=$("spB6ThreshPreVal");if(preVal)preVal.textContent=threshold+" / 255";
      drawDiff(threshold);head();
    });
    $("spB6DlDiff").addEventListener("click",function(){
      cvD.toBlob(function(blob){
        if(blob&&typeof dlBlob==="function")dlBlob(blob,spConvName(files[1],"png","difference"));
      },"image/png");
    });
    $("spB6DlSlider").addEventListener("click",function(){
      var pos=parseFloat(slider.dataset.pos||"50")/100;
      var cv=document.createElement("canvas");cv.width=W;cv.height=H;
      var cx=cv.getContext("2d");
      cx.fillStyle="#fff";cx.fillRect(0,0,W,H);
      cx.drawImage(b,0,0,W,H);
      cx.save();cx.beginPath();cx.rect(0,0,W*pos,H);cx.clip();
      cx.drawImage(a,0,0,W,H);cx.restore();
      cx.fillStyle="#161616";cx.fillRect(Math.max(0,W*pos-1),0,3,H);
      cv.toBlob(function(blob){
        if(blob&&typeof dlBlob==="function")dlBlob(blob,spConvName(files[1],"png","before-after"));
      },"image/png");
    });
    cvS.toBlob(function(blob){
      var outName=spConvName(files[1],"png","compared");
      var lines=["Original: "+esc(files[0].name)+" · "+a.width+"×"+a.height+" · "+fmtBytes(files[0].size)+
          ". Edited: "+esc(files[1].name)+" · "+b.width+"×"+b.height+" · "+fmtBytes(files[1].size)+".",
        "Compared at "+W+"×"+H+scaledNote+" Pixels changed: "+pct.toFixed(2)+"% at a threshold of over "+threshold+
          "/255 average colour shift; mean absolute difference "+mean+" / 255. Drag the slider above, or switch to side-by-side / difference. "+
          "The side-by-side image ("+outName+") is staged on the Download bar."];
      if(sizeNote)lines.push(esc(sizeNote));
      if(alphaNote)lines.push(esc(alphaNote));
      if(extra.length)lines.push("<b>Not compared:</b> "+esc(extra.map(function(f){return f.name;}).join(", "))+
        " — compare uses the first two files only.");
      spImgResult({slot:"file",file:files[1],blob:blob,name:outName,keepPreview:true,
        carryBlob:files[1],carryName:files[1].name,againLabel:"Compare another pair",
        title:"Compared — "+pct.toFixed(2)+"% of pixels changed",
        lines:lines});
    },"image/png");
    fileMsg("Done — compared locally. Drag the slider to see before and after.",true);
  }).catch(function(e){fileBusy(false);fileMsg(e.message||String(e),false);});
}
/* ---- print-size panel (target sheet + validation UI) ---- */
var SP_B6_SHEETS={"A3":[297,420],"A4":[210,297],"A5":[148,210],"Letter":[215.9,279.4],
  "Legal":[215.9,355.6],"Tabloid":[279.4,431.8],"Photo 4×6 in":[101.6,152.4],
  "Photo 5×7 in":[127,177.8],"Photo 8×10 in":[203.2,254]};
function spB6PrintInit(){
  spB6Css();
  var ex=$("toolExtras");if(!ex||document.getElementById("spB6Print"))return;
  var wrap=document.createElement("div");wrap.id="spB6Print";
  var opts=Object.keys(SP_B6_SHEETS).map(function(k){
    return '<option value="'+k+'"'+(k==="A4"?" selected":"")+">"+k+" ("+SP_B6_SHEETS[k][0]+" × "+SP_B6_SHEETS[k][1]+" mm)</option>";
  }).join("");
  wrap.innerHTML=
    '<div class="spb6-fields">'+
    '<div><label for="psW">Pixel width</label><input type="number" id="psW" min="1" step="1" value="3000"></div>'+
    '<div><label for="psH">Pixel height</label><input type="number" id="psH" min="1" step="1" value="2000"></div>'+
    '<div><label for="psSheet">Target sheet</label><select id="psSheet">'+opts+"</select></div>"+
    '<div><label for="psMargin">Margin each side (mm)</label><input type="number" id="psMargin" min="0" max="50" step="1" value="10"></div>'+
    '<div><label for="psDpi">Target DPI</label><select id="psDpi">'+
      '<option value="72">72 (screen)</option><option value="150">150 (poster)</option>'+
      '<option value="200">200 (good)</option><option value="300" selected>300 (photo quality)</option></select></div></div>'+
    '<p class="spb6-note">Whole pixels only. The answer below shows the print size at 300 / 150 / 72 DPI, '+
    'whether this image fits the target sheet inside your margins (the sheet is turned whichever way fits better), '+
    'the effective DPI when fitted, and the pixels that sheet needs at your target DPI. '+
    'Have the actual image? <button type="button" class="act2" id="spB6ToDims">Read its pixels in Image Dimensions →</button> '+
    '<button type="button" class="act2" id="spB6ToResize">Resize an image →</button></p>';
  ex.appendChild(wrap);
  function sync(fromPanel){
    var ti=$("toolInput");if(!ti)return;
    if(fromPanel){
      ti.value=[$("psW").value,$("psH").value,$("psSheet").value,$("psMargin").value,$("psDpi").value].join(" | ");
      ti.dispatchEvent(new Event("input",{bubbles:true}));
    }else{
      var p=ti.value.split("|").map(function(x){return x.trim();});
      if(p[0])$("psW").value=p[0];
      if(p[1])$("psH").value=p[1];
      if(p[2]&&SP_B6_SHEETS[p[2]])$("psSheet").value=p[2];
      if(p[3])$("psMargin").value=p[3];
      if(p[4])$("psDpi").value=p[4];
    }
  }
  ["psW","psH","psSheet","psMargin","psDpi"].forEach(function(id){
    var e=$(id);if(e)e.addEventListener("input",function(){sync(true);});
    if(e)e.addEventListener("change",function(){sync(true);});
  });
  var ti=$("toolInput");
  if(ti&&!ti.__spB6Print){ti.__spB6Print=1;ti.addEventListener("input",function(){sync(false);});}
  sync(false);
  var d=$("spB6ToDims");if(d)d.addEventListener("click",function(){gotoTool("img-dimensions");});
  var r=$("spB6ToResize");if(r)r.addEventListener("click",function(){gotoTool("image-resize");});
}
/* ---- compare pre-run options + 3rd-file warning ---- */
function spB6CompareInit(){
  spB6Css();
  var fo=$("fileOpts");if(!fo)return;
  if(!document.getElementById("spB6Thresh")){
    var wrap=document.createElement("div");wrap.id="spB6CompareOpts";
    wrap.innerHTML='<div class="spb6-row"><label for="spB6Thresh" style="font-weight:700;font-size:.88rem">'+
      'Count a pixel as changed when its average colour shift is over</label>'+
      '<input type="range" id="spB6Thresh" min="0" max="64" step="1" value="8" style="flex:1 1 160px">'+
      '<span class="mono" id="spB6ThreshPreVal">8 / 255</span></div>'+
      '<p class="spb6-note" id="spB6CompareNote">Pick exactly two images — original first, edited second. '+
      'Different sizes are stretched to match (the result restates this), and transparency is flattened onto white.</p>';
    fo.appendChild(wrap);
    $("spB6Thresh").addEventListener("input",function(){
      $("spB6ThreshPreVal").textContent=this.value+" / 255";
    });
  }
  function upd(){
    var fi=$("fileIn"),note=$("spB6CompareNote");if(!fi||!note)return;
    var files=(window.__FQ&&__FQ.toolId==="img-compare")?__FQ.files:dzFiles(fi);
    if(files.length>2){
      note.innerHTML="<b>Only the first two will be compared:</b> "+esc(files[0].name)+" vs "+esc(files[1].name)+
        ". Not used: "+esc(files.slice(2).map(function(f){return f.name;}).join(", "))+
        " — remove files from the queue to compare a different pair.";
    }else if(files.length===2){
      note.innerHTML="Comparing <b>"+esc(files[0].name)+"</b> (original) with <b>"+esc(files[1].name)+"</b> (edited). "+
        "Different sizes are stretched to match, and transparency is flattened onto white — the result restates both.";
    }
  }
  var fi=$("fileIn");
  if(fi&&!fi.__spB6Cmp){fi.__spB6Cmp=1;fi.addEventListener("change",function(){setTimeout(upd,80);});}
  upd();
}
function spB6Init(){
  if(!activeTool)return;
  if(activeTool.id==="print-size")spB6PrintInit();
  if(activeTool.id==="img-compare")spB6CompareInit();
}

//# sourceMappingURL=app-part-10.js.map
