/**
 * Shared helpers for the sponsor contract tests.
 *
 * Contract under test (from the task brief, not from the implementation):
 *   - exactly 4 slots: home-strip, home-tile, tool-strip, guide-category
 *   - durations 30 / 90 days
 *   - USD prices: home-strip 79/199, home-tile 49/119,
 *                 tool-strip 99/249, guide-category 59/149
 *   - intake: brand, description, url, logoUrl, name, email, note,
 *             slotId, durationDays, startDate
 *   - checkout disabled unless env gates are present
 *   - D1 reservation_days prevents double-booking
 *   - Dodo webhook: Standard Webhooks signature + idempotency
 *   - paid -> pending approval, never auto-live
 *   - admin approve / reject / deactivate / refund; auto-expiry
 *
 * The backend pure module is expected at functions/_lib/sponsors/core.js.
 * Export names may vary, so every capability is resolved through aliases
 * and every return shape is normalised. When a capability cannot be found
 * the presence test in core-contract.test.mjs fails and lists the exports
 * that DO exist, instead of every suite cascading.
 *
 * No network, no Dodo account, no real D1, no real secrets are needed:
 * signatures are computed locally with a throwaway whsec_ secret and the
 * DB layer is exercised against in-memory SQLite (node:sqlite) behind a
 * D1-shaped adapter, using the repo's own migration SQL.
 */
import { createHmac } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
export const CORE_PATH = join(ROOT, "functions/_lib/sponsors/core.js");
export const DB_PATH = join(ROOT, "functions/_lib/sponsors/db.js");

export const EXPECTED_SLOTS = {
  "home-strip": { 30: 79, 90: 199 },
  "home-tile": { 30: 49, 90: 119 },
  "tool-strip": { 30: 99, 90: 249 },
  "guide-category": { 30: 59, 90: 149 },
};
export const SLOT_IDS = Object.keys(EXPECTED_SLOTS);
export const DURATIONS = [30, 90];

/* ------------------------------------------------------------ module load */

let corePromise = null;
/** Import core.js; fall back to merging sibling modules in the same dir. */
export function loadCore() {
  if (!corePromise) {
    corePromise = (async () => {
      const candidates = [];
      if (existsSync(CORE_PATH)) candidates.push(CORE_PATH);
      const dir = dirname(CORE_PATH);
      if (existsSync(dir)) {
        for (const name of readdirSync(dir).sort()) {
          if (name.endsWith(".js") && name !== "core.js") candidates.push(join(dir, name));
        }
      }
      const merged = {};
      const errors = [];
      let primary = null;
      for (const path of candidates) {
        try {
          const mod = await import(pathToFileURL(path).href);
          if (path === CORE_PATH) primary = mod;
          for (const [k, v] of Object.entries(mod)) if (!(k in merged)) merged[k] = v;
          if (mod.default && typeof mod.default === "object") {
            for (const [k, v] of Object.entries(mod.default)) if (!(k in merged)) merged[k] = v;
          }
        } catch (err) {
          errors.push(`${relative(ROOT, path)}: ${err && err.message}`);
        }
      }
      return {
        mod: primary || merged,
        merged,
        found: candidates.length > 0 && Object.keys(merged).length > 0,
        coreExists: existsSync(CORE_PATH),
        errors,
        exportNames: Object.keys(merged).sort(),
      };
    })();
  }
  return corePromise;
}

/** First export (from core.js first, then merged siblings) matching aliases. */
export function pick(core, aliases) {
  for (const name of aliases) {
    if (core.mod && core.mod[name] !== undefined) return { name, value: core.mod[name] };
  }
  for (const name of aliases) {
    if (core.merged && core.merged[name] !== undefined) return { name, value: core.merged[name] };
  }
  return { name: null, value: undefined };
}

