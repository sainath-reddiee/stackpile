"use strict";
var TOOL_DOCS=window.TOOL_DOCS||{};

/* ---------- Data & Formats and Data Engineering generators ---------- */
TOOL_DOCS["csv-sql"]={
 lead:"Turn CSV rows into one INSERT statement per row, using the header as the column list. Useful for seed data, test fixtures and small warehouse loads.",
 steps:["Paste CSV with a header row and at least one data row.","Set Table name (default my_table).","Press Run and copy the INSERT statements."],
 tips:["Quote-heavy fields are fine: the parser follows standard CSV quoting.","For anything over a few thousand rows use COPY or a stage load instead of INSERTs."],
 traps:["Empty cells become NULL and anything that looks like a plain number is written unquoted, so digit-only values such as 00123 lose their leading zeros if the target column is numeric and are not quoted. Check ID-like columns.","Column and table names are written as typed. Quote reserved words yourself."],
 cheat:[{t:"How values are written",c:["CSV cell","SQL output"],r:[["(empty)","NULL"],["42","42"],["-3.5","-3.5"],["O'Neil","'O''Neil'"],["2026-12-01","'2026-12-01'"]]}],
 faq:[["Does it create the table?","No. It only writes INSERT statements. Use JSON to SQL if you also need CREATE TABLE."]],
 related:["json-sql","csv-json","sql-insert-convert","csv-profile"]
};
TOOL_DOCS["json-sql"]={
 lead:"Convert a JSON object or array of records into CREATE TABLE and INSERT statements for PostgreSQL, MySQL, SQLite, SQL Server or Snowflake. Nested objects are flattened and column types are inferred across all rows.",
 steps:["Paste a JSON object or an array of records.","Set the table name and pick a dialect.","Tick the parts you want: CREATE TABLE, INSERT rows, DROP TABLE IF EXISTS, multi-row INSERT.","Press Run and copy the SQL."],
 tips:["Leave Flatten nested objects on to get customer_name from customer.name.","Multi-row INSERT groups up to 100 rows per statement, which loads faster than one row each."],
 traps:["INSERT rows is off by default, so you get only CREATE TABLE until you tick it.","Inferred types come from your sample. Review them before running against a real schema."],
 cheat:[{t:"Options",c:["Option","Effect"],r:[["Flatten nested objects","customer.name becomes customer_name"],["CREATE TABLE","Emit DDL with inferred types"],["INSERT rows","Emit data statements"],["Multi-row INSERT","100 rows per statement"],["DROP TABLE IF EXISTS first","Prepend a drop for reruns"]]},
  {t:"Dialects",c:["Dialect","Select value"],r:[["PostgreSQL","postgres"],["MySQL","mysql"],["SQLite","sqlite"],["SQL Server","sqlserver"],["Snowflake","snowflake"]]}],
 faq:[["Is my JSON uploaded?","No. The conversion runs in your browser."]],
 related:["json-sql-insert","json-ddl","csv-sql","json-schema"]
};
TOOL_DOCS["xml-format"]={
 lead:"Re-indent XML with two spaces per level so configs, SOAP payloads and RSS feeds can be read at a glance.",
 steps:["Paste XML into Input.","Press Run.","Copy the indented result."],
 tips:["Use it before diffing two XML files so layout differences disappear."],
 traps:["It is a text indenter, not a parser. It does not validate the XML, so use the XML validator to catch errors.","Whitespace between tags is removed first, which can change mixed-content text."],
 cheat:[{t:"Node handling",c:["Node","Indent effect"],r:[["<a>","opens a level"],["</a>","closes a level"],["<a/>","no level change"],["<?xml ...?>","no level change"],["<!-- note -->","no level change"]]}],
 faq:[["Can it minify?","Use XML Minify for the reverse operation."]],
 related:["xml-minify","xml-validator","xml-json","xml-xpath"]
};
TOOL_DOCS["snowflake-cost"]={
 lead:"Estimate a monthly Snowflake bill from edition, cloud and region, warehouse size and runtime, storage, serverless features, data transfer and AI credits. Simple mode asks business questions, Technical mode exposes every control.",
 steps:["Choose Mode, Edition and Cloud and region to set the per-credit price.","In Simple mode enter data size, queries per day, seconds per query and workdays. In Technical mode set warehouse size, generation, clusters and hours.","Add storage, serverless features, transfer and AI credits as needed.","Apply any capacity contract discount and read the monthly total."],
 tips:["Start in Simple mode for a quick figure, then switch to Technical to tune size and runtime.","Treat the result as an estimate and compare it with your actual account usage."],
 traps:["Gen2 warehouses top out at 4X-Large. The tool asks you to pick a smaller size or another generation.","Simple mode bills each query at a 60 second minimum plus 25% idle time before auto-suspend, which can overstate very short queries."],
 cheat:[{t:"Credits per hour by size",c:["Size","Credits/hr"],r:[["X-Small","1"],["Small","2"],["Medium","4"],["Large","8"],["X-Large","16"],["2X-Large","32"],["3X-Large","64"]]},
  {t:"Serverless multipliers used",c:["Feature","Multiplier"],r:[["Automatic clustering","2x"],["Materialized view upkeep","2x"],["Search optimization","2x"],["Replication","2x"],["Query acceleration","1x"],["Serverless tasks","0.9x"],["Serverless tasks, Flex","0.5x"]]}],
 faq:[["Where do the prices come from?","From Snowflake's Service Consumption Table effective December 7, 2026, as stated in the tool. Verify against your contract."]],
 related:["snowflake-sizer","cost-per-query","file-cost-analysis","warehouse-compare"]
};
TOOL_DOCS["json-schema"]={
 lead:"Infer a JSON Schema (draft 2020-12) from a sample payload, with types, nested properties and a required list. Good for starting an API contract or landing validation.",
 steps:["Paste a JSON object, or an array of records.","Press Run.","Copy the schema and tighten it by hand."],
 tips:["Pass an array and the first record is used as the model, so make it a representative one."],
 traps:["Every key present in the sample is marked required, even if it is optional in reality.","Arrays take their item type from the first element only, so mixed arrays are under-described.","The sample cannot reveal formats, enums, ranges or patterns. Add those yourself."],
 cheat:[{t:"Type mapping",c:["JSON value","Schema type"],r:[["42","integer"],["249.5","number"],["\"text\"","string"],["true","boolean"],["null","null"],["[1,2]","array"],["{\"a\":1}","object"]]}],
 faq:[["Can I validate data against the result?","Yes, use JSON Schema Validator."]],
 related:["json-schema-validate","json-validate","json-types","json-ddl"]
};
TOOL_DOCS["csv-profile"]={
 lead:"Profile a CSV in your browser: row count, column count and, per column, null count, distinct values, min and max for numeric columns, or an example value for text.",
 steps:["Paste CSV with a header row.","Press Run.","Read the per-column lines and look for unexpected nulls or distinct counts."],
 tips:["Run it first on any newly landed file to spot empty columns and suspected keys (distinct equals rows)."],
 traps:["Only empty strings count as null. Placeholders such as NULL, N/A or - are counted as values.","A column is treated as numeric only if every non-empty value parses as a number."],
 cheat:[{t:"Output fields",c:["Field","Meaning"],r:[["Rows","Data rows, header excluded"],["nulls a/b","Empty cells out of total"],["distinct","Unique non-empty values"],["min / max","Shown for fully numeric columns"],["e.g.","First non-empty value for text columns"]]}],
 faq:[["How do I find duplicate rows?","Use CSV Dedupe and Clean, which reports kept rows against the total."]],
 related:["csv-dedupe","csv-validate","csv-studio","csv-charts"]
};
TOOL_DOCS["csv-dedupe"]={
 lead:"Trim whitespace in every cell, drop empty rows and remove exact duplicate rows from a CSV before it reaches a warehouse.",
 steps:["Paste CSV including the header.","Press Run.","Copy the cleaned CSV. The last line reports rows kept out of the total."],
 tips:["The first occurrence of a duplicate is kept, so row order is preserved."],
 traps:["Rows are compared after trimming, so ' Asha ' and 'Asha' count as the same row.","Only whole-row duplicates are removed. Two rows with the same ID but different values both stay.","The trailing '-- kept ...' summary line must be removed before loading the file."],
 cheat:[{t:"What is removed",c:["Case","Result"],r:[["Leading or trailing spaces","Trimmed"],["Row with all cells empty","Dropped"],["Identical row seen earlier","Dropped"],["Header row","Always kept"]]}],
 faq:[["Is matching case sensitive?","Yes. Asha and asha are different values."]],
 related:["csv-profile","csv-format","csv-validate","sql-dedupe"]
};
TOOL_DOCS["data-mask"]={
 lead:"Mask emails, long digit strings and similar identifiers in pasted text so logs and samples can be shared. It runs locally, so the original text stays in the tab.",
 steps:["Paste the text to share.","Press Run.","Copy the masked text and review it before sending."],
 tips:["Always read the output once. Pattern masking is a safety net, not a guarantee."],
 traps:["Only these patterns are masked: emails (kept first letter and domain), 12 to 19 digit numbers (last four kept) and 10 digit numbers. Names, addresses and other formats are not masked.","Masked values are partial, not hashed or tokenised, so they are not reversible but can still be identifying."],
 cheat:[{t:"Masking rules",c:["Input","Output shape"],r:[["asha@example.com","a***@example.com"],["4111111111111111","************1111"],["1234567890","**********"]]}],
 faq:[["What if I need names or addresses masked?","Try PII Scan and Mask, which scans for more patterns."]],
 related:["pii-scan-mask","pii-classifier","secret-scanner","ai-shield"]
};
TOOL_DOCS["dbt-model"]={
 lead:"Generate a dbt model with a config block, a source CTE and a renamed CTE listing your columns. Give it table: columns, or paste a CREATE TABLE statement and the columns are read from the DDL.",
 steps:["Enter 'table: col1, col2' or paste CREATE TABLE DDL.","Pick Materialization: table, view or incremental.","Press Run and save the SQL as models/<name>.sql."],
 tips:["Edit the source name raw to match your sources.yml before running dbt."],
 traps:["The source is hardcoded as source('raw', '<table>'). Update it to match your project.","Choosing incremental only sets the config. It does not add an is_incremental() filter or a unique_key."],
 cheat:[{t:"Input formats",c:["Input","Example"],r:[["Short form","orders: order_id, customer_id, total"],["DDL","CREATE TABLE orders (order_id int, total numeric)"]]},
  {t:"Materializations",c:["Value","Builds"],r:[["table","Rebuilt table each run"],["view","A view, no data stored"],["incremental","Appends or merges new rows"]]}],
 faq:[["Are constraint lines in DDL treated as columns?","No. Lines starting with primary, foreign, unique, check, constraint or key are skipped."]],
 related:["dbt-schema","dbt-tests","dbt-ci","incremental-gen"]
};
TOOL_DOCS["dbt-schema"]={
 lead:"Generate a dbt schema.yml scaffold for one model from 'model: col1, col2', with descriptions and starter tests.",
 steps:["Enter the model name, a colon and a comma separated column list.","Press Run.","Paste the YAML into your models folder and fill in descriptions."],
 tips:["Put the primary key first so it gets the unique and not_null tests."],
 traps:["Only the first column gets unique plus not_null. Columns ending in _id, or containing date, _on or _at, get not_null only.","Other columns get no tests, so add accepted_values or relationships tests yourself."],
 cheat:[{t:"Test rules applied",c:["Column","Tests added"],r:[["First column","unique, not_null"],["Ends with _id","not_null"],["Contains date, ends _on or _at","not_null"],["Anything else","none"]]}],
 faq:[["Which key do the tests use?","The generated key is data_tests, used by recent dbt versions. Older versions expect tests."]],
 related:["dbt-model","dbt-tests","soda-gen","dq-rule-gen"]
};
TOOL_DOCS["soda-gen"]={
 lead:"Generate SodaCL data quality checks for a table: row count, duplicates on the first column, missing values per column and a freshness check on a date column.",
 steps:["Enter 'table: col1, col2, col3'.","Press Run.","Save the output as a checks YAML file and run it with Soda."],
 tips:["List the key column first, since the duplicate check targets it."],
 traps:["A missing_count = 0 check is written for every column, which is strict. Relax it for optional columns.","Freshness is added only when a column name matches date, _on, _at or timestamp, and the 26h threshold is a default you should adjust."],
 cheat:[{t:"Checks produced",c:["Check","Meaning"],r:[["row_count > 0","Table is not empty"],["duplicate_count(col) = 0","No repeated key values"],["missing_count(col) = 0","No nulls in col"],["freshness(col) < 26h","Newest row is under 26 hours old"]]}],
 faq:[["Where do these checks run?","Soda Core or Soda Cloud reads them from a checks file against your configured data source."]],
 related:["dq-rule-gen","dq-sql-gen","ge-generator","dbt-schema"]
};
TOOL_DOCS["airflow-dag"]={
 lead:"Generate an Airflow DAG in Python with a schedule, two retries, catchup off and one PythonOperator task, from a single line of input.",
 steps:["Enter 'dag_id | cron | task_id'.","Press Run.","Save the file in your dags folder and replace the TODO body."],
 tips:["Use Airflow Validator on the result if you want a second look before deploying."],
 traps:["The cron field is used as the schedule as written, so an invalid expression fails only when Airflow parses the DAG.","start_date is fixed at 2026-01-01 and tags are set to data-platform. Edit both."],
 cheat:[{t:"Defaults generated",c:["Setting","Value"],r:[["retries","2"],["retry_delay","5 minutes"],["catchup","False"],["start_date","2026-01-01"],["operator","PythonOperator"]]},
  {t:"Cron fields",c:["Field","Range"],r:[["minute","0-59"],["hour","0-23"],["day of month","1-31"],["month","1-12"],["day of week","0-6"]]}],
 faq:[["Does the function receive the run date?","Yes. It prints context['ds'], the logical date as YYYY-MM-DD."]],
 related:["airflow-validator","cron-airflow","backfill-planner","docker-stack"]
};
TOOL_DOCS["api-pipeline"]={
 lead:"Generate a Python script that pulls a paginated REST API with retries and a watermark parameter, ready to wire into your warehouse or lake loader.",
 steps:["Enter 'base URL | watermark field' (field defaults to updated_at).","Press Run.","Replace the hardcoded watermark with state from your store and add the write step."],
 tips:["Persist the highest watermark value after a successful load, not before."],
 traps:["Pagination uses page and since query parameters. Change them if your API uses cursors or other names.","The script retries three times with exponential backoff (1 s, 2 s) and then raises.","It collects all rows in memory, so stream or batch very large sources."],
 cheat:[{t:"Generated behaviour",c:["Part","Detail"],r:[["Request timeout","30 seconds"],["Attempts per page","3"],["Backoff","2 ** attempt seconds"],["Result shape","list, or the results key of an object"],["Stop condition","empty page"]]}],
 faq:[["Does it write to a database?","No. It leaves a TODO where the load belongs."]],
 related:["airflow-dag","incremental-gen","backfill-planner","curl-python"]
};
TOOL_DOCS["pyspark-template"]={
 lead:"Generate a PySpark batch job that reads Parquet, keeps the latest row per key and writes partitioned Parquet to a target path.",
 steps:["Enter 'source | target | dedupe key | partition column'.","Press Run.","Save the script and run it with spark-submit."],
 tips:["Choose a partition column with low cardinality, such as a date."],
 traps:["The same column drives ordering for dedupe and the output partitioning.","The write mode is overwrite, which replaces everything at the target path."],
 cheat:[{t:"Generated steps",c:["Step","API"],r:[["Read","spark.read.parquet(source)"],["Dedupe","row_number() over partition by key, ordered desc"],["Write","mode('overwrite').partitionBy(col).parquet(target)"]]}],
 faq:[["Can I change the format?","Yes, edit the read and write calls, for example to Delta or Iceberg."]],
 related:["spark-partition","spark-sizing","iceberg-table","parquet-designer"]
};
TOOL_DOCS["kafka-config"]={
 lead:"Generate a Debezium PostgreSQL connector JSON for Kafka Connect from a database name, table list and topic prefix.",
 steps:["Enter 'database | schema.table, schema.table | topic_prefix'.","Press Run.","POST the JSON to your Kafka Connect REST endpoint after setting the host and credentials."],
 tips:["Keep the table list narrow to limit snapshot time and topic count."],
 traps:["PostgreSQL must run with wal_level = logical and the connector needs a replication slot.","database.hostname is the placeholder ${DB_HOST}. User, password and port are not included, so add them.","tombstones.on.delete is false and decimals are handled as double, which may lose precision."],
 cheat:[{t:"Key settings",c:["Property","Value"],r:[["plugin.name","pgoutput"],["slot.name","debezium_slot"],["snapshot.mode","initial"],["publication.autocreate.mode","filtered"],["topic.prefix","your third input"]]}],
 faq:[["What are topics named?","Debezium uses prefix.schema.table, for example orders_cdc.public.orders."]],
 related:["debezium-gen","kafka-topic","kafka-partitions","streaming-gen"]
};
TOOL_DOCS["iceberg-table"]={
 lead:"Generate an Apache Iceberg CREATE TABLE for Spark from 'table: col type, ...', with day partitioning on the first date or timestamp column.",
 steps:["Enter 'table: col type, col type'.","Press Run.","Run the statement in Spark after adjusting the catalog and namespace."],
 tips:["Name the partition source with date or timestamp in the column name so it is detected."],
 traps:["The table name is prefixed lake.analytics. Change it to your catalog and namespace.","Partitioning is days(column) only, and is omitted if no column name contains date or timestamp.","Properties set are format-version 2 and zstd Parquet compression."],
 cheat:[{t:"Iceberg partition transforms",c:["Transform","Use"],r:[["days(ts)","Daily partitions"],["months(ts)","Monthly partitions"],["hours(ts)","Hourly partitions"],["bucket(16, id)","Hash into 16 buckets"],["truncate(10, s)","Group by prefix or range"]]}],
 faq:[["Does it work with Snowflake?","The syntax is Spark SQL. Snowflake Iceberg tables use a different CREATE statement."]],
 related:["iceberg-maint","parquet-designer","partition-advisor","json-ddl"]
};
TOOL_DOCS["snowflake-merge"]={
 lead:"Generate a Snowflake MERGE that upserts a staging table into a target by key, updating matched rows and inserting new ones, so reruns do not duplicate data.",
 steps:["Enter 'target | staging | key | col1, col2, col3'.","Press Run.","Review and run the MERGE in Snowflake."],
 tips:["Include the key in the column list so the insert branch has it."],
 traps:["Only a single key column is supported in the ON clause.","If staging holds several rows for one key, MERGE may error or pick unpredictably. Dedupe staging first.","Deleted source rows are not handled. Use SCD2 Merge for history."],
 cheat:[{t:"Statement shape",c:["Clause","Action"],r:[["ON t.key = s.key","Match rows"],["WHEN MATCHED THEN UPDATE","Set all non-key columns"],["WHEN NOT MATCHED THEN INSERT","Add new rows"]]}],
 faq:[["Is it idempotent?","Yes for a deduplicated staging table, since rerunning updates the same rows."]],
 related:["scd2-merge","sql-dedupe","copy-into","incremental-gen"]
};
TOOL_DOCS["terraform-gen"]={
 lead:"Generate Terraform for a Snowflake database, a warehouse and a role from one line of input.",
 steps:["Enter 'DATABASE | WAREHOUSE | SIZE | ROLE'.","Press Run.","Add the output to your Terraform project with the Snowflake provider configured."],
 tips:["Run terraform plan first and check resource names against your naming standard."],
 traps:["Resource names are all this, so generate separate files or rename them for multiple objects.","The warehouse is set to auto_suspend 60, auto_resume true and initially suspended. No grants are created.","Resource type names such as snowflake_account_role depend on your provider version."],
 cheat:[{t:"Resources produced",c:["Resource","Setting"],r:[["snowflake_database","name"],["snowflake_warehouse","warehouse_size, auto_suspend 60"],["snowflake_account_role","name"]]}],
 faq:[["Which size values are valid?","Use Snowflake size names such as XSMALL, SMALL or MEDIUM, as your provider version expects."]],
 related:["snowflake-rbac","snowflake-sizer","docker-stack","gha-ci"]
};

