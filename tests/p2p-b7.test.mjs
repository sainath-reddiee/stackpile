/* B7 P2P Share + whiteboard collaboration tests.
   Signalling service against a real SQLite-backed D1 fake (node:sqlite),
   core validation, manual-code codec, compress/encrypt, transfer protocol,
   and static honesty checks (privacy copy, TURN relay fallback, sponsors untouched).
   Run: node tests/p2p-b7.test.mjs */
import fs from "node:fs";
import assert from "node:assert";
import vm from "node:vm";
import { DatabaseSync } from "node:sqlite";
import * as core from "../functions/_lib/signal/core.js";
import * as signal from "../functions/_lib/signal/service.js";

const root = new URL("../", import.meta.url);
const read = (p) => fs.readFileSync(new URL(p, root), "utf8");
let n = 0;
const eq = (got, want, msg) => { assert.deepStrictEqual(got, want, msg); n++; };
const ok = (cond, msg) => { assert.ok(cond, msg); n++; };

/* ---------- D1 fake over node:sqlite ---------- */
function fakeD1() {
  const db = new DatabaseSync(":memory:");
  const wrap = (sql, params = []) => ({
    bind: (...p) => wrap(sql, p),
    async first() { return db.prepare(sql).get(...params) || null; },
    async all() { return { results: db.prepare(sql).all(...params) }; },
    async run() {
      const r = db.prepare(sql).run(...params);
      return { meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } };
    },
    _sql: sql, _params: params,
  });
  return {
    prepare: (sql) => wrap(sql),
    async batch(stmts) {
      const out = [];
      db.exec("BEGIN");
      try {
        for (const s of stmts) out.push(await s.run());
        db.exec("COMMIT");
      } catch (e) { db.exec("ROLLBACK"); throw e; }
      return out;
    },
    _db: db,
  };
}
const req = (ip = "203.0.113.7") => new Request("https://stackpile.dev/api/signal/rooms", {
  method: "POST", headers: { "cf-connecting-ip": ip },
});
const body = async (res) => ({ status: res.status, data: await res.json() });

/* ---------- core validation ---------- */
{
  ok(core.isRoomCode("ABC234"), "valid code");
  ok(!core.isRoomCode("ABC23"), "short code rejected");
  ok(!core.isRoomCode("ABC23O"), "ambiguous O rejected");
  ok(!core.isRoomCode("ABC231"), "ambiguous 1 rejected");
  eq(core.normaliseCode(" abc234 "), "ABC234", "normalise");
  let seed = 7;
  const bytes = (len) => Uint8Array.from({ length: len }, () => (seed = (seed * 37 + 11) % 251));
  const code = core.makeRoomCode(bytes);
  ok(core.isRoomCode(code), "generated code valid: " + code);
  eq(core.sanitiseName("<b>Ada</b>"), "bAda/b", "name sanitised");
  eq(core.sanitiseName(""), "Guest", "name fallback");
  eq(core.validateCreate({ kind: "share" }).ok, true, "kind share");
  eq(core.validateCreate({ kind: "nope" }).ok, false, "kind rejected");
  eq(core.validateSend({ code: "ABC234", to: "host", type: "offer", payload: "x" }).ok, true, "send ok");
  eq(core.validateSend({ code: "ABC234", to: "host", type: "file", payload: "x" }).ok, false, "file type cannot ride signalling");
  eq(core.validateSend({ code: "ABC234", to: "host", type: "offer", payload: "x".repeat(40000) }).error,
    "payload_too_large", "payload cap");
  const d1 = core.rateDecision(null, 1000, 2, 60000);
  eq([d1.allowed, d1.count], [true, 1], "rate first");
  eq(core.rateDecision({ window_start: 1000, count: 2 }, 2000, 2, 60000).allowed, false, "rate capped");
  eq(core.rateDecision({ window_start: 1000, count: 2 }, 70000, 2, 60000).allowed, true, "rate window resets");
  eq(core.ROOM_TTL_MS, 15 * 60 * 1000, "15-min expiry");
  eq(core.PEER_CAPS.whiteboard, 8, "whiteboard cap 8");
}

