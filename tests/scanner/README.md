# Scanner tests (Batch 1 gate)

Tests for `assets/js/scan-engine.js` — the document-scanner engine behind the
scan-to-PDF tool. These tests are the gate for the Batch 1 push: criteria are
fixed here and must not be weakened to make a build pass.

## Run

```sh
node tests/scanner/engine.test.mjs   # detection + warp + filters + units + perf
node tests/scanner/e2e.mjs           # headless-Chromium UI smoke (skips if UI absent)
```

Exit codes (`engine.test.mjs`): `0` all pass · `1` failures · `2` engine file
missing (gate could not run — treat as blocked, never as passed).
`SCAN_ENGINE_PATH=/abs/path` points the gate at a candidate engine build.

`e2e.mjs` serves this tree with a Python static server (+ SPA fallback for `/tool/*`, mirroring `_redirects`), drives the Chrome at
`~/.cache/ms-playwright/manual/chrome-linux64/chrome` (override `CHROME_PATH`)
over CDP, uploads a generated PNG to `/tool/scan-pdf` (hash route fallback),
and asserts: corner editor appears → confirm → PDF download with `%PDF`
header and ≥1 page object. If Chrome or the tool UI (file input) is absent it
prints `SKIP` and exits 0; once a file input exists, later failures exit 1.

## Files

- `synth.js` — deterministic synthetic scene generator (pure JS, no deps).
  Renders a page with text-like bars as a perspective quad over desk
  backgrounds (dark wood, mid grey, light desk, white), with rotation,
  perspective skew, shadow gradient, glare spot, noise and blur. Ground-truth
  corners are exact by construction; seeded RNG makes every run identical.
- `engine.test.mjs` — the gate (below).
- `e2e.mjs` — browser smoke test (above).

## Metrics and pass criteria

**Corner error** = mean distance between detected and ground-truth corners
(matched in contract order TL, TR, BR, BL), divided by the image diagonal,
as a percentage. At 640×480, 1.5% ≈ 12 px mean corner error; 3% ≈ 24 px.
The report also prints best-permutation error as a diagnostic: if it is much
lower than the ordered error, the quad is right but corner *ordering* is wrong.

Scene set: 31 scenes (26 detect + 5 flag).

- `expect=detect`: corner error ≤ **1.5%**. `easy` scenes (plain desk, no
  tricks) must additionally **not be flagged** — a flag there is a false alarm
  that sends every user to manual adjustment. Hard detect scenes (shadow,
  glare, combo) may be flagged only if the quad is still accurate.
- `expect=flag` (white-on-white, very low contrast, glare-washed corner, deep
  shadow): must be **flagged OR accurate** (≤1.5%). Unflagged with error
  > **3%** is a *confident-wrong* quad — the worst scanner failure, because
  the user is never asked to check — and is a hard FAIL. Unflagged with
  1.5% < error ≤ 3% also fails (neither flagged nor accurate).
- Result shape is checked every scene: 4 finite corners inside the frame
  (+5% tolerance), `confidence` in [0,1], boolean `flagged`, string `reason`
  (non-empty when flagged).

Also covered: warp output dimensions exact (incl. odd sizes), warped page
mostly light with dark text bars present and paper-light inset corners;
filters preserve dimensions and return new buffers; `bw` emits only
near-black/near-white neutral pixels with both ink and paper present;
`clean` brightens a shadowed page; `colour` keeps the warm cast; `original`
is a byte-equal copy (mutating it must not touch the input); `sharpen`
increases mean edge gradient; `orderCorners` / `isConvexQuad` (incl. concave,
bow-tie, degenerate) / `quadArea` unit cases; detect+warp timing printed
(only a generous sanity ceiling is asserted).

## Honest limits

- **Synthetic ≠ real photos.** These scenes have clean edges, flat lighting
  models and no clutter: no other papers, hands, table edges, printed photos,
  curled pages, moiré, rolling-shutter skew or aggressive phone HDR/sharpening.
  Passing here is necessary, not sufficient. A detector tuned only to this set
  can still fail on real desks — do not overfit thresholds to these 31 scenes.
- Corner error is measured at 640×480. If the engine internally downscales,
  verify accuracy again at real camera resolutions (e.g. 1920×1440+), where
  the same percentage allows more pixels but edges behave differently.
- The e2e test checks the happy path with one easy synthetic page. It does
  not cover multi-page PDFs, reordering, filter switching in the UI, or
  flagged-quad manual adjustment.

## Real-device matrix still needed before claiming scanner quality

- iOS Safari: `getUserMedia` camera capture, torch availability, HEIC/photo
  picker uploads, memory limits on large images, canvas size caps.
- Android Chrome: torch control, autofocus hunting on white-on-white, low-end
  device detect+warp latency and thermal throttling.
- Real-photo set: collect ~30 phone photos across desks/lighting (incl.
  white-on-white, shadow, glare) with hand-marked corners, and run the same
  1.5% / confident-wrong criteria against them.
- Print check: warped + `clean`/`bw` output legibility on paper, not just
  pixel statistics.
