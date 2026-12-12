/* Stackpile tool: pdf-cbz (PDF). Loaded on demand by assets/js/tool-lazy.js.
   Batch B10: page/quality/order options, batch, ComicInfo metadata
   (engine in assets/js/convert-extras.js runCbzPdf). */
"use strict";
__lazyFill("pdf-cbz",{id:"pdf-cbz",cat:"PDF",name:"CBZ Comic → PDF",
 desc:"Convert CBZ comic archives (a ZIP of page images) to PDF on this device — several at once into a ZIP if you like. Pages keep numeric filename order (or reverse, for right-to-left reading), fit each image or A4/Letter without stretching, with margin and quality controls; ComicInfo.xml title and writer become the PDF metadata. Honest limits: pages are re-encoded as JPEG pictures (no OCR), and CBR (RAR) archives are not supported.",
 special:"pdf",pdfMode:"cbzpdf",fileAccept:".cbz,.zip",fileMultiple:true,
 fileOpts:'<p class="mono" style="font-size:.85rem;margin:8px 0"><strong>How to use:</strong> choose a .cbz archive, or several for a ZIP of PDFs. Page order follows the filenames inside.</p>'
 +'<div class="row"><div><label class="f" for="cvCbzPage">Page size</label><select id="cvCbzPage"><option value="fit" selected>Fit each image</option><option value="a4">A4</option><option value="letter">US Letter</option></select></div>'
 +'<div><label class="f" for="cvCbzMargin">Margin</label><select id="cvCbzMargin"><option value="0" selected>None</option><option value="6">6 mm</option><option value="12">12 mm</option></select></div>'
 +'<div><label class="f" for="cvCbzQuality">Quality</label><select id="cvCbzQuality"><option value="high">High — max 2400 px, JPEG 0.92</option><option value="balanced" selected>Balanced — max 1600 px, JPEG 0.85</option><option value="small">Small file — max 1100 px, JPEG 0.75</option></select></div></div>'
 +'<div class="row"><div><label class="f">Options</label>'
 +'<label style="display:block;padding:4px 0"><input type="checkbox" id="cvCbzReverse"> Reverse page order (right-to-left reading)</label>'
 +'<label style="display:block;padding:4px 0"><input type="checkbox" id="cvCbzNums"> Page numbers</label></div></div>',
 sample:""});
