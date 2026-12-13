/* Stackpile Batch1 Wave1 — 6 preset pipelines (snippet, NOT wired in).
   Integration: append PRESETS_WAVE1 to PRESETS and merge
   stepChainsWave1(enginesWave1) into stepChains() in
   assets/js/preset-pipelines.js; runPreset/runSteps/panel are reused
   unchanged except the pause-point + password notes in README notes
   (see report). Engines use only globals already on the page:
   PDFLib / pdfjsLib / JSZip (assets/vendor/*, lazy getters in
   vendor-lazy.js — first access sync-loads them), canvas, and
   root.qpdfRun (same call shape as merge-protect's protectPdf).
   Everything is on-device. Pure helpers exported for Node tests (UMD). */
(function (root, factory) {
  "use strict";
  var api = factory(root);
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.StackpilePipelinesWave1 = api;
})(typeof self !== "undefined" ? self : typeof globalThis !== "undefined" ? globalThis : this, function (root) {
  "use strict";

  /* ---------------- pure helpers (tested) ---------------- */
  function base(name) { return String(name || "file").replace(/\.[^.]*$/, "") || "file"; }
  function sanitizeFileName(name, fallback) {
    var s = String(name == null ? "" : name)
      .replace(/[\\/:*?"<>|\u0000-\u001f]/g, " ").replace(/\s+/g, " ")
      .replace(/^\.+|\.+$/g, "").trim().slice(0, 80).trim();
    return s || fallback || "file";
  }
  /* ["a.jpg","a.jpg","A.JPG"] -> ["a.jpg","a (2).jpg","A (3).JPG"] (case-insensitive) */
  function dedupeNames(names) {
    var seen = {};
    return (names || []).map(function (n) {
      var name = String(n), key = name.toLowerCase();
      if (!seen[key]) { seen[key] = 1; return name; }
      var dot = name.lastIndexOf("."), stem = dot > 0 ? name.slice(0, dot) : name,
          ext = dot > 0 ? name.slice(dot) : "", i = 2, cand;
      do { cand = stem + " (" + i++ + ")" + ext; } while (seen[cand.toLowerCase()]);
      seen[cand.toLowerCase()] = 1;
      return cand;
    });
  }
  function pad(n, w) { var s = String(n); while (s.length < (w || 3)) s = "0" + s; return s; }
  function pageImageName(stem, page, total, ext) {
    return sanitizeFileName(stem, "page") + "-page-" +
      pad(page, String(Math.max(total || page, 1)).length) + "." + (ext || "jpg");
  }
  /* Fit w×h inside boxW×boxH, never upscale unless allowUpscale. */
  function fitBox(w, h, boxW, boxH, allowUpscale) {
    if (!(w > 0) || !(h > 0) || !(boxW > 0) || !(boxH > 0)) return { width: 0, height: 0, scale: 0 };
    var s = Math.min(boxW / w, boxH / h);
    if (!allowUpscale) s = Math.min(1, s);
    return { width: Math.max(1, Math.round(w * s)), height: Math.max(1, Math.round(h * s)), scale: s };
  }
  /* Centre-crop rectangle of src to target aspect (passport 35:45 etc). */
  function centerCrop(w, h, aspect) { /* aspect = width/height */
    if (!(w > 0) || !(h > 0) || !(aspect > 0)) return { x: 0, y: 0, width: w || 0, height: h || 0 };
    var cw = w, ch = Math.round(w / aspect);
    if (ch > h) { ch = h; cw = Math.round(h * aspect); }
    return { x: Math.floor((w - cw) / 2), y: Math.floor((h - ch) / 2), width: cw, height: ch };
  }
  /* A4 passport sheet: photo 35×45 mm (common IN/UK/EU size — NOT a
     compliance guarantee for any authority). Returns pt positions. */
  var MM = 72 / 25.4;
  function passportLayout(opts) {
    opts = opts || {};
    var pageW = opts.pageW || 595.28, pageH = opts.pageH || 841.89; /* A4 pt */
    var pw = (opts.photoWmm || 35) * MM, ph = (opts.photoHmm || 45) * MM;
    var margin = (opts.marginMm == null ? 10 : opts.marginMm) * MM;
    var gutter = (opts.gutterMm == null ? 4 : opts.gutterMm) * MM;
    var cols = Math.max(0, Math.floor((pageW - 2 * margin + gutter) / (pw + gutter)));
    var rows = Math.max(0, Math.floor((pageH - 2 * margin + gutter) / (ph + gutter)));
    var want = opts.copies || cols * rows;
    var count = Math.min(want, cols * rows), slots = [];
    var gridW = cols * pw + Math.max(0, cols - 1) * gutter;
    var x0 = (pageW - gridW) / 2;
    for (var i = 0; i < count; i++) {
      var c = i % cols, r = Math.floor(i / cols);
      /* y is PDF bottom-origin: first row at the top */
      slots.push({ x: x0 + c * (pw + gutter),
                   y: pageH - margin - ph - r * (ph + gutter),
                   width: pw, height: ph });
    }
    return { cols: cols, rows: rows, capacity: cols * rows, count: count,
             photoW: pw, photoH: ph, slots: slots };
  }
  /* Flatten a resolved outline tree [{title,page(0-based,-1=unknown),children}]
     keeping levels <= maxLevel (1 = top level only). Same shape as the
     existing split-by-bookmarks tool (app-part-12 resolve()). */
  function flattenOutline(tree, maxLevel) {
    var out = [];
    (function walk(items, level) {
      (items || []).forEach(function (it) {
        if (level <= (maxLevel || 1) && it.page >= 0)
          out.push({ title: String(it.title || "Section").trim() || "Section", page: it.page, level: level });
        walk(it.children, level + 1);
      });
    })(tree, 1);
    return out;
  }
  /* Marks -> parts [{title,pages:[1-based…]}]. Pages before the first
     bookmark: pre = "keep" (own part, default) | "attach" | "drop".
     Duplicate / out-of-order bookmark pages collapse to the first. */
  function bookmarkParts(marks, totalPages, pre) {
    var clean = [], seen = {};
    (marks || []).slice().sort(function (a, b) { return a.page - b.page; }).forEach(function (m) {
      if (m.page < 0 || m.page >= totalPages || seen[m.page]) return;
      seen[m.page] = 1; clean.push(m);
    });
    if (!clean.length) return [];
    var parts = [];
    if (clean[0].page > 0 && pre !== "drop") {
      if (pre === "attach") clean[0] = { title: clean[0].title, page: 0, level: clean[0].level };
      else parts.push({ title: "Front matter", pages: range(1, clean[0].page) });
    }
    clean.forEach(function (m, i) {
      var end = i + 1 < clean.length ? clean[i + 1].page : totalPages;
      parts.push({ title: m.title, pages: range(m.page + 1, end) });
    });
    return parts.filter(function (p) { return p.pages.length; });
    function range(a, b) { var r = []; for (var p = a; p <= b; p++) r.push(p); return r; }
  }
  function partFileNames(parts) {
    return dedupeNames((parts || []).map(function (p, i) {
      return pad(i + 1, 2) + "-" + sanitizeFileName(p.title, "section-" + (i + 1)) + ".pdf";
    }));
  }
  /* Typed-signature placement presets -> PDF coords (bottom-origin).
     textW measured by caller (font.widthOfTextAtSize). Clamped on-page. */
  var SIGN_POSITIONS = ["bottom-right", "bottom-left", "bottom-center", "top-right", "top-left"];
  function signaturePlacement(pageW, pageH, position, textW, fontSize) {
    var m = 36, size = fontSize || 18;
    var x = position === "bottom-left" || position === "top-left" ? m
      : position === "bottom-center" ? (pageW - textW) / 2
      : pageW - m - textW; /* right (default) */
    var y = position === "top-right" || position === "top-left"
      ? pageH - m - size : m + size;
    x = Math.max(8, Math.min(x, Math.max(8, pageW - textW - 8)));
    y = Math.max(8, Math.min(y, Math.max(8, pageH - size - 8)));
    return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, size: size };
  }
  function validateSignature(sig) {
    sig = sig || {};
    var text = String(sig.text || "").trim().slice(0, 60);
    if (!text) throw new Error("type your signature text first (this is a typed, visual signature — not a cryptographic/digital certificate signature)");
    if (/[^\x20-\x7E]/.test(text))
      throw new Error("typed signature supports plain Latin letters only in this pipeline — use the Sign PDF tool for a drawn/image signature");
    return { text: text,
             position: SIGN_POSITIONS.indexOf(sig.position) >= 0 ? sig.position : "bottom-right",
             pages: ["last", "first", "all"].indexOf(sig.pages) >= 0 ? sig.pages : "last",
             size: Math.max(10, Math.min(36, +sig.size || 18)) };
  }

  /* ---------------- preset definitions (mirror of presets.json) ---------------- */
  var PRESETS_WAVE1 = [
    { id: "photos-pdf-album", name: "Photos → PDF album", short: "Photos → Resize → PDF album",
      accept: "image/*", multiple: true, blog: "pipeline-photos-pdf-album",
      desc: "Turn a batch of photos into one tidy A4 PDF album, one captioned photo per page, resized on this device. HEIC photos only work if your browser can decode them; very large batches are capped at 50 photos.",
      steps: ["Load photos", "Resize & compress", "Build PDF album"] },
    { id: "pdf-images-zip", name: "PDF → Images ZIP", short: "PDF → Page images → ZIP",
      accept: "application/pdf", multiple: false, blog: "pipeline-pdf-pages-images-zip",
      desc: "Render every PDF page to a JPEG (about 150 dpi) and download them as one ZIP. Pages become pictures — text is no longer selectable in the images. Capped at 100 pages.",
      steps: ["Read PDF", "Render pages to JPEG", "Pack ZIP"] },
    { id: "batch-images-zip", name: "Batch images → ZIP", short: "Images → Resize/convert → ZIP",
      accept: "image/*", multiple: true, blog: "pipeline-batch-images-resize-zip",
      desc: "Resize a batch of images to at most 1600 px on the long side, convert to JPEG and download one ZIP. Transparency becomes white; animated images keep only the first frame. Capped at 100 images.",
      steps: ["Load images", "Resize & convert", "Pack ZIP"] },
    { id: "sign-flatten-protect", name: "Sign → Flatten → Protect PDF", short: "Sign → Flatten → Password protect",
      accept: "application/pdf", multiple: false, needsPassword: true, pause: "signature",
      blog: "pipeline-sign-flatten-protect-pdf",
      desc: "Add a typed signature (you choose the text, page and corner), flatten form fields so they cannot be edited, then lock the PDF with a password. A typed signature is visual only — it is not a cryptographic digital signature and proves nothing about who signed.",
      steps: ["Read PDF", "Add typed signature", "Flatten form fields", "Password protect"] },
    { id: "split-bookmarks-zip", name: "Split by bookmarks → ZIP", short: "PDF → Split at bookmarks → ZIP",
      accept: "application/pdf", multiple: false, blog: "pipeline-split-pdf-bookmarks-zip",
      desc: "Split a PDF at its top-level bookmarks (the sidebar outline) into one named PDF per section, downloaded as a ZIP. If the PDF has no bookmarks this cannot run — headings that merely look like chapters are not detected.",
      steps: ["Read bookmarks", "Split into sections", "Pack ZIP"] },
    { id: "passport-print-sheet", name: "Passport photo → Print sheet", short: "Photo → 35×45 mm → A4 print sheet",
      accept: "image/*", multiple: false, blog: "pipeline-passport-photo-print-sheet",
      desc: "Centre-crop one photo to 35×45 mm and tile copies on an A4 sheet ready to print at 100% scale. No face detection, background removal or official-spec check — you must confirm the photo meets your authority's rules.",
      steps: ["Load photo", "Crop to 35×45 mm", "Build A4 print sheet"] }
  ];

  /* ---------------- browser engines (injectable for tests) ---------------- */
  function blobOf(bytes, type) { return new Blob([bytes], { type: type }); }
  async function fileBytes(file) {
    if (file && file.bytes) return file.bytes;
    var buf = file && file.blob ? await file.blob.arrayBuffer() : await file.arrayBuffer();
    return new Uint8Array(buf);
  }
  function need(name, label) {
    if (!root[name]) throw new Error("the " + label + " did not load — reload the page and try again");
    return root[name];
  }
  function cancelledError() {
    var e = new Error("Cancelled — nothing was downloaded."); e.cancelled = true; return e;
  }
  function checkCancel(opts) { if (opts && opts.cancelled && opts.cancelled()) throw cancelledError(); }
  async function openPdfJs(bytes) {
    var pdfjsLib = need("pdfjsLib", "PDF reader");
    if (pdfjsLib.GlobalWorkerOptions && !pdfjsLib.GlobalWorkerOptions.workerSrc)
      pdfjsLib.GlobalWorkerOptions.workerSrc =
        "/assets/vendor/pdf.worker.min.js" + (root.__SPV ? "?v=" + root.__SPV : "");
    return pdfjsLib.getDocument({ data: bytes.slice(0) }).promise;
  }
  function canvasBlob(cv, type, quality) {
    return new Promise(function (res, rej) {
      cv.toBlob(function (b) { b ? res(b) : rej(new Error("the browser could not encode this image")); },
        type, quality);
    });
  }
  async function loadImage(file) {
    var url = URL.createObjectURL(file.blob || file);
    try {
      var img = await new Promise(function (res, rej) {
        var im = new Image();
        im.onload = function () { res(im); };
        im.onerror = function () {
          rej(new Error((file.name || "that file") + " could not be read as an image" +
            (/\.heic|\.heif/i.test(file.name || "") ? " — this browser cannot decode HEIC; convert it first" : "")));
        };
        im.src = url;
      });
      img.__url = url; return img;
    } catch (e) { URL.revokeObjectURL(url); throw e; }
  }
  /* Draw (optionally centre-cropped) into a white-backed canvas, JPEG out. */
  async function imageToJpeg(file, opts) {
    opts = opts || {};
    var img = await loadImage(file);
    var src = opts.cropAspect
      ? centerCrop(img.naturalWidth, img.naturalHeight, opts.cropAspect)
      : { x: 0, y: 0, width: img.naturalWidth, height: img.naturalHeight };
    var fit = fitBox(src.width, src.height, opts.maxSide || 1600, opts.maxSide || 1600);
    var cv = document.createElement("canvas");
    cv.width = fit.width; cv.height = fit.height;
    var g = cv.getContext("2d");
    g.fillStyle = "#ffffff"; g.fillRect(0, 0, cv.width, cv.height);
    g.drawImage(img, src.x, src.y, src.width, src.height, 0, 0, cv.width, cv.height);
    if (img.__url) URL.revokeObjectURL(img.__url);
    var blob = await canvasBlob(cv, "image/jpeg", opts.quality || 0.85);
    cv.width = cv.height = 1;
    return { blob: blob, bytes: new Uint8Array(await blob.arrayBuffer()),
             width: fit.width, height: fit.height };
  }
  async function zipBlobs(entries, opts) { /* [{name, blob|bytes}] -> Blob */
    var JSZip = need("JSZip", "ZIP library");
    var zip = new JSZip();
    entries.forEach(function (e) { zip.file(e.name, e.blob || e.bytes); });
    return zip.generateAsync({ type: "blob", compression: "DEFLATE", compressionOptions: { level: 6 } },
      function (meta) { if (opts && opts.onNote) opts.onNote("Packing ZIP… " + Math.round(meta.percent) + "%"); });
  }

  var enginesWave1 = {
    /* 1 + 3 shared */
    imagesToJpeg: async function (files, opts, cap) {
      if (files.length > cap)
        throw new Error("this pipeline takes at most " + cap + " images at a time — split the batch");
      var out = [];
      for (var i = 0; i < files.length; i++) {
        checkCancel(opts);
        if (opts.onNote) opts.onNote("Image " + (i + 1) + " of " + files.length + "…");
        var r = await imageToJpeg(files[i], { maxSide: opts.maxSide || 1600, quality: 0.85 });
        out.push({ name: files[i].name, jpeg: r });
      }
      return out;
    },
    albumPdf: async function (items) { /* [{name, jpeg:{bytes,width,height}}] */
      var PDFLib = need("PDFLib", "PDF library");
      var doc = await PDFLib.PDFDocument.create();
      var font = await doc.embedFont(PDFLib.StandardFonts.Helvetica);
      for (var i = 0; i < items.length; i++) {
        var img = await doc.embedJpg(items[i].jpeg.bytes);
        var landscape = items[i].jpeg.width > items[i].jpeg.height;
        var pageW = landscape ? 841.89 : 595.28, pageH = landscape ? 595.28 : 841.89;
        var margin = 36, captionH = 22;
        var fit = fitBox(items[i].jpeg.width, items[i].jpeg.height,
          pageW - 2 * margin, pageH - 2 * margin - captionH, true);
        var page = doc.addPage([pageW, pageH]);
        page.drawImage(img, { x: (pageW - fit.width) / 2,
          y: margin + captionH + (pageH - 2 * margin - captionH - fit.height) / 2,
          width: fit.width, height: fit.height });
        var caption = String(items[i].name || "").replace(/[^\x20-\x7E]/g, "?").slice(0, 90);
        page.drawText(caption, { x: Math.max(margin, (pageW - font.widthOfTextAtSize(caption, 10)) / 2),
          y: margin, size: 10, font: font });
      }
      return doc.save({ useObjectStreams: true });
    },
    /* 2 */
    pdfPagesToJpeg: async function (file, opts) {
      var bytes = await fileBytes(file);
      var pdf = await openPdfJs(bytes);
      var cap = Math.min(pdf.numPages, 100), entries = [];
      var names = [];
      for (var p = 1; p <= cap; p++) {
        checkCancel(opts);
        if (opts.onNote) opts.onNote("Rendering page " + p + " of " + cap + "…");
        var page = await pdf.getPage(p);
        var vp = page.getViewport({ scale: 150 / 72 }); /* ≈150 dpi */
        var cv = document.createElement("canvas");
        cv.width = Math.floor(vp.width); cv.height = Math.floor(vp.height);
        var g = cv.getContext("2d");
        g.fillStyle = "#ffffff"; g.fillRect(0, 0, cv.width, cv.height);
        await page.render({ canvasContext: g, viewport: vp }).promise;
        var blob = await canvasBlob(cv, "image/jpeg", 0.88);
        cv.width = cv.height = 1;
        names.push(pageImageName(base(file.name), p, pdf.numPages, "jpg"));
        entries.push({ name: names[names.length - 1], blob: blob });
      }
      return { entries: entries, pages: cap, total: pdf.numPages };
    },
    /* 4 */
    signFlattenPdf: async function (file, sig) {
      var PDFLib = need("PDFLib", "PDF library");
      var doc;
      try { doc = await PDFLib.PDFDocument.load(await fileBytes(file), { ignoreEncryption: true }); }
      catch (e) { throw new Error(file.name + " could not be opened as a PDF"); }
      var font = await doc.embedFont(PDFLib.StandardFonts.TimesRomanItalic);
      var pages = doc.getPages();
      if (!pages.length) throw new Error("no pages found in this PDF");
      var targets = sig.pages === "all" ? pages
        : [sig.pages === "first" ? pages[0] : pages[pages.length - 1]];
      var textW = font.widthOfTextAtSize(sig.text, sig.size);
      targets.forEach(function (page) {
        var s = page.getSize();
        var at = signaturePlacement(s.width, s.height, sig.position, textW, sig.size);
        page.drawText(sig.text, { x: at.x, y: at.y, size: sig.size, font: font,
          color: PDFLib.rgb(0.08, 0.08, 0.35) });
      });
      var flattened = 0;
      try {
        var form = doc.getForm();
        flattened = form.getFields().length;
        if (flattened) form.flatten();
      } catch (e) { flattened = 0; /* no AcroForm: nothing to flatten */ }
      return { bytes: await doc.save({ useObjectStreams: true }),
               signedPages: targets.length, flattenedFields: flattened };
    },
    /* Same qpdf call shape as merge-protect's protectPdf. */
    protectPdf: async function (bytes, password) {
      if (typeof root.qpdfRun !== "function")
        throw new Error("the password engine is not available on this page — reload and try again");
      return root.qpdfRun(["/in.pdf", "--encrypt", password, password, "256", "--", "/out.pdf"],
        bytes.slice(0), [password]);
    },
    /* 5 */
    splitByBookmarks: async function (file, opts) {
      var bytes = await fileBytes(file);
      var pdf = await openPdfJs(bytes);
      var outline = null;
      try { outline = await pdf.getOutline(); } catch (e) { outline = null; }
      if (!outline || !outline.length)
        throw new Error("this PDF has no bookmarks (outline) to split on — headings that look like chapters are not detected; try Split PDF by text search or page ranges instead");
      async function resolve(items) {
        var out = [];
        for (var i = 0; i < (items || []).length; i++) {
          var dest = items[i].dest, pIdx = -1;
          try {
            if (typeof dest === "string") dest = await pdf.getDestination(dest);
            if (Array.isArray(dest) && dest[0]) pIdx = await pdf.getPageIndex(dest[0]);
          } catch (e) { /* unresolvable bookmark: skipped below */ }
          out.push({ title: String(items[i].title || "Section").trim() || "Section",
                     page: pIdx, children: await resolve(items[i].items) });
        }
        return out;
      }
      var marks = flattenOutline(await resolve(outline), 1);
      var parts = bookmarkParts(marks, pdf.numPages, "keep");
      if (!parts.length)
        throw new Error("the bookmarks in this PDF could not be resolved to pages — its outline points somewhere PDF.js cannot follow");
      var PDFLib = need("PDFLib", "PDF library");
      var src = await PDFLib.PDFDocument.load(bytes.slice(0), { ignoreEncryption: true });
      var names = partFileNames(parts), entries = [];
      for (var k = 0; k < parts.length; k++) {
        checkCancel(opts);
        if (opts.onNote) opts.onNote("Section " + (k + 1) + " of " + parts.length + ": " + parts[k].title + "…");
        var doc = await PDFLib.PDFDocument.create();
        var copied = await doc.copyPages(src, parts[k].pages.map(function (p) { return p - 1; }));
        copied.forEach(function (pg) { doc.addPage(pg); });
        entries.push({ name: names[k], bytes: await doc.save({ useObjectStreams: true }) });
      }
      return { entries: entries, parts: parts, total: pdf.numPages };
    },
    /* 6 */
    passportSheetPdf: async function (file, opts) {
      var r = await imageToJpeg(file, { cropAspect: 35 / 45, maxSide: 700, quality: 0.92 });
      var layout = passportLayout({ copies: opts.copies });
      if (!layout.count) throw new Error("no photo fits the sheet layout");
      var PDFLib = need("PDFLib", "PDF library");
      var doc = await PDFLib.PDFDocument.create();
      var img = await doc.embedJpg(r.bytes);
      var page = doc.addPage([595.28, 841.89]);
      layout.slots.forEach(function (s) {
        page.drawImage(img, { x: s.x, y: s.y, width: s.width, height: s.height });
        page.drawRectangle({ x: s.x, y: s.y, width: s.width, height: s.height,
          borderWidth: 0.5, borderColor: PDFLib.rgb(0.75, 0.75, 0.75) });
      });
      return { bytes: await doc.save({ useObjectStreams: true }),
               count: layout.count, capacity: layout.capacity };
    },
    zipBlobs: zipBlobs
  };

  /* ---------------- step chains (same contract as stepChains) ----------------
     Pause-point: sign-flatten-protect step 2 awaits
     opts.pause("signature", {preset, fileName}) when the panel provides
     it; the panel shows text / page / corner controls and resolves with
     {text, position, pages, size}. Without pause (tests, handoff),
     opts.signature is used directly. Password: opts.password, exactly
     as merge-protect (panel already collects it via needsPassword). */
  function stepChainsWave1(eng) {
    eng = eng || enginesWave1;
    function zipStep(zipName, noteFn) {
      return async function (cur, opts) {
        var blob = await eng.zipBlobs(cur.entries, opts);
        return { kind: "zip", name: zipName(cur), blob: blob,
                 downloads: [{ name: zipName(cur), blob: blob }],
                 note: noteFn ? noteFn(cur) : cur.entries.length + " file(s) in the ZIP" };
      };
    }
    return {
      "photos-pdf-album": [
        async function (inp) {
          if (!inp.files.length) throw new Error("choose at least one photo");
          return { kind: "images", files: inp.files, name: inp.files[0].name,
                   note: inp.files.length + " photo(s)" };
        },
        async function (cur, opts) {
          var items = await eng.imagesToJpeg(cur.files, opts, 50);
          return { kind: "images", name: cur.name, items: items,
                   note: items.length + " photo(s) resized to ≤1600 px JPEG" };
        },
        async function (cur) {
          var bytes = await eng.albumPdf(cur.items);
          var name = "photo-album.pdf", blob = blobOf(bytes, "application/pdf");
          return { kind: "pdf", bytes: bytes, name: name, blob: blob,
                   downloads: [{ name: name, blob: blob }] };
        }
      ],
      "pdf-images-zip": [
        async function (inp) {
          if (!inp.files.length) throw new Error("choose a PDF");
          return { kind: "pdf", file: inp.files[0], name: inp.files[0].name };
        },
        async function (cur, opts) {
          var r = await eng.pdfPagesToJpeg(cur.file, opts);
          if (!r.entries.length) throw new Error("no pages could be rendered from this PDF");
          return { kind: "images", name: cur.name, entries: r.entries,
                   note: r.pages + " page image(s)" +
                     (r.total > r.pages ? " (first " + r.pages + " of " + r.total + " — 100-page cap)" : "") };
        },
        zipStep(function (cur) { return base(cur.name) + "-pages.zip"; })
      ],
      "batch-images-zip": [
        async function (inp) {
          if (!inp.files.length) throw new Error("choose at least one image");
          return { kind: "images", files: inp.files, name: inp.files[0].name,
                   note: inp.files.length + " image(s)" };
        },
        async function (cur, opts) {
          var items = await eng.imagesToJpeg(cur.files, opts, 100);
          var names = dedupeNames(items.map(function (it) {
            return sanitizeFileName(base(it.name), "image") + ".jpg";
          }));
          return { kind: "images", name: cur.name,
                   entries: items.map(function (it, i) { return { name: names[i], blob: it.jpeg.blob }; }),
                   note: items.length + " image(s) resized to ≤1600 px JPEG (transparency → white)" };
        },
        zipStep(function () { return "images-resized.zip"; })
      ],
      "sign-flatten-protect": [
        async function (inp) {
          if (!inp.files.length) throw new Error("choose a PDF to sign");
          return { kind: "pdf", file: inp.files[0], name: inp.files[0].name };
        },
        async function (cur, opts) {
          var sig = opts.signature;
          if (typeof opts.pause === "function")
            sig = await opts.pause("signature", { fileName: cur.name, positions: SIGN_POSITIONS });
          checkCancel(opts);
          sig = validateSignature(sig);
          var r = await eng.signFlattenPdf(cur.file, sig);
          return { kind: "pdf", bytes: r.bytes, name: cur.name, sig: sig,
                   flattenedFields: r.flattenedFields,
                   note: "typed signature on " + r.signedPages + " page(s) — visual only, not a digital-certificate signature" };
        },
        async function (cur) {
          return { kind: "pdf", bytes: cur.bytes, name: cur.name,
                   note: cur.flattenedFields
                     ? cur.flattenedFields + " form field(s) flattened — no longer editable"
                     : "no fillable form fields found — nothing to flatten" };
        },
        async function (cur, opts) {
          if (!opts.password || opts.password.length < 4)
            throw new Error("set a password of at least 4 characters before running");
          var bytes = await eng.protectPdf(cur.bytes, opts.password);
          var name = base(cur.name) + "-signed-protected.pdf";
          var blob = blobOf(bytes, "application/pdf");
          return { kind: "pdf", bytes: bytes, name: name, blob: blob,
                   downloads: [{ name: name, blob: blob }] };
        }
      ],
      "split-bookmarks-zip": [
        async function (inp, opts) {
          if (!inp.files.length) throw new Error("choose a PDF with bookmarks");
          var r = await eng.splitByBookmarks(inp.files[0], opts);
          return { kind: "pdfs", name: inp.files[0].name, entries: r.entries,
                   note: r.parts.length + " section(s) from top-level bookmarks" };
        },
        async function (cur) {
          return { kind: "pdfs", name: cur.name, entries: cur.entries,
                   note: cur.entries.length + " section PDF(s), pages copied untouched" };
        },
        zipStep(function (cur) { return base(cur.name) + "-sections.zip"; })
      ],
      "passport-print-sheet": [
        async function (inp) {
          if (!inp.files.length) throw new Error("choose one portrait photo");
          return { kind: "image", file: inp.files[0], name: inp.files[0].name };
        },
        async function (cur, opts) {
          var r = await eng.passportSheetPdf(cur.file, opts);
          return { kind: "pdf", bytes: r.bytes, name: cur.name, count: r.count,
                   note: r.count + " copies at 35×45 mm — centre crop only, no face/background check" };
        },
        async function (cur) {
          var name = base(cur.name) + "-passport-sheet.pdf";
          var blob = blobOf(cur.bytes, "application/pdf");
          return { kind: "pdf", bytes: cur.bytes, name: name, blob: blob,
                   downloads: [{ name: name, blob: blob }],
                   note: "print at 100% / Actual size, not Fit to page" };
        }
      ]
    };
  }

  return {
    PRESETS_WAVE1: PRESETS_WAVE1, SIGN_POSITIONS: SIGN_POSITIONS,
    base: base, sanitizeFileName: sanitizeFileName, dedupeNames: dedupeNames,
    pageImageName: pageImageName, fitBox: fitBox, centerCrop: centerCrop,
    passportLayout: passportLayout, flattenOutline: flattenOutline,
    bookmarkParts: bookmarkParts, partFileNames: partFileNames,
    signaturePlacement: signaturePlacement, validateSignature: validateSignature,
    enginesWave1: enginesWave1, stepChainsWave1: stepChainsWave1
  };
});
