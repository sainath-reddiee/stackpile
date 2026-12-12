/**
 * IndexNow submission (Bing/Yandex/Naver/Seznam/Yep; Google does not
 * participate). Usage:
 *   node scripts/indexnow-ping.js --dry-run          list what would send
 *   node scripts/indexnow-ping.js --submit           priority URLs only
 *   node scripts/indexnow-ping.js --submit --all     every sitemap URL
 *   node scripts/indexnow-ping.js --submit /tool/pdf-merge /pdf
 * Key file: the <32-hex>.txt at repo root (served at stackpile.dev/<key>.txt).
 * Verifies the key is live before submitting; batches of 2,000.
 */
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..");
const ORIGIN = "https://stackpile.dev";
const HOST = "stackpile.dev";
const keyFile = fs.readdirSync(ROOT).find((f) => /^[0-9a-f]{32}\.txt$/.test(f));
if (!keyFile) { console.error("No IndexNow key file at repo root"); process.exit(1); }
const key = fs.readFileSync(path.join(ROOT, keyFile), "utf8").trim();
const args = process.argv.slice(2);
const submit = args.includes("--submit");
const all = args.includes("--all");
const explicit = args.filter((a) => a.startsWith("/"));
function sitemapUrls() {
  const urls = [];
  for (const f of ["sitemap-pages.xml", "sitemap-tools.xml", "sitemap-blog.xml"]) {
    const p = path.join(ROOT, f);
    if (!fs.existsSync(p)) continue;
    for (const m of fs.readFileSync(p, "utf8").matchAll(/<loc>([^<]+)<\/loc>/g)) urls.push(m[1]);
  }
  return urls;
}
const PRIORITY = ["/", "/pdf", "/tool/scan-pdf", "/tool/pdf-merge", "/tool/pdf-compress",
  "/tool/pdf-split", "/data-engineering", "/tool/dbt-manifest-lineage", "/blog",
  "/blog/vs-ilovepdf", "/blog/vs-smallpdf", "/blog/vs-sejda", "/categories"];
const urls = explicit.length ? explicit.map((p) => ORIGIN + p)
  : all ? sitemapUrls() : PRIORITY.map((p) => ORIGIN + p);
(async () => {
  console.log(urls.length, "URLs;", submit ? "submitting" : "dry run (pass --submit)");
  if (!submit) { console.log(urls.slice(0, 20).join("\n")); return; }
  const live = await (await fetch(ORIGIN + "/" + keyFile)).text();
  if (live.trim() !== key) { console.error("Key file not live yet at", ORIGIN + "/" + keyFile); process.exit(1); }
  for (let i = 0; i < urls.length; i += 2000) {
    const batch = urls.slice(i, i + 2000);
    const res = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST", headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host: HOST, key, keyLocation: ORIGIN + "/" + keyFile, urlList: batch }),
    });
    console.log("batch", i / 2000 + 1, batch.length, "URLs -> HTTP", res.status);
    if (![200, 202].includes(res.status)) { console.error(await res.text()); process.exit(1); }
  }
})();
