import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { readFileSync } from "node:fs";
import { makeFakeD1, isoToday, ROOT } from "./helpers.mjs";
import { join } from "node:path";
import { createPendingBooking, ensureSchema, getInventory, inventoryFor } from "../../functions/_lib/sponsors/db.js";
import { capacityFor, TOTAL_CAPACITY, publicSlots } from "../../functions/_lib/sponsors/core.js";
import { publicSponsors } from "../../functions/_lib/sponsors/service.js";

function booking(id, slotId="home-tile") {
  const today = isoToday();
  return { id, slotId, durationDays: 30, startDate: today,
    endDate: new Date(Date.parse(today) + 29*86400000).toISOString().slice(0,10),
    brand: "B"+id, description: "d", link: "https://example.com", logo: "",
    name: "N", email: "a@example.com", note: "", priceCents: 4900,
    currency: "USD", ipHash: "x", expiresAt: new Date(Date.now()+3600000).toISOString() };
}
describe("sponsor capacity + inventory", () => {
  test("capacities total 10, public slots expose capacity", () => {
    assert.equal(capacityFor("home-tile"), 4);
    assert.equal(capacityFor("home-strip"), 2);
    assert.equal(TOTAL_CAPACITY, 10);
    assert.equal(publicSlots(true).find(s=>s.id==="home-tile").capacity, 4);
  });
  test("5th home-tile booking same dates is rejected, 4 fit", async () => {
    const db = await makeFakeD1(); await ensureSchema(db);
    for (let i=1;i<=4;i++) await createPendingBooking(db, booking("b"+i));
    await assert.rejects(() => createPendingBooking(db, booking("b5")), /capacity|dates_unavailable/);
    const rows = await getInventory(db, isoToday());
    const inv = inventoryFor("home-tile", rows, isoToday());
    assert.equal(inv.capacity, 4); assert.equal(inv.pending, 4);
    assert.equal(inv.available, 0); assert.equal(inv.soldOut, true);
  });
  test("public API exposes inventory totals + per-slot", async () => {
    const db = await makeFakeD1(); await ensureSchema(db);
    await createPendingBooking(db, booking("only"));
    const res = await publicSponsors({ SPONSORS_DB: db });
    const data = await res.json();
    assert.equal(data.inventory.capacity, 10);
    const tile = data.slots.find(s=>s.id==="home-tile");
    assert.equal(tile.inventory.pending, 1);
    assert.equal(tile.inventory.available, 3);
  });
});

describe("sponsor visibility frontend", () => {
  const js = readFileSync(join(ROOT, "assets/js/sponsors.js"), "utf8");
  const html = readFileSync(join(ROOT, "index.html"), "utf8");
  const css = readFileSync(join(ROOT, "assets/css/recent-files.css"), "utf8");
  test("dedicated Sponsored section host + renderer + inventory line", () => {
    assert.ok(html.includes('id="spHomeSection"'));
    assert.ok(js.includes("renderHomeSection"));
    assert.ok(js.includes("sponsor slots taken"));
    assert.ok(css.includes(".sp-home-grid"));
  });
  test("tiles render all sponsors at grid start, no rows requirement", () => {
    assert.ok(js.includes("currentSponsors(\"home-tile\")"));
    assert.ok(!js.includes("hasRows"));
    assert.ok(css.includes(".mu-sponsor{order:0;"));
  });
  test("booking cards show taken/available/sold-out inventory", () => {
    assert.ok(js.includes("inventoryText"));
    assert.ok(js.includes("Sold out"));
  });
});
