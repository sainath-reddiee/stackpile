/** P2P signalling service — Pages Function + D1 polling (design B2).
 *
 * Binding: SIGNAL_DB (a D1 database bound in the Pages project settings).
 * Tables are created lazily with CREATE TABLE IF NOT EXISTS so the only
 * owner step is creating the database and binding it; migrations/0002_signal.sql
 * carries the same schema for the record. Until the binding exists every
 * action returns 503 signalling_not_configured and the client falls back to
 * manual code exchange — signalling is never faked.
 *
 * What is stored: room code/kind/expiry, SHA-256 hashes of host/peer/invite
 * tokens and of the link-secret proof, display names, join status, hashed IPs
 * (for rate limits), and SDP/ICE payloads in transit between peers. Payloads
 * are deleted with the room. No file, board or chat content is ever stored:
 * that traffic is peer-to-peer over DTLS-encrypted WebRTC data channels.
 * TURN relay fallback: when TURN_KEY_ID + TURN_KEY_API_TOKEN (Cloudflare
 * Realtime TURN) or TURN_URLS + TURN_USERNAME + TURN_CREDENTIAL (generic)
 * are set in the Pages environment, /ice mints short-lived relay
 * credentials so symmetric-NAT / strict-network peers can still connect.
 * Relayed traffic stays DTLS-encrypted; the relay sees IPs and byte
 * volume, never plaintext. Without those env vars, STUN-only.
 */
import {
  MAX_JOIN_ATTEMPTS_PER_ROOM, MAX_JOINS_PER_IP_PER_HOUR, MAX_MESSAGES_PER_ROOM,
  MAX_PENDING_PER_ROOM, MAX_ROOMS_PER_IP_PER_HOUR, PEER_CAPS, ROOM_TTL_MS,
  isExpired, makeRoomCode, normaliseCode, rateDecision, sanitiseLabel,
  validateCreate, validateJoin, validateSend,
} from "./core.js";
import { clientIp, hashIp, json } from "../sponsors/http.js";

