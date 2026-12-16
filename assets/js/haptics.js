/* Haptics (Vibration API). One tiny helper, no dependencies.
   spHaptic("tick" | "step" | "success" | "error")
   - Silent when the device has no vibration support (iOS Safari, desktop).
   - Silent when the visitor prefers reduced motion.
   - Silent when switched off: localStorage stackpile_haptics_v1 = "0".
   - Never throws; haptics are decoration, not behaviour. */
(function (root) {
  "use strict";
  var KEY = "stackpile_haptics_v1";
  var PATTERNS = { tick: 8, step: 12, success: [14, 40, 22], error: [30, 50, 30] };
  function enabled() {
    try {
      if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return false;
      if (root.matchMedia && root.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
      if (root.localStorage && root.localStorage.getItem(KEY) === "0") return false;
      return true;
    } catch (e) { return false; }
  }
  function spHaptic(kind) {
    try {
      var p = PATTERNS[kind] || PATTERNS.tick;
      if (enabled()) navigator.vibrate(p);
    } catch (e) { /* ignore */ }
  }
  spHaptic.enabled = enabled;
  spHaptic.set = function (on) {
    try { if (on) root.localStorage.removeItem(KEY); else root.localStorage.setItem(KEY, "0"); } catch (e) { /* ignore */ }
  };
  root.spHaptic = spHaptic;
  /* Light feedback on pipeline entry points: header icon and home cards. */
  if (typeof document !== "undefined") {
    document.addEventListener("click", function (e) {
      var t = e.target && e.target.closest ? e.target.closest(".head-pipelines,[data-spp-run],.spp-run,.spp-card") : null;
      if (t) spHaptic("tick");
    }, true);
  }
})(typeof window !== "undefined" ? window : this);
