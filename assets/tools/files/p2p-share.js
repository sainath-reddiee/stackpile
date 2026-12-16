/* Stackpile tool: p2p-share (Files). Loaded on demand.
   Send files browser-to-browser over an encrypted WebRTC data channel.
   Room mode: 6-character code + link/QR, host approval, per-receiver
   revocable invite links, 15-minute idle expiry. Manual mode: exchange
   connection codes with no server at all. Pre-send compress/encrypt
   toggles. Direct first, encrypted TURN relay fallback on strict NAT. */
"use strict";
(function () {
  var DESC = "Send files directly browser-to-browser over an encrypted WebRTC connection — no upload, no account, no file-size cap from a server. Create a room and share the 6-character code, link or QR; approve every joiner; give each receiver their own revocable link. Optionally compress or password-encrypt before sending. If room signalling is unavailable, exchange connection codes manually with no server involved. Keep the tab open until the transfer finishes. Direct connection first; if your network blocks it, an encrypted relay fallback carries the traffic (it cannot read it) and the tool says so. Nothing is stored anywhere.";
  function el(id) { return document.getElementById(id); }
if(!window.StackpileP2P){try{var __x=new XMLHttpRequest();__x.open("GET",location.origin+"/assets/js/p2p-core.js"+(window.__SPV?"?v="+window.__SPV:""),false);__x.send(null);if(__x.status>=200&&__x.status<300)(0,eval)(__x.responseText);}catch(e){}}
  var P = window.StackpileP2P;
  var session = null, manual = null, manualLink = null;
  var files = [];           // {file, name, size, type}
  var receivers = {};       // peerId -> receiver
  var ackWaiters = {};      // transfer id -> fn
  var acceptWaiters = {};   // transfer id -> fn (accept-before-buffer)
  var peerNames = {};       // peerId -> display name
  var connected = {};       // peerId -> true
  var invites = [];         // {id,label,link,revoked,usedBy}
  var sending = false, dead = false;

  function say(t, isErr) {
    var m = el("p2pStatus");
    if (m) { m.textContent = t; m.className = "msg" + (isErr ? " err" : ""); }
  }
  function download(blob, name) {
    if (typeof dlBlob === "function") { dlBlob(blob, name); return; }
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = name; a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }
  function linkFor(peerId) {
    if (peerId === "manual") return manualLink;
    return session && session.links[peerId];
  }
  function peerLabel(peerId) {
    if (peerId === "host") return "Host";
    if (peerId === "manual") return "Manual peer";
    return peerNames[peerId] || "Peer";
  }

  /* ---------- receiving ---------- */
  function receiverFor(peerId) {
    if (receivers[peerId]) return receivers[peerId];
    var r = P.makeReceiver({
      onOffer: function (meta) { return offerPrompt(peerId, meta); },
      onProgress: function (got, total, speed) {
        progressRow("recv-" + peerId, peerLabel(peerId) + " → you",
          got, total, speed);
      },
      onFile: function (meta, bytes) { return finishReceive(peerId, meta, bytes); },
      onError: function (t) { say(t, true); }
    });
    receivers[peerId] = r;
    return r;
  }
  function offerPrompt(peerId, meta) {
    return new Promise(function (resolve) {
      var box = el("p2pOffers");
      var div = document.createElement("div");
      div.className = "p2p-offer";
      var notes = [];
      if (meta.compressed) notes.push("compressed before sending");
      if (meta.encrypted) notes.push("password-encrypted");
      div.innerHTML = "<b>" + P.esc(peerLabel(peerId)) + " wants to send " +
        P.esc(meta.name) + "</b> (" + P.fmtBytes(meta.originalSize || meta.size) +
        (notes.length ? ", " + notes.join(", ") : "") + "). " +
        "Only accept files from people you trust." +
        (meta.encrypted
          ? '<label class="f">Password the sender gave you<input type="password" class="p2p-pw" autocomplete="off"></label>'
          : "") +
        '<div class="w-row"><button type="button" class="act p2p-accept">Accept</button>' +
        '<button type="button" class="act2 p2p-decline">Decline</button></div>';
      box.appendChild(div);
      div.querySelector(".p2p-accept").onclick = function () {
        var pw = div.querySelector(".p2p-pw");
        div.dataset.password = pw ? pw.value : "";
        div.innerHTML = "<b>Receiving " + P.esc(meta.name) + "…</b>";
        div.id = "offer-" + meta.id;
        resolve(true);
      };
      div.querySelector(".p2p-decline").onclick = function () {
        div.remove();
        say("Declined " + meta.name + " from " + peerLabel(peerId) + ".");
        resolve(false);
      };
    });
  }
  function finishReceive(peerId, meta, bytes) {
    var offerDiv = el("offer-" + meta.id);
    var password = offerDiv ? offerDiv.dataset.password || "" : "";
    var chain = Promise.resolve(bytes);
    if (meta.encrypted) {
      chain = chain.then(function (b) {
        return P.decryptBytes(b, password, meta.salt, meta.iv).catch(function () {
          throw new Error("Could not decrypt " + meta.name + " — wrong password, or the file was damaged. Ask the sender to resend.");
        });
      });
    }
    if (meta.compressed) {
      chain = chain.then(function (b) { return P.decompressBytes(b); });
    }
    return chain.then(function (plain) {
      var blob = new Blob([plain], { type: meta.type || "application/octet-stream" });
      var row = document.createElement("div");
      row.className = "p2p-file";
      row.innerHTML = "<span><b>" + P.esc(meta.name) + "</b> · " + P.fmtBytes(plain.length) +
        " · from " + P.esc(peerLabel(peerId)) + " · checksum verified</span>";
      var btn = document.createElement("button");
      btn.type = "button"; btn.className = "act"; btn.textContent = "Download";
      btn.onclick = function () { download(blob, meta.name); };
      row.appendChild(btn);
      el("p2pReceived").appendChild(row);
      if (offerDiv) offerDiv.remove();
      say("Received " + meta.name + " (" + P.fmtBytes(plain.length) + "). Press Download to save it.");
    }).catch(function (e) {
      if (offerDiv) offerDiv.remove();
      say(e.message, true);
      throw e; /* sender gets a failure ack, not a false confirmation */
    });
  }
  function progressRow(id, label, done, total, speed) {
    var wrap = el("p2pProgress");
    var row = el("prog-" + id);
    if (!row) {
      row = document.createElement("div");
      row.id = "prog-" + id; row.className = "p2p-prog";
      row.innerHTML = "<span></span><progress max=\"100\" value=\"0\"></progress><small></small>";
      wrap.appendChild(row);
    }
    var pct = total ? Math.round((done / total) * 100) : 100;
    row.querySelector("span").textContent = label;
    row.querySelector("progress").value = pct;
    row.querySelector("small").textContent =
      P.fmtBytes(done) + " / " + P.fmtBytes(total) + " · " + pct + "%" +
      (speed ? " · " + P.fmtSpeed(speed) : "");
    if (done >= total) setTimeout(function () { if (row.parentNode) row.remove(); }, 6000);
  }

  /* ---------- sending ---------- */
  function prepare(file) {
    var compress = el("p2pCompress").checked;
    var encrypt = el("p2pEncrypt").checked;
    var password = el("p2pPassword").value;
    if (encrypt && !password) return Promise.reject(new Error("Type a password for encryption, or untick Encrypt."));
    return file.arrayBuffer().then(function (buf) {
      var bytes = new Uint8Array(buf);
      var meta = { name: file.name, type: file.type, originalSize: bytes.length,
        compressed: false, encrypted: false, salt: "", iv: "" };
      var chain = Promise.resolve(bytes);
      if (compress) {
        chain = chain.then(function (b) {
          return P.compressBytes(b).then(function (packed) {
            if (packed && packed.length < b.length) { meta.compressed = true; return packed; }
            return b;
          });
        });
      }
      if (encrypt) {
        chain = chain.then(function (b) {
          return P.encryptBytes(b, password).then(function (enc) {
            meta.encrypted = true; meta.salt = enc.salt; meta.iv = enc.iv;
            return enc.data;
          });
        });
      }
      return chain.then(function (bytes2) { return { bytes: bytes2, meta: meta }; });
    });
  }
  function sendToPeer(peerId) {
    var link = linkFor(peerId);
    if (!link || !connected[peerId]) { say(peerLabel(peerId) + " is not connected yet.", true); return; }
    if (!files.length) { say("Choose at least one file first.", true); return; }
    if (sending) { say("A transfer is already running — wait for it to finish.", true); return; }
    sending = true;
    var queue = files.slice();
    function next() {
      if (!queue.length) {
        sending = false;
        say("All files sent to " + peerLabel(peerId) + " and confirmed by their browser.");
        return;
      }
      var f = queue.shift();
      say("Preparing " + f.name + "…");
      prepare(f.file).then(function (prep) {
        return P.sendPayload(link, prep.bytes, prep.meta, {
          registerAck: function (id, fn) { ackWaiters[id] = fn; },
          unregisterAck: function (id) { delete ackWaiters[id]; },
          registerAccept: function (id, fn) { acceptWaiters[id] = fn; },
          unregisterAccept: function (id) { delete acceptWaiters[id]; },
          onProgress: function (sent, total, speed) {
            progressRow("send-" + peerId, "You → " + peerLabel(peerId) + " · " + f.name, sent, total, speed);
          }
        });
      }).then(next).catch(function (e) {
        sending = false;
        say("Sending " + f.name + " failed: " + e.message, true);
      });
    }
    next();
  }
  function onPeerMessage(peerId, obj, link) {
    if (obj.t === "file-ack") {
      var fn = ackWaiters[obj.id];
      if (fn) fn(obj.ok, obj.why);
      var afn = acceptWaiters[obj.id];
      if (afn && !obj.ok) afn(false, obj.why);
      return;
    }
    if (obj.t === "file-accept") {
      var afn2 = acceptWaiters[obj.id];
      if (afn2) afn2(true);
      return;
    }
    if (obj.t === "hello") {
      peerNames[peerId] = obj.name || peerNames[peerId];
      renderPeers();
      return;
    }
    receiverFor(peerId).handleJson(obj, function (reply) { link.sendJson(reply); });
  }
  function onPeerBinary(peerId, buf) { receiverFor(peerId).handleBinary(buf); }
  function markConnected(peerId, link) {
    connected[peerId] = true;
    link.sendJson({ t: "hello", name: el("p2pName").value.trim() || "Guest" });
    say("Connected to " + peerLabel(peerId) + (link && link.relay
      ? " — via encrypted relay (your network blocked a direct path; the relay cannot read files). You can send files now."
      : " — direct, encrypted. You can send files now."));
    renderPeers();
  }

  /* ---------- room UI ---------- */
  function renderPeers() {
    var box = el("p2pPeers");
    if (!box) return;
    var html = "";
    if (session && session.role === "host") {
      var list = session.peers || [];
      if (!list.length) html = "<p class=\"p2p-note\">Nobody has asked to join yet. Share the link, code or QR.</p>";
      list.forEach(function (p) {
        peerNames[p.id] = p.name;
        html += "<div class=\"p2p-file\"><span><b>" + P.esc(p.name) + "</b> · " +
          (p.status === "pending" ? "waiting for your approval"
            : p.status === "approved" ? (connected[p.id] ? "connected" : "approved — connecting…")
            : p.status) + "</span>";
        if (p.status === "pending") {
          html += "<button type=\"button\" class=\"act\" data-approve=\"" + p.id + "\">Approve</button>" +
            "<button type=\"button\" class=\"act2\" data-reject=\"" + p.id + "\">Reject</button>";
        } else if (p.status === "approved" && connected[p.id]) {
          html += "<button type=\"button\" class=\"act\" data-sendto=\"" + p.id + "\">Send files</button>";
        }
        html += "</div>";
      });
    } else if (session && session.role === "guest") {
      html = "<div class=\"p2p-file\"><span><b>Host</b> · " +
        (connected.host ? "connected" : "waiting — the host must approve you, then the browsers connect directly") +
        "</span>" +
        (connected.host ? "<button type=\"button\" class=\"act\" data-sendto=\"host\">Send files to host</button>" : "") +
        "</div>";
    }
    if (manualLink) {
      html += "<div class=\"p2p-file\"><span><b>Manual peer</b> · " +
        (connected.manual ? "connected" : "connecting…") + "</span>" +
        (connected.manual ? "<button type=\"button\" class=\"act\" data-sendto=\"manual\">Send files</button>" : "") +
        "</div>";
    }
    box.innerHTML = html;
    box.querySelectorAll("[data-approve]").forEach(function (b) {
      b.onclick = function () {
        session.decide(b.getAttribute("data-approve"), "approve").then(function (d) {
          if (!d.ok) say(d.message || "Could not approve (" + d.error + ").", true);
        });
      };
    });
    box.querySelectorAll("[data-reject]").forEach(function (b) {
      b.onclick = function () { session.decide(b.getAttribute("data-reject"), "reject"); };
    });
    box.querySelectorAll("[data-sendto]").forEach(function (b) {
      b.onclick = function () { sendToPeer(b.getAttribute("data-sendto")); };
    });
  }
  function renderInvites() {
    var box = el("p2pInvites");
    if (!invites.length) { box.innerHTML = ""; return; }
    box.innerHTML = invites.map(function (inv, i) {
      return "<div class=\"p2p-file\"><span><b>" + P.esc(inv.label || "Receiver link") + "</b> · " +
        (inv.revoked ? "revoked" : inv.usedBy ? "used" : "active") +
        (inv.singleUse ? " · single-use" : "") + "</span>" +
        (inv.revoked ? "" :
          "<button type=\"button\" class=\"act2\" data-copy-invite=\"" + i + "\">Copy link</button>" +
          "<button type=\"button\" class=\"act2\" data-revoke-invite=\"" + i + "\">Revoke</button>") +
        "</div>";
    }).join("");
    box.querySelectorAll("[data-copy-invite]").forEach(function (b) {
      b.onclick = function () {
        P.copyText(invites[+b.getAttribute("data-copy-invite")].link)
          .then(function () { say("Receiver link copied."); })
          .catch(function (e) { say(e.message, true); });
      };
    });
    box.querySelectorAll("[data-revoke-invite]").forEach(function (b) {
      b.onclick = function () {
        var inv = invites[+b.getAttribute("data-revoke-invite")];
        session.revokeInvite(inv.id).then(function (d) {
          if (d.ok) {
            inv.revoked = true;
            say("Link revoked. Anyone who joined through it has been removed.");
            renderInvites();
          } else say("Could not revoke (" + d.error + ").", true);
        });
      };
    });
  }
  function sessionHooks() {
    return {
      onStatus: say,
      onPeers: function () { renderPeers(); },
      onPeerConnected: markConnected,
      onPeerMessage: onPeerMessage,
      onPeerBinary: onPeerBinary,
      onPeerGone: function (peerId) {
        delete connected[peerId];
        say(peerLabel(peerId) + " disconnected.");
        renderPeers();
      },
      onPeerFailed: function () { renderPeers(); }
    };
  }
  function showRoom(data) {
    el("p2pRoomBox").hidden = false;
    el("p2pCode").textContent = data.code;
    var link = P.buildJoinLink("p2p-share", data.code, data.secret, "");
    el("p2pLink").value = link;
    P.drawQr(el("p2pQr"), link);
    el("p2pCreate").disabled = true;
    say("Room " + data.code + " is open for 15 minutes idle. Keep this tab open, share the link, and approve joiners by name.");
  }
  function createRoom() {
    if (session) { say("A room is already open.", true); return; }
    session = new P.RoomSession("share", sessionHooks());
    session.create().then(showRoom).catch(function (e) {
      session = null;
      say(e.message + " Manual mode below needs no server.", true);
      el("p2pManual").scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }
  function resetJoinLabel() {
    var b = el("p2pJoin");
    if (b) b.textContent = "Ask to join";
  }
  function joinRoom(code, secret, inviteToken) {
    if (session) { say("Already in a room — leave it first.", true); return; }
    var name = el("p2pName").value.trim() || P.randomName();
    el("p2pName").value = name;
    session = new P.RoomSession("share", sessionHooks());
    session.join(code, name, secret, inviteToken).then(function () {
      el("p2pJoinBox").hidden = true;
      resetJoinLabel();
      say("Asked to join room " + code + " as " + name + ". Wait for the host to approve you — keep this tab open.");
      renderPeers();
    }).catch(function (e) {
      session = null;
      say(e.message, true);
    });
  }

  /* ---------- manual UI ---------- */
  function manualHooks() {
    return {
      onConnected: function (link) { if (link) manualLink = link; markConnected("manual", manualLink); },
      onMessage: function (obj) { onPeerMessage("manual", obj, manualLink); },
      onBinary: function (buf) { onPeerBinary("manual", buf); },
      onTimeout: function () {
        delete connected.manual;
        say(P.NAT_MESSAGE + " Create a fresh code and try again.", true);
        renderPeers();
      },
      onState: function (s) {
        if (s === "failed" || s === "closed") {
          delete connected.manual;
          if (s === "failed") say(P.NAT_MESSAGE, true);
          renderPeers();
        }
      }
    };
  }
  function manualCreate() {
    say("Building your connection code — gathering network paths…");
    P.manualOffer(manualHooks()).then(function (m) {
      manual = m; manualLink = m.link;
      el("p2pManualOffer").value = m.codeText;
      el("p2pManualOfferBox").hidden = false;
      P.drawQr(el("p2pManualQr"), m.codeText);
      say("Send that code (or its QR) to the other device, then paste their answer code here.");
      renderPeers();
    }).catch(function (e) { say("Could not build a code: " + e.message, true); });
  }
  function manualAcceptAnswer() {
    if (!manual) { say("Create your code first.", true); return; }
    manual.acceptAnswer(el("p2pManualAnswer").value)
      .then(function () { say("Answer accepted — connecting…"); renderPeers(); })
      .catch(function (e) { say(e.message, true); });
  }
  function manualJoin() {
    say("Building your answer code…");
    P.manualAnswer(el("p2pManualJoinOffer").value, manualHooks()).then(function (m) {
      manualLink = m.link;
      el("p2pManualJoinAnswer").value = m.codeText;
      el("p2pManualJoinBox").hidden = false;
      say("Send this answer code back to the sender. Keep this tab open — the connection completes when they paste it.");
      renderPeers();
    }).catch(function (e) { say(e.message, true); });
  }

  /* ---------- files UI ---------- */
  function addFiles(list) {
    Array.prototype.forEach.call(list, function (f) {
      files.push({ file: f, name: f.name, size: f.size, type: f.type });
    });
    renderFiles();
  }
  function renderFiles() {
    var box = el("p2pFiles");
    if (!files.length) {
      box.innerHTML = "<p class=\"p2p-note\">No files chosen yet.</p>";
      return;
    }
    box.innerHTML = files.map(function (f, i) {
      return "<div class=\"p2p-file\"><span><b>" + P.esc(f.name) + "</b> · " +
        P.fmtBytes(f.size) + "</span>" +
        "<button type=\"button\" class=\"act2\" data-remove-file=\"" + i + "\">Remove</button></div>";
    }).join("");
    box.querySelectorAll("[data-remove-file]").forEach(function (b) {
      b.onclick = function () { files.splice(+b.getAttribute("data-remove-file"), 1); renderFiles(); };
    });
  }

  var CSS = ".p2p-wrap{box-sizing:border-box;max-width:100%;color:var(--ink,#26190e)}.p2p-wrap *{box-sizing:border-box}"
    + ".p2p-card{background:var(--panel,#fffdf7);border:var(--border,2px solid #26190e);border-radius:18px;padding:16px 18px;margin-top:14px;max-width:100%}"
    + ".p2p-note{font-size:.9rem;line-height:1.55;color:var(--ink-2,#6b5b48);margin:6px 0}"
    + ".p2p-code{font-size:2rem;font-weight:900;letter-spacing:.35em;text-align:center;margin:8px 0}"
    + ".p2p-file{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;border:2px solid var(--ink,#26190e);border-radius:12px;padding:8px 12px;margin:6px 0;background:var(--panel,#fffdf7)}"
    + ".p2p-offer{border:2px solid var(--ink,#26190e);border-radius:12px;padding:12px;margin:8px 0;background:var(--yellow-soft,#fff6d9)}"
    + ".p2p-prog{display:grid;grid-template-columns:1fr;gap:2px;margin:8px 0}.p2p-prog progress{width:100%;height:18px}"
    + ".p2p-wrap input[type=text],.p2p-wrap input[type=password],.p2p-wrap textarea{width:100%;background:var(--panel,#fffdf7);color:var(--ink,#26190e);border:2px solid var(--ink,#26190e);border-radius:12px;padding:9px 11px;font:inherit;font-size:.95rem;min-height:2.75rem}"
    + ".p2p-wrap textarea{min-height:5rem;word-break:break-all}"
    + ".p2p-check{display:inline-flex;gap:8px;align-items:center;font-weight:700;min-height:2.75rem;margin-right:14px}"
    + ".p2p-qr{display:block;margin:8px auto;max-width:220px;width:100%;height:auto;border:2px solid var(--ink,#26190e);border-radius:12px;background:#fff}"
    + "@media (max-width:480px){.p2p-card{padding:14px}.p2p-code{font-size:1.6rem}}";

  function init() {
    var root = el("p2pShareRoot");
    if (!root || !P) return;
    dead = false; session = null; manual = null; manualLink = null;
    files = []; receivers = {}; ackWaiters = {}; acceptWaiters = {}; connected = {}; invites = [];
    root.innerHTML = "<style>" + CSS + "</style><div class=\"p2p-wrap\">"
      + '<div class="p2p-card"><h3>Send or receive, browser to browser</h3>'
      + "<p class=\"p2p-note\">" + P.esc(P.PRIVACY_SHORT) + " "
      + "<b>Keep this tab open</b> "
      + "until transfers finish — closing it ends the room.</p>"
      + '<p class="p2p-note" id="p2pHealth">Checking room signalling…</p>'
      + '<div><label class="f" for="p2pName">Your display name (shown to the other side)</label>'
      + '<input type="text" id="p2pName" maxlength="40" autocomplete="off"></div>'
      + "<h4>Files to send</h4>"
      + '<div class="w-row"><label class="act2" for="p2pFileIn" style="display:inline-flex;align-items:center;cursor:pointer">Choose files</label>'
      + '<input type="file" id="p2pFileIn" multiple hidden></div>'
      + '<div id="p2pFiles"></div>'
      + '<label class="p2p-check"><input type="checkbox" id="p2pCompress" checked> Compress before sending (only if it shrinks)</label>'
      + '<label class="p2p-check"><input type="checkbox" id="p2pEncrypt"> Encrypt with a password (AES-256-GCM)</label>'
      + '<div id="p2pPasswordBox" hidden><label class="f" for="p2pPassword">Password — tell the receiver separately, never in the room</label>'
      + '<input type="password" id="p2pPassword" autocomplete="new-password"></div>'
      + "</div>"
      + '<div class="p2p-card"><h3>Room mode — code, link, QR</h3>'
      + '<p class="p2p-note">Create a room to send (or to receive from guests), or join one with a code. '
      + "Rooms expire after 15 minutes idle. Every join needs the host's approval.</p>"
      + '<div class="w-row"><button type="button" class="act" id="p2pCreate">Create room</button>'
      + '<button type="button" class="act2" id="p2pLeave">Leave / close room</button></div>'
      + '<div id="p2pRoomBox" hidden><p class="p2p-note" style="text-align:center">Room code</p>'
      + '<div class="p2p-code" id="p2pCode"></div>'
      + '<canvas class="p2p-qr" id="p2pQr" width="440" height="440" aria-label="QR code for the room link"></canvas>'
      + '<label class="f" for="p2pLink">Share link (the # key never reaches our server)</label>'
      + '<input type="text" id="p2pLink" readonly>'
      + '<div class="w-row"><button type="button" class="act2" id="p2pCopyLink">Copy link</button></div>'
      + "<h4>Per-receiver links</h4>"
      + '<p class="p2p-note">Give each person their own link. Revoking one removes that person without disturbing anyone else.</p>'
      + '<div><label class="f" for="p2pInviteLabel">Label (for your eyes only)</label>'
      + '<input type="text" id="p2pInviteLabel" maxlength="60" placeholder="e.g. For the accountant" autocomplete="off"></div>'
      + '<label class="p2p-check"><input type="checkbox" id="p2pInviteSingle" checked> Single-use</label>'
      + '<div class="w-row"><button type="button" class="act2" id="p2pInviteCreate">Create receiver link</button></div>'
      + '<div id="p2pInvites"></div></div>'
      + '<div id="p2pJoinBox"><h4>Join a room</h4>'
      + '<div><label class="f" for="p2pJoinCode">6-character room code</label>'
      + '<input type="text" id="p2pJoinCode" maxlength="6" style="text-transform:uppercase;letter-spacing:.3em" autocomplete="off"></div>'
      + '<div class="w-row"><button type="button" class="act" id="p2pJoin">Ask to join</button></div>'
      + '<p class="p2p-note">A code alone is enough to ask; the host still approves you by name. '
      + "Links with a # key are stronger — prefer them for anything sensitive.</p></div>"
      + '<h4>People</h4><div id="p2pPeers"><p class="p2p-note">Not in a room yet.</p></div>'
      + "</div>"
      + '<div class="p2p-card" id="p2pManual"><h3>Manual mode — no server at all</h3>'
      + '<p class="p2p-note">Exchange connection codes by copy-paste or QR. Nothing is sent to Stackpile. '
      + "Two codes per connection: an offer from one side, an answer back.</p>"
      + "<h4>Start a manual connection</h4>"
      + '<div class="w-row"><button type="button" class="act2" id="p2pManualCreate">Create my code</button></div>'
      + '<div id="p2pManualOfferBox" hidden><label class="f" for="p2pManualOffer">Your offer code — send it to the other device</label>'
      + '<textarea id="p2pManualOffer" readonly></textarea>'
      + '<canvas class="p2p-qr" id="p2pManualQr" width="440" height="440" aria-label="QR code for the manual offer"></canvas>'
      + '<div class="w-row"><button type="button" class="act2" id="p2pManualCopy">Copy code</button></div>'
      + '<label class="f" for="p2pManualAnswer">Paste their answer code</label>'
      + '<textarea id="p2pManualAnswer"></textarea>'
      + '<div class="w-row"><button type="button" class="act" id="p2pManualAccept">Connect</button></div></div>'
      + "<h4>Answer a manual connection</h4>"
      + '<label class="f" for="p2pManualJoinOffer">Paste the sender\'s offer code</label>'
      + '<textarea id="p2pManualJoinOffer"></textarea>'
      + '<div class="w-row"><button type="button" class="act2" id="p2pManualJoin">Create answer code</button></div>'
      + '<div id="p2pManualJoinBox" hidden><label class="f" for="p2pManualJoinAnswer">Your answer code — send it back</label>'
      + '<textarea id="p2pManualJoinAnswer" readonly></textarea>'
      + '<div class="w-row"><button type="button" class="act2" id="p2pManualJoinCopy">Copy answer</button></div></div>'
      + "</div>"
      + '<div class="p2p-card"><h3>Transfers</h3><div id="p2pOffers"></div>'
      + '<div id="p2pProgress"></div><div id="p2pReceived"></div>'
      + '<p class="msg" id="p2pStatus" role="status" aria-live="polite">Choose files, then create a room — or join one to receive.</p>'
      + '<details><summary>What our server sees, exactly</summary><p class="p2p-note">'
      + P.esc(P.PRIVACY_LONG) + "</p></details>"
      + "</div></div>";

    el("p2pName").value = P.randomName();
    renderFiles();
    el("p2pFileIn").addEventListener("change", function () {
      addFiles(this.files); this.value = "";
    });
    el("p2pEncrypt").addEventListener("change", function () {
      el("p2pPasswordBox").hidden = !this.checked;
    });
    el("p2pCreate").onclick = createRoom;
    el("p2pJoinCode").addEventListener("input", function () {
      resetJoinLabel();
      el("p2pJoin").onclick = function () {
        var code = el("p2pJoinCode").value.trim().toUpperCase();
        if (code.length !== 6) { say("Room codes are 6 characters.", true); return; }
        joinRoom(code, "", "");
      };
    });
    el("p2pJoin").onclick = function () {
      var code = el("p2pJoinCode").value.trim().toUpperCase();
      if (code.length !== 6) { say("Room codes are 6 characters.", true); return; }
      joinRoom(code, "", "");
    };
    el("p2pLeave").onclick = function () {
      if (session) { session.stop(true); session = null; }
      if (manualLink) { manualLink.close(); manualLink = null; manual = null; }
      connected = {}; invites = [];
      el("p2pRoomBox").hidden = true;
      el("p2pCreate").disabled = false;
      el("p2pJoinBox").hidden = false;
      resetJoinLabel();
      renderPeers(); renderInvites();
      say("Left. The room is closed and its server record deleted.");
    };
    el("p2pCopyLink").onclick = function () {
      P.copyText(el("p2pLink").value).then(function () { say("Room link copied."); })
        .catch(function (e) { say(e.message, true); });
    };
    el("p2pInviteCreate").onclick = function () {
      if (!session || session.role !== "host") return;
      session.createInvite(el("p2pInviteLabel").value.trim(), el("p2pInviteSingle").checked)
        .then(function (d) {
          if (!d.ok) { say("Could not create a receiver link (" + d.error + ").", true); return; }
          invites.push({ id: d.inviteId, label: d.label, singleUse: d.singleUse,
            link: P.buildJoinLink("p2p-share", session.code, "", d.inviteToken),
            revoked: false, usedBy: null });
          el("p2pInviteLabel").value = "";
          renderInvites();
          say("Receiver link created — copy it from the list and send it to that person only.");
        });
    };
    el("p2pManualCreate").onclick = manualCreate;
    el("p2pManualAccept").onclick = manualAcceptAnswer;
    el("p2pManualJoin").onclick = manualJoin;
    el("p2pManualCopy").onclick = function () {
      P.copyText(el("p2pManualOffer").value).then(function () { say("Offer code copied."); })
        .catch(function (e) { say(e.message, true); });
    };
    el("p2pManualJoinCopy").onclick = function () {
      P.copyText(el("p2pManualJoinAnswer").value).then(function () { say("Answer code copied."); })
        .catch(function (e) { say(e.message, true); });
    };

    P.health().then(function (h) {
      var box = el("p2pHealth");
      if (!box) return;
      box.textContent = h && h.unreachable
        ? "Couldn\u2019t check room signalling right now — manual mode below works fully with no server. Reload to retry."
        : h && h.configured
        ? "Room signalling is on" + ((h.turnConfigured || h.turn) ? ", with encrypted relay fallback configured for strict networks." : ". Direct connections only right now — strict networks may fail.")
        : "Room signalling is not switched on yet on this site — manual mode below works fully with no server.";
    });

    /* A file handed over from Recent files or GST Invoice. */
    if (window.__spPendingShare && window.__spPendingShare.blob) {
      var pending = window.__spPendingShare;
      window.__spPendingShare = null;
      try {
        var f = new File([pending.blob], pending.name || "shared-file",
          { type: pending.type || pending.blob.type || "" });
        addFiles([f]);
        say(f.name + " is ready to send. Create a room and share the link.");
      } catch (e) { /* older browser: user picks the file manually */ }
    }

    /* Arrived via a room link? Prefill and ask to join. */
    var join = P.parseJoinLink();
    if (join) {
      el("p2pJoinCode").value = join.code;
      say("Room link detected for " + join.code + ". Check your display name, then press Ask to join.");
      el("p2pJoin").textContent = "Ask to join room " + join.code;
      el("p2pJoin").onclick = function () { joinRoom(join.code, join.secret, join.inviteToken); };
    }

    function beforeUnload(e) {
      if (session || sending) { e.preventDefault(); e.returnValue = ""; }
    }
    window.addEventListener("beforeunload", beforeUnload);
    if (typeof WIDGET !== "undefined" && WIDGET.stops) WIDGET.stops.push(function () {
      dead = true;
      window.removeEventListener("beforeunload", beforeUnload);
      if (session) session.stop(false);
      if (manualLink) manualLink.close();
    });
  }

  if (typeof SELF_CONTAINED_WIDGETS !== "undefined") SELF_CONTAINED_WIDGETS["p2p-share"] = 1;
  window.__widgetInit = window.__widgetInit || {};
  window.__widgetInit["p2p-share"] = init;
  window.__p2pShareTest = { desc: function () { return DESC; } };
  __lazyFill("p2p-share", { id: "p2p-share", cat: "Files", name: "P2P Share", desc: DESC,
    widget: "p2p-share",
    extras: '<div id="p2pShareRoot"><p class="msg" aria-live="polite">Loading P2P Share…</p></div>',
    sample: "" });
})();
