/* Stackpile tool: pdf-exotic-deferred (PDF). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("pdf-exotic-deferred",{id:"pdf-exotic-deferred",cat:"PDF",name:"PSD · XPS · MOBI · DjVu → PDF",desc:"Honestly deferred — not working converters. PSD (layered Photoshop files), XPS (Microsoft's print format), MOBI (legacy Kindle format) and DjVu (scanned-document format) each need a dedicated decoding engine — none exists as a browser library this page can bundle and verify, and a fake converter that emits a broken or empty PDF would be worse than none. What does convert here, honestly and on-device: images (incl. WebP / SVG / BMP / GIF), TXT, JSON, DOCX and XLSX (text-faithful), EPUB and CBZ (this batch), and Markdown via the text tools.",
 sample:"",noInput:true,
 run:function(){
   return "Deferred, on purpose:\n\n• PSD → PDF: layered PSD decoding has no verifiable in-browser engine to bundle.\n• XPS → PDF: XPS is a fixed-layout ZIP of XAML + resources; faithful rendering needs a layout engine.\n• MOBI → PDF: legacy Mobipocket DRM-adjacent format; unprotected files still need a dedicated parser.\n• DjVu → PDF: DjVu's wavelet image codec (IW44) has no browser decoder.\n\nIf a file matters, convert it once in a desktop tool (Photoshop / Calibre / DjVuLibre) and bring the PDF here — every PDF tool in this hub will then work on it, on-device.";
 }});
