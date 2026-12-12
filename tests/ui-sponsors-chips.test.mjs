/* Owner report 12 Dec: Advertise click scrolled slowly through the page
   (smooth scroll from footer), sponsor blocks looked overlapped
   (fieldset legend struck through by border, fixed 230px grid tracks),
   home "Filter the pile by tag" chips shrunk in an 86px scroll box.
   Run: node tests/ui-sponsors-chips.test.mjs */
import fs from "node:fs"; import path from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
let pass = 0, fail = 0;
const ok = (n, c) => { console.log((c ? "PASS " : "FAIL ") + n); c ? pass++ : fail++; };
const app = read("assets/js/app-part-13.js");
ok("page open scrolls instantly to top", /function openPage\(key\)\{[^}]*behavior:"instant"/.test(app));
ok("no smooth scroll-to-top on view opens", !/scrollTo\(\{top:0,behavior:"smooth"\}\)/.test(app));
const recent = read("assets/css/recent-files.css");
ok("home tag chips not height-capped", /#homeTagChips\{max-height:none;overflow:visible/.test(recent));
ok("no 86px chip scroll box", !/#homeTagChips\{max-height:86px/.test(recent));
const shell = read("assets/css/shell.css");
ok("chips readable size, no shrink", /\.fchip\{[^}]*font-size:\.92rem/.test(shell) && /\.fchip\{[^}]*flex:0 0 auto/.test(shell));
ok("phone chips >=44px, .9rem", /max-width:480px\)\{\.fchip\{font-size:\.9rem[^}]*min-height:44px/.test(shell));
ok("sponsor legend has background (no border strike-through)", /\.sp-fieldset legend\{[^}]*background:var\(--panel\)/.test(shell));
ok("slot grids cannot overflow narrow screens", (shell.match(/minmax\(min\(230px,100%\),1fr\)/g) || []).length >= 2);
console.log(`\n${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