TOOL_DOCS["csv-md"]={
 lead:"Convert CSV into a GitHub-flavoured Markdown table with a header separator row, ready for READMEs, pull requests and docs.",
 steps:["Paste CSV with the header as the first row.","Press Run.","Paste the table into your Markdown file."],
 tips:["Keep cells short. Wide tables render poorly in narrow viewers."],
 traps:["Pipe characters in cells are escaped as \\| but line breaks inside cells are not handled.","Alignment is not set. Every column uses a plain --- separator."],
 cheat:[{t:"Markdown table syntax",c:["Syntax","Meaning"],r:[["| a | b |","Header row"],["| --- | --- |","Separator row"],["| :--- | ---: |","Left and right aligned columns"],["| :---: |","Centered column"],["\\|","Literal pipe in a cell"]]}],
 faq:[["Can I go the other way?","Yes, use Markdown to CSV."]],
 related:["md-csv","md-table-template","csv-html","md-formatter"]
};
TOOL_DOCS["csv-html"]={
 lead:"Convert CSV into an HTML table with thead and tbody, escaping ampersands and angle brackets in cell text.",
 steps:["Paste CSV with a header row.","Press Run.","Copy the table markup into your page."],
 tips:["Add your own class or id to the table tag after copying, then style it with CSS."],
 traps:["Only & and < are escaped, so quotes inside cell text are left as they are.","The output has no attributes or styling, and the first row is always treated as the header."],
 cheat:[{t:"Output structure",c:["Tag","Holds"],r:[["<table>","Wrapper"],["<thead><tr><th>","Header cells"],["<tbody><tr><td>","Data cells"]]}],
 faq:[["Does it handle quoted commas?","Yes. Cells are parsed as standard CSV first."]],
 related:["csv-md","html-table-data","csv-json","html-format"]
};
TOOL_DOCS["json-xml"]={
 lead:"Convert JSON into XML with an XML declaration. The first top-level key becomes the root element and nested keys become child elements.",
 steps:["Paste a JSON object with a single top-level key, such as an order wrapper.","Press Run.","Copy the XML."],
 tips:["Wrap your data in one named key to control the root element name."],
 traps:["Only the first top-level key is used as the root. Other top-level keys are dropped.","Arrays repeat the parent tag for each item. There are no attributes, so XML attributes cannot be produced.","Keys that are not valid XML names are written as is."],
 cheat:[{t:"Mapping examples",c:["JSON","XML"],r:[["{\"a\":{\"b\":1}}","<a><b>1</b></a>"],["{\"a\":{\"b\":[1,2]}}","<a><b>1</b><b>2</b></a>"],["\"x & y\"","x &amp; y"],["null","<k>null</k>"]]}],
 faq:[["Can I convert back?","Use XML to JSON."]],
 related:["xml-json","json-format","xml-format","json-yaml"]
};
TOOL_DOCS["json-validate"]={
 lead:"Check whether text is valid JSON and see basic stats: top-level type, count of keys and items, maximum nesting depth and character count. Invalid input shows the parser's error message.",
 steps:["Paste JSON.","Press Run.","Read Valid or Invalid and the stats or error that follows."],
 tips:["Use it as a quick gate before sending a payload. Use JSON Fixer when it fails on common mistakes."],
 traps:["Strict JSON only: comments, trailing commas and single quotes fail.","Depth counts the root as level 1, and the key count includes array indexes."],
 cheat:[{t:"Common causes of Invalid",c:["Problem","Fix"],r:[["Trailing comma","Remove the last comma"],["Single quotes","Use double quotes"],["Unquoted key","Quote the key"],["Comment","Delete it"],["Missing bracket","Balance { } and [ ]"]]}],
 faq:[["Does it check against a schema?","No. Use JSON Schema Validator for that."]],
 related:["json-fixer","json-format","json-schema-validate","json5-tool"]
};
TOOL_DOCS["yaml-json"]={
 lead:"Convert simple YAML to JSON: nested maps with string, number and boolean values, using indentation for structure.",
 steps:["Paste simple key: value YAML.","Press Run.","Copy the JSON."],
 tips:["Use it for flat config files and small nested maps."],
 traps:["List items starting with - are not supported and are ignored, so do not use it for YAML with sequences.","It is a minimal parser. Anchors, multi-line strings, quoted keys and inline flow syntax are not handled.","Quotes around values are not removed."],
 cheat:[{t:"Value conversion",c:["YAML value","JSON value"],r:[["42","42"],["3.14","3.14"],["true / false","true / false"],["text","\"text\""],["key:","nested object"]]}],
 faq:[["What should I use for full YAML?","Try YAML Formatter or the YAML to XML and YAML to CSV tools for real documents."]],
 related:["json-yaml","yaml-format","yaml-toml","yaml-csv"]
};
TOOL_DOCS["tsv-convert"]={
 lead:"Convert tab separated values to CSV, or tick the option to go from CSV to TSV.",
 steps:["Paste TSV (or CSV if reversing).","Tick 'Input is CSV' only for CSV to TSV.","Press Run and copy the output."],
 tips:["Pasting straight from a spreadsheet gives TSV, which this tool turns into proper CSV."],
 traps:["In TSV to CSV mode, cells containing commas or quotes are quoted correctly, but blank lines are dropped.","In CSV to TSV mode, tabs or newlines inside cells are not escaped."],
 cheat:[{t:"Delimiters",c:["Format","Separator"],r:[["CSV","comma"],["TSV","tab character"],["Semicolon CSV","semicolon, common in European locales"]]}],
 faq:[["Is there a richer converter?","TSV Converter has more options."]],
 related:["tsv-converter","csv-json","csv-format","csv-sort"]
};
TOOL_DOCS["csv-sort"]={
 lead:"Sort CSV rows by one column, optionally keeping only rows whose cell contains some text. The header row stays on top.",
 steps:["Paste CSV with a header row.","Enter the 1-based Column number to sort on.","Optionally set a Filter and tick Sort descending.","Press Run."],
 tips:["Numeric columns sort numerically, so 9 comes before 10."],
 traps:["Numbers sort numerically only when both compared cells parse as numbers, otherwise text comparison is used.","The filter is a case-sensitive substring match on the same column you sort by.","A summary line starting with -- is appended to the output."],
 cheat:[{t:"Options",c:["Field","Meaning"],r:[["Column number","1 is the first column"],["Filter","Keep rows where the sort column contains this text"],["Sort descending","Reverse the order"]]}],
 faq:[["Can I sort on two columns?","Not in this tool. Use CSV Studio."]],
 related:["csv-studio","csv-dedupe","csv-pivot","csv-profile"]
};
TOOL_DOCS["mock-data"]={
 lead:"Generate fake CSV test data for People or Orders datasets, from 1 to 500 rows. No input is needed.",
 steps:["Set Rows (1 to 500).","Choose Dataset: People or Orders.","Press Run and copy the CSV."],
 tips:["Pipe the result into CSV to SQL INSERT for quick fixtures."],
 traps:["Values are random on each run and use small fixed name and city lists. Use Seeded Test Data when you need repeatable output.","Emails use example.com, so they cannot reach real people."],
 cheat:[{t:"Columns by dataset",c:["Dataset","Columns"],r:[["People","id, name, email, city, role"],["Orders","order_id, customer, city, total, status"]]}],
 faq:[["Is the data real?","No. It is invented and marked as fake in the output."]],
 related:["seeded-test-data","csv-sql","mock-json","random-xml"]
};
TOOL_DOCS["schema-diff"]={
 lead:"Compare an old and a new table schema, given as CREATE TABLE DDL or 'column: type' lines, and get a change summary with UP and DOWN migration SQL and lock warnings.",
 steps:["Paste the old schema into Input and the new schema into the second box.","Pick a Dialect. For column: type line format, set the Table name.","Press Run.","Review the summary, UP, DOWN and warnings."],
 tips:["Rehearse the DOWN migration, as the output itself reminds you."],
 traps:["Only tables, columns, types and nullability are diffed. Indexes, defaults on existing columns and constraints beyond primary and foreign keys are not.","Review the warnings before running UP on a large table, since some changes take locks."],
 cheat:[{t:"Summary markers",c:["Marker","Meaning"],r:[["+ table","New table"],["- table","Dropped table"],["~ table","Columns added, dropped or changed"]]},
  {t:"Dialects",c:["Option","Use for"],r:[["PostgreSQL","Postgres DDL"],["Snowflake","Snowflake DDL"],["BigQuery","BigQuery DDL"],["MySQL","MySQL DDL"],["SQL Server","T-SQL DDL"]]}],
 faq:[["What input formats work?","CREATE TABLE statements, or lines such as order_id: bigint."]],
 related:["schema-converter","json-ddl","data-contract","sql-dialect"]
};
TOOL_DOCS["warehouse-compare"]={
 lead:"Rough monthly cost comparison of Snowflake, BigQuery on-demand and Databricks Jobs Compute from TB scanned, compute hours and storage.",
 steps:["Enter TB scanned per month, compute hours (Medium equivalent) and storage in TB.","Press Run.","Read the three estimates and their formulas."],
 tips:["Use it for ballpark discussion only, then price your real workload with each vendor."],
 traps:["The rates are editable list prices embedded in the tool, not quotes: Snowflake $2.50 per credit and $23 per TB-month, BigQuery $6.25 per TB scanned and about $20 per TB-month, Databricks $0.12 per DBU.","BigQuery flat-rate slots and committed-use discounts are not modelled. Databricks assumes about 10 DBU per hour."],
 cheat:[{t:"Formulas used",c:["Platform","Monthly cost"],r:[["Snowflake","hours x 4 x 2.50 + TB x 23"],["BigQuery","TB scanned x 6.25 + TB x 20"],["Databricks","hours x 10 x 0.12 + TB x 23"]]}],
 faq:[["Why is the Snowflake figure based on Medium?","Medium uses 4 credits per hour, which the tool multiplies by your hours."]],
 related:["snowflake-cost","snowflake-sizer","cost-per-query","file-cost-analysis"]
};
TOOL_DOCS["freshness-sla"]={
 lead:"Check whether a table's last load time is within an SLA window, with current age, headroom or breach amount and the deadline.",
 steps:["Enter 'ISO timestamp | SLA hours', for example 2026-12-08T06:30:00 | 8.","Press Run.","Read the status line."],
 tips:["Use the same timezone your pipeline logs in, or add an offset such as Z."],
 traps:["A timestamp without a timezone is read as your browser's local time.","Age is computed against the current clock when you press Run."],
 cheat:[{t:"Timestamp formats",c:["Format","Example"],r:[["Local","2026-12-08T06:30:00"],["UTC","2026-12-08T06:30:00Z"],["With offset","2026-12-08T06:30:00+05:30"]]}],
 faq:[["What output do I get?","Last landed, age in hours, SLA, a WITHIN SLA or BREACHED status and the deadline."]],
 related:["soda-gen","dq-rule-gen","data-contract","timestamp"]
};
TOOL_DOCS["avro-schema"]={
 lead:"Infer an Avro record schema from a sample JSON object, mapping numbers, booleans, strings, arrays and nested objects to Avro types.",
 steps:["Paste a JSON object, or an array whose first record is used.","Press Run.","Copy the Avro schema and refine it."],
 tips:["Check the namespace, record name and nullability before registering the schema."],
 traps:["Integers become long and other numbers double. Dates and decimals stay as plain types.","Nested objects all receive the record name Nested, which collides if you have more than one, so rename them.","Every field gets default null, which is only valid for nullable types."],
 cheat:[{t:"Type mapping",c:["JSON","Avro"],r:[["42","long"],["3.5","double"],["true","boolean"],["\"text\"","string"],["[1]","array of long"],["{...}","record Nested"]]}],
 faq:[["Can I convert Avro to JSON Schema?","Yes, use Avro to JSON Schema."]],
 related:["avro-jsonschema","json-schema","schema-converter","kafka-topic"]
};
TOOL_DOCS["dbt-lineage"]={
 lead:"Turn 'model: upstream1, upstream2' lines into upstream to downstream edges and an approximate build order.",
 steps:["Enter one line per model, with its upstream dependencies after the colon.","Press Run.","Read the lineage edges, build order and counts."],
 tips:["Sources with no line of their own are still listed as nodes."],
 traps:["The build order is a simple depth first approximation and does not report cycles.","Use dbt's own docs for real lineage. This is for quick planning from text."],
 cheat:[{t:"Input and output",c:["Input line","Edges produced"],r:[["stg_orders: raw_orders","raw_orders → stg_orders"],["fct: a, b","a → fct and b → fct"]]}],
 faq:[["Can it read a dbt manifest?","Use dbt Manifest Lineage for manifest.json files."]],
 related:["dbt-manifest-lineage","sql-lineage","mermaid-erd","dbt-model"]
};
TOOL_DOCS["data-contract"]={
 lead:"Generate a starter data contract YAML from 'table: col type, ...' with owner, SLA, schema, quality rules and a breaking change policy.",
 steps:["Enter 'table: col type, col type'.","Press Run.","Set the real owner and agree the SLA and rules with consumers."],
 tips:["Version the contract in the same repository as the pipeline."],
 traps:["Every column is marked required: true. Relax that for nullable fields.","Owner, SLA and quality rules are placeholders (data-platform, 24 hours, 99.5%, 26h freshness), not facts."],
 cheat:[{t:"Sections generated",c:["Key","Content"],r:[["dataset","Table name"],["sla","freshness_hours, availability"],["schema","name, type, required per column"],["quality","row count, duplicates, freshness"],["breaking_change_policy","Version bump and notice period"]]}],
 faq:[["Is this the ODCS format?","No. Use ODCS Contract for the Open Data Contract Standard layout."]],
 related:["odcs-contract","dq-rule-gen","schema-diff","soda-gen"]
};
TOOL_DOCS["kafka-partitions"]={
 lead:"Estimate a starting partition count for a Kafka topic from target throughput, per-partition throughput and consumer parallelism.",
 steps:["Enter target throughput in MB/s.","Enter per-partition throughput you measured or assume, and the consumer parallelism you need.","Press Run to see the recommended count."],
 tips:["Measure per-partition throughput on your hardware, since the 10 MB/s default is only a placeholder."],
 traps:["Partitions can be increased later but never decreased, and changing the count reshuffles key to partition mapping.","Ordering is guaranteed only within a partition."],
 cheat:[{t:"Formula",c:["Quantity","Calculation"],r:[["By throughput","ceil(target MB/s / per-partition MB/s)"],["By consumers","number of parallel consumers"],["Recommended","the larger of the two"]]}],
 faq:[["Should I add headroom?","The tool gives a starting point only. Many teams add headroom for growth, so decide from your own traffic forecast."]],
 related:["kafka-topic","kafka-lag","kafka-config","streaming-gen"]
};
TOOL_DOCS["snowflake-sizer"]={
 lead:"Suggest a starting Snowflake warehouse size from your largest table size and peak concurrent queries.",
 steps:["Enter Largest table (GB).","Enter peak concurrent queries.","Press Run for a starting size and a multi-cluster hint."],
 tips:["Scale up for heavy queries and scale out with multi-cluster for concurrency."],
 traps:["The size is a heuristic from table size only. Test with real queries and check ACCOUNT_USAGE after a week.","Above 8 concurrent queries it suggests multi-cluster with 1 to 3 clusters."],
 cheat:[{t:"Size by largest table",c:["Table size","Suggested size"],r:[["under 10 GB","X-Small"],["10 to under 100 GB","Small"],["100 to under 500 GB","Medium"],["500 to under 2000 GB","Large"],["2000 GB and over","X-Large"]]}],
 faq:[["What auto-suspend should I use?","The tool's advice is 60 seconds."]],
 related:["snowflake-cost","cost-per-query","warehouse-compare","terraform-gen"]
};
TOOL_DOCS["parquet-designer"]={
 lead:"Get Parquet layout advice for a table: partition column order, target file size, an estimated file count, row group, encoding and compression guidance.",
 steps:["Enter 'table | size | filter columns', for example orders | 500 GB | date, region.","Press Run.","Apply the partition and file size advice in your writer."],
 tips:["Partition on columns that queries actually filter on."],
 traps:["File count assumes 256 MB files, and the tool parses only the number in the size field, so enter size in GB.","Do not partition on high-cardinality IDs."],
 cheat:[{t:"Guidance in the output",c:["Setting","Guidance"],r:[["File size","128 to 512 MB, 256 MB default"],["Row group","about 100k to 1M rows"],["Encoding","Dictionary for low-cardinality strings"],["Compression","zstd, or snappy for CPU-bound reads"]]}],
 faq:[["How is the file count estimated?","size in GB x 1024 / 256."]],
 related:["partition-advisor","spark-partition","iceberg-table","parquet-viewer"]
};
TOOL_DOCS["ge-generator"]={
 lead:"Generate Great Expectations Python code from 'table: columns': row count, not-null checks per column, a uniqueness check on the first column and a suite save.",
 steps:["Enter 'table: col1, col2, col3'.","Press Run.","Wire the validator to your own batch and datasource."],
 tips:["Put the key column first so the unique expectation targets it."],
 traps:["The code calls batch.get_validator() as a placeholder, so it will not run until you supply a real batch.","A not-null expectation is added for every column, which may be too strict."],
 cheat:[{t:"Expectations emitted",c:["Expectation","Applies to"],r:[["expect_table_row_count_to_be_between(min_value=1)","Table"],["expect_column_values_to_not_be_null","Each column"],["expect_column_values_to_be_unique","First column"]]}],
 faq:[["Does it need a particular version?","Great Expectations APIs differ by version, so check the calls against yours."]],
 related:["soda-gen","dq-rule-gen","dq-sql-gen","dbt-tests"]
};
TOOL_DOCS["incremental-gen"]={
 lead:"Generate a dbt incremental model using the merge strategy with a unique key and a watermark filter on is_incremental().",
 steps:["Enter 'model | unique_key | watermark column | source table'.","Press Run.","Save it as the model file and replace select * with real columns."],
 tips:["Add a small lookback window on the watermark if late arriving data is possible."],
 traps:["incremental_strategy='merge' requires an adapter that supports it, such as Snowflake or BigQuery.","The filter is strictly greater than max(watermark), so rows arriving late with older timestamps are missed."],
 cheat:[{t:"Generated config",c:["Setting","Value"],r:[["materialized","incremental"],["unique_key","your key"],["incremental_strategy","merge"],["Default watermark","1900-01-01 on first run"]]}],
 faq:[["Where is the model name used?","Only in a comment at the end of the file. dbt names the model from the filename."]],
 related:["dbt-model","snowflake-merge","scd2-merge","backfill-planner"]
};
TOOL_DOCS["pii-classifier"]={
 lead:"Classify column names into RESTRICTED, CONFIDENTIAL or INTERNAL sensitivity levels by name patterns, with a handling suggestion for each.",
 steps:["Enter column names separated by commas or new lines.","Press Run.","Review the class for each column and verify with a data sample."],
 tips:["Run it on a schema export to build a first pass at a data catalog tag list."],
 traps:["It only looks at names, so a column called notes or val can hold PII and be marked INTERNAL.","Patterns such as name or address can match harmless columns like product_name."],
 cheat:[{t:"Classes",c:["Class","Matches names containing"],r:[["RESTRICTED","ssn, aadhaar, pan_, passport, tax_id"],["CONFIDENTIAL (identifier)","email, phone, mobile, address, name, dob, date_of_birth, ip_"],["CONFIDENTIAL (financial)","salary, income, balance, card, account"],["INTERNAL","no match"]]}],
 faq:[["Does it scan values?","No. PII Scan and Mask works on text content."]],
 related:["pii-scan-mask","data-mask","data-contract","secret-scanner"]
};
TOOL_DOCS["avro-jsonschema"]={
 lead:"Convert an Avro record schema into a JSON Schema (draft 2020-12), mapping field types and marking fields without a null option as required.",
 steps:["Paste an Avro record schema.","Press Run.","Copy the JSON Schema."],
 tips:["Use a union with null in Avro for optional fields so they stay optional in JSON Schema."],
 traps:["Only primitive types are mapped (long, int, double, float, boolean, string, bytes). Nested records, arrays, enums and logical types fall back to string.","The input must be a record with a fields list, otherwise it errors."],
 cheat:[{t:"Type mapping",c:["Avro","JSON Schema"],r:[["long, int","integer"],["double, float","number"],["boolean","boolean"],["string, bytes","string"],["[\"null\",\"string\"]","string, not required"]]}],
 faq:[["Can I go the other way?","Use Avro Schema, which infers Avro from a JSON sample."]],
 related:["avro-schema","json-schema","schema-converter","json-schema-validate"]
};
TOOL_DOCS["cost-per-query"]={
 lead:"Work out period cost, cost per query and queries per dollar from credits used, query count and price per credit.",
 steps:["Enter credits used and queries in the period.","Enter the price per credit.","Press Run."],
 tips:["Take credits and query counts from the same time window."],
 traps:["Averages hide expensive outliers, so check the heaviest queries separately.","A query count of zero raises an error."],
 cheat:[{t:"Formulas",c:["Result","Calculation"],r:[["Period cost","credits x price"],["Cost per query","period cost / queries"],["Queries per $1","queries / period cost"]]}],
 faq:[["Where do I get the credits figure?","For Snowflake, query ACCOUNT_USAGE views, as the tool suggests."]],
 related:["snowflake-cost","snowflake-sizer","warehouse-compare","file-cost-analysis"]
};

