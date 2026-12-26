/* DE accelerator: snowflake-rbac + copy-into — scenario-executed.
   Run: node --test tests/de-acc-sfrbac.test.mjs */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
let els = {};
const tools = {};
const ctx = { console, __lazyFill: (id, obj) => { tools[id] = obj; }, $: (id) => els[id] || null };
ctx.window = ctx; ctx.globalThis = ctx;
vm.createContext(ctx);
for (const f of ["snowflake-rbac", "copy-into"])
  vm.runInContext(fs.readFileSync(path.join(ROOT, "assets/tools/data-engineering/" + f + ".js"), "utf8"), ctx, { filename: f });
const rbac = (inp, vals = {}) => { els = {}; for (const [k, v] of Object.entries(vals)) els[k] = { value: String(v) }; return tools["snowflake-rbac"].run(inp); };
const copy = (vals = {}) => {
  els = { cpTable: { value: "raw.orders" }, cpStage: { value: "@my_stage/incoming/" }, cpFormat: { value: "CSV" }, cpErr: { value: "ABORT_STATEMENT" } };
  for (const [k, v] of Object.entries(vals)) els[k] = { value: String(v) };
  return tools["copy-into"].run("");
};
const has = (out, line) => assert.ok(out.split("\n").some((l) => l.trim() === line), "missing exact line: " + line + "\n---\n" + out);
const lacks = (out, re) => assert.doesNotMatch(out, re);

/* ---------------- snowflake-rbac ---------------- */

test("rbac: legacy sample — access role, SYSADMIN ownership, all+future tables/views, warehouse", () => {
  const out = rbac("analyst | analytics.marts | select | compute_wh");
  has(out, "create role if not exists ANALYST;");
  assert.match(out, /grant ownership on role ANALYST to role SYSADMIN;/);
  has(out, "grant USAGE on database ANALYTICS to role ANALYST;");
  has(out, "grant USAGE on schema ANALYTICS.MARTS to role ANALYST;");
  has(out, "grant SELECT on all tables in schema ANALYTICS.MARTS to role ANALYST;");
  has(out, "grant SELECT on future tables in schema ANALYTICS.MARTS to role ANALYST;");
  has(out, "grant SELECT on all views in schema ANALYTICS.MARTS to role ANALYST;");
  has(out, "grant SELECT on future views in schema ANALYTICS.MARTS to role ANALYST;");
  has(out, "grant USAGE on warehouse COMPUTE_WH to role ANALYST;");
  has(out, "show grants to role ANALYST;");
  has(out, "show future grants in schema ANALYTICS.MARTS;");
});

test("rbac: read/write/admin tiers are exact privilege sets, admin has no ownership", () => {
  const read = rbac("r_read | analytics.marts | read | compute_wh");
  has(read, "grant SELECT on future tables in schema ANALYTICS.MARTS to role R_READ;");
  has(read, "grant READ on future stages in schema ANALYTICS.MARTS to role R_READ;");
  has(read, "grant USAGE on future file formats in schema ANALYTICS.MARTS to role R_READ;");
  has(read, "grant USAGE on future sequences in schema ANALYTICS.MARTS to role R_READ;");
  lacks(read, /grant (INSERT|UPDATE|DELETE|WRITE|CREATE)/);
  const write = rbac("r_write | analytics.marts | write | compute_wh");
  for (const p of ["SELECT", "INSERT", "UPDATE", "DELETE"])
    has(write, `grant ${p} on all tables in schema ANALYTICS.MARTS to role R_WRITE;`);
  has(write, "grant WRITE on future stages in schema ANALYTICS.MARTS to role R_WRITE;");
  has(write, "grant CREATE TABLE on schema ANALYTICS.MARTS to role R_WRITE;");
  has(write, "grant CREATE TEMPORARY TABLE on schema ANALYTICS.MARTS to role R_WRITE;");
  lacks(write, /grant (TRUNCATE|OWNERSHIP|ALL PRIVILEGES)/);
  const admin = rbac("r_admin | analytics.marts | admin | compute_wh");
  has(admin, "grant TRUNCATE on all tables in schema ANALYTICS.MARTS to role R_ADMIN;");
  has(admin, "grant APPLY on future masking policies in schema ANALYTICS.MARTS to role R_ADMIN;");
  has(admin, "grant APPLY on future row access policies in schema ANALYTICS.MARTS to role R_ADMIN;");
  has(admin, "grant CREATE SCHEMA on database ANALYTICS to role R_ADMIN;");
  has(admin, "grant OPERATE on warehouse COMPUTE_WH to role R_ADMIN;");
  has(admin, "grant MODIFY on warehouse COMPUTE_WH to role R_ADMIN;");
  lacks(admin, /OWNERSHIP on (all|future|schema|database|warehouse)/);
  // tier via controls must agree with the input field
  assert.match(rbac("r_read | a.b | read | wh", { rbTier: "read" }), /read tier/);
  assert.throws(() => rbac("r_read | a.b | select | wh", { rbTier: "read" }), /must say 'read'/);
  assert.throws(() => rbac("r_read | a.b | write | wh", { rbTier: "read" }), /pick one place/);
  lacks(rbac("r_read | a.b | read"), /on warehouse/); // tier warehouse privs need a named warehouse
});

