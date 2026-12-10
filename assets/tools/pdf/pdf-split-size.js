/* Stackpile tool: pdf-split-size (PDF). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("pdf-split-size",{id:"pdf-split-size",cat:"PDF",name:"Split PDF by File Size",desc:"Split a PDF into sequential parts that each stay under a target size — email limits and upload caps. Parts are packed page by page; a single page that alone exceeds the target ships on its own and is flagged in the result.",
 special:"pdf",pdfMode:"splitsize",fileAccept:"application/pdf",fileOpts:'<label class="f" for="fpText">Target size per part (MB)</label><input type="text" id="fpText" value="5">',sample:""});