TOOL_DOCS["dq-rule-gen"]={
 lead:"Write one set of data quality rules and get four artefacts: SodaCL checks, a Great Expectations snippet, dbt schema.yml tests and plain SQL violation queries.",
 steps:["Enter 'table | col: rule, rule | col: rule'.","Press Run.","Copy the section you need: SodaCL, Great Expectations, dbt or SQL."],
 tips:["Keep all four outputs in the same repository so they do not drift."],
 traps:["dbt core has no built-in range test, so range rules are added as a comment pointing to a singular test or dbt_utils.","Freshness in dbt is a source property, and Great Expectations has no relative-time expectation, so use the SQL or Soda output for it.","An unknown rule or malformed range throws an error rather than being skipped."],
 cheat:[{t:"Rule syntax",c:["Rule","Example"],r:[["unique","order_id: unique"],["not_null","total: not_null"],["range MIN..MAX","total: range 0..1000000"],["values[a,b,c]","status: values[placed,paid,shipped]"],["freshness Nh or Nd","placed_on: freshness 26h"]]}],
 faq:[["Can I combine rules on one column?","Yes, separate them with commas, as in order_id: unique, not_null."]],
 related:["dq-sql-gen","soda-gen","ge-generator","dbt-tests"]
};
TOOL_DOCS["odcs-contract"]={
 lead:"Generate a draft Open Data Contract Standard (ODCS v3.1) YAML for a table from 'table: col type, ...', with owner and freshness SLA settings.",
 steps:["Enter 'table: col type, col type'.","Set Owner / team and Freshness SLA in hours.","Press Run and replace every TODO before publishing."],
 tips:["Treat the status draft as a prompt to review with consumers before moving to active."],
 traps:["The first column is assumed to be the primary key and unique. Verify it.","All columns are marked required, and retention is a 365 day placeholder.","Usage, limitations, support and roles are left as TODOs."],
 cheat:[{t:"Logical type mapping",c:["Physical type contains","logicalType"],r:[["int, bigint, smallint","integer"],["decimal, numeric, float, double","number"],["bool","boolean"],["timestamp, datetime","timestamp"],["date","date"],["array","array"],["object, struct, variant, json","object"],["anything else","string"]]}],
 faq:[["Is it a complete contract?","No. It is a starting draft that you should finish and review."]],
 related:["data-contract","dq-rule-gen","snowflake-rbac","schema-converter"]
};
TOOL_DOCS["pii-scan-mask"]={
 lead:"Scan pasted text for PII and secrets, then mask them in one of four styles. Cards are checked with Luhn and IBANs with mod-97, so look-alike numbers are left alone. Everything runs in your browser.",
 steps:["Paste the text to scan.","Choose a Masking style: Partial, Redact, Tokenise or Hash.","Press Run.","Read the findings list and copy the masked text."],
 tips:["Use Tokenise or Hash when you need the same value to map to the same replacement across a sample."],
 traps:["Detected types are JWTs, AWS access keys, emails, IBANs, US SSN style numbers, credit cards, IPv4 addresses and international or Indian mobile phone numbers. Names and free-text addresses are not detected.","Numbers failing Luhn are left unmasked and listed as not masked.","No findings does not prove the text is clean. Review it yourself."],
 cheat:[{t:"Masking styles",c:["Style","Result"],r:[["Partial","Keeps last digits, for debugging"],["Redact","[REDACTED:TYPE]"],["Tokenise","Consistent [TYPE_n] per value"],["Hash","Consistent [TYPE:hash] per value"]]}],
 faq:[["Is the text sent anywhere?","No. The tool states the original text never left the tab."]],
 related:["data-mask","pii-classifier","secret-scanner","ai-shield"]
};
TOOL_DOCS["schema-converter"]={
 lead:"Infer a schema from sample JSON and output it as DDL for PostgreSQL, Snowflake, BigQuery or SQL Server, or as an Avro schema, JSON Schema or AWS Glue table definition.",
 steps:["Paste a JSON object or an array of sample objects.","Choose the Target and a Table or record name.","Press Run and review the output and any warnings."],
 tips:["Paste several records so optional fields and number types are detected from more than one row."],
 traps:["Fields missing from some samples are treated as optional, and fields null in every sample fall back to a string type with a warning.","Money-like fields that arrive as floats trigger a warning. Use decimal in the warehouse.","Mixed types fall back to a flexible type such as jsonb, variant or json."],
 cheat:[{t:"Scalar mapping by target",c:["Kind","PostgreSQL","Snowflake","BigQuery"],r:[["integer","bigint","number(38,0)","int64"],["float","double precision","float","float64"],["boolean","boolean","boolean","bool"],["string","text","varchar","string"],["timestamp","timestamptz","timestamp_ntz","timestamp"],["object","jsonb","variant","struct"]]}],
 faq:[["Which targets are available?","PostgreSQL, Snowflake, BigQuery, SQL Server, Avro, JSON Schema and AWS Glue."]],
 related:["json-sql","json-ddl","avro-schema","schema-diff"]
};

