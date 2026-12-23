import { test } from "node:test";
import assert from "node:assert";
import fs from "node:fs";
import vm from "node:vm";

// Every shipped JS file must parse. A single syntax error in app-part-10
// (unquoted erdstudio-acc key, 22 Dec 2026) broke tool hydration sitewide
// while unit tests stayed green.
test("all shipped JS parses", () => {
  const dirs = ["../assets/js/", "../assets/tools/data-engineering/", "../assets/tools/medical-coding/"];
  for (const d of dirs) {
    const dir = new URL(d, import.meta.url);
    for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".js") && !x.endsWith(".min.js"))) {
      const src = fs.readFileSync(new URL(f, dir), "utf8");
      assert.doesNotThrow(() => new vm.Script(src), d + f + " must parse");
    }
  }
});
