/** P2P signalling — pure constants and validation (no I/O).
 *
 * The signalling service only introduces browsers to each other: it stores a
 * short room code, hashed tokens, join requests and the SDP/ICE connection
 * details peers exchange while joining. File contents, whiteboard contents
 * and chat never reach this code — they travel peer-to-peer over WebRTC.
 * There is deliberately no file storage anywhere in this design.
 */

export const ROOM_CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // 31 unambiguous symbols
export const ROOM_CODE_LENGTH = 6;
export const ROOM_TTL_MS = 15 * 60 * 1000; // 15-minute idle expiry
export const MAX_JOIN_ATTEMPTS_PER_ROOM = 10; // then the room locks
export const MAX_ROOMS_PER_IP_PER_HOUR = 10;
export const MAX_JOINS_PER_IP_PER_HOUR = 30;
export const MAX_MESSAGES_PER_ROOM = 2000;
export const MAX_PAYLOAD_CHARS = 32768; // one SDP offer/answer fits easily
export const MAX_NAME_CHARS = 40;
export const MAX_LABEL_CHARS = 60;
export const PEER_CAPS = { share: 10, whiteboard: 8 }; // approved peers, host excluded for share
export const MAX_PENDING_PER_ROOM = 20;
export const MESSAGE_TYPES = new Set(["offer", "answer", "ice", "bye"]);
export const ROOM_KINDS = new Set(["share", "whiteboard"]);

export function isRoomCode(value) {
  if (typeof value !== "string") return false;
  const code = value.trim().toUpperCase();
  if (code.length !== ROOM_CODE_LENGTH) return false;
  for (const ch of code) if (!ROOM_CODE_ALPHABET.includes(ch)) return false;
  return true;
}

export function normaliseCode(value) {
  return typeof value === "string" ? value.trim().toUpperCase() : "";
}

/** Random room code from an injectable byte source (tests stay deterministic). */
export function makeRoomCode(randomBytes) {
  const bytes = randomBytes(ROOM_CODE_LENGTH * 2);
  let code = "";
  for (const b of bytes) {
    if (code.length >= ROOM_CODE_LENGTH) break;
    // Reject bytes that would bias the alphabet distribution.
    if (b >= 248) continue; // 248 = 8 * 31
    code += ROOM_CODE_ALPHABET[b % ROOM_CODE_ALPHABET.length];
  }
  while (code.length < ROOM_CODE_LENGTH) {
    code += ROOM_CODE_ALPHABET[randomBytes(1)[0] % ROOM_CODE_ALPHABET.length];
  }
  return code;
}

export function sanitiseName(value, fallback = "Guest") {
  const clean = String(value == null ? "" : value)
    .replace(/[<>\u0000-\u001f\u007f]/g, "")
    .trim()
    .slice(0, MAX_NAME_CHARS);
  return clean || fallback;
}

export function sanitiseLabel(value) {
  return String(value == null ? "" : value)
    .replace(/[<>\u0000-\u001f\u007f]/g, "")
    .trim()
    .slice(0, MAX_LABEL_CHARS);
}

export function validateCreate(input) {
  const kind = input && typeof input.kind === "string" ? input.kind : "";
  if (!ROOM_KINDS.has(kind)) return { ok: false, error: "invalid_kind" };
  return { ok: true, value: { kind } };
}

export function validateJoin(input) {
  if (!input || !isRoomCode(input.code)) return { ok: false, error: "invalid_code" };
  return {
    ok: true,
    value: {
      code: normaliseCode(input.code),
      name: sanitiseName(input.name),
      proof: typeof input.proof === "string" ? input.proof.slice(0, 128) : "",
      inviteToken: typeof input.inviteToken === "string" ? input.inviteToken.slice(0, 128) : "",
    },
  };
}

export function validateSend(input) {
  if (!input || !isRoomCode(input.code)) return { ok: false, error: "invalid_code" };
  if (!MESSAGE_TYPES.has(input.type)) return { ok: false, error: "invalid_type" };
  if (typeof input.to !== "string" || !/^(host|[a-z0-9-]{4,64})$/.test(input.to)) {
    return { ok: false, error: "invalid_recipient" };
  }
  if (typeof input.payload !== "string" || input.payload.length === 0) {
    return { ok: false, error: "invalid_payload" };
  }
  if (input.payload.length > MAX_PAYLOAD_CHARS) return { ok: false, error: "payload_too_large" };
  return {
    ok: true,
    value: { code: normaliseCode(input.code), to: input.to, type: input.type, payload: input.payload },
  };
}

/** Fixed-window rate-limit decision, pure so it is unit-testable. */
export function rateDecision(row, nowMs, limit, windowMs) {
  if (!row || nowMs - row.window_start >= windowMs) {
    return { allowed: true, count: 1, windowStart: nowMs };
  }
  if (row.count >= limit) return { allowed: false, count: row.count, windowStart: row.window_start };
  return { allowed: true, count: row.count + 1, windowStart: row.window_start };
}

export function isExpired(room, nowMs) {
  return !room || room.expires_at <= nowMs;
}
