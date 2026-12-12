/*
 * ScanEngine — dependency-free document-scanner engine for Stackpile.
 * Pure JS, no DOM/canvas. Images: {data:Uint8ClampedArray RGBA, width, height},
 * assumed upright (EXIF applied by caller).
 * API: detectQuad(img,opts?) -> {corners:[TL,TR,BR,BL] source px,
 *        confidence:0..1, flagged, reason}   opts {maxDim=512, flagBelow=0.70}
 *      warpPerspective(img,corners,outW,outH) -> img (bilinear, deterministic)
 *      applyFilter(img,mode) -> img  mode: "colour"|"board" (whiteboard)|"photo"|"clean" (grey, lighting
 *        flattened, paper whitened)|"bw" (adaptive/Sauvola)|"original"
 *      sharpen(img,amount=0.6) -> img (unsharp mask)
 *      orderCorners(points[4]) -> [TL,TR,BR,BL]; isConvexQuad(c) -> bool
 *      (bow-tie/concave rejected); quadArea(c) -> px^2
 * Honest limits: assumes a roughly rectangular sheet contrasting with the
 * surface under it. White-on-white, glare, curled/folded pages, a page cropped
 * by the frame, or a hard shadow rivalling the page edge can defeat it; such
 * scenes return flagged:true, low confidence and an inset fallback quad to
 * drag into place instead of a confident guess. Always confirm corners.
 */
