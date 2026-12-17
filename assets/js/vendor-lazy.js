"use strict";
/* Lazy vendor libraries: pdf-lib, PDF.js, JSZip, qrcode-generator.
   These were base64 data-URI scripts inside index.html (~1.28 MB of every
   navigation). Now each global is a getter that sync-loads its vendored
   file on first access (same XHR+eval pattern as tool-lazy.js), so the
   hundreds of existing call sites and typeof guards work unchanged and
   visitors who never open a PDF/zip/QR tool download none of it.
   Loaded files are runtime-cached by the service worker (stamped ?v=). */
(function () {
  var LIBS = {
    PDFLib: "/assets/vendor/pdf-lib.min.js",
    pdfjsLib: "/assets/vendor/pdf.min.js",
    JSZip: "/assets/vendor/jszip.min.js",
    qrcode: "/assets/vendor/qrcode-generator.js"
  };
  Object.keys(LIBS).forEach(function (name) {
    var loaded = false, value;
    Object.defineProperty(window, name, {
      configurable: true,
      enumerable: true,
      get: function () {
        if (loaded) return value;
        loaded = true;
        var url = location.origin + LIBS[name] + (window.__SPV ? "?v=" + window.__SPV : "");
        try {
          var x = new XMLHttpRequest();
          x.open("GET", url, false);
          x.send(null);
          if (!((x.status >= 200 && x.status < 300) || (x.status === 0 && x.responseText))) throw new Error("HTTP " + x.status);
          (0, eval)(x.responseText + "\n//# sourceURL=" + url);
        } catch (e) {
          loaded = false;
          if (window.console) console.error("Stackpile: library could not load (" + name + "): " + e.message);
          return undefined;
        }
        /* The vendored UMD script assigns the real global through the
           setter below, or declares it; read it back without recursing. */
        var d = Object.getOwnPropertyDescriptor(window, name);
        value = d && "value" in d ? d.value : value;
        Object.defineProperty(window, name, { value: value, writable: true, configurable: true, enumerable: true });
        /* PDF.js needs its worker path before the first getDocument();
           set it here so no caller depends on a boot-time touch. */
        if (name === "pdfjsLib" && value && value.GlobalWorkerOptions && !value.GlobalWorkerOptions.workerSrc) {
          value.GlobalWorkerOptions.workerSrc = "/assets/vendor/pdf.worker.min.js" + (window.__SPV ? "?v=" + window.__SPV : "");
        }
        return value;
      },
      set: function (v) { value = v; loaded = true; }
    });
  });
})();