test("rbac: scoped groups — database/schema/warehouse/stage/file-format/function privileges", () => {
  const out = rbac("etl | raw.landing | table:insert,update; view:select; schema:create stage,create file format; database:create schema,reference_usage; stage:read,write; file-format:usage; sequence:usage; function:usage; warehouse:usage,operate,monitor | etl_wh");
  has(out, "grant INSERT on future tables in schema RAW.LANDING to role ETL;");
  has(out, "grant SELECT on all views in schema RAW.LANDING to role ETL;");
  has(out, "grant CREATE STAGE on schema RAW.LANDING to role ETL;");
  has(out, "grant CREATE FILE FORMAT on schema RAW.LANDING to role ETL;");
  has(out, "grant CREATE SCHEMA on database RAW to role ETL;");
  has(out, "grant REFERENCE_USAGE on database RAW to role ETL;");
  has(out, "grant READ on all stages in schema RAW.LANDING to role ETL;");
  has(out, "grant WRITE on future stages in schema RAW.LANDING to role ETL;");
  has(out, "grant USAGE on future file formats in schema RAW.LANDING to role ETL;");
  has(out, "grant USAGE on future functions in schema RAW.LANDING to role ETL;");
  has(out, "grant OPERATE on warehouse ETL_WH to role ETL;");
  has(out, "grant MONITOR on warehouse ETL_WH to role ETL;");
  // scoped table:select must NOT leak into views (only bare legacy privs do)
  lacks(rbac("x | a.b | table:select"), /on (all|future) views/);
});

test("rbac: multiple schemas/databases + multiple warehouses with per-warehouse privs", () => {
  const out = rbac("analyst | analytics.marts, analytics.finance, raw.landing | select | compute_wh, etl_wh:usage+operate");
  for (const s of ["ANALYTICS.MARTS", "ANALYTICS.FINANCE", "RAW.LANDING"]) {
    has(out, `grant USAGE on schema ${s} to role ANALYST;`);
    has(out, `grant SELECT on future tables in schema ${s} to role ANALYST;`);
  }
  assert.equal(out.match(/grant USAGE on database ANALYTICS /g).length, 1, "database usage deduped");
  has(out, "grant USAGE on database RAW to role ANALYST;");
  has(out, "grant USAGE on warehouse COMPUTE_WH to role ANALYST;");
  has(out, "grant OPERATE on warehouse ETL_WH to role ANALYST;");
  lacks(out, /OPERATE on warehouse COMPUTE_WH/);
});

test("rbac: functional/access hierarchy via controls and directives, users get functional only", () => {
  const out = rbac("marts_read | analytics.marts | read | compute_wh", { rbFunctional: "ANALYST", rbUsers: "alice, bob" });
  has(out, "create role if not exists ANALYST;");
  has(out, "grant role MARTS_READ to role ANALYST;");
  has(out, "grant role ANALYST to user ALICE;");
  has(out, "grant role ANALYST to user BOB;");
  lacks(out, /grant role MARTS_READ to user/);
  const out2 = rbac([
    "marts_read | analytics.marts | read | compute_wh",
    "finance_read | analytics.finance | read | compute_wh",
    "functional: ANALYST inherits MARTS_READ, FINANCE_READ ; users=alice",
    "hierarchy: DATA_LEAD inherits ANALYST",
  ].join("\n"));
  has(out2, "grant role MARTS_READ to role ANALYST;");
  has(out2, "grant role FINANCE_READ to role ANALYST;");
  has(out2, "grant role ANALYST to role DATA_LEAD;");
  has(out2, "grant role ANALYST to user ALICE;");
  assert.equal(out2.match(/create role if not exists MARTS_READ;/g).length, 1, "role created once");
  assert.throws(() => rbac("a | db.s | read", { rbUsers: "alice" }), /never an access role directly/);
  assert.throws(() => rbac("functional: A inherits B\nhierarchy: B inherits A"), /hierarchy cycle/);
  assert.throws(() => rbac("functional: A inherits A"), /cannot inherit itself/);
  // granting an access role straight to a user warns loudly in the script
  assert.match(rbac("marts_read | a.b | read\nuser: alice = MARTS_READ"), /bypasses the functional-role layer/);
});

