/* Stackpile skills pages: copy buttons only. No framework, no tracking. */
(function () {
  "use strict";
  function done(btn, ok) {
    var old = btn.getAttribute("data-label") || btn.textContent;
    btn.setAttribute("data-label", old);
    btn.textContent = ok ? "Copied \u2713" : "Copy failed \u2014 select manually";
    setTimeout(function () { btn.textContent = old; }, 1800);
  }
  function copy(text, btn) {
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", "");
      ta.style.position = "absolute"; ta.style.left = "-9999px";
      document.body.appendChild(ta); ta.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      document.body.removeChild(ta); done(btn, ok);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { done(btn, true); }, fallback);
    } else { fallback(); }
  }
  var nav = document.querySelector(".sp-nav");
  var cur = nav && nav.querySelector(".sp-pill.sp-active");
  if (nav && cur && nav.scrollWidth > nav.clientWidth) {
    var nr = nav.getBoundingClientRect(), cr = cur.getBoundingClientRect();
    if (cr.right > nr.right) { nav.scrollLeft += cr.right - nr.right + 8; }
  }
  document.addEventListener("click", function (e) {
    var btn = e.target.closest ? e.target.closest("[data-copy-target],[data-copy-json]") : null;
    if (!btn) { return; }
    var id = btn.getAttribute("data-copy-target") || btn.getAttribute("data-copy-json");
    var el = document.getElementById(id);
    if (!el) { done(btn, false); return; }
    var text = el.textContent;
    if (btn.hasAttribute("data-copy-json")) {
      try { text = JSON.parse(text); } catch (err) { done(btn, false); return; }
    }
    copy(text, btn);
  });
})();
