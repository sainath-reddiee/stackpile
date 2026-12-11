#!/usr/bin/env node
/*
 * engine.test.mjs — gate tests for assets/js/scan-engine.js (Batch 1 scanner).
 * Run:  node tests/scanner/engine.test.mjs
 * Env:  SCAN_ENGINE_PATH=/abs/path/to/scan-engine.js  (override, e.g. a candidate build)
 *
 * PASS criteria (do not weaken to make a build pass):
 *  - expect=detect : mean corner error <= 1.5% of image diagonal.
 *                    `easy` scenes must additionally NOT be flagged (false alarm).
 *                    Hard detect scenes may be flagged only if still accurate.
 *  - expect=flag   : flagged OR accurate (<=1.5%). Unflagged + error > 3% is a
 *                    confident-wrong quad = hard FAIL; unflagged + 1.5%<err<=3%
 *                    also fails (neither flagged nor accurate).
 * Exit: 0 all pass · 1 failures · 2 engine file missing (gate cannot run).
 */
import { createRequire } from "node:module";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const { makeScene, SCENE_SPECS } = require(path.join(here, "synth.js"));

let passed = 0, failed = 0;
const failures = [];
function check(name, cond, detail = "") {
  if (cond) { passed++; }
  else { failed++; failures.push(name + (detail ? ` — ${detail}` : "")); console.log(`  FAIL ${name}${detail ? " — " + detail : ""}`); }
  return cond;
}
const lum = (d, i) => 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
function meanLum(img) {
  let s = 0; const n = img.width * img.height;
  for (let i = 0; i < img.data.length; i += 4) s += lum(img.data, i);
  return s / n;
}
function fracLum(img, pred) {
  let c = 0; const n = img.width * img.height;
  for (let i = 0; i < img.data.length; i += 4) if (pred(lum(img.data, i))) c++;
  return c / n;
}
function cornerErrorPct(corners, truth, W, H) {
  const diag = Math.hypot(W, H);
  let s = 0;
  for (let i = 0; i < 4; i++) s += Math.hypot(corners[i].x - truth[i].x, corners[i].y - truth[i].y);
  return (s / 4 / diag) * 100;
}
function bestPermErrorPct(corners, truth, W, H) {
  const idx = [0, 1, 2, 3]; let best = Infinity;
  const perm = (a, l) => {
    if (l === 4) { best = Math.min(best, cornerErrorPct(a.map((i) => corners[i]), truth, W, H)); return; }
    for (let i = l; i < 4; i++) { [a[l], a[i]] = [a[i], a[l]]; perm(a, l + 1); [a[l], a[i]] = [a[i], a[l]]; }
  };
  perm(idx, 0); return best;
}

/* ---------- 0. Synth self-checks (harness must be sound before judging engine) ---------- */
console.log("== synth self-checks ==");
{
  const a = makeScene(SCENE_SPECS[0]), b = makeScene(SCENE_SPECS[0]);
  let identical = a.img.data.length === b.img.data.length;
  for (let i = 0; identical && i < a.img.data.length; i += 997) identical = a.img.data[i] === b.img.data[i];
  check("synth deterministic for same seed", identical);
  check("scene count >= 24", SCENE_SPECS.length >= 24, `${SCENE_SPECS.length} scenes`);
  for (const spec of SCENE_SPECS) {
    const s = makeScene(spec);
    const inFrame = s.truth.every((p) => p.x >= 4 && p.y >= 4 && p.x <= s.img.width - 4 && p.y <= s.img.height - 4);
    check(`synth ${s.name}: truth in frame`, inFrame, JSON.stringify(s.truth.map((p) => [Math.round(p.x), Math.round(p.y)])));
    // Central region is mostly paper (text bars cover a minority of it).
    let light = 0, n = 0;
    for (let y = s.img.height * 0.35; y < s.img.height * 0.65; y += 3)
      for (let x = s.img.width * 0.35; x < s.img.width * 0.65; x += 3) {
        if (lum(s.img.data, ((y | 0) * s.img.width + (x | 0)) * 4) > 150) light++;
        n++;
      }
    check(`synth ${s.name}: centre region mostly paper-light`, light / n > 0.4, `light frac ${(light / n).toFixed(2)}`);
  }
}

/* ---------- load engine ---------- */
const enginePath = process.env.SCAN_ENGINE_PATH
  || path.resolve(here, "../../assets/js/scan-engine.js");
