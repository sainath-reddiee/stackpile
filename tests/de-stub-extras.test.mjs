import { test } from "node:test";
import assert from "node:assert";
import fs from "node:fs";

// Every DE tool file that defines extras: controls must list "extras" in its
// boot-registry stub keys, or the controls silently never render.
test("DE tool extras are registered in boot stubs", () => {
  const reg = fs.readFileSync(new URL("../assets/js/boot-registry.js", import.meta.url), "utf8");
  const stubs = {};
  for (const m of reg.matchAll(/__lt\("data-engineering\/([\w-]+)",\{.*?\},\[([^\]]*)\]\)/g))
    stubs[m[1]] = m[2];
  const dir = new URL("../assets/tools/data-engineering/", import.meta.url);
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".js"))) {
    const id = f.slice(0, -3);
    const src = fs.readFileSync(new URL(f, dir), "utf8");
    if (/extras\s*:/.test(src) && stubs[id] !== undefined)
      assert.ok(stubs[id].includes('"extras"'), id + " defines extras but stub keys are " + stubs[id]);
  }
});