const HOUR_MS = 60 * 60 * 1000;
let schemaReady = false;

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS signal_rooms (
     code TEXT PRIMARY KEY, kind TEXT NOT NULL,
     host_token_hash TEXT NOT NULL, secret_proof_hash TEXT NOT NULL,
     join_attempts INTEGER NOT NULL DEFAULT 0, locked INTEGER NOT NULL DEFAULT 0,
     host_ip_hash TEXT, created_at INTEGER NOT NULL,
     last_seen_at INTEGER NOT NULL, expires_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS signal_peers (
     id TEXT PRIMARY KEY, room_code TEXT NOT NULL, name TEXT NOT NULL,
     token_hash TEXT NOT NULL, invite_id TEXT,
     status TEXT NOT NULL DEFAULT 'pending',
     ip_hash TEXT, created_at INTEGER NOT NULL, last_seen_at INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS idx_signal_peers_room ON signal_peers (room_code, status)`,
  `CREATE TABLE IF NOT EXISTS signal_invites (
     id TEXT PRIMARY KEY, room_code TEXT NOT NULL, token_hash TEXT NOT NULL,
     label TEXT NOT NULL DEFAULT '', single_use INTEGER NOT NULL DEFAULT 1,
     used_by TEXT, revoked INTEGER NOT NULL DEFAULT 0,
     created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS idx_signal_invites_room ON signal_invites (room_code)`,
  `CREATE TABLE IF NOT EXISTS signal_messages (
     id INTEGER PRIMARY KEY AUTOINCREMENT, room_code TEXT NOT NULL,
     from_id TEXT NOT NULL, to_id TEXT NOT NULL, type TEXT NOT NULL,
     payload TEXT NOT NULL, created_at INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS idx_signal_messages_room ON signal_messages (room_code, to_id, id)`,
  `CREATE TABLE IF NOT EXISTS signal_rate (
     key TEXT PRIMARY KEY, window_start INTEGER NOT NULL, count INTEGER NOT NULL)`,
];

export function signalDb(env) {
  const db = env && env.SIGNAL_DB;
  return db && typeof db.prepare === "function" ? db : null;
}

async function ensureSchema(db) {
  if (schemaReady) return;
  for (const stmt of SCHEMA) await db.prepare(stmt).run();
  schemaReady = true;
}

function randomBytes(n) {
  const buf = new Uint8Array(n);
  crypto.getRandomValues(buf);
  return buf;
}
function randomHex(bytes) {
  return [...randomBytes(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function sha256Hex(text) {
  const digest = new Uint8Array(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(text))),
  );
  return [...digest].map((b) => b.toString(16).padStart(2, "0")).join("");
}
/** Proof a joiner sends for the fragment secret; the secret itself is never sent. */
export async function secretProof(secret, code) {
  return sha256Hex(`stackpile-join:${secret}:${code}`);
}
function timingSafeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function cleanupExpired(db, nowMs) {
  const rows = await db
    .prepare("SELECT code FROM signal_rooms WHERE expires_at <= ? LIMIT 50")
    .bind(nowMs).all();
  for (const row of rows.results || []) await deleteRoom(db, row.code);
  await db.prepare("DELETE FROM signal_rate WHERE window_start < ?").bind(nowMs - HOUR_MS).run();
}
async function deleteRoom(db, code) {
  await db.batch([
    db.prepare("DELETE FROM signal_messages WHERE room_code = ?").bind(code),
    db.prepare("DELETE FROM signal_peers WHERE room_code = ?").bind(code),
    db.prepare("DELETE FROM signal_invites WHERE room_code = ?").bind(code),
    db.prepare("DELETE FROM signal_rooms WHERE code = ?").bind(code),
  ]);
}
async function getRoom(db, code) {
  return db.prepare("SELECT * FROM signal_rooms WHERE code = ?").bind(code).first();
}
async function rateCheck(db, key, nowMs, limit) {
  const row = await db.prepare("SELECT * FROM signal_rate WHERE key = ?").bind(key).first();
  const decision = rateDecision(row, nowMs, limit, HOUR_MS);
  if (decision.allowed) {
    await db.prepare(
      "INSERT INTO signal_rate (key, window_start, count) VALUES (?, ?, ?) " +
      "ON CONFLICT(key) DO UPDATE SET window_start = excluded.window_start, count = excluded.count",
    ).bind(key, decision.windowStart, decision.count).run();
  }
  return decision.allowed;
}

/** Resolve caller identity: host token, or an approved/pending peer token. */
async function authenticate(db, code, token) {
  if (!token || typeof token !== "string") return null;
  const room = await getRoom(db, code);
  if (!room) return null;
  const hash = await sha256Hex(token);
  if (timingSafeEqual(hash, room.host_token_hash)) return { room, role: "host", id: "host" };
  const peer = await db
    .prepare("SELECT * FROM signal_peers WHERE room_code = ? AND token_hash = ?")
    .bind(code, hash).first();
  if (peer) return { room, role: "peer", id: peer.id, peer };
  return null;
}

function notConfigured() {
  return json({ ok: false, error: "signalling_not_configured",
    message: "Room signalling is not switched on yet. Use manual code exchange." }, 503);
}
function fail(error, status, extra = {}) {
  return json({ ok: false, error, ...extra }, status);
}

export function turnConfigured(env) {
  if (!env) return false;
  if (env.TURN_KEY_ID && (env.TURN_KEY_API_TOKEN || env.TURN_API_TOKEN)) return true;
  return !!(env.TURN_URLS && env.TURN_USERNAME && env.TURN_CREDENTIAL);
}

export async function health(env) {
  const configured = turnConfigured(env);
  return json({ ok: true, configured: !!signalDb(env), transport: "d1-polling",
    stun: true, turn: configured, turnConfigured: configured,
    relayVerified: null, roomTtlMinutes: ROOM_TTL_MS / 60000 });
}

const STUN_SERVERS = [
  { urls: ["stun:stun.cloudflare.com:3478", "stun:stun.cloudflare.com:443"] },
  { urls: "stun:stun.l.google.com:19302" },
];
const TURN_TTL_SECONDS = 3600;
const MAX_ICE_PER_IP_PER_HOUR = 60;

/** ICE config for one peer connection: STUN always, TURN relay fallback
 * when configured. Credentials are short-lived and minted server-side;
 * the long-lived TURN key never reaches the browser. Rate-limited per
 * hashed IP when the signalling DB exists (manual mode has no room
 * token, so this endpoint cannot require one). */
export async function iceServers(env, request, input, fetchImpl) {
  const doFetch = fetchImpl || fetch;
  const db = signalDb(env);
  if (db) {
    await ensureSchema(db);
    const ipHash = await hashIp(clientIp(request), env.SIGNAL_IP_PEPPER || "stackpile-signal");
    if (!(await rateCheck(db, `ice:${ipHash}`, Date.now(), MAX_ICE_PER_IP_PER_HOUR))) {
      return fail("rate_limited", 429, { message: "Too many connection attempts from this network. Try again later." });
    }
  }
  if (env && env.TURN_KEY_ID && (env.TURN_KEY_API_TOKEN || env.TURN_API_TOKEN)) {
    let turnError = "mint_unknown";
    try {
      const res = await doFetch(
        `https://rtc.live.cloudflare.com/v1/turn/keys/${encodeURIComponent(env.TURN_KEY_ID)}/credentials/generate-ice-servers`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${env.TURN_KEY_API_TOKEN || env.TURN_API_TOKEN}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ ttl: TURN_TTL_SECONDS, customIdentifier: "stackpile-p2p" }),
        },
      );
      if (res.ok) {
        const data = await res.json();
        if (data && Array.isArray(data.iceServers) && data.iceServers.length) {
          return json({ ok: true, iceServers: data.iceServers, turn: true, turnConfigured: true, ttl: TURN_TTL_SECONDS });
        }
        turnError = "mint_empty";
      } else {
        turnError = `mint_${res.status || "error"}`;
      }
    } catch (e) { turnError = "mint_network"; }
    return json({ ok: true, iceServers: STUN_SERVERS, turn: false, turnConfigured: true, turnError, ttl: 0 });
  }
  if (env && env.TURN_URLS && env.TURN_USERNAME && env.TURN_CREDENTIAL) {
    const urls = String(env.TURN_URLS).split(",").map((u) => u.trim()).filter(Boolean);
    if (urls.length) {
      return json({ ok: true, turn: true, turnConfigured: true, ttl: TURN_TTL_SECONDS, iceServers: [
        ...STUN_SERVERS,
        { urls, username: env.TURN_USERNAME, credential: env.TURN_CREDENTIAL },
      ] });
    }
  }
  return json({ ok: true, iceServers: STUN_SERVERS, turn: false, turnConfigured: false, ttl: 0 });
}