if (!existsSync(enginePath)) {
  console.log(`\nBLOCKED: engine not found at ${enginePath}`);
  console.log("Synth checks above ran; engine gate cannot run until scan-engine.js exists.");
  process.exit(2);
}
const ScanEngine = require(enginePath);
console.log(`\n== engine: ${enginePath} ==`);
let exportFailures = 0;
for (const fn of ["detectQuad", "warpPerspective", "applyFilter", "sharpen", "orderCorners", "isConvexQuad", "quadArea"]) {
  if (!check(`exports ${fn}()`, typeof ScanEngine[fn] === "function")) exportFailures++;
}
if (exportFailures) { console.log("\nEngine contract incomplete; aborting scene gate."); process.exit(1); }

/* ---------- 1. Detection gate over all scenes ---------- */
console.log("\n== detection ==");
console.log("scene                        expect  err%    bestPerm%  conf   flagged  verdict");
const byClass = new Map();
let detectMs = 0;
for (const spec of SCENE_SPECS) {
  const scene = makeScene(spec);
  const { img, truth } = scene;
  let res, err = NaN, verdict = "FAIL", note = "";
  const t0 = performance.now();
  try { res = ScanEngine.detectQuad(img); } catch (e) { note = `threw: ${e.message}`; }
  detectMs += performance.now() - t0;

  const shapeOk = res && Array.isArray(res.corners) && res.corners.length === 4
    && res.corners.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y))
    && typeof res.confidence === "number" && res.confidence >= 0 && res.confidence <= 1
    && typeof res.flagged === "boolean" && typeof res.reason === "string";
  check(`${scene.name}: result shape`, !!shapeOk, note || JSON.stringify(res && { ...res, corners: undefined }));
  if (shapeOk) {
    err = cornerErrorPct(res.corners, truth, img.width, img.height);
    const inBounds = res.corners.every((p) =>
      p.x >= -0.05 * img.width && p.x <= 1.05 * img.width && p.y >= -0.05 * img.height && p.y <= 1.05 * img.height);
    check(`${scene.name}: corners within frame (+5%)`, inBounds);
    if (res.flagged) check(`${scene.name}: flagged => non-empty reason`, res.reason.trim().length > 0);
    if (scene.expect === "detect") {
      if (err <= 1.5 && !(scene.easy && res.flagged)) verdict = "PASS";
      else if (err <= 1.5 && scene.easy && res.flagged) note = "false-alarm flag on easy scene";
      else note = `error ${err.toFixed(2)}% > 1.5%`;
    } else {
      if (res.flagged || err <= 1.5) verdict = "PASS";
      else if (err > 3) note = `CONFIDENT-WRONG quad (unflagged, ${err.toFixed(2)}% > 3%)`;
      else note = `neither flagged nor accurate (${err.toFixed(2)}%)`;
    }
  }
  check(`${scene.name}: detection gate`, verdict === "PASS", note);
  const best = shapeOk ? bestPermErrorPct(res.corners, truth, img.width, img.height) : NaN;
  console.log(
    `${scene.name.padEnd(28)} ${scene.expect.padEnd(7)} ${Number.isFinite(err) ? err.toFixed(2).padStart(6) : "   n/a"}  ` +
    `${Number.isFinite(best) ? best.toFixed(2).padStart(8) : "     n/a"}  ${res ? res.confidence.toFixed(2) : " n/a "}  ` +
    `${res ? String(res.flagged).padEnd(7) : "n/a    "}  ${verdict}${note ? " (" + note + ")" : ""}` +
    (Number.isFinite(best) && Number.isFinite(err) && err - best > 1 ? "  [ordering bug? best-perm much lower]" : ""));
  const cls = byClass.get(scene.cls) || { n: 0, errSum: 0, errMax: 0, flagged: 0, pass: 0 };
  cls.n++; if (Number.isFinite(err)) { cls.errSum += err; cls.errMax = Math.max(cls.errMax, err); }
  if (res && res.flagged) cls.flagged++;
  if (verdict === "PASS") cls.pass++;
  byClass.set(scene.cls, cls);
}
console.log("\n-- per-class corner error (% of diagonal) --");
for (const [cls, s] of byClass) {
  console.log(`${cls.padEnd(16)} n=${s.n}  mean=${(s.errSum / s.n).toFixed(2)}%  max=${s.errMax.toFixed(2)}%  flagged=${s.flagged}/${s.n}  pass=${s.pass}/${s.n}`);
}