TOOL_DOCS["json-sql-insert"]={
 lead:"Convert a JSON object or array of records into SQL INSERT statements for PostgreSQL, MySQL, SQLite, SQL Server or Snowflake. Nested objects are flattened by default and INSERT is the default output.",
 steps:["Paste a JSON object or array of records.","Set the table name and dialect.","Adjust options: Flatten nested objects, CREATE TABLE, INSERT rows, Multi-row INSERT, DROP TABLE IF EXISTS.","Press Run and copy the SQL."],
 tips:["Tick CREATE TABLE as well if the target table does not exist yet."],
 traps:["CREATE TABLE is off by default here, the opposite of JSON to SQL.","Multi-row mode groups 100 rows per statement. Disable it if you want one INSERT per row."],
 cheat:[{t:"Defaults in this tool",c:["Option","Default"],r:[["Flatten nested objects","on"],["CREATE TABLE","off"],["INSERT rows","on"],["Multi-row INSERT (100 per statement)","on"],["DROP TABLE IF EXISTS first","off"]]}],
 faq:[["How is it different from JSON to SQL?","It uses the same engine but starts with INSERT on and CREATE TABLE off."]],
 related:["json-sql","csv-sql","sql-insert-convert","json-ddl"]
};
TOOL_DOCS["yaml-toml"]={
 lead:"Convert simple YAML to TOML: nested maps become [table] sections, and scalars and inline lists are written as TOML values.",
 steps:["Paste simple YAML with maps, scalars and inline [a, b] lists.","Press Run.","Copy the TOML."],
 tips:["Plain scalars are typed automatically: integers, decimals and true or false."],
 traps:["Block lists written with - items are not supported. Use inline lists such as [etl, nightly].","Anchors, multi-line strings and complex YAML are not handled.","Top-level scalars are written before any [table] header, as TOML requires."],
 cheat:[{t:"Mapping",c:["YAML","TOML"],r:[["name: etl","name = \"etl\""],["retries: 2","retries = 2"],["tags: [a, b]","tags = [\"a\", \"b\"]"],["owner:\\n  team: data","[owner]\\nteam = \"data\""]]}],
 faq:[["Can I convert TOML back?","Use TOML to JSON, then a JSON to YAML converter."]],
 related:["toml-json","yaml-json","toml-validator","yaml-format"]
};
TOOL_DOCS["dbt-tests"]={
 lead:"Generate a dbt schema.yml with tests chosen from column names, given lines of 'column: type' and a model name.",
 steps:["Enter one 'name: type' line per column.","Set the Model name.","Press Run and review the YAML."],
 tips:["Replace the accepted_values placeholders and add relationships tests where the TODO comments say so."],
 traps:["unique is asserted only on id or the singular model name plus _id, such as order_id for orders.","Tests are written under tests:. Rename to data_tests: for dbt 1.8 and newer if you prefer.","The accepted_values entries are placeholders and will fail until edited."],
 cheat:[{t:"Name rules",c:["Column name","Tests"],r:[["id or <model>_id","unique, not_null"],["ends _id","not_null (plus relationships TODO)"],["contains email","not_null"],["ends status, state, type, category","not_null, accepted_values"],["created_at, updated_at, _date","not_null"],["ends total, amount, price, cost, revenue, balance","not_null"]]}],
 faq:[["How does it differ from the schema YAML generator?","It reads column types lines and applies more name based rules, including accepted_values."]],
 related:["dbt-schema","dbt-model","dq-rule-gen","dbt-ci"]
};
TOOL_DOCS["copy-into"]={
 lead:"Generate a Snowflake COPY INTO statement for CSV, JSON or Parquet from a stage path, with file format options, an ON_ERROR mode and queries to verify the load.",
 steps:["Enter Target table and Stage / path.","Pick File format and ON_ERROR.","Press Run and copy the statement and verification queries."],
 tips:["Check COPY_HISTORY after every load, whichever ON_ERROR you choose."],
 traps:["ABORT_STATEMENT stops on the first bad row. SKIP_FILE and CONTINUE can hide bad data.","CSV assumes one header row (SKIP_HEADER = 1) and treats NULL and empty strings as null.","The VALIDATE and COPY_HISTORY queries use the last segment of the table name, uppercased."],
 cheat:[{t:"ON_ERROR options",c:["Value","Behaviour"],r:[["ABORT_STATEMENT","Fail whole load on first error"],["SKIP_FILE","Skip bad files, load the rest"],["CONTINUE","Load rows that parse"]]},
  {t:"File format defaults",c:["Format","Options written"],r:[["CSV","FIELD_OPTIONALLY_ENCLOSED_BY, SKIP_HEADER = 1, NULL_IF, EMPTY_FIELD_AS_NULL"],["JSON","STRIP_OUTER_ARRAY = TRUE"],["PARQUET","SNAPPY_COMPRESSION = TRUE"]]}],
 faq:[["Does it need input text?","No. Only the form fields are used."]],
 related:["snowflake-merge","snowflake-rbac","json-sql","csv-sql"]
};
TOOL_DOCS["mermaid-erd"]={
 lead:"Generate a Mermaid erDiagram from one line per table, inferring primary keys, foreign keys and relationships from column names.",
 steps:["Enter one 'table: col type, col type' line per table.","Press Run.","Paste the result into a Mermaid editor or a Markdown file."],
 tips:["Name foreign keys after the parent table, such as customer_id for customers."],
 traps:["Relationships and PK or FK tags come only from naming, so verify them against real constraints.","A key named table_id (singular) is marked PK. A column with no matching parent table gets an FK tag but no relationship line."],
 cheat:[{t:"Mermaid relationship symbols",c:["Symbol","Meaning"],r:[["||--o{","one to zero or many"],["||--|{","one to one or many"],["||--||","one to one"],["}o--o{","many to many"]]}],
 faq:[["Where do I render it?","Any Mermaid live editor, or a Markdown file on GitHub."]],
 related:["er-diagrammer","star-schema","json-ddl","schema-converter"]
};
TOOL_DOCS["dq-sql-gen"]={
 lead:"Generate a single portable SQL query that runs data quality checks and returns a PASS or FAIL per check, chosen from column names.",
 steps:["Enter the table name and one column per line.","Press Run.","Run the query in your warehouse and fix any FAIL rows."],
 tips:["Schedule it from Soda, dbt or an orchestrator so failures raise alerts."],
 traps:["Freshness uses DATEADD(hour, ...) and CURRENT_TIMESTAMP(), which is Snowflake style syntax. Adjust it for other engines.","Checks are inferred from names: not null for every column, unique for id or _id columns, non-negative for amounts and quantities, freshness for created_at, updated_at, loaded_at and event_ts."],
 cheat:[{t:"Checks produced",c:["Column name pattern","Check"],r:[["any","not_null_<col>"],["id or ends _id","unique_<col>"],["ends total, amount, price, cost, revenue, balance, qty, quantity","non_negative_<col>"],["ends created_at, updated_at, loaded_at, event_ts","freshness_<col> (26 hours)"]]}],
 faq:[["What does failures mean?","The count of offending rows. Zero means the check passed."]],
 related:["dq-rule-gen","soda-gen","ge-generator","dbt-tests"]
};
TOOL_DOCS["kafka-lag"]={
 lead:"Calculate consumer lag per partition from current and end offsets, flag partitions over a threshold and get advice on what to do.",
 steps:["Enter one 'partition | current offset | end offset' line per partition.","Set the Lag warning threshold.","Press Run and read the totals and worst partition."],
 tips:["Compare snapshots over time. A falling lag is healthy even if it is above the threshold."],
 traps:["Offsets must be numbers, otherwise the tool throws an error.","Lag is end minus current, floored at zero, so a current offset past the end shows as 0."],
 cheat:[{t:"Formulas",c:["Metric","Calculation"],r:[["Partition lag","end offset - current offset"],["Total lag","sum of partition lags"],["Over threshold","lag > warning threshold"]]},
  {t:"Offsets from the CLI",c:["Command","Shows"],r:[["kafka-consumer-groups.sh --describe --group <g>","CURRENT-OFFSET, LOG-END-OFFSET and LAG per partition"]]}],
 faq:[["Why is one partition far behind?","The tool suggests checking for a poison message on the worst partition or a slow downstream call."]],
 related:["kafka-partitions","kafka-topic","kafka-config","streaming-gen"]
};
TOOL_DOCS["partition-advisor"]={
 lead:"Get a partitioning verdict for a table from row count, filter columns and write pattern: whether to partition, on what, and what to cluster on.",
 steps:["Enter 'table | approx rows | filter columns | write pattern'.","Press Run.","Read the verdict and bullets."],
 tips:["Validate any recommendation against bytes scanned in your warehouse's query history."],
 traps:["Under 10 million rows the verdict is not to partition yet.","A date column is detected only when a filter name ends in date, _at, _ts, day or month.","These are rules of thumb, not guarantees."],
 cheat:[{t:"Thresholds in the advice",c:["Item","Guidance"],r:[["Rows under 10M","Do not partition yet"],["Daily partition size","Drop to monthly if under about 100 MB"],["Parquet or Iceberg file size","100 to 500 MB"],["High-cardinality or boolean columns","Never partition on them"]]}],
 faq:[["What write patterns does it recognise?","Words containing update, merge, upsert or append."]],
 related:["spark-partition","parquet-designer","iceberg-table","iceberg-maint"]
};
TOOL_DOCS["cron-airflow"]={
 lead:"Wrap a 5-field cron expression in an Airflow DAG skeleton, using a preset such as @daily when one matches, and see notes on timezone, catchup and run timing.",
 steps:["Enter a 5-field cron expression, for example 30 2 * * 1-5.","Press Run.","Copy the DAG and rename dag_id and tasks."],
 tips:["Read the numbered notes in the output before deploying."],
 traps:["Airflow evaluates cron in the DAG timezone, which is UTC unless you use a timezone-aware start_date.","A DAG run executes after its interval ends, so a daily run for Monday starts on Tuesday.","Only five fields are accepted."],
 cheat:[{t:"Preset matches",c:["Cron","Preset"],r:[["0 0 * * *","@daily"],["0 * * * *","@hourly"],["0 0 * * 0","@weekly"],["0 0 1 * *","@monthly"]]}],
 faq:[["What does catchup=False do?","It stops Airflow from backfilling every missed interval since start_date."]],
 related:["airflow-dag","airflow-validator","cron-builder","cron-dialects"]
};
TOOL_DOCS["scd2-merge"]={
 lead:"Generate Slowly Changing Dimension Type 2 load SQL from a business key, tracked columns and a source table, as a generic two-step load or a MERGE for Snowflake, Postgres, BigQuery or Databricks.",
 steps:["Enter 'target | business key | tracked columns | source table'.","Pick a Dialect.","Press Run and add the row_hash column to your source as shown."],
 tips:["Run the expire and insert steps in one transaction."],
 traps:["A single MERGE cannot both expire a row and insert its replacement, so the output keeps two steps by design.","Deleted source rows need the companion update the output provides.","The target table needs effective_from, effective_to, is_current and row_hash columns."],
 cheat:[{t:"Dimension columns used",c:["Column","Purpose"],r:[["effective_from","Version start date"],["effective_to","Version end date"],["is_current","Flag for the live version"],["row_hash","Hash of tracked columns to detect changes"]]}],
 faq:[["Why a hash?","Comparing one hash replaces comparing every tracked column."]],
 related:["snowflake-merge","star-schema","fact-designer","surrogate-key"]
};
TOOL_DOCS["star-schema"]={
 lead:"Generate star schema DDL from a fact name with measures and dimensions with attributes: dimension tables with surrogate keys and a fact table that references them.",
 steps:["Enter 'fact: measures | dimension: attributes | dimension: attributes'.","Press Run.","Review and adjust data types and keys."],
 tips:["Reuse conformed dimensions across facts instead of copying them."],
 traps:["Attributes are created as varchar and measures as decimal(18,2). Change types where needed.","The fact table includes a date_key for a dim_date that is not generated.","Identity column syntax is generated always as identity, which not every warehouse supports."],
 cheat:[{t:"Generated naming",c:["Object","Name pattern"],r:[["Dimension table","dim_<name>"],["Surrogate key","<name>_key"],["Fact table","as you named it"],["Date key","date_key as yyyymmdd"]]}],
 faq:[["What is the grain?","One fact row per event. The output adds this reminder as a comment."]],
 related:["fact-designer","scd2-merge","surrogate-key","mermaid-erd"]
};
TOOL_DOCS["json-ddl"]={
 lead:"Generate a CREATE TABLE from one sample JSON object, inferring bigint, double, boolean, date, timestamp, varchar, array and variant types.",
 steps:["Paste a single JSON object.","Press Run.","Rename my_table and check each type."],
 tips:["Check money fields. The comment suggests decimal(18,2) over double."],
 traps:["Only one sample object is read, and an array at the top level is rejected.","Null values become varchar with a comment, and nested objects become variant."],
 cheat:[{t:"Type mapping",c:["JSON","SQL type"],r:[["integer number","bigint"],["decimal number","double"],["true/false","boolean"],["2026-12-01","date"],["2026-12-01T10:00","timestamp"],["other string","varchar"],["array","array<type>"],["object","variant"]]}],
 faq:[["Is there a multi-dialect version?","Yes, Schema Converter and JSON to SQL cover several dialects."]],
 related:["schema-converter","json-sql","json-schema","avro-schema"]
};
TOOL_DOCS["snowflake-rbac"]={
 lead:"Generate least-privilege Snowflake grants for an access role on a schema, including future tables, optional warehouse usage and a role hierarchy pattern.",
 steps:["Enter 'role | database.schema | privileges | warehouse (optional)'.","Press Run.","Review the grants, then assign the access role to a functional role."],
 tips:["Grant functional roles to users and access roles to functional roles, never object grants to users."],
 traps:["Names are uppercased. A missing schema defaults to PUBLIC.","Each privilege is granted on all and future tables only. Views, stages and other objects are not covered."],
 cheat:[{t:"Statements produced",c:["Statement","Scope"],r:[["create role if not exists","The access role"],["grant usage on database","Database"],["grant usage on schema","Schema"],["grant <priv> on all tables in schema","Existing tables"],["grant <priv> on future tables in schema","Tables created later"],["grant usage on warehouse","Optional compute"]]}],
 faq:[["Which role should run these?","The generated notes say SECURITYADMIN owns grants and SYSADMIN owns functional roles."]],
 related:["terraform-gen","odcs-contract","copy-into","snowflake-merge"]
};
TOOL_DOCS["kafka-topic"]={
 lead:"Generate a Kafka topic creation command with partitions, retention and replication, plus producer and consumer settings and Terraform and properties file versions.",
 steps:["Enter 'topic | partitions | retention days | replication factor'.","Press Run.","Copy the command, client settings or Terraform block you need."],
 tips:["Manage topics as code with the Terraform block instead of one-off CLI calls."],
 traps:["The bootstrap server is hardcoded as localhost:9092. Replace it.","Retention is converted to milliseconds, and a non-numeric days value falls back to 7.","min.insync.replicas=2 requires a replication factor of at least 2."],
 cheat:[{t:"Settings generated",c:["Setting","Value"],r:[["acks","all"],["enable.idempotence","true"],["compression.type","zstd"],["enable.auto.commit","false"],["auto.offset.reset","earliest"],["cleanup.policy","delete"],["max.message.bytes","1048576"]]}],
 faq:[["How is retention computed?","Days x 86,400,000 gives retention.ms."]],
 related:["kafka-partitions","kafka-lag","kafka-config","debezium-gen"]
};

