# PDF tool smoke test (local)

1. From repo root: `python -m http.server 8765`
2. Open `http://localhost:8765/` in Chrome/Edge.
3. Test a normal PDF (merge, split, compress lossless) — downloads should open in the system viewer.
4. Test a **restricted** PDF (bank/invoice with owner encryption): run **PDF → Restrict** (owner password `secret`), then **Merge PDF** or **Rotate PDF** on that file — should succeed without pdf-lib cryptic errors.
5. **PDF/A Readiness** on any PDF — should not throw detached `ArrayBuffer` errors.
6. **Text → PDF** with `€`, `₹`, and accented Latin — should not produce an empty/corrupt file.
7. **PDF → Word** and **PDF → DOCX** — download must be real `.docx` (opens in Word/LibreOffice, not a fake `.doc` HTML file).
8. **PDF → JPG** (multi-page) — green bar should offer `pages-jpg.zip`; images should have white background (not black).

Optional console harness (after page load):

```js
(async () => {
  const pdf1 = await PDFLib.PDFDocument.create();
  const font = await pdf1.embedFont(PDFLib.StandardFonts.Helvetica);
  pdf1.addPage([595, 842]).drawText("Smoke test", { x: 50, y: 750, size: 16, font });
  const b1 = await pdf1.save();
  const f1 = new File([b1], "t.pdf", { type: "application/pdf" });
  clearDlBar();
  await runPdfTool("merge", [f1, f1]);
  return Object.values(DL_FILES).map((r) => ({ name: r.name, size: r.blob.size }));
})();
```