test("rbac: grant option on existing/direct grants only; future-only and existing-only modes", () => {
  const out = rbac("lead | analytics.marts | select | compute_wh", { rbGrantOption: "yes" });
  has(out, "grant SELECT on all tables in schema ANALYTICS.MARTS to role LEAD with grant option;");
  has(out, "grant USAGE on warehouse COMPUTE_WH to role LEAD with grant option;");
  assert.match(out, /grant SELECT on future tables in schema ANALYTICS\.MARTS to role LEAD; {2}-- future grants carry no grant option/);
  lacks(out, /future tables.*with grant option/);
  const fut = rbac("lead | analytics.marts | select", { rbFuture: "future" });
  has(fut, "grant SELECT on future tables in schema ANALYTICS.MARTS to role LEAD;");
  lacks(fut, /on all tables/);
  const ex = rbac("lead | analytics.marts | select", { rbFuture: "existing" });
  has(ex, "grant SELECT on all tables in schema ANALYTICS.MARTS to role LEAD;");
  lacks(ex, /on future tables/);
  assert.throws(() => rbac("lead | a.b | ownership", { rbFuture: "future" }), /OWNERSHIP cannot be granted on future/);
  assert.throws(() => rbac("lead | a.b | ownership", { rbGrantOption: "yes" }), /OWNERSHIP cannot be granted WITH GRANT OPTION/);
});

test("rbac: ownership / all-privileges warn, ownership copies current grants, never future", () => {
  const out = rbac("owner_r | analytics.marts | all privileges");
  assert.match(out, /⚠ ALL PRIVILEGES on tables is not least-privilege/);
  has(out, "grant ALL PRIVILEGES on future tables in schema ANALYTICS.MARTS to role OWNER_R;");
  const own = rbac("owner_r | analytics.marts | ownership");
  has(own, "grant ownership on all tables in schema ANALYTICS.MARTS to role OWNER_R copy current grants;");
  lacks(own, /ownership on future/);
});

test("rbac: named-object grants incl. stage/file-format/sequence/function signature", () => {
  const out = rbac([
    "grant: stage raw.landing.incoming : read,write to ETL",
    "grant: file-format raw.landing.csv_ff : usage to ETL",
    "grant: sequence raw.landing.order_seq : usage to ETL",
    "grant: function analytics.marts.margin(number, varchar) : usage to ANALYST_R",
    "grant: procedure analytics.marts.refresh_marts() : usage to ETL",
    "grant: warehouse etl_wh : usage,operate to ETL",
  ].join("\n"));
  has(out, "grant READ on stage RAW.LANDING.INCOMING to role ETL;");
  has(out, "grant WRITE on stage RAW.LANDING.INCOMING to role ETL;");
  has(out, "grant USAGE on file-format RAW.LANDING.CSV_FF to role ETL;");
  has(out, "grant USAGE on sequence RAW.LANDING.ORDER_SEQ to role ETL;");
  has(out, "grant USAGE on function ANALYTICS.MARTS.MARGIN(number, varchar) to role ANALYST_R;");
  has(out, "grant USAGE on procedure ANALYTICS.MARTS.REFRESH_MARTS() to role ETL;");
  has(out, "grant OPERATE on warehouse ETL_WH to role ETL;");
  assert.throws(() => rbac("grant: function a.b.f : usage to R"), /needs its argument signature/);
  assert.throws(() => rbac("grant: function a.b.f(money) : usage to R"), /not a recognised Snowflake type/);
  assert.throws(() => rbac("grant: stage a.b.s : usage to R"), /stages take READ\/WRITE/);
});