/* ---------- not configured: honest 503, never faked ---------- */
{
  const h = await body(await signal.health({}));
  eq([h.data.ok, h.data.configured, h.data.turn], [true, false, false], "health unconfigured, no TURN");
  const c = await body(await signal.createRoom({}, req(), { kind: "share" }));
  eq([c.status, c.data.error], [503, "signalling_not_configured"], "create 503 without binding");
}

/* ---------- ICE / TURN relay fallback ---------- */
{
  const stunOnly = await body(await signal.iceServers({}, req(), {}));
  eq([stunOnly.data.ok, stunOnly.data.turn], [true, false], "ice: STUN-only when TURN unconfigured");
  ok(JSON.stringify(stunOnly.data.iceServers).includes("stun:"), "ice: STUN servers present");

  let seenUrl = "", seenAuth = "";
  const fakeFetch = async (url, opts) => {
    seenUrl = url; seenAuth = opts.headers.Authorization;
    return { ok: true, json: async () => ({ iceServers: [
      { urls: ["stun:stun.cloudflare.com:3478"] },
      { urls: ["turn:turn.cloudflare.com:3478?transport=udp", "turns:turn.cloudflare.com:443?transport=tcp"],
        username: "u1", credential: "c1" },
    ] }) };
  };
  const relay = await body(await signal.iceServers(
    { TURN_KEY_ID: "key123", TURN_KEY_API_TOKEN: "secret456" }, req(), {}, fakeFetch));
  eq([relay.data.ok, relay.data.turn], [true, true], "ice: TURN relay when configured");
  ok(seenUrl.includes("/turn/keys/key123/credentials/generate-ice-servers"), "ice: Cloudflare credential endpoint");
  eq(seenAuth, "Bearer secret456", "ice: key secret stays server-side in Authorization header");
  ok(JSON.stringify(relay.data.iceServers).includes("turn:"), "ice: relay urls returned");
  ok(!JSON.stringify(relay.data).includes("secret456"), "ice: long-lived secret never returned to browser");

  const generic = await body(await signal.iceServers(
    { TURN_URLS: "turn:relay.example:3478,turns:relay.example:5349", TURN_USERNAME: "u", TURN_CREDENTIAL: "c" },
    req(), {}));
  eq(generic.data.turn, true, "ice: generic TURN env supported");
  const h2 = await body(await signal.health({ TURN_KEY_ID: "k", TURN_KEY_API_TOKEN: "s" }));
  eq(h2.data.turn, true, "health reports TURN when configured");
  eq([h2.data.turnConfigured, h2.data.relayVerified], [true, null], "health: configured != relay verified");
  for (const [status, label] of [[401, "mint_401"], [404, "mint_404"]]) {
    const bad = await body(await signal.iceServers(
      { TURN_KEY_ID: "key123", TURN_KEY_API_TOKEN: "secret456" }, req(), {},
      async () => ({ ok: false, status, json: async () => ({}) })));
    eq([bad.data.turn, bad.data.turnConfigured, bad.data.turnError], [false, true, label], `ice: ${label} diagnostic, STUN fallback`);
    ok(!JSON.stringify(bad.data).includes("secret456"), `ice: ${label} leaks no secret`);
  }
  const net = await body(await signal.iceServers(
    { TURN_KEY_ID: "key123", TURN_KEY_API_TOKEN: "secret456" }, req(), {},
    async () => { throw new Error("down"); }));
  eq(net.data.turnError, "mint_network", "ice: mint_network diagnostic");
}

