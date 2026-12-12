/* DELTA 2 (12 Dec 2026): handwriting 7 styles (3 bundled OFL fonts),
   speak input state machine, keep-images/table-rules paint-op walk.
   Run: node tests/delta2-handwriting.test.mjs */
import fs from "node:fs";
import assert from "node:assert";
const root = new URL("../", import.meta.url);
const read = (p) => fs.readFileSync(new URL(p, root), "utf8");
let n = 0;
const eq = (got, want, msg) => { assert.deepStrictEqual(got, want, msg); n++; };
const ok = (cond, msg) => { assert.ok(cond, msg); n++; };

/* Load a tool file with a fake canvas/document so its pure helpers and
   layout code run headless. fillText calls are counted per render. */
function loadTool(file) {
  const src = read(file);
  let fillTexts = 0;
  function fakeCtx() {
    return {
      font: "", fillStyle: "", strokeStyle: "", lineWidth: 1, textAlign: "",
      textBaseline: "", lineCap: "", lineJoin: "",
      measureText: (t) => ({ width: String(t).length * 10 }),
      fillText: () => { fillTexts++; },
      fillRect() {}, strokeRect() {}, beginPath() {}, moveTo() {}, lineTo() {},
      stroke() {}, arc() {}, fill() {}, save() {}, restore() {},
      translate() {}, rotate() {}, transform() {}, drawImage() {},
      createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
      putImageData() {},
    };
  }
  const document = {
    currentScript: null,
    createElement: () => {
      const cv = { width: 0, height: 0, style: {}, getContext: () => fakeCtx() };
      return cv;
    },
    getElementById: () => null,
  };
  const win = {};
  const fn = new Function("window", "document", "__lazyFill", "SELF_CONTAINED_WIDGETS",
    src + "; return window.__handwritingMakerTest;");
  const api = fn(win, document, () => {}, {});
  return { api, src, fills: () => fillTexts, resetFills: () => { fillTexts = 0; } };
}

