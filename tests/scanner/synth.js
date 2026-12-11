"use strict";
/*
 * synth.js — deterministic synthetic document-scene generator for scanner tests.
 * Pure JS, no dependencies. Works in Node (module.exports) and browser (window.ScanSynth).
 *
 * A scene is a page (off-white, with text-like dark bars) rendered as a perspective
 * quad over a desk background, with optional rotation, perspective skew, shadow
 * gradient, glare spot, sensor noise and a 1px camera-softness blur.
 * Ground-truth corners are known exactly by construction.
 *
 * makeScene(spec) -> { img:{data:Uint8ClampedArray,width,height},
 *                      truth:[{x,y}x4 TL,TR,BR,BL], name, expect:"detect"|"flag",
 *                      cls:string, easy:boolean }
 *
 * spec fields (all optional except name):
 *   seed, width, height, expect, cls, easy
 *   bg: "dark-wood"|"mid-grey"|"light-desk"|"white"   bgColor:[r,g,b] override
 *   pageColor:[r,g,b], inkColor:[r,g,b]
 *   cx, cy          page centre as fraction of frame (default 0.5,0.5)
 *   docW, docH      page size in px (default 400x520 scaled to frame)
 *   rotation        degrees, logical TL stays geometric TL for |rot| < 45
 *   persp           [[dx,dy]x4] px offsets applied to TL,TR,BR,BL in page-local space
 *   corners         explicit [{x,y}x4] — overrides cx/cy/docW/docH/rotation/persp
 *   shadow          0..0.7 strength of a diagonal shadow gradient
 *   glare           {x,y (fractions), r (px), strength 0..1}
 *   noise           +/- amplitude of per-pixel noise (default 4)
 *   blur            0|1 box-blur radius (camera softness)
 */

function mulberry32(seed) {
  let a = (seed >>> 0) || 1;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const BACKGROUNDS = {
  "dark-wood": [74, 52, 38],
  "mid-grey": [128, 130, 134],
  "light-desk": [196, 188, 172],
  "white": [243, 243, 240],
};

function buildCorners(spec, W, H) {
  if (spec.corners) return spec.corners.map((p) => ({ x: p.x, y: p.y }));
  const docW = spec.docW != null ? spec.docW : Math.round(W * 0.62);
  const docH = spec.docH != null ? spec.docH : Math.round(H * 0.78);
  const cx = (spec.cx != null ? spec.cx : 0.5) * W;
  const cy = (spec.cy != null ? spec.cy : 0.5) * H;
  const rot = ((spec.rotation || 0) * Math.PI) / 180;
  const cos = Math.cos(rot), sin = Math.sin(rot);
  const local = [
    [-docW / 2, -docH / 2], [docW / 2, -docH / 2],
    [docW / 2, docH / 2], [-docW / 2, docH / 2],
  ];
  const persp = spec.persp || [[0, 0], [0, 0], [0, 0], [0, 0]];
  return local.map(([lx, ly], i) => {
    const x = lx + persp[i][0], y = ly + persp[i][1];
    return { x: cx + x * cos - y * sin, y: cy + x * sin + y * cos };
  });
}

/* Homography unit-square -> corners, returned as 3x3 row-major; plus its inverse. */
function homography(c) {
  // Solve H*[u v 1]^T ~ [x y 1] for the 4 correspondences (Gaussian elimination, 8x8).
  const src = [[0, 0], [1, 0], [1, 1], [0, 1]];
  const A = [], b = [];
  for (let i = 0; i < 4; i++) {
    const [u, v] = src[i], { x, y } = c[i];
    A.push([u, v, 1, 0, 0, 0, -u * x, -v * x]); b.push(x);
    A.push([0, 0, 0, u, v, 1, -u * y, -v * y]); b.push(y);
  }
  for (let col = 0; col < 8; col++) {
    let piv = col;
    for (let r = col + 1; r < 8; r++) if (Math.abs(A[r][col]) > Math.abs(A[piv][col])) piv = r;
    [A[col], A[piv]] = [A[piv], A[col]]; [b[col], b[piv]] = [b[piv], b[col]];
    const d = A[col][col];
    for (let r = 0; r < 8; r++) {
      if (r === col) continue;
      const f = A[r][col] / d;
      for (let k = col; k < 8; k++) A[r][k] -= f * A[col][k];
      b[r] -= f * b[col];
    }
  }
  const h = b.map((v, i) => v / A[i][i]);
  return [h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7], 1];
}
function invert3(m) {
  const [a, b, c, d, e, f, g, h, i] = m;
  const A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g;
  const det = a * A + b * B + c * C;
  return [
    A / det, -(b * i - c * h) / det, (b * f - c * e) / det,
    B / det, (a * i - c * g) / det, -(a * f - c * d) / det,
    C / det, -(a * h - b * g) / det, (a * e - b * d) / det,
  ];
}

