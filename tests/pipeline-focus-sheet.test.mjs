/* Pipeline runner A Focus Sheet (15 Dec 2026, owner picked design A).
   Full-screen sheet, background scroll-lock, one scroll area, sticky
   header/footer with Run always visible. Regression for the overlay bug
   where the pipelines page scrolled behind the runner panel.
   Run: node --test tests/pipeline-focus-sheet.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const src = fs.readFileSync(new URL("../assets/js/preset-pipelines.js", import.meta.url), "utf8");

test("panel is a full-screen sheet, not a bottom overlay", () => {
  assert.match(src, /\.spp-panel\{position:fixed;inset:0;z-index:10050;display:flex;flex-direction:column;/);
  assert.doesNotMatch(src, /\.spp-panel\{position:fixed;left:12px;right:12px;bottom:12px/);
  assert.match(src, /aria-modal", "true"/);
});

test("background scroll is locked and restored", () => {
  assert.match(src, /html\.spp-lock,html\.spp-lock body\{overflow:hidden!important/);
  assert.match(src, /document\.body\.style\.position = "fixed"/);
  assert.match(src, /window\.scrollTo\(0, lockY\)/);
  assert.match(src, /if \(panel\) unlockScroll\(\)/);
});

test("one scroll area, sticky header and footer, safe areas", () => {
  assert.match(src, /\.spp-sheet-body\{flex:1 1 auto;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;/);
  assert.match(src, /\.spp-sheet-head\{flex:0 0 auto;/);
  assert.match(src, /\.spp-sheet-foot\{flex:0 0 auto;/);
  assert.match(src, /env\(safe-area-inset-bottom\)/);
  assert.match(src, /env\(safe-area-inset-top\)/);
});

test("header has back + title + close, progress segments per step", () => {
  assert.match(src, /class="spp-back" aria-label="Back">←</);
  assert.match(src, /class="spp-x" aria-label="Close">✕</);
  assert.match(src, /class="spp-progress" aria-hidden="true"/);
  assert.match(src, /STEP " \+ \(i \+ 1\) \+ " OF "/);
});

test("primary actions live in the sticky footer", () => {
  assert.match(src, /data-spp-foot-actions/);
  assert.match(src, /footActions\.appendChild\(run\)/);
  assert.match(src, /footActions\.appendChild\(choose\)/);
  assert.match(src, /footActions\.appendChild\(cancelBtn\)/);
  assert.match(src, /footActions\.appendChild\(again\)/);
  assert.match(src, /footActions\.appendChild\(retry\)/);
  /* camera Run moved to footer via a kept reference (renderPages uses it) */
  assert.match(src, /var camRunBtn = camWrap\.querySelector\("\[data-cam-run\]"\); footActions\.appendChild\(camRunBtn\)/);
  assert.match(src, /camRunBtn\.disabled = !state\.scanPages\.length/);
  assert.match(src, /camRunBtn\.addEventListener\("click"/);
});

test("escape closes, focus returns to opener", () => {
  assert.match(src, /e\.key === "Escape"/);
  assert.match(src, /lastFocus = document\.activeElement/);
});

test("Upload photos opens picker, not camera (no capture attribute)", () => {
  const m = src.match(/<input type="file"[^>]*data-cam-upload[^>]*>/);
  assert.ok(m, "upload input exists");
  assert.doesNotMatch(m[0], /capture=/);
  assert.match(m[0], /accept="image\/\*"/);
  assert.match(m[0], /multiple/);
  /* camera stays separate via getUserMedia */
  assert.match(src, /data-cam-open/);
  assert.match(src, /getUserMedia/);
});
