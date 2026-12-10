/* Stackpile tool: pdf-divide (PDF). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("pdf-divide",{id:"pdf-divide",cat:"PDF",name:"Divide PDF Pages",desc:"Split every page of a PDF into two half-pages — left + right, or top + bottom — doubling the page count. For two-up scans (two book pages photographed as one) and wide slides that need to become single pages. The halves are true page crops: text stays selectable, nothing is re-rendered.",
 special:"pdf",pdfMode:"divide",fileAccept:"application/pdf",fileOpts:'<label class="f" for="fpText">Divide</label><select id="fpText"><option value="vertical">Vertically — left & right halves</option><option value="horizontal">Horizontally — top & bottom halves</option></select>',sample:""});