export const ALIASES = {
  slots: ["SLOTS", "SPONSOR_SLOTS", "slots", "SLOT_DEFS", "PLACEMENTS"],
  validateBooking: ["validateBooking", "validateSponsorBooking", "validateIntake", "validate"],
  addDays: ["addDays", "addDaysToDate", "shiftDate"],
  dateRange: ["dateRange", "bookingDates", "reservationDates", "expandDateRange", "datesFor"],
  priceFor: ["priceFor", "getPrice", "priceCentsFor", "pricingFor", "slotPrice"],
  isCheckoutConfigured: [
    "isCheckoutConfigured", "checkoutConfigured", "isCheckoutEnabled",
    "checkoutEnabled", "checkoutConfig", "getCheckoutConfig",
  ],
  verifyDodoSignature: [
    "verifyDodoSignature", "verifyWebhookSignature", "verifySignature",
    "verifyDodoWebhook", "verifyStandardWebhook",
  ],
  parseDodoEvent: ["parseDodoEvent", "parseWebhookEvent", "normalizeDodoEvent", "parseEvent"],
  canTransition: ["canTransition", "isValidTransition", "canTransitionStatus", "isTransitionAllowed"],
};

export function missingCapabilities(core) {
  const missing = [];
  for (const key of ["slots", "validateBooking", "addDays", "dateRange", "priceFor",
                     "isCheckoutConfigured", "verifyDodoSignature"]) {
    if (pick(core, ALIASES[key]).value === undefined) missing.push(`${key} (${ALIASES[key].join("|")})`);
  }
  // parseDodoEvent / canTransition were specified with a slash: at least one.
  if (pick(core, ALIASES.parseDodoEvent).value === undefined &&
      pick(core, ALIASES.canTransition).value === undefined) {
    missing.push("parseDodoEvent|canTransition");
  }
  return missing;
}

/* ------------------------------------------------------------------ dates */

export function isoToday(offsetDays = 0) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

export function toISODate(v) {
  if (typeof v === "string") {
    const m = v.match(/^\d{4}-\d{2}-\d{2}/);
    return m ? m[0] : null;
  }
  if (v instanceof Date && !Number.isNaN(v.getTime())) return v.toISOString().slice(0, 10);
  if (typeof v === "number" && Number.isFinite(v)) return new Date(v).toISOString().slice(0, 10);
  return null;
}

/** Reference implementation (test-side oracle, UTC). */
export function refAddDays(iso, n) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}
export function refRange(start, days) {
  return Array.from({ length: days }, (_, i) => refAddDays(start, i));
}

/* ------------------------------------------------------------- validation */

export function validIntake(overrides = {}) {
  return {
    brand: "Acme Analytics",
    description: "Warehouse cost reports for data teams.",
    url: "https://acme.example.com/product",
    logoUrl: "https://acme.example.com/logo.png",
    name: "Ada Sponsor",
    email: "ada@acme.example.com",
    note: "Please invoice the marketing team.",
    slotId: "home-strip-1",
    durationDays: 30,
    startDate: isoToday(14),
    ...overrides,
  };
}

function normaliseValidation(result) {
  if (typeof result === "boolean") return { ok: result, errors: {}, value: null };
  if (Array.isArray(result)) {
    return { ok: result.length === 0, errors: { _: result }, value: null };
  }
  if (result && typeof result === "object") {
    const errors = result.errors ?? result.error ?? {};
    let ok = result.ok ?? result.valid ?? result.success;
    if (ok === undefined) {
      ok = Array.isArray(errors) ? errors.length === 0 : Object.keys(errors).length === 0;
    }
    const value = result.value ?? result.data ?? result.booking ??
                  result.normalized ?? result.sanitized ?? null;
    return { ok: ok === true, errors, value };
  }
  return { ok: false, errors: { _: `unexpected validator return: ${String(result)}` }, value: null };
}

