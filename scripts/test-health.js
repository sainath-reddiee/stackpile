/* Batch H (Health) test runner.
   Loads each health tool file in a vm sandbox with stubbed $ / document /
   localStorage / window, sets input values, calls run() and asserts the
   output against expectations computed INDEPENDENTLY (by hand / python,
   never by copying the tool's own formula). Exit 0 only if all pass.
   Usage: node scripts/test-health.js */
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..");
const HEALTH = path.join(ROOT, "assets", "tools", "health");

let pass = 0, fail = 0, live = 0, sourceOnly = 0;
const failed = [];
function ok(name, cond, detail) {
  if (cond) { pass++; console.log("  PASS " + name); }
  else { fail++; failed.push(name + (detail ? " -- " + detail : "")); console.log("  FAIL " + name + (detail ? " -- " + detail : "")); }
}
function throws(name, fn) {
  try { fn(); ok(name, false, "did not throw"); }
  catch (e) { ok(name, !!(e && e.message && e.message.length > 5), "threw: " + (e && e.message)); }
  /* Note: no `instanceof Error` check - errors thrown inside the vm sandbox
     belong to that realm, so instanceof against this realm's Error is false. */
}

/* One sandbox per tool file, so window.* helpers do not leak across tools. */
function loadTool(id) {
  const els = {};
  const store = new Map();
  const sandbox = {
    console, setInterval, clearInterval, Date, JSON, Math, Number, parseFloat, parseInt, isNaN,
    window: null, document: null, localStorage: null, $: null,
  };
  sandbox.window = sandbox;
  sandbox.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
  sandbox.document = { getElementById: (id2) => sandbox.$(id2) };
  sandbox.$ = (id2) => {
    if (!els[id2]) els[id2] = { value: "", textContent: "", innerHTML: "" };
    return els[id2];
  };
  let registered = null;
  sandbox.__lazyFill = (rid, full) => { registered = full; };
  sandbox.WIDGET = { timers: [], stops: [], data: {} };
  sandbox.wBeep = () => {};
  vm.createContext(sandbox);
  const src = fs.readFileSync(path.join(HEALTH, id + ".js"), "utf8");
  vm.runInContext(src, sandbox, { filename: id + ".js" });
  return { sandbox, els, store, tool: registered, src };
}
function setInputs(els, vals) {
  for (const [k, v] of Object.entries(vals)) {
    if (!els[k]) els[k] = { value: "", textContent: "", innerHTML: "" };
    els[k].value = v;
  }
}
function runOut(t) { return t.tool.run(); }

console.log("== Batch H health tools ==");

/* 1. protein-intake: 70kg x 1.4 = 98 g/day; range 56-140; per meal 32.7 -> 33 */
{
  const t = loadTool("protein-intake");
  ok("protein-intake registers", t.tool && t.tool.id === "protein-intake" && t.tool.cat === "Health");
  setInputs(t.els, { piW: "70", piAct: "1.4" });
  const out = runOut(t);
  ok("protein 70kg moderate = 98 g/day", out.includes("98 g/day"), out.split("\n")[1]);
  ok("protein range 56 - 140", out.includes("56 - 140"), out);
  ok("protein per meal 33 g", out.includes("33 g"), out);
  setInputs(t.els, { piW: "", piAct: "1.4" });
  throws("protein empty weight throws", () => runOut(t));
  live++;
}

/* 2. bp-checker: 120/80 -> Stage 1 (diastolic decides), MAP 93.3, PP 40 */
{
  const t = loadTool("bp-checker");
  setInputs(t.els, { bpS: "120", bpD: "80" });
  const out = runOut(t);
  ok("bp 120/80 = Stage 1", out.includes("Stage 1 hypertension"), out.split("\n")[1]);
  ok("bp MAP 93.3", out.includes("93.3"), out);
  ok("bp pulse pressure 40", out.includes("= 40 mmHg"), out);
  ok("bp Stage 1 advises clinician", out.includes("ask a clinician"), out);
  setInputs(t.els, { bpS: "118", bpD: "76" });
  ok("bp 118/76 = Normal", runOut(t).includes("Normal"), runOut(t).split("\n")[1]);
  setInputs(t.els, { bpS: "145", bpD: "92" });
  ok("bp 145/92 = Stage 2", runOut(t).includes("Stage 2 hypertension"), runOut(t).split("\n")[1]);
  setInputs(t.els, { bpS: "", bpD: "80" });
  throws("bp empty systolic throws", () => runOut(t));
  setInputs(t.els, { bpS: "80", bpD: "120" });
  throws("bp diastolic above systolic throws", () => runOut(t));
  live++;
}

/* 3. steps-km: 10000 steps, 172cm -> stride 71.0cm, 7.10 km, ~85 min */
{
  const t = loadTool("steps-km");
  setInputs(t.els, { skSteps: "10000", skH: "172" });
  const out = runOut(t);
  ok("steps stride 71.0 cm", out.includes("71.0 cm"), out);
  ok("steps 7.10 km", out.includes("7.10 km"), out);
  ok("steps 1 h 25 min", out.includes("1 h 25 min"), out);
  setInputs(t.els, { skSteps: "0", skH: "172" });
  throws("steps zero steps throws", () => runOut(t));
  live++;
}

