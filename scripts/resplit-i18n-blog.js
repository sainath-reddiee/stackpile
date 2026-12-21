/* Losslessly re-split existing assets/i18n-blog/<lang>-*.json packs into N
 * smaller sorted-slug part files per locale (default 64, ~20 articles /
 * ~140-200KB per part) without touching scripts/generate-i18n-blog.js.
 * Afterwards run node scripts/add-i18n-blog-ranges.js (invoked automatically
 * below) and verify every [title, desc, body] tuple byte-for-byte.
 *
 * Usage: node scripts/resplit-i18n-blog.js [partsPerLocale=64]
 */
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const TARGET_PARTS = Number(process.argv[2] || 64);
if (!Number.isInteger(TARGET_PARTS) || TARGET_PARTS < 1 || TARGET_PARTS > 512) {
  throw new Error("Invalid partsPerLocale: " + process.argv[2]);
}

const ROOT = path.join(__dirname, "..");
const DIR = path.join(ROOT, "assets", "i18n-blog");

const manifests = fs
  .readdirSync(DIR)
  .filter((fn) => /^[a-z]{2}\.json$/.test(fn))
  .sort();

if (manifests.length === 0) {
  throw new Error("No <lang>.json manifests found in " + DIR);
}

const snapshotBefore = new Map(); // lang -> Map<slug, serializedTuple>

for (const fn of manifests) {
  const manPath = path.join(DIR, fn);
  const man = JSON.parse(fs.readFileSync(manPath, "utf8"));
  const lang = man.lang || fn.slice(0, 2);
  const merged = new Map();

  if (man.parts && Array.isArray(man.parts)) {
    for (const part of man.parts) {
      const pData = JSON.parse(fs.readFileSync(path.join(DIR, part), "utf8"));
      for (const [slug, tuple] of Object.entries(pData.articles || {})) {
        if (merged.has(slug)) {
          throw new Error(lang + ": duplicate slug across parts: " + slug);
        }
        merged.set(slug, tuple);
      }
    }
  } else if (man.articles) {
    for (const [slug, tuple] of Object.entries(man.articles)) {
      merged.set(slug, tuple);
    }
  } else {
    throw new Error(fn + ": manifest has neither parts nor articles");
  }

  if (merged.size !== man.count) {
    throw new Error(fn + ": loaded " + merged.size + " articles, expected " + man.count);
  }

  const serialized = new Map();
  for (const [slug, tuple] of merged.entries()) {
    serialized.set(slug, JSON.stringify(tuple));
  }
  snapshotBefore.set(lang, serialized);

  const sortedSlugs = [...merged.keys()].sort();
  const total = sortedSlugs.length;
  const nParts = Math.min(TARGET_PARTS, total);
  const newParts = [];

  for (let i = 0; i < nParts; i++) {
    const start = Math.floor((i * total) / nParts);
    const end = Math.floor(((i + 1) * total) / nParts);
    const articles = {};
    for (let j = start; j < end; j++) {
      const s = sortedSlugs[j];
      articles[s] = merged.get(s);
    }
    const partName = lang + "-" + (i + 1) + ".json";
    newParts.push(partName);
    fs.writeFileSync(
      path.join(DIR, partName),
      JSON.stringify({ v: 1, lang, articles }),
      "utf8"
    );
  }

  // Remove any leftover higher-numbered part files for this locale
  const prefix = lang + "-";
  const keep = new Set(newParts);
  for (const existing of fs.readdirSync(DIR)) {
    if (
      existing.startsWith(prefix) &&
      /^[a-z]{2}-\d+\.json$/.test(existing) &&
      !keep.has(existing)
    ) {
      fs.unlinkSync(path.join(DIR, existing));
    }
  }

  const nextMan = {
    v: 3,
    lang,
    parts: newParts,
    count: total,
  };
  fs.writeFileSync(manPath, JSON.stringify(nextMan), "utf8");
}

// Populate and validate v3 sorted slug ranges via the canonical range builder
execFileSync(process.execPath, [path.join(__dirname, "add-i18n-blog-ranges.js")], {
  stdio: "inherit",
});

// Byte-for-byte verification across all locales and parts
let verifiedArticles = 0;
let totalBytes = 0;
let maxBytes = 0;
let maxPart = "";
let partCount = 0;

for (const fn of manifests) {
  const man = JSON.parse(fs.readFileSync(path.join(DIR, fn), "utf8"));
  const lang = man.lang;
  const expected = snapshotBefore.get(lang);
  if (!Array.isArray(man.ranges) || man.ranges.length !== man.parts.length) {
    throw new Error(fn + ": ranges missing or length mismatch after rebuild");
  }
  const seen = new Map();
  for (const part of man.parts) {
    const pPath = path.join(DIR, part);
    const buf = fs.readFileSync(pPath);
    partCount++;
    totalBytes += buf.length;
    if (buf.length > maxBytes) {
      maxBytes = buf.length;
      maxPart = part;
    }
    const pData = JSON.parse(buf.toString("utf8"));
    for (const [slug, tuple] of Object.entries(pData.articles || {})) {
      seen.set(slug, JSON.stringify(tuple));
    }
  }
  if (seen.size !== expected.size) {
    throw new Error(lang + ": post-split count " + seen.size + " != " + expected.size);
  }
  for (const [slug, expJson] of expected.entries()) {
    const gotJson = seen.get(slug);
    if (gotJson !== expJson) {
      throw new Error(lang + "/" + slug + ": article tuple drifted during split");
    }
    verifiedArticles++;
  }
}

console.log(
  "Verified " +
    verifiedArticles +
    " articles across " +
    manifests.length +
    " locales (" +
    partCount +
    " parts; avg " +
    (totalBytes / partCount / 1024).toFixed(1) +
    " KB, max " +
    (maxBytes / 1024).toFixed(1) +
    " KB in " +
    maxPart +
    ")"
);