let fieldNamesPromise = null;
/**
 * Which intake field names does the validator actually accept for the link
 * and logo? Contract says url/logoUrl. If the backend instead wants
 * link/logo, the contract-field test fails explicitly, while the rest of
 * the validation coverage runs with the accepted names so it is not masked.
 */
export function detectFieldNames(core) {
  if (!fieldNamesPromise) {
    fieldNamesPromise = (async () => {
      const contract = await runValidate(core, validIntake());
      if (contract.ok) return { url: "url", logoUrl: "logoUrl", contractOk: true, contract };
      const altInput = validIntake();
      altInput.link = altInput.url; delete altInput.url;
      altInput.logo = altInput.logoUrl; delete altInput.logoUrl;
      const alt = await runValidate(core, altInput);
      if (alt.ok) return { url: "link", logoUrl: "logo", contractOk: false, contract, alt };
      return { url: "url", logoUrl: "logoUrl", contractOk: false, contract, alt };
    })();
  }
  return fieldNamesPromise;
}

export async function runValidate(core, input) {
  const { value: fn } = pick(core, ALIASES.validateBooking);
  if (typeof fn !== "function") throw new Error("validateBooking export not found");
  try {
    return normaliseValidation(await fn(structuredClone(input)));
  } catch (err) {
    return { ok: false, errors: { _: String((err && err.message) || err) }, value: null, threw: true };
  }
}

/** Validate with the field names the backend accepts (see detectFieldNames). */
export async function validate(core, overrides = {}) {
  const fields = await detectFieldNames(core);
  const input = validIntake(overrides);
  if (fields.url !== "url") { input[fields.url] = input.url; delete input.url; }
  if (fields.logoUrl !== "logoUrl") { input[fields.logoUrl] = input.logoUrl; delete input.logoUrl; }
  // Overrides may target the contract names even after renaming.
  for (const [k, v] of Object.entries(overrides)) {
    if (k === "url" && fields.url !== "url") input[fields.url] = v;
    if (k === "logoUrl" && fields.logoUrl !== "logoUrl") input[fields.logoUrl] = v;
  }
  return runValidate(core, input);
}

/* ----------------------------------------------------------------- slots */

function dollars(v) {
  if (v && typeof v === "object") {
    v = v.amount ?? v.price ?? v.usd ?? v.priceUsd ?? v.cents ?? v.priceCents;
    if (v && typeof v === "object") return dollars(v);
  }
  if (typeof v !== "number" || !Number.isFinite(v)) return null;
  return v >= 1000 ? v / 100 : v; // accept cents
}

function slotPrices(entry) {
  const out = {};
  const sources = [entry.prices, entry.price, entry.pricing, entry];
  for (const src of sources) {
    if (!src || typeof src !== "object") continue;
    if (Array.isArray(src)) {
      for (const item of src) {
        const d = item && (item.durationDays ?? item.days ?? item.duration);
        if (d != null && out[d] == null) out[d] = dollars(item);
      }
      continue;
    }
    for (const d of DURATIONS) {
      if (out[d] != null) continue;
      const v = src[d] ?? src[String(d)] ?? src[`days${d}`] ?? src[`price${d}`] ??
                src[`price_${d}`] ?? src[`price${d}Usd`] ?? src[`amount${d}`] ??
                src[`priceCents${d}`] ?? src[`usd${d}`];
      if (v !== undefined) out[d] = dollars(v);
    }
  }
  return out;
}

/** Normalise SLOTS (array or map) to Map<slotId, {30: usd, 90: usd}>. */
export function normaliseSlots(raw) {
  const map = new Map();
  const entries = Array.isArray(raw)
    ? raw.map((e) => [e && (e.id ?? e.slotId ?? e.key ?? e.placement), e])
    : raw && typeof raw === "object"
      ? Object.entries(raw).map(([k, e]) => [(e && (e.id ?? e.slotId)) || k, e])
      : [];
  for (const [id, entry] of entries) {
    if (typeof id === "string" && entry && typeof entry === "object") {
      map.set(id, slotPrices(entry));
    }
  }
  return map;
}

