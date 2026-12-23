/* Stackpile PWA registration, auto-update and install affordance.
 *
 * Rules this file keeps:
 *   - Registration happens after load, never blocks boot, and only on
 *     https (or localhost for development). file:// is untouched.
 *   - Updates auto-apply (owner decision 16 Dec 2026): a waiting
 *     worker gets SKIP_WAITING immediately and the page reloads once
 *     the new worker controls it, so a session never mixes builds or
 *     sits on a stale shell. If auto-apply is suppressed by the
 *     reload loop guard (many deploys in one session) or fails after
 *     retries, a non-blocking "New version available" toast offers a
 *     user-initiated Refresh instead of silently staying stale.
 *     Before reloading,
 *     text inputs are snapshotted to sessionStorage and restored
 *     after, so open work survives where possible (files/passwords
 *     are never snapshotted).
 *   - Kill switch: localStorage stackpile_pwa_off=1 (or
 *     window.__SP_PWA_OFF before this script) skips registration and
 *     unregisters any existing worker, for support/rollback.
 *   - The install button only appears when the browser offers
 *     beforeinstallprompt; iOS gets honest Share-sheet instructions in
 *     Settings instead of a fake prompt.
 */
(function () {
  "use strict";
  var OFF_KEY = "stackpile_pwa_off";
  var INSTALL_DISMISS_KEY = "stackpile_install_dismissed_v1";
  var deferredPrompt = null;
  var registration = null;
  var reloading = false;

  function pwaOff() {
    try {
      if (window.__SP_PWA_OFF) return true;
      return localStorage.getItem(OFF_KEY) === "1";
    } catch (e) { return false; }
  }
  function supported() {
    return "serviceWorker" in navigator &&
      (location.protocol === "https:" ||
        location.hostname === "localhost" ||
        location.hostname === "127.0.0.1");
  }
  function standalone() {
    return window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true;
  }
  function isIOS() {
    return /iphone|ipad|ipod/i.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  }
  /* Which install path this browser actually offers. Apple does not
     allow websites to show an install prompt on iOS/iPadOS (no
     beforeinstallprompt in Safari or Chrome there), so iOS must get
     Share-sheet steps as the primary action, never a dead button. */
  function platform() {
    var ua = navigator.userAgent || "";
    if (standalone()) return "installed";
    if (isIOS()) return /crios|fxios|edgios/i.test(ua) ? "ios-other" : "ios-safari";
    if (/android/i.test(ua)) return "android";
    if (/firefox/i.test(ua)) return "firefox";
    return "desktop";
  }

  /* theme-color follows the manual Cream/Dark toggle (the manifest
     itself can only carry the cream default). */
  function syncThemeColor() {
    var meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) return;
    var dark = document.documentElement.getAttribute("data-theme") === "dark";
    meta.setAttribute("content", dark ? "#171310" : "#faf1e2");
  }
  try {
    new MutationObserver(syncThemeColor).observe(document.documentElement, {
      attributes: true, attributeFilter: ["data-theme"],
    });
    syncThemeColor();
  } catch (e) { /* theme-color stays cream */ }

  /* ---------------- toast ---------------- */
  function toast(id, text, buttons) {
    var old = document.getElementById(id);
    if (old) old.remove();
    var box = document.createElement("div");
    box.id = id;
    box.setAttribute("role", "status");
    box.style.cssText =
      "position:fixed;left:50%;transform:translateX(-50%);bottom:calc(16px + env(safe-area-inset-bottom));" +
      "z-index:9999;max-width:min(92vw,480px);background:var(--panel,#fffdf7);color:var(--ink,#241a10);" +
      "border:2px solid var(--line,#241a10);border-radius:14px;box-shadow:5px 5px 0 rgba(0,0,0,.25);" +
      "padding:12px 14px;font-size:.92rem;display:flex;gap:10px;align-items:center;flex-wrap:wrap;justify-content:center";
    var span = document.createElement("span");
    span.textContent = text;
    box.appendChild(span);
    buttons.forEach(function (b) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = b.primary ? "act" : "act2";
      btn.textContent = b.label;
      btn.addEventListener("click", function () { box.remove(); b.onClick(); });
      box.appendChild(btn);
    });
    document.body.appendChild(box);
    return box;
  }

  /* ---- preserve open work across the auto-update reload ---- */
  var SNAP_KEY = "stackpile_update_snapshot_v1";
  function fieldKey(el, i) {
    return el.id || el.name || (el.tagName + ":" + (el.type || "") + ":" + i);
  }
  function snapshotInputs() {
    try {
      var fields = {};
      var els = document.querySelectorAll("input, textarea, select, [contenteditable]");
      els.forEach(function (el, i) {
        var type = (el.type || "").toLowerCase();
        if (type === "password" || type === "file" || type === "hidden") return;
        var val = el.isContentEditable ? el.innerHTML
          : (type === "checkbox" || type === "radio") ? (el.checked ? "1" : "0")
          : el.value;
        if (val != null && String(val) !== "") fields[fieldKey(el, i)] = String(val);
      });
      sessionStorage.setItem(SNAP_KEY, JSON.stringify({
        path: location.pathname + location.search + location.hash,
        scrollY: window.scrollY || 0, fields: fields, at: Date.now(),
      }));
    } catch (e) { /* snapshot is best-effort */ }
  }
  function restoreInputs() {
    var snap = null;
    try {
      snap = JSON.parse(sessionStorage.getItem(SNAP_KEY) || "null");
      if (snap) sessionStorage.removeItem(SNAP_KEY);
    } catch (e) {}
    if (!snap || Date.now() - snap.at > 10 * 60 * 1000) return;
    if (snap.path !== location.pathname + location.search + location.hash) return;
    var tries = 0;
    (function apply() {
      var els = document.querySelectorAll("input, textarea, select, [contenteditable]");
      var restored = 0;
      els.forEach(function (el, i) {
        var val = snap.fields[fieldKey(el, i)];
        if (val == null) return;
        var type = (el.type || "").toLowerCase();
        if (type === "password" || type === "file" || type === "hidden") return;
        if (el.isContentEditable) el.innerHTML = val;
        else if (type === "checkbox" || type === "radio") el.checked = val === "1";
        else el.value = val;
        el.dispatchEvent(new Event("input", { bubbles: true }));
        el.dispatchEvent(new Event("change", { bubbles: true }));
        restored++;
      });
      /* SPA tool UI may render after boot: retry briefly until fields land. */
      if (restored === 0 && Object.keys(snap.fields).length && ++tries < 20)
        setTimeout(apply, 500);
      else if (snap.scrollY) window.scrollTo(0, snap.scrollY);
    })();
  }

  var applying = false;
  var userRefresh = false; /* user tapped Refresh: bypass guard once */
  var promptedWorker = null; /* toast shown once per waiting worker */
  var RELOAD_KEY = "stackpile_update_reloaded_at_v1";
  function recentlyReloaded() {
    try {
      var at = Number(sessionStorage.getItem(RELOAD_KEY) || 0);
      return at && Date.now() - at < 5 * 60 * 1000;
    } catch (e) { return false; }
  }
  function claimReload(force) {
    if (reloading || (!force && recentlyReloaded())) return false;
    reloading = true;
    try { sessionStorage.setItem(RELOAD_KEY, String(Date.now())); } catch (e) {}
    return true;
  }
  function showUpdateToast(worker) {
    if (!worker || promptedWorker === worker) return;
    if (document.getElementById("spUpdateToast")) { promptedWorker = worker; return; }
    promptedWorker = worker;
    toast("spUpdateToast",
      "New version available — refresh to get the latest Stackpile.",
      [
        { label: "Refresh", primary: true, onClick: function () { userApplyUpdate(worker); } },
        { label: "Later", onClick: function () {} },
      ]);
  }
  function askSkipWaiting(worker, onGiveUp) {
    var tries = 0;
    (function ask() {
      navigator.serviceWorker.getRegistration().then(function (reg) {
        var w = (reg && reg.waiting) || null;
        if (w && w.state !== "redundant") w.postMessage({ type: "SKIP_WAITING" });
        else if (tries === 0 && worker && worker.state !== "redundant")
          worker.postMessage({ type: "SKIP_WAITING" });
        /* Idempotent retry: a re-check can swap the waiting worker,
           losing the message. controllerchange reloads the page. */
        if (++tries < 8) setTimeout(ask, 1500);
        else onGiveUp(); /* never force-reload: that can loop */
      }).catch(function () {
        if (worker) worker.postMessage({ type: "SKIP_WAITING" });
        if (++tries < 8) setTimeout(ask, 1500);
        else onGiveUp();
      });
    })();
  }
  function applyUpdate(worker) {
    /* Loop breaker: at most one auto-update reload per 5 minutes per
       tab session. A second update in that window is not silently
       dropped: the user gets a Refresh toast (once per worker). */
    if (applying) return;
    if (recentlyReloaded()) { showUpdateToast(worker); return; }
    applying = true;
    snapshotInputs();
    askSkipWaiting(worker, function () {
      applying = false;
      showUpdateToast(worker);
    });
  }
  function userApplyUpdate(worker) {
    if (applying || reloading) return;
    applying = true;
    userRefresh = true; /* explicit tap bypasses the 5-min guard once */
    snapshotInputs();
    askSkipWaiting(worker, function () {
      applying = false;
      userRefresh = false;
      promptedWorker = null; /* allow one re-prompt after failure */
      showUpdateToast(worker);
    });
  }

  function watchRegistration(reg) {
    registration = reg;
    function track(worker) {
      if (!worker) return;
      worker.addEventListener("statechange", function () {
        if (worker.state === "installed" && navigator.serviceWorker.controller)
          applyUpdate(worker);
      });
    }
    if (reg.waiting && navigator.serviceWorker.controller) applyUpdate(reg.waiting);
    reg.addEventListener("updatefound", function () { track(reg.installing); });
    /* Long-lived tabs: check for a new build on register, every
       15 minutes and when refocused (throttled to once per
       5 minutes); a found update auto-applies (see applyUpdate). */
    var lastCheck = 0;
    function checkUpdate() {
      if (Date.now() - lastCheck < 5 * 60 * 1000) return;
      lastCheck = Date.now();
      reg.update().catch(function () {});
    }
    checkUpdate();
    setInterval(checkUpdate, 15 * 60 * 1000);
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "visible") checkUpdate();
    });
  }

  function register() {
    if (!supported()) { updateSettingsRow(); return; }
    if (pwaOff()) {
      navigator.serviceWorker.getRegistrations()
        .then(function (regs) { regs.forEach(function (r) { r.unregister(); }); })
        .catch(function () {});
      updateSettingsRow();
      return;
    }
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" })
      .then(function (reg) { watchRegistration(reg); updateSettingsRow(); })
      .catch(function () { updateSettingsRow(); /* offline is an enhancement, never an error */ });
    navigator.serviceWorker.addEventListener("controllerchange", function () {
      /* Only reload for an update this page initiated, and only once
         per session window. Initial claim / stray controller changes
         must not reload (infinite-loop guard). */
      if (!applying) return;
      if (!claimReload(userRefresh)) {
        /* Suppressed by the loop guard: prompt instead of stranding
           the session on the stale shell. */
        applying = false;
        showUpdateToast(registration && registration.waiting);
        return;
      }
      location.reload();
    });
  }

  /* ---------------- install ---------------- */
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    deferredPrompt = e;
    updateSettingsRow();
    var dismissed = false;
    try { dismissed = localStorage.getItem(INSTALL_DISMISS_KEY) === "1"; } catch (err) {}
    if (!dismissed && !standalone()) {
      toast("spInstallToast",
        "Install Stackpile as an app: it opens full-screen and works offline after this first visit.",
        [
          { label: "Install", primary: true, onClick: promptInstall },
          { label: "Not now", onClick: function () {
              try { localStorage.setItem(INSTALL_DISMISS_KEY, "1"); } catch (err) {}
            } },
        ]);
    }
  });
  window.addEventListener("appinstalled", function () {
    deferredPrompt = null;
    var t = document.getElementById("spInstallToast");
    if (t) t.remove();
    updateSettingsRow();
  });
  function promptInstall() {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    deferredPrompt.userChoice.then(function () {
      deferredPrompt = null;
      updateSettingsRow();
    }).catch(function () {});
  }

  /* ---------------- Install guide page (/page/install) ----------------
     The guide body ships a neutral placeholder; this fills it with the
     one correct primary action for the visitor's browser. Re-runs when
     beforeinstallprompt arrives or the SPA renders the page. */
  function guideCard(html) {
    return '<div style="border:2px solid var(--line,#241a10);border-radius:14px;' +
      'background:var(--panel,#fffdf7);padding:14px 16px;margin:14px 0">' + html + "</div>";
  }
  function enhanceInstallGuide() {
    var host = document.getElementById("installGuideAction");
    if (!host) return;
    var p = platform();
    var html;
    if (p === "installed") {
      html = guideCard("<p style=\"margin:0\"><b>Already installed ✓</b> " +
        "You are using Stackpile as an app on this device — nothing more to do.</p>");
    } else if (deferredPrompt) {
      html = guideCard('<p style="margin:0 0 10px"><b>Install on this device</b> — ' +
        'one tap, no app store.</p><button type="button" class="act" id="installGuideBtn">' +
        "Install Stackpile</button>");
    } else if (p === "ios-safari" || p === "ios-other") {
      html = guideCard(
        "<p style=\"margin:0 0 8px\"><b>Install on this iPhone/iPad</b></p>" +
        "<p style=\"margin:0 0 8px\">There is no Install button to tap here: " +
        "Apple does not allow websites to show an install prompt on iPhone or iPad. " +
        "Installing is done from the browser's Share menu instead:</p>" +
        "<ol style=\"margin:0;padding-left:22px\">" +
        "<li>Tap <b>Share</b> — the square with an arrow pointing up" +
        (p === "ios-other" ? " (in Chrome, the ⋯ menu → Share)" : " at the bottom of Safari") + ".</li>" +
        "<li>Scroll down and tap <b>Add to Home Screen</b> (square with a <b>+</b>).</li>" +
        "<li>Tap <b>Add</b>. The Stackpile icon appears on your home screen " +
        "and opens full-screen, without browser bars.</li></ol>");
    } else if (p === "android") {
      html = guideCard(
        "<p style=\"margin:0 0 8px\"><b>Install on this Android phone</b></p>" +
        "<p style=\"margin:0\">Tap the <b>⋮ three-dot menu</b> (top right of Chrome), " +
        "then <b>Install app</b> (on some phones: <b>Add to Home screen</b>), then " +
        "<b>Install</b>. If an Install prompt appears on this page, you can use that instead.</p>");
    } else if (p === "firefox") {
      html = guideCard(
        "<p style=\"margin:0 0 8px\"><b>Install from Firefox</b></p>" +
        "<p style=\"margin:0\">Firefox does not offer an install prompt for Stackpile. " +
        "On Android: <b>⋮ menu → Add to Home screen</b>. On desktop, bookmark " +
        "<b>stackpile.dev</b> — tools still run on your device and work offline after a first visit in Chrome/Edge.</p>");
    } else {
      html = guideCard(
        "<p style=\"margin:0 0 8px\"><b>Install on this computer</b></p>" +
        "<p style=\"margin:0\">In Chrome or Edge, click the <b>install icon</b> at the " +
        "right end of the address bar (a monitor with a down arrow), or open the " +
        "<b>⋮ / … menu → Save and share / Apps → Install Stackpile</b>, then " +
        "<b>Install</b>. If an Install prompt appears on this page, you can use that instead.</p>");
    }
    if (host.getAttribute("data-sp-install-state") === p + ":" + (!!deferredPrompt)) return;
    host.setAttribute("data-sp-install-state", p + ":" + (!!deferredPrompt));
    host.innerHTML = html;
    var btn = document.getElementById("installGuideBtn");
    if (btn) btn.addEventListener("click", promptInstall);
  }

  /* ---------------- Settings row ---------------- */
  function statusText() {
    if (!supported()) return "This browser does not support offline app storage, so Stackpile needs a connection to load. Tools still run on your device once loaded.";
    if (pwaOff()) return "Offline storage is switched off on this device (stackpile_pwa_off). Stackpile loads from the network each visit.";
    if (standalone()) return "Installed as an app on this device. The app shell is stored locally and opens offline; tools you have used once keep working offline, and a tool or model you have never opened still needs one online download first.";
    if (isIOS()) return "After this first visit the app shell is stored on this device and opens offline. To install: tap Share, then Add to Home Screen. Tools you have used once keep working offline; a tool or model you have never opened still needs one online download first.";
    return "After this first visit the app shell (about 20 MB, already downloaded to show this page) is stored on this device and opens offline. Tools you have used once keep working offline; a tool, engine or model you have never opened still needs one online download first.";
  }
  function updateSettingsRow() {
    var sub = document.getElementById("setOfflineSub");
    if (sub) sub.textContent = statusText();
    var installBtn = document.getElementById("setInstallApp");
    if (installBtn) installBtn.hidden = !deferredPrompt || standalone();
    enhanceInstallGuide();
  }
  function wireSettings() {
    var installBtn = document.getElementById("setInstallApp");
    if (installBtn) installBtn.addEventListener("click", promptInstall);
    var clearBtn = document.getElementById("setClearOffline");
    if (clearBtn) clearBtn.addEventListener("click", function () {
      /* Clears downloaded tool/model/library files, keeps the app shell
         so Stackpile still opens offline. Clear data wipes everything. */
      var done = function (msg) {
        var el = document.getElementById("setMsg");
        if (el) el.textContent = msg;
      };
      if (!window.caches) { done("This browser has no offline storage to clear."); return; }
      Promise.all(["sp-models-v1", "sp-runtime-v1", "sp-cdn-v1"].map(function (n) {
        return caches.delete(n).catch(function () { return false; });
      })).then(function () {
        done("Downloaded tool, engine and model files cleared. The app shell stays, so Stackpile still opens offline; tools will download their files again on next online use.");
      }).catch(function () { done("Could not clear offline downloads in this browser."); });
    });
    updateSettingsRow();
  }

  window.StackpilePWA = {
    promptInstall: promptInstall,
    canInstall: function () { return !!deferredPrompt; },
    standalone: standalone,
    platform: platform,
    enhanceInstallGuide: enhanceInstallGuide,
    registration: function () { return registration; },
  };

  function boot() {
    restoreInputs();
    wireSettings();
    /* The install guide renders through the SPA, possibly after boot:
       watch for its placeholder and fill in the right action. */
    try {
      new MutationObserver(function () { enhanceInstallGuide(); })
        .observe(document.body, { childList: true, subtree: true });
    } catch (e) { /* guide keeps its static steps */ }
    enhanceInstallGuide();
    if ("requestIdleCallback" in window) requestIdleCallback(register, { timeout: 4000 });
    else setTimeout(register, 1200);
  }
  if (document.readyState === "complete") boot();
  else window.addEventListener("load", boot);
})();
