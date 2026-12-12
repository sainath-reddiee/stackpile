import { readFileSync } from "node:fs";
import assert from "node:assert";
const shell = readFileSync(new URL("../assets/js/shell-extras.js", import.meta.url), "utf8");
const app = readFileSync(new URL("../assets/js/app-part-13.js", import.meta.url), "utf8");
assert.ok(shell.includes('href="/page/install"') && shell.includes("Install Stackpile"), "drawer Install entry");
assert.ok(app.includes('install:{title:"Install Stackpile"'), "install page");
for (const s of ["Android (Chrome)", "iPhone", "Add to Home Screen", "Desktop (Chrome / Edge)", "What works offline", "FAQ", "installGuideBtn"])
  assert.ok(app.includes(s), "guide contains " + s);
assert.ok(app.includes("Step by step, by device"), "blog article steps");
assert.ok(app.includes('/page/install'), "blog links guide");
console.log("install-guide: all assertions passed");
