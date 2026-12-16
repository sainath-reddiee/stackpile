/* Add sorted-slug ranges to i18n-blog manifests (v3).
   Parts hold articles in sorted-slug order; ranges[i] = [first,last]
   slug of parts[i], so edge/SPA loaders fetch ONE part and extract
   ONE article instead of merging the whole locale pack (Error 1102).
   Run after any pack rebuild: node scripts/add-i18n-blog-ranges.js */
const fs = require("fs");
const path = require("path");
const dir = path.join(__dirname, "..", "assets", "i18n-blog");
for (const fn of fs.readdirSync(dir)) {
  if (!/^[a-z]{2}\.json$/.test(fn)) continue;
  const man = JSON.parse(fs.readFileSync(path.join(dir, fn), "utf8"));
  if (!man.parts) continue;
  const ranges = [];
  let total = 0, prev = null;
  for (const part of man.parts) {
    const keys = Object.keys(
      JSON.parse(fs.readFileSync(path.join(dir, part), "utf8")).articles
    );
    const sorted = [...keys].sort();
    if (JSON.stringify(keys) !== JSON.stringify(sorted)) {
      throw new Error(fn + "/" + part + ": articles not in sorted-slug order");
    }
    if (prev && !(prev < keys[0])) throw new Error(fn + ": ranges overlap at " + part);
    prev = keys[keys.length - 1];
    total += keys.length;
    ranges.push([keys[0], keys[keys.length - 1]]);
  }
  if (total !== man.count) throw new Error(fn + ": count " + total + " != " + man.count);
  man.v = 3;
  man.ranges = ranges;
  fs.writeFileSync(path.join(dir, fn), JSON.stringify(man));
  console.log(fn, total, "articles,", ranges.length, "ranges");
}
