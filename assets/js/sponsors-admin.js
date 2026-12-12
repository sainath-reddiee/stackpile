/* Sponsors admin console. Auth is an HttpOnly session cookie set by
   POST /api/sponsors/admin/login; no token is kept in JS or storage. */
(function () {
  "use strict";
  var API = "/api/sponsors/admin/";
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function call(path, opts) {
    opts = opts || {};
    opts.credentials = "same-origin";
    opts.headers = Object.assign({ "X-Requested-With": "stackpile-admin" }, opts.headers || {});
    return fetch(API + path, opts).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) { return { status: r.status, ok: r.ok, data: d }; });
    });
  }
  function show(signedIn) {
    $("login").hidden = signedIn;
    $("panel").hidden = !signedIn;
    $("logout").hidden = !signedIn;
    if (signedIn) load(); else $("tok").focus();
  }
  function safeUrl(u) { return /^https:\/\//i.test(u || ""); }

  function render(bookings) {
    var list = $("list");
    list.textContent = "";
    $("count").textContent = bookings.length + " booking" + (bookings.length === 1 ? "" : "s");
    bookings.forEach(function (b) {
      var card = el("article", "card");
      var head = el("div", "head");
      head.appendChild(el("b", null, b.brand || "(no brand)"));
      head.appendChild(el("span", "state", String(b.status || "")));
      card.appendChild(head);
      var meta = [b.slot_id, b.duration_days ? b.duration_days + " days" : "",
        b.start_date ? "from " + b.start_date : "", b.end_date ? "to " + b.end_date : "",
        typeof b.price_cents === "number" ? (b.currency || "USD") + " " + (b.price_cents / 100).toFixed(2) : ""
      ].filter(Boolean).join(" \u00b7 ");
      if (meta) card.appendChild(el("p", "meta", meta));
      if (b.description) card.appendChild(el("p", "meta", b.description));
      var who = [b.contact_name, b.contact_email].filter(Boolean).join(" \u00b7 ");
      if (who) card.appendChild(el("p", "meta", who));
      if (b.link_url) {
        var p = el("p", "meta");
        if (safeUrl(b.link_url)) {
          var a = el("a", null, b.link_url); a.href = b.link_url; a.target = "_blank"; a.rel = "noopener noreferrer nofollow";
          p.appendChild(a);
        } else p.textContent = b.link_url;
        card.appendChild(p);
      }
      if (b.failure_reason) card.appendChild(el("p", "meta", "Failure: " + b.failure_reason));
      if (b.note) card.appendChild(el("p", "meta", "Note: " + b.note));
      var btns = el("div", "btns");
      ["approve", "reject", "deactivate", "refund"].forEach(function (action) {
        var btn = el("button", null, action.charAt(0).toUpperCase() + action.slice(1));
        btn.type = "button";
        btn.addEventListener("click", function () { act(b, action); });
        btns.appendChild(btn);
      });
      card.appendChild(btns);
      list.appendChild(card);
    });
  }
  function load() {
    $("msg").textContent = "Loading…";
    var f = $("filter").value;
    call("bookings?limit=200" + (f ? "&status=" + encodeURIComponent(f) : "")).then(function (r) {
      if (r.status === 401) { show(false); $("loginMsg").textContent = "Session expired. Sign in again."; return; }
      if (!r.ok) { $("msg").textContent = "Could not load bookings (" + r.status + ")."; return; }
      var rows = Array.isArray(r.data.bookings) ? r.data.bookings : [];
      rows.forEach(function (b) { b.id = b.id || b.bookingId; });
      $("msg").textContent = "";
      render(rows);
    }).catch(function () { $("msg").textContent = "Connection error."; });
  }
  function act(b, action) {
    var label = action.charAt(0).toUpperCase() + action.slice(1);
    if (!window.confirm(label + " the booking for " + (b.brand || b.id) + "?")) return;
    $("msg").textContent = label + "…";
    call("bookings/" + encodeURIComponent(b.id) + "/" + action, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: "{}"
    }).then(function (r) {
      if (!r.ok || r.data.ok === false) { $("msg").textContent = label + " failed (" + r.status + "): " + (r.data.error || "error"); return; }
      $("msg").textContent = label + " done.";
      load();
    }).catch(function () { $("msg").textContent = "Connection error."; });
  }

  $("loginForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var tok = $("tok").value;
    $("loginMsg").textContent = "Signing in…";
    call("login", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token: tok })
    }).then(function (r) {
      $("tok").value = "";
      if (r.ok) { $("loginMsg").textContent = ""; show(true); return; }
      $("loginMsg").textContent = r.status === 429 ? "Too many attempts. Try again in 15 minutes."
        : r.status === 503 ? "Admin is not configured." : "That token was not accepted.";
    }).catch(function () { $("loginMsg").textContent = "Connection error."; });
  });
  $("logout").addEventListener("click", function () {
    call("logout", { method: "POST" }).then(function () { $("list").textContent = ""; show(false); });
  });
  $("reload").addEventListener("click", load);
  $("filter").addEventListener("change", load);

  call("session").then(function (r) { show(r.ok); }).catch(function () { show(false); });
})();