/* ---------------------------------------------------------------- pricing */

let priceForm = null;
export async function priceFor(core, slotId, durationDays) {
  const { value: fn } = pick(core, ALIASES.priceFor);
  if (typeof fn !== "function") throw new Error("priceFor export not found");
  const forms = [
    (s, d) => fn(s, d),
    (s, d) => fn({ slotId: s, durationDays: d }),
    (s, d) => fn(s, { durationDays: d }),
  ];
  if (priceForm === null) {
    // Pick the form that prices the known home-strip/30 correctly; if none
    // does, keep the first numeric form so assertions show actual vs expected.
    let firstNumeric = 0;
    for (let i = 0; i < forms.length; i++) {
      try {
        const v = dollars(await forms[i]("home-strip", 30));
        if (v === EXPECTED_SLOTS["home-strip"][30]) { priceForm = i; break; }
        if (v != null && firstNumeric === 0) firstNumeric = i;
      } catch { /* try next form */ }
    }
    if (priceForm === null) priceForm = firstNumeric;
  }
  try {
    return dollars(await forms[priceForm](slotId, durationDays));
  } catch {
    return null;
  }
}

/* ---------------------------------------------------------- checkout gate */

const FAKE_DB = { prepare: () => ({ bind: () => ({ first: async () => null, all: async () => ({ results: [] }), run: async () => ({}) }) }) };

/** Env with every plausible gate present (values are obvious fakes). */
export function fullEnv(overrides = {}) {
  const env = {
    SPONSORS_CHECKOUT_ENABLED: "true",
    SPONSOR_CHECKOUT_ENABLED: "true",
    CHECKOUT_ENABLED: "true",
    DODO_CHECKOUT_ENABLED: "true",
    SPONSORS_DODO_COMPLIANCE_APPROVED: "true",
    DODO_API_KEY: "test-api-key-not-real",
    DODO_PAYMENTS_API_KEY: "test-api-key-not-real",
    DODO_WEBHOOK_SECRET: TEST_SECRET,
    DODO_PAYMENTS_WEBHOOK_KEY: TEST_SECRET,
    DODO_WEBHOOK_SIGNING_SECRET: TEST_SECRET,
    STANDARD_WEBHOOKS_SECRET: TEST_SECRET,
    SPONSORS_ADMIN_TOKEN: "test-admin-token-not-real",
    ADMIN_TOKEN: "test-admin-token-not-real",
    DODO_PRODUCT_ID: "product-test-placeholder",
    DODO_ENVIRONMENT: "test",
    DODO_MODE: "test",
    SPONSORS_DB: FAKE_DB,
    DB: FAKE_DB,
  };
  for (const slot of SLOT_IDS) {
    for (const d of DURATIONS) {
      env[`DODO_PRODUCT_${slot.toUpperCase().replace(/-/g, "_")}_${d}`] = "product-test-placeholder";
    }
  }
  return { ...env, ...overrides };
}

function gateBool(result) {
  if (typeof result === "boolean") return result;
  if (result && typeof result === "object") {
    const v = result.enabled ?? result.configured ?? result.ok ?? result.ready;
    if (typeof v === "boolean") return v;
    if (Array.isArray(result.missing)) return result.missing.length === 0;
  }
  return Boolean(result);
}

/** Call the gate with `env`, mirroring string values into process.env too. */
export async function checkoutConfigured(core, env) {
  const { value: fn } = pick(core, ALIASES.isCheckoutConfigured);
  if (typeof fn !== "function") throw new Error("isCheckoutConfigured export not found");
  const keys = Object.keys(fullEnv());
  const saved = {};
  for (const k of keys) { saved[k] = process.env[k]; delete process.env[k]; }
  for (const [k, v] of Object.entries(env)) if (typeof v === "string") process.env[k] = v;
  try {
    let result;
    try { result = await fn(env); } catch { result = await fn({ env }); }
    return gateBool(result);
  } finally {
    for (const k of keys) {
      if (saved[k] === undefined) delete process.env[k];
      else process.env[k] = saved[k];
    }
  }
}

