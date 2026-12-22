#!/usr/bin/env node
/* Per-batch helper for translator agents (docs/I18N_DEPTH_HANDOFF.md section 7b).
   prep splits a batch into <=250-key slices under <WORK>/tmp/<lang>/, merge folds a
   translated slice into <WORK>/out/<lang>/<batch>.json, verify applies the same
   checks as generate-i18n-depth.js build. */
"use strict";
const fs = require("fs");
const os = require("os");
const path = require("path");

const WORK = process.env.STACKPILE_DEPTH_SRC ||
  path.join(process.env.HOME || process.env.USERPROFILE || os.homedir(), "workspace", "stackpile-depth-i18n-src");

const SCRIPT_RE = {
  ar: /[\u0600-\u06ff]/,
  ja: /[\u3040-\u30ff\u4e00-\u9fff]/,
  ko: /[\uac00-\ud7af]/,
  ru: /[\u0400-\u04ff]/,
  uk: /[\u0400-\u04ff]/,
  zh: /[\u4e00-\u9fff]/,
};

function numbersOf(s) {
  return s.match(/\d+(?:[.,]\d+)*/g) || [];
}

function validate(lang, en, tr) {
  if (typeof tr !== "string" || !tr.trim()) return "empty";
  if (/[<>]/.test(tr) && !/[<>]/.test(en)) return "html";
  const ratio = tr.length / Math.max(1, en.length);
  if (en.length > 24 && (ratio < 0.2 || ratio > 5)) return "length";
  for (const n of numbersOf(en)) {
    if (tr.indexOf(n) < 0) return "number:" + n;
  }
  if (SCRIPT_RE[lang] && en.split(/\s+/).length >= 3 && !SCRIPT_RE[lang].test(tr)) return "script";
  if (en.split(/\s+/).length >= 6 && tr.trim() === en.trim()) return "untranslated";
  const qEn = (en.match(/[“”"]/g) || []).length;
  if (qEn >= 2 && !/[“”"«»「」『』„‟‹›']/.test(tr)) return "quotes";
  return null;
}

function batchFile(batch) {
  const name = batch.endsWith(".json") ? batch : batch + ".json";
  return path.join(WORK, "batches", name);
}

function outFile(lang, batch) {
  const name = batch.endsWith(".json") ? batch : batch + ".json";
  return path.join(WORK, "out", lang, name);
}

const [cmd, ...args] = process.argv.slice(2);

if (cmd === "info") {
  for (const b of args) {
    const data = JSON.parse(fs.readFileSync(batchFile(b), "utf8"));
    const keys = Object.keys(data);
    const step = 220;
    const slices = [];
    for (let i = 0; i < keys.length; i += step) {
      slices.push([i, Math.min(i + step, keys.length)]);
    }
    console.log(JSON.stringify({ batch: b, totalKeys: keys.length, slices }));
  }
} else if (cmd === "prep") {
  const [lang, batch] = args;
  const base = batch.replace(/\.json$/, "");
  const data = JSON.parse(fs.readFileSync(batchFile(batch), "utf8"));
  const keys = Object.keys(data);
  const tmpDir = path.join(WORK, "tmp", lang);
  fs.mkdirSync(tmpDir, { recursive: true });
  const step = Math.ceil(keys.length / Math.max(1, Math.ceil(keys.length / 250)));
  const files = [];
  for (let i = 0; i < keys.length; i += step) {
    const sub = {};
    for (const k of keys.slice(i, i + step)) sub[k] = data[k];
    const fp = path.join(tmpDir, `src_${base}_${i}.json`);
    fs.writeFileSync(fp, JSON.stringify(sub, null, 1), "utf8");
    files.push(fp);
  }
  console.log(JSON.stringify({ batch, totalKeys: keys.length, sliceFiles: files }));
} else if (cmd === "slice") {
  const [batch, startStr, endStr, outPath] = args;
  const data = JSON.parse(fs.readFileSync(batchFile(batch), "utf8"));
  const keys = Object.keys(data);
  const start = Number(startStr || 0);
  const end = endStr !== undefined ? Number(endStr) : keys.length;
  const sub = {};
  for (const k of keys.slice(start, end)) sub[k] = data[k];
  const txt = JSON.stringify(sub, null, 1);
  if (outPath) {
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, txt, "utf8");
    console.log(`Wrote ${Object.keys(sub).length} keys to ${outPath}`);
  } else {
    console.log(txt);
  }
} else if (cmd === "merge") {
  const [lang, batch, partPath] = args;
  const src = JSON.parse(fs.readFileSync(batchFile(batch), "utf8"));
  const part = JSON.parse(fs.readFileSync(partPath, "utf8"));
  const dest = outFile(lang, batch);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const cur = fs.existsSync(dest) ? JSON.parse(fs.readFileSync(dest, "utf8")) : {};
  let added = 0;
  for (const [k, v] of Object.entries(part)) {
    if (src[k] !== undefined) {
      cur[k] = v;
      added++;
    }
  }
  fs.writeFileSync(dest, JSON.stringify(cur, null, 1));
  try { fs.unlinkSync(partPath); } catch (_) {}
  console.log(`Merged ${added} keys into ${dest} (now ${Object.keys(cur).length}/${Object.keys(src).length})`);
} else if (cmd === "verify") {
  const [lang, ...batches] = args;
  let allOk = true;
  for (const batch of batches) {
    const src = JSON.parse(fs.readFileSync(batchFile(batch), "utf8"));
    const dest = outFile(lang, batch);
    if (!fs.existsSync(dest)) {
      console.error(`FAIL ${batch}: output file missing (${dest})`);
      allOk = false;
      continue;
    }
    const out = JSON.parse(fs.readFileSync(dest, "utf8"));
    // Strip any accidental extra keys not in src
    let stripped = 0;
    for (const k of Object.keys(out)) {
      if (src[k] === undefined) {
        delete out[k];
        stripped++;
      }
    }
    if (stripped > 0) fs.writeFileSync(dest, JSON.stringify(out, null, 1));

    const missing = [];
    const invalid = [];
    for (const [k, en] of Object.entries(src)) {
      if (out[k] === undefined) {
        missing.push({ key: k, en });
      } else {
        const why = validate(lang, en, out[k]);
        if (why) invalid.push({ key: k, why, en, tr: out[k] });
      }
    }
    if (missing.length === 0 && invalid.length === 0) {
      console.log(`PASS ${batch}: ${Object.keys(src).length}/${Object.keys(src).length} valid`);
    } else {
      allOk = false;
      console.error(`FAIL ${batch}: missing=${missing.length}, invalid=${invalid.length}`);
      if (missing.length) console.error("Missing keys (up to 25):", JSON.stringify(missing.slice(0, 25), null, 1));
      if (invalid.length) console.error("Invalid keys (up to 25):", JSON.stringify(invalid.slice(0, 25), null, 1));
    }
  }
  process.exit(allOk ? 0 : 1);
} else {
  console.error("Usage: i18n-depth-batch-helper.js info <batch...> | prep <lang> <batch> | slice <batch> <start> <end> [outFile] | merge <lang> <batch> <partFile> | verify <lang> <batch...>");
  process.exit(1);
}
