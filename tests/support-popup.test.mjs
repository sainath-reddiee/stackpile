/* Owner 12 Dec: support popup shows ONE button "Support Stackpile"
   (links to Support page /page/coffee); no "Buy me a coffee" button in
   any popup/nudge. BMC stays on the Support page itself.
   Run: node tests/support-popup.test.mjs */
import fs from "node:fs"; import path from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
let pass = 0, fail = 0;
const ok = (n, c) => { console.log((c ? "PASS " : "FAIL ") + n); c ? pass++ : fail++; };
const support = read("assets/js/support.js");
const rail = read("assets/js/rail.js");
// scroll nudge popup
ok("scroll popup has Support Stackpile -> /page/coffee",
  /sp-pop-actions"><a class="coffee" href="\/page\/coffee" data-nav-page="coffee">Support Stackpile<\/a>/.test(support));
ok("scroll popup has no Buy me a coffee button/link",
  !/coffeeLink/.test(support) && !/>Buy me a coffee<\/a>'/.test(support.split("Scroll nudge")[1] || ""));
// rail weekly reminder popup: same single-button rule
ok("rail popup has Support Stackpile -> /page/coffee",
  /cp-row"><a class="act cp-yes" href="\/page\/coffee" data-nav-page="coffee">Support Stackpile<\/a>/.test(rail));
ok("rail popup has no Buy me a coffee button/link",
  !/coffeeLink/.test(rail) && !/buymeacoffee/.test(rail));
// BMC still offered on Support page itself (fillSupportLinks)
ok("support page still lists Buy me a coffee",
  /items\.push\(\["Buy me a coffee",b,"act"\]\)/.test(support) &&
  /coffee:"https:\/\/www\.buymeacoffee\.com\/sainath_reddy"/.test(support));
ok("support page still lists PayPal", /items\.push\(\["Support with PayPal",p,"act"\]\)/.test(support));
// dismiss controls retained
ok("popup dismiss controls retained",
  /sp-pop-later">Not now/.test(support) && /cp-no">Not now/.test(rail));
console.log(`\n${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