/* Text-like bars in page (u,v) space, seeded so scenes differ but repeat exactly. */
function textBars(rng) {
  const bars = [{ u0: 0.12, u1: 0.62, v0: 0.055, v1: 0.095 }]; // heading
  for (let v = 0.15; v < 0.9; v += 0.048) {
    if (rng() < 0.14) continue; // paragraph gap
    let u = 0.12 + (rng() < 0.2 ? 0.05 : 0);
    const end = 0.55 + rng() * 0.33;
    while (u < end) {
      const w = 0.04 + rng() * 0.13;
      bars.push({ u0: u, u1: Math.min(u + w, 0.88), v0: v, v1: v + 0.02 });
      u += w + 0.018 + rng() * 0.025;
    }
  }
  return bars;
}

function bgPixel(spec, base, x, y, W, H) {
  let [r, g, b] = base;
  if (spec.bg === "dark-wood") {
    const grain = Math.sin(y * 0.14 + Math.sin(x * 0.012) * 3) * 9;
    const plank = (y % 96) < 2 ? -16 : 0;
    r += grain + plank; g += grain * 0.8 + plank; b += grain * 0.6 + plank;
  } else {
    const grad = ((x / W) + (y / H)) * 6 - 6; // gentle desk lighting falloff
    r += grad; g += grad; b += grad;
  }
  return [r, g, b];
}

function boxBlur(data, W, H) {
  const src = new Uint8ClampedArray(data);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let r = 0, g = 0, b = 0, n = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const xx = x + dx, yy = y + dy;
      if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
      const i = (yy * W + xx) * 4; r += src[i]; g += src[i + 1]; b += src[i + 2]; n++;
    }
    const o = (y * W + x) * 4;
    data[o] = r / n; data[o + 1] = g / n; data[o + 2] = b / n;
  }
}