/* 4. water-intake: 70kg x 35 = 2450 + 500 exercise = 2950 ml = 2.95 L */
{
  const t = loadTool("water-intake");
  setInputs(t.els, { wiW: "70", wiAct: "500", wiHot: "0" });
  const out = runOut(t);
  ok("water 2.95 litres", out.includes("2.95 litres"), out);
  ok("water 2950 ml working", out.includes("2,950 ml"), out);
  ok("water range 2.10 - 2.80", out.includes("2.10 - 2.80"), out);
  setInputs(t.els, { wiW: "", wiAct: "0", wiHot: "0" });
  throws("water empty weight throws", () => runOut(t));
  live++;
}

/* 5. body-fat (Navy, inches): male 85/38/172cm = 17.5% Fitness;
      female 70/95/32/165cm = 25.1% Average */
{
  const t = loadTool("body-fat");
  setInputs(t.els, { bfSex: "m", bfW: "85", bfN: "38", bfHip: "95", bfH: "172" });
  const out = runOut(t);
  ok("body-fat male 17.5%", out.includes("17.5%"), out);
  ok("body-fat male Fitness", out.includes("Fitness"), out);
  setInputs(t.els, { bfSex: "f", bfW: "70", bfN: "32", bfHip: "95", bfH: "165" });
  const outF = runOut(t);
  ok("body-fat female 25.1%", outF.includes("25.1%"), outF);
  ok("body-fat female Average", outF.includes("Average"), outF);
  setInputs(t.els, { bfSex: "m", bfW: "38", bfN: "40", bfHip: "95", bfH: "172" });
  throws("body-fat waist<=neck throws", () => runOut(t));
  live++;
}

/* 6. ideal-weight: male 172cm -> Devine 67.7 kg; BMI range 54.7 - 73.7 kg */
{
  const t = loadTool("ideal-weight");
  setInputs(t.els, { iwSex: "m", iwH: "172" });
  const out = runOut(t);
  ok("ideal Devine 67.7 kg", out.includes("67.7 kg"), out);
  ok("ideal BMI range 54.7 - 73.7", out.includes("54.7 - 73.7 kg"), out);
  setInputs(t.els, { iwSex: "m", iwH: "" });
  throws("ideal empty height throws", () => runOut(t));
  live++;
}

/* 7. period-tracker: LMP 2026-11-01, 28d cycle, 5d period ->
      next 2026-11-29, ovulation 2026-11-15, fertile 2026-11-10 to 2026-11-15 */
{
  const t = loadTool("period-tracker");
  setInputs(t.els, { ptLMP: "2026-11-01", ptCycle: "28", ptLen: "5" });
  const out = runOut(t);
  ok("period next 2026-11-29", out.includes("2026-11-29"), out);
  ok("period ovulation 2026-11-15", out.includes("2026-11-15"), out);
  ok("period fertile from 2026-11-10", out.includes("2026-11-10"), out);
  ok("period states device-only storage", t.tool.desc.includes("stored on this device"), t.tool.desc);
  // save -> clear input -> run() falls back to the saved entry
  t.sandbox.window.ptSave();
  ok("period save writes localStorage", t.store.get("stackpile-period") !== undefined);
  setInputs(t.els, { ptLMP: "", ptCycle: "28", ptLen: "5" });
  ok("period run falls back to saved entry", runOut(t).includes("2026-11-29"), runOut(t));
  t.sandbox.window.ptClear();
  setInputs(t.els, { ptLMP: "", ptCycle: "28", ptLen: "5" });
  throws("period no date and nothing saved throws", () => runOut(t));
  setInputs(t.els, { ptLMP: "2026-11-01", ptCycle: "10", ptLen: "5" });
  throws("period cycle 10 days throws", () => runOut(t));
  live++;
}

/* 8. heart-rate-zones: age 30 -> max 190; Z2 114 - 133; Z5 171 - 190 */
{
  const t = loadTool("heart-rate-zones");
  setInputs(t.els, { hzAge: "30" });
  const out = runOut(t);
  ok("hr max 190 bpm", out.includes("190 bpm"), out);
  ok("hr Zone 2 114 - 133", out.includes("114 - 133 bpm"), out);
  ok("hr Zone 5 171 - 190", out.includes("171 - 190 bpm"), out);
  setInputs(t.els, { hzAge: "" });
  throws("hr empty age throws", () => runOut(t));
  live++;
}

/* 9. calories-burned: running 9.8 MET x 70 kg x 0.5 h = 343 kcal */
{
  const t = loadTool("calories-burned");
  setInputs(t.els, { cbAct: "9.8", cbW: "70", cbMin: "30" });
  const out = runOut(t);
  ok("calories 343 kcal", out.includes("343 kcal"), out);
  ok("calories 686 kcal/hour", out.includes("686 kcal per hour"), out);
  setInputs(t.els, { cbAct: "3.5", cbW: "70", cbMin: "30" });
  ok("calories walking 123 kcal", runOut(t).includes("123 kcal"), runOut(t));
  setInputs(t.els, { cbAct: "9.8", cbW: "", cbMin: "30" });
  throws("calories empty weight throws", () => runOut(t));
  live++;
}

