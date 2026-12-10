# Vendored open-source libraries

Self-hosted so the editors work without a CDN. Each file is loaded lazily, only when an Office tool opens.

| File | Library | Version | Licence |
| --- | --- | --- | --- |
| xlsx.full.min.js | SheetJS Community Edition (xlsx) | 0.18.5 | Apache-2.0 |
| mammoth.browser.min.js | Mammoth.js (docx to HTML) | 1.13.1 | BSD-2-Clause |
| pptxgen.min.js | PptxGenJS (uses the site JSZip) | 4.0.1 | MIT |

Their licence texts are available in the upstream npm packages. Update by re-copying the dist file and bumping this table.
