/** Sponsor API HTTP helpers: JSON, body limits, origin, admin auth, IP hash. */
import { timingSafeEqualBytes } from "./core.js";
import {
  SESSION_COOKIE, clearLoginFailures, loginThrottled, readCookie,
  recordLoginFailure, verifySessionValue,
} from "./session.js";

export function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      // No Access-Control-Allow-Origin: same-origin only, deliberately.
      ...extraHeaders,
    },
  });
}

export function methodNotAllowed(allowed) {
  return json({ ok: false, error: "method_not_allowed" }, 405, {
    allow: allowed.join(", "),
  });
}

/**
 * Read a JSON body with a hard size cap. Returns { ok, value } or
 * { ok:false, response } ready to return.
 */
export async function readJsonBody(request, maxBytes = 16384) {
  const declared = Number(request.headers.get("content-length") || 0);
  if (declared > maxBytes) {
    return { ok: false, response: json({ ok: false, error: "body_too_large" }, 413) };
  }
  const text = await request.text();
  if (new TextEncoder().encode(text).length > maxBytes) {
    return { ok: false, response: json({ ok: false, error: "body_too_large" }, 413) };
  }
  if (!text.trim()) return { ok: true, value: {} };
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    return { ok: false, response: json({ ok: false, error: "invalid_json" }, 400) };
  }
}

/**
 * Same-origin guard for browser POSTs: if an Origin header is present it must
 * match the request origin. Requests without Origin (curl, webhooks) pass;
 * they are gated by tokens/signatures instead.
 */
export function sameOriginOk(request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

export function clientIp(request) {
  return (
    request.headers.get("cf-connecting-ip") ||
    (request.headers.get("x-forwarded-for") || "").split(",")[0].trim() ||
    "unknown"
  );
}

/** HMAC-SHA256(ip, pepper) hex — raw IPs are never stored. */
export async function hashIp(ip, pepper) {
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(String(pepper || "stackpile-sponsors")),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"],
  );
  const digest = new Uint8Array(
    await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(String(ip))),
  );
  return [...digest].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function sha256Bytes(text) {
  return new Uint8Array(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)),
  );
}

/** Constant-time compare of a presented admin token against the configured one. */
export async function tokenMatches(given, env) {
  const expected = env && env.SPONSORS_ADMIN_TOKEN;
  if (typeof expected !== "string" || !expected.trim() || typeof given !== "string") return false;
  const [g, e] = await Promise.all([sha256Bytes(given.trim()), sha256Bytes(expected.trim())]);
  return timingSafeEqualBytes(g, e);
}

/**
 * Admin auth. Accepts either
 *  - `Authorization: Bearer <SPONSORS_ADMIN_TOKEN>` (scripts / curl), or
 *  - the signed HttpOnly session cookie from POST /api/sponsors/admin/login.
 * Cookie-authenticated writes additionally need a same-origin Origin header
 * and `X-Requested-With: stackpile-admin` (CSRF defence on top of SameSite).
 * Returns null when authorized, else a Response to return.
 */
export async function requireAdmin(request, env) {
  const expected = env && env.SPONSORS_ADMIN_TOKEN;
  if (typeof expected !== "string" || !expected.trim()) {
    return json({ ok: false, error: "admin_not_configured" }, 503);
  }
  const header = request.headers.get("authorization") || "";
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  if (match) {
    // Failed Bearer guesses share the login throttle (same D1 table), so
    // the script path is not an unthrottled token-guessing oracle.
    const db = env.SPONSORS_DB;
    const ipHash = db ? await hashIp(clientIp(request), expected) : null;
    if (db && (await loginThrottled(db, ipHash))) {
      return json({ ok: false, error: "too_many_attempts" }, 429, { "retry-after": "900" });
    }
    if (await tokenMatches(match[1], env)) {
      if (db) await clearLoginFailures(db, ipHash);
      return null;
    }
    if (db) await recordLoginFailure(db, ipHash);
    return json({ ok: false, error: "unauthorized" }, 401);
  }
  const cookie = readCookie(request, SESSION_COOKIE);
  if (cookie && (await verifySessionValue(env, cookie))) {
    if (request.method !== "GET" && request.method !== "HEAD") {
      const origin = request.headers.get("origin");
      if (!origin || !sameOriginOk(request) ||
          request.headers.get("x-requested-with") !== "stackpile-admin") {
        return json({ ok: false, error: "cross_origin" }, 403);
      }
    }
    return null;
  }
  return json({ ok: false, error: "unauthorized" }, 401);
}
