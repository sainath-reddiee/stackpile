/* Stackpile tool: pdf-deskew-deferred (PDF). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("pdf-deskew-deferred",{id:"pdf-deskew-deferred",cat:"PDF",name:"PDF Deskew & Layer (OCG) Tools",desc:"Honestly deferred — not working tools. Deskewing means measuring each scanned page's skew angle from its pixels and counter-rotating: the angle estimation (projection-profile / Hough analysis over full-page rasters) is heavy, error-prone on sparse pages, and a wrong angle makes scans worse — this hub will not ship an estimator it cannot verify page by page. Layer (OCG) management needs optional-content group editing that pdf-lib does not expose; flattening or deleting layer dictionaries corrupts files that reference them. Both stay listed so the gap is visible.",
 sample:"",noInput:true,
 run:function(){
   return "Deferred, on purpose:\n\n• Deskew PDF — needs reliable skew-angle estimation per page; an unverified estimator damages as many scans as it fixes.\n• OCG / Layer Manager — pdf-lib exposes no optional-content editing, and hand-editing layer dictionaries risks corrupt output.\n\nRelated tools that DO work here: Rotate PDF (90° steps), Rotate by Custom Degrees, Crop PDF Margins, and the PDF Editor for page-level fixes.";
 }});