for (const file of ["assets/tools/pdf/text-handwriting.js", "assets/tools/pdf/pdf-handwriting.js"]) {
  const { api, src, fills, resetFills } = loadTool(file);

  /* (a) style registry: >=6, unique, 3 bundled OFL webfonts on disk */
  ok(api.STYLES.length >= 6, file + " has >=6 styles (" + api.STYLES.length + ")");
  eq(new Set(api.STYLES.map((s) => s.id)).size, api.STYLES.length, file + " style ids unique");
  const web = api.STYLES.filter((s) => s.webfont);
  eq(web.map((s) => s.webfont.family).sort(), ["Caveat", "Kalam", "Patrick Hand"],
    file + " bundled families");
  for (const s of web) {
    const path = "assets/vendor/fonts/" + s.webfont.file;
    const bytes = fs.statSync(new URL(path, root)).size;
    ok(bytes > 10000 && bytes < 260000, path + " subset size sane (" + bytes + " B)");
    ok(Math.abs(bytes / 1000 - s.webfont.kb) < 2, s.id + " stated KB matches file");
    ok(src.includes(s.webfont.file), file + " lazy-loads " + s.webfont.file);
  }
  ok(src.includes("FontFace") && src.includes("ensureStyleFont"),
    file + " lazy FontFace loader present");
  ok(api.styleNoteText(web[0]).includes("SIL Open Font License"),
    file + " style note names the licence");
  ok(api.styleNoteText(api.STYLES[0]).includes("already on your device"),
    file + " device-font style labelled honestly");

  /* every style renders a page (layout helper over fake canvas) */
  for (const style of api.STYLES) {
    resetFills();
    const o = { style, ink: "#1e3a8a", paper: "ruled", slant: style.slant,
      mess: style.mess, size: 30, line: 150, letter: 0, paperTint: "#fffdf7" };
    const r = api.renderTextPages("Dear diary, today was a good day.", o);
    eq(r.pages.length, 1, file + " " + style.id + " renders one page");
    ok(fills() > 10, file + " " + style.id + " actually draws letters (" + fills() + ")");
  }
  /* glyph capture unchanged */
  eq(api.GLYPH_CHARS.length, 79, file + " glyph capture still 79 chars");

  /* (b) speech: disclosure + languages */
  ok(api.SPEECH_DISCLOSURE.includes("browser vendor's service") &&
     api.SPEECH_DISCLOSURE.includes("does not receive, send or store your audio"),
     file + " speech privacy disclosure");
  const langs = api.SPEECH_LANGS.map((p) => p[0]);
  for (const l of ["en-IN", "en-US", "hi-IN", "te-IN", "ta-IN"])
    ok(langs.includes(l), file + " speak language " + l);
  eq(api.speechAppend("", " hello  world "), "hello world", "append to empty");
  eq(api.speechAppend("Dear diary,", "today"), "Dear diary, today", "append adds space");
  eq(api.speechAppend("Line one\n", "next"), "Line one\nnext", "append after newline");
  eq(api.speechAppend("keep", "  "), "keep", "blank final ignored");

  /* speech state machine with mocked SpeechRecognition */
  {
    const events = [];
    let inst = null;
    class MockRec {
      constructor() { inst = this; }
      start() { this.started = true; }
      stop() { if (this.onend) this.onend(); }
    }
    const finals = [], interims = [];
    const sp = api.createSpeechInput({ Recognition: MockRec }, {
      onState: (s, d) => events.push([s, d]),
      onFinal: (t) => finals.push(t),
      onInterim: (t) => interims.push(t),
    });
    ok(sp.supported && sp.state() === "idle", "speech idle when supported");
    ok(sp.start("te-IN") === true && sp.state() === "listening", "start -> listening");
    eq([inst.lang, inst.continuous, inst.interimResults], ["te-IN", true, true],
      "recognition configured lang/continuous/interim");
    ok(sp.start("en-IN") === false, "double start refused");
    inst.onresult({ resultIndex: 0, results: [
      Object.assign([{ transcript: "namas" }], { isFinal: false })] });
    eq(interims[interims.length - 1], "namas", "interim transcript surfaced");
    inst.onresult({ resultIndex: 0, results: [
      Object.assign([{ transcript: "namaste" }], { isFinal: true }),
      Object.assign([{ transcript: "andi" }], { isFinal: false })] });
    eq(finals, ["namaste"], "final transcript delivered once");
    eq(interims[interims.length - 1], "andi", "trailing interim kept separate");
    ok(sp.stop() === true && sp.state() === "idle", "stop -> idle via onend");
    ok(events.some(([s]) => s === "stopping"), "stopping state seen");
    /* restart after stop works; unexpected end returns to idle honestly */
    ok(sp.start("en-IN") && sp.state() === "listening", "restart after stop");
    inst.onend();
    eq(sp.state(), "idle", "browser-ended session -> idle");
    ok(/pause/.test(events[events.length - 1][1]), "unexpected end explained");
    /* permission error */
    ok(sp.start("en-IN"), "start before error");
    inst.onerror({ error: "not-allowed" });
    eq(sp.state(), "error", "permission error -> error state");
    ok(/Microphone permission was refused/.test(events[events.length - 1][1]),
      "permission error explained");
    inst.onend();
    eq(sp.state(), "error", "onend after error keeps error message");
    ok(/network/.test(api.speechErrorText("network")), "network error text");
    ok(/does not support recognition in that language/
      .test(api.speechErrorText("language-not-supported")), "language error text");
  }
  /* unsupported browser */
  {
    const events = [];
    const sp = api.createSpeechInput({ Recognition: null },
      { onState: (s, d) => events.push([s, d]) });
    ok(!sp.supported && sp.state() === "unsupported", "unsupported detected");
    ok(sp.start("en-IN") === false && sp.state() === "unsupported",
      "unsupported start refused, no fake transcription");
    ok(/does not offer speech recognition/.test(events[0][1]),
      "unsupported fallback message honest");
  }

  /* (c) keep-images / table-rules paint-op walk */
  {
    const OPS = { save: 1, restore: 2, transform: 3, paintImageXObject: 4,
      paintInlineImageXObject: 5, paintImageMaskXObject: 6, constructPath: 7,
      stroke: 8, closeStroke: 9, fill: 10, eoFill: 11, fillStroke: 12,
      closeFillStroke: 13, eoFillStroke: 14, endPath: 15, clip: 16, eoClip: 17,
      setStrokeRGBColor: 18, setFillRGBColor: 19, setStrokeGray: 20,
      setFillGray: 21, setLineWidth: 22, paintFormXObjectBegin: 23,
      paintFormXObjectEnd: 24, moveTo: 25, lineTo: 26, curveTo: 27,
      curveTo2: 28, curveTo3: 29, closePath: 30, rectangle: 31 };
    const fn = [], args = [];
    const push = (f, a) => { fn.push(f); args.push(a); };
    push(OPS.save, []);
    push(OPS.transform, [200, 0, 0, 100, 50, 600]);       // image 200x100pt at (50,600)
    push(OPS.paintImageXObject, ["img1", 200, 100]);
    push(OPS.restore, []);
    push(OPS.setStrokeRGBColor, [255, 0, 0]);
    push(OPS.setLineWidth, [1.5]);
    push(OPS.constructPath, [[OPS.moveTo, OPS.lineTo, OPS.lineTo], [50, 500, 550, 500, 550, 450]]);
    push(OPS.stroke, []);                                  // table border lines
    push(OPS.setFillRGBColor, [0, 0, 0]);
    push(OPS.constructPath, [[OPS.rectangle], [50, 440, 500, 1]]);   // thin rule
    push(OPS.fill, []);
    push(OPS.constructPath, [[OPS.rectangle], [50, 300, 500, 80]]);  // big shading
    push(OPS.fill, []);
    push(OPS.paintImageMaskXObject, ["mask1", 10, 10]);
    const found = api.hwCollectPaintOps(fn, args, OPS);
    eq(found.images.length, 1, "one embedded image collected");
    eq(found.images[0].ctm, [200, 0, 0, 100, 50, 600], "image CTM tracked");
    eq(found.masks, 1, "image mask counted, not faked");
    eq(found.rules.length, 3, "2 stroked lines + 1 thin filled rule, shading dropped");
    eq(found.rules[0].seg, [50, 500, 550, 500], "rule segment in page points");
    eq(found.rules[0].color, "rgb(255,0,0)", "stroke colour tracked");
    eq(found.rules[0].width, 1.5, "line width tracked");
    eq(found.rules[2].kind, "rect", "thin filled rect kept as rule");
    /* image transform: unit square, top row at v=1 */
    const t = api.hwImageTransform([200, 0, 0, 100, 50, 600], 2, 1600, 400, 200);
    eq(t, [1, -0, -0, 1, 100, 200], "image canvas transform (scale 2, pageH 1600)");
    /* keep-design render draws image + rules + text */
    resetFills();
    const style = api.STYLES[0];
    const o = { style, ink: "#111", paper: "plain", slant: 0, mess: 0, size: 20,
      line: 150, letter: 0, paperTint: "#fff", keepImages: true, keepTables: true };
    const pages = api.renderKeepDesign([{ width: 595, height: 842,
      items: [{ str: "Total", x: 60, y: 480, height: 12 }],
      images: [{ canvas: { width: 400, height: 200 }, ctm: [200, 0, 0, 100, 50, 600] }],
      rules: found.rules }], o);
    eq(pages.length, 1, "keep-design renders with art");
    ok(fills() > 0, "keep-design still handwrites text over art");
  }

  /* UI wiring present in source */
  if (file.includes("text-handwriting")) {
    for (const id of ["hw2Speak", "hw2SpeakStop", "hw2SpeakLang", "hw2Interim", "hw2SpeakStatus"])
      ok(src.includes(id), "speak UI " + id);
    ok(src.includes("webkitSpeechRecognition"), "webkit prefix handled");
    ok(src.includes("microphone permission"), "permission flow copy");
  } else {
    for (const id of ["hw2KeepImages", "hw2KeepTables"])
      ok(src.includes(id), "keep toggle " + id);
    ok(src.includes("Vector artwork, shading and image masks are not carried over"),
      "keep-design limitation stated, not faked");
  }
}

/* licence evidence on disk */
for (const [lic, who] of [["LICENSE-Caveat-OFL.txt", "Caveat"],
    ["LICENSE-Kalam-OFL.txt", "Indian Type Foundry"],
    ["LICENSE-PatrickHand-OFL.txt", "Patrick Wagesreiter"]]) {
  const t = read("assets/vendor/fonts/" + lic);
  ok(t.includes("SIL Open Font License") && t.includes(who), lic + " is the OFL text for " + who);
}
ok(read("assets/vendor/README.md").includes("fonts/font-caveat.js"),
  "vendor README lists handwriting fonts");

/* docs updated */
const docs = read("assets/js/docs/more-7.js");
for (const needle of ["Seven styles", "Caveat, Kalam and Patrick Hand",
    "browser's speech recognition", "Keep original images",
    "dictation is not private", "Vector artwork, shading and image masks are not reproduced"])
  ok(docs.includes(needle), "TOOL_DOCS mention: " + needle);

console.log("delta2-handwriting: " + n + " assertions passed");