TOOL_DOCS["spark-sizing"]={
 lead:"Suggest Spark executor settings from worker node count, cores and RAM per node, using 5 cores per executor and leaving one core and 1 GB for the OS.",
 steps:["Enter Worker nodes, Cores per node and RAM per node (GB).","Press Run.","Copy the spark.executor.* and shuffle partition settings into your job config."],
 tips:["On shared clusters keep dynamic allocation on and treat the numbers as a ceiling."],
 traps:["Executors per node are floor((cores - 1) / 5) and memory is split after reserving 1 GB. Heap is 90% of that, the rest is overhead.","It does not account for the cluster manager's own overhead or other jobs."],
 cheat:[{t:"Settings produced",c:["Config","Value"],r:[["spark.executor.instances","executors per node x nodes"],["spark.executor.cores","5"],["spark.executor.memory","90% of per-executor memory"],["spark.executor.memoryOverhead","the remaining memory"],["spark.sql.shuffle.partitions","executors x 10"]]}],
 faq:[["Why 5 cores per executor?","The tool notes that throughput to storage peaks around 5 concurrent tasks per executor."]],
 related:["spark-partition","pyspark-template","partition-advisor","transfer-time"]
};
TOOL_DOCS["backfill-planner"]={
 lead:"Split a date range into chunks for a backfill and get an idempotency checklist plus Airflow and dbt commands for the whole range.",
 steps:["Enter 'start date | end date | chunk size in days', with dates as YYYY-MM-DD.","Press Run.","Run each chunk as its own load."],
 tips:["Make every chunk delete or merge its own date range before inserting, so any chunk can be rerun."],
 traps:["The end date must be on or after the start date, and a chunk size that does not parse falls back to 7 days.","Chunks are inclusive of both end days and the last chunk is shortened to the end date."],
 cheat:[{t:"Commands in the output",c:["Tool","Command shape"],r:[["Airflow","airflow dags backfill -s START -e END <dag_id>"],["dbt","dbt build --select <model>+ --vars '{start_date: ..., end_date: ...}'"]]}],
 faq:[["How should I choose a chunk size?","Pick one small enough that a failed chunk is cheap to retry."]],
 related:["airflow-dag","incremental-gen","cron-airflow","dbt-ci"]
};
TOOL_DOCS["dbt-ci"]={
 lead:"Generate a GitHub Actions workflow that runs dbt Slim CI on pull requests, building only modified models and their children against a production manifest.",
 steps:["Enter 'project name | adapter | base branch', where the branch is optional and defaults to main.","Press Run.","Save it under .github/workflows/ and supply a prod-manifest artifact and CI profile."],
 tips:["Keep the CI warehouse small and the CI role read-mostly."],
 traps:["The workflow expects a ./prod-manifest folder that your deploy job must provide, and a profiles directory at ./.ci-profiles.","Adapters snowflake, bigquery, duckdb, postgres and redshift map to dbt-<adapter>. Other names are tried as dbt-<name>."],
 cheat:[{t:"Key command",c:["Part","Meaning"],r:[["state:modified+","Modified models and everything downstream"],["--state ./prod-manifest","Compare against production artefacts"],["fetch-depth: 0","Full git history for the checkout"],["dbt deps","Install packages first"]]}],
 faq:[["What Python version does it use?","3.11."]],
 related:["gha-ci","dbt-model","dbt-tests","precommit-data"]
};
TOOL_DOCS["docker-stack"]={
 lead:"Generate a docker-compose.yml for a local data stack from a list of services: kafka, postgres, minio, airflow, spark and jupyter.",
 steps:["Enter service names separated by commas or new lines.","Press Run.","Save as docker-compose.yml and run docker compose up -d."],
 tips:["Start with only the services you need to keep memory use down."],
 traps:["For local development only. The default passwords are not for shared machines.","Unknown names are skipped with a note. Volumes are created only for postgres and minio."],
 cheat:[{t:"Services and images",c:["Name","Image"],r:[["kafka","apache/kafka:3.9.0 (KRaft, no ZooKeeper)"],["postgres","postgres:16"],["minio","minio/minio"],["airflow","apache/airflow:2.10.4"],["spark","apache/spark:3.5.3"],["jupyter","jupyter/pyspark-notebook"]]},
  {t:"Commands",c:["Command","Effect"],r:[["docker compose up -d","Start the stack"],["docker compose down","Stop and remove containers"]]}],
 faq:[["Does it work offline?","Generating the file does, but running it needs to pull the images."]],
 related:["kafka-config","airflow-dag","compose-gen","dockerfile-gen"]
};
TOOL_DOCS["iceberg-maint"]={
 lead:"Generate table maintenance SQL for Apache Iceberg on Spark or Trino, or Delta Lake on Spark: compact small files, expire snapshots and clean up orphan files.",
 steps:["Enter 'catalog.db.table | retention days | target file size MB | optional ZORDER columns'.","Pick the Engine.","Press Run and schedule the statements weekly, in the order shown."],
 tips:["Order matters: compact, expire, then clean up. Monitor file count and average file size per partition."],
 traps:["Delta VACUUM has a 7 day (168 hour) safety floor.","Never remove orphan files younger than the expiry window.","ZORDER only helps on columns real queries filter on."],
 cheat:[{t:"Operations by engine",c:["Engine","Compaction","Cleanup"],r:[["Iceberg Spark","system.rewrite_data_files","system.expire_snapshots, system.remove_orphan_files, system.rewrite_manifests"],["Iceberg Trino","EXECUTE optimize","EXECUTE expire_snapshots, remove_orphan_files"],["Delta Spark","OPTIMIZE (optional ZORDER BY)","VACUUM RETAIN n HOURS"]]}],
 faq:[["How often should it run?","The output suggests weekly."]],
 related:["iceberg-table","partition-advisor","parquet-designer","spark-partition"]
};
TOOL_DOCS["fact-designer"]={
 lead:"Draft a fact table from a grain statement and measures, each classified as additive, semi-additive or non-additive, with a reviewer checklist.",
 steps:["Enter 'fact table | grain | measure:additivity, measure:additivity'.","Use additive, semi or non as the additivity.","Press Run and review the DDL and checklist."],
 tips:["Write the grain as one sentence before listing measures."],
 traps:["Every measure is created as decimal(18,2) and a date_key is added, but dimension keys are not.","A measure without an additivity is treated as additive."],
 cheat:[{t:"Additivity",c:["Kind","Rule","Example"],r:[["additive","Sum across all dimensions","revenue, quantity"],["semi","Sum except over time, so snapshot it","balance"],["non","Ratios, compute at query time","margin_pct"]]}],
 faq:[["What if two rows share the grain?","The output warns the design is wrong and the grain should be fixed first."]],
 related:["star-schema","scd2-merge","surrogate-key","data-vault-gen"]
};
TOOL_DOCS["surrogate-key"]={
 lead:"Generate a deterministic hash expression for a surrogate key from business key columns, for Snowflake, BigQuery, Spark or Postgres.",
 steps:["Enter 'dialect | business key columns', for example snowflake | customer_id, region_code.","Press Run.","Use the expression in your model and add an unknown member row."],
 tips:["Coalesce and cast every column before hashing so the key is stable."],
 traps:["The dialect must be snowflake, bigquery, spark or postgres, otherwise it errors.","Floats and timestamps should be formatted explicitly before hashing.","NULL values are replaced with '~', so a literal '~' value collides."],
 cheat:[{t:"Rules from the output",c:["Rule","Why"],r:[["coalesce every column","NULL and empty must not hash differently by accident"],["cast to string","42 and '42' are the same business key"],["unknown member row","Early arriving facts land on -1, not NULL"]]}],
 faq:[["Which hash is used?","Snowflake and Spark use sha2 256, BigQuery uses sha256, and Postgres uses md5, per the generated expression."]],
 related:["scd2-merge","star-schema","fact-designer","data-vault-gen"]
};
TOOL_DOCS["spark-partition"]={
 lead:"Work out a Spark partition count from data size, average row size and a target partition size, with repartition, coalesce and shuffle partition settings.",
 steps:["Enter 'data size GB | average row size KB | target partition MB'.","Press Run.","Apply the suggested repartition and spark.sql.shuffle.partitions values."],
 tips:["Aim for 128 to 256 MB per partition in memory."],
 traps:["repartition() shuffles all data. coalesce() does not but can leave skewed partitions.","The shuffle partition value is rounded up to a power of two from twice the partition count.","All three numbers must be positive."],
 cheat:[{t:"Formulas",c:["Result","Calculation"],r:[["Partitions","ceil(GB x 1024 / target MB)"],["Rows","GB x 1048576 / row KB"],["Coalesce suggestion","partitions / 4, at least 1"]]}],
 faq:[["Why 128 to 256 MB?","Under about 32 MB task overhead dominates and over about 1 GB one slow task can stall the stage."]],
 related:["spark-sizing","partition-advisor","pyspark-template","parquet-designer"]
};
TOOL_DOCS["precommit-data"]={
 lead:"Generate a .pre-commit-config.yaml for data repositories from a list of hook groups: sqlfluff, dbt, yaml and python.",
 steps:["Enter one or more of sqlfluff, dbt, yaml, python, separated by commas.","Press Run.","Save the file and run pip install pre-commit && pre-commit install."],
 tips:["Run pre-commit run --all-files in CI too, so hooks gate every pull request."],
 traps:["Unknown names raise an error.","The yaml group includes check-added-large-files with a 1024 KB limit, to keep data files out of git.","Hook versions are pinned at generation time, so update them with pre-commit autoupdate."],
 cheat:[{t:"Commands",c:["Command","Purpose"],r:[["pip install pre-commit","Install the tool"],["pre-commit install","Enable the git hook"],["pre-commit run --all-files","Run on every file"],["pre-commit autoupdate","Bump hook versions"]]}],
 faq:[["Where does the file go?","In the repository root."]],
 related:["dbt-ci","gha-ci","gitignore-gen","commit-builder"]
};
TOOL_DOCS["json-sortkeys"]={
 lead:"Sort the keys of a JSON document alphabetically at every nesting level and pretty-print it with two space indentation.",
 steps:["Paste JSON.","Press Run.","Copy the sorted JSON."],
 tips:["Sort before committing config files so diffs show real changes only."],
 traps:["Arrays keep their order, only object keys are sorted.","Sorting is by default string order, so uppercase letters sort before lowercase."],
 cheat:[{t:"Sort behaviour",c:["Input keys","Output order"],r:[["b, a, c","a, b, c"],["B, a","B, a"],["item10, item2","item10, item2"]]}],
 faq:[["Is there a similar option in the formatter?","Yes, JSON Formatter has a Sort keys option."]],
 related:["json-format","json-validate","json-diff","json-cleaner"]
};
TOOL_DOCS["csv-split-col"]={
 lead:"Split one CSV column into two at the first occurrence of a separator, for example a combined field holding a name and a code.",
 steps:["Paste CSV.","Enter the 1-based column number and the separator inside that column.","Press Run."],
 tips:["Choose a separator that does not appear in the second part, since only the first occurrence splits."],
 traps:["Every row is processed including the header, so the header cell is split too, or left with an empty second half.","Only the first separator splits. Later ones stay in the second part.","If the separator is missing, the second new column is empty."],
 cheat:[{t:"Example with separator ;",c:["Cell","Becomes"],r:[["a;b","a | b"],["a;b;c","a | b;c"],["abc","abc | (empty)"]]}],
 faq:[["Can I do the reverse?","Yes, use CSV Merge Columns."]],
 related:["csv-merge-cols","csv-format","column-extract","csv-studio"]
};
TOOL_DOCS["csv-merge-cols"]={
 lead:"Merge two CSV columns into one with a join string. The second column is removed after being appended to the first.",
 steps:["Paste CSV.","Enter the first and second column numbers (1-based) and the Join with string.","Press Run."],
 tips:["Use a space to build full names or a dash for composite codes."],
 traps:["The merged value is written at the first column's position and the second column is deleted, so column order shifts.","The header row is merged like any other row."],
 cheat:[{t:"Example, join with a space",c:["Row","Result"],r:[["Asha,Rao,Pune","Asha Rao,Pune"],["Ravi,,Delhi","Ravi ,Delhi"]]}],
 faq:[["Can I merge more than two columns?","Run it again on the result."]],
 related:["csv-split-col","csv-format","column-extract","csv-studio"]
};
TOOL_DOCS["csv-validate"]={
 lead:"Check a CSV for structural problems: row and column counts, empty or duplicate headers, rows with a different number of fields and fully empty rows.",
 steps:["Paste CSV with a header row.","Press Run.","Fix any line the report lists."],
 tips:["Run it before loading a file, since ragged rows are a common cause of failed loads."],
 traps:["Field counts are compared against the header, and up to 20 offending lines are listed.","It checks structure, not data types or values."],
 cheat:[{t:"Checks performed",c:["Check","Reported as"],r:[["Header count","Columns (from header)"],["Empty header cell","Header n is empty"],["Repeated header","Duplicate headers"],["Ragged rows","line n: k fields"],["Blank lines","Completely empty rows"]]}],
 faq:[["Does it fix problems?","No. Use CSV Dedupe and Clean for empty rows."]],
 related:["csv-profile","csv-dedupe","csv-format","csv-escape"]
};
TOOL_DOCS["csv-format"]={
 lead:"Re-write a CSV with a different delimiter (semicolon, comma, tab or pipe) and quoting style, either only when needed or every field.",
 steps:["Paste CSV (comma separated).","Pick the Output delimiter and Quoting.","Press Run."],
 tips:["Use semicolons for locales that use a decimal comma, and quote every field for strict importers."],
 traps:["Input is always parsed as comma separated, so convert other delimiters to commas first or use TSV Convert for tabs.","Fields containing the output delimiter, quotes or line breaks are quoted even in minimal mode."],
 cheat:[{t:"Options",c:["Option","Result"],r:[["Semicolon ;","a;b;c"],["Comma ,","a,b,c"],["Tab","a, b, c separated by tab"],["Pipe |","a|b|c"],["Quote every field","\"a\",\"b\""]]}],
 faq:[["What is the default?","Semicolon with quoting only when needed."]],
 related:["tsv-convert","csv-escape","csv-validate","csv-studio"]
};
TOOL_DOCS["ini-json"]={
 lead:"Convert INI text into JSON: sections become objects and values are typed as numbers or booleans where they look like them.",
 steps:["Paste INI text.","Press Run.","Copy the JSON."],
 tips:["Lines starting with ; or # are ignored as comments."],
 traps:["Keys before the first [section] go to the top level.","A line without = or : is an error. Repeated section names overwrite each other.","Values are not unquoted, and no list syntax is understood."],
 cheat:[{t:"Conversion",c:["INI","JSON"],r:[["[db]","\"db\": {"],["port = 5432","\"port\": 5432"],["debug = true","\"debug\": true"],["name: orders","\"name\": \"orders\""]]}],
 faq:[["Are : and = both allowed?","Yes, the first one on the line separates key from value."]],
 related:["xml-json","yaml-json","toml-json","env-json"]
};
TOOL_DOCS["xml-json"]={
 lead:"Convert XML to JSON. Attributes become keys prefixed with @, repeated elements become arrays and mixed text goes in #text.",
 steps:["Paste XML.","Press Run.","Copy the JSON."],
 tips:["Declarations, comments and doctype lines are skipped."],
 traps:["Attribute values must be quoted, and tags must match, or you get a parse error with a character position.","A single element is an object, two or more with the same name become an array, so shapes can vary between documents."],
 cheat:[{t:"Mapping rules",c:["XML","JSON"],r:[["<a>text</a>","\"a\": \"text\""],["<a id=\"1\"/>","\"a\": {\"@id\": \"1\"}"],["<a><b/><b/></a>","array under b"],["text beside child tags","\"#text\""]]}],
 faq:[["Can I go back to XML?","JSON to XML does it, without attributes."]],
 related:["json-xml","xml-xpath","xml-format","xml-validator"]
};
TOOL_DOCS["csv-pivot"]={
 lead:"Pivot a three column CSV: the first column becomes rows, the second becomes columns and the third is summed, with row and column totals.",
 steps:["Paste CSV with exactly the layout row key, column key, value.","Press Run.","Read the pivot grid and totals."],
 tips:["Pre-arrange columns first if your data has more than three."],
 traps:["Only the first three columns are used. Non-numeric values in the third column count as 0.","Only sum is available, and row and column keys are sorted alphabetically."],
 cheat:[{t:"Input and output",c:["Input rows","Pivot"],r:[["North,Apples,120 and North,Apples,30","North / Apples = 150"],["Missing combination","0"],["Last row and column","TOTAL"]]}],
 faq:[["Can it average or count?","No. It sums only."]],
 related:["csv-studio","csv-sort","csv-charts","csv-chart-config"]
};
TOOL_DOCS["json-schema-validate"]={
 lead:"Validate JSON data against a JSON Schema by pasting both in one document as {\"schema\": ..., \"data\": ...}.",
 steps:["Paste an object with schema and data keys.","Press Run.","Read VALID or the list of problems."],
 tips:["Generate a starting schema with JSON Schema Generator."],
 traps:["Only type, required and properties are checked. Formats, enums, patterns, ranges and array items are ignored.","A passing result does not prove the data meets a full schema."],
 cheat:[{t:"Keywords checked",c:["Keyword","Check"],r:[["type","string, number, integer, boolean, object, array, null"],["required","Listed keys must exist"],["properties","Each present key is checked recursively"]]}],
 faq:[["Which draft is supported?","Only the basic keywords above, which are the same across drafts."]],
 related:["json-schema","json-validate","json-fixer","json-types"]
};
TOOL_DOCS["csv-chart-config"]={
 lead:"Turn a CSV into a Chart.js bar chart config: the first column gives labels and each other column becomes a dataset.",
 steps:["Paste CSV with labels in the first column and numeric series after it.","Press Run.","Paste the config into new Chart(ctx, config)."],
 tips:["Change type from bar to line or others in the output as needed."],
 traps:["Non-numeric cells become 0.","The output type is always bar, with a y axis starting at zero."],
 cheat:[{t:"Config parts",c:["Key","Source"],r:[["data.labels","First column values"],["datasets[].label","Other header names"],["datasets[].data","Column numbers"],["options.scales.y.beginAtZero","true"]]}],
 faq:[["Can I preview the chart?","Use CSV Charts for a rendered view."]],
 related:["csv-charts","csv-pivot","csv-json","csv-studio"]
};

