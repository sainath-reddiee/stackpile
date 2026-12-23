import { readFileSync } from "node:fs";
import assert from "node:assert";
const shell = readFileSync(new URL("../assets/js/shell-extras.js", import.meta.url), "utf8");
const app = readFileSync(new URL("../assets/js/app-part-13.js", import.meta.url), "utf8");
const pwa = readFileSync(new URL("../assets/js/pwa.js", import.meta.url), "utf8");
/* Drawer Install entry is locale-wrapped like every drawer link,
   with the plain path as the no-locale fallback. */
assert.ok(shell.includes('spLocaleUrl("/page/install")') && shell.includes(':"/page/install")') &&
  shell.includes('data-nav-page="install"') && shell.includes("Install Stackpile"), "drawer Install entry");
assert.ok(app.includes('install:{title:"Install Stackpile"'), "install page");
for (const s of ["Android (Chrome)", "iPhone", "Add to Home Screen", "Desktop (Chrome / Edge)", "What works offline", "FAQ", "installGuideAction"])
  assert.ok(app.includes(s), "guide contains " + s);
/* No dead-end install button: platform detection fills the placeholder,
   iOS gets Share steps + why there is no prompt, prompt only when offered. */
assert.ok(!app.includes("No install prompt here") && !pwa.includes("No install prompt here"), "no dead-end message");
for (const s of ["enhanceInstallGuide", "ios-safari", "ios-other", "android", "Apple does not allow websites to show an install prompt", "Add to Home Screen", "Already installed"])
  assert.ok(pwa.includes(s), "pwa contains " + s);
assert.ok(app.includes("Step by step, by device"), "blog article steps");
assert.ok(app.includes('/page/install'), "blog links guide");
console.log("install-guide: all assertions passed");