/* ---------- full room lifecycle ---------- */
const env = { SIGNAL_DB: fakeD1() };
let room, guest, guest2;
{
  const c = await body(await signal.createRoom(env, req(), { kind: "share" }));
  eq(c.status, 200, "room created");
  room = c.data;
  ok(core.isRoomCode(room.code), "room code shape");
  ok(room.hostToken.length >= 32 && room.secret.length >= 32, "tokens issued");
  eq(room.expiresAt - Date.now() <= core.ROOM_TTL_MS, true, "expiry within 15 min");

  // wrong link key counts toward lock; right key joins pending
  const badProof = await signal.secretProof("wrong-secret", room.code);
  const bad = await body(await signal.joinRoom(env, req(), { code: room.code, name: "Mallory", proof: badProof }));
  eq([bad.status, bad.data.error], [403, "bad_link_key"], "bad link key rejected");
  const proof = await signal.secretProof(room.secret, room.code);
  const j = await body(await signal.joinRoom(env, req(), { code: room.code, name: "Ada", proof }));
  eq([j.status, j.data.status, j.data.viaLinkKey], [200, "pending", true], "join pending via link key");
  guest = j.data;

  // unapproved peer cannot send signalling
  const early = await body(await signal.send(env, {
    code: room.code, token: guest.peerToken, to: "host", type: "answer", payload: "{}",
  }));
  eq([early.status, early.data.error], [403, "not_approved"], "pending peer cannot signal");

  // host polls, sees pending, approves
  const poll1 = await body(await signal.poll(env, { code: room.code, token: room.hostToken, since: 0 }));
  eq(poll1.data.peers.map((p) => [p.name, p.status]), [["Ada", "pending"]], "host sees pending guest");
  const dec = await body(await signal.decide(env, {
    code: room.code, hostToken: room.hostToken, peerId: guest.peerId, decision: "approve",
  }));
  eq(dec.data.status, "approved", "host approves");

  // offer/answer/ice relay both ways, ordered, since-filtered
  await signal.send(env, { code: room.code, token: room.hostToken, to: guest.peerId, type: "offer", payload: "{\"sdp\":\"o\"}" });
  await signal.send(env, { code: room.code, token: guest.peerToken, to: "host", type: "answer", payload: "{\"sdp\":\"a\"}" });
  await signal.send(env, { code: room.code, token: guest.peerToken, to: "host", type: "ice", payload: "{\"c\":1}" });
  const gp = await body(await signal.poll(env, { code: room.code, token: guest.peerToken, since: 0 }));
  eq(gp.data.messages.map((m) => m.type), ["offer"], "guest receives offer only");
  eq(gp.data.selfStatus, "approved", "guest sees approval");
  const hp = await body(await signal.poll(env, { code: room.code, token: room.hostToken, since: 0 }));
  eq(hp.data.messages.map((m) => m.type), ["answer", "ice"], "host receives answer+ice");
  const hp2 = await body(await signal.poll(env, {
    code: room.code, token: room.hostToken, since: hp.data.messages.at(-1).id,
  }));
  eq(hp2.data.messages.length, 0, "since filter drains");

  // code-only joiner also lands pending (host approval is the gate)
  const j2 = await body(await signal.joinRoom(env, req(), { code: room.code, name: "Code Only" }));
  eq([j2.data.status, j2.data.viaLinkKey], ["pending", false], "code-only join pending");
  guest2 = j2.data;
  const rej = await body(await signal.decide(env, {
    code: room.code, hostToken: room.hostToken, peerId: guest2.peerId, decision: "reject",
  }));
  eq(rej.data.status, "rejected", "host rejects");
  const gp2 = await body(await signal.poll(env, { code: room.code, token: guest2.peerToken, since: 0 }));
  eq(gp2.data.selfStatus, "rejected", "rejected guest told");

  // auth failures
  eq((await body(await signal.poll(env, { code: room.code, token: "nope", since: 0 }))).status, 401, "bad token 401");
  eq((await body(await signal.decide(env, {
    code: room.code, hostToken: guest.peerToken, peerId: guest.peerId, decision: "reject",
  }))).status, 401, "guest cannot decide");
}

