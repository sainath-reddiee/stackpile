/**
 * Owner session for the sponsors admin console.
 *
 * Login exchanges SPONSORS_ADMIN_TOKEN once for a signed, HttpOnly,
 * Secure, SameSite=Strict cookie, so the token never sits in page JS or
 * storage. The signing key is derived from the token, so rotating the token
 * instantly invalidates every session. Sessions are absolute-lifetime (8h).
 */
import { timingSafeEqualString } from "./core.js";

export const SESSION_COOKIE = "__Host-sp_admin";
export const SESSION_TTL_SECONDS = 8 * 60 * 60;

const enc = new TextEncoder();

function b64url(bytes) {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function hmac(keyBytes, message) {
  const key = await crypto.subtle.importKey(
    "raw", keyBytes, { name: "HMAC", hash: "SHA-256" }, false, ["sign"],
  );
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(message)));
}

async function sessionKey(env) {
  return hmac(enc.encode(String(env.SPONSORS_ADMIN_TOKEN).trim()), "sp-admin-session-v1");
}

export async function createSessionValue(env, now = Date.now()) {
  const exp = Math.floor(now / 1000) + SESSION_TTL_SECONDS;
  const nonce = b64url(crypto.getRandomValues(new Uint8Array(12)));
  const payload = `${exp}.${nonce}`;
  const sig = b64url(await hmac(await sessionKey(env), payload));
  return `${payload}.${sig}`;
}

export async function verifySessionValue(env, value, now = Date.now()) {
  if (typeof value !== "string" || !env || !String(env.SPONSORS_ADMIN_TOKEN || "").trim()) return false;
  const parts = value.split(".");
  if (parts.length !== 3) return false;
  const [expStr, nonce, sig] = parts;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp * 1000 < now) return false;
  const expected = b64url(await hmac(await sessionKey(env), `${expStr}.${nonce}`));
  return timingSafeEqualString(sig, expected);
}

export function readCookie(request, name) {
  const header = request.headers.get("cookie") || "";
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i < 0) continue;
    if (part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return null;
}

export function sessionCookieHeader(value) {
  return `${SESSION_COOKIE}=${value}; Path=/; Max-Age=${SESSION_TTL_SECONDS}; HttpOnly; Secure; SameSite=Strict`;
}

export function clearCookieHeader() {
  return `${SESSION_COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict`;
}

/** Failed-login throttle (D1). Fails open on store errors; the token check still applies. */
const MAX_FAILS_PER_IP = 5;
const MAX_FAILS_GLOBAL = 40;
const WINDOW_MS = 15 * 60 * 1000;

async function ensureTable(db) {
  await db.prepare(
    "CREATE TABLE IF NOT EXISTS admin_login_failures (ip_hash TEXT NOT NULL, at_ms INTEGER NOT NULL)",
  ).run();
}

export async function loginThrottled(db, ipHash, now = Date.now()) {
  try {
    await ensureTable(db);
    const since = now - WINDOW_MS;
    await db.prepare("DELETE FROM admin_login_failures WHERE at_ms < ?").bind(since).run();
    const mine = await db.prepare(
      "SELECT COUNT(*) AS n FROM admin_login_failures WHERE ip_hash = ? AND at_ms >= ?",
    ).bind(ipHash, since).first();
    const all = await db.prepare(
      "SELECT COUNT(*) AS n FROM admin_login_failures WHERE at_ms >= ?",
    ).bind(since).first();
    return (mine && mine.n >= MAX_FAILS_PER_IP) || (all && all.n >= MAX_FAILS_GLOBAL);
  } catch {
    return false;
  }
}

export async function recordLoginFailure(db, ipHash, now = Date.now()) {
  try {
    await ensureTable(db);
    await db.prepare("INSERT INTO admin_login_failures (ip_hash, at_ms) VALUES (?, ?)")
      .bind(ipHash, now).run();
  } catch { /* best effort */ }
}

export async function clearLoginFailures(db, ipHash) {
  try {
    await db.prepare("DELETE FROM admin_login_failures WHERE ip_hash = ?").bind(ipHash).run();
  } catch { /* best effort */ }
}
