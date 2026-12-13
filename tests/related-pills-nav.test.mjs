/* Related/suggested tool pills must navigate even after tool-docs.js copies
   #howTo innerHTML into the docs panel (direct listeners are lost in the
   copy). Navigation for direct-bound link types is delegated in
   shell-extras.js capture phase. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const shell = fs.readFileSync(new URL("../assets/js/shell-extras.js", import.meta.url), "utf8");
const toolDocs = fs.readFileSync(new URL("../assets/js/tool-docs.js", import.meta.url), "utf8");

test("root cause documented: tool-docs copies howTo innerHTML", () => {
  assert.ok(toolDocs.includes("var basics=howto?howto.innerHTML:\"\";"));
});

function harness() {
  const calls = [];
  let handler = null;
  const ctx = {
    console,
    document: { addEventListener: (type, fn, capture) => { if (type === "click" && capture) handler = fn; } },
    gotoTool: (id) => calls.push(["gotoTool", id]),
    openCategory: (c) => calls.push(["openCategory", c]),
    closeCmdPalette: () => calls.push(["closeCmdPalette"]),
    syncNav: () => calls.push(["syncNav"]),
  };
  ctx.window = ctx; ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(shell.slice(shell.indexOf("/* Navigation anchor guard")), ctx);
  assert.ok(handler, "capture click handler registered");
  return { calls, handler };
}

function fakeEl(attrs) {
  return {
    hasAttribute: (k) => k in attrs,
    getAttribute: (k) => attrs[k] ?? null,
  };
}
function click(handler, el, { cmd = false, mods = {} } = {}) {
  const ev = {
    target: { closest: (sel) => (sel.includes("data-cmd") ? (cmd ? el : null) : (cmd ? null : el)) },
    button: 0, preventDefault() { this.prevented = true; }, stopPropagation() { this.stopped = true; },
    ...mods,
  };
  handler(ev);
  return ev;
}

test("copied related pill (data-reltool, no direct listener) navigates once", () => {
  const { calls, handler } = harness();
  const ev = click(handler, fakeEl({ "data-reltool": "snowflake-cost" }));
  assert.deepEqual(calls, [["gotoTool", "snowflake-cost"]]);
  assert.ok(ev.prevented && ev.stopped, "href fallback killed, direct handler cannot double-fire");
});

test("all direct-bound tool/category link types navigate delegated", () => {
  for (const attr of ["data-mu-goto", "data-goto", "data-tool"]) {
    const { calls, handler } = harness();
    click(handler, fakeEl({ [attr]: "csv-dedupe" }));
    assert.deepEqual(calls, [["gotoTool", "csv-dedupe"]], attr);
  }
  for (const attr of ["data-cat-open", "data-cat-all"]) {
    const { calls, handler } = harness();
    click(handler, fakeEl({ [attr]: "Data Engineering" }));
    assert.deepEqual(calls, [["openCategory", "Data Engineering"]], attr);
  }
});

test("command palette buttons navigate delegated", () => {
  const a = harness();
  click(a.handler, fakeEl({ "data-cmd-tool": "soda-gen" }), { cmd: true });
  assert.deepEqual(a.calls, [["closeCmdPalette"], ["gotoTool", "soda-gen"]]);
  const b = harness();
  click(b.handler, fakeEl({ "data-cmd-cat": "Utilities" }), { cmd: true });
  assert.deepEqual(b.calls, [["closeCmdPalette"], ["openCategory", "Utilities"], ["syncNav"]]);
});

test("modified click keeps browser new-tab behaviour", () => {
  const { calls, handler } = harness();
  const ev = click(handler, fakeEl({ "data-reltool": "snowflake-cost" }), { mods: { ctrlKey: true } });
  assert.deepEqual(calls, []);
  assert.ok(ev.stopped && !ev.prevented);
});

test("delegated-elsewhere links (data-article) are not double-handled", () => {
  const { calls, handler } = harness();
  const ev = click(handler, fakeEl({ "data-article": "csv-json" }));
  assert.deepEqual(calls, []);
  assert.ok(ev.prevented && !ev.stopped, "part-13 delegated handler still receives it");
});