(function (root, factory) { "use strict"; var api = factory(); if (typeof module !== "undefined" && module.exports) module.exports = api; if (root) root.ScanEngine = api;
})(typeof window !== "undefined" ? window : null, function () { "use strict";
 function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; } function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
 function cross(o, a, b) { return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x); } function check(img) {
  if (!img || !img.data || !(img.width > 0) || !(img.height > 0) || img.data.length < img.width * img.height * 4) throw new TypeError("expected {data:RGBA,width,height}");
 } function blank(w, h) { return { data: new Uint8ClampedArray(w * h * 4), width: w, height: h }; } function centroid(q) {
  return { x: (q[0].x + q[1].x + q[2].x + q[3].x) / 4, y: (q[0].y + q[1].y + q[2].y + q[3].y) / 4 };
 }
 function edges(quad, fn) { var c = centroid(quad); for (var i = 0; i < 4; i++) {
   var p = quad[i], q = quad[(i + 1) % 4], len = dist(p, q) || 1; var tx = (q.x - p.x) / len, ty = (q.y - p.y) / len, nx = -ty, ny = tx;
   if (nx * ((p.x + q.x) / 2 - c.x) + ny * ((p.y + q.y) / 2 - c.y) < 0) { nx = -nx; ny = -ny; } fn(i, p, q, tx, ty, nx, ny);
  }
 } function order(points) { var pts = points.map(function (p) { return { x: p.x, y: p.y }; }); if (pts.length !== 4) throw new TypeError("expects 4 points");
  var bySum = pts.slice().sort(function (a, b) { return a.x + a.y - b.x - b.y; }); var byDiff = pts.slice().sort(function (a, b) { return a.x - a.y - b.x + b.y; });
  var tl = bySum[0], br = bySum[3], bl = byDiff[0], tr = byDiff[3]; if (tl !== br && tl !== bl && tl !== tr && br !== bl && br !== tr && bl !== tr) return [tl, tr, br, bl];
  var c = centroid(pts), i, start = 0; // diamond fallback
  pts.sort(function (a, b) { return Math.atan2(a.y - c.y, a.x - c.x) - Math.atan2(b.y - c.y, b.x - c.x); });
  for (i = 1; i < 4; i++) if (pts[i].x + pts[i].y < pts[start].x + pts[start].y) start = i; var out = []; for (i = 0; i < 4; i++) out.push(pts[(start + i) % 4]);
  if (cross(out[0], out[1], out[3]) < 0) { var t = out[1]; out[1] = out[3]; out[3] = t; } return out;
 } function areaOf(c) { var s = 0; for (var i = 0; i < 4; i++) { var a = c[i], b = c[(i + 1) % 4]; s += a.x * b.y - b.x * a.y; } return Math.abs(s) / 2;
 } function isConvex(c) { if (!c || c.length !== 4 || areaOf(c) <= 0) return false; var sign = 0; for (var i = 0; i < 4; i++) {
   var cr = cross(c[i], c[(i + 1) % 4], c[(i + 2) % 4]); if (cr === 0) return false; if (!sign) sign = Math.sign(cr); else if (Math.sign(cr) !== sign) return false;
  } return true;
 }
 function downGray(img, maxDim) { // grey downscale, 2x2 sub-sampled
  var scale = Math.min(1, maxDim / Math.max(img.width, img.height)); var w = Math.max(8, Math.round(img.width * scale));
  var h = Math.max(8, Math.round(img.height * scale)); var out = new Float32Array(w * h), d = img.data;
  var stepX = img.width / w, stepY = img.height / h; for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
   var sx = (x + 0.5) * stepX, sy = (y + 0.5) * stepY, sum = 0; for (var j = -1; j <= 1; j += 2) for (var i = -1; i <= 1; i += 2) {
    var px = clamp(Math.floor(sx + i * stepX * 0.25), 0, img.width - 1);
    var py = clamp(Math.floor(sy + j * stepY * 0.25), 0, img.height - 1); var k = (py * img.width + px) * 4; sum += 0.299 * d[k] + 0.587 * d[k + 1] + 0.114 * d[k + 2];
   } out[y * w + x] = sum / 4;
  } return { g: out, w: w, h: h, sx: img.width / w, sy: img.height / h };
 }
 function blur(src, w, h) { // separable [1,4,6,4,1]
  var tmp = new Float32Array(w * h), out = new Float32Array(w * h), ker = [1, 4, 6, 4, 1]; var x, y, i, s;
  for (y = 0; y < h; y++) for (x = 0; x < w; x++) { s = 0; for (i = -2; i <= 2; i++) s += ker[i + 2] * src[y * w + clamp(x + i, 0, w - 1)]; tmp[y * w + x] = s / 16;
  } for (y = 0; y < h; y++) for (x = 0; x < w; x++) { s = 0; for (i = -2; i <= 2; i++) s += ker[i + 2] * tmp[clamp(y + i, 0, h - 1) * w + x]; out[y * w + x] = s / 16;
  } return out;
 }
 function gradMag(g, w, h) { // Sobel |gradient|
  var out = new Float32Array(w * h); for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
   var xm = Math.max(x - 1, 0), xp = Math.min(x + 1, w - 1); var ym = Math.max(y - 1, 0), yp = Math.min(y + 1, h - 1);
   var gx = g[ym * w + xp] + 2 * g[y * w + xp] + g[yp * w + xp] - g[ym * w + xm] - 2 * g[y * w + xm] - g[yp * w + xm];
   var gy = g[yp * w + xm] + 2 * g[yp * w + x] + g[yp * w + xp] - g[ym * w + xm] - 2 * g[ym * w + x] - g[ym * w + xp]; out[y * w + x] = Math.hypot(gx, gy);
  } return out;
 }
 function sample(a, w, h, x, y) { // bilinear
  x = clamp(x, 0, w - 1); y = clamp(y, 0, h - 1); var x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
  var x1 = Math.min(x0 + 1, w - 1), y1 = Math.min(y0 + 1, h - 1); return (a[y0 * w + x0] * (1 - fx) + a[y0 * w + x1] * fx) * (1 - fy) +
     (a[y1 * w + x0] * (1 - fx) + a[y1 * w + x1] * fx) * fy;
 } function otsu(g) { var hist = new Float64Array(256), i, sum = 0; for (i = 0; i < g.length; i++) { var v = clamp(Math.round(g[i]), 0, 255); hist[v]++; sum += v; }
  var sumB = 0, wB = 0, best = -1, thr = 127; for (i = 0; i < 256; i++) { wB += hist[i]; if (!wB) continue;
   var wF = g.length - wB; if (!wF) break; sumB += i * hist[i]; var diff = sumB / wB - (sum - sumB) / wF, between = wB * wF * diff * diff;
   if (between > best) { best = between; thr = i; }
  } return thr;
 }
 function label(mask, w, h) { // union-find, 4-connected
  var labels = new Int32Array(w * h), parent = [0], next = 1, i; function find(a) { while (parent[a] !== a) { parent[a] = parent[parent[a]]; a = parent[a]; } return a; }
  for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) { i = y * w + x; if (!mask[i]) continue;
   var left = x > 0 ? labels[i - 1] : 0, up = y > 0 ? labels[i - w] : 0; if (!left && !up) { labels[i] = next; parent.push(next); next++; }
   else if (left && up && find(left) !== find(up)) { labels[i] = find(left); parent[find(up)] = find(left); } else labels[i] = left || up;
  } var areas = new Float64Array(next); for (i = 0; i < w * h; i++) if (labels[i]) { labels[i] = find(labels[i]); areas[labels[i]]++; }
  return { labels: labels, areas: areas };
 }
 function hullOf(flat) { // monotone chain, flat=[x,y..]
  var p = [], i; for (i = 0; i < flat.length; i += 2) p.push({ x: flat[i], y: flat[i + 1] });
  p.sort(function (a, b) { return a.x - b.x || a.y - b.y; }); if (p.length < 3) return p; function half(list) { var hull = []; for (var j = 0; j < list.length; j++) {
    while (hull.length >= 2 && cross(hull[hull.length - 2], hull[hull.length - 1], list[j]) <= 0) hull.pop(); hull.push(list[j]);
   } return hull;
  } var lower = half(p), upper = half(p.slice().reverse()); lower.pop(); upper.pop(); return lower.concat(upper);
 }
 function bestQuad(hull) { // largest inscribed quad = corners
  var stride = Math.ceil(hull.length / 40), pts = hull.filter(function (_, i) { return i % stride === 0; }); var n = pts.length, best = null, bestArea = -1; if (n < 4) return null; for (var a2 = 0; a2 < n - 3; a2++) for (var b = a2 + 1; b < n - 2; b++)
   for (var c = b + 1; c < n - 1; c++) for (var d = c + 1; d < n; d++) { var q = [pts[a2], pts[b], pts[c], pts[d]], area = areaOf(q);
    if (area > bestArea) { bestArea = area; best = q; }
   } return best ? order(best) : null;
 }
 function maskQuads(mask, w, h, out) { // components->hull->quad
  var lab = label(mask, w, h), frame = w * h, ids = [], i; for (i = 1; i < lab.areas.length; i++) if (lab.areas[i] > frame * 0.04 && lab.areas[i] < frame * 0.985) ids.push(i);
  ids.sort(function (a, b) { return lab.areas[b] - lab.areas[a]; }); ids = ids.slice(0, 3); if (!ids.length) return;
  var wanted = {}, pts = {}; ids.forEach(function (id) { wanted[id] = true; pts[id] = []; });
  for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) { var idx = y * w + x, id = lab.labels[idx]; if (!id || !wanted[id]) continue;
   if (x === 0 || y === 0 || x === w - 1 || y === h - 1 || lab.labels[idx - 1] !== id || lab.labels[idx + 1] !== id ||
     lab.labels[idx - w] !== id || lab.labels[idx + w] !== id) pts[id].push(x, y);
  } ids.forEach(function (id) { if (pts[id].length < 8) return; var q = bestQuad(hullOf(pts[id])); if (q && isConvex(q)) out.push(q);
  });
 } function dilate(mask, w, h) { var out = new Uint8Array(w * h); for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
   var i = y * w + x; out[i] = (mask[i] || (x > 0 && mask[i - 1]) || (x < w - 1 && mask[i + 1]) || (y > 0 && mask[i - w]) || (y < h - 1 && mask[i + w])) ? 1 : 0;
  } return out;
 }
 // Snap edges to gradient ridges (distance-penalised, subpixel peak), fit
 // lines to ridge points (weighted PCA), re-intersect for corners.
 function refine(quad, grad, w, h, radius) { var lines = []; edges(quad, function (i, p, q, tx, ty, nx, ny) { var pts = [], weights = [];
   for (var s = 0; s <= 36; s++) { var t = 0.10 + 0.80 * s / 36; var bx = p.x + (q.x - p.x) * t, by = p.y + (q.y - p.y) * t;
    var bestD = 0, bestG = -1, bestSc = -1; for (var d = -radius; d <= radius; d++) { var gv = sample(grad, w, h, bx + nx * d, by + ny * d);
     var sc = gv * (1 - 0.30 * Math.abs(d) / radius); if (sc > bestSc) { bestSc = sc; bestG = gv; bestD = d; }
    } if (bestG >= 18 && Math.abs(bestD) < radius) { var gm = sample(grad, w, h, bx + nx * (bestD - 1), by + ny * (bestD - 1));
     var gp = sample(grad, w, h, bx + nx * (bestD + 1), by + ny * (bestD + 1)); var den = gm - 2 * bestG + gp;
     var sub = den < 0 ? clamp(0.5 * (gm - gp) / den, -1, 1) : 0; pts.push({ x: bx + nx * (bestD + sub), y: by + ny * (bestD + sub) }); weights.push(Math.min(bestG, 240));
    }
   } if (pts.length < 8) { lines.push({ px: p.x, py: p.y, dx: tx, dy: ty }); return; } var sw = 0, mx = 0, my = 0, sxx = 0, syy = 0, sxy = 0;
   pts.forEach(function (pt, j) { sw += weights[j]; mx += pt.x * weights[j]; my += pt.y * weights[j]; }); mx /= sw; my /= sw;
   pts.forEach(function (pt, j) { var dx = pt.x - mx, dy = pt.y - my; sxx += weights[j] * dx * dx; syy += weights[j] * dy * dy; sxy += weights[j] * dx * dy;
   }); var theta = 0.5 * Math.atan2(2 * sxy, sxx - syy); var dx2 = Math.cos(theta), dy2 = Math.sin(theta); if (dx2 * tx + dy2 * ty < 0) { dx2 = -dx2; dy2 = -dy2; }
   if (dx2 * tx + dy2 * ty < 0.94) { lines.push({ px: p.x, py: p.y, dx: tx, dy: ty }); return; } lines.push({ px: mx, py: my, dx: dx2, dy: dy2 });
  }); var out = []; for (var i = 0; i < 4; i++) { var l1 = lines[(i + 3) % 4], l2 = lines[i]; var den = l1.dx * l2.dy - l1.dy * l2.dx;
   if (Math.abs(den) < 1e-6) return quad; var t = ((l2.px - l1.px) * l2.dy - (l2.py - l1.py) * l2.dx) / den;
   var pt = { x: l1.px + l1.dx * t, y: l1.py + l1.dy * t }; if (dist(pt, quad[i]) > radius * 2.2) return quad; out.push(pt);
  } if (!isConvex(out)) return quad; var a0 = areaOf(quad), a1 = areaOf(out); return (a1 < a0 * 0.7 || a1 > a0 * 1.35) ? quad : out;
 } function score(quad, gray, grad, w, h) { var edgeSum = 0, conSum = 0, signed = 0, samples = 0, border = 0, minEdge = 1, minCon = 1e9;
  var delta = Math.max(4, Math.round(Math.max(w, h) * 0.014)); edges(quad, function (i, p, q, tx, ty, nx, ny) { var eSum = 0, cSum = 0, n = 0;
   for (var s = 0; s <= 40; s++) { var t = 0.06 + 0.88 * s / 40; var bx = p.x + (q.x - p.x) * t, by = p.y + (q.y - p.y) * t;
    var eg = clamp(sample(grad, w, h, bx, by) / 130, 0, 1); edgeSum += eg; eSum += eg; var inside = sample(gray, w, h, bx - nx * delta, by - ny * delta);
    var outside = sample(gray, w, h, bx + nx * delta, by + ny * delta); var dc = Math.abs(inside - outside); conSum += dc; cSum += dc; n++; signed += inside - outside;
    if (bx <= 2 || by <= 2 || bx >= w - 3 || by >= h - 3) border++; samples++;
   } if (n) { minEdge = Math.min(minEdge, eSum / n); minCon = Math.min(minCon, cSum / n); }
  }); var edge = edgeSum / samples, meanCon = conSum / samples; var consist = meanCon > 0 ? Math.abs(signed / samples) / meanCon : 0;
  var contrast = clamp(meanCon / 75, 0, 1) * (0.45 + 0.55 * consist); var devSum = 0; for (var i = 0; i < 4; i++) {
   var a = quad[(i + 3) % 4], b = quad[i], c = quad[(i + 1) % 4]; var cos = ((a.x - b.x) * (c.x - b.x) + (a.y - b.y) * (c.y - b.y)) /
        ((dist(a, b) || 1) * (dist(c, b) || 1)); devSum += Math.abs(Math.acos(clamp(cos, -1, 1)) * 180 / Math.PI - 90);
  } var sides = [dist(quad[0], quad[1]), dist(quad[1], quad[2]), dist(quad[2], quad[3]), dist(quad[3], quad[0])];
  var ratio = Math.min(Math.min(sides[0], sides[2]) / (Math.max(sides[0], sides[2]) || 1), Math.min(sides[1], sides[3]) / (Math.max(sides[1], sides[3]) || 1));
  var shape = 0.6 * clamp(1 - devSum / 4 / 65, 0, 1) + 0.4 * clamp(ratio / 0.45, 0, 1); var areaF = areaOf(quad) / (w * h);
  var areaS = areaF <= 0.03 ? 0 : areaF < 0.14 ? (areaF - 0.03) / 0.11 : areaF <= 0.92 ? 1 : clamp(1 - (areaF - 0.92) / 0.08 * 0.6, 0.4, 1);
  var borderF = 1 - 0.55 * Math.max(0, border / samples - 0.30) / 0.70; var base = 0.45 * edge + 0.35 * contrast + 0.20 * shape;
  return { confidence: clamp(base * (0.5 + 0.5 * areaS) * borderF, 0, 1), edge: edge, meanCon: meanCon, areaF: areaF, minEdge: minEdge, minCon: minCon };
 } function fallback(w, h) { var ix = w * 0.07, iy = h * 0.07; return [{ x: ix, y: iy }, { x: w - 1 - ix, y: iy }, { x: w - 1 - ix, y: h - 1 - iy }, { x: ix, y: h - 1 - iy }];
 } function detect(img, opts) { check(img); opts = opts || {}; var flagAt = typeof opts.flagBelow === "number" ? opts.flagBelow : 0.70;
  var small = downGray(img, opts.maxDim || 512); var w = small.w, h = small.h, gray = blur(small.g, w, h), i, mean = 0, varSum = 0;
  for (i = 0; i < gray.length; i++) { mean += gray[i]; varSum += gray[i] * gray[i]; }
  mean /= gray.length; if (Math.sqrt(Math.max(0, varSum / gray.length - mean * mean)) < 5)
   return { corners: fallback(img.width, img.height), confidence: 0.05, flagged: true, reason: "nearly uniform image — no document edge; place corners manually" };
  var grad = gradMag(gray, w, h), thr = otsu(gray), bSum = 0, bN = 0;
  for (i = 0; i < gray.length; i++) if (gray[i] > thr) { bSum += gray[i]; bN++; } var midThr = thr + ((bN ? bSum / bN : 255) - thr) * 0.45;
  function maskOf(a, t, above) { var m = new Uint8Array(w * h);
   for (var j = 0; j < m.length; j++) m[j] = (above ? a[j] > t : a[j] <= t) ? 1 : 0; return m;
  } // bright page / page core / dark page / strong-edge loop (rescues
  // page+desk merges and shadow-split pages: outline exists if masks fail)
  var masks = [maskOf(gray, thr, 1), maskOf(gray, midThr, 1), maskOf(gray, thr, 0),
               dilate(dilate(maskOf(grad, 55, 1), w, h), w, h)]; var cands = [], kept = []; masks.forEach(function (m) { maskQuads(m, w, h, cands); }); cands.forEach(function (q) {
   if (!kept.some(function (u) { return q.every(function (p, j) { return dist(p, u[j]) < Math.max(w, h) * 0.015; });
   })) kept.push(q);
  }); if (!kept.length) return { corners: fallback(img.width, img.height), confidence: 0.08, flagged: true, reason: "no document outline found; place corners manually" };
  // Pre-score cheaply, refine only the best few. Selection slightly favours
  // the larger sheet so an inner rectangle (photo/table) cannot win.
  function selOf(s) { return s.confidence + 0.04 * Math.min(s.areaF, 0.9); } var ranked = kept.map(function (q) { return { quad: q, sel: selOf(score(q, gray, grad, w, h)) };
  }).sort(function (a, b) { return b.sel - a.sel; }).slice(0, 5); var radius = clamp(Math.round(Math.max(w, h) * 0.022), 5, 14), best = null; ranked.forEach(function (r) {
   var refined = refine(refine(r.quad, grad, w, h, radius), grad, w, h, Math.max(3, radius >> 1)); var sc2 = score(refined, gray, grad, w, h), sel = selOf(sc2);
   if (!best || sel > best.sel) best = { quad: refined, score: sc2, sel: sel };
  }); var corners = order(best.quad).map(function (p) { return { x: clamp(p.x * small.sx, 0, img.width - 1), y: clamp(p.y * small.sy, 0, img.height - 1) };
  }); var conf = best.score.confidence; var flagged = conf < flagAt || best.score.edge < 0.32 || best.score.meanCon < 18 || best.score.minCon < 14 || best.score.minEdge < 0.20;
  var reason = !flagged ? "document edges detected" : best.score.meanCon < 18 ? "page barely contrasts with surface (white-on-white/glare?); check corners" :
   best.score.edge < 0.32 ? "weak/broken page edges; check corners" : "detection uncertain; check corners";
  return { corners: corners, confidence: Math.round(conf * 1000) / 1000, flagged: flagged, reason: reason };
 }
 function solve(A, b) { // Gaussian elimination
  var n = b.length, i, j, k; for (i = 0; i < n; i++) { var piv = i; for (k = i + 1; k < n; k++) if (Math.abs(A[k][i]) > Math.abs(A[piv][i])) piv = k;
   if (Math.abs(A[piv][i]) < 1e-12) throw new Error("degenerate quadrilateral"); var tmp = A[i]; A[i] = A[piv]; A[piv] = tmp;
   var tb = b[i]; b[i] = b[piv]; b[piv] = tb; for (k = i + 1; k < n; k++) { var f = A[k][i] / A[i][i]; for (j = i; j < n; j++) A[k][j] -= f * A[i][j]; b[k] -= f * b[i];
   }
  } var x = new Array(n); for (i = n - 1; i >= 0; i--) { var s = b[i]; for (j = i + 1; j < n; j++) s -= A[i][j] * x[j]; x[i] = s / A[i][i];
  } return x;
 } function warp(img, corners, outW, outH) { check(img); if (!isConvex(corners))
   throw new Error("corners must be a convex quad (TL,TR,BR,BL)"); outW = Math.round(outW); outH = Math.round(outH);
  if (!(outW > 0) || !(outH > 0)) throw new TypeError("bad output size");
  var src = [[0, 0], [outW - 1, 0], [outW - 1, outH - 1], [0, outH - 1]], A = [], b = []; for (var i = 0; i < 4; i++) {
   var x = src[i][0], y = src[i][1], u = corners[i].x, v = corners[i].y; A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u);
   A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v);
  } var m = solve(A, b), out = blank(outW, outH), d = img.data, od = out.data; var W = img.width, Wm = W - 1, Hm = img.height - 1;
  for (var oy = 0; oy < outH; oy++) { var nx = m[1] * oy + m[2], ny = m[4] * oy + m[5], den = m[7] * oy + 1; var oi = oy * outW * 4;
   for (var ox = 0; ox < outW; ox++, oi += 4) { var inv = 1 / den, sx = nx * inv, sy = ny * inv; nx += m[0]; ny += m[3]; den += m[6];
    sx = sx < 0 ? 0 : sx > Wm ? Wm : sx; sy = sy < 0 ? 0 : sy > Hm ? Hm : sy; var x0 = sx | 0, y0 = sy | 0;
    var x1 = x0 < Wm ? x0 + 1 : x0, y1 = y0 < Hm ? y0 + 1 : y0; var fx = sx - x0, fy = sy - y0;
    var p0 = (1 - fx) * (1 - fy), p1 = fx * (1 - fy), p2 = (1 - fx) * fy, p3 = fx * fy;
    var a0 = (y0 * W + x0) * 4, a1 = (y0 * W + x1) * 4; var a2 = (y1 * W + x0) * 4, a3 = (y1 * W + x1) * 4;
    od[oi]     = d[a0]     * p0 + d[a1]     * p1 + d[a2]     * p2 + d[a3]     * p3;
    od[oi + 1] = d[a0 + 1] * p0 + d[a1 + 1] * p1 + d[a2 + 1] * p2 + d[a3 + 1] * p3;
    od[oi + 2] = d[a0 + 2] * p0 + d[a1 + 2] * p1 + d[a2 + 2] * p2 + d[a3 + 2] * p3;
    od[oi + 3] = d[a0 + 3] * p0 + d[a1 + 3] * p1 + d[a2 + 3] * p2 + d[a3 + 3] * p3;
   }
  } return out;
 } function grayOf(img) { var n = img.width * img.height, g = new Float32Array(n), d = img.data; for (var i = 0; i < n; i++) {
   var k = i * 4; g[i] = 0.299 * d[k] + 0.587 * d[k + 1] + 0.114 * d[k + 2];
  } return g;
 } function fColour(img) { var w = img.width, h = img.height, d = img.data, out = blank(w, h), od = out.data;
  var sr = 0, sg = 0, sb = 0, n = 0, i, k, lums = [], step = Math.max(1, (w * h / 60000) | 0);
  for (i = 0; i < w * h; i++) { // white-balance from bright (paper) px
   k = i * 4; var lum = 0.299 * d[k] + 0.587 * d[k + 1] + 0.114 * d[k + 2];
   if (lum > 170) { sr += d[k]; sg += d[k + 1]; sb += d[k + 2]; n++; } if (i % step === 0) lums.push(lum);
  } var gr = 1, gg = 1, gb = 1; if (n > 50) { var mr = sr / n, mg = sg / n, mb = sb / n, target = (mr + mg + mb) / 3;
   gr = clamp(target / (mr || 1), 0.86, 1.16); gg = clamp(target / (mg || 1), 0.86, 1.16); gb = clamp(target / (mb || 1), 0.86, 1.16);
  } lums.sort(function (a, b) { return a - b; });
  var lo = lums[(0.01 * lums.length) | 0], hi = lums[(0.99 * (lums.length - 1)) | 0];
  var gain = hi > lo + 20 ? clamp(245 / (hi - lo), 1, 1.45) : 1;
  gain = 1 + (gain - 1) * 0.75; // keep mild
  var offset = -lo * gain + (gain > 1 ? 4 : 0); for (i = 0; i < w * h; i++) { k = i * 4; var r = d[k] * gr * gain + offset;
   var g2 = d[k + 1] * gg * gain + offset, b2 = d[k + 2] * gb * gain + offset; var lum2 = 0.299 * r + 0.587 * g2 + 0.114 * b2;
   od[k] = lum2 + (r - lum2) * 1.07; od[k + 1] = lum2 + (g2 - lum2) * 1.07; od[k + 2] = lum2 + (b2 - lum2) * 1.07; od[k + 3] = d[k + 3];
  } return out;
 }
 function fClean(img) { // divide out illumination estimate
  var w = img.width, h = img.height, gray = grayOf(img); var f = Math.max(4, Math.round(Math.min(w, h) / 48));
  var bw = Math.max(4, Math.ceil(w / f)), bh = Math.max(4, Math.ceil(h / f)); var small = new Float32Array(bw * bh);
  for (var by = 0; by < bh; by++) for (var bx = 0; bx < bw; bx++) { var sum = 0, n = 0; for (var y = by * f; y < Math.min(h, (by + 1) * f); y += 2)
    for (var x = bx * f; x < Math.min(w, (bx + 1) * f); x += 2) { sum += gray[y * w + x]; n++; } small[by * bw + bx] = n ? sum / n : 255;
  } var bgArr = blur(blur(small, bw, bh), bw, bh); var out = blank(w, h), od = out.data; for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
   var bg = sample(bgArr, bw, bh, (x + 0.5) / f - 0.5, (y + 0.5) / f - 0.5);
   var v = clamp((gray[y * w + x] / Math.max(bg, 24) * 246 - 18) * 1.06, 0, 255); var k = (y * w + x) * 4; od[k] = od[k + 1] = od[k + 2] = v; od[k + 3] = 255;
  } return out;
 }
 function fBW(img) { // Sauvola via integral images
  var w = img.width, h = img.height, gray = grayOf(img), iw = w + 1;
  var sum = new Float64Array(iw * (h + 1)), sq = new Float64Array(iw * (h + 1)); for (var y = 0; y < h; y++) { var rSum = 0, rSq = 0;
   for (var x = 0; x < w; x++) { var v = gray[y * w + x]; rSum += v; rSq += v * v; sum[(y + 1) * iw + x + 1] = sum[y * iw + x + 1] + rSum;
    sq[(y + 1) * iw + x + 1] = sq[y * iw + x + 1] + rSq;
   }
  } function rect(t, x0, y0, x1, y1) { return t[y1 * iw + x1] - t[y0 * iw + x1] - t[y1 * iw + x0] + t[y0 * iw + x0];
  } var half = clamp(Math.round(Math.min(w, h) / 18) | 1, 21, 121) >> 1; var out = blank(w, h), od = out.data;
  for (y = 0; y < h; y++) for (x = 0; x < w; x++) { var x0 = Math.max(0, x - half), x1 = Math.min(w, x + half + 1);
   var y0 = Math.max(0, y - half), y1 = Math.min(h, y + half + 1); var n = (x1 - x0) * (y1 - y0), mean = rect(sum, x0, y0, x1, y1) / n;
   var std = Math.sqrt(Math.max(0, rect(sq, x0, y0, x1, y1) / n - mean * mean)); var thr = mean * (1 + 0.20 * (std / 128 - 1));
   var k = (y * w + x) * 4, bw = gray[y * w + x] > thr ? 255 : 0; od[k] = od[k + 1] = od[k + 2] = bw; od[k + 3] = 255;
  } return out;
 } function fBoard(img) { // whiteboard: background to white, marker colours deepened
  var w = img.width, h = img.height, src = img.data, out = blank(w, h), od = out.data;
  for (var i = 0; i < w * h; i++) { var k = i * 4;
   var boost = function (v) { var t = clamp((v - 40) * 1.45, 0, 255); return t > 225 ? 255 : t; };
   var r = boost(src[k]), g = boost(src[k + 1]), b = boost(src[k + 2]);
   var lum = 0.299 * r + 0.587 * g + 0.114 * b, sat = 1.35;
   od[k] = clamp(lum + (r - lum) * sat, 0, 255); od[k + 1] = clamp(lum + (g - lum) * sat, 0, 255);
   od[k + 2] = clamp(lum + (b - lum) * sat, 0, 255); od[k + 3] = 255; }
  return out;
 }
 function fPhoto(img) { // photo: gentle contrast + saturation, no paper whitening
  var w = img.width, h = img.height, src = img.data, out = blank(w, h), od = out.data;
  for (var i = 0; i < w * h; i++) { var k = i * 4;
   var c = function (v) { return clamp((v - 128) * 1.08 + 132, 0, 255); };
   var r = c(src[k]), g = c(src[k + 1]), b = c(src[k + 2]);
   var lum = 0.299 * r + 0.587 * g + 0.114 * b, sat = 1.18;
   od[k] = clamp(lum + (r - lum) * sat, 0, 255); od[k + 1] = clamp(lum + (g - lum) * sat, 0, 255);
   od[k + 2] = clamp(lum + (b - lum) * sat, 0, 255); od[k + 3] = 255; }
  return out;
 }
 function filter(img, mode) { check(img); switch (mode) { case "original": return { data: new Uint8ClampedArray(img.data), width: img.width, height: img.height };
   case "colour": return fColour(img); case "clean": return fClean(img); case "bw": return fBW(img);
   case "board": return fBoard(img); case "photo": return fPhoto(img);
   default: throw new TypeError('unknown filter mode "' + mode + '"');
  }
 }
 function sharpen(img, amount) { // luminance unsharp mask
  check(img); var amt = clamp(typeof amount === "number" ? amount : 0.6, 0, 2);
  var w = img.width, h = img.height, d = img.data, gray = grayOf(img);
  var bl = blur(gray, w, h), out = blank(w, h), od = out.data;
  for (var i = 0; i < w * h; i++) { var delta = amt * (gray[i] - bl[i]), k = i * 4;
   od[k] = d[k] + delta; od[k + 1] = d[k + 1] + delta; od[k + 2] = d[k + 2] + delta; od[k + 3] = d[k + 3];
  } return out;
 } return { detectQuad: detect, warpPerspective: warp, applyFilter: filter, sharpen: sharpen,
   orderCorners: order, isConvexQuad: isConvex, quadArea: areaOf };
});