/* ----------------------------------------------------- Standard Webhooks */

export const TEST_SECRET =
  "whsec_" + Buffer.from("stackpile-test-secret-0123456789").toString("base64");

export function signStandardWebhook({ secret = TEST_SECRET, id, timestamp, body }) {
  const key = Buffer.from(secret.replace(/^whsec_/, ""), "base64");
  const sig = createHmac("sha256", key).update(`${id}.${timestamp}.${body}`).digest("base64");
  return `v1,${sig}`;
}

export function webhookFixture(overrides = {}) {
  const body = overrides.body ?? JSON.stringify({
    type: "payment.succeeded",
    data: {
      payment_id: "pay_test_123",
      status: "succeeded",
      total_amount: 7900,
      currency: "USD",
      metadata: { booking_id: "bk_test_1" },
    },
  });
  const id = overrides.id ?? "msg_test_123";
  const timestamp = overrides.timestamp ?? Math.floor(Date.now() / 1000);
  const secret = overrides.secret ?? TEST_SECRET;
  const signature = overrides.signature ??
    signStandardWebhook({ secret, id, timestamp, body });
  const headers = {
    "webhook-id": id,
    "webhook-timestamp": String(timestamp),
    "webhook-signature": signature,
    "svix-id": id,
    "svix-timestamp": String(timestamp),
    "svix-signature": signature,
  };
  return { secret, id, timestamp, body, signature, headers };
}

function verifyBool(result) {
  if (typeof result === "boolean") return result;
  if (result == null) return false;
  if (typeof result === "object") {
    const v = result.ok ?? result.valid ?? result.verified;
    if (typeof v === "boolean") return v;
    return true; // e.g. returns the parsed event on success
  }
  return Boolean(result);
}

let verifyFormPromise = null;
/**
 * Detect the verify function's calling convention by probing: a convention
 * counts only if the valid signature passes AND a tampered body fails.
 * If none satisfies both, fall back to the first that accepts the valid
 * signature so the invalid-signature tests fail meaningfully.
 */
export function detectVerifyForm(core) {
  if (!verifyFormPromise) {
    verifyFormPromise = (async () => {
      const { value: fn } = pick(core, ALIASES.verifyDodoSignature);
      if (typeof fn !== "function") return null;
      const forms = [
        (f) => fn({ secret: f.secret, id: f.id, timestamp: f.timestamp, body: f.body, signature: f.signature }),
        (f) => fn({ secret: f.secret, webhookSecret: f.secret, headers: f.headers, body: f.body, rawBody: f.body, payload: f.body }),
        (f) => fn(f.secret, f.headers, f.body),
        (f) => fn(f.headers, f.body, f.secret),
        (f) => fn(f.body, f.headers, f.secret),
        (f) => fn(f.secret, f.body, f.headers),
        (f) => fn(f.headers, f.secret, f.body),
        (f) => fn(f.body, f.secret, f.headers),
        (f) => fn(f.secret, new Headers(f.headers), f.body),
        (f) => fn(new Headers(f.headers), f.body, f.secret),
      ];
      const attempt = async (form, fixture) => {
        try { return verifyBool(await form(fixture)); } catch { return false; }
      };
      const good = webhookFixture();
      const tampered = webhookFixture({ body: good.body.replace("7900", "100") });
      // tampered fixture must keep the ORIGINAL signature:
      tampered.signature = good.signature;
      tampered.headers = { ...good.headers };
      let firstAccepting = null;
      for (let i = 0; i < forms.length; i++) {
        if (await attempt(forms[i], good)) {
          if (firstAccepting === null) firstAccepting = i;
          if (!(await attempt(forms[i], tampered))) return { form: forms[i], index: i };
        }
      }
      if (firstAccepting !== null) return { form: forms[firstAccepting], index: firstAccepting };
      return { form: forms[0], index: 0, undetected: true };
    })();
  }
  return verifyFormPromise;
}

