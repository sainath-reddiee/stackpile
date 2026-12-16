/* Stackpile P2P core — shared by P2P Share and Whiteboard collaboration.
 *
 * Two ways to connect, same encrypted WebRTC data channel either way:
 *  1. Room mode: a 6-character code + link/QR. Our server (Cloudflare, on
 *     stackpile.dev) only introduces the browsers — it stores the room code
 *     and passes connection details (SDP/ICE) between them while they join.
 *     Files, board contents and chat travel directly browser-to-browser and
 *     never pass through the server. Rooms expire after 15 minutes idle,
 *     every join needs host approval, and per-receiver invite links can be
 *     revoked. The link key lives in the URL fragment (#k=…), which browsers
 *     do not send to servers; joiners prove they hold it without sending it.
 *  2. Manual mode: exchange connection codes by copy-paste or QR. No server
 *     is contacted at all. Slower, but works even if signalling is off.
 *
 * Direct connection first (STUN). If no direct path exists (symmetric
 * NAT, strict corporate/mobile), a TURN relay fallback carries the same
 * DTLS-encrypted traffic: the relay sees IP addresses and byte volume,
 * never plaintext file/board/chat content. The tool says when a relay
 * is in use.
 */
(function () {
  "use strict";

  var PRIVACY_SHORT =
    "Files go directly browser-to-browser, encrypted. Our server only " +
    "introduces you — it never sees your files. Approve every joiner. " +
    "If a direct path is impossible, an encrypted relay fallback may carry the traffic.";
  var PRIVACY_LONG =
    "When you create a room, our server (Cloudflare, on stackpile.dev) stores " +
    "a short room code and passes connection details (the technical addresses " +
    "your browsers need to find each other) between you and the people you " +
    "invite. That is all it does. Your files, your whiteboard, and your chat " +
    "travel directly between browsers over an encrypted WebRTC connection and " +
    "never pass through our server, so we cannot see, store, or recover them. " +
    "The server does see that a room was created, when, and the network " +
    "addresses of the browsers joining it — that is unavoidable for " +
    "connecting you — and room records are deleted when the room closes or " +
    "expires. Anyone with your room code can ask to join, which is why every " +
    "join needs your approval; links with a # key in them are stronger than " +
    "the code alone, so share links, not just codes, for anything sensitive. " +
    "Browsers first try a direct path (public STUN servers help find it and " +
    "see your IP address while doing so). If no direct path exists — " +
    "symmetric NAT or a strict corporate/mobile network — a TURN relay " +
    "fallback carries the same DTLS-encrypted traffic so the connection " +
    "still works. The relay (Cloudflare) sees the browsers' IP addresses, " +
    "connection timing and how many bytes move, but the content stays " +
    "encrypted end to end: it cannot read your files, board or chat, and " +
    "nothing is stored. The tool tells you when a relay is in use.";

  var STUN = [
    { urls: "stun:stun.cloudflare.com:3478" },
    { urls: "stun:stun.l.google.com:19302" }
  ];
  var CONNECT_TIMEOUT_MS = 45000;
  var iceCache = null, iceCacheAt = 0;
  /* Fetch STUN+TURN config from our signalling API (short-lived relay
     credentials minted server-side). Falls back to STUN-only offline /
     manual-with-no-server, so manual mode still works with no server. */
  function loadIceServers() {
    if (iceCache && Date.now() - iceCacheAt < 30 * 60 * 1000) return Promise.resolve(iceCache);
    return api("ice", {}).then(function (data) {
      if (data && data.ok && Array.isArray(data.iceServers) && data.iceServers.length) {
        iceCache = data.iceServers; iceCacheAt = Date.now();
        return iceCache;
      }
      return STUN;
    }).catch(function () { return STUN; });
  }
  var CHUNK = 65536;

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function fmtBytes(n) {
    if (!isFinite(n)) return "—";
    if (n < 1024) return n + " B";
    var units = ["KB", "MB", "GB", "TB"], v = n / 1024, i = 0;
    while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
    return (v >= 100 ? Math.round(v) : v.toFixed(1)) + " " + units[i];
  }
  function fmtSpeed(bytesPerSec) {
    if (!bytesPerSec || !isFinite(bytesPerSec)) return "";
    return fmtBytes(bytesPerSec) + "/s";
  }
  function hex(buf) {
    return Array.prototype.map.call(new Uint8Array(buf), function (b) {
      return b.toString(16).padStart(2, "0");
    }).join("");
  }
  function sha256Hex(text) {
    return crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(text))).then(hex);
  }
  function secretProof(secret, code) {
    return sha256Hex("stackpile-join:" + secret + ":" + code);
  }
  function randomName() {
    var words = ["River", "Mango", "Comet", "Harbour", "Pepper", "Summit", "Willow", "Quartz"];
    var buf = new Uint8Array(2); crypto.getRandomValues(buf);
    return words[buf[0] % words.length] + " " + (10 + (buf[1] % 90));
  }

  /* ---------- signalling API ---------- */
  function api(action, body) {
    return fetch("/api/signal/" + action, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body || {})
    }).then(function (res) {
      return res.json().catch(function () { return { ok: false, error: "bad_response" }; })
        .then(function (data) { data._status = res.status; return data; });
    });
  }
  function health(attempt) {
    attempt = attempt || 0;
    return fetch("/api/signal/health", { cache: "no-store" }).then(function (r) {
      if (!r.ok) throw new Error("health_" + r.status);
      return r.json();
    }).catch(function () {
      if (attempt < 2) return new Promise(function (res) { setTimeout(res, 400 * (attempt + 1)); })
        .then(function () { return health(attempt + 1); });
      return { ok: false, configured: null, unreachable: true };
    });
  }
  function buildJoinLink(toolId, code, secret, inviteToken) {
    var frag = [];
    if (secret) frag.push("k=" + encodeURIComponent(secret));
    if (inviteToken) frag.push("t=" + encodeURIComponent(inviteToken));
    return location.origin + "/tool/" + toolId + "?room=" + encodeURIComponent(code) +
      (frag.length ? "#" + frag.join("&") : "");
  }
  function parseJoinLink() {
    var q = new URLSearchParams(location.search);
    var frag = new URLSearchParams((location.hash || "").replace(/^#/, ""));
    var code = (q.get("room") || "").trim().toUpperCase();
    if (!code) return null;
    return { code: code, secret: frag.get("k") || "", inviteToken: frag.get("t") || "" };
  }

  /* ---------- one peer connection + data channel ---------- */
  function PeerLink(hooks, iceServers) {
    this.hooks = hooks || {};
    this.pc = new RTCPeerConnection({ iceServers: iceServers && iceServers.length ? iceServers : STUN });
    this.relay = false;
    this.channel = null;
    this.connected = false;
    this.closed = false;
    this._iceQueue = [];
    this._remoteSet = false;
    var self = this;
    this.pc.onicecandidate = function (e) {
      if (e.candidate && self.hooks.onIce) self.hooks.onIce(e.candidate.toJSON());
    };
    this.pc.ondatachannel = function (e) { self._bindChannel(e.channel); };
    this.pc.onconnectionstatechange = function () {
      var s = self.pc.connectionState;
      // "connected" here can precede the data channel opening; the channel
      // onopen handler is what marks this link usable for sending.
      if ((s === "failed" || s === "disconnected") && !self.closed) {
        if (self.hooks.onState) self.hooks.onState(s);
      }
    };
    this._timer = null;
  }
  /* Timeout counts from negotiation start, not construction: manual
     mode can sit waiting for a pasted answer for minutes, and that
     wait must not burn the connecting timeout. */
  PeerLink.prototype._armTimeout = function () {
    var self = this;
    if (this._timer || this.connected || this.closed) return;
    this._timer = setTimeout(function () {
      if (!self.connected && !self.closed && self.hooks.onTimeout) self.hooks.onTimeout();
    }, CONNECT_TIMEOUT_MS);
  };
  PeerLink.prototype._markConnected = function () {
    if (this.connected) return;
    this.connected = true;
    clearTimeout(this._timer);
    var self = this;
    this._detectRelay().then(function () {
      if (self.hooks.onConnected) self.hooks.onConnected(self);
    });
  };
  PeerLink.prototype._detectRelay = function () {
    var self = this;
    if (!this.pc.getStats) return Promise.resolve(false);
    return this.pc.getStats().then(function (stats) {
      var pair = null, locals = {};
      stats.forEach(function (r) {
        if (r.type === "local-candidate") locals[r.id] = r;
        if (r.type === "candidate-pair" && (r.selected || r.nominated) && r.state === "succeeded") pair = r;
        if (r.type === "transport" && r.selectedCandidatePairId) pair = stats.get(r.selectedCandidatePairId) || pair;
      });
      var local = pair && locals[pair.localCandidateId];
      self.relay = !!(local && local.candidateType === "relay");
      return self.relay;
    }).catch(function () { return false; });
  };
  PeerLink.prototype._bindChannel = function (ch) {
    var self = this;
    this.channel = ch;
    ch.binaryType = "arraybuffer";
    ch.bufferedAmountLowThreshold = 262144;
    ch.onopen = function () { self._markConnected(); };
    if (ch.readyState === "open") self._markConnected();
    ch.onclose = function () { if (!self.closed && self.hooks.onState) self.hooks.onState("closed"); };
    ch.onmessage = function (e) {
      if (typeof e.data === "string") {
        var obj = null;
        try { obj = JSON.parse(e.data); } catch (err) { return; }
        if (self.hooks.onMessage) self.hooks.onMessage(obj);
      } else if (self.hooks.onBinary) {
        self.hooks.onBinary(e.data);
      }
    };
  };
  PeerLink.prototype.createChannel = function () {
    this._bindChannel(this.pc.createDataChannel("stackpile", { ordered: true }));
  };
  PeerLink.prototype.makeOffer = function () {
    var self = this;
    this._armTimeout();
    this.createChannel();
    return this.pc.createOffer().then(function (offer) {
      return self.pc.setLocalDescription(offer).then(function () { return self.pc.localDescription; });
    });
  };
  PeerLink.prototype.acceptOffer = function (sdp) {
    var self = this;
    this._armTimeout();
    return this.pc.setRemoteDescription({ type: "offer", sdp: sdp }).then(function () {
      self._remoteSet = true; self._flushIce();
      return self.pc.createAnswer();
    }).then(function (answer) {
      return self.pc.setLocalDescription(answer).then(function () { return self.pc.localDescription; });
    });
  };
  PeerLink.prototype.acceptAnswer = function (sdp) {
    var self = this;
    this._armTimeout();
    return this.pc.setRemoteDescription({ type: "answer", sdp: sdp }).then(function () {
      self._remoteSet = true; self._flushIce();
    });
  };
  PeerLink.prototype.addIce = function (candidate) {
    if (!candidate) return Promise.resolve();
    if (!this._remoteSet) { this._iceQueue.push(candidate); return Promise.resolve(); }
    return this.pc.addIceCandidate(candidate).catch(function () {});
  };
  PeerLink.prototype._flushIce = function () {
    var q = this._iceQueue; this._iceQueue = [];
    for (var i = 0; i < q.length; i++) this.pc.addIceCandidate(q[i]).catch(function () {});
  };
  PeerLink.prototype.waitIceComplete = function (timeoutMs) {
    var pc = this.pc;
    if (pc.iceGatheringState === "complete") return Promise.resolve();
    return new Promise(function (resolve) {
      var done = false;
      function finish() { if (!done) { done = true; resolve(); } }
      pc.addEventListener("icegatheringstatechange", function () {
        if (pc.iceGatheringState === "complete") finish();
      });
      setTimeout(finish, timeoutMs || 8000);
    });
  };
  PeerLink.prototype.waitOpen = function (timeoutMs) {
    var self = this;
    if (this.channel && this.channel.readyState === "open") return Promise.resolve();
    return new Promise(function (resolve, reject) {
      var started = Date.now();
      var iv = setInterval(function () {
        if (self.channel && self.channel.readyState === "open") { clearInterval(iv); resolve(); }
        else if (self.closed || Date.now() - started > (timeoutMs || 30000)) {
          clearInterval(iv); reject(new Error("channel did not open"));
        }
      }, 50);
    });
  };
  PeerLink.prototype.sendJson = function (obj) {
    if (this.channel && this.channel.readyState === "open") {
      this.channel.send(JSON.stringify(obj));
      return true;
    }
    return false;
  };
  /* Send one binary chunk, waiting for the buffer to drain (backpressure). */
  PeerLink.prototype.sendBinary = function (buf) {
    var ch = this.channel, self = this;
    if (!ch || ch.readyState !== "open") return Promise.reject(new Error("channel closed"));
    function trySend() {
      if (self.closed || ch.readyState !== "open") throw new Error("channel closed");
      if (ch.bufferedAmount > 1048576) {
        return new Promise(function (resolve) {
          var iv = setInterval(function () {
            if (ch.bufferedAmount <= 262144 || ch.readyState !== "open") {
              clearInterval(iv); resolve();
            }
          }, 40);
        }).then(trySend);
      }
      ch.send(buf);
    }
    return Promise.resolve().then(trySend);
  };
  PeerLink.prototype.close = function () {
    this.closed = true;
    clearTimeout(this._timer);
    try { if (this.channel) this.channel.close(); } catch (e) {}
    try { this.pc.close(); } catch (e) {}
  };

  var NAT_MESSAGE =
    "Could not connect, even with the encrypted relay fallback. One " +
    "network is likely blocking peer-to-peer traffic outright (strict " +
    "corporate/mobile firewall or VPN). Try another network (for " +
    "example a phone hotspot), turn off VPN, or retry — and keep both " +
    "tabs open while connecting.";

  /* ---------- room session (host star topology) ---------- */
  function RoomSession(kind, hooks) {
    this.kind = kind;
    this.hooks = hooks || {};
    this.role = null;
    this.code = ""; this.secret = ""; this.token = ""; this.selfId = "";
    this.peers = [];
    this.links = {}; // peerId -> PeerLink (host: many, guest: {host: link})
    this.since = 0;
    this.pollTimer = null;
    this.stopped = false;
    this.expiresAt = 0;
    this.locked = false;
    this.iceServers = null;
  }
  RoomSession.prototype._status = function (text, isError) {
    if (this.hooks.onStatus) this.hooks.onStatus(text, isError);
  };
  RoomSession.prototype.create = function () {
    var self = this;
    return loadIceServers().then(function (ice) { self.iceServers = ice; })
      .then(function () { return api("rooms", { kind: self.kind }); }).then(function (data) {
      if (!data.ok) throw new Error(data.message || "Could not create a room (" + data.error + ").");
      self.role = "host"; self.code = data.code; self.secret = data.secret;
      self.token = data.hostToken; self.selfId = "host"; self.expiresAt = data.expiresAt;
      self._startPolling();
      return data;
    });
  };
  RoomSession.prototype.join = function (code, name, secret, inviteToken) {
    var self = this;
    var proofP = secret ? secretProof(secret, code) : Promise.resolve("");
    return loadIceServers().then(function (ice) { self.iceServers = ice; return proofP; })
      .then(function (proof) {
      return api("join", { code: code, name: name, proof: proof, inviteToken: inviteToken || "" });
    }).then(function (data) {
      if (!data.ok) throw new Error(data.message || "Could not join (" + data.error + ").");
      self.role = "guest"; self.code = data.code; self.token = data.peerToken;
      self.selfId = data.peerId; self.expiresAt = data.expiresAt;
      self._startPolling();
      return data;
    });
  };
  RoomSession.prototype._startPolling = function () {
    var self = this;
    function tick() {
      if (self.stopped) return;
      self._pollOnce().catch(function () {}).then(function () {
        if (!self.stopped) self.pollTimer = setTimeout(tick, 1500);
      });
    }
    tick();
  };
  RoomSession.prototype._pollOnce = function () {
    var self = this;
    return api("poll", { code: this.code, token: this.token, since: this.since }).then(function (data) {
      if (!data.ok) {
        if (data.error === "room_expired") {
          self._status("This room has expired (15 minutes idle). Create a new room to continue.", true);
          self.stop();
        }
        return;
      }
      self.expiresAt = data.expiresAt;
      self.locked = data.locked;
      self.peers = data.peers || [];
      if (self.hooks.onPeers) self.hooks.onPeers(self.peers, data);
      if (self.role === "guest" && data.selfStatus === "rejected") {
        self._status("The host did not approve this join. Ask them to check the name and try again.", true);
        self.stop();
        return;
      }
      (data.messages || []).forEach(function (m) {
        if (m.id > self.since) self.since = m.id;
        self._handleSignal(m);
      });
      if (self.role === "host") self._connectApproved();
    });
  };
  RoomSession.prototype._sendSignal = function (to, type, payloadObj) {
    return api("send", { code: this.code, token: this.token, to: to, type: type,
      payload: JSON.stringify(payloadObj) });
  };
  RoomSession.prototype._makeLink = function (peerId) {
    var self = this;
    var link = new PeerLink({
      onIce: function (cand) { self._sendSignal(peerId, "ice", cand); },
      onConnected: function () { if (self.hooks.onPeerConnected) self.hooks.onPeerConnected(peerId, link); },
      onMessage: function (obj) { if (self.hooks.onPeerMessage) self.hooks.onPeerMessage(peerId, obj, link); },
      onBinary: function (buf) { if (self.hooks.onPeerBinary) self.hooks.onPeerBinary(peerId, buf, link); },
      onTimeout: function () {
        self._status(NAT_MESSAGE, true);
        if (self.hooks.onPeerFailed) self.hooks.onPeerFailed(peerId);
      },
      onState: function (state) {
        if (state === "failed") self._status(NAT_MESSAGE, true);
        if (self.hooks.onPeerState) self.hooks.onPeerState(peerId, state);
      }
    }, this.iceServers);
    this.links[peerId] = link;
    return link;
  };
  RoomSession.prototype._connectApproved = function () {
    var self = this;
    this.peers.forEach(function (p) {
      if (p.status === "approved" && !self.links[p.id]) {
        var link = self._makeLink(p.id);
        link.makeOffer().then(function (desc) {
          return self._sendSignal(p.id, "offer", { sdp: desc.sdp });
        }).catch(function () { self._status("Could not start a connection to " + p.name + ".", true); });
      }
      if ((p.status === "rejected" || p.status === "left") && self.links[p.id]) {
        self.links[p.id].close();
        delete self.links[p.id];
        if (self.hooks.onPeerGone) self.hooks.onPeerGone(p.id);
      }
    });
  };
  RoomSession.prototype._handleSignal = function (m) {
    var payload = null;
    try { payload = JSON.parse(m.payload); } catch (e) { return; }
    if (m.type === "offer" && this.role === "guest") {
      var link = this.links.host || this._makeLink("host");
      var self = this;
      link.acceptOffer(payload.sdp).then(function (desc) {
        return self._sendSignal("host", "answer", { sdp: desc.sdp });
      }).catch(function () { self._status("Could not answer the host connection.", true); });
    } else if (m.type === "answer" && this.links[m.from]) {
      this.links[m.from].acceptAnswer(payload.sdp).catch(function () {});
    } else if (m.type === "ice") {
      var target = this.role === "guest" ? this.links.host : this.links[m.from];
      if (target) target.addIce(payload);
    } else if (m.type === "bye") {
      var gone = this.role === "guest" ? "host" : m.from;
      if (this.links[gone]) { this.links[gone].close(); delete this.links[gone]; }
      if (this.hooks.onPeerGone) this.hooks.onPeerGone(gone);
    }
  };
  RoomSession.prototype.decide = function (peerId, decision) {
    return api("decide", { code: this.code, hostToken: this.token, peerId: peerId, decision: decision });
  };
  RoomSession.prototype.createInvite = function (label, singleUse) {
    return api("invites", { code: this.code, hostToken: this.token, label: label, singleUse: singleUse });
  };
  RoomSession.prototype.listInvites = function () {
    return api("invites/list", { code: this.code, hostToken: this.token });
  };
  RoomSession.prototype.revokeInvite = function (inviteId) {
    return api("invites/revoke", { code: this.code, hostToken: this.token, inviteId: inviteId });
  };
  RoomSession.prototype.unlock = function () {
    return api("unlock", { code: this.code, hostToken: this.token });
  };
  RoomSession.prototype.broadcastJson = function (obj, exceptId) {
    var sent = 0, self = this;
    Object.keys(this.links).forEach(function (id) {
      if (id !== exceptId && self.links[id].sendJson(obj)) sent++;
    });
    return sent;
  };
  RoomSession.prototype.stop = function (closeRoom) {
    this.stopped = true;
    if (this.pollTimer) clearTimeout(this.pollTimer);
    var self = this;
    Object.keys(this.links).forEach(function (id) { self.links[id].close(); });
    this.links = {};
    if (closeRoom && this.role === "host") {
      api("close", { code: this.code, hostToken: this.token }).catch(function () {});
    } else if (this.role === "guest" && this.token) {
      api("leave", { code: this.code, token: this.token }).catch(function () {});
    }
  };

  /* ---------- manual SDP exchange (no server) ---------- */
  function b64encode(bytes) {
    var bin = "";
    for (var i = 0; i < bytes.length; i += 32768) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768));
    }
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function b64decode(text) {
    var s = text.replace(/-/g, "+").replace(/_/g, "/");
    while (s.length % 4) s += "=";
    var bin = atob(s), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }
  function streamThrough(bytes, transform) {
    var stream = new Blob([bytes]).stream().pipeThrough(transform);
    return new Response(stream).arrayBuffer().then(function (buf) { return new Uint8Array(buf); });
  }
  function encodeManual(obj) {
    var raw = new TextEncoder().encode(JSON.stringify(obj));
    if (typeof CompressionStream !== "undefined") {
      return streamThrough(raw, new CompressionStream("deflate-raw")).then(function (packed) {
        return "SP1." + b64encode(packed);
      }).catch(function () { return "SP0." + b64encode(raw); });
    }
    return Promise.resolve("SP0." + b64encode(raw));
  }
  function decodeManual(text) {
    var clean = String(text || "").trim().replace(/\s+/g, "");
    var dot = clean.indexOf(".");
    if (dot < 0) return Promise.reject(new Error("That does not look like a Stackpile connection code."));
    var kind = clean.slice(0, dot), body = clean.slice(dot + 1);
    var bytes;
    try { bytes = b64decode(body); } catch (e) {
      return Promise.reject(new Error("That connection code is damaged — copy the whole code and try again."));
    }
    var rawP = kind === "SP1" && typeof DecompressionStream !== "undefined"
      ? streamThrough(bytes, new DecompressionStream("deflate-raw"))
      : Promise.resolve(bytes);
    return rawP.then(function (raw) {
      var obj = JSON.parse(new TextDecoder().decode(raw));
      if (!obj || (obj.type !== "offer" && obj.type !== "answer") || !obj.sdp) {
        throw new Error("That connection code is not an offer or answer.");
      }
      return obj;
    });
  }
  /* Host side of manual mode: returns {link, codeText, acceptAnswer(text)}. */
  function manualOffer(hooks) {
    return loadIceServers().then(function (ice) {
    var link = new PeerLink(hooks, ice);
    return link.makeOffer().then(function () {
      return link.waitIceComplete(8000);
    }).then(function () {
      return encodeManual({ type: "offer", sdp: link.pc.localDescription.sdp });
    }).then(function (codeText) {
      return {
        link: link, codeText: codeText,
        acceptAnswer: function (text) {
          return decodeManual(text).then(function (obj) {
            if (obj.type !== "answer") throw new Error("That is an offer code — paste the answer code from the other device.");
            return link.acceptAnswer(obj.sdp);
          });
        }
      };
    });
    });
  }
  /* Guest side of manual mode: returns {link, codeText}. */
  function manualAnswer(offerText, hooks) {
    return loadIceServers().then(function (ice) {
    var link = new PeerLink(hooks, ice);
    return decodeManual(offerText).then(function (obj) {
      if (obj.type !== "offer") throw new Error("That is an answer code — paste the offer code from the sender.");
      return link.acceptOffer(obj.sdp);
    }).then(function () {
      return link.waitIceComplete(8000);
    }).then(function () {
      return encodeManual({ type: "answer", sdp: link.pc.localDescription.sdp });
    }).then(function (codeText) { return { link: link, codeText: codeText }; });
    });
  }

  /* ---------- pre-send compress / encrypt ---------- */
  function compressBytes(bytes) {
    if (typeof CompressionStream === "undefined") return Promise.resolve(null);
    return streamThrough(bytes, new CompressionStream("gzip")).catch(function () { return null; });
  }
  function decompressBytes(bytes) {
    return streamThrough(bytes, new DecompressionStream("gzip"));
  }
  function deriveKey(password, salt) {
    return crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveKey"])
      .then(function (base) {
        return crypto.subtle.deriveKey(
          { name: "PBKDF2", salt: salt, iterations: 150000, hash: "SHA-256" },
          base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
      });
  }
  function encryptBytes(bytes, password) {
    var salt = crypto.getRandomValues(new Uint8Array(16));
    var iv = crypto.getRandomValues(new Uint8Array(12));
    return deriveKey(password, salt).then(function (key) {
      return crypto.subtle.encrypt({ name: "AES-GCM", iv: iv }, key, bytes);
    }).then(function (cipher) {
      return { salt: b64encode(salt), iv: b64encode(iv), data: new Uint8Array(cipher) };
    });
  }
  function decryptBytes(data, password, saltB64, ivB64) {
    return deriveKey(password, b64decode(saltB64)).then(function (key) {
      return crypto.subtle.decrypt({ name: "AES-GCM", iv: b64decode(ivB64) }, key, data);
    }).then(function (plain) { return new Uint8Array(plain); });
  }

  /* ---------- file transfer over one link ---------- */
  var transferSeq = 0;
  /* Send one prepared payload. meta: {name,type,originalSize,compressed,encrypted,salt,iv}
     hooks: onProgress(sent,total). Resolves when the receiver acknowledges. */
  /* Receiver cap: a declared (or actually received) payload above this
     is refused before it can exhaust the tab. 512 MiB of prepared
     (compressed/encrypted) bytes. */
  var MAX_RECEIVE_BYTES = 512 * 1024 * 1024;
  function sendPayload(link, bytes, meta, hooks) {
    hooks = hooks || {};
    var id = "f" + (++transferSeq) + "-" + Date.now().toString(36);
    var openP = link.waitOpen ? link.waitOpen(30000) : Promise.resolve();
    return openP.then(function () { return sha256HexBytes(bytes); }).then(function (digest) {
      var ack = new Promise(function (resolve, reject) {
        var timer = setTimeout(function () { cleanup(); reject(new Error("Receiver did not confirm — they may have closed the tab.")); }, 1800000);
        function cleanup() { clearTimeout(timer); if (hooks.unregisterAck) hooks.unregisterAck(id); }
        if (hooks.registerAck) hooks.registerAck(id, function (ok, why) {
          cleanup();
          if (ok) resolve(); else reject(new Error(why || "Receiver refused the file."));
        });
        else { clearTimeout(timer); resolve(); }
      });
      ack.catch(function () {}); /* decline rejects via acceptGate too */
      /* Accept-before-buffer: when the caller wires registerAccept, no
         chunk is sent until the receiver has accepted the offer, so a
         declined/oversized file is never buffered at the other end.
         Registered BEFORE file-start so a fast refusal cannot race it. */
      var acceptGate = hooks.registerAccept ? new Promise(function (resolve, reject) {
        /* Fallback: a peer on an older cached build never sends
           file-accept; after 15s proceed anyway (their receiver
           buffers, as before) rather than hang the transfer. A slow
           human accept on a new build can also pass this point —
           the size cap and decline-clear still protect that side. */
        var gateTimer = setTimeout(function () { resolve(); }, 15000);
        hooks.registerAccept(id, function (ok, why) {
          clearTimeout(gateTimer);
          if (hooks.unregisterAccept) hooks.unregisterAccept(id);
          if (ok) resolve(); else reject(new Error(why || "Receiver declined the file."));
        });
      }) : Promise.resolve();
      link.sendJson({ t: "file-start", id: id, name: meta.name, type: meta.type || "",
        size: bytes.length, originalSize: meta.originalSize, compressed: !!meta.compressed,
        encrypted: !!meta.encrypted, salt: meta.salt || "", iv: meta.iv || "", sha256: digest });
      var sent = 0, started = Date.now();
      function next() {
        if (sent >= bytes.length) {
          link.sendJson({ t: "file-end", id: id });
          return ack;
        }
        var chunk = bytes.subarray(sent, Math.min(bytes.length, sent + CHUNK));
        return link.sendBinary(chunk.buffer.slice(chunk.byteOffset, chunk.byteOffset + chunk.byteLength))
          .then(function () {
            sent += chunk.length;
            if (hooks.onProgress) hooks.onProgress(sent, bytes.length, sent / Math.max(1, (Date.now() - started) / 1000));
            return next();
          });
      }
      return acceptGate.then(next);
    });
  }
  function sha256HexBytes(bytes) {
    return crypto.subtle.digest("SHA-256", bytes).then(hex);
  }
  /* Receiver state machine for one peer. hooks: onOffer(meta)->Promise<bool accept>,
     onProgress(received,total,speed), onFile(meta, bytes), onError(text).
     Returns {handleJson, handleBinary}. Password decryption is the caller's
     job via onFile receiving still-encrypted bytes plus meta. */
  function makeReceiver(hooks) {
    var current = null;
    var maxBytes = hooks.maxBytes || MAX_RECEIVE_BYTES;
    return {
      handleJson: function (obj, reply) {
        if (obj.t === "file-start") {
          var declared = +obj.size || 0;
          if (!(declared >= 0) || declared > maxBytes) {
            if (reply) reply({ t: "file-ack", id: obj.id, ok: false,
              why: "File is larger than the receiver limit (" + fmtBytes(maxBytes) + ")." });
            if (hooks.onError) hooks.onError("Refused " + (obj.name || "a file") +
              ": larger than the " + fmtBytes(maxBytes) + " receiver limit.");
            current = null;
            return;
          }
          current = { meta: obj, chunks: [], received: 0, started: Date.now(),
            accepted: null, refused: false };
          var mine = current;
          var acceptP = hooks.onOffer ? hooks.onOffer(obj) : Promise.resolve(true);
          current.accepted = Promise.resolve(acceptP).then(function (ok) {
            if (!ok) {
              mine.refused = true; mine.chunks = [];
              if (reply) reply({ t: "file-ack", id: obj.id, ok: false, why: "Receiver declined the file." });
            } else if (reply) {
              reply({ t: "file-accept", id: obj.id, ok: true });
            }
            return ok;
          });
        } else if (obj.t === "file-end" && current && current.meta.id === obj.id) {
          var done = current; current = null;
          done.accepted.then(function (ok) {
            if (!ok || done.refused) return;
            var bytes = new Uint8Array(done.received), off = 0;
            done.chunks.forEach(function (c) { bytes.set(c, off); off += c.length; });
            return sha256HexBytes(bytes).then(function (digest) {
              if (digest !== done.meta.sha256) {
                if (reply) reply({ t: "file-ack", id: obj.id, ok: false, why: "Checksum mismatch — file corrupted in transit." });
                if (hooks.onError) hooks.onError("Checksum mismatch for " + done.meta.name + " — ask the sender to resend.");
                return;
              }
              /* Ack only AFTER the caller's onFile settles: decrypt and
                 decompress happen there, so a wrong password or a
                 corrupt gzip must reach the sender as a failure, not
                 a false "confirmed" success. */
              return Promise.resolve(hooks.onFile ? hooks.onFile(done.meta, bytes) : null)
                .then(function () {
                  if (reply) reply({ t: "file-ack", id: obj.id, ok: true });
                }, function (e) {
                  var why = (e && e.message) || "Receiver could not process the file.";
                  if (reply) reply({ t: "file-ack", id: obj.id, ok: false, why: why });
                  if (hooks.onError) hooks.onError(why);
                });
            });
          });
        }
      },
      handleBinary: function (buf) {
        if (!current || current.refused) return;
        var chunk = new Uint8Array(buf);
        /* Cap on actual bytes too: a sender lying about size, or
           sending past the declared size, is cut off and refused. */
        if (current.received + chunk.length > maxBytes ||
            current.received + chunk.length > (+current.meta.size || 0)) {
          current.refused = true; current.chunks = [];
          if (hooks.onError) hooks.onError("Refused " + (current.meta.name || "a file") +
            ": more data arrived than the declared size / receiver limit.");
          return;
        }
        current.chunks.push(chunk);
        current.received += chunk.length;
        if (hooks.onProgress) {
          hooks.onProgress(current.received, current.meta.size,
            current.received / Math.max(1, (Date.now() - current.started) / 1000));
        }
      },
      busy: function () { return !!current; }
    };
  }

  window.StackpileP2P = {
    PRIVACY_SHORT: PRIVACY_SHORT,
    PRIVACY_LONG: PRIVACY_LONG,
    NAT_MESSAGE: NAT_MESSAGE,
    esc: esc, fmtBytes: fmtBytes, fmtSpeed: fmtSpeed,
    sha256Hex: sha256Hex, secretProof: secretProof, randomName: randomName,
    api: api, health: health, buildJoinLink: buildJoinLink, parseJoinLink: parseJoinLink,
    PeerLink: PeerLink, RoomSession: RoomSession, loadIceServers: loadIceServers,
    encodeManual: encodeManual, decodeManual: decodeManual,
    manualOffer: manualOffer, manualAnswer: manualAnswer,
    compressBytes: compressBytes, decompressBytes: decompressBytes,
    encryptBytes: encryptBytes, decryptBytes: decryptBytes,
    sendPayload: sendPayload, makeReceiver: makeReceiver, MAX_RECEIVE_BYTES: MAX_RECEIVE_BYTES,
    drawQr: function (canvas, text) {
      if (!canvas || !text) return false;
      /* The full QR generator is a lazy vendor bundle; the small
         in-house encoder in studios-pro.js is not loaded on this page
         (that left QR canvases blank) and caps at ~106 bytes, far
         below a manual SDP code. Load the vendor generator on demand. */
      if (typeof qrcode !== "function") {
        try {
          var x = new XMLHttpRequest();
          x.open("GET", location.origin + "/assets/vendor/qrcode-generator.js", false);
          x.send(null);
          if (x.status >= 200 && x.status < 300) (0, eval)(x.responseText);
        } catch (e) {}
      }
      var ctx = canvas.getContext && canvas.getContext("2d");
      function fail(why) {
        if (!ctx) return false;
        ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = "#8a7a63"; ctx.font = "600 15px Inter,sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(why, canvas.width / 2, canvas.height / 2);
        return false;
      }
      if (typeof qrcode !== "function") return fail("QR unavailable — copy the code instead");
      var qr = null;
      var levels = text.length > 400 ? ["L", "M"] : ["M", "L"];
      for (var i = 0; i < levels.length && !qr; i++) {
        try { var q = qrcode(0, levels[i]); q.addData(text, "Byte"); q.make(); qr = q; }
        catch (e) { qr = null; }
      }
      if (!qr) return fail("Too long for a QR code — copy the code instead");
      var n = qr.getModuleCount(), quiet = 4, total = n + quiet * 2;
      var cell = Math.floor(canvas.width / total) || 1;
      if (!ctx) return false;
      ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#1d150c";
      for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) {
        if (qr.isDark(r, c)) ctx.fillRect((c + quiet) * cell, (r + quiet) * cell, cell, cell);
      }
      return true;
    },
    copyText: function (text) {
      if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
      return Promise.reject(new Error("Clipboard unavailable — select and copy manually."));
    }
  };
})();
