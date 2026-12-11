import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  ALIASES, loadCore, pick, refAddDays, refRange, toISODate,
} from "./helpers.mjs";

const core = await loadCore();
const addDaysFn = pick(core, ALIASES.addDays).value;
const dateRangeFn = pick(core, ALIASES.dateRange).value;

async function addDays(iso, n) {
  let r;
  try { r = await addDaysFn(iso, n); } catch { r = null; }
  if (toISODate(r)) return toISODate(r);
  // Alternative convention: Date object in.
  try { r = await addDaysFn(new Date(`${iso}T00:00:00Z`), n); } catch { r = null; }
  return toISODate(r);
}

let rangeForm = null;
/**
 * dateRange may take (start, durationDays) or (start, endDate). Detect from
 * a probe, but never let the fallback mask an off-by-one: if the duration
 * form returns an array of dates of the wrong length, that is the result
 * under test and the length assertions below will fail on it.
 */
async function dateRange(start, days) {
  const unwrap = (r) => {
    if (Array.isArray(r)) return r.map(toISODate);
    if (r && Array.isArray(r.days)) return r.days.map(toISODate);
    if (r && Array.isArray(r.dates)) return r.dates.map(toISODate);
    if (r && Array.isArray(r.range)) return r.range.map(toISODate);
    return null;
  };
  if (rangeForm === null) {
    let probe = null;
    try { probe = unwrap(await dateRangeFn("2027-01-01", 30)); } catch { /* fall through */ }
    if (probe && probe.length > 0 && probe.every(Boolean)) {
      rangeForm = "duration";
    } else {
      rangeForm = "end";
    }
  }
  const arg = rangeForm === "duration" ? days : refAddDays(start, days - 1);
  return unwrap(await dateRangeFn(start, arg));
}

describe("addDays", () => {
  const cases = [
    ["2027-01-01", 0, "2027-01-01"],
    ["2027-01-01", 1, "2027-01-02"],
    ["2027-01-31", 1, "2027-02-01"],   // month boundary
    ["2027-04-30", 1, "2027-05-01"],   // 30-day month
    ["2027-12-31", 1, "2028-01-01"],   // year boundary
    ["2028-02-28", 1, "2028-02-29"],   // leap year
    ["2028-02-29", 1, "2028-03-01"],
    ["2027-02-28", 1, "2027-03-01"],   // non-leap year
    ["2000-02-28", 1, "2000-02-29"],   // divisible-by-400 leap
    ["2100-02-28", 1, "2100-03-01"],   // divisible-by-100 non-leap
    ["2027-01-01", 29, "2027-01-30"],  // last day of a 30-day booking
    ["2027-01-01", 89, "2027-03-31"],  // last day of a 90-day booking
    ["2027-03-01", -1, "2027-02-28"],  // negative offset
    ["2028-03-01", -1, "2028-02-29"],
    ["2027-01-15", 365, "2028-01-15"],
  ];
  for (const [start, n, expected] of cases) {
    test(`addDays(${start}, ${n}) = ${expected}`, async () => {
      assert.equal(await addDays(start, n), expected);
    });
  }
});

describe("dateRange (reservation days)", () => {
  test("30-day booking reserves exactly 30 consecutive days from start", async () => {
    const days = await dateRange("2027-01-01", 30);
    assert.deepEqual(days, refRange("2027-01-01", 30));
    assert.equal(days[0], "2027-01-01");
    assert.equal(days.at(-1), "2027-01-30", "end date is the inclusive last live day");
    assert.equal(new Set(days).size, 30, "no duplicate reservation days");
  });

  test("90-day booking reserves exactly 90 consecutive days", async () => {
    const days = await dateRange("2027-01-01", 90);
    assert.deepEqual(days, refRange("2027-01-01", 90));
    assert.equal(days.at(-1), "2027-03-31");
  });

  test("range crosses month and year boundaries", async () => {
    assert.deepEqual(await dateRange("2027-12-15", 30), refRange("2027-12-15", 30));
    assert.equal((await dateRange("2027-12-15", 30)).at(-1), "2028-01-13");
  });

  test("range includes Feb 29 in a leap year and skips it otherwise", async () => {
    const leap = await dateRange("2028-02-01", 30);
    assert.ok(leap.includes("2028-02-29"));
    assert.equal(leap.at(-1), "2028-03-01");
    const plain = await dateRange("2027-02-01", 30);
    assert.ok(!plain.some((d) => d.endsWith("-02-29")));
    assert.equal(plain.at(-1), "2027-03-02");
  });

  test("back-to-back bookings share no day (next start = previous end + 1)", async () => {
    const first = await dateRange("2027-01-01", 30);
    const second = await dateRange(refAddDays(first.at(-1), 1), 30);
    assert.equal(second[0], "2027-01-31");
    assert.deepEqual(first.filter((d) => second.includes(d)), []);
  });

  test("overlapping bookings share the overlap days (double-booking surface)", async () => {
    const a = await dateRange("2027-01-01", 30);
    const b = await dateRange("2027-01-30", 30); // starts on a's last day
    assert.deepEqual(a.filter((d) => b.includes(d)), ["2027-01-30"]);
  });
});
