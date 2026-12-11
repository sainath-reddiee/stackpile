/* Stackpile tool: pdf-replace-text (PDF). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("pdf-replace-text",{id:"pdf-replace-text",cat:"PDF",name:"Replace Text in PDF",desc:"Find a word, name, date or number in a PDF and put new text in its place. The old text is covered and the new text drawn on top; tick the option to rebuild pages as images so the old text is truly gone. Works on PDFs with a text layer, one line fragment at a time.",
 special:"pdf",pdfMode:"replacetext",fileAccept:"application/pdf",
 fileOpts:'<label class="f" for="pxFind">Find</label><input type="text" id="pxFind" placeholder="Text to find"><label class="f" for="pxRepl">Replace with</label><input type="text" id="pxRepl" placeholder="New text (leave empty to white it out)"><label class="check"><input type="checkbox" id="pxCase"> Match case</label><label class="check"><input type="checkbox" id="pxFlatten"> Rebuild pages as images so the old text is removed</label>',sample:""});
