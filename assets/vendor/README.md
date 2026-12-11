# Vendored open-source libraries

Self-hosted so the editors work without a CDN. Each file is loaded lazily, only when an Office tool opens.

| File | Library | Version | Licence |
| --- | --- | --- | --- |
| xlsx.full.min.js | SheetJS Community Edition (xlsx) | 0.18.5 | Apache-2.0 |
| mammoth.browser.min.js | Mammoth.js (docx to HTML) | 1.13.1 | BSD-2-Clause |
| pptxgen.min.js | PptxGenJS (uses the site JSZip) | 4.0.1 | MIT |

Their licence texts are bundled in this folder: LICENSE-APACHE-2.0.txt (SheetJS), LICENSE-BSD-2-Clause.txt (Mammoth), LICENSE-MIT.txt (PptxGenJS). Update by re-copying the dist file and bumping this table.

Other libraries used by the hub are not bundled here: PDF tools use pdf-lib (MIT) and PDF.js (Apache-2.0), OCR uses Tesseract.js (Apache-2.0, loaded from jsDelivr), barcodes use JsBarcode (MIT) and maths uses KaTeX (MIT). Each is used under its own licence.
