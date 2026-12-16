/**
 * Honest sitemap lastmod: date only moves when content hash changes.
 * Shared by English and i18n sitemap generators so a rebuild that does
 * not change a URL's content keeps the same lastmod (Google ignores
 * lastmod when every URL is stamped "today" on every generate).
 */
const fs = require("fs");
const crypto = require("crypto");
const path = require("path");

const ROOT = path.join(__dirname, "..");

function createLastmod(statePath) {
  let state = {};
  try { state = JSON.parse(fs.readFileSync(statePath, "utf8")); } catch (e) {}
  const today = new Date().toISOString().slice(0, 10);
  const dirty = { n: 0 };
  function hash(parts) {
    return crypto.createHash("sha1").update(parts.join("\0")).digest("hex").slice(0, 12);
  }
  function lastmodFor(key, parts) {
    const h = hash(parts.map((p) => (p == null ? "" : String(p))));
    const prev = state[key];
    if (prev && prev.h === h) return prev.d;
    state[key] = { h, d: today };
    dirty.n++;
    return today;
  }
  function save(force) {
    if (!force && !dirty.n) return;
    fs.mkdirSync(path.dirname(statePath), { recursive: true });
    fs.writeFileSync(statePath, JSON.stringify(state));
    dirty.n = 0;
  }
  return { lastmodFor, save, today, state };
}

const EN_STATE = path.join(__dirname, "sitemap-state.json");
const I18N_STATE = path.join(__dirname, "sitemap-i18n-state.json");

module.exports = {
  createLastmod,
  EN_STATE,
  I18N_STATE,
  ROOT,
};