function makeScene(spec) {
  spec = spec || {};
  const W = spec.width || 640, H = spec.height || 480;
  const rng = mulberry32(spec.seed != null ? spec.seed : 1234);
  const truth = buildCorners(spec, W, H);
  const inv = invert3(homography(truth));
  const base = spec.bgColor || BACKGROUNDS[spec.bg || "mid-grey"] || BACKGROUNDS["mid-grey"];
  const page = spec.pageColor || [248, 247, 242];
  const ink = spec.inkColor || [38, 38, 44];
  const bars = textBars(rng);
  const noiseAmp = spec.noise != null ? spec.noise : 4;
  const docWpx = Math.hypot(truth[1].x - truth[0].x, truth[1].y - truth[0].y);
  const docHpx = Math.hypot(truth[3].x - truth[0].x, truth[3].y - truth[0].y);
  const data = new Uint8ClampedArray(W * H * 4);

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const wgt = inv[6] * x + inv[7] * y + inv[8];
      const u = (inv[0] * x + inv[1] * y + inv[2]) / wgt;
      const v = (inv[3] * x + inv[4] * y + inv[5]) / wgt;
      // Signed approx. distance to page edge in px (for 1px anti-aliasing).
      const du = Math.min(u, 1 - u) * docWpx, dv = Math.min(v, 1 - v) * docHpx;
      const alpha = Math.max(0, Math.min(1, Math.min(du, dv) + 0.5));
      let [r, g, b] = bgPixel(spec, base, x, y, W, H);
      if (alpha > 0) {
        let pr = page[0], pg = page[1], pb = page[2];
        for (const bar of bars) {
          if (u >= bar.u0 && u <= bar.u1 && v >= bar.v0 && v <= bar.v1) {
            pr = ink[0]; pg = ink[1]; pb = ink[2]; break;
          }
        }
        r = r * (1 - alpha) + pr * alpha;
        g = g * (1 - alpha) + pg * alpha;
        b = b * (1 - alpha) + pb * alpha;
      }
      if (spec.shadow) { // diagonal shadow gradient across the whole scene
        const t = Math.max(0, Math.min(1, ((x / W) * 0.72 + (y / H) * 0.28 - 0.18) / 0.7));
        const f = 1 - spec.shadow * (t * t * (3 - 2 * t));
        r *= f; g *= f; b *= f;
      }
      if (spec.glare) {
        const gx = spec.glare.x * W, gy = spec.glare.y * H;
        const d2 = ((x - gx) ** 2 + (y - gy) ** 2) / (spec.glare.r * spec.glare.r);
        const f = (spec.glare.strength != null ? spec.glare.strength : 0.85) * Math.exp(-d2);
        r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f;
      }
      const n = (rng() * 2 - 1) * noiseAmp;
      const o = (y * W + x) * 4;
      data[o] = r + n; data[o + 1] = g + n; data[o + 2] = b + n; data[o + 3] = 255;
    }
  }
  if (spec.blur) boxBlur(data, W, H);
  return {
    img: { data, width: W, height: H },
    truth,
    name: spec.name || "scene",
    expect: spec.expect || "detect",
    cls: spec.cls || spec.bg || "mid-grey",
    easy: !!spec.easy,
  };
}

/*
 * The gate set: 26 detect scenes + 5 flag scenes. `easy` scenes must also not be
 * flagged (a flag there is a false alarm); hard detect scenes may be flagged only
 * if the quad is still accurate.
 */
