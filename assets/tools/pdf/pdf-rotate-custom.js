/* Stackpile tool: pdf-rotate-custom (PDF). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("pdf-rotate-custom",{id:"pdf-rotate-custom",cat:"PDF",name:"Rotate PDF by Custom Degrees",desc:"Rotate every page of a PDF by any angle — 5°, 30°, 137° — not just right angles: the fix for slightly skewed scans and deliberately angled layouts. Pages are re-drawn onto a canvas-sized page that fits the rotated content (nothing is clipped), so text stays selectable; the page size grows to the rotated bounding box.",
 special:"pdf",pdfMode:"rotatecustom",fileAccept:"application/pdf",fileOpts:'<label class="f" for="fpText">Angle in degrees (counterclockwise, e.g. 30 or -15)</label><input type="text" id="fpText" value="30">',sample:""});