/* 10. breathing-exercise: timer is self-contained (window fns + inline
      onclick). In Node we can start it against the stub DOM and check the
      display updates; the 1s ticking itself is source-verified only. */
{
  const t = loadTool("breathing-exercise");
  ok("breathing registers with widget flag", t.tool && t.tool.widget === "breathing");
  ok("breathing window fns exist",
    typeof t.sandbox.window.breathToggle === "function" &&
    typeof t.sandbox.window.breathReset === "function");
  ok("breathing extras has Start/Reset buttons",
    t.tool.extras.includes("window.breathToggle()") && t.tool.extras.includes("window.breathReset()"));
  ok("breathing run() explains the patterns", runOut(t).includes("Box breathing"));
  setInputs(t.els, { brPat: "box" });
  t.sandbox.window.breathToggle();
  ok("breathing start shows Breathe in", (t.els.brDisp.innerHTML || "").includes("Breathe in"), t.els.brDisp.innerHTML);
  t.sandbox.window.breathReset();
  ok("breathing reset stops and shows Ready", (t.els.brDisp.innerHTML || "").includes("Ready"));
  sourceOnly++; // live ticking (setInterval phases) not exercised in Node
}

/* 11. eye-break-timer: start/reset exercised against the stub DOM; phase
      transitions now exercised with a fake clock (regression test for the
      ms-vs-seconds bug found live 11 Dec 2026). */
{
  const t = loadTool("eye-break-timer");
  ok("eye-break registers with widget flag", t.tool && t.tool.widget === "eyebreak");
  ok("eye-break window fns exist",
    typeof t.sandbox.window.eyeToggle === "function" &&
    typeof t.sandbox.window.eyeReset === "function");
  ok("eye-break extras has Start/Reset buttons",
    t.tool.extras.includes("window.eyeToggle()") && t.tool.extras.includes("window.eyeReset()"));
  ok("eye-break run() explains 20-20-20", runOut(t).includes("20 minutes"));
  t.sandbox.window.eyeToggle();
  ok("eye-break start shows 20:00", (t.els.eyeDisp.innerHTML || "").includes("20:00"), t.els.eyeDisp.innerHTML);
  t.sandbox.window.eyeReset();
  ok("eye-break reset restores 20:00", (t.els.eyeDisp.innerHTML || "").includes("20:00"));
  /* Regression test for the ms-vs-seconds bug (11 Dec 2026): the timer used
     Date.now() differences (ms) against a seconds counter, so a full 20-min
     work period elapsed in ~1.2s. Fake the clock and drive the interval
     callback by hand: 60s in it must still be work at 19:00; at 20 min it
     must flip to a 20s break with 1 cycle; 20s later it must be work again. */
  let fakeNow = 1000000, capturedTick = null;
  t.sandbox.Date = { now: () => fakeNow };
  t.sandbox.setInterval = (fn) => { capturedTick = fn; return 1; };
  t.sandbox.window.eyeToggle();
  fakeNow += 60000; capturedTick();
  ok("eye-break after 60s still work at 19:00", (t.els.eyeDisp.innerHTML || "").includes("19:00"), t.els.eyeDisp.innerHTML);
  fakeNow += 1140000; capturedTick();
  ok("eye-break after 20min flips to break, 1 cycle", t.sandbox.window.eyeState.phase === "break" && t.sandbox.window.eyeState.cycles === 1, (t.els.eyeDisp.innerHTML || ""));
  fakeNow += 20000; capturedTick();
  ok("eye-break after break returns to work", t.sandbox.window.eyeState.phase === "work" && t.sandbox.window.eyeState.cycles === 1, (t.els.eyeDisp.innerHTML || ""));
  t.sandbox.window.eyeReset();
  live++;
}

/* Cross-tool checks: extras HTML div balance + input id uniqueness. */
{
  const ids = new Set();
  let dup = null, unbalanced = null;
  for (const f of fs.readdirSync(HEALTH).filter((x) => x.endsWith(".js"))) {
    const t = loadTool(f.replace(".js", ""));
    if (!t.tool || !t.tool.extras) continue;
    const opens = (t.tool.extras.match(/<div/g) || []).length;
    const closes = (t.tool.extras.match(/<\/div>/g) || []).length;
    if (opens !== closes) unbalanced = f + " (" + opens + " vs " + closes + ")";
    for (const m of t.tool.extras.matchAll(/id="([^"]+)"/g)) {
      if (ids.has(m[1])) dup = m[1];
      ids.add(m[1]);
    }
  }
  ok("extras div tags balance", unbalanced === null, unbalanced || "");
  ok("input ids unique across batch", dup === null, dup || "");
}

console.log("\n" + pass + " passed, " + fail + " failed");
console.log("registry count: 11 | verified live in harness: " + live + " | source-verified only: " + sourceOnly);
if (failed.length) { console.log("failures:\n - " + failed.join("\n - ")); process.exit(1); }