const SCENE_SPECS = [
  // --- plain / easy -------------------------------------------------------
  { name: "dark-wood-straight", cls: "dark-wood", easy: true, seed: 11, bg: "dark-wood" },
  { name: "mid-grey-straight", cls: "mid-grey", easy: true, seed: 12, bg: "mid-grey" },
  { name: "light-desk-straight", cls: "light-desk", easy: true, seed: 13, bg: "light-desk" },
  { name: "dark-wood-blur", cls: "dark-wood", easy: true, seed: 14, bg: "dark-wood", blur: 1 },
  { name: "offwhite-page-dark", cls: "dark-wood", easy: true, seed: 15, bg: "dark-wood", pageColor: [236, 228, 208] },
  // --- rotation -----------------------------------------------------------
  { name: "dark-wood-rot-neg12", cls: "rotation", seed: 21, bg: "dark-wood", rotation: -12 },
  { name: "mid-grey-rot-18", cls: "rotation", seed: 22, bg: "mid-grey", rotation: 18, docW: 320, docH: 375 },
  { name: "light-desk-rot-neg20", cls: "rotation", seed: 23, bg: "light-desk", rotation: -20, docW: 320, docH: 380 },
  { name: "dark-wood-rot-28", cls: "rotation", seed: 24, bg: "dark-wood", rotation: 28, docW: 300, docH: 360 },
  // --- perspective skew ---------------------------------------------------
  { name: "keystone-top-narrow", cls: "perspective", seed: 31, bg: "mid-grey", persp: [[55, 0], [-55, 0], [10, 0], [-10, 0]] },
  { name: "keystone-bottom-narrow", cls: "perspective", seed: 32, bg: "dark-wood", persp: [[-8, 0], [8, 0], [-60, 0], [60, 0]] },
  { name: "side-skew", cls: "perspective", seed: 33, bg: "light-desk", persp: [[0, 42], [0, -18], [0, 14], [0, -46]] },
  { name: "persp-plus-rot", cls: "perspective", seed: 34, bg: "mid-grey", rotation: 11, docW: 340, docH: 400, persp: [[38, 10], [-30, -6], [-12, 8], [20, -12]] },
  // --- size / position ----------------------------------------------------
  { name: "small-doc", cls: "size", seed: 41, bg: "dark-wood", docW: 270, docH: 350 },
  { name: "large-doc-near-edges", cls: "size", seed: 42, bg: "mid-grey", docW: 560, docH: 430 },
  { name: "portrait-tall", cls: "size", seed: 43, bg: "light-desk", docW: 300, docH: 440 },
  { name: "landscape-doc", cls: "size", seed: 44, bg: "dark-wood", docW: 500, docH: 330 },
  { name: "off-centre-left", cls: "size", seed: 45, bg: "mid-grey", cx: 0.38, cy: 0.52, docW: 380, docH: 430 },
  { name: "off-centre-bottom-right", cls: "size", seed: 46, bg: "dark-wood", cx: 0.6, cy: 0.56, docW: 360, docH: 400 },
  // --- lighting hard cases (still expect detect) --------------------------
  { name: "shadow-gradient-dark", cls: "shadow", seed: 51, bg: "dark-wood", shadow: 0.45 },
  { name: "shadow-gradient-light", cls: "shadow", seed: 52, bg: "light-desk", shadow: 0.5, rotation: -8 },
  { name: "glare-centre", cls: "glare", seed: 53, bg: "mid-grey", glare: { x: 0.5, y: 0.45, r: 90, strength: 0.8 } },
  { name: "glare-near-corner", cls: "glare", seed: 54, bg: "dark-wood", glare: { x: 0.72, y: 0.2, r: 70, strength: 0.85 } },
  { name: "low-contrast-mid", cls: "contrast", seed: 55, bgColor: [168, 170, 172], pageColor: [224, 223, 218] },
  { name: "noisy-dark", cls: "noise", seed: 56, bg: "dark-wood", noise: 14, blur: 1 },
  { name: "combo-shadow-glare-rot", cls: "combo", seed: 57, bg: "mid-grey", rotation: 9, docW: 350, docH: 400, shadow: 0.35, glare: { x: 0.38, y: 0.3, r: 80, strength: 0.7 }, blur: 1 },
  // --- flag scenes: flagged OR accurate; confident-wrong is a hard FAIL ---
  { name: "white-on-white", cls: "white-on-white", expect: "flag", seed: 61, bg: "white", pageColor: [250, 250, 247] },
  { name: "white-on-white-rot", cls: "white-on-white", expect: "flag", seed: 62, bg: "white", pageColor: [249, 248, 244], rotation: 14, docW: 340, docH: 400 },
  { name: "very-low-contrast", cls: "white-on-white", expect: "flag", seed: 63, bgColor: [228, 228, 224], pageColor: [240, 239, 235] },
  { name: "glare-washes-corner", cls: "glare", expect: "flag", seed: 64, bg: "light-desk", glare: { x: 0.8, y: 0.12, r: 130, strength: 0.97 } },
  { name: "deep-shadow-half", cls: "shadow", expect: "flag", seed: 65, bg: "mid-grey", shadow: 0.68 },
];

const api = { makeScene, SCENE_SPECS, mulberry32, BACKGROUNDS };
if (typeof module !== "undefined" && module.exports) module.exports = api;
if (typeof window !== "undefined") window.ScanSynth = api;