TOOL_DOCS["csv-studio"]={
 lead:"A grid editor for CSV: open or paste a file, filter, clean, edit columns and rows, draw a chart and export as CSV, JSON or SQL INSERTs.",
 steps:["Open a CSV file or use Paste CSV and load it into the grid, or load the sample.","Filter rows, then clean with Trim spaces, Remove duplicate rows, Drop empty rows or Fill blanks.","Use the Column controls to rename, split or drop a column, and add rows or columns.","Draw a chart if wanted, then export from the Export section."],
 tips:["Use Undo after a clean step that removed more than you expected.","Set the SQL table name before downloading SQL INSERTs."],
 traps:["Edits happen in the browser and are lost on reload until you download or copy the result.","Chart types are Bar, Line, Histogram, Scatter and Pie. Pick sensible X and Y columns for each."],
 cheat:[{t:"Filter operators",c:["Operator","Meaning"],r:[["contains","Cell includes the text"],["equals","Exact match"],["starts with","Cell begins with the text"],["> >= < <=","Numeric comparison"],["is empty","Blank cells"],["is not empty","Cells with a value"]]},
  {t:"Exports",c:["Button","Output"],r:[["Copy CSV","Clipboard"],["Download CSV","CSV file"],["Download JSON","JSON file"],["Download SQL INSERTs","INSERT statements"]]}],
 faq:[["Is my file uploaded?","The studio works on the data in the page. Nothing in the tool describes an upload step."]],
 related:["csv-profile","csv-dedupe","csv-sort","csv-pivot"],
 compare:[["Stackpile vs ConvertCSV","vs-convertcsv"]]
};
TOOL_DOCS["json-studio"]={
 lead:"An editor for JSON with live validation, beautify, minify and key sorting, a collapsible tree with JSONPath queries and search, and conversion to YAML, CSV, TypeScript, SQL or JSON Schema.",
 steps:["Open a JSON file or paste JSON into the editor, or load the sample.","Use Beautify, Minify or Sort keys on the editor text.","Use the tree on the right with a JSONPath query such as $.steps[*].name, or search keys and values.","Pick a Convert button, then copy or download the result."],
 tips:["Use Expand and Collapse to navigate large documents quickly."],
 traps:["Invalid JSON shows an error with its position and the tree stops updating until it is fixed.","Conversions to CSV and SQL work best on arrays of flat records."],
 cheat:[{t:"JSONPath basics",c:["Expression","Selects"],r:[["$","Root"],["$.key","Child key"],["$.items[0]","First array item"],["$.items[*].name","name of every item"],["$..name","name at any depth"]]},
  {t:"Convert buttons",c:["Button","Result"],r:[["YAML","YAML text"],["CSV","CSV from records"],["TypeScript","Interfaces"],["SQL","SQL statements"],["JSON Schema","Inferred schema"]]}],
 faq:[["Can I query without leaving the page?","Yes, type a JSONPath in the Tree and JSONPath Explorer and press Query."]],
 related:["json-format","jsonpath","json-schema","json-sortkeys"]
};
TOOL_DOCS["csv-xml"]={
 lead:"Convert CSV into XML, with one element per row and one child element per column, using names you choose for the root and row elements.",
 steps:["Paste CSV with a header row.","Set Root element and Row element names.","Press Run and copy the XML."],
 tips:["Header names become tag names, so use clean headers."],
 traps:["Header names are sanitised: invalid characters become underscores and a leading digit gets a leading underscore.","Values are escaped for &, < and >. All values are written as text with no types or attributes."],
 cheat:[{t:"Output shape",c:["Part","Default"],r:[["Root element","records"],["Row element","record"],["Column element","header name"],["Declaration","<?xml version=\"1.0\" encoding=\"UTF-8\"?>"]]}],
 faq:[["Can I get attributes instead of elements?","No. Every column becomes a child element."]],
 related:["json-xml","xml-json","csv-json","xml-format"]
};
TOOL_DOCS["md-csv"]={
 lead:"Convert a Markdown pipe table into CSV by dropping the separator row and unescaping pipes.",
 steps:["Paste a Markdown table with a | --- | separator row.","Press Run.","Copy the CSV."],
 tips:["Only lines containing a pipe are read, so surrounding paragraphs are ignored."],
 traps:["The separator row is required, otherwise the tool reports no table.","Alignment colons are discarded, and escaped pipes \\| become plain pipes."],
 cheat:[{t:"Conversion",c:["Markdown","CSV"],r:[["| a | b |","a,b"],["| --- | --- |","(dropped)"],["| x \\| y | z |","\"x | y\" would only be quoted if it contains a comma"]]}],
 faq:[["Which way round does CSV to Markdown go?","Use CSV to Markdown Table."]],
 related:["csv-md","md-table-template","csv-json","md-formatter"]
};
TOOL_DOCS["sql-insert-convert"]={
 lead:"Turn an INSERT INTO ... VALUES statement, including multi-row VALUES, into JSON, CSV or both. NULL, TRUE, FALSE and numbers are typed and SQL escaped quotes are resolved.",
 steps:["Paste an INSERT statement with a column list and VALUES.","Choose Output: JSON, CSV or JSON + CSV.","Press Run."],
 tips:["Include the column list. Without one, columns are named col1, col2 and so on."],
 traps:["Only the VALUES form is supported. INSERT ... SELECT has nothing to convert.","Function calls and expressions in values are kept as raw text."],
 cheat:[{t:"Value typing",c:["SQL value","Result"],r:[["NULL","null"],["TRUE / FALSE","boolean"],["42, -3.5, 1e3","number"],["'it''s'","it's"],["anything else","kept as text"]]}],
 faq:[["Can it read several rows?","Yes, each parenthesised group after VALUES becomes a row."]],
 related:["json-sql-insert","csv-sql","json-sql","csv-json"]
};
TOOL_DOCS["jsonl-convert"]={
 lead:"Convert between JSON Lines (one JSON value per line) and a JSON array, in either direction.",
 steps:["Choose the Direction.","Paste JSON Lines or a JSON array.","Press Run."],
 tips:["JSON Lines suits log streams and bulk loads because it can be read one line at a time."],
 traps:["Blank lines are skipped, but any other invalid line stops with its line number.","A single JSON object becomes one line when converting to JSON Lines."],
 cheat:[{t:"Directions",c:["Mode","Input to output"],r:[["JSON Lines to JSON array","one value per line to [ ... ]"],["JSON array to JSON Lines","[ ... ] to one compact value per line"]]}],
 faq:[["What extension should the file use?","JSON Lines files are commonly named .jsonl or .ndjson."]],
 related:["json-format","json-csv","json-validate","csv-json"]
};
TOOL_DOCS["toml-json"]={
 lead:"Convert basic TOML to JSON: tables, array tables, dotted keys, inline arrays, strings, numbers and booleans.",
 steps:["Paste TOML.","Press Run.","Copy the JSON."],
 tips:["Comments, including trailing ones after values, are ignored."],
 traps:["Multiline strings with triple quotes are rejected.","Dates, inline tables and other advanced features are not handled and may come through as plain text.","A multi-line array is joined and parsed once it closes."],
 cheat:[{t:"TOML to JSON",c:["TOML","JSON"],r:[["[server]","object server"],["[[items]]","array items of objects"],["a.b = 1","nested a: {b: 1}"],["tags = [\"a\", \"b\"]","array"],["port = 8_080","8080"]]}],
 faq:[["Where can I validate TOML?","Use TOML Validator."]],
 related:["toml-validator","yaml-toml","json-yaml","ini-json"]
};
TOOL_DOCS["xml-diff"]={
 lead:"Compare two XML documents after normalising their formatting, so only structural and content differences show up as added or removed lines.",
 steps:["Paste document A, then a line containing only ===, then document B.","Press Run.","Read the summary and the diff, where - means only in A and + means only in B."],
 tips:["Because both sides are reformatted first, indentation differences are ignored."],
 traps:["Both documents must be valid XML or it reports which side failed.","Very large documents are refused, as the line by line diff is capped in the browser."],
 cheat:[{t:"Diff markers",c:["Marker","Meaning"],r:[["(two spaces)","Same in both"],["-","Only in A"],["+","Only in B"],["===","Separator line between the documents"]]}],
 faq:[["Does attribute order matter?","Lines are compared as text, so a reordered attribute shows as a change."]],
 related:["xml-format","xml-minify","diff","json-diff"]
};
TOOL_DOCS["xml-minify"]={
 lead:"Minify XML by removing whitespace between tags and collapsing runs of spaces, and see the size reduction.",
 steps:["Paste XML.","Press Run.","Copy the compact XML."],
 tips:["Check the reported before and after character counts."],
 traps:["Invalid XML is rejected rather than minified.","Text interleaved with tags can read differently after whitespace changes, so check mixed-content documents."],
 cheat:[{t:"Result",c:["Change","Effect"],r:[["Whitespace between tags","Removed"],["Runs of spaces","Single space"],["Comments","Preserved by the serializer if present"]]}],
 faq:[["How do I get readable XML back?","Use XML Formatter."]],
 related:["xml-format","xml-validator","xml-diff","html-minify"]
};
TOOL_DOCS["yaml-format"]={
 lead:"Normalise simple YAML to two space indentation, with consistent quoting for values that need it. It handles nested maps and lists of scalars.",
 steps:["Paste YAML.","Press Run.","Copy the formatted YAML."],
 tips:["Comments are dropped, so keep a copy if they matter."],
 traps:["Lists of maps, anchors and multi-line strings are not supported and produce an error with the line number.","Strings that look like numbers, booleans or null are quoted so the type is preserved."],
 cheat:[{t:"Quoting rules",c:["Value","Written as"],r:[["true","true (boolean)"],["\"true\"","\"true\""],["a: b","\"a: b\""],["empty string","\"\""],["plain text","plain text"]]}],
 faq:[["Why did my comments disappear?","The formatter rebuilds the document from parsed values."]],
 related:["yaml-json","yaml-toml","yaml-codegen","yaml-xml"]
};
TOOL_DOCS["opml-viewer"]={
 lead:"Show an OPML file, such as a feed subscription export, as an indented outline of folders and feeds with their URLs.",
 steps:["Paste OPML XML.","Press Run.","Read the counts of feeds and folders and the outline."],
 tips:["Use it to review a subscription export before importing it into another reader."],
 traps:["The file must be valid XML with outline elements.","A node counts as a feed only if it has an xmlUrl, and as a folder only if it has child outlines."],
 cheat:[{t:"OPML attributes read",c:["Attribute","Used for"],r:[["text or title","Display name"],["xmlUrl","Feed URL, marks a feed"],["htmlUrl","Not shown"],["title element in head","Document title"]]}],
 faq:[["Does it fetch the feeds?","No. It only reads the pasted text."]],
 related:["xml-format","xml-json","xml-xpath","xml-validator"]
};

