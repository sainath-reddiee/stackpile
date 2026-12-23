import { test } from "node:test";
import assert from "node:assert";
import fs from "node:fs";
import vm from "node:vm";

const LANGS = ["fr", "de", "pt", "id", "vi", "ar"];
const routes = JSON.parse(
  fs.readFileSync("functions/route-meta.js", "utf8").replace(/^export default /, "").replace(/;\s*$/, "")
).routes;
const toolIds = Object.keys(routes).filter((p) => p.startsWith("/tool/")).map((p) => p.slice(6));

function loadPack(lang) {
  const sandbox = { window: {}, TOOL_I18N: {}, I18N: { [lang]: {} }, CAT_I18N: {} };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(`assets/i18n-${lang}.js`, "utf8"), sandbox);
  return sandbox;
}

for (const lang of LANGS) {
  test(`${lang} pack: full tools/phrases/chrome/categories`, () => {
    const s = loadPack(lang);
    const tools = s.TOOL_I18N[lang];
    assert.equal(Object.keys(tools).length, toolIds.length);
    for (const id of toolIds) {
      assert.ok(tools[id] && tools[id][0] && tools[id][1], `${lang} ${id} name+desc`);
    }
    /* 774 base phrases + 8,586 tool-internal UI phrases = 9,360 in every
       pack (restored 23 Dec 2026 after c179c20 whole-pack clobber deleted
       them; the old 774/1,234 exact counts predated the tool-UI tranches).
       Floor, not exact, so added phrases pass but any drop below the
       restored coverage fails. */
    assert.ok(Object.keys(s.__SP_PHRASES[lang]).length >= 9360,
      `${lang} phrases ${Object.keys(s.__SP_PHRASES[lang]).length} < 9360`);
    assert.ok(Object.keys(s.I18N[lang]).length >= 67);
    assert.equal(Object.keys(s.CAT_I18N[lang]).length, 27);
    // prices / email survive verbatim somewhere in phrases
    const all = Object.values(s.__SP_PHRASES[lang]).join(" ");
    assert.ok(all.includes("$49") && all.includes("hello@stackpile.dev"), `${lang} tokens`);
  });
}

test("picker labels instant dictionary languages honestly", () => {
  const src = fs.readFileSync("assets/js/page-translate.js", "utf8");
  assert.ok(src.includes("Instant dictionary"));
  for (const l of LANGS) assert.ok(src.includes(l + ":1"), l);
  assert.ok(!src.includes("sp-translate-pill"), "no status pill");
});

test("tool files list includes new languages; RTL css present", () => {
  const app = fs.readFileSync("assets/js/app-part-10.js", "utf8");
  for (const l of LANGS) assert.ok(app.includes(`"${l}"`), l);
  const css = fs.readFileSync("assets/css/shell.css", "utf8");
  assert.ok(css.includes('html[dir="rtl"]'));
});
