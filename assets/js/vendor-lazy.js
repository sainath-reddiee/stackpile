"use strict";
/* Lazy vendor libraries: pdf-lib, PDF.js, JSZip, qrcode-generator.
   These were base64 data-URI scripts inside index.html (~1.28 MB of every
   navigation). Now each global is a getter that async-loads its vendored
   file on first access (script element, no sync XHR), so the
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
  function loadAsync(name){
    var url = location.origin + LIBS[name] + (window.__SPV ? "?v=" + window.__SPV : "");
    var sc=document.createElement("script");sc.src=url;sc.async=true;
    sc.onload=function(){var d=Object.getOwnPropertyDescriptor(window,name);
      var val=d&&"value" in d?d.value:undefined;
      Object.defineProperty(window,name,{value:val,writable:true,configurable:true,enumerable:true});
      window.dispatchEvent(new CustomEvent("sp:lazy-loaded",{detail:{kind:"vendor",id:name}}));};
    sc.onerror=function(){delete window["__spLoading_"+name];
      if(window.console)console.error("Stackpile: library could not load ("+name+")");};
    document.head.appendChild(sc);
  }
  window.__ensureVendor=function(name){
    var d=Object.getOwnPropertyDescriptor(window,name);
    if(d&&"value" in d&&d.value)return Promise.resolve(d.value);
    if(!window["__spLoading_"+name]){window["__spLoading_"+name]=1;loadAsync(name);}
    return new Promise(function(res){var h=function(e){if(e.detail&&e.detail.id===name){window.removeEventListener("sp:lazy-loaded",h);res(window[name]);}};
      window.addEventListener("sp:lazy-loaded",h);});
  };
  Object.keys(LIBS).forEach(function (name) {
    var value;
    Object.defineProperty(window, name, {
      configurable: true, enumerable: true,
      get: function () {
        if (value !== undefined) return value;
        window.__ensureVendor(name);
        return undefined;
      },
      set: function (v) { value = v;
        Object.defineProperty(window,name,{value:v,writable:true,configurable:true,enumerable:true}); }
    });
  });
})();