test("rbac: ownership transfer variants — table copy, schema with objects, revoke, role", () => {
  const out = rbac([
    "transfer: table analytics.marts.orders to MARTS_OWNER copy grants",
    "transfer: schema analytics.marts to MARTS_OWNER copy grants with objects",
    "transfer: warehouse etl_wh to PLATFORM revoke grants",
    "transfer: role LEGACY_ANALYST to SYSADMIN_OWNED",
  ].join("\n"));
  has(out, "grant ownership on table ANALYTICS.MARTS.ORDERS to role MARTS_OWNER copy current grants;");
  has(out, "grant ownership on schema ANALYTICS.MARTS to role MARTS_OWNER copy current grants;");
  has(out, "grant ownership on all tables in schema ANALYTICS.MARTS to role MARTS_OWNER copy current grants;");
  has(out, "grant ownership on all file formats in schema ANALYTICS.MARTS to role MARTS_OWNER copy current grants;");
  has(out, "grant ownership on warehouse ETL_WH to role PLATFORM revoke current grants;");
  assert.match(out, /revoke current grants strips every existing grant/);
  has(out, "grant ownership on role LEGACY_ANALYST to role SYSADMIN_OWNED;");
  assert.throws(() => rbac("transfer: table a.b.t to R copy grants with objects"), /only applies to a schema/);
});

test("rbac: masking policy variants + apply SQL; row access policy + apply SQL", () => {
  const out = rbac([
    "masking: governance.policies.email_mask on analytics.marts.customers.email type=string mask=sha2 exempt=ANALYST,DATA_ADMIN applier=POLICY_ADMIN",
    "masking: governance.policies.salary_mask on hr.payroll.salary type=number exempt=HR_ADMIN",
    "row-access: governance.policies.region_filter on analytics.marts.orders.region allowed=US|EU exempt=DATA_ADMIN applier=POLICY_ADMIN",
  ].join("\n"));
  has(out, "create masking policy if not exists GOVERNANCE.POLICIES.EMAIL_MASK as (val STRING) returns STRING ->");
  has(out, "case when is_role_in_session('ANALYST') or is_role_in_session('DATA_ADMIN') then val else sha2(val) end;");
  has(out, "alter table ANALYTICS.MARTS.CUSTOMERS modify column EMAIL set masking policy GOVERNANCE.POLICIES.EMAIL_MASK;");
  has(out, "create masking policy if not exists GOVERNANCE.POLICIES.SALARY_MASK as (val NUMBER) returns NUMBER ->");
  has(out, "case when is_role_in_session('HR_ADMIN') then val else 0 end;");
  has(out, "grant apply on masking policy GOVERNANCE.POLICIES.EMAIL_MASK to role POLICY_ADMIN;");
  has(out, "create row access policy if not exists GOVERNANCE.POLICIES.REGION_FILTER as (val STRING) returns boolean ->");
  has(out, "is_role_in_session('DATA_ADMIN') or val in ('US', 'EU');");
  has(out, "alter table ANALYTICS.MARTS.ORDERS add row access policy GOVERNANCE.POLICIES.REGION_FILTER on (REGION);");
  has(out, "grant apply on row access policy GOVERNANCE.POLICIES.REGION_FILTER to role POLICY_ADMIN;");
  // literals are escaped, not injected
  const esc = rbac("row-access: db.s.pol on db.s.t.region allowed=O'Brien|US exempt=ADMIN_R");
  assert.match(esc, /val in \('O''Brien', 'US'\)/);
  assert.throws(() => rbac("masking: db.s.pol on db.s.t.email type=string"), /needs exempt=/);
  assert.throws(() => rbac("masking: db.s.pol on db.s.t.salary type=number mask=redact exempt=R"), /does not fit a number/);
  assert.throws(() => rbac("row-access: db.s.pol on db.s.t.region exempt=R"), /needs allowed=/);
  assert.throws(() => rbac("row-access: db.s.pol on db.s.t.region allowed=US|US exempt=R"), /repeats 'US'/);
  assert.throws(() => rbac("row-access: db.s.pol on db.s.t.code type=number allowed=US exempt=R"), /is not a number/);
});

test("rbac: quoted identifiers keep case and re-escape; owner pattern can be turned off", () => {
  const out = rbac('"Analyst Role" | analytics."My Schema" | select');
  has(out, 'create role if not exists "Analyst Role";');
  has(out, 'grant SELECT on future tables in schema ANALYTICS."My Schema" to role "Analyst Role";');
  const noOwner = rbac("analyst | a.b | select", { rbOwner: "none" });
  lacks(noOwner, /grant ownership on role/);
});

