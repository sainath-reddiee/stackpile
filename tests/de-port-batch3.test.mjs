import { test } from "node:test";
import assert from "node:assert";
import fs from "node:fs";
function load(id){const src=fs.readFileSync(new URL(`../assets/tools/data-engineering/${id}.js`,import.meta.url),"utf8");
 let tool;new Function("__lazyFill","$",src+"\nreturn null;")((n,o)=>{tool=o;},()=>null);return tool;}
const ids=["sql-anti-pattern-linter","sql-case-when-generator","sql-in-list-builder","sql-query-explainer","date-spine-generator","date-format-code-converter","retention-purge-sql-generator","referential-integrity-checker","naming-convention-linter"];
const T={};ids.forEach(id=>T[id]=load(id));

test("samples run + Detected",()=>{ids.forEach(id=>{const out=T[id].run(T[id].sample);assert.ok(out.length>20,id);assert.match(out,/Detected:/,id);});});
test("anti-pattern thorough",()=>{const out=T["sql-anti-pattern-linter"].run(T["sql-anti-pattern-linter"].sample);
 assert.match(out,/select-star/);assert.match(out,/not-in-subquery/);assert.match(out,/comma-join/);assert.match(out,/function-on-column/);assert.match(out,/order-by-random/);
 assert.match(T["sql-anti-pattern-linter"].run("SELECT id FROM orders WHERE placed_at >= '2026-01-01' ORDER BY id LIMIT 10"),/No anti-patterns|Findings: 0/);
 assert.throws(()=>T["sql-anti-pattern-linter"].run("hello world"),/No SQL/);});
test("case when ranges+csv+dup loud",()=>{
 assert.match(T["sql-case-when-generator"].run("amount: 0-99 -> Small, 100+ -> Large"),/amount >= 0 AND amount <= 99/);
 assert.match(T["sql-case-when-generator"].run("value,label\npaid,Revenue\npending,Pipeline"),/Detected: CSV/);
 assert.throws(()=>T["sql-case-when-generator"].run("status: paid -> A, paid -> B"),/Duplicate/);});
test("in-list escape dedupe numeric",()=>{
 const out=T["sql-in-list-builder"].run("O'Brien\nO'Brien\nx");assert.match(out,/O''Brien/);assert.match(out,/duplicate/);
 assert.match(T["sql-in-list-builder"].run("[1,2,3]"),/IN \(1, 2, 3\)/);
 assert.throws(()=>T["sql-in-list-builder"].run("null\n"),/only NULL|No non-null/);});
test("explainer grain fanout",()=>{const out=T["sql-query-explainer"].run(T["sql-query-explainer"].sample);
 assert.match(out,/Sources \(2\)/);assert.match(out,/Grain/);assert.match(out,/fan-out/);});
test("date spine dialects + loud",()=>{
 assert.match(T["date-spine-generator"].run("2026-01-01 to 2026-01-31 daily bigquery"),/GENERATE_DATE_ARRAY/);
 assert.throws(()=>T["date-spine-generator"].run("2026-12-31 to 2026-01-01"),/after end/);});
test("date format convert",()=>{
 const out=T["date-format-code-converter"].run("%Y-%m-%d %H:%M:%S");
 assert.match(out,/snowflake: YYYY-MM-DD HH24:MI:SS/);assert.match(out,/java: yyyy-MM-dd HH:mm:ss/);
 assert.throws(()=>T["date-format-code-converter"].run("hello"),/No recognised/);});
test("retention purge english+ddl",()=>{
 const out=T["retention-purge-sql-generator"].run("purge orders older than 730 days on placed_at, batch 5000, archive, snowflake");
 assert.match(out,/Dry run/);assert.match(out,/_archive/);assert.match(out,/DATEADD\(day, -730/);
 assert.throws(()=>T["retention-purge-sql-generator"].run("purge orders"),/Retention period missing/);});
test("referential integrity mappings+ddl",()=>{
 assert.match(T["referential-integrity-checker"].run("orders.customer_id -> customers.id"),/orphan_rows/);
 assert.match(T["referential-integrity-checker"].run("CREATE TABLE orders (id NUMBER, customer_id NUMBER, FOREIGN KEY (customer_id) REFERENCES customers(id))"),/relationships/);
 assert.throws(()=>T["referential-integrity-checker"].run("orders customers"),/not understood/);});
test("naming linter",()=>{const out=T["naming-convention-linter"].run(T["naming-convention-linter"].sample);
 assert.match(out,/snake_case/);assert.match(out,/abbreviation/);
 assert.match(T["naming-convention-linter"].run("fct_orders\norder_id\nis_active"),/All names pass/);});
test("garbage loud all",()=>{ids.forEach(id=>assert.throws(()=>T[id].run(""),Error,id));});
