/** Sponsor API HTTP helpers: JSON, body limits, origin, admin auth, IP hash. */
import { timingSafeEqualBytes } from "./core.js";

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

/**
 * Admin auth: `Authorization: Bearer <SPONSORS_ADMIN_TOKEN>`, compared in
 * constant time (both sides hashed first, so length leaks nothing).
 * Returns null when authorized, else a Response to return.
 */
export async function requireAdmin(request, env) {
  const expected = env && env.SPONSORS_ADMIN_TOKEN;
  if (typeof expected !== "string" || !expected.trim()) {
    return json({ ok: false, error: "admin_not_configured" }, 503);
  }
  const header = request.headers.get("authorization") || "";
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  if (!match) return json({ ok: false, error: "unauthorized" }, 401);
  const [givenHash, expectedHash] = await Promise.all([
    sha256Bytes(match[1].trim()),
    sha256Bytes(expected.trim()),
  ]);
  if (!timingSafeEqualBytes(givenHash, expectedHash)) {
    return json({ ok: false, error: "unauthorized" }, 401);
  }
  return null;
}
