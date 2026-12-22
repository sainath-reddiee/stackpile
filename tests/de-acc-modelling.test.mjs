/* DE accelerator wave 1 — modelling: star-schema, fact-designer,
   data-vault-gen, er-diagrammer, mermaid-erd, surrogate-key.
   Run: node --test tests/de-acc-modelling.test.mjs */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const els = {};
const el = (id) => (els[id] ??= { id, value: "" });
function setVals(obj) { for (const k in els) delete els[k]; for (const [k, v] of Object.entries(obj)) el(k).value = String(v); }
const tools = {};
const ctx = { console, __lazyFill: (id, obj) => { tools[id] = obj; } };
ctx.window = ctx; ctx.globalThis = ctx; ctx.$ = el;
vm.createContext(ctx);
for (const id of ["star-schema", "fact-designer", "data-vault-gen", "er-diagrammer", "mermaid-erd", "surrogate-key"])
  vm.runInContext(fs.readFileSync(path.join(ROOT, "assets/tools/data-engineering", id + ".js"), "utf8"), ctx, { filename: id });
const S = (inp) => tools["star-schema"].run(inp);
const F = (inp) => tools["fact-designer"].run(inp);
const V = (inp, dialect = "snowflake", hash = "sha256") => { setVals({ dvDialect: dialect, dvHash: hash }); return tools["data-vault-gen"].run(inp); };
const K = (inp) => tools["surrogate-key"].run(inp);
const M = (inp) => tools["mermaid-erd"].run(inp);
const E = ctx.__erdAcc;