test("rbac: invalid input fails loudly — injection, system roles, scopes, duplicates", () => {
  assert.throws(() => rbac(""), /one grant line per access role/);
  assert.throws(() => rbac("bad role; drop | a.b | select"), /not a plain/);
  assert.throws(() => rbac("analyst | a.b.c | select"), /two parts/);
  assert.throws(() => rbac("analyst | a.b | select | wh | extra"), /Extra fields are not silently dropped/);
  assert.throws(() => rbac("analyst | a.b"), /got 2 field/);
  assert.throws(() => rbac("public | a.b | select"), /system role/);
  assert.throws(() => rbac("accountadmin | a.b | select"), /system role/);
  assert.throws(() => rbac("analyst | a.b | fly"), /Unknown privilege 'fly' for table/);
  assert.throws(() => rbac("analyst | a.b | view:insert"), /views are read-only/);
  assert.throws(() => rbac("analyst | a.b | bogus:select"), /Unknown privilege scope 'bogus'/);
  assert.throws(() => rbac("analyst | a.b, a.b | select"), /listed twice/);
  assert.throws(() => rbac("analyst | a.b | all privileges, select"), /already includes/);
  assert.throws(() => rbac("analyst | a.b | warehouse:operate"), /no warehouse is named/);
  assert.throws(() => rbac("analyst | a.b | warehouse:operate | wh:usage"), /pick one place/);
  assert.throws(() => rbac("bogus: something"), /Unknown directive 'bogus:'/);
  assert.throws(() => rbac("analyst | a.b | select", { rbTier: "superuser" }), /Unknown privilege tier/);
  assert.throws(() => rbac('analyst | a."unclosed | select'), /Unbalanced double quote/);
});

/* ---------------- copy-into ---------------- */

test("copy: legacy CSV default — positional note, VALIDATE + error table + COPY_HISTORY", () => {
  const out = copy();
  has(out, "COPY INTO RAW.ORDERS");
  has(out, "FROM @MY_STAGE/incoming/");
  has(out, "TYPE = CSV");
  has(out, "SKIP_HEADER = 1");
  has(out, "ON_ERROR = ABORT_STATEMENT;");
  assert.match(out, /CSV loads by column position/);
  has(out, "FROM TABLE(VALIDATE(RAW.ORDERS, JOB_ID => '_last'));");
  has(out, "CREATE TABLE IF NOT EXISTS RAW.ORDERS_LOAD_ERRORS AS");
  has(out, "INSERT INTO RAW.ORDERS_LOAD_ERRORS");
  has(out, "TABLE_NAME => 'RAW.ORDERS',");
  lacks(out, /MATCH_BY_COLUMN_NAME =/);
});

test("copy: JSON/Parquet/Avro/ORC defaults + match-by-column-name case variants", () => {
  const json = copy({ cpFormat: "JSON" });
  has(json, "TYPE = JSON");
  has(json, "STRIP_OUTER_ARRAY = TRUE");
  assert.match(json, /MATCH_BY_COLUMN_NAME = CASE_INSENSITIVE/);
  const pq = copy({ cpFormat: "PARQUET", cpMatch: "case_sensitive" });
  has(pq, "SNAPPY_COMPRESSION = TRUE");
  assert.match(pq, /MATCH_BY_COLUMN_NAME = CASE_SENSITIVE {2}-- file field names must match/);
  const avro = copy({ cpFormat: "AVRO", cpErr: "SKIP_FILE" });
  has(avro, "TYPE = AVRO");
  has(avro, "COMPRESSION = AUTO");
  assert.match(avro, /MATCH_BY_COLUMN_NAME = CASE_INSENSITIVE/);
  const orc = copy({ cpFormat: "ORC", cpMatch: "none" });
  has(orc, "TYPE = ORC");
  assert.match(orc, /single VARIANT column/);
  const csvMatch = copy({ cpMatch: "case_insensitive" });
  assert.match(csvMatch, /MATCH_BY_COLUMN_NAME = CASE_INSENSITIVE/);
  assert.throws(() => copy({ cpMatch: "case_insensitive", cpFormatOpts: "skip_header=0" }), /header row/);
});

test("copy: format options validated per format, typed and escaped", () => {
  const out = copy({ cpFormatOpts: "skip_header=2; field_delimiter=|; null_if=NULL|N/A; date_format=YYYY-MM-DD; compression=gzip" });
  has(out, "SKIP_HEADER = 2");
  has(out, "FIELD_DELIMITER = '|'");
  has(out, "NULL_IF = ('NULL', 'N/A')");
  has(out, "DATE_FORMAT = 'YYYY-MM-DD'");
  has(out, "COMPRESSION = GZIP");
  lacks(out, /SKIP_HEADER = 1/);
  const json = copy({ cpFormat: "JSON", cpFormatOpts: "strip_outer_array=false; strip_null_values=true" });
  has(json, "STRIP_OUTER_ARRAY = FALSE");
  has(json, "STRIP_NULL_VALUES = TRUE");
  const pq = copy({ cpFormat: "PARQUET", cpFormatOpts: "compression=none; binary_as_text=true" });
  has(pq, "COMPRESSION = NONE");
  lacks(pq, /SNAPPY_COMPRESSION/);
  assert.throws(() => copy({ cpFormatOpts: "strip_outer_array=true" }), /Unknown CSV format option/);
  assert.throws(() => copy({ cpFormatOpts: "skip_header=-1" }), /non-negative whole number/);
  assert.throws(() => copy({ cpFormatOpts: "trim_space=maybe" }), /must be true or false/);
  assert.throws(() => copy({ cpFormatOpts: "field_delimiter=||" }), /single character/);
  assert.throws(() => copy({ cpFormat: "PARQUET", cpFormatOpts: "compression=gzip" }), /must be one of AUTO, SNAPPY, NONE/);
  assert.throws(() => copy({ cpFormat: "PARQUET", cpFormatOpts: "compression=snappy; snappy_compression=true" }), /not both/);
  assert.throws(() => copy({ cpFormatOpts: "skip_header=1; skip_header=2" }), /given twice/);
});

