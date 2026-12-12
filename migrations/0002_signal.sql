-- P2P signalling (Stackpile) — D1 schema, migration 0002.
--
-- Owner setup (one time): create a D1 database and bind it as SIGNAL_DB in
-- the Cloudflare Pages project (Settings → Functions → D1 database bindings),
-- then redeploy. The Pages Function creates these tables lazily with
-- CREATE TABLE IF NOT EXISTS, so applying this file is optional; it is kept
-- as the schema of record:
--   npx wrangler d1 execute <db-name> --remote --file=migrations/0002_signal.sql
--
-- Stores introductions only: room codes, hashed tokens, join status and
-- SDP/ICE payloads in transit. No file, whiteboard or chat content is ever
-- stored — that traffic is peer-to-peer over WebRTC. Rooms expire after
-- 15 minutes idle and their rows are deleted.

CREATE TABLE IF NOT EXISTS signal_rooms (
  code              TEXT PRIMARY KEY,
  kind              TEXT NOT NULL CHECK (kind IN ('share', 'whiteboard')),
  host_token_hash   TEXT NOT NULL,
  secret_proof_hash TEXT NOT NULL,
  join_attempts     INTEGER NOT NULL DEFAULT 0,
  locked            INTEGER NOT NULL DEFAULT 0,
  host_ip_hash      TEXT,
  created_at        INTEGER NOT NULL,
  last_seen_at      INTEGER NOT NULL,
  expires_at        INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS signal_peers (
  id           TEXT PRIMARY KEY,
  room_code    TEXT NOT NULL,
  name         TEXT NOT NULL,
  token_hash   TEXT NOT NULL,
  invite_id    TEXT,
  status       TEXT NOT NULL DEFAULT 'pending'
               CHECK (status IN ('pending', 'approved', 'rejected', 'left')),
  ip_hash      TEXT,
  created_at   INTEGER NOT NULL,
  last_seen_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_signal_peers_room ON signal_peers (room_code, status);

CREATE TABLE IF NOT EXISTS signal_invites (
  id          TEXT PRIMARY KEY,
  room_code   TEXT NOT NULL,
  token_hash  TEXT NOT NULL,
  label       TEXT NOT NULL DEFAULT '',
  single_use  INTEGER NOT NULL DEFAULT 1,
  used_by     TEXT,
  revoked     INTEGER NOT NULL DEFAULT 0,
  created_at  INTEGER NOT NULL,
  expires_at  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_signal_invites_room ON signal_invites (room_code);

CREATE TABLE IF NOT EXISTS signal_messages (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  room_code  TEXT NOT NULL,
  from_id    TEXT NOT NULL,
  to_id      TEXT NOT NULL,
  type       TEXT NOT NULL CHECK (type IN ('offer', 'answer', 'ice', 'bye')),
  payload    TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_signal_messages_room
  ON signal_messages (room_code, to_id, id);

CREATE TABLE IF NOT EXISTS signal_rate (
  key          TEXT PRIMARY KEY,
  window_start INTEGER NOT NULL,
  count        INTEGER NOT NULL
);
