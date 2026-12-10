/* Stackpile tool: pdf-secure-redact (PDF). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("pdf-secure-redact",{id:"pdf-secure-redact",cat:"PDF",name:"Secure PDF Redaction (Rasterise Rebuild)",desc:"Partial — the honest secure redaction: every page is rasterised at 200 DPI, black boxes are burned into the pixels over the text you name, and the PDF is rebuilt image-only, so the redacted text is GONE, not just covered. Exact limit: the rebuild loses the whole text layer (nothing stays selectable or searchable), scanned quality is 200 DPI, and the file gets bigger.",
 special:"pdf",pdfMode:"secureredact",fileAccept:"application/pdf",sample:"",
 fileOpts:'<label class="f" for="fpText">Text to permanently redact</label><input type="text" id="fpText" placeholder="e.g. account number or a name">'});