test("copy: named file format replaces inline; mixing throws", () => {
  const out = copy({ cpFormatName: "raw.csv_ff" });
  has(out, "FILE_FORMAT = RAW.CSV_FF");
  lacks(out, /TYPE = CSV/);
  assert.throws(() => copy({ cpFormatName: "raw.csv_ff", cpFormatOpts: "skip_header=2" }), /pick one/);
});

test("copy: internal stage creation; external S3/Azure/GCS stages + storage integration", () => {
  const internal = copy({ cpStageType: "internal-create", cpStage: "raw.landing.incoming" });
  has(internal, "CREATE STAGE IF NOT EXISTS RAW.LANDING.INCOMING");
  has(internal, "FROM @RAW.LANDING.INCOMING");
  assert.match(internal, /PUT file:\/\/orders\.csv @RAW\.LANDING\.INCOMING/);
  const s3 = copy({ cpStageType: "external-s3", cpStage: "raw.landing.s3_stage/incoming/",
    cpUrl: "s3://my-bucket/incoming/", cpIntegration: "s3_int",
    cpCreateIntegration: "yes", cpCloudId: "arn:aws:iam::123456789012:role/snowflake-load" });
  has(s3, "CREATE STORAGE INTEGRATION IF NOT EXISTS S3_INT");
  has(s3, "STORAGE_PROVIDER = 'S3'");
  has(s3, "STORAGE_AWS_ROLE_ARN = 'arn:aws:iam::123456789012:role/snowflake-load'");
  has(s3, "STORAGE_ALLOWED_LOCATIONS = ('s3://my-bucket/incoming/');");
  assert.match(s3, /DESC INTEGRATION S3_INT;/);
  has(s3, "CREATE STAGE IF NOT EXISTS RAW.LANDING.S3_STAGE");
  has(s3, "URL = 's3://my-bucket/incoming/'");
  has(s3, "STORAGE_INTEGRATION = S3_INT");
  has(s3, "FROM @RAW.LANDING.S3_STAGE/incoming/");
  const azure = copy({ cpStageType: "external-azure", cpStage: "az_stage",
    cpUrl: "azure://acct.blob.core.windows.net/container/incoming/", cpIntegration: "az_int",
    cpCreateIntegration: "yes", cpCloudId: "123e4567-e89b-12d3-a456-426614174000" });
  has(azure, "STORAGE_PROVIDER = 'AZURE'");
  has(azure, "STORAGE_AZURE_TENANT_ID = '123e4567-e89b-12d3-a456-426614174000'");
  const gcs = copy({ cpStageType: "external-gcs", cpStage: "gcs_stage",
    cpUrl: "gcs://my-bucket/incoming/", cpIntegration: "gcs_int", cpCreateIntegration: "yes" });
  has(gcs, "STORAGE_PROVIDER = 'GCS'");
  lacks(gcs, /STORAGE_GCP_SERVICE_ACCOUNT/);
  assert.throws(() => copy({ cpStageType: "external-gcs", cpStage: "g", cpUrl: "gcs://bucket/", cpIntegration: "i", cpCreateIntegration: "yes", cpCloudId: "x@y" }), /take no cloud ID/);
  assert.throws(() => copy({ cpStageType: "external-s3", cpStage: "s", cpUrl: "gcs://bucket/", cpIntegration: "i" }), /expects s3:\/\//);
  assert.throws(() => copy({ cpStageType: "external-s3", cpStage: "s", cpUrl: "s3://bucket/", cpIntegration: "i", cpCreateIntegration: "yes", cpCloudId: "not-an-arn" }), /not an IAM role ARN/);
  assert.throws(() => copy({ cpStageType: "external-azure", cpStage: "s", cpUrl: "azure://a.blob.core.windows.net/c/", cpIntegration: "i", cpCreateIntegration: "yes", cpCloudId: "nope" }), /not a tenant GUID/);
  assert.throws(() => copy({ cpStageType: "external-s3", cpStage: "s", cpUrl: "s3://bucket/" }), /needs a storage integration name/);
});

test("copy: direct cloud URL load needs integration; user/table stages", () => {
  const out = copy({ cpStage: "s3://my-bucket/incoming/", cpIntegration: "s3_int", cpFormat: "PARQUET" });
  has(out, "FROM 's3://my-bucket/incoming/'");
  has(out, "STORAGE_INTEGRATION = S3_INT");
  assert.throws(() => copy({ cpStage: "s3://my-bucket/incoming/" }), /needs a storage integration/);
  has(copy({ cpStage: "@~/incoming/" }), "FROM @~/incoming/");
  has(copy({ cpStage: "@%orders/incoming/" }), "FROM @%orders/incoming/");
  assert.throws(() => copy({ cpStage: "my_stage/incoming/" }), /not a plain @stage\/path/);
  assert.throws(() => copy({ cpStage: "@my_stage/../secret" }), /will not emit unquoted/);
});

test("copy: ON_ERROR variants incl SKIP_FILE_n and n%, bounds checked", () => {
  has(copy({ cpErr: "SKIP_FILE_10" }), "ON_ERROR = SKIP_FILE_10;");
  has(copy({ cpErr: "SKIP_FILE_10%" }), "ON_ERROR = SKIP_FILE_10%;");
  has(copy({ cpErr: "CONTINUE" }), "ON_ERROR = CONTINUE;");
  assert.throws(() => copy({ cpErr: "SKIP_FILE_0" }), /at least 1/);
  assert.throws(() => copy({ cpErr: "SKIP_FILE_101%" }), /between 1 and 100/);
  assert.throws(() => copy({ cpErr: "IGNORE; DROP TABLE x" }), /Unknown ON_ERROR/);
});

test("copy: PURGE/FORCE/SIZE_LIMIT/RETURN_FAILED_ONLY and their contradictions", () => {
  const out = copy({ cpErr: "CONTINUE", cpPurge: "yes", cpForce: "yes", cpReturnFailed: "yes", cpSizeLimit: "104857600" });
  assert.match(out, /PURGE = TRUE/);
  assert.match(out, /FORCE = TRUE/);
  has(out, "SIZE_LIMIT = 104857600");
  has(out, "RETURN_FAILED_ONLY = TRUE;");
  assert.throws(() => copy({ cpReturnFailed: "yes" }), /only matters when COPY skips/);
  assert.throws(() => copy({ cpSizeLimit: "-5" }), /positive whole number/);
  assert.throws(() => copy({ cpStageType: "external-s3", cpStage: "s", cpUrl: "s3://bucket/", cpIntegration: "i", cpPurge: "yes" }), /PURGE only works on internal/);
});

test("copy: VALIDATION_MODE variants load nothing and reject load-only options", () => {
  const out = copy({ cpValidation: "RETURN_ALL_ERRORS" });
  assert.match(out, /VALIDATION_MODE = RETURN_ALL_ERRORS/);
  assert.match(out, /nothing was loaded/);
  lacks(out, /CREATE TABLE IF NOT EXISTS .*_LOAD_ERRORS/);
  has(copy({ cpValidation: "RETURN_10_ROWS" }), "ON_ERROR = ABORT_STATEMENT");
  assert.throws(() => copy({ cpValidation: "RETURN_0_ROWS" }), /n must be at least 1/);
  assert.throws(() => copy({ cpValidation: "RETURN_ERRORS", cpPurge: "yes" }), /nothing to purge/);
  assert.throws(() => copy({ cpValidation: "RETURN_ERRORS", cpErr: "CONTINUE" }), /would hide them/);
  assert.throws(() => copy({ cpValidation: "MAYBE" }), /Unknown VALIDATION_MODE/);
});

test("copy: schema evolution requires name matching, alters table, conflicts loud", () => {
  const out = copy({ cpFormat: "PARQUET", cpSchemaEvolution: "yes" });
  assert.match(out, /ALTER TABLE RAW\.ORDERS SET ENABLE_SCHEMA_EVOLUTION = TRUE;/);
  has(out, "ENABLE_SCHEMA_EVOLUTION = TRUE");
  assert.match(out, /MATCH_BY_COLUMN_NAME = CASE_INSENSITIVE/);
  const csv = copy({ cpSchemaEvolution: "yes" }); // auto match flips CSV to name matching
  assert.match(csv, /MATCH_BY_COLUMN_NAME = CASE_INSENSITIVE/);
  assert.throws(() => copy({ cpSchemaEvolution: "yes", cpMatch: "none" }), /requires MATCH_BY_COLUMN_NAME/);
  assert.throws(() => copy({ cpSchemaEvolution: "yes", cpColumns: "order_id" }), /explicit target-column list conflict/);
  assert.throws(() => copy({ cpValidation: "RETURN_ERRORS", cpSchemaEvolution: "yes" }), /cannot run under VALIDATION_MODE/);
});

test("copy: columns, PATTERN, FILES selection; mutually exclusive and escaped", () => {
  const cols = copy({ cpColumns: "order_id, customer_id, total" });
  has(cols, "COPY INTO RAW.ORDERS (ORDER_ID, CUSTOMER_ID, TOTAL)");
  const pat = copy({ cpPattern: ".*orders.*[.]csv" });
  has(pat, "PATTERN = '.*orders.*[.]csv'");
  const files = copy({ cpFiles: "orders_1.csv, incoming/orders_2.csv" });
  has(files, "FILES = ('orders_1.csv', 'incoming/orders_2.csv')");
  assert.throws(() => copy({ cpPattern: ".*csv", cpFiles: "a.csv" }), /mutually exclusive/);
  assert.throws(() => copy({ cpColumns: "order_id, ORDER_ID" }), /listed twice/);
  assert.throws(() => copy({ cpPattern: "([invalid" }), /does not compile/);
  assert.throws(() => copy({ cpFiles: "a.csv'; DROP TABLE x; --" }), /will not emit/);
  assert.throws(() => copy({ cpFormat: "JSON", cpColumns: "order_id" }), /explicit target-column list conflict/);
});

test("copy: vectorized scanner is Parquet-only; quoted table keeps case", () => {
  has(copy({ cpFormat: "PARQUET", cpVectorized: "yes" }), "USE_VECTORIZED_SCANNER = TRUE;");
  assert.throws(() => copy({ cpVectorized: "yes" }), /only applies to PARQUET/);
  const out = copy({ cpTable: 'raw."Order Facts"' });
  has(out, 'COPY INTO RAW."Order Facts"');
  has(out, 'CREATE TABLE IF NOT EXISTS RAW."Order Facts_LOAD_ERRORS" AS');
  has(out, `TABLE_NAME => 'RAW."Order Facts"',`);
});

test("copy: invalid input fails loudly — injection in every control", () => {
  assert.throws(() => copy({ cpTable: "bad;drop" }), /not a plain/);
  assert.throws(() => copy({ cpTable: "a.b.c.d" }), /1 to 3 dot-separated/);
  assert.throws(() => copy({ cpFormat: "XML" }), /Unknown file format/);
  assert.throws(() => copy({ cpStage: "@s/'; DROP TABLE x" }), /will not emit unquoted|not a plain/);
  assert.throws(() => copy({ cpStageType: "sideways" }), /Unknown stage kind/);
  assert.throws(() => copy({ cpUrl: "s3://bucket/" }), /stage kind is 'Existing/);
  assert.throws(() => copy({ cpIntegration: "i" }), /belongs on the stage definition/);
  assert.throws(() => copy({ cpMatch: "fuzzy" }), /Unknown MATCH_BY_COLUMN_NAME/);
});

test("both tools: titles/descriptions/samples untouched, extras registered in boot stub", () => {
  assert.equal(tools["snowflake-rbac"].name, "Snowflake RBAC Grants Generator");
  assert.equal(tools["snowflake-rbac"].sample, "analyst | analytics.marts | select | compute_wh");
  assert.equal(tools["copy-into"].name, "Snowflake COPY INTO Generator");
  assert.equal(tools["copy-into"].sample, "");
  for (const id of ["cpTable", "cpStage", "cpFormat", "cpErr"])
    assert.ok(tools["copy-into"].extras.includes('id="' + id + '"'), "keeps UI id " + id);
  const reg = fs.readFileSync(path.join(ROOT, "assets/js/boot-registry.js"), "utf8");
  for (const id of ["snowflake-rbac", "copy-into"]) {
    const m = reg.match(new RegExp('__lt\\("data-engineering/' + id + '",\\{.*?\\},\\[([^\\]]*)\\]\\)'));
    assert.ok(m, id + " stub present");
    assert.ok(m[1].includes('"extras"'), id + " stub keys include extras: " + m[1]);
  }
});