/* ---------- per-receiver invites: single-use + revoke kicks peer ---------- */
{
  const inv = await body(await signal.createInvite(env, {
    code: room.code, hostToken: room.hostToken, label: "For Ada's laptop", singleUse: true,
  }));
  eq(inv.data.ok, true, "invite created");
  const j = await body(await signal.joinRoom(env, req(), {
    code: room.code, name: "Invitee", inviteToken: inv.data.inviteToken,
  }));
  eq([j.data.status, j.data.viaInvite], ["pending", true], "invite join pending");
  const again = await body(await signal.joinRoom(env, req(), {
    code: room.code, name: "Second", inviteToken: inv.data.inviteToken,
  }));
  eq([again.status, again.data.error], [403, "invite_invalid"], "single-use invite cannot be reused");
  await signal.decide(env, { code: room.code, hostToken: room.hostToken, peerId: j.data.peerId, decision: "approve" });
  const rev = await body(await signal.revokeInvite(env, {
    code: room.code, hostToken: room.hostToken, inviteId: inv.data.inviteId,
  }));
  eq(rev.data.revoked, true, "invite revoked");
  const p = await body(await signal.poll(env, { code: room.code, token: j.data.peerToken, since: 0 }));
  eq(p.data.selfStatus, "rejected", "revoke removes the peer who used it");
  const list = await body(await signal.listInvites(env, { code: room.code, hostToken: room.hostToken }));
  eq(list.data.invites[0].revoked, true, "invite list shows revoked");
  ok(!JSON.stringify(list.data).includes(inv.data.inviteToken), "invite token never listed back");
}

/* ---------- lock after failed attempts + host unlock ---------- */
{
  const c = await body(await signal.createRoom(env, req("198.51.100.9"), { kind: "whiteboard" }));
  const code = c.data.code;
  for (let i = 0; i < core.MAX_JOIN_ATTEMPTS_PER_ROOM; i++) {
    await signal.joinRoom(env, req("198.51.100.10"), {
      code, name: "Guesser", proof: await signal.secretProof("guess" + i, code),
    });
  }
  const locked = await body(await signal.joinRoom(env, req("198.51.100.11"), { code, name: "Late" }));
  eq([locked.status, locked.data.error], [423, "room_locked"], "room locks after failed attempts");
  await signal.unlockRoom(env, { code, hostToken: c.data.hostToken });
  const after = await body(await signal.joinRoom(env, req("198.51.100.12"), { code, name: "Late" }));
  eq(after.data.status, "pending", "host unlock reopens joins");
}

/* ---------- expiry + close delete everything ---------- */
{
  const t0 = Date.now();
  const c = await body(await signal.createRoom(env, req("192.0.2.5"), { kind: "share" }, t0));
  const late = await body(await signal.joinRoom(env, req(), { code: c.data.code, name: "Late" },
    t0 + core.ROOM_TTL_MS + 1000));
  eq([late.status, late.data.error], [410, "room_expired"], "expired room refuses joins");
  const rows = env.SIGNAL_DB._db.prepare("SELECT COUNT(*) AS n FROM signal_rooms WHERE code = ?")
    .get(c.data.code);
  eq(rows.n, 0, "expired room rows deleted");

  const closed = await body(await signal.closeRoom(env, { code: room.code, hostToken: room.hostToken }));
  eq(closed.data.closed, true, "host closes room");
  const gone = await body(await signal.poll(env, { code: room.code, token: room.hostToken, since: 0 }));
  eq(gone.status, 401, "closed room is gone");
  const left = env.SIGNAL_DB._db.prepare(
    "SELECT (SELECT COUNT(*) FROM signal_messages WHERE room_code=?) AS m," +
    "(SELECT COUNT(*) FROM signal_peers WHERE room_code=?) AS p").get(room.code, room.code);
  eq([left.m, left.p], [0, 0], "close deletes messages and peers — no file data anywhere");
}