TOOL_DOCS["json5-tool"]={
 lead:"Convert JSON5 to strict JSON by removing comments, quoting keys, converting single quoted strings, dropping trailing commas and rewriting hex numbers. It lists the relaxations it normalised.",
 steps:["Paste JSON5.","Press Run.","Copy the strict JSON and read the list of normalisations."],
 tips:["Use it to turn a hand written config into something any JSON parser accepts."],
 traps:["NaN and Infinity have no JSON form and are written as null.","If the text is still invalid after the relaxations are applied, it reports the parser error."],
 cheat:[{t:"JSON5 features handled",c:["JSON5","Strict JSON"],r:[["// comment","removed"],["'text'","\"text\""],["key: 1","\"key\": 1"],["[1, 2,]","[1, 2]"],["0x3","3"],[".5","0.5"],["NaN, Infinity","null"]]}],
 faq:[["Is this a full JSON5 parser?","No. It is a set of text normalisations followed by JSON.parse."]],
 related:["json-fixer","json-validate","json-format","json-cleaner"]
};
TOOL_DOCS["json-fixer"]={
 lead:"Repair common JSON mistakes: single quotes, comments, unquoted keys, trailing commas, Python True, False and None, and a byte-order mark. It lists each fix applied.",
 steps:["Paste the broken JSON.","Press Run.","Review the repaired JSON and the fixes list."],
 tips:["Read the fixes list. If a fix looks wrong, correct the source rather than trusting the output."],
 traps:["Structural damage such as a missing bracket or comma is not guessed at. It reports the parser error instead.","The True, False and None replacements are textual, so those words inside strings may also change."],
 cheat:[{t:"Fixes applied",c:["Problem","Fix"],r:[["'single quotes'","double quotes"],["// and /* */ comments","removed"],["unquoted key:","\"key\":"],["True / False / None","true / false / null"],["trailing comma","removed"],["byte-order mark","stripped"]]}],
 faq:[["Can it fix a missing brace?","No. That needs a human decision."]],
 related:["json-validate","json5-tool","json-format","json-cleaner"]
};
TOOL_DOCS["json-cleaner"]={
 lead:"Strip noise from JSON: remove nulls, empty strings, empty objects and arrays, and duplicate scalar values in arrays, then pretty-print the result.",
 steps:["Paste JSON.","Tick the clean-up options you want.","Press Run and read the counts of what was removed."],
 tips:["Run it before storing or diffing payloads from APIs that pad responses with empty fields."],
 traps:["Removing nulls can change meaning if null is significant to a consumer.","Cleaning is applied from the inside out, so an object that becomes empty is removed when the empty-objects option is on.","Duplicates are removed only for scalar array values, not objects."],
 cheat:[{t:"Options",c:["Option","Removes"],r:[["Remove nulls","null values and array entries"],["Remove empty strings","\"\""],["Remove empty objects / arrays","{} and []"],["De-duplicate scalar arrays","repeated strings, numbers, booleans"]]}],
 faq:[["Are all four options on by default?","Yes."]],
 related:["json-format","json-sortkeys","json-fixer","json-flatten"]
};
TOOL_DOCS["json-proto"]={
 lead:"Generate a Protocol Buffers proto3 schema from a sample JSON object, with nested messages, repeated fields and numbered fields.",
 steps:["Paste a JSON object, or an array whose first item is used.","Set the Message name.","Press Run and copy the .proto definition."],
 tips:["Treat the field numbers as a draft. Once published, never renumber fields."],
 traps:["Integers map to int64, other numbers to double and null falls back to string.","Repeated fields are typed from the first array element only.","Nested objects become messages named after their key."],
 cheat:[{t:"Type mapping",c:["JSON","proto3"],r:[["42","int64"],["3.5","double"],["true","bool"],["\"text\"","string"],["[1,2]","repeated int64"],["{...}","nested message"]]}],
 faq:[["Is the field order preserved?","Yes. Fields are numbered 1, 2, 3 in key order."]],
 related:["json-codegen","json-schema","avro-schema","json-ts"]
};
TOOL_DOCS["json-php"]={
 lead:"Convert JSON into a PHP array literal using array() syntax, with associative arrays for objects.",
 steps:["Paste JSON.","Press Run.","Paste the result into your PHP file."],
 tips:["Use it to embed static config or test fixtures without calling json_decode at runtime."],
 traps:["Strings are single quoted with backslashes and single quotes escaped.","Empty objects and empty arrays both become array()."],
 cheat:[{t:"Mapping",c:["JSON","PHP"],r:[["null","NULL"],["true","true"],["\"x\"","'x'"],["[1,2]","array(1, 2)"],["{\"a\":1}","array('a' => 1)"]]}],
 faq:[["Does the output end with a semicolon?","Yes, so it can be assigned or returned directly after you add the variable."]],
 related:["json-codegen","json-python","json-go","json-ts"]
};
TOOL_DOCS["json-codegen"]={
 lead:"Generate typed model classes from sample JSON for Java, C#, Dart, Objective-C or JavaScript (JSDoc), with nested objects becoming their own classes.",
 steps:["Paste a JSON object.","Choose the Language and a Root class name.","Press Run and copy the classes."],
 tips:["Use a representative sample with every field populated so the types are inferred correctly."],
 traps:["Types come from one sample, so optional fields and unions are not captured.","The root class name is converted to PascalCase."],
 cheat:[{t:"Languages",c:["Option","Output"],r:[["Java","Classes with fields"],["C#","Classes with properties"],["Dart","Dart classes"],["Objective-C","Interface declarations"],["JavaScript (JSDoc)","Typedef style comments"]]}],
 faq:[["Need Python, Go or TypeScript?","Use JSON to Python, JSON to Go or JSON to TypeScript, or the XML and YAML code generators."]],
 related:["xml-codegen","yaml-codegen","json-ts","json-python"]
};
TOOL_DOCS["xml-codegen"]={
 lead:"Generate typed classes from sample XML for Java, C#, Dart, Objective-C, JavaScript, Python, Go or TypeScript, or output a JSON Schema.",
 steps:["Paste an XML document whose root has child elements or attributes.","Choose the Language and an optional Root class name.","Press Run."],
 tips:["Leave Root class name blank to use the root element's name."],
 traps:["The root element must contain child elements or attributes, otherwise it errors.","Types are inferred from one sample, so repeated elements and optional parts depend on what the sample contains."],
 cheat:[{t:"Language choices",c:["Option","Notes"],r:[["Java, C#, Dart, Objective-C","Class definitions"],["JavaScript (JSDoc)","Typedef comments"],["Python, Go, TypeScript","Typed models"],["JSON Schema","Schema instead of code"]]}],
 faq:[["Are attributes included?","The generator reads them with the XML, as the tool treats attributes and children together."]],
 related:["json-codegen","yaml-codegen","xml-json","xml-validator"]
};
TOOL_DOCS["yaml-codegen"]={
 lead:"Generate typed classes from sample YAML for Java, C#, Dart, Objective-C, JavaScript, Python, Go or TypeScript, or output a JSON Schema.",
 steps:["Paste YAML with a map at the top level (or a list of maps).","Choose the Language and Root class name.","Press Run."],
 tips:["Use a complete example config so every property is present."],
 traps:["The YAML must be a map or list of maps, otherwise it errors.","The parser covers simple YAML. Complex features may not parse."],
 cheat:[{t:"Language choices",c:["Option","Notes"],r:[["Java, C#, Dart, Objective-C","Class definitions"],["JavaScript (JSDoc)","Typedef comments"],["Python, Go, TypeScript","Typed models"],["JSON Schema","Schema instead of code"]]}],
 faq:[["Can I start from JSON instead?","Use JSON Code Generator."]],
 related:["json-codegen","xml-codegen","yaml-json","yaml-format"]
};
TOOL_DOCS["xml-xpath"]={
 lead:"Run an XPath expression against pasted XML and list the matching nodes or the number, string or boolean result, or extract all text content.",
 steps:["Paste XML.","Enter an XPath expression such as //book/title.","Press Run, or tick the text option to extract all text instead."],
 tips:["Start broad with // and narrow the path with predicates."],
 traps:["XML must be well-formed, otherwise you get a parse error.","XPath runs in the browser's XPath 1.0 engine, and documents with default namespaces need namespace-aware expressions."],
 cheat:[{t:"XPath basics",c:["Expression","Selects"],r:[["//book","All book elements"],["/catalog/book[1]","First book under catalog"],["//book[@id='2']","Book with id 2"],["//book/title/text()","Title text"],["//@id","All id attributes"],["count(//book)","Number of books"]]}],
 faq:[["What does a match show?","Elements are shown as XML, attributes as @name = value and text nodes as text."]],
 related:["xml-xslt","xml-json","xml-validator","jsonpath"]
};
TOOL_DOCS["xml-xslt"]={
 lead:"Apply an XSLT stylesheet to an XML document in the browser and see the transformed output.",
 steps:["Paste the XML, then a line containing only ===, then the XSLT stylesheet.","Press Run.","Read the output."],
 tips:["Start from the sample, which produces a text list of titles."],
 traps:["Both sides must be valid XML, and the stylesheet must be accepted by the browser processor.","Browsers support XSLT 1.0. Safari removed its XSLT processor, so use Chrome or Firefox."],
 cheat:[{t:"Common XSLT elements",c:["Element","Purpose"],r:[["xsl:template match=\"/\"","Entry template"],["xsl:for-each select=\"//book\"","Loop"],["xsl:value-of select=\"title\"","Output a value"],["xsl:output method=\"text\"","Plain text output"],["xsl:if test=\"...\"","Conditional"]]}],
 faq:[["Where is the separator?","A line with only === between the XML and the stylesheet."]],
 related:["xml-xpath","xml-format","xml-validator","xml-json"]
};
TOOL_DOCS["xml-validator"]={
 lead:"Check that XML is well-formed and see statistics: root element, element and attribute counts, maximum depth and namespace.",
 steps:["Paste XML.","Press Run.","Read the verdict or the parser's error text."],
 tips:["Use it before sending XML to an API or committing a config file."],
 traps:["It checks well-formedness only. It does not validate against a DTD or XSD schema.","Common causes of failure are unclosed tags and unescaped & characters."],
 cheat:[{t:"Common errors",c:["Problem","Fix"],r:[["Unescaped &","Write &amp;"],["Unescaped <","Write &lt;"],["Unclosed tag","Add the closing tag"],["Mismatched tags","Match open and close names"],["Unquoted attribute","Quote the value"],["Two root elements","Wrap in a single root"]]}],
 faq:[["Does it validate against a schema?","No."]],
 related:["xml-format","xml-minify","xml-xpath","json-validate"]
};
TOOL_DOCS["yaml-xml"]={
 lead:"Convert simple YAML to XML, with lists turned into repeated item elements and a root element name you choose.",
 steps:["Paste YAML.","Set the Root element name.","Press Run."],
 tips:["Names containing invalid characters are changed to underscores."],
 traps:["List entries all become <item> elements, since XML has no list type.","The parser covers simple YAML only. Null values become empty elements."],
 cheat:[{t:"Mapping",c:["YAML","XML"],r:[["name: x","<name>x</name>"],["tags:\\n  - a","<tags><item>a</item></tags>"],["key: null","<key />"],["a & b","a &amp; b"]]}],
 faq:[["Can I convert XML to YAML?","Use XML to JSON, then a JSON to YAML converter."]],
 related:["json-xml","xml-json","yaml-json","yaml-csv"]
};
TOOL_DOCS["yaml-csv"]={
 lead:"Convert a YAML list of records into CSV, with the union of all keys as the header row.",
 steps:["Paste YAML as a list of maps.","Press Run.","Copy the CSV."],
 tips:["Records can have different keys. Missing values become empty cells."],
 traps:["Every list item must be a map, otherwise it errors.","Nested objects and lists inside a record are written as JSON text in the cell."],
 cheat:[{t:"Example",c:["YAML","CSV"],r:[["- id: 1\\n  name: Asha","id,name\\n1,Asha"],["A single map","One data row"]]}],
 faq:[["Is the header order fixed?","It follows the order in which keys first appear."]],
 related:["csv-json","yaml-json","json-csv","csv-xml"]
};
TOOL_DOCS["toml-validator"]={
 lead:"Check TOML syntax for a common subset (tables, strings, numbers, booleans, arrays and inline tables) and report errors with line numbers.",
 steps:["Paste TOML.","Press Run.","Fix any reported line."],
 tips:["Use it for pyproject.toml style files before committing."],
 traps:["Multi-line strings and multi-line arrays are outside the supported subset and are reported as errors even though real TOML allows them.","It validates syntax, not tool-specific keys."],
 cheat:[{t:"TOML syntax",c:["Syntax","Meaning"],r:[["[table]","Table header"],["[[items]]","Array of tables"],["key = \"text\"","String"],["n = 1_000","Integer with underscores"],["list = [1, 2]","Array"],["pt = { x = 1 }","Inline table"],["# note","Comment"]]}],
 faq:[["What if my valid TOML is rejected?","It may use a feature outside this subset, such as multi-line values."]],
 related:["toml-json","yaml-toml","ini-json","json-validate"]
};
TOOL_DOCS["csv-multiline"]={
 lead:"Show a CSV as readable records, one block per row with each column on its own line as header: value.",
 steps:["Paste CSV with a header row.","Press Run.","Read each record block."],
 tips:["Handy for wide files where a table is too wide to read."],
 traps:["The output is for reading, not for loading, and the header row is not repeated as data."],
 cheat:[{t:"Layout",c:["Input","Output"],r:[["id,name\n1,Asha","Record 1 header line, then id: 1 and name: Asha on separate lines"]]}],
 faq:[["Does it keep quoted commas?","Yes, cells are parsed as standard CSV first."]],
 related:["csv-profile","csv-validate","csv-studio","csv-json"]
};
TOOL_DOCS["csv-escape"]={
 lead:"Escape text for CSV or parse a CSV record into its fields. It quotes fields containing commas, quotes or line breaks and doubles inner quotes.",
 steps:["Choose Action: Escape one field per line, Unescape one record, or Escape the whole input as one field.","Paste text.","Press Run."],
 tips:["Use the whole-input mode to put a multi-line note into a single CSV cell."],
 traps:["Unescape reads only the first record.","A field is quoted only when it contains a comma, quote or newline, so leading or trailing spaces are not protected."],
 cheat:[{t:"CSV quoting rules",c:["Field","Escaped"],r:[["plain","plain"],["a,b","\"a,b\""],["say \"hi\"","\"say \"\"hi\"\"\""],["two\\nlines","\"two\\nlines\""]]}],
 faq:[["What is the escape for a quote?","Double it inside a quoted field."]],
 related:["csv-format","csv-validate","csv-split-col","json-escape"]
};
TOOL_DOCS["tsv-converter"]={
 lead:"Convert tab separated values to JSON, XML, an HTML table or CSV, using the first row as headers.",
 steps:["Paste TSV with a header row.","Choose Convert to.","Press Run."],
 tips:["Copying a range from a spreadsheet gives TSV directly."],
 traps:["Blank lines are skipped, and at least one data row is needed.","Header names become XML tag names with invalid characters replaced."],
 cheat:[{t:"Outputs",c:["Target","Shape"],r:[["JSON","Array of objects"],["XML","<rows><row>...</row></rows>"],["HTML table","thead and tbody"],["CSV","Comma separated with quoting"]]}],
 faq:[["Can I reverse CSV to TSV?","Use TSV Convert and tick the CSV option."]],
 related:["tsv-convert","csv-json","csv-html","csv-xml"]
};
TOOL_DOCS["random-xml"]={
 lead:"Generate sample XML with random records for testing parsers and transforms. You choose the root element, item element and 1 to 50 items.",
 steps:["Set Root element, Item element and Items.","Press Run.","Copy the XML."],
 tips:["Use it to produce quick input for XPath and XSLT experiments."],
 traps:["Values are random each run and use small fixed name and city lists.","Each item has an id attribute and name, city, amount, date and active children."],
 cheat:[{t:"Item fields",c:["Field","Content"],r:[["id attribute","1, 2, 3 ..."],["name","From a list of names"],["city","From a list of cities"],["amount","Random number with two decimals"],["date","A date in the last year"],["active","true or false"]]}],
 faq:[["Is it reproducible?","No. Use Seeded Test Data if you need repeatable data."]],
 related:["mock-data","xml-xpath","xml-format","seeded-test-data"]
};
TOOL_DOCS["rtf-text"]={
 lead:"Extract plain text from RTF by dropping formatting and header groups such as font tables, and decoding line breaks, tabs, hex escapes and unicode escapes.",
 steps:["Paste RTF starting with {\\rtf1.","Press Run.","Copy the plain text."],
 tips:["Paste the file contents from a text editor, not from a word processor."],
 traps:["Images, tables and embedded objects are skipped, not converted.","Only a basic subset of control words is understood, so complex documents may lose text."],
 cheat:[{t:"RTF control words handled",c:["Control word","Text result"],r:[["\\par, \\line","new line"],["\\tab","tab"],["\\'e9","character from hex code"],["\\u8212?","unicode character"],["\\\\ \\{ \\}","literal backslash or braces"],["\\~","space"]]}],
 faq:[["Does it handle .doc or .docx?","No. Use Word to Text or DOCX Text for those."]],
 related:["docx-text","pdf-text","text-cleaner","strip-html"]
};
TOOL_DOCS["csv-charts"]={
 lead:"Draw a bar, line or pie chart from CSV in the page. The first column provides labels and every fully numeric column after it becomes a series.",
 steps:["Paste CSV with a header row and at least two data rows.","Pick Bar, Line or Pie.","Press Run to see the chart."],
 tips:["Keep label values short so the axis stays readable."],
 traps:["A column is plotted only if every value in it is numeric.","Pie uses the first numeric column only."],
 cheat:[{t:"Chart types",c:["Type","Uses"],r:[["Bar","All numeric columns as grouped bars"],["Line","All numeric columns as lines"],["Pie","First numeric column"]]}],
 faq:[["Can I get a Chart.js config instead?","Use CSV Chart Config."]],
 related:["csv-chart-config","csv-studio","csv-pivot","csv-profile"]
};

