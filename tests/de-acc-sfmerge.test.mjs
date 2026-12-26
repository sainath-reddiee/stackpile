/* DE accelerator: snowflake-merge + scd2-merge — SCD1/SCD2, composite keys,
   dedupe, deletes, hash-diff, effective dating, stream+task, dialects.
   Run: node --test tests/de-acc-sfmerge.test.mjs */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const els = {};
function el(id){ if(!els[id]) els[id]={id,value:""}; return els[id]; }
function setVals(obj){ for(const k in els) delete els[k]; for(const [k,v] of Object.entries(obj)) el(k).value=String(v); }
const tools = {};
const ctx = { console, __lazyFill:(id,obj)=>{tools[id]=obj;} };
ctx.window=ctx; ctx.globalThis=ctx; ctx.$=el;
vm.createContext(ctx);
for(const f of ["snowflake-merge","scd2-merge"])
  vm.runInContext(fs.readFileSync(path.join(ROOT,"assets/tools/data-engineering/"+f+".js"),"utf8"),ctx,{filename:f});
const sf=(inp,vals={})=>{ setVals(vals); return tools["snowflake-merge"].run(inp); };
const scd=(inp,vals={})=>{ setVals(vals); return tools["scd2-merge"].run(inp); };
const SAMPLE="orders | stg_orders | order_id | order_id, customer_id, total, placed_on";
const DIM="dim_customer | customer_id | name, city, tier | src_customer";

/* ---------- snowflake-merge: SCD1 core ---------- */
test("sf: sample is deduped, null-key-filtered, hash-diff SCD1 upsert with prechecks",()=>{
  const out=sf(SAMPLE);
  assert.match(out,/MERGE INTO orders t\nUSING \(select s\.\* from stg_orders s where s\.order_id is not null qualify row_number\(\) over \(partition by s\.order_id order by sha2\(to_varchar\(array_construct\(s\.customer_id, s\.total, s\.placed_on\)\), 256\) desc\) = 1\) s ON t\.order_id = s\.order_id/);
  assert.match(out,/WHEN MATCHED AND sha2\(to_varchar\(array_construct\(s\.customer_id, s\.total, s\.placed_on\)\), 256\) <> sha2\(to_varchar\(array_construct\(t\.customer_id, t\.total, t\.placed_on\)\), 256\) THEN UPDATE/);
  assert.match(out,/array_construct/); /* JSON array encoding: null/type/separator-safe */
  assert.equal((out.match(/t\.total/g)||[]).length,1); /* each target column referenced once in change detection */
  assert.match(out,/THEN UPDATE SET customer_id = s\.customer_id, total = s\.total, placed_on = s\.placed_on/);
  assert.doesNotMatch(out,/UPDATE SET[^;]*order_id = s\.order_id/); /* key never updated */
  assert.match(out,/WHEN NOT MATCHED THEN INSERT \(order_id, customer_id, total, placed_on\) VALUES \(s\.order_id, s\.customer_id, s\.total, s\.placed_on\);/);
  assert.match(out,/select order_id, count\(\*\) as rows_per_key from stg_orders group by order_id having count\(\*\) > 1;/);
  assert.match(out,/select count\(\*\) as null_key_rows from stg_orders where order_id is null;/);
  assert.match(out,/NO order column given, so the winner is deterministic but arbitrary/);
  assert.doesNotMatch(out,/NOT MATCHED BY SOURCE/);
});

test("sf: composite key + order column = dedupe latest + late-arriving guard + watermark",()=>{
  const out=sf("mart.orders | stg.orders | order_id, line_id | order_id, line_id, total, updated_at",{sfOrder:"updated_at"});
  assert.match(out,/ON t\.order_id = s\.order_id AND t\.line_id = s\.line_id/);
  assert.match(out,/partition by s\.order_id, s\.line_id order by s\.updated_at desc nulls last/);
  assert.match(out,/or s\.updated_at > t\.updated_at\) AND s\.updated_at >= t\.updated_at THEN UPDATE SET total = s\.total, updated_at = s\.updated_at/);
  assert.match(out,/where s\.updated_at < t\.updated_at; -- late rows the guard will drop/);
  assert.doesNotMatch(out,/arbitrary/);
});

