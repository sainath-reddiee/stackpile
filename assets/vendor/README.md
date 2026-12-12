# Vendored open-source libraries

Self-hosted so the editors work without a CDN. Each file is loaded lazily, only when an Office tool opens.

| File | Library | Version | Licence |
| --- | --- | --- | --- |
| xlsx.full.min.js | SheetJS Community Edition (xlsx) | 0.18.5 | Apache-2.0 |
| mammoth.browser.min.js | Mammoth.js (docx to HTML) | 1.13.1 | BSD-2-Clause |
| pptxgen.min.js | PptxGenJS (uses the site JSZip) | 4.0.1 | MIT |
| pdf-lib.min.js | pdf-lib | 1.17.1 | MIT |
| pdf.min.js + pdf.worker.min.js | PDF.js | 3.11.174 | Apache-2.0 |
| jszip.min.js | JSZip | 3.10.1 | MIT OR GPL-3.0 (used under MIT) |
| qrcode-generator.js | qrcode-generator (Kazuhiko Arase) | — | MIT |
| (CDN, not vendored) @jspawn/qpdf-wasm | qpdf | 0.0.2 (qpdf 11.0) | Apache-2.0 |
| engines/*.js | formatter/SQL engine glue (ruff, clang-format, ktfmt, WASI shim, brotli decoder, sql.js) | see file headers | MIT / Apache-2.0 per file |

Their licence texts are bundled in this folder: LICENSE-APACHE-2.0.txt (SheetJS), LICENSE-BSD-2-Clause.txt (Mammoth), LICENSE-MIT.txt (PptxGenJS). Update by re-copying the dist file and bumping this table.

pdf-lib, PDF.js, JSZip and qrcode-generator lazy-load on first use via assets/js/vendor-lazy.js. qpdf (Apache-2.0) is not vendored: the @jspawn/qpdf-wasm 0.0.2 build lazy-loads from jsDelivr with an SRI hash on first use (protect/unlock/restrictions and the Compress PDF qpdf candidate — structure/stream recompression plus `--optimize-images` on lossy levels, text preserved). No Ghostscript or MuPDF (AGPL) is used anywhere. OCR uses Tesseract.js (Apache-2.0, loaded from jsDelivr), barcodes use JsBarcode (MIT) and maths uses KaTeX (MIT), all lazy-loaded after boot by assets/js/cdn-lazy.js with SRI hashes. Each is used under its own licence.

## Handwriting fonts (`fonts/`)

Subset woff2 files for the Text/PDF to Handwriting tools, loaded lazily
only when the matching style is picked. All three are SIL Open Font
License 1.1; each licence text sits beside the font file.

| File | Font | Source | Licence |
| --- | --- | --- | --- |
| fonts/font-caveat.js | Caveat SemiBold (weight 600 instance) | google/fonts `ofl/caveat` | OFL-1.1 (`fonts/LICENSE-Caveat-OFL.txt`) |
| fonts/font-kalam.js | Kalam Regular (Latin + Devanagari subset) | google/fonts `ofl/kalam` | OFL-1.1 (`fonts/LICENSE-Kalam-OFL.txt`) |
| fonts/font-patrick-hand.js | Patrick Hand Regular | google/fonts `ofl/patrickhand` | OFL-1.1 (`fonts/LICENSE-PatrickHand-OFL.txt`) |

## Bergamot page translation (`bergamot/`)

| File | Library | Version | Licence |
| --- | --- | --- | --- |
| bergamot/translator.js + bergamot/worker/*.js | Bergamot translator (Firefox Translations engine JS) | 0.4.9 (@browsermt/bergamot-translator) | MPL-2.0 (`bergamot/LICENSE-MPL-2.0.txt`) |

The 5.2 MB WASM binary is not in git: it lazy-downloads once from jsDelivr
(npm `@browsermt/bergamot-translator@0.4.9`) only after the visitor picks a
language and taps Download, then lives in Cache Storage. Language models are
Mozilla Firefox Translations models (MPL-2.0, unmodified, SHA-256 verified in
`assets/js/bergamot.js`), downloaded per language (~20-25 MB, Japanese ~64 MB)
from a pinned mirror of Mozilla's model files. One local patch in
`bergamot/worker/translator-worker.js`: WASM loads cache-first from Cache
Storage / jsDelivr instead of a sibling file.