export async function createRoom(env, request, input, nowMs = Date.now()) {
  const db = signalDb(env);
  if (!db) return notConfigured();
  const checked = validateCreate(input || {});
  if (!checked.ok) return fail(checked.error, 400);
  await ensureSchema(db);
  await cleanupExpired(db, nowMs);
  const ipHash = await hashIp(clientIp(request), env.SIGNAL_IP_PEPPER || "stackpile-signal");
  if (!(await rateCheck(db, `rooms:${ipHash}`, nowMs, MAX_ROOMS_PER_IP_PER_HOUR))) {
    return fail("rate_limited", 429, { message: "Too many rooms from this network. Try again later." });
  }
  const hostToken = randomHex(24);
  const secret = randomHex(16);
  for (let attempt = 0; attempt < 8; attempt++) {
    const code = makeRoomCode(randomBytes);
    const existing = await getRoom(db, code);
    if (existing && !isExpired(existing, nowMs)) continue;
    if (existing) await deleteRoom(db, code);
    const proofHash = await sha256Hex(await secretProof(secret, code));
    await db.prepare(
      `INSERT INTO signal_rooms (code, kind, host_token_hash, secret_proof_hash,
         host_ip_hash, created_at, last_seen_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    ).bind(code, checked.value.kind, await sha256Hex(hostToken), proofHash,
      ipHash, nowMs, nowMs, nowMs + ROOM_TTL_MS).run();
    return json({ ok: true, code, kind: checked.value.kind, hostToken, secret,
      expiresAt: nowMs + ROOM_TTL_MS, roomTtlMinutes: ROOM_TTL_MS / 60000 });
  }
  return fail("code_unavailable", 503);
}

export async function joinRoom(env, request, input, nowMs = Date.now()) {
  const db = signalDb(env);
  if (!db) return notConfigured();
  const checked = validateJoin(input || {});
  if (!checked.ok) return fail(checked.error, 400);
  const { code, name, proof, inviteToken } = checked.value;
  await ensureSchema(db);
  const room = await getRoom(db, code);
  if (!room) return fail("room_not_found", 404, { message: "No room with that code. Check the code and that the host tab is still open." });
  if (isExpired(room, nowMs)) {
    await deleteRoom(db, code);
    return fail("room_expired", 410, { message: "That room has expired. Ask the host for a new link." });
  }
  const ipHash = await hashIp(clientIp(request), env.SIGNAL_IP_PEPPER || "stackpile-signal");
  if (!(await rateCheck(db, `joins:${ipHash}`, nowMs, MAX_JOINS_PER_IP_PER_HOUR))) {
    return fail("rate_limited", 429);
  }
  if (room.locked) return fail("room_locked", 423,
    { message: "This room is locked after too many join attempts. The host can unlock it." });

  // A valid per-receiver invite, or the fragment-secret proof, or neither
  // (code-only joiner). All three still need explicit host approval.
  let invite = null;
  if (inviteToken) {
    const hash = await sha256Hex(inviteToken);
    invite = await db.prepare(
      "SELECT * FROM signal_invites WHERE room_code = ? AND token_hash = ?",
    ).bind(code, hash).first();
    if (!invite || invite.revoked || invite.expires_at <= nowMs ||
        (invite.single_use && invite.used_by)) {
      return fail("invite_invalid", 403,
        { message: "That invite link has been revoked or already used. Ask the host for a new one." });
    }
  } else if (proof) {
    const proofHash = await sha256Hex(proof);
    if (!timingSafeEqual(proofHash, room.secret_proof_hash)) {
      await registerFailedJoin(db, room);
      return fail("bad_link_key", 403, { message: "That link key does not match this room." });
    }
  }

  const pending = await db.prepare(
    "SELECT COUNT(*) AS n FROM signal_peers WHERE room_code = ? AND status = 'pending'",
  ).bind(code).first();
  if (pending && pending.n >= MAX_PENDING_PER_ROOM) return fail("room_busy", 429);

  const peerId = randomHex(8);
  const peerToken = randomHex(24);
  await db.prepare(
    `INSERT INTO signal_peers (id, room_code, name, token_hash, invite_id, status,
       ip_hash, created_at, last_seen_at) VALUES (?, ?, ?, ?, ?, 'pending', ?, ?, ?)`,
  ).bind(peerId, code, name, await sha256Hex(peerToken), invite ? invite.id : null,
    ipHash, nowMs, nowMs).run();
  if (invite && invite.single_use) {
    await db.prepare("UPDATE signal_invites SET used_by = ? WHERE id = ?").bind(peerId, invite.id).run();
  }
  return json({ ok: true, code, kind: room.kind, peerId, peerToken, status: "pending",
    viaInvite: !!invite, viaLinkKey: !!proof && !invite, expiresAt: room.expires_at });
}

async function registerFailedJoin(db, room) {
  const attempts = (room.join_attempts || 0) + 1;
  await db.prepare("UPDATE signal_rooms SET join_attempts = ?, locked = ? WHERE code = ?")
    .bind(attempts, attempts >= MAX_JOIN_ATTEMPTS_PER_ROOM ? 1 : 0, room.code).run();
}

export async function decide(env, input, nowMs = Date.now()) {
  const db = signalDb(env);
  if (!db) return notConfigured();
  const code = normaliseCode(input && input.code);
  await ensureSchema(db);
  const auth = await authenticate(db, code, input && input.hostToken);
  if (!auth || auth.role !== "host") return fail("unauthorized", 401);
  if (isExpired(auth.room, nowMs)) return fail("room_expired", 410);
  const decision = input.decision === "approve" ? "approved" : input.decision === "reject" ? "rejected" : null;
  if (!decision) return fail("invalid_decision", 400);
  if (decision === "approved") {
    const cap = PEER_CAPS[auth.room.kind] || 8;
    const approved = await db.prepare(
      "SELECT COUNT(*) AS n FROM signal_peers WHERE room_code = ? AND status = 'approved'",
    ).bind(code).first();
    if (approved && approved.n >= cap) {
      return fail("room_full", 409, { message: `This room is full (${cap} people).` });
    }
  }
  const res = await db.prepare(
    "UPDATE signal_peers SET status = ? WHERE room_code = ? AND id = ?",
  ).bind(decision, code, String(input.peerId || "")).run();
  if (!res || !res.meta || res.meta.changes === 0) return fail("peer_not_found", 404);
  return json({ ok: true, peerId: input.peerId, status: decision });
}

export async function poll(env, input, nowMs = Date.now()) {
  const db = signalDb(env);
  if (!db) return notConfigured();
  const code = normaliseCode(input && input.code);
  await ensureSchema(db);
  const auth = await authenticate(db, code, input && input.token);
  if (!auth) return fail("unauthorized", 401);
  if (isExpired(auth.room, nowMs)) {
    await deleteRoom(db, code);
    return fail("room_expired", 410);
  }
  // Host heartbeat extends the idle expiry; peer polls just mark presence.
  if (auth.role === "host") {
    if (nowMs - auth.room.last_seen_at > 30000) {
      await db.prepare("UPDATE signal_rooms SET last_seen_at = ?, expires_at = ? WHERE code = ?")
        .bind(nowMs, nowMs + ROOM_TTL_MS, code).run();
      auth.room.expires_at = nowMs + ROOM_TTL_MS;
    }
  } else {
    await db.prepare("UPDATE signal_peers SET last_seen_at = ? WHERE id = ?").bind(nowMs, auth.id).run();
  }
  const peers = await db.prepare(
    "SELECT id, name, status, invite_id, created_at, last_seen_at FROM signal_peers WHERE room_code = ? ORDER BY created_at",
  ).bind(code).all();
  const since = Number(input.since) || 0;
  const messages = await db.prepare(
    `SELECT id, from_id, type, payload, created_at FROM signal_messages
      WHERE room_code = ? AND to_id = ? AND id > ? ORDER BY id LIMIT 100`,
  ).bind(code, auth.id, since).all();
  const peerList = (peers.results || []).map((p) => ({
    id: p.id, name: p.name, status: p.status,
    inviteId: auth.role === "host" ? p.invite_id : undefined,
    lastSeenAt: p.last_seen_at,
  }));
  return json({ ok: true, code, kind: auth.room.kind, role: auth.role, selfId: auth.id,
    selfStatus: auth.role === "host" ? "approved" : auth.peer.status,
    locked: !!auth.room.locked, joinAttempts: auth.room.join_attempts,
    expiresAt: auth.room.expires_at, serverTime: nowMs, peers: peerList,
    messages: (messages.results || []).map((m) => ({
      id: m.id, from: m.from_id, type: m.type, payload: m.payload })) });
}

export async function send(env, input, nowMs = Date.now()) {
  const db = signalDb(env);
  if (!db) return notConfigured();
  const checked = validateSend(input || {});
  if (!checked.ok) return fail(checked.error, checked.error === "payload_too_large" ? 413 : 400);
  const { code, to, type, payload } = checked.value;
  await ensureSchema(db);
  const auth = await authenticate(db, code, input.token);
  if (!auth) return fail("unauthorized", 401);
  if (isExpired(auth.room, nowMs)) return fail("room_expired", 410);
  if (auth.role === "peer" && auth.peer.status !== "approved") return fail("not_approved", 403);
  if (to !== "host") {
    const target = await db.prepare(
      "SELECT status FROM signal_peers WHERE room_code = ? AND id = ?",
    ).bind(code, to).first();
    if (!target) return fail("peer_not_found", 404);
    if (target.status !== "approved") return fail("peer_not_approved", 403);
  }
  const count = await db.prepare(
    "SELECT COUNT(*) AS n FROM signal_messages WHERE room_code = ?",
  ).bind(code).first();
  if (count && count.n >= MAX_MESSAGES_PER_ROOM) return fail("message_cap", 429);
  const res = await db.prepare(
    `INSERT INTO signal_messages (room_code, from_id, to_id, type, payload, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).bind(code, auth.id, to, type, payload, nowMs).run();
  return json({ ok: true, id: res && res.meta ? res.meta.last_row_id : null });
}

export async function createInvite(env, input, nowMs = Date.now()) {
  const db = signalDb(env);
  if (!db) return notConfigured();
  const code = normaliseCode(input && input.code);
  await ensureSchema(db);
  const auth = await authenticate(db, code, input && input.hostToken);
  if (!auth || auth.role !== "host") return fail("unauthorized", 401);
  if (isExpired(auth.room, nowMs)) return fail("room_expired", 410);
  const id = randomHex(6);
  const token = randomHex(20);
  const label = sanitiseLabel(input.label);
  const singleUse = input.singleUse === false ? 0 : 1;
  await db.prepare(
    `INSERT INTO signal_invites (id, room_code, token_hash, label, single_use, created_at, expires_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).bind(id, code, await sha256Hex(token), label, singleUse, nowMs, auth.room.expires_at).run();
  return json({ ok: true, inviteId: id, inviteToken: token, label, singleUse: !!singleUse });
}

export async function listInvites(env, input, nowMs = Date.now()) {
  const db = signalDb(env);
  if (!db) return notConfigured();
  const code = normaliseCode(input && input.code);
  await ensureSchema(db);
  const auth = await authenticate(db, code, input && input.hostToken);
  if (!auth || auth.role !== "host") return fail("unauthorized", 401);
  const rows = await db.prepare(
    "SELECT id, label, single_use, used_by, revoked FROM signal_invites WHERE room_code = ? ORDER BY created_at",
  ).bind(code).all();
  return json({ ok: true, invites: (rows.results || []).map((r) => ({
    id: r.id, label: r.label, singleUse: !!r.single_use,
    usedBy: r.used_by, revoked: !!r.revoked })) });
}

/** Revoking an invite also removes any peer who joined through it. */
export async function revokeInvite(env, input, nowMs = Date.now()) {
  const db = signalDb(env);
  if (!db) return notConfigured();
  const code = normaliseCode(input && input.code);
  await ensureSchema(db);
  const auth = await authenticate(db, code, input && input.hostToken);
  if (!auth || auth.role !== "host") return fail("unauthorized", 401);
  const inviteId = String(input.inviteId || "");
  const res = await db.prepare(
    "UPDATE signal_invites SET revoked = 1 WHERE room_code = ? AND id = ?",
  ).bind(code, inviteId).run();
  if (!res || !res.meta || res.meta.changes === 0) return fail("invite_not_found", 404);
  await db.prepare(
    "UPDATE signal_peers SET status = 'rejected' WHERE room_code = ? AND invite_id = ?",
  ).bind(code, inviteId).run();
  return json({ ok: true, inviteId, revoked: true });
}

export async function unlockRoom(env, input, nowMs = Date.now()) {
  const db = signalDb(env);
  if (!db) return notConfigured();
  const code = normaliseCode(input && input.code);
  await ensureSchema(db);
  const auth = await authenticate(db, code, input && input.hostToken);
  if (!auth || auth.role !== "host") return fail("unauthorized", 401);
  await db.prepare("UPDATE signal_rooms SET locked = 0, join_attempts = 0 WHERE code = ?").bind(code).run();
  return json({ ok: true, code, locked: false });
}

export async function closeRoom(env, input) {
  const db = signalDb(env);
  if (!db) return notConfigured();
  const code = normaliseCode(input && input.code);
  await ensureSchema(db);
  const auth = await authenticate(db, code, input && input.hostToken);
  if (!auth || auth.role !== "host") return fail("unauthorized", 401);
  await deleteRoom(db, code);
  return json({ ok: true, code, closed: true });
}

export async function leaveRoom(env, input) {
  const db = signalDb(env);
  if (!db) return notConfigured();
  const code = normaliseCode(input && input.code);
  await ensureSchema(db);
  const auth = await authenticate(db, code, input && input.token);
  if (!auth || auth.role !== "peer") return fail("unauthorized", 401);
  await db.prepare("UPDATE signal_peers SET status = 'left' WHERE id = ?").bind(auth.id).run();
  return json({ ok: true, left: true });
}