TOOL_DOCS["data-vault-gen"]={
 lead:"Generate Data Vault 2.0 DDL for hubs, links and satellites from a short model description, with hash keys for Snowflake, PostgreSQL or BigQuery.",
 steps:["Describe the model one line at a time: hub name: key columns, link name: own columns | hub, hub, sat name: attributes.","Pick the Dialect and Hash function (SHA-256 or MD5).","Press Run and review the DDL."],
 tips:["Name a satellite after its parent, such as sat customer for hub customer."],
 traps:["At least one hub is required, and every satellite must match a hub or link name or start with its name plus an underscore.","Lines that do not match hub, link or sat syntax raise an error. Lines starting with # are comments."],
 cheat:[{t:"Input syntax",c:["Line","Meaning"],r:[["hub customer: customer_id","Hub with business key"],["link order_line: order_id | customer, product","Link with own columns and parent hubs"],["link x: customer, product","Link with parents only"],["sat customer: name, email","Satellite on hub customer"]]},
  {t:"Options",c:["Option","Values"],r:[["Dialect","Snowflake, PostgreSQL, BigQuery"],["Hash function","SHA-256, MD5"]]}],
 faq:[["Why a hash key?","Hash keys are computed from business keys, so loads do not need key lookups."]],
 related:["surrogate-key","star-schema","fact-designer","scd2-merge"]
};
TOOL_DOCS["debezium-gen"]={
 lead:"Generate a Debezium connector JSON for PostgreSQL, MySQL or SQL Server, with snapshot mode, schema registry choice, optional tombstones, heartbeat and the outbox pattern.",
 steps:["Enter 'host:port | database | schema.table, schema.table | server name'.","Pick Source database, Snapshot mode and Schema registry, and tick the options you need.","Press Run and submit the JSON to Kafka Connect."],
 tips:["Credentials are written as file config provider references, so keep the secrets in the properties file."],
 traps:["The MySQL config sets a fixed database.server.id, so change it if you run several connectors against one server.","Decimals are handled as strings. Consumers must parse them.","Choose snapshot mode never only when the tables are already caught up."],
 cheat:[{t:"Snapshot modes",c:["Mode","Behaviour"],r:[["initial","Snapshot, then stream"],["when_needed","Snapshot only if offsets are lost"],["never","Stream only"],["schema_only","Schemas without data"]]},
  {t:"Registry options",c:["Option","Converter"],r:[["Confluent / Apicurio (Avro)","AvroConverter"],["JSON Schema","JsonConverter with schemas disabled"],["None","String key, JSON value"]]}],
 faq:[["Is it different from the simple CDC config tool?","Yes, it adds MySQL and SQL Server, registry and outbox options."]],
 related:["kafka-config","kafka-topic","streaming-gen","kafka-lag"]
};
TOOL_DOCS["streaming-gen"]={
 lead:"Generate a streaming job skeleton from an event schema: Flink SQL, Spark Structured Streaming in PySpark or Scala, reading a Kafka topic and writing to a chosen sink.",
 steps:["List the event schema, one 'column: type' per line.","Choose Engine, Kafka topic, Payload format, Sink, Watermark column and delay.","Press Run and replace the business logic section."],
 tips:["Pick the watermark column carefully. It should be the event time, not the processing time."],
 traps:["Flink output runs in order: configuration, source, view, sink, statement set.","The default start mode replays from the earliest offset, so change it for a fresh deploy that must not replay history.","The Kafka bootstrap address and schema registry URL are placeholders."],
 cheat:[{t:"Options",c:["Option","Choices"],r:[["Engine","Flink SQL, PySpark, Scala"],["Payload format","JSON, CSV, Avro (schema registry)"],["Sink","Console, Kafka topic, Iceberg table, Parquet files"]]}],
 faq:[["What does the watermark do?","It tells the engine how late events can arrive before a window closes."]],
 related:["debezium-gen","kafka-topic","kafka-partitions","pyspark-template"]
};
TOOL_DOCS["airflow-validator"]={
 lead:"Statically review an Airflow DAG file for Airflow 2.x or 3.x and get errors, warnings and notes: schedule, start_date, catchup, retries, SLAs, timeouts, tags and dependency problems.",
 steps:["Paste the DAG Python file.","Pick the Airflow version.","Press Run and work through errors first, then warnings."],
 tips:["Use it in review alongside real tests such as importing the DAG with airflow dags list."],
 traps:["It is text based, not an import test, so it can miss problems that only appear at parse time.","schedule_interval is an error on Airflow 3 and only a note on Airflow 2."],
 cheat:[{t:"Selected checks",c:["Finding","Severity"],r:[["No DAG definition found","ERROR"],["No start_date, or start_date from datetime.now()","ERROR"],["schedule_interval on Airflow 3","ERROR"],["Dependency cycle","ERROR"],["No schedule, catchup=True, no retries, no sla, depends_on_past","WARN"],["No tags, owner or execution_timeout","INFO"]]}],
 faq:[["Is my code sent anywhere?","No. The check runs in your browser."]],
 related:["airflow-dag","cron-airflow","backfill-planner","docker-stack"]
};
TOOL_DOCS["parity-runner"]={
 lead:"Compare two datasets (CSV or JSON) by key columns to prove a migration or rewrite matches: rows only in A or B and changed values per column, with optional numeric tolerance.",
 steps:["Paste Dataset A, then Dataset B in the second box. Both can be CSV or JSON.","Enter the Key columns, and optionally a Numeric tolerance and Ignore columns.","Tick case-insensitive comparison if needed and press Run."],
 tips:["Set a small numeric tolerance when comparing floating point results across engines."],
 traps:["Duplicate keys in either dataset stop the run, so dedupe or extend the key.","Every key column must exist in both datasets.","All values are compared as text unless a tolerance makes both sides numeric."],
 cheat:[{t:"Inputs",c:["Field","Purpose"],r:[["Key columns","Comma list that identifies a row"],["Numeric tolerance","Blank means exact"],["Ignore columns","Skipped in the comparison"],["Case-insensitive","Ignore text case"]]}],
 faq:[["What formats are accepted?","CSV with a header, a JSON array, or JSON lines."]],
 related:["schema-diff","csv-dedupe","csv-profile","json-diff"]
};
TOOL_DOCS["seeded-test-data"]={
 lead:"Generate repeatable fake rows from a CREATE TABLE statement, as INSERT statements or CSV. The same seed always gives the same data.",
 steps:["Paste a CREATE TABLE statement.","Set Rows (1 to 500), Seed, Output and the INSERT quoting Dialect.","Tick edge-case rows if you want awkward values, then press Run."],
 tips:["Commit the seed with your test so every run uses the same data."],
 traps:["Values are inferred from column types and names, so unusual types may get generic values.","Edge-case rows add apostrophes, emoji, extreme numbers, NULLs and leap days, and NULLs are only used where the column allows them.","The data is fake and not suitable for anything that needs realism."],
 cheat:[{t:"Options",c:["Option","Choices"],r:[["Output","INSERT statements, CSV"],["Dialect","ANSI / Snowflake / Postgres, MySQL (backticks), BigQuery"],["Rows","1 to 500"],["Seed","Any text"]]}],
 faq:[["How is it different from Mock Data?","Mock Data is random each run. This one is seeded and follows your table definition."]],
 related:["mock-data","csv-sql","json-sql","schema-converter"]
};
TOOL_DOCS["er-diagrammer"]={
 lead:"Draw an entity relationship diagram from DBML, SQL CREATE TABLE or Prisma, then export a data dictionary, Mermaid, DBML or DDL, or diff against a newer schema.",
 steps:["Paste a schema and choose the Input format, or leave Auto-detect.","Press Draw diagram.","Download SVG or PNG, or use Export for a dictionary, Mermaid, DBML or DDL.","Paste a newer schema in the second box and use Migration diff for up and down SQL."],
 tips:["Use the Mermaid export to put the diagram in a README."],
 traps:["Diagrams come from what you paste, not from a live database.","The migration diff includes lock warnings. Review them before running changes."],
 cheat:[{t:"Exports",c:["Export","Output"],r:[["Data dictionary (Markdown)","Tables and columns"],["Mermaid","erDiagram text"],["DBML","DBML text"],["DDL","CREATE TABLE statements"],["Migration diff","Up, down and lock warnings"]]}],
 faq:[["Which formats are read?","DBML, SQL DDL and Prisma schema."]],
 related:["mermaid-erd","schema-diff","star-schema","sql-lineage"]
};
TOOL_DOCS["sql-lineage"]={
 lead:"Build lineage from pipeline SQL: table dependencies and execution order, column lineage, a PII trace and a what-if impact view of everything downstream of a table.",
 steps:["Paste one or more SQL statements, such as CREATE TABLE ... AS SELECT.","Press Build lineage.","Pick a table in the What-if selector to see what is downstream.","Read the lineage report."],
 tips:["Paste the whole pipeline so cross-statement dependencies are linked."],
 traps:["Lineage is derived from SQL text, so dynamic SQL, macros and templated queries are not resolved.","Treat column lineage as a guide and check complex expressions."],
 cheat:[{t:"Report sections",c:["Section","Shows"],r:[["Execution order","Which table builds first"],["Column lineage","Where each column comes from"],["PII trace","Columns that carry PII-like names"],["Impact","Tables downstream of a chosen table"]]}],
 faq:[["Does it run my SQL?","No. It only parses the text."]],
 related:["dbt-lineage","dbt-manifest-lineage","er-diagrammer","sql-explainer"]
};
TOOL_DOCS["parquet-viewer"]={
 lead:"Open a Parquet, Avro, Avsc, Feather or Arrow file in the browser to see a summary, a column profile, a data preview and generated CREATE TABLE DDL. The tool states the file is read locally and nothing is uploaded.",
 steps:["Pick a .parquet, .avro, .avsc, .feather or .arrow file.","Read the summary, profile and preview.","Choose a DDL dialect to get a CREATE TABLE statement."],
 tips:["Start with a small file to confirm the schema before opening large ones."],
 traps:["Very large files may be slow or run out of browser memory.","The DDL is inferred from the file schema, so review precision and nullability."],
 cheat:[{t:"DDL dialects",c:["Dialect","Select value"],r:[["PostgreSQL","postgres"],["Snowflake","snowflake"],["BigQuery","bigquery"],["MySQL","mysql"],["SQL Server","sqlserver"],["DuckDB","duckdb"]]}],
 faq:[["Which formats are accepted?","Parquet, Avro, Avsc, Feather and Arrow files."]],
 related:["parquet-designer","avro-schema","schema-converter","iceberg-table"]
};
TOOL_DOCS["file-cost-analysis"]={
 lead:"Analyse a warehouse cost export (Snowflake metering or query history, BigQuery job history, or generic credits, bytes and duration columns) to get a cost breakdown. It parses the file locally and never connects to a warehouse.",
 steps:["Pick a .csv, .tsv or .json export, or paste its contents.","Choose the Export type, or leave Auto-detect.","For query history, set the Warehouse size and the price per credit (or per TB billed).","Press Analyse cost and download the breakdown CSV if needed."],
 tips:["Use Load sample QUERY_HISTORY to see the expected columns first."],
 traps:["Query history has timings but no credits, so cost is an estimate from warehouse size and price.","The size choices in the tool run from X-Small to 2X-Large only.","Results are only as good as the export. Check the date range."],
 cheat:[{t:"Export types",c:["Type","Source"],r:[["metering","Snowflake WAREHOUSE_METERING_HISTORY, has credits"],["query","Snowflake QUERY_HISTORY, timings but no credits"],["bigquery","BigQuery job history, bytes billed"],["generic","Any credits, bytes or duration columns"]]},
  {t:"Credits per hour",c:["Size","Credits/hr"],r:[["X-Small","1"],["Small","2"],["Medium","4"],["Large","8"],["X-Large","16"],["2X-Large","32"]]}],
 faq:[["Is the export uploaded?","No. The tool states nothing is uploaded and nothing connects to a warehouse."]],
 related:["snowflake-cost","cost-per-query","warehouse-compare","snowflake-sizer"]
};
TOOL_DOCS["dbt-manifest-lineage"]={
 lead:"Load a dbt manifest.json to draw lineage and get a report with build order, per-model lineage, test coverage and impact analysis. The tool states the manifest is parsed locally.",
 steps:["Pick manifest.json or paste its contents, or load the sample manifest.","Press Draw lineage.","Choose a model in the Impact selector to see what is downstream.","Download the SVG or the report if needed."],
 tips:["Generate the manifest with dbt compile or dbt build and use the file from the target folder."],
 traps:["Manifests for big projects can be large and slow in a browser.","Lineage reflects the state when the manifest was produced."],
 cheat:[{t:"Report contents",c:["Section","Shows"],r:[["Build order","Models in dependency order"],["Per-model lineage","Parents and children"],["Test coverage","Tests attached to models"],["Impact","Models downstream of the chosen one"]]}],
 faq:[["Where is manifest.json?","dbt writes it to the target folder after a run, such as target/manifest.json."]],
 related:["dbt-lineage","sql-lineage","dbt-model","dbt-tests"]
};
TOOL_DOCS["transfer-time"]={
 lead:"Estimate how long a data transfer takes from size or rows times row size, link speed and efficiency, with a comparison across other link speeds.",
 steps:["Choose Size given as: Total data size, or Rows x average row size.","Enter the size (MB, GB, TB or PB) or rows and bytes per row.","Enter the link speed (Mbps, Gbps, MB/s or GB/s) and efficiency.","Press Run."],
 tips:["Use 70 to 85 percent efficiency as the tool suggests for real transfers with TLS and small files."],
 traps:["Units are decimal: 1 GB is 1,000 MB and 1 Gbps is 1,000 Mbps.","Parallel streams, compression and per-file overhead change the real figure.","Efficiency must be between 1 and 100."],
 cheat:[{t:"Formula",c:["Step","Calculation"],r:[["Bits","bytes x 8"],["Raw time","bits / link speed in bits per second"],["Real time","raw time / (efficiency / 100)"]]},
  {t:"Speed conversions",c:["Unit","Bits per second"],r:[["1 Mbps","1,000,000"],["1 Gbps","1,000,000,000"],["1 MB/s","8,000,000"],["1 GB/s","8,000,000,000"]]}],
 faq:[["Does it tell me when it finishes?","Yes, it prints an approximate finish time from now."]],
 related:["spark-sizing","file-cost-analysis","bytes","file-splitter"]
};
