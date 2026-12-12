# Vendored open-source libraries

Self-hosted so the editors work without a CDN. Each file is loaded lazily, only when an Office tool opens.

| File | Library | Version | Licence |
| --- | --- | --- | --- |
| xlsx.full.min.js | SheetJS Community Edition (xlsx) | 0.18.5 | Apache-2.0 |
| mammoth.browser.min.js | Mammoth.js (docx to HTML) | 1.13.1 | BSD-2-Clause |
| pptxgen.min.js | PptxGenJS (uses the site JSZip) | 4.0.1 | MIT |

Their licence texts are bundled in this folder: LICENSE-APACHE-2.0.txt (SheetJS), LICENSE-BSD-2-Clause.txt (Mammoth), LICENSE-MIT.txt (PptxGenJS). Update by re-copying the dist file and bumping this table.

Other libraries used by the hub are not bundled here: PDF tools use pdf-lib (MIT) and PDF.js (Apache-2.0), OCR uses Tesseract.js (Apache-2.0, loaded from jsDelivr), barcodes use JsBarcode (MIT) and maths uses KaTeX (MIT). Each is used under its own licence.

## Handwriting fonts (`fonts/`)

Subset woff2 files for the Text/PDF to Handwriting tools, loaded lazily
only when the matching style is picked. All three are SIL Open Font
License 1.1; each licence text sits beside the font file.

| File | Font | Source | Licence |
| --- | --- | --- | --- |
| fonts/font-caveat.js | Caveat SemiBold (weight 600 instance) | google/fonts `ofl/caveat` | OFL-1.1 (`fonts/LICENSE-Caveat-OFL.txt`) |
| fonts/font-kalam.js | Kalam Regular (Latin + Devanagari subset) | google/fonts `ofl/kalam` | OFL-1.1 (`fonts/LICENSE-Kalam-OFL.txt`) |
| fonts/font-patrick-hand.js | Patrick Hand Regular | google/fonts `ofl/patrickhand` | OFL-1.1 (`fonts/LICENSE-PatrickHand-OFL.txt`) |
