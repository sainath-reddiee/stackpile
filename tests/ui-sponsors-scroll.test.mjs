/* Owner phone screenshot 12 Dec 17:33: date input overflow, raw
   checkout_disabled error, dead preview Visit, overlaps, smooth-scroll
   fly-past on tabs. Run: node tests/ui-sponsors-scroll.test.mjs */
import fs from "node:fs"; import path from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
let pass=0, fail=0;
const ok=(n,c)=>{console.log((c?"PASS ":"FAIL ")+n);c?pass++:fail++;};
const sp=read("assets/js/sponsors.js"), shell=read("assets/css/shell.css");
ok("date input cannot overflow (appearance/max-width)", /input\[type="date"\]\.sp-input\{-webkit-appearance:none;appearance:none/.test(shell) && /\.sp-input\{[^}]*max-width:100%;min-width:0/.test(shell));
ok("fieldset/field shrink-safe", /\.sp-fieldset\{[^}]*max-width:100%;box-sizing:border-box/.test(shell) && /\.sp-field\{[^}]*min-width:0/.test(shell));
ok("no raw reason shown to user", !/": "\+d\.reason/.test(sp) && !/textContent=\(d\.error/.test(sp));
ok("checkout_disabled mapped to human copy", /d\.reason==="checkout_disabled"[\s\S]{0,400}online checkout is not switched on yet/i.test(sp));
ok("preview is compact tile, no Visit button", /sp-strip sp-tile sp-preview-strip/.test(sp) && !/Visit/.test(sp.replace("no Visit button","")));
ok("preview labelled live-updating", sp.includes("Live preview — updates as you type"));
ok("mobile bottom padding clears tab bar", /body\{padding-bottom:calc\(110px/.test(shell));
ok("global smooth scroll off", /html\{scroll-behavior:auto\}/.test(shell));
for (const f of ["assets/js/app-part-10.js","assets/js/app-part-13.js","assets/js/tool-docs.js"]) {
  const src=read(f);
  ok(f+" no smooth scroll-to-top/workbench nav", !/scrollTo\(\{top:0,behavior:"smooth"\}\)/.test(src) && !/workbench"\)[^;]*behavior:"smooth"/.test(src) && !/pileDeck"\)[^;]*behavior:"smooth"/.test(src) && !/stackPlayground"\)\.scrollIntoView\(\{behavior:"smooth"/.test(src));
}
console.log(`\n${pass}/${pass+fail} passed`); process.exit(fail?1:0);