/* ---------------- star-schema ---------------- */
test("star: sample back-compat, loud grain warning, valid DDL commas", () => {
  const out = S(tools["star-schema"].sample);
  assert.match(out, /-- WARNING: no grain declared for fct_orders/);
  assert.match(out, /customer_id varchar not null, {2}-- natural\/business key/);
  assert.match(out, /date_key int not null/);
});
test("star: role-playing date dim, one dim_date, two FKs + views, conformed", () => {
  const out = S("fct_orders(grain=order_line): total | date[roles=order_date,ship_date]: day_name, month_name | customer[conformed]: name");
  assert.match(out, /order_date_key bigint not null references dim_date\(date_key\), {2}-- role-playing FK to dim_date/);
  assert.match(out, /ship_date_key bigint not null references dim_date\(date_key\)/);
  assert.match(out, /create view dim_order_date as select \* from dim_date;/);
  assert.match(out, /Conformed dimensions declared: dim_customer/);
  assert.equal((out.match(/create table dim_date/g) || []).length, 1);
  assert.doesNotMatch(out, /date_key int not null/);
  assert.match(S("fct_orders: total | date as order_date: day_name | customer: name"),
    /order_date_key bigint not null references dim_date\(date_key\)/);
});
test("star: SCD3 tracked attrs get prior value + effective date", () => {
  const out = S("fct_orders: total | customer[scd3]: name, city:varchar:tracked, tier:tracked");
  assert.match(out, /SCD Type 3/);
  assert.match(out, /city varchar, {2}-- current value \(SCD3 tracked\)/);
  assert.match(out, /prior_city varchar, {2}-- previous value/);
  assert.match(out, /city_effective_from date/);
  assert.match(out, /prior_tier varchar/);
  assert.doesNotMatch(out, /prior_name/);
});
test("star: junk dimension + non-flag warning", () => {
  assert.match(S("fct_orders: total | order_flags[junk]: is_gift:boolean, channel:varchar"),
    /order_flags_key bigint not null references dim_order_flags\(order_flags_key\)/);
  assert.match(S("fct_orders: total | flags[junk]: amount:decimal(12,2)"),
    /WARNING: junk dimension dim_flags holds non-flag/);
});
test("star: bridge table with weighting factor + group key on fact", () => {
  const out = S("fct_orders(grain=order): total | customer[conformed]: name | segment: name | bridge customer_segment: customer, segment");
  assert.match(out, /create table bridge_customer_segment \(/);
  assert.match(out, /weighting_factor decimal\(9,6\) not null default 1/);
  assert.match(out, /primary key \(customer_segment_group_key, customer_key, segment_key\)/);
  assert.match(out, /customer_segment_group_key bigint not null, {2}-- joins bridge_customer_segment/);
  const nw = S("fct_orders: total | customer: name | segment: name | bridge cs[no-weight]: customer, segment");
  assert.doesNotMatch(nw, /weighting_factor decimal/);
  assert.match(nw, /WARNING: bridge_cs has no weighting_factor/);
});
test("star: periodic snapshot reuses date dim as snapshot key, no warnings when correct", () => {
  const out = S("fct_balance(grain=account_month_snapshot)[type=periodic]: balance:decimal(18,2):semi-additive | account: name | date: day_name");
  assert.match(out, /periodic snapshot/);
  assert.match(out, /date_key bigint not null references dim_date\(date_key\), {2}-- snapshot date/);
  assert.doesNotMatch(out, /WARNING/);
  const bad = S("fct_balance[type=periodic]: revenue | account: name");
  assert.match(bad, /WARNING: periodic snapshot fct_balance has no semi-additive/);
  assert.match(bad, /snapshot_date_key int not null, {2}-- snapshot date, yyyymmdd/);
});
test("star: accumulating snapshot milestones + lag columns", () => {
  const out = S("fct_fulfilment(grain=order)[type=accumulating]: order_number:degenerate, ordered_on:milestone, shipped_on:milestone, delivered_on:date:milestone, freight:decimal(12,2) | customer: name | date: day_name");
  assert.match(out, /ordered_date_key int not null default -1 references dim_date\(date_key\),/);
  assert.match(out, /days_ordered_to_shipped int/);
  assert.match(out, /days_shipped_to_delivered int/);
  assert.match(out, /order_number varchar, {2}-- degenerate/);
});
test("star: non-additive components stored, formula noted, no duplicate column", () => {
  const out = S("fct_orders: margin_pct:double:non-additive(margin,revenue), revenue:decimal(12,2) | customer: name");
  assert.match(out, /margin decimal\(18,2\), {2}-- stored component of margin_pct/);
  assert.match(out, /-- margin_pct = margin \/ revenue at query time/);
  assert.equal((out.match(/^ {2}revenue /gm) || []).length, 1);
});
test("star: invalid combos throw loudly", () => {
  assert.throws(() => S("fct: total | customer[scd3]: name, city"), /no attribute is marked :tracked/);
  assert.throws(() => S("fct: total | customer: city:varchar:tracked"), /not \[scd3\]/);
  assert.throws(() => S("fct: total | flags[junk][scd2]: is_gift:boolean"), /\[junk\] and \[scd2\]/);
  assert.throws(() => S("fct: total | date[roles=order_date,order_date]: day"), /lists role 'order_date' twice/);
  assert.throws(() => S("fct: total | customer: name | bridge cs: customer, segment"), /references dimension 'segment', which is not declared/);
  assert.throws(() => S("fct[type=accumulating]: ordered_on:milestone | customer: name"), /at least two milestone/);
  assert.throws(() => S("fct[type=snapshot]: total | customer: name"), /Fact type 'snapshot' is not recognised/);
  assert.throws(() => S("fct: pct:double:non-additive(margin) | customer: name"), /exactly two components/);
});

/* ---------------- fact-designer ---------------- */
test("fact: sample unchanged additivity notes", () => {
  const out = F(tools["fact-designer"].sample);
  assert.match(out, /balance decimal\(18,2\), {2}-- SEMI-ADDITIVE/);
  assert.match(out, /margin_pct decimal\(18,2\) {2}-- NON-ADDITIVE/);
});
test("fact: periodic + conformed/local + unique grain constraint", () => {
  const out = F("fct_balance | one row per account per month-end snapshot | balance:semi, credit_limit:semi | account_key(conformed), branch_key(local) | type=periodic; snapshot=month; unique-grain");
  assert.match(out, /snapshot_date_key int not null, {2}-- snapshot date \(month-end\)/);
  assert.match(out, /constraint uq_fct_balance_grain unique \(snapshot_date_key, account_key, branch_key\)/);
  assert.match(out, /account_key int not null, {2}-- joins dim_account \(conformed/);
  assert.match(out, /branch_key int not null, {2}-- joins dim_branch \(local/);
  assert.doesNotMatch(out, /WARNING/);
  assert.match(F("fct_balance | one row per account | revenue:additive | account_key | type=periodic"),
    /WARNING: periodic snapshot fct_balance has no semi-additive/);
});
test("fact: accumulating milestones, lags, degenerate unique grain, components", () => {
  const out = F("fct_fulfilment | one row per order | order_number:degenerate:varchar(30), freight:additive, margin_pct:non(margin,revenue) | customer_key(conformed) | type=accumulating; milestones=ordered_on,shipped_on,delivered_on; unique-grain");
  assert.match(out, /ordered_date_key int not null default -1, {2}-- milestone: ordered_on/);
  assert.match(out, /days_shipped_to_delivered int,/);
  assert.match(out, /order_number varchar\(30\), {2}-- degenerate dimension/);
  assert.match(out, /constraint uq_fct_fulfilment_grain unique \(order_number\)/);
  assert.match(out, /margin decimal\(18,2\), {2}-- stored component of margin_pct/);
  assert.doesNotMatch(out, /WARNING/);
});
test("fact: options as 4th section, degenerate option, unique grain", () => {
  assert.match(F("fct_sales | one row per order line | revenue:additive | date_key, customer_key | unique-grain"),
    /constraint uq_fct_sales_grain unique \(date_key, customer_key\)/);
  assert.match(F("fct_orders | one row per order | total:additive | customer_key | degenerate=order_number,invoice_id"),
    /invoice_id varchar, {2}-- degenerate dimension/);
});
test("fact: invalid options throw loudly", () => {
  assert.throws(() => F("fct | one row per order | total:additive | customer_key | type=accumulating"), /at least two milestones/);
  assert.throws(() => F("fct | one row per order | total:additive | customer_key | snapshot=month"), /snapshot periods belong on a periodic/);
  assert.throws(() => F("fct | one row per order | total:additive | customer_key | banana=yes"), /Option "banana" is not recognised/);
  assert.throws(() => F("fct | one row per order | total:additive | customer_key(shared)"), /annotate \(conformed\)/);
  assert.throws(() => F("fct | one row per order | pct:non(margin) | customer_key"), /exactly two components/);
});

/* ---------------- data-vault-gen ---------------- */
test("vault: sample snowflake — injective hash, QUALIFY ok, link+sat loads, ghost", () => {
  const out = V(tools["data-vault-gen"].sample);
  assert.match(out, /CREATE TABLE hub_customer \(/);
  assert.match(out, /customer_hk VARCHAR NOT NULL, {2}-- sha2\(concat\(case when customer_id is null then '-1:'/);
  assert.match(out, /QUALIFY row_number\(\)/);
  assert.match(out, /INSERT INTO link_order_line \(order_line_hk, customer_hk, product_hk, order_id, load_dts, record_source\)/);
  assert.match(out, new RegExp("ghost hub_customer: customer_hk = '" + "0".repeat(64)));
  assert.doesNotMatch(out, /'~'\)/);
});
test("vault: postgres load SQL has no QUALIFY, sha256 via convert_to", () => {
  const out = V(tools["data-vault-gen"].sample, "postgres");
  assert.doesNotMatch(out, /QUALIFY/);
  assert.match(out, /row_number\(\) OVER \(PARTITION BY customer_hk ORDER BY load_dts DESC\) AS rn/);
  assert.match(out, /encode\(sha256\(convert_to\(concat\(/);
  assert.match(out, /load_dts TIMESTAMPTZ NOT NULL/);
});
test("vault: bigquery md5 NOT ENFORCED PK; spark Delta", () => {
  const bq = V(tools["data-vault-gen"].sample, "bigquery", "md5");
  assert.match(bq, /PRIMARY KEY \(customer_hk\) NOT ENFORCED/);
  assert.match(bq, /to_hex\(md5\(concat\(/);
  assert.doesNotMatch(bq, /QUALIFY/);
  assert.match(V(tools["data-vault-gen"].sample, "spark"), /\) USING DELTA;/);
});
test("vault: full model — roles, multi-active, effsat, pit, bridge", () => {
  const out = V([
    "hub customer: customer_id:int", "hub product: product_sku", "hub employee: employee_id:int",
    "link order_line: order_id:int | customer, product",
    "link reports_to: | employee as manager, employee as report",
    "sat customer: name, email:varchar(320)",
    "sat customer[details]: segment, lifetime_value:decimal(18,2)",
    "sat customer[contacts:multi:contact_type]: phone, email",
    "effsat order_line",
    "pit customer: sat_customer, sat_customer_details",
    "bridge customer_order: order_line | customer, product",
  ].join("\n"));
  assert.match(out, /manager_hk VARCHAR NOT NULL/);
  assert.match(out, /CREATE TABLE sat_customer_contacts \(/);
  assert.match(out, /PRIMARY KEY \(customer_hk, contact_type, load_dts\)/);
  assert.match(out, /CREATE TABLE sat_order_line_eff \(/);
  assert.match(out, /CHECK \(effective_end_dts IS NULL OR effective_end_dts > effective_start_dts\)/);
  assert.match(out, /sat_customer_details_load_dts TIMESTAMP_NTZ/);
  assert.match(out, /\(SELECT max\(sat\.load_dts\) FROM sat_customer sat WHERE sat\.customer_hk = h\.customer_hk AND sat\.load_dts <= p\.snapshot_dts\),/);
  assert.match(out, /AND EXISTS \(SELECT 1 FROM eff WHERE eff\.order_line_hk = l\.order_line_hk/);
  assert.match(out, /PARTITION BY customer_hk, contact_type/);
});
test("vault: every satellite gets load SQL", () => {
  const out = V("hub c: c_id\nsat c: a\nsat c[s1]: b\nsat c[s2]: d\nsat c[s3]: e");
  assert.equal((out.match(/INSERT INTO sat_c/g) || []).length, 4);
});
test("vault: invalid models throw loudly", () => {
  assert.throws(() => V("hub c: id\nhub c: id"), /Duplicate hub/);
  assert.throws(() => V("hub c: id\nlink l: x | c, ghost"), /not declared/);
  assert.throws(() => V("hub c: id\nlink l: x | c"), /only one parent/);
  assert.throws(() => V("hub e: id\nlink r: | e, e"), /Duplicate parent role/);
  assert.throws(() => V("hub c: order"), /reserved word/);
  assert.throws(() => V("hub c: c_hk"), /collides with the generated hash key/);
  assert.throws(() => V("hub c: id:uuid"), /not supported/);
  assert.throws(() => V("hub c: id\nsat c: a\neffsat c"), /belongs on a link/);
  assert.throws(() => V("hub c: id\npit c: sat_nope"), /not a declared satellite/);
});

/* ---------------- surrogate-key ---------------- */
test("skey: default distinct-null length-prefix sha256 exact expression", () => {
  const out = K("snowflake | customer_id, region_code");
  assert.match(out, /-- Config: dialect=snowflake hash=sha256 nulls=distinct style=length-prefix/);
  assert.ok(out.includes("sha2(concat(case when customer_id is null then '-1:' else concat(cast(length(cast(customer_id as VARCHAR)) as VARCHAR), ':', cast(customer_id as VARCHAR)) end, '|', case when region_code is null then '-1:' else concat(cast(length(cast(region_code as VARCHAR)) as VARCHAR), ':', cast(region_code as VARCHAR)) end), 256) as surrogate_key"));
});
test("skey: postgres sha256 default, md5 option; coalesce reproduces legacy", () => {
  assert.match(K("postgres | customer_id"), /encode\(sha256\(convert_to\(concat\(case when customer_id is null then '-1:'/);
  assert.match(K("postgres | customer_id | hash=md5"), /md5\(concat\(case when customer_id is null/);
  const legacy = K("snowflake | a, b | nulls=coalesce");
  assert.ok(legacy.includes("concat(cast(length(coalesce(cast(a as VARCHAR), '')) as VARCHAR), ':', coalesce(cast(a as VARCHAR), ''))"));
  assert.doesNotMatch(legacy, /'-1:'/);
});
test("skey: dbt_utils compatible exact expressions", () => {
  const sf = K("snowflake | customer_id, region_code | style=dbt_utils");
  assert.ok(sf.includes("md5(cast(coalesce(cast(customer_id as VARCHAR), '_dbt_utils_surrogate_key_null_') || '-' || coalesce(cast(region_code as VARCHAR), '_dbt_utils_surrogate_key_null_') as VARCHAR)) as surrogate_key"));
  assert.ok(sf.includes("{{ dbt_utils.generate_surrogate_key(['customer_id', 'region_code']) }}"));
  assert.ok(K("bigquery | a, b | style=dbt_utils").includes(
    "to_hex(md5(cast(coalesce(cast(a as STRING), '_dbt_utils_surrogate_key_null_') || '-' || coalesce(cast(b as STRING), '_dbt_utils_surrogate_key_null_') as STRING))) as surrogate_key"));
});
test("skey: typed columns canonicalised + dim DDL with unknown member", () => {
  const out = K("snowflake | order_date:date, is_active:boolean, amount:decimal(18,2) | dim=order");
  assert.match(out, /to_char\(order_date, 'YYYY-MM-DD'\)/);
  assert.match(out, /case when is_active then 'true' when not is_active then 'false' end/);
  assert.match(out, /cast\(cast\(amount as NUMBER\(18,2\)\) as VARCHAR\)/);
  assert.match(out, /CREATE TABLE dim_order \(/);
  assert.match(out, /SELECT '-1', DATE '1900-01-01', false, -1/);
});
test("skey: invalid input throws loudly, nothing ignored", () => {
  assert.throws(() => K("snowflake | customer_id; drop table x"), /not|identifier|reserved/i);
  assert.throws(() => K("snowflake | a | foo=bar"), /Unknown option/);
  assert.throws(() => K("snowflake | a | hash=md5 | hash=sha256"), /set twice/);
  assert.throws(() => K("snowflake | a | style=dbt_utils | hash=sha256"), /cannot be dbt_utils-compatible/);
  assert.throws(() => K("snowflake | score:double"), /floats have no stable text form/);
  assert.throws(() => K("snowflake | amt:decimal"), /explicit precision and scale/);
  assert.throws(() => K("snowflake | a, a"), /Duplicate column/);
  assert.throws(() => K("snowflake | a |"), /Empty option section/);
});

/* ---------------- mermaid-erd ---------------- */
test("mermaid: sample inference, valid comment footer", () => {
  const out = M(tools["mermaid-erd"].sample);
  assert.match(out, /customers \|\|--o\{ orders : "customer_id"/);
  assert.match(out, /bigint customer_id PK/);
  assert.match(out, /bigint customer_id FK/);
  assert.doesNotMatch(out, /^--/m);
});
test("mermaid: explicit markers, cardinality, comments, composite PK/FK", () => {
  const out = M('customers: id bigint [pk], email varchar(160) [unique, "login email"]\norders: id bigint [pk], customer_id bigint [fk->customers.id, not null]');
  assert.match(out, /customers \|\|--\|\{ orders/);
  assert.match(out, /varchar email UK "login email"/);
  const comp = M("orders: id bigint [pk], line_no int [pk]\norder_items: order_id bigint [pk, fk->orders.id], line_no int [pk], qty int");
  assert.match(comp, /bigint order_id PK, FK/);
});
test("mermaid: rel lines, junction many-to-many, quoted/schema names, self-ref", () => {
  assert.match(M('users: id bigint [pk]\nprofiles: id bigint [pk], user_id bigint [unique]\nrel: profiles.user_id - users.id "has"'),
    /users \|\|--o\| profiles : "has"/);
  const j = M("posts: id bigint [pk], title string\ntags: id bigint [pk], label string\npost_tags: post_id bigint [pk, fk->posts.id], tag_id bigint [pk, fk->tags.id]");
  assert.match(j, /posts \}\|--\|\{ tags : "via post_tags"/);
  const q = M('"Order Items": id bigint [pk], unit_price decimal(10,2)\nsales.orders: id bigint [pk], total decimal(10,2)');
  assert.match(q, /Order_Items \{/);
  assert.match(q, /sales_orders \{/);
  assert.match(q, /decimal unit_price/);
  assert.match(M("employees: employee_id bigint, manager_id bigint, name string"),
    /employees \|\|--o\{ employees : "manager_id"/);
});
test("mermaid: space types become single tokens; invalid throws with line", () => {
  const out = M("t: id bigint, a double precision, b timestamp with time zone, c text[], d struct<x int, y string>");
  assert.match(out, /double a/); assert.match(out, /timestamp b/);
  assert.match(out, /text_array c/); assert.match(out, /struct_of_x_int_y_string d/);
  assert.throws(() => M("t: id bigint [bogus]"), /marker|line/i);
  assert.throws(() => M("t: id bigint, x_id bigint [fk->nope.id]"), /nope|not|missing/i);
  assert.throws(() => M("not a table line"), /line/i);
});

/* ---------------- er-diagrammer ---------------- */
const DBML = `Table customers {
  id bigint [pk]
  name varchar(120) [not null]
  email varchar(160) [unique, note: 'login']
}
Table orders {
  id bigint [pk]
  customer_id bigint [not null, ref: > customers.id]
  total decimal(10,2) [not null]
}`;
test("erd: DBML parse + postgres DDL exact FK/types", () => {
  const m = E.parse(DBML, "dbml");
  const s = E.summary(m);
  assert.equal(s.tables.length, 2);
  assert.equal(s.refs.length, 1);
  assert.equal(s.refs[0].cardinality, "many-to-one");
  const ddl = E.toDDL(m, "postgres");
  assert.match(ddl, /FOREIGN KEY \("customer_id"\) REFERENCES "customers" \("id"\)/);
  assert.match(ddl, /DECIMAL\(10,2\)/);
  assert.match(ddl, /VARCHAR\(120\)/);
});
test("erd: DBML->DDL->parse and DBML->DBML->parse round-trip structure", () => {
  const m = E.parse(DBML, "dbml");
  for (const round of [E.parse(E.toDDL(m, "postgres"), "sql"), E.parse(E.toDBML(m), "dbml")]) {
    const a = E.summary(m), b = E.summary(round);
    assert.equal(b.tables.map(t => t.name).join(","), a.tables.map(t => t.name).join(","));
    assert.equal(JSON.stringify(b.tables.map(t => t.cols.map(c => c.name))), JSON.stringify(a.tables.map(t => t.cols.map(c => c.name))));
    assert.equal(JSON.stringify(b.tables.map(t => t.pk)), JSON.stringify(a.tables.map(t => t.pk)));
    assert.equal(b.refs.length, 1);
    assert.equal(JSON.stringify([b.refs[0].from, b.refs[0].fromCols, b.refs[0].to, b.refs[0].toCols]),
      JSON.stringify([a.refs[0].from, a.refs[0].fromCols, a.refs[0].to, a.refs[0].toCols]));
  }
});
test("erd: all 5 dialects valid identity handling, no autoincrement( anywhere", () => {
  const prisma = `model User {
  id Int @id @default(autoincrement())
  email String @unique @db.VarChar(160)
  posts Post[]
  @@map("users")
}
model Post {
  id Int @id @default(autoincrement())
  authorId Int
  author User @relation(fields: [authorId], references: [id])
}`;
  const m = E.parse(prisma, "prisma");
  const s = E.summary(m);
  const users = s.tables.find(t => t.name === "users");
  assert.ok(users, "@@map applied");
  assert.equal(users.cols.find(c => c.name === "email").type, "varchar(160)");
  const post = s.tables.find(t => t.name.toLowerCase().includes("post"));
  assert.ok(!post.cols.some(c => c.name === "author"), "relation field is not a column");
  assert.ok(post.cols.some(c => c.name === "authorId"), "FK scalar kept");
  for (const d of E.DIALECTS) {
    const ddl = E.toDDL(m, d);
    assert.match(ddl, /CREATE TABLE/);
    assert.doesNotMatch(ddl, /autoincrement\s*\(/i, d);
  }
  assert.match(E.toDDL(m, "postgres"), /GENERATED BY DEFAULT AS IDENTITY/);
  assert.match(E.toDDL(m, "mysql"), /AUTO_INCREMENT/);
  assert.match(E.toDDL(m, "snowflake"), /NUMBER\(38,0\) AUTOINCREMENT/);
  assert.match(E.toDDL(m, "sqlite"), /INTEGER PRIMARY KEY AUTOINCREMENT/);
  assert.match(E.toDDL(m, "bigquery"), /NOT ENFORCED/);
});
test("erd: Prisma composite id, scalar list, one-to-one, loud errors", () => {
  const m = E.parse(`model Membership {
  userId Int
  orgId Int
  tags String[]
  @@id([userId, orgId])
}
model Profile {
  id Int @id
  userId Int @unique
  user User @relation(fields: [userId], references: [id])
}
model User { id Int @id }`, "prisma");
  const s = E.summary(m);
  assert.equal(s.tables.find(t => t.name === "Membership").pk.join(","), "userId,orgId");
  assert.equal(s.tables.find(t => t.name === "Membership").cols.find(c => c.name === "tags").type, "text[]");
  assert.equal(s.refs.find(r => r.from === "Profile").cardinality, "one-to-one");
  assert.throws(() => E.parse("model X {\n id Wobble @id\n}", "prisma"), /Wobble|unknown/i);
  assert.throws(() => E.parse("model X {\n id Int @id @default(wobble())\n}", "prisma"), /default|wobble/i);
});
test("erd: SQL composite quoted PK/FK, check, array, cascade, round-trip", () => {
  const sql = `CREATE TABLE sales."Order Items" (
  "order id" bigint NOT NULL,
  line_no int NOT NULL,
  tags text[],
  qty int CHECK (qty > 0),
  PRIMARY KEY ("order id", line_no)
);
CREATE TABLE sales.shipments (
  id bigint PRIMARY KEY,
  "order id" bigint NOT NULL,
  line_no int NOT NULL,
  FOREIGN KEY ("order id", line_no) REFERENCES sales."Order Items" ("order id", line_no) ON DELETE CASCADE
);`;
  const m = E.parse(sql, "sql");
  const s = E.summary(m);
  const oi = s.tables.find(t => t.name.includes("Order Items"));
  assert.equal(oi.pk.join(","), "order id,line_no");
  assert.equal(oi.cols.find(c => c.name === "tags").type, "text[]");
  assert.ok(oi.checks.length >= 1, "CHECK preserved");
  assert.match(E.toDDL(m, "postgres"), /ON DELETE CASCADE/);
  const rt = E.summary(E.parse(E.toDDL(m, "postgres"), "sql"));
  assert.equal(rt.tables.find(t => t.name.includes("Order Items")).pk.join(","), "order id,line_no");
});
test("erd: many-to-many junction + mermaid cardinality; diff up/down/warnings", () => {
  const m = E.parse("Table posts { id bigint [pk] }\nTable tags { id bigint [pk] }\nRef: posts.id <> tags.id", "dbml");
  assert.equal(E.summary(m).refs[0].cardinality, "many-to-many");
  assert.match(E.toDDL(m, "postgres"), /posts_tags|tags_posts/);
  assert.match(E.toMermaid(m), /\}\|--\|\{/);
  const d = E.diff(E.parse(DBML, "dbml"),
    E.parse(DBML.replace("total decimal(10,2) [not null]", "total decimal(10,2) [not null]\n  discount decimal(10,2) [not null]") +
      "\nTable coupons { id bigint [pk] }", "dbml"), "postgres");
  assert.match(d, /discount/);
  assert.match(d, /DROP TABLE/);
  assert.match(d, /LOCK & SAFETY/);
  assert.match(E.diff(E.parse(DBML, "dbml"), E.parse(DBML, "dbml"), "postgres"), /No structural differences/);
});
test("erd: invalid input throws with context; external FK is warning", () => {
  assert.throws(() => E.parse("Table a { id bigint [pk, ref: > nope.id] }", "dbml"), /nope|undefined/i);
  assert.throws(() => E.parse("Table a { id bigint [bogus] }", "dbml"), /bogus|line/i);
  assert.throws(() => E.parse("CREATE VIEW v AS SELECT 1;", "sql"), /VIEW|not supported/i);
  const ext = E.summary(E.parse("CREATE TABLE t (id bigint PRIMARY KEY, ext_id bigint REFERENCES external_t (id));", "sql"));
  assert.equal(ext.warnings.length, 1);
});