/* ---------- rate limits per IP ---------- */
{
  const ip = "203.0.113.99";
  let last;
  for (let i = 0; i <= core.MAX_ROOMS_PER_IP_PER_HOUR; i++) {
    last = await body(await signal.createRoom(env, req(ip), { kind: "share" }));
  }
  eq([last.status, last.data.error], [429, "rate_limited"], "room creation rate limited per IP");
}

/* ---------- client core: manual codec, crypto, transfer protocol ---------- */
function loadCore() {
  const sandbox = { console, crypto, TextEncoder, TextDecoder, Blob, Response,
    CompressionStream, DecompressionStream, btoa, atob, setTimeout, clearTimeout,
    setInterval, clearInterval, URLSearchParams, location: { origin: "https://stackpile.dev", search: "", hash: "" },
    navigator: {}, fetch: () => Promise.reject(new Error("offline")) };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(read("assets/js/p2p-core.js"), sandbox, { filename: "p2p-core.js" });
  return sandbox.StackpileP2P;
}
const P = loadCore();
{
  const sdp = "v=0\r\no=- 123 2 IN IP4 127.0.0.1\r\n" + "a=candidate:1 1 udp 1 192.168.1.2 5000 typ host\r\n".repeat(20);
  const codeText = await P.encodeManual({ type: "offer", sdp });
  ok(codeText.startsWith("SP1.") || codeText.startsWith("SP0."), "manual code prefix");
  ok(codeText.length < sdp.length, "manual code compresses SDP");
  const back = await P.decodeManual(codeText);
  eq([back.type, back.sdp], ["offer", sdp], "manual round-trip exact");
  await assert.rejects(P.decodeManual("hello"), /does not look like/, "garbage code refused"); n++;
  await assert.rejects(P.decodeManual("SP0.!!!"), /damaged/, "damaged code refused"); n++;

  const plain = new TextEncoder().encode("fictional invoice total 59000 ".repeat(200));
  const packed = await P.compressBytes(plain);
  ok(packed && packed.length < plain.length, "compress shrinks text");
  eq(Buffer.from(await P.decompressBytes(packed)).equals(Buffer.from(plain)), true, "decompress exact");
  const enc = await P.encryptBytes(plain, "correct horse");
  ok(!Buffer.from(enc.data).includes("fictional"), "ciphertext hides plaintext");
  eq(Buffer.from(await P.decryptBytes(enc.data, "correct horse", enc.salt, enc.iv)).equals(Buffer.from(plain)),
    true, "decrypt exact");
  await assert.rejects(P.decryptBytes(enc.data, "wrong", enc.salt, enc.iv), undefined, "wrong password fails"); n++;

  // transfer protocol over a fake ordered channel pair
  const received = [];
  let ackFn = null;
  const receiver = P.makeReceiver({
    onOffer: async (meta) => meta.name === "demo.bin",
    onFile: (meta, bytes) => received.push({ meta, bytes }),
    onError: (t) => { throw new Error(t); },
  });
  const link = {
    sendJson: (obj) => receiver.handleJson(obj, (reply) => { if (reply.t === "file-ack" && ackFn) ackFn(reply.ok, reply.why); }),
    sendBinary: async (buf) => receiver.handleBinary(buf),
  };
  const payload = new Uint8Array(200000).map((_, i) => i % 251);
  await P.sendPayload(link, payload, { name: "demo.bin", type: "application/octet-stream", originalSize: payload.length }, {
    registerAck: (id, fn) => { ackFn = fn; },
    unregisterAck: () => { ackFn = null; },
  });
  eq(received.length, 1, "file received once");
  eq(Buffer.from(received[0].bytes).equals(Buffer.from(payload)), true, "200KB payload byte-exact over chunks");

  // declined offer rejects the sender
  await assert.rejects(P.sendPayload(link, payload, { name: "nope.bin", originalSize: 1 }, {
    registerAck: (id, fn) => { ackFn = fn; }, unregisterAck: () => {},
  }), /declined/, "declined offer surfaces"); n++;

  ok(P.PRIVACY_LONG.includes("never pass through our server"), "privacy copy: signalling never sees content");
  ok(P.PRIVACY_LONG.includes("TURN relay"), "privacy copy: relay fallback disclosed");
  ok(P.PRIVACY_LONG.includes("cannot read your files"), "privacy copy: relay cannot read content");
  ok(P.NAT_MESSAGE.includes("relay fallback"), "NAT failure copy mentions relay attempt");
}

