/* B5 Audio + AI depth parity tests: pure helpers from the shipped module,
   output-content validity (WAV/SRT/report), structural wiring, error paths.
   Run: node tests/audio-ai-b5.test.mjs */
import fs from "node:fs";
import assert from "node:assert";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const root = new URL("../", import.meta.url);
const read = (p) => fs.readFileSync(new URL(p, root), "utf8");
let n = 0;
const eq = (got, want, msg) => { assert.deepStrictEqual(got, want, msg); n++; };
const ok = (cond, msg) => { assert.ok(cond, msg); n++; };

const B = require("../assets/js/b5-audio-ai.js");
const Scan = require("../assets/js/scan-engine.js");

/* ---- Whisper chunking: full length, overlap, no truncation ---- */
{
  const wave = new Float32Array(16000 * 125); // 2m05s
  const chunks = B.chunkWave(wave, 16000, 28, 2);
  eq(chunks.length, 5, "125s -> 5 chunks");
  eq(chunks[0].startSec, 0); eq(chunks[0].endSec, 28);
  eq(chunks[1].startSec, 26, "2s overlap");
  eq(chunks[chunks.length - 1].endSec, 125, "covers full length, not 30s");
  eq(B.chunkWave(new Float32Array(0)), [], "empty audio -> no chunks");
  eq(B.chunkWave(new Float32Array(16000 * 10)).length, 1, "short clip one chunk");
  eq(B.fmtTs(3725), "1:02:05"); eq(B.fmtTs(65), "01:05");
  eq(B.dedupeOverlap("the warehouse bill doubled today", "bill doubled today and tomorrow"),
     "and tomorrow", "overlap words deduped");
  eq(B.dedupeOverlap("hello world", "completely different start"),
     "completely different start", "no false dedupe");
  const segs = [{ startSec: 0, endSec: 28, text: "First part." },
                { startSec: 26, endSec: 54, text: "Second part." }];
  ok(B.transcriptText(segs, { timestamps: true }).includes("[00:00–00:28] First part."), "timestamped transcript");
  eq(B.transcriptText(segs, {}), "First part. Second part.", "plain transcript");
  const srt = B.transcriptSrt(segs);
  ok(srt.startsWith("1\n00:00:00,000 --> 00:00:28,000\nFirst part."), "SRT cue 1 valid");
  ok(srt.includes("2\n00:00:26,000 --> 00:00:54,000"), "SRT cue 2 valid");
  ok(B.WHISPER_MODELS.some(m => m.multilingual) && B.WHISPER_MODELS.some(m => !m.multilingual),
     "model picker has English-only and multilingual");
  ok(B.WHISPER_LANGS.some(l => l[0] === "hi") && B.WHISPER_LANGS.some(l => l[0] === "te"),
     "language picker includes Hindi/Telugu");
}

/* ---- Kokoro chunking + WAV validity ---- */
{
  const long = "The pipeline finished at midnight. ".repeat(80); // ~2880 chars
  const parts = B.splitSpeech(long, 400);
  ok(parts.length > 5, "long text chunked: " + parts.length);
  ok(parts.every(p => p.length <= 400), "every chunk within cap");
  eq(parts.join(" ").replace(/\s+/g, " ").trim().length,
     long.replace(/\s+/g, " ").trim().length, "no text lost in chunking");
  eq(B.splitSpeech("   "), [], "empty text -> no chunks");
  const samples = new Float32Array(24000);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.sin(i / 50) * 0.5;
  const wav = B.wavBytes(samples, 24000);
  eq(String.fromCharCode(...wav.slice(0, 4)), "RIFF", "WAV RIFF header");
  eq(String.fromCharCode(...wav.slice(8, 12)), "WAVE", "WAV WAVE header");
  eq(wav.length, 44 + 48000, "WAV byte length = header + 16-bit samples");
  const dv = new DataView(wav.buffer, wav.byteOffset);
  eq(dv.getUint32(24, true), 24000, "WAV sample rate field");
  eq(dv.getUint16(34, true), 16, "WAV bit depth field");
  const joined = B.concatSamples([new Float32Array([1, 2]), new Float32Array([3])]);
  eq(Array.from(joined), [1, 2, 3], "sample concat");
}