/* ---------- 2. Geometry unit cases ---------- */
console.log("\n== geometry units ==");
{
  const sq = [{ x: 10, y: 20 }, { x: 110, y: 20 }, { x: 110, y: 70 }, { x: 10, y: 70 }];
  const shuffled = [sq[2], sq[0], sq[3], sq[1]];
  const ordered = ScanEngine.orderCorners(shuffled.map((p) => ({ ...p })));
  check("orderCorners shuffled rect -> TL,TR,BR,BL",
    JSON.stringify(ordered.map((p) => [p.x, p.y])) === JSON.stringify(sq.map((p) => [p.x, p.y])),
    JSON.stringify(ordered));
  const tilted = [{ x: 60, y: 10 }, { x: 150, y: 40 }, { x: 130, y: 140 }, { x: 40, y: 110 }];
  const o2 = ScanEngine.orderCorners([tilted[3], tilted[1], tilted[0], tilted[2]]);
  check("orderCorners tilted quad -> TL,TR,BR,BL",
    JSON.stringify(o2.map((p) => [p.x, p.y])) === JSON.stringify(tilted.map((p) => [p.x, p.y])),
    JSON.stringify(o2));
  check("isConvexQuad square", ScanEngine.isConvexQuad(sq) === true);
  check("isConvexQuad tilted", ScanEngine.isConvexQuad(tilted) === true);
  check("isConvexQuad concave false",
    ScanEngine.isConvexQuad([{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 50, y: 30 }, { x: 0, y: 100 }]) === false);
  check("isConvexQuad bow-tie false",
    ScanEngine.isConvexQuad([{ x: 0, y: 0 }, { x: 100, y: 100 }, { x: 100, y: 0 }, { x: 0, y: 100 }]) === false);
  check("isConvexQuad collinear/degenerate false",
    ScanEngine.isConvexQuad([{ x: 0, y: 0 }, { x: 50, y: 0 }, { x: 100, y: 0 }, { x: 50, y: 0 }]) === false);
  check("quadArea rect 100x50 = 5000", Math.abs(ScanEngine.quadArea(sq) - 5000) < 1e-6,
    `got ${ScanEngine.quadArea(sq)}`);
  const trap = [{ x: 20, y: 0 }, { x: 80, y: 0 }, { x: 100, y: 50 }, { x: 0, y: 50 }];
  check("quadArea trapezoid = 4000", Math.abs(ScanEngine.quadArea(trap) - 4000) < 1e-6,
    `got ${ScanEngine.quadArea(trap)}`);
  check("quadArea bow-tie finite", Number.isFinite(ScanEngine.quadArea(
    [{ x: 0, y: 0 }, { x: 100, y: 100 }, { x: 100, y: 0 }, { x: 0, y: 100 }])));
}

/* ---------- 3. Warp ---------- */
console.log("\n== warp ==");
let warpMs = 0;
for (const name of ["dark-wood-straight", "persp-plus-rot", "keystone-top-narrow"]) {
  const scene = makeScene(SCENE_SPECS.find((s) => s.name === name));
  const t0 = performance.now();
  const out = ScanEngine.warpPerspective(scene.img, scene.truth, 400, 520);
  warpMs += performance.now() - t0;
  check(`warp ${name}: exact dims 400x520`, out && out.width === 400 && out.height === 520
    && out.data.length === 400 * 520 * 4, out && `${out.width}x${out.height}`);
  if (!out) continue;
  const light = fracLum(out, (l) => l > 180), dark = fracLum(out, (l) => l < 90);
  check(`warp ${name}: mostly light page`, light >= 0.55, `light frac ${light.toFixed(2)}`);
  check(`warp ${name}: dark text bars present, not flooded`, dark >= 0.02 && dark <= 0.45,
    `dark frac ${dark.toFixed(2)}`);
  // Inset corners of warped page should be paper, not desk.
  for (const [fx, fy] of [[0.04, 0.03], [0.96, 0.03], [0.96, 0.97], [0.04, 0.97]]) {
    const i = (Math.floor(fy * out.height) * out.width + Math.floor(fx * out.width)) * 4;
    check(`warp ${name}: inset corner (${fx},${fy}) is paper-light`, lum(out.data, i) > 160,
      `lum ${lum(out.data, i).toFixed(0)}`);
  }
}
{ // odd output size must be honoured exactly
  const scene = makeScene(SCENE_SPECS[0]);
  const out = ScanEngine.warpPerspective(scene.img, scene.truth, 333, 217);
  check("warp odd dims 333x217 exact", out.width === 333 && out.height === 217 && out.data.length === 333 * 217 * 4);
}

