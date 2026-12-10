const fs = require("fs");
const vm = require("vm");
const src = fs.readFileSync("scripts/json-records-to-sql.js", "utf8");
const ctx = { JSON, Object, isFinite, Math, String, Array };
vm.createContext(ctx);
vm.runInContext(src + "\nthis.jsonRecordsToSql = jsonRecordsToSql;", ctx);
const sample = JSON.stringify([
  { id: 1, customer: { name: "Asha", city: "Pune" }, total: 249.5, paid: true, tags: ["etl", "night"], placed_on: "2026-12-01", note: "it's fine" },
  { id: 2, customer: { name: "Ravi" }, total: 10, paid: false, placed_on: "2026-12-02T09:30:00Z", note: null }
]);
const pg = ctx.jsonRecordsToSql(sample, { table: "orders", dialect: "postgres", create: true, insert: true, flatten: true });
const my = ctx.jsonRecordsToSql(sample, { table: "orders", dialect: "mysql", create: true, insert: true });
function assert(cond, msg) { if (!cond) { console.error("FAIL", msg); process.exit(1); } }
assert(pg.includes('"customer_name"'), "flatten name");
assert(pg.includes('"customer_city"'), "flatten city");
assert(pg.includes("DOUBLE PRECISION"), "float type");
assert(pg.includes("BIGINT"), "int type");
assert(pg.includes("it''s fine"), "quote escape");
assert(pg.includes("'etl, night'"), "array join");
assert(pg.includes("NULL"), "missing city is null");
assert(pg.includes("TIMESTAMP"), "datetime wins over date");
assert(my.includes("`orders`"), "mysql quotes");
assert(my.includes("1") && my.includes("0"), "mysql bool");
assert(!pg.includes("VARIANT"), "no snowflake variant dump");
console.log("jsonRecordsToSql ok");
console.log(pg.split("\n").slice(0, 18).join("\n"));
