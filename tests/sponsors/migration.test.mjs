import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

let DatabaseSync = null;
try { ({ DatabaseSync } = await import("node:sqlite")); } catch { /* skipped below */ }

const MIG = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "migrations");
const sql = (f) => readFileSync(join(MIG, f), "utf8");

describe("0002_sponsor_positions migration", { skip: DatabaseSync ? false : "node:sqlite unavailable" }, () => {
  test("legacy slot ids become position 1 and the double-booking key survives", () => {
    const db = new DatabaseSync(":memory:");
    db.exec("PRAGMA foreign_keys = ON");
    db.exec(sql("0001_sponsors.sql"));

    // Use the real column list so the test follows the 0001 schema.
    const insert = (id, slot) => {
      const row = {};
      for (const c of db.prepare("PRAGMA table_info(bookings)").all()) {
        if (c.name === "id") row[c.name] = id;
        else if (c.name === "slot_id") row[c.name] = slot;
        else if (c.name === "status") row[c.name] = "pending_payment";
        else if (c.name === "duration_days") row[c.name] = 30;
        else if (c.name.includes("date") || c.name.endsWith("_at")) row[c.name] = "2026-12-20";
        else if (c.notnull && c.dflt_value == null) row[c.name] = "x";
      }
      const keys = Object.keys(row);
      db.prepare(`INSERT INTO bookings (${keys.join(",")}) VALUES (${keys.map(() => "?").join(",")})`).run(...keys.map((k) => row[k]));
    };
    insert("b1", "home-strip");
    insert("b2", "guide-category");
    db.prepare("INSERT INTO reservation_days (slot_id, day, booking_id) VALUES (?,?,?)").run("home-strip", "2026-12-20", "b1");
    db.prepare("INSERT INTO reservation_days (slot_id, day, booking_id) VALUES (?,?,?)").run("guide-category", "2026-12-21", "b2");

    db.exec(sql("0002_sponsor_positions.sql"));

    const slots = db.prepare("SELECT id, slot_id FROM bookings ORDER BY id").all();
    assert.deepEqual(slots.map((r) => r.slot_id), ["home-strip-1", "guide-category-1"]);
    const days = db.prepare("SELECT slot_id, day FROM reservation_days ORDER BY day").all();
    assert.deepEqual(days.map((r) => r.slot_id), ["home-strip-1", "guide-category-1"]);

    // New positions are now allowed, and the same position/day still cannot be sold twice.
    db.prepare("INSERT INTO reservation_days (slot_id, day, booking_id) VALUES (?,?,?)").run("home-strip-2", "2026-12-20", "b1");
    assert.throws(() =>
      db.prepare("INSERT INTO reservation_days (slot_id, day, booking_id) VALUES (?,?,?)").run("home-strip-1", "2026-12-20", "b2"));
    assert.equal(db.prepare("PRAGMA foreign_key_check").all().length, 0);
    db.close();
  });
});