/* ---------- static honesty + wiring checks ---------- */
{
  const share = read("assets/tools/files/p2p-share.js");
  const wb = read("assets/tools/design/whiteboard.js");
  const coreJs = read("assets/js/p2p-core.js");
  ok(share.includes("per-receiver") || share.includes("Per-receiver"), "share: per-receiver links UI");
  ok(share.includes("Keep this tab open") || share.includes("keep the tab open") || share.includes("Keep the tab open"), "share: keep-tab-open warning");
  ok(wb.includes("wb-cursor") && wb.includes("wb-chat") && wb.includes("wb-laser"), "whiteboard: cursors/chat/laser");
  ok(!wb.includes("solo by design: there is no room"), "whiteboard: solo copy gone");
  ok(coreJs.includes("unreachable: true") && coreJs.includes("no-store"), "health: retry + unreachable state, not false not-configured");
  ok(coreJs.includes("loadIceServers"), "client fetches ICE config (STUN+TURN)");
  ok(coreJs.includes("stun:"), "STUN fallback configured");
  ok(coreJs.includes("qrcode-generator.js"), "QR vendor generator loaded on demand (blank-QR fix)");
  ok(coreJs.includes("_armTimeout"), "connect timeout arms at negotiation, not construction");
  ok(share.includes('data-sendto=\\"manual\\"'), "manual peer send button rendered");
  ok(!share.includes("} else if (manualLink)"), "manual row not hidden behind room session");
  ok(share.includes("resetJoinLabel"), "stale join label reset wired");
  const privacy = read("assets/js/app-part-13.js");
  ok(privacy.includes("P2P Share and Whiteboard rooms"), "privacy page section present");
  ok(privacy.includes("No file is ever stored server-side"), "privacy: no server file storage");
  const index = read("index.html");
  ok(index.includes('id="faq-how-does-p2p-share-work"'), "homepage FAQ entry");
  ok(share.includes("/assets/js/p2p-core.js"), "core script wired (lazy, from p2p-share)");
  const manifest = JSON.parse(read("assets/tools/manifest.json"));
  eq(manifest["p2p-share"].file, "files/p2p-share.js", "manifest entry");
  const recent = read("assets/js/recent-files.js");
  ok(recent.includes("data-rf-share") && recent.includes("__spPendingShare"), "recent share button");
  const gst = read("assets/tools/business-and-finance/gst-invoice.js");
  ok(gst.includes("giShare") && gst.includes("Share PDF via P2P"), "GST share button");
  const sponsorsCore = read("functions/_lib/sponsors/core.js");
  ok(sponsorsCore.includes("SPONSORS_CHECKOUT_ENABLED"), "sponsors gate untouched");
  const signalSvc = read("functions/_lib/signal/service.js");
  ok(!signalSvc.includes("SPONSORS_DB"), "signalling does not reuse sponsors DB");
  ok(signalSvc.includes("SIGNAL_DB"), "signalling binding named");
  const migration = read("migrations/0002_signal.sql");
  ok(migration.includes("signal_rooms") && !/file_data|blob/i.test(migration), "migration has no file storage");
}

console.log(`p2p-b7: ${n} assertions passed`);