export async function verifySignature(core, fixture) {
  const detected = await detectVerifyForm(core);
  if (!detected) throw new Error("verifyDodoSignature export not found");
  try {
    return verifyBool(await detected.form(fixture));
  } catch {
    return false;
  }
}

/* ------------------------------------------------------------ Dodo events */

export function dodoPayload(type, dataOverrides = {}) {
  return {
    type,
    data: {
      payment_id: "pay_test_123",
      refund_id: "ref_test_123",
      status: type.endsWith(".succeeded") ? "succeeded" : "failed",
      total_amount: 7900,
      currency: "USD",
      metadata: { booking_id: "bk_test_1", bookingId: "bk_test_1" },
      ...dataOverrides,
    },
  };
}

let parseForm = null;
export async function parseEvent(core, payload) {
  const { value: fn } = pick(core, ALIASES.parseDodoEvent);
  if (typeof fn !== "function") return undefined; // capability absent
  const forms = [
    (p) => fn(p),
    (p) => fn(JSON.stringify(p)),
    (p) => fn(JSON.stringify(p), {}),
    (p) => fn({ body: JSON.stringify(p), payload: p }),
  ];
  if (parseForm === null) {
    parseForm = 0;
    for (let i = 0; i < forms.length; i++) {
      try {
        const r = await forms[i](dodoPayload("payment.succeeded"));
        if (r && JSON.stringify(r).includes("pay_test_123")) { parseForm = i; break; }
      } catch { /* next form */ }
    }
  }
  return forms[parseForm](payload);
}

/* ------------------------------------------------------------ transitions */

let transitionForm = null;
export async function canTransition(core, from, to) {
  const { value: fn } = pick(core, ALIASES.canTransition);
  if (typeof fn !== "function") return undefined; // capability absent
  const forms = [
    (a, b) => fn(a, b),
    (a, b) => fn({ from: a, to: b }),
    (a, b) => fn({ status: a }, b),
  ];
  if (transitionForm === null) {
    transitionForm = 0;
    const probes = [
      ["pending_payment", "paid_pending_approval"],
      ["pending_payment", "pending_approval"],
      ["paid_pending_approval", "approved"],
      ["pending_approval", "approved"],
      ["approved", "deactivated"],
      ["live", "expired"],
    ];
    outer: for (let i = 0; i < forms.length; i++) {
      for (const [a, b] of probes) {
        try {
          if ((await forms[i](a, b)) === true) { transitionForm = i; break outer; }
        } catch { /* next */ }
      }
    }
  }
  try {
    return (await forms[transitionForm](from, to)) === true;
  } catch {
    return false;
  }
}

/* ------------------------------------------------------------- repo files */

export function readIfExists(path) {
  return existsSync(path) ? readFileSync(path, "utf8") : null;
}

export function walkFiles(dir, exts, maxBytes = 2_000_000) {
  const out = [];
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    const st = statSync(path);
    if (st.isDirectory()) out.push(...walkFiles(path, exts, maxBytes));
    else if (exts.some((e) => name.endsWith(e)) && st.size <= maxBytes) out.push(path);
  }
  return out;
}

/** Backend sponsor sources: functions/** sponsor-related + migrations. */
export function backendSponsorFiles() {
  const files = [
    ...walkFiles(join(ROOT, "functions"), [".js"]),
    ...walkFiles(join(ROOT, "migrations"), [".sql"]),
  ];
  return files
    .map((path) => ({ path, rel: relative(ROOT, path), text: readFileSync(path, "utf8") }))
    .filter(({ rel, text }) =>
      /sponsor/i.test(rel) || /reservation_days|pending_approval|paid_pending_approval/.test(text));
}