/* ---------- 4. Filters + sharpen ---------- */
console.log("\n== filters ==");
{
  const shadowScene = makeScene(SCENE_SPECS.find((s) => s.name === "shadow-gradient-light"));
  const warped = ScanEngine.warpPerspective(shadowScene.img, shadowScene.truth, 400, 520);
  const inputMean = meanLum(warped);

  for (const f of ["colour", "clean", "bw", "original"]) {
    const out = ScanEngine.applyFilter(warped, f);
    check(`filter ${f}: dims preserved`, out.width === warped.width && out.height === warped.height
      && out.data.length === warped.data.length);
    check(`filter ${f}: new buffer (not input reference)`, out !== warped && out.data !== warped.data);
  }
  const bw = ScanEngine.applyFilter(warped, "bw");
  let bwBad = 0;
  for (let i = 0; i < bw.data.length; i += 4) {
    const [r, g, b] = [bw.data[i], bw.data[i + 1], bw.data[i + 2]];
    const nearBW = (v) => v <= 16 || v >= 239;
    if (!(nearBW(r) && nearBW(g) && nearBW(b)) || Math.max(r, g, b) - Math.min(r, g, b) > 16) bwBad++;
  }
  check("filter bw: only near-black/near-white, neutral", bwBad === 0, `${bwBad} bad px of ${bw.width * bw.height}`);
  check("filter bw: both ink and paper present",
    fracLum(bw, (l) => l < 90) >= 0.02 && fracLum(bw, (l) => l > 180) >= 0.5,
    `dark ${fracLum(bw, (l) => l < 90).toFixed(2)} light ${fracLum(bw, (l) => l > 180).toFixed(2)}`);

  const clean = ScanEngine.applyFilter(warped, "clean");
  check("filter clean: brightens shadowed page", meanLum(clean) > inputMean,
    `clean mean ${meanLum(clean).toFixed(1)} vs input ${inputMean.toFixed(1)}`);

  const wood = makeScene(SCENE_SPECS[0]).img; // warm desk: R clearly > B
  const colour = ScanEngine.applyFilter(wood, "colour");
  let rSum = 0, bSum = 0;
  for (let i = 0; i < colour.data.length; i += 4) { rSum += colour.data[i]; bSum += colour.data[i + 2]; }
  check("filter colour: preserves warm colour cast (R>B)", rSum > bSum, `R-B mean ${((rSum - bSum) / (colour.width * colour.height)).toFixed(1)}`);

  const orig = ScanEngine.applyFilter(warped, "original");
  let equal = orig.data.length === warped.data.length;
  for (let i = 0; equal && i < orig.data.length; i++) equal = orig.data[i] === warped.data[i];
  check("filter original: byte-equal copy", equal);
  const before = warped.data[0];
  orig.data[0] = before ^ 0xff;
  check("filter original: mutating copy leaves input untouched", warped.data[0] === before);

  const blurred = ScanEngine.warpPerspective(
    makeScene({ ...SCENE_SPECS[0], blur: 1 }).img, makeScene(SCENE_SPECS[0]).truth, 400, 520);
  const grad = (img) => {
    let s = 0, n = 0;
    for (let y = 0; y < img.height; y++) for (let x = 1; x < img.width; x++) {
      const i = (y * img.width + x) * 4;
      s += Math.abs(lum(img.data, i) - lum(img.data, i - 4)); n++;
    }
    return s / n;
  };
  const sharp = ScanEngine.sharpen(blurred, 1);
  check("sharpen: dims preserved, new buffer", sharp.width === blurred.width && sharp.height === blurred.height && sharp.data !== blurred.data);
  check("sharpen: increases edge gradient", grad(sharp) > grad(blurred),
    `grad ${grad(sharp).toFixed(2)} vs ${grad(blurred).toFixed(2)}`);
  const sharpDefault = ScanEngine.sharpen(blurred);
  check("sharpen: default amount works", sharpDefault.width === blurred.width && grad(sharpDefault) > grad(blurred));
}

/* ---------- 5. Perf smoke (printed, only a sanity ceiling asserted) ---------- */
const perScene = detectMs / SCENE_SPECS.length;
console.log(`\nperf: detect avg ${perScene.toFixed(1)} ms/scene (${SCENE_SPECS.length} scenes, 640x480), warp avg ${(warpMs / 3).toFixed(1)} ms (400x520)`);
check("perf sanity: detect avg < 2000 ms/scene at 640x480", perScene < 2000, `${perScene.toFixed(1)} ms`);

console.log(`\n== summary: ${passed} passed, ${failed} failed ==`);
if (failures.length) { console.log("Failures:"); for (const f of failures) console.log(" - " + f); }
process.exit(failed ? 1 : 0);
