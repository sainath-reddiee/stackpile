/* Stackpile tool: img-sigextract (Images). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("img-sigextract",{id:"img-sigextract",cat:"Images",name:"Signature Extractor",desc:"Lift a handwritten signature off a photo of paper: everything brighter than the threshold becomes transparent, the ink stays as dark pixels on transparency — a clean signature PNG for documents. Photograph the signature flat, in good light, for the cleanest edge. The threshold previews live, with an invert option for light ink on dark paper.",
 special:"image",imgMode:"sigextract",sample:"",
 extras:'<label class="f" for="sigThresh">Paper threshold — <span id="sigThreshVal">200</span> (raise it if paper texture leaks in, lower it if faint strokes drop out)</label><input type="range" id="sigThresh" min="80" max="250" value="200">'});