/* ---- Compare: word diff, pixel diff, report ---- */
{
  const d = B.wordDiff("the quick brown fox jumps", "the quick red fox jumps high");
  eq(d.removed, ["brown"]); eq(d.added, ["red", "high"]); eq(d.common, 4);
  const capped = B.wordDiff("a ".repeat(3000), "b ".repeat(3000));
  ok(capped.capped && capped.note.includes("counts only"), "huge page diff capped honestly");
  const img = (v) => ({ data: new Uint8ClampedArray([v, v, v, 255, 0, 0, 0, 255]), width: 2, height: 1 });
  eq(B.pixelDiff(img(255), img(255)).fraction, 0, "identical pixels");
  eq(B.pixelDiff(img(255), img(0)).fraction, 0.5, "half pixels changed");
  const report = B.compareReport("a.pdf", "b.pdf", [
    { page: 1, identical: true, aWords: 10, bWords: 10, added: 0, removed: 0, visual: 0 },
    { page: 2, identical: false, aWords: 10, bWords: 12, added: 3, removed: 1,
      addedSample: ["new", "clause"], removedSample: ["old"], visual: 0.04 }]);
  ok(report.includes("Page 2: DIFFERS") && report.includes("Added: new clause")
     && report.includes("visual change 4.00%"), "report content");
  ok(report.includes("1 identical page(s), 1 differing"), "report summary");
}

/* ---- Repair diagnosis ---- */
{
  const enc = new TextEncoder();
  const good = B.diagnosePdf(enc.encode("%PDF-1.7\n1 0 obj<</Type/Page>>endobj\ntrailer<<>>\nstartxref\n9\n%%EOF"));
  ok(good.some(f => f.level === "ok" && f.msg.includes("version 1.7")), "healthy header diagnosed");
  ok(good.some(f => f.msg.includes("%%EOF")), "EOF diagnosed");
  const trunc = B.diagnosePdf(enc.encode("%PDF-1.4 partial download no end"));
  ok(trunc.some(f => f.level === "error" && f.msg.includes("truncated")), "truncation diagnosed");
  const notPdf = B.diagnosePdf(enc.encode("this is a text file, not a pdf at all........"));
  ok(notPdf.some(f => f.level === "error" && f.msg.includes("not a PDF")), "non-PDF diagnosed");
  const encPdf = B.diagnosePdf(enc.encode("%PDF-1.7 <</Encrypt 5 0 R>> trailer startxref %%EOF"));
  ok(encPdf.some(f => f.msg.includes("password-protected")), "encryption diagnosed, no password removal claimed");
  eq(B.diagnosePdf(new Uint8Array(0))[0].level, "error", "empty file error path");
}

/* ---- Scan Board/Photo filters (module + shipped engine agree) ---- */
{
  const img = { data: new Uint8ClampedArray([210, 215, 220, 255, 30, 60, 180, 255]), width: 2, height: 1 };
  const board = B.scanFilter(img, "board");
  eq(Array.from(board.data.slice(0, 3)), [255, 255, 255], "board whitens background");
  ok(board.data[6] === 255 && board.data[4] < 30, "board deepens marker colour");
  const photo = B.scanFilter(img, "photo");
  ok(photo.data[0] > 210 && photo.data[0] < 255, "photo lifts gently, no whitening");
  eq(Array.from(Scan.applyFilter(img, "board").data), Array.from(board.data), "engine board matches module");
  eq(Array.from(Scan.applyFilter(img, "photo").data), Array.from(photo.data), "engine photo matches module");
  assert.throws(() => B.scanFilter(img, "sepia"), /unknown scan filter/); n++;
  const scan = read("assets/tools/pdf/scan-pdf.js");
  ok(scan.includes('"board","Board"') && scan.includes('"photo","Photo"'), "scan UI offers Board/Photo");
  ok(scan.includes('data-act="dup"') && scan.includes('data-act="replace"'), "scan duplicate/replace buttons");
  ok(scan.includes('"Duplicate page","dup"') && scan.includes('"Replace page…","replace"'), "scan menu duplicate/replace");
}

/* ---- Summariser chunk plan + AI prompts ---- */
{
  const doc = Array.from({ length: 12 }, (_, i) => "Paragraph " + i + " " + "word ".repeat(120)).join("\n\n");
  const plan = B.chunkTextPlan(doc, 5000);
  ok(plan.length > 1 && plan.every(c => c.length <= 5200), "long doc chunked for map-reduce");
  eq(B.chunkTextPlan("short text"), ["short text"], "short doc single chunk");
  ok(B.aiStepPrompt("translate", "hello", { target: "Hindi" }).includes("into Hindi"), "translate prompt");
  ok(B.aiStepPrompt("summarise", "x", { style: "a clear paragraph" }).includes("numbers and dates exact"), "summarise prompt keeps facts");
  assert.throws(() => B.aiStepPrompt("nope", "x"), /unknown AI step/); n++;
}