test("sf: change detection variants md5 / EQUAL_NULL columns / always",()=>{
  assert.match(sf(SAMPLE,{sfChange:"md5"}),/WHEN MATCHED AND md5\(to_varchar\(array_construct\(s\.customer_id, s\.total, s\.placed_on\)\)\) <> md5\(to_varchar\(array_construct\(t\.customer_id/);
  const cols=sf(SAMPLE,{sfChange:"columns"});
  assert.match(cols,/WHEN MATCHED AND \(not equal_null\(s\.customer_id, t\.customer_id\) or not equal_null\(s\.total, t\.total\) or not equal_null\(s\.placed_on, t\.placed_on\)\) THEN UPDATE/);
  assert.doesNotMatch(cols,/sha2|md5\(/);
  const always=sf(SAMPLE,{sfChange:"always"});
  assert.match(always,/WHEN MATCHED THEN UPDATE SET customer_id/);
  assert.match(always,/downstream streams see churn/);
});

test("sf: hard delete missing (snapshot) and soft delete with resurrection",()=>{
  const hard=sf(SAMPLE,{sfDeletes:"hard"});
  assert.match(hard,/WHEN NOT MATCHED THEN INSERT \(order_id, customer_id, total, placed_on\) VALUES \(s\.order_id, s\.customer_id, s\.total, s\.placed_on\)\nWHEN NOT MATCHED BY SOURCE THEN DELETE;/);
  assert.match(hard,/FULL SNAPSHOT staging assumed/);
  assert.match(hard,/incremental batch this deletes\/expires every absent key/);
  const soft=sf(SAMPLE,{sfDeletes:"soft"});
  assert.match(soft,/WHEN NOT MATCHED BY SOURCE AND not coalesce\(t\.is_deleted, false\) THEN UPDATE SET is_deleted = true, deleted_at = current_timestamp\(\);/);
  assert.match(soft,/THEN UPDATE SET customer_id = s\.customer_id, total = s\.total, placed_on = s\.placed_on, is_deleted = false, deleted_at = null/);
});

test("sf: insert-only never updates, key-only column list allowed",()=>{
  const out=sf("orders | stg | order_id | order_id, total",{sfMode:"insert-only"});
  assert.doesNotMatch(out,/WHEN MATCHED/);
  assert.match(out,/WHEN NOT MATCHED THEN INSERT \(order_id, total\) VALUES \(s\.order_id, s\.total\);/);
  assert.match(sf("orders | stg | order_id | order_id",{sfMode:"insert-only"}),/INSERT \(order_id\) VALUES \(s\.order_id\)/);
});

test("sf: dedupe fail raises in a scripting guard; dedupe none is precheck-only",()=>{
  const fail=sf(SAMPLE,{sfDedupe:"fail"});
  assert.match(fail,/declare\n  dup_keys number;\n  dup_exception exception \(-20001, 'Duplicate staging keys in stg_orders/);
  assert.match(fail,/begin\n  dup_keys := \(select count\(\*\) from \(select order_id from stg_orders group by order_id having count\(\*\) > 1\)\);/);
  assert.match(fail,/raise dup_exception;/);
  assert.doesNotMatch(fail,/raise exception \(/);
  assert.match(fail,/  MERGE INTO orders t/);
  assert.match(fail,/\nend;$/);
  assert.doesNotMatch(fail,/qualify row_number/);
  const none=sf(SAMPLE,{sfDedupe:"none"});
  assert.match(none,/USING \(select s\.\* from stg_orders s where s\.order_id is not null\) s ON/);
  assert.match(none,/NOT deduped\. Snowflake errors when one target row matches several staging rows/);
  assert.match(none,/Prechecks \(MUST return 0 rows/);
});

/* ---------- snowflake-merge: SCD2 mode ---------- */
test("sf scd2: single-MERGE expire+insert union, sentinel, snapshot invalidate in txn",()=>{
  const out=sf("dim_customer | stg_customer | customer_id | customer_id, name, city",
    {sfMode:"scd2",sfDeletes:"invalidate"});
  assert.match(out,/'expire' as _action from \(select s\.customer_id, s\.name, s\.city, sha2\(to_varchar\(array_construct\(s\.name, s\.city\)\), 256\)/);
  assert.match(out,/as row_hash, current_date as _effective_from from stg_customer s where s\.customer_id is not null qualify row_number\(\)/);
  assert.match(out,/union all\n  select d\.customer_id, d\.name, d\.city, d\.row_hash, d\._effective_from, 'insert' as _action/);
  assert.match(out,/ON t\.customer_id = s\.customer_id AND t\.is_current AND s\._action = 'expire'/);
  assert.match(out,/WHEN MATCHED THEN UPDATE SET effective_to = greatest\(t\.effective_from, s\._effective_from\), is_current = false/);
  assert.match(out,/WHEN NOT MATCHED THEN INSERT \(customer_id, name, city, row_hash, effective_from, effective_to, is_current\) VALUES \(s\.customer_id, s\.name, s\.city, s\.row_hash, s\._effective_from, date '9999-12-31', true\);/);
  assert.match(out,/begin transaction;[\s\S]*update dim_customer as t set effective_to = greatest\(t\.effective_from, current_date\), is_current = false\nwhere t\.is_current and t\.effective_from <= current_date and not exists \(select 1 from stg_customer s where s\.customer_id = t\.customer_id\);\ncommit;/);
  assert.match(out,/half-open \[effective_from, effective_to\)/);
});

test("sf scd2: timestamp dating, NULL open end, order column is effective-from + late guard",()=>{
  const out=sf("dim_customer | stg_customer | customer_id | customer_id, name, updated_at",
    {sfMode:"scd2",sfEff:"timestamp",sfEnd:"null",sfOrder:"updated_at"});
  assert.match(out,/cast\(s\.updated_at as timestamp\) as _effective_from/);
  assert.match(out,/s\._effective_from, null, true\)/);
  assert.match(out,/\(effective_to is null or event < effective_to\)/);
  assert.match(out,/where \(d\.row_hash <> t\.row_hash\) and d\._effective_from > t\.effective_from/);
  assert.match(out,/late\/out-of-order and is NOT spliced into history/);
  /* order column itself is not hashed: no version churn from updated_at alone */
  assert.doesNotMatch(out,/case when s\.updated_at is null/);
  const ts=sf("dim | stg | id | id, name",{sfMode:"scd2",sfEff:"timestamp"});
  assert.match(ts,/current_timestamp\(\) as _effective_from/);
  assert.match(ts,/timestamp '9999-12-31 00:00:00', true/);
});

/* ---------- snowflake-merge: stream + task ---------- */
test("sf stream+task: CREATE STREAM/TASK, SYSTEM$STREAM_HAS_DATA, CDC delete branch",()=>{
  const out=sf("mart.orders | stg.orders | order_id | order_id, total, updated_at",
    {sfStream:"stream-task",sfWarehouse:"ETL_WH",sfOrder:"updated_at"});
  assert.match(out,/create stream if not exists stg\.orders_stream on table stg\.orders;/);
  assert.match(out,/create or replace task mart\.orders_merge_task\n  warehouse = ETL_WH\n  schedule = '5 minute'\n  when system\$stream_has_data\('stg\.orders_stream'\)\nas\nMERGE INTO mart\.orders t/);
  assert.match(out,/\(s\.metadata\$action = 'DELETE' and not s\.metadata\$isupdate\) as _is_delete from stg\.orders_stream s/);
  assert.match(out,/WHEN MATCHED AND s\._is_delete THEN DELETE\nWHEN MATCHED AND not s\._is_delete AND/);
  assert.match(out,/WHEN NOT MATCHED AND not s\._is_delete THEN INSERT/);
  assert.match(out,/alter task mart\.orders_merge_task resume;$/);
  assert.doesNotMatch(out,/Prechecks \(/); /* no staging precheck selects in task script */
});

test("sf stream+task scd2: stream DELETE expires current version in the one MERGE",()=>{
  const out=sf("dim_customer | stg_customer | customer_id | customer_id, name, updated_at",
    {sfMode:"scd2",sfDeletes:"invalidate",sfStream:"stream-task",sfWarehouse:"ETL_WH",sfOrder:"updated_at"});
  assert.match(out,/create stream if not exists stg_customer_stream on table stg_customer;/);
  assert.match(out,/where \(d\._is_delete or \(d\.row_hash <> t\.row_hash\)\) and d\._effective_from > t\.effective_from/);
  assert.match(out,/where not d\._is_delete and \(t\.customer_id is null/);
  assert.doesNotMatch(out,/not exists \(select 1 from stg_customer/); /* no snapshot companion in delta mode */
});

/* ---------- snowflake-merge: identifiers + invalid-loud ---------- */
test("sf: reserved words quoted uppercase, quoted identifiers preserved and escaped",()=>{
  const out=sf('db.schema.orders | stg | order | order, user');
  assert.match(out,/MERGE INTO db\.schema\.orders t/);
  assert.match(out,/ON t\."ORDER" = s\."ORDER"/);
  assert.match(out,/INSERT \("ORDER", "USER"\) VALUES \(s\."ORDER", s\."USER"\)/);
  const q=sf('"Order Details" | stg | "Customer ID" | "Customer ID", "Say ""Hi"""');
  assert.match(q,/MERGE INTO "Order Details" t/);
  assert.match(q,/ON t\."Customer ID" = s\."Customer ID"/);
  assert.match(q,/INSERT \("Customer ID", "Say ""Hi"""\)/);
});

test("sf: invalid input and contradictory options throw loudly",()=>{
  assert.throws(()=>sf("orders; DROP TABLE x | stg | id | id, total"),/refusing to interpolate/);
  assert.throws(()=>sf("orders | stg | id | id, total; drop table x"),/refusing to interpolate/);
  assert.throws(()=>sf("orders | stg | id | id, total | extra"),/exactly four/);
  assert.throws(()=>sf("orders | stg | id"),/exactly four/);
  assert.throws(()=>sf(""),/exactly four/);
  assert.throws(()=>sf("orders | stg | id,,id | id, total"),/Empty key column/);
  assert.throws(()=>sf("orders | stg | id, id | id, total"),/Duplicate key column/);
  assert.throws(()=>sf("orders | orders | id | id, total"),/same table/);
  assert.throws(()=>sf("orders | stg | order_id | order_id"),/nothing to UPDATE/);
  assert.throws(()=>sf("orders | stg | order_id | customer_id, total"),/not in the column list/);
  assert.throws(()=>sf("a.b.c.d | stg | id | id, total"),/more than 3 parts/);
  assert.throws(()=>sf(SAMPLE,{sfMode:"scd3"}),/Unknown mode/);
  assert.throws(()=>sf(SAMPLE,{sfDeletes:"invalidate"}),/Invalidate-missing is SCD2/);
  assert.throws(()=>sf(SAMPLE,{sfMode:"scd2",sfDeletes:"hard"}),/destroy SCD2 history/);
  assert.throws(()=>sf(SAMPLE,{sfMode:"insert-only",sfDeletes:"hard"}),/contradicts it/);
  assert.throws(()=>sf(SAMPLE,{sfMode:"scd2",sfChange:"always"}),/re-version every SCD2 row/);
  assert.throws(()=>sf("orders | stg | id | id, is_deleted, total",{sfDeletes:"soft"}),/assign them twice/);
  assert.throws(()=>sf("dim | stg | id | id, row_hash, name",{sfMode:"scd2"}),/bookkeeping column/);
  assert.throws(()=>sf(SAMPLE,{sfOrder:"nope"}),/not in the column list/);
  assert.throws(()=>sf(SAMPLE,{sfOrder:"order_id"}),/is a key column/);
  assert.throws(()=>sf(SAMPLE,{sfOrder:"updated_at; drop"}),/refusing to interpolate/);
  assert.throws(()=>sf(SAMPLE,{sfStream:"stream-task",sfOrder:"placed_on"}),/needs a task warehouse/);
  assert.throws(()=>sf("orders | stg | id | id, total, updated_at",{sfStream:"stream-task",sfWarehouse:"WH",sfOrder:"updated_at",sfDeletes:"hard"}),/stream is a delta/);
  assert.throws(()=>sf("orders | stg | id | id, total, updated_at",{sfStream:"stream-task",sfWarehouse:"WH"}),/needs an order\/watermark column/);
  assert.throws(()=>sf("orders | stg | id | id, total, updated_at",{sfStream:"stream-task",sfWarehouse:"a.b",sfOrder:"updated_at"}),/single warehouse name/);
  /* duplicate non-key columns still collapse (legacy behaviour) */
  const dup=sf("orders | stg | order_id | order_id, total, total");
  assert.equal((dup.match(/t\.total/g)||[]).length,1);
});

/* ---------- scd2-merge: core + dialects ---------- */
test("scd2: generic sample — computed hash, dedupe, half-open, snapshot expire, no source row_hash needed",()=>{
  const out=scd(DIM);
  assert.match(out,/FULL SNAPSHOT source assumed/);
  assert.match(out,/update dim_customer as t\nset effective_to = greatest\(t\.effective_from, current_date\), is_current = false/);
  assert.match(out,/exists \(select 1 from \(select \* from \(select s\.customer_id, s\.name, s\.city, s\.tier, md5\(concat\(case when s\.name is null then 'N;'/);
  assert.match(out,/as row_hash, current_date as _effective_from, row_number\(\) over \(partition by s\.customer_id/);
  assert.match(out,/or not exists \(select 1 from src_customer s where s\.customer_id = t\.customer_id\)\);/);
  assert.match(out,/insert into dim_customer \(customer_id, name, city, tier, row_hash, effective_from, effective_to, is_current\)/);
  assert.match(out,/select s\.customer_id, s\.name, s\.city, s\.tier, s\.row_hash, s\._effective_from, date '9999-12-31', true/);
  assert.match(out,/left join dim_customer t on t\.customer_id = s\.customer_id and t\.is_current\nwhere t\.customer_id is null;/);
  assert.match(out,/Run both steps in one transaction/);
  assert.doesNotMatch(out,/current_date - 1/); /* half-open close, not inclusive yesterday */
});

test("scd2: composite key joins correctly in every dialect, ON pins is_current",()=>{
  for(const d of ["generic","snowflake","postgres","bigquery","databricks","duckdb"]){
    const out=scd("dim | id, region | name, tier | src",{scdDialect:d});
    assert.match(out,/s\.id = t\.id and s\.region = t\.region/,d+"\n"+out);
    assert.doesNotMatch(out,/s\.id, region/,d);
    assert.match(out,/insert into dim \(id, region, name, tier,/,d);
    assert.match(out,/FULL SNAPSHOT/,d);
    if(d!=="generic")assert.match(out,/on s\.id = t\.id and s\.region = t\.region and t\.is_current/,d);
  }
});

test("scd2: dialect syntax — quoting, hash fn, date/timestamp fns, txn wrapper",()=>{
  const sfq=scd("dim | id | order, name | src",{scdDialect:"snowflake"});
  assert.match(sfq,/s\."ORDER"/); assert.match(sfq,/sha2\(concat\(case when s\."ORDER" is null/);
  assert.match(sfq,/^begin;$/m); assert.match(sfq,/^commit;$/m);
  assert.match(sfq,/using \(select s\.id, s\."ORDER", s\.name, sha2\(/);
  const pg=scd("mart.dim_customer | customer_id | name | staging.src_customer",
    {scdDialect:"postgres",scdDeletes:"incremental",scdEff:"timestamp"});
  assert.match(pg,/INCREMENTAL source/);
  assert.doesNotMatch(pg,/not exists/);
  assert.match(pg,/encode\(sha256\(convert_to\(concat\(case when s\.name is null/);
  assert.match(pg,/now\(\) as _effective_from/);
  assert.match(pg,/timestamp '9999-12-31 00:00:00'/);
  assert.match(pg,/insert into mart\.dim_customer/);
  assert.match(pg,/row_number\(\) over \(partition by s\.customer_id/); /* no QUALIFY in Postgres */
  assert.doesNotMatch(pg,/qualify/);
  assert.match(pg,/PostgreSQL 15\+/);
  const bq=scd("dim | id | order, name | src",{scdDialect:"bigquery"});
  assert.match(bq,/s\.`order`/); assert.doesNotMatch(bq,/"order"/);
  assert.match(bq,/to_hex\(sha256\(concat\(case when s\.`order` is null then 'N;' else concat\('V', cast\(length\(cast\(s\.`order` as string\)\) as string\)/);
  assert.match(bq,/current_date\(\) as _effective_from/);
  assert.doesNotMatch(bq,/current_date\(\) - 1/);
  assert.match(bq,/^begin transaction;$/m); assert.match(bq,/^commit transaction;$/m);
  assert.match(bq,/update dim as t set effective_to = greatest\(t\.effective_from, current_date\(\)\)/);
  const bqProj=scd("`my-proj.analytics.dim` | id | name | `my-proj.raw.src`",{scdDialect:"bigquery"});
  assert.match(bqProj,/merge into `my-proj\.analytics\.dim` t/);
  const dbx=scd(DIM,{scdDialect:"databricks"});
  assert.match(dbx,/sha2\(concat\(case when s\.name is null then 'N;' else concat\('V', cast\(length\(cast\(s\.name as string\)\) as string\)/);
  assert.match(dbx,/current_date\(\) as _effective_from/);
  assert.match(dbx,/Delta table for MERGE; no multi-statement transaction/);
  assert.doesNotMatch(dbx,/^begin/m);
  const duck=scd(DIM,{scdDialect:"duckdb"});
  assert.match(duck,/sha256\(concat\(case when s\.name is null/);
  assert.match(duck,/merge into dim_customer t/);
  assert.match(duck,/DuckDB 1\.4\+/);
  assert.match(duck,/^begin transaction;$/m); assert.match(duck,/^commit;$/m);
});

test("scd2: hash variants md5 per dialect and no-hash column compare",()=>{
  assert.match(scd(DIM,{scdDialect:"snowflake",scdHash:"md5"}),/md5\(concat\(case when s\.name is null/);
  assert.match(scd(DIM,{scdDialect:"bigquery",scdHash:"md5"}),/to_hex\(md5\(concat\(/);
  assert.match(scd(DIM,{scdDialect:"postgres",scdHash:"md5"}),/md5\(concat\(/);
  const none=scd(DIM,{scdDialect:"snowflake",scdHash:"none"});
  assert.doesNotMatch(none,/row_hash/);
  assert.match(none,/when matched and \(\(not equal_null\(s\.name, t\.name\) or not equal_null\(s\.city, t\.city\) or not equal_null\(s\.tier, t\.tier\)\)\) and t\.effective_from <= current_date/);
  assert.match(none,/insert into dim_customer \(customer_id, name, city, tier, effective_from, effective_to, is_current\)/);
  assert.match(scd(DIM,{scdDialect:"postgres",scdHash:"none"}),/s\.name is distinct from t\.name/);
  assert.match(scd(DIM,{scdDialect:"databricks",scdHash:"none"}),/not \(s\.name <=> t\.name\)/);
  assert.match(scd(DIM,{scdDialect:"bigquery",scdHash:"none"}),/s\.name is distinct from t\.name/);
});

test("scd2: deletes — hard (all versions), flag, incremental; NULL open end; timestamp",()=>{
  const hard=scd(DIM,{scdDialect:"snowflake",scdDeletes:"hard"});
  assert.match(hard,/delete from dim_customer as t\nwhere not exists \(select 1 from src_customer s where s\.customer_id = t\.customer_id\);/);
  assert.match(hard,/HARD-DELETED, all versions\. History for those keys is destroyed/);
  const flag=scd(DIM,{scdDialect:"snowflake",scdDeletes:"flag"});
  assert.match(flag,/when matched and \(s\.row_hash <> t\.row_hash or coalesce\(s\.is_deleted, false\)\) and t\.effective_from <= current_date/);
  assert.match(flag,/where t\.customer_id is null and not coalesce\(s\.is_deleted, false\);/);
  assert.match(flag,/s\.is_deleted, sha2\(/); /* flag carried through deduped source */
  const nul=scd(DIM,{scdEnd:"null"});
  assert.match(nul,/s\._effective_from, null, true/);
  assert.match(nul,/Open end is NULL/);
  assert.doesNotMatch(nul,/9999-12-31', true/);
  const ts=scd(DIM,{scdDialect:"snowflake",scdEff:"timestamp"});
  assert.match(ts,/current_timestamp\(\) as _effective_from/);
  assert.match(ts,/timestamp '9999-12-31 00:00:00', true/);
});

test("scd2: order column = effective-from, dedupe latest, late guard; generic update-from",()=>{
  const out=scd(DIM,{scdDialect:"snowflake",scdOrder:"updated_at"});
  assert.match(out,/cast\(s\.updated_at as date\) as _effective_from/);
  assert.match(out,/order by s\.updated_at desc nulls last/);
  assert.match(out,/when matched and \(s\.row_hash <> t\.row_hash\) and s\._effective_from > t\.effective_from/);
  assert.match(out,/then update set effective_to = greatest\(t\.effective_from, s\._effective_from\)/);
  assert.match(out,/cast\(s\.updated_at as date\) <= t\.effective_from; -- late\/out-of-order/);
  const gen=scd(DIM,{scdOrder:"updated_at"});
  assert.match(gen,/update dim_customer as t\nset effective_to = greatest\(t\.effective_from, s\._effective_from\), is_current = false\nfrom \(select \* from \(select s\.customer_id/);
  assert.match(gen,/where t\.is_current and s\.customer_id = t\.customer_id and \(s\.row_hash <> t\.row_hash\) and s\._effective_from > t\.effective_from;/);
  /* snapshot missing-key companion still present beside update-from */
  assert.match(gen,/not exists \(select 1 from src_customer s where s\.customer_id = t\.customer_id\);/);
});

test("scd2: dedupe fail/none are loud prechecks, no row_number collapse",()=>{
  const fail=scd(DIM,{scdDialect:"snowflake",scdDedupe:"fail"});
  assert.doesNotMatch(fail,/row_number/);
  assert.match(fail,/duplicate check MUST return 0 rows/);
  assert.match(fail,/do not run the load steps if it returns any/);
  const none=scd(DIM,{scdDedupe:"none"});
  assert.doesNotMatch(none,/row_number/);
  assert.match(none,/duplicate current versions/);
});

test("scd2 stream+task: single MERGE in task, stream DELETE expires, flag honoured",()=>{
  const out=scd(DIM,{scdDialect:"snowflake",scdDeletes:"incremental",scdStream:"stream-task",
    scdWarehouse:"ETL_WH",scdOrder:"updated_at"});
  assert.match(out,/create stream if not exists src_customer_stream on table src_customer;/);
  assert.match(out,/create or replace task dim_customer_scd2_task\n  warehouse = ETL_WH\n  schedule = '5 minute'\n  when system\$stream_has_data\('src_customer_stream'\)\nas\nmerge into dim_customer t/);
  assert.match(out,/'expire' as _action from \(select s\.customer_id, s\.name, s\.city, s\.tier, s\.updated_at, sha2\(/);
  assert.match(out,/\(s\.metadata\$action = 'DELETE' and not s\.metadata\$isupdate\) as _is_delete/);
  assert.match(out,/where \(\(s\._is_delete\) or \(s\.row_hash <> t\.row_hash\)\) and s\._effective_from > t\.effective_from/);
  assert.match(out,/union all/);
  assert.match(out,/\) s on s\.customer_id = t\.customer_id and t\.is_current and s\._action = 'expire'/);
  assert.match(out,/when not matched then insert \(customer_id, name, city, tier, row_hash, effective_from, effective_to, is_current\) values \(s\.customer_id, s\.name, s\.city, s\.tier, s\.row_hash, s\._effective_from, date '9999-12-31', true\);/);
  assert.match(out,/alter task dim_customer_scd2_task resume;$/);
  assert.doesNotMatch(out,/^begin;$/m);
});

/* ---------- scd2-merge: invalid-loud ---------- */
test("scd2: invalid input and contradictory options throw loudly",()=>{
  assert.throws(()=>scd("dim | id |  | src"),/Use:/);
  assert.throws(()=>scd("dim; drop table x | id | name | src"),/not a plain table name/);
  assert.throws(()=>scd("dim | id | name; drop | src"),/not a plain column name/);
  assert.throws(()=>scd("dim | id | id, name | src"),/also a business key/);
  assert.throws(()=>scd("dim | id, id | name | src"),/Duplicate business key/);
  assert.throws(()=>scd("dim | id | name, name | src"),/Duplicate tracked columns/);
  assert.throws(()=>scd("dim | id | name | src | extra"),/Use:/);
  assert.throws(()=>scd("dim | id | row_hash | src"),/bookkeeping column/);
  assert.throws(()=>scd("dim | id | name | dim"),/same table/);
  assert.throws(()=>scd(DIM,{scdDialect:"mysql"}),/Unknown dialect/);
  assert.throws(()=>scd(DIM,{scdDeletes:"sometimes"}),/Unknown source shape/);
  assert.throws(()=>scd(DIM,{scdHash:"sha256"}),/no generic spelling/);
  assert.throws(()=>scd(DIM,{scdOrder:"name"}),/also tracked/);
  assert.throws(()=>scd(DIM,{scdOrder:"customer_id"}),/is a business key/);
  assert.throws(()=>scd("dim | id | is_deleted, name | src",{scdDeletes:"flag"}),/delete flag in flag mode/);
  assert.throws(()=>scd(DIM,{scdStream:"stream-task",scdWarehouse:"WH",scdOrder:"updated_at"}),/Snowflake-only/);
  assert.throws(()=>scd(DIM,{scdDialect:"snowflake",scdStream:"stream-task",scdOrder:"updated_at",scdDeletes:"incremental"}),/needs a task warehouse/);
  assert.throws(()=>scd(DIM,{scdDialect:"snowflake",scdStream:"stream-task",scdWarehouse:"WH",scdOrder:"updated_at"}),/stream is a delta/);
  assert.throws(()=>scd(DIM,{scdDialect:"snowflake",scdStream:"stream-task",scdWarehouse:"WH",scdDeletes:"incremental"}),/needs an effective\/order column/);
  assert.throws(()=>scd(DIM,{scdDialect:"snowflake",scdStream:"stream-task",scdWarehouse:"WH",scdOrder:"updated_at",scdDeletes:"incremental",scdDedupe:"none"}),/needs dedupe latest/);
});

/* ---------- registry / metadata invariants ---------- */
test("both: titles, descriptions, samples untouched; extras registered in boot stub",()=>{
  assert.equal(tools["snowflake-merge"].name,"Snowflake MERGE Generator");
  assert.equal(tools["snowflake-merge"].sample,SAMPLE);
  assert.equal(tools["scd2-merge"].name,"SCD Type 2 MERGE Generator");
  assert.equal(tools["scd2-merge"].sample,DIM);
  for(const id of ["sfMode","sfDeletes","sfChange","sfDedupe","sfOrder","sfEff","sfEnd","sfStream","sfWarehouse"])
    assert.ok(tools["snowflake-merge"].extras.includes('id="'+id+'"'),id);
  for(const id of ["scdDialect","scdDeletes","scdEff","scdEnd","scdHash","scdDedupe","scdOrder","scdStream","scdWarehouse"])
    assert.ok(tools["scd2-merge"].extras.includes('id="'+id+'"'),id);
  assert.ok(tools["scd2-merge"].extras.includes('value="duckdb"'));
  const reg=fs.readFileSync(path.join(ROOT,"assets/js/boot-registry.js"),"utf8");
  for(const id of ["snowflake-merge","scd2-merge"]){
    const m=reg.match(new RegExp('__lt\\("data-engineering/'+id+'",\\{.*?\\},\\[([^\\]]*)\\]\\)'));
    assert.ok(m,id+" stub present");
    assert.ok(m[1].includes('"extras"'),id+" stub keys include extras: "+m[1]);
  }
});