/**
 * Frontend sponsor sources: sponsor-named JS plus any JS that references a
 * slot placement id (wherever the frontend agent put the booking UI).
 */
export function frontendSponsorFiles() {
  const dir = join(ROOT, "assets/js");
  return walkFiles(dir, [".js"], 4_000_000)
    .map((path) => ({ path, rel: relative(ROOT, path), text: readFileSync(path, "utf8") }))
    .filter(({ rel, text }) =>
      /sponsor/i.test(rel) || SLOT_IDS.some((id) => text.includes(id)));
}

/* ------------------------------------------------------------ fake D1/SQLite */

/**
 * D1-shaped adapter over in-memory SQLite, initialised with the repo's own
 * sponsor migration(s). Returns null when node:sqlite or a migration is
 * unavailable, so behavioural DB tests can skip with a clear reason.
 */
export async function makeFakeD1() {
  let DatabaseSync;
  try {
    ({ DatabaseSync } = await import("node:sqlite"));
  } catch {
    return null;
  }
  const migrations = walkFiles(join(ROOT, "migrations"), [".sql"])
    .map((path) => readFileSync(path, "utf8"))
    .filter((sql) => /bookings|reservation_days/.test(sql));
  if (migrations.length === 0) return null;

  const sqlite = new DatabaseSync(":memory:");
  for (const sql of migrations) sqlite.exec(sql);

  class Stmt {
    constructor(sql) { this.sql = sql; this.args = []; }
    bind(...args) { this.args = args.map((a) => (a === undefined ? null : a)); return this; }
    _prepared() { return sqlite.prepare(this.sql); }
    async run() {
      const info = this._prepared().run(...this.args);
      return { success: true, meta: { changes: Number(info.changes) } };
    }
    async first() {
      const row = this._prepared().get(...this.args);
      return row === undefined ? null : { ...row };
    }
    async all() {
      return { results: this._prepared().all(...this.args).map((r) => ({ ...r })) };
    }
  }
  return {
    prepare: (sql) => new Stmt(sql),
    batch: async (stmts) => {
      sqlite.exec("BEGIN");
      try {
        const out = [];
        for (const s of stmts) out.push(await s.run());
        sqlite.exec("COMMIT");
        return out;
      } catch (err) {
        sqlite.exec("ROLLBACK");
        throw err;
      }
    },
    // Test-only escape hatch for assertions (not part of the D1 surface).
    _sqlite: sqlite,
    _query: (sql, ...args) => sqlite.prepare(sql).all(...args).map((r) => ({ ...r })),
  };
}

export async function loadDbModule() {
  if (!existsSync(DB_PATH)) return null;
  try {
    return await import(pathToFileURL(DB_PATH).href);
  } catch {
    return null;
  }
}

/** Booking fixture carrying both contract and backend field aliases. */
export function bookingFixture(overrides = {}) {
  const startDate = overrides.startDate ?? isoToday(14);
  const durationDays = overrides.durationDays ?? 30;
  return {
    id: "bk_test_1",
    slotId: "home-strip-1",
    durationDays,
    startDate,
    endDate: refAddDays(startDate, durationDays - 1),
    brand: "Acme Analytics",
    description: "Warehouse cost reports for data teams.",
    link: "https://acme.example.com/product",
    url: "https://acme.example.com/product",
    logo: "https://acme.example.com/logo.png",
    logoUrl: "https://acme.example.com/logo.png",
    name: "Ada Sponsor",
    contactName: "Ada Sponsor",
    email: "ada@acme.example.com",
    contactEmail: "ada@acme.example.com",
    note: "",
    price: 79,
    priceCents: 7900,
    currency: "USD",
    ipHash: "test-ip-hash",
    expiresAt: new Date(Date.now() + 45 * 60_000).toISOString(),
    ...overrides,
  };
}