/* ---- Structural wiring ---- */
{
  const whisper = read("assets/tools/ai-tools/ai-whisper.js");
  ok(whisper.includes('id="whModel"') && whisper.includes('id="whLang"')
     && whisper.includes('id="whTimestamps"') && whisper.includes("transcript.srt")
     && whisper.includes("window.runAiWhisper"), "whisper pickers/timestamps/SRT wired");
  ok(!whisper.includes("first 30 seconds are transcribed"), "30s limit copy gone");
  const kokoro = read("assets/tools/ai-tools/kokoro-tts.js");
  ok(kokoro.includes('id="kokFormat"') && kokoro.includes("speakLong"), "kokoro format + chunking wired");
  const p2a = read("assets/tools/pdf/pdf-to-audio.js");
  ok(p2a.includes("ocrPdfPages") && p2a.includes("speakLong") && p2a.includes("p2aRange"),
     "pdf-to-audio OCR pre-step + range + speech");
  const idx = read("assets/js/boot-registry.js");
  const deck = read("assets/prerender/chunk-home.json");
  ok(idx.includes('id:"pdf-to-audio"') && deck.includes('pdf-to-audio'), "pdf-to-audio registered + deck");
  ok(idx.includes("Chat with up to 10 PDFs"), "chat stub says 10");
  const chat = read("assets/tools/ai-tools/ai-chatpdf-key.js");
  ok(chat.includes("MAX_DOCS=10"), "chat MAX_DOCS raised 5 -> 10");
  const sum = read("assets/tools/ai-tools/ai-summarize.js");
  ok(sum.includes('id="sumFile"') && sum.includes("ocrPdfPages") && sum.includes("chunkTextPlan"),
     "summarizer file input + OCR + chunking");
  ok(!sum.includes("only the first 6,000 characters were sent"), "summarizer truncation note gone");
  const cmp = read("assets/tools/pdf/pdf-compare.js");
  ok(cmp.includes("pixelDiff") && cmp.includes("wordDiff") && cmp.includes("compareReport"),
     "compare visual + word diff + report");
  const rep = read("assets/tools/pdf/pdf-repair.js");
  ok(rep.includes("diagnosePdf") && rep.includes("multiple") && rep.includes("repaired-pdfs.zip"),
     "repair diagnosis + batch + ZIP");
  const wf = read("assets/tools/productivity/workflow-builder.js");
  for (const step of ["pdf-ocr", "img-ocr", "ai-translate", "ai-summarise", "ai-custom"])
    ok(wf.includes('"' + step + '":{'), "workflow step " + step);
  ok(wf.includes("session-only by default") && wf.includes("never</strong> written into saved"),
     "BYOK disclosure + session-only default");
  ok(!/serialize\(name,steps\)\{[^}]*wfAiKey/.test(wf), "workflow JSON never carries the key");
  ok(wf.includes("29 step types"), "workflow step count updated");
  /* explicit-download discipline: no bridge runs on load */
  const bridges = read("assets/js/b5-bridges.js");
  ok(bridges.includes("Nothing downloads on load"), "bridge download discipline stated");
  ok(!/transcribeAudio\(|speakLong\(/.test(bridges.split("window.StackpileB5Bridge")[0].split("async function transcribeAudio")[0].slice(-200)),
     "no top-level bridge execution");
  /* mobile 390 / dark: new panels wrap and use theme vars, no fixed widths */
  for (const [name, src] of [["whisper", whisper], ["p2a", p2a], ["compare", cmp], ["repair", rep]]) {
    ok(src.includes("flex-wrap:wrap") && src.includes("box-sizing:border-box"), name + " wraps on mobile");
    ok(!/(^|[^-])width:\s*[4-9]\d\dpx/.test(src), name + " has no fixed >390px width (max-width caps are fine)");
  }
  ok(cmp.includes("var(--panel)") && rep.includes("var(--panel)"), "dark theme vars in new panels");
  /* sponsors hold untouched by B5 */
  ok(!read("assets/js/sponsors.js").includes("StackpileB5"), "sponsors untouched");
}

console.log("audio-ai-b5: " + n + " assertions passed");
