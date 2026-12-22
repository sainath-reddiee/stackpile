import { test } from "node:test";
import assert from "node:assert";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const DeAi = require("../assets/js/de-ai-context.js");

const tool = { id: "scd2-merge", cat: "Data Engineering", name: "SCD2 Merge Generator", desc: "Generate SCD Type 2 MERGE SQL." };

test("DE-only gating", () => {
  assert.equal(DeAi.isDeTool(tool), true);
  assert.equal(DeAi.isDeTool({ id: "pdf-merge", cat: "PDF" }), false);
  assert.equal(DeAi.isDeTool({ id: "x", cat: "data engineering" }), false);
  assert.equal(DeAi.isDeTool(null), false);
  assert.equal(DeAi.isDeTool({ cat: "Data Engineering" }), false);
  // No document in Node: maybeMount is a safe no-op, never throws.
  assert.equal(DeAi.maybeMount(tool), false);
  assert.equal(DeAi.maybeMount({ id: "pdf-merge", cat: "PDF" }), false);
});

test("prompt assembly: exact inputs/output/context/action", () => {
  const p = DeAi.buildPrompt({
    tool,
    inputs: [
      { label: "Main input", value: "dim_customer\ncustomer_id, city" },
      { label: "Dialect", value: "snowflake" },
      { label: "Delete handling", value: "" }
    ],
    output: "MERGE INTO dim_customer AS tgt ...",
    businessContext: "Snowflake + dbt, IST timezone, late data 3 days",
    action: "review"
  });
  assert.equal(p.action, "review");
  assert.match(p.system, /deterministic output/);
  assert.match(p.system, /labelled AI-generated/);
  assert.ok(p.user.startsWith("Task: Review the inputs and deterministic output"));
  assert.ok(p.user.includes("Tool: SCD2 Merge Generator"));
  assert.ok(p.user.includes("Tool description: Generate SCD Type 2 MERGE SQL."));
  assert.ok(p.user.includes("Business context (provided by the user):\nSnowflake + dbt, IST timezone, late data 3 days"));
  assert.ok(p.user.includes("- Main input:\ndim_customer\ncustomer_id, city"));
  assert.ok(p.user.includes("- Dialect:\nsnowflake"));
  assert.ok(p.user.includes("- Delete handling:\n(empty)"));
  assert.ok(p.user.includes("Deterministic tool output:\nMERGE INTO dim_customer AS tgt ..."));
});

test("prompt assembly: no output / no context stated, unknown action falls back to explain", () => {
  const p = DeAi.buildPrompt({ tool, inputs: [], output: "", businessContext: "  ", action: "bogus" });
  assert.equal(p.action, "explain");
  assert.ok(p.user.includes("(none provided)"));
  assert.ok(p.user.includes("(no input fields)"));
  assert.ok(p.user.includes("(not run yet — no output)"));
  for (const a of DeAi.ACTIONS) {
    const q = DeAi.buildPrompt({ tool, inputs: [], output: "x", businessContext: "", action: a.id });
    assert.equal(q.action, a.id);
    assert.ok(q.user.includes(a.instruction), a.id);
  }
});

test("prompt assembly: oversized sections truncated with explicit note", () => {
  const big = "x".repeat(70000);
  const p = DeAi.buildPrompt({ tool, inputs: [{ label: "Main input", value: big }], output: big, businessContext: "", action: "explain" });
  assert.ok(p.user.includes("Main input truncated at 60000 characters"));
  assert.ok(p.user.includes("output truncated at 60000 characters"));
  assert.ok(p.user.length < 130000);
});

test("no-key path sends nothing (runChat never called)", async () => {
  let calls = 0;
  const r = await DeAi.sendContext({
    prompt: { system: "s", user: "u" },
    selection: { provider: "gemini", model: "gemini-2.5-flash" },
    hasKey: () => false,
    runChat: () => { calls++; return Promise.resolve({ ok: true }); }
  });
  assert.equal(calls, 0);
  assert.equal(r.ok, false);
  assert.equal(r.error.code, "no-key");
  assert.match(r.error.message, /nothing was sent/);
});

test("with key: sends exactly the previewed prompt via runChat; ollama is keyless", async () => {
  const seen = [];
  const runChat = (opts) => { seen.push(opts); return Promise.resolve({ ok: true, text: "ok" }); };
  const prompt = DeAi.buildPrompt({ tool, inputs: [{ label: "Main input", value: "abc" }], output: "out", businessContext: "ctx", action: "adapt" });
  const r = await DeAi.sendContext({
    prompt, selection: { provider: "anthropic", model: "claude-sonnet-4-5" },
    hasKey: (p) => p === "anthropic", runChat
  });
  assert.equal(r.ok, true);
  assert.equal(seen.length, 1);
  assert.equal(seen[0].system, prompt.system);
  assert.deepEqual(seen[0].messages, [{ role: "user", parts: [{ type: "text", text: prompt.user }] }]);
  assert.deepEqual(seen[0].selection, { provider: "anthropic", model: "claude-sonnet-4-5" });

  const r2 = await DeAi.sendContext({
    prompt, selection: { provider: "ollama", model: "llama3" },
    hasKey: () => false, runChat
  });
  assert.equal(r2.ok, true);
  assert.equal(seen.length, 2);
});

test("collectExtras: labels, checkbox, password/file/hidden skipped", () => {
  const fields = [
    { tag: "INPUT", type: "text", id: "dialect", value: "snowflake" },
    { tag: "INPUT", type: "checkbox", id: "dedupe", checked: true },
    { tag: "INPUT", type: "password", id: "secret", value: "hunter2" },
    { tag: "INPUT", type: "file", id: "upload", value: "C:\\fakepath\\x.csv" },
    { tag: "INPUT", type: "hidden", id: "csrf", value: "tok" },
    { tag: "SELECT", type: "", id: "strategy", value: "merge" }
  ].map((f) => ({
    ...f,
    getAttribute(name) {
      if (name === "type") return f.type || null;
      if (name === "id") return f.id;
      return null;
    }
  }));
  const container = { querySelectorAll: () => fields };
  const doc = {
    querySelector(sel) {
      if (sel === 'label[for="dialect"]') return { textContent: "Dialect" };
      if (sel === 'label[for="dedupe"]') return { textContent: "Deduplicate" };
      return null;
    }
  };
  const out = DeAi.collectExtras(container, doc);
  assert.deepEqual(out, [
    { label: "Dialect", value: "snowflake" },
    { label: "Deduplicate", value: "yes" },
    { label: "strategy", value: "merge" }
  ]);
  assert.ok(!JSON.stringify(out).includes("hunter2"));
});
