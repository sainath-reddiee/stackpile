import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { onRequest as login } from "../../functions/api/sponsors/admin/login.js";
import { onRequest as session } from "../../functions/api/sponsors/admin/session.js";
import { onRequest as logout } from "../../functions/api/sponsors/admin/logout.js";
import { onRequest as list } from "../../functions/api/sponsors/admin/bookings.js";
import { onRequest as act } from "../../functions/api/sponsors/admin/bookings/[id]/[action].js";
import { createSessionValue, verifySessionValue } from "../../functions/_lib/sponsors/session.js";

const O = "https://stackpile.dev";
const env = { SPONSORS_ADMIN_TOKEN: "unit-test-admin-token" };
const post = (path, body, headers = {}) => new Request(O + path, {
  method: "POST", body: JSON.stringify(body || {}),
  headers: { "content-type": "application/json", origin: O, ...headers } });

describe("admin session", () => {
  test("wrong token -> 401, no cookie", async () => {
    const res = await login({ request: post("/api/sponsors/admin/login", { token: "nope" }), env });
    assert.equal(res.status, 401);
    assert.equal(res.headers.get("set-cookie"), null);
  });

  test("login without same-origin Origin -> 403", async () => {
    const r = new Request(O + "/api/sponsors/admin/login", { method: "POST", body: "{}" });
    assert.equal((await login({ request: r, env })).status, 403);
    const x = post("/api/sponsors/admin/login", { token: env.SPONSORS_ADMIN_TOKEN }, { origin: "https://evil.example" });
    assert.equal((await login({ request: x, env })).status, 403);
  });

  test("correct token -> hardened cookie that unlocks admin GET", async () => {
    const res = await login({ request: post("/api/sponsors/admin/login", { token: env.SPONSORS_ADMIN_TOKEN }), env });
    assert.equal(res.status, 200);
    const c = res.headers.get("set-cookie");
    assert.match(c, /^__Host-sp_admin=/);
    for (const f of ["HttpOnly", "Secure", "SameSite=Strict", "Path=/"]) assert.ok(c.includes(f), f);
    assert.ok(!c.includes("Domain"));
    const cookie = c.split(";")[0];
    const ok = await session({ request: new Request(O + "/api/sponsors/admin/session", { headers: { cookie } }), env });
    assert.equal(ok.status, 200);
    const bad = await session({ request: new Request(O + "/api/sponsors/admin/session"), env });
    assert.equal(bad.status, 401);
  });

  test("cookie writes need Origin + X-Requested-With (CSRF)", async () => {
    const cookie = "__Host-sp_admin=" + await createSessionValue(env);
    const mk = (h) => new Request(O + "/api/sponsors/admin/bookings/x/approve",
      { method: "POST", body: "{}", headers: { cookie, ...h } });
    const params = { id: "x", action: "approve" };
    assert.equal((await act({ request: mk({}), env, params })).status, 403);
    assert.equal((await act({ request: mk({ origin: O }), env, params })).status, 403);
    assert.equal((await act({ request: mk({ origin: "https://evil.example", "x-requested-with": "stackpile-admin" }), env, params })).status, 403);
    // passes the auth gate (then fails later on the missing DB, not 401/403)
    const r = await act({ request: mk({ origin: O, "x-requested-with": "stackpile-admin" }), env, params });
    assert.ok(![401, 403].includes(r.status), String(r.status));
  });

  test("bearer token still works; forged/expired/rotated sessions fail", async () => {
    const r = await list({ request: new Request(O + "/api/sponsors/admin/bookings", { headers: { authorization: "Bearer " + env.SPONSORS_ADMIN_TOKEN } }), env });
    assert.notEqual(r.status, 401);
    const v = await createSessionValue(env);
    assert.equal(await verifySessionValue(env, v), true);
    assert.equal(await verifySessionValue(env, v + "x"), false);
    assert.equal(await verifySessionValue(env, v, Date.now() + 9 * 3600 * 1000), false);
    assert.equal(await verifySessionValue({ SPONSORS_ADMIN_TOKEN: "rotated" }, v), false);
    assert.equal(await verifySessionValue(env, "1.2"), false);
  });

  test("logout clears the cookie, and needs Origin + X-Requested-With", async () => {
    const res = await logout({ request: post("/api/sponsors/admin/logout", {}, { "x-requested-with": "stackpile-admin" }) });
    assert.match(res.headers.get("set-cookie"), /Max-Age=0/);
    assert.match(res.headers.get("set-cookie"), /HttpOnly; Secure; SameSite=Strict/);
    assert.equal((await logout({ request: post("/api/sponsors/admin/logout") })).status, 403);
    const bare = new Request(O + "/api/sponsors/admin/logout", { method: "POST" });
    assert.equal((await logout({ request: bare })).status, 403);
  });

  test("failed Bearer guesses are throttled like failed logins", async () => {
    const rows = [];
    const db = {
      prepare(sql) {
        return {
          bind(...args) { this.args = args; return this; },
          async run() {
            if (sql.startsWith("INSERT")) rows.push({ ip: this.args[0], at: this.args[1] });
            if (sql.startsWith("DELETE") && sql.includes("ip_hash =")) {
              for (let i = rows.length - 1; i >= 0; i--) if (rows[i].ip === this.args[0]) rows.splice(i, 1);
            }
            return {};
          },
          async first() {
            const since = this.args[this.args.length - 1];
            const n = sql.includes("ip_hash =")
              ? rows.filter((r) => r.ip === this.args[0] && r.at >= since).length
              : rows.filter((r) => r.at >= since).length;
            return { n };
          },
        };
      },
    };
    const envDb = { ...env, SPONSORS_DB: db };
    const guess = () => list({ request: new Request(O + "/api/sponsors/admin/bookings",
      { headers: { authorization: "Bearer wrong", "cf-connecting-ip": "203.0.113.9" } }), env: envDb });
    for (let i = 0; i < 5; i++) assert.equal((await guess()).status, 401);
    assert.equal((await guess()).status, 429);
    // Even the right token waits out the window from that IP.
    const right = await list({ request: new Request(O + "/api/sponsors/admin/bookings",
      { headers: { authorization: "Bearer " + env.SPONSORS_ADMIN_TOKEN, "cf-connecting-ip": "203.0.113.9" } }), env: envDb });
    assert.equal(right.status, 429);
  });

  test("admin path stays out of sitemap/llms/ai/public sponsors script", async () => {
    const { readFileSync } = await import("node:fs");
    const root = new URL("../../", import.meta.url);
    for (const f of ["sitemap.xml", "sitemap-pages.xml", "sitemap-tools.xml", "sitemap-blog.xml",
                     "llms.txt", "llms-full.txt", "ai.txt", "tools.md", "feed.xml",
                     "assets/js/sponsors.js"]) {
      const text = readFileSync(new URL(f, root), "utf8");
      assert.ok(!text.includes("/admin/sponsors"), f);
    }
  });
});
